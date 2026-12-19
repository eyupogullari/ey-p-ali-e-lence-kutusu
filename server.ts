import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini client for text interactions
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini 3.8 TTS
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

type AgeGroup = '0-1' | '1-2' | '2-3' | '3-4';

interface AnimalPersona {
  name: string;
  species: string;
  sound: string;
  voice: string;
  traits: string;
  ttsStyle: string;
}

const ANIMAL_PERSONAS: Record<string, AnimalPersona> = {
  leo: {
    name: 'Aslan Leo',
    species: 'sevimli yavru aslan',
    sound: 'Roaarr!',
    voice: 'Puck',
    traits: 'cesur, neşeli, sıcak kalpli ve oyun oynamayı çok seven bir aslan yavrusu',
    ttsStyle: 'Warm, cheerful, playful friendly lion cub speaking gently to a toddler in Turkish',
  },
  pamuk: {
    name: 'Kedi Pamuk',
    species: 'tüylü yavru kedi',
    sound: 'Miyav!',
    voice: 'Kore',
    traits: 'tatlı, yumuşacık, meraklı ve mırıldanan bir kedicik',
    ttsStyle: 'Sweet, gentle, cozy little kitten voice speaking softly to a toddler in Turkish',
  },
  dodo: {
    name: 'Fil Dodo',
    species: 'minik mavi fil',
    sound: 'Püüüt!',
    voice: 'Fenrir',
    traits: 'şakacı, koca kulaklı, hortumuyla su fışkırtan ve şarkı söylemeyi seven bir fil',
    ttsStyle: 'Bouncy, funny, warm friendly baby elephant speaking cheerfully in Turkish',
  },
  zipzip: {
    name: 'Tavşan Zıpzıp',
    species: 'neşeli tavşan',
    sound: 'Zıp zıp!',
    voice: 'Zephyr',
    traits: 'enerjik, havuç seven, sayıları saymayı ve zıplamayı çok seven bir tavşan',
    ttsStyle: 'Bright, upbeat, happy little bunny speaking warmly to a toddler in Turkish',
  },
  bal: {
    name: 'Ayıcık Bal',
    species: 'tonton ayı',
    sound: 'Mırrr!',
    voice: 'Charon',
    traits: 'şefkatli, sakin, sarılmayı ve kısa masallar anlatmayı seven bir ayıcık',
    ttsStyle: 'Calm, comforting, loving teddy bear voice speaking gently in Turkish',
  },
  bilge: {
    name: 'Baykuş Bilge',
    species: 'akıllı minik baykuş',
    sound: 'Hu huu!',
    voice: 'Kore',
    traits: 'meraklı, nazik, eğlenceli bilmeceler ve minik bilgiler paylaşan bir baykuş',
    ttsStyle: 'Curious, gentle, encouraging little owl voice speaking clearly in Turkish',
  },
};

function getAgeInstruction(ageGroup: AgeGroup): string {
  switch (ageGroup) {
    case '0-1':
      return 'Çocuk 0-1 yaşında bir bebek. Çok kısa, yumuşak, ritmik ve sevgi dolu 1 kısa cümle kur. Ses taklitleri ("cee-ee!", "miyav!", "püüt!") kullan. Karmaşık kelime kullanma.';
    case '1-2':
      return 'Çocuk 1-2 yaşında. Çok basit, anlaşılır 1-2 kısa cümle kur. Renk, ses veya basit eylem ("el salla!", "hadi alkışlayalım!") öner. Sıcak ve cesaretlendirici ol.';
    case '2-3':
      return 'Çocuk 2-3 yaşında. Eğlenceli, merak uyandıran 2 kısa cümle kur. Bazen basit bir soru sorarak sohbete devam et ("Senin en sevdiğin renk ne?").';
    case '3-4':
    default:
      return 'Çocuk 3-4 yaşında. Sıcak, öğretici ve hayal gücünü destekleyen 2-3 kısa cümle kur. Küçük bir keşif bilgisi veya eğlenceli bir oyun sorusu ekleyebilirsin.';
  }
}

function sanitizeText(value: unknown, maxLen = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeAgeGroup(value: unknown): AgeGroup {
  if (value === '0-1' || value === '1-2' || value === '2-3' || value === '3-4') {
    return value;
  }
  return '2-3';
}

function sanitizeChildName(value: unknown): string {
  const cleaned = sanitizeText(value, 32).replace(/[<>]/g, '');
  return cleaned || 'Eyüp Ali';
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      message: 'Yapay zeka anahtarı doğrulanamadı. Lütfen Settings > Secrets panelinden anahtarınızı kontrol edin.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Şu anda çok fazla istek gönderildi. Birkaç saniye bekleyip tekrar deneyin.',
    };
  }
  return {
    status: 502,
    message: 'Şu an yanıt alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.',
  };
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Friendly AI Q&A ("Soru Sor")
app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const message = sanitizeText(req.body?.message, 320);
    if (!message) {
      res.status(400).json({ error: 'Lütfen bir soru yazın veya söyleyin.' });
      return;
    }
    const ageGroup = sanitizeAgeGroup(req.body?.ageGroup);
    const childName = sanitizeChildName(req.body?.childName);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    const systemInstruction = [
      `Sen "${childName}" adlı çocuğun en tatlı, güvenli ve öğretici oyun arkadaşısın.`,
      'Sadece Türkçe konuş.',
      getAgeInstruction(ageGroup),
      'Kurallar: Asla korkutucu, şiddet içeren, olumsuz veya yetişkin konularından bahsetme. Markdown, yıldız işareti, madde işareti veya teknik terimler kullanma. Sesli okunmaya uygun doğal, neşeli konuşma dili kullan. Yanıtın en fazla 2-3 kısa cümle olsun.',
    ].join(' ');

    const historyLines = rawHistory
      .filter((h: unknown): h is { role: string; text: string } => {
        if (!h || typeof h !== 'object') return false;
        const item = h as { role?: unknown; text?: unknown };
        return (item.role === 'user' || item.role === 'assistant') && typeof item.text === 'string';
      })
      .map((h: { role: string; text: string }) => `${h.role === 'user' ? childName : 'Arkadaş'}: ${h.text.slice(0, 200)}`)
      .join('\n');

    const prompt = historyLines
      ? `Önceki kısa sohbet:\n${historyLines}\n\n${childName}: ${message}\n\nKısa ve tatlı bir yanıt ver:`
      : `${childName} sana şöyle sordu: "${message}". Ona arkadaşça, kısa ve öğretici bir yanıt ver.`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      res.status(502).json({ error: 'Arkadaşından yanıt alınamadı. Tekrar dener misin?' });
      return;
    }

    res.json({ reply });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Talking Animal Phone Call
