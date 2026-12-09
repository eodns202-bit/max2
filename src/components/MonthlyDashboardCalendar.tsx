import React, { useMemo, useState } from 'react';
import { computeMonthlySummary } from '../hooks/useSettlementStore';
import {
  ALL_GRADES,
  CARDIO_META,
  CardioLog,
  DEFAULT_WEIGHT_EXERCISES,
  GRADE_META,
  INTENSITY_LABELS,
  MUSCLE_GROUP_LABELS,
  SettlementsByDate,
  WeightExerciseDef,
  WeightExerciseEntry,
  WeightLogsByDate,
} from '../types/settlement';
import {
  formatKoreanMonthDay,
  formatKoreanYearMonth,
  formatSignedKRW,
  formatTotalKRW,
  getMonthPrefix,
  getSundayStartCalendarCells,
  isPreStartDec2026,
  WEEKDAY_SUN_FIRST,
} from '../utils/dateUtils';
import {
  GradePixelIcon,
  PixelArrowLeft,
  PixelArrowRight,
  PixelClose,
  PixelPlusBox,
} from './PixelIcons';

interface MonthlyDashboardCalendarProps {
  year: number;
  monthIndex: number;
  todayKey: string;
  selectedDateKey: string | null;
  records: SettlementsByDate;
  cardioLogs: CardioLog[];
  weightLogs: WeightLogsByDate;
  customExercises: WeightExerciseDef[];
  onShiftMonth: (delta: number) => void;
  onJumpCurrentMonth: () => void;
  onSelectDate: (dateKey: string) => void;
}

function formatCardioLine(log: CardioLog): string {
  const meta = CARDIO_META[log.kind];
  const parts: string[] = [];
  if (meta.hasIncline && log.incline !== undefined) parts.push(`경사 ${log.incline}%`);
  if (log.speed !== undefined) {
    parts.push(log.kind === 'stepmill' ? `Lv.${log.speed}` : `${log.speed}${meta.speedUnit}`);
  }
  if (meta.hasDistance && log.distance !== undefined) parts.push(`${log.distance}km`);
  parts.push(`${log.minutes}분`);
  return `${meta.label} (${parts.join(' · ')})`;
}

