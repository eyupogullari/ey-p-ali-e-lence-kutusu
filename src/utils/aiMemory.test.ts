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

test('detectProviderFromKey identifies all 6 key prefixes in safe precedence order', async () => {
  const { detectProviderFromKey, buildChatCompletionsUrl } = await import('./aiMemory');

  assert.deepEqual(detectProviderFromKey('  AIzaSyDemoKey123  '), {
    provider: 'gemini',
    label: 'Google Gemini',
    model: 'gemini-2.5-flash',
    prefix: 'AIza',
  });
  assert.deepEqual(detectProviderFromKey('  AQ.AbCdEfGh123  '), {
    provider: 'gemini',
    label: 'Google Gemini',
    model: 'gemini-2.5-flash',
    prefix: 'AQ.',
  });
  assert.deepEqual(detectProviderFromKey('nvapi-abc123'), {
    provider: 'nvidia',
    label: 'NVIDIA NIM',
    model: 'meta/llama-3.1-8b-instruct',
    prefix: 'nvapi-',
  });
  assert.deepEqual(detectProviderFromKey('sk-or-v1-xyz'), {
    provider: 'openrouter',
    label: 'OpenRouter',
    model: 'google/gemini-2.0-flash-001',
    prefix: 'sk-or-',
  });
  assert.deepEqual(detectProviderFromKey('gsk_fastkey'), {
    provider: 'groq',
    label: 'Groq',
    model: 'Otomatik aktif model',
    prefix: 'gsk_',
  });
  assert.deepEqual(detectProviderFromKey('sk-ant-api03-secret'), {
    provider: 'anthropic',
    label: 'Anthropic Claude',
    model: 'claude-3-5-haiku-latest',
    prefix: 'sk-ant-',
  });
  assert.deepEqual(detectProviderFromKey('sk-proj-999'), {
    provider: 'openai',
    label: 'OpenAI ChatGPT',
    model: 'gpt-4o-mini',
    prefix: 'sk-',
  });
  assert.equal(detectProviderFromKey(''), null);
  assert.equal(detectProviderFromKey('unknown-prefix-123'), null);

  assert.equal(buildChatCompletionsUrl('groq'), 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(buildChatCompletionsUrl('openrouter'), 'https://openrouter.ai/api/v1/chat/completions');
});

test('askDualModeAI auto-routes Gemini AIza, Anthropic sk-ant-, and Groq gsk_ keys accurately', async () => {
  const geminiFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    assert.equal(
      url,
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AIzaSyFake123'
    );
    const body = JSON.parse(String(init?.body));
    assert.equal(body.generationConfig?.thinkingConfig?.thinkingBudget, 0);
    return new Response(
      JSON.stringify({
        candidates: [
          { content: { parts: [{ text: '[ETİKET: GÜNEŞ] Güneş gökyüzünde parlayan sıcak bir yıldızdır!' }] } },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const geminiRes = await askDualModeAI(
    { message: 'Güneş nedir?', childName: 'Eyüp Ali', ageGroup: '2-3' },
    { isOnline: true, apiKey: 'AIzaSyFake123', savedMemory: [], fetchImpl: geminiFetch, persistMemory: () => {} }
  );
  assert.equal(geminiRes.source, 'gemini');
  assert.equal(geminiRes.visual.label, 'GÜNEŞ');

  const anthropicFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    assert.equal(String(input), 'https://api.anthropic.com/v1/messages');
    const headers = init?.headers as Record<string, string>;
    assert.equal(headers['x-api-key'], 'sk-ant-demo-1');
    assert.equal(headers['anthropic-dangerous-direct-browser-access'], 'true');
    const body = JSON.parse(String(init?.body));
    assert.equal(body.model, 'claude-3-5-haiku-latest');
    return new Response(
      JSON.stringify({
        content: [{ type: 'text', text: '[ETİKET: KEDİ] Kedi yumuşacık tüylü bir arkadaştır!' }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const anthropicRes = await askDualModeAI(
    { message: 'Kedi nedir?', childName: 'Eyüp Ali', ageGroup: '1-2' },
    { isOnline: true, apiKey: 'sk-ant-demo-1', savedMemory: [], fetchImpl: anthropicFetch, persistMemory: () => {} }
  );
  assert.equal(anthropicRes.source, 'anthropic');
  assert.equal(anthropicRes.visual.label, 'KEDİ');

  const groqFetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (url === 'https://api.groq.com/openai/v1/models') {
      assert.equal((init?.headers as Record<string, string>)?.Authorization, 'Bearer gsk_demo_99');
      return new Response(
        JSON.stringify({
          data: [
            { id: 'whisper-large-v3', active: true },
            { id: 'llama-guard-3-8b', active: true },
            { id: 'llama-3.3-70b-versatile', active: true },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    const body = JSON.parse(String(init?.body));
    assert.equal(body.model, 'llama-3.3-70b-versatile');
    return new Response(
      JSON.stringify({
        choices: [{ message: { content: '[ETİKET: YILDIZ] Yıldızlar gece gökyüzünde pırıl pırıl parlar!' } }],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const groqRes = await askDualModeAI(
    { message: 'Yıldız nedir?', childName: 'Eyüp Ali', ageGroup: '3-4' },
    { isOnline: true, apiKey: 'gsk_demo_99', savedMemory: [], fetchImpl: groqFetch, persistMemory: () => {} }
  );
  assert.equal(groqRes.source, 'groq');
  assert.equal(groqRes.visual.label, 'YILDIZ');
});

test('sanitizeApiKey strips mobile whitespace/zero-width chars and testAIProviderConfig reports real errors', async () => {
  const { sanitizeApiKey, testAIProviderConfig, buildConfigFromApiKey, AIRequestError, formatAIErrorForParent } =
    await import('./aiMemory');

  assert.equal(sanitizeApiKey('  AIzaSy\n123\u200B456  '), 'AIzaSy123456');

  // NVIDIA CORS error explains browser CORS limit instead of blaming internet
  const nvidiaCorsMsg = formatAIErrorForParent(new TypeError('Failed to fetch'), 'nvidia');
  assert.match(nvidiaCorsMsg, /CORS/i);
  assert.match(nvidiaCorsMsg, /NVIDIA/i);

  // HTTP 401/403 reports invalid key
  const authMsg = formatAIErrorForParent(new AIRequestError('http', 'HTTP 401', { status: 401 }), 'gemini');
  assert.match(authMsg, /401/);
  assert.match(authMsg, /geçersiz/i);

  // HTTP 429 reports quota/rate limit
  const quotaMsg = formatAIErrorForParent(new AIRequestError('http', 'HTTP 429', { status: 429 }), 'gemini');
  assert.match(quotaMsg, /429/);

  // Gemini 404 falls back automatically to gemini-2.0-flash and succeeds
  const calledUrls: string[] = [];
  const fallbackFetch = (async (input: string | URL | Request) => {
    const url = String(input);
    calledUrls.push(url);
    if (url.includes('gemini-2.5-flash')) {
      return new Response(JSON.stringify({ error: { message: 'Model not found' } }), { status: 404 });
    }
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Merhaba!' }] } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const testResult = await testAIProviderConfig(buildConfigFromApiKey('AIzaSyKey404'), fallbackFetch);
  assert.equal(testResult.ok, true);
  assert.equal(calledUrls.length, 2);
  assert.ok(calledUrls[1].includes('gemini-2.0-flash'));

  // HTTP 403 surfaces clear error message through testAIProviderConfig
  const forbiddenFetch = (async () =>
    new Response(JSON.stringify({ error: { message: 'API key not valid' } }), { status: 403 })) as typeof fetch;
  const badResult = await testAIProviderConfig(buildConfigFromApiKey('AIzaSyBadKey'), forbiddenFetch);
  assert.equal(badResult.ok, false);
  assert.match(badResult.message, /403/);
});

test('pickActiveGroqChatModel skips audio/guard/inactive models and AQ. routes to Gemini 2.5 Flash', async () => {
  const { pickActiveGroqChatModel, clearGroqModelCache, testAIProviderConfig, buildConfigFromApiKey } =
    await import('./aiMemory');

  assert.equal(
    pickActiveGroqChatModel({
      data: [
        { id: 'whisper-large-v3-turbo', active: true },
        { id: 'playai-tts', active: true },
        { id: 'llama-3.1-8b-instant', active: false },
        { id: 'meta-llama/llama-4-scout-17b-16e-instruct', active: true },
      ],
    }),
    'meta-llama/llama-4-scout-17b-16e-instruct'
  );
  assert.equal(pickActiveGroqChatModel({ data: [{ id: 'whisper-large-v3', active: true }] }), null);

  clearGroqModelCache('gsk_test_aq_groq');
  const groqTestFetch = (async (input: string | URL | Request) => {
    if (String(input).endsWith('/models')) {
      return new Response(
        JSON.stringify({
          data: [
            { id: 'whisper-large-v3', active: true },
            { id: 'qwen/qwen3-32b', active: true },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      JSON.stringify({ choices: [{ message: { content: 'Merhaba!' } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const groqTest = await testAIProviderConfig(buildConfigFromApiKey('gsk_test_aq_groq'), groqTestFetch);
  assert.equal(groqTest.ok, true);
  assert.equal(groqTest.resolvedModel, 'qwen/qwen3-32b');
  assert.match(groqTest.message, /qwen\/qwen3-32b/);

  // AQ. trimmed key routes to Gemini 2.5 Flash
  const aqFetch = (async (input: string | URL | Request) => {
    assert.equal(
      String(input),
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=AQ.Secret99'
    );
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Merhaba!' }] } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const aqResult = await testAIProviderConfig(buildConfigFromApiKey('  AQ.Secret99  '), aqFetch);
  assert.equal(aqResult.ok, true);
  assert.match(aqResult.message, /Google Gemini \(gemini-2\.5-flash\)/);
});

