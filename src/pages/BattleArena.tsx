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
  Swords,
  AlertTriangle,
} from 'lucide-react';
import { BattleQuestion, StageConfig } from '../types';
import { generateBattleQuestions } from '../services/battleGenerator';
import { useGame } from '../store/GameContext';
import { audioEngine } from '../services/audioEngine';
import { CharacterPortrait } from '../components/CharacterPortrait';
import { WaifuPortrait } from '../components/WaifuCardArt';
import { DialogueModal } from '../components/DialogueModal';
import { FuriganaText } from '../components/FuriganaText';
import { WAIFU_CATALOG } from '../data/waifus';

interface Props {
  stage: StageConfig;
  endless?: boolean;
  onExit: () => void;
}

export const BattleArena: React.FC<Props> = ({ stage, endless = false, onExit }) => {
  const { state, combatStats, recordAnswer, finishBattle, addAnkiCard, consumeItem } = useGame();

  const activeWaifu = WAIFU_CATALOG.find((w) => w.id === state.equipped.waifuMain) || null;
  const subWaifu = WAIFU_CATALOG.find((w) => w.id === state.equipped.waifuSub) || null;

  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<BattleQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);

  // Dialogues
  const [activeDialogue, setActiveDialogue] = useState<'intro' | 'boss_mid' | 'outro' | null>(
    stage.introDialogue?.length ? 'intro' : null
  );
  const [bossMidShown, setBossMidShown] = useState(false);

  // Combat stats
  const [playerHp, setPlayerHp] = useState(combatStats.maxHp);
  const [playerSp, setPlayerSp] = useState(combatStats.maxSp);
  const [enemyHp, setEnemyHp] = useState(stage.enemyHp);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [tookDamage, setTookDamage] = useState(false);
  const [endlessWave, setEndlessWave] = useState(1);

  // Hardcore RPG Turn Mechanics
  const baseEnemyAtk = stage.enemyAtk ?? (stage.isBoss ? 48 : 30);
  const baseEnemyDef = stage.enemyDef ?? (stage.isBoss ? 18 : 10);
  const ultInterval = stage.bossUltimateEvery ?? (stage.isBoss ? 4 : 0);

  const [shieldCharges, setShieldCharges] = useState(0);
  const [overdriveTurns, setOverdriveTurns] = useState(0);
  const [overdriveMult, setOverdriveMult] = useState(2.0);
  const [armorBreakTurns, setArmorBreakTurns] = useState(0);
  const [armorBreakPct, setArmorBreakPct] = useState(0);
  const [bossUltCountdown, setBossUltCountdown] = useState(ultInterval);
  const [xpBuffActive, setXpBuffActive] = useState(false);

  // Active turn state
  const [answered, setAnswered] = useState<'correct' | 'wrong' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);
  const [typingInput, setTypingInput] = useState('');
  const [autoKanaTyping, setAutoKanaTyping] = useState(false);
  const [builtBlocks, setBuiltBlocks] = useState<number[]>([]);
  const [listeningRevealed, setListeningRevealed] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);

  // FX
  const [enemyShake, setEnemyShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);
  const [floatingDmg, setFloatingDmg] = useState<{ text: string; id: number } | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([
    `> ENCONTRO HARDCORE: ${stage.enemyName} (ATK ${baseEnemyAtk} | DEF ${baseEnemyDef})`,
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
    return generateBattleQuestions({
      contentFocus: stage.contentFocus,
      jlptPool: stage.jlptPool,
      modes: stage.modes,
      meaningLang: state.settings.meaningLang,
      count: 20,
    });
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

  const addLog = (msg: string) => setBattleLog((prev) => [msg, ...prev].slice(0, 7));

  const effectiveEnemyDef = (() => {
    const phase2Def = bossMidShown ? Math.round(baseEnemyDef * 1.2) : baseEnemyDef;
    const waveDef = endless ? Math.round(phase2Def * (1 + (endlessWave - 1) * 0.22)) : phase2Def;
    if (armorBreakTurns > 0) return Math.max(0, Math.round(waveDef * (1 - armorBreakPct)));
    return waveDef;
  })();

  const effectiveEnemyAtk = (() => {
    const p2 = bossMidShown ? Math.round(baseEnemyAtk * 1.18) : baseEnemyAtk;
    return endless ? Math.round(p2 * (1 + (endlessWave - 1) * 0.2)) : p2;
  })();

  const concludeBattle = useCallback(
    (won: boolean, finalCorrect: number, finalWrong: number, finalMaxCombo: number, tookHit: boolean) => {
      const total = Math.max(1, finalCorrect + finalWrong);
      const accuracy = Math.round((finalCorrect / total) * 100);
      const baseXp = endless ? finalCorrect * 28 + endlessWave * 65 : won ? stage.xpReward : Math.round(stage.xpReward * 0.22);
      const baseYen = endless ? finalCorrect * 35 + endlessWave * 90 : won ? stage.yenReward : Math.round(stage.yenReward * 0.22);
      const accuracyBonus = accuracy >= 90 ? 1.25 : 1;
      const buffMult = xpBuffActive ? 1.6 : 1;
      const xpRaw = Math.round(baseXp * accuracyBonus * buffMult);
      const yenRaw = Math.round(baseYen * accuracyBonus);

      const res = finishBattle({
        stageId: endless ? undefined : stage.id,
        stageTitle: endless ? `${stage.title} (Wave ${endlessWave})` : stage.title,
        isBoss: stage.isBoss,
        won,
        noHit: !tookHit,
        accuracy,
        maxCombo: finalMaxCombo,
        questionsAnswered: finalCorrect + finalWrong,
        xpEarned: xpRaw,
        yenEarned: yenRaw,
        dropRelicId: won ? stage.dropRelic?.id : undefined,
      });

      if (won) {
        audioEngine.playVictory();
        if (stage.outroDialogue?.length) setActiveDialogue('outro');
      } else {
        audioEngine.playDefeat();
      }

      setResultScreen({
        won,
        xpEarned: res.finalXp,
        yenEarned: res.finalYen,
        accuracy,
        leveledUp: res.leveledUp,
        newLevel: res.newLevel,
      });
    },
    [endless, endlessWave, finishBattle, stage, xpBuffActive]
  );

  const dealDirectEnemyDamage = useCallback(
    (rawDmg: number, label: string, curCorrect: number, curWrong: number, curMaxCombo: number, curTookHit: boolean) => {
      const nextHp = Math.max(0, enemyHp - rawDmg);
      setEnemyHp(nextHp);
      setEnemyShake(true);
      setFloatingDmg({ text: `${label} -${rawDmg}!`, id: Date.now() });
      window.setTimeout(() => setEnemyShake(false), 360);

      if (
        stage.isBoss &&
        !bossMidShown &&
        nextHp > 0 &&
        nextHp <= stage.enemyHp * 0.5 &&
        stage.bossMidDialogue?.length
      ) {
        setBossMidShown(true);
        audioEngine.playBossAlert();
        setActiveDialogue('boss_mid');
      }

      if (nextHp <= 0) {
        if (endless) {
          const nextWave = endlessWave + 1;
          setEndlessWave(nextWave);
          setEnemyHp(Math.round(stage.enemyHp * (1 + nextWave * 0.32)));
          setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + Math.round(combatStats.maxHp * 0.25)));
          addLog(`> WAVE ${endlessWave} LIMPA! +25% HP! Inimigo Wave ${nextWave} apareceu!`);
          audioEngine.playSkill();
        } else {
          window.setTimeout(() => {
            concludeBattle(true, curCorrect, curWrong, curMaxCombo, curTookHit);
          }, 680);
        }
      }
      return nextHp;
    },
    [bossMidShown, combatStats.maxHp, concludeBattle, endless, endlessWave, enemyHp, stage]
  );

  const applyEnemyHitToPlayer = useCallback(
    (incomingAtk: number, attackName: string, nextCorrect: number, nextWrong: number, nextMaxCombo: number) => {
      if (shieldCharges > 0) {
        setShieldCharges((c) => Math.max(0, c - 1));
        const aegisLv = state.skillLevels.sk_aegis || 0;
        if (aegisLv >= 5) {
          setEnemyHp((eh) => Math.max(1, eh - 50));
          addLog(`> 🛡 ESCUDO BLOQUEOU ${attackName} e refletiu 50 de dano!`);
        } else {
          addLog(`> 🛡 ESCUDO BLOQUEOU 100% de ${attackName}! (Cargas: ${shieldCharges - 1})`);
        }
        audioEngine.playSkill();
        return playerHp;
      }

      // DEF mitigates enemy damage meaningfully, encouraging gear & module progression!
      const mitigated = Math.max(8, Math.round(incomingAtk - combatStats.def * 0.72));
      const nextHp = Math.max(0, playerHp - mitigated);
      setPlayerHp(nextHp);
      setTookDamage(true);
      setPlayerShake(true);
      window.setTimeout(() => setPlayerShake(false), 360);
      audioEngine.playDamage();
      addLog(`> ☠ ${attackName}: -${mitigated} HP! (DEF mitigou ${Math.max(0, incomingAtk - mitigated)})`);

      if (nextHp <= 0) {
        window.setTimeout(() => {
          concludeBattle(false, nextCorrect, nextWrong, nextMaxCombo, true);
        }, 680);
      }
      return nextHp;
    },
    [combatStats.def, concludeBattle, playerHp, shieldCharges, state.skillLevels.sk_aegis]
  );

  const resolveAnswer = useCallback(
    (isCorrect: boolean, chosenText?: string) => {
      if (!q || answered !== null) return;
      setAnswered(isCorrect ? 'correct' : 'wrong');
      if (chosenText !== undefined) setSelectedChoice(chosenText);
      if (q.audioText) audioEngine.speakJapanese(q.audioText);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const nextCorrect = correctCount + (isCorrect ? 1 : 0);
      const nextWrong = wrongCount + (isCorrect ? 0 : 1);

      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);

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

      let curEnemyHp = enemyHp;
      let curPlayerHp = playerHp;

      if (isCorrect) {
        // Hardcore RPG damage formula: ATK vs Enemy DEF!
        const modeBonus = q.mode === 'typing' || q.mode === 'sentence_order' ? 1.3 : 1;
        const comboMult = 1 + Math.min(nextCombo, 12) * 0.08;
        const isCrit = Math.random() * 100 < combatStats.crit || overdriveTurns > 0;
        const critMult = isCrit ? 1.55 : 1.0;
        const odMult = overdriveTurns > 0 ? overdriveMult : 1.0;

        // If ATK is far below Enemy DEF, damage is heavily resisted (forcing farm/gear/Armor Break!)
        const rawPower = combatStats.atk * modeBonus * comboMult * critMult * odMult;
        const defReduction = effectiveEnemyDef * 0.78;
        const dmg = Math.max(8, Math.round(rawPower - defReduction));

        if (isCrit) audioEngine.playCrit();
        else audioEngine.playHit(nextCombo);

        curEnemyHp = dealDirectEnemyDamage(
          dmg,
          overdriveTurns > 0 ? 'OVERDRIVE' : isCrit ? 'CRIT' : 'HIT',
          nextCorrect,
          nextWrong,
          nextMaxCombo,
          tookDamage
        );

        // SP regen & Overdrive drain
        const spRegen = state.upgrades.includes('upg_sp') ? 13 : 8;
        setPlayerSp((sp) => Math.min(combatStats.maxSp, sp + spRegen));

        if (overdriveTurns > 0) {
          const odLv = state.skillLevels.sk_overdrive || 1;
          const drainHeal = [15, 25, 40, 55, 80][Math.min(4, odLv - 1)];
          setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + drainHeal));
          setOverdriveTurns((t) => Math.max(0, t - 1));
        }

        if (dmg <= 15 && effectiveEnemyDef > combatStats.atk * 0.6) {
          addLog(`> ⚠ ARMADURA RESISTIU (${dmg} dano)! Use Quebra de Firewall ou equipe uma arma mais forte!`);
        } else {
          addLog(`> ACERTO! ${isCrit ? '[CRIT] ' : ''}Causou ${dmg} de dano! (Combo x${nextCombo})`);
        }
      } else {
        curPlayerHp = applyEnemyHitToPlayer(
          effectiveEnemyAtk,
          `Contra-ataque de ${stage.enemyName}`,
          nextCorrect,
          nextWrong,
          nextMaxCombo
        );
      }

      // Tick armor break
      if (armorBreakTurns > 0) setArmorBreakTurns((t) => Math.max(0, t - 1));

      // Boss Ultimate Countdown! (Fires even if you didn't miss, forcing shields/heals/Armor Break!)
      if (ultInterval > 0 && curEnemyHp > 0 && curPlayerHp > 0) {
        if (bossUltCountdown <= 1) {
          setBossUltCountdown(ultInterval);
          const ultDmg = Math.round(effectiveEnemyAtk * 1.65);
          window.setTimeout(() => {
            audioEngine.playBossAlert();
            applyEnemyHitToPlayer(ultDmg, `ULTIMATE DE ${stage.enemyName}`, nextCorrect, nextWrong, nextMaxCombo);
          }, 320);
        } else {
          setBossUltCountdown((c) => c - 1);
        }
      }
    },
    [
      answered,
      applyEnemyHitToPlayer,
      armorBreakTurns,
      bossUltCountdown,
      combatStats,
      combo,
      correctCount,
      dealDirectEnemyDamage,
      effectiveEnemyAtk,
      effectiveEnemyDef,
      enemyHp,
      maxCombo,
      overdriveMult,
      overdriveTurns,
      playerHp,
      q,
      recordAnswer,
      stage.enemyName,
      state.skillLevels.sk_overdrive,
      state.upgrades,
      tookDamage,
      ultInterval,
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

  // === EVOLVABLE SKILLS ===
  const lvFilter = state.skillLevels.sk_filter || 1;
  const costFilter = [18, 14, 10, 7][Math.min(3, lvFilter - 1)];

  const lvScan = state.skillLevels.sk_scan || 1;
  const costScan = [14, 10, 7, 5][Math.min(3, lvScan - 1)];

  const lvOverdrive = state.skillLevels.sk_overdrive || 1;
  const lvAegis = state.skillLevels.sk_aegis || 0;
  const lvHeal = state.skillLevels.sk_heal || 0;
  const lvBreak = state.skillLevels.sk_break || 0;

  const useSkill5050 = () => {
    if (!q?.options || answered !== null || playerSp < costFilter || eliminatedOpts.length > 0) return;
    const wrongs = q.options.filter((o) => o !== q.correctAnswer);
    setEliminatedOpts(wrongs.slice(0, 2));
    setPlayerSp((sp) => sp - costFilter);
    audioEngine.playSkill();
    addLog(`> SKILL [Filtro 50/50 Nv.${lvFilter}]: 2 falsas purgadas!`);
  };

  const useSkillScan = () => {
    if (!q || answered !== null || playerSp < costScan || hintRevealed) return;
    setHintRevealed(true);
    setListeningRevealed(true);
    setPlayerSp((sp) => sp - costScan);
    const bonusHeal = [0, 5, 12, 20][Math.min(3, lvScan - 1)];
    if (bonusHeal > 0) setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + bonusHeal));
    audioEngine.playSkill();
    if (q.audioText) audioEngine.speakJapanese(q.audioText, true);
    addLog(`> SKILL [Scan Neural Nv.${lvScan}]: Dica ativada${bonusHeal ? ` +${bonusHeal} HP` : ''}!`);
  };

  const useSkillOverdrive = () => {
    if (answered !== null || playerSp < 26 || overdriveTurns > 0) return;
    const mult = [2.0, 2.4, 2.8, 3.3, 4.0][Math.min(4, lvOverdrive - 1)];
    setOverdriveMult(mult);
    setOverdriveTurns(1);
    setPlayerSp((sp) => sp - 26);
    if (lvOverdrive >= 5) {
      setArmorBreakPct(0.5);
      setArmorBreakTurns(Math.max(armorBreakTurns, 2));
    }
    audioEngine.playSkill();
    addLog(`> SKILL [Overdrive Nv.${lvOverdrive}]: Próximo acerto = ${mult}x DANO + dreno HP!`);
  };

  const useSkillAegis = () => {
    if (lvAegis <= 0 || playerSp < 22) return;
    const charges = [1, 1, 2, 2, 3][Math.min(4, lvAegis - 1)];
    const heal = [0, 25, 0, 45, 30][Math.min(4, lvAegis - 1)];
    setShieldCharges((c) => c + charges);
    if (heal > 0) setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
    setPlayerSp((sp) => sp - 22);
    audioEngine.playSkill();
    addLog(`> SKILL [Firewall Aegis Nv.${lvAegis}]: +${charges} Escudo(s)${heal ? ` +${heal} HP` : ''}!`);
  };

  const useSkillHeal = () => {
    if (lvHeal <= 0 || playerSp < 24 || playerHp >= combatStats.maxHp) return;
    const pct = [0.3, 0.4, 0.5, 0.65, 0.8][Math.min(4, lvHeal - 1)];
    const amount = Math.round(combatStats.maxHp * pct);
    setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + amount));
    if (lvHeal >= 5) setShieldCharges((c) => c + 1);
    setPlayerSp((sp) => sp - 24);
    audioEngine.playSkill();
    addLog(`> SKILL [Heal.exe Nv.${lvHeal}]: +${amount} HP restaurado!`);
  };

  const useSkillBreak = () => {
    if (lvBreak <= 0 || playerSp < 20) return;
    const pct = [0.4, 0.55, 0.7, 0.85, 1.0][Math.min(4, lvBreak - 1)];
    const turns = [3, 3, 4, 4, 5][Math.min(4, lvBreak - 1)];
    const direct = [0, 0, 0, 40, 90][Math.min(4, lvBreak - 1)];
    setArmorBreakPct(pct);
    setArmorBreakTurns(turns);
    if (lvBreak >= 2 && ultInterval > 0) setBossUltCountdown((c) => c + 2);
    setPlayerSp((sp) => sp - 20);
    audioEngine.playCrit();
    addLog(`> SKILL [Quebra de Firewall Nv.${lvBreak}]: -${Math.round(pct * 100)}% DEF por ${turns} turnos!`);
    if (direct > 0) {
      dealDirectEnemyDamage(direct, 'BREAK', correctCount, wrongCount, maxCombo, tookDamage);
    }
  };

  // === WAIFU ULTIMATE ===
  const useWaifuUltimate = () => {
    if (!activeWaifu || playerSp < activeWaifu.ultimateSpCost || resultScreen) return;
    setPlayerSp((sp) => sp - activeWaifu.ultimateSpCost);
    audioEngine.playLevelUp();
    audioEngine.speakJapanese(activeWaifu.quoteJa);

    const t = activeWaifu.ultimateType;
    const rarityMult =
      activeWaifu.rarity === 'UR' ? 5.2 : activeWaifu.rarity === 'SSR' ? 4.0 : activeWaifu.rarity === 'SR' ? 3.2 : 2.3;

    if (t === 'explosion') {
      const dmg = Math.round(combatStats.atk * rarityMult);
      addLog(`> ★ ULTIMATE [${activeWaifu.name}]: ${activeWaifu.ultimateName}! (${dmg} DANO DIRETO!)`);
      dealDirectEnemyDamage(dmg, activeWaifu.ultimateName.split(' ')[0].toUpperCase(), correctCount, wrongCount, maxCombo, tookDamage);
      if (activeWaifu.id === 'w_frieren') {
        setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + Math.round(combatStats.maxHp * 0.4)));
      }
      if (activeWaifu.id === 'w_asuka') setShieldCharges((c) => c + 1);
    } else if (t === 'heal_strike') {
      const heal = Math.round(combatStats.maxHp * (activeWaifu.rarity === 'UR' ? 0.85 : activeWaifu.rarity === 'SSR' ? 0.65 : 0.45));
      const dmg = Math.round(combatStats.atk * (rarityMult * 0.65));
      setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
      if (activeWaifu.id === 'w_rem' || activeWaifu.id === 'w_ai') setShieldCharges((c) => c + 1);
      addLog(`> ★ ULTIMATE [${activeWaifu.name}]: +${heal} HP & ${dmg} Dano!`);
      dealDirectEnemyDamage(dmg, 'WAIFU ULT', correctCount, wrongCount, maxCombo, tookDamage);
    } else if (t === 'aegis_time') {
      const shields = activeWaifu.rarity === 'SSR' || activeWaifu.rarity === 'UR' ? 3 : 2;
      const heal = Math.round(combatStats.maxHp * 0.55);
      setShieldCharges((c) => c + shields);
      setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
      if (ultInterval > 0) setBossUltCountdown((c) => c + 3);
      addLog(`> ★ ULTIMATE [${activeWaifu.name}]: +${shields} Escudos, +${heal} HP & Chefe atrasado!`);
    } else if (t === 'armor_pierce') {
      const dmg = Math.round(combatStats.atk * (rarityMult * 0.85));
      setArmorBreakPct(1.0);
      setArmorBreakTurns(4);
      if (ultInterval > 0) setBossUltCountdown((c) => c + 2);
      addLog(`> ★ ULTIMATE [${activeWaifu.name}]: 0% DEF no chefe + ${dmg} Dano perfurante!`);
      dealDirectEnemyDamage(dmg, 'PIERCE', correctCount, wrongCount, maxCombo, tookDamage);
    } else if (t === 'overdrive') {
      setOverdriveMult(activeWaifu.rarity === 'UR' ? 2.6 : 2.2);
      setOverdriveTurns(3);
      const heal = Math.round(combatStats.maxHp * 0.35);
      setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
      addLog(`> ★ ULTIMATE [${activeWaifu.name}]: OVERDRIVE por 3 turnos + ${heal} HP!`);
    } else {
      // drain_crit
      const dmg = Math.round(combatStats.atk * (rarityMult * 0.88));
      const heal = Math.round(dmg * 0.42);
      setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
      setArmorBreakPct(0.6);
      setArmorBreakTurns(3);
      addLog(`> ★ ULTIMATE [${activeWaifu.name}]: ${dmg} Dano + drenou ${heal} HP!`);
      dealDirectEnemyDamage(dmg, 'DRAIN CRIT', correctCount, wrongCount, maxCombo, tookDamage);
    }
  };

  // === CONSUMABLE ITEMS ===
  const useInventoryItem = (id: 'ramune' | 'boss_coffee' | 'kanda_omamori' | 'matcha_pocky') => {
    if ((state.inventory[id] || 0) <= 0) return;
    if (id === 'ramune' && playerHp >= combatStats.maxHp) return;
    if (id === 'boss_coffee' && playerSp >= combatStats.maxSp) return;
    if (id === 'matcha_pocky' && xpBuffActive) return;
    if (!consumeItem(id)) return;
    audioEngine.playSkill();
    if (id === 'ramune') {
      const heal = Math.round(combatStats.maxHp * 0.45);
      setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
      addLog(`> ITEM [Ramune]: +${heal} HP restaurado!`);
    } else if (id === 'boss_coffee') {
      const spAdd = Math.round(combatStats.maxSp * 0.5);
      setPlayerSp((sp) => Math.min(combatStats.maxSp, sp + spAdd));
      addLog(`> ITEM [Boss Coffee]: +${spAdd} SP restaurado!`);
    } else if (id === 'kanda_omamori') {
      setShieldCharges((c) => c + 2);
      addLog('> ITEM [Amuleto de Kanda]: +2 Cargas de Escudo!');
    } else if (id === 'matcha_pocky') {
      setXpBuffActive(true);
      addLog('> ITEM [Pocky de Matcha]: Buff +60% XP ativado!');
    }
  };

  if (loading) {
    return (
      <div className="matrix-panel-bright p-10 text-center space-y-3">
        <div className="text-xl font-bold animate-blink">CARREGANDO ARENA HARDCORE DE AKIHABARA...</div>
        <p className="text-xs text-[#00ff41]/70">Sincronizando equipamentos, Waifus e inimigos...</p>
      </div>
    );
  }

  const enemyMaxHp = endless ? Math.round(stage.enemyHp * (1 + (endlessWave - 1) * 0.32)) : stage.enemyHp;
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemyHp / enemyMaxHp) * 100)));
  const playerHpPct = Math.max(0, Math.min(100, Math.round((playerHp / combatStats.maxHp) * 100)));
  const playerSpPct = Math.max(0, Math.min(100, Math.round((playerSp / combatStats.maxSp) * 100)));

  return (
    <div className="space-y-4">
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
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <span className="px-2 py-0.5 bg-[#00ff41] text-[#020802] font-bold">
            {endless ? `TORRE WAVE ${endlessWave}` : stage.isBoss ? '☠ HARDCORE BOSS' : `FASE ${stage.code}`}
          </span>
          <span className="font-bold text-[#7dff9b]">{stage.title}</span>
          <span className="border border-[#00ff41]/40 px-1.5 py-0.5 text-[10px]">
            SEU ATK:{combatStats.atk} | DEF:{combatStats.def} | CRIT:{combatStats.crit}%
          </span>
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
        {/* Player + Active Waifu HUD */}
        <div className={`matrix-panel p-4 space-y-2.5 ${playerShake ? 'animate-shake border-[#7dff9b]' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {activeWaifu ? (
                <WaifuPortrait waifu={activeWaifu} size={62} />
              ) : (
                <CharacterPortrait id="player" size={62} />
              )}
              <div>
                <div className="text-sm font-bold flex items-center gap-2 flex-wrap">
                  <span>{state.playerName}</span>
                  <span className="text-[11px] border border-[#00ff41]/40 px-1.5">LV.{state.level}</span>
                  {activeWaifu && (
                    <span className="text-[10px] bg-[#00ff41] text-[#020802] font-bold px-1.5">
                      ★ {activeWaifu.name}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#7dff9b] flex items-center gap-2 flex-wrap mt-0.5">
                  <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5" /> COMBO x{combo}</span>
                  {shieldCharges > 0 && <span className="border border-[#00ff41] px-1">🛡 ESCUDO x{shieldCharges}</span>}
                  {overdriveTurns > 0 && (
                    <span className="bg-[#00ff41] text-[#020802] px-1 font-bold">
                      OD {overdriveMult}x ({overdriveTurns}t)
                    </span>
                  )}
                  {subWaifu && <span className="opacity-75">Sup: {subWaifu.name}</span>}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> HP</span>
                <span>{playerHp} / {combatStats.maxHp}</span>
              </div>
              <div className="h-2.5 bg-[#010901] border border-[#00ff41]/50">
                <div className="h-full bg-[#00ff41] transition-all duration-300" style={{ width: `${playerHpPct}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="flex items-center gap-1"><Zap className="w-3 h-3" /> SP (SKILLS & WAIFU ULT)</span>
                <span>{playerSp} / {combatStats.maxSp}</span>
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
            <CharacterPortrait id={stage.enemySprite} size={64} glitch={stage.isBoss || enemyShake || bossMidShown} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm sm:text-base">{stage.enemyName}</span>
                {bossMidShown && (
                  <span className="bg-[#00ff41] text-[#020802] text-[10px] font-bold px-1.5 py-0.5">PHASE II</span>
                )}
              </div>
              <div className="text-[11px] text-[#7dff9b] flex flex-wrap gap-2">
                <span className="font-jp">{stage.enemyJpName}</span>
                <span>• ATK:{effectiveEnemyAtk}</span>
                <span>
                  • DEF:{effectiveEnemyDef}
                  {armorBreakTurns > 0 ? ` (QUEBRADA ${armorBreakTurns}t)` : ''}
                </span>
              </div>
              <div className="mt-1.5 text-xs">
                <div className="flex justify-between mb-0.5">
                  <span>HP INIMIGO</span>
                  <span>{enemyHp} / {enemyMaxHp}</span>
                </div>
                <div className="h-3 bg-[#010901] border border-[#00ff41]/60">
                  <div className="h-full bg-[#00ff41] transition-all duration-300" style={{ width: `${enemyHpPct}%` }} />
                </div>
              </div>
              {ultInterval > 0 && (
                <div
                  className={`mt-1.5 text-[11px] flex items-center gap-1 ${
                    bossUltCountdown <= 1 ? 'text-[#7dff9b] font-extrabold animate-blink' : 'text-[#00ff41]/75'
                  }`}
                >
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {bossUltCountdown <= 1
                    ? '⚠ CHEFE VAI DISPARAR ULTIMATE NO FIM DESTE TURNO! USE ESCUDO!'
                    : `Boss Ultimate em ${bossUltCountdown} turno(s)`}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Victory / Defeat Overlay */}
      {resultScreen && !activeDialogue ? (
        <div className="matrix-panel-bright p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#00ff41] text-[#020802] font-bold text-sm">
            {resultScreen.won ? <Trophy className="w-4 h-4" /> : <Skull className="w-4 h-4" />}
            {resultScreen.won ? 'VITÓRIA — INIMIGO PURIFICADO!' : 'DERROTA — PRECISAMOS DE MAIS FARM!'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold glow-text">
            {resultScreen.won ? `${stage.enemyName} DERROTADO!` : 'PREPARE MELHOR SUA BUILD, KOUHAI!'}
          </h2>
          {!resultScreen.won && (
            <p className="text-xs sm:text-sm text-[#7dff9b] max-w-xl mx-auto border border-[#00ff41]/40 bg-[#031404] p-3">
              Dica RPG: Estude e farme conhecimento sem risco na <strong>Academia de Módulos</strong>, equipe Armas/Armaduras melhores em <strong>Equipamentos & Skills</strong> (evolua <em>Firewall Aegis</em>, <em>Heal.exe</em> e <em>Quebra de Firewall</em>) e recrute <strong>Waifus</strong> para ativar passivos e Ultimates!
            </p>
          )}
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

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setResultScreen(null);
                setEnemyHp(stage.enemyHp);
                setPlayerHp(combatStats.maxHp);
                setPlayerSp(combatStats.maxSp);
                setCombo(0);
                setMaxCombo(0);
                setCorrectCount(0);
                setWrongCount(0);
                setTookDamage(false);
                setBossMidShown(false);
                setShieldCharges(0);
                setOverdriveTurns(0);
                setArmorBreakTurns(0);
                setBossUltCountdown(ultInterval);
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
        <div className="matrix-panel-bright p-5 sm:p-6 space-y-5">
          {/* Prompt */}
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
                {q.promptSub && <p className="text-xs sm:text-sm text-[#00ff41]/80">{q.promptSub}</p>}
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
                      className="matrix-btn px-2.5 py-1 text-xs"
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

          {/* Input by Mode */}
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
                  className="flex-1 bg-[#010901] border border-[#00ff41] px-4 py-3 text-base font-jp text-[#00ff41] focus:outline-none"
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
                <span>Bônus +30% ATK por digitação!</span>
              </div>
            </form>
          ) : q.mode === 'sentence_order' && q.sentenceBlocks ? (
            <div className="space-y-4">
              <div className="min-h-[64px] border border-[#00ff41]/60 bg-[#010901] p-3 flex flex-wrap gap-2 items-center">
                {builtBlocks.length === 0 ? (
                  <span className="text-xs text-[#00ff41]/45">&gt; Clique nos blocos abaixo na ordem japonesa (SOV)...</span>
                ) : (
                  builtBlocks.map((bIdx, pos) => (
                    <button
                      key={`${bIdx}_${pos}`}
                      type="button"
                      disabled={answered !== null}
                      onClick={() => setBuiltBlocks((prev) => prev.filter((_, p) => p !== pos))}
                      className="bg-[#00ff41] text-[#020802] font-jp font-bold px-3 py-1.5 text-base cursor-pointer"
                    >
                      {q.sentenceBlocks![bIdx]}
                    </button>
                  ))
                )}
              </div>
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
                      className={`px-4 py-2.5 font-jp text-base border ${
                        used ? 'border-[#00ff41]/15 text-[#00ff41]/25' : 'matrix-btn font-bold'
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
                  LIMPAR
                </button>
                <button
                  type="button"
                  disabled={answered !== null || builtBlocks.length !== q.sentenceBlocks.length}
                  onClick={handleSubmitSentence}
                  className="matrix-btn-solid px-6 py-2 text-xs uppercase font-bold"
                >
                  CONFIRMAR FRASE (+30% ATK)
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(q.options || []).map((opt, idx) => {
                const isEliminated = eliminatedOpts.includes(opt);
                const isCorrect = opt === q.correctAnswer;
                const isChosen = selectedChoice === opt;
                let cls = 'matrix-btn';
                if (answered !== null) {
                  if (isCorrect) cls = 'bg-[#00ff41] text-[#020802] border border-[#00ff41] font-bold';
                  else if (isChosen) cls = 'bg-[#020902] text-[#00ff41]/45 border border-dashed border-[#00ff41]/60 line-through';
                  else cls = 'bg-[#020802] text-[#00ff41]/30 border border-[#00ff41]/15';
                } else if (isEliminated) {
                  cls = 'bg-[#010701] text-[#00ff41]/20 border border-[#00ff41]/10 line-through cursor-not-allowed';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered !== null || isEliminated}
                    onClick={() => resolveAnswer(opt === q.correctAnswer, opt)}
                    className={`p-3.5 sm:p-4 text-left font-jp text-sm sm:text-base flex items-center justify-between gap-2 ${cls}`}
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

          {/* Post-Answer Feedback */}
          {answered !== null && (
            <div className="border border-[#00ff41] bg-[#051d06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#7dff9b]">
                  {answered === 'correct'
                    ? '✓ GOLPE CONFIRMADO!'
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
          )}

          {/* WAIFU ULTIMATE + SKILLS + ITEMS BAR */}
          <div className="border-t border-[#00ff41]/25 pt-3 space-y-2.5 text-xs">
            {/* Waifu Ultimate Row */}
            {activeWaifu && (
              <div className="flex flex-wrap items-center justify-between gap-2 border border-[#00ff41]/50 bg-[#041d06] px-3 py-2">
                <div className="text-xs">
                  <span className="font-bold text-[#7dff9b]">★ ULTIMATE [{activeWaifu.name}]: </span>
                  <span className="font-bold">{activeWaifu.ultimateName}</span>
                  <span className="text-[11px] text-[#00ff41]/75 ml-2 hidden sm:inline">
                    — {activeWaifu.ultimateDesc}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={playerSp < activeWaifu.ultimateSpCost || Boolean(resultScreen)}
                  onClick={useWaifuUltimate}
                  className="matrix-btn-solid px-3.5 py-1.5 text-[11px] uppercase font-bold flex items-center gap-1 shrink-0"
                >
                  <Swords className="w-3.5 h-3.5" /> ATIVAR ({activeWaifu.ultimateSpCost} SP)
                </button>
              </div>
            )}

            {/* Skills Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#00ff41]/60 uppercase mr-1">SKILLS:</span>
              <button
                type="button"
                disabled={answered !== null || playerSp < costFilter || !q.options || eliminatedOpts.length > 0}
                onClick={useSkill5050}
                className="matrix-btn px-2.5 py-1.5 text-[11px]"
              >
                50/50 Lv.{lvFilter} ({costFilter}SP)
              </button>
              <button
                type="button"
                disabled={answered !== null || playerSp < costScan || hintRevealed}
                onClick={useSkillScan}
                className="matrix-btn px-2.5 py-1.5 text-[11px]"
              >
                Scan Lv.{lvScan} ({costScan}SP)
              </button>
              <button
                type="button"
                disabled={answered !== null || playerSp < 26 || overdriveTurns > 0}
                onClick={useSkillOverdrive}
                className="matrix-btn px-2.5 py-1.5 text-[11px]"
              >
                Overdrive Lv.{lvOverdrive} (26SP)
              </button>
              {lvAegis > 0 && (
                <button
                  type="button"
                  disabled={playerSp < 22}
                  onClick={useSkillAegis}
                  className="matrix-btn px-2.5 py-1.5 text-[11px] flex items-center gap-1"
                >
                  <Shield className="w-3 h-3" /> Aegis Lv.{lvAegis} (22SP)
                </button>
              )}
              {lvHeal > 0 && (
                <button
                  type="button"
                  disabled={playerSp < 24 || playerHp >= combatStats.maxHp}
                  onClick={useSkillHeal}
                  className="matrix-btn px-2.5 py-1.5 text-[11px] flex items-center gap-1"
                >
                  <Heart className="w-3 h-3" /> Heal Lv.{lvHeal} (24SP)
                </button>
              )}
              {lvBreak > 0 && (
                <button
                  type="button"
                  disabled={playerSp < 20}
                  onClick={useSkillBreak}
                  className="matrix-btn px-2.5 py-1.5 text-[11px]"
                >
                  Armor Break Lv.{lvBreak} (20SP)
                </button>
              )}
            </div>

            {/* Items Row */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#00ff41]/60 uppercase mr-1">ITENS:</span>
              <button
                type="button"
                disabled={(state.inventory.ramune || 0) <= 0 || playerHp >= combatStats.maxHp}
                onClick={() => useInventoryItem('ramune')}
                className="matrix-btn px-2 py-1 text-[11px]"
              >
                Ramune ({state.inventory.ramune || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.boss_coffee || 0) <= 0 || playerSp >= combatStats.maxSp}
                onClick={() => useInventoryItem('boss_coffee')}
                className="matrix-btn px-2 py-1 text-[11px]"
              >
                Coffee ({state.inventory.boss_coffee || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.kanda_omamori || 0) <= 0}
                onClick={() => useInventoryItem('kanda_omamori')}
                className="matrix-btn px-2 py-1 text-[11px]"
              >
                Amuleto +2🛡 ({state.inventory.kanda_omamori || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.matcha_pocky || 0) <= 0 || xpBuffActive}
                onClick={() => useInventoryItem('matcha_pocky')}
                className="matrix-btn px-2 py-1 text-[11px]"
              >
                Pocky +60%XP ({state.inventory.matcha_pocky || 0})
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Combat Log */}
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
