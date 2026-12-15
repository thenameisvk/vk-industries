import React, { useEffect } from 'react';
import { useNotify } from '../../context/Notify';
import PushToggle from '../../components/PushToggle';
import logo from '../../assets/logo-small.png';
import '../../styles/user/pages.css';

export default function Alerts() {
  const { items, waManualShare, markSeen } = useNotify();
  useEffect(() => { markSeen(); }, [markSeen]);
  return (
    <section className="pb-page">
      <header className="pb-page-head"><img src={logo} alt="" width="44" height="44" /><h1>Alerts</h1></header>
      <PushToggle />
      {items.length === 0 && <p>No alerts right now.</p>}
      {items.map((i) => (
        <article key={i.id} className="pb-tile">
          <h2>{i.title}</h2>
          <p>{i.text}</p>
          {waManualShare && i.share && <a href={`https://wa.me/?text=${encodeURIComponent(i.share)}`} target="_blank" rel="noreferrer">Share on WhatsApp</a>}
        </article>
      ))}
    </section>
  );
}
