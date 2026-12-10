import React, { useMemo, useState } from 'react';
import {
  CARDIO_META,
  CardioKind,
  CardioLog,
  DEFAULT_WEIGHT_EXERCISES,
  INTENSITY_LABELS,
  MUSCLE_GROUP_LABELS,
  MUSCLE_GROUPS,
  MuscleGroup,
  WeightDefaultsById,
  WeightExerciseDef,
  WeightExerciseEntry,
  WeightIntensity,
  WeightLogsByDate,
} from '../types/settlement';
import {
  formatKoreanMonthDay,
  getShortWeekday,
  getSundayWeekRange,
} from '../utils/dateUtils';
import { PixelCheck, PixelPlusBox, PixelTrash } from './PixelIcons';

interface WorkoutViewProps {
  todayKey: string;
  cardioLogs: CardioLog[];
  weightLogs: WeightLogsByDate;
  weightDefaults: WeightDefaultsById;
  customExercises: WeightExerciseDef[];
  onAddCardio: (input: {
    dateKey: string;
    kind: CardioKind;
    speed?: number;
    incline?: number;
    distance?: number;
    minutes: number;
  }) => void;
  onDeleteCardio: (id: string) => void;
  onUpsertWeight: (
    dateKey: string,
    exerciseId: string,
    patch: Partial<Omit<WeightExerciseEntry, 'exerciseId'>>
  ) => void;
  onAddCustomExercise: (group: MuscleGroup, name: string) => void;
  onDeleteCustomExercise: (id: string) => void;
  onFinalizeWeights?: () => void;
}

