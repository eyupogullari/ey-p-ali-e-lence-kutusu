import type { AgeGroup } from '../data/animals';
import {
  ANIMAL_OFFLINE_REPLIES,
  OFFLINE_QA_BANK,
  pickRandom,
  type OfflineQAEntry,
} from '../data/offlineKnowledge';

import {
  isSafeImageUrl,
  resolveVisualBadge,
  type VisualBadge,
} from './visualCards';

export type AIProviderId =
  | 'gemini'
  | 'nvidia'
  | 'openrouter'
  | 'groq'
  | 'anthropic'
  | 'openai'
  | 'custom';

export interface AIProviderMeta {
  id: AIProviderId;
  label: string;
  defaultModel: string;
  endpointLabel: string;
  defaultBaseUrl: string;
  keyPlaceholder: string;
  prefix: string;
  prefixes?: string[];
}

export interface DetectedAIProvider {
  provider: AIProviderId;
  label: string;
  model: string;
  prefix: string;
}

export const AI_PROVIDERS: AIProviderMeta[] = [
  {
    id: 'gemini',
    label: 'Google Gemini',
    defaultModel: 'gemini-2.5-flash',
    endpointLabel: 'Google Gemini REST API',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    keyPlaceholder: 'AIza... veya AQ....',
    prefix: 'AIza',
    prefixes: ['AIza', 'AQ.'],
  },
  {
    id: 'nvidia',
    label: 'NVIDIA NIM',
    defaultModel: 'meta/llama-3.1-8b-instruct',
    endpointLabel: 'NVIDIA NIM API',
    defaultBaseUrl: 'https://integrate.api.nvidia.com/v1',
    keyPlaceholder: 'nvapi-...',
    prefix: 'nvapi-',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    defaultModel: 'google/gemini-2.0-flash-001',
    endpointLabel: 'OpenRouter Chat Completions API',
    defaultBaseUrl: 'https://openrouter.ai/api/v1',
    keyPlaceholder: 'sk-or-...',
    prefix: 'sk-or-',
  },
  {
    id: 'groq',
    label: 'Groq',
    defaultModel: 'llama-3.1-8b-instant',
    endpointLabel: 'Groq Chat Completions API',
    defaultBaseUrl: 'https://api.groq.com/openai/v1',
    keyPlaceholder: 'gsk_...',
    prefix: 'gsk_',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    defaultModel: 'claude-3-5-haiku-latest',
    endpointLabel: 'Anthropic Messages API',
    defaultBaseUrl: 'https://api.anthropic.com/v1',
    keyPlaceholder: 'sk-ant-...',
    prefix: 'sk-ant-',
  },
  {
    id: 'openai',
    label: 'OpenAI ChatGPT',
    defaultModel: 'gpt-4o-mini',
    endpointLabel: 'OpenAI Chat Completions API',
    defaultBaseUrl: 'https://api.openai.com/v1',
    keyPlaceholder: 'sk-...',
    prefix: 'sk-',
  },
];

// Order matters: more specific "sk-or-" and "sk-ant-" prefixes must precede "sk-".
const KEY_DETECTION_ORDER: AIProviderId[] = [
  'gemini',
  'nvidia',
  'openrouter',
  'groq',
  'anthropic',
  'openai',
];

export function sanitizeApiKey(raw: string): string {
  return raw.replace(/[\s\u200B-\u200D\uFEFF]+/g, '');
}

export function detectProviderFromKey(apiKey: string): DetectedAIProvider | null {
  const trimmed = sanitizeApiKey(apiKey).trim();
  if (!trimmed) return null;
  for (const id of KEY_DETECTION_ORDER) {
    const meta = AI_PROVIDERS.find((p) => p.id === id);
    if (!meta) continue;
    const candidates = meta.prefixes && meta.prefixes.length > 0 ? meta.prefixes : [meta.prefix];
    const matchedPrefix = candidates.find((p) => trimmed.startsWith(p));
    if (matchedPrefix) {
      return {
        provider: meta.id,
        label: meta.label,
        model: meta.id === 'groq' ? 'Otomatik aktif model' : meta.defaultModel,
        prefix: matchedPrefix,
      };
    }
  }
  return null;
}

const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';
const groqActiveModelCache = new Map<string, string>();

const GROQ_PREFERRED_MODELS = [
  'llama-3.1-8b-instant',
  'llama-3.3-70b-versatile',
  'llama3-8b-8192',
  'llama3-70b-8192',
  'gemma2-9b-it',
  'mixtral-8x7b-32768',
];

const GROQ_EXCLUDED_MODEL_RE =
  /whisper|guard|tts|playai|orpheus|embed|rerank|distil|compound|allam|safeguard|prompt-guard|moderation|vision/i;

export function clearGroqModelCache(apiKey?: string): void {
  if (apiKey) {
    groqActiveModelCache.delete(sanitizeApiKey(apiKey));
  } else {
    groqActiveModelCache.clear();
  }
}

export function pickActiveGroqChatModel(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const rawList = (payload as { data?: unknown }).data;
  if (!Array.isArray(rawList)) return null;

  const eligible: string[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof (item as { id?: unknown }).id === 'string' ? (item as { id: string }).id.trim() : '';
    const active = (item as { active?: unknown }).active;
    if (!id || active === false) continue;
    if (GROQ_EXCLUDED_MODEL_RE.test(id)) continue;
    eligible.push(id);
  }
  if (eligible.length === 0) return null;

  for (const preferred of GROQ_PREFERRED_MODELS) {
    const match = eligible.find((id) => id === preferred);
    if (match) return match;
  }

  const familyMatch = eligible.find((id) => /llama|qwen|gemma|deepseek|gpt-oss|mistral/i.test(id));
  return familyMatch ?? eligible[0];
}

