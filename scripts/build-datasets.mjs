import fs from 'node:fs/promises';
import path from 'node:path';
import AdmZip from 'adm-zip';
import * as wanakana from 'wanakana';

const OUT_DIR = path.resolve('public/data');
const CACHE_DIR = path.resolve('.data-cache');

async function ensureDirs() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(CACHE_DIR, { recursive: true });
}

async function fetchJsonCached(url, cacheName) {
  const file = path.join(CACHE_DIR, cacheName);
  try {
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw);
  } catch {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const text = await res.text();
    await fs.writeFile(file, text, 'utf8');
    return JSON.parse(text);
  }
}

async function fetchBufferCached(url, cacheName) {
  const file = path.join(CACHE_DIR, cacheName);
  try {
    return await fs.readFile(file);
  } catch {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    await fs.writeFile(file, buf);
    return buf;
  }
}

function readZipJson(buf) {
  const zip = new AdmZip(buf);
  const entry = zip.getEntries().find((e) => e.entryName.endsWith('.json'));
  if (!entry) throw new Error('No JSON inside zip');
  return JSON.parse(entry.getData().toString('utf8'));
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await fn(items[current], current);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  return results;
}

function cleanMeanings(arr, max = 5) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of arr) {
    if (typeof raw !== 'string') continue;
    const s = raw.trim().replace(/\s+/g, ' ');
    if (!s) continue;
    const key = s.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(s);
    if (out.length >= max) break;
  }
  return out;
}

