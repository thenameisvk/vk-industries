import React, { useEffect, useState } from 'react';

const TABS = [['home', 'home', 'Home'], ['accounts', 'wallet', 'Accounts'], ['more', 'grid', 'More']];

/* App-style navigation: bottom bar on phones, side rail on tablet and desktop. */
export default function AppTabs() {
  const [tab, setTab] = useState(() => (window.location.hash === '#terms' ? 'more' : 'home'));
  useEffect(() => {
    document.body.dataset.tab = tab;
    window.scrollTo(0, 0);
    return () => { delete document.body.dataset.tab; };
  }, [tab]);
  return (
    <nav className="pb-tabs" aria-label="App sections">
      {TABS.map(([id, icon, label]) => (
        <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
          <i className={`sky-icon sky-icon-${icon}`} aria-hidden="true" /><span>{label}</span>
        </button>
      ))}
    </nav>
  );
}
