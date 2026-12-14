import React, { useCallback, useEffect, useState } from 'react';
import '../../styles/admin/Settings.css';
import API, { errorMessage, fieldErrors } from '../../api';
import { AdminUIProvider, useToast, useConfirm, Field, EmptyState, todayISO, useDebouncedValue } from '../../UI/AdminUI';
import { openWhatsApp } from '../../utils/whatsapp';
import { useNotify } from '../../context/Notify';

const KINDS = [['greeting', 'Greeting'], ['warning', 'Warning'], ['alert', 'Alert'], ['payment', 'Payment status'], ['offer', 'Offer']];

/* pick one or many customers by name / phone / key */
function CustomerPicker({ picked, onChange, multiple }) {
  const [q, setQ] = useState('');
  const dq = useDebouncedValue(q, 250);
  const [found, setFound] = useState([]);
  useEffect(() => {
    if (dq.trim().length < 2) { setFound([]); return undefined; }
    let alive = true;
    API.get('/settings/customers', { params: { search: dq.trim(), limit: 6, status: 'active' } })
      .then(({ data }) => { if (alive) setFound(data.items.map((c) => ({ id: c.id, name: c.name, phone: c.phone }))); })
      .catch(() => { if (alive) setFound([]); });
    return () => { alive = false; };
  }, [dq]);
  const add = (c) => { onChange(multiple ? [...picked.filter((p) => p.id !== c.id), c] : [c]); setQ(''); setFound([]); };
  return (
    <div className="pb-picker">
      <input className="adm-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name, phone or key (2+ letters)" aria-label="Find customer" />
      {found.length > 0 && (
        <ul className="pb-picker-list">
          {found.map((c) => <li key={c.id}><button type="button" onClick={() => add(c)}><strong>{c.name}</strong><small>{c.phone || 'no phone saved'}</small></button></li>)}
        </ul>
      )}
      {picked.length > 0 && (
        <div className="pb-picked">
          {picked.map((c) => (
            <span key={c.id} className="pb-chip pb-chip--pick">{c.name}
              <button type="button" aria-label={`Remove ${c.name}`} onClick={() => onChange(picked.filter((p) => p.id !== c.id))}><i className="sky-icon sky-icon-x" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Recipients({ list, text, canShare }) {
  if (!list?.length) return null;
  return (
    <div className="pb-recipients">
      <p className="adm-help">Press WhatsApp beside each customer to open the chat with the message ready{!canShare ? ' (manual sharing is turned off in Appearance)' : ''}.</p>
      <ul>
        {list.map((r) => (
          <li key={r.id}>
            <span><strong>{r.name}</strong><small>{r.phone || 'no phone saved'}</small></span>
            <button type="button" className="adm-btn adm-btn--sm" disabled={!r.phone || !canShare} onClick={() => openWhatsApp(r.phone, text)}><i className="sky-icon sky-icon-whatsapp" /> WhatsApp</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NotifyPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const { refresh } = useNotify();
  const [cfg, setCfg] = useState({ waAutoShare: true, waManualShare: true });

  /* ---------- send ---------- */
  const [audience, setAudience] = useState('user');
  const [picked, setPicked] = useState([]);
  const [kind, setKind] = useState('greeting');
  const [text, setText] = useState('');
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null);

  /* ---------- offers ---------- */
  const [offers, setOffers] = useState([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const blank = { title: '', text: '', percent: '', validUntil: '', audience: 'all', users: [] };
  const [of, setOf] = useState(blank);
  const [ofErr, setOfErr] = useState({});
  const [saving, setSaving] = useState(false);
  const [offerShare, setOfferShare] = useState(null);

  const loadOffers = useCallback(async () => {
    try { const { data } = await API.get('/notify/offers'); setOffers(data.items); } catch (e) { toast.error(errorMessage(e)); }
    setLoadingOffers(false);
  }, [toast]);

  useEffect(() => {
    document.title = 'PayBack | Notifications and offers';
    API.get('/settings/config').then(({ data }) => setCfg(data)).catch(() => {});
    loadOffers();
  }, [loadOffers]);

  const send = async (e) => {
    e.preventDefault();
    const err = {};
    if (audience === 'user' && !picked.length) err.userId = 'Choose a customer.';
    if (text.trim().length < 2) err.text = 'Type a message.';
    setErrors(err);
    if (Object.keys(err).length) return;
    if (audience !== 'user') {
      const ok = await confirm({ title: 'Send to many customers', verb: 'Send', itemName: audience === 'all' ? 'every active customer' : 'all overdue customers', variant: 'primary', confirmLabel: 'Send now', description: 'Each customer sees it in their notifications for 24 hours.' });
      if (!ok) return;
    }
    setSending(true);
    try {
      const { data } = await API.post('/notify/send', { audience, userId: audience === 'user' ? picked[0].id : undefined, kind, text: text.trim() });
      setSent({ ...data, text: text.trim() });
      toast.success(`Sent to ${data.sent} customer${data.sent === 1 ? '' : 's'}.`, { title: 'Notification sent' });
      setText('');
      refresh();
      if (cfg.waAutoShare && cfg.waManualShare !== false && data.recipients.length === 1 && data.recipients[0].phone) openWhatsApp(data.recipients[0].phone, data.share);
    } catch (e2) {
      const fe = fieldErrors(e2);
      if (Object.keys(fe).length) setErrors(fe); else toast.error(errorMessage(e2));
    }
    setSending(false);
  };

  const createOffer = async (e) => {
    e.preventDefault();
    setSaving(true); setOfErr({});
    try {
      const body = { title: of.title, text: of.text, validUntil: of.validUntil, audience: of.audience, ...(of.percent !== '' ? { percent: Number(of.percent) } : {}), ...(of.audience === 'users' ? { users: of.users.map((u) => u.id) } : {}) };
      const { data } = await API.post('/notify/offers', body);
      toast.success('Offer is live at the top of the customer Home page.', { title: 'Offer created' });
      setOf(blank);
      setOfferShare({ text: data.share, recipients: data.recipients });
      loadOffers(); refresh();
    } catch (e2) {
      const fe = fieldErrors(e2);
      if (Object.keys(fe).length) setOfErr(fe); else toast.error(errorMessage(e2));
    }
    setSaving(false);
  };

  const removeOffer = async (o) => {
    const ok = await confirm({ title: 'Delete offer', itemName: o.title, consequences: ['Customers no longer see it on their Home page.'] });
    if (!ok) return;
    try { await API.delete(`/notify/offers/${o.id}`); toast.success('Offer deleted.'); loadOffers(); refresh(); } catch (e) { toast.error(errorMessage(e)); }
  };

  return (
    <section className="adm-page">
      <div className="adm-page-inner">
        <header className="adm-page-head">
          <div>
            <h1 className="adm-title">Notifications and offers</h1>
            <p className="adm-subtitle">Greetings, warnings, alerts and offers. Everything you send disappears from the customer’s app after 24 hours (offers when they expire).</p>
          </div>
        </header>

        <div className="pb-grid">
          <form className="adm-card pb-card" onSubmit={send} noValidate>
            <h2 className="pb-card-title"><i className="sky-icon sky-icon-send" /> Send a notification</h2>
            <div className="adm-seg" role="group" aria-label="Who gets it">
              {[['user', 'One customer'], ['overdue', 'Overdue customers'], ['all', 'All active']].map(([k, l]) => (
                <button key={k} type="button" className={audience === k ? 'is-active' : ''} aria-pressed={audience === k} onClick={() => setAudience(k)}>{l}</button>
              ))}
            </div>
            {audience === 'user' && (
              <Field label="Customer" required error={errors.userId}><div><CustomerPicker picked={picked} onChange={setPicked} /></div></Field>
            )}
            <Field label="Type"><select className="adm-select" value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
            <Field label="Message" required error={errors.text} hint={`${text.length}/450`}><textarea className="adm-textarea" rows={4} maxLength={450} value={text} onChange={(e) => setText(e.target.value)} placeholder="Hi, your instalment is due tomorrow…" /></Field>
            <button type="submit" className="adm-btn adm-btn--primary" disabled={sending}><i className="sky-icon sky-icon-send" /> {sending ? 'Sending…' : 'Send now'}</button>
            {sent && (
              <div className="pb-sent" role="status">
                <p><i className="sky-icon sky-icon-check-circle" /> Sent to {sent.sent} customer{sent.sent === 1 ? '' : 's'}.</p>
                <Recipients list={sent.recipients} text={sent.share} canShare={cfg.waManualShare !== false} />
              </div>
            )}
          </form>

          <div className="pb-col">
            <form className="adm-card pb-card" onSubmit={createOffer} noValidate>
              <h2 className="pb-card-title"><i className="sky-icon sky-icon-gift" /> Create an offer</h2>
              <div className="pb-two">
                <Field label="Title" required error={ofErr.title}><input className="adm-input" value={of.title} maxLength={60} onChange={(e) => setOf({ ...of, title: e.target.value })} placeholder="Christmas offer" /></Field>
                <Field label="Offer %" error={ofErr.percent} hint="Optional"><input className="adm-input" type="number" min="0" max="100" step="0.5" value={of.percent} onChange={(e) => setOf({ ...of, percent: e.target.value })} placeholder="2" /></Field>
              </div>
              <Field label="Details" required error={ofErr.text}><textarea className="adm-textarea" rows={3} maxLength={300} value={of.text} onChange={(e) => setOf({ ...of, text: e.target.value })} placeholder="Pay the full amount on 25 December and pay only 2% interest." /></Field>
              <div className="pb-two">
                <Field label="Valid until" required error={ofErr.validUntil}><input className="adm-input" type="date" min={todayISO()} value={of.validUntil} onChange={(e) => setOf({ ...of, validUntil: e.target.value })} /></Field>
                <Field label="Who gets it"><select className="adm-select" value={of.audience} onChange={(e) => setOf({ ...of, audience: e.target.value })}><option value="all">All customers</option><option value="users">Selected customers</option></select></Field>
              </div>
              {of.audience === 'users' && <Field label="Customers" error={ofErr.users}><div><CustomerPicker multiple picked={of.users} onChange={(users) => setOf({ ...of, users })} /></div></Field>}
              <button type="submit" className="adm-btn adm-btn--primary" disabled={saving}><i className="sky-icon sky-icon-plus" /> {saving ? 'Saving…' : 'Publish offer'}</button>
              {offerShare && (
                <div className="pb-sent" role="status">
                  <p><i className="sky-icon sky-icon-check-circle" /> Offer published.</p>
                  {cfg.waManualShare !== false && <button type="button" className="adm-btn adm-btn--sm" onClick={() => openWhatsApp('', offerShare.text)}><i className="sky-icon sky-icon-whatsapp" /> Share on WhatsApp</button>}
                  <Recipients list={offerShare.recipients} text={offerShare.text} canShare={cfg.waManualShare !== false} />
                </div>
              )}
            </form>

            <div className="adm-card pb-card">
              <h2 className="pb-card-title"><i className="sky-icon sky-icon-megaphone" /> Live offers</h2>
              {loadingOffers ? <p className="adm-help">Loading…</p> : offers.length === 0
                ? <EmptyState icon="sky-icon-gift" title="No live offers" text="Offers you publish appear here until they expire." />
                : (
                  <ul className="pb-offers">
                    {offers.map((o) => (
                      <li key={o.id}>
                        <div><strong>{o.title}{o.percent != null ? ` · ${o.percent}%` : ''}</strong><small>{o.audience === 'all' ? 'All customers' : `${o.users.length} customer${o.users.length === 1 ? '' : 's'}`} · until {o.validUntil}</small><p>{o.text}</p></div>
                        <button type="button" className="adm-btn adm-btn--sm adm-btn--danger" onClick={() => removeOffer(o)}><i className="sky-icon sky-icon-trash" /> Delete</button>
                      </li>
                    ))}
                  </ul>
                )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Notify() {
  return <AdminUIProvider><NotifyPage /></AdminUIProvider>;
}
