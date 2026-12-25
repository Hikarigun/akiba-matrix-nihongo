import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import {
  AnkiCard,
  AnkiCardType,
  BattleHistoryEntry,
  ComputedCombatStats,
  DailyQuest,
  DailyStudyGoals,
  PlacementResult,
  PlayerState,
  UserSettings,
} from '../types';
import { ACHIEVEMENTS, getTitleForLevel, SECTORS, SHOP_ITEMS } from '../data/campaign';
import { STUDY_MODULES } from '../data/modules';
import { EQUIPMENT_CATALOG, getSkillUpgradePrice, SKILL_TREE } from '../data/rpgGearAndSkills';
import { SHOP_CARDS } from '../data/cards';
import { getWaifuBondLevel, WAIFU_CATALOG } from '../data/waifus';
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
  return Math.round(100 * Math.pow(level, 1.35));
}

function createDailyQuests(): DailyQuest[] {
  return [
    { id: 'dq_ans', title: 'Acerte 15 questões (Treino ou Batalha)', target: 15, progress: 0, xpReward: 140, yenReward: 240, claimed: false, type: 'answers' },
    { id: 'dq_bat', title: 'Vença 2 combates em Akihabara', target: 2, progress: 0, xpReward: 200, yenReward: 340, claimed: false, type: 'battles' },
    { id: 'dq_anki', title: 'Revise 10 cards no Anki Neural', target: 10, progress: 0, xpReward: 160, yenReward: 280, claimed: false, type: 'anki' },
    { id: 'dq_part', title: 'Acerte 5 exercícios de Partículas', target: 5, progress: 0, xpReward: 130, yenReward: 220, claimed: false, type: 'particles' },
  ];
}

