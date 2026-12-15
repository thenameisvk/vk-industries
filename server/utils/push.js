'use strict';
/* Web Push. Stays switched off until both VAPID keys are set, so a deploy
   without them behaves exactly as before. */
const webpush = require('web-push');
const User = require('../models/User');

const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
let enabled = false;
if (publicKey && privateKey) {
  try { webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:admin@example.com', publicKey, privateKey); enabled = true; }
  catch (e) { console.error('Push disabled:', e.message); }
}

async function notify(userId, body) {
  if (!enabled) return;
  const user = await User.findById(userId).select('+pushSubs').lean();
  await Promise.all((user?.pushSubs || []).map((s) => webpush
    .sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ title: 'PayBack', body }), { TTL: 86400 })
    .catch((e) => (e.statusCode === 404 || e.statusCode === 410
      ? User.updateOne({ _id: userId }, { $pull: { pushSubs: { endpoint: s.endpoint } } })
      : null))));
}

module.exports = { enabled: () => enabled, publicKey, notify };
