import type { AgeGroup, AnimalCharacter } from '../data/animals';

export interface AgeProfile {
  id: AgeGroup;
  label: string;
  title: string;
  description: string;
  accentHex: string;
  bgTint: string;
  memoryPairs: number;
  quizChoices: number;
  balloonTarget: number;
  puzzleMode: 'color-tap' | 'odd-one-out';
  maxChatWords: number;
}

export const AGE_PROFILES: Record<AgeGroup, AgeProfile> = {
  '0-1': {
    id: '0-1',
    label: '0–1 yaş',
    title: 'Duyusal & Sesler',
    description: 'Büyük simgeler, yumuşak hayvan sesleri ve cee-ee oyunları.',
    accentHex: '#E8734A',
    bgTint: '#FDE9DF',
    memoryPairs: 2,
    quizChoices: 2,
    balloonTarget: 3,
    puzzleMode: 'color-tap',
    maxChatWords: 10,
  },
  '1-2': {
    id: '1-2',
    label: '1–2 yaş',
    title: 'İlk Kelimeler',
    description: 'Taklit sesler, temel renkler ve neşeli kısa aramalar.',
    accentHex: '#2FA37A',
    bgTint: '#DDF5EC',
    memoryPairs: 3,
    quizChoices: 2,
    balloonTarget: 4,
    puzzleMode: 'color-tap',
    maxChatWords: 18,
  },
  '2-3': {
    id: '2-3',
    label: '2–3 yaş',
    title: 'Keşif & Konuşma',
    description: 'Eşini bulma, basit sorular ve eğlenceli hayvan sohbetleri.',
    accentHex: '#2B8CEE',
    bgTint: '#E2F2FB',
    memoryPairs: 4,
    quizChoices: 3,
    balloonTarget: 5,
    puzzleMode: 'odd-one-out',
    maxChatWords: 28,
  },
  '3-4': {
    id: '3-4',
    label: '3–4 yaş',
    title: 'Merak & Zeka',
    description: 'Farklı olanı bulma, hafıza meydan okuması ve bilmeceler.',
    accentHex: '#6F58B8',
    bgTint: '#EEE9FA',
    memoryPairs: 6,
    quizChoices: 4,
    balloonTarget: 8,
    puzzleMode: 'odd-one-out',
    maxChatWords: 40,
  },
};

export function getAgeProfile(ageGroup: AgeGroup | null | undefined): AgeProfile {
  if (ageGroup && ageGroup in AGE_PROFILES) {
    return AGE_PROFILES[ageGroup];
  }
  return AGE_PROFILES['2-3'];
}

export function deterministicShuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface MemoryCard {
  uid: string;
  animalId: string;
  flipped: boolean;
  matched: boolean;
}

export function createMemoryDeck(
  animalIds: string[],
  ageGroup: AgeGroup,
  rng: () => number = Math.random
): MemoryCard[] {
  const profile = getAgeProfile(ageGroup);
  const pairCount = Math.min(profile.memoryPairs, animalIds.length);
  const chosen = deterministicShuffle(animalIds, rng).slice(0, pairCount);
  const pairs: MemoryCard[] = [];
  for (const id of chosen) {
    pairs.push({ uid: `${id}-a`, animalId: id, flipped: false, matched: false });
    pairs.push({ uid: `${id}-b`, animalId: id, flipped: false, matched: false });
  }
  return deterministicShuffle(pairs, rng);
}

export function evaluateMemoryPair(
  deck: MemoryCard[],
  firstUid: string,
  secondUid: string
): { isMatch: boolean; nextDeck: MemoryCard[]; allMatched: boolean } {
  const first = deck.find((c) => c.uid === firstUid);
  const second = deck.find((c) => c.uid === secondUid);
  if (!first || !second || first.uid === second.uid) {
    return { isMatch: false, nextDeck: deck, allMatched: deck.every((c) => c.matched) };
  }
  const isMatch = first.animalId === second.animalId;
  const nextDeck = deck.map((card) => {
    if (card.uid === firstUid || card.uid === secondUid) {
      return isMatch
        ? { ...card, flipped: true, matched: true }
        : { ...card, flipped: false, matched: false };
    }
    return card;
  });
  return {
    isMatch,
    nextDeck,
    allMatched: nextDeck.every((c) => c.matched),
  };
}

