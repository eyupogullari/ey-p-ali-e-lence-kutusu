// Pure client-side Web Audio API sound effects, playful phone ringtone, and built-in Turkish SpeechSynthesis (tr-TR)

import { ANIMALS } from '../data/animals';

let audioCtx: AudioContext | null = null;
let ringInterval: number | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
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
}

export function playTapSound(enabled = true) {
  if (!enabled) return;
  playTone(540, 0.08, 'triangle', 0.09);
}

export function playPopSound(enabled = true) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;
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

export function stopAllSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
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
  if (!enabled || !text.trim()) {
    onEnd?.();
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'tr-TR';

    const animal = animalId ? ANIMALS.find((a) => a.id === animalId) : undefined;
    utterance.pitch = animal?.voicePitch ?? 1.08;
    utterance.rate = animal?.voiceRate ?? 0.95;

    const voices = window.speechSynthesis.getVoices();
    const turkishVoice =
      voices.find((v) => v.lang.toLowerCase() === 'tr-tr') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('tr'));
    if (turkishVoice) {
      utterance.voice = turkishVoice;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();

    onStart?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}
