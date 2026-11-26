import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useToast } from '@/hooks/useToast';
import { createDefaultSettings, DEFAULT_APPEARANCE } from '@/services/settings/defaults';
import { loadSettings, saveSettings } from '@/services/settings/settingsService';
import { onStorageChanged, storageAdapter, type StorageAdapter } from '@/services/storage';
import { applyAppearance } from '@/services/theme/applyAppearance';
import { DARK_MEDIA_QUERY, resolveTheme } from '@/services/theme/resolveTheme';
import type { AppearanceSettings, AppSettings } from '@/types';
import { SettingsContext, type SettingsContextValue } from './settingsContext';

interface SettingsProviderProps {
  children: ReactNode;
  /** Адаптер можно подменить (например, на Dexie) без изменения компонентов. */
  adapter?: StorageAdapter;
}

export function SettingsProvider({ children, adapter = storageAdapter }: SettingsProviderProps) {
  const prefersDark = useMediaQuery(DARK_MEDIA_QUERY);
  const { notify } = useToast();
  const [settings, setSettings] = useState<AppSettings>(() => createDefaultSettings());
  const [isReady, setIsReady] = useState(false);
  const settingsRef = useRef<AppSettings>(settings);

  const commit = useCallback(
    (next: AppSettings) => {
      settingsRef.current = next;
      setSettings(next);

      void saveSettings(adapter, next).catch((error: unknown) => {
        notify({
          variant: 'error',
          title: 'Не удалось сохранить настройки',
          description: error instanceof Error ? error.message : undefined,
        });
      });
    },
    [adapter, notify],
  );

  const reloadSettings = useCallback(async () => {
    try {
      const loaded = await loadSettings(adapter);
      settingsRef.current = loaded;
      setSettings(loaded);
    } catch (error) {
      notify({
        variant: 'error',
        title: 'Не удалось прочитать настройки',
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsReady(true);
    }
  }, [adapter, notify]);

  useEffect(() => {
    void reloadSettings();
  }, [reloadSettings]);

  useEffect(
    () =>
      onStorageChanged((detail) => {
        if (detail.reason === 'import' || detail.reason === 'reset') {
          void reloadSettings();
        }
      }),
    [reloadSettings],
  );

  const resolvedTheme = resolveTheme(settings.theme, prefersDark);

  useEffect(() => {
    applyAppearance(settings, resolvedTheme);
  }, [settings, resolvedTheme]);

  const updateAppearance = useCallback(
    (patch: Partial<AppearanceSettings>) => {
      commit({ ...settingsRef.current, ...patch });
    },
    [commit],
  );

  const resetAppearance = useCallback(() => {
    commit({ ...settingsRef.current, ...DEFAULT_APPEARANCE });
  }, [commit]);

  const setSidebarCollapsed = useCallback(
    (collapsed: boolean) => {
      commit({ ...settingsRef.current, sidebarCollapsed: collapsed });
    },
    [commit],
  );

  const toggleSidebar = useCallback(() => {
    commit({
      ...settingsRef.current,
      sidebarCollapsed: !settingsRef.current.sidebarCollapsed,
    });
  }, [commit]);

  const setNotificationsEnabled = useCallback(
    (enabled: boolean) => {
      const current = settingsRef.current;
      commit({
        ...current,
        notifications: { ...current.notifications, remindersEnabled: enabled },
      });
    },
    [commit],
  );

  const resetSettings = useCallback(() => {
    commit(createDefaultSettings());
  }, [commit]);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      isReady,
      resolvedTheme,
      storageDriver: adapter.driver,
      updateAppearance,
      resetAppearance,
      toggleSidebar,
      setSidebarCollapsed,
      setNotificationsEnabled,
      resetSettings,
      reloadSettings,
    }),
    [
      settings,
      isReady,
      resolvedTheme,
      adapter.driver,
      updateAppearance,
      resetAppearance,
      toggleSidebar,
      setSidebarCollapsed,
      setNotificationsEnabled,
      resetSettings,
      reloadSettings,
    ],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}