export async function resolveGroqActiveModel(
  apiKey: string,
  fetchImpl?: typeof fetch,
  options: { forceRefresh?: boolean } = {}
): Promise<string> {
  const cleanedKey = sanitizeApiKey(apiKey);
  if (!options.forceRefresh) {
    const cached = groqActiveModelCache.get(cleanedKey);
    if (cached) return cached;
  }

  const fetchFn = fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 10000) : null;
  try {
    let res: Response;
    try {
      res = await fetchFn(GROQ_MODELS_URL, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${cleanedKey}`,
        },
        signal: controller?.signal,
      });
    } catch (err) {
      throw classifyFetchError(err);
    }

    if (!res.ok) {
      const detail = await readErrorDetail(res);
      if (res.status === 401 || res.status === 403) {
        throw new AIRequestError('http', `HTTP ${res.status}`, { status: res.status, detail });
      }
      return getProviderMeta('groq').defaultModel;
    }

    const data = await res.json();
    const picked = pickActiveGroqChatModel(data);
    if (picked) {
      groqActiveModelCache.set(cleanedKey, picked);
      return picked;
    }
    return getProviderMeta('groq').defaultModel;
  } catch (err) {
    const classified = classifyFetchError(err);
    if (classified.kind === 'http' && (classified.status === 401 || classified.status === 403)) {
      throw classified;
    }
    if (classified.kind === 'cors_or_network' || classified.kind === 'timeout') {
      throw classified;
    }
    return getProviderMeta('groq').defaultModel;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

export interface AIProviderConfig {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  customBaseUrl: string;
}

export interface SavedMemoryEntry {
  id: string;
  question: string;
  answer: string;
  ageGroup: AgeGroup;
  animalId?: string;
  visual?: VisualBadge;
  createdAt: number;
}

export const MEMORY_STORAGE_KEY = 'eyup_ali_ai_memory_v1';
export const API_KEY_STORAGE_KEY = 'eyup_ali_gemini_key_v1';
export const AI_CONFIG_STORAGE_KEY = 'eyup_ali_ai_config_v1';
const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const ANTHROPIC_MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
const TR_WIKIPEDIA_API_URL = 'https://tr.wikipedia.org/w/api.php';
const MAX_SAVED_ITEMS = 120;

export function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  const stopWords = new Set([
    'mi', 'mu', 'mı', 'ne', 've', 'ile', 'bir', 'bu', 'da', 'de',
    'bana', 'ben', 'sen', 'cok', 'ic', 'ya',
  ]);
  return normalizeTurkish(text)
    .split(' ')
    .filter((w) => w.length >= 2 && !stopWords.has(w));
}

function scoreOverlap(queryNorm: string, queryTokens: string[], candidateText: string, keywords: string[] = []): number {
  const candNorm = normalizeTurkish(candidateText);
  if (!queryNorm) return 0;
  if (candNorm === queryNorm) return 100;
  if (candNorm.length >= 6 && queryNorm.length >= 6 && (candNorm.includes(queryNorm) || queryNorm.includes(candNorm))) {
    return 40;
  }

  let score = 0;
  for (const kw of keywords) {
    const kwNorm = normalizeTurkish(kw);
    if (!kwNorm) continue;
    if (queryNorm.includes(kwNorm)) {
      score += kwNorm.includes(' ') ? 12 : 8;
    } else if (queryTokens.some((t) => kwNorm.startsWith(t) || t.startsWith(kwNorm))) {
      score += 4;
    }
  }

  const candTokens = tokenize(candidateText);
  for (const qt of queryTokens) {
    if (candTokens.some((ct) => ct === qt)) {
      score += 5;
    } else if (qt.length >= 4 && candTokens.some((ct) => ct.startsWith(qt.slice(0, 4)))) {
      score += 2;
    }
  }
  return score;
}

export interface LocalAnswerMatch {
  reply: string;
  source: 'memory' | 'offline';
}

function findSavedMemoryMatch(
  query: string,
  ageGroup: AgeGroup,
  savedMemory: SavedMemoryEntry[],
  animalId?: string
): SavedMemoryEntry | null {
  const queryNorm = normalizeTurkish(query);
  const queryTokens = tokenize(query);
  if (!queryNorm) return null;

  let bestMemory: { entry: SavedMemoryEntry; score: number } | null = null;
  for (const entry of savedMemory) {
    if (animalId && entry.animalId && entry.animalId !== animalId) continue;
    let score = scoreOverlap(queryNorm, queryTokens, entry.question);
    if (score >= 10 && entry.ageGroup === ageGroup) score += 3;
    if (score >= 10 && (!bestMemory || score > bestMemory.score)) {
      bestMemory = { entry, score };
    }
  }
  return bestMemory ? bestMemory.entry : null;
}

function findAnimalKeywordReply(query: string, animalId?: string): string | null {
  if (!animalId || !ANIMAL_OFFLINE_REPLIES[animalId]) return null;
  const queryNorm = normalizeTurkish(query);
  const queryTokens = tokenize(query);
  const animalData = ANIMAL_OFFLINE_REPLIES[animalId];
  for (const kr of animalData.keywordReplies) {
    const kwScore = scoreOverlap(queryNorm, queryTokens, kr.keywords.join(' '), kr.keywords);
    if (kwScore >= 6) {
      return kr.reply;
    }
  }
  return null;
}

function findOfflineBankMatch(
  query: string,
  ageGroup: AgeGroup,
  bank: OfflineQAEntry[] = OFFLINE_QA_BANK
): { entry: OfflineQAEntry; score: number } | null {
  const queryNorm = normalizeTurkish(query);
  const queryTokens = tokenize(query);
  if (!queryNorm) return null;

  let bestBank: { entry: OfflineQAEntry; score: number } | null = null;
  for (const entry of bank) {
    let score = scoreOverlap(queryNorm, queryTokens, entry.question, entry.keywords);
    if (score > 0 && entry.ageGroups.includes(ageGroup)) score += 3;
    if (score >= 6 && (!bestBank || score > bestBank.score)) {
      bestBank = { entry, score };
    }
  }
  return bestBank;
}

function isConversationalPrompt(query: string): boolean {
  const norm = normalizeTurkish(query);
  const phrases = [
    'bilmece', 'masal', 'hikaye', 'ninni', 'sarki', 'cee', 'ceee',
    'el salla', 'alkis', 'sayalim', 'nasilsin', 'sen kimsin', 'seviyorum',
    'oyun oyna', 'oynayalim', 'iyi arkadas', 'dis firca', 'burnum nerede',
  ];
  return phrases.some((p) => norm.includes(p));
}

function getGeneralFallback(ageGroup: AgeGroup, animalId?: string, rng: () => number = Math.random): string {
  if (animalId && ANIMAL_OFFLINE_REPLIES[animalId]) {
    return pickRandom(ANIMAL_OFFLINE_REPLIES[animalId].generalReplies[ageGroup], rng);
  }
  return pickRandom(ANIMAL_OFFLINE_REPLIES.bilge.generalReplies[ageGroup], rng);
}

export function findBestLocalAnswer(
  query: string,
  ageGroup: AgeGroup,
  savedMemory: SavedMemoryEntry[],
  bank: OfflineQAEntry[] = OFFLINE_QA_BANK,
  options: { animalId?: string; isGreeting?: boolean; rng?: () => number } = {}
): LocalAnswerMatch {
  const { animalId, isGreeting = false, rng = Math.random } = options;

  // Animal greeting shortcut (instant, warm, character-authentic)
  if (isGreeting && animalId && ANIMAL_OFFLINE_REPLIES[animalId]) {
    const greetings = ANIMAL_OFFLINE_REPLIES[animalId].greetings[ageGroup];
    return { reply: pickRandom(greetings, rng), source: 'offline' };
  }

  // 1. Check previously saved localStorage memory first
  const memMatch = findSavedMemoryMatch(query, ageGroup, savedMemory, animalId);
  if (memMatch) {
    return { reply: memMatch.answer, source: 'memory' };
  }

  // 2. Check animal-specific offline keyword replies if on a phone call
  const animalReply = findAnimalKeywordReply(query, animalId);
  if (animalReply) {
    return { reply: animalReply, source: 'offline' };
  }

  // 3. Check built-in age-appropriate pedagogical Q&A bank
  const bankMatch = findOfflineBankMatch(query, ageGroup, bank);
  if (bankMatch) {
    return { reply: bankMatch.entry.answer, source: 'offline' };
  }

  // 4. Warm character or Baykuş Bilge general fallback tailored to age group
  return { reply: getGeneralFallback(ageGroup, animalId, rng), source: 'offline' };
}

/* ---------- Keyless Turkish Wikipedia learning engine ---------- */

const WIKI_STOP_WORDS = new Set([
  'nedir', 'ne', 'nasil', 'neden', 'nicin', 'niye', 'kim', 'kimdir',
  'nerede', 'neresi', 'neresidir', 'kac', 'hangi', 'hangisi', 'acaba',
  'bana', 'bize', 'ben', 'sen', 'biz', 'siz', 'onlar', 'anlat', 'anlatir',
  'soyle', 'soyler', 'hakkinda', 'bilgi', 'ver', 'verir', 'misin', 'misiniz',
  'musun', 'musunuz', 'mi', 'mu', 'var', 'yok', 'bir', 'iki', 'bu', 'su',
  've', 'ile', 'icin', 'gibi', 'cok', 'kadar', 'olur', 'yapar', 'yasar',
  'yer', 'demek', 'sey', 'oldu', 'oluyor', 'olusur', 'kucuk', 'buyuk',
  'guzel', 'lutfen', 'sor', 'ogret', 'konus', 'merhaba', 'selam', 'tane',
  'neler', 'nelerdir', 'niyedir', 'zaman', 'cikar', 'gelir', 'gider', 'der',
  'icmek', 'yemek', 'bak', 'ise', 'de', 'da', 'ki', 'en', 'daha', 'hep',
  'haydi', 'hadi', 'sadece', 'biraz', 'bunun', 'sunun', 'onun', 'seyi',
  'dedin', 'acikla', 'bilmek', 'istiyorum', 'merak', 'ettim', 'ediyorum',
]);

const UNSAFE_WIKI_PATTERNS = [
  'anlam ayrimi', 'anlamlara gelebilir', 'olum', 'oldur', 'oldurme',
  'savas', 'silah', 'cinayet', 'intihar', 'teror', 'uyusturucu',
  'alkol', 'sigara', 'tutun', 'siddet', 'cinsel', 'erotik', 'porno',
  'tecavuz', 'bomba', 'saldiri', 'kanser', 'suikast', 'idam', 'iskence',
  'cezaevi', 'mafya', 'kumar', 'kanli', 'katliam', 'isyan', 'darbe',
  'nukleer', 'zehir', 'dehset', 'korkunc', 'infaz', 'salgin', 'felaket',
  'deprem felaket', 'soykirim', 'fuhus', 'istismar', 'harb', 'catisma',
];

export function extractWikiSearchQuery(question: string): string {
  const cleaned = question
    // Strip common Turkish possessive/case suffixes attached via apostrophe (e.g. "Türkiye'nin" -> "Türkiye")
    .replace(/['’][a-zA-ZçğıİöşüÇĞİÖŞÜ]+/g, '')
    .replace(/[^a-zA-ZçğıİöşüÇĞİÖŞÜ0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  const words = cleaned
    .split(' ')
    .filter((w) => w.length >= 2 && !WIKI_STOP_WORDS.has(normalizeTurkish(w)));

  if (words.length === 0) return '';
  return words.slice(0, 3).join(' ').slice(0, 48).trim();
}

export function isChildSafeWikiText(title: string, extract: string): boolean {
  const trimmed = extract.trim();
  if (trimmed.length < 25) return false;
  const combinedNorm = normalizeTurkish(`${title} ${trimmed}`);
  for (const term of UNSAFE_WIKI_PATTERNS) {
    if (combinedNorm.includes(term)) return false;
  }
  return true;
}

function cleanWikiPlainText(raw: string): string {
  let text = raw
    .replace(/\[\d+[^\]]*\]/g, '')
    .replace(/\[[a-z]\]/gi, '')
    .replace(/\s*\([^()]*\)\s*/g, ' ')
    // Run once more for nested parentheticals
    .replace(/\s*\([^()]*\)\s*/g, ' ')
    // Simplify dry taxonomy phrases for toddler-friendly reading
    .replace(/,?\s*(?:[A-ZÇĞİÖŞÜa-zçğıöşü-]+\s+){1,4}(?:takımında(?:ki)?|familyasında(?:ki)?|familyasından|sınıfında(?:ki)?|cinsinden|şubesinde(?:ki)?)\s+(?:yer alan|bulunan|ait(?:\s+olan)?)\s*,?\s*/gi, ', ')
    .replace(/[*_`#]+/g, '')
    .replace(/,\s*,+/g, ',')
    .replace(/,\s*\./g, '.')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  // Clean leading comma after subject if any (e.g. "Penguen, uçamayan" is great; remove doubled commas or trailing ",.")
  text = text.replace(/^,\s*/, '').replace(/\s+\./g, '.').trim();
  return text;
}

function splitTurkishSentences(text: string): string[] {
  const protectedText = text.replace(/\b(Dr|Prof|Doç|vb|vs|yy|yak|örn|MÖ|MS)\./gi, '$1__DOT__');
  return protectedText
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.replace(/__DOT__/g, '.').trim())
    .filter((s) => s.length >= 12);
}

function truncateAtWord(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const lastComma = slice.lastIndexOf(',');
  if (lastComma > maxChars * 0.55) {
    return `${slice.slice(0, lastComma).trim()}.`;
  }
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > maxChars * 0.5 ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:!?-]+$/, '').trim()}.`;
}

export function formatWikiForAge(
  title: string,
  extract: string,
  ageGroup: AgeGroup,
  animalName?: string
): string {
  const cleaned = cleanWikiPlainText(extract);
  const sentences = splitTurkishSentences(cleaned);
  const first = sentences[0] ?? cleaned;
  const second = sentences[1] ?? '';
  const speakerPrefix = animalName ? `${animalName} diyor ki: ` : '';

  switch (ageGroup) {
    case '0-1': {
      const tiny = truncateAtWord(first, 85);
      return `${speakerPrefix}Cee-ee! ${title}! ${tiny}`;
    }
    case '1-2': {
      const shortOne = truncateAtWord(first, 120);
      return `${speakerPrefix}Vay canına! ${shortOne} Ne güzel, değil mi?`;
    }
    case '2-3': {
      const fact = truncateAtWord(first, 165);
      return `${speakerPrefix}Hadi birlikte öğrenelim! ${fact} Çok ilginç, değil mi?`;
    }
    case '3-4':
    default: {
      const combined = second && first.length + second.length <= 230 ? `${first} ${second}` : first;
      const fact = truncateAtWord(combined, 235);
      return `${speakerPrefix}Harika bir soru! ${fact} Başka ne merak ediyorsun?`;
    }
  }
}

function hasWikiRelevance(query: string, title: string, extract: string): boolean {
  const qTokens = normalizeTurkish(query)
    .split(' ')
    .filter((w) => w.length >= 3);
  if (qTokens.length === 0) return false;
  const targetNorm = normalizeTurkish(`${title} ${extract.slice(0, 220)}`);
  return qTokens.some((qt) => {
    const stem = qt.length >= 5 ? qt.slice(0, 4) : qt;
    return targetNorm.includes(stem);
  });
}

interface WikiApiPage {
  title?: string;
  extract?: string;
  index?: number;
  thumbnail?: {
    source?: string;
  };
}

export async function fetchTurkishWikipediaAnswer(
  question: string,
  ageGroup: AgeGroup,
  options: { animalName?: string; fetchImpl?: typeof fetch } = {}
): Promise<{ title: string; reply: string; imageUrl?: string } | null> {
  const searchQuery = extractWikiSearchQuery(question);
  if (!searchQuery) return null;

  const fetchFn = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  if (!fetchFn) return null;

  const url =
    `${TR_WIKIPEDIA_API_URL}?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchQuery)}` +
    `&gsrlimit=3&gsrnamespace=0&prop=extracts|pageimages&piprop=thumbnail&pithumbsize=320` +
    `&exintro=1&explaintext=1&exsentences=3&redirects=1&format=json&origin=*`;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 6000) : null;

  try {
    const res = await fetchFn(url, controller ? { signal: controller.signal } : undefined);
    if (!res.ok) return null;
    const data = (await res.json()) as { query?: { pages?: Record<string, WikiApiPage> } };
    const pagesMap = data?.query?.pages;
    if (!pagesMap || typeof pagesMap !== 'object') return null;

    const pages = Object.values(pagesMap).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));
    for (const page of pages) {
      const title = typeof page.title === 'string' ? page.title.trim() : '';
      const extract = typeof page.extract === 'string' ? page.extract.trim() : '';
      if (!title || !extract) continue;
      if (!isChildSafeWikiText(title, extract)) continue;
      if (!hasWikiRelevance(searchQuery, title, extract)) continue;
      const rawThumb = page.thumbnail?.source;
      const imageUrl = isSafeImageUrl(rawThumb) ? rawThumb : undefined;
      return {
        title,
        reply: formatWikiForAge(title, extract, ageGroup, options.animalName),
        imageUrl,
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

/* ---------- localStorage helpers ---------- */

export function loadSavedMemory(): SavedMemoryEntry[] {
  try {
    const raw = localStorage.getItem(MEMORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedMemoryEntry =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.question === 'string' &&
        typeof item.answer === 'string'
    );
  } catch {
    return [];
  }
}

export function saveMemoryEntry(entry: Omit<SavedMemoryEntry, 'id' | 'createdAt'>): SavedMemoryEntry[] {
  const existing = loadSavedMemory();
  const qNorm = normalizeTurkish(entry.question);
  // Deduplicate by normalized question + animalId so memory stays tidy
  const filtered = existing.filter(
    (item) => !(normalizeTurkish(item.question) === qNorm && (item.animalId ?? '') === (entry.animalId ?? ''))
  );
  const nextItem: SavedMemoryEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: Date.now(),
  };
  const updated = [nextItem, ...filtered].slice(0, MAX_SAVED_ITEMS);
  try {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function deleteMemoryEntry(id: string): SavedMemoryEntry[] {
  const updated = loadSavedMemory().filter((item) => item.id !== id);
  try {
    localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function clearSavedMemory(): void {
  try {
    localStorage.removeItem(MEMORY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getProviderMeta(provider: AIProviderId): AIProviderMeta {
  if (provider === 'custom') {
    return AI_PROVIDERS.find((p) => p.id === 'openrouter') ?? AI_PROVIDERS[0];
  }
  return AI_PROVIDERS.find((p) => p.id === provider) ?? AI_PROVIDERS[0];
}

export function getDefaultAIConfig(provider: AIProviderId = 'gemini'): AIProviderConfig {
  const meta = getProviderMeta(provider);
  return {
    provider: meta.id,
    apiKey: '',
    model: meta.defaultModel,
    customBaseUrl: meta.id === 'openrouter' ? meta.defaultBaseUrl : '',
  };
}

export function buildConfigFromApiKey(apiKey: string): AIProviderConfig {
  const cleanedKey = sanitizeApiKey(apiKey);
  const detected = detectProviderFromKey(cleanedKey);
  if (detected) {
    const meta = getProviderMeta(detected.provider);
    return {
      provider: detected.provider,
      apiKey: cleanedKey,
      model: detected.model,
      customBaseUrl: detected.provider === 'openrouter' ? meta.defaultBaseUrl : '',
    };
  }
  return {
    ...getDefaultAIConfig('gemini'),
    apiKey: cleanedKey,
  };
}

const VALID_PROVIDER_IDS = new Set<AIProviderId>([
  'gemini',
  'nvidia',
  'openrouter',
  'groq',
  'anthropic',
  'openai',
  'custom',
]);

export function loadAIConfig(): AIProviderConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AIProviderConfig>;
      const apiKey = typeof parsed.apiKey === 'string' ? parsed.apiKey.trim() : '';
      const detected = detectProviderFromKey(apiKey);
      if (detected) {
        const meta = getProviderMeta(detected.provider);
        return {
          provider: detected.provider,
          apiKey,
          model: detected.model,
          customBaseUrl: detected.provider === 'openrouter' ? meta.defaultBaseUrl : '',
        };
      }
      const provider: AIProviderId =
        parsed.provider && VALID_PROVIDER_IDS.has(parsed.provider) ? parsed.provider : 'gemini';
      const meta = getProviderMeta(provider);
      return {
        provider,
        apiKey,
        model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model.trim() : meta.defaultModel,
        customBaseUrl: typeof parsed.customBaseUrl === 'string' && parsed.customBaseUrl.trim()
          ? parsed.customBaseUrl.trim()
          : provider === 'openrouter' || provider === 'custom'
            ? meta.defaultBaseUrl
            : '',
      };
    }
    // Backward compatibility with legacy Gemini-only storage key
    const legacyKey = (localStorage.getItem(API_KEY_STORAGE_KEY) ?? '').trim();
    return buildConfigFromApiKey(legacyKey);
  } catch {
    return getDefaultAIConfig('gemini');
  }
}

export function saveAIConfig(config: AIProviderConfig): void {
  const cleanedKey = config.apiKey.trim();
  const detected = detectProviderFromKey(cleanedKey);
  const resolved = detected ? buildConfigFromApiKey(cleanedKey) : config;
  const meta = getProviderMeta(resolved.provider);
  const cleaned: AIProviderConfig = {
    provider: meta.id,
    apiKey: cleanedKey,
    model: detected ? detected.model : resolved.model.trim() || meta.defaultModel,
    customBaseUrl:
      resolved.customBaseUrl.trim() ||
      (meta.id === 'openrouter' || meta.id === 'custom' ? meta.defaultBaseUrl : ''),
  };
  try {
    localStorage.setItem(AI_CONFIG_STORAGE_KEY, JSON.stringify(cleaned));
    if (cleaned.provider === 'gemini' && cleaned.apiKey) {
      localStorage.setItem(API_KEY_STORAGE_KEY, cleaned.apiKey);
    } else if (!cleaned.apiKey) {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function clearAIConfigKey(): AIProviderConfig {
  const current = loadAIConfig();
  const next = { ...current, apiKey: '' };
  saveAIConfig(next);
  try {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return next;
}

export function loadApiKey(): string {
  return loadAIConfig().apiKey;
}

export function saveApiKey(key: string): void {
  const current = loadAIConfig();
  saveAIConfig({ ...current, apiKey: key });
}

export function clearApiKey(): void {
  clearAIConfigKey();
}

/* ---------- Live Multi-Provider AI calls (client-side optional) ---------- */

function getAgeSystemPrompt(ageGroup: AgeGroup): string {
  switch (ageGroup) {
    case '0-1':
      return 'Çocuk 0-1 yaşında bir bebek. Çok kısa, yumuşak, ritmik 1 cümle kur. Ses taklitleri ("cee-ee!", "miyav!", "püüt!") kullan.';
    case '1-2':
      return 'Çocuk 1-2 yaşında. Çok basit 1-2 kısa cümle kur. Renk, ses veya basit hareket öner.';
    case '2-3':
      return 'Çocuk 2-3 yaşında. Eğlenceli, sıcak ve merak uyandıran en fazla 2 kısa cümle kur.';
    case '3-4':
    default:
      return 'Çocuk 3-4 yaşında. Sıcak, öğretici ve hayal gücünü destekleyen en fazla 2 kısa cümle kur.';
  }
}

export function parseLabeledAIReply(rawText: string): { visualLabel?: string; reply: string } {
  const trimmed = rawText.replace(/\*\*/g, '').trim();
  const match = trimmed.match(/^\[\s*(?:ETİKET|ETIKET)\s*:\s*([^\]]{1,28})\s*\]\s*/i);
  if (match) {
    const label = match[1].trim();
    const rest = trimmed.slice(match[0].length).trim();
    return {
      visualLabel: label || undefined,
      reply: rest || label,
    };
  }
  return { reply: trimmed };
}

export function buildChatCompletionsUrl(provider: AIProviderId, customBaseUrl = ''): string | null {
  if (provider === 'openai') return 'https://api.openai.com/v1/chat/completions';
  if (provider === 'nvidia') return 'https://integrate.api.nvidia.com/v1/chat/completions';
  if (provider === 'groq') return 'https://api.groq.com/openai/v1/chat/completions';
  if (provider === 'openrouter') return 'https://openrouter.ai/api/v1/chat/completions';
  if (provider === 'custom') {
    const base = (customBaseUrl || 'https://openrouter.ai/api/v1').trim().replace(/\/+$/, '');
    if (!base.startsWith('https://')) return null;
    if (base.endsWith('/chat/completions')) return base;
    return `${base}/chat/completions`;
  }
  return null;
}

function extractTextFromInteraction(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as {
    output_text?: unknown;
    steps?: Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>;
  };
  if (typeof obj.output_text === 'string' && obj.output_text.trim()) {
    return obj.output_text.trim();
  }
  if (Array.isArray(obj.steps)) {
    const parts: string[] = [];
    for (const step of obj.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'text' && typeof block.text === 'string') {
            parts.push(block.text);
          }
        }
      }
    }
    return parts.join('').trim();
  }
  return '';
}

function extractTextFromChatCompletion(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as {
    choices?: Array<{ message?: { content?: unknown } }>;
  };
  const content = obj.choices?.[0]?.message?.content;
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim();
  }
  return '';
}

function extractTextFromGeminiContent(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: unknown }> };
    }>;
  };
  const parts = obj.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .map((p) => (p && typeof p.text === 'string' ? p.text : ''))
    .join('')
    .trim();
}

function extractTextFromAnthropic(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const obj = payload as {
    content?: Array<{ type?: string; text?: unknown }>;
  };
  if (!Array.isArray(obj.content)) return '';
  return obj.content
    .filter((b) => b?.type === 'text' && typeof b.text === 'string')
    .map((b) => b.text as string)
    .join('')
    .trim();
}

export class AIRequestError extends Error {
  kind: 'http' | 'cors_or_network' | 'timeout' | 'empty';
  status?: number;
  detail?: string;

  constructor(
    kind: 'http' | 'cors_or_network' | 'timeout' | 'empty',
    message: string,
    options: { status?: number; detail?: string } = {}
  ) {
    super(message);
    this.name = 'AIRequestError';
    this.kind = kind;
    this.status = options.status;
    this.detail = options.detail;
  }
}

async function readErrorDetail(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return '';
    try {
      const json = JSON.parse(text) as { error?: { message?: string } | string; message?: string };
      if (typeof json.error === 'string') return json.error.slice(0, 140);
      if (json.error && typeof json.error === 'object' && typeof json.error.message === 'string') {
        return json.error.message.slice(0, 140);
      }
      if (typeof json.message === 'string') return json.message.slice(0, 140);
    } catch {
      return text.slice(0, 140).trim();
    }
    return '';
  } catch {
    return '';
  }
}

function classifyFetchError(err: unknown): AIRequestError {
  if (err instanceof AIRequestError) return err;
  if (err && typeof err === 'object' && (err as { name?: string }).name === 'AbortError') {
    return new AIRequestError('timeout', 'Request timed out');
  }
  const msg = err instanceof Error ? err.message : String(err);
  return new AIRequestError('cors_or_network', msg, { detail: msg });
}

export function formatAIErrorForParent(err: unknown, provider: AIProviderId): string {
  const meta = getProviderMeta(provider);
  const classified = classifyFetchError(err);

  if (classified.kind === 'timeout') {
    return 'Yanıt süresi doldu (12 sn). Bağlantınız yavaş olabilir, tekrar deneyin.';
  }
  if (classified.kind === 'empty') {
    return `${meta.label} boş yanıt döndürdü. Lütfen tekrar deneyin.`;
  }
  if (classified.kind === 'http') {
    const s = classified.status;
    if (s === 401 || s === 403) {
      return `${meta.label} anahtarı geçersiz veya yetkisiz (HTTP ${s}). Anahtarı eksik kopyalamadığınızdan emin olun.`;
    }
    if (s === 404) {
      return `${meta.label} modeli bulunamadı (HTTP 404). Anahtarınızla bu modele erişim olmayabilir.`;
    }
    if (s === 429) {
      return `${meta.label} kota veya hız sınırına ulaşıldı (HTTP 429). Biraz bekleyip tekrar deneyin.`;
    }
    const detail = classified.detail ? ` (${classified.detail})` : '';
    return `${meta.label} isteği reddetti (HTTP ${s ?? '?'})${detail}.`;
  }

  // cors_or_network
  if (provider === 'nvidia') {
    return 'Tarayıcı güvenlik (CORS) kısıtı nedeniyle NVIDIA NIM anahtarı doğrudan telefondan çalışmaz. Google Gemini (AIza... / AQ....), OpenRouter (sk-or-...) veya Anthropic (sk-ant-...) kullanabilirsiniz.';
  }
  if (provider === 'openai' || provider === 'groq') {
    return `Tarayıcı güvenlik (CORS) veya ağ engeli nedeniyle ${meta.label} bağlantısı kurulamadı. Google Gemini (AIza... / AQ....) anahtarı telefondan doğrudan çalışır.`;
  }
  return `${meta.label} sunucusuna ulaşılamadı. Tarayıcı eklentisi, reklam engelleyici veya ağ kısıtı olabilir.`;
}

async function sendGeminiGenerateContent(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  prompt: string;
  includeThinkingBudget: boolean;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const fetchFn = params.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 12000) : null;
  const modelId = encodeURIComponent(params.model);
  const url = `${GEMINI_API_BASE_URL}/${modelId}:generateContent?key=${encodeURIComponent(params.apiKey)}`;
  const generationConfig: Record<string, unknown> = params.includeThinkingBudget
    ? { maxOutputTokens: 256, temperature: 0.65, thinkingConfig: { thinkingBudget: 0 } }
    : { maxOutputTokens: 512, temperature: 0.65 };

  try {
    let res: Response;
    try {
      res = await fetchFn(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: params.systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: params.prompt }],
            },
          ],
          generationConfig,
        }),
        signal: controller?.signal,
      });
    } catch (err) {
      throw classifyFetchError(err);
    }

    if (!res.ok) {
      const detail = await readErrorDetail(res);
      throw new AIRequestError('http', `HTTP ${res.status}`, { status: res.status, detail });
    }
    const data = await res.json();
    const reply = extractTextFromGeminiContent(data) || extractTextFromInteraction(data);
    if (!reply) throw new AIRequestError('empty', 'Empty reply');
    return reply;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function callGeminiDirect(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  prompt: string;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const primaryModel = params.model || 'gemini-2.5-flash';
  const useThinkingZero = primaryModel.includes('2.5');
  try {
    return await sendGeminiGenerateContent({
      apiKey: params.apiKey,
      model: primaryModel,
      systemInstruction: params.systemInstruction,
      prompt: params.prompt,
      includeThinkingBudget: useThinkingZero,
      fetchImpl: params.fetchImpl,
    });
  } catch (err) {
    const classified = classifyFetchError(err);
    // Retry once without thinkingConfig if provider rejects that field (HTTP 400) or returned empty text
    if (
      useThinkingZero &&
      ((classified.kind === 'http' && classified.status === 400 && /thinking/i.test(classified.detail ?? '')) ||
        classified.kind === 'empty')
    ) {
      return sendGeminiGenerateContent({
        apiKey: params.apiKey,
        model: primaryModel,
        systemInstruction: params.systemInstruction,
        prompt: params.prompt,
        includeThinkingBudget: false,
        fetchImpl: params.fetchImpl,
      });
    }
    // Fallback to gemini-2.0-flash if gemini-2.5-flash returns 404 for this key/region
    if (classified.kind === 'http' && classified.status === 404 && primaryModel !== 'gemini-2.0-flash') {
      return sendGeminiGenerateContent({
        apiKey: params.apiKey,
        model: 'gemini-2.0-flash',
        systemInstruction: params.systemInstruction,
        prompt: params.prompt,
        includeThinkingBudget: false,
        fetchImpl: params.fetchImpl,
      });
    }
    throw classified;
  }
}

async function callAnthropicDirect(params: {
  apiKey: string;
  model: string;
  systemInstruction: string;
  prompt: string;
  fetchImpl?: typeof fetch;
}): Promise<string> {
  const fetchFn = params.fetchImpl ?? fetch;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeout = controller ? setTimeout(() => controller.abort(), 12000) : null;
  try {
    let res: Response;
    try {
      res = await fetchFn(ANTHROPIC_MESSAGES_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': params.apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: params.model || 'claude-3-5-haiku-latest',
          max_tokens: 180,
          system: params.systemInstruction,
          messages: [{ role: 'user', content: params.prompt }],
        }),
        signal: controller?.signal,
      });
    } catch (err) {
      throw classifyFetchError(err);
    }
    if (!res.ok) {
      const detail = await readErrorDetail(res);
      throw new AIRequestError('http', `HTTP ${res.status}`, { status: res.status, detail });
    }
    const data = await res.json();
    const reply = extractTextFromAnthropic(data);
    if (!reply) throw new AIRequestError('empty', 'Empty reply');
    return reply;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

async function callOpenAICompatibleDirect(params: {
  provider: AIProviderId;
  apiKey: string;
  model: string;
  customBaseUrl: string;
  systemInstruction: string;
  prompt: string;
  fetchImpl?: typeof fetch;
  onResolvedModel?: (model: string) => void;
}): Promise<string> {
  const endpoint = buildChatCompletionsUrl(params.provider, params.customBaseUrl);
  if (!endpoint) throw new AIRequestError('http', 'Invalid endpoint URL', { status: 400 });
  const fetchFn = params.fetchImpl ?? fetch;
  const meta = getProviderMeta(params.provider);

  const runOnce = async (modelToUse: string): Promise<string> => {
    params.onResolvedModel?.(modelToUse);
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeout = controller ? setTimeout(() => controller.abort(), 12000) : null;
    try {
      let res: Response;
      try {
        res = await fetchFn(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${params.apiKey}`,
          },
          body: JSON.stringify({
            model: modelToUse,
            messages: [
              { role: 'system', content: params.systemInstruction },
              { role: 'user', content: params.prompt },
            ],
            max_tokens: 180,
            temperature: 0.65,
          }),
          signal: controller?.signal,
        });
      } catch (err) {
        throw classifyFetchError(err);
      }
      if (!res.ok) {
        const detail = await readErrorDetail(res);
        throw new AIRequestError('http', `HTTP ${res.status}`, { status: res.status, detail });
      }
      const data = await res.json();
      const reply = extractTextFromChatCompletion(data);
      if (!reply) throw new AIRequestError('empty', 'Empty reply');
      return reply;
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  };

  if (params.provider === 'groq') {
    const activeModel = await resolveGroqActiveModel(params.apiKey, fetchFn);
    try {
      return await runOnce(activeModel);
    } catch (err) {
      const classified = classifyFetchError(err);
      const isModelIssue =
        classified.kind === 'http' &&
        (classified.status === 404 ||
          (classified.status === 400 && /model|decommission|not found/i.test(classified.detail ?? '')));
      if (isModelIssue) {
        clearGroqModelCache(params.apiKey);
        const refreshedModel = await resolveGroqActiveModel(params.apiKey, fetchFn, { forceRefresh: true });
        if (refreshedModel !== activeModel) {
          return runOnce(refreshedModel);
        }
      }
      throw classified;
    }
  }

  const chosenModel = params.model && params.model !== 'Otomatik aktif model' ? params.model : meta.defaultModel;
  return runOnce(chosenModel);
}

