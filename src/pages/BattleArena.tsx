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
  Skull,
  Trophy,
  CheckCircle2,
  XCircle,
  Swords,
  AlertTriangle,
  Layers,
  FastForward,
} from 'lucide-react';
import { BattleQuestion, CardInstance, EnemyIntent, StageConfig } from '../types';
import { generateBattleQuestions } from '../services/battleGenerator';
import { buildPlayerCombatDeck } from '../data/cards';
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

function shuffleCards<T>(arr: T[]): T[] {
  const c = [...arr];
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
}

function rollEnemyIntent(
  turn: number,
  baseAtk: number,
  baseDef: number,
  isBoss: boolean,
  ultEvery: number,
  phase2: boolean
): EnemyIntent {
  const atk = Math.round(baseAtk * (phase2 ? 1.18 : 1));
  if (isBoss && ultEvery > 0 && turn % ultEvery === 0) {
    const dmg = Math.round(atk * 1.85);
    return {
      type: 'ultimate',
      label: `☠ ULTIMATE LETAL (${dmg} DMG)`,
      damage: dmg,
      block: Math.round(baseDef * 0.8),
      desc: 'Empilhe BLOCK/Escudo ou aplique Enfraquecido antes de encerrar o turno!',
    };
  }
  const r = Math.random();
  if (r < 0.45) {
    return {
      type: 'attack',
      label: `⚔ ATAQUE DIRETO (${atk} DMG)`,
      damage: atk,
      block: 0,
      desc: 'O inimigo atacará seu Escudo/HP no fim do turno.',
    };
  }
  if (r < 0.72) {
    const heavy = Math.round(atk * 1.32);
    return {
      type: 'heavy_attack',
      label: `⚔ GOLPE PESADO (${heavy} DMG)`,
      damage: heavy,
      block: 0,
      desc: 'Ataque pesado! Jogue cartas de DEFESA (BLOCK)!',
    };
  }
  const blk = Math.max(18, Math.round(baseDef * 1.6));
  const buff = Math.max(4, Math.round(atk * 0.14));
  return {
    type: 'defend_buff',
    label: `🛡 BLINDAGEM (+${blk} BLOCK & +${buff} ATK)`,
    damage: 0,
    block: blk,
    atkBuff: buff,
    desc: 'Inimigo está se defendendo e fortalecendo! Use cartas Perfurantes ou Vulnerável!',
  };
}

