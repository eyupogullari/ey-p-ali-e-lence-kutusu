import test from 'node:test';
import assert from 'node:assert/strict';
import {
  askDualModeAI,
  extractWikiSearchQuery,
  findBestLocalAnswer,
  formatWikiForAge,
  isChildSafeWikiText,
  normalizeTurkish,
  type SavedMemoryEntry,
} from './aiMemory';

test('normalizeTurkish handles Turkish diacritics and punctuation cleanly', () => {
  assert.equal(normalizeTurkish('Gökyüzü Neden Mavi?!'), 'gokyuzu neden mavi');
  assert.equal(normalizeTurkish('Şeker Çiçek Işık Öğrenci Üzüm'), 'seker cicek isik ogrenci uzum');
});

test('findBestLocalAnswer prefers saved localStorage memory over built-in bank', () => {
  const saved: SavedMemoryEntry[] = [
    {
      id: 'mem-1',
      question: 'Gökyüzü neden mavi?',
      answer: 'Özel kaydedilmiş cevap: Mavi ışık gökyüzünde dans eder!',
      ageGroup: '2-3',
      createdAt: Date.now(),
    },
  ];
  const result = findBestLocalAnswer('gokyuzu neden mavi', '2-3', saved);
  assert.equal(result.source, 'memory');
  assert.equal(result.reply, 'Özel kaydedilmiş cevap: Mavi ışık gökyüzünde dans eder!');
});

test('findBestLocalAnswer matches built-in pedagogical Q&A by Turkish keywords', () => {
  const result = findBestLocalAnswer('arılar balı nasıl yapar', '3-4', []);
  assert.equal(result.source, 'offline');
  assert.match(result.reply, /çiçek|bal|arı/i);

  const riddle = findBestLocalAnswer('bana kolay bir bilmece sor', '2-3', []);
  assert.equal(riddle.source, 'offline');
  assert.match(riddle.reply, /Tavşan Zıpzıp|bilmece|havuç/i);
});

test('findBestLocalAnswer returns character-specific greetings and keyword replies for phone calls', () => {
  const greeting = findBestLocalAnswer('', '1-2', [], undefined, {
    animalId: 'leo',
    isGreeting: true,
    rng: () => 0,
  });
  assert.equal(greeting.source, 'offline');
  assert.match(greeting.reply, /Roaarr|Leo/i);

  const reply = findBestLocalAnswer('Bana havuç ver!', '2-3', [], undefined, {
    animalId: 'zipzip',
    rng: () => 0,
  });
  assert.equal(reply.source, 'offline');
  assert.match(reply.reply, /havuç|turuncu/i);
});

test('findBestLocalAnswer always returns a warm safe fallback even for unknown text', () => {
  const fallback = findBestLocalAnswer('xyz123 bilinmeyen soru', '0-1', [], undefined, {
    rng: () => 0,
  });
  assert.equal(fallback.source, 'offline');
  assert.ok(fallback.reply.length > 5);
});

test('extractWikiSearchQuery cleans Turkish question words while keeping diacritics', () => {
  assert.equal(extractWikiSearchQuery('Zürafa nedir?'), 'Zürafa');
  assert.equal(extractWikiSearchQuery('Bana penguen hakkında bilgi verir misin?'), 'penguen');
  assert.equal(extractWikiSearchQuery("Türkiye'nin başkenti neresidir?"), 'Türkiye başkenti');
  assert.equal(extractWikiSearchQuery('nedir ne nasıl?'), '');
});

test('isChildSafeWikiText blocks disambiguation and unsafe adult/violent articles', () => {
  assert.equal(
    isChildSafeWikiText('Zürafa', 'Zürafa, Afrika kıtasında yaşayan çok uzun boyunlu, benekli ve sevimli bir memeli hayvandır.'),
    true
  );
  assert.equal(
    isChildSafeWikiText('Test (anlam ayrımı)', 'Bu başlık şu anlamlara gelebilir: örnek madde.'),
    false
  );
  assert.equal(
    isChildSafeWikiText('Kötü Konu', 'Bu tarihî savaş ve silah çatışması hakkında uzun bir açıklamadır.'),
    false
  );
});

test('formatWikiForAge adapts Turkish Wikipedia facts to each 0-4 age group', () => {
  const sample = 'Zürafa (Giraffa), Afrika kıtasında yaşayan çok uzun boyunlu bir memeli hayvandır[1]. Uzun diliyle ağaçların en üstündeki taze yaprakları rahatça yer.';
  const baby = formatWikiForAge('Zürafa', sample, '0-1');
  const toddler = formatWikiForAge('Zürafa', sample, '1-2');
  const preschool = formatWikiForAge('Zürafa', sample, '3-4');

  assert.match(baby, /Cee-ee!/);
  assert.ok(!baby.includes('[1]') && !baby.includes('Giraffa'));
  assert.match(toddler, /Vay canına!/);
  assert.match(preschool, /Harika bir soru!/);
  assert.ok(baby.length < preschool.length);

  const realPenguin = 'Penguen, Sphenisciformes takımında Spheniscidae familyasında yer alan, uçamayan, yüzebilen, dimdik durabilen, perde ayaklı deniz kuşudur.';
  const cleanPenguin = formatWikiForAge('Penguen', realPenguin, '2-3');
  assert.ok(!cleanPenguin.includes('Sphenisciformes') && !cleanPenguin.includes('Spheniscidae'));
  assert.match(cleanPenguin, /Penguen, uçamayan/);
});

