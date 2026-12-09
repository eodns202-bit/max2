import React, { useState } from 'react';
import { DailySettlement, GRADE_META, SettlementGrade } from '../types/settlement';
import { formatSignedKRW } from '../utils/dateUtils';
import { GradePixelIcon, PixelPencil, PixelTrash } from './PixelIcons';
import { TwoStepSettlementFlow } from './TwoStepSettlementFlow';

interface TodaySettlementCardProps {
  todayRecord?: DailySettlement;
  onSaveToday: (grade: SettlementGrade, companionMemo?: string) => void;
  onDeleteToday: () => void;
}

export const TodaySettlementCard: React.FC<TodaySettlementCardProps> = ({
  todayRecord,
  onSaveToday,
  onDeleteToday,
}) => {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSelect = (grade: SettlementGrade, companionMemo?: string) => {
    onSaveToday(grade, companionMemo);
    setEditing(false);
    setConfirmDelete(false);
  };

  const showFlow = !todayRecord || editing;
  const meta = todayRecord ? GRADE_META[todayRecord.grade] : null;

  if (showFlow) {
    return (
      <section aria-label="Solo 또는 Together 선택">
        <TwoStepSettlementFlow
          heroSplit
          initialMemo={todayRecord?.companionMemo}
          onSelect={handleSelect}
          onCancel={todayRecord ? () => setEditing(false) : undefined}
        />
      </section>
    );
  }

  if (!todayRecord || !meta) return null;

  return (
    <section
      aria-label="오늘 정산 결과"
      className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 sm:p-6 space-y-5"
    >
      {/* Result Stamp Summary */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className={`w-14 h-14 rounded-lg flex items-center justify-center shrink-0 ${meta.stampBoxClass}`}
          >
            <GradePixelIcon grade={todayRecord.grade} size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-lg sm:text-xl font-bold text-[#111111] dark:text-[#F2F1EC]">
              {meta.label}
            </p>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-0.5 truncate">
              {todayRecord.grade === 'social'
                ? todayRecord.companionMemo || 'Together'
                : meta.condition}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-lg sm:text-xl font-bold font-mono-nums text-[#111111] dark:text-[#F2F1EC]">
            {formatSignedKRW(todayRecord.amount)}
          </p>
          <p className="text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400 mt-0.5">
            {todayRecord.amount > 0
              ? '적립'
              : todayRecord.amount < 0
                ? '차감'
                : '변동 없음'}
          </p>
        </div>
      </div>

      {/* Edit / Delete Controls */}
      <div className="flex items-center justify-end gap-2 pt-1">
        {confirmDelete ? (
          <>
            <button
              type="button"
              onClick={() => {
                onDeleteToday();
                setConfirmDelete(false);
              }}
              className="min-h-[40px] px-3.5 text-xs font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap"
            >
              삭제 확인
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[40px] px-3 text-xs font-medium text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC] rounded-lg whitespace-nowrap"
            >
              취소
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-[40px] px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#111111] dark:text-[#F2F1EC] border border-[#111111] dark:border-[#E8E7E2] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] rounded-lg transition-colors whitespace-nowrap"
            >
              <PixelPencil size={14} />
              수정
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[40px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC] hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <PixelTrash size={14} />
              삭제
            </button>
          </>
        )}
      </div>
    </section>
  );
};
