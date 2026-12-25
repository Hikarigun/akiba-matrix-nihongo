import React, { useEffect, useMemo, useState } from 'react';
import * as wanakana from 'wanakana';
import {
  Search,
  Volume2,
  BookPlus,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  GrammarItem,
  JlptLevel,
  KanaItem,
  KanjiItem,
  ParticleCategory,
  SentenceItem,
  VocabItem,
} from '../types';
import {
  formatMeanings,
  loadAllKanji,
  loadGrammar,
  loadKanjiJlpt,
  loadSentences,
  loadVocabLevel,
} from '../services/dataLoader';
import { ALL_PARTICLES } from '../data/particles';
import {
  HIRAGANA_BASIC,
  HIRAGANA_DAKUTEN,
  HIRAGANA_YOON,
  KATAKANA_BASIC,
  KATAKANA_DAKUTEN,
  KATAKANA_EXTENDED,
  KATAKANA_YOON,
} from '../data/kana';
import {
  ADJECTIVE_RULES,
  JAPANESE_COUNTERS,
  VERB_CONJUGATIONS,
} from '../data/conjugationAndCounters';
import {
  JLPT_EXAM_TRAPS,
  KEIGO_TABLE,
  ONOMATOPOEIA_LIST,
} from '../data/extraContent';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';
import { FuriganaText, KanjiDrawCanvas } from '../components/FuriganaText';

type EncTab = 'vocab' | 'kanji' | 'particles' | 'grammar' | 'sentences' | 'kana' | 'guides' | 'keigo';

const PAGE_SIZE = 48;

