import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API, { errorMessage } from '../api';
import { useAuth } from '../context/Authcontext';
import { useNotify } from '../context/Notify';
import { FONTS, usePrefs } from '../context/Prefs';
import { LANGUAGES, getLanguage, setLanguage } from '../utils/translate';
import { openWhatsApp } from '../utils/whatsapp';
import '../styles/payback.css';

const KIND = {
  alert: { icon: 'sky-icon-alert-octagon-filled', label: 'Alert' },
  warning: { icon: 'sky-icon-alert-triangle-filled', label: 'Warning' },
  payment: { icon: 'sky-icon-check-circle-filled', label: 'Payment' },
  offer: { icon: 'sky-icon-gift-filled', label: 'Offer' },
  greeting: { icon: 'sky-icon-smile-filled', label: 'Greeting' },
  chat: { icon: 'sky-icon-message-filled', label: 'Message' },
};

function timeLeft(iso) {
  if (!iso) return null;
  const ms = new Date(iso) - Date.now();
  if (ms <= 0) return 'expiring';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m left` : `${m}m left`;
}

function Sheet({ title, icon, onClose, children, foot }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="pb-sheet-wrap" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="pb-sheet-scrim" aria-label="Close" onClick={onClose} />
      <section className="pb-sheet">
        <header className="pb-sheet-head">
          <h2><i className={`sky-icon ${icon}`} aria-hidden="true" /> {title}</h2>
          <button type="button" className="pb-icon-btn" onClick={onClose} aria-label="Close"><i className="sky-icon sky-icon-x" /></button>
        </header>
        <div className="pb-sheet-body">{children}</div>
        {foot && <footer className="pb-sheet-foot">{foot}</footer>}
      </section>
    </div>
  );
}

/* ---------------------------------------------------------------- notifications */
function NotifyPanel({ onClose }) {
  const { session } = useAuth();
  const { items, waManualShare, refresh, markSeen } = useNotify();
  const { speak, stop, speaking, canSpeak, prefs } = usePrefs();
  const navigate = useNavigate();
  const isAdmin = session?.role === 'admin';
  const [filter, setFilter] = useState('all');

  useEffect(() => { refresh(); const t = setTimeout(markSeen, 1200); return () => { clearTimeout(t); stop(); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => items.filter((i) => filter === 'all' || i.kind === filter), [items, filter]);
  const tabs = [['all', 'All'], ['alert', 'Alerts'], ['warning', 'Warnings'], ['payment', 'Payments'], ['offer', 'Offers']];
  const canShare = isAdmin || waManualShare;

  return (
    <Sheet title="Notifications" icon="sky-icon-bell" onClose={onClose}
      foot={<p className="pb-note"><i className="sky-icon sky-icon-hourglass" /> Notifications delete themselves 24 hours after they are sent. Warnings and alerts update as your accounts change.</p>}>
      <div className="pb-tabs" role="tablist">
        {tabs.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={filter === k} className={`pb-tab ${filter === k ? 'is-on' : ''}`} onClick={() => setFilter(k)}>{l}</button>)}
      </div>
      <div className="pb-row-actions">
        {canSpeak && prefs.voice && (speaking
          ? <button type="button" className="pb-btn pb-btn--sm" onClick={stop}><i className="sky-icon sky-icon-pause-filled" /> Stop</button>
          : <button type="button" className="pb-btn pb-btn--sm pb-btn--red" disabled={!shown.length} onClick={() => speak(shown.map((i) => `${i.title}. ${i.text}`))}><i className="sky-icon sky-icon-volume" /> Listen to all</button>)}
        {isAdmin && <button type="button" className="pb-btn pb-btn--sm" onClick={() => { onClose(); navigate('/admin/notify'); }}><i className="sky-icon sky-icon-send" /> Notification centre</button>}
      </div>
      {shown.length === 0 && <p className="pb-empty"><i className="sky-icon sky-icon-bell-off" /> Nothing here right now.</p>}
      <ul className="pb-list">
        {shown.map((n) => {
          const k = KIND[n.kind] || KIND.greeting;
          const left = timeLeft(n.expiresAt);
          return (
            <li key={`${n.id}|${n.text.slice(0, 12)}`} className={`pb-item pb-item--${n.kind}`}>
              <span className="pb-item-ico"><i className={`sky-icon ${k.icon}`} aria-hidden="true" /></span>
              <div className="pb-item-main">
                <div className="pb-item-top"><strong>{n.title}</strong><span className="pb-chip">{k.label}</span></div>
                <p>{n.text}</p>
                <div className="pb-item-foot">
                  <span className="pb-item-meta">
                    {n.auto && <span title="Sent automatically by PayBack"><i className="sky-icon sky-icon-robot" /> Automatic</span>}
                    {left && <span><i className="sky-icon sky-icon-hourglass" /> {left}</span>}
                  </span>
                  <span className="pb-item-btns">
                    {canSpeak && prefs.voice && <button type="button" className="pb-icon-btn" aria-label="Listen" title="Listen" onClick={() => speak(`${n.title}. ${n.text}`)}><i className="sky-icon sky-icon-volume" /></button>}
                    {canShare && n.share && <button type="button" className="pb-icon-btn pb-icon-btn--wa" aria-label="Share on WhatsApp" title="Share on WhatsApp" onClick={() => openWhatsApp(isAdmin ? n.phone : '', n.share)}><i className="sky-icon sky-icon-whatsapp" /></button>}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ---------------------------------------------------------------- appearance */
function PrefsPanel({ onClose }) {
  const { session } = useAuth();
  const { prefs, update, speak, canSpeak } = usePrefs();
  const [q, setQ] = useState('');
  const [cfg, setCfg] = useState(null);
  const [err, setErr] = useState('');
  const current = getLanguage();
  const isAdmin = session?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    API.get('/settings/config').then(({ data }) => setCfg(data)).catch((e) => setErr(errorMessage(e)));
  }, [isAdmin]);

  const toggleCfg = async (field) => {
    const next = !cfg[field];
    setCfg((c) => ({ ...c, [field]: next }));
    try { await API.put('/settings/config', { [field]: next }); } catch (e) { setCfg((c) => ({ ...c, [field]: !next })); setErr(errorMessage(e)); }
  };

  const langs = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? LANGUAGES.filter((l) => l.name.toLowerCase().includes(s) || l.native.toLowerCase().includes(s) || l.code.toLowerCase() === s) : LANGUAGES;
  }, [q]);

  return (
    <Sheet title="Appearance and language" icon="sky-icon-sliders" onClose={onClose}>
      <h3 className="pb-h">Theme</h3>
      <div className="pb-seg" role="group" aria-label="Theme">
        {[['light', 'sky-icon-sun', 'Light'], ['dark', 'sky-icon-moon-star', 'Dark'], ['system', 'sky-icon-moon-star', 'System']].map(([k, i, l]) => (
          <button key={k} type="button" className={prefs.theme === k ? 'is-on' : ''} aria-pressed={prefs.theme === k} onClick={() => update({ theme: k })}><i className={`sky-icon ${i}`} /> {l}</button>
        ))}
      </div>
      <p className="pb-note">System follows your phone or computer setting.</p>

      <h3 className="pb-h">Font</h3>
      <div className="pb-fonts">
        {FONTS.map((f) => (
          <button key={f.id} type="button" className={`pb-font ${prefs.font === f.id ? 'is-on' : ''}`} aria-pressed={prefs.font === f.id} style={{ fontFamily: f.css }} onClick={() => update({ font: f.id })}>
            <span>Aa ₹3,960</span><small>{f.label}</small>
          </button>
        ))}
      </div>
      <div className="pb-seg pb-seg--sm" role="group" aria-label="Text size">
        {[['s', 'Small'], ['m', 'Normal'], ['l', 'Large']].map(([k, l]) => <button key={k} type="button" className={prefs.size === k ? 'is-on' : ''} aria-pressed={prefs.size === k} onClick={() => update({ size: k })}>{l}</button>)}
      </div>

      <h3 className="pb-h">Language <small>(translates the whole app · English is the default)</small></h3>
      <div className="pb-search"><i className="sky-icon sky-icon-search" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 130+ languages" aria-label="Search languages" /></div>
      <ul className="pb-langs notranslate" translate="no">
        {langs.map((l) => (
          <li key={l.code}>
            <button type="button" className={current === l.code ? 'is-on' : ''} onClick={() => current !== l.code && setLanguage(l.code)}>
              <span>{l.native}</span><small>{l.name}</small>{current === l.code && <i className="sky-icon sky-icon-check" />}
            </button>
          </li>
        ))}
        {langs.length === 0 && <li className="pb-empty">No language found.</li>}
      </ul>

      <h3 className="pb-h">Voice</h3>
      <label className="pb-switch-row">
        <span><strong>Speaker buttons</strong><small>Read notifications aloud (uses your device’s voice)</small></span>
        <input type="checkbox" checked={prefs.voice} onChange={(e) => update({ voice: e.target.checked })} />
      </label>
      {canSpeak && prefs.voice && <button type="button" className="pb-btn pb-btn--sm" onClick={() => speak('Welcome to PayBack. Your trusted repayment partner.')}><i className="sky-icon sky-icon-volume" /> Test voice</button>}
      {!canSpeak && <p className="pb-note">This browser cannot read aloud.</p>}

      {isAdmin && (
        <>
          <h3 className="pb-h">WhatsApp sharing</h3>
          {err && <p className="pb-error" role="alert">{err}</p>}
          {!cfg && !err && <p className="pb-note">Loading…</p>}
          {cfg && (
            <>
              <label className="pb-switch-row"><span><strong>Automatic share</strong><small>Open WhatsApp with the message ready after every payment or completion</small></span>
                <input type="checkbox" checked={!!cfg.waAutoShare} onChange={() => toggleCfg('waAutoShare')} /></label>
              <label className="pb-switch-row"><span><strong>Manual share buttons</strong><small>Show “Share on WhatsApp” for customers and admin</small></span>
                <input type="checkbox" checked={!!cfg.waManualShare} onChange={() => toggleCfg('waManualShare')} /></label>
              <p className="pb-note">WhatsApp never lets a website send on its own, so you only press Send once.</p>
            </>
          )}
        </>
      )}
    </Sheet>
  );
}

/* ---------------------------------------------------------------- dock */
export default function PrefsDock() {
  const { session } = useAuth();
  const { unseen } = useNotify();
  const [panel, setPanel] = useState(null);
  return (
    <>
      <div className="pb-dock notranslate" translate="no">
        {session && (
          <button type="button" className="pb-fab" aria-label={`Notifications${unseen ? `, ${unseen} new` : ''}`} title="Notifications" onClick={() => setPanel('notify')}>
            <i className="sky-icon sky-icon-bell-filled" aria-hidden="true" />
            {unseen > 0 && <span className="pb-badge">{unseen > 9 ? '9+' : unseen}</span>}
          </button>
        )}
        <button type="button" className="pb-fab pb-fab--alt" aria-label="Appearance and language" title="Appearance and language" onClick={() => setPanel('prefs')}>
          <i className="sky-icon sky-icon-palette-filled" aria-hidden="true" />
        </button>
      </div>
      {panel === 'notify' && session && <NotifyPanel onClose={() => setPanel(null)} />}
      {panel === 'prefs' && <PrefsPanel onClose={() => setPanel(null)} />}
    </>
  );
}
