import { useCallback, useEffect, useState } from 'react';

import {
  getNotificationPermission,
  requestNotificationPermission,
  type NotificationPermissionState,
} from '@/services/notifications/notificationService';

export interface NotificationPermissionApi {
  permission: NotificationPermissionState;
  isSupported: boolean;
  isGranted: boolean;
  isDenied: boolean;
  request: () => Promise<NotificationPermissionState>;
  refresh: () => void;
}

export function useNotificationPermission(): NotificationPermissionApi {
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission(),
  );

  const refresh = useCallback(() => {
    setPermission(getNotificationPermission());
  }, []);

  const request = useCallback(async () => {
    const next = await requestNotificationPermission();
    setPermission(next);
    return next;
  }, []);

  useEffect(() => {
    refresh();

    const handleFocus = (): void => refresh();

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refresh]);

  return {
    permission,
    isSupported: permission !== 'unsupported',
    isGranted: permission === 'granted',
    isDenied: permission === 'denied',
    request,
    refresh,
  };
}
