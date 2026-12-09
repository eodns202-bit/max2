import React, { useState } from 'react';
import {
  GRADE_META,
  SettlementGrade,
  SOLO_GRADES,
} from '../types/settlement';
import {
  GradePixelIcon,
  PixelArrowLeft,
  PixelPeople,
  PixelPerson,
} from './PixelIcons';

interface TwoStepSettlementFlowProps {
  /** Large side-by-side Solo / Together hero mode for the Today tab */
  heroSplit?: boolean;
  initialMemo?: string;
  onSelect: (grade: SettlementGrade, companionMemo?: string) => void;
  onCancel?: () => void;
}

type FlowStep = 'step1' | 'social_memo' | 'step2';

export const TwoStepSettlementFlow: React.FC<TwoStepSettlementFlowProps> = ({
  heroSplit = false,
  initialMemo = '',
  onSelect,
  onCancel,
}) => {
  const [step, setStep] = useState<FlowStep>('step1');
  const [memo, setMemo] = useState(initialMemo);

  const handleSocialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelect('social', memo.trim() || '약속/일정');
  };

  if (step === 'step1') {
    return (
      <div className="space-y-3">
        <div
          className={`grid grid-cols-2 ${
            heroSplit ? 'gap-3.5 sm:gap-5' : 'gap-3'
          }`}
        >
          <button
            type="button"
            onClick={() => setStep('step2')}
            className={`group w-full ${
              heroSplit ? 'aspect-square' : 'aspect-square max-h-[180px]'
            } p-5 rounded-xl border-[1.5px] border-[#111111] dark:border-[#E8E7E2] bg-white dark:bg-[#161616] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] analog-card active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex flex-col items-center justify-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]`}
          >
            <PixelPerson size={heroSplit ? 48 : 32} />
            <span
              className={`${
                heroSplit ? 'text-xl sm:text-2xl' : 'text-base'
              } font-bold font-mono-nums tracking-tight`}
            >
              Solo
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStep('social_memo')}
            className={`group w-full ${
              heroSplit ? 'aspect-square' : 'aspect-square max-h-[180px]'
            } p-5 rounded-xl border-[1.5px] border-dashed border-[#111111] dark:border-[#E8E7E2] bg-[#FAF9F5] dark:bg-[#141414] hover:bg-[#111111] hover:text-white hover:border-solid dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] analog-card active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex flex-col items-center justify-center gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]`}
          >
            <PixelPeople size={heroSplit ? 48 : 32} />
            <span
              className={`${
                heroSplit ? 'text-xl sm:text-2xl' : 'text-base'
              } font-bold font-mono-nums tracking-tight`}
            >
              Together
            </span>
          </button>
        </div>

        {onCancel && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[38px] px-3 text-xs font-medium text-neutral-500 hover:text-[#111111] dark:text-neutral-400 dark:hover:text-[#F2F1EC] underline underline-offset-4"
            >
              취소
            </button>
          </div>
        )}
      </div>
    );
  }

  // Together: Minimal text box ONLY + '저장' button
  if (step === 'social_memo') {
    return (
      <form
        onSubmit={handleSocialSubmit}
        className={`${
          heroSplit
            ? 'bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 sm:p-6'
            : ''
        } space-y-4`}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setStep('step1')}
            className="min-h-[38px] -ml-1.5 px-2 inline-flex items-center gap-1.5 text-xs font-mono-nums font-semibold text-neutral-600 hover:text-[#111111] dark:text-neutral-400 dark:hover:text-[#F2F1EC]"
          >
            <PixelArrowLeft size={14} />
            Back
          </button>
        </div>

        <input
          type="text"
          maxLength={40}
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          placeholder="메모"
          aria-label="동행인 메모"
          autoFocus
          className="w-full h-12 px-3.5 text-sm bg-[#FAF9F5] dark:bg-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#111111] dark:focus:ring-[#F2F1EC]"
        />

        <button
          type="submit"
          className="w-full min-h-[48px] px-4 py-3 text-sm font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] dark:hover:bg-neutral-200 border-[1.5px] border-[#111111] dark:border-[#F2F1EC] rounded-lg analog-btn-shadow transition-colors"
        >
          저장
        </button>
      </form>
    );
  }

  // Solo: 2x2 grid with pixel icon, signed amount, and condition
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setStep('step1')}
          className="min-h-[38px] -ml-1.5 px-2 inline-flex items-center gap-1.5 text-xs font-mono-nums font-semibold text-neutral-600 hover:text-[#111111] dark:text-neutral-400 dark:hover:text-[#F2F1EC]"
        >
          <PixelArrowLeft size={14} />
          Back
        </button>
      </div>

      <div
        className={`grid grid-cols-2 ${
          heroSplit ? 'gap-3.5 sm:gap-5' : 'gap-3'
        }`}
      >
        {SOLO_GRADES.map((gradeKey) => {
          const meta = GRADE_META[gradeKey];
          const signedAmount =
            meta.amount > 0
              ? `+${meta.amount.toLocaleString('ko-KR')}`
              : `-${Math.abs(meta.amount).toLocaleString('ko-KR')}`;

          return (
            <button
              key={gradeKey}
              type="button"
              onClick={() => onSelect(gradeKey)}
              aria-label={`${signedAmount} / ${meta.condition}`}
              className={`group w-full ${
                heroSplit ? 'aspect-square p-4 sm:p-5' : 'aspect-square max-h-[155px] p-3.5'
              } rounded-xl border-[1.5px] border-[#111111] dark:border-[#E8E7E2] bg-white dark:bg-[#161616] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] analog-card active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex flex-col items-center justify-center gap-2.5 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]`}
            >
              <GradePixelIcon grade={gradeKey} size={heroSplit ? 38 : 28} />
              <div className="space-y-0.5">
                <p
                  className={`${
                    heroSplit ? 'text-base sm:text-lg' : 'text-sm'
                  } font-bold font-mono-nums leading-tight`}
                >
                  {signedAmount}
                </p>
                <p
                  className={`${
                    heroSplit ? 'text-xs sm:text-[13px]' : 'text-[11px]'
                  } font-medium opacity-75 leading-tight whitespace-nowrap`}
                >
                  {meta.condition}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
