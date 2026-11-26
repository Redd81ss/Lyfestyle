import { useContext } from 'react';

import { PwaContext, type PwaContextValue } from '@/app/providers/pwaContext';

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);

  if (!context) {
    throw new Error('usePwa должен использоваться внутри PwaProvider');
  }

  return context;
}
