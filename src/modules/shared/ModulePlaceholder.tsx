import type { LucideIcon } from 'lucide-react';
import { CircleDashed } from 'lucide-react';

import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface ModulePlaceholderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  features: string[];
}

/** Заглушка раздела: состав модуля по SPEC.md и честная пометка «Скоро». */
export function ModulePlaceholder({
  title,
  description,
  icon: Icon,
  features,
}: ModulePlaceholderProps) {
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        badge={<StatusBadge tone="accent">Скоро</StatusBadge>}
      />

      <Card className="mt-5 overflow-hidden">
        <header className="app-section-head flex items-center gap-3 border-b border-line">
          <span
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"
            aria-hidden
          >
            <Icon size={16} strokeWidth={2} />
          </span>

          <div className="min-w-0">
            <h2 className="text-[14px] leading-tight font-semibold text-ink">
              Что появится в модуле
            </h2>
            <p className="mt-1 text-[12.5px] leading-snug text-ink-muted">
              Функциональность описана в техническом задании и будет реализована на следующем этапе.
            </p>
          </div>
        </header>

        <ul className="app-divide">
          {features.map((feature) => (
            <li
              key={feature}
              className="app-row-pad app-section-pad flex items-start gap-2.5 text-[13px] leading-snug text-ink-soft"
            >
              <CircleDashed
                size={14}
                className="mt-0.5 shrink-0 text-ink-muted"
                aria-hidden
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        <div className="app-section-foot border-t border-line">
          <p className="text-[11.5px] leading-snug text-ink-muted">
            Каркас приложения, навигация и настройки уже работают — модуль подключится к тому же
            слою хранения и системе уведомлений.
          </p>
        </div>
      </Card>
    </>
  );
}