export const BattleArena: React.FC<Props> = ({ stage, endless = false, onExit }) => {
  const { state, combatStats, recordAnswer, finishBattle, addAnkiCard, consumeItem } = useGame();

  const activeWaifu = WAIFU_CATALOG.find((w) => w.id === state.equipped.waifuMain) || null;
  const maxEnergy = state.upgrades.includes('upg_sp') ? 4 : 3;

  // Dialogues
  const [activeDialogue, setActiveDialogue] = useState<'intro' | 'boss_mid' | 'outro' | null>(
    stage.introDialogue?.length ? 'intro' : null
  );
  const [bossMidShown, setBossMidShown] = useState(false);

  // Question pool for card activations
  const [loading, setLoading] = useState(true);
  const [qPool, setQPool] = useState<BattleQuestion[]>([]);
  const [qCursor, setQCursor] = useState(0);

  // Combatants & Card Game State
  const [turn, setTurn] = useState(1);
  const [playerHp, setPlayerHp] = useState(combatStats.maxHp);
  const [playerBlock, setPlayerBlock] = useState(0);
  const [keepBlockNextTurn, setKeepBlockNextTurn] = useState(false);
  const [playerThorns, setPlayerThorns] = useState(0);
  const [energy, setEnergy] = useState(maxEnergy);
  const [cardsPlayedThisTurn, setCardsPlayedThisTurn] = useState(0);
  const [waifuCharge, setWaifuCharge] = useState(0); // 0..100%

  const baseEnemyAtk = stage.enemyAtk ?? (stage.isBoss ? 48 : 28);
  const baseEnemyDef = stage.enemyDef ?? (stage.isBoss ? 18 : 10);
  const ultInterval = stage.bossUltimateEvery ?? (stage.isBoss ? 4 : 0);

  const [enemyHp, setEnemyHp] = useState(stage.enemyHp);
  const [enemyBlock, setEnemyBlock] = useState(Math.round(baseEnemyDef * 0.8));
  const [enemyAtkBonus, setEnemyAtkBonus] = useState(0);
  const [enemyVulnTurns, setEnemyVulnTurns] = useState(0);
  const [enemyWeakTurns, setEnemyWeakTurns] = useState(0);
  const [enemyIntent, setEnemyIntent] = useState<EnemyIntent>(() =>
    rollEnemyIntent(1, baseEnemyAtk, baseEnemyDef, stage.isBoss, ultInterval, false)
  );

  // Deck Piles
  const [drawPile, setDrawPile] = useState<CardInstance[]>([]);
  const [hand, setHand] = useState<CardInstance[]>([]);
  const [discardPile, setDiscardPile] = useState<CardInstance[]>([]);

  // Active Card Challenge Modal State
  const [castingCard, setCastingCard] = useState<CardInstance | null>(null);
  const [activeQ, setActiveQ] = useState<BattleQuestion | null>(null);
  const [answered, setAnswered] = useState<'correct' | 'wrong' | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [eliminatedOpts, setEliminatedOpts] = useState<string[]>([]);
  const [typingInput, setTypingInput] = useState('');
  const [autoKanaTyping, setAutoKanaTyping] = useState(false);
  const [builtBlocks, setBuiltBlocks] = useState<number[]>([]);
  const [listeningRevealed, setListeningRevealed] = useState(false);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [scanUsedThisTurn, setScanUsedThisTurn] = useState(false);
  const [filterUsedThisTurn, setFilterUsedThisTurn] = useState(false);

  // Telemetry & FX
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [tookDamage, setTookDamage] = useState(false);
  const [endlessWave, setEndlessWave] = useState(1);
  const [xpBuffActive, setXpBuffActive] = useState(false);
  const [enemyShake, setEnemyShake] = useState(false);
  const [playerShake, setPlayerShake] = useState(false);
  const [floatingDmg, setFloatingDmg] = useState<{ text: string; id: number } | null>(null);
  const [battleLog, setBattleLog] = useState<string[]>([
    `> DUELO DE CARTAS INICIADO: ${stage.enemyName} (HP ${stage.enemyHp} | ATK ${baseEnemyAtk})`,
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

  const addLog = (msg: string) => setBattleLog((prev) => [msg, ...prev].slice(0, 7));

  const drawFromPiles = useCallback(
    (count: number, curDraw: CardInstance[], curDiscard: CardInstance[], curHand: CardInstance[]) => {
      let d = [...curDraw];
      let disc = [...curDiscard];
      const h = [...curHand];
      for (let i = 0; i < count; i++) {
        if (h.length >= 8) break; // max hand size 8
        if (d.length === 0) {
          if (disc.length === 0) break;
          d = shuffleCards(disc);
          disc = [];
        }
        const top = d.pop();
        if (top) h.push(top);
      }
      return { nextDraw: d, nextDiscard: disc, nextHand: h };
    },
    []
  );

  // Initialize Deck & Question Pool
  const fetchQuestions = useCallback(async () => {
    const isKanaStage =
      stage.contentFocus.every((f) => f === 'kana' || f === 'listening') && stage.contentFocus.includes('kana');
    const kanaFilter =
      stage.id === 's0_1' ? 'hiragana' : stage.id === 's0_2' ? 'katakana' : 'all';
    return generateBattleQuestions({
      contentFocus: stage.contentFocus,
      jlptPool: stage.jlptPool,
      modes: stage.modes,
      meaningLang: state.settings.meaningLang,
      kanaFilter: isKanaStage ? kanaFilter : 'all',
      count: 26,
    });
  }, [stage, state.settings.meaningLang]);

  const initMatch = useCallback(async () => {
    setLoading(true);
    const fullDeck = shuffleCards(buildPlayerCombatDeck(state, combatStats));
    const { nextDraw, nextDiscard, nextHand } = drawFromPiles(5, fullDeck, [], []);
    setDrawPile(nextDraw);
    setDiscardPile(nextDiscard);
    setHand(nextHand);
    const qs = await fetchQuestions();
    setQPool(qs);
    setQCursor(0);
    setLoading(false);
  }, [combatStats, drawFromPiles, fetchQuestions, state]);

  useEffect(() => {
    initMatch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-speak listening & focus typing when a card challenge opens
  useEffect(() => {
    if (!activeQ || !castingCard) return;
    if (activeQ.mode === 'listening' && activeQ.audioText) {
      const t = window.setTimeout(() => audioEngine.speakJapanese(activeQ.audioText!), 180);
      return () => clearTimeout(t);
    }
    if (activeQ.mode === 'typing') {
      const t = window.setTimeout(() => typingRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [activeQ, castingCard]);

  const concludeBattle = useCallback(
    (won: boolean, finalCorrect: number, finalWrong: number, finalMaxCombo: number, tookHit: boolean) => {
      const total = Math.max(1, finalCorrect + finalWrong);
      const accuracy = Math.round((finalCorrect / total) * 100);
      const baseXp = endless ? finalCorrect * 30 + endlessWave * 75 : won ? stage.xpReward : Math.round(stage.xpReward * 0.22);
      const baseYen = endless ? finalCorrect * 36 + endlessWave * 100 : won ? stage.yenReward : Math.round(stage.yenReward * 0.22);
      const accuracyBonus = accuracy >= 90 ? 1.25 : 1;
      const buffMult = xpBuffActive ? 1.6 : 1;

      const res = finishBattle({
        stageId: endless ? undefined : stage.id,
        stageTitle: endless ? `${stage.title} (Wave ${endlessWave})` : stage.title,
        isBoss: stage.isBoss,
        won,
        noHit: !tookHit,
        accuracy,
        maxCombo: finalMaxCombo,
        questionsAnswered: finalCorrect + finalWrong,
        xpEarned: Math.round(baseXp * accuracyBonus * buffMult),
        yenEarned: Math.round(baseYen * accuracyBonus),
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

  const dealDamageToEnemy = useCallback(
    (
      rawDmg: number,
      pierceBlock: boolean,
      label: string,
      curCorrect: number,
      curWrong: number,
      curMaxCombo: number,
      curTookHit: boolean
    ): { hpDamageDealt: number; newEnemyHp: number } => {
      const vulnMult = enemyVulnTurns > 0 ? 1.5 : 1.0;
      let totalIncoming = Math.max(1, Math.round(rawDmg * vulnMult));
      let curBlk = enemyBlock;
      let hpDmg = totalIncoming;

      if (!pierceBlock && curBlk > 0) {
        if (curBlk >= totalIncoming) {
          curBlk -= totalIncoming;
          hpDmg = 0;
        } else {
          hpDmg = totalIncoming - curBlk;
          curBlk = 0;
        }
        setEnemyBlock(curBlk);
      } else if (pierceBlock && curBlk > 0) {
        setEnemyBlock(0);
      }

      const nextHp = Math.max(0, enemyHp - hpDmg);
      setEnemyHp(nextHp);
      setEnemyShake(true);
      setFloatingDmg({
        text: hpDmg > 0 ? `${label} -${hpDmg}!` : `BLOCKED!`,
        id: Date.now(),
      });
      window.setTimeout(() => setEnemyShake(false), 350);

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
          setEnemyHp(Math.round(stage.enemyHp * (1 + nextWave * 0.35)));
          setEnemyBlock(Math.round(baseEnemyDef * (1 + nextWave * 0.25)));
          setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + Math.round(combatStats.maxHp * 0.3)));
          addLog(`> ★ WAVE ${endlessWave} LIMPA! +30% HP! Inimigo Wave ${nextWave} entrou na mesa!`);
          audioEngine.playSkill();
        } else {
          window.setTimeout(() => {
            concludeBattle(true, curCorrect, curWrong, curMaxCombo, curTookHit);
          }, 550);
        }
      }
      return { hpDamageDealt: hpDmg, newEnemyHp: nextHp };
    },
    [baseEnemyDef, bossMidShown, combatStats.maxHp, concludeBattle, endless, endlessWave, enemyBlock, enemyHp, enemyVulnTurns, stage]
  );

  const applyDamageToPlayer = useCallback(
    (incomingRaw: number, sourceLabel: string, curCorrect: number, curWrong: number, curMaxCombo: number) => {
      const weakMult = enemyWeakTurns > 0 ? 0.65 : 1.0;
      const incoming = Math.max(4, Math.round(incomingRaw * weakMult));
      let curBlk = playerBlock;
      let hpLoss = incoming;

      if (curBlk > 0) {
        if (curBlk >= incoming) {
          curBlk -= incoming;
          hpLoss = 0;
        } else {
          hpLoss = incoming - curBlk;
          curBlk = 0;
        }
        setPlayerBlock(curBlk);
      }

      if (playerThorns > 0 && enemyHp > 0) {
        setEnemyHp((eh) => Math.max(1, eh - playerThorns));
        addLog(`> 🌵 ESPINHOS refletiram ${playerThorns} de dano em ${stage.enemyName}!`);
      }

      if (hpLoss === 0) {
        audioEngine.playSkill();
        addLog(`> 🛡 ESCUDO ABSORVEU 100% de ${sourceLabel} (${incoming} DMG)!`);
        return playerHp;
      }

      const nextHp = Math.max(0, playerHp - hpLoss);
      setPlayerHp(nextHp);
      setTookDamage(true);
      setPlayerShake(true);
      window.setTimeout(() => setPlayerShake(false), 350);
      audioEngine.playDamage();
      addLog(`> ☠ ${sourceLabel}: -${hpLoss} HP! (${incoming - hpLoss} bloqueado)`);

      if (nextHp <= 0) {
        window.setTimeout(() => {
          concludeBattle(false, curCorrect, curWrong, curMaxCombo, true);
        }, 550);
      }
      return nextHp;
    },
    [concludeBattle, enemyHp, enemyWeakTurns, playerBlock, playerHp, playerThorns, stage.enemyName]
  );

  // Open a card from hand -> pick a fresh validated question
  const handleSelectCard = async (card: CardInstance) => {
    if (castingCard || resultScreen || activeDialogue) return;
    if (energy < card.cost) {
      audioEngine.playDamage();
      addLog(`> Energia insuficiente! Precisa de ${card.cost}⚡ (você tem ${energy}⚡).`);
      return;
    }
    audioEngine.playClick();
    let pool = qPool;
    let idx = qCursor;
    if (idx >= pool.length) {
      pool = await fetchQuestions();
      setQPool(pool);
      idx = 0;
    }
    // Prefer a question matching card.preferredMode if available nearby
    let chosenIdx = idx;
    if (card.preferredMode) {
      const match = pool.findIndex((x, i) => i >= idx && x.mode === card.preferredMode);
      if (match !== -1) chosenIdx = match;
    }
    const chosenQ = pool[chosenIdx];
    const remaining = pool.filter((_, i) => i !== chosenIdx);
    setQPool(remaining);
    setQCursor(0);

    setCastingCard(card);
    setActiveQ(chosenQ);
    setAnswered(null);
    setSelectedChoice(null);
    setEliminatedOpts([]);
    setTypingInput('');
    setBuiltBlocks([]);
    setListeningRevealed(false);
    setHintRevealed(false);
  };

  // Resolve the card's Japanese challenge!
  const resolveCardChallenge = useCallback(
    (isCorrect: boolean, chosenText?: string) => {
      if (!castingCard || !activeQ || answered !== null) return;
      setAnswered(isCorrect ? 'correct' : 'wrong');
      if (chosenText !== undefined) setSelectedChoice(chosenText);
      if (activeQ.audioText) audioEngine.speakJapanese(activeQ.audioText);

      // Spend energy & move card from hand -> discard
      setEnergy((e) => Math.max(0, e - castingCard.cost));
      const nextHand = hand.filter((c) => c.uid !== castingCard.uid);
      const nextDiscard = [...discardPile, castingCard];
      setHand(nextHand);
      setDiscardPile(nextDiscard);

      const nextCombo = isCorrect ? combo + 1 : 0;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);
      const nextCorrect = correctCount + (isCorrect ? 1 : 0);
      const nextWrong = wrongCount + (isCorrect ? 0 : 1);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setCorrectCount(nextCorrect);
      setWrongCount(nextWrong);

      recordAnswer({
        category: activeQ.category,
        mode: activeQ.mode,
        correct: isCorrect,
        combo: nextCombo,
        seenKey:
          activeQ.category === 'kanji' && activeQ.ankiPayload?.front
            ? { kind: 'kanji', value: activeQ.ankiPayload.front }
            : activeQ.category === 'vocab' && activeQ.ankiPayload?.front
            ? { kind: 'vocab', value: activeQ.ankiPayload.front }
            : activeQ.category === 'particle' && activeQ.ankiPayload?.front
            ? { kind: 'particle', value: activeQ.ankiPayload.front }
            : undefined,
        mistakeAnki: !isCorrect ? activeQ.ankiPayload : undefined,
      });

      if (isCorrect) {
        const playedCount = cardsPlayedThisTurn;
        setCardsPlayedThisTurn((n) => n + 1);
        setWaifuCharge((c) => Math.min(100, c + 25));

        const card = castingCard;
        if (card.waifuId) {
          const w = WAIFU_CATALOG.find((x) => x.id === card.waifuId);
          if (w) audioEngine.speakJapanese(w.quoteJa);
        }

        // Self HP cost (if any)
        if (card.selfDmg) {
          setPlayerHp((hp) => Math.max(1, hp - card.selfDmg!));
        }

        // Block gain
        if (card.blockGain || card.defScale) {
          const gainedBlock = Math.round((card.blockGain || 0) + combatStats.def * (card.defScale || 0));
          setPlayerBlock((b) => b + gainedBlock);
          if (card.keepBlock) setKeepBlockNextTurn(true);
          addLog(`> 🛡 [${card.name}]: +${gainedBlock} ESCUDO${card.keepBlock ? ' (PERSISTENTE!)' : ''}!`);
        }

        // Thorns
        if (card.thornsGain) {
          setPlayerThorns((t) => t + card.thornsGain!);
        }

        // Heal %
        if (card.healPct) {
          const heal = Math.round(combatStats.maxHp * card.healPct);
          setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
          addLog(`> ♥ [${card.name}]: +${heal} HP restaurado!`);
        }

        // Energy gain
        if (card.energyGain) {
          setEnergy((e) => e + card.energyGain!);
          addLog(`> ⚡ [${card.name}]: +${card.energyGain} Energia!`);
        }

        // Debuffs on Enemy
        if (card.vulnerableTurns) {
          setEnemyVulnTurns((t) => t + card.vulnerableTurns!);
        }
        if (card.weakTurns) {
          setEnemyWeakTurns((t) => t + card.weakTurns!);
        }

        // Draw cards
        if (card.drawCards) {
          const drawn = drawFromPiles(card.drawCards, drawPile, nextDiscard, nextHand);
          setDrawPile(drawn.nextDraw);
          setDiscardPile(drawn.nextDiscard);
          setHand(drawn.nextHand);
        }

        // Attack Damage!
        if (card.atkMult || card.flatDmg) {
          const hits = card.hits || 1;
          const comboExtra = card.comboScale ? playedCount * card.comboScale : 0;
          const modeBonus = activeQ.mode === 'typing' || activeQ.mode === 'sentence_order' ? 1.25 : 1.0;
          const isCrit = Math.random() * 100 < combatStats.crit || nextCombo >= 5;
          const critMult = isCrit ? 1.5 : 1.0;
          const perHitRaw = Math.round(
            ((combatStats.atk * ((card.atkMult || 0) + comboExtra)) + (card.flatDmg || 0)) * modeBonus * critMult
          );
          const totalRaw = perHitRaw * hits;
          if (isCrit) audioEngine.playCrit();
          else audioEngine.playHit(nextCombo);

          const res = dealDamageToEnemy(
            totalRaw,
            Boolean(card.pierceBlock),
            hits > 1 ? `${hits}x HIT` : isCrit ? 'CRIT' : 'ATK',
            nextCorrect,
            nextWrong,
            nextMaxCombo,
            tookDamage
          );

          if (card.lifestealPct && res.hpDamageDealt > 0) {
            const drained = Math.round(res.hpDamageDealt * card.lifestealPct);
            setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + drained));
            addLog(`> 🩸 [${card.name}]: Drenou +${drained} HP!`);
          }
          addLog(
            `> ⚔ [${card.name}] ATIVADA! ${isCrit ? '[CRIT] ' : ''}${totalRaw} poder${card.pierceBlock ? ' (PERFURANTE!)' : ''}!`
          );
        } else {
          audioEngine.playSkill();
        }
      } else {
        // Card FIZZLES + quick enemy counter-attack (50% ATK)
        const counterDmg = Math.max(8, Math.round((baseEnemyAtk + enemyAtkBonus) * 0.5));
        addLog(`> ✕ CARTA [${castingCard.name}] FALHOU (FIZZLE)!`);
        applyDamageToPlayer(counterDmg, `Contra-ataque rápido de ${stage.enemyName}`, nextCorrect, nextWrong, nextMaxCombo);
      }
    },
    [
      activeQ,
      answered,
      applyDamageToPlayer,
      baseEnemyAtk,
      cardsPlayedThisTurn,
      castingCard,
      combatStats,
      combo,
      correctCount,
      dealDamageToEnemy,
      discardPile,
      drawFromPiles,
      drawPile,
      enemyAtkBonus,
      hand,
      maxCombo,
      recordAnswer,
      stage.enemyName,
      tookDamage,
      wrongCount,
    ]
  );

  const closeCardResolution = useCallback(() => {
    audioEngine.playClick();
    setCastingCard(null);
    setActiveQ(null);
    setAnswered(null);
    setSelectedChoice(null);
  }, []);

  // End Player Turn -> Enemy Executes Announced Intent -> Draw 5 New Cards!
  const handleEndTurn = () => {
    if (castingCard || resultScreen || activeDialogue) return;
    audioEngine.playClick();

    // Execute Enemy Intent
    const intent = enemyIntent;
    let aliveHp = playerHp;
    if (intent.block > 0) {
      setEnemyBlock((b) => b + intent.block);
      addLog(`> 🛡 ${stage.enemyName} ganhou +${intent.block} BLOCK!`);
    }
    if (intent.atkBuff) {
      setEnemyAtkBonus((b) => b + intent.atkBuff!);
      addLog(`> ⚡ ${stage.enemyName} aumentou seu ATK em +${intent.atkBuff}!`);
    }
    if (intent.damage > 0) {
      aliveHp = applyDamageToPlayer(intent.damage + enemyAtkBonus, intent.label, correctCount, wrongCount, maxCombo);
    }

    if (aliveHp <= 0) return;

    // Next Turn Reset
    const nextTurn = turn + 1;
    setTurn(nextTurn);
    if (!keepBlockNextTurn) setPlayerBlock(0);
    setKeepBlockNextTurn(false);
    setPlayerThorns(0);
    setEnergy(maxEnergy);
    setCardsPlayedThisTurn(0);
    setScanUsedThisTurn(false);
    setFilterUsedThisTurn(false);

    if (enemyVulnTurns > 0) setEnemyVulnTurns((t) => t - 1);
    if (enemyWeakTurns > 0) setEnemyWeakTurns((t) => t - 1);

    // Discard remaining hand & draw 5 new cards
    const discarded = [...discardPile, ...hand];
    const drawn = drawFromPiles(5, drawPile, discarded, []);
    setDrawPile(drawn.nextDraw);
    setDiscardPile(drawn.nextDiscard);
    setHand(drawn.nextHand);

    // Announce next Enemy Intent
    const waveAtk = endless ? Math.round(baseEnemyAtk * (1 + (endlessWave - 1) * 0.2)) : baseEnemyAtk;
    const waveDef = endless ? Math.round(baseEnemyDef * (1 + (endlessWave - 1) * 0.2)) : baseEnemyDef;
    setEnemyIntent(rollEnemyIntent(nextTurn, waveAtk, waveDef, stage.isBoss, ultInterval, bossMidShown));
    addLog(`> ─── TURNO ${nextTurn}: Comprou 5 cartas (${maxEnergy}⚡ recarregada) ───`);
  };

  // Free Waifu Ultimate when Charge reaches 100%!
  const triggerWaifuUltimate = () => {
    if (!activeWaifu || waifuCharge < 100 || resultScreen || castingCard) return;
    setWaifuCharge(0);
    audioEngine.playLevelUp();
    audioEngine.speakJapanese(activeWaifu.quoteJa);

    const rarityMult =
      activeWaifu.rarity === 'UR' ? 4.8 : activeWaifu.rarity === 'SSR' ? 3.8 : activeWaifu.rarity === 'SR' ? 3.0 : 2.2;
    const dmg = Math.round(combatStats.atk * rarityMult);
    const heal = Math.round(combatStats.maxHp * 0.35);
    setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + heal));
    setPlayerBlock((b) => b + 35);
    setEnemyVulnTurns((v) => v + 2);
    addLog(`> ★ WAIFU ULTIMATE [${activeWaifu.name}]: ${activeWaifu.ultimateName}! (${dmg} DANO + ${heal} HP + 35 BLOCK!)`);
    dealDamageToEnemy(dmg, true, activeWaifu.ultimateName.split(' ')[0].toUpperCase(), correctCount, wrongCount, maxCombo, tookDamage);
  };

  // Consumables
  const useItem = (id: 'ramune' | 'boss_coffee' | 'kanda_omamori' | 'matcha_pocky') => {
    if ((state.inventory[id] || 0) <= 0 || castingCard) return;
    if (!consumeItem(id)) return;
    audioEngine.playSkill();
    if (id === 'ramune') {
      const h = Math.round(combatStats.maxHp * 0.45);
      setPlayerHp((hp) => Math.min(combatStats.maxHp, hp + h));
      addLog(`> ITEM [Ramune]: +${h} HP restaurado!`);
    } else if (id === 'boss_coffee') {
      setEnergy((e) => e + 2);
      const drawn = drawFromPiles(2, drawPile, discardPile, hand);
      setDrawPile(drawn.nextDraw);
      setDiscardPile(drawn.nextDiscard);
      setHand(drawn.nextHand);
      addLog('> ITEM [Boss Coffee]: +2⚡ Energia e comprou +2 cartas!');
    } else if (id === 'kanda_omamori') {
      setPlayerBlock((b) => b + 40);
      addLog('> ITEM [Amuleto de Kanda]: +40 ESCUDO instantâneo!');
    } else if (id === 'matcha_pocky') {
      setXpBuffActive(true);
      addLog('> ITEM [Pocky de Matcha]: Buff +60% XP ativado!');
    }
  };

  // Keyboard shortcuts during card challenge
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!castingCard || !activeQ || activeDialogue || resultScreen) return;
      if (answered !== null && e.key === 'Enter') {
        e.preventDefault();
        closeCardResolution();
        return;
      }
      if (answered === null && activeQ.options && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = activeQ.options[Number(e.key) - 1];
        if (opt && !eliminatedOpts.includes(opt)) {
          e.preventDefault();
          resolveCardChallenge(opt === activeQ.correctAnswer, opt);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDialogue, activeQ, answered, castingCard, closeCardResolution, eliminatedOpts, resolveCardChallenge, resultScreen]);

  if (loading) {
    return (
      <div className="matrix-panel-bright p-10 text-center space-y-3">
        <div className="text-xl font-bold animate-blink">EMBARALHANDO DECK NEURAL KOTODAMA...</div>
        <p className="text-xs text-[#00ff41]/70">Preparando mesa de Card Game, equipamentos e Waifus...</p>
      </div>
    );
  }

  const enemyMaxHp = endless ? Math.round(stage.enemyHp * (1 + (endlessWave - 1) * 0.35)) : stage.enemyHp;
  const enemyHpPct = Math.max(0, Math.min(100, Math.round((enemyHp / enemyMaxHp) * 100)));
  const playerHpPct = Math.max(0, Math.min(100, Math.round((playerHp / combatStats.maxHp) * 100)));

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

      {/* Top Arena Header */}
      <div className="flex items-center justify-between gap-2 flex-wrap border-b border-[#00ff41]/30 pb-2">
        <div className="flex items-center gap-2 text-xs flex-wrap">
          <span className="px-2 py-0.5 bg-[#00ff41] text-[#020802] font-bold">
            {endless ? `TORRE WAVE ${endlessWave}` : stage.isBoss ? '☠ BOSS DUEL' : `DUELO ${stage.code}`}
          </span>
          <span className="font-bold text-[#7dff9b]">{stage.title}</span>
          <span className="border border-[#00ff41]/40 px-1.5 py-0.5 text-[10px]">
            TURNO {turn} • ATK:{combatStats.atk} | DEF:{combatStats.def} | CRIT:{combatStats.crit}%
          </span>
        </div>
        <div className="flex items-center gap-2">
          {endless && !resultScreen && (
            <button
              type="button"
              onClick={() => concludeBattle(true, correctCount, wrongCount, maxCombo, tookDamage)}
              className="matrix-btn px-3 py-1 text-xs"
            >
              EXTRAIR LOOT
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

      {/* ======================== DUEL TABLE: ENEMY + PLAYER ======================== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* PLAYER SIDE */}
        <div className={`matrix-panel p-4 space-y-3 ${playerShake ? 'animate-shake border-[#7dff9b]' : ''}`}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {activeWaifu ? <WaifuPortrait waifu={activeWaifu} size={62} /> : <CharacterPortrait id="player" size={62} />}
              <div>
                <div className="font-extrabold text-sm flex items-center gap-2 flex-wrap">
                  <span>{state.playerName}</span>
                  <span className="text-[10px] border border-[#00ff41]/40 px-1.5">LV.{state.level}</span>
                  {activeWaifu && (
                    <span className="text-[10px] bg-[#00ff41] text-[#020802] font-bold px-1.5">★ {activeWaifu.name}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] mt-1">
                  <span className="border border-[#00ff41] bg-[#052408] px-2 py-0.5 font-bold text-[#7dff9b] flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" /> BLOCK: {playerBlock}
                  </span>
                  {playerThorns > 0 && (
                    <span className="border border-[#00ff41]/60 px-1.5 py-0.5">🌵 ESPINHOS: {playerThorns}</span>
                  )}
                  <span className="flex items-center gap-1 text-[#7dff9b]">
                    <Flame className="w-3.5 h-3.5" /> COMBO x{combo}
                  </span>
                </div>
              </div>
            </div>

            {/* Energy Core */}
            <div className="border-2 border-[#00ff41] bg-[#041f07] px-3.5 py-2 text-center shrink-0 glow-box">
              <div className="text-[9px] uppercase tracking-widest text-[#7dff9b]">ENERGIA</div>
              <div className="text-2xl font-black glow-text flex items-center justify-center gap-0.5">
                <Zap className="w-5 h-5" />
                {energy}/{maxEnergy}
              </div>
            </div>
          </div>

          <div className="space-y-1.5 text-xs">
            <div>
              <div className="flex justify-between mb-0.5">
                <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> HP DO JOGADOR</span>
                <span>{playerHp} / {combatStats.maxHp}</span>
              </div>
              <div className="h-2.5 bg-[#010901] border border-[#00ff41]/50">
                <div className="h-full bg-[#00ff41] transition-all duration-300" style={{ width: `${playerHpPct}%` }} />
              </div>
            </div>

            {/* Waifu Ultimate Charge Gauge */}
            {activeWaifu && (
              <div className="flex items-center gap-2 pt-1">
                <div className="flex-1">
                  <div className="flex justify-between text-[10px] mb-0.5 text-[#7dff9b]">
                    <span>★ ULTIMATE: {activeWaifu.ultimateName}</span>
                    <span>{waifuCharge}%</span>
                  </div>
                  <div className="h-1.5 bg-[#010901] border border-[#00ff41]/40">
                    <div className="h-full bg-[#7dff9b] transition-all" style={{ width: `${waifuCharge}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={waifuCharge < 100 || Boolean(castingCard) || Boolean(resultScreen)}
                  onClick={triggerWaifuUltimate}
                  className={`px-2.5 py-1 text-[10px] font-extrabold uppercase shrink-0 ${
                    waifuCharge >= 100 ? 'matrix-btn-solid animate-pulse' : 'matrix-btn'
                  }`}
                >
                  {waifuCharge >= 100 ? 'DISPARAR ULT!' : 'CARREGANDO'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ENEMY SIDE + ANNOUNCED INTENT */}
        <div
          className={`matrix-panel p-4 space-y-3 relative overflow-hidden ${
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

          <div className="flex items-start gap-3">
            <CharacterPortrait id={stage.enemySprite} size={64} glitch={stage.isBoss || enemyShake || bossMidShown} />
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="font-extrabold text-sm sm:text-base">{stage.enemyName}</span>
                  <span className="font-jp text-xs text-[#7dff9b] ml-2">{stage.enemyJpName}</span>
                </div>
                <div className="flex gap-1.5 text-[10px]">
                  {enemyBlock > 0 && (
                    <span className="border border-[#00ff41] bg-[#042208] px-1.5 py-0.5 font-bold">
                      🛡 BLOCK: {enemyBlock}
                    </span>
                  )}
                  {enemyVulnTurns > 0 && (
                    <span className="bg-[#00ff41] text-[#020802] font-bold px-1.5 py-0.5">
                      VULNERÁVEL +50% ({enemyVulnTurns}t)
                    </span>
                  )}
                  {enemyWeakTurns > 0 && (
                    <span className="border border-[#7dff9b] px-1.5 py-0.5">
                      ENFRAQUECIDO ({enemyWeakTurns}t)
                    </span>
                  )}
                </div>
              </div>

              <div className="text-xs">
                <div className="flex justify-between mb-0.5">
                  <span>HP INIMIGO</span>
                  <span>{enemyHp} / {enemyMaxHp}</span>
                </div>
                <div className="h-2.5 bg-[#010901] border border-[#00ff41]/60">
                  <div className="h-full bg-[#00ff41] transition-all duration-300" style={{ width: `${enemyHpPct}%` }} />
                </div>
              </div>

              {/* ENEMY INTENT BANNER */}
              <div
                className={`border px-2.5 py-1.5 text-xs flex items-center justify-between gap-2 ${
                  enemyIntent.type === 'ultimate'
                    ? 'border-[#7dff9b] bg-[#072a0b] font-extrabold animate-pulse'
                    : 'border-[#00ff41]/45 bg-[#020e03]'
                }`}
              >
                <span className="flex items-center gap-1.5 text-[#7dff9b]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  INTENÇÃO: {enemyIntent.label}
                </span>
                <span className="text-[10px] text-[#00ff41]/70 hidden sm:inline truncate">{enemyIntent.desc}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ======================== VICTORY / DEFEAT OR CARD TABLE ======================== */}
      {resultScreen && !activeDialogue ? (
        <div className="matrix-panel-bright p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#00ff41] text-[#020802] font-bold text-sm">
            {resultScreen.won ? <Trophy className="w-4 h-4" /> : <Skull className="w-4 h-4" />}
            {resultScreen.won ? 'VITÓRIA NO DUELO DE CARTAS!' : 'DERROTA — APRIMORE SEU DECK!'}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold glow-text">
            {resultScreen.won ? `${stage.enemyName} PURIFICADO!` : 'REFORCE SEU BARALHO, KOUHAI!'}
          </h2>
          {!resultScreen.won && (
            <p className="text-xs sm:text-sm text-[#7dff9b] max-w-xl mx-auto border border-[#00ff41]/40 bg-[#031404] p-3">
              Dica de Card Game: Observe a <strong>Intenção do Inimigo</strong>! Jogue cartas de <strong>BLOCK</strong> antes de encerrar o turno contra ataques pesados, compre cartas raras em <strong>Deck, Equipamentos & Skills</strong>, e estude na <strong>Academia</strong> para subir de nível!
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
              RELÍQUIA: <strong>{stage.dropRelic.name}</strong> — {stage.dropRelic.desc}
            </div>
          )}

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setResultScreen(null);
                setEnemyHp(stage.enemyHp);
                setEnemyBlock(Math.round(baseEnemyDef * 0.8));
                setEnemyAtkBonus(0);
                setEnemyVulnTurns(0);
                setEnemyWeakTurns(0);
                setPlayerHp(combatStats.maxHp);
                setPlayerBlock(0);
                setPlayerThorns(0);
                setEnergy(maxEnergy);
                setWaifuCharge(0);
                setTurn(1);
                setCombo(0);
                setMaxCombo(0);
                setCorrectCount(0);
                setWrongCount(0);
                setTookDamage(false);
                setBossMidShown(false);
                setEndlessWave(1);
                setEnemyIntent(rollEnemyIntent(1, baseEnemyAtk, baseEnemyDef, stage.isBoss, ultInterval, false));
                initMatch();
              }}
              className="matrix-btn px-5 py-2.5 text-xs uppercase font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" /> DUELAR NOVAMENTE
            </button>
            <button type="button" onClick={onExit} className="matrix-btn-solid px-6 py-2.5 text-xs uppercase font-bold">
              VOLTAR AO MAPA
            </button>
          </div>
        </div>
      ) : castingCard && activeQ ? (
        /* ======================== CARD ACTIVATION JAPANESE CHALLENGE ======================== */
        <div className="matrix-panel-bright p-5 sm:p-6 space-y-5">
          {/* Active Card Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#00ff41]/30 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="bg-[#00ff41] text-[#020802] font-black px-2 py-0.5 text-xs">
                ATIVANDO CARTA ({castingCard.cost}⚡)
              </span>
              <span className="font-extrabold text-sm sm:text-base text-[#7dff9b]">
                [{castingCard.symbol}] {castingCard.name}
              </span>
              <span className="text-xs text-[#00ff41]/75 hidden md:inline">— {castingCard.description}</span>
            </div>
            {answered === null && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  disabled={filterUsedThisTurn || !activeQ.options || eliminatedOpts.length > 0}
                  onClick={() => {
                    if (!activeQ.options) return;
                    const wrongs = activeQ.options.filter((o) => o !== activeQ.correctAnswer);
                    setEliminatedOpts(wrongs.slice(0, 2));
                    setFilterUsedThisTurn(true);
                    audioEngine.playSkill();
                  }}
                  className="matrix-btn px-2 py-1"
                >
                  50/50 (1x/turno)
                </button>
                <button
                  type="button"
                  disabled={scanUsedThisTurn || hintRevealed}
                  onClick={() => {
                    setHintRevealed(true);
                    setListeningRevealed(true);
                    setScanUsedThisTurn(true);
                    audioEngine.playSkill();
                    if (activeQ.audioText) audioEngine.speakJapanese(activeQ.audioText, true);
                  }}
                  className="matrix-btn px-2 py-1"
                >
                  Scan Dica (1x/turno)
                </button>
              </div>
            )}
          </div>

          {/* Question Box (Strict Anti-Spoiler Listening!) */}
          <div className="space-y-3 text-center border border-[#00ff41]/30 bg-[#020c02] p-5">
            <div className="flex items-center justify-between text-[11px] text-[#7dff9b] uppercase tracking-wider">
              <span>{activeQ.promptLabel}</span>
              <span className="border border-[#00ff41]/40 px-1.5 py-0.5">{activeQ.level}</span>
            </div>

            {activeQ.mode === 'listening' && !listeningRevealed && answered === null ? (
              <div className="py-4 space-y-3">
                <div className="text-xs text-[#00ff41]/75 uppercase tracking-widest">
                  [ ÁUDIO CRIPTOGRAFADO — ESCUTE ANTES DE ESCOLHER! ]
                </div>
                <div className="flex justify-center items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => activeQ.audioText && audioEngine.speakJapanese(activeQ.audioText, false)}
                    className="matrix-btn-solid px-5 py-2.5 text-sm flex items-center gap-2"
                  >
                    <Volume2 className="w-5 h-5" /> OUVIR (1.0x)
                  </button>
                  <button
                    type="button"
                    onClick={() => activeQ.audioText && audioEngine.speakJapanese(activeQ.audioText, true)}
                    className="matrix-btn px-4 py-2.5 text-xs flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> DEVAGAR (0.7x)
                  </button>
                  <button
                    type="button"
                    onClick={() => setListeningRevealed(true)}
                    className="matrix-btn px-3 py-2.5 text-xs flex items-center gap-1"
                  >
                    <Eye className="w-4 h-4" /> SEM ÁUDIO? REVELAR
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-2 space-y-2">
                <div className="font-jp text-2xl sm:text-4xl font-bold glow-text leading-relaxed">
                  {activeQ.mode === 'listening' ? (
                    activeQ.audioText
                  ) : activeQ.promptFurigana ? (
                    <FuriganaText text={activeQ.promptFurigana} showFurigana={state.settings.showFurigana} />
                  ) : (
                    activeQ.promptMain
                  )}
                </div>
                {activeQ.promptSub && <p className="text-xs sm:text-sm text-[#00ff41]/80">{activeQ.promptSub}</p>}
                {activeQ.audioText && (
                  <div className="flex justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(activeQ.audioText!, false)}
                      className="matrix-btn px-3 py-1 text-xs inline-flex items-center gap-1.5"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> OUVIR
                    </button>
                    <button
                      type="button"
                      onClick={() => audioEngine.speakJapanese(activeQ.audioText!, true)}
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
                [SCAN] Dica: {activeQ.ankiPayload?.reading || activeQ.ankiPayload?.romaji || activeQ.explanation.slice(0, 75)}
              </div>
            )}
          </div>

          {/* Challenge Input */}
          {activeQ.mode === 'typing' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!typingInput.trim() || answered !== null) return;
                const raw = typingInput.trim().toLowerCase();
                const accepted = (activeQ.acceptedAnswers || [activeQ.correctAnswer]).map((a) => a.toLowerCase().trim());
                const ok =
                  accepted.includes(raw) ||
                  accepted.includes(wanakana.toHiragana(raw)) ||
                  accepted.includes(wanakana.toRomaji(raw).toLowerCase());
                resolveCardChallenge(ok, typingInput.trim());
              }}
              className="space-y-2.5"
            >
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
                  placeholder="Digite em romaji ou hiragana..."
                  className="flex-1 bg-[#010901] border border-[#00ff41] px-4 py-3 text-base font-jp text-[#00ff41]"
                />
                <button
                  type="submit"
                  disabled={answered !== null || !typingInput.trim()}
                  className="matrix-btn-solid px-6 py-3 text-sm uppercase font-bold"
                >
                  CONJURAR CARTA [ENTER]
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#00ff41]/70 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoKanaTyping}
                  onChange={(e) => setAutoKanaTyping(e.target.checked)}
                  className="accent-[#00ff41]"
                />
                Converter Romaji → ひらがな (IME) • Bônus +25% poder!
              </label>
            </form>
          ) : activeQ.mode === 'sentence_order' && activeQ.sentenceBlocks ? (
            <div className="space-y-3">
              <div className="min-h-[58px] border border-[#00ff41]/60 bg-[#010901] p-2.5 flex flex-wrap gap-2 items-center">
                {builtBlocks.map((bIdx, pos) => (
                  <button
                    key={pos}
                    type="button"
                    disabled={answered !== null}
                    onClick={() => setBuiltBlocks((p) => p.filter((_, idx) => idx !== pos))}
                    className="bg-[#00ff41] text-[#020802] font-jp font-bold px-3 py-1 text-base"
                  >
                    {activeQ.sentenceBlocks![bIdx]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 justify-center">
                {activeQ.sentenceBlocks.map((b, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={builtBlocks.includes(i) || answered !== null}
                    onClick={() => setBuiltBlocks((p) => [...p, i])}
                    className="matrix-btn px-4 py-2 font-jp text-base font-bold"
                  >
                    {b}
                  </button>
                ))}
              </div>
              <div className="flex justify-center gap-2">
                <button type="button" disabled={answered !== null} onClick={() => setBuiltBlocks([])} className="matrix-btn px-4 py-2 text-xs">
                  LIMPAR
                </button>
                <button
                  type="button"
                  disabled={answered !== null || builtBlocks.length !== activeQ.sentenceBlocks.length}
                  onClick={() => {
                    const str = builtBlocks.map((i) => activeQ.sentenceBlocks![i]).join('');
                    resolveCardChallenge(str === activeQ.correctBlocks!.join(''), str);
                  }}
                  className="matrix-btn-solid px-5 py-2 text-xs uppercase font-bold"
                >
                  CONJURAR FRASE (+25% PODER)
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(activeQ.options || []).map((opt, idx) => {
                const isElim = eliminatedOpts.includes(opt);
                const isCorrect = opt === activeQ.correctAnswer;
                const isChosen = opt === selectedChoice;
                let cls = 'matrix-btn';
                if (answered !== null) {
                  if (isCorrect) cls = 'bg-[#00ff41] text-[#020802] border border-[#00ff41] font-bold';
                  else if (isChosen) cls = 'border border-dashed border-[#00ff41]/60 opacity-45 line-through';
                  else cls = 'border border-[#00ff41]/15 opacity-30';
                } else if (isElim) {
                  cls = 'border border-[#00ff41]/10 opacity-20 line-through cursor-not-allowed';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={answered !== null || isElim}
                    onClick={() => resolveCardChallenge(opt === activeQ.correctAnswer, opt)}
                    className={`p-3.5 text-left font-jp text-sm sm:text-base flex items-center justify-between gap-2 ${cls}`}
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

          {answered !== null && (
            <div className="border border-[#00ff41] bg-[#051d06] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs sm:text-sm">
                <div className="font-extrabold text-[#7dff9b]">
                  {answered === 'correct'
                    ? `✓ CARTA [${castingCard.name}] EXECUTADA!`
                    : `✕ CARTA FALHOU! Resposta: ${activeQ.correctAnswer}`}
                </div>
                <p className="text-[#00ff41]/90">{activeQ.explanation}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {activeQ.ankiPayload && (
                  <button
                    type="button"
                    onClick={() => addAnkiCard(activeQ.ankiPayload!)}
                    className="matrix-btn px-3 py-2 text-xs flex items-center gap-1"
                  >
                    <BookPlus className="w-4 h-4" /> + ANKI
                  </button>
                )}
                <button
                  type="button"
                  disabled={!endless && (enemyHp <= 0 || playerHp <= 0)}
                  onClick={closeCardResolution}
                  className="matrix-btn-solid px-5 py-2 text-xs uppercase font-bold"
                >
                  {!endless && enemyHp <= 0 ? 'VITÓRIA!' : 'VOLTAR À MÃO [ENTER]'}
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ======================== PLAYER HAND OF TACTICAL CARDS ======================== */
        <div className="matrix-panel-bright p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="font-extrabold uppercase tracking-wider text-[#7dff9b] flex items-center gap-1.5">
                <Layers className="w-4 h-4" /> SUA MÃO ({hand.length} CARTAS) — CLIQUE NUMA CARTA PARA CONJURAR
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="border border-[#00ff41]/40 px-2 py-0.5">COMPRA: {drawPile.length}</span>
              <span className="border border-[#00ff41]/40 px-2 py-0.5">DESCARTE: {discardPile.length}</span>
              <button
                type="button"
                onClick={handleEndTurn}
                className="matrix-btn-solid px-4 py-2 text-xs uppercase font-extrabold flex items-center gap-1.5"
              >
                ENCERRAR TURNO <FastForward className="w-4 h-4" />
              </button>
            </div>
          </div>

          {hand.length === 0 ? (
            <div className="py-8 text-center space-y-3 border border-dashed border-[#00ff41]/40">
              <div className="text-sm text-[#7dff9b]">Mão vazia! Encerre o turno para comprar 5 novas cartas.</div>
              <button
                type="button"
                onClick={handleEndTurn}
                className="matrix-btn-solid px-6 py-2.5 text-xs uppercase font-bold"
              >
                ENCERRAR TURNO E COMPRAR 5 CARTAS
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {hand.map((card) => {
                const canAfford = energy >= card.cost;
                const estDmg = card.atkMult
                  ? Math.round((combatStats.atk * card.atkMult + (card.flatDmg || 0)) * (card.hits || 1))
                  : 0;
                const estBlk =
                  card.blockGain || card.defScale
                    ? Math.round((card.blockGain || 0) + combatStats.def * (card.defScale || 0))
                    : 0;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleSelectCard(card)}
                    className={`text-left border p-3.5 flex flex-col justify-between gap-2.5 transition-all relative ${
                      canAfford
                        ? card.type === 'waifu' || card.rarity === 'LEGENDARY'
                          ? 'border-[#7dff9b] bg-[#06260b] hover:-translate-y-1.5 hover:shadow-[0_0_20px_rgba(0,255,65,0.35)] cursor-pointer'
                          : 'border-[#00ff41]/70 bg-[#031304] hover:-translate-y-1.5 hover:border-[#00ff41] hover:shadow-[0_0_16px_rgba(0,255,65,0.25)] cursor-pointer'
                        : 'border-[#00ff41]/20 bg-[#020802] opacity-40 cursor-not-allowed'
                    }`}
                  >
                    {/* Card Top: Cost + Type */}
                    <div className="flex items-center justify-between gap-1">
                      <span className="bg-[#00ff41] text-[#020802] font-black text-xs px-2 py-0.5 flex items-center gap-0.5">
                        <Zap className="w-3 h-3" /> {card.cost}
                      </span>
                      <span className="text-[9px] uppercase font-bold border border-[#00ff41]/45 px-1.5 py-0.5 text-[#7dff9b]">
                        {card.type}
                      </span>
                    </div>

                    {/* Card Art Kanji Symbol */}
                    <div className="py-2 text-center border-y border-[#00ff41]/20 bg-[#020b02]">
                      <div className="font-jp text-4xl font-black glow-text leading-none">{card.symbol}</div>
                      <div className="text-[10px] text-[#00ff41]/60 mt-1 truncate">{card.sourceLabel || card.rarity}</div>
                    </div>

                    {/* Title & Live Values */}
                    <div className="space-y-1 flex-1">
                      <div className="font-extrabold text-xs leading-snug text-[#7dff9b]">{card.name}</div>
                      <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                        {estDmg > 0 && (
                          <span className="bg-[#00ff41]/15 border border-[#00ff41]/50 px-1.5 py-0.2 flex items-center gap-0.5">
                            <Swords className="w-2.5 h-2.5" /> {estDmg}
                          </span>
                        )}
                        {estBlk > 0 && (
                          <span className="bg-[#00ff41]/15 border border-[#00ff41]/50 px-1.5 py-0.2 flex items-center gap-0.5">
                            <Shield className="w-2.5 h-2.5" /> +{estBlk}
                          </span>
                        )}
                        {card.healPct && (
                          <span className="bg-[#00ff41]/15 border border-[#00ff41]/50 px-1.5 py-0.2">
                            +{Math.round(card.healPct * 100)}% HP
                          </span>
                        )}
                        {card.drawCards && (
                          <span className="border border-[#00ff41]/40 px-1">+{card.drawCards} Carta</span>
                        )}
                        {card.energyGain && (
                          <span className="border border-[#00ff41]/40 px-1">+{card.energyGain}⚡</span>
                        )}
                      </div>
                      <p className="text-[10px] text-[#00ff41]/80 leading-relaxed">{card.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick Consumables Bar */}
          <div className="border-t border-[#00ff41]/25 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#00ff41]/65 uppercase">ITENS RÁPIDOS (0⚡):</span>
              <button
                type="button"
                disabled={(state.inventory.ramune || 0) <= 0 || playerHp >= combatStats.maxHp}
                onClick={() => useItem('ramune')}
                className="matrix-btn px-2.5 py-1 text-[11px]"
              >
                Ramune +45%HP ({state.inventory.ramune || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.boss_coffee || 0) <= 0}
                onClick={() => useItem('boss_coffee')}
                className="matrix-btn px-2.5 py-1 text-[11px]"
              >
                Coffee +2⚡/+2Cartas ({state.inventory.boss_coffee || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.kanda_omamori || 0) <= 0}
                onClick={() => useItem('kanda_omamori')}
                className="matrix-btn px-2.5 py-1 text-[11px]"
              >
                Amuleto +40 BLOCK ({state.inventory.kanda_omamori || 0})
              </button>
              <button
                type="button"
                disabled={(state.inventory.matcha_pocky || 0) <= 0 || xpBuffActive}
                onClick={() => useItem('matcha_pocky')}
                className="matrix-btn px-2.5 py-1 text-[11px]"
              >
                Pocky +60%XP ({state.inventory.matcha_pocky || 0})
              </button>
            </div>
            <div className="text-[11px] text-[#00ff41]/65">
              Dica: Acerte para ativar a carta; erre e ela falha!
            </div>
          </div>
        </div>
      )}

      {/* Combat Log */}
      <div className="matrix-panel p-3 text-[11px] font-mono space-y-1 text-[#00ff41]/75">
        <div className="text-[#7dff9b] font-bold uppercase tracking-widest">DUEL_LOG // STDOUT</div>
        {battleLog.map((line, i) => (
          <div key={i} className={i === 0 ? 'text-[#00ff41]' : 'opacity-65'}>
            {line}
          </div>
        ))}
      </div>
    </div>
  );
};
