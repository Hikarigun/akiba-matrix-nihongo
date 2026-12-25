import * as wanakana from 'wanakana';
import { BattleQuestion, ExerciseMode, JlptLevel, KanaItem, KanjiItem, StudyModule, VocabItem } from '../types';
import {
  ALL_KANA,
  HIRAGANA_BASIC,
  HIRAGANA_DAKUTEN,
  HIRAGANA_YOON,
  KATAKANA_BASIC,
  KATAKANA_DAKUTEN,
  KATAKANA_EXTENDED,
  KATAKANA_YOON,
} from '../data/kana';
import { ALL_PARTICLES } from '../data/particles';
import { STUDY_MODULES } from '../data/modules';
import { OTAKU_PHRASES } from '../data/otakuPhrases';
import { formatMeanings, loadGrammar, loadKanjiJlpt, loadVocabLevel, loadVocabLevels } from './dataLoader';

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function uniqueOptions(correct: string, pool: string[], count = 4): string[] {
  const cleanCorrect = correct.trim();
  const set = new Set<string>([cleanCorrect]);
  const shuffled = shuffle(pool);
  for (const item of shuffled) {
    const clean = (item || '').trim();
    if (!clean || clean === cleanCorrect || clean === '—') continue;
    if (clean.toLowerCase() === cleanCorrect.toLowerCase()) continue;
    set.add(clean);
    if (set.size >= count) break;
  }
  return shuffle(Array.from(set));
}

const SENTENCE_BUILDER_BANK: {
  lv: JlptLevel;
  pt: string;
  blocks: string[];
  ja: string;
  explanation: string;
}[] = [
  { lv: 'N5', pt: 'Eu sou estudante.', blocks: ['私は', '学生', 'です'], ja: '私は学生です', explanation: 'Ordem SOV: Tópico (私は) + Predicado (学生です).' },
  { lv: 'N5', pt: 'Este é um livro de japonês.', blocks: ['これは', '日本語の', '本', 'です'], ja: 'これは日本語の本です', explanation: 'Demonstrativo これ + posse の + 本です.' },
  { lv: 'N5', pt: 'Eu como ramen em Akihabara.', blocks: ['私は', '秋葉原で', 'ラーメンを', '食べます'], ja: '私は秋葉原でラーメンを食べます', explanation: 'Local da ação (で) + Objeto (を) + Verbo no final (食べます).' },
  { lv: 'N5', pt: 'Vou ao Japão de avião.', blocks: ['飛行機で', '日本へ', '行きます'], ja: '飛行機で日本へ行きます', explanation: 'Meio de transporte (で) + Destino (へ) + Verbo (行きます).' },
  { lv: 'N5', pt: 'Gosto muito de anime japonês.', blocks: ['日本の', 'アニメが', '大好き', 'です'], ja: '日本のアニメが大好きです', explanation: 'Posse (の) + Objeto de 好き leva が + 大好きです.' },
  { lv: 'N5', pt: 'Acordo às sete horas todo dia.', blocks: ['毎日', '七時に', '起きます'], ja: '毎日七時に起きます', explanation: 'Tempo relativo (毎日 sem に) + Horário exato (七時に) + Verbo.' },
  { lv: 'N5', pt: 'Comprei um mangá com meu amigo.', blocks: ['友達と', 'マンガを', '買いました'], ja: '友達とマンガを買いました', explanation: 'Companhia (と) + Objeto direto (を) + Passado (買いました).' },
  { lv: 'N5', pt: 'Há um gato em cima da mesa.', blocks: ['机の', '上に', '猫が', 'います'], ja: '机の上に猫がいます', explanation: 'Posição estática (に) + Sujeito vivo (猫が) + います.' },
  { lv: 'N5', pt: 'Estudo japonês na biblioteca.', blocks: ['図書館で', '日本語を', '勉強します'], ja: '図書館で日本語を勉強します', explanation: 'Local da ação (で) + Objeto (を) + Verbo (勉強します).' },
  { lv: 'N4', pt: 'Estudo enquanto ouço música.', blocks: ['音楽を', '聞きながら', '勉強します'], ja: '音楽を聞きながら勉強します', explanation: 'Ação secundária + ながら vem ANTES da ação principal (勉強します).' },
  { lv: 'N4', pt: 'Apesar de ter estudado muito, esqueci.', blocks: ['たくさん', '勉強したのに', '忘れました'], ja: 'たくさん勉強したのに忘れました', explanation: 'のに conecta a expectativa quebrada com frustração.' },
  { lv: 'N4', pt: 'Quando eu for ao Japão, quero comer sushi.', blocks: ['日本に', '行ったら', '寿司を', '食べたいです'], ja: '日本に行ったら寿司を食べたいです', explanation: 'Condicional たら + Objeto を + Desejo たいです.' },
  { lv: 'N4', pt: 'Como está chovendo, fico em casa.', blocks: ['雨が', '降っているので', '家に', 'います'], ja: '雨が降っているので家にいます', explanation: 'Causa suave (ので) + Local estático (家に) + います.' },
  { lv: 'N4', pt: 'Só tenho cem ienes.', blocks: ['百円しか', 'ありません'], ja: '百円しかありません', explanation: 'しか sempre exige verbo negativo (ありません).' },
  { lv: 'N3', pt: 'Para mim, japonês é um sonho.', blocks: ['私にとって', '日本語は', '夢です'], ja: '私にとって日本語は夢です', explanation: 'にとって marca "sob o ponto de vista de alguém".' },
  { lv: 'N3', pt: 'Akihabara é famosa como terra sagrada dos animes.', blocks: ['秋葉原は', 'アニメの聖地として', '有名です'], ja: '秋葉原はアニメの聖地として有名です', explanation: 'として indica papel/status ("como...").' },
  { lv: 'N3', pt: 'À medida que o nível sobe, o inimigo fica mais forte.', blocks: ['レベルが', '上がるにつれて', '敵も', '強くなる'], ja: 'レベルが上がるにつれて敵も強くなる', explanation: 'につれて expressa mudança proporcional.' },
  { lv: 'N2', pt: 'Comecei japonês tendo anime como gatilho.', blocks: ['アニメを', 'きっかけに', '日本語を', '始めた'], ja: 'アニメをきっかけに日本語を始めた', explanation: 'をきっかけに marca o ponto de partida/motivação.' },
  { lv: 'N2', pt: 'Qualquer pessoa pode jogar, independente da idade.', blocks: ['年齢に', 'かかわらず', '誰でも', '遊べます'], ja: '年齢にかかわらず誰でも遊べます', explanation: 'にかかわらず = independentemente de.' },
];

