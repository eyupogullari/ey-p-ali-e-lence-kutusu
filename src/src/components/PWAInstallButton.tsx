import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`toy-btn-sky inline-flex items-center justify-center gap-2 rounded-2xl font-display font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[44px] px-4 text-sm' : 'w-full min-h-[52px] px-6 text-base'
        }`}
      >
        <Download className="w-5 h-5" />
        <span>Telefona Yükle</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-[#ECE2D2] bg-white min-h-[48px] px-4 text-sm font-bold text-[#3B2B1F] hover:bg-[#FAF6EF] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Smartphone className="w-4 h-4 text-[#2B8CEE]" />
          <span>Ana Ekrana Ekle</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Ana Ekrana Ekleme Rehberi"
              className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl border-2 border-[#ECE2D2]"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-display font-bold text-[#3B2B1F]">Ana Ekrana Ekle</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Rehberi kapat"
                  className="min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center hover:bg-[#FAF6EF] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-[#6E5B4C] list-decimal list-inside">
                <li>Safari alt menüsündeki <strong>Paylaş</strong> düğmesine dokunun.</li>
                <li>Aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="toy-btn-sky mt-5 w-full min-h-[48px] rounded-2xl font-display font-semibold cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
