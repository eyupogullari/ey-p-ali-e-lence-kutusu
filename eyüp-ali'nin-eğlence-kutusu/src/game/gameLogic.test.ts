import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createMemoryDeck,
  createPuzzleRound,
  createQuizRound,
  evaluateMemoryPair,
  formatCallTimer,
  getAgeProfile,
  getTurkishNumberWord,
  pickIncomingCaller,
  verifyParentGate,
} from './gameLogic';
import { ANIMALS } from '../data/animals';

const animalIds = ANIMALS.map((a) => a.id);

function makeSeededRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('getAgeProfile returns exact difficulty scaling for 0-4 age bands', () => {
  assert.equal(getAgeProfile('0-1').memoryPairs, 2);
  assert.equal(getAgeProfile('1-2').memoryPairs, 3);
  assert.equal(getAgeProfile('2-3').memoryPairs, 4);
  assert.equal(getAgeProfile('3-4').memoryPairs, 6);
  assert.equal(getAgeProfile('0-1').puzzleMode, 'color-tap');
  assert.equal(getAgeProfile('3-4').puzzleMode, 'odd-one-out');
  assert.equal(getAgeProfile(null).id, '2-3');
});

test('createMemoryDeck builds paired decks matching age group size', () => {
  const rng = makeSeededRng(7);
  const deck01 = createMemoryDeck(animalIds, '0-1', rng);
  assert.equal(deck01.length, 4);
  const deck34 = createMemoryDeck(animalIds, '3-4', rng);
  assert.equal(deck34.length, 12);

  // Every animal appears exactly twice
  const counts = new Map<string, number>();
  for (const card of deck34) {
    counts.set(card.animalId, (counts.get(card.animalId) ?? 0) + 1);
  }
  for (const count of counts.values()) {
    assert.equal(count, 2);
  }
});

test('evaluateMemoryPair marks matching cards and detects completion', () => {
  const deck = [
    { uid: 'leo-a', animalId: 'leo', flipped: true, matched: false },
    { uid: 'leo-b', animalId: 'leo', flipped: true, matched: false },
    { uid: 'bal-a', animalId: 'bal', flipped: false, matched: false },
    { uid: 'bal-b', animalId: 'bal', flipped: false, matched: false },
  ];
  const miss = evaluateMemoryPair(deck, 'leo-a', 'bal-a');
  assert.equal(miss.isMatch, false);
  assert.equal(miss.allMatched, false);

  const hit1 = evaluateMemoryPair(deck, 'leo-a', 'leo-b');
  assert.equal(hit1.isMatch, true);
  assert.equal(hit1.allMatched, false);

  const hit2 = evaluateMemoryPair(hit1.nextDeck, 'bal-a', 'bal-b');
  assert.equal(hit2.isMatch, true);
  assert.equal(hit2.allMatched, true);
});

test('createQuizRound respects choice count and contains target animal', () => {
  const rng = makeSeededRng(99);
  const r01 = createQuizRound(animalIds, '0-1', undefined, rng);
  assert.equal(r01.optionIds.length, 2);
  assert.ok(r01.optionIds.includes(r01.targetAnimalId));

  const r34 = createQuizRound(animalIds, '3-4', r01.targetAnimalId, rng);
  assert.equal(r34.optionIds.length, 4);
  assert.ok(r34.optionIds.includes(r34.targetAnimalId));
  assert.notEqual(r34.targetAnimalId, r01.targetAnimalId);
});

test('createPuzzleRound builds color-tap for toddlers and odd-one-out for 2-4', () => {
  const rng = makeSeededRng(15);
  const p1 = createPuzzleRound('1-2', rng);
  assert.equal(p1.mode, 'color-tap');
  assert.equal(p1.items.filter((i) => i.isTarget).length, 1);

  const p3 = createPuzzleRound('3-4', rng);
  assert.equal(p3.mode, 'odd-one-out');
  assert.equal(p3.items.length, 4);
  assert.equal(p3.items.filter((i) => i.isTarget).length, 1);
});

test('pickIncomingCaller respects preferred animal or selects randomly', () => {
  const specific = pickIncomingCaller(ANIMALS, 'bilge');
  assert.equal(specific.id, 'bilge');
  const randomPick = pickIncomingCaller(ANIMALS, 'random', makeSeededRng(3));
  assert.ok(ANIMALS.some((a) => a.id === randomPick.id));
});

test('formatCallTimer and Turkish number helpers work properly', () => {
  assert.equal(formatCallTimer(0), '00:00');
  assert.equal(formatCallTimer(9), '00:09');
  assert.equal(formatCallTimer(75), '01:15');
  assert.equal(getTurkishNumberWord(1), 'Bir');
  assert.equal(getTurkishNumberWord(5), 'Beş');
  assert.equal(verifyParentGate(2, 3, 5), true);
  assert.equal(verifyParentGate(2, 3, 4), false);
});
