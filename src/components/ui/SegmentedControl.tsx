import { cn } from '@/lib/cn';
import type { SelectOption } from '@/types';

interface SegmentedControlProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

/** Переключатель-сегменты с семантикой radiogroup. */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'flex w-full gap-1 rounded-lg border border-line bg-subtle p-1 sm:w-auto',
        className,
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;
        const Icon = option.icon;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isActive}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium transition-colors sm:flex-none',
              isActive
                ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                : 'text-ink-muted hover:text-ink',
            )}
            style={{ height: 'calc(var(--control-height) - 0.5rem)' }}
          >
            {Icon ? <Icon size={14} aria-hidden /> : null}
            <span className="truncate">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
