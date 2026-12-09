import React, { useEffect, useState } from 'react';
import { DailySettlement, GRADE_META, SettlementGrade } from '../types/settlement';
import { formatKoreanMonthDay, formatSignedKRW } from '../utils/dateUtils';
import {
  GradePixelIcon,
  PixelClose,
  PixelPencil,
  PixelTrash,
} from './PixelIcons';
import { TwoStepSettlementFlow } from './TwoStepSettlementFlow';

interface DayDetailSheetProps {
  dateKey: string | null;
  todayKey: string;
  record?: DailySettlement;
  onClose: () => void;
  onSave: (dateKey: string, grade: SettlementGrade, companionMemo?: string) => void;
  onDelete: (dateKey: string) => void;
}

export const DayDetailSheet: React.FC<DayDetailSheetProps> = ({
  dateKey,
  todayKey,
  record,
  onClose,
  onSave,
  onDelete,
}) => {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setEditing(false);
    setConfirmDelete(false);
  }, [dateKey]);

  useEffect(() => {
    if (!dateKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dateKey, onClose]);

  if (!dateKey) return null;

  const isToday = dateKey === todayKey;
  const meta = record ? GRADE_META[record.grade] : null;
  const showFlow = !record || editing;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[1px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="day-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-[#161616] border-t-[1.5px] sm:border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-t-2xl sm:rounded-xl analog-card overflow-hidden">
        {/* Mobile Grab Handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 bg-[#111111] dark:bg-[#E8E7E2]" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-dashed border-neutral-400 dark:border-neutral-600 flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2
              id="day-sheet-title"
              className="text-base font-bold font-mono-nums text-[#111111] dark:text-[#F2F1EC] truncate"
            >
              {formatKoreanMonthDay(dateKey)}
            </h2>
            {isToday && (
              <span className="text-xs font-mono-nums font-bold text-[#111111] dark:text-[#F2F1EC] underline underline-offset-4">
                오늘
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-lg text-neutral-600 hover:text-[#111111] dark:text-neutral-400 dark:hover:text-[#F2F1EC] hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <PixelClose size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5">
          {showFlow ? (
            <TwoStepSettlementFlow
              initialMemo={record?.companionMemo}
              onSelect={(grade, memo) => {
                onSave(dateKey, grade, memo);
                onClose();
              }}
              onCancel={record ? () => setEditing(false) : undefined}
            />
          ) : (
            record &&
            meta && (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-14 h-14 rounded-lg flex items-center justify-center shrink-0 ${meta.stampBoxClass}`}
                    >
                      <GradePixelIcon grade={record.grade} size={28} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-[#111111] dark:text-[#F2F1EC]">
                        {meta.label}
                      </p>
                      <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-0.5">
                        {record.grade === 'social'
                          ? record.companionMemo || '약속/일정'
                          : meta.condition}
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold font-mono-nums text-[#111111] dark:text-[#F2F1EC] whitespace-nowrap shrink-0">
                    {formatSignedKRW(record.amount)}
                  </span>
                </div>

                {/* Action Footer */}
                <div className="pt-3 border-t border-dashed border-neutral-300 dark:border-neutral-700 flex items-center justify-between gap-2">
                  {confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(dateKey);
                          onClose();
                        }}
                        className="min-h-[42px] px-4 text-xs font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap"
                      >
                        정말 삭제
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[42px] px-3 text-xs text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="min-h-[42px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC] hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg whitespace-nowrap"
                    >
                      <PixelTrash size={14} />
                      기록 삭제
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="min-h-[42px] px-4 inline-flex items-center gap-1.5 text-xs font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] dark:hover:bg-neutral-200 border border-[#111111] dark:border-[#F2F1EC] rounded-lg analog-btn-shadow transition-colors whitespace-nowrap"
                  >
                    <PixelPencil size={14} />
                    기록 수정
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};
