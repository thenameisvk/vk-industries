import React, { useEffect, useState } from 'react';
import { installApp, isInstalled, onInstallChange } from '../pwa';

export default function InstallButton() {
  const [installed, setInstalled] = useState(isInstalled);
  useEffect(() => onInstallChange(() => setInstalled(isInstalled())), []);
  if (installed) return null;
  return (
    <button type="button" className="nav-link" onClick={installApp} aria-label="Install app" title="Install app">
      <i className="sky-icon sky-icon-download nav-icon" aria-hidden="true" />
      <span className="nav-label">Install</span>
    </button>
  );
}
