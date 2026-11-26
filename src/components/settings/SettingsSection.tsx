import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface SettingsSectionProps {
  id?: string;
  title: string;
  description?: string;
  icon: LucideIcon;
  children: ReactNode;
  footer?: ReactNode;
}

/** Карточка раздела настроек: заголовок с иконкой, строки, футер. */
export function SettingsSection({
  id,
  title,
  description,
  icon: Icon,
  children,
  footer,
}: SettingsSectionProps) {
  return (
    <section id={id} className="app-card overflow-hidden">
      <header className="app-section-head flex items-start gap-3 border-b border-line">
        <span
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"
          aria-hidden
        >
          <Icon size={16} strokeWidth={2} />
        </span>

        <div className="min-w-0">
          <h2 className="text-[14px] leading-tight font-semibold text-ink">{title}</h2>
          {description ? (
            <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">{description}</p>
          ) : null}
        </div>
      </header>

      <div className="app-divide">{children}</div>

      {footer ? <div className="app-section-foot border-t border-line">{footer}</div> : null}
    </section>
  );
}
