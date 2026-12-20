import { ANIMALS } from '../data/animals';

export interface VisualBadge {
  label: string;
  emoji?: string;
  imageUrl?: string;
  bgColor: string;
  accentColor: string;
}

interface ConceptDef {
  label: string;
  keywords: string[];
  emoji: string;
  bgColor: string;
  accentColor: string;
  animalId?: string;
}

function normalizeForMatch(text: string): string {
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

export function toShortUpperTurkishLabel(raw: string): string {
  const cleaned = raw
    .replace(/\s*\([^()]*\)\s*/g, ' ')
    .replace(/[*_`#[\]]+/g, '')
    .replace(/[.,!?;:"'’]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return 'KEŞİF';
  const words = cleaned.split(' ').slice(0, 2);
  let label = words.join(' ');
  if (label.length > 20) {
    label = words[0].slice(0, 20);
  }
  return label.toLocaleUpperCase('tr-TR');
}

export function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (!trimmed.startsWith('https://')) return false;
  return !/\.(svg)(\?|$)/i.test(trimmed) || trimmed.includes('upload.wikimedia.org');
}

// Multi-word concepts come BEFORE single-word concepts so "KIRMIZI ELMA" beats "KIRMIZI"
const VISUAL_CONCEPTS: ConceptDef[] = [
  // Multi-word specific items
  { label: 'İTFAİYE ARACI', keywords: ['itfaiye araci', 'itfaiye'], emoji: '🚒', bgColor: '#FFE5E3', accentColor: '#D44139' },
  { label: 'POLİS ARABASI', keywords: ['polis arabasi', 'polis araci'], emoji: '🚓', bgColor: '#E3F0FF', accentColor: '#1E6FC2' },
  { label: 'KIRMIZI ELMA', keywords: ['kirmizi elma'], emoji: '🍎', bgColor: '#FFE5E3', accentColor: '#D44139' },
  { label: 'YEŞİL ELMA', keywords: ['yesil elma'], emoji: '🍏', bgColor: '#E6F7E9', accentColor: '#25803D' },
  { label: 'DİŞ FIRÇASI', keywords: ['dis fircasi', 'disler', 'dis firca', 'fircala'], emoji: '🪥', bgColor: '#E3F4FF', accentColor: '#2B8CEE' },
  { label: 'UĞUR BÖCEĞİ', keywords: ['ugur bocegi'], emoji: '🐞', bgColor: '#FFE5E3', accentColor: '#D44139' },
  { label: 'EL SALLA', keywords: ['el salla', 'alkis'], emoji: '👋', bgColor: '#FFF3CF', accentColor: '#C99400' },
  { label: 'CEE-EE!', keywords: ['cee ee', 'ceee', 'cee'], emoji: '🙈', bgColor: '#FFF3CF', accentColor: '#C99400' },

  // Core app animals (linked to storybook portraits!)
  { label: 'ASLAN', keywords: ['aslan', 'roaarr', 'kukre'], emoji: '🦁', bgColor: '#FFF3CF', accentColor: '#E8A317', animalId: 'leo' },
  { label: 'KEDİ', keywords: ['kedi', 'kedicik', 'pisi', 'miyav', 'mirlar', 'mirla'], emoji: '🐱', bgColor: '#E2F2FB', accentColor: '#3B95D1', animalId: 'pamuk' },
  { label: 'FİL', keywords: ['fil', 'hortum', 'puut', 'puuut'], emoji: '🐘', bgColor: '#DDF5EC', accentColor: '#2FA37A', animalId: 'dodo' },
  { label: 'TAVŞAN', keywords: ['tavsan', 'zipzip'], emoji: '🐰', bgColor: '#FDE9DF', accentColor: '#E8734A', animalId: 'zipzip' },
  { label: 'AYI', keywords: ['ayicik', 'ayi'], emoji: '🐻', bgColor: '#FBF1D6', accentColor: '#B67B3E', animalId: 'bal' },
  { label: 'BAYKUŞ', keywords: ['baykus', 'huhu'], emoji: '🦉', bgColor: '#EEE9FA', accentColor: '#6F58B8', animalId: 'bilge' },

  // More animals
  { label: 'PENGUEN', keywords: ['penguen'], emoji: '🐧', bgColor: '#E4F1FA', accentColor: '#2B8CEE' },
  { label: 'ZÜRAFA', keywords: ['zurafa'], emoji: '🦒', bgColor: '#FFF2D6', accentColor: '#C98A00' },
  { label: 'KÖPEK', keywords: ['kopek', 'hav hav', 'havhav'], emoji: '🐶', bgColor: '#FDEBD6', accentColor: '#B67B3E' },
  { label: 'İNEK', keywords: ['inek', 'mooo'], emoji: '🐮', bgColor: '#EEF5EC', accentColor: '#3B8A4F' },
  { label: 'ÖRDEK', keywords: ['ordek', 'vak vak'], emoji: '🦆', bgColor: '#FFF5CC', accentColor: '#C99400' },
  { label: 'ARI', keywords: ['ari', 'arilar', 'kovan'], emoji: '🐝', bgColor: '#FFF3CF', accentColor: '#C99400' },
  { label: 'BALIK', keywords: ['balik'], emoji: '🐟', bgColor: '#E1F3FF', accentColor: '#1E6FC2' },
  { label: 'YUNUS', keywords: ['yunus'], emoji: '🐬', bgColor: '#DEF2FF', accentColor: '#1E6FC2' },
  { label: 'KURBAĞA', keywords: ['kurbaga', 'vrak'], emoji: '🐸', bgColor: '#E4F7E6', accentColor: '#25803D' },
  { label: 'KELEBEK', keywords: ['kelebek'], emoji: '🦋', bgColor: '#F2EAFE', accentColor: '#6F58B8' },
  { label: 'KUŞ', keywords: ['kus', 'kuslar', 'cik cik', 'kanat'], emoji: '🐦', bgColor: '#E3F2FD', accentColor: '#2B8CEE' },
  { label: 'AT', keywords: ['atlar', 'midilli'], emoji: '🐴', bgColor: '#F6E8D8', accentColor: '#9C6234' },
  { label: 'KOYUN', keywords: ['koyun', 'kuzu'], emoji: '🐑', bgColor: '#F3F2EE', accentColor: '#6E5B4C' },
  { label: 'TAVUK', keywords: ['tavuk', 'civciv'], emoji: '🐔', bgColor: '#FFF4D9', accentColor: '#C99400' },
  { label: 'HOROZ', keywords: ['horoz'], emoji: '🐓', bgColor: '#FFE8DC', accentColor: '#D44139' },
  { label: 'MAYMUN', keywords: ['maymun'], emoji: '🐒', bgColor: '#F6E6D4', accentColor: '#9C6234' },
  { label: 'DİNOZOR', keywords: ['dinozor', 'trex'], emoji: '🦕', bgColor: '#E2F5E5', accentColor: '#25803D' },
  { label: 'KAPLUMBAĞA', keywords: ['kaplumbaga'], emoji: '🐢', bgColor: '#E2F5E5', accentColor: '#25803D' },
  { label: 'PANDA', keywords: ['panda'], emoji: '🐼', bgColor: '#F0F2F5', accentColor: '#3B2B1F' },
  { label: 'KOALA', keywords: ['koala'], emoji: '🐨', bgColor: '#EDF1F4', accentColor: '#5B6B76' },
  { label: 'KARINCA', keywords: ['karinca'], emoji: '🐜', bgColor: '#F6E8DD', accentColor: '#9C4F28' },
  { label: 'SİNCAP', keywords: ['sincap'], emoji: '🐿️', bgColor: '#FDE8D6', accentColor: '#B86228' },

  // Fruits & Food
  { label: 'ELMA', keywords: ['elma'], emoji: '🍎', bgColor: '#FFE5E3', accentColor: '#D44139' },
  { label: 'MUZ', keywords: ['muz'], emoji: '🍌', bgColor: '#FFF5CC', accentColor: '#C99400' },
  { label: 'ÇİLEK', keywords: ['cilek'], emoji: '🍓', bgColor: '#FFE4EB', accentColor: '#D44162' },
  { label: 'PORTAKAL', keywords: ['portakal', 'mandalina'], emoji: '🍊', bgColor: '#FFECD6', accentColor: '#D9731A' },
  { label: 'KARPUZ', keywords: ['karpuz'], emoji: '🍉', bgColor: '#FFE5E8', accentColor: '#D4414F' },
  { label: 'ÜZÜM', keywords: ['uzum'], emoji: '🍇', bgColor: '#F1E8FD', accentColor: '#6F42B8' },
  { label: 'HAVUÇ', keywords: ['havuc'], emoji: '🥕', bgColor: '#FFECD9', accentColor: '#D96B1A' },
  { label: 'BAL', keywords: ['bal', 'petek'], emoji: '🍯', bgColor: '#FFF3CC', accentColor: '#C98A00' },
  { label: 'SÜT', keywords: ['sut'], emoji: '🥛', bgColor: '#F0F6FC', accentColor: '#2B8CEE' },
  { label: 'MEYVE', keywords: ['meyve', 'vitamin'], emoji: '🥗', bgColor: '#E8F7E6', accentColor: '#25803D' },

  // Vehicles
  { label: 'AMBULANS', keywords: ['ambulans'], emoji: '🚑', bgColor: '#FFE7E6', accentColor: '#D44139' },
  { label: 'ARABA', keywords: ['araba', 'otomobil'], emoji: '🚗', bgColor: '#FFE6E3', accentColor: '#D44139' },
  { label: 'OTOBÜS', keywords: ['otobus'], emoji: '🚌', bgColor: '#FFF3CF', accentColor: '#C99400' },
  { label: 'TREN', keywords: ['tren', 'vagon'], emoji: '🚂', bgColor: '#E4F1FA', accentColor: '#1E6FC2' },
  { label: 'UÇAK', keywords: ['ucak'], emoji: '✈️', bgColor: '#E4F2FF', accentColor: '#1E6FC2' },
  { label: 'HELİKOPTER', keywords: ['helikopter'], emoji: '🚁', bgColor: '#E6F5EE', accentColor: '#25803D' },
  { label: 'GEMİ', keywords: ['gemi', 'vapur', 'tekne'], emoji: '🚢', bgColor: '#E1F2FF', accentColor: '#1E6FC2' },
  { label: 'BİSİKLET', keywords: ['bisiklet'], emoji: '🚲', bgColor: '#FFF0DE', accentColor: '#D9731A' },
  { label: 'KAMYON', keywords: ['kamyon'], emoji: '🚚', bgColor: '#E7F1FC', accentColor: '#1E6FC2' },
  { label: 'ROKET', keywords: ['roket', 'uzay'], emoji: '🚀', bgColor: '#EEE9FA', accentColor: '#6F58B8' },
  { label: 'TRAKTÖR', keywords: ['traktor'], emoji: '🚜', bgColor: '#E7F6E9', accentColor: '#25803D' },

  // Nature & Weather & Space
  { label: 'GÖKKUŞAĞI', keywords: ['gokkusagi'], emoji: '🌈', bgColor: '#EEF5FF', accentColor: '#6F58B8' },
  { label: 'GÜNEŞ', keywords: ['gunes'], emoji: '☀️', bgColor: '#FFF4C7', accentColor: '#C99400' },
  { label: 'AY', keywords: ['ay dede', 'ay ne zaman', 'dolunay', 'hilal'], emoji: '🌙', bgColor: '#EEEAFD', accentColor: '#5B48A8' },
  { label: 'YILDIZ', keywords: ['yildiz', 'yildizlar'], emoji: '⭐', bgColor: '#FFF5CC', accentColor: '#C99400' },
  { label: 'YAĞMUR', keywords: ['yagmur', 'damla'], emoji: '🌧️', bgColor: '#E3F0FA', accentColor: '#2B8CEE' },
  { label: 'BULUT', keywords: ['bulut', 'bulutlar'], emoji: '☁️', bgColor: '#EEF4FA', accentColor: '#5B7EA6' },
  { label: 'KAR', keywords: ['kardan', 'kar tanesi', 'kar yag'], emoji: '❄️', bgColor: '#E8F6FF', accentColor: '#2B8CEE' },
  { label: 'RÜZGAR', keywords: ['ruzgar', 'esinti'], emoji: '🌬️', bgColor: '#EAF5FA', accentColor: '#2B8CEE' },
  { label: 'GÖKYÜZÜ', keywords: ['gokyuzu'], emoji: '🌤️', bgColor: '#E3F2FF', accentColor: '#1E6FC2' },
  { label: 'DENİZ', keywords: ['deniz', 'okyanus'], emoji: '🌊', bgColor: '#DCF1FF', accentColor: '#1E6FC2' },
  { label: 'AĞAÇ', keywords: ['agac', 'yaprak', 'orman'], emoji: '🌳', bgColor: '#E5F5E7', accentColor: '#25803D' },
  { label: 'ÇİÇEK', keywords: ['cicek', 'cicekler', 'papatya', 'gul'], emoji: '🌸', bgColor: '#FFEAF2', accentColor: '#C94B7C' },
  { label: 'DÜNYA', keywords: ['dunya', 'gezegen'], emoji: '🌍', bgColor: '#E2F2FA', accentColor: '#1E6FC2' },
  { label: 'DAĞ', keywords: ['dag', 'tepe', 'volkan'], emoji: '⛰️', bgColor: '#EEECE6', accentColor: '#6E5B4C' },

  // Colors
  { label: 'KIRMIZI', keywords: ['kirmizi'], emoji: '🔴', bgColor: '#FFE5E3', accentColor: '#D44139' },
  { label: 'MAVİ', keywords: ['mavi'], emoji: '🔵', bgColor: '#E2F1FF', accentColor: '#1E6FC2' },
  { label: 'SARI', keywords: ['sari'], emoji: '🟡', bgColor: '#FFF5CC', accentColor: '#C99400' },
  { label: 'YEŞİL', keywords: ['yesil'], emoji: '🟢', bgColor: '#E4F7E6', accentColor: '#25803D' },
  { label: 'TURUNCU', keywords: ['turuncu'], emoji: '🟠', bgColor: '#FFECD6', accentColor: '#D96B1A' },
  { label: 'MOR', keywords: ['mor'], emoji: '🟣', bgColor: '#F1E8FD', accentColor: '#6F42B8' },

  // Everyday toddler concepts
  { label: 'SU', keywords: ['su ic', 'susadim', 'bardak'], emoji: '💧', bgColor: '#E1F3FF', accentColor: '#1E6FC2' },
  { label: 'UYKU', keywords: ['ninni', 'uyu', 'uyku', 'uyuruz'], emoji: '😴', bgColor: '#EEE9FA', accentColor: '#6F58B8' },
  { label: 'ŞARKI', keywords: ['sarki', 'muzik', 'dans'], emoji: '🎵', bgColor: '#FFE9F2', accentColor: '#C94B7C' },
  { label: 'MASAL', keywords: ['masal', 'hikaye', 'kitap'], emoji: '📖', bgColor: '#FFF2DC', accentColor: '#B67B3E' },
  { label: 'BİLMECE', keywords: ['bilmece'], emoji: '🧩', bgColor: '#EEE9FA', accentColor: '#6F58B8' },
  { label: 'SAYILAR', keywords: ['sayalim', 'kadar say', 'rakam'], emoji: '🔢', bgColor: '#E5F5E7', accentColor: '#25803D' },
  { label: 'BALON', keywords: ['balon'], emoji: '🎈', bgColor: '#FFE6E8', accentColor: '#D44139' },
  { label: 'TOP', keywords: ['top oyna', 'futbol'], emoji: '⚽', bgColor: '#EFF5F0', accentColor: '#25803D' },
  { label: 'TELEFON', keywords: ['telefon', 'ara'], emoji: '📱', bgColor: '#E3F2FF', accentColor: '#1E6FC2' },
  { label: 'ARKADAŞ', keywords: ['arkadas', 'paylas', 'sevgi', 'saril'], emoji: '💛', bgColor: '#FFF4CF', accentColor: '#C99400' },
  { label: 'BURUN', keywords: ['burun', 'burnum'], emoji: '👃', bgColor: '#FDECE3', accentColor: '#C96B42' },
];

function matchesKeyword(haystackNorm: string, keyword: string): boolean {
  const kw = normalizeForMatch(keyword);
  if (!kw) return false;
  if (kw.includes(' ')) {
    return haystackNorm.includes(kw);
  }
  const paddedHaystack = ` ${haystackNorm} `;
  if (paddedHaystack.includes(` ${kw} `)) return true;
  // Allow Turkish suffixes after >=3-char roots (e.g. "aslanlar" -> "aslan", "penguenler" -> "penguen")
  if (kw.length >= 3) {
    const words = haystackNorm.split(' ');
    return words.some((w) => w.startsWith(kw));
  }
  return false;
}

function conceptToBadge(def: ConceptDef, customLabel?: string, wikiImageUrl?: string): VisualBadge {
  const animal = def.animalId ? ANIMALS.find((a) => a.id === def.animalId) : undefined;
  const safeWikiImg = isSafeImageUrl(wikiImageUrl) ? wikiImageUrl : undefined;
  return {
    label: customLabel ? toShortUpperTurkishLabel(customLabel) : def.label,
    emoji: def.emoji,
    imageUrl: animal?.image ?? safeWikiImg,
    bgColor: def.bgColor,
    accentColor: def.accentColor,
  };
}

function findConceptInText(text: string): ConceptDef | null {
  const norm = normalizeForMatch(text);
  if (!norm) return null;
  for (const def of VISUAL_CONCEPTS) {
    if (def.keywords.some((kw) => matchesKeyword(norm, kw))) {
      return def;
    }
  }
  return null;
}

export function resolveVisualBadge(
  query: string,
  reply: string,
  options: {
    explicitLabel?: string;
    wikiTitle?: string;
    wikiImageUrl?: string;
    animalId?: string;
  } = {}
): VisualBadge {
  const { explicitLabel, wikiTitle, wikiImageUrl, animalId } = options;

  // 1. Check explicit AI-suggested label first (e.g. "[ETİKET: İTFAİYE ARACI]")
  if (explicitLabel && explicitLabel.trim()) {
    const matchInExplicit = findConceptInText(explicitLabel) ?? findConceptInText(query);
    if (matchInExplicit) {
      return conceptToBadge(matchInExplicit, explicitLabel, wikiImageUrl);
    }
    return {
      label: toShortUpperTurkishLabel(explicitLabel),
      emoji: '✨',
      imageUrl: isSafeImageUrl(wikiImageUrl) ? wikiImageUrl : undefined,
      bgColor: '#EEF6FF',
      accentColor: '#2B8CEE',
    };
  }

  // 2. If Wikipedia gave a real article title + thumbnail photo, prefer it (enriched by local emoji fallback)
  if (wikiTitle && isSafeImageUrl(wikiImageUrl)) {
    const matchInTitle = findConceptInText(wikiTitle);
    return {
      label: toShortUpperTurkishLabel(wikiTitle),
      emoji: matchInTitle?.emoji ?? '🌟',
      imageUrl: wikiImageUrl,
      bgColor: matchInTitle?.bgColor ?? '#EEF6FF',
      accentColor: matchInTitle?.accentColor ?? '#2B8CEE',
    };
  }

  // 3. Match rich concept in query (preferred) then wikiTitle then reply
  const fromQuery = findConceptInText(query);
  if (fromQuery) {
    return conceptToBadge(fromQuery, undefined, wikiImageUrl);
  }

  if (wikiTitle) {
    const fromTitle = findConceptInText(wikiTitle);
    if (fromTitle) {
      return conceptToBadge(fromTitle, wikiTitle, wikiImageUrl);
    }
    return {
      label: toShortUpperTurkishLabel(wikiTitle),
      emoji: '🌟',
      bgColor: '#EEF6FF',
      accentColor: '#2B8CEE',
    };
  }

  const fromReply = findConceptInText(reply);
  if (fromReply) {
    return conceptToBadge(fromReply, undefined, wikiImageUrl);
  }

  // 4. Animal speaker portrait card when talking with one of the 6 friends
  if (animalId) {
    const animal = ANIMALS.find((a) => a.id === animalId);
    if (animal) {
      return {
        label: toShortUpperTurkishLabel(animal.species),
        emoji: animal.fallbackEmoji,
        imageUrl: animal.image,
        bgColor: '#FFF6E0',
        accentColor: animal.accentHex,
      };
    }
  }

  // 5. Warm cheerful default visual card (Baykuş Bilge)
  const bilge = ANIMALS.find((a) => a.id === 'bilge');
  return {
    label: 'BİLGE',
    emoji: bilge?.fallbackEmoji ?? '🦉',
    imageUrl: bilge?.image,
    bgColor: '#EEE9FA',
    accentColor: '#6F58B8',
  };
}

export function shortenForVisualCard(text: string, maxSentences = 2, maxChars = 155): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const sentences = cleaned
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  let out = sentences.slice(0, maxSentences).join(' ');
  if (out.length > maxChars) {
    const slice = out.slice(0, maxChars);
    const lastSpace = slice.lastIndexOf(' ');
    out = `${(lastSpace > maxChars * 0.5 ? slice.slice(0, lastSpace) : slice).replace(/[.,;:!?-]+$/, '').trim()}.`;
  }
  return out;
}