async function main() {
  await ensureDirs();
  console.log('[1/6] Checking latest jmdict-simplified release...');
  const release = await fetchJsonCached(
    'https://api.github.com/repos/scriptin/jmdict-simplified/releases/latest',
    'jmdict-release.json'
  );
  const findAsset = (prefix) => {
    const a = release.assets.find((x) => x.name.startsWith(prefix) && x.name.endsWith('.json.zip'));
    if (!a) throw new Error(`Asset not found: ${prefix}`);
    return a;
  };

  const kanjidicAsset = findAsset('kanjidic2-all-');
  const jmdictCommonAsset = findAsset('jmdict-eng-common-');
  const kradAsset = findAsset('kradfile-');

  console.log('[2/6] Downloading KANJIDIC2-all, JMdict-eng-common, KRADFILE...');
  const [kanjidicBuf, jmdictCommonBuf, kradBuf] = await Promise.all([
    fetchBufferCached(kanjidicAsset.browser_download_url, kanjidicAsset.name),
    fetchBufferCached(jmdictCommonAsset.browser_download_url, jmdictCommonAsset.name),
    fetchBufferCached(kradAsset.browser_download_url, kradAsset.name),
  ]);

  const kanjidic = readZipJson(kanjidicBuf);
  const jmdictCommon = readZipJson(jmdictCommonBuf);
  const kradRaw = readZipJson(kradBuf);
  const kradMap = kradRaw.kanji || kradRaw;

  console.log(
    `    KANJIDIC2: ${kanjidic.characters.length} chars | JMdict-common: ${jmdictCommon.words.length} words | KRAD: ${Object.keys(kradMap).length}`
  );

  console.log('[3/6] Downloading OpenJLPT (N5-N1 vocab, kanji, grammar)...');
  const levels = ['n5', 'n4', 'n3', 'n2', 'n1'];
  const baseOpenJlpt = 'https://raw.githubusercontent.com/evanclan/OpenJLPT/main/data/json';

  const [vocabByLvRaw, kanjiByLvRaw, grammarByLvRaw] = await Promise.all([
    Promise.all(levels.map((lv) => fetchJsonCached(`${baseOpenJlpt}/vocab/${lv}.json`, `openjlpt-vocab-${lv}.json`))),
    Promise.all(levels.map((lv) => fetchJsonCached(`${baseOpenJlpt}/kanji/${lv}.json`, `openjlpt-kanji-${lv}.json`))),
    Promise.all(levels.map((lv) => fetchJsonCached(`${baseOpenJlpt}/grammar/${lv}.json`, `openjlpt-grammar-${lv}.json`))),
  ]);

  console.log('[4/6] Downloading JMdict Portuguese (29 term_banks)...');
  const ptByWordReading = new Map();
  const ptByWord = new Map();

  const bankIndices = Array.from({ length: 29 }, (_, i) => i + 1);
  await runPool(bankIndices, 6, async (n) => {
    const url = `https://raw.githubusercontent.com/elementare/jmdict_portuguese/master/term_bank_${n}.json`;
    const entries = await fetchJsonCached(url, `pt-term-bank-${n}.json`);
    for (const row of entries) {
      const expr = row[0] || '';
      const read = row[1] || '';
      const score = typeof row[4] === 'number' ? row[4] : 0;
      const defs = Array.isArray(row[5]) ? row[5] : [];
      if (!defs.length || !expr) continue;

      const keyWR = `${expr}|${read || expr}`;
      const prev = ptByWordReading.get(keyWR);
      if (!prev || score > prev.score) {
        ptByWordReading.set(keyWR, { score, defs: [...defs] });
      }
      if (!read) {
        const prevW = ptByWord.get(expr);
        if (!prevW || score > prevW.score) {
          ptByWord.set(expr, { score, defs: [...defs] });
        }
      }
    }
  });
  console.log(`    Portuguese JMdict mapped: ${ptByWordReading.size} word+reading keys, ${ptByWord.size} kana-only keys`);

  const lookupPt = (_jmdictId, word, reading) => {
    const wr = ptByWordReading.get(`${word}|${reading}`);
    if (wr) return cleanMeanings(wr.defs, 5);
    const wSelf = ptByWordReading.get(`${word}|${word}`);
    if (wSelf) return cleanMeanings(wSelf.defs, 5);
    if (reading && word === reading) {
      const rOnly = ptByWord.get(reading);
      if (rOnly) return cleanMeanings(rOnly.defs, 5);
    }
    return [];
  };

  console.log('[5/6] Building KANJI datasets (JLPT + full KANJIDIC2 with PT/EN + radicals)...');
  const kanjidicMap = new Map();
  for (const ch of kanjidic.characters) {
    const on = [];
    const kun = [];
    const en = [];
    const pt = [];
    for (const g of ch.readingMeaning?.groups || []) {
      for (const rd of g.readings || []) {
        if (rd.type === 'ja_on') on.push(rd.value);
        else if (rd.type === 'ja_kun') kun.push(rd.value);
      }
      for (const m of g.meanings || []) {
        if (m.lang === 'en') en.push(m.value);
        else if (m.lang === 'pt') pt.push(m.value);
      }
    }
    kanjidicMap.set(ch.literal, {
      c: ch.literal,
      s: ch.misc?.strokeCounts?.[0] ?? 0,
      g: ch.misc?.grade ?? null,
      f: ch.misc?.frequency ?? null,
      on: cleanMeanings(on, 6),
      kun: cleanMeanings(kun, 6),
      en: cleanMeanings(en, 6),
      pt: cleanMeanings(pt, 6),
      rad: Array.isArray(kradMap[ch.literal]) ? kradMap[ch.literal] : [],
    });
  }

  const jlptKanjiSet = new Set();
  const kanjiJlpt = [];
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i].toUpperCase();
    for (const k of kanjiByLvRaw[i]) {
      jlptKanjiSet.add(k.character);
      const kd = kanjidicMap.get(k.character);
      kanjiJlpt.push({
        c: k.character,
        lv,
        s: k.strokes ?? kd?.s ?? 0,
        g: k.grade ?? kd?.g ?? null,
        f: k.freq ?? kd?.f ?? null,
        r: k.radical || '',
        rn: k.radical_number ?? 0,
        on: cleanMeanings(k.onyomi?.length ? k.onyomi : kd?.on || [], 6),
        kun: cleanMeanings(k.kunyomi?.length ? k.kunyomi : kd?.kun || [], 6),
        pt: kd?.pt || [],
        en: cleanMeanings(k.meanings?.length ? k.meanings : kd?.en || [], 6),
        rad: kd?.rad || [],
        w: (k.words || []).slice(0, 8),
      });
    }
  }

  const kanjiExtra = [];
  for (const [lit, kd] of kanjidicMap.entries()) {
    if (jlptKanjiSet.has(lit)) continue;
    // Include all KANJIDIC2 characters that have meanings or readings (~10,000+ extra!)
    if (kd.en.length || kd.pt.length || kd.on.length || kd.kun.length) {
      kanjiExtra.push(kd);
    }
  }
  // Sort extra kanji by frequency, then grade, then strokes
  kanjiExtra.sort((a, b) => {
    const fa = a.f ?? 99999;
    const fb = b.f ?? 99999;
    if (fa !== fb) return fa - fb;
    const ga = a.g ?? 99;
    const gb = b.g ?? 99;
    if (ga !== gb) return ga - gb;
    return a.s - b.s;
  });

  await fs.writeFile(path.join(OUT_DIR, 'kanji-jlpt.json'), JSON.stringify(kanjiJlpt));
  await fs.writeFile(path.join(OUT_DIR, 'kanji-extra.json'), JSON.stringify(kanjiExtra));
  console.log(`    Kanji written: ${kanjiJlpt.length} JLPT + ${kanjiExtra.length} extra = ${kanjiJlpt.length + kanjiExtra.length} total!`);

  console.log('[6/6] Building VOCAB, GRAMMAR, SENTENCES, and full DICTIONARY...');
  const jlptByJmdictId = new Map();
  const jlptByKey = new Map();
  const sentencesMap = new Map();
  const vocabCounts = {};
  let totalPtMatchedVocab = 0;

  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i].toUpperCase();
    const outVocab = [];
    for (const v of vocabByLvRaw[i]) {
      const pt = lookupPt(v.jmdict_id, v.word, v.reading);
      if (pt.length) totalPtMatchedVocab++;
      const en = cleanMeanings(v.meanings, 5);
      const exList = (v.examples || []).slice(0, 2).map((e) => ({
        ja: e.ja,
        f: e.furigana || e.ja,
        en: e.en,
      }));
      // Collect all examples into sentences dataset
      for (const e of v.examples || []) {
        if (!e.ja || !e.en) continue;
        if (!sentencesMap.has(e.ja)) {
          sentencesMap.set(e.ja, {
            id: e.tatoeba_id ? `t${e.tatoeba_id}` : `s${sentencesMap.size + 1}`,
            ja: e.ja,
            f: e.furigana || e.ja,
            en: e.en,
            lv,
            kw: v.word,
          });
        }
      }
      const item = {
        id: v.id,
        w: v.word,
        r: v.reading,
        rm: v.romaji || wanakana.toRomaji(v.reading || v.word),
        pt,
        en,
        lv,
        pos: (v.pos || []).slice(0, 3),
        ex: exList,
      };
      outVocab.push(item);
      if (v.jmdict_id) jlptByJmdictId.set(Number(v.jmdict_id), lv);
      jlptByKey.set(`${v.word}|${v.reading}`, item);
    }
    vocabCounts[lv] = outVocab.length;
    await fs.writeFile(path.join(OUT_DIR, `vocab-${levels[i]}.json`), JSON.stringify(outVocab));
  }

  // Grammar (526 entries)
  const grammarAll = [];
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i].toUpperCase();
    for (const g of grammarByLvRaw[i]) {
      const exList = (g.examples || []).slice(0, 4).map((e) => ({
        ja: e.ja,
        f: e.furigana || e.ja,
        en: e.en,
      }));
      for (const e of g.examples || []) {
        if (!e.ja || !e.en) continue;
        if (!sentencesMap.has(e.ja)) {
          sentencesMap.set(e.ja, {
            id: `g_${g.id}_${sentencesMap.size}`,
            ja: e.ja,
            f: e.furigana || e.ja,
            en: e.en,
            lv,
            kw: g.pattern,
          });
        }
      }
      grammarAll.push({
        id: g.id,
        p: g.pattern,
        rm: g.romaji || '',
        lv,
        m: g.meaning || '',
        fm: g.formation || '',
        notes: g.notes || '',
        tags: g.tags || [],
        ex: exList,
      });
    }
  }
  await fs.writeFile(path.join(OUT_DIR, 'grammar.json'), JSON.stringify(grammarAll));

  // Sentences
  const sentencesAll = Array.from(sentencesMap.values());
  const lvOrder = { N5: 1, N4: 2, N3: 3, N2: 4, N1: 5 };
  sentencesAll.sort((a, b) => (lvOrder[a.lv] || 9) - (lvOrder[b.lv] || 9) || a.ja.length - b.ja.length);
  await fs.writeFile(path.join(OUT_DIR, 'sentences.json'), JSON.stringify(sentencesAll));

  // Full offline Dictionary: union of OpenJLPT vocab + JMdict-eng-common enriched with PT!
  const dictEntries = [];
  const seenDictKeys = new Set();

  // First add all JMdict-eng-common entries
  let dictPtMatched = 0;
  for (const w of jmdictCommon.words) {
    const seqId = Number(w.id);
    const usuallyKana = (w.sense?.[0]?.misc || []).includes('uk');
    const primaryKanji = usuallyKana ? '' : (w.kanji?.find((k) => k.common)?.text || '');
    const primaryKana = w.kana?.find((k) => k.common)?.text || w.kana?.[0]?.text || '';
    const displayWord = primaryKanji || primaryKana;
    if (!displayWord || !primaryKana) continue;
    const key = `${displayWord}|${primaryKana}`;
    if (seenDictKeys.has(key)) continue;
    seenDictKeys.add(key);

    const enGlosses = [];
    const posList = [];
    for (const s of w.sense || []) {
      for (const p of s.partOfSpeech || []) {
        if (!posList.includes(p)) posList.push(p);
      }
      for (const g of s.gloss || []) {
        if (g.lang === 'eng' && g.text) enGlosses.push(g.text);
      }
    }
    const en = cleanMeanings(enGlosses, 5);
    const pt = lookupPt(seqId, displayWord, primaryKana);
    if (pt.length) dictPtMatched++;
    const lv = jlptByJmdictId.get(seqId) || jlptByKey.get(key)?.lv || '';

    dictEntries.push({
      id: `d${seqId}`,
      w: displayWord,
      r: primaryKana,
      rm: wanakana.toRomaji(primaryKana),
      pt,
      en,
      lv,
      pos: posList.slice(0, 3),
    });
  }

  // Ensure every OpenJLPT vocab word is also in dictEntries
  for (const [key, item] of jlptByKey.entries()) {
    if (!seenDictKeys.has(key)) {
      seenDictKeys.add(key);
      dictEntries.push({
        id: item.id,
        w: item.w,
        r: item.r,
        rm: item.rm,
        pt: item.pt,
        en: item.en,
        lv: item.lv,
        pos: item.pos,
      });
    }
  }

  // Sort dictionary: JLPT N5..N1 first, then PT-translated, then shorter common words
  dictEntries.sort((a, b) => {
    const la = lvOrder[a.lv] || 9;
    const lb = lvOrder[b.lv] || 9;
    if (la !== lb) return la - lb;
    const pa = a.pt.length ? 0 : 1;
    const pb = b.pt.length ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return a.w.length - b.w.length;
  });

  await fs.writeFile(path.join(OUT_DIR, 'dict-common.json'), JSON.stringify(dictEntries));

  const manifest = {
    generatedAt: new Date().toISOString(),
    counts: {
      vocabJlpt: Object.values(vocabCounts).reduce((a, b) => a + b, 0),
      vocabByLevel: vocabCounts,
      vocabPtMatched: totalPtMatchedVocab,
      kanjiJlpt: kanjiJlpt.length,
      kanjiExtra: kanjiExtra.length,
      kanjiTotal: kanjiJlpt.length + kanjiExtra.length,
      grammarTotal: grammarAll.length,
      sentencesTotal: sentencesAll.length,
      dictionaryTotal: dictEntries.length,
      dictionaryPtMatched: dictPtMatched,
    },
  };
  await fs.writeFile(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));

  console.log('\n=== DATASET BUILD COMPLETE ===');
  console.log(JSON.stringify(manifest.counts, null, 2));
}

main().catch((err) => {
  console.error('BUILD FAILED:', err);
  process.exit(1);
});
