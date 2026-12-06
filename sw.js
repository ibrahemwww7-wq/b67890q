/* عامل الخدمة: يجعل البرنامج قابلاً للتثبيت، ويفتحه حتى بلا إنترنت.
   الشبكة أولاً دائماً (فيصل أي تحديث فوراً)، والنسخة المحفوظة احتياط فقط عند انقطاع الإنترنت.
   لا يتدخل في طلبات جدول Google (script.google.com) ولا في أي طلب ليس GET. */
const PREFIX = 'grades-';
const CACHE = PREFIX + 'v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => caches.open(CACHE).then(c => c.match(r, { ignoreSearch: true })).then(m => m || (r.mode === 'navigate' ? caches.open(CACHE).then(c => c.match('./index.html')) : undefined))
    .then(m => m || new Response('', { status: 504 }))));
});
