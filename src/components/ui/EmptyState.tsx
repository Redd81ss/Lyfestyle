import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-2.5 px-4 py-6 text-center', className)}>
      <span
        className="grid size-10 place-items-center rounded-lg bg-accent-soft text-accent"
        aria-hidden
      >
        <Icon size={19} strokeWidth={1.9} />
      </span>

      <div className="space-y-1">
        <p className="text-[13.5px] font-medium text-ink">{title}</p>
        {description ? (
          <p className="mx-auto max-w-xs text-[12.5px] leading-snug text-ink-muted">{description}</p>
        ) : null}
      </div>

      {action}
    </div>
  );
}
