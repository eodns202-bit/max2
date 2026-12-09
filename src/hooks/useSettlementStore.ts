import { useCallback, useEffect, useState } from 'react';
import { createCleanSettlementState } from '../data/settlementSeed';
import {
  CardioKind,
  CardioLog,
  DailySettlement,
  GRADE_META,
  MuscleGroup,
  pickWittyMessage,
  SettlementGrade,
  SettlementPersistedState,
  SettlementsByDate,
  WeightExerciseDef,
  WeightExerciseEntry,
  WeightIntensity,
  WishlistItem,
} from '../types/settlement';
import { getMonthPrefix } from '../utils/dateUtils';

const STORAGE_KEY = 'night9_settlement_ledger_v2_mono';

function loadInitialState(): SettlementPersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const clean = createCleanSettlementState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return clean;
    }
    const parsed = JSON.parse(raw) as Partial<SettlementPersistedState>;
    return {
      version: 3,
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
      cardioLogs: Array.isArray(parsed.cardioLogs) ? parsed.cardioLogs : [],
      weightLogs:
        parsed.weightLogs && typeof parsed.weightLogs === 'object'
          ? parsed.weightLogs
          : {},
      weightDefaults:
        parsed.weightDefaults && typeof parsed.weightDefaults === 'object'
          ? parsed.weightDefaults
          : {},
      customExercises: Array.isArray(parsed.customExercises)
        ? parsed.customExercises
        : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return createCleanSettlementState();
  }
}

export interface MonthlySummary {
  totalAmount: number;
  recordedDays: number;
  counts: Record<SettlementGrade, number>;
}

export function computeMonthlySummary(
  records: SettlementsByDate,
  year: number,
  monthIndex: number
): MonthlySummary {
  const prefix = getMonthPrefix(year, monthIndex);
  const counts: Record<SettlementGrade, number> = {
    best: 0,
    second: 0,
    third: 0,
    worst: 0,
    social: 0,
  };
  let totalAmount = 0;
  let recordedDays = 0;

  for (const [dateKey, entry] of Object.entries(records)) {
    if (!dateKey.startsWith(prefix)) continue;
    counts[entry.grade] += 1;
    totalAmount += entry.amount;
    recordedDays += 1;
  }

  return { totalAmount, recordedDays, counts };
}

export function useSettlementStore() {
  const [state, setState] = useState<SettlementPersistedState>(() => loadInitialState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const saveSettlement = useCallback(
    (dateKey: string, grade: SettlementGrade, companionMemo?: string): DailySettlement => {
      const wittyQuote = pickWittyMessage();
      const record: DailySettlement = {
        dateKey,
        grade,
        amount: GRADE_META[grade].amount,
        companionMemo:
          grade === 'social' ? companionMemo?.trim() || '약속/일정' : undefined,
        wittyQuote,
        updatedAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        records: {
          ...prev.records,
          [dateKey]: record,
        },
      }));

      return record;
    },
    []
  );

  const deleteSettlement = useCallback((dateKey: string) => {
    setState((prev) => {
      const next = { ...prev.records };
      delete next[dateKey];
      return {
        ...prev,
        records: next,
      };
    });
  }, []);

  // Cardio CRUD
  const addCardioLog = useCallback(
    (input: {
      dateKey: string;
      kind: CardioKind;
      speed?: number;
      incline?: number;
      distance?: number;
      minutes: number;
    }) => {
      const entry: CardioLog = {
        id: `cd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        dateKey: input.dateKey,
        kind: input.kind,
        speed: input.speed,
        incline: input.incline,
        distance: input.distance,
        minutes: Math.max(1, Math.min(360, Math.round(input.minutes))),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        cardioLogs: [entry, ...prev.cardioLogs],
      }));
    },
    []
  );

  const deleteCardioLog = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      cardioLogs: prev.cardioLogs.filter((c) => c.id !== id),
    }));
  }, []);

  // Weight Checklist CRUD
  const upsertWeightEntry = useCallback(
    (
      dateKey: string,
      exerciseId: string,
      patch: Partial<Omit<WeightExerciseEntry, 'exerciseId'>>
    ) => {
      setState((prev) => {
        const dayMap = prev.weightLogs[dateKey] || {};
        const fallback = prev.weightDefaults[exerciseId] || {
          weightKg: '',
          reps: '12',
          sets: '4',
          intensity: 'mid' as WeightIntensity,
        };
        const current: WeightExerciseEntry = dayMap[exerciseId] || {
          exerciseId,
          checked: false,
          ...fallback,
        };
        const nextEntry: WeightExerciseEntry = {
          ...current,
          ...patch,
        };

        return {
          ...prev,
          weightLogs: {
            ...prev.weightLogs,
            [dateKey]: {
              ...dayMap,
              [exerciseId]: nextEntry,
            },
          },
          weightDefaults: {
            ...prev.weightDefaults,
            [exerciseId]: {
              weightKg: nextEntry.weightKg,
              reps: nextEntry.reps,
              sets: nextEntry.sets,
              intensity: nextEntry.intensity,
            },
          },
        };
      });
    },
    []
  );

  const addCustomExercise = useCallback((group: MuscleGroup, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const def: WeightExerciseDef = {
      id: `ex-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      group,
      name: trimmed,
    };
    setState((prev) => ({
      ...prev,
      customExercises: [...prev.customExercises, def],
    }));
  }, []);

  const deleteCustomExercise = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      customExercises: prev.customExercises.filter((e) => e.id !== id),
    }));
  }, []);

  // Wishlist CRUD
  const addWishlistItem = useCallback((title: string, price: number) => {
    const item: WishlistItem = {
      id: `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      price: Math.max(0, Math.round(price)),
      purchased: false,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      wishlist: [item, ...prev.wishlist],
    }));
  }, []);

  const toggleWishlistPurchased = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.map((w) =>
        w.id === id ? { ...w, purchased: !w.purchased } : w
      ),
    }));
  }, []);

  const deleteWishlistItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      wishlist: prev.wishlist.filter((w) => w.id !== id),
    }));
  }, []);

  const exportBackupJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `night9-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [state]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<SettlementPersistedState>;
      if (!parsed || typeof parsed.records !== 'object') {
        return { ok: false, message: '올바른 백업 파일 형식이 아닙니다.' };
      }
      setState((prev) => ({
        version: 3,
        records: parsed.records || {},
        cardioLogs: Array.isArray(parsed.cardioLogs) ? parsed.cardioLogs : [],
        weightLogs:
          parsed.weightLogs && typeof parsed.weightLogs === 'object'
            ? parsed.weightLogs
            : {},
        weightDefaults:
          parsed.weightDefaults && typeof parsed.weightDefaults === 'object'
            ? parsed.weightDefaults
            : {},
        customExercises: Array.isArray(parsed.customExercises)
          ? parsed.customExercises
          : [],
        wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
        theme: parsed.theme === 'dark' ? 'dark' : prev.theme,
      }));
      return { ok: true, message: '백업 기록을 불러왔습니다.' };
    } catch {
      return { ok: false, message: 'JSON 파일을 읽지 못했습니다.' };
    }
  }, []);

  const clearAllRecords = useCallback(() => {
    setState((prev) => ({
      ...prev,
      records: {},
      cardioLogs: [],
      weightLogs: {},
      wishlist: [],
    }));
  }, []);

  return {
    records: state.records,
    cardioLogs: state.cardioLogs,
    weightLogs: state.weightLogs,
    weightDefaults: state.weightDefaults,
    customExercises: state.customExercises,
    wishlist: state.wishlist,
    theme: state.theme,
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
  };
}
