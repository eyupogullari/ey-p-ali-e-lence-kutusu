import { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, Home, Lock, MessageCircleHeart, Phone, Settings, Star } from 'lucide-react';
import {
  ANIMALS,
  DEFAULT_SETTINGS,
  type AgeGroup,
  type AnimalCharacter,
  type AppSettings,
  type AppTab,
} from './data/animals';
import { getAgeProfile, pickIncomingCaller } from './game/gameLogic';
import { AgeOnboarding } from './components/AgeOnboarding';
import { AnimalAvatar } from './components/AnimalAvatar';
import { PhoneView } from './components/PhoneView';
import { GamesView } from './components/GamesView';
import { AskView } from './components/AskView';
import { IncomingCallOverlay } from './components/IncomingCallOverlay';
import { ActiveCallOverlay } from './components/ActiveCallOverlay';
import { ParentSettingsModal } from './components/ParentSettingsModal';
import { AdultLockModal } from './components/AdultLockModal';
import { OfflineBanner } from './components/OfflineBanner';
import { PWAInstallButton } from './components/PWAInstallButton';
import { UpdatePromptModal } from './components/UpdatePromptModal';
import { playDialTone, playTapSound, unlockAudioEngine } from './utils/sound';
import {
  exitAppFullscreen,
  isFullscreenActive,
  pushBackGuardState,
  requestAppFullscreen,
} from './utils/childLock';

const SETTINGS_KEY = 'eyup_ali_settings_v1';
const STARS_KEY = 'eyup_ali_stars_v1';
const CHILD_LOCK_KEY = 'eyup_ali_child_lock_v1';

