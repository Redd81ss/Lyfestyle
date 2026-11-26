import { Check, Palette, RotateCcw, Sparkles } from 'lucide-react';

import { AccentPicker } from '@/components/ui/AccentPicker';
import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useSettings } from '@/hooks/useSettings';
import { useToast } from '@/hooks/useToast';
import { DENSITY_OPTIONS, RADIUS_OPTIONS, THEME_OPTIONS, getAccentPreset } from '@/services/settings/options';
import { SettingsRow } from './SettingsRow';
import { SettingsSection } from './SettingsSection';

function AppearancePreview() {
  return (
    <div className="rounded-lg border border-dashed border-line-strong px-3.5 py-3">
      <p className="mb-2.5 text-[10.5px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
        Предпросмотр
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <span className="app-control-h inline-flex items-center rounded-md bg-accent px-3 text-[12.5px] font-medium text-accent-contrast">
          Кнопка
        </span>

        <span className="app-control-h inline-flex items-center rounded-md border border-line bg-surface px-3 text-[12.5px] text-ink-soft">
          Карточка
        </span>

        <StatusBadge tone="accent" icon={Sparkles}>
          Акцент
        </StatusBadge>

        <span className="inline-flex items-center gap-1.5 rounded-md border border-line px-2 py-1 text-[12px] text-ink-soft">
          <Check size={13} aria-hidden />
          Плотность и скругление
        </span>
      </div>
    </div>
  );
}

export function AppearanceSection() {
  const { settings, updateAppearance, resetAppearance } = useSettings();
  const { notify } = useToast();
  const accentPreset = getAccentPreset(settings.accent);

  const handleReset = () => {
    resetAppearance();
    notify({
      variant: 'success',
      title: 'Оформление сброшено',
      description: 'Возвращены стандартные тема, акцент, плотность и скругление.',
    });
  };

  return (
    <SettingsSection
      id="appearance"
      title="Внешний вид"
      description="Тема, акцентный цвет и геометрия интерфейса. Изменения применяются мгновенно и сохраняются автоматически."
      icon={Palette}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11.5px] text-ink-muted">
            Акцент применяется через CSS-переменные во всех модулях.
          </p>

          <Button variant="ghost" size="sm" icon={RotateCcw} onClick={handleReset}>
            Сбросить оформление
          </Button>
        </div>
      }
    >
      <SettingsRow
        title="Тема"
        description="«Системная» следует за оформлением операционной системы."
        control={
          <SegmentedControl
            label="Тема интерфейса"
            value={settings.theme}
            options={THEME_OPTIONS}
            onChange={(theme) => updateAppearance({ theme })}
          />
        }
      />

      <SettingsRow
        title="Акцентный цвет"
        description={`Выбран пресет «${accentPreset.label}».`}
        control={
          <AccentPicker
            value={settings.accent}
            onChange={(accent) => updateAppearance({ accent })}
          />
        }
      />

      <SettingsRow
        title="Плотность"
        description="Компактный режим уменьшает отступы, высоту элементов и размер шрифта."
        control={
          <SegmentedControl
            label="Плотность интерфейса"
            value={settings.density}
            options={DENSITY_OPTIONS}
            onChange={(density) => updateAppearance({ density })}
          />
        }
      />

      <SettingsRow
        title="Скругление углов"
        description="Влияет на карточки, кнопки, поля и модальные окна."
        control={
          <SegmentedControl
            label="Скругление углов"
            value={settings.radius}
            options={RADIUS_OPTIONS}
            onChange={(radius) => updateAppearance({ radius })}
          />
        }
      />

      <div className="app-section-pad app-row-pad">
        <AppearancePreview />
      </div>
    </SettingsSection>
  );
}
