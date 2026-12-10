export type SettlementGrade = 'best' | 'second' | 'third' | 'worst' | 'social';

export type BottomTab = 'today' | 'records' | 'workout' | 'money' | 'extra';

export type CardioKind = 'treadmill' | 'incline' | 'stepmill' | 'cycle' | 'outdoor';

export interface CardioLog {
  id: string;
  dateKey: string; // "YYYY-MM-DD"
  kind: CardioKind;
  speed?: number; // km/h (or level for stepmill)
  incline?: number; // % (for incline)
  distance?: number; // km (for treadmill / outdoor)
  minutes: number; // min
  createdAt: string;
}

export const CARDIO_META: Record<
  CardioKind,
  {
    label: string;
    speedLabel: string;
    speedUnit: string;
    hasIncline: boolean;
    hasDistance: boolean;
  }
> = {
  treadmill: {
    label: '트레드밀',
    speedLabel: '속도',
    speedUnit: 'km/h',
    hasIncline: false,
    hasDistance: true,
  },
  incline: {
    label: '인클라인',
    speedLabel: '속도',
    speedUnit: 'km/h',
    hasIncline: true,
    hasDistance: false,
  },
  stepmill: {
    label: '스텝밀',
    speedLabel: '속도',
    speedUnit: 'Lv',
    hasIncline: false,
    hasDistance: false,
  },
  cycle: {
    label: '사이클',
    speedLabel: '속도',
    speedUnit: 'km/h',
    hasIncline: false,
    hasDistance: false,
  },
  outdoor: {
    label: '야외',
    speedLabel: '속도',
    speedUnit: 'km/h',
    hasIncline: false,
    hasDistance: true,
  },
};

export type MuscleGroup = 'legs' | 'shoulders' | 'back' | 'chest';

export type WeightIntensity = 'low' | 'mid' | 'high';

export interface WeightExerciseDef {
  id: string;
  group: MuscleGroup;
  name: string;
}

export interface WeightExerciseEntry {
  exerciseId: string;
  checked: boolean;
  weightKg: string; // string for clean empty/decimal editing
  reps: string;
  sets: string;
  intensity: WeightIntensity;
}

/** Map of dateKey -> Map of exerciseId -> WeightExerciseEntry */
export type WeightLogsByDate = Record<string, Record<string, WeightExerciseEntry>>;

/** Remembered defaults per exerciseId so checking off next time is 1-tap */
export type WeightDefaultsById = Record<
  string,
  Omit<WeightExerciseEntry, 'exerciseId' | 'checked'>
>;

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  legs: '하체',
  shoulders: '어깨',
  back: '등',
  chest: '가슴',
};

export const MUSCLE_GROUPS: MuscleGroup[] = ['legs', 'shoulders', 'back', 'chest'];

export const INTENSITY_LABELS: Record<WeightIntensity, string> = {
  low: '하',
  mid: '중',
  high: '상',
};

export const DEFAULT_WEIGHT_EXERCISES: WeightExerciseDef[] = [
  // 하체
  { id: 'ex-lunge', group: 'legs', name: '런지' },
  { id: 'ex-hip-adduction', group: 'legs', name: '힙 어덕션(허벅지 안쪽)' },
  { id: 'ex-deadlift', group: 'legs', name: '데드리프트' },
  { id: 'ex-leg-extension', group: 'legs', name: '레그 익스텐션' },
  { id: 'ex-squat', group: 'legs', name: '스쿼트' },
  { id: 'ex-hip-thrust', group: 'legs', name: '힙 쓰러스트' },
  // 어깨
  { id: 'ex-reverse-fly', group: 'shoulders', name: '리버스 플라이' },
  { id: 'ex-dumbbell-shoulder-press', group: 'shoulders', name: '덤벨 숄더 프레스' },
  { id: 'ex-lateral-raise', group: 'shoulders', name: '레터럴 레이즈' },
  // 등
  { id: 'ex-lat-pulldown', group: 'back', name: '랫풀다운' },
  { id: 'ex-seated-row', group: 'back', name: '시티드 로우' },
  { id: 'ex-assist-pullup', group: 'back', name: '어시스트 풀업' },
  // 가슴
  { id: 'ex-incline-press', group: 'chest', name: '인클라인 프레스' },
  { id: 'ex-assist-dips', group: 'chest', name: '어시스트 딥스' },
  { id: 'ex-chest-press', group: 'chest', name: '체스트 프레스' },
];

