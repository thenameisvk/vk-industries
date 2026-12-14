import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import API from '../api';
import { useAuth } from './Authcontext';

/* One shared poll for the bell, the offer banner and the admin badge.
   Notifications are never kept on this device: the server sends the live list
   and stored ones delete themselves 24 hours after they were sent. */
const NotifyContext = createContext({ items: [], offers: [], counts: null, unseen: 0, waManualShare: true, refresh: () => {}, markSeen: () => {} });
const SEEN = 'pb_seen';
const keyOf = (i) => `${i.id}|${String(i.text).slice(0, 24)}`;
const loadSeen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')); } catch { return new Set(); } };

export function NotifyProvider({ children }) {
  const { session } = useAuth();
  const role = session?.role;
  const [data, setData] = useState({ items: [], offers: [], counts: null, waManualShare: true });
  const [seen, setSeen] = useState(loadSeen);

  const refresh = useCallback(async () => {
    if (!role) return;
    try {
      const { data: d } = await API.get(role === 'admin' ? '/notify/admin' : '/notify/user');
      setData({ items: d.items || [], offers: d.offers || [], counts: d.counts || null, waManualShare: d.waManualShare !== false });
    } catch { /* the bell simply keeps its last list */ }
  }, [role]);

  useEffect(() => {
    if (!role) { setData({ items: [], offers: [], counts: null, waManualShare: true }); return undefined; }
    refresh();
    const t = setInterval(refresh, 60000);
    const onVisible = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVisible); };
  }, [role, refresh]);

  const markSeen = useCallback(() => {
    setSeen((prev) => {
      const next = new Set(prev);
      data.items.forEach((i) => next.add(keyOf(i)));
      try { localStorage.setItem(SEEN, JSON.stringify([...next].slice(-300))); } catch { /* ignore */ }
      return next;
    });
  }, [data.items]);

  const unseen = useMemo(() => data.items.filter((i) => i.kind !== 'greeting' && !seen.has(keyOf(i))).length, [data.items, seen]);
  const value = useMemo(() => ({ ...data, unseen, refresh, markSeen }), [data, unseen, refresh, markSeen]);
  return <NotifyContext.Provider value={value}>{children}</NotifyContext.Provider>;
}

export const useNotify = () => useContext(NotifyContext);
