import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';

interface DashboardWidgetProps {
  title: string;
  description: string;
  icon: LucideIcon;
  to: string;
  linkLabel: string;
  badge?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}

/** Общая оболочка виджета дашборда: заголовок, переход в модуль и содержимое. */
export function DashboardWidget({
  title,
  description,
  icon: Icon,
  to,
  linkLabel,
  badge,
  children,
  footer,
  className,
}: DashboardWidgetProps) {
  return (
    <Card className={cn('flex flex-col overflow-hidden', className)}>
      <header className="app-section-head border-b border-line">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"
              aria-hidden
            >
              <Icon size={16} strokeWidth={2} />
            </span>

            <h2 className="text-[14px] font-semibold text-ink">{title}</h2>
          </div>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {badge}

            <Link
              to={to}
              className="group inline-flex items-center gap-1 text-[12px] font-medium text-accent transition-colors hover:text-accent-hover"
            >
              {linkLabel}
              <ArrowRight
                size={13}
                className="transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>
        </div>

        <p className="mt-1 pl-[2.625rem] text-[11.5px] leading-snug text-ink-muted">
          {description}
        </p>
      </header>

      <div className="flex-1">{children}</div>

      {footer ? (
        <div className="app-section-foot border-t border-line text-[11.5px] leading-snug text-ink-muted">
          {footer}
        </div>
      ) : null}
    </Card>
  );
}

/** Единый индикатор загрузки для виджетов дашборда. */
export function WidgetLoading({ label }: { label: string }) {
  return <p className="app-section-pad py-8 text-center text-[13px] text-ink-muted">{label}</p>;
}

interface DashboardActionLinkProps {
  to: string;
  icon: LucideIcon;
  children: ReactNode;
}

/** Компактная кнопка-ссылка для пустых состояний виджетов. */
export function DashboardActionLink({ to, icon: Icon, children }: DashboardActionLinkProps) {
  return (
    <Link
      to={to}
      className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-accent px-2.5 text-[12.5px] font-medium text-accent-contrast transition-colors hover:bg-accent-hover"
    >
      <Icon size={14} aria-hidden />
      {children}
    </Link>
  );
}