app.post('/api/animal-call', async (req: Request, res: Response) => {
  try {
    const animalId = typeof req.body?.animalId === 'string' ? req.body.animalId : 'leo';
    const persona = ANIMAL_PERSONAS[animalId] ?? ANIMAL_PERSONAS.leo;
    const ageGroup = sanitizeAgeGroup(req.body?.ageGroup);
    const childName = sanitizeChildName(req.body?.childName);
    const isGreeting = Boolean(req.body?.isGreeting);
    const message = sanitizeText(req.body?.message, 260);
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

    if (!isGreeting && !message) {
      res.status(400).json({ error: 'Lütfen bir şey söyleyin veya bir düğmeye dokunun.' });
      return;
    }

    const systemInstruction = [
      `Sen "${persona.name}" adlı ${persona.species}sin. Kişiliğin: ${persona.traits}.`,
      `Şu an telefon görüşmesindesin ve karşında "${childName}" var.`,
      `Ara sıra doğal bir şekilde kendi hayvan sesini (${persona.sound}) kullan ama abartma.`,
      'Sadece Türkçe konuş. Asla markdown, yıldız, emoji yığını veya liste kullanma. Sesli okunmaya uygun doğal, sıcacık telefon konuşması dili kullan.',
      getAgeInstruction(ageGroup),
      'Güvenlik: Her zaman pozitif, şefkatli, korkusuz ve 0-4 yaşa %100 uygun konuş. Yanıtın 1-2 kısa cümleyi geçmesin.',
    ].join(' ');

    let prompt: string;
    if (isGreeting) {
      prompt = `Telefon çaldı ve ${childName} telefonu açtı! Ona adıyla seslenerek, kendi karakter sesinle (${persona.sound}) çok mutlu bir telefon açılış selamı ver ve minik bir oyun/sohbet başlat.`;
    } else {
      const historyLines = rawHistory
        .filter((h: unknown): h is { role: string; text: string } => {
          if (!h || typeof h !== 'object') return false;
          const item = h as { role?: unknown; text?: unknown };
          return (item.role === 'user' || item.role === 'assistant') && typeof item.text === 'string';
        })
        .map((h: { role: string; text: string }) => `${h.role === 'user' ? childName : persona.name}: ${h.text.slice(0, 180)}`)
        .join('\n');

      prompt = historyLines
        ? `Telefon sohbeti:\n${historyLines}\n\n${childName}: ${message}\n\n${persona.name} olarak kısa ve neşeli bir yanıt ver:`
        : `${childName} telefonda şöyle dedi: "${message}". ${persona.name} olarak hemen tatlı bir yanıt ver.`;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const reply = (interaction.output_text ?? '').trim();
    if (!reply) {
      res.status(502).json({ error: `${persona.name} şu an sesini duyamadı. Tekrar konuşalım!` });
      return;
    }

    res.json({ reply, voice: persona.voice });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

// Gemini TTS (Turkish voice readout for animals & friendly Q&A)
app.post('/api/tts', async (req: Request, res: Response) => {
  try {
    const text = sanitizeText(req.body?.text, 420);
    if (!text) {
      res.status(400).json({ error: 'Seslendirilecek metin boş.' });
      return;
    }
    const animalId = typeof req.body?.animalId === 'string' ? req.body.animalId : '';
    const persona = ANIMAL_PERSONAS[animalId];
    const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const voice = persona?.voice ?? (allowedVoices.has(req.body?.voice) ? req.body.voice : 'Kore');
    const style = persona?.ttsStyle ?? 'Warm, cheerful, gentle friendly storyteller speaking clearly to a toddler in Turkish';

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'tr-TR',
            voice,
          },
        ],
      },
      store: false,
    });

    const audioData = interaction.output_audio?.data;
    if (!audioData) {
      res.status(502).json({ error: 'Ses oluşturulamadı.' });
      return;
    }

    res.json({
      audioBase64: audioData,
      mimeType: interaction.output_audio?.mime_type || 'audio/wav',
    });
  } catch (err) {
    const mapped = mapGeminiError(err);
    res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
