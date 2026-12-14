import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getLanguage, loadTranslate } from '../utils/translate';

/* Appearance preferences, kept on this device only (nothing goes to the database):
   theme  : light | dark | system   (system follows the phone / computer setting)
   font   : default | system | dm | serif | readable | mono
   size   : s | m | l
   voice  : read notifications aloud when the speaker button is pressed */
const KEY = 'pb_prefs';
const DEFAULTS = { theme: 'system', font: 'default', size: 'm', voice: true };
const PrefsContext = createContext(null);

const read = () => {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; }
};

export const FONTS = [
  { id: 'default', label: 'PayBack default', css: "'Inter', system-ui, sans-serif" },
  { id: 'system', label: 'System font', css: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  { id: 'dm', label: 'DM Sans', css: "'DM Sans', system-ui, sans-serif" },
  { id: 'serif', label: 'Serif', css: "'Bitter', Georgia, serif" },
  { id: 'readable', label: 'Easy to read', css: "'Atkinson Hyperlegible', system-ui, sans-serif" },
  { id: 'mono', label: 'Mono', css: "'JetBrains Mono', ui-monospace, Consolas, monospace" },
];

export function PrefsProvider({ children }) {
  const [prefs, setPrefs] = useState(read);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);
  const [speaking, setSpeaking] = useState(false);
  const queue = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const on = (e) => setSystemDark(e.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);

  useEffect(() => { loadTranslate(); }, []);

  const resolved = prefs.theme === 'system' ? (systemDark ? 'dark' : 'light') : prefs.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.dataset.font = prefs.font;
    root.dataset.size = prefs.size;
    root.style.colorScheme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0b0a0b' : '#F60000');
  }, [resolved, prefs.font, prefs.size]);

  const update = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: keep in memory */ }
      return next;
    });
  }, []);

  /* ---------- voice (free, built into the browser) ---------- */
  const stop = useCallback(() => {
    queue.current += 1;
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((texts) => {
    const synth = window.speechSynthesis;
    if (!synth || !prefs.voice) return false;
    const list = (Array.isArray(texts) ? texts : [texts]).filter(Boolean);
    if (!list.length) return false;
    synth.cancel();
    queue.current += 1;
    const ticket = queue.current;
    setSpeaking(true);
    const lang = getLanguage();
    list.forEach((t, i) => {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = lang === 'en' ? 'en-IN' : lang;
      u.rate = 0.95;
      u.onend = () => { if (queue.current === ticket && i === list.length - 1) setSpeaking(false); };
      u.onerror = () => { if (queue.current === ticket) setSpeaking(false); };
      synth.speak(u);
    });
    return true;
  }, [prefs.voice]);

  const value = useMemo(() => ({ prefs, resolved, update, speak, stop, speaking, canSpeak: typeof window !== 'undefined' && 'speechSynthesis' in window }),
    [prefs, resolved, update, speak, stop, speaking]);
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside <PrefsProvider>');
  return ctx;
}