export interface WishlistItem {
  id: string;
  title: string;
  price: number;
  purchased: boolean;
  createdAt: string;
}

export interface DailySettlement {
  dateKey: string; // "YYYY-MM-DD"
  grade: SettlementGrade;
  amount: number; // +20000, +10000, -10000, 0
  companionMemo?: string; // only for 'social'
  wittyQuote: string;
  updatedAt: string;
}

export type SettlementsByDate = Record<string, DailySettlement>;

export interface SettlementPersistedState {
  version: number;
  records: SettlementsByDate;
  cardioLogs: CardioLog[];
  weightLogs: WeightLogsByDate;
  weightDefaults: WeightDefaultsById;
  customExercises: WeightExerciseDef[];
  wishlist: WishlistItem[];
  theme: 'light' | 'dark';
}

export interface GradeMeta {
  grade: SettlementGrade;
  label: string;
  condition: string;
  amount: number;
  shortAmount: string;
  /** Pure monochrome analog stamp styling for calendar cells */
  cellClass: string;
  cellSubtleText: string;
  /** Monochrome badge styling for detail card */
  stampBoxClass: string;
}

export const GRADE_META: Record<SettlementGrade, GradeMeta> = {
  best: {
    grade: 'best',
    label: '최선',
    condition: '운동 + 단식',
    amount: 20000,
    shortAmount: '+2만',
    cellClass:
      'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]',
    cellSubtleText: 'text-white/80 dark:text-[#111111]/80',
    stampBoxClass:
      'bg-[#111111] text-white border-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] dark:border-[#F2F1EC]',
  },
  second: {
    grade: 'second',
    label: '차선',
    condition: '운동 X + 단식',
    amount: 10000,
    shortAmount: '+1만',
    cellClass:
      'bg-white text-[#111111] border-[#111111] border-2 dark:bg-[#191919] dark:text-[#F2F1EC] dark:border-[#F2F1EC]',
    cellSubtleText: 'text-neutral-700 dark:text-neutral-300',
    stampBoxClass:
      'bg-white text-[#111111] border-2 border-[#111111] dark:bg-[#191919] dark:text-[#F2F1EC] dark:border-[#F2F1EC]',
  },
  third: {
    grade: 'third',
    label: '차악',
    condition: '운동 + 단식 X',
    amount: -10000,
    shortAmount: '-1만',
    cellClass:
      'pixel-dither-light text-[#111111] border-[#444444] dark:text-[#F2F1EC] dark:border-neutral-500',
    cellSubtleText: 'text-neutral-700 dark:text-neutral-300',
    stampBoxClass:
      'pixel-dither-light text-[#111111] border border-[#111111] dark:text-[#F2F1EC] dark:border-neutral-400',
  },
  worst: {
    grade: 'worst',
    label: '최악',
    condition: '운동 X + 단식 X',
    amount: -20000,
    shortAmount: '-2만',
    cellClass:
      'pixel-hatch-dark text-white border-[#111111] dark:text-[#F2F1EC] dark:border-neutral-400',
    cellSubtleText: 'text-white/80 dark:text-neutral-300',
    stampBoxClass:
      'pixel-hatch-dark text-white border border-[#111111] dark:text-[#F2F1EC] dark:border-neutral-400',
  },
  social: {
    grade: 'social',
    label: '일정',
    condition: '혼자가 아니었음 (약속/일정)',
    amount: 0,
    shortAmount: '0원',
    cellClass:
      'bg-[#EFECE5] text-[#222222] border-dashed border-[#666666] dark:bg-[#1F1F1F] dark:text-neutral-200 dark:border-neutral-500',
    cellSubtleText: 'text-neutral-600 dark:text-neutral-400',
    stampBoxClass:
      'bg-[#EFECE5] text-[#111111] border border-dashed border-[#111111] dark:bg-[#1F1F1F] dark:text-neutral-200 dark:border-neutral-400',
  },
};

export const SOLO_GRADES: SettlementGrade[] = ['best', 'second', 'third', 'worst'];
export const ALL_GRADES: SettlementGrade[] = ['best', 'second', 'third', 'worst', 'social'];

export const COMPANION_PRESETS = ['대학 동기', '가족 외식', '팀 회식', '친구 모임'];

export function pickWittyMessage(): string {
  return '';
}
