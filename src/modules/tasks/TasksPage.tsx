import { useState } from 'react';
import { ListChecks, Plus, Repeat, Target, Trash2 } from 'lucide-react';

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
import { createScheduleEvent } from '@/services/schedule/scheduleService';
import { storageAdapter } from '@/services/storage';
import { formatTaskDeadlineDate, formatTaskReminderLabel, getRoutinePeriod } from '@/services/tasks/catalog';
import { isTaskCompleted } from '@/services/tasks/datetime';
import { getGoalProgress, toGoalInput } from '@/services/tasks/goalService';
import { sortTasks, toTaskInput } from '@/services/tasks/taskService';
import type {
  Goal,
  GoalInput,
  RoutinePeriod,
  Task,
  TaskInput,
  TaskReminder,
} from '@/services/tasks/types';
import type { SelectOption } from '@/types';

import { GoalCard } from './components/GoalCard';
import { GoalForm } from './components/GoalForm';
import { RoutineList } from './components/RoutineList';
import { ScheduleTaskModal } from './components/ScheduleTaskModal';
import { TaskForm } from './components/TaskForm';
import { TaskList } from './components/TaskList';
import { TaskReminderBanner } from './components/TaskReminderBanner';
import { TaskReminderModal } from './components/TaskReminderModal';
import { useGoals } from './hooks/useGoals';
import { useTasks } from './hooks/useTasks';
import {
  buildTaskScheduleDescription,
  createGoalDraft,
  createTaskDraft,
  type TaskScheduleDraft,
} from './utils';

type TasksView = 'routines' | 'tasks' | 'goals';
type TaskFilter = 'active' | 'completed' | 'all';

const VIEW_OPTIONS: SelectOption<TasksView>[] = [
  { value: 'routines', label: 'Рутины', icon: Repeat },
  { value: 'tasks', label: 'Задачи', icon: ListChecks },
  { value: 'goals', label: 'Цели', icon: Target },
];

const FILTER_OPTIONS: SelectOption<TaskFilter>[] = [
  { value: 'active', label: 'Активные' },
  { value: 'completed', label: 'Выполненные' },
  { value: 'all', label: 'Все' },
];

type TaskEditorState =
  | { mode: 'create'; initial: TaskInput }
  | { mode: 'edit'; task: Task; initial: TaskInput };

type GoalEditorState =
  | { mode: 'create'; initial: GoalInput }
  | { mode: 'edit'; goal: Goal; initial: GoalInput };

interface DeleteTarget {
  kind: 'task' | 'goal';
  id: string;
  title: string;
  warning?: string;
}


