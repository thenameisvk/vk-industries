'use strict';
const express = require('express');
const User = require('../models/User');
const push = require('../utils/push');
const { requireUser } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/http');

const router = express.Router();
// only real browser push services, so the server cannot be made to call other addresses
const HOSTS = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//i;

router.get('/key', requireUser, (req, res) => res.json({ key: push.enabled() ? push.publicKey : null }));

router.post('/subscribe', requireUser, asyncHandler(async (req, res) => {
  const { endpoint, keys } = req.body || {};
  if (typeof endpoint !== 'string' || endpoint.length > 600 || !HOSTS.test(endpoint)
    || typeof keys?.p256dh !== 'string' || typeof keys?.auth !== 'string' || keys.p256dh.length > 200 || keys.auth.length > 100) {
    throw new AppError(400, 'This browser sent an unusable notification address.');
  }
  // one device belongs to whoever signed in on it last
  await User.updateMany({ 'pushSubs.endpoint': endpoint }, { $pull: { pushSubs: { endpoint } } });
  await User.updateOne({ _id: req.customer._id }, { $push: { pushSubs: { $each: [{ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }], $slice: -5 } } });
  res.json({ ok: true });
}));

router.post('/unsubscribe', requireUser, asyncHandler(async (req, res) => {
  await User.updateOne({ _id: req.customer._id }, { $pull: { pushSubs: { endpoint: String(req.body?.endpoint || '') } } });
  res.json({ ok: true });
}));

module.exports = router;
