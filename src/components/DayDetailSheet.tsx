import React, { useEffect, useMemo, useState } from 'react';
import {
  CARDIO_META,
  CardioLog,
  DailySettlement,
  DEFAULT_WEIGHT_EXERCISES,
  GRADE_META,
  INTENSITY_LABELS,
  MUSCLE_GROUP_LABELS,
  MUSCLE_GROUPS,
  MuscleGroup,
  SettlementGrade,
  WeightExerciseDef,
  WeightExerciseEntry,
} from '../types/settlement';
import { formatKoreanMonthDay, formatSignedKRW } from '../utils/dateUtils';
import {
  GradePixelIcon,
  PixelClose,
  PixelDumbbell,
  PixelPencil,
  PixelPlusBox,
  PixelTrash,
} from './PixelIcons';
import { TwoStepSettlementFlow } from './TwoStepSettlementFlow';

interface DayDetailSheetProps {
  dateKey: string | null;
  todayKey: string;
  record?: DailySettlement;
  cardioLogs: CardioLog[];
  weightDayMap?: Record<string, WeightExerciseEntry>;
  customExercises: WeightExerciseDef[];
  onClose: () => void;
  onSave: (dateKey: string, grade: SettlementGrade, companionMemo?: string) => void;
  onDelete: (dateKey: string) => void;
}

function formatCardioMetrics(log: CardioLog): string {
  const meta = CARDIO_META[log.kind];
  const parts: string[] = [];
  if (meta.hasIncline && log.incline !== undefined) {
    parts.push(`경사 ${log.incline}%`);
  }
  if (log.speed !== undefined) {
    parts.push(log.kind === 'stepmill' ? `Lv.${log.speed}` : `${log.speed} ${meta.speedUnit}`);
  }
  if (meta.hasDistance && log.distance !== undefined) {
    parts.push(`${log.distance} km`);
  }
  parts.push(`${log.minutes}분`);
  return parts.join(' · ');
}

