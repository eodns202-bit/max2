import React, { useEffect, useMemo, useState } from 'react';
import { DayDetailSheet } from './components/DayDetailSheet';
import { ExtraView } from './components/ExtraView';
import { MoneyView } from './components/MoneyView';
import { MonthlyDashboardCalendar } from './components/MonthlyDashboardCalendar';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  PixelCalendar,
  PixelClock9,
  PixelClose,
  PixelContrast,
  PixelDumbbell,
  PixelMoneyBag,
  PixelPerson,
  PixelPlusBox,
} from './components/PixelIcons';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TodaySettlementCard } from './components/TodaySettlementCard';
import { WorkoutView } from './components/WorkoutView';
import { useAuth } from './context/AuthContext';
import { useExpenseStore } from './hooks/useExpenseStore';
import { useSettlementStore } from './hooks/useSettlementStore';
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
  { id: 'money', label: 'Money', renderIcon: (s) => <PixelMoneyBag size={s} /> },
  { id: 'extra', label: '+a', renderIcon: (s) => <PixelPlusBox size={s} /> },
];

export default function App() {
  useEffect(() => {
    document.title = "Max's First App";
  }, []);

  const {
    user,
    authReady,
    signingIn,
    authError,
    sheetsAccessToken,
    signInWithGoogle,
    connectGoogleSheets,
    clearSheetsAccessToken,
    signOutUser,
    clearAuthError,
  } = useAuth();

  const {
    records,
    cardioLogs,
    weightLogs,
    weightDefaults,
    customExercises,
    theme,
    profileReady,
    localPendingCount,
    toggleTheme,
    saveSettlement,
    deleteSettlement,
    addCardioLog,
    deleteCardioLog,
    upsertWeightEntry,
    flushPendingWeightWrites,
    addCustomExercise,
    deleteCustomExercise,
    uploadLocalRecordsToCloud,
    exportBackupJson,
    importBackupJson,
    clearAllRecords,
  } = useSettlementStore(user, authReady);

  const {
    variableExpenses,
    fixedTemplates,
    fixedEntries,
    needs2612CloudSync,
    syncSpreadsheet2612ToCloud,
    applyParsedSpreadsheetImport,
    addVariableExpense,
    updateVariableExpense,
    deleteVariableExpense,
    addFixedTemplate,
    updateFixedTemplate,
    deleteFixedTemplate,
    saveMonthlyFixedEntries,
  } = useExpenseStore(user, authReady, profileReady);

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

  const activeTabMeta = BOTTOM_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="min-h-screen text-[#111111] dark:text-[#F2F1EC] flex flex-col">
      {/* Minimal Top Bar */}
      <header className="sticky top-0 z-30 h-[52px] bg-[#F4F3EF]/95 dark:bg-[#101010]/95 backdrop-blur-xs border-b-[1.5px] border-[#111111] dark:border-[#E8E7E2]">
        <div className="max-w-2xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          <span className="text-base font-bold font-mono-nums tracking-tight whitespace-nowrap shrink-0">
            {activeTabMeta.label}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton variant="header" />

            {authReady && (
              user ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('extra')}
                  aria-label="계정 설정 열기"
                  className="min-h-[34px] max-w-[120px] px-2.5 inline-flex items-center gap-1.5 text-xs font-bold border border-[#111111] dark:border-[#E8E7E2] bg-white dark:bg-[#1A1A1A] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors shrink-0"
                >
                  <PixelPerson size={13} className="shrink-0" />
                  <span className="truncate">{user.displayName || '계정'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void signInWithGoogle()}
                  className="min-h-[34px] px-2.5 inline-flex items-center gap-1.5 text-xs font-bold border border-[#111111] dark:border-[#E8E7E2] bg-white dark:bg-[#1A1A1A] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <PixelPerson size={13} />
                  <span>{signingIn ? '...' : '로그인'}</span>
                </button>
              )
            )}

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

      {/* Dismissible Auth Error Notice (when on non-+a tabs) */}
      {authError && activeTab !== 'extra' && (
        <div className="max-w-2xl mx-auto w-full px-4 sm:px-6 pt-3">
          <div className="px-3.5 py-2.5 bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg flex items-start justify-between gap-2 text-xs">
            <span className="leading-relaxed">{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="오류 닫기"
              className="p-1 shrink-0 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
            >
              <PixelClose size={13} />
            </button>
          </div>
        </div>
      )}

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
            cardioLogs={cardioLogs}
            weightLogs={weightLogs}
            customExercises={customExercises}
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
            onFinalizeWeights={flushPendingWeightWrites}
          />
        )}

        {activeTab === 'money' && (
          <MoneyView
            todayKey={todayKey}
            variableExpenses={variableExpenses}
            fixedTemplates={fixedTemplates}
            fixedEntries={fixedEntries}
            needs2612CloudSync={needs2612CloudSync}
            sheetsAccessToken={sheetsAccessToken}
            signingIn={signingIn}
            onConnectGoogleSheets={connectGoogleSheets}
            onClearSheetsToken={clearSheetsAccessToken}
            onSyncSpreadsheet2612={syncSpreadsheet2612ToCloud}
            onApplyLiveSheetImport={applyParsedSpreadsheetImport}
            onAddVariableExpense={addVariableExpense}
            onUpdateVariableExpense={updateVariableExpense}
            onDeleteVariableExpense={deleteVariableExpense}
            onAddFixedTemplate={addFixedTemplate}
            onUpdateFixedTemplate={updateFixedTemplate}
            onDeleteFixedTemplate={deleteFixedTemplate}
            onSaveMonthlyFixedEntries={saveMonthlyFixedEntries}
          />
        )}

        {activeTab === 'extra' && (
          <ExtraView
            user={user}
            authReady={authReady}
            signingIn={signingIn}
            authError={authError}
            localPendingCount={localPendingCount}
            onSignIn={async () => {
              await signInWithGoogle();
            }}
            onSignOut={signOutUser}
            onUploadLocalToCloud={uploadLocalRecordsToCloud}
            theme={theme}
            onToggleTheme={toggleTheme}
            onExportJson={exportBackupJson}
            onImportJson={importBackupJson}
            onClearAll={clearAllRecords}
          />
        )}
      </main>

      {/* Fixed Bottom 5-Tab Navigation: Today / Log / Gym / Money / +a */}
      <nav
        aria-label="하단 탭 메뉴"
        className="fixed bottom-0 left-0 right-0 z-40 h-[58px] bg-[#F4F3EF]/95 dark:bg-[#101010]/95 backdrop-blur-xs border-t-[1.5px] border-[#111111] dark:border-[#E8E7E2]"
      >
        <div className="max-w-2xl mx-auto h-full px-2 grid grid-cols-5 gap-1 items-center">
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
                {tab.renderIcon(20)}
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

      {/* Clicked Date Detail / Edit / Backfill Sheet (with Gym Cardio + Weight details) */}
      <DayDetailSheet
        dateKey={selectedDateKey}
        todayKey={todayKey}
        record={selectedDateKey ? records[selectedDateKey] : undefined}
        cardioLogs={cardioLogs}
        weightDayMap={selectedDateKey ? weightLogs[selectedDateKey] : undefined}
        customExercises={customExercises}
        onClose={() => setSelectedDateKey(null)}
        onSave={handleSaveRecord}
        onDelete={deleteSettlement}
      />
    </div>
  );
}
