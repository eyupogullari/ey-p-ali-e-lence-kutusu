import type { AgeGroup } from './animals';

export interface OfflineQAEntry {
  id: string;
  ageGroups: AgeGroup[];
  keywords: string[];
  question: string;
  answer: string;
  animalId?: string;
}

export const OFFLINE_QA_BANK: OfflineQAEntry[] = [
  // 0-1 yaş — Duyusal, sesler, sevgi, ritim
  {
    id: '01-ceee',
    ageGroups: ['0-1', '1-2'],
    keywords: ['cee', 'ceee', 'saklan', 'burada', 'oyun'],
    question: 'Cee-ee yapalım mı?',
    answer: 'Cee-ee! Ellerini aç, gülümse! Buradayım, seni çok seviyorum.',
  },
  {
    id: '01-kedi',
    ageGroups: ['0-1', '1-2'],
    keywords: ['kedi', 'pisi', 'miyav', 'ses'],
    question: 'Kedi nasıl der?',
    answer: 'Miyav, miyav! Yumuşacık tüylü kedicik böyle söyler.',
    animalId: 'pamuk',
  },
  {
    id: '01-aslan',
    ageGroups: ['0-1', '1-2'],
    keywords: ['aslan', 'kukre', 'roar', 'ses'],
    question: 'Aslan ne ses çıkarır?',
    answer: 'Roaarr! Tatlı yavru aslan neşeyle gülerek kükrer.',
    animalId: 'leo',
  },
  {
    id: '01-fil',
    ageGroups: ['0-1', '1-2'],
    keywords: ['fil', 'hortum', 'put', 'puut'],
    question: 'Fil nasıl ses çıkarır?',
    answer: 'Püüüt! Kocaman kulaklı minik fil hortumunu sallıyor.',
    animalId: 'dodo',
  },
  {
    id: '01-tavsan',
    ageGroups: ['0-1', '1-2'],
    keywords: ['tavsan', 'zip', 'zipla', 'havuc'],
    question: 'Tavşan nasıl gider?',
    answer: 'Zıp zıp, hop hop! Uzun kulaklı tavşancık neşeyle zıplıyor.',
    animalId: 'zipzip',
  },
  {
    id: '01-baykus',
    ageGroups: ['0-1', '1-2'],
    keywords: ['baykus', 'huhu', 'gece', 'kus'],
    question: 'Baykuş nasıl der?',
    answer: 'Hu huu, hu huu! Küçük baykuş kanatlarını yavaşça çırpıyor.',
    animalId: 'bilge',
  },
  {
    id: '01-ninni',
    ageGroups: ['0-1', '1-2', '2-3'],
    keywords: ['ninni', 'uyu', 'uyku', 'sarki', 'lullaby'],
    question: 'Bana tatlı ninni söyle',
    answer: 'Dandini dandini dastana, tatlı kuşlar kondu dala. Güzel uykular, mışıl mışıl uyu.',
    animalId: 'bal',
  },
  {
    id: '01-kopek',
    ageGroups: ['0-1', '1-2'],
    keywords: ['kopek', 'hav', 'havhav'],
    question: 'Köpek nasıl der?',
    answer: 'Hav hav! Neşeli köpekcik kuyruğunu sallıyor.',
  },
  {
    id: '01-inek',
    ageGroups: ['0-1', '1-2'],
    keywords: ['inek', 'mo', 'moo', 'sut'],
    question: 'İnek nasıl der?',
    answer: 'Mööö! Beneği olan tatlı inek bize süt verir.',
  },
  {
    id: '01-ordek',
    ageGroups: ['0-1', '1-2'],
    keywords: ['ordek', 'vak', 'su'],
    question: 'Ördek nasıl der?',
    answer: 'Vak vak vak! Sarı ördek suda yüzüyor.',
  },

  // 1-2 yaş — İlk kelimeler, renkler, el/alkış, basit eylemler
  {
    id: '12-kirmizi',
    ageGroups: ['1-2', '2-3'],
    keywords: ['kirmizi', 'renk', 'elma', 'cilek'],
    question: 'Kırmızı neye benzer?',
    answer: 'Kırmızı, sulu bir elma, tatlı bir çilek ve parlak bir uğur böceği gibidir!',
  },
  {
    id: '12-sari',
    ageGroups: ['1-2', '2-3'],
    keywords: ['sari', 'gunes', 'muz', 'limon'],
    question: 'Sarı neye benzer?',
    answer: 'Sarı, gökyüzünde parlayan güneş ve tatlı muz gibidir!',
  },
  {
    id: '12-mavi',
    ageGroups: ['1-2', '2-3'],
    keywords: ['mavi', 'deniz', 'renk'],
    question: 'Mavi nerede var?',
    answer: 'Gündüzleri gökyüzü mavidir, kocaman denizler de masmavidir!',
  },
  {
    id: '12-yesil',
    ageGroups: ['1-2', '2-3'],
    keywords: ['yesil', 'yaprak', 'agac', 'cimen'],
    question: 'Yeşil nerede var?',
    answer: 'Ağaçların yaprakları, çimenler ve zıplayan kurbağa yeşildir!',
  },
  {
    id: '12-elsalla',
    ageGroups: ['1-2', '2-3'],
    keywords: ['el', 'salla', 'alkis', 'merhaba'],
    question: 'El salla oyunu yapalım',
    answer: 'Hadi elleri havaya kaldır! El salla, el salla ve şak şak alkışla!',
  },
  {
    id: '12-burun',
    ageGroups: ['1-2'],
    keywords: ['burun', 'goz', 'kulak', 'agiz', 'vucut'],
    question: 'Burnum nerede?',
    answer: 'İki gözünün tam ortasında! Minik burnuna dokun ve gülümse.',
  },
  {
    id: '12-su',
    ageGroups: ['1-2', '2-3'],
    keywords: ['su', 'ic', 'susadim', 'bardak'],
    question: 'Su içmek neden güzel?',
    answer: 'Su bizi ferahlatır ve güçlü yapar. Haydi bir yudum su içelim!',
  },
  {
    id: '12-dis',
    ageGroups: ['1-2', '2-3', '3-4'],
    keywords: ['dis', 'firca', 'fircala', 'temiz'],
    question: 'Dişlerimizi nasıl fırçalarız?',
    answer: 'Fırçayla aşağı yukarı, yuvarlak yuvarlak! Pırıl pırıl gülümseme olur.',
  },
  {
    id: '12-yagmur',
    ageGroups: ['1-2', '2-3'],
    keywords: ['yagmur', 'bulut', 'damla', 'islandi'],
    question: 'Yağmur nasıl yağar?',
    answer: 'Şıp şıp şıp! Gri bulutlar çiçeklere su vermek için damla bırakır.',
  },
  {
    id: '12-kus',
    ageGroups: ['1-2', '2-3'],
    keywords: ['kus', 'uc', 'kanat', 'cik'],
    question: 'Kuşlar nasıl uçar?',
    answer: 'Cik cik! İki kanatlarını pır pır çırparak gökyüzünde uçarlar.',
  },

  // 2-3 yaş — Merak, doğa, sayma, kısa masallar
  {
    id: '23-gokyuzu',
    ageGroups: ['2-3', '3-4'],
    keywords: ['gokyuzu', 'neden', 'mavi', 'gunes'],
    question: 'Gökyüzü neden mavi?',
    answer: 'Güneş ışığı havada dans ederken en çok mavi rengi her yana saçar. Bu yüzden gökyüzü mavi görünür. Senin en sevdiğin renk hangisi?',
  },
  {
    id: '23-yildiz',
    ageGroups: ['2-3', '3-4'],
    keywords: ['yildiz', 'parla', 'gece', 'isik'],
    question: 'Yıldızlar neden parlar?',
    answer: 'Yıldızlar gökyüzündeki kocaman fenerler gibidir ve ışıkları hava katmanlarından geçerken göz kırpar. Çok güzeller, değil mi?',
  },
  {
    id: '23-ay',
    ageGroups: ['2-3', '3-4'],
    keywords: ['ay', 'dede', 'gece', 'cikar'],
    question: 'Ay ne zaman çıkar?',
    answer: 'Ay gökyüzünde hep vardır ama hava kararınca parlak görünür. Bazen top gibi yuvarlak, bazen muz gibi incedir!',
  },
  {
    id: '23-say5',
    ageGroups: ['2-3', '3-4'],
    keywords: ['say', 'rakam', 'kac', 'bes', 'bir', 'iki'],
    question: 'Birlikte 5 e kadar sayalım',
    answer: 'Hazır mısın? Bir, iki, üç, dört, beş! Harika saydın, şak şak alkış!',
  },
  {
    id: '23-masal',
    ageGroups: ['2-3', '3-4'],
    keywords: ['masal', 'hikaye', 'anlat', 'orman'],
    question: 'Kısa bir hayvan masalı anlat',
    answer: 'Bir gün minik tavşan Zıpzıp ormanda parlayan bir yıldız çiçeği bulmuş. Arkadaşları Leo ve Pamuk ile paylaşıp etrafında neşeyle zıplamışlar. Paylaşmak herkesi mutlu etmiş!',
    animalId: 'bal',
  },
  {
    id: '23-ruzgar',
    ageGroups: ['2-3', '3-4'],
    keywords: ['ruzgar', 'es', 'hava', 'yaprak'],
    question: 'Rüzgar nedir?',
    answer: 'Rüzgar havanın koşturarak esmesidir. Ağaçların yapraklarını hafifçe sallayıp bize serin bir esinti getirir.',
  },
  {
    id: '23-sevgi',
    ageGroups: ['2-3', '3-4'],
    keywords: ['arkadas', 'paylas', 'sevgi', 'oyuncak', 'saril'],
    question: 'İyi bir arkadaş nasıl olur?',
    answer: 'İyi bir arkadaş güler yüzlüdür, oyuncaklarını paylaşır ve teşekkür etmeyi unutmaz. Tıpkı senin gibi!',
  },
  {
    id: '23-uyku',
    ageGroups: ['2-3', '3-4'],
    keywords: ['neden', 'uyuruz', 'uyumak', 'gece', 'dinlen'],
    question: 'Neden uyuruz?',
    answer: 'Uyuduğumuzda vücudumuz dinlenir, beynimiz öğrendiklerini saklar ve biz büyüyüp ertesi gün daha enerjik uyanırız!',
  },
  {
    id: '23-meyve',
    ageGroups: ['2-3', '3-4'],
    keywords: ['meyve', 'sebze', 'yemek', 'saglik', 'elma', 'muz'],
    question: 'Meyveler neden faydalı?',
    answer: 'Meyveler renk renk vitamin doludur; koşmamıza, oynamamıza ve güçlü olmamıza yardım eder. En çok hangi meyveyi seviyorsun?',
  },
  {
    id: '23-kedi-mir',
    ageGroups: ['2-3', '3-4'],
    keywords: ['kedi', 'neden', 'mirla', 'mirlar', 'mir'],
    question: 'Kedi neden mırlar?',
    answer: 'Kediler kendilerini çok mutlu, güvende ve sevgi dolu hissettiklerinde mır mır ses çıkarır. Pamuk seni duyunca hemen mırlar!',
    animalId: 'pamuk',
  },

  // 3-4 yaş — Bilmeceler, bilim merakı, uzay, doğa döngüsü
  {
    id: '34-gokkusagi',
    ageGroups: ['2-3', '3-4'],
    keywords: ['gokkusagi', 'renk', 'yagmur', 'gunes'],
    question: 'Gökkuşağı nasıl oluşur?',
    answer: 'Yağmur damlalarının içinden güneş ışığı geçince ışık yedi güzel renge ayrılır ve gökyüzünde dev bir köprü gibi gökkuşağı oluşur!',
  },
  {
    id: '34-bal',
    ageGroups: ['2-3', '3-4'],
    keywords: ['ari', 'bal', 'cicek', 'petek'],
    question: 'Arılar balı nasıl yapar?',
    answer: 'Arılar çiçeklerin tatlı özlerini toplar, kovanlarına götürür ve kanatlarıyla kurutup altın gibi lezzetli bala dönüştürür!',
    animalId: 'bal',
  },
  {
    id: '34-uzay',
    ageGroups: ['3-4'],
    keywords: ['uzay', 'gezegen', 'roket', 'dunya', 'mars'],
    question: 'Uzayda neler var?',
    answer: 'Uzayda parlak yıldızlar, Dünya dahil sekiz gezegen, Ay ve çok uzakta başka galaksiler var. Bir gün roketle keşfetmek eğlenceli olurdu!',
  },
  {
    id: '34-gece',
    ageGroups: ['2-3', '3-4'],
    keywords: ['gece', 'gunduz', 'karanlik', 'dunya', 'don'],
    question: 'Gece neden karanlık olur?',
    answer: 'Dünyamız yavaşça kendi etrafında döner. Bizim olduğumuz taraf Güneşten uzaklaşınca gece olur ve yıldızları görebiliriz.',
  },
  {
    id: '34-filler',
    ageGroups: ['3-4'],
    keywords: ['fil', 'nasil', 'icer', 'hortum', 'su'],
    question: 'Filler nasıl su içer?',
    answer: 'Filler uzun hortumlarıyla suyu içine çeker, sonra hortumunu kıvırıp ağzına döker. Bazen serinlemek için üstlerine bile püskürtürler!',
    animalId: 'dodo',
  },
  {
    id: '34-dinozor',
    ageGroups: ['3-4'],
    keywords: ['dinozor', 'buyuk', 'hayvan', 'eski'],
    question: 'Dinozorlar nasıldı?',
    answer: 'Dinozorlar çok çok eskiden dünyada yaşamış dev ve minik canlılardı. Bazıları sadece yaprak yerdi, bazıları da çok hızlı koşardı!',
  },
  {
    id: '34-karinca',
    ageGroups: ['3-4'],
    keywords: ['karinca', 'kucuk', 'guclu', 'calis'],
    question: 'Karıncalar nasıl yaşar?',
    answer: 'Karıncalar hep birlikte takım olup çalışır ve kendi ağırlıklarından bile çok daha ağır kırıntıları taşıyabilir. Ne kadar güçlüler, değil mi?',
  },
  {
    id: '34-mevsim',
    ageGroups: ['3-4'],
    keywords: ['mevsim', 'kis', 'yaz', 'ilkbahar', 'sonbahar', 'kar'],
    question: 'Kaç mevsim var?',
    answer: 'Dört mevsim var: çiçekli ilkbahar, güneşli yaz, yapraklı sonbahar ve karlı kış! Sen en çok hangisini seviyorsun?',
  },
  {
    id: '34-bilmece-1',
    ageGroups: ['2-3', '3-4'],
    keywords: ['bilmece', 'sor', 'bulmaca'],
    question: 'Bana kolay bir bilmece sor',
    answer: 'Hazır mısın? Uzun kulakları var, havuç yemeyi çok sever, zıp zıp zıplar. Bu kimdir? Tabii ki Tavşan Zıpzıp!',
    animalId: 'bilge',
  },
  {
    id: '34-bilmece-2',
    ageGroups: ['3-4'],
    keywords: ['baska bilmece', 'yeni bilmece', 'ikinci bilmece'],
    question: 'Başka bir bilmece daha sor',
    answer: 'Peki bakalım! Çarşıdan aldım bir tane, eve geldim bin tane. Kırmızı kırmızı taneleri var. Bu meyve nedir? Nar!',
    animalId: 'bilge',
  },
  {
    id: '34-yeni-bilgi',
    ageGroups: ['3-4'],
    keywords: ['bilgi', 'ogret', 'ilginc', 'sasirtici', 'yeni'],
    question: 'Bana yeni bir bilgi ver',
    answer: 'Ahtapotların tam üç tane kalbi olduğunu biliyor muydun? Denizlerin en meraklı canlılarından biridir!',
    animalId: 'bilge',
  },
  {
    id: '34-kalp',
    ageGroups: ['2-3', '3-4'],
    keywords: ['kalp', 'neden', 'atar', 'govde'],
    question: 'Kalbim neden güm güm atar?',
    answer: 'Kalbin vücudundaki her yere enerji taşıyan minik bir pompa gibidir. Koşup oynayınca daha hızlı atar, dinlenince yavaşlar!',
  },
  {
    id: '34-kelebegi',
    ageGroups: ['3-4'],
    keywords: ['kelebek', 'tirtil', 'kanat', 'renkli'],
    question: 'Kelebekler nereden gelir?',
    answer: 'Kelebekler önce sevimli bir tırtıl olur, sonra kozasında uyur ve uyanınca rengarenk kanatlarıyla uçan bir kelebeğe dönüşür!',
  },
  {
    id: '34-tesekkur',
    ageGroups: ['2-3', '3-4'],
    keywords: ['tesekkur', 'lutfen', 'nezaket', 'sihirli'],
    question: 'Sihirli kelimeler nelerdir?',
    answer: 'Lütfen, teşekkür ederim, özür dilerim ve günaydın! Bu kelimeler herkesin yüzünde kocaman bir gülümseme açar.',
  },
];

