import { useEffect } from 'react';

/* Touch ripple on buttons and 3D tilt on cards. Visual only. */
export default function AppFX() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let tilted = null;
    const reset = () => { tilted?.classList.remove('fx-tilt'); tilted = null; };
    const down = (e) => {
      const btn = e.target.closest('.vk-btn, .adm-btn, .nav-link, .pb-tools button');
      if (!btn) return;
      const box = btn.getBoundingClientRect();
      const dot = document.createElement('span');
      dot.className = 'fx-ripple';
      dot.style.left = `${e.clientX - box.left}px`;
      dot.style.top = `${e.clientY - box.top}px`;
      if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
      btn.appendChild(dot);
      setTimeout(() => dot.remove(), 600);
    };
    const move = (e) => {
      if (e.pointerType !== 'mouse') return;
      const card = e.target.closest('.vk-kpi, .vk-hero-main');
      if (card !== tilted) reset();
      if (!card) return;
      const b = card.getBoundingClientRect();
      tilted = card;
      card.style.setProperty('--ry', `${((e.clientX - b.left) / b.width - 0.5) * 6}deg`);
      card.style.setProperty('--rx', `${(0.5 - (e.clientY - b.top) / b.height) * 6}deg`);
      card.classList.add('fx-tilt');
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointermove', move);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointermove', move);
      reset();
    };
  }, []);
  return null;
}
