export const SW_UPDATE_INTERVAL_MS = 5 * 60 * 1000;

export function shouldTriggerBackgroundCheck(visibilityState: string): boolean {
  return visibilityState === 'visible';
}

export function getCurrentBuildId(): string {
  try {
    if (typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__) {
      return __APP_BUILD_ID__;
    }
  } catch {
    // Running outside Vite bundle (e.g. unit tests)
  }
  return 'dev';
}

export function buildVersionJsonUrl(baseUrl = './', nowMs: number = Date.now()): string {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return `${normalizedBase}version.json?t=${nowMs}`;
}

export function isRemoteVersionNewer(remoteBuildId: string, currentBuildId: string): boolean {
  const remote = remoteBuildId.trim();
  const current = currentBuildId.trim();
  if (!remote || !current || current === 'dev') return false;
  return remote !== current;
}

export interface RemoteVersionCheckResult {
  hasUpdate: boolean;
  remoteBuildId?: string;
}

export async function checkRemoteBuildUpdate(
  currentBuildId: string = getCurrentBuildId(),
  options: { baseUrl?: string; fetchImpl?: typeof fetch; nowMs?: number } = {}
): Promise<RemoteVersionCheckResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { hasUpdate: false };
  }
  const fetchFn = options.fetchImpl ?? (typeof fetch !== 'undefined' ? fetch : undefined);
  if (!fetchFn) return { hasUpdate: false };

  const base =
    options.baseUrl ??
    (typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './');
  const url = buildVersionJsonUrl(base, options.nowMs ?? Date.now());

  try {
    const res = await fetchFn(url, {
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
    });
    if (!res.ok) return { hasUpdate: false };
    const contentType = res.headers?.get?.('content-type') ?? '';
    if (contentType && !contentType.includes('json')) {
      return { hasUpdate: false };
    }
    const data = (await res.json()) as { buildId?: unknown; version?: unknown };
    const remoteBuildId =
      typeof data.buildId === 'string'
        ? data.buildId
        : typeof data.version === 'string'
          ? data.version
          : '';
    if (!remoteBuildId) return { hasUpdate: false };
    return {
      hasUpdate: isRemoteVersionNewer(remoteBuildId, currentBuildId),
      remoteBuildId,
    };
  } catch {
    return { hasUpdate: false };
  }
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

export async function unregisterAllServiceWorkers(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs.map(async (reg) => {
        try {
          await reg.unregister();
        } catch {
          // Ignore individual unregister failure
        }
      })
    );
  } catch {
    // Ignore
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

export function buildCacheBustedReloadUrl(currentHref: string, versionTag: string): string {
  try {
    const parsed = new URL(currentHref);
    parsed.searchParams.set('v', versionTag);
    return parsed.toString();
  } catch {
    const sep = currentHref.includes('?') ? '&' : '?';
    return `${currentHref}${sep}v=${encodeURIComponent(versionTag)}`;
  }
}

export interface ApplySWUpdateDeps {
  clearCaches?: () => Promise<number>;
  unregisterSW?: () => Promise<void>;
  updateSW?: (reloadPage?: boolean) => Promise<void>;
  reload?: () => void;
  fallbackDelayMs?: number;
  versionTag?: string;
}

/**
 * Clears app Cache Storage, triggers skipWaiting via updateServiceWorker(true),
 * unregisters stale SWs so mobile browsers cannot serve an old bundle, and reloads
 * with a cache-busting query string while preserving all localStorage data.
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
      const targetUrl = buildCacheBustedReloadUrl(
        window.location.href,
        deps.versionTag || String(Date.now())
      );
      window.location.replace(targetUrl);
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
    // Fall through to unregister & reload fallback
  }

  try {
    const unregFn = deps.unregisterSW ?? unregisterAllServiceWorkers;
    await unregFn();
  } catch {
    // Ignore
  }

  const delay = deps.fallbackDelayMs ?? 900;
  if (typeof window !== 'undefined') {
    window.setTimeout(doReload, delay);
  } else {
    doReload();
  }
}
