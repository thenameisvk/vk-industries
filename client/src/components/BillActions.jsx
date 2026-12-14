import React, { useState } from 'react';
import { downloadBill, shareBill } from '../utils/bill';
import { AUTO_NOTE } from '../utils/offerText';

/* Download / share the PayBack bill (PDF) of a COMPLETED account. */
export default function BillActions({ loan, customer, allowShare = true, className = '' }) {
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  if (!loan || !loan.closed) return null;
  const args = { loan, customer };
  const first = String(customer?.name || '').trim().split(/\s+/)[0] || 'there';
  const text = `Hi ${first}, here is your PayBack bill for the completed account. Thank you for choosing PayBack.\n\n${AUTO_NOTE}`;
  const run = async (kind, fn) => {
    setBusy(kind); setMsg('');
    try {
      const r = await fn();
      setMsg(kind === 'dl' ? 'Bill downloaded.' : r === 'cancelled' ? '' : r === 'shared' ? 'Bill shared.' : 'Bill downloaded. Attach it in WhatsApp.');
    } catch { setMsg('Could not make the bill. Please try again.'); }
    setBusy('');
  };
  return (
    <span className={`pb-bill ${className}`}>
      <button type="button" className="pb-btn pb-btn--sm pb-btn--red" disabled={!!busy} onClick={() => run('dl', () => downloadBill(args))}>
        <i className="sky-icon sky-icon-file-text" /> {busy === 'dl' ? 'Preparing…' : 'Download bill (PDF)'}
      </button>
      {allowShare && (
        <button type="button" className="pb-btn pb-btn--sm" disabled={!!busy} onClick={() => run('sh', () => shareBill(args, { phone: customer?.phone, message: text }))}>
          <i className="sky-icon sky-icon-whatsapp" /> {busy === 'sh' ? 'Preparing…' : 'Share bill'}
        </button>
      )}
      {msg && <small className="pb-bill-msg" role="status">{msg}</small>}
    </span>
  );
}
