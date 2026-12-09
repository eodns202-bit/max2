import {
  ExpenseCategory,
  FixedEntriesByMonth,
  FixedExpenseTemplate,
  VariableExpense,
} from '../types/expense';

export const MONTHLY_BUDGETS = {
  variable: 1000000,
  fixed: 1000000,
  total: 2000000,
} as const;

export const SPREADSHEET_2612_MONTH = '2026-12';

/**
 * Legacy placeholder template IDs from before the user provided their real CSV.
 * Used only during 1-tap cloud sync to avoid showing duplicate empty placeholders.
 */
export const LEGACY_PLACEHOLDER_TEMPLATE_IDS = [
  'fx-interest',
  'fx-telecom',
  'fx-subscription',
  'fx-utility',
  'fx-commute',
];

/**
 * Exact 11 fixed expense items from 2026_-__26.12_6022c13a.csv (12월 기준)
 * - 월초 고정 (fixed): 631,610원
 * - 변동성 고정지출 (fluctuating): 86,260원 (전기세·교통비 미입력, 식료품비 월중 누적)
 * - 고정비 합계: 717,870원
 */
export const SPREADSHEET_2612_FIXED_TEMPLATES: FixedExpenseTemplate[] = [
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

export interface SeedFixedEntryInput {
  monthKey: string;
  templateId: string;
  amount: number;
  confirmed: boolean;
}

export const SPREADSHEET_2612_FIXED_ENTRIES: SeedFixedEntryInput[] = [
  { monthKey: '2026-12', templateId: 'fx-jeonse-interest', amount: 264980, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-ceremony', amount: 180000, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-insurance', amount: 87000, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-phone', amount: 47000, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-internet', amount: 29840, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-youtube', amount: 14900, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-coupang-wow', amount: 7890, confirmed: true },
  // 식료품비: 12/1 쿠팡 20,000 + 12/3 쿠팡 20,000 + 12/4 마트 10,120 + 12/8 쿠팡 19,000 = 69,120 (월중 진행형)
  { monthKey: '2026-12', templateId: 'fx-groceries', amount: 69120, confirmed: false },
  { monthKey: '2026-12', templateId: 'fx-gas', amount: 17140, confirmed: true },
  { monthKey: '2026-12', templateId: 'fx-electric', amount: 0, confirmed: false },
  { monthKey: '2026-12', templateId: 'fx-transit', amount: 0, confirmed: false },
];

export const SPREADSHEET_2612_VARIABLE_EXPENSES: VariableExpense[] = [
  {
    id: 'exp-2612-09',
    dateKey: '2026-12-09',
    monthKey: '2026-12',
    category: 'food',
    amount: 4000,
    memo: '커피',
    createdAt: '2026-12-09T09:00:00.000Z',
    updatedAt: '2026-12-09T09:00:00.000Z',
  },
  {
    id: 'exp-2612-08',
    dateKey: '2026-12-08',
    monthKey: '2026-12',
    category: 'food',
    amount: 3300,
    memo: '커피',
    createdAt: '2026-12-08T09:00:00.000Z',
    updatedAt: '2026-12-08T09:00:00.000Z',
  },
  {
    id: 'exp-2612-07',
    dateKey: '2026-12-07',
    monthKey: '2026-12',
    category: 'food',
    amount: 6000,
    memo: '커피',
    createdAt: '2026-12-07T09:00:00.000Z',
    updatedAt: '2026-12-07T09:00:00.000Z',
  },
  {
    id: 'exp-2612-06b',
    dateKey: '2026-12-06',
    monthKey: '2026-12',
    category: 'leisure',
    amount: 50000,
    memo: '후리스',
    createdAt: '2026-12-06T12:00:00.000Z',
    updatedAt: '2026-12-06T12:00:00.000Z',
  },
  {
    id: 'exp-2612-06a',
    dateKey: '2026-12-06',
    monthKey: '2026-12',
    category: 'food',
    amount: 5800,
    memo: '커피',
    createdAt: '2026-12-06T09:00:00.000Z',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
  {
    id: 'exp-2612-04',
    dateKey: '2026-12-04',
    monthKey: '2026-12',
    category: 'food',
    amount: 16100,
    memo: '커피',
    createdAt: '2026-12-04T09:00:00.000Z',
    updatedAt: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'exp-2612-03',
    dateKey: '2026-12-03',
    monthKey: '2026-12',
    category: 'leisure',
    amount: 59000,
    memo: '소개팅',
    createdAt: '2026-12-03T18:00:00.000Z',
    updatedAt: '2026-12-03T18:00:00.000Z',
  },
  {
    id: 'exp-2612-02',
    dateKey: '2026-12-02',
    monthKey: '2026-12',
    category: 'food',
    amount: 4000,
    memo: '커피',
    createdAt: '2026-12-02T09:00:00.000Z',
    updatedAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 'exp-2612-01',
    dateKey: '2026-12-01',
    monthKey: '2026-12',
    category: 'leisure',
    amount: 130000,
    memo: '코트',
    createdAt: '2026-12-01T15:00:00.000Z',
    updatedAt: '2026-12-01T15:00:00.000Z',
  },
];

export function buildSeedFixedEntriesByMonth(): FixedEntriesByMonth {
  const byMonth: FixedEntriesByMonth = {};
  const nowIso = '2026-12-09T00:00:00.000Z';
  for (const e of SPREADSHEET_2612_FIXED_ENTRIES) {
    if (!byMonth[e.monthKey]) byMonth[e.monthKey] = {};
    byMonth[e.monthKey][e.templateId] = {
      id: `${e.monthKey}__${e.templateId}`,
      monthKey: e.monthKey,
      templateId: e.templateId,
      amount: e.amount,
      confirmed: e.confirmed,
      updatedAt: nowIso,
    };
  }
  return byMonth;
}

/** Simple RFC-4180 CSV line parser supporting quoted commas */
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

function parseCellAmount(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[₩,\s]/g, '');
  if (!/^-?[0-9]+$/.test(cleaned)) return 0;
  return Math.max(0, Math.min(1000000000, Number(cleaned)));
}

function mapVariableCategoryLabel(label: string): ExpenseCategory {
  if (label.includes('외식') || label.includes('식비')) return 'food';
  if (label.includes('문화') || label.includes('여가')) return 'leisure';
  if (label.includes('생활')) return 'living';
  if (label.includes('카페')) return 'cafe';
  if (label.includes('교통')) return 'transport';
  if (label.includes('쇼핑')) return 'shopping';
  return 'etc';
}

export interface ParsedSpreadsheetImport {
  monthKey: string;
  variableExpenses: VariableExpense[];
  fixedEntries: SeedFixedEntryInput[];
}

/**
 * Parses the user's horizontal monthly ledger CSV format (e.g., 2026_-__26.12.csv).
 */
export function parseUserSpreadsheetCsv(
  csvText: string,
  fallbackYear: number,
  fallbackMonth: number
): ParsedSpreadsheetImport | null {
  const rows = parseCsvRows(csvText);
  if (rows.length < 4) return null;

  // Detect month number (e.g. "12월")
  let monthNum = fallbackMonth;
  for (let r = 0; r < Math.min(5, rows.length); r++) {
    for (const c of rows[r]) {
      const m = c.match(/^([0-9]{1,2})월$/);
      if (m) {
        const parsed = Number(m[1]);
        if (parsed >= 1 && parsed <= 12) monthNum = parsed;
      }
    }
  }
  const monthKey = `${fallbackYear}-${String(monthNum).padStart(2, '0')}`;

  // Locate day header row (contains 1, 2, 3...)
  let dayHeaderIdx = -1;
  let dayStartCol = 4;
  for (let r = 0; r < Math.min(8, rows.length); r++) {
    const idx1 = rows[r].findIndex((c) => c === '1');
    if (idx1 >= 2 && rows[r][idx1 + 1] === '2' && rows[r][idx1 + 2] === '3') {
      dayHeaderIdx = r;
      dayStartCol = idx1;
      break;
    }
  }
  if (dayHeaderIdx === -1) return null;

  const variableExpenses: VariableExpense[] = [];
  const fixedEntries: SeedFixedEntryInput[] = [];
  let section: 'none' | 'variable' | 'fixed' = 'none';
  const nowIso = new Date().toISOString();

  for (let r = dayHeaderIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const col1 = row[1] || '';
    const col3 = row[3] || '';

    if (col1.includes('변동 지출')) section = 'variable';
    else if (col1.includes('고정지출') || col1.includes('고정 지출')) section = 'fixed';
    else if (col1.includes('변동비 지출') || col1.includes('고정비 지출') || col1.includes('전체 지출')) {
      break;
    }

    if (!col3 || col3.startsWith('₩') || /^[0-9,]+$/.test(col3)) continue;
    const amountRow = rows[r + 1] || [];

    if (section === 'variable') {
      const category = mapVariableCategoryLabel(col3);
      for (let c = dayStartCol; c < Math.max(row.length, amountRow.length); c++) {
        const dayVal = Number(rows[dayHeaderIdx][c]);
        if (!dayVal || dayVal < 1 || dayVal > 31) continue;
        const amt = parseCellAmount(amountRow[c]);
        if (amt <= 0) continue;
        const memo = (row[c] || col3).slice(0, 80);
        const dateKey = `${monthKey}-${String(dayVal).padStart(2, '0')}`;
        variableExpenses.push({
          id: `exp-csv-${monthKey.replace('-', '')}-${String(dayVal).padStart(2, '0')}-${category}-${c}`,
          dateKey,
          monthKey,
          category,
          amount: amt,
          memo,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
      r += 1;
    } else if (section === 'fixed') {
      // Group row: map known fixed items by label
      if (col3.includes('식료품')) {
        const total = parseCellAmount(amountRow[3]);
        fixedEntries.push({
          monthKey,
          templateId: 'fx-groceries',
          amount: total,
          confirmed: total > 0 && monthKey < '2026-12',
        });
      } else if (col3.includes('교통')) {
        const total = parseCellAmount(amountRow[3]);
        fixedEntries.push({
          monthKey,
          templateId: 'fx-transit',
          amount: total,
          confirmed: total > 0,
        });
      } else if (col3.includes('경조사')) {
        const total = parseCellAmount(amountRow[3]);
        fixedEntries.push({
          monthKey,
          templateId: 'fx-ceremony',
          amount: total,
          confirmed: total > 0,
        });
      } else if (col3.includes('이자')) {
        const total = parseCellAmount(amountRow[3]);
        fixedEntries.push({
          monthKey,
          templateId: 'fx-jeonse-interest',
          amount: total,
          confirmed: total > 0,
        });
      } else {
        // Sub-item columns (주거비/보험, 통신/OTT)
        for (let c = dayStartCol; c < row.length; c++) {
          const itemLabel = row[c] || '';
          if (!itemLabel) continue;
          const amt = parseCellAmount(amountRow[c]);
          let templateId: string | null = null;
          if (itemLabel.includes('보험')) templateId = 'fx-insurance';
          else if (itemLabel.includes('가스')) templateId = 'fx-gas';
          else if (itemLabel.includes('전기')) templateId = 'fx-electric';
          else if (itemLabel.includes('유튜브')) templateId = 'fx-youtube';
          else if (itemLabel.includes('쿠팡')) templateId = 'fx-coupang-wow';
          else if (itemLabel.includes('인터넷')) templateId = 'fx-internet';
          else if (itemLabel.includes('핸드폰')) templateId = 'fx-phone';

          if (templateId) {
            fixedEntries.push({
              monthKey,
              templateId,
              amount: amt,
              confirmed: amt > 0,
            });
          }
        }
      }
      r += 1;
    }
  }

  return { monthKey, variableExpenses, fixedEntries };
}
