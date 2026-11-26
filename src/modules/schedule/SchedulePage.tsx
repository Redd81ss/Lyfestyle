import { useState } from 'react';
import { addDays, addWeeks, format, startOfDay, startOfWeek } from 'date-fns';
import { ru } from 'date-fns/locale';
import {
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  List,
  Trash2,
} from 'lucide-react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useNotificationPermission } from '@/hooks/useNotificationPermission';
import { useNow } from '@/hooks/useNow';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import { parseEventDate } from '@/services/schedule/datetime';
import type {
  ScheduleEvent,
  ScheduleEventInput,
  ScheduleOccurrence,
} from '@/services/schedule/types';
import type { SelectOption } from '@/types';

import { DayEventList } from './components/DayEventList';
import { DayTimeline } from './components/DayTimeline';
import { ReminderStatusBanner } from './components/ReminderStatusBanner';
import { ScheduleEventForm } from './components/ScheduleEventForm';
import type { TimelineStep } from './components/timeline';
import { WeekTimeline } from './components/WeekTimeline';
import { useScheduleEvents } from './hooks/useScheduleEvents';
import { buildEventInput, toEventInput } from './utils';

type ScheduleView = 'day' | 'week' | 'list';

const VIEW_OPTIONS: SelectOption<ScheduleView>[] = [
  { value: 'day', label: 'День', icon: CalendarDays },
  { value: 'week', label: 'Неделя', icon: CalendarRange },
  { value: 'list', label: 'Список', icon: List },
];

const STEP_OPTIONS: SelectOption<'30' | '60'>[] = [
  { value: '60', label: '1 час' },
  { value: '30', label: '30 мин' },
];

type EditorState =
  | { mode: 'create'; initial: ScheduleEventInput }
  | { mode: 'edit'; event: ScheduleEvent; initial: ScheduleEventInput };

