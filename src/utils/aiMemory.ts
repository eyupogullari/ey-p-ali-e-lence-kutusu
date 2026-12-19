import type { AgeGroup } from '../data/animals';
import {
  ANIMAL_OFFLINE_REPLIES,
  OFFLINE_QA_BANK,
  pickRandom,
  type OfflineQAEntry,
} from '../data/offlineKnowledge';

export interface SavedMemoryEntry {
  id: string;
  question: string;
  answer: string;
  ageGroup: AgeGroup;
  animalId?: string;
  createdAt: number;
}

export const MEMORY_STORAGE_KEY = 'eyup_ali_ai_memory_v1';
export const API_KEY_STORAGE_KEY = 'eyup_ali_gemini_key_v1';
const GEMINI_INTERACTIONS_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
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
}

export async function fetchTurkishWikipediaAnswer(
  question: string,
  ageGroup: AgeGroup,
  options: { animalName?: string; fetchImpl?: typeof fetch } = {}
): Promise<{ title: string; reply: string } | null> {
  const searchQuery = extractWikiSearchQuery(question);
  if (!searchQuery) return null;

  const fetchFn = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  if (!fetchFn) return null;

  const url =
    `${TR_WIKIPEDIA_API_URL}?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(searchQuery)}` +
    `&gsrlimit=3&gsrnamespace=0&prop=extracts&exintro=1&explaintext=1&exsentences=3` +
    `&redirects=1&format=json&origin=*`;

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
      return {
        title,
        reply: formatWikiForAge(title, extract, ageGroup, options.animalName),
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

export function loadApiKey(): string {
  try {
    return (localStorage.getItem(API_KEY_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveApiKey(key: string): void {
  const cleaned = key.trim();
  try {
    if (!cleaned) {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    } else {
      localStorage.setItem(API_KEY_STORAGE_KEY, cleaned);
    }
  } catch {
    // Ignore
  }
}

export function clearApiKey(): void {
  try {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/* ---------- Live Gemini REST call (client-side dual-mode) ---------- */

function getAgeSystemPrompt(ageGroup: AgeGroup): string {
  switch (ageGroup) {
    case '0-1':
      return 'Çocuk 0-1 yaşında bir bebek. Çok kısa, yumuşak, ritmik 1 cümle kur. Ses taklitleri ("cee-ee!", "miyav!", "püüt!") kullan.';
    case '1-2':
      return 'Çocuk 1-2 yaşında. Çok basit 1-2 kısa cümle kur. Renk, ses veya basit hareket öner.';
    case '2-3':
      return 'Çocuk 2-3 yaşında. Eğlenceli, sıcak ve merak uyandıran 2 kısa cümle kur. Bazen kolay bir soru sor.';
    case '3-4':
    default:
      return 'Çocuk 3-4 yaşında. Sıcak, öğretici ve hayal gücünü destekleyen 2-3 kısa cümle kur. Küçük bir keşif bilgisi veya bilmece ekleyebilirsin.';
  }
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

async function callGeminiDirect(params: {
  apiKey: string;
  systemInstruction: string;
  prompt: string;
}): Promise<string> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(GEMINI_INTERACTIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': params.apiKey,
      },
      body: JSON.stringify({
        model: 'gemini-helium',
        input: params.prompt,
        system_instruction: params.systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    const reply = extractTextFromInteraction(data);
    if (!reply) throw new Error('Empty reply');
    return reply;
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function testGeminiApiKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  const cleaned = apiKey.trim();
  if (!cleaned) {
    return { ok: false, message: 'Lütfen önce geçerli bir Gemini API anahtarı girin.' };
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, message: 'Test için internet bağlantısı gerekiyor.' };
  }
  try {
    await callGeminiDirect({
      apiKey: cleaned,
      systemInstruction: 'Sadece "Merhaba!" yaz.',
      prompt: 'Test',
    });
    return { ok: true, message: 'Bağlantı başarılı! Canlı yapay zeka aktif.' };
  } catch {
    return {
      ok: false,
      message: 'Anahtar doğrulanamadı. Lütfen anahtarınızı ve internet bağlantınızı kontrol edin.',
    };
  }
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
  source: 'gemini' | 'wikipedia' | 'memory' | 'offline';
}

export interface DualModeAIDeps {
  apiKey?: string;
  isOnline?: boolean;
  savedMemory?: SavedMemoryEntry[];
  fetchImpl?: typeof fetch;
  persistMemory?: (entry: Omit<SavedMemoryEntry, 'id' | 'createdAt'>) => void;
}

export async function askDualModeAI(
  req: DualModeAIRequest,
  deps: DualModeAIDeps = {}
): Promise<DualModeAIResult> {
  const apiKey = (deps.apiKey !== undefined ? deps.apiKey : loadApiKey()).trim();
  const isOnline = deps.isOnline !== undefined
    ? deps.isOnline
    : typeof navigator === 'undefined'
      ? false
      : navigator.onLine;
  const savedMemory = deps.savedMemory ?? loadSavedMemory();
  const persistMemory = deps.persistMemory ?? ((entry) => {
    saveMemoryEntry(entry);
  });

  // 1. If online & parent configured an optional Gemini API key, ask Gemini directly!
  if (isOnline && apiKey) {
    try {
      const personaHeader = req.animal
        ? `Sen "${req.animal.name}" adlı ${req.animal.species}sin (${req.animal.shortDesc}). Şu an telefonda "${req.childName}" ile konuşuyorsun. Ara sıra doğal olarak "${req.animal.soundLabel}" sesini kullan.`
        : `Sen "${req.childName}" adlı çocuğun en tatlı, güvenli ve öğretici oyun arkadaşısın (Baykuş Bilge).`;

      const systemInstruction = [
        personaHeader,
        'Sadece Türkçe konuş.',
        getAgeSystemPrompt(req.ageGroup),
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

      const reply = await callGeminiDirect({
        apiKey,
        systemInstruction,
        prompt,
      });

      // Save every new non-greeting Q&A pair into phone's localStorage memory
      if (!req.isGreeting && req.message.trim()) {
        persistMemory({
          question: req.message.trim(),
          answer: reply,
          ageGroup: req.ageGroup,
          animalId: req.animal?.id,
        });
      }

      return { reply, source: 'gemini' };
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
    if (req.childName && !localGreeting.reply.includes(req.childName)) {
      return {
        reply: localGreeting.reply.replace('Merhaba', `Merhaba ${req.childName}`),
        source: localGreeting.source,
      };
    }
    return localGreeting;
  }

  // 2. Check saved localStorage memory FIRST (instant & works completely offline)
  const memoryMatch = findSavedMemoryMatch(req.message, req.ageGroup, savedMemory, req.animal?.id);
  if (memoryMatch) {
    return { reply: memoryMatch.answer, source: 'memory' };
  }

  // 3. Phone-call animal keyword phrases (e.g., "havuç", "miyav", "şarkı söyle")
  const animalKeywordReply = findAnimalKeywordReply(req.message, req.animal?.id);
  if (animalKeywordReply) {
    return { reply: animalKeywordReply, source: 'offline' };
  }

  // 4. Built-in conversational / exact curated toddler questions (riddles, lullabies, games)
  const bankMatch = findOfflineBankMatch(req.message, req.ageGroup, OFFLINE_QA_BANK);
  if (bankMatch && (bankMatch.score >= 40 || isConversationalPrompt(req.message))) {
    return { reply: bankMatch.entry.answer, source: 'offline' };
  }

  // 5. Keyless Online Learning Engine: free Turkish Wikipedia public API (when online & no API key)
  if (isOnline && req.message.trim()) {
    const wiki = await fetchTurkishWikipediaAnswer(req.message, req.ageGroup, {
      animalName: req.animal?.name,
      fetchImpl: deps.fetchImpl,
    });
    if (wiki) {
      persistMemory({
        question: req.message.trim(),
        answer: wiki.reply,
        ageGroup: req.ageGroup,
        animalId: req.animal?.id,
      });
      return { reply: wiki.reply, source: 'wikipedia' };
    }
  }

  // 6. Seamless offline / not-found fallback from built-in age-appropriate pool
  if (bankMatch) {
    return { reply: bankMatch.entry.answer, source: 'offline' };
  }

  return { reply: getGeneralFallback(req.ageGroup, req.animal?.id), source: 'offline' };
}
