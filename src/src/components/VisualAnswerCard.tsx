import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import type { VisualBadge } from '../utils/visualCards';

interface VisualAnswerCardProps {
  visual: VisualBadge;
  text: string;
  onSpeak: () => void;
  isSpeaking?: boolean;
  compact?: boolean;
}

export function VisualAnswerCard({
  visual,
  text,
  onSpeak,
  isSpeaking = false,
  compact = false,
}: VisualAnswerCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [visual.imageUrl]);

  const showImage = Boolean(visual.imageUrl) && !imgFailed;

  if (compact) {
    return (
      <div className="toy-card rounded-3xl p-3.5 flex items-center gap-3.5 w-full max-w-lg">
        <div
          className="w-16 h-16 rounded-2xl shrink-0 flex items-center justify-center overflow-hidden border-2 border-white shadow-sm"
          style={{ backgroundColor: visual.bgColor }}
        >
          {showImage ? (
            <img
              src={visual.imageUrl}
              alt={visual.label}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="text-4xl leading-none select-none" role="img" aria-label={visual.label}>
              {visual.emoji || '🌟'}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 text-left">
          <p
            className="font-display text-lg font-bold tracking-wide leading-tight truncate"
            style={{ color: visual.accentColor }}
          >
            {visual.label}
          </p>
          <p className="text-sm font-semibold text-[#3B2B1F] leading-snug mt-0.5 line-clamp-2">
            {text}
          </p>
        </div>
        <button
          type="button"
          onClick={onSpeak}
          aria-label={`${visual.label} sesli dinle`}
          className="min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center shrink-0 cursor-pointer border-2"
          style={{
            backgroundColor: visual.bgColor,
            borderColor: visual.accentColor,
            color: visual.accentColor,
          }}
        >
          <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
        </button>
      </div>
    );
  }

  return (
    <div
      className="toy-card rounded-3xl p-5 sm:p-6 flex flex-col items-center text-center w-full"
      style={{ borderColor: visual.accentColor }}
    >
      {/* Large centered visual */}
      <div
        className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl flex items-center justify-center overflow-hidden border-4 border-white shadow-md"
        style={{ backgroundColor: visual.bgColor }}
      >
        {showImage ? (
          <img
            src={visual.imageUrl}
            alt={visual.label}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-7xl sm:text-8xl leading-none select-none" role="img" aria-label={visual.label}>
            {visual.emoji || '🌟'}
          </span>
        )}
      </div>

      {/* Big readable 1–2 word Turkish label */}
      <p
        className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-wide leading-tight"
        style={{ color: visual.accentColor }}
      >
        {visual.label}
      </p>

      {/* Simple 1–2 short sentence caption */}
      <p className="mt-1.5 text-base font-semibold text-[#3B2B1F] leading-snug max-w-md">
        {text}
      </p>

      {/* Always visible & clickable audio read-aloud button */}
      <button
        type="button"
        onClick={onSpeak}
        className="mt-4 min-h-[48px] px-6 rounded-2xl font-display text-base font-bold text-white inline-flex items-center gap-2 cursor-pointer shadow-sm"
        style={{ backgroundColor: visual.accentColor }}
      >
        <Volume2 className={`w-5 h-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
        <span>{isSpeaking ? 'Okunuyor...' : 'Sesli Dinle'}</span>
      </button>
    </div>
  );
}
