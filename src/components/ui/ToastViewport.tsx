import { AlertCircle, CheckCircle2, Info, X, type LucideIcon } from 'lucide-react';

import type { ToastItem, ToastVariant } from '@/app/providers/toastContext';
import { cn } from '@/lib/cn';

const TOAST_ICONS: Record<ToastVariant, LucideIcon> = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

const TOAST_TONES: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-accent',
};

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

/** Контейнер всплывающих уведомлений: справа снизу на десктопе, над нижней навигацией на мобильных. */
export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[22rem]"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon = TOAST_ICONS[toast.variant];
        const action = toast.action;

        return (
          <div
            key={toast.id}
            role="status"
            className="animate-toast pointer-events-auto flex items-start gap-3 rounded-lg border border-line bg-elevated p-3.5 shadow-[var(--shadow-popover)]"
          >
            <span className={cn('mt-0.5 shrink-0', TOAST_TONES[toast.variant])}>
              <Icon size={17} strokeWidth={2.2} aria-hidden />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-medium leading-snug text-ink">{toast.title}</p>
              {toast.description ? (
                <p className="mt-0.5 break-words text-[12.5px] leading-snug text-ink-muted">
                  {toast.description}
                </p>
              ) : null}

              {action ? (
                <button
                  type="button"
                  onClick={() => {
                    onDismiss(toast.id);
                    action.onClick();
                  }}
                  className="mt-2 inline-flex h-7 items-center rounded-md bg-accent px-2.5 text-[12px] font-medium text-accent-contrast transition-colors hover:bg-accent-hover"
                >
                  {action.label}
                </button>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Закрыть уведомление"
              className="-mt-1 -mr-1 grid size-6 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-hover hover:text-ink"
            >
              <X size={14} aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