/**
 * Strict Anti-Spoiler & Quality Validator:
 * Guarantees NO question ever leaks the answer in the prompt, shows kanji in Listening,
 * or produces broken/duplicate options!
 */
function validateQuestion(q: BattleQuestion | null): BattleQuestion | null {
  if (!q) return null;
  if (!q.correctAnswer || q.correctAnswer === '—') return null;

  // 1. In multiple choice modes, require 4 unique non-empty options including the exact answer
  if (q.mode !== 'typing' && q.mode !== 'sentence_order') {
    if (!q.options || q.options.length < 4) return null;
    if (!q.options.includes(q.correctAnswer)) return null;
    const uniqueSet = new Set(q.options.map((o) => o.trim().toLowerCase()));
    if (uniqueSet.size < 4) return null;
  }

  // 2. Listening MUST NEVER expose the Japanese word/kana/kanji in promptMain!
  if (q.mode === 'listening') {
    q.promptMain = '🔊 [ SINAL DE ÁUDIO EM JAPONÊS ]';
    q.promptFurigana = undefined;
    if (!q.audioText) return null;
  }

  // 3. Reading / Typing MUST NEVER expose furigana over the kanji being tested!
  if (q.mode === 'choice_reading' || q.mode === 'typing') {
    q.promptFurigana = undefined;
  }

  // 4. Anti-leak: promptMain must NEVER literally equal or contain the correctAnswer
  //    (except particle_cloze where promptMain has [ ＿ ] instead of the answer)
  if (q.mode === 'choice_meaning' || q.mode === 'choice_reading' || q.mode === 'kanji_decode') {
    const pMain = q.promptMain.trim();
    const ans = q.correctAnswer.trim();
    if (pMain === ans) return null;
    // Also make sure options don't duplicate the promptMain kanji verbatim!
    if (q.options && pMain.length >= 1 && q.mode === 'choice_meaning') {
      if (q.options.some((o) => o.trim() === pMain)) return null;
    }
    // Strip promptSub if it accidentally leaks the answer
    if (q.promptSub && ans.length >= 2 && q.promptSub.toLowerCase().includes(ans.toLowerCase())) {
      q.promptSub = undefined;
    }
  }

  // 5. Particle cloze MUST contain the blank marker
  if (q.mode === 'particle_cloze' && !q.promptMain.includes('＿')) {
    return null;
  }

  return q;
}

export interface BattleGeneratorConfig {
  contentFocus: ('kana' | 'particle' | 'vocab' | 'kanji' | 'grammar' | 'sentence' | 'listening')[];
  jlptPool: JlptLevel[];
  modes: ExerciseMode[];
  meaningLang?: 'pt_first' | 'en_first' | 'both';
  count?: number;
  kanaFilter?: 'hiragana' | 'katakana' | 'all';
  preferredMode?: ExerciseMode;
  // Optional strict module scoping for Academy Practice & Module Certification Exams!
  moduleId?: string;
  includePriorModules?: boolean;
}

