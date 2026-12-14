import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import API from '../api';
import logo from '../assets/payback.png';
import ad from '../assets/brand-ad.mp4';
import '../styles/payback.css';

/* Public pages: community, privacy, terms and payment guidance. */
const TABS = [['community', 'Community', 'sky-icon-users'], ['privacy', 'Privacy', 'sky-icon-shield-lock'], ['terms', 'Terms', 'sky-icon-notebook'], ['guidance', 'Pay on time', 'sky-icon-badge-check']];

function Section({ title, children }) { return <section className="pb-info-sec"><h2>{title}</h2>{children}</section>; }

function Community() {
  return (
    <>
      <Section title="VK Industries Community">
        <p>VK Industries is a community of people who build software and handle technology work. PayBack is developed by the VK Industries community for software development, built for 2026 and beyond.</p>
        <div className="pb-video"><video src={ad} controls playsInline preload="metadata" /></div>
        <p className="pb-note">Brand video of the VK Industries community.</p>
      </Section>
      <Section title="What PayBack gives you">
        <ul>
          <li>One place to see every account, instalment, balance and payment.</li>
          <li>Alerts, warnings and greetings you can read or listen to, in your own language.</li>
          <li>A PDF bill for every completed account, ready to download or share on WhatsApp.</li>
          <li>Offers from time to time, shown at the top of your Home page.</li>
        </ul>
      </Section>
    </>
  );
}
function Privacy() {
  return (
    <>
      <Section title="What we keep">
        <ul>
          <li>Your name, your phone number (if you gave one) and your secret key.</li>
          <li>Your cash entries and the payments recorded against them.</li>
          <li>Chat messages and notifications, which delete themselves after 24 hours.</li>
        </ul>
      </Section>
      <Section title="What we do not keep">
        <ul>
          <li>No passwords, card numbers or bank logins. Payments are made by UPI or cash outside the app.</li>
          <li>Your theme, font and language choices stay on your own device.</li>
        </ul>
      </Section>
      <Section title="Sharing">
        <ul>
          <li>Only our team and you can see your account. Your secret key is the only way in, so keep it private.</li>
          <li>WhatsApp messages and bills are shared only when a button is pressed, by you or by our team. WhatsApp handles them under its own policy.</li>
          <li>If you choose another language, Google Translate may process the page text to translate it. Reading aloud uses your device’s own voice.</li>
        </ul>
      </Section>
      <Section title="Your choices">
        <p>You may ask us to correct your details or to explain your account at any time using the contact details below.</p>
      </Section>
    </>
  );
}
function Terms({ terms }) {
  return (
    <>
      <Section title="Account terms">
        <ol>{terms.map((t) => <li key={t}>{t}</li>)}</ol>
      </Section>
      <Section title="Using PayBack">
        <ul>
          <li>Your secret key is personal. Do not share it. We may re-issue a key if you ask.</li>
          <li>Payments are recorded by our team. Your balance, progress and status are calculated from those records.</li>
          <li>Automatic messages are sent by PayBack from your account data. They are marked as automatic and cannot be replied to; use the chat instead.</li>
          <li>Offers apply only for the dates and customers stated in the offer.</li>
          <li>These terms may be updated. The terms on your Home page always apply to your account.</li>
        </ul>
      </Section>
    </>
  );
}
function Guidance() {
  return (
    <>
      <Section title="Benefits of paying on time">
        <ul>
          <li>Your interest stays at the lower rate when there are no pending payments.</li>
          <li>You qualify for special offers such as full-payment discounts.</li>
          <li>No warnings or alerts, and no extra interest.</li>
          <li>A clean PDF bill when your account is completed.</li>
        </ul>
      </Section>
      <Section title="What happens if you do not pay on time">
        <ul>
          <li>Missed instalments remove the reduced interest until the account is completed.</li>
          <li>After the end date, late interest is added every day until the balance is paid.</li>
          <li>You receive warnings and alerts in the app and on WhatsApp.</li>
          <li>Delay in answering calls and messages can affect your account access.</li>
        </ul>
      </Section>
      <Section title="How to pay">
        <ol>
          <li>Open Home and press Pay now.</li>
          <li>Pay by UPI ID or QR code, or pay cash to our team.</li>
          <li>Send us a message in the chat so the payment is recorded quickly.</li>
          <li>Your balance and a thank-you message update once it is recorded.</li>
        </ol>
      </Section>
    </>
  );
}

export default function Info() {
  const { tab = 'community' } = useParams();
  const navigate = useNavigate();
  const [cfg, setCfg] = useState({ supportPhone: '8590898253', terms: [] });
  useEffect(() => { document.title = 'PayBack | Information'; }, []);
  useEffect(() => {
    API.get('/user/public').then(({ data }) => setCfg((c) => ({ ...c, supportPhone: data.supportPhone || c.supportPhone }))).catch(() => {});
    API.get('/user/config').then(({ data }) => setCfg((c) => ({ ...c, terms: data.terms || [] }))).catch(() => {});
  }, []);
  const terms = cfg.terms.length ? cfg.terms : ['Sign in to see the terms that apply to your account.'];
  const active = TABS.some(([k]) => k === tab) ? tab : 'community';
  return (
    <div className="pb-info">
      <header className="pb-info-head">
        <Link to="/" aria-label="PayBack home"><img src={logo} alt="PayBack" /></Link>
        <button type="button" className="pb-btn pb-btn--sm" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}><i className="sky-icon sky-icon-arrow-left" /> Back</button>
      </header>
      <nav className="pb-tabs pb-info-tabs" aria-label="Information">
        {TABS.map(([k, l, i]) => <Link key={k} to={`/info/${k}`} className={`pb-tab ${active === k ? 'is-on' : ''}`}><i className={`sky-icon ${i}`} /> {l}</Link>)}
      </nav>
      <main className="pb-info-body" key={active}>
        {active === 'community' && <Community />}
        {active === 'privacy' && <Privacy />}
        {active === 'terms' && <Terms terms={terms} />}
        {active === 'guidance' && <Guidance />}
        <Section title="Contact">
          <p><i className="sky-icon sky-icon-phone" /> <a href={`tel:${cfg.supportPhone}`}>{cfg.supportPhone}</a></p>
        </Section>
      </main>
      <footer className="pb-info-foot">© {new Date().getFullYear()} PayBack · Developed by VK Industries Community</footer>
    </div>
  );
}
