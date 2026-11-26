import { isRecord } from '@/lib/guards';
import type { AccentColor, AppSettings, Density, RadiusStyle, ThemeMode } from '@/types';

import { STORAGE_KEYS } from '../storage/keys';
import type { StorageAdapter } from '../storage/types';
import { DEFAULT_APPEARANCE, createDefaultSettings } from './defaults';

const THEMES: readonly ThemeMode[] = ['light', 'dark', 'system'];
const ACCENTS: readonly AccentColor[] = ['blue', 'emerald', 'violet', 'orange', 'rose'];
const DENSITIES: readonly Density[] = ['compact', 'standard'];
const RADII: readonly RadiusStyle[] = ['sharp', 'medium', 'soft'];

function pickOption<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T;
  }

  return fallback;
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** Приводит произвольные данные из хранилища к валидному объекту настроек. */
export function normalizeSettings(input: unknown): AppSettings {
  const source = isRecord(input) ? input : {};
  const notifications = isRecord(source.notifications) ? source.notifications : {};

  return {
    theme: pickOption(source.theme, THEMES, DEFAULT_APPEARANCE.theme),
    accent: pickOption(source.accent, ACCENTS, DEFAULT_APPEARANCE.accent),
    density: pickOption(source.density, DENSITIES, DEFAULT_APPEARANCE.density),
    radius: pickOption(source.radius, RADII, DEFAULT_APPEARANCE.radius),
    sidebarCollapsed: pickBoolean(source.sidebarCollapsed, false),
    notifications: {
      remindersEnabled: pickBoolean(notifications.remindersEnabled, false),
    },
    updatedAt:
      typeof source.updatedAt === 'string' ? source.updatedAt : createDefaultSettings().updatedAt,
  };
}

export async function loadSettings(adapter: StorageAdapter): Promise<AppSettings> {
  const stored = await adapter.read<unknown>(STORAGE_KEYS.settings);
  return normalizeSettings(stored);
}

export async function saveSettings(
  adapter: StorageAdapter,
  settings: AppSettings,
): Promise<AppSettings> {
  const next: AppSettings = { ...settings, updatedAt: new Date().toISOString() };
  await adapter.write(STORAGE_KEYS.settings, next);
  return next;
}
