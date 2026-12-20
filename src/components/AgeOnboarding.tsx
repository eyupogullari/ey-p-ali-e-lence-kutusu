import { useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { ANIMALS, type AgeGroup } from '../data/animals';
import { AGE_PROFILES } from '../game/gameLogic';
import { AnimalAvatar } from './AnimalAvatar';

interface AgeOnboardingProps {
  initialName: string;
  initialAge: AgeGroup | null;
  onComplete: (name: string, ageGroup: AgeGroup) => void;
}

const AGE_ORDER: AgeGroup[] = ['0-1', '1-2', '2-3', '3-4'];

export function AgeOnboarding({ initialName, initialAge, onComplete }: AgeOnboardingProps) {
  const [name, setName] = useState(initialName || 'Eyüp Ali');
  const [selectedAge, setSelectedAge] = useState<AgeGroup>(initialAge ?? '2-3');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim() || 'Eyüp Ali';
    onComplete(cleaned, selectedAge);
  };

  const previewAnimals = ANIMALS.slice(0, 3);

  return (
    <div className="min-h-screen bg-[#FAF6EF] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-2xl">
        <div className="flex justify-center items-end gap-3 sm:gap-5 mb-6">
          {previewAnimals.map((animal, idx) => (
            <AnimalAvatar
              key={animal.id}
              animal={animal}
              size={idx === 1 ? 'lg' : 'md'}
              animation="idle"
              className="border-4 border-white shadow-md"
            />
          ))}
        </div>

        <form onSubmit={handleSubmit} className="toy-card rounded-3xl p-6 sm:p-8">
          <div className="text-center">
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3B2B1F] tracking-tight" style={{ textWrap: 'balance' }}>
              Eyüp Ali'nin Eğlence Kutusu
            </h1>
            <p className="mt-2 text-base text-[#6E5B4C] max-w-md mx-auto">
              İlk kurulumda çocuğunuzun yaş grubunu seçin; telefon sohbetleri ve zeka oyunları buna göre otomatik ayarlanır.
            </p>
          </div>

          <div className="mt-6">
            <label htmlFor="child-name-input" className="block text-sm font-bold text-[#3B2B1F] mb-2">
              Çocuğun Adı
            </label>
            <input
              id="child-name-input"
              type="text"
              maxLength={28}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Eyüp Ali"
              className="w-full min-h-[52px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-4 text-lg font-bold text-[#3B2B1F] focus:outline-none focus:border-[#2B8CEE]"
            />
          </div>

          <fieldset className="mt-6">
            <legend className="text-sm font-bold text-[#3B2B1F] mb-3">
              Yaş Grubunu Seçin
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AGE_ORDER.map((ageId) => {
                const profile = AGE_PROFILES[ageId];
                const isActive = selectedAge === ageId;
                return (
                  <button
                    key={ageId}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedAge(ageId)}
                    className={`relative text-left rounded-2xl p-4 min-h-[84px] border-2 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2B8CEE] ${
                      isActive
                        ? 'bg-white shadow-[0_4px_0_rgba(59,43,31,0.12)]'
                        : 'bg-[#FAF6EF] border-[#ECE2D2] hover:bg-white'
                    }`}
                    style={{
                      borderColor: isActive ? profile.accentHex : undefined,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-display text-xl font-bold text-[#3B2B1F]">
                          {profile.label}
                        </div>
                        <div className="text-sm font-bold" style={{ color: profile.accentHex }}>
                          {profile.title}
                        </div>
                      </div>
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isActive ? 'text-white' : 'bg-[#ECE2D2] text-transparent'
                        }`}
                        style={{ backgroundColor: isActive ? profile.accentHex : undefined }}
                        aria-hidden="true"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-[#6E5B4C] leading-snug">
                      {profile.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <button
            type="submit"
            className="toy-btn-coral mt-7 w-full min-h-[58px] rounded-2xl font-display text-xl font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShieldCheck className="w-6 h-6" />
            <span>Çocuk Modunu Başlat</span>
          </button>
          <p className="mt-2.5 text-center text-xs font-bold text-[#6E5B4C]">
            Tam ekran ve geri tuşu koruması otomatik devreye girer.
          </p>
        </form>
      </div>
    </div>
  );
}
