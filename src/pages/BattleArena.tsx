import React, { useEffect, useState, useCallback, useRef } from 'react';
import * as wanakana from 'wanakana';
import {
  Volume2,
  Shield,
  Zap,
  Sparkles,
  BookPlus,
  LogOut,
  RotateCcw,
  Eye,
  Heart,
  Flame,
  ArrowRight,
  Skull,
  Trophy,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { BattleQuestion, StageConfig } from '../types';
import { generateBattleQuestions } from '../services/battleGenerator';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { DialogueModal } from '../components/DialogueModal';
import { FuriganaText } from '../components/FuriganaText';

interface Props {
  stage: StageConfig;
  endless?: boolean;
  onExit: () => void;
}

export const BattleArena: React.FC<Props> = ({ stage, endless = false, onExit }) => {
  const { state, recordAnswer, finishBattle, addAnkiCard, consumeItem } = useGame();

  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<BattleQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);

  // Dialogues
  const [activeDialogue, setActiveDialogue] = useState<'intro' | 'boss_mid' | 'outro' | null>(
    stage.introDialogue?.length ? 'intro' : null
  );
  const [bossMidShown, setBossMidShown] = useState(false);

  // Combat stats
  const [playerHp, setPlayerHp] = useState(state.maxHp);
  const [playerSp, setPlayerSp] = useState(state.maxSp);
  const [enemyHp, setEnemyHp] = useState(stage.enemyHp);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [tookDamage, setTookDamage] = useState(false);
  const [endlessWave, setEndlessWave] = useState(1);

  // Active turn state
  const [answered, setAnswered] = useState<'correct' | 'wrong' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);
  const [typingInput, setTypingInput] = useState('');
  const [autoKanaTyping, setAutoKanaTyping] = useState(false);
  const [builtBlocks, setBuiltBlocks] = useState<number[]>([]);
  const [listeningRevealed, setListeningRevealed] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);

  // Buffs & FX
  const [shieldActive, setShieldActive] = useState(false);
  const [doubleNextDmg, setDoubleNextDmg] = useState(false);
  const [xpBuffActive, setXpBuffActive] = useState(false);
  const [enemyShake, setEnemyShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);
  const [floatingDmg, setFloatingDmg] = useState<{ text: string; id: number } | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([
    `> ENCONTRO INICIADO: ${stage.enemyName} (${stage.enemyJpName})`,
  ]);
  const [resultScreen, setResultScreen] = useState<{
    won: boolean;
    xpEarned: number;
    yenEarned: number;
    accuracy: number;
    leveledUp: boolean;
    newLevel: number;
  } | null>(null);

  const typingRef = useRef<HTMLInputElement | null>(null);
  const q = questions[qIdx];

  const loadMoreQuestions = useCallback(async () => {
    const batch = await generateBattleQuestions({
      contentFocus: stage.contentFocus,
      jlptPool: stage.jlptPool,
      modes: stage.modes,
      meaningLang: state.settings.meaningLang,
      count: 18,
    });
    return batch;
  }, [stage.contentFocus, stage.jlptPool, stage.modes, state.settings.meaningLang]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadMoreQuestions().then((batch) => {
      if (!alive) return;
      setQuestions(batch);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [loadMoreQuestions]);

  // Auto-speak listening questions & focus typing input
  useEffect(() => {
    if (!q || activeDialogue || resultScreen || loading) return;
    if (q.mode === 'listening' && q.audioText) {
      const t = window.setTimeout(() => audioEngine.speakJapanese(q.audioText!), 220);
      return () => clearTimeout(t);
    }
    if (q.mode === 'typing') {
      const t = window.setTimeout(() => typingRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [q, activeDialogue, resultScreen, loading]);

  const addLog = (msg: string) => setBattleLog((prev) => [msg, ...prev].slice(0, 6));

  const concludeBattle = useCallback(
    (won: boolean, finalCorrect: number, finalWrong: number, finalMaxCombo: number, tookHit: boolean) => {
      const total = Math.max(1, finalCorrect + finalWrong);
      const accuracy = Math.round((finalCorrect / total) * 100);
      const baseXp = endless ? finalCorrect * 22 + endlessWave * 40 : won ? stage.xpReward : Math.round(stage.xpReward * 0.25);
      const baseYen = endless ? finalCorrect * 26 + endlessWave * 50 : won ? stage.yenReward : Math.round(stage.yenReward * 0.2);
      const accuracyBonus = accuracy >= 90 ? 1.2 : 1;
      const buffMult = xpBuffActive ? 1.5 : 1;
      const xpEarned = Math.round(baseXp * accuracyBonus * buffMult);
      const yenEarned = Math.round(baseYen * accuracyBonus);

      const res = finishBattle({
        stageId: endless ? undefined : stage.id,
        stageTitle: endless ? `${stage.title} (Wave ${endlessWave})` : stage.title,
        isBoss: stage.isBoss,
        won,
        noHit: !tookHit,
        accuracy,
        maxCombo: finalMaxCombo,
        questionsAnswered: finalCorrect + finalWrong,
        xpEarned,
        yenEarned,
        dropRelicId: won ? stage.dropRelic?.id : undefined,
      });

      if (won) {
        audioEngine.playVictory();
        if (stage.outroDialogue?.length) {
          setActiveDialogue('outro');
        }
      } else {
        audioEngine.playDefeat();
      }

      setResultScreen({
        won,
        xpEarned,
        yenEarned,
        accuracy,
        leveledUp: res.leveledUp,
        newLevel: res.newLevel,
      });
    },
    [endless, endlessWave, finishBattle, stage, xpBuffActive]
  );

  const resolveAnswer = useCallback(
    (isCorrect: boolean, chosenText?: string) => {
      if (!q || answered !== null) return;
      setAnswered(isCorrect ? 'correct' : 'wrong');
      if (chosenText !== undefined) setSelectedChoice(chosenText);

      // Speak Japanese audio after answering so player always reinforces listening!
      if (q.audioText) {
        audioEngine.speakJapanese(q.audioText);
      }

      const nextCombo = isCorrect ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const nextCorrect = correctCount + (isCorrect ? 1 : 0);
      const nextWrong = wrongCount + (isCorrect ? 0 : 1);

      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);

      // Track telemetry + auto-Anki on mistakes
      recordAnswer({
        category: q.category,
        mode: q.mode,
        correct: isCorrect,
        combo: nextCombo,
        seenKey:
          q.category === 'kanji' && q.ankiPayload?.front
            ? { kind: 'kanji', value: q.ankiPayload.front }
            : q.category === 'vocab' && q.ankiPayload?.front
            ? { kind: 'vocab', value: q.ankiPayload.front }
            : q.category === 'particle' && q.ankiPayload?.front
            ? { kind: 'particle', value: q.ankiPayload.front }
            : undefined,
        mistakeAnki: !isCorrect ? q.ankiPayload : undefined,
      });

      if (isCorrect) {
        const upgMult = state.upgrades.includes('upg_crit') ? 1.25 : 1;
        const modeBonus = q.mode === 'typing' || q.mode === 'sentence_order' ? 1.3 : 1;
        const comboMult = 1 + Math.min(nextCombo, 10) * 0.1;
        const skillMult = doubleNextDmg ? 2 : 1;
        const baseDmg = 34 + state.level * 2;
        const dmg = Math.round(baseDmg * upgMult * modeBonus * comboMult * skillMult);
        const isCrit = doubleNextDmg || nextCombo >= 4 || q.mode === 'typing';

        if (isCrit) audioEngine.playCrit();
        else audioEngine.playHit(nextCombo);

        const nextEnemyHp = Math.max(0, enemyHp - dmg);
        setEnemyHp(nextEnemyHp);
        setEnemyShake(true);
        setFloatingDmg({
          text: isCrit ? `CRITICAL -${dmg}!` : `-${dmg}`,
          id: Date.now(),
        });
        window.setTimeout(() => setEnemyShake(false), 350);

        // Regen SP on hit
        const spRegen = state.upgrades.includes('upg_sp') ? 10 : 6;
        setPlayerSp((sp) => Math.min(state.maxSp, sp + spRegen));
        if (doubleNextDmg) {
          setPlayerHp((hp) => Math.min(state.maxHp, hp + 15));
          setDoubleNextDmg(false);
        }

        addLog(
          `> ACERTO! ${isCrit ? '[CRIT] ' : ''}Causou ${dmg} de dano! (Combo x${nextCombo})`
        );

        // Boss Phase 2 Trigger at <= 50% HP
        if (
          stage.isBoss &&
          !bossMidShown &&
          nextEnemyHp > 0 &&
          nextEnemyHp <= stage.enemyHp * 0.5 &&
          stage.bossMidDialogue?.length
        ) {
          setBossMidShown(true);
          audioEngine.playBossAlert();
          setActiveDialogue('boss_mid');
        }

        if (nextEnemyHp <= 0) {
          if (endless) {
            // Spawn next wave in Endless Dungeon!
            const nextWave = endlessWave + 1;
            setEndlessWave(nextWave);
            setEnemyHp(Math.round(stage.enemyHp * (1 + nextWave * 0.28)));
            setPlayerHp((hp) => Math.min(state.maxHp, hp + 25));
            addLog(`> WAVE ${endlessWave} LIMPA! +25 HP! Inimigo Wave ${nextWave} apareceu!`);
            audioEngine.playSkill();
          } else {
            window.setTimeout(() => {
              concludeBattle(true, nextCorrect, nextWrong, nextMaxCombo, tookDamage);
            }, 650);
          }
        }
      } else {
        // Wrong answer -> Enemy counterattacks!
        audioEngine.playDamage();
        if (shieldActive) {
          setShieldActive(false);
          addLog(`> ERRO! Mas o AMULETO DE KANDA bloqueou 100% do dano!`);
        } else {
          const enemyAtk = stage.isBoss ? 22 : 16;
          const nextHp = Math.max(0, playerHp - enemyAtk);
          setPlayerHp(nextHp);
          setTookDamage(true);
          setPlayerShake(true);
          window.setTimeout(() => setPlayerShake(false), 350);
          addLog(
            `> ERRO! ${stage.enemyName} contra-atacou por -${enemyAtk} HP.${
              state.settings.autoAddMistakesToAnki && q.ankiPayload ? ' [Salvo no Anki]' : ''
            }`
          );
          if (nextHp <= 0) {
            window.setTimeout(() => {
              concludeBattle(false, nextCorrect, nextWrong, nextMaxCombo, true);
            }, 650);
          }
        }
      }
    },
    [
      answered,
      bossMidShown,
      combo,
      concludeBattle,
      correctCount,
      doubleNextDmg,
      endless,
      endlessWave,
      enemyHp,
      maxCombo,
      playerHp,
      q,
      recordAnswer,
      shieldActive,
      stage,
      state.level,
      state.maxHp,
      state.maxSp,
      state.settings.autoAddMistakesToAnki,
      state.upgrades,
      tookDamage,
      wrongCount,
    ]
  );

  const handleNextQuestion = useCallback(async () => {
    if (!endless && (enemyHp <= 0 || playerHp <= 0)) return;
    audioEngine.playClick();
    setAnswered(null);
    setSelectedChoice(null);
    setEliminatedOpts([]);
    setTypingInput('');
    setBuiltBlocks([]);
    setListeningRevealed(false);
    setHintRevealed(false);

    if (qIdx + 1 < questions.length) {
      setQIdx(qIdx + 1);
    } else {
      const more = await loadMoreQuestions();
      setQuestions(more);
      setQIdx(0);
    }
  }, [endless, enemyHp, loadMoreQuestions, playerHp, qIdx, questions.length]);

  const handleSubmitTyping = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q || answered !== null || !typingInput.trim()) return;
    const raw = typingInput.trim().toLowerCase();
    const asKana = wanakana.toHiragana(raw);
    const asRomaji = wanakana.toRomaji(raw).toLowerCase();
    const accepted = (q.acceptedAnswers || [q.correctAnswer]).map((a) => a.toLowerCase().trim());
    const ok =
      accepted.includes(raw) ||
      accepted.includes(asKana) ||
      accepted.includes(asRomaji) ||
      accepted.includes(wanakana.toHiragana(q.correctAnswer));
    resolveAnswer(ok, typingInput.trim());
  };

  const handleSubmitSentence = () => {
    if (!q || !q.sentenceBlocks || !q.correctBlocks || answered !== null) return;
    const assembled = builtBlocks.map((i) => q.sentenceBlocks![i]).join('');
    const target = q.correctBlocks.join('');
    resolveAnswer(assembled === target, assembled);
  };

  // Keyboard shortcuts (1-4 for options, Enter to advance)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (activeDialogue || resultScreen || !q) return;
      if (answered !== null && e.key === 'Enter') {
        e.preventDefault();
        handleNextQuestion();
        return;
      }
      if (answered === null && q.options && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opt = q.options[idx];
        if (opt && !eliminatedOpts.includes(opt)) {
          e.preventDefault();
          resolveAnswer(opt === q.correctAnswer, opt);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDialogue, answered, eliminatedOpts, handleNextQuestion, q, resolveAnswer, resultScreen]);

  // === SKILLS ===
  const useSkill5050 = () => {
    if (!q?.options || answered !== null || playerSp < 15 || eliminatedOpts.length > 0) return;
    const wrongs = q.options.filter((o) => o !== q.correctAnswer);
    const toEliminate = wrongs.slice(0, 2);
    setEliminatedOpts(toEliminate);
    setPlayerSp((sp) => sp - 15);
    audioEngine.playSkill();
    addLog('> SKILL [50/50 FILTER]: 2 alternativas falsas purgadas!');
  };

  const useSkillHint = () => {
    if (!q || answered !== null || playerSp < 10 || hintRevealed) return;
    setHintRevealed(true);
    setListeningRevealed(true);
    setPlayerSp((sp) => sp - 10);
    audioEngine.playSkill();
    if (q.audioText) audioEngine.speakJapanese(q.audioText, true);
    addLog('> SKILL [SCAN NEURAL]: Dica e áudio lento ativados!');
  };

  const useSkillBankai = () => {
    if (answered !== null || playerSp < 25 || doubleNextDmg) return;
    setDoubleNextDmg(true);
    setPlayerSp((sp) => sp - 25);
    audioEngine.playSkill();
    addLog('> SKILL [KOTODAMA OVERDRIVE]: Próximo acerto = 2x DANO + 15 HP!');
  };

  // === ITEMS ===
  const useInventoryItem = (id: 'ramune' | 'boss_coffee' | 'kanda_omamori' | 'matcha_pocky') => {
    if ((state.inventory[id] || 0) <= 0) return;
    if (id === 'ramune' && playerHp >= state.maxHp) return;
    if (id === 'boss_coffee' && playerSp >= state.maxSp) return;
    if (id === 'kanda_omamori' && shieldActive) return;
    if (id === 'matcha_pocky' && xpBuffActive) return;
    if (!consumeItem(id)) return;
    audioEngine.playSkill();
    if (id === 'ramune') {
      setPlayerHp((hp) => Math.min(state.maxHp, hp + 50));
      addLog('> ITEM [Ramune]: +50 HP restaurado!');
    } else if (id === 'boss_coffee') {
      setPlayerSp((sp) => Math.min(state.maxSp, sp + 40));
      addLog('> ITEM [Boss Coffee]: +40 SP restaurado!');
    } else if (id === 'kanda_omamori') {
      setShieldActive(true);
      addLog('> ITEM [Amuleto de Kanda]: Escudo contra próximo erro ativado!');
    } else if (id === 'matcha_pocky') {
      setXpBuffActive(true);
      addLog('> ITEM [Pocky de Matcha]: Buff +50% XP ativado para esta batalha!');
    }
  };

  if (loading) {
    return (
      <div className="matrix-panel-bright p-10 text-center space-y-3">
        <div className="text-xl font-bold animate-blink">CARREGANDO ARENA NEURAL DE AKIHABARA...</div>
        <p className="text-xs text-[#00ff41]/70">Sincronizando bancos de Kanji, Vocabulário e Partículas...</p>
      </div>
    );
  }

  const enemyMaxHp = endless ? Math.round(stage.enemyHp * (1 + (endlessWave - 1) * 0.28)) : stage.enemyHp;
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemyHp / enemyMaxHp) * 100)));
  const playerHpPct = Math.max(0, Math.min(100, Math.round((playerHp / state.maxHp) * 100)));
  const playerSpPct = Math.max(0, Math.min(100, Math.round((playerSp / state.maxSp) * 100)));

  return (
    <div className="space-y-4">
      {/* Dialogues */}
      {activeDialogue === 'intro' && stage.introDialogue && (
        <DialogueModal lines={stage.introDialogue} onFinish={() => setActiveDialogue(null)} />
      )}
      {activeDialogue === 'boss_mid' && stage.bossMidDialogue && (
        <DialogueModal lines={stage.bossMidDialogue} onFinish={() => setActiveDialogue(null)} />
      )}
      {activeDialogue === 'outro' && stage.outroDialogue && (
        <DialogueModal lines={stage.outroDialogue} onFinish={() => setActiveDialogue(null)} />
      )}

      {/* Top Battle Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#00ff41]/30 pb-2">
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2 py-0.5 bg-[#00ff41] text-[#020802] font-bold">
            {endless ? `DUNGEON WAVE ${endlessWave}` : stage.isBoss ? '☠ BOSS BATTLE' : `FASE ${stage.code}`}
          </span>
          <span className="font-bold text-[#7dff9b]">{stage.title}</span>
          {xpBuffActive && (
            <span className="border border-[#00ff41] px-1.5 py-0.5 text-[10px]">+50% XP BUFF</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {endless && !resultScreen && (
            <button
              type="button"
              onClick={() => concludeBattle(true, correctCount, wrongCount, maxCombo, tookDamage)}
              className="matrix-btn px-3 py-1 text-xs"
            >
              EXTRAIR RECOMPENSAS
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              audioEngine.playClick();
              onExit();
            }}
            className="matrix-btn px-3 py-1 text-xs flex items-center gap-1"
          >
            <LogOut className="w-3.5 h-3.5" /> FUGIR
          </button>
        </div>
      </div>

      {/* Combatants HUD */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Player HUD */}
        <div className={`matrix-panel p-4 space-y-2.5 ${playerShake ? 'animate-shake border-[#7dff9b]' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <CharacterPortrait id="player" size={56} />
              <div>
                <div className="text-sm font-bold flex items-center gap-2">
                  <span>{state.playerName}</span>
                  <span className="text-[11px] border border-[#00ff41]/40 px-1.5">LV.{state.level}</span>
                </div>
                <div className="text-[11px] text-[#7dff9b] flex items-center gap-2 mt-0.5">
                  <span className="flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> COMBO x{combo}
                  </span>
                  {combo >= 4 && <span className="bg-[#00ff41] text-[#020802] px-1 font-bold">OVERCLOCK!</span>}
                  {shieldActive && <span className="border border-[#00ff41] px-1">🛡 ESCUDO</span>}
                  {doubleNextDmg && <span className="bg-[#00ff41] text-[#020802] px-1 font-bold">2x CRIT</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> HP</span>
                <span>{playerHp} / {state.maxHp}</span>
              </div>
              <div className="h-2.5 bg-[#010901] border border-[#00ff41]/50">
                <div className="h-full bg-[#00ff41] transition-all duration-300" style={{ width: `${playerHpPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> SP (SKILLS)</span>
                <span>{playerSp} / {state.maxSp}</span>
              </div>
              <div className="h-2 bg-[#010901] border border-[#00ff41]/40">
                <div className="h-full bg-[#7dff9b]/80 transition-all duration-300" style={{ width: `${playerSpPct}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Enemy HUD */}
        <div
          className={`matrix-panel p-4 space-y-2.5 relative overflow-hidden ${
            enemyShake ? 'animate-shake border-[#7dff9b]' : stage.isBoss ? 'border-[#00ff41]' : ''
          }`}
        >
          {floatingDmg && (
            <div
              key={floatingDmg.id}
              className="absolute right-6 top-4 text-xl font-extrabold text-[#7dff9b] glow-text animate-float-up pointer-events-none z-20"
            >
              {floatingDmg.text}
            </div>
          )}
          <div className="flex items-center gap-3">
            <CharacterPortrait
              id={stage.enemySprite}
              size={64}
              glitch={stage.isBoss || enemyShake || bossMidShown}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm sm:text-base">{stage.enemyName}</span>
                {bossMidShown && (
                  <span className="bg-[#00ff41] text-[#020802] text-[10px] font-bold px-1.5 py-0.5">
                    PHASE II
                  </span>
                )}
              </div>
              <div className="font-jp text-xs text-[#7dff9b]">{stage.enemyJpName}</div>
              <div className="mt-2 text-xs">
                <div className="flex justify-between mb-0.5">
                  <span>INTEGRIDADE DO VÍRUS (HP)</span>
                  <span>{enemyHp} / {enemyMaxHp}</span>
                </div>
                <div className="h-3 bg-[#010901] border border-[#00ff41]/60">
                  <div
                    className="h-full bg-[#00ff41] transition-all duration-300"
                    style={{ width: `${enemyHpPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Victory / Defeat Overlay */}
      {resultScreen && !activeDialogue ? (
        <div className="matrix-panel-bright p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#00ff41] text-[#020802] font-bold text-sm">
            {resultScreen.won ? <Trophy className="w-4 h-4" /> : <Skull className="w-4 h-4" />}
            {resultScreen.won ? 'VITÓRIA — SETOR PURIFICADO!' : 'DERROTA — SINAL INTERROMPIDO'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold glow-text">
            {resultScreen.won ? `${stage.enemyName} DERROTADO!` : 'TENTE NOVAMENTE, KOUHAI!'}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto text-xs">
            <div className="border border-[#00ff41]/40 p-3 bg-[#020d02]">
              <div className="text-[#00ff41]/65">XP GANHO</div>
              <div className="text-xl font-bold text-[#7dff9b]">+{resultScreen.xpEarned}</div>
            </div>
            <div className="border border-[#00ff41]/40 p-3 bg-[#020d02]">
              <div className="text-[#00ff41]/65">YEN GANHO</div>
              <div className="text-xl font-bold text-[#7dff9b]">+¥{resultScreen.yenEarned}</div>
            </div>
            <div className="border border-[#00ff41]/40 p-3 bg-[#020d02]">
              <div className="text-[#00ff41]/65">PRECISÃO</div>
              <div className="text-xl font-bold text-[#7dff9b]">{resultScreen.accuracy}%</div>
            </div>
            <div className="border border-[#00ff41]/40 p-3 bg-[#020d02]">
              <div className="text-[#00ff41]/65">COMBO MÁX.</div>
              <div className="text-xl font-bold text-[#7dff9b]">x{maxCombo}</div>
            </div>
          </div>

          {resultScreen.won && stage.dropRelic && (
            <div className="inline-block border border-[#00ff41] bg-[#062409] px-4 py-2 text-xs">
              <Sparkles className="w-4 h-4 inline mr-1.5" />
              RELÍQUIA OBTIDA: <strong>{stage.dropRelic.name}</strong> — {stage.dropRelic.desc}
            </div>
          )}

          {resultScreen.leveledUp && (
            <div className="text-sm font-bold text-[#7dff9b] glow-text">
              ▲ LEVEL UP! AGORA VOCÊ É NÍVEL {resultScreen.newLevel}! ▲
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setResultScreen(null);
                setEnemyHp(stage.enemyHp);
                setPlayerHp(state.maxHp);
                setPlayerSp(state.maxSp);
                setCombo(0);
                setMaxCombo(0);
                setCorrectCount(0);
                setWrongCount(0);
                setTookDamage(false);
                setBossMidShown(false);
                setEndlessWave(1);
                handleNextQuestion();
              }}
              className="matrix-btn px-5 py-2.5 text-xs uppercase font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> LUTAR NOVAMENTE
            </button>
            <button
              type="button"
              onClick={onExit}
              className="matrix-btn-solid px-6 py-2.5 text-xs uppercase font-bold"
            >
              VOLTAR AO MAPA
            </button>
          </div>
        </div>
      ) : q ? (
        /* Active Question Arena */
        <div className="matrix-panel-bright p-5 sm:p-6 space-y-5">
          {/* Exercise Prompt */}
          <div className="space-y-3 text-center border border-[#00ff41]/30 bg-[#020c02] p-5">
            <div className="flex items-center justify-between text-[11px] text-[#7dff9b] uppercase tracking-wider">
              <span>{q.promptLabel}</span>
              <span className="border border-[#00ff41]/40 px-1.5 py-0.5">{q.level}</span>
            </div>

            {q.mode === 'listening' && !listeningRevealed && answered === null ? (
              <div className="py-4 space-y-3">
                <div className="text-xs text-[#00ff41]/70 uppercase tracking-widest">
                  [ SINAL DE ÁUDIO CRIPTOGRAFADO — ESCUTE EM JAPONÊS ]
                </div>
                <div className="flex justify-center items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => q.audioText && audioEngine.speakJapanese(q.audioText, false)}
                    className="matrix-btn-solid px-5 py-2.5 text-sm flex items-center gap-2"
                  >
                    <Volume2 className="w-5 h-5" /> OUVIR (1.0x)
                  </button>
                  <button
                    type="button"
                    onClick={() => q.audioText && audioEngine.speakJapanese(q.audioText, true)}
                    className="matrix-btn px-4 py-2.5 text-xs flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> DEVAGAR (0.7x)
                  </button>
                  <button
                    type="button"
                    onClick={() => setListeningRevealed(true)}
                    className="matrix-btn px-3 py-2.5 text-xs flex items-center gap-1"
                    title="Sem áudio? Revelar texto"
                  >
                    <Eye className="w-4 h-4" /> VER TEXTO
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-2 space-y-2">
                <div className="font-jp text-2xl sm:text-4xl font-bold glow-text leading-relaxed">
                  {q.promptFurigana ? (
                    <FuriganaText text={q.promptFurigana} showFurigana={state.settings.showFurigana} />
                  ) : (
                    q.promptMain
                  )}
                </div>
                {q.promptSub && (
                  <p className="text-xs sm:text-sm text-[#00ff41]/80">{q.promptSub}</p>
                )}
                {q.audioText && (
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(q.audioText!, false)}
                      className="matrix-btn px-3 py-1 text-xs inline-flex items-center gap-1.5"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> OUVIR
                    </button>
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(q.audioText!, true)}
                      className="matrix-btn px-2.5 py-1 text-xs inline-flex items-center gap-1"
                    >
                      0.7x
                    </button>
                  </div>
                )}
              </div>
            )}

            {hintRevealed && (
              <div className="text-xs bg-[#052008] border border-[#00ff41]/50 p-2 text-[#7dff9b]">
                [SCAN NEURAL] Dica: {q.ankiPayload?.reading || q.ankiPayload?.romaji || q.explanation.slice(0, 80)}
              </div>
            )}
          </div>

          {/* INPUT AREA BY MODE */}
          {q.mode === 'typing' ? (
            <form onSubmit={handleSubmitTyping} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  ref={typingRef}
                  type="text"
                  disabled={answered !== null}
                  value={typingInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTypingInput(autoKanaTyping ? wanakana.toHiragana(val, { IMEMode: true }) : val);
                  }}
                  placeholder="Digite em romaji (ex: taberu) ou hiragana (たべる)..."
                  className="flex-1 bg-[#010901] border border-[#00ff41] px-4 py-3 text-base font-jp text-[#00ff41] focus:outline-none focus:shadow-[0_0_14px_rgba(0,255,65,0.3)]"
                />
                <button
                  type="submit"
                  disabled={answered !== null || !typingInput.trim()}
                  className="matrix-btn-solid px-6 py-3 text-sm uppercase tracking-wider"
                >
                  EXECUTAR HACK [ENTER]
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-[#00ff41]/70">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoKanaTyping}
                    onChange={(e) => setAutoKanaTyping(e.target.checked)}
                    className="accent-[#00ff41]"
                  />
                  Converter Romaji → ひらがな em tempo real (IME)
                </label>
                <span>Dano bônus +30% por digitação!</span>
              </div>
            </form>
          ) : q.mode === 'sentence_order' && q.sentenceBlocks ? (
            <div className="space-y-4">
              {/* Assembly zone */}
              <div className="min-h-[64px] border border-[#00ff41]/60 bg-[#010901] p-3 flex flex-wrap gap-2 items-center">
                {builtBlocks.length === 0 ? (
                  <span className="text-xs text-[#00ff41]/45">
                    &gt; Clique nos blocos abaixo na ordem gramatical japonesa (SOV)...
                  </span>
                ) : (
                  builtBlocks.map((bIdx, pos) => (
                    <button
                      key={`${bIdx}_${pos}`}
                      type="button"
                      disabled={answered !== null}
                      onClick={() => {
                        audioEngine.playClick();
                        setBuiltBlocks((prev) => prev.filter((_, p) => p !== pos));
                      }}
                      className="bg-[#00ff41] text-[#020802] font-jp font-bold px-3 py-1.5 text-base cursor-pointer hover:bg-[#7dff9b]"
                    >
                      {q.sentenceBlocks![bIdx]}
                    </button>
                  ))
                )}
              </div>

              {/* Available blocks */}
              <div className="flex flex-wrap gap-2 justify-center">
                {q.sentenceBlocks.map((blk, i) => {
                  const used = builtBlocks.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={used || answered !== null}
                      onClick={() => {
                        audioEngine.playBlip(720);
                        setBuiltBlocks((prev) => [...prev, i]);
                      }}
                      className={`px-4 py-2.5 font-jp text-base border transition-all ${
                        used
                          ? 'border-[#00ff41]/15 text-[#00ff41]/25 cursor-not-allowed'
                          : 'matrix-btn font-bold'
                      }`}
                    >
                      {blk}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  disabled={answered !== null || builtBlocks.length === 0}
                  onClick={() => setBuiltBlocks([])}
                  className="matrix-btn px-4 py-2 text-xs"
                >
                  LIMPAR BLOCOS
                </button>
                <button
                  type="button"
                  disabled={answered !== null || builtBlocks.length !== q.sentenceBlocks.length}
                  onClick={handleSubmitSentence}
                  className="matrix-btn-solid px-6 py-2 text-xs uppercase font-bold"
                >
                  CONFIRMAR FRASE (+30% DANO)
                </button>
              </div>
            </div>
          ) : (
            /* Multiple Choice (4 options) */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(q.options || []).map((opt, idx) => {
                const isEliminated = eliminatedOpts.includes(opt);
                const isCorrect = opt === q.correctAnswer;
                const isChosen = selectedChoice === opt;
                let cls = 'matrix-btn';
                if (answered !== null) {
                  if (isCorrect) {
                    cls = 'bg-[#00ff41] text-[#020802] border border-[#00ff41] font-bold';
                  } else if (isChosen) {
                    cls = 'bg-[#020902] text-[#00ff41]/45 border border-dashed border-[#00ff41]/60 line-through';
                  } else {
                    cls = 'bg-[#020802] text-[#00ff41]/30 border border-[#00ff41]/15';
                  }
                } else if (isEliminated) {
                  cls = 'bg-[#010701] text-[#00ff41]/20 border border-[#00ff41]/10 line-through cursor-not-allowed';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered !== null || isEliminated}
                    onClick={() => resolveAnswer(opt === q.correctAnswer, opt)}
                    className={`p-3.5 sm:p-4 text-left font-jp text-sm sm:text-base flex items-center justify-between gap-2 transition-all ${cls}`}
                  >
                    <span>
                      <span className="font-mono text-xs opacity-65 mr-2">[{idx + 1}]</span>
                      {opt}
                    </span>
                    {answered !== null && isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                    {answered !== null && isChosen && !isCorrect && <XCircle className="w-5 h-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {/* Post-Answer Feedback Box */}
          {answered !== null && (
            <div className="border border-[#00ff41] bg-[#051d06] p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#7dff9b]">
                    {answered === 'correct'
                      ? '✓ GOLPE PERFEITO — CÓDIGO DECODIFICADO!'
                      : `✕ RESPOSTA CORRETA: ${q.correctAnswer}`}
                  </div>
                  <p className="text-xs sm:text-sm text-[#00ff41]/90">{q.explanation}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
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
                    disabled={!endless && (enemyHp <= 0 || playerHp <= 0)}
                    onClick={handleNextQuestion}
                    className="matrix-btn-solid px-5 py-2 text-xs uppercase font-bold flex items-center gap-1.5"
                  >
                    {!endless && enemyHp <= 0
                      ? 'VITÓRIA! PROCESSANDO...'
                      : !endless && playerHp <= 0
                      ? 'ENCERRANDO...'
                      : 'PRÓXIMO TURNO [ENTER]'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Skills & Inventory Action Bar */}
          <div className="border-t border-[#00ff41]/25 pt-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[#00ff41]/60 uppercase">SKILLS:</span>
              <button
                type="button"
                disabled={answered !== null || playerSp < 15 || !q.options || eliminatedOpts.length > 0}
                onClick={useSkill5050}
                className="matrix-btn px-2.5 py-1.5 text-[11px]"
              >
                [50/50 FILTER] 15SP
              </button>
              <button
                type="button"
                disabled={answered !== null || playerSp < 10 || hintRevealed}
                onClick={useSkillHint}
                className="matrix-btn px-2.5 py-1.5 text-[11px]"
              >
                [SCAN DICA] 10SP
              </button>
              <button
                type="button"
                disabled={answered !== null || playerSp < 25 || doubleNextDmg}
                onClick={useSkillBankai}
                className="matrix-btn px-2.5 py-1.5 text-[11px]"
              >
                [OVERDRIVE 2x] 25SP
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] text-[#00ff41]/60 uppercase">ITENS:</span>
              <button
                type="button"
                disabled={(state.inventory.ramune || 0) <= 0 || playerHp >= state.maxHp}
                onClick={() => useInventoryItem('ramune')}
                className="matrix-btn px-2 py-1.5 text-[11px]"
              >
                Ramune ({state.inventory.ramune || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.boss_coffee || 0) <= 0 || playerSp >= state.maxSp}
                onClick={() => useInventoryItem('boss_coffee')}
                className="matrix-btn px-2 py-1.5 text-[11px]"
              >
                Coffee ({state.inventory.boss_coffee || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.kanda_omamori || 0) <= 0 || shieldActive}
                onClick={() => useInventoryItem('kanda_omamori')}
                className="matrix-btn px-2 py-1.5 text-[11px] flex items-center gap-1"
              >
                <Shield className="w-3 h-3" /> Amuleto ({state.inventory.kanda_omamori || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.matcha_pocky || 0) <= 0 || xpBuffActive}
                onClick={() => useInventoryItem('matcha_pocky')}
                className="matrix-btn px-2 py-1.5 text-[11px]"
              >
                Pocky XP ({state.inventory.matcha_pocky || 0})
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Terminal Combat Log */}
      <div className="matrix-panel p-3 text-[11px] font-mono space-y-1 text-[#00ff41]/75">
        <div className="text-[#7dff9b] font-bold uppercase tracking-widest">BATTLE_LOG // STDOUT</div>
        {battleLog.map((line, i) => (
          <div key={i} className={i === 0 ? 'text-[#00ff41]' : 'opacity-65'}>
            {line}
          </div>
        ))}
      </div>
    </div>
  );
};
