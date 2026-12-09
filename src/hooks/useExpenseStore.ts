import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  buildSeedFixedEntriesByMonth,
  LEGACY_PLACEHOLDER_TEMPLATE_IDS,
  parseUserSpreadsheetCsv,
  SPREADSHEET_2612_FIXED_ENTRIES,
  SPREADSHEET_2612_FIXED_TEMPLATES,
  SPREADSHEET_2612_MONTH,
  SPREADSHEET_2612_VARIABLE_EXPENSES,
} from '../data/spreadsheet2612Seed';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  DEFAULT_FIXED_TEMPLATES,
  ExpenseCategory,
  ExpensePersistedState,
  FixedEntriesByMonth,
  FixedExpenseKind,
  FixedExpenseTemplate,
  VariableExpense,
} from '../types/expense';

const STORAGE_KEY = 'max1_expense_ledger_v2_2612';
const DATE_KEY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const MONTH_KEY_RE = /^[0-9]{4}-[0-9]{2}$/;
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

function createSeededExpenseState(): ExpensePersistedState {
  return {
    version: 2,
    variableExpenses: SPREADSHEET_2612_VARIABLE_EXPENSES.map((e) => ({ ...e })),
    fixedTemplates: SPREADSHEET_2612_FIXED_TEMPLATES.map((t) => ({ ...t })),
    fixedEntries: buildSeedFixedEntriesByMonth(),
  };
}

function loadLocalExpenseState(): ExpensePersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeededExpenseState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as Partial<ExpensePersistedState>;
    const templates =
      Array.isArray(parsed.fixedTemplates) && parsed.fixedTemplates.length > 0
        ? parsed.fixedTemplates
        : DEFAULT_FIXED_TEMPLATES.map((t) => ({ ...t }));
    return {
      version: 2,
      variableExpenses: Array.isArray(parsed.variableExpenses) ? parsed.variableExpenses : [],
      fixedTemplates: templates,
      fixedEntries:
        parsed.fixedEntries && typeof parsed.fixedEntries === 'object'
          ? parsed.fixedEntries
          : {},
    };
  } catch {
    return createSeededExpenseState();
  }
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clampAmount(val: number): number {
  if (Number.isNaN(val) || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1000000000, Math.round(val)));
}

