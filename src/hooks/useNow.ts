import { useEffect, useState } from 'react';

/**
 * Текущий момент с автоматическим обновлением.
 * Используется индикатором текущего времени и подсветкой активных событий.
 */
export function useNow(intervalMs = 30_000): Date {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const update = (): void => setNow(new Date());
    const timer = window.setInterval(update, intervalMs);

    const handleVisibilityChange = (): void => {
      if (document.visibilityState === 'visible') {
        update();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', update);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', update);
    };
  }, [intervalMs]);

  return now;
}
