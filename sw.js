const CACHE = 'bible-unified-v40';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './study-data.js', './study-tools.js', './bible-guide-data.js', './bible-guide.js', './keyverses-data.js', './keyverses.js', './voice-test.js', './stamp-board.js', './collections.js',
  './icon-192.png', './icon-512.png', './icon-180.png', './icon-maskable-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, {cache: 'reload'}))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // 기기 간 동기화 요청은 저장본을 쓰지 않고 항상 서버로
  if (new URL(e.request.url).pathname.startsWith('/api/')) return;
  // 중국어·영어 성경 파일(cuv.json·web.json)은 앱이 기기(IndexedDB)에 따로 저장하므로 여기서는 담아 두지 않는다
  if (/\/(cuv|web)\.json$/.test(new URL(e.request.url).pathname)) return;
  const isPage = e.request.mode === 'navigate' || e.request.destination === 'document';
  if (isPage) {
    // 앱 화면(index.html)은 인터넷이 되면 항상 최신본을 받고, 안 되면 저장본으로 연다
    e.respondWith(
      fetch(e.request, {cache: 'no-cache'}).then(resp => {
        if (resp.ok) { const copy = resp.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)).catch(()=>{}); }
        return resp;
      }).catch(() => caches.match('./index.html').then(r => r || caches.match('./')))
    );
    return;
  }
  // 학습 도우미·읽기 길잡이·주요성구 스크립트도 화면처럼: 인터넷이 되면 최신본, 안 되면 저장본
  const u = new URL(e.request.url);
  if (u.origin === self.location.origin && /\/(study|bible-guide|keyverses|voice-test|stamp-board|collections)[\w-]*\.js$/.test(u.pathname)) {
    e.respondWith(
      fetch(e.request, {cache: 'no-cache'}).then(resp => {
        if (resp.ok) { const copy = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{}); }
        return resp;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // 아이콘 등 나머지는 저장본 우선
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(resp => {
      const copy = resp.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy)).catch(()=>{});
      return resp;
    }).catch(() => caches.match('./index.html')))
  );
});
