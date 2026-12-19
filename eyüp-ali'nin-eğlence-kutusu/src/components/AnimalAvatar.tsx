import { useState } from 'react';
import type { AnimalCharacter } from '../data/animals';

interface AnimalAvatarProps {
  animal: AnimalCharacter;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animation?: 'idle' | 'talking' | 'ringing' | 'none';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AnimalAvatarProps['size']>, string> = {
  sm: 'w-14 h-14 rounded-2xl',
  md: 'w-24 h-24 rounded-3xl',
  lg: 'w-32 h-32 rounded-full',
  xl: 'w-44 h-44 sm:w-52 sm:h-52 rounded-full',
};

export function AnimalAvatar({
  animal,
  size = 'md',
  animation = 'idle',
  className = '',
}: AnimalAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const animClass =
    animation === 'talking'
      ? 'animate-talk-bounce'
      : animation === 'ringing'
        ? 'animate-ring-shake'
        : animation === 'idle'
          ? 'animate-gentle-bob'
          : '';

  return (
    <div
      className={`relative overflow-hidden shrink-0 ${animal.bgClass} ${SIZE_CLASSES[size]} ${animClass} ${className}`}
      style={{ borderColor: `${animal.accentHex}33` }}
    >
      {!imgError ? (
        <img
          src={animal.image}
          alt={`${animal.name} - ${animal.shortDesc}`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover scale-[1.18] select-none pointer-events-none"
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center text-4xl select-none"
          aria-hidden="true"
        >
          <span>{animal.fallbackEmoji}</span>
        </div>
      )}
    </div>
  );
}
