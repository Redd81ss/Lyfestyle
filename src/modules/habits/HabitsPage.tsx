import { useMemo, useState } from 'react';
import { addMonths, addWeeks, startOfMonth } from 'date-fns';
import { Activity, CalendarCheck, CalendarDays, Flame, Plus, Trash2 } from 'lucide-react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useNow } from '@/hooks/useNow';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import { pluralize } from '@/lib/format';
import { getHabitGoalLabel } from '@/services/habits/catalog';
import { getHabitWeekDates, startOfHabitWeek } from '@/services/habits/datetime';
import { getHabitEntryKey, toHabitInput } from '@/services/habits/habitService';
import { calculateHabitStats } from '@/services/habits/statistics';
import type { Habit, HabitInput, HabitStats } from '@/services/habits/types';
import type { SelectOption } from '@/types';

import { HabitForm } from './components/HabitForm';
import { HabitMonthHeatmap } from './components/HabitMonthHeatmap';
import { HabitPeriodNav } from './components/HabitPeriodNav';
import { HabitReminderBanner } from './components/HabitReminderBanner';
import { HabitStatsList } from './components/HabitStatsList';
import { HabitWeekMatrix } from './components/HabitWeekMatrix';
import { useHabits } from './hooks/useHabits';
import {
  createHabitDraft,
  formatHabitMonthTitle,
  formatHabitWeekRange,
  getTodayHabitProgress,
} from './utils';

type HabitsView = 'week' | 'month' | 'stats';

const VIEW_OPTIONS: SelectOption<HabitsView>[] = [
  { value: 'week', label: 'Неделя', icon: CalendarDays },
  { value: 'month', label: 'Месяц', icon: CalendarCheck },
  { value: 'stats', label: 'Статистика', icon: Flame },
];

type HabitEditorState =
  | { mode: 'create'; initial: HabitInput }
  | { mode: 'edit'; habit: Habit; initial: HabitInput };

