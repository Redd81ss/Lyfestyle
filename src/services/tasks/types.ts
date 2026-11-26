/** Приоритет задачи — влияет на сортировку и цветовую метку. */
export type TaskPriority = 'low' | 'medium' | 'high';

/** Периодичность рутины: ежедневная сбрасывается в полночь, еженедельная — в понедельник. */
export type RoutinePeriod = 'daily' | 'weekly';

/** Разовое напоминание обычной задачи на конкретные дату и время. */
export interface OnceTaskReminder {
  mode: 'once';
  /** Дата напоминания, 'yyyy-MM-dd'. */
  date: string;
  /** Время напоминания, 'HH:mm'. */
  time: string;
}

/** Напоминание рутины: повторяется в каждый период её выполнения. */
export interface RoutineTaskReminder {
  mode: 'period';
  /** Время напоминания, 'HH:mm'. */
  time: string;
}

export type TaskReminder = OnceTaskReminder | RoutineTaskReminder;

/**
 * Задача или рутина.
 * Состояние рутины не хранится флагом «выполнено»: оно вычисляется из
 * completedPeriod и текущего периода, поэтому сброс происходит автоматически.
 */
export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: TaskPriority;
  /** null — обычная задача, иначе рутина с автосбросом. */
  routine: RoutinePeriod | null;
  /** Дедлайн обычной задачи, 'yyyy-MM-dd'; у рутины всегда null. */
  deadline: string | null;
  /** Выполнение обычной задачи. У рутин всегда false. */
  isDone: boolean;
  /** Ключ периода последнего выполнения рутины: 'yyyy-MM-dd' или 'yyyy-Www'. */
  completedPeriod: string | null;
  reminder: TaskReminder | null;
  /** ISO-момент выполнения обычной задачи. */
  completedAt: string | null;
  /** Блок расписания, созданный из задачи. */
  scheduleEventId: string | null;
  /** Момент созданного блока расписания: 'yyyy-MM-ddTHH:mm'. */
  scheduledFor: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Данные формы задачи (без служебных полей репозитория). */
export type TaskInput = Omit<Task, 'id' | 'createdAt' | 'updatedAt'>;

/** Этап (подзадача) долгосрочной цели. */
export interface GoalStep {
  id: string;
  title: string;
  done: boolean;
}

/** Долгосрочная цель с прогрессом от выполненных этапов. */
export interface Goal {
  id: string;
  title: string;
  description: string;
  /** Желаемая дата достижения, 'yyyy-MM-dd', или null. */
  deadline: string | null;
  steps: GoalStep[];
  createdAt: string;
  updatedAt: string;
}

/** Данные формы цели (без служебных полей репозитория). */
export type GoalInput = Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>;

export interface GoalProgress {
  doneSteps: number;
  totalSteps: number;
  /** Процент выполнения 0–100, округлённый до целого. */
  percent: number;
}
