import React, { useState } from 'react';
import DraggableCalculator from '../components/DraggableCalculator';

const KEY = 'pb_calc_page';

export default function CalculatorPage() {
  // the page always shows the keypad, on phones too
  useState(() => { try { localStorage.setItem(KEY, JSON.stringify({ open: true })); } catch { /* ignore */ } });
  return (
    <section className="pb-calc-page">
      <h1>Calculator</h1>
      <DraggableCalculator storageKey={KEY} />
    </section>
  );
}
