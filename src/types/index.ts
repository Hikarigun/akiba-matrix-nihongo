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
export type CharacterId = 'mira' | 'ren' | 'tako' | 'nyan' | 'player' | 'boss_mojibake' | 'boss_neko' | 'boss_meido' | 'boss_shogun' | 'boss_mangaka' | 'boss_tengu' | 'boss_architect';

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
  recommendedLevel: number;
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
  masteredIds: string[]; // vocab/kanji/particle/kana ids mastered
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
  activityByDate: Record<string, number>; // YYYY-MM-DD -> count of exercises/reviews
  battleHistory: BattleHistoryEntry[];
  // Anki
  ankiDecks: AnkiDeck[];
  ankiCards: AnkiCard[];
  // Settings
  settings: UserSettings;
}

export type AppRoute =
  | 'campaign'
  | 'battle'
  | 'dojo'
  | 'encyclopedia'
  | 'anki'
  | 'dictionary'
  | 'stats'
  | 'achievements'
  | 'shop'
  | 'settings';
