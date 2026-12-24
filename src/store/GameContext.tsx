import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  AnkiCard,
  AnkiCardType,
  BattleHistoryEntry,
  DailyQuest,
  PlacementResult,
  PlayerState,
  UserSettings,
} from '../types';
import { ACHIEVEMENTS, getTitleForLevel, SECTORS, SHOP_ITEMS } from '../data/campaign';
import {
  buildStarterAnkiDeck,
  createAnkiCard,
  DEFAULT_DECKS,
  reviewAnkiCard,
  ReviewRating,
} from '../services/ankiEngine';
import { audioEngine } from '../services/audioEngine';

const SAVE_KEY = 'akiba_matrix_nihongo_save_v1';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function xpNeededForLevel(level: number): number {
  return Math.round(100 * Math.pow(level, 1.38));
}

function createDailyQuests(): DailyQuest[] {
  return [
    { id: 'dq_ans', title: 'Acerte 15 questões em batalhas', target: 15, progress: 0, xpReward: 120, yenReward: 180, claimed: false, type: 'answers' },
    { id: 'dq_bat', title: 'Vença 2 batalhas em Akihabara', target: 2, progress: 0, xpReward: 150, yenReward: 220, claimed: false, type: 'battles' },
    { id: 'dq_anki', title: 'Revise 10 cards no Anki Neural', target: 10, progress: 0, xpReward: 140, yenReward: 200, claimed: false, type: 'anki' },
    { id: 'dq_part', title: 'Acerte 5 exercícios de Partículas', target: 5, progress: 0, xpReward: 110, yenReward: 160, claimed: false, type: 'particles' },
  ];
}

export function createInitialState(): PlayerState {
  const today = getTodayKey();
  return {
    playerName: 'KOUHAI_01',
    title: getTitleForLevel(1).title,
    createdAt: Date.now(),
    placement: null,
    level: 1,
    xp: 0,
    totalXp: 0,
    yen: 250,
    maxHp: 100,
    maxSp: 60,
    streakDays: 1,
    lastActiveDate: today,
    clearedStages: [],
    defeatedBosses: [],
    relics: [],
    inventory: {
      ramune: 2,
      boss_coffee: 2,
      kanda_omamori: 1,
    },
    upgrades: [],
    equippedThemeEffect: 'matrix_classic',
    unlockedAchievements: [],
    dailyQuestsDate: today,
    dailyQuests: createDailyQuests(),
    masteredIds: [],
    seenKanji: [],
    seenVocab: [],
    seenParticles: [],
    totalCorrect: 0,
    totalWrong: 0,
    bestCombo: 0,
    battlesWon: 0,
    battlesPlayed: 0,
    noHitBossWins: 0,
    ankiReviewsTotal: 0,
    ankiCorrectTotal: 0,
    listeningCorrect: 0,
    typingCorrect: 0,
    categoryStats: {
      kana: { correct: 0, wrong: 0 },
      particle: { correct: 0, wrong: 0 },
      vocab: { correct: 0, wrong: 0 },
      kanji: { correct: 0, wrong: 0 },
      grammar: { correct: 0, wrong: 0 },
      sentence: { correct: 0, wrong: 0 },
      listening: { correct: 0, wrong: 0 },
    },
    activityByDate: { [today]: 1 },
    battleHistory: [],
    ankiDecks: [...DEFAULT_DECKS],
    ankiCards: [],
    settings: {
      showFurigana: true,
      showRomaji: true,
      sfxEnabled: true,
      sfxVolume: 0.45,
      bgmEnabled: false,
      ttsEnabled: true,
      ttsRate: 0.95,
      matrixRain: true,
      scanlines: true,
      autoAddMistakesToAnki: true,
      meaningLang: 'pt_first',
    },
  };
}

export interface ToastNotice {
  id: string;
  tag: string;
  title: string;
  sub?: string;
}

