import React, { useEffect, useMemo, useState } from 'react';
import * as wanakana from 'wanakana';
import { Search, Volume2, BookPlus, Sparkles, Layers } from 'lucide-react';
import { KanjiItem, SentenceItem, VocabItem } from '../types';
import {
  formatMeanings,
  loadAllKanji,
  loadDictionary,
  loadSentences,
} from '../services/dataLoader';
import { ALL_PARTICLES } from '../data/particles';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';
import { FuriganaText, KanjiDrawCanvas } from '../components/FuriganaText';

const COMMON_RADICALS = [
  '人', '口', '水', '火', '木', '金', '土', '日', '月', '心', '手', '言', '女', '子', '糸', '食',
  '車', '門', '雨', '竹', '米', '目', '耳', '足', '力', '刀', '山', '川', '田', '石', '貝', '馬',
];

export const DictionaryPage: React.FC = () => {
  const { state, addAnkiCard } = useGame();
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'words' | 'kanji' | 'radicals'>('words');
  const [loading, setLoading] = useState(true);

  const [dict, setDict] = useState<VocabItem[]>([]);
  const [allKanji, setAllKanji] = useState<KanjiItem[]>([]);
  const [sentences, setSentences] = useState<SentenceItem[]>([]);

  const [selectedWord, setSelectedWord] = useState<VocabItem | null>(null);
  const [selectedKanji, setSelectedKanji] = useState<KanjiItem | null>(null);
  const [selectedRadicals, setSelectedRadicals] = useState<string[]>([]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([loadDictionary(), loadAllKanji(), loadSentences()]).then(([d, k, s]) => {
      if (!alive) return;
      setDict(d);
      setAllKanji(k);
      setSentences(s);
      setSelectedWord(d[0] || null);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const kanjiMap = useMemo(() => {
    const m = new Map<string, KanjiItem>();
    for (const k of allKanji) m.set(k.c, k);
    return m;
  }, [allKanji]);

  const qRaw = query.trim();
  const qLower = qRaw.toLowerCase();
  const qHira = useMemo(() => (qRaw && /^[a-z\s'-]+$/i.test(qRaw) ? wanakana.toHiragana(qRaw) : ''), [qRaw]);
  const qKata = useMemo(() => (qRaw && /^[a-z\s'-]+$/i.test(qRaw) ? wanakana.toKatakana(qRaw) : ''), [qRaw]);

  const wordResults = useMemo(() => {
    if (!qLower) return dict.slice(0, 60);
    const exact: VocabItem[] = [];
    const partial: VocabItem[] = [];
    for (let i = 0; i < dict.length; i++) {
      const v = dict[i];
      if (v.w === qRaw || v.r === qRaw || v.rm === qLower || (qHira && v.r === qHira)) {
        exact.push(v);
        continue;
      }
      if (
        v.w.includes(qRaw) ||
        v.r.includes(qRaw) ||
        (qHira && (v.r.includes(qHira) || v.w.includes(qHira))) ||
        (qKata && (v.r.includes(qKata) || v.w.includes(qKata))) ||
        v.rm.includes(qLower) ||
        v.pt.some((p) => p.toLowerCase().includes(qLower)) ||
        v.en.some((e) => e.toLowerCase().includes(qLower))
      ) {
        partial.push(v);
        if (exact.length + partial.length >= 120) break;
      }
    }
    return [...exact, ...partial].slice(0, 80);
  }, [dict, qLower, qRaw, qHira, qKata]);

  const kanjiResults = useMemo(() => {
    if (mode === 'radicals') {
      if (!selectedRadicals.length) return allKanji.slice(0, 80);
      return allKanji
        .filter((k) => selectedRadicals.every((rad) => k.rad.includes(rad) || k.c === rad))
        .slice(0, 120);
    }
    if (!qLower) return allKanji.slice(0, 80);
    return allKanji
      .filter(
        (k) =>
          qRaw.includes(k.c) ||
          k.pt.some((p) => p.toLowerCase().includes(qLower)) ||
          k.en.some((e) => e.toLowerCase().includes(qLower)) ||
          k.on.some((r) => r.includes(qRaw) || wanakana.toRomaji(r).toLowerCase().includes(qLower)) ||
          k.kun.some((r) => r.includes(qRaw) || wanakana.toRomaji(r).toLowerCase().includes(qLower))
      )
      .slice(0, 100);
  }, [allKanji, mode, qLower, qRaw, selectedRadicals]);

  const matchingParticles = useMemo(() => {
    if (!qLower) return [];
    return ALL_PARTICLES.filter(
      (p) =>
        p.particle.includes(qRaw) ||
        p.romaji.toLowerCase() === qLower ||
        p.namePt.toLowerCase().includes(qLower)
    ).slice(0, 4);
  }, [qLower, qRaw]);

  // Kanji breakdown of the currently selected word!
  const wordKanjiBreakdown = useMemo(() => {
    if (!selectedWord) return [];
    const seen = new Set<string>();
    const out: KanjiItem[] = [];
    for (const ch of selectedWord.w) {
      if (seen.has(ch)) continue;
      const found = kanjiMap.get(ch);
      if (found) {
        seen.add(ch);
        out.push(found);
      }
    }
    return out;
  }, [selectedWord, kanjiMap]);

  // Example sentences containing the selected word
  const wordSentences = useMemo(() => {
    if (!selectedWord) return [];
    const target = selectedWord.w;
    const out: SentenceItem[] = [];
    for (let i = 0; i < sentences.length; i++) {
      if (sentences[i].ja.includes(target)) {
        out.push(sentences[i]);
        if (out.length >= 6) break;
      }
    }
    return out;
  }, [selectedWord, sentences]);

  const toggleRadical = (r: string) => {
    audioEngine.playClick();
    setSelectedRadicals((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));
  };

  return (
    <div className="space-y-5">
      {/* Search Bar Header */}
      <div className="matrix-panel-bright p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ DICIONÁRIO NEURAL OFFLINE // JMdict PT/EN + KANJIDIC2 + KRADFILE ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text">
              DICIONÁRIO JAPONÊS ↔ PORTUGUÊS / INGLÊS
            </h1>
          </div>
          <div className="text-xs text-[#7dff9b]">
            {loading
              ? 'Indexando bancos...'
              : `${dict.length.toLocaleString()} palavras • ${allKanji.length.toLocaleString()} kanjis`}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#00ff41]/70" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Pesquise por Kanji (剣), Kana (たべる), Romaji (akihabara), Português (espada, comer) ou Inglês..."
              className="w-full bg-[#010901] border border-[#00ff41] pl-11 pr-4 py-3 text-sm sm:text-base text-[#00ff41] focus:outline-none focus:shadow-[0_0_16px_rgba(0,255,65,0.28)]"
            />
          </div>
          <div className="flex gap-1.5">
            {(
              [
                ['words', 'PALAVRAS'],
                ['kanji', 'KANJIS'],
                ['radicals', 'POR RADICAL'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setMode(m);
                }}
                className={`px-3.5 py-2 text-xs font-bold ${mode === m ? 'matrix-btn-solid' : 'matrix-btn'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Instant Romaji conversion preview */}
        {qHira && (
          <div className="text-xs text-[#7dff9b]">
            Conversão automática detectada: <span className="font-jp">{qHira}</span> /{' '}
            <span className="font-jp">{qKata}</span>
          </div>
        )}

        {/* Quick Particle Hits */}
        {matchingParticles.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            <span className="text-[11px] text-[#00ff41]/70 self-center">PARTÍCULAS RELACIONADAS:</span>
            {matchingParticles.map((p) => (
              <span
                key={p.id}
                className="border border-[#00ff41]/55 bg-[#041b06] px-2.5 py-1 text-xs font-jp"
              >
                <strong className="text-[#7dff9b]">{p.particle}</strong> ({p.romaji}) — {p.namePt}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Radical Picker when mode === 'radicals' */}
      {mode === 'radicals' && (
        <div className="matrix-panel p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#7dff9b] font-bold flex items-center gap-1.5">
              <Layers className="w-4 h-4" /> SELECIONE RADICAIS / COMPONENTES PARA FILTRAR 12.633 KANJIS:
            </span>
            {selectedRadicals.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedRadicals([])}
                className="matrix-btn px-2 py-0.5 text-[11px]"
              >
                LIMPAR ({selectedRadicals.join(' + ')})
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMMON_RADICALS.map((r) => {
              const active = selectedRadicals.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleRadical(r)}
                  className={`w-10 h-10 font-jp text-lg font-bold border ${
                    active ? 'matrix-btn-solid' : 'matrix-btn'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Split View: Results List + Inspector */}
      {loading ? (
        <div className="matrix-panel p-10 text-center animate-blink">
          CARREGANDO 23.865 VERBETES E 12.633 KANJIS...
        </div>
      ) : mode === 'words' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Word List */}
          <div className="lg:col-span-5 space-y-2 max-h-[70vh] overflow-y-auto pr-1">
            {wordResults.length === 0 ? (
              <div className="matrix-panel p-6 text-center text-xs text-[#00ff41]/70">
                Nenhuma palavra encontrada para "{query}". Tente em romaji, kanji ou português.
              </div>
            ) : (
              wordResults.map((v) => {
                const isSel = selectedWord?.id === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playClick();
                      setSelectedWord(v);
                    }}
                    className={`w-full text-left p-3.5 border transition-all cursor-pointer ${
                      isSel
                        ? 'border-[#00ff41] bg-[#07240a] glow-box'
                        : 'border-[#0f4f1f] bg-[#030e03] hover:border-[#00ff41]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-jp text-xl font-bold text-[#7dff9b] truncate">{v.w}</span>
                        <span className="font-jp text-xs text-[#00ff41]/70 truncate">{v.r}</span>
                      </div>
                      {v.lv && (
                        <span className="text-[10px] bg-[#00ff41] text-[#020802] font-bold px-1.5 py-0.5 shrink-0">
                          {v.lv}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#00ff41]/90 truncate mt-1">
                      {formatMeanings(v.pt, v.en, state.settings.meaningLang, 3)}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Word Inspector Panel */}
          <div className="lg:col-span-7">
            {selectedWord ? (
              <div className="matrix-panel-bright p-5 sm:p-6 space-y-5 sticky top-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#00ff41]/30 pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {selectedWord.lv && (
                        <span className="bg-[#00ff41] text-[#020802] text-xs font-bold px-2 py-0.5">
                          JLPT {selectedWord.lv}
                        </span>
                      )}
                      {selectedWord.pos.map((p) => (
                        <span key={p} className="text-[10px] border border-[#00ff41]/40 px-1.5 py-0.5">
                          {p}
                        </span>
                      ))}
                    </div>
                    <div className="font-jp text-4xl font-black glow-text">{selectedWord.w}</div>
                    <div className="font-jp text-base text-[#7dff9b] mt-1">
                      {selectedWord.r} <span className="font-mono text-xs opacity-75">({selectedWord.rm})</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(selectedWord.w, false)}
                      className="matrix-btn px-3 py-2 text-xs flex items-center gap-1.5"
                    >
                      <Volume2 className="w-4 h-4" /> OUVIR
                    </button>
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(selectedWord.w, true)}
                      className="matrix-btn px-2.5 py-2 text-xs"
                    >
                      0.7x
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        addAnkiCard({
                          type: 'vocab',
                          front: selectedWord.w,
                          reading: selectedWord.r,
                          romaji: selectedWord.rm,
                          back: formatMeanings(selectedWord.pt, selectedWord.en, state.settings.meaningLang, 4),
                          extra: wordSentences[0] ? `${wordSentences[0].ja} → ${wordSentences[0].pt || wordSentences[0].en}` : undefined,
                          audioText: selectedWord.w,
                          level: selectedWord.lv || undefined,
                        })
                      }
                      className="matrix-btn-solid px-3.5 py-2 text-xs flex items-center gap-1.5"
                    >
                      <BookPlus className="w-4 h-4" /> + ANKI
                    </button>
                  </div>
                </div>

                {/* Meanings PT & EN */}
                <div className="space-y-2.5">
                  {selectedWord.pt.length > 0 && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#7dff9b] mb-1">
                        DEFINIÇÕES EM PORTUGUÊS (JMdict-PT):
                      </div>
                      <ul className="list-disc list-inside text-sm space-y-0.5">
                        {selectedWord.pt.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {selectedWord.en.length > 0 && (
                    <div>
                      <div className="text-[11px] uppercase tracking-wider text-[#00ff41]/70 mb-1">
                        DEFINIÇÕES EM INGLÊS (JMdict):
                      </div>
                      <div className="text-xs text-[#00ff41]/85">{selectedWord.en.join('; ')}</div>
                    </div>
                  )}
                </div>

                {/* Automatic Kanji Decomposition! */}
                {wordKanjiBreakdown.length > 0 && (
                  <div className="border-t border-[#00ff41]/25 pt-4 space-y-2">
                    <div className="text-xs uppercase tracking-wider text-[#7dff9b] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" /> DECOMPOSIÇÃO DOS KANJIS DESTA PALAVRA:
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {wordKanjiBreakdown.map((k) => (
                        <button
                          key={k.c}
                          type="button"
                          onClick={() => {
                            setSelectedKanji(k);
                            setMode('kanji');
                          }}
                          className="border border-[#00ff41]/35 bg-[#020c02] hover:border-[#00ff41] p-3 text-left flex items-center gap-3 cursor-pointer"
                        >
                          <div className="font-jp text-3xl font-black text-[#7dff9b]">{k.c}</div>
                          <div className="min-w-0 text-xs">
                            <div className="font-bold truncate">
                              {formatMeanings(k.pt, k.en, state.settings.meaningLang, 2)}
                            </div>
                            <div className="font-jp text-[11px] text-[#00ff41]/70 truncate">
                              On: {k.on.slice(0, 2).join('・') || '—'} | Kun: {k.kun.slice(0, 2).join('・') || '—'}
                            </div>
                            <div className="text-[10px] text-[#00ff41]/55">
                              {k.lv ? `JLPT ${k.lv}` : 'KANJIDIC2'} • {k.s} traços
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Real Example Sentences */}
                {wordSentences.length > 0 && (
                  <div className="border-t border-[#00ff41]/25 pt-4 space-y-2">
                    <div className="text-xs uppercase tracking-wider text-[#7dff9b]">
                      FRASES DE EXEMPLO REAIS ({wordSentences.length}):
                    </div>
                    <div className="space-y-2">
                      {wordSentences.map((s) => (
                        <div key={s.id} className="border border-[#00ff41]/25 bg-[#020b02] p-2.5 flex items-start justify-between gap-2">
                          <div className="space-y-0.5">
                            <div className="text-sm text-[#7dff9b]">
                              <FuriganaText text={s.f} showFurigana={state.settings.showFurigana} />
                            </div>
                            <div className="text-xs text-[#00ff41]/80">{s.pt || s.en}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => audioEngine.speakJapanese(s.ja)}
                            className="matrix-btn p-1.5 shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
        /* Kanji / Radicals Split View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-[68vh] overflow-y-auto content-start pr-1">
            {kanjiResults.map((k) => (
              <button
                key={k.c}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSelectedKanji(k);
                }}
                className={`p-2.5 border text-center cursor-pointer ${
                  selectedKanji?.c === k.c
                    ? 'border-[#00ff41] bg-[#07240a] glow-box'
                    : 'border-[#0f4f1f] bg-[#030e03] hover:border-[#00ff41]/60'
                }`}
              >
                <div className="font-jp text-3xl font-bold text-[#7dff9b]">{k.c}</div>
                <div className="text-[10px] truncate text-[#00ff41]/75">{k.pt[0] || k.en[0] || '—'}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-6">
            {selectedKanji ? (
              <div className="matrix-panel-bright p-5 space-y-4">
                <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                  <KanjiDrawCanvas kanji={selectedKanji.c} size={160} />
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-3">
                      <span className="font-jp text-5xl font-black glow-text">{selectedKanji.c}</span>
                      <div className="text-xs">
                        {selectedKanji.lv && (
                          <span className="bg-[#00ff41] text-[#020802] font-bold px-2 py-0.5 block mb-1">
                            JLPT {selectedKanji.lv}
                          </span>
                        )}
                        <div>{selectedKanji.s} traços</div>
                        {selectedKanji.f && <div>Freq: #{selectedKanji.f}</div>}
                      </div>
                    </div>
                    <div className="text-sm font-bold">
                      {formatMeanings(selectedKanji.pt, selectedKanji.en, state.settings.meaningLang, 5)}
                    </div>
                    <div className="text-xs font-jp">
                      <div><strong className="text-[#7dff9b]">On:</strong> {selectedKanji.on.join('・') || '—'}</div>
                      <div><strong className="text-[#7dff9b]">Kun:</strong> {selectedKanji.kun.join('・') || '—'}</div>
                      <div><strong className="text-[#7dff9b]">Radicais:</strong> {selectedKanji.rad.join(' ')}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        addAnkiCard({
                          type: 'kanji',
                          front: selectedKanji.c,
                          reading: `On: ${selectedKanji.on.join('・')} / Kun: ${selectedKanji.kun.join('・')}`,
                          back: formatMeanings(selectedKanji.pt, selectedKanji.en, state.settings.meaningLang, 4),
                          audioText: (selectedKanji.kun[0] || selectedKanji.on[0] || selectedKanji.c).replace(/[-.]/g, ''),
                          level: selectedKanji.lv,
                        })
                      }
                      className="matrix-btn-solid px-4 py-2 text-xs flex items-center gap-1.5"
                    >
                      <BookPlus className="w-4 h-4" /> + ADICIONAR KANJI AO ANKI
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="matrix-panel p-8 text-center text-xs text-[#00ff41]/70">
                Selecione qualquer Kanji à esquerda para ver leituras, radicais e praticar escrita!
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
