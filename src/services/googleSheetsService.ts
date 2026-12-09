import { ParsedSpreadsheetImport, SeedFixedEntryInput } from '../data/spreadsheet2612Seed';
import {
  EXPENSE_CATEGORY_LABELS,
  ExpenseCategory,
  FixedExpenseTemplate,
  VariableExpense,
} from '../types/expense';

export class SheetsAuthError extends Error {
  constructor(message = 'Google Sheets 인증이 만료되었습니다. 다시 연결해 주세요.') {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

export interface LinkedSpreadsheetConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetNames: string[];
  selectedSheetName: string;
  autoPromptOnSave: boolean;
}

export interface SheetWritePlan {
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
  title: string;
  description: string;
  valueRanges: { range: string; values: (string | number)[][] }[];
  previewLines: string[];
}

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export function extractSpreadsheetId(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch?.[1]) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

export function colIndexToLetter(index: number): string {
  let n = index + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function escapeSheetTitle(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'`;
}

function parseCellAmount(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = String(raw).replace(/[₩,\s]/g, '');
  if (!/^-?[0-9]+$/.test(cleaned)) return 0;
  return Math.max(0, Math.min(1000000000, Number(cleaned)));
}

function mapCategoryLabelToKey(label: string): ExpenseCategory {
  if (label.includes('외식') || label.includes('식비')) return 'food';
  if (label.includes('문화') || label.includes('여가')) return 'leisure';
  if (label.includes('생활')) return 'living';
  if (label.includes('카페')) return 'cafe';
  if (label.includes('교통')) return 'transport';
  if (label.includes('쇼핑')) return 'shopping';
  return 'etc';
}

export function findBestSheetForMonth(sheetNames: string[], monthKey: string): string {
  if (sheetNames.length === 0) return '';
  const [yearStr, monthStr] = monthKey.split('-');
  const yy = yearStr ? yearStr.slice(-2) : '';
  const mm = monthStr || '';
  const mNum = Number(mm);

  const candidates = [
    `${yy}.${mm}`,
    `${yearStr}.${mm}`,
    `${yy}-${mm}`,
    monthKey,
    `${mNum}월`,
  ];

  for (const token of candidates) {
    const found = sheetNames.find((name) => name.includes(token));
    if (found) return found;
  }
  return sheetNames[0];
}

async function sheetsFetch(url: string, accessToken: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const apiMsg = data?.error?.message || `Google Sheets 요청 실패 (${res.status})`;
    if (res.status === 403) {
      throw new Error('이 스프레드시트에 대한 접근 권한이 없습니다. 본인 소유/편집 권한이 있는 시트인지 확인해 주세요.');
    }
    if (res.status === 404) {
      throw new Error('스프레드시트를 찾을 수 없습니다. URL 또는 시트 ID를 다시 확인해 주세요.');
    }
    throw new Error(apiMsg);
  }
  return data;
}

export async function fetchSpreadsheetMeta(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; sheetNames: string[] }> {
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties.title`;
  const data = await sheetsFetch(url, accessToken);
  const title = String(data?.properties?.title || 'Google Spreadsheet');
  const sheetNames: string[] = Array.isArray(data?.sheets)
    ? data.sheets
        .map((s: { properties?: { title?: string } }) => s?.properties?.title)
        .filter((t: unknown): t is string => typeof t === 'string' && t.length > 0)
    : [];
  return { title, sheetNames };
}

async function fetchSheetGrid(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string
): Promise<string[][]> {
  const range = `${escapeSheetTitle(sheetName)}!A1:AJ35`;
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE`;
  const data = await sheetsFetch(url, accessToken);
  return Array.isArray(data?.values) ? (data.values as string[][]) : [];
}

interface AnalyzedSheetLayout {
  dayHeaderRowIdx: number;
  dayStartCol: number;
  dayToCol: Map<number, number>;
  variableRows: Partial<Record<ExpenseCategory, { memoRowIdx: number; amountRowIdx: number; label: string }>>;
  fixedSingleCells: Record<string, { labelRowIdx: number; amountRowIdx: number; colIdx: number; label: string }>;
  groceriesRow: { memoRowIdx: number; amountRowIdx: number; currentSum: number } | null;
}

function analyzeSheetLayout(rows: string[][]): AnalyzedSheetLayout | null {
  let dayHeaderRowIdx = -1;
  let dayStartCol = 4;
  const dayToCol = new Map<number, number>();

  for (let r = 0; r < Math.min(8, rows.length); r++) {
    const row = rows[r] || [];
    const idx1 = row.findIndex((c) => String(c || '').trim() === '1');
    if (
      idx1 >= 2 &&
      String(row[idx1 + 1] || '').trim() === '2' &&
      String(row[idx1 + 2] || '').trim() === '3'
    ) {
      dayHeaderRowIdx = r;
      dayStartCol = idx1;
      for (let c = idx1; c < row.length; c++) {
        const d = Number(String(row[c] || '').trim());
        if (d >= 1 && d <= 31) {
          dayToCol.set(d, c);
        }
      }
      break;
    }
  }
  if (dayHeaderRowIdx === -1) return null;

  const variableRows: AnalyzedSheetLayout['variableRows'] = {};
  const fixedSingleCells: AnalyzedSheetLayout['fixedSingleCells'] = {};
  let groceriesRow: AnalyzedSheetLayout['groceriesRow'] = null;

  let section: 'none' | 'variable' | 'fixed' = 'none';

  for (let r = dayHeaderRowIdx + 1; r < rows.length; r++) {
    const row = rows[r] || [];
    const col1 = String(row[1] || '').trim();
    const col3 = String(row[3] || '').trim();

    if (col1.includes('변동 지출')) section = 'variable';
    else if (col1.includes('고정지출') || col1.includes('고정 지출')) section = 'fixed';
    else if (
      col1.includes('변동비 지출') ||
      col1.includes('고정비 지출') ||
      col1.includes('전체 지출')
    ) {
      break;
    }

    if (!col3 || col3.startsWith('₩') || /^[0-9,]+$/.test(col3)) continue;
    const amountRow = rows[r + 1] || [];

    if (section === 'variable') {
      const cat = mapCategoryLabelToKey(col3);
      variableRows[cat] = { memoRowIdx: r, amountRowIdx: r + 1, label: col3 };
      r += 1;
    } else if (section === 'fixed') {
      if (col3.includes('식료품')) {
        let sum = 0;
        for (let c = dayStartCol; c < amountRow.length; c++) {
          sum += parseCellAmount(amountRow[c]);
        }
        groceriesRow = { memoRowIdx: r, amountRowIdx: r + 1, currentSum: sum };
      } else if (col3.includes('교통')) {
        fixedSingleCells['fx-transit'] = {
          labelRowIdx: r,
          amountRowIdx: r + 1,
          colIdx: dayStartCol,
          label: '교통비',
        };
      } else if (col3.includes('경조사')) {
        fixedSingleCells['fx-ceremony'] = {
          labelRowIdx: r,
          amountRowIdx: r + 1,
          colIdx: dayStartCol,
          label: '경조사 / 모임',
        };
      } else if (col3.includes('이자')) {
        fixedSingleCells['fx-jeonse-interest'] = {
          labelRowIdx: r,
          amountRowIdx: r + 1,
          colIdx: dayStartCol,
          label: '전세 이자',
        };
      } else {
        for (let c = dayStartCol; c < row.length; c++) {
          const itemLabel = String(row[c] || '').trim();
          if (!itemLabel) continue;
          let tid: string | null = null;
          if (itemLabel.includes('보험')) tid = 'fx-insurance';
          else if (itemLabel.includes('가스')) tid = 'fx-gas';
          else if (itemLabel.includes('전기')) tid = 'fx-electric';
          else if (itemLabel.includes('유튜브')) tid = 'fx-youtube';
          else if (itemLabel.includes('쿠팡')) tid = 'fx-coupang-wow';
          else if (itemLabel.includes('인터넷')) tid = 'fx-internet';
          else if (itemLabel.includes('핸드폰')) tid = 'fx-phone';

          if (tid) {
            fixedSingleCells[tid] = {
              labelRowIdx: r,
              amountRowIdx: r + 1,
              colIdx: c,
              label: itemLabel,
            };
          }
        }
      }
      r += 1;
    }
  }

  return { dayHeaderRowIdx, dayStartCol, dayToCol, variableRows, fixedSingleCells, groceriesRow };
}

/**
 * Reads the live Google Sheet tab and converts it into app VariableExpenses & MonthlyFixedEntries.
 * Non-destructive (read-only).
 */
export async function readMonthlyExpensesFromSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  monthKey: string
): Promise<ParsedSpreadsheetImport> {
  const rows = await fetchSheetGrid(accessToken, spreadsheetId, sheetName);
  const layout = analyzeSheetLayout(rows);
  if (!layout) {
    throw new Error(`'${sheetName}' 시트에서 가계부 날짜 행(1~30일)을 찾지 못했습니다.`);
  }

  const variableExpenses: VariableExpense[] = [];
  const fixedEntries: SeedFixedEntryInput[] = [];
  const nowIso = new Date().toISOString();

  // Variable expenses
  for (const [catKey, info] of Object.entries(layout.variableRows)) {
    if (!info) continue;
    const category = catKey as ExpenseCategory;
    const memoRow = rows[info.memoRowIdx] || [];
    const amountRow = rows[info.amountRowIdx] || [];

    for (const [dayVal, colIdx] of layout.dayToCol.entries()) {
      const amt = parseCellAmount(amountRow[colIdx]);
      if (amt <= 0) continue;
      const memo = String(memoRow[colIdx] || info.label).trim().slice(0, 80);
      const dateKey = `${monthKey}-${String(dayVal).padStart(2, '0')}`;
      variableExpenses.push({
        id: `exp-gs-${monthKey.replace('-', '')}-${String(dayVal).padStart(2, '0')}-${category}`,
        dateKey,
        monthKey,
        category,
        amount: amt,
        memo,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  // Fixed single-cell entries
  for (const [templateId, cell] of Object.entries(layout.fixedSingleCells)) {
    const amountRow = rows[cell.amountRowIdx] || [];
    const amt = parseCellAmount(amountRow[cell.colIdx]);
    fixedEntries.push({
      monthKey,
      templateId,
      amount: amt,
      confirmed: amt > 0,
    });
  }

  // Groceries total
  if (layout.groceriesRow) {
    fixedEntries.push({
      monthKey,
      templateId: 'fx-groceries',
      amount: layout.groceriesRow.currentSum,
      confirmed: false,
    });
  }

  return { monthKey, variableExpenses, fixedEntries };
}

/**
 * Plans a batchUpdate to sync a month's variable & fixed expenses into the linked Google Sheet.
 * Does NOT execute the write — caller MUST show a confirmation modal first!
 */
export async function planMonthSyncToSheet(params: {
  accessToken: string;
  spreadsheetId: string;
  spreadsheetTitle: string;
  sheetName: string;
  monthKey: string;
  todayKey: string;
  variableExpenses: VariableExpense[];
  fixedRows: { template: FixedExpenseTemplate; amount: number }[];
  scope: 'all' | 'variable' | 'fixed';
  focusDateKey?: string;
  focusCategory?: ExpenseCategory;
}): Promise<SheetWritePlan> {
  const {
    accessToken,
    spreadsheetId,
    spreadsheetTitle,
    sheetName,
    monthKey,
    todayKey,
    variableExpenses,
    fixedRows,
    scope,
    focusDateKey,
    focusCategory,
  } = params;

  const rows = await fetchSheetGrid(accessToken, spreadsheetId, sheetName);
  const layout = analyzeSheetLayout(rows);
  if (!layout) {
    throw new Error(`'${sheetName}' 시트에서 가계부 양식을 찾지 못했습니다.`);
  }

  const escapedTab = escapeSheetTitle(sheetName);
  const valueRanges: { range: string; values: (string | number)[][] }[] = [];
  const previewLines: string[] = [];

  // 1. Variable expenses cells
  if (scope === 'all' || scope === 'variable') {
    // Group app variable expenses by (category, day)
    const grouped = new Map<string, { category: ExpenseCategory; day: number; memos: string[]; total: number }>();

    for (const exp of variableExpenses) {
      if (exp.monthKey !== monthKey) continue;
      if (focusDateKey && exp.dateKey !== focusDateKey) continue;
      if (focusCategory && exp.category !== focusCategory) continue;

      const day = Number(exp.dateKey.slice(8, 10));
      if (!day || !layout.dayToCol.has(day)) continue;

      // Map legacy/etc categories cleanly if row doesn't exist
      const targetCat: ExpenseCategory = layout.variableRows[exp.category]
        ? exp.category
        : layout.variableRows.food
          ? 'food'
          : exp.category;

      const key = `${targetCat}__${day}`;
      const cur = grouped.get(key) || { category: targetCat, day, memos: [], total: 0 };
      const labelMemo = exp.memo.trim() || EXPENSE_CATEGORY_LABELS[exp.category];
      if (!cur.memos.includes(labelMemo)) cur.memos.push(labelMemo);
      cur.total += exp.amount;
      grouped.set(key, cur);
    }

    // If focusing a single deleted day/category that now has 0 items, clear that cell
    if (focusDateKey && focusCategory) {
      const day = Number(focusDateKey.slice(8, 10));
      const key = `${focusCategory}__${day}`;
      if (!grouped.has(key) && layout.variableRows[focusCategory] && layout.dayToCol.has(day)) {
        const info = layout.variableRows[focusCategory]!;
        const colIdx = layout.dayToCol.get(day)!;
        const colLetter = colIndexToLetter(colIdx);
        const curAmt = parseCellAmount((rows[info.amountRowIdx] || [])[colIdx]);
        const curMemo = String((rows[info.memoRowIdx] || [])[colIdx] || '').trim();
        if (curAmt > 0 || curMemo) {
          valueRanges.push({
            range: `${escapedTab}!${colLetter}${info.memoRowIdx + 1}:${colLetter}${info.amountRowIdx + 1}`,
            values: [[''], ['']],
          });
          previewLines.push(
            `${Number(monthKey.slice(5))}/${day} ${info.label}: 셀 비우기 (${colLetter}${info.memoRowIdx + 1}:${colLetter}${info.amountRowIdx + 1})`
          );
        }
      }
    }

    for (const entry of grouped.values()) {
      const info = layout.variableRows[entry.category];
      const colIdx = layout.dayToCol.get(entry.day);
      if (!info || colIdx === undefined) continue;

      const colLetter = colIndexToLetter(colIdx);
      const nextMemo = entry.memos.join(' / ');
      const curMemo = String((rows[info.memoRowIdx] || [])[colIdx] || '').trim();
      const curAmt = parseCellAmount((rows[info.amountRowIdx] || [])[colIdx]);

      if (curMemo !== nextMemo || curAmt !== entry.total) {
        valueRanges.push({
          range: `${escapedTab}!${colLetter}${info.memoRowIdx + 1}:${colLetter}${info.amountRowIdx + 1}`,
          values: [[nextMemo], [entry.total]],
        });
        previewLines.push(
          `${Number(monthKey.slice(5))}/${entry.day} ${info.label}: ${nextMemo} ₩${entry.total.toLocaleString('ko-KR')} (${colLetter}${info.amountRowIdx + 1})`
        );
      }
    }
  }

  // 2. Fixed expenses cells
  if (scope === 'all' || scope === 'fixed') {
    for (const row of fixedRows) {
      const tid = row.template.id;
      const singleCell = layout.fixedSingleCells[tid];

      if (singleCell) {
        const curAmt = parseCellAmount((rows[singleCell.amountRowIdx] || [])[singleCell.colIdx]);
        if (curAmt !== row.amount) {
          const colLetter = colIndexToLetter(singleCell.colIdx);
          valueRanges.push({
            range: `${escapedTab}!${colLetter}${singleCell.amountRowIdx + 1}`,
            values: [[row.amount]],
          });
          previewLines.push(
            `고정비 · ${row.template.name}: ₩${curAmt.toLocaleString('ko-KR')} → ₩${row.amount.toLocaleString('ko-KR')} (${colLetter}${singleCell.amountRowIdx + 1})`
          );
        }
      } else if (tid === 'fx-groceries' && layout.groceriesRow) {
        const diff = row.amount - layout.groceriesRow.currentSum;
        if (diff > 0) {
          // Append delta into today's day column (or first free column in this month) so existing 쿠팡/마트 entries remain intact
          const todayDay = todayKey.startsWith(monthKey) ? Number(todayKey.slice(8, 10)) : 1;
          const amountRow = rows[layout.groceriesRow.amountRowIdx] || [];
          let targetDay = todayDay;
          let targetCol = layout.dayToCol.get(targetDay);

          if (targetCol !== undefined && parseCellAmount(amountRow[targetCol]) > 0) {
            // Find next empty day column so we never overwrite an existing receipt
            for (const [d, c] of layout.dayToCol.entries()) {
              if (d >= todayDay && parseCellAmount(amountRow[c]) === 0) {
                targetDay = d;
                targetCol = c;
                break;
              }
            }
          }

          if (targetCol !== undefined) {
            const colLetter = colIndexToLetter(targetCol);
            const existingAmt = parseCellAmount(amountRow[targetCol]);
            const nextVal = existingAmt + diff;
            valueRanges.push({
              range: `${escapedTab}!${colLetter}${layout.groceriesRow.memoRowIdx + 1}:${colLetter}${layout.groceriesRow.amountRowIdx + 1}`,
              values: [['식료품'], [nextVal]],
            });
            previewLines.push(
              `고정비 · 식료품비 +₩${diff.toLocaleString('ko-KR')} 추가 반영 (${Number(monthKey.slice(5))}/${targetDay}, ${colLetter}${layout.groceriesRow.amountRowIdx + 1})`
            );
          }
        }
      }
    }
  }

  return {
    spreadsheetId,
    spreadsheetTitle,
    sheetName,
    title: `'${sheetName}' 시트에 반영할까요?`,
    description:
      valueRanges.length > 0
        ? `Google Sheets '${spreadsheetTitle}'의 '${sheetName}' 탭에서 아래 ${previewLines.length}개 항목을 업데이트합니다. 합계 수식 셀은 건드리지 않습니다.`
        : `'${sheetName}' 시트와 현재 앱 내용이 이미 일치합니다.`,
    valueRanges,
    previewLines,
  };
}

/**
 * Executes a confirmed SheetWritePlan via Sheets values:batchUpdate.
 * MUST ONLY be called after explicit user confirmation in SheetsSyncModal.
 */
export async function executeSheetBatchUpdate(
  accessToken: string,
  plan: SheetWritePlan
): Promise<number> {
  if (plan.valueRanges.length === 0) return 0;
  const url = `${SHEETS_API_BASE}/${encodeURIComponent(
    plan.spreadsheetId
  )}/values:batchUpdate`;
  await sheetsFetch(url, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      valueInputOption: 'USER_ENTERED',
      data: plan.valueRanges,
    }),
  });
  return plan.previewLines.length;
}
