import React, { useRef, useState } from 'react';
import {
  ALL_GRADES,
  GRADE_META,
  WishlistItem,
} from '../types/settlement';
import { formatTotalKRW } from '../utils/dateUtils';
import {
  GradePixelIcon,
  PixelBag,
  PixelCheck,
  PixelContrast,
  PixelTrash,
} from './PixelIcons';
import { PWAInstallButton } from './PWAInstallButton';

interface ExtraViewProps {
  currentMonthTotal: number;
  wishlist: WishlistItem[];
  theme: 'light' | 'dark';
  onAddWishlist: (title: string, price: number) => void;
  onToggleWishlist: (id: string) => void;
  onDeleteWishlist: (id: string) => void;
  onToggleTheme: () => void;
  onExportJson: () => void;
  onImportJson: (text: string) => { ok: boolean; message: string };
  onClearAll: () => void;
}

export const ExtraView: React.FC<ExtraViewProps> = ({
  currentMonthTotal,
  wishlist,
  theme,
  onAddWishlist,
  onToggleWishlist,
  onDeleteWishlist,
  onToggleTheme,
  onExportJson,
  onImportJson,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const numericPrice = Number(price.replace(/[^0-9]/g, ''));
    if (!trimmed) return;
    onAddWishlist(trimmed, numericPrice || 0);
    setTitle('');
    setPrice('');
  };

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

  return (
    <div className="space-y-5">
      {/* Free-Spend Reward Wishlist Card */}
      <section
        aria-label="자유 소비 위시리스트"
        className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-dashed border-neutral-400 dark:border-neutral-600">
          <div className="flex items-center gap-2 font-bold text-sm sm:text-base text-[#111111] dark:text-[#F2F1EC]">
            <PixelBag size={18} />
            <span>자유 소비 위시리스트</span>
          </div>
          <span className="text-xs font-mono-nums font-bold text-[#111111] dark:text-[#F2F1EC]">
            현재 {formatTotalKRW(currentMonthTotal)}
          </span>
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-[1fr_130px_auto] gap-2 mb-5">
          <input
            type="text"
            maxLength={40}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="적립금으로 사고 싶은 것 (예: LP, 러닝화)"
            className="h-11 px-3.5 text-sm bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
          />
          <input
            type="number"
            min={0}
            step={1000}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="금액 (원)"
            className="h-11 px-3 text-sm font-mono-nums bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 text-xs font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg analog-btn-shadow whitespace-nowrap"
          >
            추가
          </button>
        </form>

        {wishlist.length === 0 ? (
          <p className="py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
            이번 달 적립금으로 나에게 줄 선물을 미리 적어두세요.
          </p>
        ) : (
          <ul className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700">
            {wishlist.map((item) => {
              const progress =
                item.price <= 0
                  ? 100
                  : Math.max(0, Math.min(100, Math.round((currentMonthTotal / item.price) * 100)));
              const remaining = Math.max(0, item.price - currentMonthTotal);
              const affordable = currentMonthTotal >= item.price && item.price > 0;

              return (
                <li key={item.id} className="py-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(item.id)}
                      className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                    >
                      <span
                        className={`w-5 h-5 rounded-xs border border-[#111111] dark:border-[#E8E7E2] flex items-center justify-center shrink-0 ${
                          item.purchased
                            ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
                            : 'bg-white dark:bg-[#111111]'
                        }`}
                      >
                        {item.purchased && <PixelCheck size={14} />}
                      </span>
                      <span
                        className={`text-sm font-semibold truncate ${
                          item.purchased
                            ? 'line-through text-neutral-400 dark:text-neutral-500'
                            : 'text-[#111111] dark:text-[#F2F1EC]'
                        }`}
                      >
                        {item.title}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-mono-nums font-bold text-[#111111] dark:text-[#F2F1EC]">
                        {formatTotalKRW(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteWishlist(item.id)}
                        aria-label={`${item.title} 삭제`}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                      >
                        <PixelTrash size={14} />
                      </button>
                    </div>
                  </div>

                  {!item.purchased && item.price > 0 && (
                    <div className="space-y-1">
                      <div className="h-2 bg-[#EFECE5] dark:bg-[#222222] border border-[#111111]/40 dark:border-neutral-600 overflow-hidden">
                        <div
                          className="h-full bg-[#111111] dark:bg-[#F2F1EC] transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400">
                        <span>{affordable ? '구매 가능' : `${formatTotalKRW(remaining)} 남음`}</span>
                        <span>{progress}%</span>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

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
                모든 정산·운동·위시 기록을 0원으로 초기화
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
