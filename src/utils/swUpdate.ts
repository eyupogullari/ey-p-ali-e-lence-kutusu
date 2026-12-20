export const SW_UPDATE_INTERVAL_MS = 30 * 60 * 1000;

export function shouldTriggerBackgroundCheck(visibilityState: string): boolean {
  return visibilityState === 'visible';
}

export interface CacheStorageLike {
  keys: () => Promise<string[]>;
  delete: (cacheName: string) => Promise<boolean>;
}

/**
 * Clears all Service Worker Cache Storage entries without touching localStorage,
 * so saved child progress, age settings, memory entries, and API keys are preserved.
 */
export async function clearAppCaches(
  cacheStorage?: CacheStorageLike | null
): Promise<number> {
  const store =
    cacheStorage !== undefined
      ? cacheStorage
      : typeof window !== 'undefined' && 'caches' in window
        ? window.caches
        : null;
  if (!store) return 0;
  try {
    const keys = await store.keys();
    let deletedCount = 0;
    await Promise.all(
      keys.map(async (key) => {
        try {
          const ok = await store.delete(key);
          if (ok) deletedCount += 1;
        } catch {
          // Ignore individual cache deletion errors
        }
      })
    );
    return deletedCount;
  } catch {
    return 0;
  }
}

export async function safeCheckRegistrationUpdate(
  registration: ServiceWorkerRegistration | undefined | null
): Promise<void> {
  if (!registration || typeof registration.update !== 'function') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await registration.update();
  } catch {
    // Offline or blocked network check — ignore silently
  }
}

export interface ApplySWUpdateDeps {
  clearCaches?: () => Promise<number>;
  updateSW?: (reloadPage?: boolean) => Promise<void>;
  reload?: () => void;
  fallbackDelayMs?: number;
}

/**
 * Clears app Cache Storage, triggers skipWaiting via updateServiceWorker(true),
 * and ensures a page reload even on older Android WebViews where controllerchange may not fire.
 */
export async function applyInstantSWUpdate(deps: ApplySWUpdateDeps): Promise<void> {
  const clearFn = deps.clearCaches ?? (() => clearAppCaches());
  await clearFn();

  let reloaded = false;
  const doReload = () => {
    if (reloaded) return;
    reloaded = true;
    if (deps.reload) {
      deps.reload();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    const onControllerChange = () => {
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      doReload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
  }

  try {
    if (deps.updateSW) {
      await deps.updateSW(true);
    }
  } catch {
    // Fall through to reload fallback
  }

  const delay = deps.fallbackDelayMs ?? 1200;
  if (typeof window !== 'undefined') {
    window.setTimeout(doReload, delay);
  } else {
    doReload();
  }
}
