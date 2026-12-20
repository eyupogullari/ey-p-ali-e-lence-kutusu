// Pure child-lock (kiosk protection) math generator & safe fullscreen/history helpers

export interface AdultMathChallenge {
  a: number;
  b: number;
  operator: '+' | '-';
  answer: number;
  prompt: string;
}

/**
 * Generates a fresh two-digit adult verification math question,
 * e.g. "Yetişkin Doğrulaması: 17 + 14 kaçtır?" or "Yetişkin Doğrulaması: 36 - 14 kaçtır?"
 */
export function createAdultMathChallenge(rng: () => number = Math.random): AdultMathChallenge {
  const isAddition = rng() < 0.65;
  if (isAddition) {
    const a = 11 + Math.floor(rng() * 39); // 11..49
    const b = 11 + Math.floor(rng() * 29); // 11..39
    return {
      a,
      b,
      operator: '+',
      answer: a + b,
      prompt: `Yetişkin Doğrulaması: ${a} + ${b} kaçtır?`,
    };
  }
  const b = 11 + Math.floor(rng() * 24); // 11..34
  const a = b + 11 + Math.floor(rng() * 25); // always positive two-digit >= 22
  return {
    a,
    b,
    operator: '-',
    answer: a - b,
    prompt: `Yetişkin Doğrulaması: ${a} - ${b} kaçtır?`,
  };
}

export function verifyAdultMathAnswer(challenge: AdultMathChallenge, rawInput: string): boolean {
  const cleaned = rawInput.trim();
  if (!/^-?\d+$/.test(cleaned)) return false;
  return Number(cleaned) === challenge.answer;
}

export function isFullscreenActive(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
  };
  return Boolean(
    doc.fullscreenElement ||
      doc.webkitFullscreenElement ||
      doc.mozFullScreenElement ||
      doc.msFullscreenElement
  );
}

export function requestAppFullscreen(): void {
  if (typeof document === 'undefined') return;
  if (isFullscreenActive()) return;
  try {
    const el = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    };
    const fn =
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen;
    if (typeof fn === 'function') {
      const result = fn.call(el);
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {
          // Browsers may silently decline fullscreen without user gesture or on iOS Safari
        });
      }
    }
  } catch {
    // Ignore safely on restricted WebViews
  }
}

export function exitAppFullscreen(): void {
  if (typeof document === 'undefined') return;
  if (!isFullscreenActive()) return;
  try {
    const doc = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
      mozCancelFullScreen?: () => Promise<void> | void;
      msExitFullscreen?: () => Promise<void> | void;
    };
    const fn =
      doc.exitFullscreen ||
      doc.webkitExitFullscreen ||
      doc.mozCancelFullScreen ||
      doc.msExitFullscreen;
    if (typeof fn === 'function') {
      const result = fn.call(doc);
      if (result && typeof (result as Promise<void>).catch === 'function') {
        (result as Promise<void>).catch(() => {});
      }
    }
  } catch {
    // Ignore safely
  }
}

export function pushBackGuardState(): void {
  if (typeof window === 'undefined' || !window.history || typeof window.history.pushState !== 'function') {
    return;
  }
  try {
    window.history.pushState({ childLockGuard: true }, '', window.location.href);
  } catch {
    // Ignore restricted history APIs
  }
}
