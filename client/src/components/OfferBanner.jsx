import React, { useState } from 'react';
import { useNotify } from '../context/Notify';
import { usePrefs } from '../context/Prefs';
import { openWhatsApp } from '../utils/whatsapp';
import { AUTO_NOTE } from '../utils/offerText';

/* Admin offers, shown at the very top of the customer Home page. */
export default function OfferBanner() {
  const { offers, waManualShare } = useNotify();
  const { speak, canSpeak, prefs } = usePrefs();
  const [i, setI] = useState(0);
  const [hidden, setHidden] = useState(() => sessionStorage.getItem('pb_offer_hidden') === '1');
  if (!offers.length || hidden) return null;
  const o = offers[Math.min(i, offers.length - 1)];
  const left = Math.max(0, Math.ceil((new Date(`${o.validUntil}T23:59:00+05:30`) - Date.now()) / 86400000));
  const shareText = `${o.title}${o.percent != null ? ` (${o.percent}%)` : ''}: ${o.text} Valid until ${o.validUntil}.\n\n${AUTO_NOTE}`;
  return (
    <aside className="pb-offer" aria-label="Special offer">
      <div className="pb-offer-badge">{o.percent != null ? <><b>{o.percent}%</b><small>offer</small></> : <i className="sky-icon sky-icon-gift-filled" />}</div>
      <div className="pb-offer-main">
        <p className="pb-offer-kicker"><i className="sky-icon sky-icon-sparkles" /> Special offer · {left === 0 ? 'last day' : `${left} day${left === 1 ? '' : 's'} left`}</p>
        <h2>{o.title}</h2>
        <p>{o.text}</p>
        <div className="pb-offer-actions">
          {canSpeak && prefs.voice && <button type="button" className="pb-btn pb-btn--sm pb-btn--light" onClick={() => speak(`${o.title}. ${o.text}`)}><i className="sky-icon sky-icon-volume" /> Listen</button>}
          {waManualShare && <button type="button" className="pb-btn pb-btn--sm pb-btn--light" onClick={() => openWhatsApp('', shareText)}><i className="sky-icon sky-icon-whatsapp" /> Share</button>}
          {offers.length > 1 && <button type="button" className="pb-btn pb-btn--sm pb-btn--light" onClick={() => setI((i + 1) % offers.length)}>Next offer ({Math.min(i, offers.length - 1) + 1}/{offers.length})</button>}
        </div>
      </div>
      <button type="button" className="pb-offer-x" aria-label="Hide offer" onClick={() => { sessionStorage.setItem('pb_offer_hidden', '1'); setHidden(true); }}><i className="sky-icon sky-icon-x" /></button>
    </aside>
  );
}
