import type { ReactNode } from 'react';

export const HABIT_FIELD_CLASSES =
  'app-control-h w-full rounded-md border border-line bg-surface px-2.5 text-[13px] text-ink transition-colors placeholder:text-ink-muted focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-ring)]';

export const HABIT_LABEL_CLASSES = 'text-[12px] font-medium text-ink-soft';

interface HabitFieldProps {
  label: string;
  htmlFor: string;
  hint?: string;
  children: ReactNode;
}

/** Обёртка поля формы привычки: подпись, контрол и подсказка под ним. */
export function HabitField({ label, htmlFor, hint, children }: HabitFieldProps) {
  return (
    <div className="space-y-1">
      <label htmlFor={htmlFor} className={HABIT_LABEL_CLASSES}>
        {label}
      </label>
      {children}
      {hint ? <p className="text-[11px] leading-snug text-ink-muted">{hint}</p> : null}
    </div>
  );
}