test('askDualModeAI uses keyless Turkish Wikipedia, saves to memory, and serves memory first next time', async () => {
  const stored: SavedMemoryEntry[] = [];
  let wikiCalls = 0;

  const mockFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    assert.ok(url.startsWith('https://tr.wikipedia.org/w/api.php'));
    assert.ok(url.includes('origin=*'));
    wikiCalls += 1;
    return new Response(
      JSON.stringify({
        query: {
          pages: {
            '123': {
              index: 1,
              title: 'Penguen',
              extract: 'Penguen, soğuk denizlerde yaşayan, uçamayan ama çok hızlı yüzen sevimli bir kuştur. Tüyleri onu soğuktan korur.',
            },
          },
        },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  // First call: online, no API key, empty memory -> fetches Wikipedia & saves!
  const first = await askDualModeAI(
    { message: 'Penguen nedir?', childName: 'Eyüp Ali', ageGroup: '2-3' },
    {
      apiKey: '',
      isOnline: true,
      savedMemory: stored,
      fetchImpl: mockFetch,
      persistMemory: (entry) => {
        stored.push({ ...entry, id: 'saved-1', createdAt: Date.now() });
      },
    }
  );
  assert.equal(first.source, 'wikipedia');
  assert.equal(wikiCalls, 1);
  assert.equal(stored.length, 1);
  assert.match(first.reply, /Penguen/i);

  // Second call: even OFFLINE, serves saved memory without touching network!
  const second = await askDualModeAI(
    { message: 'Penguen nedir?', childName: 'Eyüp Ali', ageGroup: '2-3' },
    {
      apiKey: '',
      isOnline: false,
      savedMemory: stored,
      fetchImpl: mockFetch,
    }
  );
  assert.equal(second.source, 'memory');
  assert.equal(second.reply, first.reply);
  assert.equal(wikiCalls, 1);
});

test('askDualModeAI falls back smoothly to offline pool when offline or Wikipedia returns empty', async () => {
  const emptyFetch = (async () =>
    new Response(JSON.stringify({ query: {} }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })) as typeof fetch;

  const res = await askDualModeAI(
    { message: 'Bilmediğim tuhaf bir şey', childName: 'Eyüp Ali', ageGroup: '1-2' },
    { apiKey: '', isOnline: true, savedMemory: [], fetchImpl: emptyFetch }
  );
  assert.equal(res.source, 'offline');
  assert.ok(res.reply.length > 5);
  assert.ok(res.visual.label.length > 0);
});

test('buildChatCompletionsUrl and parseLabeledAIReply support multi-provider AI configs', async () => {
  const { buildChatCompletionsUrl, parseLabeledAIReply } = await import('./aiMemory');
  assert.equal(buildChatCompletionsUrl('openai'), 'https://api.openai.com/v1/chat/completions');
  assert.equal(buildChatCompletionsUrl('nvidia'), 'https://integrate.api.nvidia.com/v1/chat/completions');
  assert.equal(
    buildChatCompletionsUrl('custom', 'https://openrouter.ai/api/v1/'),
    'https://openrouter.ai/api/v1/chat/completions'
  );
  assert.equal(buildChatCompletionsUrl('custom', 'http://insecure.example.com'), null);

  const parsed = parseLabeledAIReply('[ETİKET: İTFAİYE ARACI] Kırmızı ve çok hızlı bir araçtır!');
  assert.equal(parsed.visualLabel, 'İTFAİYE ARACI');
  assert.equal(parsed.reply, 'Kırmızı ve çok hızlı bir araçtır!');
});

test('askDualModeAI routes OpenAI-compatible provider directly and saves visual label in memory', async () => {
  const stored: SavedMemoryEntry[] = [];
  const mockOpenAIFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    const authHeader = (init?.headers as Record<string, string>)?.Authorization;
    assert.equal(authHeader, 'Bearer sk-test-123');
    return new Response(
      JSON.stringify({
        choices: [
          { message: { content: '[ETİKET: KIRMIZI ELMA] Kırmızı elma çok tatlı ve çıtır bir meyvedir!' } },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const result = await askDualModeAI(
    { message: 'Elma nedir?', childName: 'Eyüp Ali', ageGroup: '2-3' },
    {
      isOnline: true,
      aiConfig: {
        provider: 'openai',
        apiKey: 'sk-test-123',
        model: 'gpt-4o-mini',
        customBaseUrl: '',
      },
      savedMemory: stored,
      fetchImpl: mockOpenAIFetch,
      persistMemory: (entry) => {
        stored.push({ ...entry, id: 'm-openai', createdAt: Date.now() });
      },
    }
  );

  assert.equal(result.source, 'openai');
  assert.equal(result.visual.label, 'KIRMIZI ELMA');
  assert.equal(result.visual.emoji, '🍎');
  assert.equal(result.reply, 'Kırmızı elma çok tatlı ve çıtır bir meyvedir!');
  assert.equal(stored.length, 1);
  assert.equal(stored[0].visual?.label, 'KIRMIZI ELMA');
});


