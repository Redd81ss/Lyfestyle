import { useEffect, type ReactNode } from 'react';

import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import {
  formatMoney,
  getFinanceCategory,
  getPaymentReminderLeadText,
} from '@/services/finance/catalog';
import { formatFinanceDate } from '@/services/finance/datetime';
import {
  FinanceReminderScheduler,
  type FinanceReminderEvent,
} from '@/services/finance/reminderScheduler';
import { getHabitGoalLabel } from '@/services/habits/catalog';
import {
  HabitReminderScheduler,
  type HabitReminderEvent,
} from '@/services/habits/reminderScheduler';
import { showNotification } from '@/services/notifications/notificationService';
import { getScheduleCategory, getReminderLeadText } from '@/services/schedule/catalog';
import { formatTimeRange } from '@/services/schedule/datetime';
import { ScheduleReminderScheduler, type ScheduleReminder } from '@/services/schedule/reminderScheduler';
import { formatTaskDeadlineDate, getTaskPriority } from '@/services/tasks/catalog';
import {
  TaskReminderScheduler,
  type TaskReminderEvent,
} from '@/services/tasks/reminderScheduler';

const MAX_NOTIFICATION_DESCRIPTION = 140;

/**
 * Фоновые планировщики напоминаний расписания, задач, привычек и регулярных списаний.
 * Пока приложение открыто, раз в 20 секунд проверяют данные,
 * а на наступившее напоминание отправляют системное уведомление
 * (через активный Service Worker или Notification API) и внутренний тост.
 * Клик по уведомлению открывает соответствующий раздел приложения.
 */
export function ReminderProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { notify } = useToast();
  const remindersEnabled = settings.notifications.remindersEnabled;

  useEffect(() => {
    if (!remindersEnabled) {
      return undefined;
    }

    const handleReminder = (reminder: ScheduleReminder): void => {
      const { event, start, end, minutesBefore } = reminder;
      const category = getScheduleCategory(event.category);
      const lead = getReminderLeadText(minutesBefore);
      const timeRange = formatTimeRange(start, end);
      const description = event.description
        ? ` ${event.description.slice(0, MAX_NOTIFICATION_DESCRIPTION)}`
        : '';

      void showNotification(`Расписание: ${event.title}`, {
        body: `${lead}. ${timeRange} · ${category.label}.${description}`,
        tag: reminder.key,
        url: '/#/schedule',
      });

      notify({
        variant: 'info',
        title: `Напоминание: ${event.title}`,
        description: `${lead} · ${timeRange} · ${category.label}`,
      });
    };

    const scheduler = new ScheduleReminderScheduler({ onReminder: handleReminder });
    scheduler.start();

    return () => scheduler.stop();
  }, [remindersEnabled, notify]);

  useEffect(() => {
    if (!remindersEnabled) {
      return undefined;
    }

    const handleTaskReminder = (reminder: TaskReminderEvent): void => {
      const { task, key } = reminder;
      const priority = getTaskPriority(task.priority);
      const kindLabel = task.routine ? 'Рутина' : 'Задача';
      const parts = [kindLabel, `Приоритет: ${priority.label.toLowerCase()}`];

      if (task.deadline) {
        parts.push(`Дедлайн: ${formatTaskDeadlineDate(task.deadline)}`);
      }

      const body = parts.join(' · ');

      void showNotification(`${kindLabel}: ${task.title}`, {
        body,
        tag: key,
        url: '/#/tasks',
      });

      notify({
        variant: 'info',
        title: `Напоминание: ${task.title}`,
        description: body,
      });
    };

    const scheduler = new TaskReminderScheduler({ onReminder: handleTaskReminder });
    scheduler.start();

    return () => scheduler.stop();
  }, [remindersEnabled, notify]);

  useEffect(() => {
    if (!remindersEnabled) {
      return undefined;
    }

    const handleHabitReminder = (reminder: HabitReminderEvent): void => {
      const { habit, key } = reminder;
      const body = `Привычка ещё не выполнена сегодня · ${getHabitGoalLabel(habit.goal).toLowerCase()}`;

      void showNotification(`Привычка: ${habit.title}`, {
        body,
        tag: key,
        url: '/#/habits',
      });

      notify({
        variant: 'info',
        title: `Привычка: ${habit.title}`,
        description: 'Отметьте выполнение, чтобы сохранить серию.',
      });
    };

    const scheduler = new HabitReminderScheduler({ onReminder: handleHabitReminder });
    scheduler.start();

    return () => scheduler.stop();
  }, [remindersEnabled, notify]);

  useEffect(() => {
    if (!remindersEnabled) {
      return undefined;
    }

    const handleFinanceReminder = (reminder: FinanceReminderEvent): void => {
      const { payment, daysLeft, key } = reminder;
      const lead = getPaymentReminderLeadText(daysLeft);
      const category = getFinanceCategory(payment.category);
      const body = `${lead}. ${formatMoney(payment.amount, payment.currency)} · ${category.label} · ${formatFinanceDate(payment.nextPaymentDate)}`;

      void showNotification(`Списание: ${payment.title}`, {
        body,
        tag: key,
        url: '/#/finance',
      });

      notify({
        variant: daysLeft <= 0 ? 'error' : 'info',
        title: `Списание: ${payment.title}`,
        description: body,
      });
    };

    const scheduler = new FinanceReminderScheduler({ onReminder: handleFinanceReminder });
    scheduler.start();

    return () => scheduler.stop();
  }, [remindersEnabled, notify]);

  return <>{children}</>;
}
