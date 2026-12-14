'use strict';
/* =====================================================================
   /api/notify — notifications and offers.
   • Stored notices (payment thank-you, admin messages) are rows in the
     existing `messages` collection and disappear after 24 h (TTL index).
   • Warnings / alerts / greetings are CALCULATED on request from the live
     cash data — so they are always current and cost no storage.
   • Offers live inside the single settings document.
   ===================================================================== */
const express = require('express');
const env = require('../config/env');
const User = require('../models/User');
const Cash = require('../models/Cash');
const Settings = require('../models/Settings');
const Message = require('../models/Message');
const M = require('../loanMath');
const N = require('../utils/notices');
const validate = require('../middleware/validate');
const { requireAdmin, requireUser } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../utils/http');
const { serializeLoan } = require('../utils/serialize');
const V = require('../utils/validators');

const router = express.Router();
const DAY_MS = 24 * 3600 * 1000;
const SEVERITY = { alert: 0, warning: 1, chat: 2, payment: 3, offer: 4, greeting: 5 };
const today = (now) => M.istParts(now).date;

const offerEnd = (iso) => M.istInstant(iso, '23:59');
const activeFor = (s, userId, now) => (s.offers || []).filter((o) => new Date(o.validUntil) >= now
  && (o.audience !== 'users' || (o.users || []).some((u) => String(u) === String(userId))));
const mapOffer = (o) => ({
  id: String(o._id), title: o.title, text: o.text, percent: o.percent ?? null,
  validUntil: M.istParts(new Date(o.validUntil)).date, audience: o.audience, users: (o.users || []).map(String),
});

/** warnings / alerts worked out from one customer's accounts */
function derive(name, loans, now) {
  const out = [];
  const day = today(now);
  loans.filter((l) => !l.closed && l.balance > 0).forEach((l) => {
    if (l.status === 'overdue') {
      out.push({ kind: 'alert', title: 'Payment overdue', text: N.overdueText({ name, loan: l }), loan: l });
      return;
    }
    if (l.status === 'due-soon') {
      const left = Math.max(0, N.daysBetween(day, l.endDate));
      out.push({ kind: 'alert', title: `Account ends in ${left} day${left === 1 ? '' : 's'}`, text: N.endingText({ name, loan: l, days: left }), loan: l });
    }
    if (l.pending > 0) out.push({ kind: 'warning', title: 'Missed instalments', text: N.pendingText({ name, loan: l }), loan: l });
    if (l.nextDue) {
      const days = N.daysBetween(day, l.nextDue);
      if (days <= 1 && days >= 0) out.push({ kind: 'warning', title: days === 0 ? 'Instalment due today' : 'Instalment due tomorrow', text: N.dueSoonText({ name, loan: l, days }), loan: l });
    }
  });
  return out;
}

/* ---------------- CUSTOMER: everything for the bell + offer banner ---------------- */
router.get('/user', requireUser, asyncHandler(async (req, res) => {
  const now = new Date();
  const since = new Date(now.getTime() - DAY_MS);
  const [stored, docs, settings] = await Promise.all([
    Message.find({ user: req.customer._id, from: 'a', kind: { $in: Message.NOTICE_KINDS }, at: { $gte: since } }).sort({ at: -1 }).limit(40).lean(),
    Cash.find({ user: req.customer._id }).lean(),
    Settings.main(),
  ]);
  const loans = docs.map((d) => serializeLoan(d, now));
  const name = req.customer.name;
  const hour = Number(M.istParts(now).time.slice(0, 2));
  const offers = activeFor(settings, req.customer._id, now).map(mapOffer);

  const items = [];
  derive(name, loans, now).forEach((d, i) => items.push({
    id: `d-${i}-${d.kind}`, kind: d.kind, title: d.title, text: d.text, at: now.toISOString(), expiresAt: null, auto: true, share: N.withNote(d.text),
  }));
  stored.forEach((m) => items.push({
    id: String(m._id), kind: m.kind, title: { payment: 'Payment received', greeting: 'Thank you', offer: 'New offer', warning: 'Warning', alert: 'Alert' }[m.kind],
    text: m.text, at: m.at.toISOString(), expiresAt: new Date(m.at.getTime() + DAY_MS).toISOString(), auto: !!m.auto, share: m.auto ? N.withNote(m.text) : m.text,
  }));
  offers.forEach((o) => items.push({
    id: `o-${o.id}`, kind: 'offer', title: o.title, text: N.offerText({ ...o, validUntil: offerEnd(o.validUntil) }), at: now.toISOString(), expiresAt: null, auto: true,
    share: N.withNote(N.offerText({ ...o, validUntil: offerEnd(o.validUntil) })),
  }));
  items.push({
    id: 'd-greeting', kind: 'greeting', title: `${N.greetingWord(hour)}, ${N.first(name)}`, text: N.welcomeText({ name, loans }),
    at: now.toISOString(), expiresAt: null, auto: true, share: null,
  });
  items.sort((a, b) => (SEVERITY[a.kind] - SEVERITY[b.kind]) || (new Date(b.at) - new Date(a.at)));
  res.json({ items, offers, waManualShare: settings.waManualShare !== false, serverTime: now.toISOString() });
}));