async function callConfiguredProvider(params: {
  config: AIProviderConfig;
  systemInstruction: string;
  prompt: string;
  fetchImpl?: typeof fetch;
  onResolvedModel?: (model: string) => void;
}): Promise<string> {
  if (params.config.provider === 'gemini') {
    params.onResolvedModel?.(params.config.model || 'gemini-2.5-flash');
    return callGeminiDirect({
      apiKey: params.config.apiKey,
      model: params.config.model,
      systemInstruction: params.systemInstruction,
      prompt: params.prompt,
      fetchImpl: params.fetchImpl,
    });
  }
  if (params.config.provider === 'anthropic') {
    params.onResolvedModel?.(params.config.model || 'claude-3-5-haiku-latest');
    return callAnthropicDirect({
      apiKey: params.config.apiKey,
      model: params.config.model,
      systemInstruction: params.systemInstruction,
      prompt: params.prompt,
      fetchImpl: params.fetchImpl,
    });
  }
  return callOpenAICompatibleDirect({
    provider: params.config.provider,
    apiKey: params.config.apiKey,
    model: params.config.model,
    customBaseUrl: params.config.customBaseUrl,
    systemInstruction: params.systemInstruction,
    prompt: params.prompt,
    fetchImpl: params.fetchImpl,
    onResolvedModel: params.onResolvedModel,
  });
}

