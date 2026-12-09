import { SettlementPersistedState } from '../types/settlement';

/**
 * Clean initial state:
 * 2026년 12월 1일~7일 비움, 적립금 0원으로 시작 (12월 8일부터 기록 시작).
 */
export function createCleanSettlementState(): SettlementPersistedState {
  return {
    version: 3,
    records: {},
    cardioLogs: [],
    weightLogs: {},
    weightDefaults: {},
    customExercises: [],
    wishlist: [],
    theme: 'light',
  };
}