export function SchedulePage() {
  const { events, isLoading, createEvent, updateEvent, removeEvent } = useScheduleEvents();
  const { settings, setNotificationsEnabled } = useSettings();
  const notification = useNotificationPermission();
  const { notify } = useToast();
  const now = useNow(30_000);

  const [view, setView] = useState<ScheduleView>('day');
  const [step, setStep] = useState<TimelineStep>(60);
  const [anchorDate, setAnchorDate] = useState<Date>(() => startOfDay(new Date()));
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ScheduleEvent | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);

  const remindersEnabled = settings.notifications.remindersEnabled;
  const weekStart = startOfWeek(anchorDate, { weekStartsOn: 1 });
  const rangeLabel =
    view === 'week'
      ? `${format(weekStart, 'd MMM', { locale: ru })} — ${format(addDays(weekStart, 6), 'd MMM yyyy', { locale: ru })}`
      : format(anchorDate, 'd MMMM, EEEE', { locale: ru });

  const openCreate = (date: Date, startTime?: string): void => {
    setEditor({ mode: 'create', initial: buildEventInput(date, startTime) });
  };

  const openEdit = (event: ScheduleEvent): void => {
    setEditor({ mode: 'edit', event, initial: toEventInput(event) });
  };

  const handleSelectOccurrence = (occurrence: ScheduleOccurrence): void => {
    openEdit(occurrence.event);
  };

  const shiftRange = (direction: -1 | 1): void => {
    setAnchorDate((current) =>
      view === 'week' ? addWeeks(current, direction) : addDays(current, direction),
    );
  };

  const handleEditorSubmit = async (input: ScheduleEventInput): Promise<void> => {
    if (!editor) {
      return;
    }

    if (editor.mode === 'edit') {
      const saved = await updateEvent(editor.event.id, input);

      if (!saved) {
        return;
      }

      setEditor(null);
      notify({
        variant: 'success',
        title: 'Событие обновлено',
        description: `${saved.startTime}–${saved.endTime} · ${saved.title}`,
      });
      return;
    }

    const created = await createEvent(input);

    if (!created) {
      return;
    }

    const createdDay = parseEventDate(created.date);

    if (createdDay) {
      setAnchorDate(startOfDay(createdDay));
    }

    setEditor(null);
    notify({
      variant: 'success',
      title: 'Событие создано',
      description: `${created.date} в ${created.startTime} · ${created.title}`,
    });
  };

  const handleConfirmDelete = async (): Promise<void> => {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    const removed = await removeEvent(pendingDelete.id);
    setIsDeleting(false);

    if (!removed) {
      return;
    }

    notify({ variant: 'success', title: 'Событие удалено', description: pendingDelete.title });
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
        description: 'Планировщик проверяет расписание каждые 20 секунд, пока вкладка открыта.',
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

  const handleEditorDelete = (): void => {
    if (editor?.mode === 'edit') {
      setPendingDelete(editor.event);
      setEditor(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Расписание"
        description="Таймлайн дня и недели, повторяющиеся события и напоминания в нужный момент."
        badge={<StatusBadge tone="accent">Событий: {events.length}</StatusBadge>}
        actions={
          <Button variant="primary" icon={CalendarPlus} onClick={() => openCreate(anchorDate)}>
            Новое событие
          </Button>
        }
      />

      <ReminderStatusBanner
        remindersEnabled={remindersEnabled}
        permission={notification.permission}
        isRequesting={isEnabling}
        onEnable={() => void handleEnableReminders()}
        onRequestPermission={() => void handleRequestPermission()}
      />

      <Card className="mt-3 overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-line px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftRange(-1)}
              aria-label={view === 'week' ? 'Предыдущая неделя' : 'Предыдущий день'}
              className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <ChevronLeft size={15} aria-hidden />
            </button>

            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAnchorDate(startOfDay(new Date()))}
            >
              Сегодня
            </Button>

            <button
              type="button"
              onClick={() => shiftRange(1)}
              aria-label={view === 'week' ? 'Следующая неделя' : 'Следующий день'}
              className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-surface text-ink-soft transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <ChevronRight size={15} aria-hidden />
            </button>

            <p className="ml-1 min-w-0 truncate text-[13px] font-medium text-ink first-letter:uppercase">
              {rangeLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {view !== 'list' ? (
              <SegmentedControl
                label="Шаг сетки"
                value={step === 30 ? '30' : '60'}
                options={STEP_OPTIONS}
                onChange={(value) => setStep(value === '30' ? 30 : 60)}
              />
            ) : null}

            <SegmentedControl
              label="Вид расписания"
              value={view}
              options={VIEW_OPTIONS}
              onChange={setView}
            />
          </div>
        </div>

        {isLoading ? (
          <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">
            Загружаем события…
          </p>
        ) : view === 'week' ? (
          <WeekTimeline
            weekStart={weekStart}
            events={events}
            step={step}
            now={now}
            onSelectDay={(date) => {
              setAnchorDate(startOfDay(date));
              setView('day');
            }}
            onCreateAt={(date, startTime) => openCreate(date, startTime)}
            onSelectOccurrence={handleSelectOccurrence}
          />
        ) : view === 'list' ? (
          <DayEventList
            date={anchorDate}
            events={events}
            now={now}
            onCreate={() => openCreate(anchorDate)}
            onEdit={openEdit}
            onDelete={setPendingDelete}
          />
        ) : (
          <DayTimeline
            date={anchorDate}
            events={events}
            step={step}
            now={now}
            onCreateAt={(startTime) => openCreate(anchorDate, startTime)}
            onSelectOccurrence={handleSelectOccurrence}
          />
        )}

        <div className="app-section-pad border-t border-line py-2.5">
          <p className="text-[11.5px] leading-snug text-ink-muted">
            Планировщик напоминаний проверяет расписание каждые 20 секунд, пока вкладка приложения
            открыта. Для повторяющихся событий изменения применяются ко всем датам.
          </p>
        </div>
      </Card>

      {editor ? (
        <ScheduleEventForm
          mode={editor.mode}
          initial={editor.initial}
          onClose={() => setEditor(null)}
          onSubmit={handleEditorSubmit}
          onDelete={editor.mode === 'edit' ? handleEditorDelete : undefined}
        />
      ) : null}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Удалить событие?"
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
            <p className="tabular-nums">
              {pendingDelete.date} · {pendingDelete.startTime}–{pendingDelete.endTime}
            </p>
            {pendingDelete.repeat !== 'none' ? (
              <p className="text-warning">
                Событие повторяется — будут удалены все его повторения.
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}



