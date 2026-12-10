// 신수학 서비스 워커: 홈 화면 설치용. 2단계에서 푸시 알림을 여기에 붙입니다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
