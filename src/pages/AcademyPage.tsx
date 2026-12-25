import React, { useEffect, useMemo, useState } from 'react';
import * as wanakana from 'wanakana';
import {
  GraduationCap,
  BookOpen,
  Dumbbell,
  Award,
  CheckCircle2,
  Volume2,
  BookPlus,
  Target,
  Gift,
  Sliders,
  ArrowRight,
  XCircle,
  Swords,
  Sparkles,
  Eye,
} from 'lucide-react';
import { BattleQuestion, KanjiItem, StudyGoalPreset, VocabItem } from '../types';
import { STUDY_MODULES } from '../data/modules';
import { ALL_PARTICLES } from '../data/particles';
import { formatMeanings, loadKanjiJlpt, loadVocabLevel } from '../services/dataLoader';
import { generateBattleQuestions } from '../services/battleGenerator';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';
import { FuriganaText } from '../components/FuriganaText';
import { CharacterPortrait } from '../components/CharacterPortrait';

interface Props {
  onGoCampaign: () => void;
}

const GOAL_PRESETS: Record<
  Exclude<StudyGoalPreset, 'custom'>,
  { label: string; questions: number; anki: number; studyItems: number }
> = {
  casual: { label: 'Casual (15m/dia)', questions: 10, anki: 10, studyItems: 1 },
  focused: { label: 'Dedicado (30m/dia)', questions: 20, anki: 15, studyItems: 3 },
  jlpt_hardcore: { label: 'Hardcore JLPT (1h+/dia)', questions: 45, anki: 35, studyItems: 5 },
};