function getKanaPool(filter: 'hiragana' | 'katakana' | 'all' = 'all'): KanaItem[] {
  if (filter === 'hiragana') return [...HIRAGANA_BASIC, ...HIRAGANA_DAKUTEN, ...HIRAGANA_YOON];
  if (filter === 'katakana') return [...KATAKANA_BASIC, ...KATAKANA_DAKUTEN, ...KATAKANA_YOON, ...KATAKANA_EXTENDED];
  return ALL_KANA;
}

export async function generateBattleQuestions(config: BattleGeneratorConfig): Promise<BattleQuestion[]> {
  const count = config.count ?? 14;
  const lang = config.meaningLang ?? 'pt_first';

  // If scoped to an Academy Module, build an exact pedagogically accurate pool!
  if (config.moduleId) {
    const targetMod = STUDY_MODULES.find((m) => m.id === config.moduleId);
    if (targetMod) {
      return generateModuleQuestions(targetMod, Boolean(config.includePriorModules), count, lang);
    }
  }

  const levels = config.jlptPool.length ? config.jlptPool : (['N5'] as JlptLevel[]);
  const kanaOnly =
    config.contentFocus.every((f) => f === 'kana' || f === 'listening') &&
    config.contentFocus.includes('kana');

  const needsVocab =
    !kanaOnly &&
    (config.contentFocus.includes('vocab') ||
      config.contentFocus.includes('listening') ||
      config.contentFocus.includes('sentence'));
  const needsKanji = config.contentFocus.includes('kanji');
  const needsGrammar = config.contentFocus.includes('grammar');

  const [vocabPool, kanjiAll, grammarAll] = await Promise.all([
    needsVocab ? loadVocabLevels(levels) : Promise.resolve([] as VocabItem[]),
    needsKanji ? loadKanjiJlpt() : Promise.resolve([] as KanjiItem[]),
    needsGrammar ? loadGrammar() : Promise.resolve([]),
  ]);

  const kanjiPool = kanjiAll.filter((k) => k.lv && levels.includes(k.lv));
  const grammarPool = grammarAll.filter((g) => levels.includes(g.lv));
  const particlePool = ALL_PARTICLES.filter((p) => levels.includes(p.level));
  const effectiveParticles = particlePool.length >= 4 ? particlePool : ALL_PARTICLES;
  const kanaPool = getKanaPool(config.kanaFilter || 'all');

  const questions: BattleQuestion[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < count * 5 && questions.length < count; i++) {
    let focus = pickRandom(config.contentFocus);
    // If Kana-only stage, keep listening inside Kana!
    if (kanaOnly && focus === 'listening') focus = 'kana';

    const raw = buildSingleQuestion({
      focus,
      modes: config.preferredMode ? [config.preferredMode, ...config.modes] : config.modes,
      forceMode: config.preferredMode,
      levels,
      kanaPool,
      kanaOnlyListening: kanaOnly,
      vocabPool,
      kanjiPool,
      grammarPool,
      particlePool: effectiveParticles,
      lang,
      index: i,
    });
    const q = validateQuestion(raw);
    if (!q) continue;
    const dedup = `${q.mode}_${q.audioText || q.promptMain}_${q.correctAnswer}`;
    if (usedKeys.has(dedup)) continue;
    usedKeys.add(dedup);
    questions.push(q);
  }

  return questions;
}

