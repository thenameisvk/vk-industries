/* Install support: registers the service worker and keeps the browser's
   install prompt until the person taps "Install app". */
let promptEvent = null;
const listeners = new Set();
const tell = () => listeners.forEach((fn) => fn());

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvent = e; tell(); });
window.addEventListener('appinstalled', () => { promptEvent = null; tell(); });
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

export const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const onInstallChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export async function installApp() {
  if (promptEvent) {
    const e = promptEvent;
    promptEvent = null;
    await e.prompt();
    tell();
    return;
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  window.alert(ios
    ? 'In Safari, tap Share, then "Add to Home Screen".'
    : 'Open the browser menu, then choose "Install app" or "Add to Home screen".');
}
