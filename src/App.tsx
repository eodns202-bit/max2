import React, { useEffect, useMemo, useState } from 'react';
import { DayDetailSheet } from './components/DayDetailSheet';
import { ExtraView } from './components/ExtraView';
import { MonthlyDashboardCalendar } from './components/MonthlyDashboardCalendar';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  PixelCalendar,
  PixelClock9,
  PixelContrast,
  PixelDumbbell,
  PixelPlusBox,
} from './components/PixelIcons';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TodaySettlementCard } from './components/TodaySettlementCard';
import { WorkoutView } from './components/WorkoutView';
import { computeMonthlySummary, useSettlementStore } from './hooks/useSettlementStore';
import {
  BottomTab,
  CARDIO_META,
  SettlementGrade,
} from './types/settlement';
import { getTodayKey, parseDateKey } from './utils/dateUtils';

const BOTTOM_TABS: {
  id: BottomTab;
  label: string;
  renderIcon: (size: number) => React.ReactNode;
}[] = [
  { id: 'today', label: 'Today', renderIcon: (s) => <PixelClock9 size={s} /> },
  { id: 'records', label: 'Log', renderIcon: (s) => <PixelCalendar size={s} /> },
  { id: 'workout', label: 'Gym', renderIcon: (s) => <PixelDumbbell size={s} /> },
  { id: 'extra', label: '+a', renderIcon: (s) => <PixelPlusBox size={s} /> },
];

export default function App() {
  useEffect(() => {
    document.title = "Max's First App";
  }, []);
  const {
    records,
    cardioLogs,
    weightLogs,
    weightDefaults,
    customExercises,
    wishlist,
    theme,
    toggleTheme,
    saveSettlement,
    deleteSettlement,
    addCardioLog,
    deleteCardioLog,
    upsertWeightEntry,
    addCustomExercise,
    deleteCustomExercise,
    addWishlistItem,
    toggleWishlistPurchased,
    deleteWishlistItem,
    exportBackupJson,
    importBackupJson,
    clearAllRecords,
  } = useSettlementStore();

  const todayKey = getTodayKey();
  const todayDate = parseDateKey(todayKey);

  const [activeTab, setActiveTab] = useState<BottomTab>('today');
  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const handleShiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleJumpCurrentMonth = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
  };

  const handleSaveRecord = (
    dateKey: string,
    grade: SettlementGrade,
    companionMemo?: string
  ) => {
    saveSettlement(dateKey, grade, companionMemo);
  };

  const todayRecord = records[todayKey];

  const todayGymSummary = useMemo(() => {
    const todayCardio = cardioLogs.filter((c) => c.dateKey === todayKey);
    const todayWeightsChecked = Object.values(weightLogs[todayKey] || {}).filter(
      (e) => e.checked
    ).length;

    const parts: string[] = [];
    if (todayCardio.length > 0) {
      parts.push(
        todayCardio.map((c) => `${CARDIO_META[c.kind].label} ${c.minutes}분`).join(', ')
      );
    }
    if (todayWeightsChecked > 0) {
      parts.push(`웨이트 ${todayWeightsChecked}종목`);
    }
    return parts.join(' · ');
  }, [cardioLogs, weightLogs, todayKey]);

  const currentMonthSummary = useMemo(
    () =>
      computeMonthlySummary(records, todayDate.getFullYear(), todayDate.getMonth()),
    [records, todayDate]
  );

  const activeTabMeta = BOTTOM_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="min-h-screen text-[#111111] dark:text-[#F2F1EC] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] bg-[#F4F3EF]/95 dark:bg-[#101010]/95 backdrop-blur-xs border-b-[1.5px] border-[#111111] dark:border-[#E8E7E2]">
        <div className="max-w-2xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <span className="text-base font-bold font-mono-nums tracking-tight whitespace-nowrap shrink-0">
            {activeTabMeta.label}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="header" />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-transparent hover:border-[#111111] dark:hover:border-[#E8E7E2] hover:bg-white dark:hover:bg-[#1A1A1A] transition-colors shrink-0"
            >
              <PixelContrast size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Single Focused Active Screen */}
      <main
        className={`flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 pb-24 ${
          activeTab === 'today' ? 'flex flex-col justify-center' : ''
        }`}
      >
        {activeTab === 'today' && (
          <div className="space-y-4 w-full">
            <TodaySettlementCard
              todayRecord={todayRecord}
              onSaveToday={(grade, memo) => handleSaveRecord(todayKey, grade, memo)}
              onDeleteToday={() => deleteSettlement(todayKey)}
            />

            {todayGymSummary && (
              <div className="px-4 py-3 rounded-xl bg-white/90 dark:bg-[#161616] border border-dashed border-[#111111]/60 dark:border-[#E8E7E2]/50 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelDumbbell size={15} className="shrink-0" />
                  <span className="truncate font-semibold text-[#111111] dark:text-[#F2F1EC]">
                    {todayGymSummary}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('workout')}
                  className="underline underline-offset-4 font-mono-nums text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC] whitespace-nowrap shrink-0"
                >
                  Gym
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'records' && (
          <MonthlyDashboardCalendar
            year={viewYear}
            monthIndex={viewMonth}
            todayKey={todayKey}
            selectedDateKey={selectedDateKey}
            records={records}
            onShiftMonth={handleShiftMonth}
            onJumpCurrentMonth={handleJumpCurrentMonth}
            onSelectDate={(dk) => setSelectedDateKey(dk)}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutView
            todayKey={todayKey}
            cardioLogs={cardioLogs}
            weightLogs={weightLogs}
            weightDefaults={weightDefaults}
            customExercises={customExercises}
            onAddCardio={addCardioLog}
            onDeleteCardio={deleteCardioLog}
            onUpsertWeight={upsertWeightEntry}
            onAddCustomExercise={addCustomExercise}
            onDeleteCustomExercise={deleteCustomExercise}
          />
        )}

        {activeTab === 'extra' && (
          <ExtraView
            currentMonthTotal={currentMonthSummary.totalAmount}
            wishlist={wishlist}
            theme={theme}
            onAddWishlist={addWishlistItem}
            onToggleWishlist={toggleWishlistPurchased}
            onDeleteWishlist={deleteWishlistItem}
            onToggleTheme={toggleTheme}
            onExportJson={exportBackupJson}
            onImportJson={importBackupJson}
            onClearAll={clearAllRecords}
          />
        )}
      </main>

      {/* Fixed Bottom 4-Tab Navigation: Today / Log / Gym / +a */}
      <nav
        aria-label="하단 탭 메뉴"
        className="fixed bottom-0 left-0 right-0 z-40 h-[58px] bg-[#F4F3EF]/95 dark:bg-[#101010]/95 backdrop-blur-xs border-t-[1.5px] border-[#111111] dark:border-[#E8E7E2]"
      >
        <div className="max-w-2xl mx-auto h-full px-2 grid grid-cols-4 gap-1 items-center">
          {BOTTOM_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] dark:focus-visible:ring-[#F2F1EC] ${
                  active
                    ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                {tab.renderIcon(17)}
                <span className="text-[11px] font-mono-nums font-bold leading-none whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Offline Status Banner */}
      <OfflineIndicator />

      {/* Clicked Date Detail / Edit / Backfill Sheet */}
      <DayDetailSheet
        dateKey={selectedDateKey}
        todayKey={todayKey}
        record={selectedDateKey ? records[selectedDateKey] : undefined}
        onClose={() => setSelectedDateKey(null)}
        onSave={handleSaveRecord}
        onDelete={deleteSettlement}
      />
    </div>
  );
}
