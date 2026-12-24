import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  Plus,
  Trash2,
  Layers,
  Play,
  RotateCw,
  Download,
  Search,
  CheckCircle2,
} from 'lucide-react';
import { AnkiCard, AnkiCardType, JlptLevel } from '../types';
import { useGame } from '../store/GameContext';
import { previewNextInterval, ReviewRating } from '../services/ankiEngine';
import { audioEngine } from '../services/audioEngine';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { FuriganaText } from '../components/FuriganaText';
import { formatMeanings, loadKanjiJlpt, loadVocabLevel } from '../services/dataLoader';
import { ALL_PARTICLES } from '../data/particles';

export const AnkiPage: React.FC = () => {
  const { state, addAnkiCard, reviewCard, deleteAnkiCard, addAnkiDeck, pushToast } = useGame();
  const [selectedDeckId, setSelectedDeckId] = useState<string>('ALL');
  const [mode, setMode] = useState<'overview' | 'study' | 'browse' | 'create'>('overview');

  // Study state
  const [showBack, setShowBack] = useState(false);
  const [sessionDone, setSessionDone] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());

  // Browse filter
  const [browseQuery, setBrowseQuery] = useState('');

  // Create card form
  const [newFront, setNewFront] = useState('');
  const [newReading, setNewReading] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newExtra, setNewExtra] = useState('');
  const [newDeckId, setNewDeckId] = useState('deck_custom');
  const [newType, setNewType] = useState<AnkiCardType>('custom');

  // New Deck modal inline
  const [newDeckName, setNewDeckName] = useState('');
  const [importingPack, setImportingPack] = useState(false);

  const deckCards = useMemo(() => {
    if (selectedDeckId === 'ALL') return state.ankiCards;
    return state.ankiCards.filter((c) => c.deckId === selectedDeckId);
  }, [state.ankiCards, selectedDeckId]);

  const dueCards = useMemo(() => {
    return deckCards
      .filter((c) => c.dueDate <= nowTs)
      .sort((a, b) => a.dueDate - b.dueDate);
  }, [deckCards, nowTs]);

  const currentCard: AnkiCard | undefined = dueCards[0];

  // Keyboard shortcuts during review (Space = reveal, 1-4 = rate)
  useEffect(() => {
    if (mode !== 'study' || !currentCard) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !showBack) {
        e.preventDefault();
        audioEngine.playClick();
        setShowBack(true);
        if (currentCard.audioText) audioEngine.speakJapanese(currentCard.audioText);
      } else if (showBack && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleRate(Number(e.key) as ReviewRating);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleRate = (rating: ReviewRating) => {
    if (!currentCard) return;
    if (rating >= 3) audioEngine.playHit(rating);
    else if (rating === 2) audioEngine.playBlip(520);
    else audioEngine.playDamage();

    reviewCard(currentCard.id, rating);
    setShowBack(false);
    setSessionDone((n) => n + 1);
    setNowTs(Date.now());
  };

  const handleCreateCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim()) return;
    addAnkiCard({
      deckId: newDeckId,
      type: newType,
      front: newFront.trim(),
      reading: newReading.trim() || undefined,
      back: newBack.trim(),
      extra: newExtra.trim() || undefined,
      audioText: newFront.trim(),
    });
    setNewFront('');
    setNewReading('');
    setNewBack('');
    setNewExtra('');
  };

  const handleQuickImportPack = async (kind: 'vocab' | 'kanji' | 'particles', lv: JlptLevel) => {
    setImportingPack(true);
    try {
      let added = 0;
      if (kind === 'particles') {
        const list = ALL_PARTICLES.filter((p) => p.level === lv);
        for (const p of list) {
          const ok = addAnkiCard({
            deckId: 'deck_particles',
            type: 'particle',
            front: p.particle,
            frontSub: p.structure,
            reading: p.reading,
            romaji: p.romaji,
            back: `${p.namePt}: ${p.shortMeaning}`,
            extra: p.examples[0] ? `${p.examples[0].ja} → ${p.examples[0].pt}` : p.explanation,
            audioText: p.examples[0]?.ja || p.reading,
            level: p.level,
          });
          if (ok) added++;
        }
      } else if (kind === 'vocab') {
        const list = await loadVocabLevel(lv);
        const existing = new Set(state.ankiCards.map((c) => c.front));
        const fresh = list.filter((v) => !existing.has(v.w)).slice(0, 15);
        for (const v of fresh) {
          const ok = addAnkiCard({
            deckId: 'deck_vocab',
            type: 'vocab',
            front: v.w,
            reading: v.r,
            romaji: v.rm,
            back: formatMeanings(v.pt, v.en, state.settings.meaningLang, 3),
            extra: v.ex?.[0] ? `${v.ex[0].ja} → ${v.ex[0].en}` : undefined,
            audioText: v.w,
            level: lv,
          });
          if (ok) added++;
        }
      } else {
        const list = (await loadKanjiJlpt()).filter((k) => k.lv === lv);
        const existing = new Set(state.ankiCards.map((c) => c.front));
        const fresh = list.filter((k) => !existing.has(k.c)).slice(0, 15);
        for (const k of fresh) {
          const ok = addAnkiCard({
            deckId: 'deck_kanji',
            type: 'kanji',
            front: k.c,
            reading: `On: ${k.on.join('・')} / Kun: ${k.kun.join('・')}`,
            back: formatMeanings(k.pt, k.en, state.settings.meaningLang, 3),
            extra: `Traços: ${k.s} | Palavras: ${(k.w || []).slice(0, 4).join(', ')}`,
            audioText: (k.kun[0] || k.on[0] || k.c).replace(/[-.]/g, ''),
            level: lv,
          });
          if (ok) added++;
        }
      }
      pushToast('ANKI PACK', `${added} novos cards ${lv} adicionados!`);
      setNowTs(Date.now());
    } finally {
      setImportingPack(false);
    }
  };

  const retentionPct = state.ankiReviewsTotal
    ? Math.round((state.ankiCorrectTotal / state.ankiReviewsTotal) * 100)
    : 100;

  return (
    <div className="space-y-5">
      {/* Header with Nyan-Bot */}
      <div className="matrix-panel-bright p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <CharacterPortrait id="nyan" size={80} />
          <div className="space-y-1">
            <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
              [ ANKI NEURAL SRS // ALGORITMO SM-2 INTEGRADO ]
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold glow-text">
              NYAN-BOT ANKI DECK — MEMÓRIA ESPAÇADA
            </h1>
            <p className="text-xs sm:text-sm text-[#00ff41]/80">
              「にゃん！」 Revise seus cards no momento exato antes de esquecer! Cada revisão dá XP e ¥ no RPG.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['overview', 'BARALHOS'],
              ['study', `ESTUDAR (${dueCards.length})`],
              ['browse', `EXPLORAR (${state.ankiCards.length})`],
              ['create', '+ CRIAR CARD'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                audioEngine.playClick();
                setNowTs(Date.now());
                setShowBack(false);
                setMode(m);
              }}
              className={`px-3.5 py-2 text-xs font-bold uppercase ${
                mode === m ? 'matrix-btn-solid' : 'matrix-btn'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="matrix-panel p-3.5">
          <div className="text-[#00ff41]/65">CARDS PARA HOJE</div>
          <div className="text-2xl font-extrabold text-[#7dff9b]">{dueCards.length}</div>
        </div>
        <div className="matrix-panel p-3.5">
          <div className="text-[#00ff41]/65">TOTAL DE CARDS</div>
          <div className="text-2xl font-extrabold">{state.ankiCards.length}</div>
        </div>
        <div className="matrix-panel p-3.5">
          <div className="text-[#00ff41]/65">REVISÕES FEITAS</div>
          <div className="text-2xl font-extrabold">{state.ankiReviewsTotal}</div>
        </div>
        <div className="matrix-panel p-3.5">
          <div className="text-[#00ff41]/65">RETENÇÃO SM-2</div>
          <div className="text-2xl font-extrabold text-[#7dff9b]">{retentionPct}%</div>
        </div>
      </div>

      {/* ======================== OVERVIEW (DECKS + PACK IMPORTER) ======================== */}
      {mode === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* All Cards Virtual Deck */}
            <div className="matrix-panel-bright p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5 py-0.5">MASTER</span>
                  <span className="text-[#7dff9b] font-bold">
                    {state.ankiCards.filter((c) => c.dueDate <= nowTs).length} devidos
                  </span>
                </div>
                <div className="font-bold text-base">Todos os Baralhos</div>
                <p className="text-xs text-[#00ff41]/75 mt-1">
                  Estude todos os seus cards pendentes em uma única fila inteligente.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedDeckId('ALL');
                  setShowBack(false);
                  setMode('study');
                }}
                className="matrix-btn-solid py-2 text-xs uppercase font-bold flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> REVISAR AGORA
              </button>
            </div>

            {state.ankiDecks.map((deck) => {
              const cardsInDeck = state.ankiCards.filter((c) => c.deckId === deck.id);
              const due = cardsInDeck.filter((c) => c.dueDate <= nowTs).length;
              const mature = cardsInDeck.filter((c) => c.interval >= 7).length;
              return (
                <div key={deck.id} className="matrix-panel p-4 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="border border-[#00ff41]/50 px-1.5 py-0.5 font-jp text-[#7dff9b]">
                        {deck.tag}
                      </span>
                      <span className={due > 0 ? 'text-[#7dff9b] font-bold' : 'text-[#00ff41]/55'}>
                        {due} devidos / {cardsInDeck.length} total
                      </span>
                    </div>
                    <div className="font-bold text-base">{deck.name}</div>
                    <p className="text-xs text-[#00ff41]/75 mt-1">{deck.description}</p>
                    <div className="text-[11px] text-[#00ff41]/55 mt-2">
                      Maduros (≥7d): {mature}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={cardsInDeck.length === 0}
                      onClick={() => {
                        setSelectedDeckId(deck.id);
                        setShowBack(false);
                        setMode('study');
                      }}
                      className="flex-1 matrix-btn py-2 text-xs uppercase font-bold flex items-center justify-center gap-1"
                    >
                      <Play className="w-3.5 h-3.5" /> ESTUDAR ({due})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Import Packs from Offline Datasets */}
          <div className="matrix-panel p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#7dff9b]">
              <Download className="w-4 h-4" />
              IMPORTAÇÃO RÁPIDA DE PACOTES JLPT PARA O SEU ANKI
            </div>
            <p className="text-xs text-[#00ff41]/75">
              Adicione pacotes prontos diretamente da nossa base de 7.811 palavras, 2.383 kanjis e 55+ partículas com 1 clique:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {(['N5', 'N4', 'N3', 'N2', 'N1'] as JlptLevel[]).map((lv) => (
                <div key={lv} className="border border-[#00ff41]/30 bg-[#020c02] p-3 space-y-2">
                  <div className="font-bold text-[#7dff9b]">PACOTES JLPT {lv}</div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={importingPack}
                      onClick={() => handleQuickImportPack('vocab', lv)}
                      className="matrix-btn px-2.5 py-1 text-[11px]"
                    >
                      +15 Vocab {lv}
                    </button>
                    <button
                      type="button"
                      disabled={importingPack}
                      onClick={() => handleQuickImportPack('kanji', lv)}
                      className="matrix-btn px-2.5 py-1 text-[11px]"
                    >
                      +15 Kanjis {lv}
                    </button>
                    <button
                      type="button"
                      disabled={importingPack}
                      onClick={() => handleQuickImportPack('particles', lv)}
                      className="matrix-btn px-2.5 py-1 text-[11px]"
                    >
                      +Partículas {lv}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Create Custom Deck */}
            <div className="border-t border-[#00ff41]/25 pt-4 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newDeckName}
                onChange={(e) => setNewDeckName(e.target.value)}
                placeholder="Nome de um novo baralho personalizado (ex: Vocab de Animes)..."
                className="flex-1 bg-[#010901] border border-[#00ff41]/50 px-3 py-2 text-xs text-[#00ff41]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newDeckName.trim()) return;
                  addAnkiDeck(newDeckName, 'Baralho criado pelo jogador.', 'CUSTOM');
                  setNewDeckName('');
                }}
                className="matrix-btn px-4 py-2 text-xs uppercase font-bold flex items-center gap-1"
              >
                <Layers className="w-3.5 h-3.5" /> CRIAR BARALHO
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================== STUDY SESSION (SM-2) ======================== */}
      {mode === 'study' && (
        <div className="max-w-2xl mx-auto space-y-4">
          <div className="flex items-center justify-between text-xs">
            <select
              value={selectedDeckId}
              onChange={(e) => {
                setSelectedDeckId(e.target.value);
                setShowBack(false);
              }}
              className="bg-[#020c02] border border-[#00ff41]/60 px-3 py-1.5 text-xs text-[#00ff41]"
            >
              <option value="ALL">Todos os Baralhos</option>
              {state.ankiDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            <span>
              Restantes na fila: <strong className="text-[#7dff9b]">{dueCards.length}</strong> • Revisados hoje na sessão: {sessionDone}
            </span>
          </div>

          {!currentCard ? (
            <div className="matrix-panel-bright p-8 text-center space-y-4">
              <CheckCircle2 className="w-12 h-12 mx-auto text-[#7dff9b]" />
              <h2 className="text-2xl font-extrabold glow-text">FILA DE REVISÃO CONCLUÍDA!</h2>
              <p className="text-sm text-[#00ff41]/80">
                Nyan-Bot está orgulhoso! Todos os cards pendentes deste baralho foram sincronizados na sua memória de longo prazo.
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setMode('overview')}
                  className="matrix-btn-solid px-5 py-2.5 text-xs uppercase font-bold"
                >
                  VER BARALHOS / IMPORTAR MAIS
                </button>
              </div>
            </div>
          ) : (
            <div className="matrix-panel-bright p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-[11px] text-[#00ff41]/70">
                <span className="uppercase border border-[#00ff41]/40 px-2 py-0.5">
                  {currentCard.type} {currentCard.level ? `• ${currentCard.level}` : ''}
                </span>
                <span>
                  Reps: {currentCard.repetitions} • Ease: {currentCard.easeFactor.toFixed(2)} • Intervalo: {currentCard.interval}d
                </span>
              </div>

              {/* Front of Card */}
              <div className="text-center py-6 border border-[#00ff41]/30 bg-[#020c02] px-4 space-y-3">
                <div className="font-jp text-4xl sm:text-5xl font-black glow-text leading-snug">
                  {currentCard.front}
                </div>
                {currentCard.frontSub && showBack && (
                  <div className="text-sm text-[#7dff9b]">
                    <FuriganaText text={currentCard.frontSub} showFurigana={state.settings.showFurigana} />
                  </div>
                )}
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => audioEngine.speakJapanese(currentCard.audioText || currentCard.front, false)}
                    className="matrix-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> OUVIR
                  </button>
                  <button
                    type="button"
                    onClick={() => audioEngine.speakJapanese(currentCard.audioText || currentCard.front, true)}
                    className="matrix-btn px-2.5 py-1.5 text-xs"
                  >
                    0.7x
                  </button>
                </div>
              </div>

              {/* Back of Card */}
              {!showBack ? (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playClick();
                    setShowBack(true);
                    if (currentCard.audioText) audioEngine.speakJapanese(currentCard.audioText);
                  }}
                  className="w-full matrix-btn-solid py-4 text-sm uppercase tracking-widest flex items-center justify-center gap-2"
                >
                  <RotateCw className="w-4 h-4" /> MOSTRAR RESPOSTA [ESPAÇO]
                </button>
              ) : (
                <div className="space-y-5">
                  <div className="border border-[#00ff41]/60 bg-[#051c06] p-5 text-center space-y-2">
                    {currentCard.reading && (
                      <div className="font-jp text-lg text-[#7dff9b] font-bold">
                        {currentCard.reading}{' '}
                        {currentCard.romaji && state.settings.showRomaji && (
                          <span className="font-mono text-xs opacity-75">({currentCard.romaji})</span>
                        )}
                      </div>
                    )}
                    <div className="text-xl font-bold text-[#00ff41]">{currentCard.back}</div>
                    {currentCard.extra && (
                      <p className="text-xs text-[#00ff41]/80 pt-2 border-t border-[#00ff41]/25">
                        {currentCard.extra}
                      </p>
                    )}
                  </div>

                  {/* 4 SM-2 Rating Buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        [1, 'NOVAMENTE', 'Again'],
                        [2, 'DIFÍCIL', 'Hard'],
                        [3, 'BOM', 'Good'],
                        [4, 'FÁCIL', 'Easy'],
                      ] as [ReviewRating, string, string][]
                    ).map(([rating, label]) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => handleRate(rating)}
                        className={`p-3 text-center border transition-all cursor-pointer ${
                          rating === 3
                            ? 'matrix-btn-solid'
                            : 'matrix-btn'
                        }`}
                      >
                        <div className="text-xs font-extrabold">
                          [{rating}] {label}
                        </div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {previewNextInterval(currentCard, rating)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ======================== BROWSE CARDS ======================== */}
      {mode === 'browse' && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#00ff41]/60" />
              <input
                type="text"
                value={browseQuery}
                onChange={(e) => setBrowseQuery(e.target.value)}
                placeholder="Filtrar seus cards..."
                className="w-full bg-[#010901] border border-[#00ff41]/55 pl-9 pr-3 py-2 text-xs text-[#00ff41]"
              />
            </div>
            <select
              value={selectedDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              className="bg-[#020c02] border border-[#00ff41]/60 px-3 py-2 text-xs text-[#00ff41]"
            >
              <option value="ALL">Todos os Baralhos</option>
              {state.ankiDecks.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            {deckCards
              .filter((c) => {
                const q = browseQuery.trim().toLowerCase();
                if (!q) return true;
                return (
                  c.front.toLowerCase().includes(q) ||
                  c.back.toLowerCase().includes(q) ||
                  (c.reading && c.reading.toLowerCase().includes(q))
                );
              })
              .slice(0, 120)
              .map((c) => (
                <div key={c.id} className="matrix-panel p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-jp text-lg font-bold text-[#7dff9b]">{c.front}</span>
                      {c.reading && <span className="font-jp text-xs text-[#00ff41]/70">({c.reading})</span>}
                      <span className="text-[10px] border border-[#00ff41]/35 px-1.5 uppercase">{c.type}</span>
                      <span className="text-[10px] text-[#00ff41]/60">
                        Int: {c.interval}d • Reps: {c.repetitions}
                      </span>
                    </div>
                    <div className="text-xs text-[#00ff41]/90 truncate">{c.back}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(c.audioText || c.front)}
                      className="matrix-btn p-1.5"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAnkiCard(c.id)}
                      className="matrix-btn p-1.5"
                      title="Excluir card"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ======================== CREATE CARD ======================== */}
      {mode === 'create' && (
        <form onSubmit={handleCreateCard} className="matrix-panel-bright p-6 max-w-xl mx-auto space-y-4">
          <div className="text-sm font-extrabold uppercase text-[#7dff9b] flex items-center gap-1.5">
            <Plus className="w-4 h-4" /> CRIAR NOVO CARD NO ANKI NEURAL
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block mb-1 text-[#7dff9b]">Baralho</label>
              <select
                value={newDeckId}
                onChange={(e) => setNewDeckId(e.target.value)}
                className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-[#00ff41]"
              >
                {state.ankiDecks.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block mb-1 text-[#7dff9b]">Categoria</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as AnkiCardType)}
                className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-[#00ff41]"
              >
                <option value="custom">Personalizado</option>
                <option value="vocab">Vocabulário</option>
                <option value="kanji">Kanji</option>
                <option value="particle">Partícula</option>
                <option value="sentence">Frase</option>
                <option value="grammar">Gramática</option>
              </select>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-[#7dff9b]">Frente (Japonês / Pergunta) *</label>
            <input
              type="text"
              required
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Ex: 秋葉原 ou 食べる"
              className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-base font-jp text-[#00ff41]"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-[#7dff9b]">Leitura (Furigana / Romaji — opcional)</label>
            <input
              type="text"
              value={newReading}
              onChange={(e) => setNewReading(e.target.value)}
              placeholder="Ex: あきはばら (akihabara)"
              className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 font-jp text-[#00ff41]"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-[#7dff9b]">Verso (Significado / Tradução) *</label>
            <input
              type="text"
              required
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Ex: Akihabara — Distrito Otaku de Tóquio"
              className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-[#00ff41]"
            />
          </div>

          <div className="space-y-1 text-xs">
            <label className="block text-[#7dff9b]">Exemplo / Notas (opcional)</label>
            <textarea
              rows={2}
              value={newExtra}
              onChange={(e) => setNewExtra(e.target.value)}
              placeholder="Frase de exemplo ou mnemônico..."
              className="w-full bg-[#010901] border border-[#00ff41]/55 px-3 py-2 text-[#00ff41]"
            />
          </div>

          <button type="submit" className="w-full matrix-btn-solid py-3 text-xs uppercase font-bold">
            SALVAR CARD NO ANKI
          </button>
        </form>
      )}
    </div>
  );
};