function sortTemplates(list: FixedExpenseTemplate[]): FixedExpenseTemplate[] {
  return [...list].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function useExpenseStore(
  user: User | null,
  authReady: boolean,
  profileReady: boolean
) {
  const [localState, setLocalState] = useState<ExpensePersistedState>(() =>
    loadLocalExpenseState()
  );
  const [cloudExpenses, setCloudExpenses] = useState<VariableExpense[]>([]);
  const [cloudTemplates, setCloudTemplates] = useState<FixedExpenseTemplate[] | null>(null);
  const [cloudFixedEntries, setCloudFixedEntries] = useState<FixedEntriesByMonth>({});
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const knownExpenseIdsRef = useRef<Set<string>>(new Set());
  const knownTemplateIdsRef = useRef<Set<string>>(new Set());
  const knownFixedEntryIdsRef = useRef<Set<string>>(new Set());

  const uid = user?.uid ?? null;
  const isCloudMode = Boolean(authReady && uid);

  if (fatalError) {
    throw fatalError;
  }

  const reportError = useCallback((error: unknown, op: OperationType, path: string) => {
    try {
      handleFirestoreError(error, op, path);
    } catch (wrapped) {
      setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  }, []);

  // Persist guest local state
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
    } catch {
      // Ignore storage quota errors
    }
  }, [localState]);

  // Reset cloud state on sign-out
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudExpenses([]);
      setCloudTemplates(null);
      setCloudFixedEntries({});
      setCloudLoaded(false);
      knownExpenseIdsRef.current.clear();
      knownTemplateIdsRef.current.clear();
      knownFixedEntryIdsRef.current.clear();
    }
  }, [authReady, uid]);

  // Attach scoped Firestore listeners once parent /users/{uid} exists
  useEffect(() => {
    if (!authReady || !uid || !profileReady) return;

    let loadedStreams = 0;
    const markStreamLoaded = () => {
      loadedStreams += 1;
      if (loadedStreams >= 3) {
        setCloudLoaded(true);
      }
    };

    const unsubs: (() => void)[] = [];

    // 1. Variable Expenses
    const expensesPath = `users/${uid}/expenses`;
    unsubs.push(
      onSnapshot(
        query(collection(db, expensesPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const items: VariableExpense[] = [];
          const nextIds = new Set<string>();
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            nextIds.add(docSnap.id);
            items.push({
              id: docSnap.id,
              dateKey: String(d.dateKey),
              monthKey: String(d.monthKey),
              category: d.category as ExpenseCategory,
              amount: clampAmount(Number(d.amount)),
              memo: String(d.memo ?? ''),
              createdAt: toIsoString(d.createdAt),
              updatedAt: toIsoString(d.updatedAt),
            });
          });
          items.sort((a, b) => {
            if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
            return b.createdAt.localeCompare(a.createdAt);
          });
          knownExpenseIdsRef.current = nextIds;
          setCloudExpenses(items);
          markStreamLoaded();
        },
        (err) => reportError(err, OperationType.LIST, expensesPath)
      )
    );

    // 2. Fixed Templates
    const templatesPath = `users/${uid}/fixedTemplates`;
    unsubs.push(
      onSnapshot(
        query(collection(db, templatesPath), where('ownerId', '==', uid), limit(100)),
        (snap) => {
          const items: FixedExpenseTemplate[] = [];
          const nextIds = new Set<string>();
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            nextIds.add(docSnap.id);
            items.push({
              id: docSnap.id,
              name: String(d.name),
              kind: d.kind === 'fluctuating' ? 'fluctuating' : 'fixed',
              defaultAmount: clampAmount(Number(d.defaultAmount)),
              sortOrder: Math.max(0, Math.min(999, Math.round(Number(d.sortOrder) || 0))),
            });
          });
          knownTemplateIdsRef.current = nextIds;
          setCloudTemplates(sortTemplates(items));
          markStreamLoaded();
        },
        (err) => reportError(err, OperationType.LIST, templatesPath)
      )
    );

    // 3. Monthly Fixed Entries
    const fixedEntriesPath = `users/${uid}/fixedEntries`;
    unsubs.push(
      onSnapshot(
        query(collection(db, fixedEntriesPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const byMonth: FixedEntriesByMonth = {};
          const nextIds = new Set<string>();
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            const mk = String(d.monthKey);
            const tid = String(d.templateId);
            nextIds.add(docSnap.id);
            if (!byMonth[mk]) byMonth[mk] = {};
            byMonth[mk][tid] = {
              id: docSnap.id,
              monthKey: mk,
              templateId: tid,
              amount: clampAmount(Number(d.amount)),
              confirmed: Boolean(d.confirmed),
              updatedAt: toIsoString(d.updatedAt),
            };
          });
          knownFixedEntryIdsRef.current = nextIds;
          setCloudFixedEntries(byMonth);
          markStreamLoaded();
        },
        (err) => reportError(err, OperationType.LIST, fixedEntriesPath)
      )
    );

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, uid, profileReady, reportError]);

  const activeTemplates = useMemo<FixedExpenseTemplate[]>(() => {
    if (!isCloudMode) {
      return sortTemplates(localState.fixedTemplates);
    }
    if (cloudTemplates && cloudTemplates.length > 0) {
      return cloudTemplates;
    }
    return sortTemplates(DEFAULT_FIXED_TEMPLATES);
  }, [isCloudMode, localState.fixedTemplates, cloudTemplates]);

  const variableExpenses = isCloudMode ? cloudExpenses : localState.variableExpenses;
  const fixedEntries = isCloudMode ? cloudFixedEntries : localState.fixedEntries;

  const needs2612CloudSync = useMemo(() => {
    if (!isCloudMode || !profileReady || !cloudLoaded) return false;
    const hasSeedFixed = Boolean(cloudFixedEntries[SPREADSHEET_2612_MONTH]?.['fx-jeonse-interest']);
    const hasSeedVar = cloudExpenses.some((e) => e.id.startsWith('exp-2612-'));
    return !hasSeedFixed && !hasSeedVar;
  }, [isCloudMode, profileReady, cloudLoaded, cloudFixedEntries, cloudExpenses]);

  // Ensure default templates are persisted in Firestore only when user explicitly mutates fixed items
  const ensureCloudTemplatesPersisted = useCallback(
    async (targetUid: string, excludeId?: string) => {
      if (knownTemplateIdsRef.current.size > 0) return;
      const toCreate = DEFAULT_FIXED_TEMPLATES.filter((t) => t.id !== excludeId);
      await Promise.all(
        toCreate.map(async (t) => {
          const ref = doc(db, 'users', targetUid, 'fixedTemplates', t.id);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, {
              ownerId: targetUid,
              name: t.name.slice(0, 40),
              kind: t.kind,
              defaultAmount: clampAmount(t.defaultAmount),
              sortOrder: t.sortOrder,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          knownTemplateIdsRef.current.add(t.id);
        })
      );
    },
    []
  );

  // Explicit 1-tap sync of the user's 26.12 CSV spreadsheet data into their signed-in account
  const syncSpreadsheet2612ToCloud = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!isCloudMode || !uid || !profileReady) {
      setLocalState(createSeededExpenseState());
      return { ok: true, message: '26.12 스프레드시트 내역을 반영했습니다.' };
    }

    try {
      // 1. Upsert the 11 real 26.12 fixed templates
      await Promise.all(
        SPREADSHEET_2612_FIXED_TEMPLATES.map(async (t) => {
          const ref = doc(db, 'users', uid, 'fixedTemplates', t.id);
          const mutable = {
            name: t.name.slice(0, 40),
            kind: t.kind,
            defaultAmount: clampAmount(t.defaultAmount),
            sortOrder: t.sortOrder,
            updatedAt: serverTimestamp(),
          };
          if (knownTemplateIdsRef.current.has(t.id)) {
            await updateDoc(ref, mutable);
          } else {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              knownTemplateIdsRef.current.add(t.id);
              await updateDoc(ref, mutable);
            } else {
              await setDoc(ref, {
                ownerId: uid,
                ...mutable,
                createdAt: serverTimestamp(),
              });
              knownTemplateIdsRef.current.add(t.id);
            }
          }
        })
      );

      // Clean up legacy empty placeholder templates if present
      await Promise.all(
        LEGACY_PLACEHOLDER_TEMPLATE_IDS.filter((id) => knownTemplateIdsRef.current.has(id)).map(
          async (legacyId) => {
            await deleteDoc(doc(db, 'users', uid, 'fixedTemplates', legacyId));
            knownTemplateIdsRef.current.delete(legacyId);
          }
        )
      );

      // 2. Upsert the 11 Dec 2026 fixed entries
      await Promise.all(
        SPREADSHEET_2612_FIXED_ENTRIES.map(async (e) => {
          const entryId = `${e.monthKey}__${e.templateId}`;
          const ref = doc(db, 'users', uid, 'fixedEntries', entryId);
          const mutable = {
            amount: clampAmount(e.amount),
            confirmed: Boolean(e.confirmed),
            updatedAt: serverTimestamp(),
          };
          if (knownFixedEntryIdsRef.current.has(entryId)) {
            await updateDoc(ref, mutable);
          } else {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              knownFixedEntryIdsRef.current.add(entryId);
              await updateDoc(ref, mutable);
            } else {
              await setDoc(ref, {
                ownerId: uid,
                monthKey: e.monthKey,
                templateId: e.templateId,
                ...mutable,
                createdAt: serverTimestamp(),
              });
              knownFixedEntryIdsRef.current.add(entryId);
            }
          }
        })
      );

      // 3. Upsert the 9 Dec 2026 variable expenses
      await Promise.all(
        SPREADSHEET_2612_VARIABLE_EXPENSES.map(async (exp) => {
          const ref = doc(db, 'users', uid, 'expenses', exp.id);
          const mutable = {
            category: exp.category,
            amount: clampAmount(exp.amount),
            memo: exp.memo.slice(0, 80),
            updatedAt: serverTimestamp(),
          };
          if (knownExpenseIdsRef.current.has(exp.id)) {
            await updateDoc(ref, mutable);
          } else {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              knownExpenseIdsRef.current.add(exp.id);
              await updateDoc(ref, mutable);
            } else {
              await setDoc(ref, {
                ownerId: uid,
                dateKey: exp.dateKey,
                monthKey: exp.monthKey,
                ...mutable,
                createdAt: serverTimestamp(),
              });
              knownExpenseIdsRef.current.add(exp.id);
            }
          }
        })
      );

      return {
        ok: true,
        message: '26.12 스프레드시트 변동비 9건·고정비 11건을 계정에 동기화했습니다.',
      };
    } catch (err) {
      reportError(err, OperationType.WRITE, `users/${uid}`);
      return { ok: false, message: '계정 동기화에 실패했습니다.' };
    }
  }, [isCloudMode, uid, profileReady, reportError]);

  // Apply parsed spreadsheet data (from live Google Sheets or CSV) into local state or Firestore
  const applyParsedSpreadsheetImport = useCallback(
    async (
      parsed: ReturnType<typeof parseUserSpreadsheetCsv>
    ): Promise<{ ok: boolean; message: string; monthKey?: string }> => {
      if (!parsed || (parsed.variableExpenses.length === 0 && parsed.fixedEntries.length === 0)) {
        return {
          ok: false,
          message: '변동 지출 / 고정지출 내역을 인식하지 못했습니다.',
        };
      }

      const nowIso = new Date().toISOString();

      if (!isCloudMode || !uid) {
        setLocalState((prev) => {
          const existingVarIds = new Set(parsed.variableExpenses.map((e) => e.id));
          const mergedVars = [
            ...parsed.variableExpenses,
            ...prev.variableExpenses.filter(
              (e) => e.monthKey !== parsed.monthKey && !existingVarIds.has(e.id)
            ),
          ].sort((a, b) => {
            if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
            return b.createdAt.localeCompare(a.createdAt);
          });

          const prevMonthFixed = prev.fixedEntries[parsed.monthKey] || {};
          const nextMonthFixed = { ...prevMonthFixed };
          for (const e of parsed.fixedEntries) {
            nextMonthFixed[e.templateId] = {
              id: `${e.monthKey}__${e.templateId}`,
              monthKey: e.monthKey,
              templateId: e.templateId,
              amount: clampAmount(e.amount),
              confirmed: Boolean(e.confirmed),
              updatedAt: nowIso,
            };
          }

          return {
            ...prev,
            variableExpenses: mergedVars,
            fixedEntries: {
              ...prev.fixedEntries,
              [parsed.monthKey]: nextMonthFixed,
            },
          };
        });

        return {
          ok: true,
          monthKey: parsed.monthKey,
          message: `${parsed.monthKey} 변동비 ${parsed.variableExpenses.length}건·고정비 ${parsed.fixedEntries.length}건을 불러왔습니다.`,
        };
      }

      try {
        await ensureCloudTemplatesPersisted(uid);

        await Promise.all(
          parsed.variableExpenses.map(async (exp) => {
            if (!DATE_KEY_RE.test(exp.dateKey) || !VALID_ID_RE.test(exp.id)) return;
            const ref = doc(db, 'users', uid, 'expenses', exp.id);
            const mutable = {
              category: exp.category,
              amount: clampAmount(exp.amount),
              memo: exp.memo.slice(0, 80),
              updatedAt: serverTimestamp(),
            };
            if (knownExpenseIdsRef.current.has(exp.id)) {
              await updateDoc(ref, mutable);
            } else {
              const snap = await getDoc(ref);
              if (snap.exists()) {
                knownExpenseIdsRef.current.add(exp.id);
                await updateDoc(ref, mutable);
              } else {
                await setDoc(ref, {
                  ownerId: uid,
                  dateKey: exp.dateKey,
                  monthKey: exp.monthKey,
                  ...mutable,
                  createdAt: serverTimestamp(),
                });
                knownExpenseIdsRef.current.add(exp.id);
              }
            }
          })
        );

        await Promise.all(
          parsed.fixedEntries.map(async (e) => {
            if (!MONTH_KEY_RE.test(e.monthKey) || !VALID_ID_RE.test(e.templateId)) return;
            const entryId = `${e.monthKey}__${e.templateId}`;
            const ref = doc(db, 'users', uid, 'fixedEntries', entryId);
            const mutable = {
              amount: clampAmount(e.amount),
              confirmed: Boolean(e.confirmed),
              updatedAt: serverTimestamp(),
            };
            if (knownFixedEntryIdsRef.current.has(entryId)) {
              await updateDoc(ref, mutable);
            } else {
              const snap = await getDoc(ref);
              if (snap.exists()) {
                knownFixedEntryIdsRef.current.add(entryId);
                await updateDoc(ref, mutable);
              } else {
                await setDoc(ref, {
                  ownerId: uid,
                  monthKey: e.monthKey,
                  templateId: e.templateId,
                  ...mutable,
                  createdAt: serverTimestamp(),
                });
                knownFixedEntryIdsRef.current.add(entryId);
              }
            }
          })
        );

        return {
          ok: true,
          monthKey: parsed.monthKey,
          message: `${parsed.monthKey} 변동비 ${parsed.variableExpenses.length}건·고정비 ${parsed.fixedEntries.length}건을 계정에 불러왔습니다.`,
        };
      } catch (err) {
        reportError(err, OperationType.WRITE, `users/${uid}`);
        return { ok: false, message: '시트 데이터 불러오기에 실패했습니다.' };
      }
    },
    [isCloudMode, uid, ensureCloudTemplatesPersisted, reportError]
  );

  // Import any monthly spreadsheet CSV in the user's horizontal grid format
  const importSpreadsheetCsv = useCallback(
    async (
      csvText: string,
      fallbackYear: number,
      fallbackMonth: number
    ): Promise<{ ok: boolean; message: string; monthKey?: string }> => {
      const parsed = parseUserSpreadsheetCsv(csvText, fallbackYear, fallbackMonth);
      return applyParsedSpreadsheetImport(parsed);
    },
    [applyParsedSpreadsheetImport]
  );

  // --- Variable Expenses CRUD ---
  const addVariableExpense = useCallback(
    (input: { dateKey: string; category: ExpenseCategory; amount: number; memo: string }) => {
      if (!DATE_KEY_RE.test(input.dateKey)) return;
      const safeAmount = clampAmount(input.amount);
      if (safeAmount <= 0) return;
      const monthKey = input.dateKey.slice(0, 7);
      const safeMemo = input.memo.trim().slice(0, 80);
      const id = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const nowIso = new Date().toISOString();

      const item: VariableExpense = {
        id,
        dateKey: input.dateKey,
        monthKey,
        category: input.category,
        amount: safeAmount,
        memo: safeMemo,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          variableExpenses: [item, ...prev.variableExpenses].sort((a, b) => {
            if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
            return b.createdAt.localeCompare(a.createdAt);
          }),
        }));
        return;
      }

      const path = `users/${uid}/expenses/${id}`;
      void setDoc(doc(db, 'users', uid, 'expenses', id), {
        ownerId: uid,
        dateKey: input.dateKey,
        monthKey,
        category: input.category,
        amount: safeAmount,
        memo: safeMemo,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.CREATE, path));
    },
    [isCloudMode, uid, reportError]
  );

  const updateVariableExpense = useCallback(
    (id: string, patch: { category: ExpenseCategory; amount: number; memo: string }) => {
      const safeAmount = clampAmount(patch.amount);
      if (safeAmount <= 0) return;
      const safeMemo = patch.memo.trim().slice(0, 80);

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          variableExpenses: prev.variableExpenses.map((e) =>
            e.id === id
              ? {
                  ...e,
                  category: patch.category,
                  amount: safeAmount,
                  memo: safeMemo,
                  updatedAt: new Date().toISOString(),
                }
              : e
          ),
        }));
        return;
      }

      const path = `users/${uid}/expenses/${id}`;
      void updateDoc(doc(db, 'users', uid, 'expenses', id), {
        category: patch.category,
        amount: safeAmount,
        memo: safeMemo,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.UPDATE, path));
    },
    [isCloudMode, uid, reportError]
  );

  const deleteVariableExpense = useCallback(
    (id: string) => {
      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          variableExpenses: prev.variableExpenses.filter((e) => e.id !== id),
        }));
        return;
      }

      const path = `users/${uid}/expenses/${id}`;
      knownExpenseIdsRef.current.delete(id);
      void deleteDoc(doc(db, 'users', uid, 'expenses', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [isCloudMode, uid, reportError]
  );

  // --- Fixed Expense Templates CRUD ---
  const addFixedTemplate = useCallback(
    (input: { name: string; kind: FixedExpenseKind; defaultAmount: number }) => {
      const safeName = input.name.trim().slice(0, 40);
      if (!safeName) return;
      const safeAmount = clampAmount(input.defaultAmount);
      const id = `fx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

      const sameKindMax = activeTemplates
        .filter((t) => t.kind === input.kind)
        .reduce((max, t) => Math.max(max, t.sortOrder), input.kind === 'fixed' ? 70 : 140);
      const sortOrder = Math.min(999, sameKindMax + 10);

      const template: FixedExpenseTemplate = {
        id,
        name: safeName,
        kind: input.kind,
        defaultAmount: safeAmount,
        sortOrder,
      };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          fixedTemplates: sortTemplates([...prev.fixedTemplates, template]),
        }));
        return;
      }

      const path = `users/${uid}/fixedTemplates/${id}`;
      void (async () => {
        try {
          await ensureCloudTemplatesPersisted(uid);
          await setDoc(doc(db, 'users', uid, 'fixedTemplates', id), {
            ownerId: uid,
            name: safeName,
            kind: input.kind,
            defaultAmount: safeAmount,
            sortOrder,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          knownTemplateIdsRef.current.add(id);
        } catch (err) {
          reportError(err, OperationType.CREATE, path);
        }
      })();
    },
    [activeTemplates, isCloudMode, uid, ensureCloudTemplatesPersisted, reportError]
  );

  const updateFixedTemplate = useCallback(
    (
      templateId: string,
      patch: { name: string; kind: FixedExpenseKind; defaultAmount: number }
    ) => {
      if (!VALID_ID_RE.test(templateId)) return;
      const safeName = patch.name.trim().slice(0, 40);
      if (!safeName) return;
      const safeAmount = clampAmount(patch.defaultAmount);

      const existing = activeTemplates.find((t) => t.id === templateId);
      const sortOrder = existing ? existing.sortOrder : 200;

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          fixedTemplates: prev.fixedTemplates.map((t) =>
            t.id === templateId
              ? { ...t, name: safeName, kind: patch.kind, defaultAmount: safeAmount }
              : t
          ),
        }));
        return;
      }

      const path = `users/${uid}/fixedTemplates/${templateId}`;
      void (async () => {
        try {
          await ensureCloudTemplatesPersisted(uid);
          const ref = doc(db, 'users', uid, 'fixedTemplates', templateId);
          const mutable = {
            name: safeName,
            kind: patch.kind,
            defaultAmount: safeAmount,
            sortOrder,
            updatedAt: serverTimestamp(),
          };
          if (knownTemplateIdsRef.current.has(templateId)) {
            await updateDoc(ref, mutable);
          } else {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              knownTemplateIdsRef.current.add(templateId);
              await updateDoc(ref, mutable);
            } else {
              await setDoc(ref, {
                ownerId: uid,
                ...mutable,
                createdAt: serverTimestamp(),
              });
              knownTemplateIdsRef.current.add(templateId);
            }
          }
        } catch (err) {
          reportError(err, OperationType.WRITE, path);
        }
      })();
    },
    [activeTemplates, isCloudMode, uid, ensureCloudTemplatesPersisted, reportError]
  );

  const deleteFixedTemplate = useCallback(
    (templateId: string) => {
      if (!VALID_ID_RE.test(templateId)) return;

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          fixedTemplates: prev.fixedTemplates.filter((t) => t.id !== templateId),
        }));
        return;
      }

      const path = `users/${uid}/fixedTemplates/${templateId}`;
      void (async () => {
        try {
          if (knownTemplateIdsRef.current.size === 0) {
            await ensureCloudTemplatesPersisted(uid, templateId);
            return;
          }
          knownTemplateIdsRef.current.delete(templateId);
          await deleteDoc(doc(db, 'users', uid, 'fixedTemplates', templateId));
        } catch (err) {
          reportError(err, OperationType.DELETE, path);
        }
      })();
    },
    [isCloudMode, uid, ensureCloudTemplatesPersisted, reportError]
  );

  // --- Monthly Fixed Entries CRUD ---
  const saveMonthlyFixedEntries = useCallback(
    async (
      monthKey: string,
      entries: { templateId: string; amount: number; confirmed: boolean }[]
    ) => {
      if (!MONTH_KEY_RE.test(monthKey) || entries.length === 0) return;

      const nowIso = new Date().toISOString();

      if (!isCloudMode || !uid) {
        setLocalState((prev) => {
          const prevMonth = prev.fixedEntries[monthKey] || {};
          const nextMonth = { ...prevMonth };
          for (const e of entries) {
            if (!VALID_ID_RE.test(e.templateId)) continue;
            nextMonth[e.templateId] = {
              id: `${monthKey}__${e.templateId}`,
              monthKey,
              templateId: e.templateId,
              amount: clampAmount(e.amount),
              confirmed: Boolean(e.confirmed),
              updatedAt: nowIso,
            };
          }
          return {
            ...prev,
            fixedEntries: {
              ...prev.fixedEntries,
              [monthKey]: nextMonth,
            },
          };
        });
        return;
      }

      try {
        await ensureCloudTemplatesPersisted(uid);
        await Promise.all(
          entries.map(async (e) => {
            if (!VALID_ID_RE.test(e.templateId)) return;
            const entryId = `${monthKey}__${e.templateId}`;
            const ref = doc(db, 'users', uid, 'fixedEntries', entryId);
            const mutable = {
              amount: clampAmount(e.amount),
              confirmed: Boolean(e.confirmed),
              updatedAt: serverTimestamp(),
            };
            if (knownFixedEntryIdsRef.current.has(entryId)) {
              await updateDoc(ref, mutable);
            } else {
              const snap = await getDoc(ref);
              if (snap.exists()) {
                knownFixedEntryIdsRef.current.add(entryId);
                await updateDoc(ref, mutable);
              } else {
                await setDoc(ref, {
                  ownerId: uid,
                  monthKey,
                  templateId: e.templateId,
                  ...mutable,
                  createdAt: serverTimestamp(),
                });
                knownFixedEntryIdsRef.current.add(entryId);
              }
            }
          })
        );
      } catch (err) {
        reportError(err, OperationType.WRITE, `users/${uid}/fixedEntries`);
      }
    },
    [isCloudMode, uid, ensureCloudTemplatesPersisted, reportError]
  );

  return {
    variableExpenses,
    fixedTemplates: activeTemplates,
    fixedEntries,
    needs2612CloudSync,
    syncSpreadsheet2612ToCloud,
    applyParsedSpreadsheetImport,
    importSpreadsheetCsv,
    addVariableExpense,
    updateVariableExpense,
    deleteVariableExpense,
    addFixedTemplate,
    updateFixedTemplate,
    deleteFixedTemplate,
    saveMonthlyFixedEntries,
  };
}
