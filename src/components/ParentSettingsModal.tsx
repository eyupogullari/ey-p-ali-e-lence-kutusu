import { useState } from 'react';
import {
  Bell,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  PhoneIncoming,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { ANIMALS, type AgeGroup, type AppSettings } from '../data/animals';
import { OFFLINE_QA_BANK } from '../data/offlineKnowledge';
import { AGE_PROFILES, verifyParentGate } from '../game/gameLogic';
import {
  AI_PROVIDERS,
  clearAIConfigKey,
  clearSavedMemory,
  deleteMemoryEntry,
  getProviderMeta,
  loadAIConfig,
  loadSavedMemory,
  saveAIConfig,
  testAIProviderConfig,
  type AIProviderConfig,
  type AIProviderId,
  type SavedMemoryEntry,
} from '../utils/aiMemory';
import { PWAInstallButton } from './PWAInstallButton';

interface ParentSettingsModalProps {
  settings: AppSettings;
  initialUnlocked?: boolean;
  childLockEnabled?: boolean;
  onToggleChildLock?: () => void;
  onStartChildLockNow?: () => void;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
  onTriggerRingNow: () => void;
  onResetProgress: () => void;
  onReplayOnboarding: () => void;
}

const INTERVAL_OPTIONS = [
  { label: '15 sn (Deneme)', value: 15 },
  { label: '1 dk', value: 60 },
  { label: '2 dk', value: 120 },
  { label: '5 dk', value: 300 },
  { label: '10 dk', value: 600 },
];

const AGE_ORDER: AgeGroup[] = ['0-1', '1-2', '2-3', '3-4'];

export function ParentSettingsModal({
  settings,
  initialUnlocked = false,
  childLockEnabled = true,
  onToggleChildLock,
  onStartChildLockNow,
  onSave,
  onClose,
  onTriggerRingNow,
  onResetProgress,
  onReplayOnboarding,
}: ParentSettingsModalProps) {
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [gateError, setGateError] = useState(false);
  const [draft, setDraft] = useState<AppSettings>({ ...settings });

  // Parent-only multi-provider AI configuration (never shown on child screens)
  const [aiConfig, setAiConfig] = useState<AIProviderConfig>(() => loadAIConfig());
  const [showApiKey, setShowApiKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<{ ok: boolean; message: string } | null>(null);

  // Parent-only localStorage Q&A memory state
  const [memoryEntries, setMemoryEntries] = useState<SavedMemoryEntry[]>(() => loadSavedMemory());
  const [showMemoryList, setShowMemoryList] = useState(false);

  const currentProviderMeta = getProviderMeta(aiConfig.provider);

  const handleGateChoice = (answer: number) => {
    if (verifyParentGate(2, 3, answer)) {
      setUnlocked(true);
      setGateError(false);
      setMemoryEntries(loadSavedMemory());
      setAiConfig(loadAIConfig());
    } else {
      setGateError(true);
    }
  };

  const handleProviderChange = (nextProvider: AIProviderId) => {
    const meta = getProviderMeta(nextProvider);
    setAiConfig((prev) => ({
      ...prev,
      provider: nextProvider,
      model: meta.defaultModel,
      customBaseUrl: nextProvider === 'custom' ? prev.customBaseUrl || meta.defaultBaseUrl : '',
    }));
    setKeyStatus(null);
  };

  const handleTestKey = async () => {
    setTestingKey(true);
    setKeyStatus(null);
    const result = await testAIProviderConfig(aiConfig);
    setKeyStatus(result);
    if (result.ok) {
      saveAIConfig(aiConfig);
    }
    setTestingKey(false);
  };

  const handleRemoveKey = () => {
    const cleared = clearAIConfigKey();
    setAiConfig(cleared);
    setKeyStatus({
      ok: true,
      message: 'API anahtarı silindi. Uygulama anahtarsız Vikipedi ve yerel hafıza ile çalışır.',
    });
  };

  const handleDeleteMemory = (id: string) => {
    setMemoryEntries(deleteMemoryEntry(id));
  };

  const handleClearMemory = () => {
    clearSavedMemory();
    setMemoryEntries([]);
  };

  const handleSave = () => {
    saveAIConfig(aiConfig);
    onSave({
      ...draft,
      childName: draft.childName.trim() || 'Eyüp Ali',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Aile Ayarları"
        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border-2 border-[#ECE2D2] max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-[#3B2B1F]">Aile Ayarları</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ayarları kapat"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-[#FAF6EF] cursor-pointer"
          >
            <X className="w-6 h-6 text-[#3B2B1F]" />
          </button>
        </div>

        {!unlocked ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#FFF3CF] text-[#E8A317] flex items-center justify-center mx-auto">
              <Lock className="w-8 h-8" />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#3B2B1F]">Ebeveyn Kontrolü</h3>
              <p className="text-sm text-[#6E5B4C] mt-1">
                Ayarlara, API sağlayıcı seçimine ve hafıza yönetimine girmek için işlemi yanıtlayın:
              </p>
              <p className="font-display text-3xl font-bold text-[#3B2B1F] mt-3">2 + 3 = ?</p>
            </div>
            <div className="flex items-center justify-center gap-3">
              {[3, 5, 7].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleGateChoice(val)}
                  className="toy-card min-w-[72px] min-h-[58px] rounded-2xl font-display text-2xl font-bold text-[#3B2B1F] cursor-pointer hover:border-[#2B8CEE]"
                >
                  {val}
                </button>
              ))}
            </div>
            {gateError && (
              <p className="text-sm font-bold text-[#D44139]">Yanlış oldu, tekrar deneyin.</p>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-6">
            {/* Child Name */}
            <div>
              <label htmlFor="settings-child-name" className="block text-sm font-bold text-[#3B2B1F] mb-1.5">
                Çocuğun Adı
              </label>
              <input
                id="settings-child-name"
                type="text"
                maxLength={28}
                value={draft.childName}
                onChange={(e) => setDraft({ ...draft, childName: e.target.value })}
                className="w-full min-h-[48px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-4 text-base font-bold text-[#3B2B1F]"
              />
            </div>

            {/* Age Group */}
            <div>
              <p className="text-sm font-bold text-[#3B2B1F] mb-2">Yaş Grubu</p>
              <div className="grid grid-cols-2 gap-2">
                {AGE_ORDER.map((ageId) => {
                  const p = AGE_PROFILES[ageId];
                  const active = draft.ageGroup === ageId;
                  return (
                    <button
                      key={ageId}
                      type="button"
                      onClick={() => setDraft({ ...draft, ageGroup: ageId })}
                      aria-pressed={active}
                      className={`min-h-[48px] rounded-2xl border-2 font-display font-bold text-sm cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#FFF3CF] border-[#F5B700] text-[#3B2B1F]'
                          : 'bg-[#FAF6EF] border-[#ECE2D2] text-[#6E5B4C]'
                      }`}
                    >
                      {p.label} · {p.title}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Auto-Ring Phone Mode */}
            <div className="pt-4 border-t-2 border-[#ECE2D2] space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Bell className="w-5 h-5 text-[#34A853]" />
                  <div>
                    <p className="text-sm font-bold text-[#3B2B1F]">Otomatik Telefon Çaldır</p>
                    <p className="text-xs text-[#6E5B4C]">Süre dolunca gerçek arama gibi çalar</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.autoRingEnabled}
                  aria-label="Otomatik telefon çaldırmayı aç veya kapat"
                  onClick={() => setDraft({ ...draft, autoRingEnabled: !draft.autoRingEnabled })}
                  className={`min-w-[60px] h-9 rounded-full p-1 transition-colors cursor-pointer ${
                    draft.autoRingEnabled ? 'bg-[#34A853]' : 'bg-[#D6CBB8]'
                  }`}
                >
                  <span
                    className={`block w-7 h-7 rounded-full bg-white shadow transition-transform ${
                      draft.autoRingEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {draft.autoRingEnabled && (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="ring-interval-select" className="block text-xs font-bold text-[#6E5B4C] mb-1">
                      Ne kadar sürede çalsın?
                    </label>
                    <select
                      id="ring-interval-select"
                      value={draft.autoRingIntervalSec}
                      onChange={(e) => setDraft({ ...draft, autoRingIntervalSec: Number(e.target.value) })}
                      className="w-full min-h-[46px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-sm font-bold text-[#3B2B1F]"
                    >
                      {INTERVAL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ring-animal-select" className="block text-xs font-bold text-[#6E5B4C] mb-1">
                      Hangi hayvan arasın?
                    </label>
                    <select
                      id="ring-animal-select"
                      value={draft.autoRingAnimalId}
                      onChange={(e) => setDraft({ ...draft, autoRingAnimalId: e.target.value })}
                      className="w-full min-h-[46px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-sm font-bold text-[#3B2B1F]"
                    >
                      <option value="random">Rastgele arkadaş</option>
                      {ANIMALS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.species})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  saveAIConfig(aiConfig);
                  onSave(draft);
                  onClose();
                  onTriggerRingNow();
                }}
                className="toy-btn-green w-full min-h-[48px] rounded-2xl font-display font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <PhoneIncoming className="w-5 h-5" />
                <span>Telefonu Şimdi Çaldır</span>
              </button>
            </div>

            {/* Parent-only Multi-Provider AI Settings (optional) */}
            <div className="pt-4 border-t-2 border-[#ECE2D2] space-y-3">
              <div className="flex items-start gap-2.5">
                <KeyRound className="w-5 h-5 text-[#6F58B8] mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-[#3B2B1F]">
                    Yapay Zeka Sağlayıcısı ve API Anahtarı (İsteğe Bağlı)
                  </p>
                  <p className="text-xs text-[#6E5B4C] mt-0.5 leading-snug">
                    Anahtar gerekmez: boş bırakırsanız ücretsiz Türkçe Vikipedi ve yerel hafıza çalışır. İsterseniz seçtiğiniz sağlayıcının anahtarını girebilirsiniz (yalnızca bu cihazda saklanır).
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="ai-provider-select" className="block text-xs font-bold text-[#6E5B4C] mb-1">
                  Sağlayıcı Seçin
                </label>
                <select
                  id="ai-provider-select"
                  value={aiConfig.provider}
                  onChange={(e) => handleProviderChange(e.target.value as AIProviderId)}
                  className="w-full min-h-[46px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-sm font-bold text-[#3B2B1F]"
                >
                  {AI_PROVIDERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="ai-model-input" className="block text-xs font-bold text-[#6E5B4C]">
                    Model Adı
                  </label>
                  <button
                    type="button"
                    onClick={() => setAiConfig((prev) => ({ ...prev, model: currentProviderMeta.defaultModel }))}
                    className="text-xs font-bold text-[#6F58B8] hover:underline cursor-pointer"
                  >
                    Varsayılanı kullan
                  </button>
                </div>
                <input
                  id="ai-model-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={aiConfig.model}
                  onChange={(e) => setAiConfig((prev) => ({ ...prev, model: e.target.value }))}
                  placeholder={currentProviderMeta.defaultModel}
                  className="w-full min-h-[44px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-sm font-mono text-[#3B2B1F] focus:outline-none focus:border-[#6F58B8]"
                />
              </div>

              {aiConfig.provider === 'custom' && (
                <div>
                  <label htmlFor="ai-baseurl-input" className="block text-xs font-bold text-[#6E5B4C] mb-1">
                    API Adresi (Base URL)
                  </label>
                  <input
                    id="ai-baseurl-input"
                    type="url"
                    autoComplete="off"
                    spellCheck={false}
                    value={aiConfig.customBaseUrl}
                    onChange={(e) => setAiConfig((prev) => ({ ...prev, customBaseUrl: e.target.value }))}
                    placeholder="https://openrouter.ai/api/v1"
                    className="w-full min-h-[44px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-sm font-mono text-[#3B2B1F] focus:outline-none focus:border-[#6F58B8]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="gemini-api-key-input" className="block text-xs font-bold text-[#6E5B4C] mb-1">
                  API Anahtarı ({currentProviderMeta.label})
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="gemini-api-key-input"
                    type={showApiKey ? 'text' : 'password'}
                    autoComplete="off"
                    spellCheck={false}
                    value={aiConfig.apiKey}
                    onChange={(e) => setAiConfig((prev) => ({ ...prev, apiKey: e.target.value }))}
                    placeholder={currentProviderMeta.keyPlaceholder}
                    className="flex-1 min-h-[46px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-sm font-mono text-[#3B2B1F] focus:outline-none focus:border-[#6F58B8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((v) => !v)}
                    aria-label={showApiKey ? 'Anahtarı gizle' : 'Anahtarı göster'}
                    className="min-w-[46px] min-h-[46px] rounded-2xl border-2 border-[#ECE2D2] bg-white flex items-center justify-center text-[#6E5B4C] cursor-pointer"
                  >
                    {showApiKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestKey}
                  disabled={testingKey || !aiConfig.apiKey.trim()}
                  className="min-h-[44px] px-4 rounded-2xl bg-[#EEE9FA] text-[#553D9E] font-bold text-sm disabled:opacity-45 cursor-pointer"
                >
                  {testingKey ? 'Test ediliyor...' : 'Bağlantıyı Test Et'}
                </button>
                {aiConfig.apiKey.trim() && (
                  <button
                    type="button"
                    onClick={handleRemoveKey}
                    className="min-h-[44px] px-4 rounded-2xl border-2 border-[#ECE2D2] text-[#D44139] font-bold text-sm cursor-pointer"
                  >
                    Anahtarı Sil
                  </button>
                )}
              </div>

              {keyStatus && (
                <p
                  role="status"
                  className={`text-xs font-bold ${keyStatus.ok ? 'text-[#25803D]' : 'text-[#D44139]'}`}
                >
                  {keyStatus.message}
                </p>
              )}
            </div>

            {/* Parent-only Local Q&A Memory Management */}
            <div className="pt-4 border-t-2 border-[#ECE2D2] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Database className="w-5 h-5 text-[#2B8CEE]" />
                  <div>
                    <p className="text-sm font-bold text-[#3B2B1F]">Soru-Cevap Hafızası</p>
                    <p className="text-xs text-[#6E5B4C] tabular-nums">
                      {OFFLINE_QA_BANK.length} hazır · {memoryEntries.length} öğrenilen kayıt
                    </p>
                  </div>
                </div>
                {memoryEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowMemoryList((v) => !v)}
                    className="min-h-[44px] px-3 text-xs font-bold text-[#2B8CEE] hover:underline cursor-pointer"
                  >
                    {showMemoryList ? 'Gizle' : 'Kayıtları gör'}
                  </button>
                )}
              </div>

              {showMemoryList && memoryEntries.length > 0 && (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {memoryEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-2xl bg-[#FAF6EF] border border-[#ECE2D2] p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 text-xs">
                        <p className="font-bold text-[#3B2B1F] truncate">
                          {entry.visual?.label ? `${entry.visual.label} · ` : ''}
                          {entry.question}
                        </p>
                        <p className="text-[#6E5B4C] line-clamp-2 mt-0.5">{entry.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMemory(entry.id)}
                        aria-label={`${entry.question} kaydını sil`}
                        className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#D44139] hover:bg-white cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {memoryEntries.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearMemory}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D44139] hover:underline min-h-[44px] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Öğrenilen hafızayı temizle</span>
                </button>
              )}
            </div>

            {/* Sound & Voice toggles */}
            <div className="pt-4 border-t-2 border-[#ECE2D2] space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[#3B2B1F]">
                  <Volume2 className="w-5 h-5 text-[#2B8CEE]" />
                  <span>Otomatik Sesli Okuma</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.voiceEnabled}
                  aria-label="Sesli okumayı aç veya kapat"
                  onClick={() => setDraft({ ...draft, voiceEnabled: !draft.voiceEnabled })}
                  className={`min-w-[60px] h-9 rounded-full p-1 transition-colors cursor-pointer ${
                    draft.voiceEnabled ? 'bg-[#2B8CEE]' : 'bg-[#D6CBB8]'
                  }`}
                >
                  <span
                    className={`block w-7 h-7 rounded-full bg-white shadow transition-transform ${
                      draft.voiceEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#3B2B1F]">Oyun & Zil Ses Efektleri</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.sfxEnabled}
                  aria-label="Ses efektlerini aç veya kapat"
                  onClick={() => setDraft({ ...draft, sfxEnabled: !draft.sfxEnabled })}
                  className={`min-w-[60px] h-9 rounded-full p-1 transition-colors cursor-pointer ${
                    draft.sfxEnabled ? 'bg-[#F5B700]' : 'bg-[#D6CBB8]'
                  }`}
                >
                  <span
                    className={`block w-7 h-7 rounded-full bg-white shadow transition-transform ${
                      draft.sfxEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Child Lock / Kiosk Protection toggle */}
            {onToggleChildLock && (
              <div className="pt-4 border-t-2 border-[#ECE2D2] space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="w-5 h-5 text-[#6F58B8]" />
                    <div>
                      <p className="text-sm font-bold text-[#3B2B1F]">Çocuk Kilidi (Kiosk)</p>
                      <p className="text-xs text-[#6E5B4C]">Tam ekran ve geri tuşu koruması</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={childLockEnabled}
                    aria-label="Çocuk kilidini aç veya kapat"
                    onClick={onToggleChildLock}
                    className={`min-w-[60px] h-9 rounded-full p-1 transition-colors cursor-pointer ${
                      childLockEnabled ? 'bg-[#6F58B8]' : 'bg-[#D6CBB8]'
                    }`}
                  >
                    <span
                      className={`block w-7 h-7 rounded-full bg-white shadow transition-transform ${
                        childLockEnabled ? 'translate-x-6' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
                {onStartChildLockNow && (
                  <button
                    type="button"
                    onClick={() => {
                      saveAIConfig(aiConfig);
                      onSave({
                        ...draft,
                        childName: draft.childName.trim() || 'Eyüp Ali',
                      });
                      onClose();
                      onStartChildLockNow();
                    }}
                    className="w-full min-h-[46px] rounded-2xl bg-[#EEE9FA] text-[#4C368F] font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Tam Ekran & Çocuk Modunu Başlat</span>
                  </button>
                )}
              </div>
            )}

            {/* Android PWA Install */}
            <PWAInstallButton />

            {/* Utilities */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t-2 border-[#ECE2D2]">
              <button
                type="button"
                onClick={() => {
                  saveAIConfig(aiConfig);
                  onReplayOnboarding();
                  onClose();
                }}
                className="text-sm font-bold text-[#6E5B4C] hover:text-[#3B2B1F] underline cursor-pointer min-h-[44px]"
              >
                Yaş ekranını tekrar aç
              </button>
              <button
                type="button"
                onClick={onResetProgress}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#D44139] hover:underline cursor-pointer min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Yıldızları sıfırla</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="toy-btn-coral w-full min-h-[54px] rounded-2xl font-display text-lg font-bold cursor-pointer"
            >
              Ayarları Kaydet
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
