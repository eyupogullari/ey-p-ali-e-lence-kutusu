import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeImageUrl,
  resolveVisualBadge,
  shortenForVisualCard,
  toShortUpperTurkishLabel,
} from './visualCards';

test('toShortUpperTurkishLabel preserves Turkish uppercase letters and 2-word limit', () => {
  assert.equal(toShortUpperTurkishLabel('itfaiye aracı'), 'İTFAİYE ARACI');
  assert.equal(toShortUpperTurkishLabel('kedi (hayvan)'), 'KEDİ');
  assert.equal(toShortUpperTurkishLabel('kırmızı elma suyu çok güzel'), 'KIRMIZI ELMA');
});

test('resolveVisualBadge matches animals, fruits, and vehicles cleanly', () => {
  const lion = resolveVisualBadge('Aslan ne ses çıkarır?', 'Roaarr!');
  assert.equal(lion.label, 'ASLAN');
  assert.ok(lion.imageUrl && lion.imageUrl.includes('animal_lion_leo'));

  const apple = resolveVisualBadge('Kırmızı elma nedir?', 'Tatlı bir meyvedir.');
  assert.equal(apple.label, 'KIRMIZI ELMA');
  assert.equal(apple.emoji, '🍎');

  const firetruck = resolveVisualBadge('İtfaiye aracı nasıl gider?', 'Çok hızlı!');
  assert.equal(firetruck.label, 'İTFAİYE ARACI');
  assert.equal(firetruck.emoji, '🚒');
});

test('resolveVisualBadge uses explicit AI label and Wikimedia Commons HTTPS thumbnail safely', () => {
  const badge = resolveVisualBadge('Bu nedir?', 'Harika bir kuş!', {
    explicitLabel: 'PENGUEN',
    wikiImageUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Penguin.jpg/320px-Penguin.jpg',
  });
  assert.equal(badge.label, 'PENGUEN');
  assert.equal(badge.emoji, '🐧');
  assert.ok(badge.imageUrl?.startsWith('https://upload.wikimedia.org/'));

  assert.equal(isSafeImageUrl('http://insecure.example/img.jpg'), false);
  assert.equal(isSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeImageUrl('https://upload.wikimedia.org/wikipedia/commons/test.jpg'), true);
});

test('shortenForVisualCard caps reply to 1-2 short sentences for non-readers', () => {
  const long = 'Birinci kısa cümle burada. İkinci kısa cümle de burada. Üçüncü cümle artık gösterilmesin.';
  assert.equal(
    shortenForVisualCard(long, 2, 160),
    'Birinci kısa cümle burada. İkinci kısa cümle de burada.'
  );
});