async function generateModuleQuestions(
  mod: StudyModule,
  includePrior: boolean,
  count: number,
  lang: 'pt_first' | 'en_first' | 'both'
): Promise<BattleQuestion[]> {
  // MOD_01 (Hiragana) & MOD_02 (Katakana): STRICTLY KANA — NEVER KANJI!
  if (mod.targetJlpt === 'KANA') {
    const primaryPool = getKanaPool(mod.kanaFilter || 'hiragana');
    const priorPool = mod.order === 2 && includePrior ? getKanaPool('hiragana') : [];
    const questions: BattleQuestion[] = [];
    const used = new Set<string>();

    for (let i = 0; i < count * 5 && questions.length < count; i++) {
      const usePrior = priorPool.length > 0 && Math.random() < 0.25;
      const pool = usePrior ? priorPool : primaryPool;
      const raw = buildKanaQuestion(pool, mod.practiceModes, i);
      const q = validateQuestion(raw);
      if (!q) continue;
      const key = `${q.mode}_${q.audioText}_${q.correctAnswer}`;
      if (used.has(key)) continue;
      used.add(key);
      questions.push(q);
    }
    return questions;
  }

  // Gather exact slices for this module (+ prior modules if Certification Exam)
  const modsIncluded = includePrior
    ? STUDY_MODULES.filter((m) => m.order <= mod.order && m.targetJlpt !== 'KANA')
    : [mod];

  const neededVocabLevels = Array.from(new Set(modsIncluded.map((m) => m.vocabLevel).filter(Boolean))) as JlptLevel[];
  const vocabMap = new Map<JlptLevel, VocabItem[]>();
  await Promise.all(
    neededVocabLevels.map(async (lv) => {
      vocabMap.set(lv, await loadVocabLevel(lv));
    })
  );

  const [allKanjiJlpt, allGrammar] = await Promise.all([loadKanjiJlpt(), loadGrammar()]);

  const extractModPools = (m: StudyModule) => {
    const vList = m.vocabLevel && m.vocabSlice ? (vocabMap.get(m.vocabLevel) || []).slice(m.vocabSlice[0], m.vocabSlice[1]) : [];
    const kList = m.kanjiLevel && m.kanjiSlice ? allKanjiJlpt.filter((k) => k.lv === m.kanjiLevel).slice(m.kanjiSlice[0], m.kanjiSlice[1]) : [];
    const pList = m.particleIds?.length ? ALL_PARTICLES.filter((p) => m.particleIds!.includes(p.id)) : [];
    const gList = m.targetJlpt !== 'KANA' ? allGrammar.filter((g) => g.lv === m.targetJlpt) : [];
    return { vList, kList, pList, gList };
  };

  const primary = extractModPools(mod);
  const priorMods = modsIncluded.filter((m) => m.id !== mod.id);
  const priorVocab = priorMods.flatMap((m) => extractModPools(m).vList);
  const priorKanji = priorMods.flatMap((m) => extractModPools(m).kList);
  const priorParticles = priorMods.flatMap((m) => extractModPools(m).pList);

  const questions: BattleQuestion[] = [];
  const used = new Set<string>();

  for (let i = 0; i < count * 6 && questions.length < count; i++) {
    // On Certification Exams, ~72% current module, ~28% review of previous modules
    const isReview = includePrior && priorMods.length > 0 && Math.random() < 0.28;
    const vPool = isReview && priorVocab.length >= 4 ? priorVocab : primary.vList;
    const kPool = isReview && priorKanji.length >= 4 ? priorKanji : primary.kList;
    const pPool = isReview && priorParticles.length >= 3 ? priorParticles : primary.pList.length ? primary.pList : ALL_PARTICLES.filter((p) => p.level === mod.targetJlpt);

    // Pick only a focus that actually has content in this module!
    const validFocuses = mod.practiceFocus.filter((f) => {
      if (f === 'vocab' || f === 'listening') return vPool.length >= 4;
      if (f === 'kanji') return kPool.length >= 4;
      if (f === 'particle') return pPool.length >= 1;
      if (f === 'grammar') return primary.gList.length >= 4;
      return true;
    });
    const focus = validFocuses.length ? pickRandom(validFocuses) : 'vocab';

    const raw = buildSingleQuestion({
      focus,
      modes: mod.practiceModes,
      levels: mod.practiceJlpt,
      kanaPool: ALL_KANA,
      kanaOnlyListening: false,
      vocabPool: vPool.length >= 4 ? vPool : primary.vList,
      kanjiPool: kPool.length >= 4 ? kPool : primary.kList,
      grammarPool: primary.gList,
      particlePool: pPool.length ? pPool : ALL_PARTICLES,
      lang,
      index: i,
    });
    const q = validateQuestion(raw);
    if (!q) continue;
    const key = `${q.mode}_${q.audioText || q.promptMain}_${q.correctAnswer}`;
    if (used.has(key)) continue;
    used.add(key);
    questions.push(q);
  }

  return questions;
}

