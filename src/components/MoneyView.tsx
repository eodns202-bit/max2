import React, { useEffect, useMemo, useState } from 'react';
import { MONTHLY_BUDGETS, ParsedSpreadsheetImport } from '../data/spreadsheet2612Seed';
import {
  executeSheetBatchUpdate,
  extractSpreadsheetId,
  fetchSpreadsheetMeta,
  findBestSheetForMonth,
  LinkedSpreadsheetConfig,
  planMonthSyncToSheet,
  readMonthlyExpensesFromSheet,
  SheetsAuthError,
  SheetWritePlan,
} from '../services/googleSheetsService';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  ExpenseCategory,
  FIXED_KIND_LABELS,
  FixedEntriesByMonth,
  FixedExpenseKind,
  FixedExpenseTemplate,
  formatMonthKey,
  formatMonthShortLabel,
  resolveMonthlyFixedAmount,
  VariableExpense,
} from '../types/expense';
import { parseDateKey } from '../utils/dateUtils';
import {
  PixelArrowLeft,
  PixelArrowRight,
  PixelCheck,
  PixelClose,
  PixelMoneyBag,
  PixelPencil,
  PixelPlusBox,
  PixelSheet,
  PixelTrash,
} from './PixelIcons';
import { SheetsSyncModal } from './SheetsSyncModal';

const SHEETS_LINK_STORAGE_KEY = 'max1_google_sheets_link_v1';