export async function testAIProviderConfig(
  config: AIProviderConfig,
  fetchImpl?: typeof fetch
): Promise<{ ok: boolean; message: string; resolvedModel?: string }> {
  const cleanedKey = sanitizeApiKey(config.apiKey);
  if (!cleanedKey) {
    return { ok: false, message: 'Lütfen önce geçerli bir API anahtarı girin.' };
  }
  const detected = detectProviderFromKey(cleanedKey);
  if (!detected && config.provider !== 'custom') {
    return {
      ok: false,
      message: 'Anahtar ön eki tanınamadı (AIza, AQ., nvapi-, sk-or-, gsk_, sk-ant-, sk-).',
    };
  }
  const resolvedConfig = detected ? buildConfigFromApiKey(cleanedKey) : { ...config, apiKey: cleanedKey };
  if (resolvedConfig.provider === 'custom' && !buildChatCompletionsUrl('custom', resolvedConfig.customBaseUrl)) {
    return { ok: false, message: 'Özel API adresi https:// ile başlamalıdır.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, message: 'Telefon internete bağlı görünmüyor. Wi-Fi veya mobil veriyi kontrol edin.' };
  }
  let usedModel = resolvedConfig.model;
  try {
    await callConfiguredProvider({
      config: resolvedConfig,
      systemInstruction: 'Sadece Merhaba yaz.',
      prompt: 'Merhaba',
      fetchImpl,
      onResolvedModel: (m) => {
        usedModel = m;
      },
    });
    const meta = getProviderMeta(resolvedConfig.provider);
    return {
      ok: true,
      message: `${meta.label} (${usedModel}) bağlantısı başarılı!`,
      resolvedModel: usedModel,
    };
  } catch (err) {
    return {
      ok: false,
      message: formatAIErrorForParent(err, resolvedConfig.provider),
    };
  }
}

export async function testGeminiApiKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  return testAIProviderConfig(buildConfigFromApiKey(apiKey));
}

