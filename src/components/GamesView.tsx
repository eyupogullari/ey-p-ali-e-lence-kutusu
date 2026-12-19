import { useEffect, useState } from 'react';
import { ArrowLeft, Grid2X2, HelpCircle, RotateCcw, Shapes, Sparkles, Star, Volume2 } from 'lucide-react';
import { ANIMALS, type AgeGroup, type GameId } from '../data/animals';
import {
  createMemoryDeck,
  createPuzzleRound,
  createQuizRound,
  evaluateMemoryPair,
  getAgeProfile,
  getTurkishNumberWord,
  type ColorShapeItem,
  type MemoryCard,
  type PuzzleRound,
  type QuizRound,
} from '../game/gameLogic';
import { AnimalAvatar } from './AnimalAvatar';
import { playGentleRetry, playPopSound, playSuccessChime, playTapSound, speakText } from '../utils/sound';

interface GamesViewProps {
  ageGroup: AgeGroup;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  stars: number;
  onEarnStar: (amount?: number) => void;
}

function ShapeSvg({ item }: { item: ColorShapeItem }) {
  if (item.shape === 'circle') {
    return (
      <svg viewBox="0 0 100 100" className="w-20 h-20 sm:w-24 sm:h-24" aria-hidden="true">
        <circle cx="50" cy="50" r="40" fill={item.hex} />
      </svg>
    );
  }
  if (item.shape === 'square') {
    return (
      <svg viewBox="0 0 100 100" className="w-20 h-20 sm:w-24 sm:h-24" aria-hidden="true">
        <rect x="14" y="14" width="72" height="72" rx="16" fill={item.hex} />
      </svg>
    );
  }
  if (item.shape === 'triangle') {
    return (
      <svg viewBox="0 0 100 100" className="w-20 h-20 sm:w-24 sm:h-24" aria-hidden="true">
        <path d="M50 14 L88 82 Q90 86 84 86 L16 86 Q10 86 12 82 Z" fill={item.hex} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="w-20 h-20 sm:w-24 sm:h-24" aria-hidden="true">
      <path
        d="M50 10 L61 36 L89 38 L67 57 L74 84 L50 69 L26 84 L33 57 L11 38 L39 36 Z"
        fill={item.hex}
      />
    </svg>
  );
}

function ConfettiBurst({ show }: { show: boolean }) {
  if (!show) return null;
  const dots = [
    { left: '15%', color: '#F25C54', delay: '0s' },
    { left: '30%', color: '#F5B700', delay: '0.08s' },
    { left: '48%', color: '#34A853', delay: '0.04s' },
    { left: '66%', color: '#2B8CEE', delay: '0.12s' },
    { left: '82%', color: '#E8734A', delay: '0.06s' },
  ];
  return (
    <div className="pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center overflow-hidden h-36" aria-hidden="true">
      {dots.map((d, idx) => (
        <span
          key={idx}
          className="absolute w-4 h-4 rounded-full animate-confetti-pop"
          style={{ left: d.left, backgroundColor: d.color, animationDelay: d.delay }}
        />
      ))}
    </div>
  );
}

const ANIMAL_IDS = ANIMALS.map((a) => a.id);

export function GamesView({ ageGroup, sfxEnabled, voiceEnabled, stars, onEarnStar }: GamesViewProps) {
  const [activeGame, setActiveGame] = useState<GameId | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const profile = getAgeProfile(ageGroup);

  const triggerCelebrate = (earned = 1) => {
    playSuccessChime(sfxEnabled);
    onEarnStar(earned);
    setCelebrate(true);
    window.setTimeout(() => setCelebrate(false), 950);
  };

  if (activeGame === 'quiz') {
    return (
      <>
        <ConfettiBurst show={celebrate} />
        <QuizGame
          ageGroup={ageGroup}
          sfxEnabled={sfxEnabled}
          voiceEnabled={voiceEnabled}
          onBack={() => setActiveGame(null)}
          onWin={() => triggerCelebrate(1)}
        />
      </>
    );
  }

  if (activeGame === 'memory') {
    return (
      <>
        <ConfettiBurst show={celebrate} />
        <MemoryGame
          ageGroup={ageGroup}
          sfxEnabled={sfxEnabled}
          onBack={() => setActiveGame(null)}
          onWin={() => triggerCelebrate(2)}
        />
      </>
    );
  }

  if (activeGame === 'puzzle') {
    return (
      <>
        <ConfettiBurst show={celebrate} />
        <PuzzleGame
          ageGroup={ageGroup}
          sfxEnabled={sfxEnabled}
          voiceEnabled={voiceEnabled}
          onBack={() => setActiveGame(null)}
          onWin={() => triggerCelebrate(1)}
        />
      </>
    );
  }

  if (activeGame === 'counting') {
    return (
      <>
        <ConfettiBurst show={celebrate} />
        <CountingGame
          ageGroup={ageGroup}
          sfxEnabled={sfxEnabled}
          voiceEnabled={voiceEnabled}
          onBack={() => setActiveGame(null)}
          onWin={() => triggerCelebrate(1)}
        />
      </>
    );
  }

  const gamesList: {
    id: GameId;
    title: string;
    subtitle: string;
    meta: string;
    accent: string;
    bg: string;
    Icon: typeof HelpCircle;
  }[] = [
    {
      id: 'quiz',
      title: 'Kimi Arıyor?',
      subtitle: 'İpucunu dinle, doğru hayvan arkadaşını bul.',
      meta: `${profile.quizChoices} seçenek`,
      accent: '#E8A317',
      bg: 'bg-[#FFF3CF]',
      Icon: HelpCircle,
    },
    {
      id: 'memory',
      title: 'Eşini Bul',
      subtitle: 'Kartları aç ve aynı hayvanları eşleştir.',
      meta: `${profile.memoryPairs} çift kart`,
      accent: '#2FA37A',
      bg: 'bg-[#DDF5EC]',
      Icon: Grid2X2,
    },
    {
      id: 'puzzle',
      title: profile.puzzleMode === 'color-tap' ? 'Renk & Şekil' : 'Hangisi Farklı?',
      subtitle:
        profile.puzzleMode === 'color-tap'
          ? 'Söylenen renk ve şekle dokunarak öğren.'
          : 'Dikkatlice bak ve farklı olan şekli bul.',
      meta: profile.label,
      accent: '#2B8CEE',
      bg: 'bg-[#E2F2FB]',
      Icon: Shapes,
    },
    {
      id: 'counting',
      title: 'Balon Say',
      subtitle: 'Balonlara dokun, patlat ve birlikte say.',
      meta: `1–${profile.balloonTarget} arası`,
      accent: '#F25C54',
      bg: 'bg-[#FDE9DF]',
      Icon: Sparkles,
    },
  ];

  return (
    <section className="space-y-6">
      <div className="toy-card rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2B1F]">
            Akıl & Zeka Oyunları
          </h1>
          <p className="text-sm sm:text-base text-[#6E5B4C] mt-0.5">
            {profile.label} · {profile.title} seviyesine göre hazırlandı
          </p>
        </div>
        <div className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#3B2B1F] tabular-nums">
          <Star className="w-6 h-6 text-[#F5B700] fill-[#F5B700]" />
          <span>{stars} yıldız</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {gamesList.map(({ id, title, subtitle, meta, accent, bg, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              playTapSound(sfxEnabled);
              setActiveGame(id);
            }}
            className="toy-card rounded-3xl p-5 sm:p-6 text-left flex items-start gap-4 cursor-pointer hover:border-[#F5B700]"
          >
            <div
              className={`w-16 h-16 rounded-2xl shrink-0 flex items-center justify-center ${bg}`}
              style={{ color: accent }}
              aria-hidden="true"
            >
              <Icon className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-xl font-bold text-[#3B2B1F]">{title}</div>
              <p className="text-sm text-[#6E5B4C] mt-1 leading-snug">{subtitle}</p>
              <p className="text-xs font-bold mt-2" style={{ color: accent }}>
                {meta} · Oynamak için dokun
              </p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

/* 1. Animal Sound / Hint Quiz */
function QuizGame({
  ageGroup,
  sfxEnabled,
  voiceEnabled,
  onBack,
  onWin,
}: {
  ageGroup: AgeGroup;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  onBack: () => void;
  onWin: () => void;
}) {
  const [round, setRound] = useState<QuizRound>(() => createQuizRound(ANIMAL_IDS, ageGroup));
  const [feedback, setFeedback] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [score, setScore] = useState(0);

  const target = ANIMALS.find((a) => a.id === round.targetAnimalId) ?? ANIMALS[0];

  const speakHint = () => {
    speakText(`${target.soundLabel} ${target.soundHint}`, {
      enabled: voiceEnabled,
      useGeminiTTS: false,
    });
  };

  useEffect(() => {
    if (voiceEnabled) {
      speakText(`${target.soundLabel} ${target.soundHint}`, {
        enabled: true,
        useGeminiTTS: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.targetAnimalId]);

  const handlePick = (animalId: string) => {
    if (feedback === 'correct') return;
    if (animalId === round.targetAnimalId) {
      setFeedback('correct');
      setScore((s) => s + 1);
      onWin();
      window.setTimeout(() => {
        setFeedback('idle');
        setRound(createQuizRound(ANIMAL_IDS, ageGroup, round.targetAnimalId));
      }, 1350);
    } else {
      setFeedback('wrong');
      playGentleRetry(sfxEnabled);
      window.setTimeout(() => setFeedback('idle'), 700);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] font-bold text-[#3B2B1F] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Oyunlar</span>
        </button>
        <span className="font-display text-lg font-bold text-[#6E5B4C] tabular-nums">
          Doğru: {score}
        </span>
      </div>

      <div className="toy-card rounded-3xl p-6 text-center">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2B1F]">
          "{target.soundLabel}"
        </h2>
        <p className="mt-2 text-base sm:text-lg font-bold text-[#6E5B4C] max-w-md mx-auto">
          {target.soundHint}
        </p>
        <button
          type="button"
          onClick={speakHint}
          className="toy-btn-sunny mt-4 min-h-[44px] px-5 rounded-2xl font-display font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
          <span>İpucunu Dinle</span>
        </button>
      </div>

      <div
        className={`grid gap-4 ${
          round.optionIds.length <= 2 ? 'grid-cols-2 max-w-lg mx-auto' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {round.optionIds.map((id) => {
          const animal = ANIMALS.find((a) => a.id === id);
          if (!animal) return null;
          const isCorrectNow = feedback === 'correct' && id === round.targetAnimalId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handlePick(id)}
              className={`toy-card rounded-3xl p-4 flex flex-col items-center cursor-pointer transition-transform ${
                isCorrectNow ? 'border-[#34A853] bg-[#E9F7EC] scale-105' : ''
              }`}
            >
              <AnimalAvatar animal={animal} size="lg" animation={isCorrectNow ? 'talking' : 'idle'} />
              <span className="mt-3 font-display text-lg font-bold text-[#3B2B1F]">
                {animal.species}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center font-display text-lg font-bold min-h-[28px]" role="status">
        {feedback === 'correct' && (
          <span className="text-[#25803D]">Harikasın! Bu {target.name}!</span>
        )}
        {feedback === 'wrong' && (
          <span className="text-[#D44139]">Bir daha deneyelim, bulacaksın!</span>
        )}
      </p>
    </section>
  );
}

/* 2. Memory Matching Game */
function MemoryGame({
  ageGroup,
  sfxEnabled,
  onBack,
  onWin,
}: {
  ageGroup: AgeGroup;
  sfxEnabled: boolean;
  onBack: () => void;
  onWin: () => void;
}) {
  const [deck, setDeck] = useState<MemoryCard[]>(() => createMemoryDeck(ANIMAL_IDS, ageGroup));
  const [picked, setPicked] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);
  const [completed, setCompleted] = useState(false);

  const reset = () => {
    playTapSound(sfxEnabled);
    setDeck(createMemoryDeck(ANIMAL_IDS, ageGroup));
    setPicked([]);
    setMoves(0);
    setLocked(false);
    setCompleted(false);
  };

  const handleFlip = (uid: string) => {
    if (locked || completed) return;
    const card = deck.find((c) => c.uid === uid);
    if (!card || card.flipped || card.matched) return;

    playTapSound(sfxEnabled);
    const updated = deck.map((c) => (c.uid === uid ? { ...c, flipped: true } : c));
    setDeck(updated);

    const nextPicked = [...picked, uid];
    setPicked(nextPicked);

    if (nextPicked.length === 2) {
      setLocked(true);
      setMoves((m) => m + 1);
      const result = evaluateMemoryPair(updated, nextPicked[0], nextPicked[1]);
      if (result.isMatch) {
        playSuccessChime(sfxEnabled);
        setDeck(result.nextDeck);
        setPicked([]);
        setLocked(false);
        if (result.allMatched) {
          setCompleted(true);
          onWin();
        }
      } else {
        window.setTimeout(() => {
          setDeck(result.nextDeck);
          setPicked([]);
          setLocked(false);
        }, 850);
      }
    }
  };

  const gridCols = deck.length <= 4 ? 'grid-cols-2 max-w-md mx-auto' : deck.length <= 8 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3 sm:grid-cols-4';

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] font-bold text-[#3B2B1F] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Oyunlar</span>
        </button>
        <div className="flex items-center gap-3">
          <span className="font-display text-base font-bold text-[#6E5B4C] tabular-nums">
            Hamle: {moves}
          </span>
          <button
            type="button"
            onClick={reset}
            className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] font-bold text-[#3B2B1F] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Yenile</span>
          </button>
        </div>
      </div>

      <div className="text-center">
        <h2 className="font-display text-2xl font-bold text-[#3B2B1F]">Eşini Bul</h2>
        <p className="text-sm font-bold text-[#6E5B4C]">
          {completed ? 'Tebrikler! Tüm hayvan çiftlerini buldun!' : 'Aynı iki hayvan kartını aç.'}
        </p>
      </div>

      <div className={`grid gap-3 sm:gap-4 ${gridCols}`}>
        {deck.map((card) => {
          const animal = ANIMALS.find((a) => a.id === card.animalId);
          if (!animal) return null;
          const isOpen = card.flipped || card.matched;
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card.uid)}
              aria-label={isOpen ? `${animal.name} kartı` : 'Kapalı kartı aç'}
              className={`toy-card rounded-3xl aspect-square flex flex-col items-center justify-center p-3 cursor-pointer transition-all ${
                card.matched ? 'border-[#34A853] bg-[#E9F7EC]' : isOpen ? 'bg-white' : 'bg-[#FFF3CF] border-[#F5B700]'
              }`}
            >
              {isOpen ? (
                <>
                  <AnimalAvatar animal={animal} size="md" animation="none" />
                  <span className="mt-1.5 font-display text-sm font-bold text-[#3B2B1F]">
                    {animal.species}
                  </span>
                </>
              ) : (
                <Star className="w-10 h-10 text-[#E8A317] fill-[#F5B700]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {completed && (
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={reset}
            className="toy-btn-green min-h-[52px] px-8 rounded-2xl font-display text-lg font-bold cursor-pointer"
          >
            Tekrar Oyna
          </button>
        </div>
      )}
    </section>
  );
}

/* 3. Color & Shape / Odd-One-Out Logic Puzzle */
function PuzzleGame({
  ageGroup,
  sfxEnabled,
  voiceEnabled,
  onBack,
  onWin,
}: {
  ageGroup: AgeGroup;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  onBack: () => void;
  onWin: () => void;
}) {
  const [round, setRound] = useState<PuzzleRound>(() => createPuzzleRound(ageGroup));
  const [status, setStatus] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    if (voiceEnabled) {
      speakText(round.prompt, { enabled: true, useGeminiTTS: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.prompt]);

  const handleSelect = (isTarget: boolean) => {
    if (status === 'correct') return;
    if (isTarget) {
      setStatus('correct');
      setStreak((s) => s + 1);
      onWin();
      window.setTimeout(() => {
        setStatus('idle');
        setRound(createPuzzleRound(ageGroup));
      }, 1100);
    } else {
      setStatus('wrong');
      playGentleRetry(sfxEnabled);
      window.setTimeout(() => setStatus('idle'), 650);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] font-bold text-[#3B2B1F] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Oyunlar</span>
        </button>
        <span className="font-display text-lg font-bold text-[#6E5B4C] tabular-nums">
          Seri: {streak}
        </span>
      </div>

      <div className="toy-card rounded-3xl p-6 text-center">
        <h2 className="font-display text-2xl font-bold text-[#3B2B1F]">
          {round.mode === 'color-tap' ? 'Renk & Şekil' : 'Hangisi Farklı?'}
        </h2>
        <p className="mt-2 text-lg font-bold text-[#6E5B4C]">{round.prompt}</p>
      </div>

      <div className={`grid gap-4 max-w-2xl mx-auto ${round.items.length === 2 ? 'grid-cols-2' : round.items.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        {round.items.map(({ key, item, isTarget }) => (
          <button
            key={key}
            type="button"
            onClick={() => handleSelect(isTarget)}
            aria-label={`${item.colorName} ${item.shapeName}`}
            className={`toy-card rounded-3xl aspect-square flex flex-col items-center justify-center p-4 cursor-pointer ${
              status === 'correct' && isTarget ? 'border-[#34A853] bg-[#E9F7EC] scale-105' : ''
            }`}
          >
            <ShapeSvg item={item} />
            {round.mode === 'color-tap' && (
              <span className="mt-2 font-display text-base font-bold text-[#3B2B1F]">
                {item.colorName}
              </span>
            )}
          </button>
        ))}
      </div>

      <p className="text-center font-display text-lg font-bold min-h-[28px]" role="status">
        {status === 'correct' && <span className="text-[#25803D]">Süper! Doğru bildin!</span>}
        {status === 'wrong' && <span className="text-[#D44139]">Tekrar bakalım, bulacaksın!</span>}
      </p>
    </section>
  );
}

/* 4. Interactive Balloon Counting */
const BALLOON_COLORS = ['#F25C54', '#2B8CEE', '#F5B700', '#34A853', '#E8734A', '#6F58B8'];

function CountingGame({
  ageGroup,
  sfxEnabled,
  voiceEnabled,
  onBack,
  onWin,
}: {
  ageGroup: AgeGroup;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  onBack: () => void;
  onWin: () => void;
}) {
  const target = getAgeProfile(ageGroup).balloonTarget;
  const [popped, setPopped] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const reset = () => {
    playTapSound(sfxEnabled);
    setPopped([]);
    setFinished(false);
  };

  const handlePop = (idx: number) => {
    if (popped.includes(idx) || finished) return;
    playPopSound(sfxEnabled);
    const next = [...popped, idx];
    setPopped(next);
    const word = getTurkishNumberWord(next.length);
    if (voiceEnabled) {
      speakText(word, { enabled: true, useGeminiTTS: false });
    }
    if (next.length >= target) {
      setFinished(true);
      onWin();
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-4 rounded-2xl bg-white border-2 border-[#ECE2D2] font-bold text-[#3B2B1F] inline-flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Oyunlar</span>
        </button>
        <span className="font-display text-xl font-bold text-[#3B2B1F] tabular-nums">
          {popped.length} / {target}
        </span>
      </div>

      <div className="toy-card rounded-3xl p-6 text-center">
        <h2 className="font-display text-2xl font-bold text-[#3B2B1F]">
          {finished
            ? `Bravo! ${target} balon saydın!`
            : 'Balonlara dokun ve birlikte sayalım'}
        </h2>
        <p className="mt-1 font-display text-3xl font-bold text-[#2B8CEE]">
          {popped.length > 0 ? getTurkishNumberWord(popped.length) : 'Başla'}
        </p>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 max-w-2xl mx-auto py-2">
        {Array.from({ length: target }, (_, idx) => {
          const isPopped = popped.includes(idx);
          const color = BALLOON_COLORS[idx % BALLOON_COLORS.length];
          return (
            <button
              key={idx}
              type="button"
              disabled={isPopped}
              onClick={() => handlePop(idx)}
              aria-label={`Balon ${idx + 1}${isPopped ? ' patlatıldı' : ' patlat'}`}
              className={`min-h-[112px] flex flex-col items-center justify-center rounded-3xl transition-all cursor-pointer ${
                isPopped ? 'opacity-25 scale-90 bg-[#ECE2D2]' : 'animate-balloon-float hover:scale-105'
              }`}
              style={{ animationDelay: `${(idx % 3) * 0.4}s` }}
            >
              {!isPopped ? (
                <svg viewBox="0 0 80 104" className="w-20 h-24 drop-shadow-md" aria-hidden="true">
                  <ellipse cx="40" cy="40" rx="30" ry="34" fill={color} />
                  <ellipse cx="29" cy="27" rx="7" ry="11" fill="#FFFFFF" opacity="0.35" />
                  <path d="M35 73 L45 73 L40 80 Z" fill={color} />
                  <path d="M40 80 Q34 92 42 100" fill="none" stroke="#6E5B4C" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              ) : (
                <Star className="w-10 h-10 text-[#F5B700] fill-[#F5B700]" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {finished && (
        <div className="text-center">
          <button
            type="button"
            onClick={reset}
            className="toy-btn-coral min-h-[52px] px-8 rounded-2xl font-display text-lg font-bold cursor-pointer"
          >
            Yeni Balonlar
          </button>
        </div>
      )}
    </section>
  );
}
