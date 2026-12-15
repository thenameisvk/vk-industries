import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/Authcontext';
import { usePrefs, FONTS } from '../../context/Prefs';
import { disablePush } from '../../push';
import { installApp, isInstalled } from '../../pwa';
import PushToggle from '../../components/PushToggle';
import logo from '../../assets/payback.png';
import '../../styles/user/pages.css';

export default function AccountSettings() {
  const { session, logout } = useAuth();
  const { prefs, update } = usePrefs();
  const navigate = useNavigate();
  const signOut = async () => {
    if (!window.confirm('Sign out of PayBack on this device?')) return;
    await disablePush().catch(() => {});
    logout();
    navigate('/login', { replace: true });
  };
  const pick = (label, key, options) => (
    <label className="pb-tile pb-row">{label}
      <select value={prefs[key]} onChange={(e) => update({ [key]: e.target.value })}>
        {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
      </select>
    </label>
  );
  return (
    <section className="pb-page">
      <header className="pb-page-head"><h1>Account</h1></header>
      <div className="pb-tile"><img className="pb-wordmark" src={logo} alt="PayBack" /><h2 className="notranslate">{session?.user?.name}</h2></div>
      <PushToggle />
      {pick('Theme', 'theme', [['system', 'System default'], ['light', 'Light'], ['dark', 'Dark']])}
      {pick('Font', 'font', FONTS.map((f) => [f.id, f.label]))}
      <Link className="pb-tile pb-row" to="/user/calculator">Calculator</Link>
      <Link className="pb-tile pb-row" to="/info">Community</Link>
      {!isInstalled() && <button type="button" className="pb-tile pb-row" onClick={installApp}>Install app</button>}
      <button type="button" className="pb-tile pb-row" onClick={signOut}>Sign out</button>
    </section>
  );
}
