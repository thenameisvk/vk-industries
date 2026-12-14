'use strict';
/* =====================================================================
   Wording of every automatic PayBack message (in-app + WhatsApp).
   Pure functions: nothing is stored here, nothing needs a database.
   `loan` is the object produced by utils/serialize.serializeLoan.
   ===================================================================== */
const AUTO_NOTE = 'This is an automatic message from PayBack. Please do not reply here; use the chat in the app.';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => {
  if (!iso) return 'soon';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
};
const first = (name) => String(name || '').trim().split(/\s+/)[0] || 'there';
const label = (loan) => `${inr(loan.principal)} ${String(loan.schedule || '').toLowerCase()} entry`;
const cut = (t, n = 480) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);
const withNote = (text) => `${text}\n\n${AUTO_NOTE}`;
const greetingWord = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');
const daysBetween = (fromISO, toISO) => Math.round((Date.parse(`${toISO}T00:00:00Z`) - Date.parse(`${fromISO}T00:00:00Z`)) / 86400000);

function paymentText({ name, loan, amount, method }) {
  const next = loan.balance > 0 && loan.nextDue ? ` Next instalment ${inr(loan.nextAmount)} on ${fmtDate(loan.nextDue)}.` : '';
  return cut(`Thank you, ${first(name)}! We received ${inr(amount)} by ${method} for your ${label(loan)}. Balance ${inr(loan.balance)}, ${loan.progress}% repaid.${next}`);
}
function completedText({ name, loan }) {
  const off = loan.writtenOff > 0 ? ` ${inr(loan.writtenOff)} was written off.` : '';
  return cut(`Congratulations, ${first(name)}! Your ${label(loan)} is now completed.${off} Thank you for choosing PayBack. You can download your bill from the app.`);
}
function overdueText({ name, loan }) {
  const missed = loan.pending > 0 ? ` ${loan.pending} instalment${loan.pending > 1 ? 's' : ''} missed.` : '';
  return cut(`Alert, ${first(name)}: your ${label(loan)} is overdue. ${inr(loan.balance)} is still due.${missed} Late interest is being added every day until it is paid. Please pay now.`);
}
function dueSoonText({ name, loan, days }) {
  const when = days <= 0 ? 'today' : days === 1 ? 'tomorrow' : `on ${fmtDate(loan.nextDue)}`;
  return cut(`Hi ${first(name)}, your instalment of ${inr(loan.nextAmount)} for the ${label(loan)} is due ${when}. Paying on time keeps your interest low.`);
}
function endingText({ name, loan, days }) {
  return cut(`Hi ${first(name)}, your ${label(loan)} ends in ${days} day${days === 1 ? '' : 's'} (${fmtDate(loan.endDate)}). ${inr(loan.balance)} is left. Finish on time to avoid extra interest.`);
}
function pendingText({ name, loan }) {
  return cut(`Hi ${first(name)}, ${loan.pending} instalment${loan.pending > 1 ? 's' : ''} of your ${label(loan)} ${loan.pending > 1 ? 'were' : 'was'} missed (${inr(loan.arrears)}). The reduced interest no longer applies until the account is completed. Please pay as soon as you can.`);
}
function welcomeText({ name, loans }) {
  const open = loans.filter((l) => !l.closed);
  const clean = open.length > 0 && open.every((l) => l.pending === 0 && l.status !== 'overdue');
  const body = open.length ? `You have ${open.length} active account${open.length > 1 ? 's' : ''}.` : 'All your accounts are completed.';
  return `${body}${clean ? ' You have no pending payments, so your reduced interest stays.' : ''}`;
}
function offerText(o) {
  const pct = o.percent != null ? ` (${o.percent}%)` : '';
  return cut(`${o.title}${pct}: ${o.text} Valid until ${fmtDate(new Date(o.validUntil).toISOString().slice(0, 10))}.`);
}

module.exports = {
  AUTO_NOTE, inr, fmtDate, first, cut, withNote, greetingWord, daysBetween,
  paymentText, completedText, overdueText, dueSoonText, endingText, pendingText, welcomeText, offerText,
};
