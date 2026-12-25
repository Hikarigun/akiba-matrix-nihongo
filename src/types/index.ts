export type JlptLevel = 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
export type PlayerRankLevel = 'ZERO' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';

export interface ExampleSentence {
  ja: string;
  f: string; // furigana format: {漢字|かんじ}
  en: string;
  pt?: string;
}

export interface VocabItem {
  id: string;
  w: string; // kanji or kana word
  r: string; // reading (kana)
  rm: string; // romaji
  pt: string[];
  en: string[];
  lv: JlptLevel | '';
  pos: string[];
  ex?: ExampleSentence[];
  core?: boolean;
}

export interface KanjiItem {
  c: string; // literal character
  lv?: JlptLevel;
  s: number; // strokes
  g: number | null; // school grade
  f: number | null; // newspaper frequency
  r?: string; // primary radical
  rn?: number; // radical number
  on: string[];
  kun: string[];
  pt: string[];
  en: string[];
  rad: string[]; // kradfile components
  w?: string[]; // sample words
}

export interface GrammarItem {
  id: string;
  p: string; // pattern
  rm: string;
  lv: JlptLevel;
  m: string; // meaning
  fm: string; // formation
  notes: string;
  tags: string[];
  ex: ExampleSentence[];
}

export interface SentenceItem {
  id: string;
  ja: string;
  f: string;
  en: string;
  pt?: string;
  lv: JlptLevel | 'OTAKU';
  kw: string;
  category?: string;
}

export type ParticleCategory =
  | 'caso'
  | 'topico'
  | 'conjuncao'
  | 'final'
  | 'limite'
  | 'composta';

export interface ParticleExample {
  ja: string;
  f: string;
  rm: string;
  pt: string;
  clozeBefore: string;
  clozeAfter: string;
  answer: string;
  distractors?: string[];
}

export interface ParticleItem {
  id: string;
  particle: string;
  reading: string;
  romaji: string;
  level: JlptLevel;
  category: ParticleCategory;
  namePt: string;
  shortMeaning: string;
  explanation: string;
  structure: string;
  pitfall?: string;
  examples: ParticleExample[];
}

export interface KanaItem {
  char: string;
  romaji: string;
  type: 'hiragana' | 'katakana';
  group: 'basic' | 'dakuten' | 'yoon' | 'extended';
  row: string;
  mnemonic: string;
  sampleWord: string;
  sampleReading: string;
  samplePt: string;
}

export interface DataManifest {
  generatedAt: string;
  counts: {
    vocabJlpt: number;
    vocabByLevel: Record<JlptLevel, number>;
    vocabPtMatched: number;
    kanjiJlpt: number;
    kanjiExtra: number;
    kanjiTotal: number;
    grammarTotal: number;
    sentencesTotal: number;
    dictionaryTotal: number;
    dictionaryPtMatched: number;
  };
}

// === STRUCTURED ACADEMY MODULES ===
export interface LessonSection {
  id: string;
  title: string;
  jpTitle: string;
  examFrequencyTag?: string; // e.g., "★ CAI EM 100% DAS PROVAS N5"
  summary: string;
  keyPoints: string[];
  examples: { ja: string; f: string; rm: string; pt: string }[];
  tip?: string;
}

export interface StudyModule {
  id: string;
  order: number;
  code: string;
  title: string;
  jpTitle: string;
  targetJlpt: 'KANA' | JlptLevel;
  textbookRef: string; // e.g., "Genki I Cap. 1–2 / Minna Lições 1–3"
  description: string;
  unlocksSectorUpTo: number; // Campaign sector index unlocked upon passing exam
  lessons: LessonSection[];
  kanaFilter?: 'hiragana' | 'katakana' | 'all';
  vocabLevel?: JlptLevel;
  vocabSlice?: [number, number]; // slice of priority-sorted vocab to highlight in module
  kanjiLevel?: JlptLevel;
  kanjiSlice?: [number, number];
  particleIds?: string[];
  practiceFocus: ('kana' | 'particle' | 'vocab' | 'kanji' | 'grammar' | 'sentence' | 'listening')[];
  practiceJlpt: JlptLevel[];
  practiceModes: ExerciseMode[];
  examQuestionCount: number;
  examPassPct: number;
  examXpReward: number;
  examYenReward: number;
}

