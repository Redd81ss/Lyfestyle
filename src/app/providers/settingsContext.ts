import { createContext } from 'react';

import type { AppearanceSettings, AppSettings, ResolvedTheme } from '@/types';

export interface SettingsContextValue {
  settings: AppSettings;
  /** false, пока настройки читаются из хранилища. */
  isReady: boolean;
  resolvedTheme: ResolvedTheme;
  storageDriver: string;
  updateAppearance: (patch: Partial<AppearanceSettings>) => void;
  resetAppearance: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  resetSettings: () => void;
  reloadSettings: () => Promise<void>;
}

export const SettingsContext = createContext<SettingsContextValue | null>(null);
