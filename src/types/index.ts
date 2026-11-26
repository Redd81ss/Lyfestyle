import type { LucideIcon } from 'lucide-react';

/** Режим темы, выбранный пользователем. */
export type ThemeMode = 'light' | 'dark' | 'system';

/** Фактически применённая тема (системная уже разрешена в конкретную). */
export type ResolvedTheme = 'light' | 'dark';

/** Пресеты акцентного цвета интерфейса. */
export type AccentColor = 'blue' | 'emerald' | 'violet' | 'orange' | 'rose';

/** Плотность интерфейса. */
export type Density = 'compact' | 'standard';

/** Скругление углов интерфейса. */
export type RadiusStyle = 'sharp' | 'medium' | 'soft';

export interface AppearanceSettings {
  theme: ThemeMode;
  accent: AccentColor;
  density: Density;
  radius: RadiusStyle;
}

export interface NotificationPreferences {
  /** Готовность получать напоминания (планировщик появится на следующем этапе). */
  remindersEnabled: boolean;
}

export interface AppSettings extends AppearanceSettings {
  sidebarCollapsed: boolean;
  notifications: NotificationPreferences;
  /** ISO-дата последнего изменения настроек. */
  updatedAt: string;
}

export interface SelectOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

export interface AccentPreset {
  id: AccentColor;
  label: string;
  /** HEX-значение только для превью-кружка в настройках. */
  swatch: string;
}

export type ModuleId =
  | 'dashboard'
  | 'schedule'
  | 'tasks'
  | 'finance'
  | 'habits'
  | 'wishlist'
  | 'notes'
  | 'settings';

export type NavGroupId = 'overview' | 'planning' | 'life' | 'system';

export interface NavItem {
  id: ModuleId;
  path: string;
  label: string;
  /** Короткий подпись для мобильной навигации. */
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  group: NavGroupId;
}

export interface NavGroup {
  id: NavGroupId;
  label: string;
}

export interface BackupMeta {
  app: 'personal-life-os';
  schemaVersion: number;
  exportedAt: string;
  collections: string[];
}

/** Единый JSON-бэкап всех данных приложения. */
export interface BackupFile {
  meta: BackupMeta;
  data: Record<string, unknown>;
}

export interface StorageStats {
  keyCount: number;
  bytes: number;
}
