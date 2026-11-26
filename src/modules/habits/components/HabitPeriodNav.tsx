import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from '@/components/ui/Button';

interface HabitPeriodNavProps {
  label: string;
  hint: string;
  /** Текущий период — вперёд идти некуда. */
  isCurrent: boolean;
  resetLabel: string;
  onPrev: () => void;
  onNext: () => void;
  onReset: () => void;
}

/** Навигация по неделям и месяцам в матрице привычек. */
export function HabitPeriodNav({
  label,
  hint,
  isCurrent,
  resetLabel,
  onPrev,
  onNext,
  onReset,
}: HabitPeriodNavProps) {
  return (
    <div className="app-section-pad flex flex-wrap items-center justify-between gap-2 border-b border-line py-2.5">
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-ink">{label}</p>
        <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">{hint}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          icon={ChevronLeft}
          aria-label="Предыдущий период"
          onClick={onPrev}
        />

        <Button
          size="sm"
          variant="ghost"
          icon={ChevronRight}
          aria-label="Следующий период"
          disabled={isCurrent}
          onClick={onNext}
        />

        <Button size="sm" variant="secondary" onClick={onReset} disabled={isCurrent}>
          {resetLabel}
        </Button>
      </div>
    </div>
  );
}