const CARDIO_KINDS: CardioKind[] = ['treadmill', 'incline', 'stepmill', 'cycle', 'outdoor'];
const INTENSITIES: WeightIntensity[] = ['low', 'mid', 'high'];

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  todayKey,
  cardioLogs,
  weightLogs,
  weightDefaults,
  customExercises,
  onAddCardio,
  onDeleteCardio,
  onUpsertWeight,
  onAddCustomExercise,
  onDeleteCustomExercise,
  onFinalizeWeights,
}) => {
  const [section, setSection] = useState<'cardio' | 'weights'>('cardio');
  const [dateKey, setDateKey] = useState(todayKey);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Cardio form state
  const [cardioKind, setCardioKind] = useState<CardioKind>('treadmill');
  const [speed, setSpeed] = useState('');
  const [incline, setIncline] = useState('');
  const [distance, setDistance] = useState('');
  const [minutes, setMinutes] = useState('30');

  // Weights state
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('legs');
  const [addingCustom, setAddingCustom] = useState(false);
  const [customName, setCustomName] = useState('');

  const showNotice = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => {
      setSaveNotice((curr) => (curr === msg ? null : curr));
    }, 2600);
  };

  const allExercises = useMemo(
    () => [...DEFAULT_WEIGHT_EXERCISES, ...customExercises],
    [customExercises]
  );

  const customIds = useMemo(
    () => new Set(customExercises.map((c) => c.id)),
    [customExercises]
  );

  const dayWeightMap = weightLogs[dateKey] || {};

  const groupExercises = useMemo(
    () => allExercises.filter((e) => e.group === muscleGroup),
    [allExercises, muscleGroup]
  );

  const weekRange = useMemo(() => getSundayWeekRange(dateKey), [dateKey]);

  const weeklyDoneDatesByExercise = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const [dk, dayMap] of Object.entries(weightLogs)) {
      if (dk < weekRange.startKey || dk > weekRange.endKey) continue;
      for (const [exId, entry] of Object.entries(dayMap)) {
        if (!entry.checked) continue;
        const list = map.get(exId) || [];
        list.push(dk);
        map.set(exId, list);
      }
    }
    for (const [exId, dates] of map.entries()) {
      dates.sort();
      map.set(exId, dates);
    }
    return map;
  }, [weightLogs, weekRange]);

  const groupCheckedCounts = useMemo(() => {
    const counts: Record<
      MuscleGroup,
      { todayChecked: number; weeklyDone: number; total: number }
    > = {
      legs: { todayChecked: 0, weeklyDone: 0, total: 0 },
      shoulders: { todayChecked: 0, weeklyDone: 0, total: 0 },
      back: { todayChecked: 0, weeklyDone: 0, total: 0 },
      chest: { todayChecked: 0, weeklyDone: 0, total: 0 },
    };
    for (const ex of allExercises) {
      counts[ex.group].total += 1;
      if (dayWeightMap[ex.id]?.checked) {
        counts[ex.group].todayChecked += 1;
      }
      if ((weeklyDoneDatesByExercise.get(ex.id)?.length || 0) > 0) {
        counts[ex.group].weeklyDone += 1;
      }
    }
    return counts;
  }, [allExercises, dayWeightMap, weeklyDoneDatesByExercise]);

  const totalWeeklyDoneExercises = useMemo(
    () => weeklyDoneDatesByExercise.size,
    [weeklyDoneDatesByExercise]
  );

  const totalCheckedWeightsForDay = useMemo(
    () => Object.values(dayWeightMap).filter((e) => e.checked).length,
    [dayWeightMap]
  );

  const sortedCardioLogs = useMemo(
    () =>
      [...cardioLogs].sort((a, b) => {
        if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [cardioLogs]
  );

  const activeCardioMeta = CARDIO_META[cardioKind];

  const handleCardioSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const minVal = Number(minutes);
    if (!minVal || minVal <= 0) return;

    onAddCardio({
      dateKey: dateKey || todayKey,
      kind: cardioKind,
      speed: speed.trim() ? Number(speed) : undefined,
      incline: activeCardioMeta.hasIncline && incline.trim() ? Number(incline) : undefined,
      distance: activeCardioMeta.hasDistance && distance.trim() ? Number(distance) : undefined,
      minutes: minVal,
    });

    setSpeed('');
    setIncline('');
    setDistance('');
    showNotice(`${formatKoreanMonthDay(dateKey)} ${activeCardioMeta.label} 저장 완료`);
  };

  const handleFinalizeDayWorkout = () => {
    const dayCardioCount = cardioLogs.filter((c) => c.dateKey === dateKey).length;
    if (section === 'cardio') {
      const minVal = Number(minutes);
      if (minVal > 0 && (speed.trim() || incline.trim() || distance.trim() || dayCardioCount === 0)) {
        onAddCardio({
          dateKey: dateKey || todayKey,
          kind: cardioKind,
          speed: speed.trim() ? Number(speed) : undefined,
          incline:
            activeCardioMeta.hasIncline && incline.trim() ? Number(incline) : undefined,
          distance:
            activeCardioMeta.hasDistance && distance.trim() ? Number(distance) : undefined,
          minutes: minVal,
        });
        setSpeed('');
        setIncline('');
        setDistance('');
        showNotice(`${formatKoreanMonthDay(dateKey)} 운동 기록이 확정되었습니다.`);
        return;
      }
      showNotice(
        dayCardioCount > 0 || totalCheckedWeightsForDay > 0
          ? `${formatKoreanMonthDay(dateKey)} 운동 기록이 저장되었습니다.`
          : '저장할 운동 항목을 먼저 입력해 주세요.'
      );
      return;
    }

    onFinalizeWeights?.();
    if (totalCheckedWeightsForDay === 0 && dayCardioCount === 0) {
      showNotice('체크된 운동 종목이 없습니다.');
      return;
    }
    showNotice(
      `${formatKoreanMonthDay(dateKey)} 웨이트 ${totalCheckedWeightsForDay}종목 저장 완료`
    );
  };

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customName.trim()) return;
    onAddCustomExercise(muscleGroup, customName);
    setCustomName('');
    setAddingCustom(false);
  };

  const getEntryForExercise = (exId: string): WeightExerciseEntry => {
    if (dayWeightMap[exId]) return dayWeightMap[exId];
    const def = weightDefaults[exId];
    return {
      exerciseId: exId,
      checked: false,
      weightKg: def?.weightKg ?? '',
      reps: def?.reps ?? '15',
      sets: def?.sets ?? '3',
      intensity: def?.intensity ?? 'mid',
    };
  };

  const formatCardioSummary = (log: CardioLog) => {
    const meta = CARDIO_META[log.kind];
    const parts: string[] = [];
    if (meta.hasIncline && log.incline !== undefined) {
      parts.push(`경사 ${log.incline}%`);
    }
    if (log.speed !== undefined) {
      parts.push(
        log.kind === 'stepmill' ? `Lv.${log.speed}` : `${log.speed} ${meta.speedUnit}`
      );
    }
    if (meta.hasDistance && log.distance !== undefined) {
      parts.push(`${log.distance} km`);
    }
    parts.push(`${log.minutes}분`);
    return parts.join(' · ');
  };

  return (
    <div className="space-y-5">
      {/* Top Mode Switcher: 유산소 / 웨이트 + Date Picker */}
      <div className="flex items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="운동 분류"
          className="flex-1 grid grid-cols-2 gap-1.5 p-1 bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-btn-shadow"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'cardio'}
            onClick={() => setSection('cardio')}
            className={`min-h-[42px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
              section === 'cardio'
                ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]'
            }`}
          >
            유산소
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={section === 'weights'}
            onClick={() => setSection('weights')}
            className={`min-h-[42px] rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
              section === 'weights'
                ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]'
            }`}
          >
            웨이트
          </button>
        </div>

        <input
          type="date"
          value={dateKey}
          onChange={(e) => setDateKey(e.target.value)}
          aria-label="운동 날짜 선택"
          className="h-[52px] px-2.5 text-xs font-mono-nums font-semibold bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl text-[#111111] dark:text-[#F2F1EC] shrink-0"
        />
      </div>

      {/* Crisp Monochrome Confirmation Notice */}
      {saveNotice && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#111111] dark:bg-[#F2F1EC] text-white dark:text-[#111111] text-xs font-bold font-mono-nums flex items-center justify-between gap-2"
        >
          <span>{saveNotice}</span>
          <PixelCheck size={15} />
        </div>
      )}

      {/* ==================== CARDIO SECTION ==================== */}
      {section === 'cardio' && (
        <div className="space-y-5">
          <section
            aria-label="유산소 입력"
            className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-5 space-y-5"
          >
            {/* 5 Cardio Mode Buttons */}
            <div className="grid grid-cols-5 gap-1">
              {CARDIO_KINDS.map((kind) => {
                const active = cardioKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setCardioKind(kind);
                      setSpeed('');
                      setIncline('');
                      setDistance('');
                    }}
                    className={`min-h-[42px] px-0.5 text-[11px] sm:text-xs font-bold rounded-lg border transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                        : 'bg-[#FAF9F5] dark:bg-[#111111] text-[#111111] dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-[#111111] dark:hover:border-[#E8E7E2]'
                    }`}
                  >
                    {CARDIO_META[kind].label}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Inputs Based on Cardio Kind */}
            <form onSubmit={handleCardioSubmit} className="space-y-4">
              <div
                className={`grid gap-3 ${
                  !activeCardioMeta.hasIncline && !activeCardioMeta.hasDistance
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
                }`}
              >
                {activeCardioMeta.hasIncline && (
                  <div>
                    <label
                      htmlFor="cd-incline"
                      className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5"
                    >
                      경사도 (%)
                    </label>
                    <input
                      id="cd-incline"
                      type="number"
                      step="0.5"
                      min="0"
                      max="30"
                      value={incline}
                      onChange={(e) => setIncline(e.target.value)}
                      placeholder="12"
                      className="w-full h-11 px-3 text-sm font-mono-nums font-bold bg-[#FAF9F5] dark:bg-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="cd-speed"
                    className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5"
                  >
                    {activeCardioMeta.speedLabel} ({activeCardioMeta.speedUnit})
                  </label>
                  <input
                    id="cd-speed"
                    type="number"
                    step="0.1"
                    min="0"
                    value={speed}
                    onChange={(e) => setSpeed(e.target.value)}
                    placeholder={
                      cardioKind === 'stepmill' ? '8' : cardioKind === 'cycle' ? '20' : '6.0'
                    }
                    className="w-full h-11 px-3 text-sm font-mono-nums font-bold bg-[#FAF9F5] dark:bg-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
                  />
                </div>

                {activeCardioMeta.hasDistance && (
                  <div>
                    <label
                      htmlFor="cd-distance"
                      className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5"
                    >
                      거리 (km)
                    </label>
                    <input
                      id="cd-distance"
                      type="number"
                      step="0.1"
                      min="0"
                      value={distance}
                      onChange={(e) => setDistance(e.target.value)}
                      placeholder="3.5"
                      className="w-full h-11 px-3 text-sm font-mono-nums font-bold bg-[#FAF9F5] dark:bg-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="cd-minutes"
                    className="block text-xs font-semibold text-neutral-600 dark:text-neutral-400 mb-1.5"
                  >
                    시간 (분)
                  </label>
                  <input
                    id="cd-minutes"
                    type="number"
                    min="1"
                    max="360"
                    required
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value)}
                    placeholder="30"
                    className="w-full h-11 px-3 text-sm font-mono-nums font-bold bg-[#FAF9F5] dark:bg-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] placeholder:text-neutral-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[46px] px-4 py-2.5 text-sm font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] dark:hover:bg-neutral-200 border-[1.5px] border-[#111111] dark:border-[#F2F1EC] rounded-lg analog-btn-shadow transition-colors"
              >
                저장
              </button>
            </form>
          </section>

          {/* Cardio History List */}
          <section
            aria-label="유산소 기록 목록"
            className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-dashed border-neutral-400 dark:border-neutral-600 flex items-center justify-between text-xs">
              <span className="font-bold text-[#111111] dark:text-[#F2F1EC]">
                유산소 기록
              </span>
              <span className="font-mono-nums text-neutral-500 dark:text-neutral-400">
                총 {sortedCardioLogs.length}회
              </span>
            </div>

            {sortedCardioLogs.length === 0 ? (
              <p className="py-10 px-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
                아직 유산소 기록이 없습니다.
              </p>
            ) : (
              <ul className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700">
                {sortedCardioLogs.map((log) => (
                  <li
                    key={log.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-[#111111] dark:text-[#F2F1EC]">
                          {CARDIO_META[log.kind].label}
                        </span>
                        <span className="text-xs font-mono-nums text-neutral-500 dark:text-neutral-400">
                          {formatKoreanMonthDay(log.dateKey)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-mono-nums text-neutral-700 dark:text-neutral-300">
                        {formatCardioSummary(log)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteCardio(log.id)}
                      aria-label="유산소 기록 삭제"
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC] hover:bg-neutral-100 dark:hover:bg-neutral-800 shrink-0"
                    >
                      <PixelTrash size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ==================== WEIGHTS SECTION ==================== */}
      {section === 'weights' && (
        <div className="space-y-4">
          <section
            aria-label="웨이트 체크리스트"
            className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card overflow-hidden"
          >
            {/* Weekly Reset Info Bar (Sunday Reset) */}
            <div className="px-4 py-2.5 border-b border-dashed border-neutral-300 dark:border-neutral-700 bg-[#FAF9F5] dark:bg-[#1C1C1C] flex items-center justify-between gap-2 text-[11px] font-mono-nums">
              <span className="font-semibold text-[#111111] dark:text-[#F2F1EC]">
                이번 주 · {weekRange.label}
              </span>
              <span className="text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                주간 {totalWeeklyDoneExercises}종목 완료 (일 초기화)
              </span>
            </div>

            {/* 4 Major Muscle Group Tabs: 하체 / 어깨 / 등 / 가슴 */}
            <div className="p-3 sm:p-4 border-b border-[#111111] dark:border-[#E8E7E2] bg-[#FAF9F5] dark:bg-[#1C1C1C] grid grid-cols-4 gap-1.5">
              {MUSCLE_GROUPS.map((group) => {
                const active = muscleGroup === group;
                const stat = groupCheckedCounts[group];
                const hasWeekly = stat.weeklyDone > 0;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => {
                      setMuscleGroup(group);
                      setAddingCustom(false);
                    }}
                    className={`min-h-[46px] px-1 rounded-lg border flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                        : hasWeekly
                          ? 'bg-[#EFECE5] dark:bg-[#222222] text-[#111111] dark:text-[#F2F1EC] border-[#111111]/60 dark:border-neutral-500 hover:border-[#111111] dark:hover:border-[#E8E7E2]'
                          : 'bg-white dark:bg-[#141414] text-[#111111] dark:text-neutral-300 border-neutral-300 dark:border-neutral-700 hover:border-[#111111] dark:hover:border-[#E8E7E2]'
                    }`}
                  >
                    <span className="text-xs sm:text-sm font-bold leading-none">
                      {MUSCLE_GROUP_LABELS[group]}
                    </span>
                    <span className="text-[10px] font-mono-nums opacity-75 leading-none">
                      주 {stat.weeklyDone}/{stat.total}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Exercise Check-Check Rows */}
            <ul className="divide-y divide-dashed divide-neutral-300 dark:divide-neutral-700">
              {groupExercises.map((ex) => {
                const entry = getEntryForExercise(ex.id);
                const isCustom = customIds.has(ex.id);
                const weeklyDates = weeklyDoneDatesByExercise.get(ex.id) || [];
                const doneEarlierThisWeek = weeklyDates.some((dk) => dk !== dateKey);
                const doneAnyThisWeek = weeklyDates.length > 0;
                const weeklyDayLabels = weeklyDates.map((dk) => getShortWeekday(dk)).join('·');

                return (
                  <li
                    key={ex.id}
                    className={`px-4 sm:px-5 py-3.5 space-y-2.5 transition-colors ${
                      entry.checked
                        ? 'bg-[#FAF9F5] dark:bg-[#1B1B1B] border-l-[3px] border-l-[#111111] dark:border-l-[#F2F1EC]'
                        : doneEarlierThisWeek
                          ? 'bg-[#F1F0EB] dark:bg-[#1D1D1D] border-l-[3px] border-l-neutral-400 dark:border-l-neutral-500'
                          : 'bg-white dark:bg-[#161616]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpsertWeight(dateKey, ex.id, { checked: !entry.checked })
                        }
                        aria-pressed={entry.checked}
                        className="flex items-center gap-3 text-left min-h-[40px] flex-1 min-w-0 focus-visible:outline-none"
                      >
                        <span
                          className={`w-6 h-6 rounded-sm border-[1.5px] border-[#111111] dark:border-[#E8E7E2] flex items-center justify-center shrink-0 transition-colors ${
                            entry.checked
                              ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
                              : doneEarlierThisWeek
                                ? 'bg-[#E3E1DA] dark:bg-[#2A2A2A] text-[#111111] dark:text-[#F2F1EC]'
                                : 'bg-white dark:bg-[#111111]'
                          }`}
                        >
                          {entry.checked ? (
                            <PixelCheck size={16} />
                          ) : doneEarlierThisWeek ? (
                            <span className="w-2.5 h-2.5 bg-[#111111]/60 dark:bg-[#F2F1EC]/70" />
                          ) : null}
                        </span>
                        <span
                          className={`text-sm sm:text-[15px] font-bold truncate ${
                            entry.checked
                              ? 'text-[#111111] dark:text-[#F2F1EC]'
                              : doneEarlierThisWeek
                                ? 'line-through text-neutral-500 dark:text-neutral-400'
                                : 'text-neutral-900 dark:text-neutral-100'
                          }`}
                        >
                          {ex.name}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {doneAnyThisWeek && (
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono-nums font-bold rounded-xs border whitespace-nowrap ${
                              entry.checked
                                ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                                : 'bg-white dark:bg-[#141414] text-[#111111] dark:text-[#E8E7E2] border-dashed border-[#111111] dark:border-neutral-400'
                            }`}
                          >
                            {entry.checked
                              ? weeklyDates.length > 1
                                ? `이번 주 ${weeklyDates.length}회 · ${weeklyDayLabels}`
                                : `완료 · ${weeklyDayLabels}`
                              : `주간 완료 · ${weeklyDayLabels}`}
                          </span>
                        )}

                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomExercise(ex.id)}
                            aria-label={`${ex.name} 삭제`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                          >
                            <PixelTrash size={13} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 중량 / 횟수*세트 / 강도 */}
                    <div className="pl-9 grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_auto] gap-2 items-end">
                      <div>
                        <span className="block text-[10px] text-neutral-500 dark:text-neutral-400 mb-1">
                          중량
                        </span>
                        <div className="flex items-center h-9 px-2 bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 focus-within:border-[#111111] dark:focus-within:border-[#E8E7E2] rounded-md">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={entry.weightKg}
                            onChange={(e) =>
                              onUpsertWeight(dateKey, ex.id, {
                                weightKg: e.target.value,
                              })
                            }
                            placeholder="0"
                            aria-label={`${ex.name} 중량`}
                            className="w-full text-xs font-mono-nums font-bold bg-transparent text-[#111111] dark:text-[#F2F1EC] focus:outline-none"
                          />
                          <span className="text-[10px] font-mono-nums text-neutral-400 ml-1">
                            kg
                          </span>
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] text-neutral-500 dark:text-neutral-400 mb-1">
                          횟수 × 세트
                        </span>
                        <div className="flex items-center gap-1 h-9 px-2 bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 focus-within:border-[#111111] dark:focus-within:border-[#E8E7E2] rounded-md">
                          <input
                            type="number"
                            min="1"
                            value={entry.reps}
                            onChange={(e) =>
                              onUpsertWeight(dateKey, ex.id, { reps: e.target.value })
                            }
                            aria-label={`${ex.name} 횟수`}
                            className="w-full text-center text-xs font-mono-nums font-bold bg-transparent text-[#111111] dark:text-[#F2F1EC] focus:outline-none"
                          />
                          <span className="text-[11px] font-mono-nums text-neutral-400">
                            ×
                          </span>
                          <input
                            type="number"
                            min="1"
                            value={entry.sets}
                            onChange={(e) =>
                              onUpsertWeight(dateKey, ex.id, { sets: e.target.value })
                            }
                            aria-label={`${ex.name} 세트`}
                            className="w-full text-center text-xs font-mono-nums font-bold bg-transparent text-[#111111] dark:text-[#F2F1EC] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="block text-[10px] text-neutral-500 dark:text-neutral-400 mb-1">
                          강도
                        </span>
                        <div className="flex items-center h-9 p-0.5 bg-white dark:bg-[#111111] border border-neutral-300 dark:border-neutral-700 rounded-md">
                          {INTENSITIES.map((lv) => {
                            const active = entry.intensity === lv;
                            return (
                              <button
                                key={lv}
                                type="button"
                                onClick={() =>
                                  onUpsertWeight(dateKey, ex.id, { intensity: lv })
                                }
                                className={`h-full px-2 text-[11px] font-bold rounded-xs transition-colors ${
                                  active
                                    ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
                                    : 'text-neutral-500 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]'
                                }`}
                              >
                                {INTENSITY_LABELS[lv]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Add Custom Exercise Footer */}
            <div className="p-4 border-t border-dashed border-neutral-300 dark:border-neutral-700">
              {addingCustom ? (
                <form onSubmit={handleAddCustomSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={30}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder={`${MUSCLE_GROUP_LABELS[muscleGroup]} 종목명 입력`}
                    autoFocus
                    className="flex-1 h-10 px-3 text-xs bg-[#FAF9F5] dark:bg-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg text-[#111111] dark:text-[#F2F1EC] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] px-3.5 text-xs font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap"
                  >
                    추가
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingCustom(false);
                      setCustomName('');
                    }}
                    className="min-h-[40px] px-2 text-xs text-neutral-500"
                  >
                    취소
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingCustom(true)}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC] rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 hover:border-[#111111] dark:hover:border-[#E8E7E2] transition-colors"
                >
                  <PixelPlusBox size={14} />
                  {MUSCLE_GROUP_LABELS[muscleGroup]} 종목 추가
                </button>
              )}
            </div>
          </section>

          {/* Daily Weights Confirm Save Button */}
          <button
            type="button"
            onClick={handleFinalizeDayWorkout}
            className="w-full min-h-[48px] px-4 py-3 text-sm font-bold text-white bg-[#111111] hover:bg-neutral-800 dark:bg-[#F2F1EC] dark:text-[#111111] dark:hover:bg-neutral-200 border-[1.5px] border-[#111111] dark:border-[#F2F1EC] rounded-xl analog-btn-shadow transition-colors"
          >
            저장
          </button>
        </div>
      )}
    </div>
  );
};
