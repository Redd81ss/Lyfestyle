import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { ToastViewport } from '@/components/ui/ToastViewport';
import { createEntityId } from '@/services/storage';
import {
  ToastContext,
  type ToastContextValue,
  type ToastInput,
  type ToastItem,
} from './toastContext';

const AUTO_DISMISS_MS = 4500;
const MAX_VISIBLE_TOASTS = 4;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef(new Map<string, number>());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);

    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }

    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (input: ToastInput) => {
      const durationMs = input.durationMs === undefined ? AUTO_DISMISS_MS : input.durationMs;
      const item: ToastItem = {
        id: createEntityId(),
        title: input.title,
        variant: input.variant ?? 'info',
        durationMs,
        ...(input.description ? { description: input.description } : {}),
        ...(input.action ? { action: input.action } : {}),
      };

      setToasts((current) => [...current.slice(-(MAX_VISIBLE_TOASTS - 1)), item]);

      if (durationMs !== null && durationMs > 0) {
        const timer = window.setTimeout(() => dismiss(item.id), durationMs);
        timersRef.current.set(item.id, timer);
      }
    },
    [dismiss],
  );

  useEffect(() => {
    const timers = timersRef.current;

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ toasts, notify, dismiss }),
    [toasts, notify, dismiss],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}