export const ANIMAL_OFFLINE_REPLIES: Record<
  string,
  {
    greetings: Record<AgeGroup, string[]>;
    generalReplies: Record<AgeGroup, string[]>;
    keywordReplies: { keywords: string[]; reply: string }[];
  }
> = {
  leo: {
    greetings: {
      '0-1': ['Roaarr! Cee-ee! Aslan Leo geldi!', 'Roaarr! Gülümse tatlı bebek!'],
      '1-2': ['Roaarr! Merhaba arkadaşım, el salla!', 'Merhaba! Birlikte kükreyelim mi? Roaarr!'],
      '2-3': ['Roaarr! Merhaba dostum, bugün oyun oynayalım mı?', 'Selam şampiyon! Leo seni çok özledi!'],
      '3-4': ['Roaarr! Hoş geldin kaşif, bugün hangi maceraya çıkalım?', 'Merhaba cesur dostum! Sana bir bilmece sorayım mı?'],
    },
    generalReplies: {
      '0-1': ['Roaarr! Ne tatlı ses! Alkış!', 'Cee-ee! Leo seni duyuyor!'],
      '1-2': ['Harikasın! Haydi el salla ve gülümse!', 'Roaarr! Bir daha söyle bakalım!'],
      '2-3': ['Çok eğlencelisin! Benim en sevdiğim oyun saklambaç. Senin ki ne?', 'Roaarr! Ormandaki kuşlar da seni selamlıyor!'],
      '3-4': ['Süper bir fikir! Birlikte üçe kadar sayıp kocaman kükreyelim mi? Bir, iki, üç, roaarr!', 'Bunu duymak çok güzel! Merak ettiğin başka ne var?'],
    },
    keywordReplies: [
      { keywords: ['kukre', 'roar'], reply: 'Roaarr! Şimdi senin sıran, en komik kükremeni yap!' },
      { keywords: ['sarki', 'muzik'], reply: 'La la la, ormanda dans eder aslan Leo, elleri çırpar şak şak şak!' },
      { keywords: ['nasilsin', 'naber'], reply: 'Roaarr! Harikayım, güneş çok güzel parlıyor. Sen nasılsın?' },
      { keywords: ['oyun'], reply: 'Hadi oyun oynayalım! Kırmızı bir şey görebiliyor musun?' },
      { keywords: ['orman'], reply: 'Ormanda kocaman ağaçlar, rengarenk çiçekler ve neşeli kuşlar var!' },
      { keywords: ['bilmece'], reply: 'İşte bilmece: Ormanda yaşarım, sarı yelelerim var, yüksek sesle kükrerim. Ben kimim? Aslan Leo!' },
    ],
  },
  pamuk: {
    greetings: {
      '0-1': ['Miyav! Yumuşacık Pamuk burada!', 'Mır mır... Merhaba tatlı bebek!'],
      '1-2': ['Miyav! Pisi pisi, seni çok sevdim!', 'Merhaba! Birlikte miyavlayalım mı?'],
      '2-3': ['Miyav! Hoş geldin tatlı arkadaşım, bugün neler yaptın?', 'Mır mır! Kedi Pamuk seni aradı, nasılsın?'],
      '3-4': ['Miyav! Merhaba dostum, bugün sana yumuşacık bir hikaye anlatayım mı?', 'Hoş geldin! Bugün gökyüzü ne renk, baktın mı?'],
    },
    generalReplies: {
      '0-1': ['Miyav, miyav! Ne tatlısın!', 'Mır mır mır... Cee-ee!'],
      '1-2': ['Miyav! Haydi burnuna dokun!', 'Çok güzelsin! Süt içmeyi sever misin?'],
      '2-3': ['Mır mır! Benim en sevdiğim renk gök mavisi. Seninki hangisi?', 'Miyav! Kuyruğumu sallayarak seni dinliyorum!'],
      '3-4': ['Ne kadar güzel söyledin! Mutlu olunca patilerimi uzatıp mırlarım. Seni de ne mutlu eder?', 'Miyav! Birlikte kırmızı, sarı ve mavi renklerini sayalım mı?'],
    },
    keywordReplies: [
      { keywords: ['mir', 'miyav', 'pisi'], reply: 'Mırrr, miyav! Kulaklarımı dikip seni dinliyorum!' },
      { keywords: ['sut', 'yemek', 'acik'], reply: 'Miyav! Ilık süt çok lezzetlidir, tabii sonra dişlerimizi fırçalarız!' },
      { keywords: ['kuyruk', 'salla'], reply: 'Hop hop, tüylü kuyruğumu sağa sola sallıyorum!' },
      { keywords: ['masal', 'hikaye'], reply: 'Bir gün Pamuk bahçede mavi bir kelebek görmüş. Onu takip edip çiçek koklamış. Çok mutlu olmuş!' },
      { keywords: ['renk'], reply: 'Kırmızı elma, sarı güneş, mavi deniz, yeşil yaprak! Renkler çok neşeli.' },
    ],
  },
  dodo: {
    greetings: {
      '0-1': ['Püüüt! Fil Dodo geldi!', 'Hop hop! Cee-ee!'],
      '1-2': ['Püüüt! Kocaman kulaklarımı sallıyorum!', 'Merhaba arkadaşım, alkış yapalım!'],
      '2-3': ['Püüüt! Hortumumla selam veriyorum, nasılsın?', 'Hop hop! Fil Dodo oyun oynamaya hazır!'],
      '3-4': ['Püüüt! Merhaba dostum, bugün komik bir şaka dinlemek ister misin?', 'Hoş geldin! Kocaman kulaklarımla seni çok iyi duyuyorum!'],
    },
    generalReplies: {
      '0-1': ['Püüüt! Hop hop!', 'Alkış şak şak şak!'],
      '1-2': ['Püüüt! Ellerini çırp, dans edelim!', 'Çok komiksin, kıkır kıkır güldüm!'],
      '2-3': ['Püüüt! Hortumumla suya fışkırtmayı çok severim. Sen suyla oynamayı sever misin?', 'Şak şak! Dans etmek istersen hop hop zıpla!'],
      '3-4': ['Bu harikaydı! Filler hortumlarıyla koklar, su içer ve selam verir. Ne ilginç değil mi?', 'Püüüt! Haydi birlikte büyük ve küçük şeyleri bulalım!'],
    },
    keywordReplies: [
      { keywords: ['saka', 'komik', 'gul'], reply: 'Püüüt! İki fil yürürken biri hapşurmuş, öbürü çok yaşa demiş! Haha!' },
      { keywords: ['dans', 'sarki', 'hop'], reply: 'Bir adım sağa, bir adım sola, hortumu salla püüüt püüüt!' },
      { keywords: ['su', 'fiskirt', 'hortum'], reply: 'Püüüt! Hortumumu suya daldırdım, çiçeklere yağmur gibi serpiyorum!' },
      { keywords: ['kocaman', 'buyuk'], reply: 'Kocaman demek fil gibi büyük demektir; minik demek karınca gibi küçüktür!' },
    ],
  },
  zipzip: {
    greetings: {
      '0-1': ['Zıp zıp! Tavşan geldi!', 'Cee-ee! Zıp zıp!'],
      '1-2': ['Zıp zıp! Merhaba tatlı arkadaşım!', 'Hop hop! Birlikte zıplayalım mı?'],
      '2-3': ['Zıp zıp! Hoş geldin! Bugün kaç kere zıpladın?', 'Merhaba dostum, havuçlarım çok taze!'],
      '3-4': ['Zıp zıp! Merhaba hızlı arkadaşım, birlikte beşe kadar sayalım mı?', 'Selam! Bugün seninle yarış oynamak çok eğlenceli olacak!'],
    },
    generalReplies: {
      '0-1': ['Zıp zıp, hop hop!', 'Cee-ee! Tatlı gülüş!'],
      '1-2': ['Bir, iki, zıpla! Süpersin!', 'Kıtır kıtır havuç yiyelim!'],
      '2-3': ['Zıp zıp! Bir, iki, üç! Sen de ayağa kalkıp bir kere zıplayabilir misin?', 'Çok neşelisin! En sevdiğin sebze hangisi?'],
      '3-4': ['Süpersin! Tavşanlar güçlü arka ayaklarıyla çok yükseğe zıplar. Sayalım mı: bir, iki, üç, dört, beş!', 'Havuçlar turuncu renklidir ve gözlerimize çok iyi gelir!'],
    },
    keywordReplies: [
      { keywords: ['havuc', 'turuncu'], reply: 'Kıtır kıtır! Turuncu havuçlar en sevdiğim atıştırmalık!' },
      { keywords: ['say', 'kac', 'bes', 'uc'], reply: 'Hadi birlikte sayalım: Bir, iki, üç, dört, beş! Harika saydın!' },
      { keywords: ['zipla', 'yaris'], reply: 'Üçe kadar sayıp zıplayalım! Bir, iki, üç, zıppp!' },
    ],
  },
  bal: {
    greetings: {
      '0-1': ['Mırrr! Tonton Ayıcık Bal geldi!', 'Sarılayım mı? Çok tatlısın!'],
      '1-2': ['Merhaba canım! Kocaman ayı sarılması gönderiyorum.', 'Mırrr! İyi misin tatlı arkadaşım?'],
      '2-3': ['Merhaba sevgili dostum, bugün sana kısa bir masal anlatayım mı?', 'Tonton Ayıcık Bal seni selamlıyor! Bugün neler yaptın?'],
      '3-4': ['Hoş geldin küçük dostum! Birlikte sakin bir nefes alıp masal dinleyelim mi?', 'Mırrr! Ormanda arılar bugün çok tatlı bal yaptı, nasılsın?'],
    },
    generalReplies: {
      '0-1': ['Mırrr... Kocaman sevgi!', 'Uyku vakti gelince ninni söylerim.'],
      '1-2': ['Çok tatlısın! Burnunu gıdıkladım!', 'Kocaman sarılıyorum sana!'],
      '2-3': ['Ne güzel konuştun! Yorulduğunda derin bir nefes almak çok iyi gelir.', 'Sıcacık bir masal gibi konuştun. Bal sever misin?'],
      '3-4': ['Bunu paylaşman çok güzel! İyi hissetmek için derin bir nefes alalım: burundan al, ağızdan yavaşça ver.', 'Birlikte olmak çok huzurlu. Hayalinde nereye gitmek istersin?'],
    },
    keywordReplies: [
      { keywords: ['masal', 'hikaye'], reply: 'Bir varmış bir yokmuş, ormanda yıldızları sayan minik bir ayı varmış. Her gece güzel rüyalar dileyip huzurla uyurmuş!' },
      { keywords: ['ninni', 'uyu', 'uyku'], reply: 'Mırrr... Gözlerini hafifçe kapat, yıldızlar sana göz kırpsın. İyi uykular tatlı dostum.' },
      { keywords: ['bal', 'ari'], reply: 'Arılar çiçeklerden nektar toplayıp kovanlarında altın gibi tatlı bal yapar!' },
      { keywords: ['saril', 'sevgi'], reply: 'Kocaman, sıcacık bir ayı sarılması gönderiyorum sana!' },
    ],
  },
  bilge: {
    greetings: {
      '0-1': ['Hu huu! Baykuş Bilge geldi!', 'Bak minik yıldız parlıyor!'],
      '1-2': ['Hu huu! Merhaba meraklı bebek!', 'Merhaba! Gökyüzündeki yıldızı gördün mü?'],
      '2-3': ['Hu huu! Hoş geldin küçük kaşif! Bugün neyi merak ediyorsun?', 'Selam dostum! Sana eğlenceli bir soru sorayım mı?'],
      '3-4': ['Hu huu! Merhaba genç bilim insanı! Bugün yeni bir bilgi keşfedelim mi?', 'Hoş geldin! Gözlüklerimi taktım, sorularını bekliyorum!'],
    },
    generalReplies: {
      '0-1': ['Hu huu! Parlak yıldızlar!', 'Cee-ee! Kanat çırpıyorum!'],
      '1-2': ['Hu huu! Çok akıllısın!', 'Gökyüzüne bak, bulutlar geziyor!'],
      '2-3': ['Hu huu! Çok güzel bir düşünce! Yıldızlar geceleri gökyüzünü süsler.', 'Merak etmek öğrenmenin ilk adımıdır! Başka ne sormak istersin?'],
      '3-4': ['Harika bir soru ve düşünce! Merak etmeye devam et, her gün yeni şeyler keşfediyoruz.', 'Hu huu! Bir bilgi daha: Baykuşlar başlarını çok fazla döndürebilir!'],
    },
    keywordReplies: [
      { keywords: ['bilmece', 'soru'], reply: 'Hazır mısın? Gündüz uyur, gece uçar, büyük gözleriyle yıldızlara bakar. Bu kim? Tabii ki Baykuş Bilge!' },
      { keywords: ['yildiz', 'ay', 'gece'], reply: 'Hava kararınca Ay ve yıldızlar gökyüzünde parlar çünkü Dünya güneşten uzaklaşan yüzüne döner.' },
      { keywords: ['gokyuzu', 'mavi'], reply: 'Güneş ışığı havada ilerlerken en çok mavi rengi etrafa yayar, bu yüzden gökyüzü masmavidir!' },
      { keywords: ['bilgi', 'yeni'], reply: 'Hu huu! Ahtapotların üç tane kalbi ve sekiz tane kolu olduğunu biliyor muydun?' },
    ],
  },
};

export function pickRandom<T>(items: T[], rng: () => number = Math.random): T {
  return items[Math.floor(rng() * items.length)] ?? items[0];
}
