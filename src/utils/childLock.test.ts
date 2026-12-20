import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdultMathChallenge,
  verifyAdultMathAnswer,
} from './childLock';

test('createAdultMathChallenge builds valid two-digit addition and subtraction problems', () => {
  const add = createAdultMathChallenge(() => 0.2);
  assert.equal(add.operator, '+');
  assert.ok(add.a >= 11 && add.b >= 11);
  assert.equal(add.answer, add.a + add.b);
  assert.match(add.prompt, /Yetişkin Doğrulaması: \d+ \+ \d+ kaçtır\?/);

  const sub = createAdultMathChallenge(() => 0.85);
  assert.equal(sub.operator, '-');
  assert.ok(sub.a > sub.b && sub.b >= 11);
  assert.equal(sub.answer, sub.a - sub.b);
  assert.match(sub.prompt, /Yetişkin Doğrulaması: \d+ - \d+ kaçtır\?/);
});

test('verifyAdultMathAnswer accepts exact numeric answer and rejects wrong or empty inputs', () => {
  const challenge = {
    a: 17,
    b: 14,
    operator: '+' as const,
    answer: 31,
    prompt: 'Yetişkin Doğrulaması: 17 + 14 kaçtır?',
  };
  assert.equal(verifyAdultMathAnswer(challenge, '31'), true);
  assert.equal(verifyAdultMathAnswer(challenge, ' 31 '), true);
  assert.equal(verifyAdultMathAnswer(challenge, '30'), false);
  assert.equal(verifyAdultMathAnswer(challenge, ''), false);
  assert.equal(verifyAdultMathAnswer(challenge, 'otuzbir'), false);
});
