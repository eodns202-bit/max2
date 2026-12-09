import React from 'react';
import { SheetWritePlan } from '../services/googleSheetsService';
import { PixelCheck, PixelClose } from './PixelIcons';

interface SheetsSyncModalProps {
  plan: SheetWritePlan | null;
  submitting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const SheetsSyncModal: React.FC<SheetsSyncModalProps> = ({
  plan,
  submitting,
  onConfirm,
  onCancel,
}) => {
  if (!plan) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheets-confirm-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div className="analog-card w-full max-w-md bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono-nums font-bold text-neutral-500 dark:text-neutral-400">
              Google Sheets 반영 확인
            </p>
            <h3
              id="sheets-confirm-title"
              className="mt-0.5 text-base font-bold text-[#111111] dark:text-[#F2F1EC]"
            >
              {plan.title}
            </h3>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            aria-label="닫기"
            className="p-1.5 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
          >
            <PixelClose size={15} />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-neutral-700 dark:text-neutral-300">
          {plan.description}
        </p>

        {plan.previewLines.length > 0 && (
          <div className="max-h-52 overflow-y-auto bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/40 dark:border-[#E8E7E2]/40 rounded-lg p-3 space-y-1.5">
            {plan.previewLines.map((line, idx) => (
              <div
                key={`${idx}-${line}`}
                className="text-xs font-mono-nums text-[#111111] dark:text-[#F2F1EC] flex items-start gap-1.5"
              >
                <span className="text-neutral-500 shrink-0">·</span>
                <span className="break-all">{line}</span>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="flex-1 h-10 text-xs font-bold bg-white dark:bg-[#161616] text-[#111111] dark:text-[#F2F1EC] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors disabled:opacity-50"
          >
            취소
          </button>

          {plan.valueRanges.length > 0 && (
            <button
              type="button"
              disabled={submitting}
              onClick={onConfirm}
              className="analog-btn-shadow flex-1 h-10 inline-flex items-center justify-center gap-1.5 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg disabled:opacity-50"
            >
              <PixelCheck size={14} />
              <span>{submitting ? '반영 중...' : '확인 및 시트에 반영'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
