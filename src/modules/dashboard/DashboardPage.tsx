import { useState } from 'react';

import { useNow } from '@/hooks/useNow';
import { useToast } from '@/hooks/useToast';
import { useFinance } from '@/modules/finance/hooks/useFinance';
import { useHabits } from '@/modules/habits/hooks/useHabits';
import { useScheduleEvents } from '@/modules/schedule/hooks/useScheduleEvents';
import { useTasks } from '@/modules/tasks/hooks/useTasks';
import { formatFinanceDate } from '@/services/finance/datetime';
import type { RecurringPayment } from '@/services/finance/types';
import type { Task } from '@/services/tasks/types';

import { DashboardHero } from './components/DashboardHero';
import { FocusTodayWidget } from './components/FocusTodayWidget';
import { HabitsTodayWidget } from './components/HabitsTodayWidget';
import { ScheduleTodayWidget } from './components/ScheduleTodayWidget';
import { UpcomingPaymentsWidget } from './components/UpcomingPaymentsWidget';
import {
  getFocusTaskCount,
  getHabitTodayProgress,
  getTodayHabitStates,
  getTodayOccurrences,
  getUpcomingPayments,
} from './utils';

/**
 * Дашборд — стартовая страница приложения.
 * Собирает данные расписания, задач, привычек и финансов на сегодня
 * и позволяет отмечать выполнение, не переходя в модули.
 */
export function DashboardPage() {
  const schedule = useScheduleEvents();
  const tasks = useTasks();
  const habits = useHabits();
  const finance = useFinance();
  const { notify } = useToast();
  const now = useNow(30_000);

  const [processingPaymentId, setProcessingPaymentId] = useState<string | null>(null);

  const todayOccurrences = getTodayOccurrences(schedule.events, now);
  const focusCount = getFocusTaskCount(tasks.tasks, now);
  const habitStates = getTodayHabitStates(habits.habits, habits.entries, now);
  const habitProgress = getHabitTodayProgress(habitStates);
  const upcomingPayments = getUpcomingPayments(finance.payments, now);
  const isLoading =
    schedule.isLoading || tasks.isLoading || habits.isLoading || finance.isLoading;

  const handleToggleTask = (task: Task): void => {
    void tasks.toggleTaskCompletion(task);
  };

  const handleToggleHabit = (habitId: string, date: string): void => {
    void habits.toggleEntry(habitId, date);
  };

  const handleMarkPaid = async (payment: RecurringPayment): Promise<void> => {
    setProcessingPaymentId(payment.id);
    const saved = await finance.markPaymentPaid(payment);
    setProcessingPaymentId(null);

    if (!saved) {
      return;
    }

    notify({
      variant: 'success',
      title: 'Оплата отмечена',
      description: `${saved.title} · следующее списание ${formatFinanceDate(saved.nextPaymentDate)}`,
    });
  };

  return (
    <>
      <DashboardHero
        now={now}
        eventsCount={todayOccurrences.length}
        focusCount={focusCount}
        habitsDone={habitProgress.done}
        habitsTotal={habitProgress.total}
        paymentsCount={upcomingPayments.length}
        isLoading={isLoading}
      />

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <ScheduleTodayWidget events={schedule.events} now={now} isLoading={schedule.isLoading} />

        <FocusTodayWidget
          tasks={tasks.tasks}
          now={now}
          isLoading={tasks.isLoading}
          onToggle={handleToggleTask}
        />

        <HabitsTodayWidget
          habits={habits.habits}
          entries={habits.entries}
          now={now}
          isLoading={habits.isLoading}
          onToggle={handleToggleHabit}
        />

        <UpcomingPaymentsWidget
          payments={finance.payments}
          now={now}
          isLoading={finance.isLoading}
          processingId={processingPaymentId}
          onMarkPaid={(payment) => void handleMarkPaid(payment)}
        />
      </div>
    </>
  );
}