export interface QuizRound {
  targetAnimalId: string;
  optionIds: string[];
}

export function createQuizRound(
  animalIds: string[],
  ageGroup: AgeGroup,
  excludeAnimalId?: string,
  rng: () => number = Math.random
): QuizRound {
  const profile = getAgeProfile(ageGroup);
  const pool = animalIds.filter((id) => id !== excludeAnimalId);
  const targetPool = pool.length > 0 ? pool : animalIds;
  const targetAnimalId = targetPool[Math.floor(rng() * targetPool.length)];
  const distractors = deterministicShuffle(
    animalIds.filter((id) => id !== targetAnimalId),
    rng
  ).slice(0, Math.max(1, Math.min(profile.quizChoices - 1, animalIds.length - 1)));
  const optionIds = deterministicShuffle([targetAnimalId, ...distractors], rng);
  return { targetAnimalId, optionIds };
}

export interface ColorShapeItem {
  id: string;
  colorName: string;
  hex: string;
  shape: 'circle' | 'square' | 'triangle' | 'star';
  shapeName: string;
}

export const COLOR_SHAPE_BANK: ColorShapeItem[] = [
  { id: 'red-circle', colorName: 'Kırmızı', hex: '#F25C54', shape: 'circle', shapeName: 'Daire' },
  { id: 'blue-square', colorName: 'Mavi', hex: '#2B8CEE', shape: 'square', shapeName: 'Kare' },
  { id: 'yellow-star', colorName: 'Sarı', hex: '#F5B700', shape: 'star', shapeName: 'Yıldız' },
  { id: 'green-triangle', colorName: 'Yeşil', hex: '#34A853', shape: 'triangle', shapeName: 'Üçgen' },
];

export interface PuzzleRound {
  mode: 'color-tap' | 'odd-one-out';
  prompt: string;
  items: { key: string; item: ColorShapeItem; isTarget: boolean }[];
}

export function createPuzzleRound(ageGroup: AgeGroup, rng: () => number = Math.random): PuzzleRound {
  const profile = getAgeProfile(ageGroup);
  if (profile.puzzleMode === 'color-tap') {
    const count = ageGroup === '0-1' ? 2 : 3;
    const picked = deterministicShuffle(COLOR_SHAPE_BANK, rng).slice(0, count);
    const target = picked[Math.floor(rng() * picked.length)];
    return {
      mode: 'color-tap',
      prompt: `${target.colorName} ${target.shapeName.toLowerCase()} nerede? Dokun bakalım!`,
      items: picked.map((item, idx) => ({
        key: `${item.id}-${idx}`,
        item,
        isTarget: item.id === target.id,
      })),
    };
  }

  // odd-one-out for 2-4 years
  const [common, odd] = deterministicShuffle(COLOR_SHAPE_BANK, rng);
  const totalItems = ageGroup === '3-4' ? 4 : 3;
  const oddIndex = Math.floor(rng() * totalItems);
  const items = Array.from({ length: totalItems }, (_, idx) => ({
    key: `${idx === oddIndex ? odd.id : common.id}-${idx}`,
    item: idx === oddIndex ? odd : common,
    isTarget: idx === oddIndex,
  }));
  return {
    mode: 'odd-one-out',
    prompt: 'Hangisi diğerlerinden farklı? Bulup dokun!',
    items,
  };
}

export function pickIncomingCaller(
  animals: AnimalCharacter[],
  preferredId: 'random' | string,
  rng: () => number = Math.random
): AnimalCharacter {
  if (preferredId !== 'random') {
    const found = animals.find((a) => a.id === preferredId);
    if (found) return found;
  }
  return animals[Math.floor(rng() * animals.length)];
}

export function formatCallTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTurkishNumberWord(num: number): string {
  const words: Record<number, string> = {
    1: 'Bir',
    2: 'İki',
    3: 'Üç',
    4: 'Dört',
    5: 'Beş',
    6: 'Altı',
    7: 'Yedi',
    8: 'Sekiz',
    9: 'Dokuz',
    10: 'On',
  };
  return words[num] ?? String(num);
}

export function verifyParentGate(a: number, b: number, answer: number): boolean {
  return a + b === answer;
}
