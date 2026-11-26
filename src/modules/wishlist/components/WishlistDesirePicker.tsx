import { Star } from 'lucide-react';

import { cn } from '@/lib/cn';
import {
  WISHLIST_DESIRE_LEVELS,
  getWishlistDesire,
} from '@/services/wishlist/catalog';
import type { WishlistDesireLevel } from '@/services/wishlist/types';

interface WishlistDesirePickerProps {
  value: WishlistDesireLevel;
  onChange: (level: WishlistDesireLevel) => void;
}

/** Уровень желания: 1–5 звёзд и подсказка с тегом. */
export function WishlistDesirePicker({ value, onChange }: WishlistDesirePickerProps) {
  const preset = getWishlistDesire(value);

  return (
    <div className="space-y-1.5">
      <p className="text-[12px] font-medium text-ink-soft">Уровень желания</p>

      <div className="flex flex-wrap items-center gap-2">
        <div
          role="radiogroup"
          aria-label="Уровень желания"
          className="inline-flex items-center gap-0.5 rounded-md border border-line bg-subtle px-1.5 py-1"
        >
          {WISHLIST_DESIRE_LEVELS.map((level) => {
            const isActive = level.level <= value;

            return (
              <button
                key={level.level}
                type="button"
                role="radio"
                aria-checked={value === level.level}
                aria-label={`${level.level} из 5 — ${level.label}`}
                title={`${level.level} из 5 — ${level.label}`}
                onClick={() => onChange(level.level)}
                className="grid size-7 place-items-center rounded-sm transition-transform hover:scale-110"
              >
                <Star
                  size={18}
                  strokeWidth={1.8}
                  fill={isActive ? 'currentColor' : 'none'}
                  className={cn(isActive ? 'text-warning' : 'text-ink-muted')}
                  aria-hidden
                />
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-medium text-accent">
          {preset.label}
        </span>
      </div>

      <p className="text-[11px] leading-snug text-ink-muted">{preset.hint}</p>
    </div>
  );
}
