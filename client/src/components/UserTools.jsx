import React, { useEffect, useState } from 'react';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/* Extra tools. Everything stays on this device: nothing is written to the database. */
export default function UserTools({ account }) {
  const [hide, setHide] = useState(() => { try { return localStorage.getItem('pb_hide') === '1'; } catch { return false; } });
  const [install, setInstall] = useState(null);
  const [pay, setPay] = useState('');

  useEffect(() => {
    document.body.classList.toggle('pb-hide', hide);
    try { localStorage.setItem('pb_hide', hide ? '1' : '0'); } catch { /* private mode */ }
    return () => document.body.classList.remove('pb-hide');
  }, [hide]);

  useEffect(() => {
    const onPrompt = (e) => { e.preventDefault(); setInstall(e); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  const balance = account?.balance || 0;
  const count = Number(pay) > 0 ? Math.ceil(balance / Number(pay)) : 0;

  const addToCalendar = () => {
    const day = String(account.nextDue).slice(0, 10).replaceAll('-', '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PayBack//EN', 'BEGIN:VEVENT', `UID:${day}-${account.id}@payback`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, '')}`, `DTSTART;VALUE=DATE:${day}`,
      `SUMMARY:PayBack instalment ${inr(account.nextAmount)}`, 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY',
      'DESCRIPTION:PayBack payment due tomorrow', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'payback-due.ics' });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="pb-tools" aria-label="Quick tools">
      <button type="button" onClick={() => setHide(!hide)} aria-pressed={hide}>
        <i className={`sky-icon sky-icon-${hide ? 'eye' : 'eye-off'}`} /> {hide ? 'Show amounts' : 'Hide amounts'}
      </button>
      {account?.nextDue && (
        <button type="button" onClick={addToCalendar}><i className="sky-icon sky-icon-calendar-plus" /> Add due date to calendar</button>
      )}
      {install && (
        <button type="button" onClick={() => { install.prompt(); setInstall(null); }}><i className="sky-icon sky-icon-download" /> Install app</button>
      )}
      {balance > 0 && (
        <label>
          <i className="sky-icon sky-icon-calculator" /> If I pay ₹
          <input type="number" min="1" inputMode="numeric" value={pay} onChange={(e) => setPay(e.target.value)} />
          {count > 0 && <strong> {count} payment{count > 1 ? 's' : ''} to clear {inr(balance)}</strong>}
        </label>
      )}
    </section>
  );
}
