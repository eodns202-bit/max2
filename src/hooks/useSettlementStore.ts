import { useCallback, useEffect, useRef, useState } from 'react';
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
import { createCleanSettlementState } from '../data/settlementSeed';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CardioKind,
  CardioLog,
  DailySettlement,
  GRADE_META,
  MuscleGroup,
  SettlementGrade,
  SettlementPersistedState,
  SettlementsByDate,
  WeightDefaultsById,
  WeightExerciseDef,
  WeightExerciseEntry,
  WeightIntensity,
  WeightLogsByDate,
  WishlistItem,
} from '../types/settlement';
import { getMonthPrefix } from '../utils/dateUtils';

const STORAGE_KEY = 'night9_settlement_ledger_v2_mono';
const DATE_KEY_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

function loadLocalState(): SettlementPersistedState {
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
        parsed.weightLogs && typeof parsed.weightLogs === 'object' ? parsed.weightLogs : {},
      weightDefaults:
        parsed.weightDefaults && typeof parsed.weightDefaults === 'object'
          ? parsed.weightDefaults
          : {},
      customExercises: Array.isArray(parsed.customExercises) ? parsed.customExercises : [],
      wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return createCleanSettlementState();
  }
}

function countStateItems(s: SettlementPersistedState): number {
  const weightCount = Object.values(s.weightLogs).reduce(
    (sum, dayMap) => sum + Object.values(dayMap).filter((e) => e.checked).length,
    0
  );
  return (
    Object.keys(s.records).length +
    s.cardioLogs.length +
    weightCount +
    s.customExercises.length +
    s.wishlist.length
  );
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function deriveWeightDefaults(weightLogs: WeightLogsByDate): WeightDefaultsById {
  const sortedDates = Object.keys(weightLogs).sort();
  const defaults: WeightDefaultsById = {};
  for (const dk of sortedDates) {
    const dayMap = weightLogs[dk];
    if (!dayMap) continue;
    for (const [exId, entry] of Object.entries(dayMap)) {
      defaults[exId] = {
        weightKg: entry.weightKg,
        reps: entry.reps,
        sets: entry.sets,
        intensity: entry.intensity,
      };
    }
  }
  return defaults;
}

function clampOptionalNumber(val: number | undefined, min: number, max: number): number | undefined {
  if (val === undefined || Number.isNaN(val) || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, val));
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

export function useSettlementStore(user: User | null, authReady: boolean) {
  const [localState, setLocalState] = useState<SettlementPersistedState>(() => loadLocalState());
  const [cloudState, setCloudState] = useState<SettlementPersistedState>(() =>
    createCleanSettlementState()
  );
  const [cloudLoading, setCloudLoading] = useState(false);
  const [profileReadyUid, setProfileReadyUid] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Track known cloud document IDs so create vs update obeys immutable createdAt rules
  const knownSettlementIdsRef = useRef<Set<string>>(new Set());
  const knownWeightEntryIdsRef = useRef<Set<string>>(new Set());

  // Debounced weight writes queue (Quota Efficiency: never write per keystroke)
  const pendingWeightTimersRef = useRef<Map<string, number>>(new Map());
  const pendingWeightPayloadsRef = useRef<
    Map<string, { uid: string; dateKey: string; entry: WeightExerciseEntry }>
  >(new Map());

  const uid = user?.uid ?? null;
  const isCloudMode = Boolean(authReady && uid);
  const activeState = isCloudMode ? cloudState : localState;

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

  // Persist guest local state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(localState));
    } catch {
      // Ignore storage quota errors
    }
  }, [localState]);

  // Apply light/dark monochrome theme class
  useEffect(() => {
    const root = document.documentElement;
    if (activeState.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [activeState.theme]);

  // Step 1 on Sign-In: Ensure parent /users/{uid} exists (Master Gate)
  useEffect(() => {
    if (!authReady || !uid || !user) {
      setProfileReadyUid(null);
      setCloudLoading(false);
      knownSettlementIdsRef.current.clear();
      knownWeightEntryIdsRef.current.clear();
      return;
    }

    let cancelled = false;
    setCloudLoading(true);
    setCloudState({
      ...createCleanSettlementState(),
      theme: localState.theme,
    });

    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);

    (async () => {
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          await setDoc(userRef, {
            uid,
            displayName: (user.displayName || 'Max').slice(0, 120),
            theme: localState.theme,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        if (!cancelled) {
          setProfileReadyUid(uid);
        }
      } catch (error) {
        if (!cancelled) {
          reportError(error, OperationType.WRITE, userPath);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid]);

  // Step 2 on Sign-In: Attach scoped live listeners after parent profile exists
  useEffect(() => {
    if (!authReady || !uid || profileReadyUid !== uid) return;

    let loadedCount = 0;
    const markLoaded = () => {
      loadedCount += 1;
      if (loadedCount >= 5) {
        setCloudLoading(false);
      }
    };

    const unsubs: (() => void)[] = [];

    // Profile (theme)
    const userPath = `users/${uid}`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data();
            const theme = data.theme === 'dark' ? 'dark' : 'light';
            setCloudState((prev) => (prev.theme === theme ? prev : { ...prev, theme }));
          }
        },
        (err) => reportError(err, OperationType.GET, userPath)
      )
    );

    // Settlements
    const settlementsPath = `users/${uid}/settlements`;
    unsubs.push(
      onSnapshot(
        query(collection(db, settlementsPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const nextRecords: SettlementsByDate = {};
          const nextIds = new Set<string>();
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            const dk = String(d.dateKey || docSnap.id);
            nextIds.add(dk);
            nextRecords[dk] = {
              dateKey: dk,
              grade: d.grade as SettlementGrade,
              amount: Number(d.amount) || 0,
              companionMemo: d.companionMemo ? String(d.companionMemo) : undefined,
              wittyQuote: '',
              updatedAt: toIsoString(d.updatedAt),
            };
          });
          knownSettlementIdsRef.current = nextIds;
          setCloudState((prev) => ({ ...prev, records: nextRecords }));
          markLoaded();
        },
        (err) => reportError(err, OperationType.LIST, settlementsPath)
      )
    );

    // Cardio Logs
    const cardioPath = `users/${uid}/cardioLogs`;
    unsubs.push(
      onSnapshot(
        query(collection(db, cardioPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const logs: CardioLog[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            logs.push({
              id: docSnap.id,
              dateKey: String(d.dateKey),
              kind: d.kind as CardioKind,
              speed: typeof d.speed === 'number' ? d.speed : undefined,
              incline: typeof d.incline === 'number' ? d.incline : undefined,
              distance: typeof d.distance === 'number' ? d.distance : undefined,
              minutes: Number(d.minutes) || 1,
              createdAt: toIsoString(d.createdAt),
            });
          });
          logs.sort((a, b) => {
            if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
            return b.createdAt.localeCompare(a.createdAt);
          });
          setCloudState((prev) => ({ ...prev, cardioLogs: logs }));
          markLoaded();
        },
        (err) => reportError(err, OperationType.LIST, cardioPath)
      )
    );

    // Weight Entries
    const weightPath = `users/${uid}/weightEntries`;
    unsubs.push(
      onSnapshot(
        query(collection(db, weightPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const nextLogs: WeightLogsByDate = {};
          const nextIds = new Set<string>();
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            const dk = String(d.dateKey);
            const exId = String(d.exerciseId);
            nextIds.add(docSnap.id);
            if (!nextLogs[dk]) nextLogs[dk] = {};
            nextLogs[dk][exId] = {
              exerciseId: exId,
              checked: Boolean(d.checked),
              weightKg: String(d.weightKg ?? ''),
              reps: String(d.reps ?? '15'),
              sets: String(d.sets ?? '3'),
              intensity: (d.intensity as WeightIntensity) || 'mid',
            };
          });
          knownWeightEntryIdsRef.current = nextIds;
          setCloudState((prev) => ({
            ...prev,
            weightLogs: nextLogs,
            weightDefaults: deriveWeightDefaults(nextLogs),
          }));
          markLoaded();
        },
        (err) => reportError(err, OperationType.LIST, weightPath)
      )
    );

    // Custom Exercises
    const customExPath = `users/${uid}/customExercises`;
    unsubs.push(
      onSnapshot(
        query(collection(db, customExPath), where('ownerId', '==', uid), limit(200)),
        (snap) => {
          const defs: WeightExerciseDef[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            defs.push({
              id: docSnap.id,
              group: d.group as MuscleGroup,
              name: String(d.name),
            });
          });
          setCloudState((prev) => ({ ...prev, customExercises: defs }));
          markLoaded();
        },
        (err) => reportError(err, OperationType.LIST, customExPath)
      )
    );

    // Wishlist
    const wishlistPath = `users/${uid}/wishlist`;
    unsubs.push(
      onSnapshot(
        query(collection(db, wishlistPath), where('ownerId', '==', uid), limit(200)),
        (snap) => {
          const items: WishlistItem[] = [];
          snap.forEach((docSnap) => {
            const d = docSnap.data();
            items.push({
              id: docSnap.id,
              title: String(d.title),
              price: Number(d.price) || 0,
              purchased: Boolean(d.purchased),
              createdAt: toIsoString(d.createdAt),
            });
          });
          items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setCloudState((prev) => ({ ...prev, wishlist: items }));
          markLoaded();
        },
        (err) => reportError(err, OperationType.LIST, wishlistPath)
      )
    );

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, uid, profileReadyUid, reportError]);

  // Flush helper for debounced weight writes
  const persistSingleWeightEntry = useCallback(
    async (targetUid: string, dateKey: string, entry: WeightExerciseEntry) => {
      if (!DATE_KEY_RE.test(dateKey) || !VALID_ID_RE.test(entry.exerciseId)) return;
      const entryId = `${dateKey}__${entry.exerciseId}`;
      const path = `users/${targetUid}/weightEntries/${entryId}`;
      const ref = doc(db, 'users', targetUid, 'weightEntries', entryId);

      const mutablePayload = {
        checked: Boolean(entry.checked),
        weightKg: String(entry.weightKg ?? '').slice(0, 20),
        reps: String(entry.reps ?? '15').slice(0, 20),
        sets: String(entry.sets ?? '3').slice(0, 20),
        intensity: entry.intensity,
        updatedAt: serverTimestamp(),
      };

      try {
        if (knownWeightEntryIdsRef.current.has(entryId)) {
          await updateDoc(ref, mutablePayload);
        } else {
          const existingSnap = await getDoc(ref);
          if (existingSnap.exists()) {
            knownWeightEntryIdsRef.current.add(entryId);
            await updateDoc(ref, mutablePayload);
          } else {
            await setDoc(ref, {
              ownerId: targetUid,
              dateKey,
              exerciseId: entry.exerciseId,
              ...mutablePayload,
              createdAt: serverTimestamp(),
            });
            knownWeightEntryIdsRef.current.add(entryId);
          }
        }
      } catch (error) {
        reportError(error, OperationType.WRITE, path);
      }
    },
    [reportError]
  );

  const flushPendingWeightWrites = useCallback(() => {
    for (const [, timerId] of pendingWeightTimersRef.current.entries()) {
      window.clearTimeout(timerId);
    }
    pendingWeightTimersRef.current.clear();

    const batch = Array.from(pendingWeightPayloadsRef.current.values());
    pendingWeightPayloadsRef.current.clear();
    for (const item of batch) {
      void persistSingleWeightEntry(item.uid, item.dateKey, item.entry);
    }
  }, [persistSingleWeightEntry]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      flushPendingWeightWrites();
    };
  }, [flushPendingWeightWrites]);

  const toggleTheme = useCallback(() => {
    const nextTheme: 'light' | 'dark' = activeState.theme === 'dark' ? 'light' : 'dark';
    setLocalState((prev) => ({ ...prev, theme: nextTheme }));

    if (isCloudMode && uid && profileReadyUid === uid) {
      setCloudState((prev) => ({ ...prev, theme: nextTheme }));
      const path = `users/${uid}`;
      void updateDoc(doc(db, 'users', uid), {
        theme: nextTheme,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.UPDATE, path));
    }
  }, [activeState.theme, isCloudMode, uid, profileReadyUid, reportError]);

  const saveSettlement = useCallback(
    (dateKey: string, grade: SettlementGrade, companionMemo?: string): DailySettlement => {
      const sanitizedMemo =
        grade === 'social' ? (companionMemo?.trim() || '약속/일정').slice(0, 100) : '';
      const record: DailySettlement = {
        dateKey,
        grade,
        amount: GRADE_META[grade].amount,
        companionMemo: grade === 'social' ? sanitizedMemo : undefined,
        wittyQuote: '',
        updatedAt: new Date().toISOString(),
      };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          records: { ...prev.records, [dateKey]: record },
        }));
        return record;
      }

      if (!DATE_KEY_RE.test(dateKey)) return record;

      // Optimistic local mirror for snappy UI
      setCloudState((prev) => ({
        ...prev,
        records: { ...prev.records, [dateKey]: record },
      }));

      const path = `users/${uid}/settlements/${dateKey}`;
      const ref = doc(db, 'users', uid, 'settlements', dateKey);

      (async () => {
        try {
          const mutable = {
            grade,
            amount: GRADE_META[grade].amount,
            companionMemo: sanitizedMemo,
            updatedAt: serverTimestamp(),
          };
          if (knownSettlementIdsRef.current.has(dateKey)) {
            await updateDoc(ref, mutable);
          } else {
            const snap = await getDoc(ref);
            if (snap.exists()) {
              knownSettlementIdsRef.current.add(dateKey);
              await updateDoc(ref, mutable);
            } else {
              await setDoc(ref, {
                ownerId: uid,
                dateKey,
                ...mutable,
                createdAt: serverTimestamp(),
              });
              knownSettlementIdsRef.current.add(dateKey);
            }
          }
        } catch (error) {
          reportError(error, OperationType.WRITE, path);
        }
      })();

      return record;
    },
    [isCloudMode, uid, reportError]
  );

  const deleteSettlement = useCallback(
    (dateKey: string) => {
      if (!isCloudMode || !uid) {
        setLocalState((prev) => {
          const next = { ...prev.records };
          delete next[dateKey];
          return { ...prev, records: next };
        });
        return;
      }

      if (!DATE_KEY_RE.test(dateKey)) return;
      const path = `users/${uid}/settlements/${dateKey}`;
      knownSettlementIdsRef.current.delete(dateKey);
      void deleteDoc(doc(db, 'users', uid, 'settlements', dateKey)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [isCloudMode, uid, reportError]
  );

  const addCardioLog = useCallback(
    (input: {
      dateKey: string;
      kind: CardioKind;
      speed?: number;
      incline?: number;
      distance?: number;
      minutes: number;
    }) => {
      const logId = `cd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const minutes = Math.max(1, Math.min(360, Math.round(input.minutes)));
      const speed = clampOptionalNumber(input.speed, 0, 100);
      const incline = clampOptionalNumber(input.incline, 0, 60);
      const distance = clampOptionalNumber(input.distance, 0, 500);

      const entry: CardioLog = {
        id: logId,
        dateKey: input.dateKey,
        kind: input.kind,
        speed,
        incline,
        distance,
        minutes,
        createdAt: new Date().toISOString(),
      };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          cardioLogs: [entry, ...prev.cardioLogs],
        }));
        return;
      }

      if (!DATE_KEY_RE.test(input.dateKey)) return;

      const payload: Record<string, unknown> = {
        ownerId: uid,
        dateKey: input.dateKey,
        kind: input.kind,
        minutes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (speed !== undefined) payload.speed = speed;
      if (incline !== undefined) payload.incline = incline;
      if (distance !== undefined) payload.distance = distance;

      const path = `users/${uid}/cardioLogs/${logId}`;
      void setDoc(doc(db, 'users', uid, 'cardioLogs', logId), payload).catch((err) =>
        reportError(err, OperationType.CREATE, path)
      );
    },
    [isCloudMode, uid, reportError]
  );

  const deleteCardioLog = useCallback(
    (id: string) => {
      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          cardioLogs: prev.cardioLogs.filter((c) => c.id !== id),
        }));
        return;
      }

      const path = `users/${uid}/cardioLogs/${id}`;
      void deleteDoc(doc(db, 'users', uid, 'cardioLogs', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [isCloudMode, uid, reportError]
  );

  const upsertWeightEntry = useCallback(
    (
      dateKey: string,
      exerciseId: string,
      patch: Partial<Omit<WeightExerciseEntry, 'exerciseId'>>
    ) => {
      const applyUpdate = (prev: SettlementPersistedState): {
        nextState: SettlementPersistedState;
        nextEntry: WeightExerciseEntry;
      } => {
        const dayMap = prev.weightLogs[dateKey] || {};
        const fallback = prev.weightDefaults[exerciseId] || {
          weightKg: '',
          reps: '15',
          sets: '3',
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
          nextEntry,
          nextState: {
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
          },
        };
      };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => applyUpdate(prev).nextState);
        return;
      }

      let computedEntry: WeightExerciseEntry | null = null;
      setCloudState((prev) => {
        const res = applyUpdate(prev);
        computedEntry = res.nextEntry;
        return res.nextState;
      });

      if (!computedEntry) return;
      const entryToSave = computedEntry;
      const key = `${dateKey}__${exerciseId}`;
      pendingWeightPayloadsRef.current.set(key, { uid, dateKey, entry: entryToSave });

      const existingTimer = pendingWeightTimersRef.current.get(key);
      if (existingTimer !== undefined) {
        window.clearTimeout(existingTimer);
      }

      // Checkbox & intensity taps feel instant; text edits debounce 1.2s to save Firestore writes
      const isTextEdit =
        patch.weightKg !== undefined || patch.reps !== undefined || patch.sets !== undefined;
      const delay = isTextEdit ? 1200 : 250;

      const timerId = window.setTimeout(() => {
        pendingWeightTimersRef.current.delete(key);
        const queued = pendingWeightPayloadsRef.current.get(key);
        pendingWeightPayloadsRef.current.delete(key);
        if (queued) {
          void persistSingleWeightEntry(queued.uid, queued.dateKey, queued.entry);
        }
      }, delay);
      pendingWeightTimersRef.current.set(key, timerId);
    },
    [isCloudMode, uid, persistSingleWeightEntry]
  );

  const addCustomExercise = useCallback(
    (group: MuscleGroup, name: string) => {
      const trimmed = name.trim().slice(0, 60);
      if (!trimmed) return;
      const id = `ex-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const def: WeightExerciseDef = { id, group, name: trimmed };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          customExercises: [...prev.customExercises, def],
        }));
        return;
      }

      const path = `users/${uid}/customExercises/${id}`;
      void setDoc(doc(db, 'users', uid, 'customExercises', id), {
        ownerId: uid,
        group,
        name: trimmed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.CREATE, path));
    },
    [isCloudMode, uid, reportError]
  );

  const deleteCustomExercise = useCallback(
    (id: string) => {
      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          customExercises: prev.customExercises.filter((e) => e.id !== id),
        }));
        return;
      }

      const path = `users/${uid}/customExercises/${id}`;
      void deleteDoc(doc(db, 'users', uid, 'customExercises', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [isCloudMode, uid, reportError]
  );

  const addWishlistItem = useCallback(
    (title: string, price: number) => {
      const trimmed = title.trim().slice(0, 60);
      if (!trimmed) return;
      const id = `wl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safePrice = Math.max(0, Math.min(1000000000, Math.round(price)));

      const item: WishlistItem = {
        id,
        title: trimmed,
        price: safePrice,
        purchased: false,
        createdAt: new Date().toISOString(),
      };

      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          wishlist: [item, ...prev.wishlist],
        }));
        return;
      }

      const path = `users/${uid}/wishlist/${id}`;
      void setDoc(doc(db, 'users', uid, 'wishlist', id), {
        ownerId: uid,
        title: trimmed,
        price: safePrice,
        purchased: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.CREATE, path));
    },
    [isCloudMode, uid, reportError]
  );

  const toggleWishlistPurchased = useCallback(
    (id: string) => {
      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          wishlist: prev.wishlist.map((w) =>
            w.id === id ? { ...w, purchased: !w.purchased } : w
          ),
        }));
        return;
      }

      const target = cloudState.wishlist.find((w) => w.id === id);
      if (!target) return;
      const path = `users/${uid}/wishlist/${id}`;
      void updateDoc(doc(db, 'users', uid, 'wishlist', id), {
        purchased: !target.purchased,
        updatedAt: serverTimestamp(),
      }).catch((err) => reportError(err, OperationType.UPDATE, path));
    },
    [isCloudMode, uid, cloudState.wishlist, reportError]
  );

  const deleteWishlistItem = useCallback(
    (id: string) => {
      if (!isCloudMode || !uid) {
        setLocalState((prev) => ({
          ...prev,
          wishlist: prev.wishlist.filter((w) => w.id !== id),
        }));
        return;
      }

      const path = `users/${uid}/wishlist/${id}`;
      void deleteDoc(doc(db, 'users', uid, 'wishlist', id)).catch((err) =>
        reportError(err, OperationType.DELETE, path)
      );
    },
    [isCloudMode, uid, reportError]
  );

  // Explicit 1-tap upload of pre-login localStorage records into signed-in cloud account
  const uploadLocalRecordsToCloud = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (!isCloudMode || !uid || profileReadyUid !== uid) {
      return { ok: false, message: '로그인 후 동기화할 수 있습니다.' };
    }

    const totalLocal = countStateItems(localState);
    if (totalLocal === 0) {
      return { ok: false, message: '이 기기에 저장된 기존 기록이 없습니다.' };
    }

    try {
      const tasks: Promise<unknown>[] = [];

      // 1. Settlements
      for (const rec of Object.values(localState.records)) {
        if (!DATE_KEY_RE.test(rec.dateKey)) continue;
        if (knownSettlementIdsRef.current.has(rec.dateKey)) continue;
        const ref = doc(db, 'users', uid, 'settlements', rec.dateKey);
        tasks.push(
          setDoc(ref, {
            ownerId: uid,
            dateKey: rec.dateKey,
            grade: rec.grade,
            amount: GRADE_META[rec.grade].amount,
            companionMemo:
              rec.grade === 'social' ? (rec.companionMemo || '약속/일정').slice(0, 100) : '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      // 2. Cardio Logs
      const existingCardioIds = new Set(cloudState.cardioLogs.map((c) => c.id));
      for (const log of localState.cardioLogs) {
        if (!DATE_KEY_RE.test(log.dateKey) || existingCardioIds.has(log.id)) continue;
        const safeId = VALID_ID_RE.test(log.id)
          ? log.id
          : `cd-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const payload: Record<string, unknown> = {
          ownerId: uid,
          dateKey: log.dateKey,
          kind: log.kind,
          minutes: Math.max(1, Math.min(360, Math.round(log.minutes || 1))),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        const speed = clampOptionalNumber(log.speed, 0, 100);
        const incline = clampOptionalNumber(log.incline, 0, 60);
        const distance = clampOptionalNumber(log.distance, 0, 500);
        if (speed !== undefined) payload.speed = speed;
        if (incline !== undefined) payload.incline = incline;
        if (distance !== undefined) payload.distance = distance;
        tasks.push(setDoc(doc(db, 'users', uid, 'cardioLogs', safeId), payload));
      }

      // 3. Weight Entries
      for (const [dk, dayMap] of Object.entries(localState.weightLogs)) {
        if (!DATE_KEY_RE.test(dk)) continue;
        for (const [exId, entry] of Object.entries(dayMap)) {
          if (!VALID_ID_RE.test(exId)) continue;
          const entryId = `${dk}__${exId}`;
          if (knownWeightEntryIdsRef.current.has(entryId)) continue;
          tasks.push(
            setDoc(doc(db, 'users', uid, 'weightEntries', entryId), {
              ownerId: uid,
              dateKey: dk,
              exerciseId: exId,
              checked: Boolean(entry.checked),
              weightKg: String(entry.weightKg ?? '').slice(0, 20),
              reps: String(entry.reps ?? '15').slice(0, 20),
              sets: String(entry.sets ?? '3').slice(0, 20),
              intensity: entry.intensity || 'mid',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
      }

      // 4. Custom Exercises
      const existingExIds = new Set(cloudState.customExercises.map((e) => e.id));
      for (const ex of localState.customExercises) {
        if (!VALID_ID_RE.test(ex.id) || existingExIds.has(ex.id)) continue;
        tasks.push(
          setDoc(doc(db, 'users', uid, 'customExercises', ex.id), {
            ownerId: uid,
            group: ex.group,
            name: ex.name.trim().slice(0, 60),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      // 5. Wishlist
      const existingWishIds = new Set(cloudState.wishlist.map((w) => w.id));
      for (const item of localState.wishlist) {
        if (!VALID_ID_RE.test(item.id) || existingWishIds.has(item.id)) continue;
        tasks.push(
          setDoc(doc(db, 'users', uid, 'wishlist', item.id), {
            ownerId: uid,
            title: item.title.trim().slice(0, 60),
            price: Math.max(0, Math.min(1000000000, Math.round(item.price || 0))),
            purchased: Boolean(item.purchased),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      }

      await Promise.all(tasks);
      // Clear migrated local cache so we don't prompt repeatedly
      setLocalState((prev) => ({
        ...createCleanSettlementState(),
        theme: prev.theme,
      }));
      return { ok: true, message: `기기 기록 ${tasks.length}건을 계정에 저장했습니다.` };
    } catch (error) {
      reportError(error, OperationType.WRITE, `users/${uid}`);
      return { ok: false, message: '계정 동기화에 실패했습니다.' };
    }
  }, [isCloudMode, uid, profileReadyUid, localState, cloudState, reportError]);

  const exportBackupJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(activeState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `max1-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [activeState]);

  const importBackupJson = useCallback(
    (jsonText: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<SettlementPersistedState>;
        if (!parsed || typeof parsed.records !== 'object') {
          return { ok: false, message: '올바른 백업 파일 형식이 아닙니다.' };
        }
        const nextLocal: SettlementPersistedState = {
          version: 3,
          records: parsed.records || {},
          cardioLogs: Array.isArray(parsed.cardioLogs) ? parsed.cardioLogs : [],
          weightLogs:
            parsed.weightLogs && typeof parsed.weightLogs === 'object' ? parsed.weightLogs : {},
          weightDefaults:
            parsed.weightDefaults && typeof parsed.weightDefaults === 'object'
              ? parsed.weightDefaults
              : {},
          customExercises: Array.isArray(parsed.customExercises) ? parsed.customExercises : [],
          wishlist: Array.isArray(parsed.wishlist) ? parsed.wishlist : [],
          theme: parsed.theme === 'dark' ? 'dark' : activeState.theme,
        };

        if (!isCloudMode || !uid) {
          setLocalState(nextLocal);
          return { ok: true, message: '백업 기록을 불러왔습니다.' };
        }

        // Write imported backup into signed-in account
        void (async () => {
          try {
            const ops: Promise<unknown>[] = [];
            for (const rec of Object.values(nextLocal.records)) {
              if (!DATE_KEY_RE.test(rec.dateKey)) continue;
              const ref = doc(db, 'users', uid, 'settlements', rec.dateKey);
              const mutable = {
                grade: rec.grade,
                amount: GRADE_META[rec.grade].amount,
                companionMemo:
                  rec.grade === 'social' ? (rec.companionMemo || '약속/일정').slice(0, 100) : '',
                updatedAt: serverTimestamp(),
              };
              if (knownSettlementIdsRef.current.has(rec.dateKey)) {
                ops.push(updateDoc(ref, mutable));
              } else {
                ops.push(
                  setDoc(ref, {
                    ownerId: uid,
                    dateKey: rec.dateKey,
                    ...mutable,
                    createdAt: serverTimestamp(),
                  })
                );
              }
            }
            for (const log of nextLocal.cardioLogs) {
              if (!DATE_KEY_RE.test(log.dateKey)) continue;
              const safeId = VALID_ID_RE.test(log.id)
                ? log.id
                : `cd-imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
              const payload: Record<string, unknown> = {
                ownerId: uid,
                dateKey: log.dateKey,
                kind: log.kind,
                minutes: Math.max(1, Math.min(360, Math.round(log.minutes || 1))),
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };
              const speed = clampOptionalNumber(log.speed, 0, 100);
              const incline = clampOptionalNumber(log.incline, 0, 60);
              const distance = clampOptionalNumber(log.distance, 0, 500);
              if (speed !== undefined) payload.speed = speed;
              if (incline !== undefined) payload.incline = incline;
              if (distance !== undefined) payload.distance = distance;
              ops.push(setDoc(doc(db, 'users', uid, 'cardioLogs', safeId), payload));
            }
            for (const [dk, dayMap] of Object.entries(nextLocal.weightLogs)) {
              if (!DATE_KEY_RE.test(dk)) continue;
              for (const [exId, entry] of Object.entries(dayMap)) {
                if (!VALID_ID_RE.test(exId)) continue;
                const entryId = `${dk}__${exId}`;
                const ref = doc(db, 'users', uid, 'weightEntries', entryId);
                const mutable = {
                  checked: Boolean(entry.checked),
                  weightKg: String(entry.weightKg ?? '').slice(0, 20),
                  reps: String(entry.reps ?? '15').slice(0, 20),
                  sets: String(entry.sets ?? '3').slice(0, 20),
                  intensity: entry.intensity || 'mid',
                  updatedAt: serverTimestamp(),
                };
                if (knownWeightEntryIdsRef.current.has(entryId)) {
                  ops.push(updateDoc(ref, mutable));
                } else {
                  ops.push(
                    setDoc(ref, {
                      ownerId: uid,
                      dateKey: dk,
                      exerciseId: exId,
                      ...mutable,
                      createdAt: serverTimestamp(),
                    })
                  );
                }
              }
            }
            await Promise.all(ops);
          } catch (error) {
            reportError(error, OperationType.WRITE, `users/${uid}`);
          }
        })();

        return { ok: true, message: '백업 기록을 계정에 반영하고 있습니다.' };
      } catch {
        return { ok: false, message: 'JSON 파일을 읽지 못했습니다.' };
      }
    },
    [activeState.theme, isCloudMode, uid, reportError]
  );

  const clearAllRecords = useCallback(() => {
    if (!isCloudMode || !uid) {
      setLocalState((prev) => ({
        ...prev,
        records: {},
        cardioLogs: [],
        weightLogs: {},
        wishlist: [],
      }));
      return;
    }

    flushPendingWeightWrites();
    void (async () => {
      try {
        const deletes: Promise<unknown>[] = [];
        for (const dk of Object.keys(cloudState.records)) {
          deletes.push(deleteDoc(doc(db, 'users', uid, 'settlements', dk)));
        }
        for (const c of cloudState.cardioLogs) {
          deletes.push(deleteDoc(doc(db, 'users', uid, 'cardioLogs', c.id)));
        }
        for (const [dk, dayMap] of Object.entries(cloudState.weightLogs)) {
          for (const exId of Object.keys(dayMap)) {
            deletes.push(deleteDoc(doc(db, 'users', uid, 'weightEntries', `${dk}__${exId}`)));
          }
        }
        for (const w of cloudState.wishlist) {
          deletes.push(deleteDoc(doc(db, 'users', uid, 'wishlist', w.id)));
        }
        await Promise.all(deletes);
      } catch (error) {
        reportError(error, OperationType.DELETE, `users/${uid}`);
      }
    })();
  }, [isCloudMode, uid, cloudState, flushPendingWeightWrites, reportError]);

  const localPendingCount = isCloudMode ? countStateItems(localState) : 0;

  return {
    records: activeState.records,
    cardioLogs: activeState.cardioLogs,
    weightLogs: activeState.weightLogs,
    weightDefaults: activeState.weightDefaults,
    customExercises: activeState.customExercises,
    wishlist: activeState.wishlist,
    theme: activeState.theme,
    isCloudMode,
    profileReady: Boolean(uid && profileReadyUid === uid),
    cloudLoading,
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
    addWishlistItem,
    toggleWishlistPurchased,
    deleteWishlistItem,
    uploadLocalRecordsToCloud,
    exportBackupJson,
    importBackupJson,
    clearAllRecords,
  };
}
