import type { AppSettings, AppearanceSettings } from '@/types';

/** Значения оформления по умолчанию. */
export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'system',
  accent: 'blue',
  density: 'standard',
  radius: 'medium',
};

/** Фабрика настроек — возвращает новый объект, чтобы не мутировать общий DEFAULT. */
export function createDefaultSettings(): AppSettings {
  return {
    ...DEFAULT_APPEARANCE,
    sidebarCollapsed: false,
    notifications: { remindersEnabled: false },
    updatedAt: new Date().toISOString(),
  };
}