function loadLinkedSheetConfig(): LinkedSpreadsheetConfig | null {
  try {
    const raw = window.localStorage.getItem(SHEETS_LINK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LinkedSpreadsheetConfig>;
    if (!parsed.spreadsheetId) return null;
    return {
      spreadsheetId: String(parsed.spreadsheetId),
      spreadsheetTitle: String(parsed.spreadsheetTitle || 'Google Spreadsheet'),
      sheetNames: Array.isArray(parsed.sheetNames) ? parsed.sheetNames.map(String) : [],
      selectedSheetName: String(parsed.selectedSheetName || ''),
      autoPromptOnSave: parsed.autoPromptOnSave !== false,
    };
  } catch {
    return null;
  }
}

interface MoneyViewProps {
  todayKey: string;
  variableExpenses: VariableExpense[];
  fixedTemplates: FixedExpenseTemplate[];
  fixedEntries: FixedEntriesByMonth;
  needs2612CloudSync: boolean;
  sheetsAccessToken: string | null;
  signingIn: boolean;
  onConnectGoogleSheets: () => Promise<string | null>;
  onClearSheetsToken: () => void;
  onSyncSpreadsheet2612: () => Promise<{ ok: boolean; message: string }>;
  onApplyLiveSheetImport: (
    parsed: ParsedSpreadsheetImport | null
  ) => Promise<{ ok: boolean; message: string; monthKey?: string }>;
  onAddVariableExpense: (input: {
    dateKey: string;
    category: ExpenseCategory;
    amount: number;
    memo: string;
  }) => void;
  onUpdateVariableExpense: (
    id: string,
    patch: { category: ExpenseCategory; amount: number; memo: string }
  ) => void;
  onDeleteVariableExpense: (id: string) => void;
  onAddFixedTemplate: (input: {
    name: string;
    kind: FixedExpenseKind;
    defaultAmount: number;
  }) => void;
  onUpdateFixedTemplate: (
    templateId: string,
    patch: { name: string; kind: FixedExpenseKind; defaultAmount: number }
  ) => void;
  onDeleteFixedTemplate: (templateId: string) => void;
  onSaveMonthlyFixedEntries: (
    monthKey: string,
    entries: { templateId: string; amount: number; confirmed: boolean }[]
  ) => Promise<void>;
}

type MoneySubTab = 'variable' | 'fixed';

interface FixedDraftRow {
  amountText: string;
  confirmed: boolean;
  dirty: boolean;
}

function formatWon(amount: number): string {
  const abs = Math.abs(Math.round(amount)).toLocaleString('ko-KR');
  return amount < 0 ? `-₩${abs}` : `₩${abs}`;
}

function parseWonInput(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return 0;
  return Math.min(1000000000, Number(digits));
}

function formatNumberWithCommas(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('ko-KR');
}

function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[1]}.${parts[2]}`;
}

export const MoneyView: React.FC<MoneyViewProps> = ({
  todayKey,
  variableExpenses,
  fixedTemplates,
  fixedEntries,
  needs2612CloudSync,
  sheetsAccessToken,
  signingIn,
  onConnectGoogleSheets,
  onClearSheetsToken,
  onSyncSpreadsheet2612,
  onApplyLiveSheetImport,
  onAddVariableExpense,
  onUpdateVariableExpense,
  onDeleteVariableExpense,
  onAddFixedTemplate,
  onUpdateFixedTemplate,
  onDeleteFixedTemplate,
  onSaveMonthlyFixedEntries,
}) => {
  const todayDate = parseDateKey(todayKey);
  const currentMonthKey = formatMonthKey(todayDate.getFullYear(), todayDate.getMonth());

  const [viewYear, setViewYear] = useState(todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDate.getMonth());
  const [subTab, setSubTab] = useState<MoneySubTab>('variable');

  const monthKey = formatMonthKey(viewYear, viewMonth);
  const isCurrentMonth = monthKey === currentMonthKey;

  // --- Google Sheets link & sync state ---
  const [linkedSheet, setLinkedSheet] = useState<LinkedSpreadsheetConfig | null>(() =>
    loadLinkedSheetConfig()
  );
  const [showSheetsPanel, setShowSheetsPanel] = useState<boolean>(() => !loadLinkedSheetConfig());
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [sheetsBusy, setSheetsBusy] = useState(false);
  const [pendingWritePlan, setPendingWritePlan] = useState<SheetWritePlan | null>(null);
  const [writingToSheet, setWritingToSheet] = useState(false);

  // Sync feedback banner
  const [syncing2612, setSyncing2612] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // --- Variable expense form state ---
  const [varDate, setVarDate] = useState(todayKey);
  const [varCategory, setVarCategory] = useState<ExpenseCategory>('food');
  const [varAmountText, setVarAmountText] = useState('');
  const [varMemo, setVarMemo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'all'>('all');

  // Inline editing for a variable expense row
  const [editingVarId, setEditingVarId] = useState<string | null>(null);
  const [editVarCategory, setEditVarCategory] = useState<ExpenseCategory>('food');
  const [editVarAmountText, setEditVarAmountText] = useState('');
  const [editVarMemo, setEditVarMemo] = useState('');

  // --- Fixed expense state ---
  const [fixedDrafts, setFixedDrafts] = useState<Record<string, FixedDraftRow>>({});
  const [savingFixed, setSavingFixed] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [editTemplatesMode, setEditTemplatesMode] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editTplName, setEditTplName] = useState('');
  const [editTplKind, setEditTplKind] = useState<FixedExpenseKind>('fixed');

  // Quick "+금액 누적" helper for fluctuating fixed items
  const [quickAddTargetId, setQuickAddTargetId] = useState<string | null>(null);
  const [quickAddAmountText, setQuickAddAmountText] = useState('');

  // Add new fixed template form
  const [showAddTemplate, setShowAddTemplate] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplKind, setNewTplKind] = useState<FixedExpenseKind>('fixed');
  const [newTplAmountText, setNewTplAmountText] = useState('');

  // Persist linked spreadsheet metadata (ID/title/tabs only — never any OAuth token)
  useEffect(() => {
    try {
      if (linkedSheet) {
        window.localStorage.setItem(SHEETS_LINK_STORAGE_KEY, JSON.stringify(linkedSheet));
      } else {
        window.localStorage.removeItem(SHEETS_LINK_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [linkedSheet]);

  // Auto-select matching tab when switching months
  useEffect(() => {
    if (!linkedSheet || linkedSheet.sheetNames.length === 0) return;
    const matched = findBestSheetForMonth(linkedSheet.sheetNames, monthKey);
    if (matched && matched !== linkedSheet.selectedSheetName) {
      setLinkedSheet((prev) => (prev ? { ...prev, selectedSheetName: matched } : prev));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthKey]);

  // Keep variable date aligned when switching months
  useEffect(() => {
    if (monthKey === currentMonthKey) {
      setVarDate(todayKey);
    } else {
      setVarDate(`${monthKey}-01`);
    }
    setCategoryFilter('all');
    setEditingVarId(null);
    setSavedNotice(null);
    setQuickAddTargetId(null);
  }, [monthKey, currentMonthKey, todayKey]);

  useEffect(() => {
    setFixedDrafts({});
  }, [monthKey]);

  const handleShiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleJumpCurrentMonth = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
  };

  // --- Monthly computed data ---
  const monthVariableExpenses = useMemo(() => {
    return variableExpenses.filter((e) => e.monthKey === monthKey);
  }, [variableExpenses, monthKey]);

  const filteredVariableExpenses = useMemo(() => {
    if (categoryFilter === 'all') return monthVariableExpenses;
    return monthVariableExpenses.filter((e) => e.category === categoryFilter);
  }, [monthVariableExpenses, categoryFilter]);

  const variableTotal = useMemo(() => {
    return monthVariableExpenses.reduce((sum, e) => sum + e.amount, 0);
  }, [monthVariableExpenses]);

  const categoryBreakdown = useMemo(() => {
    const map: Partial<Record<ExpenseCategory, number>> = {};
    for (const e of monthVariableExpenses) {
      map[e.category] = (map[e.category] || 0) + e.amount;
    }
    return (Object.keys(map) as ExpenseCategory[])
      .filter((cat) => (map[cat] || 0) > 0)
      .map((cat) => ({
        category: cat,
        amount: map[cat] || 0,
        ratio: variableTotal > 0 ? Math.round(((map[cat] || 0) / variableTotal) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [monthVariableExpenses, variableTotal]);

  const resolvedFixedRows = useMemo(() => {
    return fixedTemplates.map((tpl) => {
      const resolved = resolveMonthlyFixedAmount(tpl, monthKey, fixedEntries);
      const draft = fixedDrafts[tpl.id];
      const effectiveAmount = draft ? parseWonInput(draft.amountText) : resolved.amount;
      const effectiveConfirmed = draft ? draft.confirmed : resolved.confirmed;
      return {
        template: tpl,
        resolved,
        draft,
        effectiveAmount,
        effectiveConfirmed,
        amountDisplay: draft
          ? draft.amountText
          : resolved.amount > 0
            ? resolved.amount.toLocaleString('ko-KR')
            : '',
      };
    });
  }, [fixedTemplates, monthKey, fixedEntries, fixedDrafts]);

  const steadyFixedRows = useMemo(
    () => resolvedFixedRows.filter((r) => r.template.kind === 'fixed'),
    [resolvedFixedRows]
  );

  const fluctuatingFixedRows = useMemo(
    () => resolvedFixedRows.filter((r) => r.template.kind === 'fluctuating'),
    [resolvedFixedRows]
  );

  const steadyFixedTotal = useMemo(
    () => steadyFixedRows.reduce((sum, r) => sum + r.effectiveAmount, 0),
    [steadyFixedRows]
  );

  const fluctuatingFixedTotal = useMemo(
    () => fluctuatingFixedRows.reduce((sum, r) => sum + r.effectiveAmount, 0),
    [fluctuatingFixedRows]
  );

  const fixedTotal = steadyFixedTotal + fluctuatingFixedTotal;
  const grandTotal = fixedTotal + variableTotal;

  const fixedRemaining = MONTHLY_BUDGETS.fixed - fixedTotal;
  const variableRemaining = MONTHLY_BUDGETS.variable - variableTotal;
  const totalRemaining = MONTHLY_BUDGETS.total - grandTotal;
  const totalBudgetPct = Math.min(100, Math.round((grandTotal / MONTHLY_BUDGETS.total) * 100));

  const pendingFluctuatingCount = useMemo(
    () => fluctuatingFixedRows.filter((r) => !r.effectiveConfirmed).length,
    [fluctuatingFixedRows]
  );

  const unconfirmedAnyCount = useMemo(
    () => resolvedFixedRows.filter((r) => !r.effectiveConfirmed).length,
    [resolvedFixedRows]
  );

  const hasDirtyFixedDrafts = useMemo(
    () => Object.values(fixedDrafts).some((d) => d.dirty),
    [fixedDrafts]
  );

  // --- Google Sheets Handlers ---
  const handleSheetsError = (err: unknown) => {
    if (err instanceof SheetsAuthError) {
      onClearSheetsToken();
      setSyncNotice(err.message);
      setShowSheetsPanel(true);
    } else {
      setSyncNotice(err instanceof Error ? err.message : 'Google Sheets 작업에 실패했습니다.');
    }
  };

  const handleLinkSpreadsheet = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractSpreadsheetId(sheetUrlInput);
    if (!id) {
      setSyncNotice('올바른 Google 스프레드시트 URL 또는 시트 ID를 입력해 주세요.');
      return;
    }

    let token = sheetsAccessToken;
    if (!token) {
      token = await onConnectGoogleSheets();
      if (!token) return;
    }

    setSheetsBusy(true);
    setSyncNotice(null);
    try {
      const meta = await fetchSpreadsheetMeta(token, id);
      const selectedSheetName = findBestSheetForMonth(meta.sheetNames, monthKey);
      setLinkedSheet({
        spreadsheetId: id,
        spreadsheetTitle: meta.title,
        sheetNames: meta.sheetNames,
        selectedSheetName,
        autoPromptOnSave: true,
      });
      setSheetUrlInput('');
      setSyncNotice(`'${meta.title}' 스프레드시트가 연결되었습니다.`);
    } catch (err) {
      handleSheetsError(err);
    } finally {
      setSheetsBusy(false);
    }
  };

  const handlePullFromSheet = async () => {
    if (!linkedSheet || !linkedSheet.selectedSheetName) return;
    let token = sheetsAccessToken;
    if (!token) {
      token = await onConnectGoogleSheets();
      if (!token) return;
    }

    setSheetsBusy(true);
    setSyncNotice(null);
    try {
      const parsed = await readMonthlyExpensesFromSheet(
        token,
        linkedSheet.spreadsheetId,
        linkedSheet.selectedSheetName,
        monthKey
      );
      const res = await onApplyLiveSheetImport(parsed);
      setSyncNotice(res.message);
    } catch (err) {
      handleSheetsError(err);
    } finally {
      setSheetsBusy(false);
    }
  };

  const openPushConfirmation = async (options: {
    scope: 'all' | 'variable' | 'fixed';
    targetMonthKey?: string;
    overrideVariableExpenses?: VariableExpense[];
    overrideFixedRows?: { template: FixedExpenseTemplate; amount: number }[];
    focusDateKey?: string;
    focusCategory?: ExpenseCategory;
    silentIfNoChanges?: boolean;
  }) => {
    if (!linkedSheet || !linkedSheet.selectedSheetName) return;
    let token = sheetsAccessToken;
    if (!token) {
      if (options.silentIfNoChanges) return;
      token = await onConnectGoogleSheets();
      if (!token) return;
    }

    const targetMonth = options.targetMonthKey || monthKey;
    const targetTab =
      targetMonth === monthKey
        ? linkedSheet.selectedSheetName
        : findBestSheetForMonth(linkedSheet.sheetNames, targetMonth) || linkedSheet.selectedSheetName;

    setSheetsBusy(true);
    try {
      const plan = await planMonthSyncToSheet({
        accessToken: token,
        spreadsheetId: linkedSheet.spreadsheetId,
        spreadsheetTitle: linkedSheet.spreadsheetTitle,
        sheetName: targetTab,
        monthKey: targetMonth,
        todayKey,
        variableExpenses: options.overrideVariableExpenses || variableExpenses,
        fixedRows:
          options.overrideFixedRows ||
          resolvedFixedRows.map((r) => ({ template: r.template, amount: r.effectiveAmount })),
        scope: options.scope,
        focusDateKey: options.focusDateKey,
        focusCategory: options.focusCategory,
      });

      if (plan.valueRanges.length === 0) {
        if (!options.silentIfNoChanges) {
          setSyncNotice(`'${targetTab}' 시트와 현재 내역이 이미 일치합니다.`);
        }
        return;
      }

      setPendingWritePlan(plan);
    } catch (err) {
      handleSheetsError(err);
    } finally {
      setSheetsBusy(false);
    }
  };

  const handleConfirmSheetWrite = async () => {
    if (!pendingWritePlan) return;
    let token = sheetsAccessToken;
    if (!token) {
      token = await onConnectGoogleSheets();
      if (!token) return;
    }

    setWritingToSheet(true);
    try {
      const count = await executeSheetBatchUpdate(token, pendingWritePlan);
      setSyncNotice(`'${pendingWritePlan.sheetName}' 시트에 ${count}건 반영 완료했습니다.`);
      setPendingWritePlan(null);
    } catch (err) {
      setPendingWritePlan(null);
      handleSheetsError(err);
    } finally {
      setWritingToSheet(false);
    }
  };

  const handleSync2612Click = async () => {
    setSyncing2612(true);
    setSyncNotice(null);
    try {
      const res = await onSyncSpreadsheet2612();
      setSyncNotice(res.message);
      if (res.ok) {
        setViewYear(2026);
        setViewMonth(11);
      }
    } finally {
      setSyncing2612(false);
    }
  };

  // --- Handlers: Variable ---
  const handleAddVariable = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseWonInput(varAmountText);
    if (parsedAmount <= 0 || !varDate) return;

    const enteredMonth = varDate.slice(0, 7);
    const optimisticItem: VariableExpense = {
      id: `exp-opt-${Date.now()}`,
      dateKey: varDate,
      monthKey: enteredMonth,
      category: varCategory,
      amount: parsedAmount,
      memo: varMemo.trim().slice(0, 80),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onAddVariableExpense({
      dateKey: varDate,
      category: varCategory,
      amount: parsedAmount,
      memo: varMemo,
    });

    if (enteredMonth !== monthKey && /^[0-9]{4}-[0-9]{2}$/.test(enteredMonth)) {
      const [y, m] = enteredMonth.split('-').map(Number);
      setViewYear(y);
      setViewMonth(m - 1);
    }

    setVarAmountText('');
    setVarMemo('');

    if (linkedSheet?.autoPromptOnSave && sheetsAccessToken) {
      void openPushConfirmation({
        scope: 'variable',
        targetMonthKey: enteredMonth,
        overrideVariableExpenses: [optimisticItem, ...variableExpenses],
        focusDateKey: varDate,
        focusCategory: varCategory,
        silentIfNoChanges: true,
      });
    }
  };

  const startEditVariable = (exp: VariableExpense) => {
    setEditingVarId(exp.id);
    setEditVarCategory(exp.category);
    setEditVarAmountText(exp.amount.toLocaleString('ko-KR'));
    setEditVarMemo(exp.memo);
  };

  const commitEditVariable = (exp: VariableExpense) => {
    const parsed = parseWonInput(editVarAmountText);
    if (parsed <= 0) return;

    const updatedList = variableExpenses.map((item) =>
      item.id === exp.id
        ? { ...item, category: editVarCategory, amount: parsed, memo: editVarMemo.trim().slice(0, 80) }
        : item
    );

    onUpdateVariableExpense(exp.id, {
      category: editVarCategory,
      amount: parsed,
      memo: editVarMemo,
    });
    setEditingVarId(null);

    if (linkedSheet?.autoPromptOnSave && sheetsAccessToken) {
      void openPushConfirmation({
        scope: 'variable',
        targetMonthKey: exp.monthKey,
        overrideVariableExpenses: updatedList,
        focusDateKey: exp.dateKey,
        focusCategory: editVarCategory,
        silentIfNoChanges: true,
      });
    }
  };

  const handleDeleteVariable = (exp: VariableExpense) => {
    const remaining = variableExpenses.filter((item) => item.id !== exp.id);
    onDeleteVariableExpense(exp.id);

    if (linkedSheet?.autoPromptOnSave && sheetsAccessToken) {
      void openPushConfirmation({
        scope: 'variable',
        targetMonthKey: exp.monthKey,
        overrideVariableExpenses: remaining,
        focusDateKey: exp.dateKey,
        focusCategory: exp.category,
        silentIfNoChanges: true,
      });
    }
  };

  // --- Handlers: Fixed ---
  const handleFixedAmountChange = (templateId: string, rawInput: string, kind: FixedExpenseKind) => {
    const formatted = formatNumberWithCommas(rawInput);
    const existingRow = resolvedFixedRows.find((r) => r.template.id === templateId);
    const nextConfirmed =
      kind === 'fluctuating' ? true : (existingRow?.effectiveConfirmed ?? false);

    setFixedDrafts((prev) => ({
      ...prev,
      [templateId]: {
        amountText: formatted,
        confirmed: nextConfirmed,
        dirty: true,
      },
    }));
    setSavedNotice(null);
  };

  const handleQuickAddToFixed = (row: (typeof resolvedFixedRows)[number]) => {
    const delta = parseWonInput(quickAddAmountText);
    if (delta <= 0) return;
    const nextTotal = Math.min(1000000000, row.effectiveAmount + delta);
    setFixedDrafts((prev) => ({
      ...prev,
      [row.template.id]: {
        amountText: nextTotal.toLocaleString('ko-KR'),
        confirmed: row.effectiveConfirmed,
        dirty: true,
      },
    }));
    setQuickAddAmountText('');
    setQuickAddTargetId(null);
    setSavedNotice(null);
  };

  const handleToggleFixedConfirm = (templateId: string) => {
    const existingRow = resolvedFixedRows.find((r) => r.template.id === templateId);
    if (!existingRow) return;
    const nextConfirmed = !existingRow.effectiveConfirmed;
    setFixedDrafts((prev) => ({
      ...prev,
      [templateId]: {
        amountText: existingRow.amountDisplay,
        confirmed: nextConfirmed,
        dirty: true,
      },
    }));
    setSavedNotice(null);
  };

  const handleSaveFixedMonth = async (confirmAll: boolean) => {
    if (resolvedFixedRows.length === 0) return;
    setSavingFixed(true);
    const snapshotFixedRows = resolvedFixedRows.map((r) => ({
      template: r.template,
      amount: r.effectiveAmount,
    }));
    try {
      const payload = resolvedFixedRows
        .filter((r) => confirmAll || r.draft?.dirty || r.resolved.source !== 'current')
        .map((r) => ({
          templateId: r.template.id,
          amount: r.effectiveAmount,
          confirmed: confirmAll ? true : r.effectiveConfirmed,
        }));

      if (payload.length > 0) {
        await onSaveMonthlyFixedEntries(monthKey, payload);
      }
      setFixedDrafts({});
      setSavedNotice(
        confirmAll
          ? `${viewMonth + 1}월 고정비 ${payload.length}건 모두 확정 저장되었습니다.`
          : `${viewMonth + 1}월 고정비가 저장되었습니다.`
      );

      if (linkedSheet?.autoPromptOnSave && sheetsAccessToken) {
        await openPushConfirmation({
          scope: 'fixed',
          overrideFixedRows: snapshotFixedRows,
          silentIfNoChanges: true,
        });
      }
    } finally {
      setSavingFixed(false);
    }
  };

  const handleAddTemplateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTplName.trim();
    if (!trimmed) return;
    onAddFixedTemplate({
      name: trimmed,
      kind: newTplKind,
      defaultAmount: parseWonInput(newTplAmountText),
    });
    setNewTplName('');
    setNewTplAmountText('');
    setShowAddTemplate(false);
  };

  const startEditTemplate = (tpl: FixedExpenseTemplate) => {
    setEditingTemplateId(tpl.id);
    setEditTplName(tpl.name);
    setEditTplKind(tpl.kind);
  };

  const commitEditTemplate = (tpl: FixedExpenseTemplate) => {
    const trimmed = editTplName.trim();
    if (!trimmed) return;
    onUpdateFixedTemplate(tpl.id, {
      name: trimmed,
      kind: editTplKind,
      defaultAmount: tpl.defaultAmount,
    });
    setEditingTemplateId(null);
  };

  const renderFixedRow = (row: (typeof resolvedFixedRows)[number]) => {
    const { template, resolved, effectiveConfirmed, amountDisplay } = row;
    const isEditingTpl = editTemplatesMode && editingTemplateId === template.id;
    const isQuickAdding = !editTemplatesMode && quickAddTargetId === template.id;

    return (
      <div
        key={template.id}
        className="py-3 first:pt-1 last:pb-1 border-b border-dashed border-[#111111]/20 dark:border-[#E8E7E2]/20 last:border-b-0"
      >
        {isEditingTpl ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={editTplName}
                onChange={(e) => setEditTplName(e.target.value)}
                maxLength={40}
                placeholder="항목 이름"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-medium bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111] dark:border-[#E8E7E2] rounded-lg focus:outline-none"
              />
              <button
                type="button"
                onClick={() => commitEditTemplate(template)}
                className="px-3 py-1.5 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg shrink-0"
              >
                완료
              </button>
              <button
                type="button"
                onClick={() => setEditingTemplateId(null)}
                aria-label="취소"
                className="p-1.5 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC] shrink-0"
              >
                <PixelClose size={15} />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {(['fixed', 'fluctuating'] as FixedExpenseKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEditTplKind(k)}
                  className={`px-2.5 py-1 text-[11px] font-bold rounded border transition-colors ${
                    editTplKind === k
                      ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                      : 'border-[#111111]/40 dark:border-[#E8E7E2]/40 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {FIXED_KIND_LABELS[k]}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleToggleFixedConfirm(template.id)}
                  aria-label={`${template.name} ${effectiveConfirmed ? '확정 해제' : '확정'}`}
                  className={`w-6 h-6 shrink-0 rounded flex items-center justify-center border-[1.5px] transition-colors ${
                    effectiveConfirmed
                      ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                      : 'bg-white dark:bg-[#161616] border-[#111111]/60 dark:border-[#E8E7E2]/60 text-transparent hover:border-[#111111] dark:hover:border-[#F2F1EC]'
                  }`}
                >
                  {effectiveConfirmed && <PixelCheck size={15} />}
                </button>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-[#111111] dark:text-[#F2F1EC] truncate">
                      {template.name}
                    </span>
                    {template.kind === 'fluctuating' && (
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-mono-nums font-bold leading-none rounded border ${
                          effectiveConfirmed
                            ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                            : 'border-dashed border-[#111111]/70 dark:border-[#E8E7E2]/70 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {effectiveConfirmed ? '확정' : '업데이트 필요'}
                      </span>
                    )}
                  </div>

                  {resolved.source === 'inherited' &&
                    resolved.inheritedFromMonth &&
                    !row.draft?.dirty && (
                      <p className="text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {formatMonthShortLabel(resolved.inheritedFromMonth)} 기준 승계
                      </p>
                    )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {editTemplatesMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => startEditTemplate(template)}
                      aria-label={`${template.name} 수정`}
                      className="p-2 rounded-lg border border-[#111111]/40 dark:border-[#E8E7E2]/40 hover:border-[#111111] dark:hover:border-[#F2F1EC]"
                    >
                      <PixelPencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFixedTemplate(template.id)}
                      aria-label={`${template.name} 삭제`}
                      className="p-2 rounded-lg border border-[#111111]/40 dark:border-[#E8E7E2]/40 hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors"
                    >
                      <PixelTrash size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    {template.kind === 'fluctuating' && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddTargetId(isQuickAdding ? null : template.id);
                          setQuickAddAmountText('');
                        }}
                        aria-label={`${template.name} 금액 누적 추가`}
                        title="금액 더하기"
                        className={`w-7 h-8 rounded-lg border flex items-center justify-center transition-colors ${
                          isQuickAdding
                            ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                            : 'border-[#111111]/40 dark:border-[#E8E7E2]/40 text-neutral-600 dark:text-neutral-300 hover:border-[#111111] dark:hover:border-[#F2F1EC]'
                        }`}
                      >
                        <PixelPlusBox size={15} />
                      </button>
                    )}

                    <div className="relative flex items-center">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={amountDisplay}
                        onChange={(e) =>
                          handleFixedAmountChange(template.id, e.target.value, template.kind)
                        }
                        placeholder="0"
                        aria-label={`${template.name} 금액`}
                        className="w-24 sm:w-32 pl-2 pr-6 py-1.5 text-right text-sm font-mono-nums font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/40 dark:border-[#E8E7E2]/40 focus:border-[#111111] dark:focus:border-[#F2F1EC] rounded-lg focus:outline-none"
                      />
                      <span className="absolute right-2 text-xs font-mono-nums text-neutral-500 pointer-events-none">
                        원
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {isQuickAdding && (
              <div className="pl-8 flex items-center gap-1.5">
                <span className="text-[11px] font-mono-nums text-neutral-500 shrink-0">+ 누적</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={quickAddAmountText}
                  onChange={(e) => setQuickAddAmountText(formatNumberWithCommas(e.target.value))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleQuickAddToFixed(row);
                    }
                  }}
                  placeholder="추가 금액 (예: 15,000)"
                  className="flex-1 min-w-0 h-8 px-2.5 text-right text-xs font-mono-nums font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111] dark:border-[#E8E7E2] rounded-lg focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleQuickAddToFixed(row)}
                  disabled={parseWonInput(quickAddAmountText) <= 0}
                  className="h-8 px-3 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg disabled:opacity-40 shrink-0"
                >
                  더하기
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* 1-Tap Cloud Sync Banner for 26.12 Spreadsheet Data */}
      {needs2612CloudSync && (
        <section className="analog-card bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#111111] dark:text-[#F2F1EC]">
              26.12 스프레드시트 내역 동기화
            </p>
            <p className="text-[11px] font-mono-nums text-neutral-600 dark:text-neutral-400 mt-0.5">
              변동비 9건 ₩278,200 · 고정비 11건 ₩717,870
            </p>
          </div>
          <button
            type="button"
            disabled={syncing2612}
            onClick={() => void handleSync2612Click()}
            className="analog-btn-shadow px-3.5 h-9 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {syncing2612 ? '동기화 중...' : '계정에 동기화'}
          </button>
        </section>
      )}

      {/* Sync Result Notice */}
      {syncNotice && (
        <div className="px-3.5 py-2.5 bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl flex items-center justify-between gap-2 text-xs font-bold">
          <span>{syncNotice}</span>
          <button
            type="button"
            onClick={() => setSyncNotice(null)}
            aria-label="알림 닫기"
            className="p-1 text-neutral-500 shrink-0"
          >
            <PixelClose size={14} />
          </button>
        </div>
      )}

      {/* Month Navigator & Monthly Total Summary Card */}
      <section className="analog-card bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-dashed border-[#111111]/25 dark:border-[#E8E7E2]/25">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleShiftMonth(-1)}
              aria-label="이전 달"
              className="w-9 h-9 rounded-lg border border-[#111111]/30 dark:border-[#E8E7E2]/30 hover:border-[#111111] dark:hover:border-[#F2F1EC] flex items-center justify-center transition-colors"
            >
              <PixelArrowLeft size={17} />
            </button>
            <h2 className="px-2 text-base sm:text-lg font-bold font-mono-nums tracking-tight whitespace-nowrap">
              {viewYear}년 {viewMonth + 1}월
            </h2>
            <button
              type="button"
              onClick={() => handleShiftMonth(1)}
              aria-label="다음 달"
              className="w-9 h-9 rounded-lg border border-[#111111]/30 dark:border-[#E8E7E2]/30 hover:border-[#111111] dark:hover:border-[#F2F1EC] flex items-center justify-center transition-colors"
            >
              <PixelArrowRight size={17} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isCurrentMonth && (
              <button
                type="button"
                onClick={handleJumpCurrentMonth}
                className="px-2.5 h-8 text-xs font-bold border border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap"
              >
                이번 달
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowSheetsPanel((v) => !v)}
              aria-expanded={showSheetsPanel}
              className={`px-2.5 h-8 inline-flex items-center gap-1.5 text-xs font-bold border rounded-lg transition-colors whitespace-nowrap ${
                showSheetsPanel
                  ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                  : 'border-[#111111]/50 dark:border-[#E8E7E2]/50 hover:border-[#111111] dark:hover:border-[#F2F1EC]'
              }`}
            >
              <PixelSheet size={15} />
              <span>Sheets</span>
            </button>
          </div>
        </div>

        {/* Collapsible Google Sheets Sync Panel */}
        {showSheetsPanel && (
          <div className="py-3.5 border-b border-dashed border-[#111111]/25 dark:border-[#E8E7E2]/25 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <PixelSheet size={16} />
                <span className="text-xs font-bold">Google Sheets 직접 연동</span>
              </div>
              {linkedSheet && (
                <button
                  type="button"
                  onClick={() => setLinkedSheet(null)}
                  className="text-[11px] font-bold underline underline-offset-4 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                >
                  시트 변경
                </button>
              )}
            </div>

            {!sheetsAccessToken ? (
              <div className="space-y-2.5">
                <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  Google 계정을 연결하면 앱에서 외식비·문화생활·고정비를 기록할 때 확인 후 사용 중인 Google Sheets에 바로 반영할 수 있습니다.
                </p>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void onConnectGoogleSheets()}
                  className="w-full h-10 px-4 inline-flex items-center justify-center gap-2.5 bg-white text-[#1f1f1f] border border-[#747775] rounded-lg text-xs font-bold hover:bg-[#f8f9fa] transition-colors disabled:opacity-50"
                >
                  <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{signingIn ? '연결 중...' : 'Sign in with Google · Sheets 연결'}</span>
                </button>
              </div>
            ) : !linkedSheet ? (
              <form onSubmit={(e) => void handleLinkSpreadsheet(e)} className="space-y-2">
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  사용 중인 가계부 Google 스프레드시트 주소(URL)를 붙여넣어 연결하세요.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sheetUrlInput}
                    onChange={(e) => setSheetUrlInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="flex-1 min-w-0 h-9 px-2.5 text-xs font-mono-nums bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 rounded-lg focus:outline-none focus:border-[#111111] dark:focus:border-[#F2F1EC]"
                  />
                  <button
                    type="submit"
                    disabled={sheetsBusy || !sheetUrlInput.trim()}
                    className="h-9 px-3.5 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg whitespace-nowrap shrink-0 disabled:opacity-40"
                  >
                    {sheetsBusy ? '...' : '연결'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold truncate">
                    {linkedSheet.spreadsheetTitle}
                  </span>
                  <select
                    value={linkedSheet.selectedSheetName}
                    onChange={(e) =>
                      setLinkedSheet((prev) =>
                        prev ? { ...prev, selectedSheetName: e.target.value } : prev
                      )
                    }
                    aria-label="시트 탭 선택"
                    className="h-8 px-2 text-xs font-mono-nums font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 rounded-lg focus:outline-none"
                  >
                    {linkedSheet.sheetNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={sheetsBusy}
                    onClick={() => void handlePullFromSheet()}
                    className="h-9 text-xs font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111] dark:border-[#E8E7E2] rounded-lg hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors disabled:opacity-50"
                  >
                    시트에서 불러오기
                  </button>
                  <button
                    type="button"
                    disabled={sheetsBusy}
                    onClick={() => void openPushConfirmation({ scope: 'all' })}
                    className="h-9 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] border border-[#111111] dark:border-[#E8E7E2] rounded-lg disabled:opacity-50"
                  >
                    {sheetsBusy ? '확인 중...' : '시트에 반영'}
                  </button>
                </div>

                <label className="flex items-center gap-2 text-[11px] text-neutral-600 dark:text-neutral-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={linkedSheet.autoPromptOnSave}
                    onChange={(e) =>
                      setLinkedSheet((prev) =>
                        prev ? { ...prev, autoPromptOnSave: e.target.checked } : prev
                      )
                    }
                    className="accent-[#111111] dark:accent-[#F2F1EC]"
                  />
                  <span>지출 저장 시 Google Sheets 반영 확인창 바로 띄우기</span>
                </label>
              </div>
            )}
          </div>
        )}

        {/* Hero Monthly Total + Budget Progress */}
        <div className="py-5 text-center space-y-2.5">
          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-neutral-500 dark:text-neutral-400">
              월 총 지출
            </p>
            <p className="mt-1 text-3xl sm:text-4xl font-bold font-mono-nums tracking-tight text-[#111111] dark:text-[#F2F1EC]">
              {formatWon(grandTotal)}
            </p>
          </div>

          <div className="max-w-xs mx-auto space-y-1">
            <div className="h-2 w-full bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111] dark:border-[#E8E7E2] rounded-xs overflow-hidden">
              <div
                className="h-full bg-[#111111] dark:bg-[#F2F1EC] transition-all"
                style={{ width: `${totalBudgetPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono-nums text-neutral-600 dark:text-neutral-400">
              <span>예산 {formatWon(MONTHLY_BUDGETS.total)}</span>
              <span className="font-bold text-[#111111] dark:text-[#F2F1EC]">
                {totalRemaining >= 0
                  ? `잔여 ${formatWon(totalRemaining)}`
                  : `초과 ${formatWon(Math.abs(totalRemaining))}`}
              </span>
            </div>
          </div>
        </div>

        {/* Fixed vs Variable 2-Column Split */}
        <div className="grid grid-cols-2 border-t-[1.5px] border-[#111111] dark:border-[#E8E7E2] pt-3.5 gap-3">
          <button
            type="button"
            onClick={() => setSubTab('fixed')}
            className="text-left p-2.5 rounded-lg border border-transparent hover:border-[#111111]/40 dark:hover:border-[#E8E7E2]/40 transition-colors"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                고정비
              </span>
              {pendingFluctuatingCount > 0 && (
                <span className="text-[10px] font-mono-nums font-bold px-1.5 py-0.5 rounded border border-dashed border-[#111111]/60 dark:border-[#E8E7E2]/60">
                  업데이트 {pendingFluctuatingCount}
                </span>
              )}
            </div>
            <p className="mt-1 text-base sm:text-lg font-bold font-mono-nums truncate">
              {formatWon(fixedTotal)}
            </p>
            <p className="mt-0.5 text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400 truncate">
              {fixedRemaining >= 0
                ? `잔여 ${formatWon(fixedRemaining)}`
                : `초과 ${formatWon(Math.abs(fixedRemaining))}`}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('variable')}
            className="text-left p-2.5 rounded-lg border border-transparent hover:border-[#111111]/40 dark:hover:border-[#E8E7E2]/40 transition-colors border-l-[1px] border-l-[#111111]/20 dark:border-l-[#E8E7E2]/20"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                변동비
              </span>
              <span className="text-[10px] font-mono-nums text-neutral-500">
                {monthVariableExpenses.length}건
              </span>
            </div>
            <p className="mt-1 text-base sm:text-lg font-bold font-mono-nums truncate">
              {formatWon(variableTotal)}
            </p>
            <p className="mt-0.5 text-[11px] font-mono-nums text-neutral-500 dark:text-neutral-400 truncate">
              {variableRemaining >= 0
                ? `잔여 ${formatWon(variableRemaining)}`
                : `초과 ${formatWon(Math.abs(variableRemaining))}`}
            </p>
          </button>
        </div>
      </section>

      {/* 2-Tab Mode Switcher: 변동비 / 고정비 */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl">
        <button
          type="button"
          onClick={() => setSubTab('variable')}
          className={`h-10 rounded-lg text-sm font-bold transition-colors ${
            subTab === 'variable'
              ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]'
          }`}
        >
          변동비
        </button>
        <button
          type="button"
          onClick={() => setSubTab('fixed')}
          className={`h-10 rounded-lg text-sm font-bold transition-colors flex items-center justify-center gap-1.5 ${
            subTab === 'fixed'
              ? 'bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111]'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-[#111111] dark:hover:text-[#F2F1EC]'
          }`}
        >
          <span>고정비</span>
          {pendingFluctuatingCount > 0 && (
            <span
              className={`text-[10px] font-mono-nums px-1.5 py-0.5 rounded border ${
                subTab === 'fixed'
                  ? 'border-white/60 text-white dark:border-[#111111]/60 dark:text-[#111111]'
                  : 'border-[#111111]/50 text-[#111111] dark:border-[#E8E7E2]/50 dark:text-[#F2F1EC]'
              }`}
            >
              {pendingFluctuatingCount}
            </span>
          )}
        </button>
      </div>

      {/* ================= VARIABLE EXPENSES TAB ================= */}
      {subTab === 'variable' && (
        <div className="space-y-4">
          {/* Manual Expense Input Form */}
          <form
            onSubmit={handleAddVariable}
            className="analog-card bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 sm:p-5 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <PixelMoneyBag size={18} />
              <h3 className="text-sm font-bold">지출 기록 추가</h3>
            </div>

            {/* Date + Amount */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mb-1">
                  날짜
                </label>
                <input
                  type="date"
                  value={varDate}
                  onChange={(e) => setVarDate(e.target.value)}
                  required
                  className="w-full h-10 px-3 text-sm font-mono-nums font-semibold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 focus:border-[#111111] dark:focus:border-[#F2F1EC] rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mb-1">
                  금액
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={varAmountText}
                    onChange={(e) => setVarAmountText(formatNumberWithCommas(e.target.value))}
                    placeholder="12,000"
                    required
                    className="w-full h-10 pl-3 pr-8 text-right text-sm font-mono-nums font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 focus:border-[#111111] dark:focus:border-[#F2F1EC] rounded-lg focus:outline-none"
                  />
                  <span className="absolute right-2.5 text-xs font-mono-nums text-neutral-500 pointer-events-none">
                    원
                  </span>
                </div>
              </div>
            </div>

            {/* Category Selector */}
            <div>
              <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mb-1.5">
                카테고리
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const active = varCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setVarCategory(cat)}
                      className={`h-9 text-xs font-bold rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                          : 'bg-[#F4F3EF] dark:bg-[#101010] text-neutral-700 dark:text-neutral-300 border-[#111111]/30 dark:border-[#E8E7E2]/30 hover:border-[#111111] dark:hover:border-[#F2F1EC]'
                      }`}
                    >
                      {EXPENSE_CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Memo + Submit */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={varMemo}
                onChange={(e) => setVarMemo(e.target.value)}
                maxLength={80}
                placeholder="내용 메모 (예: 커피, 코트, 소개팅)"
                className="flex-1 min-w-0 h-10 px-3 text-sm bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 focus:border-[#111111] dark:focus:border-[#F2F1EC] rounded-lg focus:outline-none"
              />
              <button
                type="submit"
                disabled={parseWonInput(varAmountText) <= 0}
                className="analog-btn-shadow h-10 px-5 text-sm font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg disabled:opacity-40 whitespace-nowrap shrink-0 transition-transform"
              >
                저장
              </button>
            </div>
          </form>

          {/* Category Summary Strip */}
          {categoryBreakdown.length > 0 && (
            <section className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold tracking-wider text-neutral-500 dark:text-neutral-400">
                  카테고리별 합계
                </h3>
                {categoryFilter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter('all')}
                    className="text-[11px] font-bold underline underline-offset-4 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                  >
                    전체 보기
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {categoryBreakdown.map((item) => {
                  const selected = categoryFilter === item.category;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => setCategoryFilter(selected ? 'all' : item.category)}
                      className={`px-2.5 py-1.5 text-xs rounded-lg border font-mono-nums transition-colors ${
                        selected
                          ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                          : 'bg-[#F4F3EF] dark:bg-[#101010] border-[#111111]/30 dark:border-[#E8E7E2]/30 hover:border-[#111111] dark:hover:border-[#F2F1EC]'
                      }`}
                    >
                      <span className="font-sans font-bold mr-1.5">
                        {EXPENSE_CATEGORY_LABELS[item.category]}
                      </span>
                      <span className="font-bold">{formatWon(item.amount)}</span>
                      <span className="ml-1 opacity-70">{item.ratio}%</span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Monthly Variable Expense List */}
          <section className="bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 border-b border-dashed border-[#111111]/25 dark:border-[#E8E7E2]/25">
              <h3 className="text-sm font-bold">
                {viewMonth + 1}월 변동비 내역
                {categoryFilter !== 'all' && ` · ${EXPENSE_CATEGORY_LABELS[categoryFilter]}`}
              </h3>
              <span className="text-xs font-mono-nums text-neutral-500">
                {filteredVariableExpenses.length}건
              </span>
            </div>

            {filteredVariableExpenses.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                {viewMonth + 1}월에 기록된 변동비 지출이 없습니다.
              </div>
            ) : (
              <div className="divide-y divide-dashed divide-[#111111]/20 dark:divide-[#E8E7E2]/20">
                {filteredVariableExpenses.map((exp) => {
                  const isEditing = editingVarId === exp.id;

                  if (isEditing) {
                    return (
                      <div key={exp.id} className="py-3 space-y-2">
                        <div className="flex flex-wrap gap-1">
                          {EXPENSE_CATEGORIES.map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setEditVarCategory(cat)}
                              className={`px-2 py-1 text-[11px] font-bold rounded border ${
                                editVarCategory === cat
                                  ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                                  : 'border-[#111111]/30 dark:border-[#E8E7E2]/30'
                              }`}
                            >
                              {EXPENSE_CATEGORY_LABELS[cat]}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editVarMemo}
                            onChange={(e) => setEditVarMemo(e.target.value)}
                            maxLength={80}
                            placeholder="메모"
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111] dark:border-[#E8E7E2] rounded-lg focus:outline-none"
                          />
                          <input
                            type="text"
                            inputMode="numeric"
                            value={editVarAmountText}
                            onChange={(e) =>
                              setEditVarAmountText(formatNumberWithCommas(e.target.value))
                            }
                            className="w-24 px-2.5 py-1.5 text-right text-xs font-mono-nums font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111] dark:border-[#E8E7E2] rounded-lg focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => commitEditVariable(exp)}
                            className="px-2.5 py-1.5 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg shrink-0"
                          >
                            저장
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingVarId(null)}
                            aria-label="취소"
                            className="p-1.5 text-neutral-500 shrink-0"
                          >
                            <PixelClose size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={exp.id} className="py-3 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-xs font-mono-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                          {formatShortDate(exp.dateKey)}
                        </span>
                        <span className="px-1.5 py-0.5 text-[11px] font-bold border border-[#111111]/60 dark:border-[#E8E7E2]/60 rounded shrink-0">
                          {EXPENSE_CATEGORY_LABELS[exp.category]}
                        </span>
                        <span className="text-sm truncate text-[#111111] dark:text-[#F2F1EC]">
                          {exp.memo || EXPENSE_CATEGORY_LABELS[exp.category]}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-sm font-bold font-mono-nums mr-1">
                          {formatWon(exp.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditVariable(exp)}
                          aria-label="지출 수정"
                          className="p-1.5 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                        >
                          <PixelPencil size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVariable(exp)}
                          aria-label="지출 삭제"
                          className="p-1.5 text-neutral-500 hover:text-[#111111] dark:hover:text-[#F2F1EC]"
                        >
                          <PixelTrash size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================= FIXED EXPENSES TAB ================= */}
      {subTab === 'fixed' && (
        <div className="space-y-4">
          {/* Header Controls for Fixed Mode */}
          <div className="flex items-center justify-between gap-2 px-1">
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              직전 최신 달(12월 기준) 금액이 자동 승계됩니다. 변동성 항목은 `+`로 누적하거나 직접 업데이트하세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditTemplatesMode((v) => !v);
                setEditingTemplateId(null);
                setQuickAddTargetId(null);
              }}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border shrink-0 transition-colors ${
                editTemplatesMode
                  ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                  : 'bg-white dark:bg-[#161616] border-[#111111]/50 dark:border-[#E8E7E2]/50 hover:border-[#111111] dark:hover:border-[#F2F1EC]'
              }`}
            >
              {editTemplatesMode ? '편집 완료' : '항목 편집'}
            </button>
          </div>

          {/* Section A: 월초 고정 (정액 고정비) */}
          <section className="analog-card bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 mb-1 border-b-[1.5px] border-[#111111] dark:border-[#E8E7E2]">
              <div>
                <h3 className="text-sm font-bold">월초 고정</h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  전세 이자 · 경조사/모임 · 보험 · 통신/OTT
                </p>
              </div>
              <span className="text-sm font-bold font-mono-nums">
                {formatWon(steadyFixedTotal)}
              </span>
            </div>

            {steadyFixedRows.length === 0 ? (
              <p className="py-4 text-xs text-neutral-500 text-center">
                등록된 월초 고정 항목이 없습니다.
              </p>
            ) : (
              <div>{steadyFixedRows.map(renderFixedRow)}</div>
            )}
          </section>

          {/* Section B: 변동성 고정지출 (매월 업데이트) */}
          <section className="analog-card bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 mb-1 border-b-[1.5px] border-[#111111] dark:border-[#E8E7E2]">
              <div>
                <h3 className="text-sm font-bold">변동성 고정지출</h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                  식료품비 · 가스비 · 전기세 · 교통비 (매월 업데이트)
                </p>
              </div>
              <span className="text-sm font-bold font-mono-nums">
                {formatWon(fluctuatingFixedTotal)}
              </span>
            </div>

            {fluctuatingFixedRows.length === 0 ? (
              <p className="py-4 text-xs text-neutral-500 text-center">
                등록된 변동성 고정지출 항목이 없습니다.
              </p>
            ) : (
              <div>{fluctuatingFixedRows.map(renderFixedRow)}</div>
            )}
          </section>

          {/* Collapsible Add Fixed Item */}
          <section className="bg-white dark:bg-[#161616] border border-dashed border-[#111111]/60 dark:border-[#E8E7E2]/60 rounded-xl p-3.5">
            {!showAddTemplate ? (
              <button
                type="button"
                onClick={() => setShowAddTemplate(true)}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-bold text-neutral-600 dark:text-neutral-300 hover:text-[#111111] dark:hover:text-[#F2F1EC] py-1"
              >
                <PixelPlusBox size={16} />
                <span>고정비 항목 추가</span>
              </button>
            ) : (
              <form onSubmit={handleAddTemplateSubmit} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">새 고정비 항목</span>
                  <button
                    type="button"
                    onClick={() => setShowAddTemplate(false)}
                    aria-label="닫기"
                    className="p-1 text-neutral-500"
                  >
                    <PixelClose size={14} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {(['fixed', 'fluctuating'] as FixedExpenseKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setNewTplKind(k)}
                      className={`h-9 text-xs font-bold rounded-lg border transition-colors ${
                        newTplKind === k
                          ? 'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]'
                          : 'bg-[#F4F3EF] dark:bg-[#101010] border-[#111111]/30 dark:border-[#E8E7E2]/30'
                      }`}
                    >
                      {FIXED_KIND_LABELS[k]}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newTplName}
                    onChange={(e) => setNewTplName(e.target.value)}
                    maxLength={40}
                    placeholder="항목명 (예: 헬스장, 관리비)"
                    required
                    className="flex-1 min-w-0 h-9 px-2.5 text-sm bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 rounded-lg focus:outline-none"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={newTplAmountText}
                    onChange={(e) => setNewTplAmountText(formatNumberWithCommas(e.target.value))}
                    placeholder="기본 금액"
                    className="w-28 h-9 px-2.5 text-right text-sm font-mono-nums font-bold bg-[#F4F3EF] dark:bg-[#101010] border border-[#111111]/50 dark:border-[#E8E7E2]/50 rounded-lg focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3.5 text-xs font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg shrink-0"
                  >
                    추가
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Save & Confirm Actions */}
          {!editTemplatesMode && (
            <div className="space-y-2">
              {savedNotice && (
                <div className="px-3.5 py-2.5 bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-lg text-xs font-bold text-center">
                  {savedNotice}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingFixed}
                  onClick={() => void handleSaveFixedMonth(false)}
                  className="analog-btn-shadow flex-1 h-11 text-sm font-bold bg-[#111111] text-white dark:bg-[#F2F1EC] dark:text-[#111111] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl disabled:opacity-50 transition-transform"
                >
                  {savingFixed
                    ? '저장 중...'
                    : hasDirtyFixedDrafts
                      ? `${viewMonth + 1}월 변경사항 저장`
                      : `${viewMonth + 1}월 고정비 저장`}
                </button>

                {unconfirmedAnyCount > 0 && (
                  <button
                    type="button"
                    disabled={savingFixed}
                    onClick={() => void handleSaveFixedMonth(true)}
                    className="h-11 px-4 text-xs font-bold bg-white dark:bg-[#161616] text-[#111111] dark:text-[#F2F1EC] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl hover:bg-[#111111] hover:text-white dark:hover:bg-[#F2F1EC] dark:hover:text-[#111111] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    전부 확정
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mandatory Confirmation Modal before writing to Google Sheets */}
      <SheetsSyncModal
        plan={pendingWritePlan}
        submitting={writingToSheet}
        onConfirm={() => void handleConfirmSheetWrite()}
        onCancel={() => setPendingWritePlan(null)}
      />
    </div>
  );
};
