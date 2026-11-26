import { createContext } from 'react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  /** Кнопка действия внутри тоста (например, «Обновить»). */
  action?: ToastAction;
  /** Время до автозакрытия в миллисекундах. null — не закрывать автоматически. */
  durationMs?: number | null;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  action?: ToastAction;
  durationMs: number | null;
}

export interface ToastContextValue {
  toasts: ToastItem[];
  notify: (toast: ToastInput) => void;
  dismiss: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);
