import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#191413] border border-[#D4A138]/50 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
      role="status"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4A138]" />
      <span>Mode Offline — Menampilkan data tersimpan</span>
    </div>
  );
};
