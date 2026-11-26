export type NotificationPermissionState = NotificationPermission | 'unsupported';

const NOTIFICATION_ICON = '/pwa-192x192.png';
const NOTIFICATION_BADGE = '/pwa-64x64.png';
const DEFAULT_ROUTE = '/#/dashboard';
const SERVICE_WORKER_READY_TIMEOUT_MS = 1500;

/** Дополнительные параметры уведомления: маршрут, который откроется по клику. */
export interface AppNotificationOptions extends NotificationOptions {
  /** Например, «/#/schedule». Если не указан, откроется текущий раздел. */
  url?: string;
}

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Абсолютный адрес раздела, который нужно открыть при клике по уведомлению. */
function resolveNotificationUrl(url?: string): string {
  const fallback =
    typeof window === 'undefined'
      ? DEFAULT_ROUTE
      : `${window.location.pathname}${window.location.hash}`;

  try {
    const target = new URL(
      url && url.length > 0 ? url : fallback || DEFAULT_ROUTE,
      window.location.origin,
    );

    if (target.origin !== window.location.origin) {
      return new URL(DEFAULT_ROUTE, window.location.origin).href;
    }

    if (!target.hash) {
      target.hash = DEFAULT_ROUTE.replace(/^\//, '');
    }

    return target.href;
  } catch {
    return typeof window === 'undefined'
      ? DEFAULT_ROUTE
      : new URL(DEFAULT_ROUTE, window.location.origin).href;
  }
}

/**
 * Возвращает активную регистрацию Service Worker.
 * Небольшое ожидание нужно при самой первой загрузке, пока воркер становится active.
 */
async function getActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();

    if (!registration) {
      return null;
    }

    if (registration.active) {
      return registration;
    }

    const activeRegistration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => {
        window.setTimeout(() => resolve(null), SERVICE_WORKER_READY_TIMEOUT_MS);
      }),
    ]);

    return activeRegistration?.active ? activeRegistration : null;
  } catch {
    return null;
  }
}

/** Фолбэк для браузеров без Service Worker: обычный Notification API. */
function showWindowNotification(title: string, options: NotificationOptions): boolean {
  try {
    const notification = new Notification(title, options);

    notification.onclick = () => {
      window.focus();

      const data = isRecord(options.data) ? options.data : {};
      const target = typeof data.url === 'string' ? data.url : null;

      if (target) {
        try {
          const url = new URL(target, window.location.origin);

          if (url.origin === window.location.origin) {
            window.location.assign(url.href);
          }
        } catch {
          /* Некорректный адрес — просто фокусируем окно. */
        }
      }

      notification.close();
    };

    return true;
  } catch {
    return false;
  }
}

/**
 * Показывает системное уведомление.
 * При активном Service Worker используется registration.showNotification() —
 * это обязательное условие корректной работы на мобильных устройствах.
 * Возвращает false, если браузер не разрешил уведомления.
 */
export async function showNotification(
  title: string,
  options: AppNotificationOptions = {},
): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') {
    return false;
  }

  const { url, ...rest } = options;
  const data = {
    ...(isRecord(rest.data) ? rest.data : {}),
    url: resolveNotificationUrl(url),
  };
  const notificationOptions: NotificationOptions = {
    icon: NOTIFICATION_ICON,
    badge: NOTIFICATION_BADGE,
    ...rest,
    data,
  };

  const registration = await getActiveServiceWorkerRegistration();

  if (registration) {
    try {
      await registration.showNotification(title, notificationOptions);
      return true;
    } catch {
      /* Service Worker недоступен — пробуем обычный Notification API. */
    }
  }

  return showWindowNotification(title, notificationOptions);
}

/** Тестовое уведомление из раздела «Настройки». */
export async function showTestNotification(): Promise<boolean> {
  return showNotification('Personal Life OS', {
    body: 'Уведомления работают. Здесь появятся напоминания о событиях, задачах, привычках и списаниях.',
    tag: 'lifeos-test-notification',
    url: '/#/settings',
  });
}

export const PERMISSION_LABELS: Record<NotificationPermissionState, string> = {
  granted: 'Разрешены',
  denied: 'Заблокированы',
  default: 'Не запрошены',
  unsupported: 'Не поддерживаются',
};