/* ---------------- ADMIN: what needs attention right now ---------------- */
router.get('/admin', requireAdmin, asyncHandler(async (req, res) => {
  const now = new Date();
  const since = new Date(now.getTime() - DAY_MS);
  const [open, recent, unread] = await Promise.all([
    Cash.find({ 'closed.at': { $exists: false } }).limit(3000).lean(),
    Cash.find({ 'payments.at': { $gte: since } }).limit(300).lean(),
    Message.countDocuments({ from: 'u', read: false }),
  ]);
  const ids = [...new Set([...open, ...recent].map((c) => String(c.user)))];
  const users = new Map((await User.find({ _id: { $in: ids } }).select('name phone').lean()).map((u) => [String(u._id), u]));

  const items = [];
  const byUser = new Map();
  open.forEach((c) => {
    const k = String(c.user);
    if (!byUser.has(k)) byUser.set(k, []);
    byUser.get(k).push(serializeLoan(c, now));
  });
  byUser.forEach((loans, k) => {
    const u = users.get(k);
    if (!u) return;
    derive(u.name, loans, now).forEach((d, i) => items.push({
      id: `d-${k}-${i}`, kind: d.kind, title: `${u.name}: ${d.title}`, text: d.text, at: now.toISOString(),
      userId: k, phone: u.phone || '', share: N.withNote(d.text),
    }));
  });
  recent.forEach((c) => {
    const u = users.get(String(c.user));
    if (!u) return;
    (c.payments || []).filter((p) => p.at >= since).forEach((p) => items.push({
      id: `p-${p._id}`, kind: 'payment', title: `${u.name} paid ${N.inr(p.amount / 100)}`, text: `${p.method} on ${M.istParts(p.at).date} at ${M.istParts(p.at).time}`,
      at: p.at.toISOString(), userId: String(c.user), phone: u.phone || '', share: null,
    }));
  });
  if (unread > 0) items.push({ id: 'chat', kind: 'chat', title: `${unread} unread message${unread > 1 ? 's' : ''}`, text: 'Open the dashboard inbox to reply.', at: now.toISOString(), share: null });
  items.sort((a, b) => (SEVERITY[a.kind] - SEVERITY[b.kind]) || (new Date(b.at) - new Date(a.at)));
  const counts = { alert: 0, warning: 0, payment: 0, chat: unread };
  items.forEach((i) => { if (counts[i.kind] !== undefined && i.kind !== 'chat') counts[i.kind] += 1; });
  res.json({ items: items.slice(0, 80), counts, serverTime: now.toISOString() });
}));

