import API from './api';

export const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const toBytes = (b64) => Uint8Array.from(atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function currentSubscription() {
  if (!pushSupported()) return null;
  return (await navigator.serviceWorker.ready).pushManager.getSubscription();
}

export async function enablePush() {
  if (!pushSupported()) throw new Error('This browser cannot receive notifications. On iPhone, install the app first.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings.');
  const { data } = await API.get('/push/key');
  if (!data.key) throw new Error('Notifications are not switched on for PayBack yet.');
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(data.key) }));
  await API.post('/push/subscribe', sub.toJSON());
  navigator.vibrate?.(200);
}

export async function disablePush() {
  const sub = await currentSubscription();
  if (!sub) return;
  await API.post('/push/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe();
}
