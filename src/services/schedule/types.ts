/** Периодичность повторения события расписания. */
export type RepeatRule = 'none' | 'daily' | 'weekdays' | 'weekly' | 'monthly';

/** Категория события — определяет цветовую метку на таймлайне. */
export type ScheduleCategoryId = 'work' | 'personal' | 'health' | 'study' | 'rest' | 'other';

/** За сколько минут до начала напоминать; 0 — в момент начала. */
export type ReminderMinutes = 0 | 5 | 15 | 30;

/**
 * Временной блок расписания.
 * Время хранится как локальные строки, чтобы данные переживали импорт/экспорт
 * без сдвигов часовых поясов.
 */
export interface ScheduleEvent {
  id: string;
  title: string;
  /** Дата первого (или единственного) вхождения, 'yyyy-MM-dd'. */
  date: string;
  /** Время начала, 'HH:mm'. */
  startTime: string;
  /** Время окончания, 'HH:mm'. Всегда позже времени начала. */
  endTime: string;
  description: string;
  category: ScheduleCategoryId;
  repeat: RepeatRule;
  /** null — напоминание для события отключено. */
  reminderMinutes: ReminderMinutes | null;
  createdAt: string;
  updatedAt: string;
}

/** Данные формы события (без служебных полей репозитория). */
export type ScheduleEventInput = Omit<ScheduleEvent, 'id' | 'createdAt' | 'updatedAt'>;

/** Конкретное вхождение события в календаре (с учётом повторений). */
export interface ScheduleOccurrence {
  /** Уникальный ключ: id события + дата вхождения. */
  key: string;
  event: ScheduleEvent;
  start: Date;
  end: Date;
}
