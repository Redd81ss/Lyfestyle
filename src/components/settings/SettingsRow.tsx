import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface SettingsRowProps {
  title: string;
  description?: string;
  control: ReactNode;
  /** Управляющий элемент под описанием на всю ширину (для широких контролов). */
  stacked?: boolean;
}

export function SettingsRow({ title, description, control, stacked = false }: SettingsRowProps) {
  return (
    <div className="app-row-pad app-section-pad">
      <div
        className={cn(
          'flex gap-3',
          stacked ? 'flex-col' : 'flex-col sm:flex-row sm:items-center sm:justify-between',
        )}
      >
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-ink">{title}</p>
          {description ? (
            <p className="mt-0.5 text-[12px] leading-snug text-ink-muted">{description}</p>
          ) : null}
        </div>

        <div className={cn('shrink-0', stacked && 'w-full')}>{control}</div>
      </div>
    </div>
  );
}
