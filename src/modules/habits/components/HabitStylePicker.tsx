import { Check } from 'lucide-react';

import { cn } from '@/lib/cn';
import { HABIT_COLORS, HABIT_ICONS, getHabitColor } from '@/services/habits/catalog';
import type { HabitColorId, HabitIconId } from '@/services/habits/types';

interface HabitStylePickerProps {
  icon: HabitIconId;
  color: HabitColorId;
  onIconChange: (icon: HabitIconId) => void;
  onColorChange: (color: HabitColorId) => void;
}

/** Выбор иконки и цвета привычки. Цвет — кодирование данных, а не акцент темы. */
export function HabitStylePicker({
  icon,
  color,
  onIconChange,
  onColorChange,
}: HabitStylePickerProps) {
  const colorValue = getHabitColor(color).value;

  return (
    <div className="app-stack">
      <div className="space-y-1.5">
        <p id="habit-icon-label" className="text-[12px] font-medium text-ink-soft">
          Иконка
        </p>
        <div
          role="radiogroup"
          aria-labelledby="habit-icon-label"
          className="grid grid-cols-6 gap-1.5 sm:grid-cols-8"
        >
          {HABIT_ICONS.map((preset) => {
            const Icon = preset.icon;
            const isActive = preset.id === icon;

            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                aria-label={preset.label}
                title={preset.label}
                onClick={() => onIconChange(preset.id)}
                className={cn(
                  'grid size-9 place-items-center rounded-md border transition-colors',
                  isActive
                    ? 'border-transparent'
                    : 'border-line text-ink-soft hover:bg-surface-hover hover:text-ink',
                )}
                style={
                  isActive
                    ? {
                        backgroundColor: `${colorValue}1f`,
                        color: colorValue,
                        boxShadow: `inset 0 0 0 1px ${colorValue}`,
                      }
                    : undefined
                }
              >
                <Icon size={17} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-1.5">
        <p id="habit-color-label" className="text-[12px] font-medium text-ink-soft">
          Цвет
        </p>
        <div
          role="radiogroup"
          aria-labelledby="habit-color-label"
          className="flex flex-wrap items-center gap-2"
        >
          {HABIT_COLORS.map((preset) => {
            const isActive = preset.id === color;

            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={isActive}
                aria-label={preset.label}
                title={preset.label}
                onClick={() => onColorChange(preset.id)}
                className={cn(
                  'grid size-7 place-items-center rounded-full transition-transform duration-150',
                  isActive ? 'scale-105' : 'hover:scale-105',
                )}
                style={{
                  backgroundColor: preset.value,
                  boxShadow: isActive
                    ? '0 0 0 2px var(--bg-surface), 0 0 0 4px var(--accent-ring)'
                    : '0 0 0 1px var(--border-strong)',
                }}
              >
                {isActive ? (
                  <Check size={13} strokeWidth={3} className="text-white" aria-hidden />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