export function TasksPage() {
  const tasksApi = useTasks();
  const goalsApi = useGoals();
  const { settings, setNotificationsEnabled } = useSettings();
  const notification = useNotificationPermission();
  const { notify } = useToast();
  const now = useNow(60_000);

  const [view, setView] = useState<TasksView>('routines');
  const [taskFilter, setTaskFilter] = useState<TaskFilter>('active');
  const [taskEditor, setTaskEditor] = useState<TaskEditorState | null>(null);
  const [goalEditor, setGoalEditor] = useState<GoalEditorState | null>(null);
  const [reminderTask, setReminderTask] = useState<Task | null>(null);
  const [scheduleTask, setScheduleTask] = useState<Task | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);

  const remindersEnabled = settings.notifications.remindersEnabled;
  const tasks = sortTasks(tasksApi.tasks, now);
  const routines = tasks.filter((task) => task.routine !== null);
  const regularTasks = tasks.filter((task) => task.routine === null);
  const activeTasks = regularTasks.filter((task) => !isTaskCompleted(task, now));
  const completedTasks = regularTasks.filter((task) => isTaskCompleted(task, now));
  const visibleTasks =
    taskFilter === 'active'
      ? activeTasks
      : taskFilter === 'completed'
        ? completedTasks
        : regularTasks;

  const doneRoutines = routines.filter((task) => isTaskCompleted(task, now)).length;
  const openCount = activeTasks.length + (routines.length - doneRoutines);
  const isLoading = tasksApi.isLoading || goalsApi.isLoading;
  const completedGoals = goalsApi.goals.filter((goal) => {
    const progress = getGoalProgress(goal);
    return progress.totalSteps > 0 && progress.percent === 100;
  }).length;

  const section =
    view === 'routines'
      ? {
          title: 'Обязательные рутины',
          description:
            'Ежедневные и еженедельные действия. Отметки автоматически сбрасываются в начале периода.',
          count: `${doneRoutines} из ${routines.length} выполнено`,
          createLabel: 'Новая рутина',
        }
      : view === 'tasks'
        ? {
            title: 'Текущие задачи',
            description: 'Обычный список дел с приоритетами, дедлайнами и напоминаниями.',
            count: `${activeTasks.length} активных из ${regularTasks.length}`,
            createLabel: 'Новая задача',
          }
        : {
            title: 'Долгосрочные цели',
            description:
              'Крупные цели с этапами: прогресс-бар заполняется по мере выполнения подзадач.',
            count: `${completedGoals} достигнуто из ${goalsApi.goals.length}`,
            createLabel: 'Новая цель',
          };

  const openCreateTask = (routine: RoutinePeriod | null): void => {
    setTaskEditor({ mode: 'create', initial: createTaskDraft(routine) });
  };

  const openEditTask = (task: Task): void => {
    setTaskEditor({ mode: 'edit', task, initial: toTaskInput(task) });
  };

  const openCreateGoal = (): void => {
    setGoalEditor({ mode: 'create', initial: createGoalDraft() });
  };

  const openEditGoal = (goal: Goal): void => {
    setGoalEditor({ mode: 'edit', goal, initial: toGoalInput(goal) });
  };

  const handlePrimaryCreate = (): void => {
    if (view === 'routines') {
      openCreateTask('daily');
      return;
    }

    if (view === 'tasks') {
      openCreateTask(null);
      return;
    }

    openCreateGoal();
  };


  const handleTaskSubmit = async (input: TaskInput): Promise<void> => {
    if (!taskEditor) {
      return;
    }

    if (taskEditor.mode === 'edit') {
      const saved = await tasksApi.updateTask(taskEditor.task.id, input);

      if (!saved) {
        return;
      }

      setTaskEditor(null);
      setView(saved.routine ? 'routines' : 'tasks');

      if (!saved.routine && taskFilter === 'completed') {
        setTaskFilter('active');
      }

      notify({
        variant: 'success',
        title: saved.routine ? 'Рутина обновлена' : 'Задача обновлена',
        description: saved.title,
      });
      return;
    }

    const created = await tasksApi.createTask(input);

    if (!created) {
      return;
    }

    setTaskEditor(null);
    setView(created.routine ? 'routines' : 'tasks');

    if (!created.routine && taskFilter === 'completed') {
      setTaskFilter('active');
    }

    notify({
      variant: 'success',
      title: created.routine ? 'Рутина добавлена' : 'Задача создана',
      description: created.routine
        ? `${created.title} · ${getRoutinePeriod(created.routine).label.toLowerCase()}`
        : created.title,
    });
  };

  const handleGoalSubmit = async (input: GoalInput): Promise<void> => {
    if (!goalEditor) {
      return;
    }

    if (goalEditor.mode === 'edit') {
      const saved = await goalsApi.updateGoal(goalEditor.goal.id, input);

      if (!saved) {
        return;
      }

      setGoalEditor(null);
      notify({ variant: 'success', title: 'Цель обновлена', description: saved.title });
      return;
    }

    const created = await goalsApi.createGoal(input);

    if (!created) {
      return;
    }

    setGoalEditor(null);
    notify({
      variant: 'success',
      title: 'Цель создана',
      description:
        created.steps.length > 0
          ? `${created.title} · этапов: ${created.steps.length}`
          : created.title,
    });
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    const removed =
      pendingDelete.kind === 'task'
        ? await tasksApi.removeTask(pendingDelete.id)
        : await goalsApi.removeGoal(pendingDelete.id);
    setIsDeleting(false);

    if (!removed) {
      return;
    }

    notify({
      variant: 'success',
      title: pendingDelete.kind === 'task' ? 'Задача удалена' : 'Цель удалена',
      description: pendingDelete.title,
    });
    setPendingDelete(null);
  };

  const handleTaskDelete = (task: Task): void => {
    setPendingDelete({
      kind: 'task',
      id: task.id,
      title: task.title,
      warning: task.scheduledFor
        ? 'Созданный ранее блок в расписании останется на месте.'
        : undefined,
    });
  };

  const handleGoalDelete = (goal: Goal): void => {
    setPendingDelete({ kind: 'goal', id: goal.id, title: goal.title });
  };

  const handleReminderSubmit = async (reminder: TaskReminder | null): Promise<void> => {
    if (!reminderTask) {
      return;
    }

    const saved = await tasksApi.setTaskReminder(reminderTask, reminder);

    if (!saved) {
      return;
    }

    setReminderTask(null);
    notify({
      variant: 'success',
      title: reminder ? 'Напоминание сохранено' : 'Напоминание убрано',
      description: reminder
        ? `${saved.title} · ${formatTaskReminderLabel(reminder, saved.routine)}`
        : saved.title,
    });
  };

  const handleScheduleSubmit = async (draft: TaskScheduleDraft): Promise<void> => {
    if (!scheduleTask) {
      return;
    }

    try {
      const event = await createScheduleEvent(storageAdapter, {
        title: scheduleTask.title,
        date: draft.date,
        startTime: draft.startTime,
        endTime: draft.endTime,
        description: buildTaskScheduleDescription(scheduleTask),
        category: draft.category,
        repeat: 'none',
        reminderMinutes: draft.reminderMinutes,
      });
      const saved = await tasksApi.markTaskScheduled(
        scheduleTask,
        event.id,
        `${draft.date}T${draft.startTime}`,
      );

      if (!saved) {
        return;
      }

      setScheduleTask(null);
      notify({
        variant: 'success',
        title: 'Задача запланирована',
        description: `${formatTaskDeadlineDate(event.date)} в ${event.startTime} · ${event.title}`,
      });
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось запланировать задачу',
        description:
          error instanceof Error && error.message
            ? error.message
            : 'Проверьте дату и время и попробуйте ещё раз.',
      });
    }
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
          'Планировщик проверяет задачи и рутины каждые 20 секунд, пока вкладка открыта.',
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

  const sectionHeader = (
    <div className="app-section-head flex flex-wrap items-start justify-between gap-2 border-b border-line">
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold text-ink">{section.title}</h2>
        <p className="mt-0.5 max-w-2xl text-[12px] leading-snug text-ink-muted">
          {section.description}
        </p>
      </div>
      <StatusBadge tone="accent">{section.count}</StatusBadge>
    </div>
  );

  return (
    <>
      <PageHeader
        title="Задачи и цели"
        description="Рутины с автосбросом, задачи с дедлайнами, долгосрочные цели и связь с расписанием."
        badge={<StatusBadge tone="accent">К выполнению: {openCount}</StatusBadge>}
        actions={
          <Button variant="primary" icon={Plus} onClick={handlePrimaryCreate}>
            {section.createLabel}
          </Button>
        }
      />

      <TaskReminderBanner
        remindersEnabled={remindersEnabled}
        permission={notification.permission}
        isRequesting={isEnabling}
        onEnable={() => void handleEnableReminders()}
        onRequestPermission={() => void handleRequestPermission()}
      />

      <div className="mt-3">
        <SegmentedControl
          label="Раздел задач"
          value={view}
          options={VIEW_OPTIONS}
          onChange={setView}
          className="w-full sm:w-auto"
        />
      </div>


      {view === 'goals' ? (
        <>
          <Card className="mt-3">{sectionHeader}</Card>

          {isLoading ? (
            <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">
              Загружаем цели…
            </p>
          ) : goalsApi.goals.length === 0 ? (
            <Card className="mt-3">
              <div className="px-4 py-8">
                <EmptyState
                  icon={Target}
                  title="Долгосрочных целей пока нет"
                  description="Создайте цель и добавьте этапы — прогресс-бар покажет, насколько вы продвинулись."
                  action={
                    <Button variant="primary" size="sm" icon={Target} onClick={openCreateGoal}>
                      Добавить цель
                    </Button>
                  }
                />
              </div>
            </Card>
          ) : (
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              {goalsApi.goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  now={now}
                  onEdit={openEditGoal}
                  onDelete={handleGoalDelete}
                  onAddStep={async (target, title) => {
                    await goalsApi.addGoalStep(target, title);
                  }}
                  onToggleStep={(target, stepId) => {
                    void goalsApi.toggleGoalStep(target, stepId);
                  }}
                  onRemoveStep={(target, stepId) => {
                    void goalsApi.removeGoalStep(target, stepId);
                  }}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        <Card className="mt-3 overflow-hidden">
          {sectionHeader}

          {view === 'tasks' ? (
            <div className="app-section-pad border-b border-line py-2.5">
              <SegmentedControl
                label="Фильтр задач"
                value={taskFilter}
                options={FILTER_OPTIONS}
                onChange={setTaskFilter}
              />
            </div>
          ) : null}

          {isLoading ? (
            <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">
              Загружаем задачи…
            </p>
          ) : view === 'routines' ? (
            <RoutineList
              routines={routines}
              now={now}
              onCreate={() => openCreateTask('daily')}
              onToggle={(task) => void tasksApi.toggleTaskCompletion(task)}
              onEdit={openEditTask}
              onDelete={handleTaskDelete}
              onSchedule={setScheduleTask}
              onReminder={setReminderTask}
            />
          ) : (
            <TaskList
              tasks={visibleTasks}
              now={now}
              emptyTitle={
                taskFilter === 'active'
                  ? 'Активных задач нет'
                  : taskFilter === 'completed'
                    ? 'Выполненных задач пока нет'
                    : 'Задач пока нет'
              }
              emptyDescription={
                taskFilter === 'active'
                  ? 'Добавьте задачу или проверьте выполненные — список уже чист.'
                  : taskFilter === 'completed'
                    ? 'Отметьте задачу выполненной — она появится в этом списке.'
                    : 'Создайте задачу с приоритетом, дедлайном или напоминанием.'
              }
              showCreateAction={taskFilter !== 'completed'}
              onCreate={() => openCreateTask(null)}
              onToggle={(task) => void tasksApi.toggleTaskCompletion(task)}
              onEdit={openEditTask}
              onDelete={handleTaskDelete}
              onSchedule={setScheduleTask}
              onReminder={setReminderTask}
            />
          )}
        </Card>
      )}


      {taskEditor ? (
        <TaskForm
          mode={taskEditor.mode}
          initial={taskEditor.initial}
          onClose={() => setTaskEditor(null)}
          onSubmit={handleTaskSubmit}
          onDelete={
            taskEditor.mode === 'edit'
              ? () => {
                  handleTaskDelete(taskEditor.task);
                  setTaskEditor(null);
                }
              : undefined
          }
        />
      ) : null}

      {goalEditor ? (
        <GoalForm
          mode={goalEditor.mode}
          initial={goalEditor.initial}
          onClose={() => setGoalEditor(null)}
          onSubmit={handleGoalSubmit}
          onDelete={
            goalEditor.mode === 'edit'
              ? () => {
                  handleGoalDelete(goalEditor.goal);
                  setGoalEditor(null);
                }
              : undefined
          }
        />
      ) : null}

      {reminderTask ? (
        <TaskReminderModal
          task={reminderTask}
          onClose={() => setReminderTask(null)}
          onSubmit={handleReminderSubmit}
        />
      ) : null}

      {scheduleTask ? (
        <ScheduleTaskModal
          task={scheduleTask}
          onClose={() => setScheduleTask(null)}
          onSubmit={handleScheduleSubmit}
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title={pendingDelete?.kind === 'goal' ? 'Удалить цель?' : 'Удалить задачу?'}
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
            {pendingDelete.warning ? (
              <p className="text-warning">{pendingDelete.warning}</p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}

