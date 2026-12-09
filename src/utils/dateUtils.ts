export const WEEKDAY_SUN_FIRST = ['일', '월', '화', '수', '목', '금', '토'] as const;

/** Routine tracking start date: 2026-12-08 (Dec 1-7 intentionally left blank) */
export const TRACKING_START_DATE = '2026-12-08';

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Resolve today's YYYY-MM-DD in Korea Standard Time (Asia/Seoul) */
export function getTodayKey(): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // Fallback to local clock
  }
  return toDateKey(new Date());
}

export function isPreStartDec2026(dateKey: string): boolean {
  return dateKey >= '2026-12-01' && dateKey < TRACKING_START_DATE;
}

export function formatKoreanDateWithYear(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY_SUN_FIRST[d.getDay()]})`;
}

export function formatKoreanMonthDay(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY_SUN_FIRST[d.getDay()]})`;
}

export function formatKoreanYearMonth(year: number, monthIndex: number): string {
  return `${year}년 ${monthIndex + 1}월`;
}

export function getMonthPrefix(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function getShortWeekday(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return WEEKDAY_SUN_FIRST[d.getDay()];
}

/** Sunday-start week range (resets every Sunday) containing the given dateKey */
export function getSundayWeekRange(dateKey: string): {
  startKey: string;
  endKey: string;
  label: string;
} {
  const base = parseDateKey(dateKey);
  const start = new Date(base);
  start.setDate(base.getDate() - base.getDay()); // Back to Sunday (0)
  const end = new Date(start);
  end.setDate(start.getDate() + 6); // Saturday (6)

  const startKey = toDateKey(start);
  const endKey = toDateKey(end);
  const label = `${start.getMonth() + 1}.${String(start.getDate()).padStart(2, '0')}(일) ~ ${
    end.getMonth() + 1
  }.${String(end.getDate()).padStart(2, '0')}(토)`;
  return { startKey, endKey, label };
}

/** Return 35 or 42 Sunday-start calendar cells for a 7-column Korean calendar */
export function getSundayStartCalendarCells(
  year: number,
  monthIndex: number
): { dateKey: string; dayNumber: number; inCurrentMonth: boolean; weekday: number }[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = firstOfMonth.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalSlots = startOffset + daysInMonth <= 35 ? 35 : 42;

  const startDate = new Date(year, monthIndex, 1 - startOffset);
  return Array.from({ length: totalSlots }, (_, idx) => {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + idx);
    return {
      dateKey: toDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
      weekday: d.getDay(),
    };
  });
}

export function formatSignedKRW(amount: number): string {
  if (amount > 0) {
    return `+${amount.toLocaleString('ko-KR')}원`;
  }
  if (amount < 0) {
    return `-${Math.abs(amount).toLocaleString('ko-KR')}원`;
  }
  return '0원';
}

export function formatTotalKRW(amount: number): string {
  if (amount < 0) {
    return `-${Math.abs(amount).toLocaleString('ko-KR')}원`;
  }
  return `${amount.toLocaleString('ko-KR')}원`;
}
