export type NotificationPermissionState = NotificationPermission | 'unsupported';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }

  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!isNotificationSupported()) {
    return 'unsupported';
  }

  if (Notification.permission !== 'default') {
    return Notification.permission;
  }

  try {
    return await Notification.requestPermission();
  } catch {
    return getNotificationPermission();
  }
}

/** Показывает системное уведомление. Возвращает false, если браузер не разрешил. */
export function showNotification(title: string, options: NotificationOptions = {}): boolean {
  if (getNotificationPermission() !== 'granted') {
    return false;
  }

  try {
    const notification = new Notification(title, {
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      ...options,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    return true;
  } catch {
    return false;
  }
}

/** Тестовое уведомление из раздела «Настройки». */
export function showTestNotification(): boolean {
  return showNotification('Personal Life OS', {
    body: 'Уведомления работают. Здесь появятся напоминания о событиях, задачах, привычках и списаниях.',
    tag: 'lifeos-test-notification',
  });
}

export const PERMISSION_LABELS: Record<NotificationPermissionState, string> = {
  granted: 'Разрешены',
  denied: 'Заблокированы',
  default: 'Не запрошены',
  unsupported: 'Не поддерживаются',
};
