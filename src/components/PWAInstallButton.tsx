import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PixelClose, PixelDownload } from './PixelIcons';

interface PWAInstallButtonProps {
  variant?: 'header' | 'row';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      await promptInstall();
    } else {
      setShowGuide(true);
    }
  };

  const renderGuideModal = () => {
    if (!showGuide) return null;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pwa-install-guide-title"
        onClick={() => setShowGuide(false)}
      >
        <div
          className="w-full max-w-sm bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-dashed border-neutral-400 dark:border-neutral-600">
            <h3
              id="pwa-install-guide-title"
              className="text-sm font-bold text-[#111111] dark:text-[#F2F1EC]"
            >
              홈 화면에 앱 설치
            </h3>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="닫기"
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
            >
              <PixelClose size={14} />
            </button>
          </div>

          {isIOS ? (
            <ol className="space-y-2.5 text-xs leading-relaxed text-[#111111] dark:text-[#F2F1EC]">
              <li>1. Safari 하단의 <strong>공유(↑)</strong> 버튼을 누르세요.</li>
              <li>2. 메뉴에서 <strong>홈 화면에 추가</strong>를 선택하세요.</li>
              <li>3. 오른쪽 상단 <strong>추가</strong>를 누르면 앱처럼 설치됩니다.</li>
            </ol>
          ) : (
            <ol className="space-y-2.5 text-xs leading-relaxed text-[#111111] dark:text-[#F2F1EC]">
              <li>1. 퍼블리시된 주소를 휴대폰 <strong>Chrome</strong>에서 여세요.</li>
              <li>2. 우측 상단 <strong>⋮ 메뉴 → 앱 설치</strong>(또는 홈 화면에 추가)를 누르세요.</li>
              <li>3. 주소창 없는 독립 앱으로 설치되며 오프라인에서도 작동합니다.</li>
            </ol>
          )}

          <button
            type="button"
            onClick={() => setShowGuide(false)}
            className="w-full min-h-[42px] text-xs font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg analog-btn-shadow"
          >
            확인
          </button>
        </div>
      </div>
    );
  };

  if (variant === 'header') {
    if (isInstalled || (!isInstallable && !isIOS)) {
      return null;
    }

    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap shrink-0"
        >
          <PixelDownload size={13} />
          <span>설치</span>
        </button>
        {renderGuideModal()}
      </>
    );
  }

  return (
    <>
      <div className="py-3 flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-[#111111] dark:text-[#F2F1EC]">
            앱 설치 (오프라인 지원)
          </p>
          <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">
            {isInstalled
              ? '독립 앱 모드로 실행 중입니다'
              : '홈 화면에 아이콘을 추가해 앱처럼 실행'}
          </p>
        </div>
        {isInstalled ? (
          <span className="min-h-[34px] px-3 inline-flex items-center text-[11px] font-mono-nums font-bold border border-dashed border-[#111111] dark:border-[#E8E7E2] rounded-lg whitespace-nowrap shrink-0">
            설치됨
          </span>
        ) : (
          <button
            type="button"
            onClick={handleClick}
            className="min-h-[38px] px-3.5 inline-flex items-center gap-1.5 font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg analog-btn-shadow whitespace-nowrap shrink-0"
          >
            <PixelDownload size={14} />
            <span>앱 설치</span>
          </button>
        )}
      </div>
      {renderGuideModal()}
    </>
  );
};