function loadChildLock(): boolean {
  try {
    const raw = localStorage.getItem(CHILD_LOCK_KEY);
    if (raw === null) return true;
    return raw !== '0';
  } catch {
    return true;
  }
}

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      childName: typeof parsed.childName === 'string' && parsed.childName.trim() ? parsed.childName : 'Eyüp Ali',
      ageGroup:
        parsed.ageGroup === '0-1' ||
        parsed.ageGroup === '1-2' ||
        parsed.ageGroup === '2-3' ||
        parsed.ageGroup === '3-4'
          ? parsed.ageGroup
          : null,
      autoRingEnabled: typeof parsed.autoRingEnabled === 'boolean' ? parsed.autoRingEnabled : true,
      autoRingIntervalSec:
        typeof parsed.autoRingIntervalSec === 'number' && parsed.autoRingIntervalSec >= 10
          ? parsed.autoRingIntervalSec
          : 120,
      autoRingAnimalId: typeof parsed.autoRingAnimalId === 'string' ? parsed.autoRingAnimalId : 'random',
      voiceEnabled: typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : true,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function loadStars(): number {
  try {
    const raw = localStorage.getItem(STARS_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function hasAutostartParam(): boolean {
  try {
    if (typeof window === 'undefined' || !window.location || !window.location.search) return false;
    if (typeof URLSearchParams !== 'undefined') {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    }
    return window.location.search.indexOf('autostart=1') !== -1;
  } catch {
    return false;
  }
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => {
    const loaded = loadSettings();
    if (hasAutostartParam() && !loaded.ageGroup) {
      return { ...loaded, ageGroup: '2-3' };
    }
    return loaded;
  });
  const [stars, setStars] = useState<number>(loadStars);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (hasAutostartParam()) return false;
    return !loadSettings().ageGroup;
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsPreUnlocked, setSettingsPreUnlocked] = useState(false);
  const [childLockActive, setChildLockActive] = useState<boolean>(loadChildLock);
  const [adultLockReason, setAdultLockReason] = useState<'settings' | 'exit' | null>(null);
  const [incomingAnimal, setIncomingAnimal] = useState<AnimalCharacter | null>(null);
  const [activeCallAnimal, setActiveCallAnimal] = useState<AnimalCharacter | null>(null);
  const [secondsUntilRing, setSecondsUntilRing] = useState<number>(() => loadSettings().autoRingIntervalSec);

  const ageGroup: AgeGroup = settings.ageGroup ?? '2-3';
  const profile = getAgeProfile(ageGroup);

  const setChildLockPersisted = useCallback((enabled: boolean) => {
    setChildLockActive(enabled);
    try {
      localStorage.setItem(CHILD_LOCK_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const guardPushedRef = useRef(false);

  const activateChildLock = useCallback(() => {
    setChildLockPersisted(true);
    unlockAudioEngine();
    requestAppFullscreen();
    if (!guardPushedRef.current) {
      pushBackGuardState();
      guardPushedRef.current = true;
    }
  }, [setChildLockPersisted]);

  // Browser back-button guard + gentle fullscreen re-entry when Child Lock is active
  useEffect(() => {
    if (showOnboarding || !childLockActive) {
      guardPushedRef.current = false;
      return;
    }

    if (!guardPushedRef.current) {
      pushBackGuardState();
      guardPushedRef.current = true;
    }

    const handlePopState = () => {
      pushBackGuardState();
      guardPushedRef.current = true;
      setAdultLockReason((cur) => cur ?? 'exit');
    };

    const handleFirstPlayTouch = () => {
      if (!settingsOpen && !adultLockReason && !isFullscreenActive()) {
        requestAppFullscreen();
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pointerdown', handleFirstPlayTouch, { passive: true });
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pointerdown', handleFirstPlayTouch);
    };
  }, [adultLockReason, childLockActive, settingsOpen, showOnboarding]);

  const saveSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    setSecondsUntilRing(next.autoRingIntervalSec);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const earnStar = useCallback((amount = 1) => {
    setStars((prev) => {
      const next = prev + amount;
      try {
        localStorage.setItem(STARS_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const triggerIncomingCall = useCallback(() => {
    if (activeCallAnimal || incomingAnimal) return;
    const caller = pickIncomingCaller(ANIMALS, settings.autoRingAnimalId);
    setIncomingAnimal(caller);
    setSecondsUntilRing(settings.autoRingIntervalSec);
  }, [activeCallAnimal, incomingAnimal, settings.autoRingAnimalId, settings.autoRingIntervalSec]);

  // Auto-ring phone timer when enabled and not currently on a call or onboarding
  useEffect(() => {
    if (showOnboarding || !settings.autoRingEnabled || incomingAnimal || activeCallAnimal || settingsOpen) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsUntilRing((prev) => {
        if (prev <= 1) {
          const caller = pickIncomingCaller(ANIMALS, settings.autoRingAnimalId);
          setIncomingAnimal(caller);
          return settings.autoRingIntervalSec;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    activeCallAnimal,
    incomingAnimal,
    settings.autoRingAnimalId,
    settings.autoRingEnabled,
    settings.autoRingIntervalSec,
    settingsOpen,
    showOnboarding,
  ]);

  const handleCallAnimal = (animal: AnimalCharacter) => {
    playDialTone(settings.sfxEnabled);
    setActiveCallAnimal(animal);
  };

  const handleTabChange = (tab: AppTab) => {
    playTapSound(settings.sfxEnabled);
    setActiveTab(tab);
  };

  if (showOnboarding) {
    return (
      <>
        <AgeOnboarding
          initialName={settings.childName}
          initialAge={settings.ageGroup}
          onComplete={(name, chosenAge) => {
            playTapSound(settings.sfxEnabled);
            saveSettings({ ...settings, childName: name, ageGroup: chosenAge });
            setShowOnboarding(false);
            activateChildLock();
          }}
        />
        <UpdatePromptModal />
      </>
    );
  }

  const navItems: { id: AppTab; label: string; Icon: typeof Home }[] = [
    { id: 'home', label: 'Ana Sayfa', Icon: Home },
    { id: 'phone', label: 'Telefon', Icon: Phone },
    { id: 'games', label: 'Oyunlar', Icon: Gamepad2 },
    { id: 'ask', label: 'Soru Sor', Icon: MessageCircleHeart },
  ];

  return (
    <div className="min-h-screen bg-[#FAF6EF] text-[#3B2B1F] flex flex-col">
      {/* Top Bar (3-zone on desktop, compact 52px on mobile) */}
      <header className="sticky top-0 z-30 header-surface backdrop-blur-md border-b border-[#ECE2D2]">
        <div className="max-w-6xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => handleTabChange('home')}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#3B2B1F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.childName === 'Eyüp Ali' ? "Eyüp Ali'nin Kutusu" : `${settings.childName} · Eğlence Kutusu`}
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Ana menü">
            {navItems.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleTabChange(id)}
                className={`text-sm font-bold whitespace-nowrap shrink-0 py-1 cursor-pointer transition-colors ${
                  activeTab === id
                    ? 'text-[#F25C54] underline decoration-2 underline-offset-8'
                    : 'text-[#6E5B4C] hover:text-[#3B2B1F]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <span
              className="inline-flex items-center gap-1 text-sm font-display font-bold text-[#3B2B1F] tabular-nums whitespace-nowrap"
              aria-label={`Toplam ${stars} yıldız`}
            >
              <Star className="w-5 h-5 text-[#F5B700] fill-[#F5B700]" />
              <span>{stars}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                if (childLockActive) {
                  setAdultLockReason('settings');
                } else {
                  setSettingsPreUnlocked(false);
                  setSettingsOpen(true);
                }
              }}
              aria-label={childLockActive ? 'Yetişkin kilidi ve ayarlar' : 'Aile ayarlarını aç'}
              title={childLockActive ? 'Yetişkin Kilidi' : 'Aile Ayarları'}
              className={`min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center cursor-pointer transition-colors ${
                childLockActive
                  ? 'bg-[#FAF6EF] border border-[#E2D6C3] text-[#8B7867] hover:text-[#3B2B1F]'
                  : 'bg-white border border-[#ECE2D2] text-[#3B2B1F] hover:border-[#F5B700]'
              }`}
            >
              {childLockActive ? <Lock className="w-4 h-4" /> : <Settings className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 sm:py-7 pb-24 md:pb-10">
        {activeTab === 'home' && (
          <div className="space-y-7">
            {/* Warm sunlit hero banner */}
            <section className="toy-card rounded-3xl p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-3 text-center lg:text-left">
                <p className="text-sm font-bold text-[#6E5B4C]">
                  {profile.label} · {profile.title}
                </p>
                <h1
                  className="font-display text-3xl sm:text-5xl font-bold text-[#3B2B1F] leading-[1.12] tracking-tight"
                  style={{ textWrap: 'balance' }}
                >
                  Merhaba {settings.childName}, bugün kimle oynayalım?
                </h1>
                <p className="text-base text-[#6E5B4C] max-w-xl mx-auto lg:mx-0">
                  Bir hayvan arkadaşını telefonla ara, zeka oyunlarıyla yıldız topla veya Bilge'ye merak ettiğini sor.
                </p>
                <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                  <button
                    type="button"
                    onClick={() => handleTabChange('phone')}
                    className="toy-btn-coral min-h-[54px] px-7 rounded-2xl font-display text-lg font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <Phone className="w-5 h-5" />
                    <span>Telefonu Aç</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerIncomingCall}
                    className="toy-btn-green min-h-[54px] px-6 rounded-2xl font-display text-base font-bold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                  >
                    <span>Şimdi Çaldır</span>
                  </button>
                  <PWAInstallButton compact />
                </div>
              </div>

              <div className="lg:col-span-5 flex items-center justify-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={() => handleCallAnimal(ANIMALS[1])}
                  aria-label="Kedi Pamuk'u ara"
                  className="cursor-pointer"
                >
                  <AnimalAvatar animal={ANIMALS[1]} size="md" animation="idle" className="border-4 border-white shadow-md" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCallAnimal(ANIMALS[0])}
                  aria-label="Aslan Leo'yu ara"
                  className="cursor-pointer"
                >
                  <AnimalAvatar animal={ANIMALS[0]} size="lg" animation="idle" className="border-4 border-white shadow-lg" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCallAnimal(ANIMALS[2])}
                  aria-label="Fil Dodo'yu ara"
                  className="cursor-pointer"
                >
                  <AnimalAvatar animal={ANIMALS[2]} size="md" animation="idle" className="border-4 border-white shadow-md" />
                </button>
              </div>
            </section>

            {/* Primary toybox activity cards */}
            <section aria-label="Etkinlikler" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              <button
                type="button"
                onClick={() => handleTabChange('phone')}
                className="toy-card rounded-3xl p-5 text-left flex items-center gap-4 cursor-pointer hover:border-[#34A853]"
              >
                <span className="w-14 h-14 rounded-2xl bg-[#E9F7EC] text-[#25803D] flex items-center justify-center shrink-0">
                  <Phone className="w-7 h-7" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#3B2B1F]">Hayvan Telefonu</h2>
                  <p className="text-sm text-[#6E5B4C]">Sevimli arkadaşlarla konuş</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('games')}
                className="toy-card rounded-3xl p-5 text-left flex items-center gap-4 cursor-pointer hover:border-[#F5B700]"
              >
                <span className="w-14 h-14 rounded-2xl bg-[#FFF3CF] text-[#C99400] flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-7 h-7" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#3B2B1F]">Zeka Oyunları</h2>
                  <p className="text-sm text-[#6E5B4C]">Hafıza, renk, ses ve sayma</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleTabChange('ask')}
                className="toy-card rounded-3xl p-5 text-left flex items-center gap-4 cursor-pointer hover:border-[#6F58B8]"
              >
                <span className="w-14 h-14 rounded-2xl bg-[#EEE9FA] text-[#6F58B8] flex items-center justify-center shrink-0">
                  <MessageCircleHeart className="w-7 h-7" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold text-[#3B2B1F]">Soru Sor</h2>
                  <p className="text-sm text-[#6E5B4C]">Arkadaşça merak ettiklerini sor</p>
                </div>
              </button>
            </section>

            {/* Quick tap animal phone row */}
            <section className="space-y-4">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl font-bold text-[#3B2B1F]">
                  Hayvan Arkadaşların
                </h2>
                <button
                  type="button"
                  onClick={() => handleTabChange('phone')}
                  className="text-sm font-bold text-[#2B8CEE] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Tümünü gör
                </button>
              </div>
              <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
                {ANIMALS.map((animal) => (
                  <button
                    key={animal.id}
                    type="button"
                    onClick={() => handleCallAnimal(animal)}
                    aria-label={`${animal.name} ile konuş`}
                    className="toy-card rounded-3xl p-3 flex flex-col items-center text-center cursor-pointer hover:border-[#F5B700]"
                  >
                    <AnimalAvatar animal={animal} size="md" animation="idle" className="w-full aspect-square h-auto rounded-2xl" />
                    <span className="mt-2 font-display text-sm font-bold text-[#3B2B1F] truncate w-full">
                      {animal.name}
                    </span>
                    <span className="text-xs font-bold text-[#6E5B4C]">{animal.soundLabel}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'phone' && (
          <PhoneView
            settings={settings}
            secondsUntilRing={secondsUntilRing}
            onCallAnimal={handleCallAnimal}
            onTriggerRingNow={triggerIncomingCall}
            onToggleAutoRing={() =>
              saveSettings({ ...settings, autoRingEnabled: !settings.autoRingEnabled })
            }
          />
        )}

        {activeTab === 'games' && (
          <GamesView
            ageGroup={ageGroup}
            sfxEnabled={settings.sfxEnabled}
            voiceEnabled={settings.voiceEnabled}
            stars={stars}
            onEarnStar={earnStar}
          />
        )}

        {activeTab === 'ask' && (
          <AskView
            childName={settings.childName}
            ageGroup={ageGroup}
            voiceEnabled={settings.voiceEnabled}
          />
        )}
      </main>

      {/* Mobile Thumb-Zone Bottom Navigation Bar (64px) */}
      <nav
        aria-label="Alt menü"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 nav-surface backdrop-blur-md border-t border-[#ECE2D2] pb-safe"
      >
        <div className="grid grid-cols-4 items-center h-16">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleTabChange(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[48px] cursor-pointer transition-colors ${
                  active ? 'text-[#F25C54]' : 'text-[#6E5B4C]'
                }`}
              >
                <Icon className="w-6 h-6" strokeWidth={active ? 2.5 : 2} />
                <span className="text-[11px] font-bold mt-0.5 whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Incoming Call Overlay ("Telefon Çalıyor!") */}
      {incomingAnimal && !activeCallAnimal && (
        <IncomingCallOverlay
          animal={incomingAnimal}
          childName={settings.childName}
          sfxEnabled={settings.sfxEnabled}
          onAnswer={() => {
            const caller = incomingAnimal;
            setIncomingAnimal(null);
            setActiveCallAnimal(caller);
          }}
          onDecline={() => {
            setIncomingAnimal(null);
            setSecondsUntilRing(settings.autoRingIntervalSec);
          }}
        />
      )}

      {/* Active Talking Animal Call */}
      {activeCallAnimal && (
        <ActiveCallOverlay
          animal={activeCallAnimal}
          childName={settings.childName}
          ageGroup={ageGroup}
          voiceEnabled={settings.voiceEnabled}
          onToggleVoice={() =>
            saveSettings({ ...settings, voiceEnabled: !settings.voiceEnabled })
          }
          onEndCall={() => {
            setActiveCallAnimal(null);
            setSecondsUntilRing(settings.autoRingIntervalSec);
          }}
          onEarnStar={() => earnStar(1)}
        />
      )}

      {/* Adult Verification Child-Lock Modal */}
      {adultLockReason && (
        <AdultLockModal
          reason={adultLockReason}
          onUnlockSettings={() => {
            setAdultLockReason(null);
            setSettingsPreUnlocked(true);
            setSettingsOpen(true);
          }}
          onExitChildLock={() => {
            setAdultLockReason(null);
            setChildLockPersisted(false);
            exitAppFullscreen();
          }}
          onCancel={() => {
            setAdultLockReason(null);
            if (childLockActive) {
              requestAppFullscreen();
              pushBackGuardState();
            }
          }}
        />
      )}

      {/* Parent Settings Modal */}
      {settingsOpen && (
        <ParentSettingsModal
          settings={settings}
          initialUnlocked={settingsPreUnlocked}
          childLockEnabled={childLockActive}
          onToggleChildLock={() => {
            const next = !childLockActive;
            setChildLockPersisted(next);
            if (next) {
              requestAppFullscreen();
              pushBackGuardState();
            } else {
              exitAppFullscreen();
            }
          }}
          onStartChildLockNow={() => {
            activateChildLock();
          }}
          onSave={saveSettings}
          onClose={() => {
            setSettingsOpen(false);
            setSettingsPreUnlocked(false);
          }}
          onTriggerRingNow={triggerIncomingCall}
          onResetProgress={() => {
            setStars(0);
            try {
              localStorage.setItem(STARS_KEY, '0');
            } catch {
              // Ignore
            }
          }}
          onReplayOnboarding={() => setShowOnboarding(true)}
        />
      )}

      <OfflineBanner />
      <UpdatePromptModal />
    </div>
  );
}
