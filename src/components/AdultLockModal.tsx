import { useEffect, useRef, useState } from 'react';
import { Lock, LogOut, RefreshCw, Settings, ShieldCheck, X } from 'lucide-react';
import {
  createAdultMathChallenge,
  verifyAdultMathAnswer,
  type AdultMathChallenge,
} from '../utils/childLock';

interface AdultLockModalProps {
  reason: 'settings' | 'exit';
  onUnlockSettings: () => void;
  onExitChildLock: () => void;
  onCancel: () => void;
}

const HOLD_DURATION_MS = 3000;

export function AdultLockModal({
  reason,
  onUnlockSettings,
  onExitChildLock,
  onCancel,
}: AdultLockModalProps) {
  const [challenge, setChallenge] = useState<AdultMathChallenge>(() => createAdultMathChallenge());
  const [answerInput, setAnswerInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifiedForExit, setVerifiedForExit] = useState(false);

  // 3-second press-and-hold alternative unlock state
  const [holdProgress, setHoldProgress] = useState(0);
  const holdStartRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const stopHold = () => {
    if (holdIntervalRef.current !== null && typeof window !== 'undefined') {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdStartRef.current = null;
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => stopHold();
  }, []);

  const handleVerified = () => {
    stopHold();
    if (reason === 'settings') {
      onUnlockSettings();
    } else {
      setVerifiedForExit(true);
      setErrorMsg(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdultMathAnswer(challenge, answerInput)) {
      handleVerified();
    } else {
      setErrorMsg('Yanlış cevap, lütfen tekrar deneyin.');
    }
  };

  const startHold = () => {
    stopHold();
    holdStartRef.current = Date.now();
    holdIntervalRef.current = window.setInterval(() => {
      if (holdStartRef.current === null) return;
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(100, Math.round((elapsed / HOLD_DURATION_MS) * 100));
      setHoldProgress(pct);
      if (elapsed >= HOLD_DURATION_MS) {
        handleVerified();
      }
    }, 60);
  };

  const handleNewQuestion = () => {
    setChallenge(createAdultMathChallenge());
    setAnswerInput('');
    setErrorMsg(null);
  };

  const secondsLeft = Math.max(0, Math.ceil(((100 - holdProgress) / 100) * 3));

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Yetişkin Doğrulaması"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border-2 border-[#ECE2D2]"
      >
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 text-[#3B2B1F]">
            <Lock className="w-5 h-5 text-[#6F58B8]" />
            <h2 className="font-display text-xl font-bold">
              {reason === 'exit' ? 'Çocuk Kilidi Aktif' : 'Yetişkin Doğrulaması'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Kapat ve çocuk moduna dön"
            className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-[#FAF6EF] cursor-pointer"
          >
            <X className="w-6 h-6 text-[#3B2B1F]" />
          </button>
        </div>

        {!verifiedForExit ? (
          <div className="mt-4 space-y-5">
            <div className="rounded-2xl bg-[#FAF6EF] border-2 border-[#ECE2D2] p-4 text-center">
              <p className="text-xs font-bold text-[#6E5B4C]">
                {reason === 'exit'
                  ? 'Geri tuşu koruması açık. Çıkmak veya ayarlara girmek için doğrulayın:'
                  : 'Ebeveyn ayarlarına girmek için işlemi çözün:'}
              </p>
              <p className="mt-2 text-sm font-bold text-[#6E5B4C]">
                Yetişkin Doğrulaması
              </p>
              <p className="font-display text-3xl font-bold text-[#3B2B1F] mt-1 whitespace-nowrap">
                {challenge.a} {challenge.operator} {challenge.b} kaçtır?
              </p>
              <button
                type="button"
                onClick={handleNewQuestion}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#6F58B8] hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Yeni soru</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center gap-2 w-full">
                <label htmlFor="adult-math-input" className="sr-only">
                  Matematik sorusunun cevabı
                </label>
                <input
                  id="adult-math-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  autoFocus
                  value={answerInput}
                  onChange={(e) => {
                    setAnswerInput(e.target.value.replace(/[^\d-]/g, ''));
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Cevap"
                  className="flex-1 min-w-0 min-h-[52px] rounded-2xl border-2 border-[#ECE2D2] bg-[#FAF6EF] px-3 text-center font-display text-2xl font-bold text-[#3B2B1F] focus:outline-none focus:border-[#6F58B8]"
                />
                <button
                  type="submit"
                  className="toy-btn-sky shrink-0 min-h-[52px] px-5 rounded-2xl font-display text-base font-bold cursor-pointer whitespace-nowrap"
                >
                  Doğrula
                </button>
              </div>
              {errorMsg && (
                <p role="alert" className="text-sm font-bold text-[#D44139] text-center">
                  {errorMsg}
                </p>
              )}
            </form>

            {/* 3-second press-and-hold alternative */}
            <div className="pt-3 border-t-2 border-[#ECE2D2] space-y-2">
              <p className="text-xs font-bold text-[#6E5B4C] text-center">
                veya aşağıdaki düğmeye 3 saniye basılı tutun:
              </p>
              <button
                type="button"
                onMouseDown={startHold}
                onMouseUp={stopHold}
                onMouseLeave={stopHold}
                onTouchStart={startHold}
                onTouchEnd={stopHold}
                onTouchCancel={stopHold}
                onContextMenu={(e) => e.preventDefault()}
                aria-label="Kilidi açmak için 3 saniye basılı tut"
                className="relative w-full min-h-[52px] rounded-2xl border-2 border-[#6F58B8] bg-[#EEE9FA] text-[#4C368F] font-display text-sm font-bold overflow-hidden select-none cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-[#6F58B8]/25 transition-[width] duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
                <span className="relative z-10 inline-flex items-center justify-center gap-2">
                  <ShieldCheck className="w-5 h-5" />
                  <span>
                    {holdProgress > 0
                      ? `Basılı tutun... (${secondsLeft} sn)`
                      : '3 Saniye Basılı Tut'}
                  </span>
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[46px] rounded-2xl bg-[#FAF6EF] text-sm font-bold text-[#6E5B4C] hover:text-[#3B2B1F] cursor-pointer"
            >
              Çocuk Moduna Dön
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-3 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#E9F7EC] text-[#25803D] flex items-center justify-center mx-auto">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <p className="font-display text-xl font-bold text-[#3B2B1F]">
              Yetişkin doğrulandı
            </p>
            <p className="text-sm text-[#6E5B4C]">
              Ne yapmak istersiniz?
            </p>
            <button
              type="button"
              onClick={onUnlockSettings}
              className="toy-btn-sky w-full min-h-[50px] rounded-2xl font-display text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings className="w-5 h-5" />
              <span>Aile Ayarlarını Aç</span>
            </button>
            <button
              type="button"
              onClick={onExitChildLock}
              className="toy-btn-coral w-full min-h-[50px] rounded-2xl font-display text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-5 h-5" />
              <span>Tam Ekrandan Çık & Kilidi Kapat</span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="w-full min-h-[44px] rounded-2xl bg-[#FAF6EF] text-sm font-bold text-[#6E5B4C] cursor-pointer"
            >
              Çocuk Moduna Dön
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