export const EncyclopediaPage: React.FC = () => {
  const { state, addAnkiCard } = useGame();
  const [tab, setTab] = useState<EncTab>('vocab');
  const [query, setQuery] = useState('');
  const [jlptFilter, setJlptFilter] = useState<JlptLevel | 'ALL'>('N5');
  const [page, setPage] = useState(1);

  // Loaded datasets
  const [vocabList, setVocabList] = useState<VocabItem[]>([]);
  const [vocabLoading, setVocabLoading] = useState(false);

  const [kanjiList, setKanjiList] = useState<KanjiItem[]>([]);
  const [kanjiScope, setKanjiScope] = useState<'jlpt' | 'all'>('jlpt');
  const [kanjiLoading, setKanjiLoading] = useState(false);
  const [selectedKanji, setSelectedKanji] = useState<KanjiItem | null>(null);

  const [particleCat, setParticleCat] = useState<ParticleCategory | 'all'>('all');
  const [grammarList, setGrammarList] = useState<GrammarItem[]>([]);
  const [sentencesList, setSentencesList] = useState<SentenceItem[]>([]);
  const [sentenceFilter, setSentenceFilter] = useState<'OTAKU' | JlptLevel | 'ALL'>('OTAKU');

  const [kanaScript, setKanaScript] = useState<'hiragana' | 'katakana'>('hiragana');
  const [selectedKana, setSelectedKana] = useState<KanaItem>(HIRAGANA_BASIC[0]);

  useEffect(() => {
    setPage(1);
  }, [tab, query, jlptFilter, kanjiScope, particleCat, sentenceFilter]);

  // Load Vocab when tab === 'vocab'
  useEffect(() => {
    if (tab !== 'vocab') return;
    let alive = true;
    setVocabLoading(true);
    const levels: JlptLevel[] =
      jlptFilter === 'ALL' ? ['N5', 'N4', 'N3', 'N2', 'N1'] : [jlptFilter];
    Promise.all(levels.map((lv) => loadVocabLevel(lv))).then((chunks) => {
      if (!alive) return;
      setVocabList(chunks.flat());
      setVocabLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tab, jlptFilter]);

  // Load Kanji when tab === 'kanji'
  useEffect(() => {
    if (tab !== 'kanji') return;
    let alive = true;
    setKanjiLoading(true);
    const loader = kanjiScope === 'all' ? loadAllKanji : loadKanjiJlpt;
    loader().then((data) => {
      if (!alive) return;
      setKanjiList(data);
      setKanjiLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [tab, kanjiScope]);

  // Load Grammar
  useEffect(() => {
    if (tab !== 'grammar' || grammarList.length > 0) return;
    loadGrammar().then(setGrammarList);
  }, [tab, grammarList.length]);

  // Load Sentences
  useEffect(() => {
    if (tab !== 'sentences' || sentencesList.length > 0) return;
    loadSentences().then(setSentencesList);
  }, [tab, sentencesList.length]);

  const qNorm = query.trim().toLowerCase();
  const qKana = useMemo(() => (qNorm && /^[a-z\s'-]+$/i.test(qNorm) ? wanakana.toHiragana(qNorm) : ''), [qNorm]);

  const filteredVocab = useMemo(() => {
    if (!qNorm) return vocabList;
    return vocabList.filter(
      (v) =>
        v.w.includes(qNorm) ||
        v.r.includes(qNorm) ||
        (qKana && v.r.includes(qKana)) ||
        v.rm.toLowerCase().includes(qNorm) ||
        v.pt.some((m) => m.toLowerCase().includes(qNorm)) ||
        v.en.some((m) => m.toLowerCase().includes(qNorm))
    );
  }, [vocabList, qNorm, qKana]);

  const filteredKanji = useMemo(() => {
    let base = kanjiList;
    if (kanjiScope === 'jlpt' && jlptFilter !== 'ALL') {
      base = base.filter((k) => k.lv === jlptFilter);
    }
    if (!qNorm) return base;
    return base.filter(
      (k) =>
        k.c.includes(qNorm) ||
        k.pt.some((m) => m.toLowerCase().includes(qNorm)) ||
        k.en.some((m) => m.toLowerCase().includes(qNorm)) ||
        k.on.some((r) => r.includes(qNorm) || wanakana.toRomaji(r).toLowerCase().includes(qNorm)) ||
        k.kun.some((r) => r.includes(qNorm) || wanakana.toRomaji(r).toLowerCase().includes(qNorm)) ||
        k.rad.includes(qNorm)
    );
  }, [kanjiList, kanjiScope, jlptFilter, qNorm]);

  const filteredParticles = useMemo(() => {
    return ALL_PARTICLES.filter((p) => {
      if (particleCat !== 'all' && p.category !== particleCat) return false;
      if (jlptFilter !== 'ALL' && p.level !== jlptFilter) return false;
      if (!qNorm) return true;
      return (
        p.particle.includes(qNorm) ||
        p.romaji.toLowerCase().includes(qNorm) ||
        p.namePt.toLowerCase().includes(qNorm) ||
        p.shortMeaning.toLowerCase().includes(qNorm) ||
        p.explanation.toLowerCase().includes(qNorm)
      );
    });
  }, [particleCat, jlptFilter, qNorm]);

  const filteredGrammar = useMemo(() => {
    return grammarList.filter((g) => {
      if (jlptFilter !== 'ALL' && g.lv !== jlptFilter) return false;
      if (!qNorm) return true;
      return (
        g.p.includes(qNorm) ||
        g.rm.toLowerCase().includes(qNorm) ||
        g.m.toLowerCase().includes(qNorm) ||
        g.notes.toLowerCase().includes(qNorm)
      );
    });
  }, [grammarList, jlptFilter, qNorm]);

  const filteredSentences = useMemo(() => {
    let base = sentencesList;
    if (sentenceFilter !== 'ALL') {
      base = base.filter((s) => s.lv === sentenceFilter);
    }
    if (!qNorm) return base;
    return base.filter(
      (s) =>
        s.ja.includes(qNorm) ||
        s.en.toLowerCase().includes(qNorm) ||
        (s.pt && s.pt.toLowerCase().includes(qNorm)) ||
        s.kw.includes(qNorm)
    );
  }, [sentencesList, sentenceFilter, qNorm]);

  const paginate = <T,>(items: T[]) => {
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const slice = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    return { slice, totalPages, safePage };
  };

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="matrix-panel-bright p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ ENCICLOPÉDIA NEURAL // BASE COMPLETA OFFLINE ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text">
              BANCO DE DADOS NIHONGO
            </h1>
          </div>
          <div className="text-[11px] text-[#00ff41]/75 text-right">
            7.811 Vocab JLPT • 12.633 Kanjis • 55+ Partículas • 526 Gramáticas • 14.170 Frases
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['vocab', 'VOCABULÁRIO (7.8k)'],
              ['kanji', 'KANJIS (12.6k)'],
              ['particles', `PARTÍCULAS (${ALL_PARTICLES.length})`],
              ['grammar', 'GRAMÁTICA (526)'],
              ['sentences', 'FRASES (14.1k)'],
              ['kana', 'KANA (226)'],
              ['guides', 'CONJUGAÇÕES & CONTADORES'],
              ['keigo', 'KEIGO, ONOMATOPEIAS & PROVAS'],
            ] as [EncTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setTab(id);
                if (id === 'particles') setJlptFilter('ALL');
              }}
              className={`px-3 py-2 text-xs font-bold uppercase ${
                tab === id ? 'matrix-btn-solid' : 'matrix-btn'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Search & Filter Row (when applicable) */}
        {tab !== 'kana' && tab !== 'guides' && tab !== 'keigo' && (
          <div className="flex flex-col md:flex-row gap-3 pt-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#00ff41]/60" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar em japonês, romaji, português ou inglês..."
                className="w-full bg-[#010901] border border-[#00ff41]/55 pl-9 pr-3 py-2 text-sm text-[#00ff41] focus:outline-none focus:border-[#00ff41]"
              />
            </div>

            {tab !== 'sentences' ? (
              <div className="flex flex-wrap gap-1">
                {(['ALL', 'N5', 'N4', 'N3', 'N2', 'N1'] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setJlptFilter(lv);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-bold ${
                      jlptFilter === lv ? 'matrix-btn-solid' : 'matrix-btn'
                    }`}
                  >
                    {lv === 'ALL' ? 'TODOS' : lv}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1">
                {(['OTAKU', 'N5', 'N4', 'N3', 'N2', 'N1', 'ALL'] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setSentenceFilter(lv);
                    }}
                    className={`px-2.5 py-1.5 text-xs font-bold ${
                      sentenceFilter === lv ? 'matrix-btn-solid' : 'matrix-btn'
                    }`}
                  >
                    {lv === 'OTAKU' ? '★ OTAKU PT-BR' : lv === 'ALL' ? 'TODAS' : lv}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ======================== TAB: VOCAB ======================== */}
      {tab === 'vocab' && (() => {
        const { slice, totalPages, safePage } = paginate(filteredVocab);
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-[#00ff41]/75">
              <span>
                {vocabLoading ? 'Carregando banco léxico...' : `${filteredVocab.length.toLocaleString()} palavras encontradas`}
              </span>
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {slice.map((v) => {
                const meaning = formatMeanings(v.pt, v.en, state.settings.meaningLang, 4);
                return (
                  <div key={v.id} className="matrix-panel p-4 flex flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-jp text-2xl font-bold text-[#7dff9b]">{v.w}</div>
                          <div className="text-xs text-[#00ff41]/80 font-jp">
                            {v.r} {state.settings.showRomaji && <span className="font-mono opacity-70">({v.rm})</span>}
                          </div>
                        </div>
                        <span className="flex items-center gap-1 shrink-0">
                          {v.core && (
                            <span className="text-[9px] bg-[#00ff41] text-[#020802] font-extrabold px-1 py-0.5">
                              ★ TOP
                            </span>
                          )}
                          <span className="text-[10px] border border-[#00ff41]/45 px-1.5 py-0.5 font-bold">
                            {v.lv}
                          </span>
                        </span>
                      </div>
                      <div className="text-sm text-[#00ff41] pt-1">{meaning}</div>
                      {v.pt.length > 0 && v.en.length > 0 && state.settings.meaningLang === 'pt_first' && (
                        <div className="text-[11px] text-[#00ff41]/55">EN: {v.en.slice(0, 3).join('; ')}</div>
                      )}
                      {v.ex?.[0] && (
                        <div className="mt-2 pt-2 border-t border-[#00ff41]/20 text-xs space-y-0.5">
                          <div className="text-[#7dff9b]/90">
                            <FuriganaText text={v.ex[0].f} showFurigana={state.settings.showFurigana} />
                          </div>
                          <div className="text-[11px] text-[#00ff41]/65">{v.ex[0].en}</div>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#00ff41]/15">
                      <button
                        type="button"
                        onClick={() => audioEngine.speakJapanese(v.w)}
                        className="matrix-btn px-2.5 py-1 text-[11px] flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> OUVIR
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          addAnkiCard({
                            type: 'vocab',
                            front: v.w,
                            reading: v.r,
                            romaji: v.rm,
                            back: meaning,
                            extra: v.ex?.[0] ? `${v.ex[0].ja} → ${v.ex[0].en}` : undefined,
                            audioText: v.w,
                            level: v.lv || undefined,
                          })
                        }
                        className="matrix-btn px-2.5 py-1 text-[11px] flex items-center gap-1"
                      >
                        <BookPlus className="w-3.5 h-3.5" /> + ANKI
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>
          </div>
        );
      })()}

      {/* ======================== TAB: KANJI (12.633!) ======================== */}
      {tab === 'kanji' && (() => {
        const { slice, totalPages, safePage } = paginate(filteredKanji);
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setKanjiScope('jlpt')}
                  className={`px-3 py-1.5 font-bold ${kanjiScope === 'jlpt' ? 'matrix-btn-solid' : 'matrix-btn'}`}
                >
                  JLPT N5–N1 (2.383)
                </button>
                <button
                  type="button"
                  onClick={() => setKanjiScope('all')}
                  className={`px-3 py-1.5 font-bold ${kanjiScope === 'all' ? 'matrix-btn-solid' : 'matrix-btn'}`}
                >
                  KANJIDIC2 COMPLETO (12.633)
                </button>
                <span className="text-[#00ff41]/70">
                  {kanjiLoading ? 'Carregando...' : `${filteredKanji.length.toLocaleString()} kanjis`}
                </span>
              </div>
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5">
              {slice.map((k) => {
                const mean = (k.pt[0] || k.en[0] || '—').slice(0, 18);
                return (
                  <button
                    key={k.c}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setSelectedKanji(k);
                    }}
                    className="matrix-panel hover:border-[#00ff41] hover:bg-[#062208] p-3 text-center transition-all flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <div className="w-full flex justify-between text-[9px] text-[#00ff41]/60">
                      <span>{k.lv || `G${k.g ?? '-'}`}</span>
                      <span>{k.s}t</span>
                    </div>
                    <div className="font-jp text-4xl font-bold text-[#7dff9b] leading-none my-1">
                      {k.c}
                    </div>
                    <div className="text-[11px] truncate w-full text-[#00ff41]/85">{mean}</div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>

            {/* Kanji Detail + Writing Practice Canvas Modal */}
            {selectedKanji && (
              <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
                <div className="matrix-panel-bright w-full max-w-2xl max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-[#00ff41]/30 pb-2">
                    <span className="text-xs uppercase tracking-widest text-[#7dff9b]">
                      [ INSPEÇÃO DE KANJI // {selectedKanji.lv || 'KANJIDIC2'} • {selectedKanji.s} TRAÇOS ]
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedKanji(null)}
                      className="matrix-btn p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
                    {/* Writing Practice Canvas */}
                    <div className="space-y-2 text-center shrink-0">
                      <div className="text-[11px] text-[#7dff9b] uppercase">LOUSA DE PRÁTICA (DESENHE!)</div>
                      <KanjiDrawCanvas kanji={selectedKanji.c} size={184} />
                    </div>

                    {/* Metadata */}
                    <div className="flex-1 space-y-3 w-full">
                      <div className="flex items-center gap-3">
                        <div className="font-jp text-6xl font-black glow-text">{selectedKanji.c}</div>
                        <div className="space-y-1 text-xs">
                          {selectedKanji.lv && (
                            <span className="inline-block bg-[#00ff41] text-[#020802] font-bold px-2 py-0.5">
                              JLPT {selectedKanji.lv}
                            </span>
                          )}
                          <div>Traços: <strong>{selectedKanji.s}</strong></div>
                          {selectedKanji.g && <div>Série escolar JP: <strong>{selectedKanji.g}º ano</strong></div>}
                          {selectedKanji.f && <div>Frequência em jornais: <strong>#{selectedKanji.f}</strong></div>}
                        </div>
                      </div>

                      {selectedKanji.pt.length > 0 && (
                        <div>
                          <div className="text-[11px] text-[#7dff9b] uppercase">SIGNIFICADOS (PT):</div>
                          <div className="text-sm font-bold">{selectedKanji.pt.join(', ')}</div>
                        </div>
                      )}
                      {selectedKanji.en.length > 0 && (
                        <div>
                          <div className="text-[11px] text-[#7dff9b] uppercase">SIGNIFICADOS (EN):</div>
                          <div className="text-sm text-[#00ff41]/85">{selectedKanji.en.join(', ')}</div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="border border-[#00ff41]/30 p-2.5 bg-[#020c02]">
                          <div className="text-[#7dff9b] font-bold mb-1">ON'YOMI (音読み)</div>
                          <div className="font-jp text-sm">{selectedKanji.on.join('・') || '—'}</div>
                        </div>
                        <div className="border border-[#00ff41]/30 p-2.5 bg-[#020c02]">
                          <div className="text-[#7dff9b] font-bold mb-1">KUN'YOMI (訓読み)</div>
                          <div className="font-jp text-sm">{selectedKanji.kun.join('・') || '—'}</div>
                        </div>
                      </div>

                      {selectedKanji.rad.length > 0 && (
                        <div className="text-xs">
                          <span className="text-[#7dff9b]">RADICAIS / COMPONENTES: </span>
                          <span className="font-jp text-base tracking-widest">{selectedKanji.rad.join('  ')}</span>
                        </div>
                      )}

                      {selectedKanji.w && selectedKanji.w.length > 0 && (
                        <div className="text-xs space-y-1">
                          <div className="text-[#7dff9b]">PALAVRAS COMPOSTAS:</div>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedKanji.w.map((word) => (
                              <button
                                key={word}
                                type="button"
                                onClick={() => audioEngine.speakJapanese(word)}
                                className="matrix-btn px-2 py-1 font-jp text-sm flex items-center gap-1"
                              >
                                {word} <Volume2 className="w-3 h-3" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() =>
                            audioEngine.speakJapanese(
                              (selectedKanji.kun[0] || selectedKanji.on[0] || selectedKanji.c).replace(/[-.]/g, '')
                            )
                          }
                          className="matrix-btn px-3 py-2 text-xs flex items-center gap-1.5"
                        >
                          <Volume2 className="w-4 h-4" /> OUVIR LEITURA
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            addAnkiCard({
                              type: 'kanji',
                              front: selectedKanji.c,
                              reading: `On: ${selectedKanji.on.join('・')} / Kun: ${selectedKanji.kun.join('・')}`,
                              back: formatMeanings(selectedKanji.pt, selectedKanji.en, state.settings.meaningLang, 4),
                              extra: `Traços: ${selectedKanji.s} | Radicais: ${selectedKanji.rad.join(' ')} | Palavras: ${(selectedKanji.w || []).join(', ')}`,
                              audioText: (selectedKanji.kun[0] || selectedKanji.on[0] || selectedKanji.c).replace(/[-.]/g, ''),
                              level: selectedKanji.lv,
                            })
                          }
                          className="matrix-btn-solid px-4 py-2 text-xs flex items-center gap-1.5"
                        >
                          <BookPlus className="w-4 h-4" /> ADICIONAR AO ANKI
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ======================== TAB: PARTICLES ======================== */}
      {tab === 'particles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {(
              [
                ['all', `TODAS (${ALL_PARTICLES.length})`],
                ['caso', 'CASO / ESTRUTURAIS'],
                ['topico', 'TÓPICO / ÊNFASE'],
                ['conjuncao', 'CONJUNÇÃO'],
                ['final', 'FINAIS DE FRASE'],
                ['limite', 'LIMITE / GRAU'],
                ['composta', 'COMPOSTAS (N3–N1)'],
              ] as [ParticleCategory | 'all', string][]
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setParticleCat(cat);
                }}
                className={`px-3 py-1.5 font-bold ${particleCat === cat ? 'matrix-btn-solid' : 'matrix-btn'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredParticles.map((p) => (
              <div key={p.id} className="matrix-panel p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="font-jp text-3xl font-black px-3 py-1.5 border border-[#00ff41] bg-[#041d06] text-[#7dff9b]">
                      {p.particle}
                    </div>
                    <div>
                      <div className="font-bold text-base text-[#7dff9b]">{p.namePt}</div>
                      <div className="text-xs text-[#00ff41]/75">
                        Romaji: <strong>{p.romaji}</strong> • {p.structure}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 bg-[#00ff41] text-[#020802] shrink-0">
                    {p.level}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-[#00ff41]/90 leading-relaxed">{p.explanation}</p>

                {p.pitfall && (
                  <div className="border-l-2 border-[#7dff9b] bg-[#062208] p-2.5 text-xs flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#7dff9b]" />
                    <span>
                      <strong className="text-[#7dff9b]">ARMADILHA COMUM:</strong> {p.pitfall}
                    </span>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  {p.examples.map((ex, i) => (
                    <div key={i} className="border border-[#00ff41]/25 bg-[#020b02] p-2.5 flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-sm text-[#7dff9b]">
                          <FuriganaText text={ex.f} showFurigana={state.settings.showFurigana} />
                        </div>
                        {state.settings.showRomaji && (
                          <div className="text-[11px] text-[#00ff41]/55">{ex.rm}</div>
                        )}
                        <div className="text-xs text-[#00ff41]/90">{ex.pt}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => audioEngine.speakJapanese(ex.ja)}
                        className="matrix-btn p-1.5 shrink-0"
                        title="Ouvir exemplo"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      addAnkiCard({
                        type: 'particle',
                        front: p.particle,
                        frontSub: p.structure,
                        reading: p.reading,
                        romaji: p.romaji,
                        back: `${p.namePt}: ${p.shortMeaning}`,
                        extra: p.examples[0] ? `${p.examples[0].ja} → ${p.examples[0].pt}` : p.explanation,
                        audioText: p.examples[0]?.ja || p.reading,
                        level: p.level,
                      })
                    }
                    className="matrix-btn px-3 py-1.5 text-xs flex items-center gap-1.5"
                  >
                    <BookPlus className="w-3.5 h-3.5" /> ADICIONAR PARTÍCULA AO ANKI
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================== TAB: GRAMMAR (526) ======================== */}
      {tab === 'grammar' && (() => {
        const { slice, totalPages, safePage } = paginate(filteredGrammar);
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span>{filteredGrammar.length} pontos gramaticais encontrados</span>
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {slice.map((g) => (
                <div key={g.id} className="matrix-panel p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-jp text-xl font-bold text-[#7dff9b]">{g.p}</div>
                      <div className="text-xs text-[#00ff41]/65">{g.rm} • {g.fm}</div>
                    </div>
                    <span className="text-[11px] font-bold border border-[#00ff41] px-2 py-0.5">{g.lv}</span>
                  </div>
                  <div className="text-sm font-bold">{g.m}</div>
                  {g.notes && <p className="text-xs text-[#00ff41]/80 leading-relaxed">{g.notes}</p>}
                  {g.ex.slice(0, 2).map((ex, i) => (
                    <div key={i} className="border-l-2 border-[#00ff41]/50 pl-2.5 py-1 text-xs flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[#7dff9b]">
                          <FuriganaText text={ex.f} showFurigana={state.settings.showFurigana} />
                        </div>
                        <div className="text-[#00ff41]/70">{ex.en}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => audioEngine.speakJapanese(ex.ja)}
                        className="matrix-btn p-1 shrink-0"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        addAnkiCard({
                          type: 'grammar',
                          front: g.p,
                          frontSub: g.fm,
                          romaji: g.rm,
                          back: g.m,
                          extra: g.ex[0] ? `${g.ex[0].ja} → ${g.ex[0].en}` : g.notes,
                          audioText: g.ex[0]?.ja || g.p,
                          level: g.lv,
                        })
                      }
                      className="matrix-btn px-2.5 py-1 text-[11px] flex items-center gap-1"
                    >
                      <BookPlus className="w-3.5 h-3.5" /> + ANKI
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>
          </div>
        );
      })()}

      {/* ======================== TAB: SENTENCES (14.170!) ======================== */}
      {tab === 'sentences' && (() => {
        const { slice, totalPages, safePage } = paginate(filteredSentences);
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span>{filteredSentences.length.toLocaleString()} frases encontradas</span>
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>
            <div className="space-y-2.5">
              {slice.map((s) => (
                <div key={s.id} className="matrix-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5 py-0.5">
                        {s.lv === 'OTAKU' ? `★ ${s.category || 'OTAKU'}` : s.lv}
                      </span>
                      <span className="text-[#00ff41]/60">Palavra-chave: {s.kw}</span>
                    </div>
                    <div className="text-lg text-[#7dff9b]">
                      <FuriganaText text={s.f} showFurigana={state.settings.showFurigana} />
                    </div>
                    {s.pt && <div className="text-sm font-bold text-[#00ff41]">{s.pt}</div>}
                    <div className="text-xs text-[#00ff41]/70">{s.en}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(s.ja, false)}
                      className="matrix-btn px-2.5 py-1.5 text-xs flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> 1x
                    </button>
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(s.ja, true)}
                      className="matrix-btn px-2 py-1.5 text-xs"
                    >
                      0.7x
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addAnkiCard({
                          type: 'sentence',
                          front: s.ja,
                          frontSub: s.f,
                          back: s.pt || s.en,
                          extra: s.pt ? `EN: ${s.en}` : undefined,
                          audioText: s.ja,
                          level: s.lv,
                        })
                      }
                      className="matrix-btn px-2.5 py-1.5 text-xs flex items-center gap-1"
                    >
                      <BookPlus className="w-3.5 h-3.5" /> + ANKI
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <PaginationBar page={safePage} totalPages={totalPages} onChange={setPage} />
            </div>
          </div>
        );
      })()}

      {/* ======================== TAB: INTERACTIVE KANA ======================== */}
      {tab === 'kana' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setKanaScript('hiragana');
                setSelectedKana(HIRAGANA_BASIC[0]);
              }}
              className={`px-4 py-2 text-xs font-bold ${kanaScript === 'hiragana' ? 'matrix-btn-solid' : 'matrix-btn'}`}
            >
              ひらがな HIRAGANA (104)
            </button>
            <button
              type="button"
              onClick={() => {
                setKanaScript('katakana');
                setSelectedKana(KATAKANA_BASIC[0]);
              }}
              className={`px-4 py-2 text-xs font-bold ${kanaScript === 'katakana' ? 'matrix-btn-solid' : 'matrix-btn'}`}
            >
              カタカナ KATAKANA (122)
            </button>
          </div>

          {/* Selected Kana Spotlight */}
          <div className="matrix-panel-bright p-5 flex flex-col sm:flex-row items-center gap-5">
            <div className="font-jp text-7xl font-black glow-text border border-[#00ff41] bg-[#020c02] w-28 h-28 flex items-center justify-center shrink-0">
              {selectedKana.char}
            </div>
            <div className="space-y-1.5 flex-1 text-center sm:text-left">
              <div className="text-xs uppercase tracking-widest text-[#7dff9b]">
                {selectedKana.type.toUpperCase()} • {selectedKana.group.toUpperCase()}
              </div>
              <div className="text-2xl font-extrabold">Romaji: "{selectedKana.romaji}"</div>
              <p className="text-xs sm:text-sm text-[#00ff41]/85">
                <Sparkles className="w-3.5 h-3.5 inline mr-1" />
                <strong>Mnemônico:</strong> {selectedKana.mnemonic}
              </p>
              <div className="text-xs text-[#7dff9b] font-jp">
                Exemplo: <strong>{selectedKana.sampleWord}</strong> ({selectedKana.samplePt})
              </div>
            </div>
            <div className="flex flex-col gap-2 shrink-0">
              <button
                type="button"
                onClick={() => audioEngine.speakJapanese(selectedKana.char)}
                className="matrix-btn-solid px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" /> OUVIR SOM
              </button>
              <button
                type="button"
                onClick={() => audioEngine.speakJapanese(selectedKana.sampleWord)}
                className="matrix-btn px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" /> OUVIR EXEMPLO
              </button>
            </div>
          </div>

          {[
            {
              title: 'BÁSICOS (46 GOJŪON)',
              list: kanaScript === 'hiragana' ? HIRAGANA_BASIC : KATAKANA_BASIC,
            },
            {
              title: 'DAKUTEN & HANDAKUTEN (゛/ ゜)',
              list: kanaScript === 'hiragana' ? HIRAGANA_DAKUTEN : KATAKANA_DAKUTEN,
            },
            {
              title: 'COMBINAÇÕES YŌON (きゃ・しゅ・ちょ)',
              list: kanaScript === 'hiragana' ? HIRAGANA_YOON : KATAKANA_YOON,
            },
            ...(kanaScript === 'katakana'
              ? [{ title: 'KATAKANA ESTENDIDO (SONS ESTRANGEIROS)', list: KATAKANA_EXTENDED }]
              : []),
          ].map((sec) => (
            <div key={sec.title} className="matrix-panel p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
                &gt; {sec.title}
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {sec.list.map((item) => (
                  <button
                    key={`${item.char}_${item.romaji}`}
                    type="button"
                    onClick={() => {
                      setSelectedKana(item);
                      audioEngine.speakJapanese(item.char);
                    }}
                    className={`p-2 text-center border transition-all cursor-pointer ${
                      selectedKana.char === item.char
                        ? 'bg-[#00ff41] text-[#020802] border-[#00ff41] font-bold'
                        : 'border-[#0f4f1f] bg-[#020b02] hover:border-[#00ff41]'
                    }`}
                  >
                    <div className="font-jp text-2xl leading-tight">{item.char}</div>
                    <div className="text-[11px] font-mono opacity-80">{item.romaji}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ======================== TAB: CONJUGATIONS & COUNTERS ======================== */}
      {tab === 'guides' && (
        <div className="space-y-6">
          {/* Verb Conjugation Matrix */}
          <div className="matrix-panel p-4 sm:p-5 space-y-3 overflow-x-auto">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#7dff9b]">
              &gt; TABELA COMPLETA DE CONJUGAÇÃO VERBAL (12 FORMAS ESSENCIAIS)
            </div>
            <table className="w-full text-left text-xs border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#00ff41]/50 text-[#7dff9b]">
                  <th className="py-2 pr-3">Forma</th>
                  <th className="py-2 pr-3">Uso Principal</th>
                  <th className="py-2 pr-3 font-jp">Godan (書く)</th>
                  <th className="py-2 pr-3 font-jp">Ichidan (食べる)</th>
                  <th className="py-2 pr-3 font-jp">する (Fazer)</th>
                  <th className="py-2 font-jp">来る (Vir)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff41]/15">
                {VERB_CONJUGATIONS.map((row) => (
                  <tr key={row.form} className="hover:bg-[#061e08]">
                    <td className="py-2.5 pr-3 font-bold">
                      {row.form} <span className="font-jp text-[#7dff9b] block text-[11px]">{row.jpName}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-[#00ff41]/80">{row.usage}</td>
                    <td className="py-2.5 pr-3 font-jp text-sm cursor-pointer hover:text-[#7dff9b]" onClick={() => audioEngine.speakJapanese(row.godanEx.split(' ')[0])}>{row.godanEx}</td>
                    <td className="py-2.5 pr-3 font-jp text-sm cursor-pointer hover:text-[#7dff9b]" onClick={() => audioEngine.speakJapanese(row.ichidanEx.split(' ')[0])}>{row.ichidanEx}</td>
                    <td className="py-2.5 pr-3 font-jp text-sm cursor-pointer hover:text-[#7dff9b]" onClick={() => audioEngine.speakJapanese(row.suruEx)}>{row.suruEx}</td>
                    <td className="py-2.5 font-jp text-sm cursor-pointer hover:text-[#7dff9b]" onClick={() => audioEngine.speakJapanese(row.kuruEx.split(' ')[0])}>{row.kuruEx}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Adjectives */}
          <div className="matrix-panel p-4 sm:p-5 space-y-3 overflow-x-auto">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#7dff9b]">
              &gt; FLEXÃO DE ADJETIVOS (い vs な)
            </div>
            <table className="w-full text-left text-xs border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[#00ff41]/50 text-[#7dff9b]">
                  <th className="py-2 pr-3">Tipo</th>
                  <th className="py-2 pr-3">Presente</th>
                  <th className="py-2 pr-3">Negativo</th>
                  <th className="py-2 pr-3">Passado</th>
                  <th className="py-2 pr-3">Passado Neg.</th>
                  <th className="py-2 pr-3">Forma-て</th>
                  <th className="py-2">Advérbio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff41]/15 font-jp">
                {ADJECTIVE_RULES.map((a) => (
                  <tr key={a.type}>
                    <td className="py-2.5 pr-3 font-mono font-bold">
                      {a.type}
                      <span className="block text-[11px] text-[#7dff9b] font-jp">{a.sample} = {a.meaning}</span>
                    </td>
                    <td className="py-2.5 pr-3">{a.present}</td>
                    <td className="py-2.5 pr-3">{a.negative}</td>
                    <td className="py-2.5 pr-3">{a.past}</td>
                    <td className="py-2.5 pr-3">{a.pastNeg}</td>
                    <td className="py-2.5 pr-3">{a.teForm}</td>
                    <td className="py-2.5">{a.adverb}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Japanese Counters */}
          <div className="matrix-panel p-4 sm:p-5 space-y-3">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#7dff9b]">
              &gt; CONTADORES JAPONESES ESSENCIAIS (助数詞) — ★ = EXCEÇÃO SONORA
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {JAPANESE_COUNTERS.map((c) => (
                <div key={c.counter} className="border border-[#00ff41]/30 bg-[#020c02] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-jp text-2xl font-black text-[#7dff9b] border border-[#00ff41]/50 px-2">
                        〜{c.counter}
                      </span>
                      <span className="text-xs font-bold">{c.reading}</span>
                    </div>
                    <span className="text-[11px] text-[#7dff9b] font-jp">Pergunta: {c.question}？</span>
                  </div>
                  <p className="text-xs text-[#00ff41]/80">{c.use}</p>
                  <div className="grid grid-cols-2 gap-1 text-[11px] font-jp pt-1">
                    {c.numbers.map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => audioEngine.speakJapanese(n.split(':')[1].replace('★', '').trim())}
                        className={`text-left px-1.5 py-0.5 hover:bg-[#062208] cursor-pointer ${
                          n.includes('★') ? 'text-[#7dff9b] font-bold' : 'text-[#00ff41]/80'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      {/* ======================== TAB: KEIGO, ONOMATOPOEIA & EXAM TRAPS ======================== */}
      {tab === 'keigo' && (
        <div className="space-y-6">
          {/* Keigo Table */}
          <div className="matrix-panel p-4 sm:p-5 space-y-3">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#7dff9b]">
              &gt; KEIGO OBRIGATÓRIO PARA JLPT N4–N2 (敬語: HONORÍFICO vs HUMILDE)
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse min-w-[620px]">
              <thead>
                <tr className="border-b border-[#00ff41]/50 text-[#7dff9b]">
                  <th className="py-2 pr-3">Verbo Comum</th>
                  <th className="py-2 pr-3">Sonkeigo (Eleva o Outro)</th>
                  <th className="py-2 pr-3">Kenjougo (Abaixa a Si)</th>
                  <th className="py-2">Dica de Prova JLPT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#00ff41]/15">
                {KEIGO_TABLE.map((row) => (
                  <tr key={row.plain} className="hover:bg-[#061e08]">
                    <td className="py-2.5 pr-3">
                      <div className="font-jp font-bold text-sm text-[#7dff9b]">{row.plain}</div>
                      <div className="text-[11px] opacity-75">{row.meaningPt}</div>
                    </td>
                    <td
                      className="py-2.5 pr-3 font-jp text-sm cursor-pointer hover:text-[#7dff9b]"
                      onClick={() => row.sonkeigo !== '—' && audioEngine.speakJapanese(row.sonkeigo.split('/')[0])}
                    >
                      {row.sonkeigo}
                    </td>
                    <td
                      className="py-2.5 pr-3 font-jp text-sm cursor-pointer hover:text-[#7dff9b]"
                      onClick={() => row.kenjougo !== '—' && audioEngine.speakJapanese(row.kenjougo.split('/')[0])}
                    >
                      {row.kenjougo}
                    </td>
                    <td className="py-2.5 text-[11px] text-[#00ff41]/85">{row.examTip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>

          {/* Exam Traps */}
          <div className="matrix-panel p-4 sm:p-5 space-y-3">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#7dff9b]">
              &gt; ARMADILHAS CLÁSSICAS QUE MAIS REPROVAM EM PROVAS JLPT ({JLPT_EXAM_TRAPS.length})
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {JLPT_EXAM_TRAPS.map((tr) => (
                <div key={tr.id} className="border border-[#00ff41]/35 bg-[#020c02] p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-jp text-base font-black text-[#7dff9b]">{tr.pair}</span>
                    <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5 py-0.5 text-[10px]">{tr.level}</span>
                  </div>
                  <div className="font-bold">{tr.summary}</div>
                  <div className="space-y-1 text-[#00ff41]/85">
                    <div>• {tr.leftRule}</div>
                    <div className="font-jp text-[#7dff9b] pl-3">↳ {tr.leftEx}</div>
                    <div>• {tr.rightRule}</div>
                    <div className="font-jp text-[#7dff9b] pl-3">↳ {tr.rightEx}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Onomatopoeia */}
          <div className="matrix-panel p-4 sm:p-5 space-y-3">
            <div className="text-sm font-extrabold uppercase tracking-wider text-[#7dff9b]">
              &gt; 30 ONOMATOPEIAS ESSENCIAIS DE MANGÁ, ANIME & JLPT (擬音語・擬態語)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {ONOMATOPOEIA_LIST.map((o) => (
                <div key={o.word} className="border border-[#00ff41]/30 bg-[#020c02] p-3 flex flex-col justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-jp text-lg font-black text-[#7dff9b]">
                        {o.word} <span className="font-mono text-[11px] opacity-70">({o.romaji})</span>
                      </span>
                      <span className="border border-[#00ff41]/40 px-1.5 text-[10px]">{o.level}</span>
                    </div>
                    <div className="font-bold">{o.meaningPt}</div>
                    <div className="font-jp text-[11px] text-[#7dff9b]/90 pt-1">{o.exampleJa}</div>
                    <div className="text-[11px] text-[#00ff41]/70">{o.examplePt}</div>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-[#00ff41]/15">
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(o.exampleJa)}
                      className="matrix-btn px-2 py-1 text-[10px] flex items-center gap-1"
                    >
                      <Volume2 className="w-3 h-3" /> OUVIR
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addAnkiCard({
                          type: 'vocab',
                          front: o.word,
                          reading: o.reading,
                          romaji: o.romaji,
                          back: o.meaningPt,
                          extra: `${o.exampleJa} → ${o.examplePt}`,
                          audioText: o.exampleJa,
                          level: o.level,
                        })
                      }
                      className="matrix-btn px-2 py-1 text-[10px] flex items-center gap-1"
                    >
                      <BookPlus className="w-3 h-3" /> + ANKI
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const PaginationBar: React.FC<{ page: number; totalPages: number; onChange: (p: number) => void }> = ({
  page,
  totalPages,
  onChange,
}) => (
  <div className="flex items-center gap-1.5 text-xs">
    <button
      type="button"
      disabled={page <= 1}
      onClick={() => onChange(page - 1)}
      className="matrix-btn p-1.5"
    >
      <ChevronLeft className="w-4 h-4" />
    </button>
    <span className="px-2">
      PÁG {page} / {totalPages}
    </span>
    <button
      type="button"
      disabled={page >= totalPages}
      onClick={() => onChange(page + 1)}
      className="matrix-btn p-1.5"
    >
      <ChevronRight className="w-4 h-4" />
    </button>
  </div>
);
