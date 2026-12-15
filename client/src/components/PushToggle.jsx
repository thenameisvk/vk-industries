import React, { useEffect, useState } from 'react';
import { currentSubscription, enablePush, disablePush } from '../push';

export default function PushToggle() {
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { currentSubscription().then((s) => setOn(!!s && window.Notification?.permission === 'granted')).catch(() => {}); }, []);

  const toggle = async () => {
    setBusy(true); setError('');
    try {
      if (on) await disablePush(); else await enablePush();
      setOn(!on);
    } catch (e) { setError(e.response?.data?.message || e.message); }
    setBusy(false);
  };

  return (
    <div className="pb-tile pb-tile--red">
      <h2>Phone notifications</h2>
      <p>{on ? 'On for this device.' : 'Get payment updates even when the app is closed.'}</p>
      <button type="button" onClick={toggle} disabled={busy}>{on ? 'Turn off' : 'Turn on'}</button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