export const AcademyPage: React.FC<Props> = ({ onGoCampaign }) => {
  const {
    state,
    combatStats,
    markLessonStudied,
    completeModuleExam,
    recordStudyPractice,
    updateDailyGoals,
    claimDailyGoalBonus,
    addAnkiCard,
  } = useGame();

  // Default to first uncompleted module
  const firstPendingIdx = Math.max(
    0,
    STUDY_MODULES.findIndex((m) => !state.completedModules.includes(m.id))
  );
  const [selectedModId, setSelectedModId] = useState(
    STUDY_MODULES[firstPendingIdx === -1 ? 0 : firstPendingIdx].id
  );
  const [subTab, setSubTab] = useState<'lesson' | 'practice' | 'exam'>('lesson');
  const [showGoalEditor, setShowGoalEditor] = useState(false);

  // Module real vocab & kanji slices (priority sorted!)
  const [modVocab, setModVocab] = useState<VocabItem[]>([]);
  const [modKanji, setModKanji] = useState<KanjiItem[]>([]);

  // Safe Practice / Exam State
  const [sessionQs, setSessionQs] = useState<BattleQuestion[]>([]);
  const [sessionIdx, setSessionIdx] = useState(0);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [answered, setAnswered] = useState<'correct' | 'wrong' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [typingInput, setTypingInput] = useState('');
  const [builtBlocks, setBuiltBlocks] = useState<number[]>([]);
  const [listeningRevealed, setListeningRevealed] = useState(false);
  const [examCorrect, setExamCorrect] = useState(0);
  const [examResult, setExamResult] = useState<{
    passed: boolean;
    pct: number;
    newlyCompleted: string[];
    xpEarned: number;
    yenEarned: number;
  } | null>(null);

  const mod = useMemo(
    () => STUDY_MODULES.find((m) => m.id === selectedModId) || STUDY_MODULES[0],
    [selectedModId]
  );

  // Load curated priority vocab & kanji for the chosen module
  useEffect(() => {
    let alive = true;
    if (mod.vocabLevel && mod.vocabSlice) {
      loadVocabLevel(mod.vocabLevel).then((list) => {
        if (alive) setModVocab(list.slice(mod.vocabSlice![0], mod.vocabSlice![1]));
      });
    } else {
      setModVocab([]);
    }
    if (mod.kanjiLevel && mod.kanjiSlice) {
      loadKanjiJlpt().then((list) => {
        if (alive) {
          const lvList = list.filter((k) => k.lv === mod.kanjiLevel);
          setModKanji(lvList.slice(mod.kanjiSlice![0], mod.kanjiSlice![1]));
        }
      });
    } else {
      setModKanji([]);
    }
    return () => {
      alive = false;
    };
  }, [mod]);

  const modParticles = useMemo(() => {
    if (!mod.particleIds?.length) return [];
    return ALL_PARTICLES.filter((p) => mod.particleIds!.includes(p.id));
  }, [mod]);

  const startSession = async (kind: 'practice' | 'exam') => {
    setSubTab(kind);
    setSessionLoading(true);
    setExamResult(null);
    setExamCorrect(0);
    setSessionIdx(0);
    setAnswered(null);
    setSelectedChoice(null);
    setTypingInput('');
    setBuiltBlocks([]);
    setListeningRevealed(false);

    const count = kind === 'exam' ? mod.examQuestionCount : 15;
    const qs = await generateBattleQuestions({
      contentFocus: mod.practiceFocus,
      jlptPool: mod.practiceJlpt,
      modes: mod.practiceModes,
      kanaFilter: mod.kanaFilter,
      moduleId: mod.id,
      includePriorModules: kind === 'exam',
      meaningLang: state.settings.meaningLang,
      count,
    });
    setSessionQs(qs);
    setSessionLoading(false);
  };

  const q = sessionQs[sessionIdx];

  // Auto-speak audio on Listening questions in Academy Practice & Exams
  useEffect(() => {
    if ((subTab === 'practice' || subTab === 'exam') && q?.mode === 'listening' && q.audioText && !examResult) {
      const t = window.setTimeout(() => audioEngine.speakJapanese(q.audioText!), 180);
      return () => clearTimeout(t);
    }
  }, [subTab, q, examResult]);

  const handleAnswer = (ok: boolean, chosen?: string) => {
    if (!q || answered !== null) return;
    setAnswered(ok ? 'correct' : 'wrong');
    if (chosen !== undefined) setSelectedChoice(chosen);
    if (q.audioText) audioEngine.speakJapanese(q.audioText);
    if (ok) audioEngine.playHit(2);
    else audioEngine.playDamage();

    if (subTab === 'practice') {
      recordStudyPractice({
        category: q.category,
        mode: q.mode,
        correct: ok,
        mistakeAnki: !ok ? q.ankiPayload : undefined,
      });
    } else if (subTab === 'exam') {
      if (ok) setExamCorrect((c) => c + 1);
    }
  };

  const handleNext = async () => {
    audioEngine.playClick();
    setAnswered(null);
    setSelectedChoice(null);
    setTypingInput('');
    setBuiltBlocks([]);
    setListeningRevealed(false);

    if (sessionIdx + 1 < sessionQs.length) {
      setSessionIdx(sessionIdx + 1);
      return;
    }

    if (subTab === 'exam') {
      const pct = Math.round((examCorrect / Math.max(1, sessionQs.length)) * 100);
      const res = completeModuleExam(mod.id, pct);
      setExamResult({ passed: res.passed, pct, newlyCompleted: res.newlyCompleted, xpEarned: res.xpEarned, yenEarned: res.yenEarned });
    } else {
      // Load another batch in infinite safe practice
      startSession('practice');
    }
  };

  // Daily Study Goal progress
  const dg = state.dailyGoals;
  const tp = state.todayProgress;
  const qPct = Math.min(100, Math.round((tp.questions / Math.max(1, dg.questionsTarget)) * 100));
  const aPct = Math.min(100, Math.round((tp.anki / Math.max(1, dg.ankiTarget)) * 100));
  const sPct = Math.min(100, Math.round((tp.studyItems / Math.max(1, dg.studyItemsTarget)) * 100));
  const allDailyGoalsMet =
    tp.questions >= dg.questionsTarget && tp.anki >= dg.ankiTarget && tp.studyItems >= dg.studyItemsTarget;

  return (
    <div className="space-y-6">
      {/* Top Hero: Academy + Daily Study Goals */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7 matrix-panel-bright p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <CharacterPortrait id="mira" size={78} />
            <div className="space-y-1">
              <div className="text-[11px] uppercase tracking-widest text-[#7dff9b]">
                [ ACADEMIA DE AKIHABARA // ENSINO ESTRUTURADO EM 10 MÓDULOS ]
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold glow-text">
                ESTUDE, TREINE SEM RISCO & PROVE SEU NÍVEL!
              </h1>
              <p className="text-xs sm:text-sm text-[#00ff41]/85 leading-relaxed">
                Conteúdo ordenado pelo que <strong>mais cai no JLPT e livros didáticos (Genki / Minna / Shin Kanzen)</strong>. Estude e farme conhecimento no Treino Livre. Passar na <strong>Prova de qualquer Módulo</strong> conclui ele <strong>e todos os anteriores</strong> + aumenta permanentemente seu ATK/DEF/HP!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#00ff41]/25 text-xs">
            <div className="text-[#7dff9b]">
              Módulos Concluídos: <strong>{state.completedModules.length}/10</strong> • Poder Atual:{' '}
              <strong>ATK {combatStats.atk} / DEF {combatStats.def} / HP {combatStats.maxHp}</strong>
            </div>
            <button
              type="button"
              onClick={onGoCampaign}
              className="matrix-btn px-3.5 py-1.5 text-xs font-bold uppercase flex items-center gap-1.5"
            >
              <Swords className="w-4 h-4" /> IR PARA COMBATES HARDCORE
            </button>
          </div>
        </div>

        {/* Daily Study Goals Widget */}
        <div className="xl:col-span-5 matrix-panel p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#7dff9b] flex items-center gap-1.5">
              <Target className="w-4 h-4" /> METAS DE ESTUDO DIÁRIAS (STREAK: {dg.goalStreakDays}d)
            </div>
            <button
              type="button"
              onClick={() => setShowGoalEditor((v) => !v)}
              className="matrix-btn px-2 py-1 text-[10px] flex items-center gap-1"
            >
              <Sliders className="w-3 h-3" /> AJUSTAR
            </button>
          </div>

          {showGoalEditor ? (
            <div className="space-y-2.5 text-xs border border-[#00ff41]/30 bg-[#020c02] p-3">
              <div className="flex flex-wrap gap-1.5">
                {(['casual', 'focused', 'jlpt_hardcore'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      const cfg = GOAL_PRESETS[p];
                      updateDailyGoals({
                        preset: p,
                        questionsTarget: cfg.questions,
                        ankiTarget: cfg.anki,
                        studyItemsTarget: cfg.studyItems,
                      });
                    }}
                    className={`px-2 py-1 text-[11px] ${dg.preset === p ? 'matrix-btn-solid' : 'matrix-btn'}`}
                  >
                    {GOAL_PRESETS[p].label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="text-[10px] text-[#7dff9b]">Questões</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={dg.questionsTarget}
                    onChange={(e) =>
                      updateDailyGoals({ preset: 'custom', questionsTarget: Math.max(5, Number(e.target.value)) })
                    }
                    className="w-full bg-[#010801] border border-[#00ff41]/50 px-2 py-1 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-[#7dff9b]">Anki Cards</span>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={dg.ankiTarget}
                    onChange={(e) =>
                      updateDailyGoals({ preset: 'custom', ankiTarget: Math.max(5, Number(e.target.value)) })
                    }
                    className="w-full bg-[#010801] border border-[#00ff41]/50 px-2 py-1 text-xs"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-[#7dff9b]">Lições/Provas</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={dg.studyItemsTarget}
                    onChange={(e) =>
                      updateDailyGoals({ preset: 'custom', studyItemsTarget: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-full bg-[#010801] border border-[#00ff41]/50 px-2 py-1 text-xs"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {[
                ['Questões praticadas hoje', tp.questions, dg.questionsTarget, qPct],
                ['Revisões Anki SM-2 hoje', tp.anki, dg.ankiTarget, aPct],
                ['Lições / Provas concluídas', tp.studyItems, dg.studyItemsTarget, sPct],
              ].map(([label, cur, target, pct]) => (
                <div key={String(label)} className="space-y-1">
                  <div className="flex justify-between">
                    <span>{label}</span>
                    <span className="text-[#7dff9b] font-bold">
                      {cur}/{target} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#010901] border border-[#00ff41]/35">
                    <div className="h-full bg-[#00ff41] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-1 flex items-center justify-between text-xs">
            {tp.goalClaimed ? (
              <span className="text-[#7dff9b] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> META DIÁRIA DE HOJE CONCLUÍDA!
              </span>
            ) : allDailyGoalsMet ? (
              <button
                type="button"
                onClick={claimDailyGoalBonus}
                className="w-full matrix-btn-solid py-2 text-xs uppercase font-bold flex items-center justify-center gap-1.5"
              >
                <Gift className="w-4 h-4" /> RESGATAR BÔNUS DIÁRIO (+300 XP • +¥500)
              </button>
            ) : (
              <span className="text-[11px] text-[#00ff41]/65">
                Bata as 3 metas hoje para ganhar +300 XP, +¥500 e +50 Afinidade para sua Waifu!
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Split: 10 Modules Sidebar + Module Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Modules Curriculum Track */}
        <div className="lg:col-span-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b] px-1 flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4" /> TRILHA CURRICULAR (ORDEM DE PROVA)
          </div>
          {STUDY_MODULES.map((m) => {
            const done = state.completedModules.includes(m.id);
            const active = m.id === mod.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSelectedModId(m.id);
                  setSubTab('lesson');
                  setExamResult(null);
                }}
                className={`w-full text-left p-3 border transition-all cursor-pointer ${
                  active
                    ? 'border-[#00ff41] bg-[#07240a] glow-box'
                    : done
                    ? 'border-[#166a2a] bg-[#041404] hover:border-[#00ff41]/70'
                    : 'border-[#0d421a] bg-[#020a02] hover:border-[#00ff41]/55'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] mb-0.5">
                  <span className="font-bold text-[#7dff9b]">
                    {m.code} • {m.targetJlpt}
                  </span>
                  {done ? (
                    <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5 text-[10px] flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> CONCLUÍDO
                    </span>
                  ) : (
                    <span className="text-[10px] opacity-60">ABERTO</span>
                  )}
                </div>
                <div className="font-bold text-xs sm:text-sm leading-snug">{m.title}</div>
                <div className="text-[10px] text-[#00ff41]/60 mt-0.5">{m.textbookRef}</div>
              </button>
            );
          })}
        </div>

        {/* Selected Module Workspace */}
        <div className="lg:col-span-8 space-y-4">
          <div className="matrix-panel-bright p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[#00ff41]/25 pb-3">
              <div>
                <div className="text-xs text-[#7dff9b] tracking-wider">
                  {mod.code} // {mod.textbookRef}
                </div>
                <h2 className="text-xl font-extrabold glow-text">{mod.title}</h2>
                <div className="font-jp text-xs text-[#00ff41]/75">{mod.jpTitle}</div>
              </div>
              {state.completedModules.includes(mod.id) && (
                <span className="bg-[#00ff41] text-[#020802] px-2.5 py-1 text-xs font-extrabold self-start">
                  ✓ MÓDULO CERTIFICADO
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm text-[#00ff41]/85">{mod.description}</p>

            {/* 3 Clear Sub-Tabs: Lesson / Safe Practice / Module Certification Exam */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setSubTab('lesson');
                }}
                className={`px-4 py-2 text-xs font-bold uppercase flex items-center gap-1.5 ${
                  subTab === 'lesson' ? 'matrix-btn-solid' : 'matrix-btn'
                }`}
              >
                <BookOpen className="w-4 h-4" /> 1. AULA & CONTEÚDO
              </button>
              <button
                type="button"
                onClick={() => startSession('practice')}
                className={`px-4 py-2 text-xs font-bold uppercase flex items-center gap-1.5 ${
                  subTab === 'practice' ? 'matrix-btn-solid' : 'matrix-btn'
                }`}
              >
                <Dumbbell className="w-4 h-4" /> 2. TREINO SEGURO (FARM XP/¥)
              </button>
              <button
                type="button"
                onClick={() => startSession('exam')}
                className={`px-4 py-2 text-xs font-bold uppercase flex items-center gap-1.5 ${
                  subTab === 'exam' ? 'matrix-btn-solid' : 'matrix-btn'
                }`}
              >
                <Award className="w-4 h-4" /> 3. PROVA DO MÓDULO (CONCLUIR M01–{mod.code})
              </button>
            </div>
          </div>

          {/* ======================== SUBTAB 1: STRUCTURED LESSONS ======================== */}
          {subTab === 'lesson' && (
            <div className="space-y-4">
              {mod.lessons.map((les) => {
                const studied = state.studiedLessons.includes(les.id);
                return (
                  <div key={les.id} className="matrix-panel p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        {les.examFrequencyTag && (
                          <div className="inline-block bg-[#00ff41]/15 border border-[#00ff41]/50 text-[#7dff9b] text-[10px] font-bold px-2 py-0.5 mb-1">
                            {les.examFrequencyTag}
                          </div>
                        )}
                        <h3 className="text-base sm:text-lg font-extrabold text-[#7dff9b]">{les.title}</h3>
                        <div className="font-jp text-xs text-[#00ff41]/65">{les.jpTitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => markLessonStudied(les.id)}
                        className={`px-3 py-1.5 text-xs font-bold shrink-0 ${
                          studied ? 'matrix-btn' : 'matrix-btn-solid'
                        }`}
                      >
                        {studied ? '✓ REVISADA (+15 XP)' : 'CONCLUIR LIÇÃO (+45 XP / +¥60)'}
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-[#00ff41]/90 leading-relaxed">{les.summary}</p>

                    <ul className="space-y-1.5 text-xs sm:text-sm border-l-2 border-[#00ff41]/60 pl-3.5">
                      {les.keyPoints.map((kp, i) => (
                        <li key={i} className="text-[#00ff41]/90">
                          • {kp}
                        </li>
                      ))}
                    </ul>

                    {les.tip && (
                      <div className="bg-[#062208] border border-[#00ff41]/45 p-3 text-xs text-[#7dff9b]">
                        <Sparkles className="w-3.5 h-3.5 inline mr-1.5" />
                        {les.tip}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {les.examples.map((ex, i) => (
                        <div
                          key={i}
                          className="border border-[#00ff41]/25 bg-[#020b02] p-2.5 flex items-start justify-between gap-2"
                        >
                          <div className="space-y-0.5">
                            <div className="text-sm text-[#7dff9b]">
                              <FuriganaText text={ex.f} showFurigana={state.settings.showFurigana} />
                            </div>
                            {state.settings.showRomaji && (
                              <div className="text-[11px] text-[#00ff41]/55">{ex.rm}</div>
                            )}
                            <div className="text-xs">{ex.pt}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => audioEngine.speakJapanese(ex.ja)}
                            className="matrix-btn p-1.5 shrink-0"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Module Key Particles */}
              {modParticles.length > 0 && (
                <div className="matrix-panel p-5 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
                    &gt; PARTÍCULAS PRIORITÁRIAS DESTE MÓDULO ({modParticles.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {modParticles.map((p) => (
                      <div key={p.id} className="border border-[#00ff41]/30 bg-[#020c02] p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-jp text-lg font-black text-[#7dff9b]">
                            {p.particle} <span className="font-mono text-xs opacity-70">({p.romaji})</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              addAnkiCard({
                                type: 'particle',
                                front: p.particle,
                                reading: p.reading,
                                romaji: p.romaji,
                                back: `${p.namePt}: ${p.shortMeaning}`,
                                extra: p.examples[0] ? `${p.examples[0].ja} → ${p.examples[0].pt}` : p.explanation,
                                audioText: p.examples[0]?.ja || p.reading,
                                level: p.level,
                              })
                            }
                            className="matrix-btn px-2 py-0.5 text-[10px]"
                          >
                            + ANKI
                          </button>
                        </div>
                        <div className="text-xs font-bold">{p.namePt}</div>
                        <div className="text-[11px] text-[#00ff41]/80">{p.shortMeaning}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Priority Vocab of this Module */}
              {modVocab.length > 0 && (
                <div className="matrix-panel p-5 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
                      &gt; VOCABULÁRIO MAIS COBRADO EM PROVAS NESTE MÓDULO (TOP {modVocab.length})
                    </span>
                    <span className="text-[11px] text-[#00ff41]/60">Ordenado por frequência em exames & livros</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {modVocab.slice(0, 24).map((v) => {
                      const m = formatMeanings(v.pt, v.en, state.settings.meaningLang, 2);
                      return (
                        <div key={v.id} className="border border-[#00ff41]/25 bg-[#020b02] p-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-jp font-bold text-sm text-[#7dff9b] truncate">
                              {v.w} <span className="text-[11px] font-normal opacity-75">({v.r})</span>
                            </div>
                            <div className="text-[11px] text-[#00ff41]/85 truncate">{m}</div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => audioEngine.speakJapanese(v.w)}
                              className="matrix-btn p-1"
                            >
                              <Volume2 className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                addAnkiCard({
                                  type: 'vocab',
                                  front: v.w,
                                  reading: v.r,
                                  romaji: v.rm,
                                  back: m,
                                  audioText: v.w,
                                  level: v.lv || undefined,
                                })
                              }
                              className="matrix-btn p-1"
                            >
                              <BookPlus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Priority Kanji of this Module */}
              {modKanji.length > 0 && (
                <div className="matrix-panel p-5 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-widest text-[#7dff9b]">
                    &gt; KANJIS PRIORITÁRIOS DESTE MÓDULO (ORDEM ESCOLAR & FREQUÊNCIA)
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {modKanji.slice(0, 24).map((k) => (
                      <button
                        key={k.c}
                        type="button"
                        onClick={() => {
                          audioEngine.speakJapanese((k.kun[0] || k.on[0] || k.c).replace(/[-.]/g, ''));
                          addAnkiCard({
                            type: 'kanji',
                            front: k.c,
                            reading: `On: ${k.on.join('・')} / Kun: ${k.kun.join('・')}`,
                            back: formatMeanings(k.pt, k.en, state.settings.meaningLang, 3),
                            audioText: (k.kun[0] || k.on[0] || k.c).replace(/[-.]/g, ''),
                            level: k.lv,
                          });
                        }}
                        title="Clique para ouvir e salvar no Anki"
                        className="border border-[#00ff41]/30 bg-[#020c02] hover:border-[#00ff41] p-2 text-center cursor-pointer"
                      >
                        <div className="font-jp text-2xl font-bold text-[#7dff9b]">{k.c}</div>
                        <div className="text-[10px] truncate">{k.pt[0] || k.en[0] || '—'}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ======================== SUBTAB 2 & 3: SAFE PRACTICE OR MODULE EXAM ======================== */}
          {(subTab === 'practice' || subTab === 'exam') && (
            <div className="matrix-panel-bright p-5 sm:p-6 space-y-5">
              {subTab === 'exam' && !examResult && (
                <div className="border border-[#00ff41]/50 bg-[#051d06] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>PROVA DE CERTIFICAÇÃO ({mod.code}):</strong> Acerte pelo menos{' '}
                    <strong>{mod.examPassPct}%</strong> para concluir <strong>{mod.code} + todos os módulos anteriores</strong>!
                  </span>
                  <span className="font-bold text-[#7dff9b]">
                    Questão {sessionIdx + 1}/{sessionQs.length} • Acertos: {examCorrect}
                  </span>
                </div>
              )}
              {subTab === 'practice' && (
                <div className="border border-[#00ff41]/35 bg-[#031304] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>TREINO SEGURO (FARM DE CONHECIMENTO):</strong> Zero perda de HP! Cada acerto dá XP, ¥ e Afinidade de Waifu.
                  </span>
                  <span className="text-[#7dff9b]">Lote {sessionIdx + 1}/{sessionQs.length}</span>
                </div>
              )}

              {sessionLoading ? (
                <div className="py-10 text-center animate-blink">GERANDO QUESTÕES DO MÓDULO...</div>
              ) : examResult ? (
                <div className="py-6 text-center space-y-4">
                  <div className="inline-block px-3 py-1 bg-[#00ff41] text-[#020802] font-bold text-sm">
                    {examResult.passed ? '★ APROVADO NA PROVA DO MÓDULO!' : '✕ NOTA INSUFICIENTE — CONTINUE TREINANDO!'}
                  </div>
                  <div className="text-4xl font-black glow-text">{examResult.pct}%</div>
                  <p className="text-xs sm:text-sm text-[#00ff41]/85 max-w-lg mx-auto">
                    {examResult.passed
                      ? `Excelente! Você concluiu ${mod.code}${
                          examResult.newlyCompleted.length > 1
                            ? ` e automaticamente concluiu mais ${examResult.newlyCompleted.length - 1} módulo(s) anterior(es)`
                            : ''
                        }! Ganhou +${examResult.xpEarned} XP, +¥${examResult.yenEarned} e bônus permanente de ATK/DEF/HP!`
                      : `Você precisa de pelo menos ${mod.examPassPct}% para concluir este módulo. Revise a Aula e faça o Treino Seguro!`}
                  </p>
                  <div className="flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => startSession('practice')}
                      className="matrix-btn px-4 py-2 text-xs font-bold uppercase"
                    >
                      TREINO SEGURO
                    </button>
                    <button
                      type="button"
                      onClick={() => startSession('exam')}
                      className="matrix-btn-solid px-5 py-2 text-xs font-bold uppercase"
                    >
                      {examResult.passed ? 'REFAZER PROVA' : 'TENTAR PROVA NOVAMENTE'}
                    </button>
                  </div>
                </div>
              ) : q ? (
                <div className="space-y-4">
                  <div className="border border-[#00ff41]/30 bg-[#020c02] p-5 text-center space-y-2">
                    <div className="text-[11px] text-[#7dff9b] uppercase">{q.promptLabel}</div>
                    {q.mode === 'listening' && !listeningRevealed && answered === null ? (
                      <div className="py-4 space-y-3">
                        <div className="text-xs text-[#00ff41]/75 uppercase tracking-widest">
                          [ SINAL DE ÁUDIO — ESCUTE EM JAPONÊS E ESCOLHA A ALTERNATIVA! ]
                        </div>
                        <div className="flex justify-center flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => q.audioText && audioEngine.speakJapanese(q.audioText, false)}
                            className="matrix-btn-solid px-5 py-2.5 text-xs font-bold inline-flex items-center gap-1.5"
                          >
                            <Volume2 className="w-4 h-4" /> OUVIR (1.0x)
                          </button>
                          <button
                            type="button"
                            onClick={() => q.audioText && audioEngine.speakJapanese(q.audioText, true)}
                            className="matrix-btn px-4 py-2.5 text-xs inline-flex items-center gap-1.5"
                          >
                            <Volume2 className="w-4 h-4" /> DEVAGAR (0.7x)
                          </button>
                          <button
                            type="button"
                            onClick={() => setListeningRevealed(true)}
                            className="matrix-btn px-3 py-2.5 text-xs inline-flex items-center gap-1"
                          >
                            <Eye className="w-4 h-4" /> SEM ÁUDIO? VER TEXTO
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="font-jp text-3xl sm:text-4xl font-bold glow-text py-2">
                          {q.mode === 'listening' ? (
                            q.audioText
                          ) : q.promptFurigana ? (
                            <FuriganaText text={q.promptFurigana} showFurigana={state.settings.showFurigana} />
                          ) : (
                            q.promptMain
                          )}
                        </div>
                        {q.promptSub && <p className="text-xs text-[#00ff41]/80">{q.promptSub}</p>}
                        {q.audioText && (
                          <div className="flex justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => audioEngine.speakJapanese(q.audioText!, false)}
                              className="matrix-btn px-3 py-1 text-xs inline-flex items-center gap-1"
                            >
                              <Volume2 className="w-3.5 h-3.5" /> OUVIR (JA-JP)
                            </button>
                            <button
                              type="button"
                              onClick={() => audioEngine.speakJapanese(q.audioText!, true)}
                              className="matrix-btn px-2.5 py-1 text-xs"
                            >
                              0.7x
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {q.mode === 'typing' ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!typingInput.trim() || answered !== null) return;
                        const raw = typingInput.trim().toLowerCase();
                        const accepted = (q.acceptedAnswers || [q.correctAnswer]).map((x) => x.toLowerCase());
                        const ok =
                          accepted.includes(raw) ||
                          accepted.includes(wanakana.toHiragana(raw)) ||
                          accepted.includes(wanakana.toRomaji(raw).toLowerCase());
                        handleAnswer(ok, typingInput.trim());
                      }}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        type="text"
                        disabled={answered !== null}
                        value={typingInput}
                        onChange={(e) => setTypingInput(e.target.value)}
                        placeholder="Digite em romaji ou hiragana..."
                        className="flex-1 bg-[#010901] border border-[#00ff41] px-4 py-3 font-jp text-base text-[#00ff41]"
                      />
                      <button
                        type="submit"
                        disabled={answered !== null || !typingInput.trim()}
                        className="matrix-btn-solid px-6 py-3 text-xs uppercase font-bold"
                      >
                        CONFERIR
                      </button>
                    </form>
                  ) : q.mode === 'sentence_order' && q.sentenceBlocks ? (
                    <div className="space-y-3">
                      <div className="min-h-[56px] border border-[#00ff41]/55 bg-[#010901] p-2.5 flex flex-wrap gap-2 items-center">
                        {builtBlocks.map((bIdx, pos) => (
                          <button
                            key={pos}
                            type="button"
                            disabled={answered !== null}
                            onClick={() => setBuiltBlocks((p) => p.filter((_, idx) => idx !== pos))}
                            className="bg-[#00ff41] text-[#020802] font-jp font-bold px-3 py-1 text-sm"
                          >
                            {q.sentenceBlocks![bIdx]}
                          </button>
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2 justify-center">
                        {q.sentenceBlocks.map((b, i) => (
                          <button
                            key={i}
                            type="button"
                            disabled={builtBlocks.includes(i) || answered !== null}
                            onClick={() => setBuiltBlocks((p) => [...p, i])}
                            className="matrix-btn px-3.5 py-2 font-jp text-sm font-bold"
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-center">
                        <button
                          type="button"
                          disabled={answered !== null || builtBlocks.length !== q.sentenceBlocks.length}
                          onClick={() => {
                            const str = builtBlocks.map((i) => q.sentenceBlocks![i]).join('');
                            handleAnswer(str === q.correctBlocks!.join(''), str);
                          }}
                          className="matrix-btn-solid px-5 py-2 text-xs uppercase font-bold"
                        >
                          CONFIRMAR FRASE
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(q.options || []).map((opt, idx) => {
                        const isCorrect = opt === q.correctAnswer;
                        const isChosen = opt === selectedChoice;
                        let cls = 'matrix-btn';
                        if (answered !== null) {
                          if (isCorrect) cls = 'bg-[#00ff41] text-[#020802] border border-[#00ff41] font-bold';
                          else if (isChosen) cls = 'border border-dashed border-[#00ff41]/50 opacity-50 line-through';
                          else cls = 'border border-[#00ff41]/15 opacity-35';
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            disabled={answered !== null}
                            onClick={() => handleAnswer(isCorrect, opt)}
                            className={`p-3.5 text-left font-jp text-sm sm:text-base flex items-center justify-between gap-2 ${cls}`}
                          >
                            <span>[{idx + 1}] {opt}</span>
                            {answered !== null && isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                            {answered !== null && isChosen && !isCorrect && <XCircle className="w-5 h-5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {answered !== null && (
                    <div className="border border-[#00ff41] bg-[#051d06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="text-xs sm:text-sm space-y-1">
                        <div className="font-bold text-[#7dff9b]">
                          {answered === 'correct' ? '✓ CORRETO! (+XP & +¥)' : `✕ RESPOSTA: ${q.correctAnswer}`}
                        </div>
                        <p className="text-[#00ff41]/85">{q.explanation}</p>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        {q.ankiPayload && (
                          <button
                            type="button"
                            onClick={() => addAnkiCard(q.ankiPayload!)}
                            className="matrix-btn px-3 py-2 text-xs flex items-center gap-1"
                          >
                            <BookPlus className="w-4 h-4" /> + ANKI
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleNext}
                          className="matrix-btn-solid px-5 py-2 text-xs uppercase font-bold flex items-center gap-1"
                        >
                          PRÓXIMA <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
