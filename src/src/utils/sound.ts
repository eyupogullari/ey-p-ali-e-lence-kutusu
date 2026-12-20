// Pure client-side Web Audio API sound effects, playful phone ringtone,
// Xiaomi (MIUI / HyperOS) audio unlock, and resilient Turkish SpeechSynthesis (tr-TR)

import { ANIMALS } from '../data/animals';

let audioCtx: AudioContext | null = null;
let ringInterval: number | null = null;
let globalUnlockInstalled = false;
let speechWarmedUp = false;
let speakTimer: number | null = null;
let watchdogTimer: number | null = null;
let activeSpeakToken = 0;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctx = win.AudioContext || win.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    try {
      const p = audioCtx.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Ignore
    }
  }
  return audioCtx;
}

/**
 * Unlocks AudioContext and SpeechSynthesis on Xiaomi MIUI / HyperOS and mobile WebViews.
 * Safe to call repeatedly — subsequent calls resume suspended contexts cheaply.
 */
export function unlockAudioEngine(): void {
  if (typeof window === 'undefined') return;

  // 1. Resume Web Audio + play a 1-sample silent buffer to wake MIUI audio hardware
  const ctx = getCtx();
  if (ctx) {
    try {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      if (typeof source.start === 'function') {
        source.start(0);
      }
    } catch {
      // Ignore
    }
  }

  // 2. Wake up SpeechSynthesis engine once on first user gesture
  if (!speechWarmedUp && 'speechSynthesis' in window) {
    speechWarmedUp = true;
    try {
      window.speechSynthesis.resume();
      window.speechSynthesis.getVoices();
      const primer = new SpeechSynthesisUtterance(' ');
      primer.volume = 0;
      primer.rate = 1;
      primer.lang = 'tr-TR';
      window.speechSynthesis.speak(primer);
    } catch {
      // Ignore
    }
  } else if ('speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    } catch {
      // Ignore
    }
  }
}

export function installGlobalAudioUnlock(): void {
  if (typeof window === 'undefined' || globalUnlockInstalled) return;
  globalUnlockInstalled = true;

  const handler = () => {
    unlockAudioEngine();
  };

  window.addEventListener('pointerdown', handler, { passive: true, capture: true });
  window.addEventListener('touchstart', handler, { passive: true, capture: true });
  window.addEventListener('click', handler, { passive: true, capture: true });

  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.getVoices();
      if ('onvoiceschanged' in window.speechSynthesis) {
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          try {
            window.speechSynthesis.getVoices();
          } catch {
            // Ignore
          }
        });
      }
    } catch {
      // Ignore
    }
  }
}

function playTone(
  freq: number,
  duration = 0.14,
  type: OscillatorType = 'sine',
  volume = 0.12,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio hardware failures on restricted WebViews
  }
}

export function playTapSound(enabled = true) {
  if (!enabled) return;
  playTone(540, 0.08, 'triangle', 0.09);
}

export function playPopSound(enabled = true) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch {
    // Ignore
  }
}

export function playSuccessChime(enabled = true) {
  if (!enabled) return;
  playTone(523.25, 0.16, 'triangle', 0.12, 0);
  playTone(659.25, 0.16, 'triangle', 0.12, 0.11);
  playTone(783.99, 0.24, 'triangle', 0.14, 0.22);
}

export function playGentleRetry(enabled = true) {
  if (!enabled) return;
  playTone(340, 0.14, 'sine', 0.08, 0);
  playTone(290, 0.18, 'sine', 0.08, 0.12);
}

export function playDialTone(enabled = true) {
  if (!enabled) return;
  playTone(440, 0.18, 'sine', 0.07, 0);
  playTone(480, 0.18, 'sine', 0.07, 0.22);
}

export function startRingtone(freqs: number[] = [523, 659], enabled = true) {
  stopRingtone();
  if (typeof window === 'undefined') return;

  const ringBurst = () => {
    if (enabled) {
      playTone(freqs[0], 0.16, 'triangle', 0.14, 0);
      playTone(freqs[1], 0.16, 'triangle', 0.14, 0.14);
      playTone(freqs[0], 0.16, 'triangle', 0.14, 0.34);
      playTone(freqs[1], 0.24, 'triangle', 0.14, 0.48);
    }
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([260, 120, 260]);
      } catch {
        // Ignore vibrate permission error
      }
    }
  };

  ringBurst();
  ringInterval = window.setInterval(ringBurst, 2100);
}

