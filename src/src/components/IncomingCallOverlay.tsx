import { useEffect } from 'react';
import { Phone, PhoneOff } from 'lucide-react';
import type { AnimalCharacter } from '../data/animals';
import { AnimalAvatar } from './AnimalAvatar';
import { startRingtone, stopRingtone } from '../utils/sound';

interface IncomingCallOverlayProps {
  animal: AnimalCharacter;
  childName: string;
  sfxEnabled: boolean;
  onAnswer: () => void;
  onDecline: () => void;
}

export function IncomingCallOverlay({
  animal,
  childName,
  sfxEnabled,
  onAnswer,
  onDecline,
}: IncomingCallOverlayProps) {
  useEffect(() => {
    startRingtone(animal.ringFreqs, sfxEnabled);
    return () => {
      stopRingtone();
    };
  }, [animal, sfxEnabled]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${animal.name} arıyor`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-12 text-center bg-[#FAF6EF]"
    >
      <div className="pt-safe">
        <p className="text-base font-bold text-[#6E5B4C]">{childName} için gelen arama</p>
        <h2 className="mt-1 font-display text-4xl font-bold text-[#3B2B1F]">
          {animal.name}
        </h2>
        <p className="mt-1 text-lg font-bold" style={{ color: animal.accentHex }}>
          {animal.soundLabel}
        </p>
      </div>

      <div className="relative flex items-center justify-center my-6">
        <span
          className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full animate-ring-wave"
          style={{ border: `4px solid ${animal.accentHex}` }}
          aria-hidden="true"
        />
        <span
          className="absolute w-52 h-52 sm:w-64 sm:h-64 rounded-full animate-ring-wave"
          style={{ border: `4px solid ${animal.accentHex}`, animationDelay: '0.6s' }}
          aria-hidden="true"
        />
        <AnimalAvatar
          animal={animal}
          size="xl"
          animation="ringing"
          className="relative z-10 border-[6px] border-white shadow-xl"
        />
      </div>

      <div className="w-full max-w-sm pb-safe">
        <p className="mb-6 text-base font-bold text-[#6E5B4C]">
          Telefon çalıyor! Açmak için yeşil düğmeye dokun.
        </p>
        <div className="flex items-end justify-around gap-6">
          <button
            type="button"
            onClick={() => {
              stopRingtone();
              onDecline();
            }}
            aria-label="Aramayı kapat"
            className="flex flex-col items-center gap-2 cursor-pointer group"
          >
            <span className="toy-btn-coral w-20 h-20 rounded-full flex items-center justify-center">
              <PhoneOff className="w-9 h-9" />
            </span>
            <span className="font-display text-lg font-bold text-[#3B2B1F]">Kapat</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopRingtone();
              onAnswer();
            }}
            aria-label="Aramayı aç"
            className="flex flex-col items-center gap-2 cursor-pointer group"
          >
            <span className="toy-btn-green w-24 h-24 rounded-full flex items-center justify-center animate-ring-shake">
              <Phone className="w-11 h-11" />
            </span>
            <span className="font-display text-xl font-bold text-[#25803D]">Aç</span>
          </button>
        </div>
      </div>
    </div>
  );
}