export const DayDetailSheet: React.FC<DayDetailSheetProps> = ({
  dateKey,
  todayKey,
  record,
  cardioLogs,
  weightDayMap,
  customExercises,
  onClose,
  onSave,
  onDelete,
}) => {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showWorkouts, setShowWorkouts] = useState(false);

  useEffect(() => {
    setEditing(false);
    setConfirmDelete(false);
    setShowWorkouts(false);
  }, [dateKey]);

  useEffect(() => {
    if (!dateKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dateKey, onClose]);

  const exerciseLookup = useMemo(() => {
    const map = new Map<string, WeightExerciseDef>();
    for (const def of [...DEFAULT_WEIGHT_EXERCISES, ...customExercises]) {
      map.set(def.id, def);
    }
    return map;
  }, [customExercises]);

  const dayCardio = useMemo(() => {
    if (!dateKey) return [];
    return cardioLogs.filter((c) => c.dateKey === dateKey);
  }, [cardioLogs, dateKey]);

  const groupedWeights = useMemo(() => {
    if (!weightDayMap) return [];
    const buckets: Record<
      MuscleGroup,
      { name: string; entry: WeightExerciseEntry }[]
    > = {
      legs: [],
      shoulders: [],
      back: [],
      chest: [],
    };
    const uncategorized: { name: string; entry: WeightExerciseEntry }[] = [];

    for (const entry of Object.values(weightDayMap)) {
      if (!entry.checked) continue;
      const def = exerciseLookup.get(entry.exerciseId);
      if (def) {
        buckets[def.group].push({ name: def.name, entry });
      } else {
        uncategorized.push({ name: entry.exerciseId, entry });
      }
    }

    const result: { groupLabel: string; items: { name: string; entry: WeightExerciseEntry }[] }[] =
      [];
    for (const group of MUSCLE_GROUPS) {
      if (buckets[group].length > 0) {
        result.push({
          groupLabel: MUSCLE_GROUP_LABELS[group],
          items: buckets[group],
        });
      }
    }
    if (uncategorized.length > 0) {
      result.push({ groupLabel: '기타', items: uncategorized });
    }
    return result;
  }, [weightDayMap, exerciseLookup]);

  if (!dateKey) return null;

  const isToday = dateKey === todayKey;
  const meta = record ? GRADE_META[record.grade] : null;
  const showFlow = !record || editing;
  const hasWorkoutDetails = dayCardio.length > 0 || groupedWeights.length > 0;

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
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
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

          {/* Day Workout Details: Hidden behind minimal '+' toggle button */}
          <section
            aria-label="운동 세부 기록"
            className="pt-4 border-t-[1.5px] border-dashed border-neutral-400 dark:border-neutral-600 flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setShowWorkouts((prev) => !prev)}
              aria-expanded={showWorkouts}
              aria-label={showWorkouts ? '운동 기록 접기' : '운동 기록 보기'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#111111] dark:border-[#E8E7E2] bg-[#FAF9F5] dark:bg-[#111111] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]"
            >
              {showWorkouts ? <PixelClose size={16} /> : <PixelPlusBox size={18} />}
            </button>

            {showWorkouts && (
              <div className="w-full mt-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#111111] dark:text-[#F2F1EC]">
                    <PixelDumbbell size={15} />
                    <span>Gym 운동 기록</span>
                  </div>
                  {hasWorkoutDetails && (
                    <span className="text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400">
                      {dayCardio.length > 0 ? `유산소 ${dayCardio.length}` : ''}
                      {dayCardio.length > 0 && groupedWeights.length > 0 ? ' · ' : ''}
                      {groupedWeights.length > 0
                        ? `웨이트 ${groupedWeights.reduce((acc, g) => acc + g.items.length, 0)}종목`
                        : ''}
                    </span>
                  )}
                </div>

                {!hasWorkoutDetails ? (
                  <p className="py-3 px-3.5 text-xs text-neutral-500 dark:text-neutral-400 bg-[#FAF9F5] dark:bg-[#111111] border border-dashed border-neutral-300 dark:border-neutral-700 rounded-lg">
                    이날 기록된 유산소·웨이트 운동이 없습니다.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {/* Cardio Details */}
                    {dayCardio.length > 0 && (
                      <div className="bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg p-3.5 space-y-2">
                        <p className="text-[11px] font-bold tracking-tight text-neutral-600 dark:text-neutral-400">
                          유산소
                        </p>
                        <ul className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700">
                          {dayCardio.map((log) => (
                            <li
                              key={log.id}
                              className="py-1.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="font-bold text-[#111111] dark:text-[#F2F1EC] whitespace-nowrap">
                                {CARDIO_META[log.kind].label}
                              </span>
                              <span className="font-mono-nums text-neutral-700 dark:text-neutral-300 text-right">
                                {formatCardioMetrics(log)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Weight Details Grouped by Muscle Group */}
                    {groupedWeights.length > 0 && (
                      <div className="bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg p-3.5 space-y-3">
                        <p className="text-[11px] font-bold tracking-tight text-neutral-600 dark:text-neutral-400">
                          웨이트
                        </p>
                        <div className="space-y-3">
                          {groupedWeights.map((grp) => (
                            <div key={grp.groupLabel} className="space-y-1.5">
                              <span className="inline-block px-1.5 py-0.5 text-[10px] font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-xs">
                                {grp.groupLabel}
                              </span>
                              <ul className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700">
                                {grp.items.map(({ name, entry }) => {
                                  const weightText = entry.weightKg.trim()
                                    ? `${entry.weightKg.trim()}kg`
                                    : '맨몸';
                                  const repSetText = `${entry.reps || '-'}×${entry.sets || '-'}`;
                                  const intensityText = INTENSITY_LABELS[entry.intensity];
                                  return (
                                    <li
                                      key={entry.exerciseId}
                                      className="py-1.5 flex items-center justify-between gap-2 text-xs"
                                    >
                                      <span className="font-semibold text-[#111111] dark:text-[#F2F1EC] truncate">
                                        {name}
                                      </span>
                                      <span className="font-mono-nums text-[11px] text-neutral-700 dark:text-neutral-300 whitespace-nowrap shrink-0">
                                        {weightText} · {repSetText} · 강도 {intensityText}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
