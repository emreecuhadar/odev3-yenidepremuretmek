import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js');
  // İlk ziyarette yüklenen dosyalar da çevrimdışı kullanım için önbelleğe girsin
  window.addEventListener('load', async () => {
    const urls = ['./', ...performance.getEntriesByType('resource').map((r) => r.name)];
    const cache = await caches.open('hakrehberi-v1');
    await Promise.all(urls.map((u) => cache.add(u).catch(() => {})));
  });
}