// === TACTICAL CARD GAME SYSTEM ===
export type CardType = 'attack' | 'defense' | 'skill' | 'heal' | 'waifu';
export type CardRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

export interface CombatCardDef {
  id: string;
  name: string;
  jpName: string;
  type: CardType;
  rarity: CardRarity;
  cost: number; // Energy cost (0-3)
  symbol: string; // Matrix Kanji icon on card
  source: 'starter' | 'shop' | 'equipment' | 'skill' | 'waifu';
  sourceLabel?: string;
  price?: number; // only for shop cards
  description: string;
  preferredMode?: ExerciseMode; // e.g., typing for heavy hit, particle_cloze for shield, etc.
  // Card mechanical effects
  atkMult?: number; // multiplier on combatStats.atk
  flatDmg?: number;
  hits?: number; // multi-hit attacks (e.g., 3 hits)
  pierceBlock?: boolean; // ignores enemy Block
  blockGain?: number; // base block (also scales with DEF)
  defScale?: number; // multiplier on combatStats.def added to block
  healPct?: number; // % of maxHp
  drawCards?: number;
  energyGain?: number;
  vulnerableTurns?: number; // enemy takes +50% dmg
  weakTurns?: number; // enemy deals -35% dmg
  thornsGain?: number; // counter damage when hit
  lifestealPct?: number; // heals % of dmg dealt
  comboScale?: number; // extra mult per card played this turn
  selfDmg?: number; // sacrifice HP for energy/draw
  keepBlock?: boolean; // retains block next turn
  waifuId?: string;
}

export interface CardInstance extends CombatCardDef {
  uid: string;
}

export type EnemyIntentType = 'attack' | 'heavy_attack' | 'defend_buff' | 'debuff_attack' | 'ultimate';

export interface EnemyIntent {
  type: EnemyIntentType;
  label: string;
  damage: number;
  block: number;
  atkBuff?: number;
  desc: string;
}

// === RPG EQUIPMENT, SKILLS & WAIFUS ===
export type EquipSlot = 'weapon' | 'armor' | 'accessory';

export interface EquipmentStats {
  atk?: number;
  def?: number;
  hp?: number;
  sp?: number;
  crit?: number; // percentage e.g., 10 = +10%
  xpPct?: number; // e.g., 15 = +15% XP
  yenPct?: number; // e.g., 20 = +20% Yen
}

export interface EquipmentItem {
  id: string;
  slot: EquipSlot;
  name: string;
  jpName: string;
  tier: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
  price: number;
  requiredLevel: number;
  description: string;
  stats: EquipmentStats;
}

export interface SkillDef {
  id: string;
  code: string;
  name: string;
  jpName: string;
  maxLevel: number;
  baseSpCost: number;
  unlockPrice: number;
  upgradeBasePrice: number;
  description: string;
  levelScaling: string[]; // description per level 1..maxLevel
  type: 'offense' | 'defense' | 'utility' | 'heal';
}

export type WaifuRarity = 'R' | 'SR' | 'SSR' | 'UR';
export type WaifuUltType = 'explosion' | 'heal_strike' | 'aegis_time' | 'armor_pierce' | 'overdrive' | 'drain_crit';

export interface WaifuDef {
  id: string;
  name: string;
  jpName: string;
  anime: string;
  rarity: WaifuRarity;
  price: number;
  archetype: string;
  symbol: string; // iconic kanji/emblem displayed in CRT frame
  hairStyle: 'long' | 'short' | 'twintails' | 'ponytail' | 'bob' | 'hat' | 'horns' | 'maid';
  quoteJa: string;
  quotePt: string;
  passives: EquipmentStats;
  ultimateName: string;
  ultimateJp: string;
  ultimateSpCost: number;
  ultimateType: WaifuUltType;
  ultimateDesc: string;
}

// === DAILY STUDY GOALS ===
export type StudyGoalPreset = 'casual' | 'focused' | 'jlpt_hardcore' | 'custom';