export function HabitsPage() {
  const habitsApi = useHabits();
  const { settings, setNotificationsEnabled } = useSettings();
  const notification = useNotificationPermission();
  const { notify } = useToast();
  const now = useNow(60_000);

  const [view, setView] = useState<HabitsView>('week');
  const [weekOffset, setWeekOffset] = useState(0);
  const [monthOffset, setMonthOffset] = useState(0);
  const [editor, setEditor] = useState<HabitEditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Habit | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);

  const remindersEnabled = settings.notifications.remindersEnabled;
  const currentWeekStart = useMemo(() => startOfHabitWeek(now), [now]);
  const weekStart = useMemo(
    () => addWeeks(currentWeekStart, weekOffset),
    [currentWeekStart, weekOffset],
  );
  const weekDays = useMemo(() => getHabitWeekDates(weekStart), [weekStart]);
  const month = useMemo(() => addMonths(startOfMonth(now), monthOffset), [now, monthOffset]);
  const completedKeys = useMemo(
    () =>
      new Set(
        habitsApi.entries.map((entry) => getHabitEntryKey(entry.habitId, entry.date)),
      ),
    [habitsApi.entries],
  );
  const statsById = useMemo(() => {
    const map: Record<string, HabitStats> = {};
    habitsApi.habits.forEach((habit) => {
      map[habit.id] = calculateHabitStats(habit, habitsApi.entries, now);
    });
    return map;
  }, [habitsApi.habits, habitsApi.entries, now]);

  const todayProgress = getTodayHabitProgress(habitsApi.habits, habitsApi.entries, now);
  const averageMonthPercent =
    habitsApi.habits.length === 0
      ? 0
      : Math.round(
          habitsApi.habits.reduce(
            (total, habit) => total + statsById[habit.id].monthPercent,
            0,
          ) / habitsApi.habits.length,
        );

  const openCreate = (): void => {
    setEditor({ mode: 'create', initial: createHabitDraft() });
  };

  const openEdit = (habit: Habit): void => {
    setEditor({ mode: 'edit', habit, initial: toHabitInput(habit) });
  };

  const handleSubmit = async (input: HabitInput): Promise<void> => {
    if (!editor) {
      return;
    }

    if (editor.mode === 'edit') {
      const saved = await habitsApi.updateHabit(editor.habit.id, input);

      if (!saved) {
        return;
      }

      setEditor(null);
      notify({ variant: 'success', title: 'Привычка обновлена', description: saved.title });
      return;
    }

    const created = await habitsApi.createHabit(input);

    if (!created) {
      return;
    }

    setEditor(null);
    notify({
      variant: 'success',
      title: 'Привычка создана',
      description: `${created.title} · ${getHabitGoalLabel(created.goal).toLowerCase()}`,
    });
  };

  const handleToggle = (habit: Habit, date: string): void => {
    void habitsApi.toggleEntry(habit.id, date);
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    const removed = await habitsApi.removeHabit(pendingDelete.id);
    setIsDeleting(false);

    if (!removed) {
      return;
    }

    notify({
      variant: 'success',
      title: 'Привычка удалена',
      description: pendingDelete.title,
    });
    setPendingDelete(null);
  };

  const handleEnableReminders = async (): Promise<void> => {
    setIsEnabling(true);

    try {
      if (!notification.isGranted && notification.isSupported) {
        await notification.request();
      }

      setNotificationsEnabled(true);
      notify({
        variant: 'success',
        title: 'Напоминания включены',
        description:
          'Планировщик проверяет привычки каждые 20 секунд, пока вкладка открыта.',
      });
    } finally {
      setIsEnabling(false);
    }
  };

  const handleRequestPermission = async (): Promise<void> => {
    setIsEnabling(true);

    try {
      const next = await notification.request();

      notify(
        next === 'granted'
          ? {
              variant: 'success',
              title: 'Уведомления разрешены',
              description: 'Системные напоминания появятся, даже если вкладка свёрнута.',
            }
          : {
              variant: 'error',
              title: 'Разрешение не выдано',
              description: 'Проверьте настройки уведомлений для этого сайта в браузере.',
            },
      );
    } finally {
      setIsEnabling(false);
    }
  };

  const section =
    view === 'week'
      ? {
          title: 'Матрица недели',
          description:
            'Отмечайте выполнение одним кликом: прошлые дни можно заполнить, будущие закрыты.',
          badge: `${todayProgress.done} из ${todayProgress.total} сегодня`,
        }
      : view === 'month'
        ? {
            title: 'Календарь месяца',
            description: 'Heatmap в стиле GitHub: цвет привычки показывает выполненные дни.',
            badge: `${averageMonthPercent}% в среднем`,
          }
        : {
            title: 'Статистика привычек',
            description: 'Текущая и лучшая серии, а также процент выполнения за месяц.',
            badge: `${habitsApi.habits.length} ${pluralize(
              habitsApi.habits.length,
              'привычка',
              'привычки',
              'привычек',
            )}`,
          };

  const sectionHeader = (
    <div className="app-section-head flex flex-wrap items-start justify-between gap-2 border-b border-line">
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold text-ink">{section.title}</h2>
        <p className="mt-0.5 max-w-2xl text-[12px] leading-snug text-ink-muted">
          {section.description}
        </p>
      </div>
      <StatusBadge tone="accent">{section.badge}</StatusBadge>
    </div>
  );

  const loadingBlock = (
    <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">
      Загружаем привычки…
    </p>
  );

  const emptyBlock = (
    <div className="px-4 py-8">
      <EmptyState
        icon={Activity}
        title="Привычек пока нет"
        description="Создайте первую привычку: выберите иконку, цвет, цель и время напоминания."
        action={
          <Button variant="primary" size="sm" icon={Plus} onClick={openCreate}>
            Добавить привычку
          </Button>
        }
      />
    </div>
  );

  return (
    <>
      <PageHeader
        title="Трекер привычек"
        description="Матрица недели, heatmap месяца, серии без пропусков и напоминания в выбранное время."
        badge={
          habitsApi.habits.length > 0 ? (
            <StatusBadge tone="accent">
              Сегодня: {todayProgress.done} из {todayProgress.total}
            </StatusBadge>
          ) : undefined
        }
        actions={
          <Button variant="primary" icon={Plus} onClick={openCreate}>
            Новая привычка
          </Button>
        }
      />

      <HabitReminderBanner
        remindersEnabled={remindersEnabled}
        permission={notification.permission}
        isRequesting={isEnabling}
        onEnable={() => void handleEnableReminders()}
        onRequestPermission={() => void handleRequestPermission()}
      />

      <div className="mt-3">
        <SegmentedControl
          label="Раздел привычек"
          value={view}
          options={VIEW_OPTIONS}
          onChange={setView}
          className="w-full sm:w-auto"
        />
      </div>

      {view === 'stats' ? (
        <>
          <Card className="mt-3">{sectionHeader}</Card>

          {habitsApi.isLoading ? (
            <Card className="mt-3">{loadingBlock}</Card>
          ) : habitsApi.habits.length === 0 ? (
            <Card className="mt-3">{emptyBlock}</Card>
          ) : (
            <div className="mt-3">
              <HabitStatsList habits={habitsApi.habits} statsById={statsById} onEdit={openEdit} />
            </div>
          )}
        </>
      ) : (
        <Card className="mt-3 overflow-hidden">
          {sectionHeader}

          {view === 'week' ? (
            <HabitPeriodNav
              label={formatHabitWeekRange(weekDays)}
              hint="Неделя начинается с понедельника. Отметка сохраняется сразу."
              isCurrent={weekOffset === 0}
              resetLabel="Текущая неделя"
              onPrev={() => setWeekOffset((offset) => offset - 1)}
              onNext={() => setWeekOffset((offset) => Math.min(0, offset + 1))}
              onReset={() => setWeekOffset(0)}
            />
          ) : (
            <HabitPeriodNav
              label={formatHabitMonthTitle(month)}
              hint="Цвет ячейки — отметка выполнения. Сегодняшний день выделен контуром."
              isCurrent={monthOffset === 0}
              resetLabel="Текущий месяц"
              onPrev={() => setMonthOffset((offset) => offset - 1)}
              onNext={() => setMonthOffset((offset) => Math.min(0, offset + 1))}
              onReset={() => setMonthOffset(0)}
            />
          )}

          {habitsApi.isLoading ? (
            loadingBlock
          ) : habitsApi.habits.length === 0 ? (
            emptyBlock
          ) : view === 'week' ? (
            <HabitWeekMatrix
              habits={habitsApi.habits}
              days={weekDays}
              today={now}
              completedKeys={completedKeys}
              statsById={statsById}
              onToggle={handleToggle}
              onEdit={openEdit}
            />
          ) : (
            <>
              <HabitMonthHeatmap
                habits={habitsApi.habits}
                month={month}
                today={now}
                completedKeys={completedKeys}
                statsById={statsById}
                onToggle={handleToggle}
                onEdit={openEdit}
              />

              <div className="app-section-pad flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line py-2.5 text-[10.5px] text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-3 rounded-[3px] bg-subtle" aria-hidden />
                  Нет отметки
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="size-3 rounded-[3px]"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    aria-hidden
                  />
                  Заполненная ячейка — выполнено
                </span>
                <span>Нажмите на день, чтобы поставить или снять отметку.</span>
              </div>
            </>
          )}
        </Card>
      )}

      {editor ? (
        <HabitForm
          mode={editor.mode}
          initial={editor.initial}
          onClose={() => setEditor(null)}
          onSubmit={handleSubmit}
          onDelete={
            editor.mode === 'edit'
              ? () => {
                  setPendingDelete(editor.habit);
                  setEditor(null);
                }
              : undefined
          }
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Удалить привычку?"
        description="Действие нельзя отменить."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Отмена
            </Button>
            <Button
              variant="danger"
              icon={Trash2}
              onClick={() => void handleConfirmDelete()}
              disabled={isDeleting}
            >
              {isDeleting ? 'Удаляем…' : 'Удалить'}
            </Button>
          </>
        }
      >
        {pendingDelete ? (
          <div className="space-y-2 text-[12.5px] leading-snug text-ink-soft">
            <p className="text-[13px] font-medium text-ink">{pendingDelete.title}</p>
            <p className="text-warning">
              Все отметки и статистика привычки тоже будут удалены.
            </p>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