export const MonthlyDashboardCalendar: React.FC<MonthlyDashboardCalendarProps> = ({
  year,
  monthIndex,
  todayKey,
  selectedDateKey,
  records,
  cardioLogs,
  weightLogs,
  customExercises,
  onShiftMonth,
  onJumpCurrentMonth,
  onSelectDate,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const todayParts = todayKey.split('-').map(Number);
  const isCurrentMonth =
    year === todayParts[0] && monthIndex === todayParts[1] - 1;

  const summary = useMemo(
    () => computeMonthlySummary(records, year, monthIndex),
    [records, year, monthIndex]
  );

  const cells = useMemo(
    () => getSundayStartCalendarCells(year, monthIndex),
    [year, monthIndex]
  );

  const exerciseLookup = useMemo(() => {
    const map = new Map<string, WeightExerciseDef>();
    for (const ex of [...DEFAULT_WEIGHT_EXERCISES, ...customExercises]) {
      map.set(ex.id, ex);
    }
    return map;
  }, [customExercises]);

  const monthlyTimeline = useMemo(() => {
    const prefix = getMonthPrefix(year, monthIndex);
    const dateSet = new Set<string>();

    for (const dk of Object.keys(records)) {
      if (dk.startsWith(prefix)) dateSet.add(dk);
    }
    for (const c of cardioLogs) {
      if (c.dateKey.startsWith(prefix)) dateSet.add(c.dateKey);
    }
    for (const [dk, dayMap] of Object.entries(weightLogs)) {
      if (!dk.startsWith(prefix)) continue;
      if (Object.values(dayMap).some((e) => e.checked)) {
        dateSet.add(dk);
      }
    }

    const sortedDates = Array.from(dateSet).sort((a, b) => b.localeCompare(a));

    return sortedDates.map((dk) => {
      const settlement = records[dk];
      const dayCardio = cardioLogs.filter((c) => c.dateKey === dk);
      const dayWeights: { group: string; name: string; entry: WeightExerciseEntry }[] = [];
      const dayMap = weightLogs[dk] || {};
      for (const entry of Object.values(dayMap)) {
        if (!entry.checked) continue;
        const def = exerciseLookup.get(entry.exerciseId);
        dayWeights.push({
          group: def ? MUSCLE_GROUP_LABELS[def.group] : '기타',
          name: def ? def.name : entry.exerciseId,
          entry,
        });
      }
      return { dateKey: dk, settlement, dayCardio, dayWeights };
    });
  }, [year, monthIndex, records, cardioLogs, weightLogs, exerciseLookup]);

  return (
    <section
      aria-label="월간 기록"
      className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card overflow-hidden"
    >
      {/* Top Month Navigation Bar (< 2026년 12월 >) */}
      <div className="px-4 sm:px-6 py-3.5 border-b border-[#111111] dark:border-[#E8E7E2] flex items-center justify-between gap-2 bg-[#FAF9F5] dark:bg-[#1C1C1C]">
        <button
          type="button"
          onClick={() => onShiftMonth(-1)}
          aria-label="이전 달"
          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border border-transparent hover:border-[#111111] dark:hover:border-[#E8E7E2] hover:bg-white dark:hover:bg-[#111111] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]"
        >
          <PixelArrowLeft size={16} />
        </button>

        <div className="flex items-center gap-2.5 min-w-0">
          <h2 className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#F2F1EC] font-mono-nums whitespace-nowrap">
            {formatKoreanYearMonth(year, monthIndex)}
          </h2>
          {!isCurrentMonth && (
            <button
              type="button"
              onClick={onJumpCurrentMonth}
              className="text-xs font-medium text-neutral-600 dark:text-neutral-300 underline underline-offset-4 hover:text-[#111111] dark:hover:text-white whitespace-nowrap px-1"
            >
              이번 달
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onShiftMonth(1)}
          aria-label="다음 달"
          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-lg border border-transparent hover:border-[#111111] dark:hover:border-[#E8E7E2] hover:bg-white dark:hover:bg-[#111111] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]"
        >
          <PixelArrowRight size={16} />
        </button>
      </div>

      {/* Minimal Cumulative Amount Display */}
      <div className="px-5 sm:px-6 py-5 border-b border-dashed border-neutral-400 dark:border-neutral-600 flex items-center justify-center">
        <p className="text-3xl sm:text-4xl font-bold font-mono-nums tracking-tight text-[#111111] dark:text-[#F2F1EC]">
          {summary.totalAmount > 0
            ? `+${formatTotalKRW(summary.totalAmount)}`
            : formatTotalKRW(summary.totalAmount)}
        </p>
      </div>

      {/* 7-Column Analog Paper Calendar */}
      <div className="p-4 sm:p-6">
        {/* Weekday Row */}
        <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
          {WEEKDAY_SUN_FIRST.map((dayLabel, idx) => (
            <div
              key={dayLabel}
              className={`text-xs font-mono-nums py-1 ${
                idx === 0 || idx === 6
                  ? 'font-bold text-[#111111] dark:text-[#F2F1EC]'
                  : 'font-medium text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {dayLabel}
            </div>
          ))}
        </div>

        {/* Date Cells */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {cells.map((cell) => {
            const entry = records[cell.dateKey];
            const meta = entry ? GRADE_META[entry.grade] : null;
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;
            const isPreStart = isPreStartDec2026(cell.dateKey) && !entry;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => onSelectDate(cell.dateKey)}
                aria-label={`${cell.dateKey}${meta ? ` ${meta.label}` : ' 기록 없음'}`}
                className={`relative min-h-[56px] sm:min-h-[68px] p-1.5 sm:p-2 rounded-lg border flex flex-col items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC] ${
                  !cell.inCurrentMonth ? 'opacity-25' : ''
                } ${
                  meta
                    ? meta.cellClass
                    : isPreStart
                      ? 'bg-transparent border-neutral-200/80 dark:border-neutral-800 text-neutral-400 dark:text-neutral-600 opacity-55 hover:opacity-100 hover:border-neutral-400'
                      : isToday
                        ? 'bg-[#FAF9F5] dark:bg-[#1E1E1E] border-2 border-[#111111] dark:border-[#F2F1EC] text-[#111111] dark:text-[#F2F1EC]'
                        : 'bg-white dark:bg-[#141414] border-neutral-200 dark:border-neutral-800 hover:border-[#111111] dark:hover:border-[#E8E7E2]'
                } ${
                  isSelected
                    ? 'ring-2 ring-offset-1 ring-[#111111] dark:ring-[#F2F1EC] dark:ring-offset-[#161616]'
                    : ''
                }`}
              >
                <span
                  className={`text-[11px] sm:text-xs font-mono-nums leading-none self-start ${
                    isToday ? 'font-bold underline underline-offset-2' : 'font-medium'
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {meta ? (
                  <div className="my-auto flex items-center justify-center">
                    <GradePixelIcon grade={entry.grade} size={20} />
                  </div>
                ) : (
                  <span className="text-[10px] font-mono-nums text-neutral-400 dark:text-neutral-600 select-none">
                    {isPreStart ? '—' : ''}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Single Minimal '+' Toggle Button at Calendar Footer */}
        <div className="mt-5 pt-4 border-t border-dashed border-neutral-300 dark:border-neutral-700 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            aria-expanded={showDetails}
            aria-label={showDetails ? '상세 기록 접기' : '상세 기록 보기'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#111111] dark:border-[#E8E7E2] bg-[#FAF9F5] dark:bg-[#111111] hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC]"
          >
            {showDetails ? <PixelClose size={16} /> : <PixelPlusBox size={18} />}
          </button>

          {showDetails && (
            <div className="w-full mt-4 pt-4 border-t border-dashed border-neutral-300 dark:border-neutral-700 space-y-5 text-xs">
              {/* Monthly Summary */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 font-mono-nums">
                  <span>{formatKoreanYearMonth(year, monthIndex)} 요약</span>
                  <span>총 {summary.recordedDays}일 정산</span>
                </div>

                <div className="divide-y divide-dashed divide-neutral-200 dark:divide-neutral-800">
                  {ALL_GRADES.map((g) => (
                    <div
                      key={g}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <GradePixelIcon grade={g} size={15} className="shrink-0" />
                        <span className="font-bold text-[#111111] dark:text-[#F2F1EC]">
                          {GRADE_META[g].label}
                        </span>
                        <span className="text-neutral-500 dark:text-neutral-400 truncate">
                          {GRADE_META[g].condition}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono-nums shrink-0">
                        <span className="text-neutral-500 dark:text-neutral-400">
                          {GRADE_META[g].shortAmount}
                        </span>
                        <strong className="w-9 text-right text-[#111111] dark:text-[#F2F1EC]">
                          {summary.counts[g]}회
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Monthly Detailed Records List (Settlement + Cardio + Weights) */}
              <div className="pt-4 border-t border-dashed border-neutral-300 dark:border-neutral-700 space-y-2.5">
                <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400 font-mono-nums">
                  <span>날짜별 기록</span>
                  <span>{monthlyTimeline.length}일</span>
                </div>

                {monthlyTimeline.length === 0 ? (
                  <p className="py-4 text-center text-neutral-500 dark:text-neutral-400">
                    이번 달에 저장된 기록이 없습니다.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {monthlyTimeline.map((item) => {
                      const sMeta = item.settlement
                        ? GRADE_META[item.settlement.grade]
                        : null;
                      return (
                        <li key={item.dateKey}>
                          <button
                            type="button"
                            onClick={() => onSelectDate(item.dateKey)}
                            className="w-full text-left p-3 rounded-lg bg-[#FAF9F5] dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 hover:border-[#111111] dark:hover:border-[#E8E7E2] transition-colors space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold font-mono-nums text-[#111111] dark:text-[#F2F1EC]">
                                {formatKoreanMonthDay(item.dateKey)}
                              </span>
                              {item.settlement && sMeta ? (
                                <span className="inline-flex items-center gap-1.5 font-mono-nums font-bold text-[#111111] dark:text-[#F2F1EC]">
                                  <GradePixelIcon grade={item.settlement.grade} size={13} />
                                  <span>{sMeta.label}</span>
                                  <span className="text-neutral-500 dark:text-neutral-400">
                                    {formatSignedKRW(item.settlement.amount)}
                                  </span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-neutral-400">정산 미기록</span>
                              )}
                            </div>

                            {item.settlement?.grade === 'social' &&
                              item.settlement.companionMemo && (
                                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                                  일정 · {item.settlement.companionMemo}
                                </p>
                              )}

                            {item.dayCardio.length > 0 && (
                              <div className="text-[11px] font-mono-nums text-neutral-700 dark:text-neutral-300 space-y-0.5">
                                {item.dayCardio.map((c) => (
                                  <p key={c.id}>유산소 · {formatCardioLine(c)}</p>
                                ))}
                              </div>
                            )}

                            {item.dayWeights.length > 0 && (
                              <div className="text-[11px] font-mono-nums text-neutral-700 dark:text-neutral-300 space-y-0.5">
                                {item.dayWeights.map((w) => {
                                  const wt = w.entry.weightKg.trim()
                                    ? `${w.entry.weightKg.trim()}kg`
                                    : '맨몸';
                                  const rs = `${w.entry.reps || '-'}×${w.entry.sets || '-'}`;
                                  const lv = INTENSITY_LABELS[w.entry.intensity];
                                  return (
                                    <p key={w.entry.exerciseId}>
                                      웨이트[{w.group}] · {w.name} {wt} · {rs} · 강도 {lv}
                                    </p>
                                  );
                                })}
                              </div>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