/* ---------------- ADMIN: send a notification ---------------- */
router.post('/send', requireAdmin, validate({ body: V.sendBody }), asyncHandler(async (req, res) => {
  const b = req.valid.body;
  let users;
  if (b.audience === 'user') {
    users = await User.find({ _id: b.userId }).select('name phone').lean();
    if (!users.length) throw new AppError(404, 'Customer not found.');
  } else if (b.audience === 'all') {
    users = await User.find({ status: 'active' }).select('name phone').limit(1000).lean();
  } else {
    const now = new Date();
    const open = await Cash.find({ 'closed.at': { $exists: false } }).limit(3000).lean();
    const late = new Set(open.filter((c) => serializeLoan(c, now).status === 'overdue').map((c) => String(c.user)));
    users = await User.find({ _id: { $in: [...late] } }).select('name phone').lean();
  }
  if (!users.length) return res.json({ sent: 0, recipients: [], share: N.withNote(b.text) });
  await Message.insertMany(users.map((u) => ({ user: u._id, from: 'a', kind: b.kind, auto: false, text: b.text })));
  res.status(201).json({
    sent: users.length,
    share: b.text,
    recipients: users.slice(0, 200).map((u) => ({ id: String(u._id), name: u.name, phone: u.phone || '' })),
  });
}));

/* ---------------- ADMIN: offers ---------------- */
const prune = () => Settings.updateOne({ _id: 'main' }, { $pull: { offers: { validUntil: { $lt: new Date() } } } });

router.get('/offers', requireAdmin, asyncHandler(async (req, res) => {
  await Settings.main();
  await prune();
  const s = await Settings.main();
  res.json({ items: (s.offers || []).map(mapOffer) });
}));

router.post('/offers', requireAdmin, validate({ body: V.offerBody }), asyncHandler(async (req, res) => {
  const b = req.valid.body;
  await Settings.main();
  await prune();
  const cur = await Settings.main();
  if ((cur.offers || []).length >= 10) throw new AppError(409, 'You can keep up to 10 offers. Delete one first.');
  const offer = { title: b.title, text: b.text, validUntil: offerEnd(b.validUntil), audience: b.audience, ...(b.percent != null ? { percent: b.percent } : {}), ...(b.audience === 'users' ? { users: b.users } : {}) };
  const s = await Settings.findOneAndUpdate({ _id: 'main' }, { $push: { offers: offer } }, { new: true }).lean();
  const saved = s.offers[s.offers.length - 1];
  let recipients = [];
  if (b.audience === 'users') {
    const users = await User.find({ _id: { $in: b.users } }).select('name phone').lean();
    const text = N.offerText({ ...offer, validUntil: offer.validUntil });
    if (users.length) await Message.insertMany(users.map((u) => ({ user: u._id, from: 'a', kind: 'offer', auto: false, text })));
    recipients = users.map((u) => ({ id: String(u._id), name: u.name, phone: u.phone || '' }));
  }
  res.status(201).json({ offer: mapOffer(saved), share: N.withNote(N.offerText({ ...saved })), recipients });
}));

router.patch('/offers/:offerId', requireAdmin, validate({ params: V.offerParam, body: V.offerPatch }), asyncHandler(async (req, res) => {
  const b = req.valid.body;
  const $set = {};
  ['title', 'text', 'percent', 'audience'].forEach((k) => { if (b[k] !== undefined) $set[`offers.$.${k}`] = b[k]; });
  if (b.validUntil) $set['offers.$.validUntil'] = offerEnd(b.validUntil);
  if (b.users) $set['offers.$.users'] = b.users;
  const s = await Settings.findOneAndUpdate({ _id: 'main', 'offers._id': req.valid.params.offerId }, { $set }, { new: true }).lean();
  if (!s) throw new AppError(404, 'Offer not found.');
  res.json(mapOffer(s.offers.find((o) => String(o._id) === req.valid.params.offerId)));
}));

router.delete('/offers/:offerId', requireAdmin, validate({ params: V.offerParam }), asyncHandler(async (req, res) => {
  const r = await Settings.updateOne({ _id: 'main' }, { $pull: { offers: { _id: req.valid.params.offerId } } });
  if (!r.modifiedCount) throw new AppError(404, 'Offer not found.');
  res.json({ ok: true });
}));

module.exports = router;
