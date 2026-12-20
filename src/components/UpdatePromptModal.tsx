import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import { registerSW } from 'virtual:pwa-register';
import {
  applyInstantSWUpdate,
  checkRemoteBuildUpdate,
  getCurrentBuildId,
  safeCheckRegistrationUpdate,
  shouldTriggerBackgroundCheck,
  SW_UPDATE_INTERVAL_MS,
} from '../utils/swUpdate';

export const SW_UPDATE_PREVIEW_EVENT = 'eyup-ali-sw-update-available';

export async function runManualUpdateCheck(): Promise<{ hasUpdate: boolean; message: string }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      hasUpdate: false,
      message: 'Güncelleme kontrolü için internet bağlantısı gerekiyor.',
    };
  }
  const currentBuild = getCurrentBuildId();
  let swHasWaiting = false;
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await safeCheckRegistrationUpdate(reg);
        if (reg.waiting || reg.installing) {
          swHasWaiting = true;
        }
      }
    } catch {
      // Ignore SW check error and rely on version.json
    }
  }
  const remote = await checkRemoteBuildUpdate(currentBuild);
  if (remote.hasUpdate || swHasWaiting) {
    window.dispatchEvent(new CustomEvent(SW_UPDATE_PREVIEW_EVENT, { detail: { remoteBuildId: remote.remoteBuildId } }));
    return {
      hasUpdate: true,
      message: 'Yeni sürüm bulundu! Güncelleme penceresi açıldı.',
    };
  }
  return {
    hasUpdate: false,
    message: `Uygulama güncel! (${currentBuild})`,
  };
}

export function UpdatePromptModal() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [remoteBuildId, setRemoteBuildId] = useState<string | undefined>(undefined);
  const [updating, setUpdating] = useState(false);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const dismissedForBuildRef = useRef<string | null>(null);

  const checkAllSources = useCallback(async () => {
    await safeCheckRegistrationUpdate(registrationRef.current);
    const remote = await checkRemoteBuildUpdate(getCurrentBuildId());
    if (remote.hasUpdate && dismissedForBuildRef.current !== (remote.remoteBuildId ?? 'sw')) {
      setRemoteBuildId(remote.remoteBuildId);
      setUpdateAvailable(true);
    }
  }, []);

  useEffect(() => {
    let intervalId: number | undefined;

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          if (dismissedForBuildRef.current !== 'sw') {
            setUpdateAvailable(true);
          }
        },
        onRegisteredSW(_swUrl, registration) {
          registrationRef.current = registration ?? null;
          if (!registration) return;

          void checkAllSources();

          intervalId = window.setInterval(() => {
            void checkAllSources();
          }, SW_UPDATE_INTERVAL_MS);
        },
      });
      updateSWRef.current = updateSW;
    }

    // Always run uncached version.json check right on launch even if SW is missing/stale
    void checkAllSources();

    const handleVisibilityChange = () => {
      if (shouldTriggerBackgroundCheck(document.visibilityState)) {
        void checkAllSources();
      }
    };

    const handleFocusOrShow = () => {
      void checkAllSources();
    };

    const handlePreviewEvent = (event: Event) => {
      const custom = event as CustomEvent<{ remoteBuildId?: string }>;
      if (custom?.detail?.remoteBuildId) {
        setRemoteBuildId(custom.detail.remoteBuildId);
      }
      dismissedForBuildRef.current = null;
      setUpdateAvailable(true);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocusOrShow);
    window.addEventListener('pageshow', handleFocusOrShow);
    window.addEventListener('online', handleFocusOrShow);
    window.addEventListener(SW_UPDATE_PREVIEW_EVENT, handlePreviewEvent);

    return () => {
      if (intervalId !== undefined) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocusOrShow);
      window.removeEventListener('pageshow', handleFocusOrShow);
      window.removeEventListener('online', handleFocusOrShow);
      window.removeEventListener(SW_UPDATE_PREVIEW_EVENT, handlePreviewEvent);
    };
  }, [checkAllSources]);

  if (!updateAvailable) return null;

  const handleUpdateNow = async () => {
    if (updating) return;
    setUpdating(true);
    await applyInstantSWUpdate({
      updateSW: updateSWRef.current ?? undefined,
      versionTag: remoteBuildId,
    });
  };

  const handleDismiss = () => {
    dismissedForBuildRef.current = remoteBuildId ?? 'sw';
    setUpdateAvailable(false);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sw-update-title"
        className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border-2 border-[#ECE2D2] text-center space-y-4"
      >
        <div className="flex justify-end -mt-2 -mr-2">
          <button
            type="button"
            disabled={updating}
            onClick={handleDismiss}
            aria-label="Güncelleme penceresini kapat"
            className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-[#6E5B4C] hover:bg-[#FAF6EF] cursor-pointer disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="-mt-6 w-16 h-16 rounded-2xl bg-[#E9F7EC] text-[#25803D] border-2 border-[#B8E6C1] flex items-center justify-center mx-auto">
          <Sparkles className="w-8 h-8" />
        </div>

        <div className="space-y-1.5">
          <h2 id="sw-update-title" className="font-display text-2xl font-bold text-[#3B2B1F]">
            Yeni Sürüm Hazır!
          </h2>
          <p className="text-sm font-semibold text-[#6E5B4C] leading-snug">
            Uygulamayı şimdi güncellemek ister misiniz?
          </p>
          <p className="text-xs text-[#8B7867]">
            Yıldızlarınız, yaş seçiminiz ve kayıtlı hafıza korunur.
          </p>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={updating}
            onClick={handleUpdateNow}
            className="toy-btn-green w-full min-h-[52px] rounded-2xl font-display text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
          >
            <RefreshCw className={`w-5 h-5 ${updating ? 'animate-spin' : ''}`} />
            <span>{updating ? 'Güncelleniyor...' : 'Şimdi Güncelle'}</span>
          </button>
          <button
            type="button"
            disabled={updating}
            onClick={handleDismiss}
            className="w-full min-h-[46px] rounded-2xl bg-[#FAF6EF] border-2 border-[#ECE2D2] font-display text-sm font-bold text-[#6E5B4C] hover:text-[#3B2B1F] cursor-pointer disabled:opacity-50"
          >
            Daha Sonra
          </button>
        </div>
      </div>
    </div>
  );
}
