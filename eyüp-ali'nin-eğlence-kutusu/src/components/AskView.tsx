import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { ANIMALS, ASK_SUGGESTIONS, type AgeGroup } from '../data/animals';
import { getAgeProfile } from '../game/gameLogic';
import { AnimalAvatar } from './AnimalAvatar';
import { speakText, stopAllSpeech } from '../utils/sound';

interface ChatItem {
  role: 'user' | 'assistant';
  text: string;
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
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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

  const readReply = (text: string) => {
    if (!voiceEnabled) return;
    speakText(text, {
      enabled: true,
      animalId: GUIDE_ANIMAL.id,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  };

  const askQuestion = async (question: string) => {
    const cleaned = question.trim();
    if (!cleaned || loading) return;

    setErrorMsg(null);
    const nextHistory = [...messages, { role: 'user' as const, text: cleaned }];
    setMessages(nextHistory);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: cleaned,
          childName,
          ageGroup,
          history: messages.slice(-6),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Şu an yanıt alınamadı.');
      }
      const reply = String(data.reply || '').trim();
      setMessages([...nextHistory, { role: 'assistant', text: reply }]);
      readReply(reply);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Bağlantı hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput('');
    askQuestion(text);
  };

  const handleMic = () => {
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
      setErrorMsg('Bu tarayıcıda sesli soru desteklenmiyor. Sorunu yazabilir veya kartlara dokunabilirsin.');
      return;
    }

    stopAllSpeech();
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
      setErrorMsg('Ses algılanamadı. Tekrar deneyebilirsin.');
    };
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  return (
    <section className="space-y-5 max-w-3xl mx-auto">
      <div className="toy-card rounded-3xl p-5 flex items-center gap-4">
        <AnimalAvatar
          animal={GUIDE_ANIMAL}
          size="md"
          animation={isSpeaking ? 'talking' : 'idle'}
          className="border-4 border-white shadow-sm"
        />
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2B1F]">
            Bilge'ye Soru Sor
          </h1>
          <p className="text-sm text-[#6E5B4C]">
            {profile.label} seviyesine göre nazik ve öğretici yanıtlar
          </p>
        </div>
      </div>

      {/* Conversation thread */}
      <div className="space-y-3 min-h-[200px] max-h-[420px] overflow-y-auto px-1.5 pb-2">
        {messages.map((item, idx) => (
          <div
            key={idx}
            className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-3xl px-5 py-3.5 text-base font-semibold leading-snug ${
                item.role === 'user'
                  ? 'bg-[#2B8CEE] text-white'
                  : 'toy-card text-[#3B2B1F]'
              }`}
            >
              <p>{item.text}</p>
              {item.role === 'assistant' && (
                <button
                  type="button"
                  onClick={() => readReply(item.text)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#6F58B8] hover:underline cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Sesli dinle</span>
                </button>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="toy-card rounded-3xl px-5 py-3.5 text-base font-bold text-[#6E5B4C]">
              Bilge düşünüyor...
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {errorMsg && (
        <p role="alert" className="text-sm font-bold text-[#D44139] text-center">
          {errorMsg}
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
          placeholder="Merak ettiğin bir şeyi sor..."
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
