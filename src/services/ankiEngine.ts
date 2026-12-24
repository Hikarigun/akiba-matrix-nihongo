import { AnkiCard, AnkiCardType, AnkiDeck, PlayerRankLevel } from '../types';
import { ALL_PARTICLES } from '../data/particles';
import { OTAKU_PHRASES } from '../data/otakuPhrases';

export type ReviewRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_MS = 60 * 1000;

export const DEFAULT_DECKS: AnkiDeck[] = [
  { id: 'deck_mistakes', name: 'Erros de Batalha (Auto)', description: 'Cards capturados automaticamente quando você erra em combate.', tag: 'AUTO', builtin: true },
  { id: 'deck_particles', name: 'Partículas Japonesas', description: 'Todas as partículas essenciais, intermediárias e compostas.', tag: '助詞', builtin: true },
  { id: 'deck_vocab', name: 'Vocabulário & Dicionário', description: 'Palavras salvas da Enciclopédia, Dicionário e Batalhas.', tag: '語彙', builtin: true },
  { id: 'deck_kanji', name: 'Kanjis & Leituras', description: 'Kanjis individuais com On/Kun, radicais e significados.', tag: '漢字', builtin: true },
  { id: 'deck_phrases', name: 'Frases & Otaku Core', description: 'Frases reais de anime, Akihabara e cotidiano japonês.', tag: '例文', builtin: true },
  { id: 'deck_custom', name: 'Meus Cards Personalizados', description: 'Cards criados manualmente por você.', tag: 'USER', builtin: true },
];

export function createAnkiCard(params: {
  id?: string;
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
}): AnkiCard {
  const now = Date.now();
  const autoDeck =
    params.deckId ||
    (params.type === 'particle'
      ? 'deck_particles'
      : params.type === 'kanji'
      ? 'deck_kanji'
      : params.type === 'sentence'
      ? 'deck_phrases'
      : params.type === 'custom'
      ? 'deck_custom'
      : 'deck_vocab');

  return {
    id: params.id || `card_${params.type}_${params.front}_${now}_${Math.random().toString(36).slice(2, 6)}`,
    deckId: autoDeck,
    type: params.type,
    front: params.front,
    frontSub: params.frontSub,
    reading: params.reading,
    romaji: params.romaji,
    back: params.back,
    extra: params.extra,
    audioText: params.audioText || params.front,
    level: params.level,
    repetitions: 0,
    interval: 0,
    easeFactor: 2.5,
    dueDate: now,
    lapses: 0,
    createdAt: now,
  };
}

/**
 * SuperMemo-2 (SM-2) style Anki scheduler
 */
export function reviewAnkiCard(card: AnkiCard, rating: ReviewRating, now = Date.now()): AnkiCard {
  let { repetitions, interval, easeFactor, lapses } = card;

  if (rating === 1) {
    // Again -> relearn in 1 minute
    repetitions = 0;
    interval = 0;
    lapses += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    return {
      ...card,
      repetitions,
      interval,
      easeFactor: Number(easeFactor.toFixed(2)),
      lapses,
      dueDate: now + 1 * MIN_MS,
      lastReviewedAt: now,
    };
  }

  if (rating === 2) {
    // Hard
    if (repetitions === 0) {
      interval = 0.5; // 12 hours
      repetitions = 1;
    } else {
      interval = Math.max(1, Math.round(interval * 1.2));
      repetitions += 1;
    }
    easeFactor = Math.max(1.3, easeFactor - 0.15);
  } else if (rating === 3) {
    // Good
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 4;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  } else {
    // Easy (4)
    if (repetitions === 0) {
      interval = 4;
    } else if (repetitions === 1) {
      interval = 7;
    } else {
      interval = Math.round(interval * easeFactor * 1.3);
    }
    repetitions += 1;
    easeFactor = Math.min(3.2, easeFactor + 0.15);
  }

  return {
    ...card,
    repetitions,
    interval,
    easeFactor: Number(easeFactor.toFixed(2)),
    lapses,
    dueDate: now + interval * DAY_MS,
    lastReviewedAt: now,
  };
}

export function previewNextInterval(card: AnkiCard, rating: ReviewRating): string {
  const next = reviewAnkiCard(card, rating, 0);
  const diffMs = next.dueDate;
  if (diffMs < 60 * MIN_MS) {
    return `${Math.max(1, Math.round(diffMs / MIN_MS))} min`;
  }
  const hours = diffMs / (60 * MIN_MS);
  if (hours < 24) {
    return `${Math.round(hours)}h`;
  }
  const days = Math.round(diffMs / DAY_MS);
  if (days < 30) return `${days}d`;
  const months = (days / 30).toFixed(1);
  return `${months}m`;
}

export function buildStarterAnkiDeck(rank: PlayerRankLevel): AnkiCard[] {
  const cards: AnkiCard[] = [];
  const targetLevels =
    rank === 'ZERO' || rank === 'N5'
      ? ['N5']
      : rank === 'N4'
      ? ['N5', 'N4']
      : rank === 'N3'
      ? ['N4', 'N3']
      : rank === 'N2'
      ? ['N3', 'N2']
      : ['N2', 'N1'];

  // Add 10 key particles matching rank
  const matchingParticles = ALL_PARTICLES.filter((p) => targetLevels.includes(p.level)).slice(0, 10);
  for (const p of matchingParticles) {
    const ex = p.examples[0];
    cards.push(
      createAnkiCard({
        id: `starter_particle_${p.id}`,
        deckId: 'deck_particles',
        type: 'particle',
        front: p.particle,
        frontSub: `Partícula (${p.level}) — ${p.structure}`,
        reading: p.reading,
        romaji: p.romaji,
        back: `${p.namePt}: ${p.shortMeaning}`,
        extra: ex ? `${ex.ja} → ${ex.pt}` : p.explanation,
        audioText: ex ? ex.ja : p.reading,
        level: p.level,
      })
    );
  }

  // Add 8 iconic Otaku / Akihabara phrases
  for (const ph of OTAKU_PHRASES.slice(0, 8)) {
    cards.push(
      createAnkiCard({
        id: `starter_phrase_${ph.id}`,
        deckId: 'deck_phrases',
        type: 'sentence',
        front: ph.ja,
        frontSub: ph.f,
        back: ph.pt || ph.en,
        extra: `Categoria: ${ph.category || 'Akihabara'} | EN: ${ph.en}`,
        audioText: ph.ja,
        level: 'OTAKU',
      })
    );
  }

  return cards;
}
