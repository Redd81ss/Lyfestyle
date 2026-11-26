/*
 * Дополнительный код Service Worker (подключается через workbox.importScripts).
 * Отвечает за клик по системному уведомлению: фокусирует открытое окно
 * приложения или открывает его на нужном разделе (маршрут хранится в notification.data.url).
 */
(function () {
  'use strict';

  var DEFAULT_ROUTE = '/#/dashboard';

  function resolveTargetUrl(rawUrl) {
    try {
      var url = new URL(
        typeof rawUrl === 'string' && rawUrl.length > 0 ? rawUrl : DEFAULT_ROUTE,
        self.location.origin,
      );

      // Не позволяем уведомлению открыть сторонний сайт.
      if (url.origin !== self.location.origin) {
        return new URL(DEFAULT_ROUTE, self.location.origin).href;
      }

      return url.href;
    } catch (error) {
      return new URL(DEFAULT_ROUTE, self.location.origin).href;
    }
  }

  self.addEventListener('notificationclick', function (event) {
    var notification = event.notification;
    var data = notification && notification.data ? notification.data : {};
    var targetUrl = resolveTargetUrl(data.url);

    event.notification.close();

    event.waitUntil(
      self.clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then(function (clientList) {
          var appWindows = clientList.filter(function (client) {
            return client.url.indexOf(self.location.origin + '/') === 0;
          });

          if (appWindows.length === 0) {
            return self.clients.openWindow ? self.clients.openWindow(targetUrl) : undefined;
          }

          var client = appWindows[0];

          return Promise.resolve(client.focus ? client.focus() : undefined).then(function () {
            if (client.navigate) {
              return client.navigate(targetUrl).catch(function () {
                // Фолбэк для браузеров без ServiceWorkerClient.navigate.
                return client.postMessage({ type: 'lifeos:navigate', url: targetUrl });
              });
            }

            return client.postMessage({ type: 'lifeos:navigate', url: targetUrl });
          });
        }),
    );
  });
})();
