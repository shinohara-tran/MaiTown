// Service worker chỉ để nhận thông báo đẩy của Phố Mai. Không cache, không chạy nền việc gì khác.
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { /* thân hỏng: dùng câu mặc định */ }
  event.waitUntil(self.registration.showNotification(data.title || "Phố Mai", {
    body: data.body || "Một nơi bạn theo dõi có thay đổi. Mở Phố Mai để xem.",
    icon: "icon.svg",
    badge: "icon.svg",
    data: { url: data.url || self.registration.scope },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data && event.notification.data.url;
  // Chỉ mở trang trong phạm vi của web này, không mở link lạ trong thân thông báo.
  const target = url && url.startsWith(self.registration.scope) ? url : self.registration.scope;
  event.waitUntil(self.clients.openWindow(target));
});