export interface DualModeAIRequest {
  message: string;
  childName: string;
  ageGroup: AgeGroup;
  history?: { role: 'user' | 'assistant'; text: string }[];
  animal?: {
    id: string;
    name: string;
    species: string;
    soundLabel: string;
    shortDesc: string;
  };
  isGreeting?: boolean;
}

export interface DualModeAIResult {
  reply: string;
  visual: VisualBadge;
  source: AIProviderId | 'wikipedia' | 'memory' | 'offline';
}

export interface DualModeAIDeps {
  apiKey?: string;
  aiConfig?: AIProviderConfig;
  isOnline?: boolean;
  savedMemory?: SavedMemoryEntry[];
  fetchImpl?: typeof fetch;
  persistMemory?: (entry: Omit<SavedMemoryEntry, 'id' | 'createdAt'>) => void;
}

export async function askDualModeAI(
  req: DualModeAIRequest,
  deps: DualModeAIDeps = {}
): Promise<DualModeAIResult> {
  const baseConfig = deps.aiConfig ?? loadAIConfig();
  const rawKey = (deps.apiKey !== undefined ? deps.apiKey : baseConfig.apiKey).trim();
  const detected = detectProviderFromKey(rawKey);
  const activeConfig: AIProviderConfig = detected
    ? buildConfigFromApiKey(rawKey)
    : { ...baseConfig, apiKey: rawKey };
  const isOnline = deps.isOnline !== undefined
    ? deps.isOnline
    : typeof navigator === 'undefined'
      ? false
      : navigator.onLine;
  const savedMemory = deps.savedMemory ?? loadSavedMemory();
  const persistMemory = deps.persistMemory ?? ((entry) => {
    saveMemoryEntry(entry);
  });

  // 1. If online & parent configured an optional API key, call the selected provider directly!
  if (isOnline && activeConfig.apiKey) {
    try {
      const personaHeader = req.animal
        ? `Sen "${req.animal.name}" adlı ${req.animal.species}sin (${req.animal.shortDesc}). Şu an telefonda "${req.childName}" ile konuşuyorsun. Ara sıra doğal olarak "${req.animal.soundLabel}" sesini kullan.`
        : `Sen "${req.childName}" adlı çocuğun en tatlı, güvenli ve öğretici oyun arkadaşısın (Baykuş Bilge).`;

      const systemInstruction = [
        personaHeader,
        'Sadece Türkçe konuş.',
        getAgeSystemPrompt(req.ageGroup),
        req.isGreeting
          ? 'Sadece sıcak bir selam ver.'
          : 'Yanıtının en başına mutlaka tek veya iki kelimelik büyük harfli görsel etiketini "[ETİKET: KELİME]" biçiminde ekle (örneğin [ETİKET: ASLAN] veya [ETİKET: KIRMIZI ELMA]). Hemen ardından en fazla 1-2 kısa cümle yaz.',
        'Güvenlik: Asla korkutucu, şiddet içeren, olumsuz veya yetişkin konularından bahsetme. Markdown, yıldız işareti veya liste kullanma. Sesli okunmaya uygun doğal konuşma dili kullan.',
      ].join(' ');

      const historyText = (req.history ?? [])
        .slice(-6)
        .map((h) => `${h.role === 'user' ? req.childName : req.animal?.name ?? 'Bilge'}: ${h.text.slice(0, 180)}`)
        .join('\n');

      const prompt = req.isGreeting && req.animal
        ? `Telefon çaldı ve ${req.childName} açtı! Ona adıyla seslenip "${req.animal.soundLabel}" diyerek çok sıcak ve kısa bir açılış selamı ver.`
        : historyText
          ? `Önceki kısa sohbet:\n${historyText}\n\n${req.childName}: ${req.message}\n\nKısa ve tatlı bir yanıt ver:`
          : `${req.childName}: "${req.message}". Kısa, sıcak ve yaşına uygun yanıt ver.`;

      const rawReply = await callConfiguredProvider({
        config: activeConfig,
        systemInstruction,
        prompt,
        fetchImpl: deps.fetchImpl,
      });

      const parsed = parseLabeledAIReply(rawReply);
      const visual = resolveVisualBadge(req.message, parsed.reply, {
        explicitLabel: parsed.visualLabel,
        animalId: req.animal?.id,
      });

      if (!req.isGreeting && req.message.trim()) {
        persistMemory({
          question: req.message.trim(),
          answer: parsed.reply,
          ageGroup: req.ageGroup,
          animalId: req.animal?.id,
          visual,
        });
      }

      return { reply: parsed.reply, visual, source: activeConfig.provider };
    } catch {
      // Smoothly fall through to local memory / Wikipedia / offline bank without error!
    }
  }

  // Greeting shortcut (instant, warm, character-authentic)
  if (req.isGreeting && req.animal) {
    const localGreeting = findBestLocalAnswer(req.message, req.ageGroup, savedMemory, OFFLINE_QA_BANK, {
      animalId: req.animal.id,
      isGreeting: true,
    });
    const text = req.childName && !localGreeting.reply.includes(req.childName)
      ? localGreeting.reply.replace('Merhaba', `Merhaba ${req.childName}`)
      : localGreeting.reply;
    return {
      reply: text,
      visual: resolveVisualBadge(req.animal.species, text, { animalId: req.animal.id }),
      source: localGreeting.source,
    };
  }

  // 2. Check saved localStorage memory FIRST (instant & works completely offline)
  const memoryMatch = findSavedMemoryMatch(req.message, req.ageGroup, savedMemory, req.animal?.id);
  if (memoryMatch) {
    return {
      reply: memoryMatch.answer,
      visual: memoryMatch.visual ?? resolveVisualBadge(req.message, memoryMatch.answer, { animalId: req.animal?.id }),
      source: 'memory',
    };
  }

  // 3. Phone-call animal keyword phrases (e.g., "havuç", "miyav", "şarkı söyle")
  const animalKeywordReply = findAnimalKeywordReply(req.message, req.animal?.id);
  if (animalKeywordReply) {
    return {
      reply: animalKeywordReply,
      visual: resolveVisualBadge(req.message, animalKeywordReply, { animalId: req.animal?.id }),
      source: 'offline',
    };
  }

  // 4. Built-in conversational / exact curated toddler questions (riddles, lullabies, games)
  const bankMatch = findOfflineBankMatch(req.message, req.ageGroup, OFFLINE_QA_BANK);
  if (bankMatch && (bankMatch.score >= 40 || isConversationalPrompt(req.message))) {
    return {
      reply: bankMatch.entry.answer,
      visual: resolveVisualBadge(req.message, bankMatch.entry.answer, {
        animalId: bankMatch.entry.animalId ?? req.animal?.id,
      }),
      source: 'offline',
    };
  }

  // 5. Keyless Online Learning Engine: free Turkish Wikipedia + Wikimedia Commons thumbnail
  if (isOnline && req.message.trim()) {
    const wiki = await fetchTurkishWikipediaAnswer(req.message, req.ageGroup, {
      animalName: req.animal?.name,
      fetchImpl: deps.fetchImpl,
    });
    if (wiki) {
      const visual = resolveVisualBadge(req.message, wiki.reply, {
        wikiTitle: wiki.title,
        wikiImageUrl: wiki.imageUrl,
        animalId: req.animal?.id,
      });
      persistMemory({
        question: req.message.trim(),
        answer: wiki.reply,
        ageGroup: req.ageGroup,
        animalId: req.animal?.id,
        visual,
      });
      return { reply: wiki.reply, visual, source: 'wikipedia' };
    }
  }

  // 6. Seamless offline / not-found fallback from built-in age-appropriate pool
  if (bankMatch) {
    return {
      reply: bankMatch.entry.answer,
      visual: resolveVisualBadge(req.message, bankMatch.entry.answer, {
        animalId: bankMatch.entry.animalId ?? req.animal?.id,
      }),
      source: 'offline',
    };
  }

  const fallbackText = getGeneralFallback(req.ageGroup, req.animal?.id);
  return {
    reply: fallbackText,
    visual: resolveVisualBadge(req.message, fallbackText, { animalId: req.animal?.id }),
    source: 'offline',
  };
}