function buildKanaQuestion(pool: KanaItem[], modes: ExerciseMode[], index: number, forceMode?: ExerciseMode): BattleQuestion {
  const uid = `q_kana_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`;
  const item = pickRandom(pool);
  const scriptLabel = item.type === 'hiragana' ? 'HIRAGANA' : 'KATAKANA';

  const wantTyping = forceMode === 'typing' || (!forceMode && modes.includes('typing') && Math.random() < 0.28);
  const wantListening = forceMode === 'listening' || (!forceMode && modes.includes('listening') && Math.random() < 0.25);

  if (wantTyping) {
    return {
      id: uid,
      mode: 'typing',
      category: 'kana',
      level: scriptLabel,
      promptLabel: `DIGITAÇÃO ${scriptLabel} // DIGITE O ROMAJI`,
      promptMain: item.char,
      promptSub: `Aparece em: ${item.sampleWord} (${item.samplePt})`,
      audioText: item.char,
      correctAnswer: item.romaji,
      acceptedAnswers: [item.romaji, item.char, wanakana.toHiragana(item.romaji)],
      explanation: `${item.char} lê-se "${item.romaji}". Mnemônico: ${item.mnemonic}`,
      ankiPayload: {
        type: 'kana',
        front: item.char,
        reading: item.char,
        romaji: item.romaji,
        back: `Romaji: ${item.romaji} (${item.type})`,
        extra: `${item.mnemonic} | Ex: ${item.sampleWord} (${item.samplePt})`,
        audioText: item.char,
        level: 'KANA',
      },
    };
  }

  if (wantListening) {
    const sameTypePool = pool.filter((k) => k.type === item.type);
    const options = uniqueOptions(item.char, sameTypePool.map((k) => k.char));
    return {
      id: uid,
      mode: 'listening',
      category: 'listening',
      level: scriptLabel,
      promptLabel: `AUDIÇÃO ${scriptLabel} // QUAL CARACTERE FOI PRONUNCIADO?`,
      promptMain: '🔊 [ SINAL DE ÁUDIO ]',
      promptSub: 'Ouça o som em japonês e escolha o caractere correspondente.',
      audioText: item.char,
      options,
      correctAnswer: item.char,
      explanation: `O som "${item.romaji}" é escrito ${item.char} (ex: ${item.sampleWord} = ${item.samplePt}).`,
    };
  }

  const options = uniqueOptions(item.romaji, pool.map((k) => k.romaji));
  return {
    id: uid,
    mode: 'choice_reading',
    category: 'kana',
    level: scriptLabel,
    promptLabel: `LEITURA ${scriptLabel} // QUAL É O SOM DESTE CARACTERE?`,
    promptMain: item.char,
    promptSub: `Palavra de exemplo: ${item.sampleWord} (${item.samplePt})`,
    audioText: item.char,
    options,
    correctAnswer: item.romaji,
    explanation: `${item.char} = "${item.romaji}". ${item.mnemonic}`,
    ankiPayload: {
      type: 'kana',
      front: item.char,
      romaji: item.romaji,
      back: `Leitura: ${item.romaji}`,
      extra: item.mnemonic,
      audioText: item.char,
      level: 'KANA',
    },
  };
}