interface GameContextValue {
  state: PlayerState;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (tag: string, title: string, sub?: string) => void;
  setPlayerName: (name: string) => void;
  applyPlacementResult: (result: PlacementResult, playerName?: string) => void;
  resetPlacement: () => void;
  recordAnswer: (params: {
    category: string;
    mode: string;
    correct: boolean;
    combo: number;
    seenKey?: { kind: 'kanji' | 'vocab' | 'particle'; value: string };
    mistakeAnki?: {
      type: AnkiCardType;
      front: string;
      frontSub?: string;
      reading?: string;
      romaji?: string;
      back: string;
      extra?: string;
      audioText?: string;
      level?: string;
    };
  }) => void;
  finishBattle: (params: {
    stageId?: string;
    stageTitle: string;
    isBoss: boolean;
    won: boolean;
    noHit: boolean;
    accuracy: number;
    maxCombo: number;
    questionsAnswered: number;
    xpEarned: number;
    yenEarned: number;
    dropRelicId?: string;
  }) => { leveledUp: boolean; newLevel: number };
  addAnkiCard: (params: {
    deckId?: string;
    type: AnkiCardType;
    front: string;
    frontSub?: string;
    reading?: string;
    romaji?: string;
    back: string;
    extra?: string;
    audioText?: string;
    level?: string;
  }) => boolean;
  reviewCard: (cardId: string, rating: ReviewRating) => void;
  deleteAnkiCard: (cardId: string) => void;
  addAnkiDeck: (name: string, description: string, tag: string) => void;
  buyShopItem: (itemId: string) => { ok: boolean; reason?: string };
  consumeItem: (itemId: string) => boolean;
  claimDailyQuest: (questId: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  exportSaveJson: () => string;
  importSaveJson: (json: string) => boolean;
  hardResetSave: () => void;
  isSectorUnlocked: (sectorIndex: number) => boolean;
}

const GameContext = createContext<GameContextValue | null>(null);

function loadSavedState(): PlayerState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    const base = createInitialState();
    const merged: PlayerState = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      categoryStats: { ...base.categoryStats, ...(parsed.categoryStats || {}) },
      inventory: { ...base.inventory, ...(parsed.inventory || {}) },
      ankiDecks: parsed.ankiDecks?.length ? parsed.ankiDecks : base.ankiDecks,
      ankiCards: parsed.ankiCards || [],
    };
    // Daily quest & streak rollover check
    const today = getTodayKey();
    if (merged.dailyQuestsDate !== today) {
      merged.dailyQuestsDate = today;
      merged.dailyQuests = createDailyQuests();
    }
    if (merged.lastActiveDate !== today) {
      const prev = new Date(merged.lastActiveDate + 'T00:00:00');
      const cur = new Date(today + 'T00:00:00');
      const diffDays = Math.round((cur.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000));
      merged.streakDays = diffDays === 1 ? merged.streakDays + 1 : 1;
      merged.lastActiveDate = today;
    }
    return merged;
  } catch {
    return createInitialState();
  }
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlayerState>(loadSavedState);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const toastCounter = useRef(0);

  const pushToast = useCallback((tag: string, title: string, sub?: string) => {
    const id = `t_${Date.now()}_${toastCounter.current++}`;
    setToasts((prev) => [...prev.slice(-3), { id, tag, title, sub }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  // Persist to localStorage & sync audioEngine
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
    audioEngine.configure({
      sfxEnabled: state.settings.sfxEnabled,
      sfxVolume: state.settings.sfxVolume,
      bgmEnabled: state.settings.bgmEnabled,
      ttsEnabled: state.settings.ttsEnabled,
      ttsRate: state.settings.ttsRate,
    });
  }, [state]);

  const applyXpAndAchievements = useCallback(
    (draft: PlayerState, extraXp = 0, extraYen = 0): { next: PlayerState; leveledUp: boolean } => {
      let next = { ...draft };
      let xpPool = next.xp + extraXp;
      let totalXp = next.totalXp + extraXp;
      let yen = next.yen + extraYen;
      let level = next.level;
      let leveledUp = false;

      while (xpPool >= xpNeededForLevel(level) && level < 99) {
        xpPool -= xpNeededForLevel(level);
        level += 1;
        leveledUp = true;
      }

      const hpBonus = next.upgrades.includes('upg_hp') ? 40 : 0;
      const spBonus = next.upgrades.includes('upg_sp') ? 30 : 0;
      next = {
        ...next,
        level,
        xp: xpPool,
        totalXp,
        yen,
        title: getTitleForLevel(level).title,
        maxHp: 100 + (level - 1) * 6 + hpBonus,
        maxSp: 60 + (level - 1) * 3 + spBonus,
      };

      // Check achievements
      const unlocked = new Set(next.unlockedAchievements);
      const newlyUnlocked: typeof ACHIEVEMENTS = [];

      const check = (id: string, cond: boolean) => {
        if (cond && !unlocked.has(id)) {
          const def = ACHIEVEMENTS.find((a) => a.id === id);
          if (def) {
            unlocked.add(id);
            newlyUnlocked.push(def);
          }
        }
      };

      check('ach_calibrated', next.placement !== null);
      check('ach_first_win', next.battlesWon >= 1);
      check('ach_5_wins', next.battlesWon >= 5);
      check('ach_25_wins', next.battlesWon >= 25);
      check('ach_combo_10', next.bestCombo >= 10);
      check('ach_combo_25', next.bestCombo >= 25);
      check('ach_boss_1', next.defeatedBosses.length >= 1);
      check('ach_boss_nohit', next.noHitBossWins >= 1);
      check('ach_boss_all', next.defeatedBosses.includes('s6_boss'));
      check('ach_ans_50', next.totalCorrect >= 50);
      check('ach_ans_250', next.totalCorrect >= 250);
      check('ach_ans_1000', next.totalCorrect >= 1000);
      check('ach_particles_20', (next.categoryStats.particle?.correct || 0) >= 20);
      check('ach_listening_15', next.listeningCorrect >= 15);
      check('ach_typing_15', next.typingCorrect >= 15);
      check('ach_anki_add', next.ankiCards.length >= 1);
      check('ach_anki_20', next.ankiReviewsTotal >= 20);
      check('ach_anki_100', next.ankiReviewsTotal >= 100);
      check('ach_kanji_30', next.seenKanji.length >= 30);
      check('ach_kanji_150', next.seenKanji.length >= 150);
      check('ach_vocab_100', next.seenVocab.length >= 100);
      check('ach_lv_5', next.level >= 5);
      check('ach_lv_15', next.level >= 15);
      check('ach_shop_1', next.upgrades.length > 0 || Object.values(next.inventory).reduce((a, b) => a + b, 0) > 5);

      if (newlyUnlocked.length > 0) {
        let achXp = 0;
        let achYen = 0;
        for (const a of newlyUnlocked) {
          achXp += a.xpReward;
          achYen += a.yenReward;
          pushToast('ACHIEVEMENT', `🏆 ${a.title}`, `+${a.xpReward} XP • +¥${a.yenReward}`);
        }
        next.unlockedAchievements = Array.from(unlocked);
        next.xp += achXp;
        next.totalXp += achXp;
        next.yen += achYen;
        while (next.xp >= xpNeededForLevel(next.level) && next.level < 99) {
          next.xp -= xpNeededForLevel(next.level);
          next.level += 1;
          next.title = getTitleForLevel(next.level).title;
          leveledUp = true;
        }
      }

      if (leveledUp) {
        audioEngine.playLevelUp();
        pushToast('LEVEL UP!', `NÍVEL ${next.level} ALCANÇADO!`, `Título: ${next.title}`);
      }

      return { next, leveledUp };
    },
    [pushToast]
  );

  const setPlayerName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, playerName: name.trim().slice(0, 20) || 'KOUHAI_01' }));
  }, []);

  const applyPlacementResult = useCallback(
    (result: PlacementResult, playerName?: string) => {
      setState((prev) => {
        const starterCards = prev.ankiCards.length === 0 ? buildStarterAnkiDeck(result.rank) : prev.ankiCards;
        // Grant initial XP/Yen bonus based on calibrated level so advanced players feel rewarded immediately
        const bonusMap: Record<PlacementResult['rank'], { xp: number; yen: number }> = {
          ZERO: { xp: 40, yen: 100 },
          N5: { xp: 180, yen: 250 },
          N4: { xp: 520, yen: 500 },
          N3: { xp: 1100, yen: 900 },
          N2: { xp: 2000, yen: 1400 },
          N1: { xp: 3400, yen: 2200 },
        };
        const bonus = prev.placement ? { xp: 0, yen: 0 } : bonusMap[result.rank];
        const draft: PlayerState = {
          ...prev,
          playerName: playerName?.trim() ? playerName.trim().slice(0, 20) : prev.playerName,
          placement: result,
          ankiCards: starterCards,
        };
        const { next } = applyXpAndAchievements(draft, bonus.xp, bonus.yen);
        return next;
      });
      pushToast('SYNC COMPLETE', `Nível Calibrado: ${result.rank}`, 'Setores e Anki Neural adaptados ao seu perfil!');
    },
    [applyXpAndAchievements, pushToast]
  );

  const resetPlacement = useCallback(() => {
    setState((prev) => ({ ...prev, placement: null }));
  }, []);

  const recordAnswer: GameContextValue['recordAnswer'] = useCallback((params) => {
    const today = getTodayKey();
    setState((prev) => {
      const cat = params.category || 'vocab';
      const curCat = prev.categoryStats[cat] || { correct: 0, wrong: 0 };
      const nextCat = {
        correct: curCat.correct + (params.correct ? 1 : 0),
        wrong: curCat.wrong + (params.correct ? 0 : 1),
      };

      const seenKanji = [...prev.seenKanji];
      const seenVocab = [...prev.seenVocab];
      const seenParticles = [...prev.seenParticles];
      if (params.seenKey) {
        if (params.seenKey.kind === 'kanji' && !seenKanji.includes(params.seenKey.value)) {
          seenKanji.push(params.seenKey.value);
        } else if (params.seenKey.kind === 'vocab' && !seenVocab.includes(params.seenKey.value)) {
          seenVocab.push(params.seenKey.value);
        } else if (params.seenKey.kind === 'particle' && !seenParticles.includes(params.seenKey.value)) {
          seenParticles.push(params.seenKey.value);
        }
      }

      // Auto-add mistake to Anki deck if enabled
      let ankiCards = prev.ankiCards;
      if (!params.correct && prev.settings.autoAddMistakesToAnki && params.mistakeAnki) {
        const exists = ankiCards.some(
          (c) => c.front === params.mistakeAnki!.front && c.deckId === 'deck_mistakes'
        );
        if (!exists) {
          ankiCards = [
            ...ankiCards,
            createAnkiCard({
              ...params.mistakeAnki,
              deckId: 'deck_mistakes',
            }),
          ];
        }
      }

      const dailyQuests = prev.dailyQuests.map((q) => {
        if (q.claimed) return q;
        if (q.type === 'answers' && params.correct) {
          return { ...q, progress: Math.min(q.target, q.progress + 1) };
        }
        if (q.type === 'particles' && params.correct && cat === 'particle') {
          return { ...q, progress: Math.min(q.target, q.progress + 1) };
        }
        return q;
      });

      return {
        ...prev,
        totalCorrect: prev.totalCorrect + (params.correct ? 1 : 0),
        totalWrong: prev.totalWrong + (params.correct ? 0 : 1),
        bestCombo: Math.max(prev.bestCombo, params.combo),
        listeningCorrect: prev.listeningCorrect + (params.correct && params.mode === 'listening' ? 1 : 0),
        typingCorrect: prev.typingCorrect + (params.correct && params.mode === 'typing' ? 1 : 0),
        categoryStats: { ...prev.categoryStats, [cat]: nextCat },
        activityByDate: {
          ...prev.activityByDate,
          [today]: (prev.activityByDate[today] || 0) + 1,
        },
        seenKanji,
        seenVocab,
        seenParticles,
        ankiCards,
        dailyQuests,
      };
    });
  }, []);

  const finishBattle: GameContextValue['finishBattle'] = useCallback(
    (params) => {
      let result = { leveledUp: false, newLevel: state.level };
      setState((prev) => {
        const yenMult = prev.upgrades.includes('upg_yen') ? 1.3 : 1;
        const finalYen = Math.round(params.yenEarned * yenMult);
        const clearedStages =
          params.won && params.stageId && !prev.clearedStages.includes(params.stageId)
            ? [...prev.clearedStages, params.stageId]
            : prev.clearedStages;
        const defeatedBosses =
          params.won && params.isBoss && params.stageId && !prev.defeatedBosses.includes(params.stageId)
            ? [...prev.defeatedBosses, params.stageId]
            : prev.defeatedBosses;
        const relics =
          params.won && params.dropRelicId && !prev.relics.includes(params.dropRelicId)
            ? [...prev.relics, params.dropRelicId]
            : prev.relics;

        const entry: BattleHistoryEntry = {
          id: `bh_${Date.now()}`,
          date: Date.now(),
          stageTitle: params.stageTitle,
          won: params.won,
          accuracy: params.accuracy,
          maxCombo: params.maxCombo,
          xpEarned: params.xpEarned,
          yenEarned: finalYen,
          questionsAnswered: params.questionsAnswered,
        };

        const dailyQuests = prev.dailyQuests.map((q) => {
          if (q.claimed) return q;
          if (q.type === 'battles' && params.won) {
            return { ...q, progress: Math.min(q.target, q.progress + 1) };
          }
          return q;
        });

        const draft: PlayerState = {
          ...prev,
          clearedStages,
          defeatedBosses,
          relics,
          battlesPlayed: prev.battlesPlayed + 1,
          battlesWon: prev.battlesWon + (params.won ? 1 : 0),
          noHitBossWins: prev.noHitBossWins + (params.won && params.isBoss && params.noHit ? 1 : 0),
          bestCombo: Math.max(prev.bestCombo, params.maxCombo),
          battleHistory: [entry, ...prev.battleHistory].slice(0, 40),
          dailyQuests,
        };

        const applied = applyXpAndAchievements(draft, params.xpEarned, finalYen);
        result = { leveledUp: applied.leveledUp, newLevel: applied.next.level };
        return applied.next;
      });
      return result;
    },
    [applyXpAndAchievements, state.level]
  );

  const addAnkiCard: GameContextValue['addAnkiCard'] = useCallback(
    (params) => {
      let added = false;
      setState((prev) => {
        const dup = prev.ankiCards.some(
          (c) => c.front === params.front && c.type === params.type && (!params.deckId || c.deckId === params.deckId)
        );
        if (dup) return prev;
        added = true;
        const card = createAnkiCard(params);
        const draft = { ...prev, ankiCards: [card, ...prev.ankiCards] };
        const { next } = applyXpAndAchievements(draft, 5, 0);
        return next;
      });
      if (added) {
        audioEngine.playBlip(880);
        pushToast('ANKI SYNC', `Card salvo: ${params.front}`, 'Pronto para revisão espaçada (SM-2).');
      } else {
        pushToast('ANKI INFO', `Já existe no Anki: ${params.front}`);
      }
      return added;
    },
    [applyXpAndAchievements, pushToast]
  );

  const reviewCard = useCallback(
    (cardId: string, rating: ReviewRating) => {
      const today = getTodayKey();
      setState((prev) => {
        const ankiCards = prev.ankiCards.map((c) => (c.id === cardId ? reviewAnkiCard(c, rating) : c));
        const dailyQuests = prev.dailyQuests.map((q) => {
          if (q.claimed) return q;
          if (q.type === 'anki') return { ...q, progress: Math.min(q.target, q.progress + 1) };
          return q;
        });
        const draft: PlayerState = {
          ...prev,
          ankiCards,
          ankiReviewsTotal: prev.ankiReviewsTotal + 1,
          ankiCorrectTotal: prev.ankiCorrectTotal + (rating >= 2 ? 1 : 0),
          activityByDate: {
            ...prev.activityByDate,
            [today]: (prev.activityByDate[today] || 0) + 1,
          },
          dailyQuests,
        };
        const xpGain = rating >= 3 ? 12 : rating === 2 ? 8 : 4;
        const yenGain = rating >= 3 ? 10 : 4;
        const { next } = applyXpAndAchievements(draft, xpGain, yenGain);
        return next;
      });
    },
    [applyXpAndAchievements]
  );

  const deleteAnkiCard = useCallback((cardId: string) => {
    setState((prev) => ({
      ...prev,
      ankiCards: prev.ankiCards.filter((c) => c.id !== cardId),
    }));
  }, []);

  const addAnkiDeck = useCallback(
    (name: string, description: string, tag: string) => {
      const clean = name.trim();
      if (!clean) return;
      const id = `deck_u_${Date.now()}`;
      setState((prev) => ({
        ...prev,
        ankiDecks: [...prev.ankiDecks, { id, name: clean, description: description.trim() || 'Baralho personalizado', tag: tag.trim().toUpperCase().slice(0, 6) || 'DECK' }],
      }));
      pushToast('ANKI DECK', `Baralho "${clean}" criado!`);
    },
    [pushToast]
  );

  const buyShopItem = useCallback(
    (itemId: string): { ok: boolean; reason?: string } => {
      const item = SHOP_ITEMS.find((i) => i.id === itemId);
      if (!item) return { ok: false, reason: 'Item não encontrado.' };
      if (state.yen < item.price) return { ok: false, reason: 'Yen insuficiente (¥).' };
      if (item.category === 'upgrade' && state.upgrades.includes(item.id)) {
        return { ok: false, reason: 'Upgrade já instalado!' };
      }

      setState((prev) => {
        if (prev.yen < item.price) return prev;
        let draft: PlayerState = { ...prev, yen: prev.yen - item.price };
        if (item.category === 'upgrade') {
          draft.upgrades = [...prev.upgrades, item.id];
        } else {
          draft.inventory = {
            ...prev.inventory,
            [item.id]: (prev.inventory[item.id] || 0) + 1,
          };
        }
        const { next } = applyXpAndAchievements(draft, 15, 0);
        return next;
      });
      audioEngine.playSkill();
      pushToast('AKIBA SHOP', `Comprado: ${item.name}`, item.effect);
      return { ok: true };
    },
    [applyXpAndAchievements, pushToast, state.upgrades, state.yen]
  );

  const consumeItem = useCallback((itemId: string): boolean => {
    let ok = false;
    setState((prev) => {
      const qty = prev.inventory[itemId] || 0;
      if (qty <= 0) return prev;
      ok = true;
      return {
        ...prev,
        inventory: { ...prev.inventory, [itemId]: qty - 1 },
      };
    });
    return ok;
  }, []);

  const claimDailyQuest = useCallback(
    (questId: string) => {
      setState((prev) => {
        const target = prev.dailyQuests.find((q) => q.id === questId);
        if (!target || target.claimed || target.progress < target.target) return prev;
        const dailyQuests = prev.dailyQuests.map((q) => (q.id === questId ? { ...q, claimed: true } : q));
        const { next } = applyXpAndAchievements({ ...prev, dailyQuests }, target.xpReward, target.yenReward);
        return next;
      });
      audioEngine.playVictory();
    },
    [applyXpAndAchievements]
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const exportSaveJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importSaveJson = useCallback(
    (json: string): boolean => {
      try {
        const parsed = JSON.parse(json) as PlayerState;
        if (!parsed || typeof parsed.level !== 'number' || !parsed.settings) return false;
        setState({ ...createInitialState(), ...parsed });
        pushToast('SYSTEM RESTORE', 'Save importado com sucesso!');
        return true;
      } catch {
        return false;
      }
    },
    [pushToast]
  );

  const hardResetSave = useCallback(() => {
    localStorage.removeItem(SAVE_KEY);
    setState(createInitialState());
    pushToast('SYSTEM WIPE', 'Progresso reiniciado.');
  }, [pushToast]);

  const isSectorUnlocked = useCallback(
    (sectorIndex: number): boolean => {
      if (sectorIndex === 0) return true;
      // Unlocked via Placement Test rank!
      const rankUnlockMax: Record<string, number> = {
        ZERO: 0,
        N5: 2, // unlocks sectors 0, 1, 2
        N4: 3, // unlocks up to sector 3
        N3: 4, // unlocks up to sector 4
        N2: 5, // unlocks up to sector 5
        N1: 6, // unlocks all sectors!
      };
      const rank = state.placement?.rank || 'ZERO';
      if (sectorIndex <= (rankUnlockMax[rank] ?? 0)) return true;

      // Or unlocked by beating the previous sector's Boss!
      const prevSector = SECTORS[sectorIndex - 1];
      const prevBoss = prevSector?.stages.find((s) => s.isBoss);
      if (prevBoss && state.defeatedBosses.includes(prevBoss.id)) return true;
      return false;
    },
    [state.defeatedBosses, state.placement]
  );

  return (
    <GameContext.Provider
      value={{
        state,
        toasts,
        dismissToast,
        pushToast,
        setPlayerName,
        applyPlacementResult,
        resetPlacement,
        recordAnswer,
        finishBattle,
        addAnkiCard,
        reviewCard,
        deleteAnkiCard,
        addAnkiDeck,
        buyShopItem,
        consumeItem,
        claimDailyQuest,
        updateSettings,
        exportSaveJson,
        importSaveJson,
        hardResetSave,
        isSectorUnlocked,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
