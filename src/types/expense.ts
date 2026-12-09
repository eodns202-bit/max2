export type ExpenseCategory =
  | 'food'
  | 'cafe'
  | 'transport'
  | 'living'
  | 'shopping'
  | 'leisure'
  | 'etc';

export type FixedExpenseKind = 'fixed' | 'fluctuating';

export interface VariableExpense {
  id: string;
  dateKey: string; // "YYYY-MM-DD"
  monthKey: string; // "YYYY-MM"
  category: ExpenseCategory;
  amount: number;
  memo: string;
  createdAt: string;
  updatedAt: string;
}

export interface FixedExpenseTemplate {
  id: string;
  name: string;
  kind: FixedExpenseKind;
  defaultAmount: number;
  sortOrder: number;
}

export interface MonthlyFixedEntry {
  id: string; // `${monthKey}__${templateId}`
  monthKey: string; // "YYYY-MM"
  templateId: string;
  amount: number;
  confirmed: boolean;
  updatedAt: string;
}

/** Map of monthKey ("YYYY-MM") -> Map of templateId -> MonthlyFixedEntry */
export type FixedEntriesByMonth = Record<string, Record<string, MonthlyFixedEntry>>;

export interface ExpensePersistedState {
  version: number;
  variableExpenses: VariableExpense[];
  fixedTemplates: FixedExpenseTemplate[];
  fixedEntries: FixedEntriesByMonth;
}

/** Primary variable categories matching the user's spreadsheet (plus 기타) */
export const EXPENSE_CATEGORIES: ExpenseCategory[] = ['food', 'leisure', 'living', 'etc'];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food: '외식비',
  leisure: '문화생활',
  living: '생활용품',
  cafe: '카페',
  transport: '교통',
  shopping: '쇼핑',
  etc: '기타',
};

export const FIXED_KIND_LABELS: Record<FixedExpenseKind, string> = {
  fixed: '월초 고정',
  fluctuating: '매월 업데이트',
};

/**
 * Default fixed expense baseline anchored to the user's real 26.12 spreadsheet.
 * Users keep this baseline structure and can edit amounts/names or add items.
 */
export const DEFAULT_FIXED_TEMPLATES: FixedExpenseTemplate[] = [
  // 월초 고정 (정액/월초 확정)
  { id: 'fx-jeonse-interest', name: '전세 이자', kind: 'fixed', defaultAmount: 264980, sortOrder: 10 },
  { id: 'fx-ceremony', name: '경조사 / 모임', kind: 'fixed', defaultAmount: 180000, sortOrder: 20 },
  { id: 'fx-insurance', name: '보험비', kind: 'fixed', defaultAmount: 87000, sortOrder: 30 },
  { id: 'fx-phone', name: '핸드폰', kind: 'fixed', defaultAmount: 47000, sortOrder: 40 },
  { id: 'fx-internet', name: '인터넷', kind: 'fixed', defaultAmount: 29840, sortOrder: 50 },
  { id: 'fx-youtube', name: '유튜브', kind: 'fixed', defaultAmount: 14900, sortOrder: 60 },
  { id: 'fx-coupang-wow', name: '쿠팡 와우', kind: 'fixed', defaultAmount: 7890, sortOrder: 70 },
  // 변동성 고정지출 (매월 업데이트)
  { id: 'fx-groceries', name: '식료품비 (쿠팡/마트)', kind: 'fluctuating', defaultAmount: 69120, sortOrder: 110 },
  { id: 'fx-gas', name: '가스비', kind: 'fluctuating', defaultAmount: 17140, sortOrder: 120 },
  { id: 'fx-electric', name: '전기세', kind: 'fluctuating', defaultAmount: 0, sortOrder: 130 },
  { id: 'fx-transit', name: '교통비 (충전)', kind: 'fluctuating', defaultAmount: 0, sortOrder: 140 },
];

export interface ResolvedMonthlyFixed {
  amount: number;
  confirmed: boolean;
  source: 'current' | 'inherited' | 'default';
  inheritedFromMonth?: string;
}

/**
 * Resolve a fixed template's amount for `monthKey`:
 * 1) Current month saved entry if present
 * 2) Otherwise carry forward from the most recent earlier month (< monthKey)
 * 3) Otherwise fall back to template.defaultAmount
 */
export function resolveMonthlyFixedAmount(
  template: FixedExpenseTemplate,
  monthKey: string,
  fixedEntries: FixedEntriesByMonth
): ResolvedMonthlyFixed {
  const direct = fixedEntries[monthKey]?.[template.id];
  if (direct) {
    return {
      amount: direct.amount,
      confirmed: direct.confirmed,
      source: 'current',
    };
  }

  // Find latest earlier month that has a saved entry for this template
  const earlierMonths = Object.keys(fixedEntries)
    .filter((mk) => mk < monthKey && fixedEntries[mk]?.[template.id] !== undefined)
    .sort();

  if (earlierMonths.length > 0) {
    const latestMonth = earlierMonths[earlierMonths.length - 1];
    const inherited = fixedEntries[latestMonth][template.id];
    return {
      amount: inherited.amount,
      confirmed: false,
      source: 'inherited',
      inheritedFromMonth: latestMonth,
    };
  }

  return {
    amount: template.defaultAmount,
    confirmed: false,
    source: 'default',
  };
}

export function formatMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function formatMonthShortLabel(monthKey: string): string {
  const parts = monthKey.split('-');
  if (parts.length !== 2) return monthKey;
  return `${Number(parts[1])}월`;
}