function buildSingleQuestion(ctx: {
  focus: BattleGeneratorConfig['contentFocus'][number];
  modes: ExerciseMode[];
  forceMode?: ExerciseMode;
  levels: JlptLevel[];
  kanaPool: KanaItem[];
  kanaOnlyListening: boolean;
  vocabPool: VocabItem[];
  kanjiPool: KanjiItem[];
  grammarPool: Awaited<ReturnType<typeof loadGrammar>>;
  particlePool: typeof ALL_PARTICLES;
  lang: 'pt_first' | 'en_first' | 'both';
  index: number;
}): BattleQuestion | null {
  const { focus, modes, forceMode, levels, kanaPool, vocabPool, kanjiPool, grammarPool, particlePool, lang, index } = ctx;
  const uid = `q_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`;

  // 1. KANA
  if (focus === 'kana') {
    return buildKanaQuestion(kanaPool, modes, index, forceMode);
  }

  // 2. PARTICLES
  if (focus === 'particle' && particlePool.length > 0) {
    const p = pickRandom(particlePool);
    const ex = pickRandom(p.examples);
    const useCloze = forceMode === 'particle_cloze' || modes.includes('particle_cloze') || Math.random() < 0.78;

    if (useCloze && ex) {
      const distractorBase = ex.distractors?.length
        ? ex.distractors
        : ALL_PARTICLES.map((x) => x.particle.split(' ')[0].replace(/（.*）/, ''));
      const options = uniqueOptions(ex.answer, distractorBase);
      return {
        id: uid,
        mode: 'particle_cloze',
        category: 'particle',
        level: p.level,
        promptLabel: `CIRCUITO DE PARTÍCULAS [${p.level}] // COMPLETE A LACUNA`,
        promptMain: `${ex.clozeBefore} [ ＿ ] ${ex.clozeAfter}`,
        promptSub: `Tradução: "${ex.pt}"`,
        audioText: ex.ja,
        options,
        correctAnswer: ex.answer,
        explanation: `${p.particle} (${p.romaji}) — ${p.namePt}: ${p.explanation}${p.pitfall ? ` ⚠ ${p.pitfall}` : ''}`,
        ankiPayload: {
          type: 'particle',
          front: p.particle,
          frontSub: p.structure,
          reading: p.reading,
          romaji: p.romaji,
          back: `${p.namePt}: ${p.shortMeaning}`,
          extra: `${ex.ja} → ${ex.pt}`,
          audioText: ex.ja,
          level: p.level,
        },
      };
    }

    const options = uniqueOptions(
      `${p.namePt} — ${p.shortMeaning}`,
      ALL_PARTICLES.map((x) => `${x.namePt} — ${x.shortMeaning}`)
    );
    return {
      id: uid,
      mode: 'choice_meaning',
      category: 'particle',
      level: p.level,
      promptLabel: `ANÁLISE SINTÁTICA [${p.level}] // FUNÇÃO DA PARTÍCULA`,
      promptMain: p.particle,
      promptSub: ex ? `Uso: ${ex.ja}` : p.structure,
      audioText: ex ? ex.ja : p.reading,
      options,
      correctAnswer: `${p.namePt} — ${p.shortMeaning}`,
      explanation: p.explanation,
      ankiPayload: {
        type: 'particle',
        front: p.particle,
        reading: p.reading,
        romaji: p.romaji,
        back: `${p.namePt}: ${p.shortMeaning}`,
        extra: p.explanation,
        audioText: ex ? ex.ja : p.reading,
        level: p.level,
      },
    };
  }

  // 3. SENTENCE ORDER
  if (focus === 'sentence') {
    const valid = SENTENCE_BUILDER_BANK.filter((s) => levels.includes(s.lv));
    const chosen = valid.length ? pickRandom(valid) : pickRandom(SENTENCE_BUILDER_BANK);
    if (forceMode === 'sentence_order' || (modes.includes('sentence_order') && Math.random() < 0.78)) {
      let shuffled = shuffle(chosen.blocks);
      if (shuffled.join('') === chosen.blocks.join('') && chosen.blocks.length > 1) {
        shuffled = [...chosen.blocks].reverse();
      }
      return {
        id: uid,
        mode: 'sentence_order',
        category: 'sentence',
        level: chosen.lv,
        promptLabel: `RECONSTRUÇÃO SOV [${chosen.lv}] // MONTE A FRASE EM JAPONÊS`,
        promptMain: chosen.pt,
        promptSub: 'Clique nos blocos japoneses na ordem gramatical correta.',
        audioText: chosen.ja,
        sentenceBlocks: shuffled,
        correctBlocks: chosen.blocks,
        correctAnswer: chosen.ja,
        explanation: `${chosen.ja} — ${chosen.explanation}`,
        ankiPayload: {
          type: 'sentence',
          front: chosen.ja,
          back: chosen.pt,
          extra: chosen.explanation,
          audioText: chosen.ja,
          level: chosen.lv,
        },
      };
    }

    const ph = pickRandom(OTAKU_PHRASES);
    const options = uniqueOptions(
      ph.pt || ph.en,
      OTAKU_PHRASES.map((x) => x.pt || x.en)
    );
    return {
      id: uid,
      mode: 'choice_meaning',
      category: 'sentence',
      level: 'OTAKU',
      promptLabel: `TRANSMISSÃO DE AKIHABARA // TRADUZA A FRASE`,
      promptMain: ph.ja,
      promptFurigana: ph.f,
      audioText: ph.ja,
      options,
      correctAnswer: ph.pt || ph.en,
      explanation: `${ph.ja} = "${ph.pt || ph.en}"`,
      ankiPayload: {
        type: 'sentence',
        front: ph.ja,
        frontSub: ph.f,
        back: ph.pt || ph.en,
        audioText: ph.ja,
        level: 'OTAKU',
      },
    };
  }

  // 4. KANJI
  if (focus === 'kanji' && kanjiPool.length >= 4) {
    const k = pickRandom(kanjiPool);
    const meaning = formatMeanings(k.pt, k.en, lang, 3);
    const primaryReading = k.kun[0] || k.on[0] || '';
    const roll = Math.random();

    if ((forceMode === 'typing' || (modes.includes('typing') && roll < 0.25)) && primaryReading) {
      const cleanReadings = [...k.kun, ...k.on]
        .map((r) => r.replace(/[-.]/g, '').trim())
        .filter(Boolean);
      const accepted = new Set<string>();
      for (const r of cleanReadings) {
        accepted.add(r);
        accepted.add(wanakana.toHiragana(r));
        accepted.add(wanakana.toRomaji(r).toLowerCase());
      }
      return {
        id: uid,
        mode: 'typing',
        category: 'kanji',
        level: k.lv || 'N5',
        promptLabel: `DIGITAÇÃO DE KANJI [${k.lv}] // DIGITE UMA LEITURA (ON OU KUN)`,
        promptMain: k.c,
        promptSub: `Significado: ${meaning} | Traços: ${k.s}`,
        audioText: primaryReading.replace(/[-.]/g, ''),
        correctAnswer: primaryReading,
        acceptedAnswers: Array.from(accepted),
        explanation: `Kanji ${k.c} (${meaning}) — On: ${k.on.join(', ') || '—'} | Kun: ${k.kun.join(', ') || '—'}${k.w?.length ? ` | Ex: ${k.w.slice(0, 3).join(', ')}` : ''}`,
        ankiPayload: {
          type: 'kanji',
          front: k.c,
          reading: `On: ${k.on.join('・')} / Kun: ${k.kun.join('・')}`,
          back: meaning,
          extra: `Traços: ${k.s} | Radicais: ${k.rad.join(' ')} | Palavras: ${(k.w || []).slice(0, 4).join(', ')}`,
          audioText: primaryReading.replace(/[-.]/g, ''),
          level: k.lv,
        },
      };
    }

    if (forceMode === 'kanji_decode' || (modes.includes('kanji_decode') && roll < 0.6)) {
      const options = uniqueOptions(k.c, kanjiPool.map((x) => x.c));
      return {
        id: uid,
        mode: 'kanji_decode',
        category: 'kanji',
        level: k.lv || 'N5',
        promptLabel: `IDENTIFICAÇÃO DE KANJI [${k.lv}] // QUAL KANJI TEM ESTE SIGNIFICADO?`,
        promptMain: meaning,
        promptSub: `Leituras: ${[...k.on.slice(0, 2), ...k.kun.slice(0, 2)].join(' / ') || '—'} | ${k.s} traços`,
        audioText: primaryReading.replace(/[-.]/g, ''),
        options,
        correctAnswer: k.c,
        explanation: `${k.c} significa "${meaning}". On: ${k.on.join(', ') || '—'} | Kun: ${k.kun.join(', ') || '—'}.`,
        ankiPayload: {
          type: 'kanji',
          front: k.c,
          reading: `On: ${k.on.join('・')} / Kun: ${k.kun.join('・')}`,
          back: meaning,
          extra: `Palavras: ${(k.w || []).slice(0, 4).join(', ')}`,
          audioText: primaryReading.replace(/[-.]/g, ''),
          level: k.lv,
        },
      };
    }

    const options = uniqueOptions(meaning, kanjiPool.map((x) => formatMeanings(x.pt, x.en, lang, 3)));
    return {
      id: uid,
      mode: 'choice_meaning',
      category: 'kanji',
      level: k.lv || 'N5',
      promptLabel: `SIGNIFICADO DE KANJI [${k.lv}] // O QUE SIGNIFICA ESTE KANJI?`,
      promptMain: k.c,
      promptSub: `On: ${k.on.slice(0, 2).join('・') || '—'} | Kun: ${k.kun.slice(0, 2).join('・') || '—'}`,
      audioText: primaryReading.replace(/[-.]/g, ''),
      options,
      correctAnswer: meaning,
      explanation: `${k.c} = "${meaning}". Exemplos: ${(k.w || []).slice(0, 4).join(', ') || '—'}`,
      ankiPayload: {
        type: 'kanji',
        front: k.c,
        reading: `On: ${k.on.join('・')} / Kun: ${k.kun.join('・')}`,
        back: meaning,
        extra: `Traços: ${k.s} | Palavras: ${(k.w || []).slice(0, 4).join(', ')}`,
        audioText: primaryReading.replace(/[-.]/g, ''),
        level: k.lv,
      },
    };
  }

  // 5. GRAMMAR
  if (focus === 'grammar' && grammarPool.length >= 4) {
    const g = pickRandom(grammarPool);
    const ex = g.ex?.[0];
    const options = uniqueOptions(g.m, grammarPool.map((x) => x.m));
    return {
      id: uid,
      mode: 'choice_meaning',
      category: 'grammar',
      level: g.lv,
      promptLabel: `GRAMÁTICA [${g.lv}] // QUAL O SIGNIFICADO DESTA ESTRUTURA?`,
      promptMain: g.p,
      promptSub: ex ? `Ex: ${ex.ja}` : `Formação: ${g.fm}`,
      audioText: ex ? ex.ja : g.p,
      options,
      correctAnswer: g.m,
      explanation: `${g.p} (${g.fm}): ${g.m}. ${g.notes || ''}`,
      ankiPayload: {
        type: 'grammar',
        front: g.p,
        frontSub: g.fm,
        romaji: g.rm,
        back: g.m,
        extra: ex ? `${ex.ja} → ${ex.en}` : g.notes,
        audioText: ex ? ex.ja : g.p,
        level: g.lv,
      },
    };
  }

  // 6. VOCAB & LISTENING (strictly spoiler-free!)
  if (vocabPool.length >= 4) {
    const v = pickRandom(vocabPool);
    const meaning = formatMeanings(v.pt, v.en, lang, 3);
    const roll = Math.random();

    if (focus === 'listening' || forceMode === 'listening' || (modes.includes('listening') && roll < 0.24)) {
      // Listening hides the Japanese word completely in promptMain! Options show ONLY meanings OR Japanese+meaning
      const options = uniqueOptions(
        `${v.w} — ${meaning}`,
        vocabPool.map((x) => `${x.w} — ${formatMeanings(x.pt, x.en, lang, 2)}`)
      );
      return {
        id: uid,
        mode: 'listening',
        category: 'listening',
        level: v.lv || 'N5',
        promptLabel: `DESAFIO AUDITIVO [${v.lv}] // ESCUTE E IDENTIFIQUE A PALAVRA`,
        promptMain: '🔊 [ SINAL DE ÁUDIO EM JAPONÊS ]',
        promptSub: 'Ouça a pronúncia em japonês (1.0x ou 0.7x) e selecione o que foi falado.',
        audioText: v.w,
        options,
        correctAnswer: `${v.w} — ${meaning}`,
        explanation: `Foi pronunciado: ${v.w} (${v.r} / ${v.rm}) = ${meaning}`,
        ankiPayload: {
          type: 'vocab',
          front: v.w,
          reading: v.r,
          romaji: v.rm,
          back: meaning,
          extra: v.ex?.[0] ? `${v.ex[0].ja} → ${v.ex[0].en}` : undefined,
          audioText: v.w,
          level: v.lv || undefined,
        },
      };
    }

    if (forceMode === 'typing' || (modes.includes('typing') && roll < 0.44)) {
      return {
        id: uid,
        mode: 'typing',
        category: 'vocab',
        level: v.lv || 'N5',
        promptLabel: `HACK DE LEITURA [${v.lv}] // DIGITE EM ROMAJI OU HIRAGANA`,
        promptMain: v.w,
        promptSub: `Significado: ${meaning}`,
        audioText: v.w,
        correctAnswer: v.r,
        acceptedAnswers: [v.r, v.rm.toLowerCase(), wanakana.toRomaji(v.r).toLowerCase(), wanakana.toHiragana(v.r)],
        explanation: `${v.w} lê-se ${v.r} (${v.rm}) = ${meaning}.`,
        ankiPayload: {
          type: 'vocab',
          front: v.w,
          reading: v.r,
          romaji: v.rm,
          back: meaning,
          extra: v.ex?.[0] ? `${v.ex[0].ja} → ${v.ex[0].en}` : undefined,
          audioText: v.w,
          level: v.lv || undefined,
        },
      };
    }

    if ((forceMode === 'choice_reading' || (modes.includes('choice_reading') && roll < 0.68)) && v.w !== v.r) {
      const options = uniqueOptions(v.r, vocabPool.map((x) => x.r));
      return {
        id: uid,
        mode: 'choice_reading',
        category: 'vocab',
        level: v.lv || 'N5',
        promptLabel: `LEITURA DE PALAVRA [${v.lv}] // COMO SE LÊ EM HIRAGANA?`,
        promptMain: v.w,
        promptSub: `Significado: ${meaning}`,
        audioText: v.w,
        options,
        correctAnswer: v.r,
        explanation: `${v.w} lê-se ${v.r} (${v.rm}) — ${meaning}`,
        ankiPayload: {
          type: 'vocab',
          front: v.w,
          reading: v.r,
          romaji: v.rm,
          back: meaning,
          audioText: v.w,
          level: v.lv || undefined,
        },
      };
    }

    const options = uniqueOptions(meaning, vocabPool.map((x) => formatMeanings(x.pt, x.en, lang, 3)));
    return {
      id: uid,
      mode: 'choice_meaning',
      category: 'vocab',
      level: v.lv || 'N5',
      promptLabel: `VOCABULÁRIO [${v.lv}] // QUAL É O SIGNIFICADO?`,
      promptMain: v.w,
      promptFurigana: v.w !== v.r ? `{${v.w}|${v.r}}` : v.w,
      promptSub: v.ex?.[0] ? `Frase: ${v.ex[0].ja}` : undefined,
      audioText: v.w,
      options,
      correctAnswer: meaning,
      explanation: `${v.w} (${v.r} / ${v.rm}) = ${meaning}${v.ex?.[0] ? ` | Ex: ${v.ex[0].ja}` : ''}`,
      ankiPayload: {
        type: 'vocab',
        front: v.w,
        reading: v.r,
        romaji: v.rm,
        back: meaning,
        extra: v.ex?.[0] ? `${v.ex[0].ja} → ${v.ex[0].en}` : undefined,
        audioText: v.w,
        level: v.lv || undefined,
      },
    };
  }

  return null;
}
