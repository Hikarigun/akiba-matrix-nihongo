import { DataManifest, GrammarItem, JlptLevel, KanjiItem, SentenceItem, VocabItem } from '../types';
import { OTAKU_PHRASES } from '../data/otakuPhrases';

const cache = {
  manifest: null as DataManifest | null,
  vocabByLevel: new Map<JlptLevel, VocabItem[]>(),
  kanjiJlpt: null as KanjiItem[] | null,
  kanjiExtra: null as KanjiItem[] | null,
  grammar: null as GrammarItem[] | null,
  sentences: null as SentenceItem[] | null,
  dictCommon: null as VocabItem[] | null,
};

const inflight = new Map<string, Promise<unknown>>();

async function fetchJsonOnce<T>(url: string): Promise<T> {
  if (inflight.has(url)) {
    return inflight.get(url) as Promise<T>;
  }
  const p = fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(`Failed loading ${url}: ${r.status}`);
      return r.json() as Promise<T>;
    })
    .finally(() => {
      inflight.delete(url);
    });
  inflight.set(url, p);
  return p;
}

const DATA_BASE = `${import.meta.env.BASE_URL}data`;

export async function loadManifest(): Promise<DataManifest> {
  if (!cache.manifest) {
    cache.manifest = await fetchJsonOnce<DataManifest>(`${DATA_BASE}/manifest.json`);
  }
  return cache.manifest;
}

export async function loadVocabLevel(level: JlptLevel): Promise<VocabItem[]> {
  if (!cache.vocabByLevel.has(level)) {
    const data = await fetchJsonOnce<VocabItem[]>(`${DATA_BASE}/vocab-${level.toLowerCase()}.json`);
    cache.vocabByLevel.set(level, data);
  }
  return cache.vocabByLevel.get(level)!;
}

export async function loadVocabLevels(levels: JlptLevel[]): Promise<VocabItem[]> {
  const lists = await Promise.all(levels.map((lv) => loadVocabLevel(lv)));
  return lists.flat();
}

export async function loadKanjiJlpt(): Promise<KanjiItem[]> {
  if (!cache.kanjiJlpt) {
    cache.kanjiJlpt = await fetchJsonOnce<KanjiItem[]>(`${DATA_BASE}/kanji-jlpt.json`);
  }
  return cache.kanjiJlpt;
}

export async function loadKanjiExtra(): Promise<KanjiItem[]> {
  if (!cache.kanjiExtra) {
    cache.kanjiExtra = await fetchJsonOnce<KanjiItem[]>(`${DATA_BASE}/kanji-extra.json`);
  }
  return cache.kanjiExtra;
}

export async function loadAllKanji(): Promise<KanjiItem[]> {
  const [jlpt, extra] = await Promise.all([loadKanjiJlpt(), loadKanjiExtra()]);
  return [...jlpt, ...extra];
}

export async function loadGrammar(): Promise<GrammarItem[]> {
  if (!cache.grammar) {
    cache.grammar = await fetchJsonOnce<GrammarItem[]>(`${DATA_BASE}/grammar.json`);
  }
  return cache.grammar;
}

export async function loadSentences(): Promise<SentenceItem[]> {
  if (!cache.sentences) {
    const tatoeba = await fetchJsonOnce<SentenceItem[]>(`${DATA_BASE}/sentences.json`);
    cache.sentences = [...OTAKU_PHRASES, ...tatoeba];
  }
  return cache.sentences;
}

export async function loadDictionary(): Promise<VocabItem[]> {
  if (!cache.dictCommon) {
    cache.dictCommon = await fetchJsonOnce<VocabItem[]>(`${DATA_BASE}/dict-common.json`);
  }
  return cache.dictCommon;
}

export function formatMeanings(
  pt: string[],
  en: string[],
  mode: 'pt_first' | 'en_first' | 'both' = 'pt_first',
  max = 3
): string {
  const ptClean = (pt || []).slice(0, max);
  const enClean = (en || []).slice(0, max);
  if (mode === 'en_first') {
    return (enClean.length ? enClean : ptClean).join('; ') || '—';
  }
  if (mode === 'both') {
    const p = ptClean.join('; ');
    const e = enClean.join('; ');
    if (p && e) return `${p} (${e})`;
    return p || e || '—';
  }
  return (ptClean.length ? ptClean : enClean).join('; ') || '—';
}

export function getPrimaryMeaning(pt: string[], en: string[], mode: 'pt_first' | 'en_first' | 'both' = 'pt_first'): string {
  if (mode === 'en_first') return en[0] || pt[0] || '—';
  return pt[0] || en[0] || '—';
}