export interface DailyStudyGoals {
  preset: StudyGoalPreset;
  questionsTarget: number;
  ankiTarget: number;
  studyItemsTarget: number;
  goalStreakDays: number;
}

export interface TodayStudyProgress {
  date: string; // YYYY-MM-DD
  questions: number;
  anki: number;
  studyItems: number;
  goalClaimed: boolean;
}

// === ANKI SRS (SM-2) ===
export type AnkiCardType = 'vocab' | 'kanji' | 'particle' | 'grammar' | 'sentence' | 'kana' | 'custom';

export interface AnkiCard {
  id: string;
  deckId: string;
  type: AnkiCardType;
  front: string; // Japanese main display
  frontSub?: string; // furigana or prompt hint
  reading?: string;
  romaji?: string;
  back: string; // Portuguese/English translation
  extra?: string; // example or explanation
  audioText?: string; // text to speak with ja-JP TTS
  level?: string;
  // SM-2 state
  repetitions: number;
  interval: number; // days
  easeFactor: number;
  dueDate: number; // timestamp ms
  lapses: number;
  createdAt: number;
  lastReviewedAt?: number;
}

export interface AnkiDeck {
  id: string;
  name: string;
  description: string;
  tag: string;
  builtin?: boolean;
}

// === GAMEPLAY & RPG ===
export type CharacterId =
  | 'mira'
  | 'ren'
  | 'tako'
  | 'nyan'
  | 'player'
  | 'boss_mojibake'
  | 'boss_neko'
  | 'boss_meido'
  | 'boss_shogun'
  | 'boss_mangaka'
  | 'boss_tengu'
  | 'boss_architect';

export interface DialogueLine {
  speaker: CharacterId;
  speakerName: string;
  jpQuote?: string;
  jpTranslation?: string;
  text: string;
  mood?: 'normal' | 'excited' | 'tsundere' | 'serious' | 'glitch';
}

export type ExerciseMode =
  | 'choice_meaning'
  | 'choice_reading'
  | 'particle_cloze'
  | 'listening'
  | 'typing'
  | 'sentence_order'
  | 'kanji_decode';