export function stopRingtone() {
  if (ringInterval !== null && typeof window !== 'undefined') {
    window.clearInterval(ringInterval);
    ringInterval = null;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore
    }
  }
}

function clearSpeechTimers() {
  if (speakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(speakTimer);
    speakTimer = null;
  }
  if (watchdogTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(watchdogTimer);
    watchdogTimer = null;
  }
}

export function stopAllSpeech() {
  activeSpeakToken += 1;
  clearSpeechTimers();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

function pickBestVoice(voices: SpeechSynthesisVoice[]): { voice?: SpeechSynthesisVoice; lang?: string } {
  if (!voices || voices.length === 0) {
    return { lang: 'tr-TR' };
  }
  const exactTr = voices.find((v) => v.lang && v.lang.toLowerCase() === 'tr-tr');
  if (exactTr) return { voice: exactTr, lang: exactTr.lang };

  const prefixTr = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('tr'));
  if (prefixTr) return { voice: prefixTr, lang: prefixTr.lang };

  // Fallback gracefully to the device default voice without failing on missing tr-TR pack
  const defaultVoice = voices.find((v) => v.default) || voices[0];
  return { voice: defaultVoice, lang: defaultVoice ? defaultVoice.lang : undefined };
}

export function speakText(
  text: string,
  options: {
    enabled?: boolean;
    animalId?: string;
    onStart?: () => void;
    onEnd?: () => void;
  } = {}
): void {
  const { enabled = true, animalId, onStart, onEnd } = options;
  stopAllSpeech();
  const token = activeSpeakToken;

  const cleaned = text.trim();
  if (!enabled || !cleaned) {
    onEnd?.();
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  unlockAudioEngine();
  const synth = window.speechSynthesis;
  const animal = animalId ? ANIMALS.find((a) => a.id === animalId) : undefined;
  const targetPitch = animal && animal.voicePitch ? animal.voicePitch : 1.08;
  const targetRate = animal && animal.voiceRate ? animal.voiceRate : 0.95;

  let finished = false;
  const finishOnce = () => {
    if (finished || token !== activeSpeakToken) return;
    finished = true;
    clearSpeechTimers();
    onEnd?.();
  };

  const runUtterance = (useDefaultSystemVoice: boolean) => {
    if (token !== activeSpeakToken || finished) return;
    try {
      if (synth.paused) {
        synth.resume();
      }
      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.volume = 1;
      utterance.pitch = targetPitch;
      utterance.rate = targetRate;

      if (!useDefaultSystemVoice) {
        const chosen = pickBestVoice(synth.getVoices());
        if (chosen.voice) utterance.voice = chosen.voice;
        if (chosen.lang) utterance.lang = chosen.lang;
      }

      let started = false;
      utterance.onstart = () => {
        started = true;
        if (token === activeSpeakToken) {
          onStart?.();
        }
      };
      utterance.onend = () => finishOnce();
      utterance.onerror = () => {
        if (!useDefaultSystemVoice && !started && token === activeSpeakToken) {
          // Retry once with bare system default voice (Xiaomi MIUI missing tr-TR pack fallback)
          runUtterance(true);
        } else {
          finishOnce();
        }
      };

      onStart?.();
      synth.speak(utterance);

      // Watchdog: if MIUI silently ignores tr-TR without firing onstart/onerror, retry with default voice
      if (!useDefaultSystemVoice) {
        watchdogTimer = window.setTimeout(() => {
          if (token === activeSpeakToken && !started && !finished && !synth.speaking) {
            runUtterance(true);
          }
        }, 900);
      } else {
        // Guarantee UI speaking state never hangs indefinitely on Android WebViews
        const maxDurationMs = Math.min(18000, Math.max(4000, cleaned.length * 140));
        watchdogTimer = window.setTimeout(finishOnce, maxDurationMs);
      }
    } catch {
      finishOnce();
    }
  };

  // Small 30ms gap prevents Android/MIUI Chrome from dropping speak() right after cancel()
  speakTimer = window.setTimeout(() => runUtterance(false), 30);
}
