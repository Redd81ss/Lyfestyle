/** Цель привычки: каждый день или N раз в неделю. */
export type HabitGoalType = 'daily' | 'weekly';

/** Пресет иконки привычки из каталога. */
export type HabitIconId =
  | 'water'
  | 'sport'
  | 'reading'
  | 'meditation'
  | 'sleep'
  | 'walk'
  | 'nutrition'
  | 'bike'
  | 'journal'
  | 'language'
  | 'health';

/** Пресет цвета привычки из каталога. */
export type HabitColorId =
  | 'blue'
  | 'emerald'
  | 'violet'
  | 'orange'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'slate';

/** Единица измерения серии: дни для ежедневной цели, недели для «N раз в неделю». */
export type HabitStreakUnit = 'days' | 'weeks';

export interface HabitGoal {
  type: HabitGoalType;
  /** Сколько выполнений нужно за неделю; для ежедневной цели всегда 7. */
  timesPerWeek: number;
}

export interface Habit {
  id: string;
  title: string;
  icon: HabitIconId;
  color: HabitColorId;
  goal: HabitGoal;
  /** Время ежедневного напоминания 'HH:mm' или null, если напоминание выключено. */
  reminderTime: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Данные формы привычки (без служебных полей репозитория). */
export type HabitInput = Omit<Habit, 'id' | 'createdAt' | 'updatedAt'>;

/** Отметка выполнения привычки за конкретный день. */
export interface HabitEntry {
  id: string;
  habitId: string;
  /** Дата отметки, 'yyyy-MM-dd'. */
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface HabitStats {
  /** Текущая серия: дни подряд или недели подряд с выполненной целью. */
  currentStreak: number;
  bestStreak: number;
  streakUnit: HabitStreakUnit;
  /** Процент выполнения за текущий месяц, 0–100. */
  monthPercent: number;
  monthDone: number;
  monthTarget: number;
  totalCompletions: number;
  todayDone: boolean;
  /** Прогресс текущей календарной недели. */
  weekDone: number;
  weekTarget: number;
}

export interface HabitToggleResult {
  habitId: string;
  date: string;
  /** true — отметка поставлена, false — снята. */
  completed: boolean;
}
