import { useCallback, useEffect, useState } from 'react';

import { useToast } from '@/hooks/useToast';
import {
  createScheduleEvent,
  deleteScheduleEvent,
  loadScheduleEvents,
  sortScheduleEvents,
  updateScheduleEvent,
} from '@/services/schedule/scheduleService';
import type { ScheduleEvent, ScheduleEventInput } from '@/services/schedule/types';
import { onStorageChanged, storageAdapter } from '@/services/storage';

function describeError(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export interface ScheduleEventsApi {
  events: ScheduleEvent[];
  isLoading: boolean;
  createEvent: (input: ScheduleEventInput) => Promise<ScheduleEvent | null>;
  updateEvent: (id: string, input: ScheduleEventInput) => Promise<ScheduleEvent | null>;
  removeEvent: (id: string) => Promise<boolean>;
}

/** Состояние расписания: загрузка из хранилища и CRUD-операции с тостами об ошибках. */
export function useScheduleEvents(): ScheduleEventsApi {
  const { notify } = useToast();
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setEvents(await loadScheduleEvents(storageAdapter));
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось загрузить расписание',
        description: describeError(error, 'Попробуйте перезагрузить страницу.'),
      });
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void reload();

    return onStorageChanged((detail) => {
      if (detail.reason !== 'write') {
        void reload();
      }
    });
  }, [reload]);

  const createEvent = useCallback(
    async (input: ScheduleEventInput): Promise<ScheduleEvent | null> => {
      try {
        const created = await createScheduleEvent(storageAdapter, input);
        setEvents((current) => sortScheduleEvents([...current, created]));
        return created;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось создать событие',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const updateEvent = useCallback(
    async (id: string, input: ScheduleEventInput): Promise<ScheduleEvent | null> => {
      try {
        const saved = await updateScheduleEvent(storageAdapter, id, input);
        setEvents((current) =>
          sortScheduleEvents(current.map((event) => (event.id === id ? saved : event))),
        );
        return saved;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить событие',
          description: describeError(error, 'Проверьте данные и попробуйте ещё раз.'),
        });
        return null;
      }
    },
    [notify],
  );

  const removeEvent = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        const removed = await deleteScheduleEvent(storageAdapter, id);

        if (removed) {
          setEvents((current) => current.filter((event) => event.id !== id));
        }

        return removed;
      } catch (error) {
        notify({
          variant: 'error',
          title: 'Не удалось удалить событие',
          description: describeError(error, 'Попробуйте ещё раз.'),
        });
        return false;
      }
    },
    [notify],
  );

  return { events, isLoading, createEvent, updateEvent, removeEvent };
}
