import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, PhoneOff, Send, Volume2, VolumeX } from 'lucide-react';
import type { AgeGroup, AnimalCharacter } from '../data/animals';
import { formatCallTimer } from '../game/gameLogic';
import { askDualModeAI } from '../utils/aiMemory';
import { shortenForVisualCard, type VisualBadge } from '../utils/visualCards';
import { AnimalAvatar } from './AnimalAvatar';
import { speakText, stopAllSpeech, unlockAudioEngine } from '../utils/sound';

interface CallMessage {
  role: 'user' | 'assistant';
  text: string;
  visual?: VisualBadge;
}

interface ActiveCallOverlayProps {
  animal: AnimalCharacter;
  childName: string;
  ageGroup: AgeGroup;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  onEndCall: () => void;
  onEarnStar: () => void;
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

export function ActiveCallOverlay({
  animal,
  childName,
  ageGroup,
  voiceEnabled,
  onToggleVoice,
  onEndCall,
  onEarnStar,
}: ActiveCallOverlayProps) {
  const [seconds, setSeconds] = useState(0);
  const [messages, setMessages] = useState<CallMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [inputText, setInputText] = useState('');
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [starAwarded, setStarAwarded] = useState(false);
  const [badgeImgError, setBadgeImgError] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const didGreetRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    setSpeechSupported(Boolean(win.SpeechRecognition || win.webkitSpeechRecognition));
    return () => {
      stopAllSpeech();
      recognitionRef.current?.stop();
    };
  }, []);

  const readAloud = useCallback(
    (text: string, visual?: VisualBadge, forceSpeak = false) => {
      if (!forceSpeak && !voiceEnabled) return;
      unlockAudioEngine();
      const shortText = shortenForVisualCard(text, 2, 155);
      const labelPrefix =
        visual?.label && visual.label !== animal.species.toLocaleUpperCase('tr-TR')
          ? `${visual.label}. `
          : '';
      speakText(`${labelPrefix}${shortText}`, {
        enabled: true,
        animalId: animal.id,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [animal.id, animal.species, voiceEnabled]
  );

  const sendToAnimal = useCallback(
    async (text: string, isGreeting = false) => {
      unlockAudioEngine();
      setNoticeMsg(null);
      setBadgeImgError(false);
      setLoading(true);
      const nextHistory = isGreeting ? [] : [...messages, { role: 'user' as const, text }];
      if (!isGreeting) {
        setMessages(nextHistory);
      }

      const result = await askDualModeAI({
        message: isGreeting ? '' : text,
        childName,
        ageGroup,
        isGreeting,
        history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        animal: {
          id: animal.id,
          name: animal.name,
          species: animal.species,
          soundLabel: animal.soundLabel,
          shortDesc: animal.shortDesc,
        },
      });

      const shortReply = shortenForVisualCard(result.reply, 2, 155);
      setMessages([...nextHistory, { role: 'assistant', text: shortReply, visual: result.visual }]);
      setLoading(false);
      readAloud(shortReply, result.visual, false);

      if (!isGreeting && !starAwarded) {
        setStarAwarded(true);
        onEarnStar();
      }
    },
    [ageGroup, animal.id, animal.name, animal.shortDesc, animal.soundLabel, animal.species, childName, messages, onEarnStar, readAloud, starAwarded]
  );

  useEffect(() => {
    if (didGreetRef.current) return;
    didGreetRef.current = true;
    sendToAnimal('', true);
  }, [sendToAnimal]);

  const handleToggleMic = () => {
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
      setNoticeMsg('Bu tarayıcıda mikrofon desteklenmiyor. Aşağıdaki düğmelere dokunarak konuşabilirsin.');
      return;
    }

    stopAllSpeech();
    setIsSpeaking(false);

    const recognition = new Rec();
    recognition.lang = 'tr-TR';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      setIsListening(false);
      if (transcript) {
        sendToAnimal(transcript, false);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      setNoticeMsg('Ses duyulamadı. Tekrar deneyin veya aşağıdaki düğmelere dokunun.');
    };
    recognition.onend = () => {
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    setIsListening(true);
    recognition.start();
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputText.trim();
    if (!cleaned || loading) return;
    setInputText('');
    sendToAnimal(cleaned, false);
  };

  const latestReply = [...messages].reverse().find((m) => m.role === 'assistant');
  const phrases = animal.quickPhrases[ageGroup];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${animal.name} ile telefon görüşmesi`}
      className="fixed inset-0 z-50 flex flex-col bg-[#FAF6EF] overflow-y-auto"
    >
      {/* Top call bar */}
      <div className="flex items-center justify-between px-4 py-3 pt-safe max-w-2xl w-full mx-auto">
        <div>
          <h2 className="font-display text-xl font-bold text-[#3B2B1F]">{animal.name}</h2>
          <p className="text-sm font-bold text-[#6E5B4C] tabular-nums">
            {formatCallTimer(seconds)} · {isSpeaking ? 'Konuşuyor' : loading ? 'Düşünüyor' : 'Hat açık'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (voiceEnabled) stopAllSpeech();
            setIsSpeaking(false);
            onToggleVoice();
          }}
          aria-label={voiceEnabled ? 'Sesi kapat' : 'Sesi aç'}
          className="min-w-[48px] min-h-[48px] rounded-2xl bg-white border-2 border-[#ECE2D2] flex items-center justify-center text-[#3B2B1F] cursor-pointer"
        >
          {voiceEnabled ? <Volume2 className="w-6 h-6 text-[#34A853]" /> : <VolumeX className="w-6 h-6 text-[#6E5B4C]" />}
        </button>
      </div>

      {/* Main animated animal stage */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-2 max-w-2xl w-full mx-auto">
        <div className="relative flex items-center justify-center">
          <AnimalAvatar
            animal={animal}
            size="xl"
            animation={isSpeaking ? 'talking' : 'idle'}
            className="border-[6px] border-white shadow-xl"
          />
        </div>

        {/* Equalizer bars when speaking */}
        <div className="h-6 mt-4 flex items-end justify-center gap-1.5" aria-hidden="true">
          {[0, 0.15, 0.3, 0.1, 0.25].map((delay, i) => (
            <span
              key={i}
              className={`w-2 rounded-full transition-opacity ${isSpeaking ? 'animate-eq-bar opacity-100' : 'opacity-25 h-2'}`}
              style={{
                height: isSpeaking ? '22px' : '8px',
                backgroundColor: animal.accentHex,
                animationDelay: `${delay}s`,
              }}
            />
          ))}
        </div>

        {/* Speech bubble with visual topic badge + big label */}
        <div className="toy-card rounded-3xl p-5 mt-3 w-full max-w-lg text-center min-h-[104px] flex flex-col items-center justify-center">
          {loading && !latestReply ? (
            <p className="text-lg font-bold text-[#6E5B4C]">{animal.name} açıyor...</p>
          ) : (
            <>
              {latestReply?.visual &&
                latestReply.visual.label !== animal.species.toLocaleUpperCase('tr-TR') && (
                  <div className="mb-2.5 flex items-center justify-center gap-3">
                    <span
                      className="w-14 h-14 rounded-2xl flex items-center justify-center overflow-hidden border-2 border-white shadow-sm shrink-0"
                      style={{ backgroundColor: latestReply.visual.bgColor }}
                    >
                      {latestReply.visual.imageUrl && !badgeImgError ? (
                        <img
                          src={latestReply.visual.imageUrl}
                          alt={latestReply.visual.label}
                          onError={() => setBadgeImgError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-4xl leading-none select-none" role="img" aria-label={latestReply.visual.label}>
                          {latestReply.visual.emoji || '🌟'}
                        </span>
                      )}
                    </span>
                    <span
                      className="font-display text-2xl font-bold tracking-wide"
                      style={{ color: latestReply.visual.accentColor }}
                    >
                      {latestReply.visual.label}
                    </span>
                  </div>
                )}
              <p className="text-lg sm:text-xl font-bold text-[#3B2B1F] leading-snug">
                {latestReply?.text || animal.greetingFallback}
              </p>
            </>
          )}
          {latestReply && (
            <button
              type="button"
              onClick={() => readAloud(latestReply.text, latestReply.visual, true)}
              className="mt-3 min-h-[44px] px-4 rounded-2xl inline-flex items-center gap-1.5 text-sm font-bold text-white cursor-pointer"
              style={{ backgroundColor: animal.accentHex }}
            >
              <Volume2 className="w-4 h-4" />
              <span>{isSpeaking ? 'Okunuyor...' : 'Sesli Dinle'}</span>
            </button>
          )}
        </div>

        {noticeMsg && (
          <p role="status" className="mt-3 text-sm font-bold text-[#6E5B4C] text-center max-w-md">
            {noticeMsg}
          </p>
        )}

        {/* Quick phrase buttons tailored to age group */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 max-w-lg">
          {phrases.map((phrase) => (
            <button
              key={phrase}
              type="button"
              disabled={loading}
              onClick={() => sendToAnimal(phrase, false)}
              className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] text-sm font-bold text-[#3B2B1F] hover:border-[#2B8CEE] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {phrase}
            </button>
          ))}
        </div>

        {/* Optional short input for parents */}
        <form onSubmit={handleTextSubmit} className="mt-4 flex items-center gap-2 w-full max-w-lg">
          <label htmlFor="call-message-input" className="sr-only">
            {animal.name} için mesaj yaz
          </label>
          <input
            id="call-message-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Bir şey söyle veya yaz..."
            className="flex-1 min-h-[48px] rounded-2xl border-2 border-[#ECE2D2] bg-white px-4 text-base font-semibold text-[#3B2B1F] focus:outline-none focus:border-[#2B8CEE]"
          />
          <button
            type="submit"
            disabled={loading || !inputText.trim()}
            aria-label="Mesajı gönder"
            className="toy-btn-sky min-w-[48px] min-h-[48px] rounded-2xl flex items-center justify-center disabled:opacity-45 cursor-pointer"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
      </div>

      {/* Bottom phone call controls */}
      <div className="px-4 py-5 pb-safe flex items-center justify-center gap-8 max-w-2xl w-full mx-auto">
        <button
          type="button"
          onClick={handleToggleMic}
          disabled={loading}
          aria-label={isListening ? 'Dinlemeyi durdur' : 'Konuşmak için bas'}
          className="flex flex-col items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <span
            className={`w-16 h-16 rounded-full flex items-center justify-center ${
              isListening ? 'toy-btn-sunny animate-ring-shake' : 'toy-btn-sky'
            }`}
          >
            {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
          </span>
          <span className="text-sm font-bold text-[#3B2B1F]">
            {isListening ? 'Dinliyor' : speechSupported ? 'Konuş' : 'Mikrofon'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            stopAllSpeech();
            onEndCall();
          }}
          aria-label="Telefonu kapat"
          className="flex flex-col items-center gap-1.5 cursor-pointer"
        >
          <span className="toy-btn-coral w-18 h-18 rounded-full flex items-center justify-center">
            <PhoneOff className="w-8 h-8" />
          </span>
          <span className="text-sm font-bold text-[#D44139]">Kapat</span>
        </button>
      </div>
    </div>
  );
}
