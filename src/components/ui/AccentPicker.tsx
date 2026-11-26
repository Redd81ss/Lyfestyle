import { Check } from 'lucide-react';

import { cn } from '@/lib/cn';
import { ACCENT_PRESETS } from '@/services/settings/options';
import type { AccentColor } from '@/types';

interface AccentPickerProps {
  value: AccentColor;
  onChange: (value: AccentColor) => void;
}

/** Пять пресетов акцента. Цвет кружка — только превью, интерфейс красится CSS-переменными. */
export function AccentPicker({ value, onChange }: AccentPickerProps) {
  return (
    <div role="radiogroup" aria-label="Акцентный цвет" className="flex flex-wrap items-center gap-2">
      {ACCENT_PRESETS.map((preset) => {
        const isActive = preset.id === value;

        return (
          <button
            key={preset.id}
            type="button"
            role="radio"
            aria-checked={isActive}
            aria-label={preset.label}
            title={preset.label}
            onClick={() => onChange(preset.id)}
            className={cn(
              'grid size-8 place-items-center rounded-full transition-transform duration-150',
              isActive ? 'scale-105' : 'hover:scale-105',
            )}
            style={{
              backgroundColor: preset.swatch,
              boxShadow: isActive
                ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--accent-ring)'
                : '0 0 0 1px var(--border-strong)',
            }}
          >
            {isActive ? <Check size={15} strokeWidth={3} className="text-white" aria-hidden /> : null}
          </button>
        );
      })}
    </div>
  );
}
