import React, { useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { ALL_GRADES, GRADE_META } from '../types/settlement';
import { MenuRouletteGame } from './MenuRouletteGame';
import {
  GradePixelIcon,
  PixelContrast,
  PixelPerson,
  PixelTrash,
} from './PixelIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface ExtraViewProps {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  localPendingCount: number;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onUploadLocalToCloud: () => Promise<{ ok: boolean; message: string }>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJson: (text: string) => { ok: boolean; message: string };
  onClearAll: () => void;
}

export const ExtraView: React.FC<ExtraViewProps> = ({
  user,
  authReady,
  signingIn,
  authError,
  localPendingCount,
  onSignIn,
  onSignOut,
  onUploadLocalToCloud,
  theme,
  onToggleTheme,
  onExportJson,
  onImportJson,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [syncingLocal, setSyncingLocal] = useState(false);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImportJson(String(reader.result || ''));
      setStatusMsg(res.message);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleUploadLocal = async () => {
    setSyncingLocal(true);
    try {
      const res = await onUploadLocalToCloud();
      setStatusMsg(res.message);
    } finally {
      setSyncingLocal(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Account & Cloud Sync Card */}
      <section
        aria-label="계정 및 클라우드 저장"
        className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-dashed border-neutral-400 dark:border-neutral-600">
          <div className="flex items-center gap-2 font-bold text-sm text-[#111111] dark:text-[#F2F1EC]">
            <PixelPerson size={17} />
            <span>계정 동기화</span>
          </div>
          <span className="text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400">
            {user ? '클라우드 연결됨' : '기기 로컬 저장'}
          </span>
        </div>

        {authError && (
          <p className="px-3.5 py-2.5 text-xs font-medium bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg leading-relaxed">
            {authError}
          </p>
        )}

        {!authReady ? (
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            로그인 상태 확인 중...
          </p>
        ) : user ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#111111] dark:text-[#F2F1EC] truncate">
                  {user.displayName || '사용자'}
                </p>
                <p className="text-xs font-mono-nums text-neutral-500 dark:text-neutral-400 truncate">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="min-h-[38px] px-3.5 text-xs font-semibold border border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap shrink-0"
              >
                로그아웃
              </button>
            </div>

            {localPendingCount > 0 && (
              <div className="pt-3 border-t border-dashed border-neutral-300 dark:border-neutral-700 flex items-center justify-between gap-3">
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  로그인 전 기기 기록 {localPendingCount}건이 있습니다.
                </p>
                <button
                  type="button"
                  disabled={syncingLocal}
                  onClick={() => void handleUploadLocal()}
                  className="min-h-[36px] px-3 text-xs font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg analog-btn-shadow whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  {syncingLocal ? '저장 중...' : '계정에 합치기'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              Google로 로그인하면 정산·유산소·웨이트 기록이 계정에 자동 저장됩니다.
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void onSignIn()}
              className="min-h-[40px] px-4 text-xs font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg analog-btn-shadow whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {signingIn ? '연결 중...' : 'Google 로그인'}
            </button>
          </div>
        )}
      </section>

      {/* Menu Recommendation Random Game */}
      <MenuRouletteGame />

      {/* Settlement Rule Reference Card */}
      <section className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5">
        <h2 className="text-sm font-bold text-[#111111] dark:text-[#F2F1EC] mb-3">
          밤 9시 정산 규칙표
        </h2>
        <div className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700 text-xs">
          {ALL_GRADES.map((g) => (
            <div key={g} className="py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <GradePixelIcon grade={g} size={15} className="shrink-0" />
                <span className="font-bold text-[#111111] dark:text-[#F2F1EC] whitespace-nowrap">
                  {GRADE_META[g].label}
                </span>
                <span className="text-neutral-500 dark:text-neutral-400 truncate">
                  {GRADE_META[g].condition}
                </span>
              </div>
              <span className="font-mono-nums font-bold text-[#111111] dark:text-[#F2F1EC] whitespace-nowrap shrink-0">
                {GRADE_META[g].shortAmount}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Display & Local Backup Settings */}
      <section className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#111111] dark:text-[#F2F1EC]">
          화면 및 데이터 관리
        </h2>

        {statusMsg && (
          <p className="px-3.5 py-2.5 text-xs font-medium bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg">
            {statusMsg}
          </p>
        )}

        <div className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700 text-xs">
          <PWAInstallButton variant="row" />

          <div className="py-3 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#111111] dark:text-[#F2F1EC]">흑백 반전 테마</p>
              <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                현재 {theme === 'dark' ? '다크 잉크' : '라이트 종이'} 모드
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[38px] px-3.5 inline-flex items-center gap-1.5 font-semibold border border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap"
            >
              <PixelContrast size={14} />
              전환
            </button>
          </div>

          <div className="py-3 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#111111] dark:text-[#F2F1EC]">JSON 백업</p>
              <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                기록을 파일로 저장하거나 복원
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExportJson}
                className="min-h-[38px] px-3 font-semibold border border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap"
              >
                내보내기
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] px-3 font-semibold border border-neutral-400 dark:border-neutral-600 rounded-lg hover:border-[#111111] dark:hover:border-[#E8E7E2] transition-colors whitespace-nowrap"
              >
                불러오기
              </button>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#111111] dark:text-[#F2F1EC]">전체 초기화</p>
              <p className="text-neutral-500 dark:text-neutral-400 mt-0.5">
                모든 정산·운동 기록을 0원으로 초기화
              </p>
            </div>
            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    setStatusMsg('모든 기록을 0원 상태로 초기화했습니다.');
                  }}
                  className="min-h-[38px] px-3 font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap"
                >
                  초기화 확인
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] px-2 text-neutral-500"
                >
                  취소
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[38px] px-3 inline-flex items-center gap-1 font-medium border border-neutral-400 dark:border-neutral-600 rounded-lg hover:border-[#111111] dark:hover:border-[#E8E7E2] whitespace-nowrap"
              >
                <PixelTrash size={13} />
                비우기
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
