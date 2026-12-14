/* WhatsApp sharing without any paid API: opens WhatsApp with the message
   already typed. (A person still has to press Send — WhatsApp does not allow
   websites to send on their own.) */
export function waNumber(phone) {
  const d = String(phone || '').replace(/\D/g, '');
  if (!d) return '';
  return d.length === 10 ? `91${d}` : d;
}
export const waLink = (phone, text) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text || '')}`;
export function openWhatsApp(phone, text) {
  const w = window.open(waLink(phone, text), '_blank', 'noopener');
  return !!w;
}
