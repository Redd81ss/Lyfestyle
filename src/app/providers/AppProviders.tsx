import type { ReactNode } from 'react';

import { PwaProvider } from './PwaProvider';
import { ReminderProvider } from './ReminderProvider';
import { SettingsProvider } from './SettingsProvider';
import { ToastProvider } from './ToastProvider';

/**
 * Порядок важен: настройки используют тосты для сообщений об ошибках записи,
 * PwaProvider показывает тосты об обновлении и офлайн-режиме,
 * а планировщик напоминаний читает настройки и показывает тосты.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <SettingsProvider>
        <PwaProvider>
          <ReminderProvider>{children}</ReminderProvider>
        </PwaProvider>
      </SettingsProvider>
    </ToastProvider>
  );
}
