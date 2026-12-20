import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send } from 'lucide-react';
import { ANIMALS, ASK_SUGGESTIONS, type AgeGroup } from '../data/animals';
import { getAgeProfile } from '../game/gameLogic';
import { askDualModeAI } from '../utils/aiMemory';
import {
  resolveVisualBadge,
  shortenForVisualCard,
  type VisualBadge,
} from '../utils/visualCards';
import { AnimalAvatar } from './AnimalAvatar';
import { VisualAnswerCard } from './VisualAnswerCard';
import { speakText, stopAllSpeech, unlockAudioEngine } from '../utils/sound';

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
  visual?: VisualBadge;
}

interface AskViewProps {
  childName: string;
  ageGroup: AgeGroup;
  voiceEnabled: boolean;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const GUIDE_ANIMAL = ANIMALS.find((a) => a.id === 'bilge') ?? ANIMALS[0];

export function AskView({ childName, ageGroup, voiceEnabled }: AskViewProps) {
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: 'assistant',
      text: `Merhaba ${childName}! Ben Baykuş Bilge. Bana istediğin her şeyi sorabilirsin!`,
      visual: resolveVisualBadge('baykuş', 'Baykuş Bilge', { animalId: 'bilge' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  const profile = getAgeProfile(ageGroup);
  const suggestions = ASK_SUGGESTIONS[ageGroup];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
      recognitionRef.current?.stop();
    };
  }, []);

  const readCardAloud = (item: ChatItem, index: number, forceSpeak = false) => {
    if (!forceSpeak && !voiceEnabled) return;
    unlockAudioEngine();
    const shortCaption = shortenForVisualCard(item.text, 2, 155);
    const labelPrefix =
      item.visual?.label && item.visual.label !== 'BİLGE' ? `${item.visual.label}. ` : '';
    speakText(`${labelPrefix}${shortCaption}`, {
      enabled: true,
      animalId: GUIDE_ANIMAL.id,
      onStart: () => setSpeakingIndex(index),
      onEnd: () => setSpeakingIndex((cur) => (cur === index ? null : cur)),
    });
  };

  const askQuestion = async (question: string) => {
    const cleaned = question.trim();
    if (!cleaned || loading) return;

    unlockAudioEngine();
    setNoticeMsg(null);
    const nextHistory = [...messages, { role: 'user' as const, text: cleaned }];
    setMessages(nextHistory);
    setLoading(true);

    const result = await askDualModeAI({
      message: cleaned,
      childName,
      ageGroup,
      history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
    });

    const shortText = shortenForVisualCard(result.reply, 2, 155);
    const assistantMsg: ChatItem = {
      role: 'assistant',
      text: shortText,
      visual: result.visual,
    };
    const updated = [...nextHistory, assistantMsg];
    setMessages(updated);
    setLoading(false);
    readCardAloud(assistantMsg, updated.length - 1, false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput('');
    askQuestion(text);
  };

  const handleMic = () => {
    unlockAudioEngine();
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setNoticeMsg('Bu tarayıcıda sesli soru desteklenmiyor. Sorunu yazabilir veya düğmelere dokunabilirsin.');
      return;
    }

    stopAllSpeech();
    setSpeakingIndex(null);
    const rec = new Rec();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      setIsListening(false);
      if (transcript) askQuestion(transcript);
    };
    rec.onerror = () => {
      setIsListening(false);
      setNoticeMsg('Ses algılanamadı. Tekrar deneyebilirsin.');
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
      setNoticeMsg('Mikrofon açılamadı. Tekrar deneyebilirsin.');
    }
  };

  // Find the latest assistant reply to display as the large centered visual card
  let latestAssistantIdx = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === 'assistant') {
      latestAssistantIdx = i;
      break;
    }
  }

  return (
    <section className="space-y-4 max-w-2xl mx-auto">
      <div className="toy-card rounded-3xl p-4 flex items-center gap-3.5">
        <AnimalAvatar
          animal={GUIDE_ANIMAL}
          size="md"
          animation={speakingIndex !== null ? 'talking' : 'idle'}
          className="border-4 border-white shadow-sm"
        />
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2B1F]">
            Bilge'ye Soru Sor
          </h1>
          <p className="text-sm text-[#6E5B4C]">
            {profile.label} için görselli, etiketli ve sesli cevaplar
          </p>
        </div>
      </div>

      {/* Visual answer cards stream */}
      <div className="space-y-3 min-h-[240px] max-h-[500px] overflow-y-auto px-1 pb-2">
        {messages.map((item, idx) => {
          if (item.role === 'user') {
            return (
              <div key={idx} className="flex justify-end">
                <div className="max-w-[85%] rounded-3xl px-5 py-3 text-base font-bold bg-[#2B8CEE] text-white leading-snug">
                  {item.text}
                </div>
              </div>
            );
          }

          const visual = item.visual ?? resolveVisualBadge('', item.text, { animalId: 'bilge' });
          const isLatest = idx === latestAssistantIdx;

          return (
            <div key={idx} className={`flex ${isLatest ? 'justify-center' : 'justify-start'}`}>
              <VisualAnswerCard
                visual={visual}
                text={item.text}
                isSpeaking={speakingIndex === idx}
                compact={!isLatest}
                onSpeak={() => readCardAloud(item, idx, true)}
              />
            </div>
          );
        })}

        {loading && (
          <div className="flex justify-center">
            <div className="toy-card rounded-3xl px-6 py-4 text-base font-display font-bold text-[#6E5B4C]">
              Bilge düşünüyor...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {noticeMsg && (
        <p role="status" className="text-sm font-bold text-[#6E5B4C] text-center">
          {noticeMsg}
        </p>
      )}

      {/* Quick question buttons */}
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            disabled={loading}
            onClick={() => askQuestion(suggestion)}
            className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] text-sm font-bold text-[#3B2B1F] hover:border-[#6F58B8] disabled:opacity-50 cursor-pointer"
          >
            {suggestion}
          </button>
        ))}
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleMic}
          disabled={loading}
          aria-label={isListening ? 'Dinlemeyi durdur' : 'Sesli soru sor'}
          className={`min-w-[52px] min-h-[52px] rounded-2xl flex items-center justify-center shrink-0 cursor-pointer ${
            isListening ? 'toy-btn-sunny animate-ring-shake' : 'toy-btn-sky'
          }`}
        >
          {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
        </button>
        <label htmlFor="ask-question-input" className="sr-only">
          Merak ettiğin soruyu yaz
        </label>
        <input
          id="ask-question-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Örn: Aslan, Elma, İtfaiye..."
          className="flex-1 min-h-[52px] rounded-2xl border-2 border-[#ECE2D2] bg-white px-4 text-base font-semibold text-[#3B2B1F] focus:outline-none focus:border-[#2B8CEE]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Soruyu gönder"
          className="toy-btn-coral min-w-[52px] min-h-[52px] rounded-2xl flex items-center justify-center shrink-0 disabled:opacity-45 cursor-pointer"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </section>
  );
}
