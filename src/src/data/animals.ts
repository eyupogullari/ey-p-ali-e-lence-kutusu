export type AgeGroup = '0-1' | '1-2' | '2-3' | '3-4';

export type AppTab = 'home' | 'phone' | 'games' | 'ask';

export type GameId = 'quiz' | 'memory' | 'puzzle' | 'counting';

export interface AnimalCharacter {
  id: string;
  name: string;
  species: string;
  soundLabel: string;
  soundHint: string;
  greetingFallback: string;
  shortDesc: string;
  image: string;
  bgClass: string;
  accentHex: string;
  ringFreqs: number[];
  voicePitch: number;
  voiceRate: number;
  quickPhrases: Record<AgeGroup, string[]>;
  fallbackEmoji: string;
}

export const ANIMALS: AnimalCharacter[] = [
  {
    id: 'leo',
    name: 'Aslan Leo',
    species: 'Aslan',
    soundLabel: 'Roaarr!',
    soundHint: 'Ormanın en neşeli kralıyım ve yelelerim sarı. Ben kimim?',
    greetingFallback: 'Roaarr! Merhaba arkadaşım, sesini duymak harika!',
    shortDesc: 'Cesur ve şakacı yavru aslan',
    image: '/src/assets/images/animal_lion_leo_1797713171071.jpg',
    bgClass: 'bg-[#FFF3CF]',
    accentHex: '#E8A317',
    ringFreqs: [523, 659],
    voicePitch: 1.0,
    voiceRate: 0.96,
    fallbackEmoji: '🦁',
    quickPhrases: {
      '0-1': ['Cee-ee Leo!', 'Kükre bakalım!'],
      '1-2': ['Merhaba Leo!', 'El salla!', 'Roaarr yap!'],
      '2-3': ['Nasılsın Leo?', 'Oyun oynayalım!', 'Bir şarkı söyle!'],
      '3-4': ['Ormanda neler var?', 'Bana bilmece sor!', 'En sevdiğin oyun ne?'],
    },
  },
  {
    id: 'pamuk',
    name: 'Kedi Pamuk',
    species: 'Kedi',
    soundLabel: 'Miyav!',
    soundHint: 'Yumuşacık tüylerim var, sütü çok severim. Miyav!',
    greetingFallback: 'Miyav! Merhaba tatlı arkadaşım, seni çok özledim!',
    shortDesc: 'Tatlı ve mırıldanan kedicik',
    image: '/src/assets/images/animal_cat_pamuk_1797713173010.jpg',
    bgClass: 'bg-[#E2F2FB]',
    accentHex: '#3B95D1',
    ringFreqs: [659, 784],
    voicePitch: 1.32,
    voiceRate: 0.98,
    fallbackEmoji: '🐱',
    quickPhrases: {
      '0-1': ['Miyav Pamuk!', 'Mır mır yap!'],
      '1-2': ['Pisi pisi!', 'Süt içelim!', 'Miyav de!'],
      '2-3': ['Bugün ne yaptın?', 'Kuyruğunu salla!', 'Renkleri sayalım!'],
      '3-4': ['Kedi neden mırlar?', 'Bana küçük masal anlat!', 'Favori yemeğin ne?'],
    },
  },
  {
    id: 'dodo',
    name: 'Fil Dodo',
    species: 'Fil',
    soundLabel: 'Püüüt!',
    soundHint: 'Kocaman kulaklarım ve uzun bir hortumum var. Püüüt!',
    greetingFallback: 'Püüüt! Hop hop, Fil Dodo arıyor!',
    shortDesc: 'Şakacı ve koca kulaklı fil',
    image: '/src/assets/images/animal_elephant_dodo_1797713173617.jpg',
    bgClass: 'bg-[#DDF5EC]',
    accentHex: '#2FA37A',
    ringFreqs: [392, 523],
    voicePitch: 0.85,
    voiceRate: 0.92,
    fallbackEmoji: '🐘',
    quickPhrases: {
      '0-1': ['Püüt Dodo!', 'Cee-ee!'],
      '1-2': ['Hop hop Dodo!', 'Alkış yapalım!', 'Su fışkırt!'],
      '2-3': ['Hortumun nerede?', 'Dans edelim mi?', 'Bana şaka yap!'],
      '3-4': ['Filler nasıl su içer?', 'Kocaman ne demek?', 'Oyun önerir misin?'],
    },
  },
  {
    id: 'zipzip',
    name: 'Tavşan Zıpzıp',
    species: 'Tavşan',
    soundLabel: 'Zıp zıp!',
    soundHint: 'Uzun kulaklarım var, havuç yer ve zıplarım. Ben kimim?',
    greetingFallback: 'Zıp zıp! Merhaba, birlikte zıplayalım mı?',
    shortDesc: 'Neşeli ve havuç seven tavşan',
    image: '/src/assets/images/animal_rabbit_zipzip_1797713173675.jpg',
    bgClass: 'bg-[#FDE9DF]',
    accentHex: '#E8734A',
    ringFreqs: [587, 880],
    voicePitch: 1.24,
    voiceRate: 1.06,
    fallbackEmoji: '🐰',
    quickPhrases: {
      '0-1': ['Zıp zıp!', 'Cee-ee tavşan!'],
      '1-2': ['Havuç ye!', 'Bir iki zıpla!', 'Merhaba Zıpzıp!'],
      '2-3': ['Kaç havucun var?', 'Üçe kadar sayalım!', 'Zıplayalım mı?'],
      '3-4': ['Havuç hangi renktir?', 'Birlikte beşe sayalım!', 'Yarış yapalım mı?'],
    },
  },
  {
    id: 'bal',
    name: 'Ayıcık Bal',
    species: 'Ayı',
    soundLabel: 'Mırrr!',
    soundHint: 'Tatlı balı çok severim, kocaman sarılırım. Ben kimim?',
    greetingFallback: 'Merhaba canım, tonton Ayıcık Bal seni selamlıyor!',
    shortDesc: 'Şefkatli masal anlatıcısı ayı',
    image: '/src/assets/images/animal_bear_bal_1797713174148.jpg',
    bgClass: 'bg-[#FBF1D6]',
    accentHex: '#B67B3E',
    ringFreqs: [330, 440],
    voicePitch: 0.78,
    voiceRate: 0.88,
    fallbackEmoji: '🐻',
    quickPhrases: {
      '0-1': ['Sarılayım!', 'Nin-ni söyle!'],
      '1-2': ['Merhaba Ayıcık!', 'Bal sever misin?', 'İyi uykular!'],
      '2-3': ['Kısa masal anlat!', 'Bana sarıl!', 'Ninni mırıldan!'],
      '3-4': ['Arılar balı nasıl yapar?', 'Orman masalı anlat!', 'Sakinleşelim mi?'],
    },
  },
  {
    id: 'bilge',
    name: 'Baykuş Bilge',
    species: 'Baykuş',
    soundLabel: 'Hu huu!',
    soundHint: 'Gözlüklerim var, yıldızları izlerim. Hu huu!',
    greetingFallback: 'Hu huu! Merhaba küçük kaşif, soru sormaya hazır mısın?',
    shortDesc: 'Meraklı ve bilmeceli baykuş',
    image: '/src/assets/images/animal_owl_bilge_1797713173370.jpg',
    bgClass: 'bg-[#EEE9FA]',
    accentHex: '#6F58B8',
    ringFreqs: [494, 659],
    voicePitch: 1.08,
    voiceRate: 0.94,
    fallbackEmoji: '🦉',
    quickPhrases: {
      '0-1': ['Hu huu!', 'Bak yıldızlar!'],
      '1-2': ['Merhaba Bilge!', 'Yıldız nerede?', 'Hu huu yap!'],
      '2-3': ['Bana soru sor!', 'Gökyüzü neden mavi?', 'Ay ne zaman çıkar?'],
      '3-4': ['Bana bir bilmece sor!', 'Gece neden karanlık?', 'Yeni bir bilgi ver!'],
    },
  },
];

export const ASK_SUGGESTIONS: Record<AgeGroup, string[]> = {
  '0-1': ['Cee-ee yapalım mı?', 'Kedi nasıl der?', 'Bana tatlı ninni söyle'],
  '1-2': ['Aslan ne ses çıkarır?', 'Kırmızı neye benzer?', 'El salla oyunu yapalım'],
  '2-3': ['Gökyüzü neden mavi?', 'Yıldızlar neden parlar?', 'Kısa bir hayvan masalı anlat', 'Birlikte 5 e kadar sayalım'],
  '3-4': ['Gökkuşağı nasıl oluşur?', 'Arılar balı nasıl yapar?', 'Bana kolay bir bilmece sor', 'Uzayda neler var?'],
};

export interface AppSettings {
  childName: string;
  ageGroup: AgeGroup | null;
  autoRingEnabled: boolean;
  autoRingIntervalSec: number;
  autoRingAnimalId: 'random' | string;
  voiceEnabled: boolean;
  sfxEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  childName: 'Eyüp Ali',
  ageGroup: null,
  autoRingEnabled: true,
  autoRingIntervalSec: 120,
  autoRingAnimalId: 'random',
  voiceEnabled: true,
  sfxEnabled: true,
};
