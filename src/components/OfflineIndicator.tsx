import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[68px] left-1/2 -translate-x-1/2 z-40 px-3.5 py-2 bg-[#111111] text-[#F4F3EF] dark:bg-[#F2F1EC] dark:text-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[11px] font-mono-nums font-semibold whitespace-nowrap analog-btn-shadow"
    >
      오프라인 모드 · 기기에 자동 저장됩니다
    </div>
  );
};
