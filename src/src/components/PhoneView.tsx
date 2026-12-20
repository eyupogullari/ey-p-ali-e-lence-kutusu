import { Bell, BellOff, Phone, PhoneIncoming } from 'lucide-react';
import { ANIMALS, type AnimalCharacter, type AppSettings } from '../data/animals';
import { formatCallTimer } from '../game/gameLogic';
import { AnimalAvatar } from './AnimalAvatar';

interface PhoneViewProps {
  settings: AppSettings;
  secondsUntilRing: number;
  onCallAnimal: (animal: AnimalCharacter) => void;
  onTriggerRingNow: () => void;
  onToggleAutoRing: () => void;
}

export function PhoneView({
  settings,
  secondsUntilRing,
  onCallAnimal,
  onTriggerRingNow,
  onToggleAutoRing,
}: PhoneViewProps) {
  const preferredAnimal =
    settings.autoRingAnimalId === 'random'
      ? null
      : ANIMALS.find((a) => a.id === settings.autoRingAnimalId) ?? null;

  return (
    <section className="space-y-6">
      {/* Phone mode & auto-ring control strip */}
      <div className="toy-card rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B2B1F]">
            Hayvan Telefonu
          </h1>
          <p className="text-sm sm:text-base text-[#6E5B4C]">
            {settings.autoRingEnabled
              ? `Telefon modu açık · ${formatCallTimer(secondsUntilRing)} sonra ${
                  preferredAnimal ? preferredAnimal.name : 'bir arkadaşın'
                } arayacak`
              : 'Otomatik çaldırma kapalı · İstersen istediğin arkadaşı hemen arayabilirsin'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoRing}
            aria-pressed={settings.autoRingEnabled}
            className={`min-h-[48px] px-4 rounded-2xl border-2 font-display font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
              settings.autoRingEnabled
                ? 'bg-[#E9F7EC] border-[#34A853] text-[#25803D]'
                : 'bg-[#FAF6EF] border-[#ECE2D2] text-[#6E5B4C]'
            }`}
          >
            {settings.autoRingEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
            <span>{settings.autoRingEnabled ? 'Otomatik Çal: Açık' : 'Otomatik Çal: Kapalı'}</span>
          </button>

          <button
            type="button"
            onClick={onTriggerRingNow}
            className="toy-btn-green min-h-[48px] px-5 rounded-2xl font-display font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <PhoneIncoming className="w-5 h-5" />
            <span>Şimdi Çaldır</span>
          </button>
        </div>
      </div>

      {/* Animal directory grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
        {ANIMALS.map((animal) => (
          <button
            key={animal.id}
            type="button"
            onClick={() => onCallAnimal(animal)}
            aria-label={`${animal.name}'ı ara`}
            className="toy-card rounded-3xl p-4 sm:p-5 flex flex-col items-center text-center cursor-pointer hover:border-[#F5B700] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B8CEE]"
          >
            <AnimalAvatar
              animal={animal}
              size="lg"
              animation="idle"
              className="border-4 border-white shadow-sm"
            />
            <span className="mt-3 font-display text-lg sm:text-xl font-bold text-[#3B2B1F]">
              {animal.name}
            </span>
            <span className="text-xs sm:text-sm font-bold text-[#6E5B4C] mt-0.5">
              {animal.soundLabel} · {animal.species}
            </span>
            <span
              className="mt-3 inline-flex items-center justify-center gap-2 w-full min-h-[46px] rounded-2xl font-display font-semibold text-white text-sm"
              style={{ backgroundColor: '#34A853' }}
            >
              <Phone className="w-4 h-4" />
              <span>Ara</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
