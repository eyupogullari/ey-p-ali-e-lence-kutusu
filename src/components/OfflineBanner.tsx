import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl bg-[#3B2B1F] px-4 py-2.5 text-sm font-bold text-white shadow-lg whitespace-nowrap"
    >
      <WifiOff className="w-4 h-4 text-[#F5B700]" />
      <span>Çevrimdışı mod — oyunlar çalışmaya devam eder</span>
    </div>
  );
}
