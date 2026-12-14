'use strict';
/* Notifications, offers, WhatsApp wording and key editing — no database needed. */
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/never-connects';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.ADMIN_SECRET_KEY = 'TESTADMIN1';

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('./server');
const Message = require('./models/Message');
const User = require('./models/User');
const Settings = require('./models/Settings');
const N = require('./utils/notices');
const { makeSecretKey } = require('./utils/secretkey');

const sign = (role) => jwt.sign({ sub: role === 'admin' ? 'admin' : '64b000000000000000000001', role }, process.env.JWT_SECRET, { expiresIn: '1h' });
const ADMIN = `Bearer ${sign('admin')}`;
const USER = `Bearer ${sign('user')}`;
const ID = '64b000000000000000000001';

test('new keys start with PB and keep the old date + order pattern; old VK keys are still plain strings in the database', () => {
  assert.equal(makeSecretKey(1, new Date('2004-07-13T10:00:00+05:30')), 'PB1307200401');
  assert.equal(User.schema.path('secretKey').options.immutable, undefined);   // admin may edit a key later
});

test('notifications need the right role', async () => {
  assert.equal((await request(app).get('/api/notify/user')).status, 401);
  assert.equal((await request(app).get('/api/notify/user').set('Authorization', ADMIN)).status, 403);
  assert.equal((await request(app).get('/api/notify/admin').set('Authorization', USER)).status, 403);
  assert.equal((await request(app).get('/api/notify/offers').set('Authorization', USER)).status, 403);
});

test('sending and offers are validated before touching the database', async () => {
  let r = await request(app).post('/api/notify/send').set('Authorization', ADMIN).send({ audience: 'user', text: 'Hello there' });
  assert.equal(r.status, 400);
  r = await request(app).post('/api/notify/send').set('Authorization', ADMIN).send({ audience: 'all', text: 'x' });
  assert.equal(r.status, 400);
  r = await request(app).post('/api/notify/offers').set('Authorization', ADMIN).send({ title: 'Christmas offer', text: 'Pay in full and get 2% interest only.', validUntil: '2026-12-25', audience: 'users' });
  assert.equal(r.status, 400);
  r = await request(app).post('/api/notify/offers').set('Authorization', ADMIN).send({ title: 'Hi', text: 'short', validUntil: '2026-13-45' });
  assert.equal(r.status, 400);
  r = await request(app).delete('/api/notify/offers/not-an-id').set('Authorization', ADMIN);
  assert.equal(r.status, 400);
});

test('admin can edit a secret key, but only to a safe format', async () => {
  let r = await request(app).patch(`/api/settings/customers/${ID}`).set('Authorization', ADMIN).send({ secretKey: 'ab c' });
  assert.equal(r.status, 400);
  r = await request(app).patch(`/api/settings/customers/${ID}`).set('Authorization', ADMIN).send({ secretKey: 'pb' });
  assert.equal(r.status, 400);
});

test('messages are chat by default; notices share the same 24 h collection', () => {
  const m = new Message({ user: ID, from: 'a', text: 'hi' });
  assert.equal(m.kind, 'chat');
  assert.equal(m.validateSync(), undefined);
  assert.equal(new Message({ user: ID, from: 'a', text: 'Thanks', kind: 'payment', auto: true }).validateSync(), undefined);
  assert.ok(new Message({ user: ID, from: 'a', text: 'x', kind: 'nope' }).validateSync());
  assert.equal(Message.schema.path('at').options.index.expireAfterSeconds, 86400);
});

test('settings default to WhatsApp sharing on and hold offers inside the single document', () => {
  const s = new Settings({});
  assert.equal(s.waAutoShare, true);
  assert.equal(s.waManualShare, true);
  assert.deepEqual([...s.offers], []);
});

test('automatic wording: payment thanks, completion, warnings and the automatic-message note', () => {
  const loan = { principal: 15000, schedule: 'Weekly', balance: 4950, progress: 70, nextDue: '2026-12-10', nextAmount: 900, endDate: '2026-12-20', pending: 2, arrears: 1800, writtenOff: 0, status: 'overdue' };
  const pay = N.paymentText({ name: 'Anitha Raj', loan, amount: 900, method: 'UPI' });
  assert.match(pay, /Thank you, Anitha!/);
  assert.match(pay, /₹900 by UPI/);
  assert.match(pay, /Balance ₹4,950, 70% repaid/);
  assert.match(pay, /10 Dec 2026/);
  assert.match(N.overdueText({ name: 'Anitha', loan }), /2 instalments missed/);
  assert.match(N.dueSoonText({ name: 'Anitha', loan, days: 1 }), /due tomorrow/);
  assert.match(N.completedText({ name: 'Anitha', loan: { ...loan, writtenOff: 500 } }), /₹500 was written off/);
  assert.match(N.withNote('Hi'), /automatic message from PayBack/);
  assert.equal(N.greetingWord(9), 'Good morning');
  assert.equal(N.greetingWord(20), 'Good evening');
  assert.ok(N.paymentText({ name: 'x'.repeat(2000), loan, amount: 1, method: 'Cash' }).length <= 480);
  assert.equal(N.offerText({ title: 'Christmas offer', percent: 2, text: 'Pay in full on 25 Dec.', validUntil: '2026-12-25T18:00:00Z' }), 'Christmas offer (2%): Pay in full on 25 Dec. Valid until 25 Dec 2026.');
});