export function computeCombatStats(s: PlayerState): ComputedCombatStats {
  let maxHp = 110 + (s.level - 1) * 9;
  let maxSp = 60 + (s.level - 1) * 4;
  let atk = 22 + (s.level - 1) * 4;
  let def = 2 + Math.floor((s.level - 1) * 1.4);
  let crit = 5 + Math.floor(s.level / 4);
  let xpPct = 0;
  let yenPct = 0;

  // Permanent shop upgrades
  if (s.upgrades.includes('upg_hp')) maxHp += 80;
  if (s.upgrades.includes('upg_sp')) maxSp += 40;
  if (s.upgrades.includes('upg_crit')) {
    atk += 25;
    crit += 10;
  }
  if (s.upgrades.includes('upg_yen')) yenPct += 35;

  // Knowledge Mastery Bonus (each completed Academy module permanently boosts combat power!)
  const modBonus = s.completedModules.length;
  atk += modBonus * 8;
  def += modBonus * 3;
  maxHp += modBonus * 18;

  // Equipped Weapon / Armor / Accessory
  const eqIds = [s.equipped.weapon, s.equipped.armor, s.equipped.accessory].filter(Boolean) as string[];
  for (const id of eqIds) {
    const item = EQUIPMENT_CATALOG.find((x) => x.id === id);
    if (!item) continue;
    atk += item.stats.atk || 0;
    def += item.stats.def || 0;
    maxHp += item.stats.hp || 0;
    maxSp += item.stats.sp || 0;
    crit += item.stats.crit || 0;
    xpPct += item.stats.xpPct || 0;
    yenPct += item.stats.yenPct || 0;
  }

  // Equipped Waifus (Main = 100% passives * Bond mult, Sub = 50% passives * Bond mult)
  const applyWaifu = (wId: string | null, weight: number) => {
    if (!wId) return;
    const w = WAIFU_CATALOG.find((x) => x.id === wId);
    if (!w) return;
    const bond = getWaifuBondLevel(s.waifuBonds[wId] || 0);
    const mult = weight * bond.multiplier;
    atk += Math.round((w.passives.atk || 0) * mult);
    def += Math.round((w.passives.def || 0) * mult);
    maxHp += Math.round((w.passives.hp || 0) * mult);
    maxSp += Math.round((w.passives.sp || 0) * mult);
    crit += Math.round((w.passives.crit || 0) * mult);
    xpPct += Math.round((w.passives.xpPct || 0) * mult);
    yenPct += Math.round((w.passives.yenPct || 0) * mult);
  };
  applyWaifu(s.equipped.waifuMain, 1.0);
  applyWaifu(s.equipped.waifuSub, 0.5);

  return {
    maxHp,
    maxSp,
    atk,
    def,
    crit: Math.min(90, crit),
    xpMult: 1 + xpPct / 100,
    yenMult: 1 + yenPct / 100,
  };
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
    yen: 420,
    maxHp: 110,
    maxSp: 60,
    streakDays: 1,
    lastActiveDate: today,
    completedModules: [],
    studiedLessons: [],
    dailyGoals: {
      preset: 'focused',
      questionsTarget: 20,
      ankiTarget: 15,
      studyItemsTarget: 3,
      goalStreakDays: 0,
    },
    todayProgress: {
      date: today,
      questions: 0,
      anki: 0,
      studyItems: 0,
      goalClaimed: false,
    },
    ownedEquipment: [],
    ownedCards: [],
    equipped: {
      weapon: null,
      armor: null,
      accessory: null,
      waifuMain: null,
      waifuSub: null,
    },
    skillLevels: {
      sk_filter: 1,
      sk_scan: 1,
      sk_overdrive: 1,
      sk_aegis: 0,
      sk_heal: 0,
      sk_break: 0,
    },
    ownedWaifus: [],
    waifuBonds: {},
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
    ankiCards: buildStarterAnkiDeck('N5'),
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
  combatStats: ComputedCombatStats;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (tag: string, title: string, sub?: string) => void;
  setPlayerName: (name: string) => void;
  applyPlacementResult: (result: PlacementResult, playerName?: string) => void;
  // Academy Modules & Daily Study Goals
  markLessonStudied: (lessonId: string) => void;
  completeModuleExam: (moduleId: string, accuracyPct: number) => { passed: boolean; newlyCompleted: string[]; xpEarned: number; yenEarned: number };
  recordStudyPractice: (params: {
    category: string;
    mode: string;
    correct: boolean;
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
  updateDailyGoals: (patch: Partial<DailyStudyGoals>) => void;
  claimDailyGoalBonus: () => void;
  // Equipment, Skills, Cards & Waifus
  buyEquipment: (equipId: string) => { ok: boolean; reason?: string };
  buyCard: (cardId: string) => { ok: boolean; reason?: string };
  equipItem: (equipId: string) => void;
  unequipSlot: (slot: 'weapon' | 'armor' | 'accessory' | 'waifuMain' | 'waifuSub') => void;
  upgradeSkill: (skillId: string) => { ok: boolean; reason?: string };
  buyWaifu: (waifuId: string) => { ok: boolean; reason?: string };
  equipWaifu: (waifuId: string, slot: 'waifuMain' | 'waifuSub') => void;
  // Battle & Anki & Shop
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
  }) => { leveledUp: boolean; newLevel: number; finalXp: number; finalYen: number };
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
      equipped: { ...base.equipped, ...(parsed.equipped || {}) },
      skillLevels: { ...base.skillLevels, ...(parsed.skillLevels || {}) },
      dailyGoals: { ...base.dailyGoals, ...(parsed.dailyGoals || {}) },
      todayProgress: { ...base.todayProgress, ...(parsed.todayProgress || {}) },
      completedModules: parsed.completedModules || [],
      studiedLessons: parsed.studiedLessons || [],
      ownedEquipment: parsed.ownedEquipment || [],
      ownedCards: parsed.ownedCards || [],
      ownedWaifus: parsed.ownedWaifus || [],
      waifuBonds: parsed.waifuBonds || {},
      ankiDecks: parsed.ankiDecks?.length ? parsed.ankiDecks : base.ankiDecks,
      ankiCards: parsed.ankiCards?.length ? parsed.ankiCards : base.ankiCards,
    };

    const today = getTodayKey();
    if (merged.dailyQuestsDate !== today) {
      merged.dailyQuestsDate = today;
      merged.dailyQuests = createDailyQuests();
    }
    if (merged.todayProgress.date !== today) {
      merged.todayProgress = { date: today, questions: 0, anki: 0, studyItems: 0, goalClaimed: false };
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

  const combatStats = useMemo(() => computeCombatStats(state), [state]);

  const lastToastRef = useRef<{ key: string; ts: number }>({ key: '', ts: 0 });
  const pushToast = useCallback((tag: string, title: string, sub?: string) => {
    const key = `${tag}|${title}`;
    const now = Date.now();
    if (lastToastRef.current.key === key && now - lastToastRef.current.ts < 600) return;
    lastToastRef.current = { key, ts: now };
    const id = `t_${now}_${toastCounter.current++}`;
    setToasts((prev) => [...prev.slice(-2), { id, tag, title, sub }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((x) => x.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    audioEngine.configure({
      sfxEnabled: state.settings.sfxEnabled,
      sfxVolume: state.settings.sfxVolume,
      bgmEnabled: state.settings.bgmEnabled,
      ttsEnabled: state.settings.ttsEnabled,
      ttsRate: state.settings.ttsRate,
    });
  }, [state]);

  const addWaifuBond = (draft: PlayerState, bondGain: number): PlayerState => {
    if (bondGain <= 0) return draft;
    const nextBonds = { ...draft.waifuBonds };
    if (draft.equipped.waifuMain) {
      nextBonds[draft.equipped.waifuMain] = (nextBonds[draft.equipped.waifuMain] || 0) + bondGain;
    }
    if (draft.equipped.waifuSub) {
      nextBonds[draft.equipped.waifuSub] = (nextBonds[draft.equipped.waifuSub] || 0) + Math.round(bondGain * 0.6);
    }
    return { ...draft, waifuBonds: nextBonds };
  };

  const applyXpAndAchievements = useCallback(
    (draft: PlayerState, rawXp = 0, rawYen = 0, applyBonusMults = false): { next: PlayerState; leveledUp: boolean; finalXp: number; finalYen: number } => {
      const stats = computeCombatStats(draft);
      const finalXp = applyBonusMults ? Math.round(rawXp * stats.xpMult) : rawXp;
      const finalYen = applyBonusMults ? Math.round(rawYen * stats.yenMult) : rawYen;

      let next = { ...draft };
      let xpPool = next.xp + finalXp;
      let totalXp = next.totalXp + finalXp;
      let yen = next.yen + finalYen;
      let level = next.level;
      let leveledUp = false;

      while (xpPool >= xpNeededForLevel(level) && level < 99) {
        xpPool -= xpNeededForLevel(level);
        level += 1;
        leveledUp = true;
      }

      next = {
        ...next,
        level,
        xp: xpPool,
        totalXp,
        yen,
        title: getTitleForLevel(level).title,
      };
      const updatedStats = computeCombatStats(next);
      next.maxHp = updatedStats.maxHp;
      next.maxSp = updatedStats.maxSp;

      // Achievements check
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

      check('ach_mod_1', next.completedModules.length >= 1);
      check('ach_mod_n5', next.completedModules.includes('mod_05'));
      check('ach_mod_n3', next.completedModules.includes('mod_08'));
      check('ach_mod_n1', next.completedModules.includes('mod_10'));
      check('ach_waifu_1', next.ownedWaifus.length >= 1);
      check('ach_waifu_5', next.ownedWaifus.length >= 5);
      check('ach_waifu_15', next.ownedWaifus.length >= 15);
      check('ach_gear_3', Boolean(next.equipped.weapon && next.equipped.armor && next.equipped.accessory));
      check('ach_daily_goal', next.todayProgress.goalClaimed || next.dailyGoals.goalStreakDays >= 1);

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

      return { next, leveledUp, finalXp, finalYen };
    },
    [pushToast]
  );

  const setPlayerName = useCallback((name: string) => {
    setState((prev) => ({ ...prev, playerName: name.trim().slice(0, 20) || 'KOUHAI_01' }));
  }, []);

  const applyPlacementResult = useCallback((result: PlacementResult, playerName?: string) => {
    setState((prev) => ({
      ...prev,
      playerName: playerName?.trim() ? playerName.trim().slice(0, 20) : prev.playerName,
      placement: result,
    }));
  }, []);

  // === ACADEMY MODULES ===
  const markLessonStudied = useCallback(
    (lessonId: string) => {
      const today = getTodayKey();
      setState((prev) => {
        const already = prev.studiedLessons.includes(lessonId);
        const studiedLessons = already ? prev.studiedLessons : [...prev.studiedLessons, lessonId];
        const tp =
          prev.todayProgress.date === today
            ? { ...prev.todayProgress, studyItems: prev.todayProgress.studyItems + 1 }
            : { date: today, questions: 0, anki: 0, studyItems: 1, goalClaimed: false };
        let draft: PlayerState = {
          ...prev,
          studiedLessons,
          todayProgress: tp,
          activityByDate: { ...prev.activityByDate, [today]: (prev.activityByDate[today] || 0) + 2 },
        };
        draft = addWaifuBond(draft, 12);
        const { next } = applyXpAndAchievements(draft, already ? 15 : 45, already ? 20 : 60, true);
        return next;
      });
      audioEngine.playSkill();
      pushToast('LIÇÃO ESTUDADA', 'Conhecimento absorvido!', 'XP, ¥ e Afinidade da Waifu aumentados.');
    },
    [applyXpAndAchievements, pushToast]
  );

  const completeModuleExam = useCallback(
    (moduleId: string, accuracyPct: number) => {
      const mod = STUDY_MODULES.find((m) => m.id === moduleId);
      if (!mod) return { passed: false, newlyCompleted: [], xpEarned: 0, yenEarned: 0 };
      const passed = accuracyPct >= mod.examPassPct;
      if (!passed) return { passed: false, newlyCompleted: [], xpEarned: 0, yenEarned: 0 };

      // Passing module X concludes X AND all earlier modules (order <= mod.order)!
      const toComplete = STUDY_MODULES.filter((m) => m.order <= mod.order).map((m) => m.id);
      let newlyCompleted: string[] = [];
      let xpEarned = 0;
      let yenEarned = 0;

      setState((prev) => {
        newlyCompleted = toComplete.filter((id) => !prev.completedModules.includes(id));
        const completedModules = Array.from(new Set([...prev.completedModules, ...toComplete]));

        // Sum rewards for newly completed modules (full for current, 60% bonus for skipped earlier ones)
        let rawXp = newlyCompleted.includes(mod.id) ? mod.examXpReward : Math.round(mod.examXpReward * 0.3);
        let rawYen = newlyCompleted.includes(mod.id) ? mod.examYenReward : Math.round(mod.examYenReward * 0.35);
        for (const skippedId of newlyCompleted) {
          if (skippedId === mod.id) continue;
          const sm = STUDY_MODULES.find((x) => x.id === skippedId);
          if (sm) {
            rawXp += Math.round(sm.examXpReward * 0.6);
            rawYen += Math.round(sm.examYenReward * 0.6);
          }
        }

        const today = getTodayKey();
        const tp =
          prev.todayProgress.date === today
            ? { ...prev.todayProgress, studyItems: prev.todayProgress.studyItems + 2 }
            : { date: today, questions: 0, anki: 0, studyItems: 2, goalClaimed: false };

        let draft: PlayerState = {
          ...prev,
          completedModules,
          todayProgress: tp,
          activityByDate: { ...prev.activityByDate, [today]: (prev.activityByDate[today] || 0) + 10 },
        };
        draft = addWaifuBond(draft, 45);
        const applied = applyXpAndAchievements(draft, rawXp, rawYen, true);
        xpEarned = applied.finalXp;
        yenEarned = applied.finalYen;
        return applied.next;
      });

      audioEngine.playVictory();
      pushToast(
        'MÓDULO CONCLUÍDO!',
        `${mod.code} aprovado (${accuracyPct}%)!`,
        newlyCompleted.length > 1
          ? `Concluiu este módulo e ${newlyCompleted.length - 1} anterior(es) automaticamente!`
          : 'Conhecimento permanente aumentado (+ATK/+DEF/+HP)!'
      );
      return { passed: true, newlyCompleted, xpEarned, yenEarned };
    },
    [applyXpAndAchievements, pushToast]
  );

  const recordStudyPractice: GameContextValue['recordStudyPractice'] = useCallback(
    (params) => {
      const today = getTodayKey();
      setState((prev) => {
        const cat = params.category || 'vocab';
        const curCat = prev.categoryStats[cat] || { correct: 0, wrong: 0 };
        const nextCat = {
          correct: curCat.correct + (params.correct ? 1 : 0),
          wrong: curCat.wrong + (params.correct ? 0 : 1),
        };
        let ankiCards = prev.ankiCards;
        if (!params.correct && prev.settings.autoAddMistakesToAnki && params.mistakeAnki) {
          const exists = ankiCards.some((c) => c.front === params.mistakeAnki!.front && c.deckId === 'deck_mistakes');
          if (!exists) {
            ankiCards = [...ankiCards, createAnkiCard({ ...params.mistakeAnki, deckId: 'deck_mistakes' })];
          }
        }
        const tp =
          prev.todayProgress.date === today
            ? { ...prev.todayProgress, questions: prev.todayProgress.questions + 1 }
            : { date: today, questions: 1, anki: 0, studyItems: 0, goalClaimed: false };

        const dailyQuests = prev.dailyQuests.map((q) => {
          if (q.claimed) return q;
          if (q.type === 'answers' && params.correct) return { ...q, progress: Math.min(q.target, q.progress + 1) };
          if (q.type === 'particles' && params.correct && cat === 'particle') {
            return { ...q, progress: Math.min(q.target, q.progress + 1) };
          }
          return q;
        });

        let draft: PlayerState = {
          ...prev,
          totalCorrect: prev.totalCorrect + (params.correct ? 1 : 0),
          totalWrong: prev.totalWrong + (params.correct ? 0 : 1),
          listeningCorrect: prev.listeningCorrect + (params.correct && params.mode === 'listening' ? 1 : 0),
          typingCorrect: prev.typingCorrect + (params.correct && params.mode === 'typing' ? 1 : 0),
          categoryStats: { ...prev.categoryStats, [cat]: nextCat },
          activityByDate: { ...prev.activityByDate, [today]: (prev.activityByDate[today] || 0) + 1 },
          todayProgress: tp,
          ankiCards,
          dailyQuests,
        };
        draft = addWaifuBond(draft, params.correct ? 5 : 2);
        const { next } = applyXpAndAchievements(draft, params.correct ? 14 : 4, params.correct ? 18 : 4, true);
        return next;
      });
    },
    [applyXpAndAchievements]
  );

  // === DAILY STUDY GOALS ===
  const updateDailyGoals = useCallback((patch: Partial<DailyStudyGoals>) => {
    setState((prev) => ({
      ...prev,
      dailyGoals: { ...prev.dailyGoals, ...patch },
    }));
    pushToast('META DIÁRIA', 'Metas de estudo atualizadas!');
  }, [pushToast]);

  const claimDailyGoalBonus = useCallback(() => {
    const today = getTodayKey();
    setState((prev) => {
      const tp = prev.todayProgress.date === today ? prev.todayProgress : { date: today, questions: 0, anki: 0, studyItems: 0, goalClaimed: false };
      if (tp.goalClaimed) return prev;
      const done =
        tp.questions >= prev.dailyGoals.questionsTarget &&
        tp.anki >= prev.dailyGoals.ankiTarget &&
        tp.studyItems >= prev.dailyGoals.studyItemsTarget;
      if (!done) return prev;

      let draft: PlayerState = {
        ...prev,
        todayProgress: { ...tp, goalClaimed: true },
        dailyGoals: { ...prev.dailyGoals, goalStreakDays: prev.dailyGoals.goalStreakDays + 1 },
      };
      draft = addWaifuBond(draft, 50);
      const { next } = applyXpAndAchievements(draft, 300, 500, true);
      return next;
    });
    audioEngine.playVictory();
    pushToast('META DIÁRIA CONCLUÍDA!', '+300 XP • +¥500 (+bônus)', 'Streak de metas diárias aumentado!');
  }, [applyXpAndAchievements, pushToast]);

  // === EQUIPMENT, SKILLS & WAIFUS ===
  const buyEquipment = useCallback(
    (equipId: string): { ok: boolean; reason?: string } => {
      const item = EQUIPMENT_CATALOG.find((e) => e.id === equipId);
      if (!item) return { ok: false, reason: 'Equipamento inválido.' };
      if (state.ownedEquipment.includes(equipId)) return { ok: false, reason: 'Você já possui este equipamento.' };
      if (state.level < item.requiredLevel) {
        return { ok: false, reason: `Requer Nível ${item.requiredLevel} (farme conhecimento na Academia!).` };
      }
      if (state.yen < item.price) return { ok: false, reason: 'Yen (¥) insuficiente.' };

      setState((prev) => {
        if (prev.yen < item.price || prev.ownedEquipment.includes(equipId)) return prev;
        const draft: PlayerState = {
          ...prev,
          yen: prev.yen - item.price,
          ownedEquipment: [...prev.ownedEquipment, equipId],
          // Auto-equip if slot is empty!
          equipped: {
            ...prev.equipped,
            [item.slot]: prev.equipped[item.slot] || equipId,
          },
        };
        const { next } = applyXpAndAchievements(draft, 25, 0, false);
        return next;
      });
      audioEngine.playSkill();
      pushToast('ARSENAL AKIBA', `Equipamento adquirido: ${item.name}`);
      return { ok: true };
    },
    [applyXpAndAchievements, pushToast, state.level, state.ownedEquipment, state.yen]
  );

  const buyCard = useCallback(
    (cardId: string): { ok: boolean; reason?: string } => {
      const card = SHOP_CARDS.find((c) => c.id === cardId);
      if (!card || !card.price) return { ok: false, reason: 'Carta não encontrada.' };
      const ownedCount = (state.ownedCards || []).filter((id) => id === cardId).length;
      if (ownedCount >= 2) return { ok: false, reason: 'Máximo de 2 cópias desta carta no Deck!' };
      if (state.yen < card.price) return { ok: false, reason: `Yen insuficiente (precisa ¥${card.price}).` };

      setState((prev) => {
        if (prev.yen < card.price!) return prev;
        const draft: PlayerState = {
          ...prev,
          yen: prev.yen - card.price!,
          ownedCards: [...(prev.ownedCards || []), cardId],
        };
        const { next } = applyXpAndAchievements(draft, 20, 0, false);
        return next;
      });
      audioEngine.playSkill();
      pushToast('DECK BUILDER', `Carta adicionada: ${card.name}`, 'Já disponível no seu Baralho de Combate!');
      return { ok: true };
    },
    [applyXpAndAchievements, pushToast, state.ownedCards, state.yen]
  );

  const equipItem = useCallback(
    (equipId: string) => {
      const item = EQUIPMENT_CATALOG.find((e) => e.id === equipId);
      if (!item) return;
      setState((prev) => {
        if (!prev.ownedEquipment.includes(equipId)) return prev;
        const draft: PlayerState = {
          ...prev,
          equipped: { ...prev.equipped, [item.slot]: equipId },
        };
        const { next } = applyXpAndAchievements(draft, 0, 0, false);
        return next;
      });
      audioEngine.playClick();
    },
    [applyXpAndAchievements]
  );

  const unequipSlot = useCallback((slot: 'weapon' | 'armor' | 'accessory' | 'waifuMain' | 'waifuSub') => {
    setState((prev) => ({
      ...prev,
      equipped: { ...prev.equipped, [slot]: null },
    }));
    audioEngine.playClick();
  }, []);

  const upgradeSkill = useCallback(
    (skillId: string): { ok: boolean; reason?: string } => {
      const sk = SKILL_TREE.find((s) => s.id === skillId);
      if (!sk) return { ok: false, reason: 'Habilidade inválida.' };
      const curLv = state.skillLevels[skillId] || 0;
      if (curLv >= sk.maxLevel) return { ok: false, reason: 'Habilidade já está no Nível Máximo!' };
      const cost = getSkillUpgradePrice(sk, curLv);
      if (state.yen < cost) return { ok: false, reason: `Yen insuficiente (precisa ¥${cost}).` };

      setState((prev) => {
        const cur = prev.skillLevels[skillId] || 0;
        const price = getSkillUpgradePrice(sk, cur);
        if (cur >= sk.maxLevel || prev.yen < price) return prev;
        return {
          ...prev,
          yen: prev.yen - price,
          skillLevels: { ...prev.skillLevels, [skillId]: cur + 1 },
        };
      });
      audioEngine.playLevelUp();
      pushToast('SKILL UPGRADE', `${sk.name} → Nv.${curLv + 1}!`);
      return { ok: true };
    },
    [pushToast, state.skillLevels, state.yen]
  );

  const buyWaifu = useCallback(
    (waifuId: string): { ok: boolean; reason?: string } => {
      const w = WAIFU_CATALOG.find((x) => x.id === waifuId);
      if (!w) return { ok: false, reason: 'Waifu não encontrada.' };
      if (state.ownedWaifus.includes(waifuId)) return { ok: false, reason: 'Já está na sua coleção!' };
      if (state.yen < w.price) return { ok: false, reason: `Yen insuficiente (precisa ¥${w.price.toLocaleString()}).` };

      setState((prev) => {
        if (prev.yen < w.price || prev.ownedWaifus.includes(waifuId)) return prev;
        const autoMain = prev.equipped.waifuMain || waifuId;
        const autoSub = prev.equipped.waifuMain && !prev.equipped.waifuSub ? waifuId : prev.equipped.waifuSub;
        const draft: PlayerState = {
          ...prev,
          yen: prev.yen - w.price,
          ownedWaifus: [...prev.ownedWaifus, waifuId],
          waifuBonds: { ...prev.waifuBonds, [waifuId]: 0 },
          equipped: { ...prev.equipped, waifuMain: autoMain, waifuSub: autoSub },
        };
        const { next } = applyXpAndAchievements(draft, 60, 0, false);
        return next;
      });
      audioEngine.playVictory();
      audioEngine.speakJapanese(w.quoteJa);
      pushToast(`WAIFU [${w.rarity}] RECRUTADA!`, `${w.name} (${w.anime})`, `Ultimate: ${w.ultimateName}`);
      return { ok: true };
    },
    [applyXpAndAchievements, pushToast, state.ownedWaifus, state.yen]
  );

  const equipWaifu = useCallback((waifuId: string, slot: 'waifuMain' | 'waifuSub') => {
    setState((prev) => {
      if (!prev.ownedWaifus.includes(waifuId)) return prev;
      const otherSlot = slot === 'waifuMain' ? 'waifuSub' : 'waifuMain';
      const nextEq = { ...prev.equipped };
      if (nextEq[otherSlot] === waifuId) {
        nextEq[otherSlot] = nextEq[slot];
      }
      nextEq[slot] = waifuId;
      return { ...prev, equipped: nextEq };
    });
    const w = WAIFU_CATALOG.find((x) => x.id === waifuId);
    if (w) {
      audioEngine.playSkill();
      audioEngine.speakJapanese(w.quoteJa);
    }
  }, []);

  // === BATTLE & ANKI & SHOP ===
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

      let ankiCards = prev.ankiCards;
      if (!params.correct && prev.settings.autoAddMistakesToAnki && params.mistakeAnki) {
        const exists = ankiCards.some((c) => c.front === params.mistakeAnki!.front && c.deckId === 'deck_mistakes');
        if (!exists) {
          ankiCards = [...ankiCards, createAnkiCard({ ...params.mistakeAnki, deckId: 'deck_mistakes' })];
        }
      }

      const dailyQuests = prev.dailyQuests.map((q) => {
        if (q.claimed) return q;
        if (q.type === 'answers' && params.correct) return { ...q, progress: Math.min(q.target, q.progress + 1) };
        if (q.type === 'particles' && params.correct && cat === 'particle') {
          return { ...q, progress: Math.min(q.target, q.progress + 1) };
        }
        return q;
      });

      const tp =
        prev.todayProgress.date === today
          ? { ...prev.todayProgress, questions: prev.todayProgress.questions + 1 }
          : { date: today, questions: 1, anki: 0, studyItems: 0, goalClaimed: false };

      return {
        ...prev,
        totalCorrect: prev.totalCorrect + (params.correct ? 1 : 0),
        totalWrong: prev.totalWrong + (params.correct ? 0 : 1),
        bestCombo: Math.max(prev.bestCombo, params.combo),
        listeningCorrect: prev.listeningCorrect + (params.correct && params.mode === 'listening' ? 1 : 0),
        typingCorrect: prev.typingCorrect + (params.correct && params.mode === 'typing' ? 1 : 0),
        categoryStats: { ...prev.categoryStats, [cat]: nextCat },
        activityByDate: { ...prev.activityByDate, [today]: (prev.activityByDate[today] || 0) + 1 },
        todayProgress: tp,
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
      let result = { leveledUp: false, newLevel: state.level, finalXp: params.xpEarned, finalYen: params.yenEarned };
      setState((prev) => {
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

        const statsNow = computeCombatStats(prev);
        const estXp = Math.round(params.xpEarned * statsNow.xpMult);
        const estYen = Math.round(params.yenEarned * statsNow.yenMult);

        const entry: BattleHistoryEntry = {
          id: `bh_${Date.now()}`,
          date: Date.now(),
          stageTitle: params.stageTitle,
          won: params.won,
          accuracy: params.accuracy,
          maxCombo: params.maxCombo,
          xpEarned: estXp,
          yenEarned: estYen,
          questionsAnswered: params.questionsAnswered,
        };

        const dailyQuests = prev.dailyQuests.map((q) => {
          if (q.claimed) return q;
          if (q.type === 'battles' && params.won) return { ...q, progress: Math.min(q.target, q.progress + 1) };
          return q;
        });

        let draft: PlayerState = {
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
        draft = addWaifuBond(draft, params.won ? (params.isBoss ? 60 : 28) : 10);

        const applied = applyXpAndAchievements(draft, params.xpEarned, params.yenEarned, true);
        result = {
          leveledUp: applied.leveledUp,
          newLevel: applied.next.level,
          finalXp: applied.finalXp,
          finalYen: applied.finalYen,
        };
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
        const { next } = applyXpAndAchievements(draft, 5, 5, false);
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
        const tp =
          prev.todayProgress.date === today
            ? { ...prev.todayProgress, anki: prev.todayProgress.anki + 1 }
            : { date: today, questions: 0, anki: 1, studyItems: 0, goalClaimed: false };

        let draft: PlayerState = {
          ...prev,
          ankiCards,
          ankiReviewsTotal: prev.ankiReviewsTotal + 1,
          ankiCorrectTotal: prev.ankiCorrectTotal + (rating >= 2 ? 1 : 0),
          activityByDate: { ...prev.activityByDate, [today]: (prev.activityByDate[today] || 0) + 1 },
          todayProgress: tp,
          dailyQuests,
        };
        draft = addWaifuBond(draft, 4);
        const xpGain = rating >= 3 ? 16 : rating === 2 ? 10 : 5;
        const yenGain = rating >= 3 ? 16 : 6;
        const { next } = applyXpAndAchievements(draft, xpGain, yenGain, true);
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
        const draft: PlayerState = { ...prev, yen: prev.yen - item.price };
        if (item.category === 'upgrade') {
          draft.upgrades = [...prev.upgrades, item.id];
        } else {
          draft.inventory = { ...prev.inventory, [item.id]: (prev.inventory[item.id] || 0) + 1 };
        }
        const { next } = applyXpAndAchievements(draft, 15, 0, false);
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
      return { ...prev, inventory: { ...prev.inventory, [itemId]: qty - 1 } };
    });
    return ok;
  }, []);

  const claimDailyQuest = useCallback(
    (questId: string) => {
      setState((prev) => {
        const target = prev.dailyQuests.find((q) => q.id === questId);
        if (!target || target.claimed || target.progress < target.target) return prev;
        const dailyQuests = prev.dailyQuests.map((q) => (q.id === questId ? { ...q, claimed: true } : q));
        const { next } = applyXpAndAchievements({ ...prev, dailyQuests }, target.xpReward, target.yenReward, true);
        return next;
      });
      audioEngine.playVictory();
    },
    [applyXpAndAchievements]
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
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
      // Unlocked via Academy Module Exams!
      let maxByModules = 0;
      for (const mId of state.completedModules) {
        const m = STUDY_MODULES.find((x) => x.id === mId);
        if (m && m.unlocksSectorUpTo > maxByModules) maxByModules = m.unlocksSectorUpTo;
      }
      if (sectorIndex <= maxByModules) return true;

      // Or unlocked by beating the previous sector's Boss!
      const prevSector = SECTORS[sectorIndex - 1];
      const prevBoss = prevSector?.stages.find((s) => s.isBoss);
      if (prevBoss && state.defeatedBosses.includes(prevBoss.id)) return true;
      return false;
    },
    [state.completedModules, state.defeatedBosses]
  );

  return (
    <GameContext.Provider
      value={{
        state,
        combatStats,
        toasts,
        dismissToast,
        pushToast,
        setPlayerName,
        applyPlacementResult,
        markLessonStudied,
        completeModuleExam,
        recordStudyPractice,
        updateDailyGoals,
        claimDailyGoalBonus,
        buyEquipment,
        buyCard,
        equipItem,
        unequipSlot,
        upgradeSkill,
        buyWaifu,
        equipWaifu,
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
