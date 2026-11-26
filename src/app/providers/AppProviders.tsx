import type { ReactNode } from 'react';

import { ReminderProvider } from './ReminderProvider';
import { SettingsProvider } from './SettingsProvider';
import { ToastProvider } from './ToastProvider';

/**
 * Порядок важен: настройки используют тосты для сообщений об ошибках записи,
 * а планировщик напоминаний читает настройки и показывает тосты.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SettingsProvider>
        <ReminderProvider>{children}</ReminderProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
