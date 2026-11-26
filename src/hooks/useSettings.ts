import { useContext } from 'react';

import { SettingsContext, type SettingsContextValue } from '@/app/providers/settingsContext';

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error('useSettings должен использоваться внутри SettingsProvider');
  }

  return context;
}