export interface BattleQuestion {
  id: string;
  mode: ExerciseMode;
  category: 'kana' | 'particle' | 'vocab' | 'kanji' | 'grammar' | 'sentence' | 'listening';
  level: string;
  promptLabel: string;
  promptMain: string; // e.g., kanji, sentence with [ ___ ], word
  promptFurigana?: string;
  promptSub?: string; // English/PT prompt or hint
  audioText?: string; // spoken in ja-JP
  options?: string[];
  correctAnswer: string;
  acceptedAnswers?: string[]; // for typing mode (romaji / kana / kanji)
  sentenceBlocks?: string[]; // shuffled tokens for sentence_order
  correctBlocks?: string[]; // ordered tokens
  explanation: string;
  ankiPayload?: {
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
}

export interface StageConfig {
  id: string;
  sectorId: string;
  index: number;
  code: string;
  title: string;
  jpTitle: string;
  description: string;
  isBoss: boolean;
  enemyName: string;
  enemyJpName: string;
  enemySprite: CharacterId;
  enemyHp: number;
  enemyAtk?: number; // Hardcore enemy base damage!
  enemyDef?: number; // Hardcore enemy armor!
  bossUltimateEvery?: number; // Boss charges lethal strike every N turns
  recommendedLevel: number;
  recommendedAtk?: number;
  xpReward: number;
  yenReward: number;
  dropRelic?: { id: string; name: string; desc: string };
  contentFocus: ('kana' | 'particle' | 'vocab' | 'kanji' | 'grammar' | 'sentence' | 'listening')[];
  jlptPool: JlptLevel[];
  modes: ExerciseMode[];
  introDialogue?: DialogueLine[];
  bossMidDialogue?: DialogueLine[];
  outroDialogue?: DialogueLine[];
}

export interface SectorConfig {
  id: string;
  code: string;
  name: string;
  jpName: string;
  location: string;
  targetRank: PlayerRankLevel;
  description: string;
  guide: CharacterId;
  stages: StageConfig[];
}

export interface ShopItem {
  id: string;
  name: string;
  jpName: string;
  description: string;
  price: number;
  category: 'consumable' | 'upgrade' | 'cosmetic';
  effect: string;
  maxOwned?: number;
}

export interface AchievementDef {
  id: string;
  code: string;
  title: string;
  jpTitle: string;
  description: string;
  xpReward: number;
  yenReward: number;
  category: 'combat' | 'study' | 'anki' | 'collection' | 'otaku';
}

export interface DailyQuest {
  id: string;
  title: string;
  target: number;
  progress: number;
  xpReward: number;
  yenReward: number;
  claimed: boolean;
  type: 'answers' | 'battles' | 'anki' | 'particles' | 'listening';
}

export interface PlacementResult {
  completedAt: number;
  rank: PlayerRankLevel;
  score: number;
  maxScore: number;
  breakdown: {
    kana: number;
    particles: number;
    n5: number;
    n4: number;
    n3: number;
    n2n1: number;
  };
}

export interface UserSettings {
  showFurigana: boolean;
  showRomaji: boolean;
  sfxEnabled: boolean;
  sfxVolume: number;
  bgmEnabled: boolean;
  ttsEnabled: boolean;
  ttsRate: number;
  matrixRain: boolean;
  scanlines: boolean;
  autoAddMistakesToAnki: boolean;
  meaningLang: 'pt_first' | 'en_first' | 'both';
}

export interface CategoryStat {
  correct: number;
  wrong: number;
}

export interface BattleHistoryEntry {
  id: string;
  date: number;
  stageTitle: string;
  won: boolean;
  accuracy: number;
  maxCombo: number;
  xpEarned: number;
  yenEarned: number;
  questionsAnswered: number;
}

export interface ComputedCombatStats {
  maxHp: number;
  maxSp: number;
  atk: number;
  def: number;
  crit: number;
  xpMult: number;
  yenMult: number;
}

export interface PlayerState {
  playerName: string;
  title: string;
  createdAt: number;
  placement: PlacementResult | null;
  level: number;
  xp: number;
  totalXp: number;
  yen: number;
  maxHp: number;
  maxSp: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  // Academy Modules & Daily Study Goals
  completedModules: string[];
  studiedLessons: string[];
  dailyGoals: DailyStudyGoals;
  todayProgress: TodayStudyProgress;
  // RPG Equipment, Skills, Cards & Waifus
  ownedEquipment: string[];
  ownedCards: string[];
  equipped: {
    weapon: string | null;
    armor: string | null;
    accessory: string | null;
    waifuMain: string | null;
    waifuSub: string | null;
  };
  skillLevels: Record<string, number>;
  ownedWaifus: string[];
  waifuBonds: Record<string, number>; // XP/bond points per waifu
  // Campaign & Inventory
  clearedStages: string[];
  defeatedBosses: string[];
  relics: string[];
  inventory: Record<string, number>;
  upgrades: string[];
  equippedThemeEffect: string;
  unlockedAchievements: string[];
  dailyQuestsDate: string;
  dailyQuests: DailyQuest[];
  // Learning & stats
  masteredIds: string[];
  seenKanji: string[];
  seenVocab: string[];
  seenParticles: string[];
  totalCorrect: number;
  totalWrong: number;
  bestCombo: number;
  battlesWon: number;
  battlesPlayed: number;
  noHitBossWins: number;
  ankiReviewsTotal: number;
  ankiCorrectTotal: number;
  listeningCorrect: number;
  typingCorrect: number;
  categoryStats: Record<string, CategoryStat>;
  activityByDate: Record<string, number>;
  battleHistory: BattleHistoryEntry[];
  // Anki
  ankiDecks: AnkiDeck[];
  ankiCards: AnkiCard[];
  // Settings
  settings: UserSettings;
}

export type AppRoute =
  | 'academy'
  | 'campaign'
  | 'battle'
  | 'dojo'
  | 'loadout'
  | 'waifus'
  | 'encyclopedia'
  | 'anki'
  | 'dictionary'
  | 'stats'
  | 'achievements'
  | 'shop'
  | 'settings';
