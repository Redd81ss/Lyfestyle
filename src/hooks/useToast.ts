import { useContext } from 'react';

import { ToastContext, type ToastContextValue } from '@/app/providers/toastContext';

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast должен использоваться внутри ToastProvider');
  }

  return context;
}
