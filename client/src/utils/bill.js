/* =====================================================================
   PayBack bill / payment statement → real PDF, made in the browser.
   No library and no server: the bill is drawn on a canvas (so ₹ and every
   language print correctly), saved as a JPEG and wrapped in a tiny PDF.
   Every number comes from the live account, so the bill is always current.
   ===================================================================== */
import logoUrl from '../assets/payback.png';
import qrUrl from '../assets/QR.png';
import { waLink } from './whatsapp';

const RED = '#F60000';
const INK = '#111111';
const GREY = '#6b6b6b';
const W = 1024;
const H = 1448;
const K = 1240 / W;                     // canvas is 1240 px wide ≈ A4 at 150 dpi
const FONT = "'Inter', 'Segoe UI', Roboto, Arial, sans-serif";

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => {
  if (!iso) return '-';
  const [y, m, d] = String(iso).slice(0, 10).split('-');
  return `${d} ${MON[Number(m) - 1]} ${y}`;
};
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/** the same bill number every time for the same account and day */
export function billNumber(loan, now = new Date()) {
  const day = (loan.closedAt || now.toISOString()).slice(0, 10).replace(/-/g, '');
  const tail = (parseInt(String(loan.id).slice(-5), 16) % 1000).toString().padStart(3, '0');
  return `PB${day}-${tail}`;
}

function rr(ctx, x, y, w, h, r, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
}
function txt(ctx, s, x, y, { size = 22, weight = 400, color = INK, align = 'left', italic = false } = {}) {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(String(s), x, y);
}
function section(ctx, y, h, title) {
  rr(ctx, 28, y, 968, h, 16, '#fff', '#d9d9d9');
  ctx.save(); ctx.beginPath(); ctx.roundRect(28, y, 968, 62, [16, 16, 0, 0]); ctx.fillStyle = RED; ctx.fill(); ctx.restore();
  txt(ctx, title, 62, y + 32, { size: 29, weight: 800, color: '#fff' });
}

export async function drawBill({ loan, customer = {}, now = new Date() }) {
  const [logo, qr] = await Promise.all([loadImg(logoUrl), loadImg(qrUrl).catch(() => null)]);
  const canvas = document.createElement('canvas');
  canvas.width = 1240; canvas.height = Math.round(H * K);
  const ctx = canvas.getContext('2d');
  ctx.scale(K, K);
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);

  /* header */
  ctx.drawImage(logo, 28, 30, 440, Math.round(440 * logo.height / logo.width));
  ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(610, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 168); ctx.lineTo(540, 168); ctx.closePath(); ctx.fill();
  txt(ctx, 'PAYMENT STATEMENT', 802, 50, { size: 36, weight: 800, color: '#fff', align: 'center' });
  txt(ctx, 'LOAN REPAYMENT BILL', 802, 94, { size: 24, weight: 600, color: '#fff', align: 'center' });
  txt(ctx, 'Official payment record', 802, 132, { size: 21, color: '#fff', align: 'center', italic: true });

  /* info strip */
  rr(ctx, 28, 186, 968, 62, 12, '#f3f3f3', '#dedede');
  const last = loan.payments[loan.payments.length - 1];
  const strip = [['Bill No.', billNumber(loan, now)], ['Bill Date', fmtDate((loan.closedAt || now.toISOString()).slice(0, 10))],
    ['Due Date', fmtDate(loan.nextDue || loan.endDate)], ['End Date', fmtDate(loan.endDate)]];
  strip.forEach(([a, b], i) => {
    const x = 52 + i * 242;
    if (i) { ctx.fillStyle = RED; ctx.fillRect(x - 22, 198, 3, 38); }
    txt(ctx, a, x, 205, { size: 17, color: GREY, weight: 600 });
    txt(ctx, b, x, 229, { size: 21, weight: 700 });
  });

  /* loan summary */
  section(ctx, 270, 300, 'LOAN SUMMARY');
  txt(ctx, 'Amount Given', 62, 378, { size: 24, weight: 600 });
  txt(ctx, inr(loan.principal), 62, 420, { size: 42, weight: 800 });
  txt(ctx, 'Grand Total', 62, 494, { size: 24, weight: 600 });
  txt(ctx, inr(loan.grand), 62, 536, { size: 42, weight: 800 });
  ctx.fillStyle = '#d9d9d9'; ctx.fillRect(500, 350, 2, 200);
  const rows = [[`Interest (${loan.interestPct}%)`, inr(loan.interest)], ['Rate Interest', `${loan.interestPct}%`],
    [`Repayment ${loan.schedule}`, inr(loan.installment)], ['Start Date', fmtDate(loan.startDate)], ['End Date', fmtDate(loan.endDate)]];
  rows.forEach(([a, b], i) => {
    const y = 368 + i * 44;
    txt(ctx, a, 530, y, { size: 23, weight: i === 0 ? 700 : 400 });
    txt(ctx, b, 972, y, { size: 24, weight: 800, align: 'right' });
    if (i < 4) { ctx.fillStyle = '#e4e4e4'; ctx.fillRect(522, y + 22, 458, 1.5); }
  });

  /* payment history (latest payment) */
  section(ctx, 592, 270, 'PAYMENT HISTORY');
  ctx.fillStyle = '#ececec'; ctx.fillRect(29, 654, 966, 40);
  txt(ctx, '#', 70, 674, { size: 22, weight: 700, align: 'center' });
  txt(ctx, 'Details', 130, 674, { size: 22, weight: 700 });
  txt(ctx, 'Information', 560, 674, { size: 22, weight: 700 });
  const hist = [['Paid Amount', last ? `${inr(last.paid)} INR` : '-'], ['Payment Method', last?.method || '-'],
    ['Date', last ? fmtDate(last.date) : '-'], ['Time', last?.time || '-'], ['Note', last?.note || (loan.closed ? 'Account completed' : 'Last updated')]];
  hist.forEach(([a, b], i) => {
    const y = 716 + i * 33;
    txt(ctx, i + 1, 70, y, { size: 21, align: 'center' });
    txt(ctx, a, 130, y, { size: 21 });
    txt(ctx, b, 560, y, { size: 21, weight: 800 });
    ctx.fillStyle = '#ececec'; ctx.fillRect(29, y + 16, 966, 1.5);
  });
  ctx.fillStyle = '#d9d9d9'; ctx.fillRect(110, 694, 1.5, 165); ctx.fillRect(540, 694, 1.5, 165);

  /* account details */
  section(ctx, 884, 290, 'ACCOUNT DETAILS');
  const done = loan.closed;
  txt(ctx, 'Payment Status', 62, 984, { size: 22, weight: 700 });
  rr(ctx, 262, 966, 168, 38, 19, done ? '#12a150' : RED);
  txt(ctx, done ? 'Completed' : 'Active', 346, 986, { size: 20, weight: 700, color: '#fff', align: 'center' });
  txt(ctx, 'Payment Progress', 62, 1040, { size: 22, weight: 700 });
  rr(ctx, 262, 1030, 170, 20, 10, '#d9d9d9');
  if (loan.progress > 0) rr(ctx, 262, 1030, Math.max(20, 170 * loan.progress / 100), 20, 10, '#12a150');
  txt(ctx, `${loan.progress}%`, 450, 1040, { size: 22, weight: 800 });
  txt(ctx, 'Write off', 62, 1096, { size: 22, weight: 700 });
  txt(ctx, `${inr(loan.writtenOff)} INR`, 262, 1096, { size: 22, weight: 800 });
  txt(ctx, 'Thank you for choosing us!', 62, 1146, { size: 21, italic: true, weight: 600 });
  ctx.fillStyle = INK; ctx.fillRect(548, 920, 2, 232);
  [['Account Holder', customer.name || '-'], ['Mobile Number', customer.phone || '-'], ['Account Started', fmtDate(loan.startDate)], ['Account Status', done ? 'Closed' : 'Active']]
    .forEach(([a, b], i) => {
      const y = 954 + i * 54;
      txt(ctx, a, 576, y, { size: 21 });
      txt(ctx, ':', 748, y, { size: 21 });
      txt(ctx, b, 772, y, { size: 22, weight: 800 });
    });

  /* footer band */
  txt(ctx, 'This bill is generated automatically by PayBack from your live account and needs no signature.', W / 2, 1214, { size: 16, color: GREY, align: 'center' });
  ctx.fillStyle = RED; ctx.fillRect(0, 1240, W, 208);
  txt(ctx, 'THANK YOU FOR CHOOSING PAYBACK', 40, 1318, { size: 25, weight: 800, color: '#fff' });
  txt(ctx, 'Your trusted repayment partner.', 40, 1364, { size: 24, italic: true, color: '#fff' });
  txt(ctx, 'Pay by UPI using the QR code.', 40, 1404, { size: 18, color: '#fff' });
  if (qr) { rr(ctx, 590, 1262, 164, 164, 8, '#fff'); ctx.drawImage(qr, 598, 1270, 148, 148); }
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(776, 1270); ctx.lineTo(776, 1418); ctx.stroke();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(812, 1330); ctx.bezierCurveTo(830, 1280, 850, 1380, 872, 1318); ctx.bezierCurveTo(886, 1290, 900, 1350, 930, 1312); ctx.bezierCurveTo(950, 1292, 956, 1330, 982, 1306); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(806, 1352); ctx.lineTo(990, 1352); ctx.lineWidth = 1.5; ctx.stroke();
  txt(ctx, 'Authorised Signature', 898, 1376, { size: 16, color: '#fff', align: 'center', weight: 600 });
  txt(ctx, 'PAYBACK Finance', 898, 1402, { size: 16, color: '#fff', align: 'center', weight: 700 });
  return canvas;
}

const enc = (s) => new TextEncoder().encode(s);
/** wraps one JPEG page into a valid single-page A4 PDF */
export function jpegToPdf(jpeg, wpx, hpx, title = 'PayBack bill') {
  const parts = []; const offsets = []; let len = 0;
  const push = (b) => { const u = typeof b === 'string' ? enc(b) : b; parts.push(u); len += u.length; };
  const obj = (n, body) => { offsets[n] = len; push(`${n} 0 obj\n${body}\nendobj\n`); };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
  offsets[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${wpx} /Height ${hpx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
  push(jpeg); push('\nendstream\nendobj\n');
  const content = 'q 595 0 0 842 0 0 cm /Im0 Do Q';
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  obj(6, `<< /Title (${title.replace(/[()\\]/g, '')}) /Producer (PayBack) >>`);
  const xref = len;
  let x = 'xref\n0 7\n0000000000 65535 f \n';
  for (let i = 1; i <= 6; i += 1) x += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  push(`${x}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len); let p = 0;
  parts.forEach((u) => { out.set(u, p); p += u.length; });
  return new Blob([out], { type: 'application/pdf' });
}

export async function makeBillPdf(args) {
  const canvas = await drawBill(args);
  const jpeg = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.92));
  const bytes = new Uint8Array(await jpeg.arrayBuffer());
  const name = `PayBack-bill-${billNumber(args.loan)}.pdf`;
  return { blob: jpegToPdf(bytes, canvas.width, canvas.height, `PayBack bill ${billNumber(args.loan)}`), name };
}

export async function downloadBill(args) {
  const { blob, name } = await makeBillPdf(args);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return name;
}

/** phones: opens the share sheet with the PDF attached (pick WhatsApp).
 *  other devices: downloads the PDF and opens WhatsApp with a ready message. */
export async function shareBill(args, { phone = '', message = '' } = {}) {
  const { blob, name } = await makeBillPdf(args);
  const file = new File([blob], name, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'PayBack bill', text: message }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  window.open(waLink(phone, `${message}\n\nBill: ${name} (attach the PDF that was just downloaded)`), '_blank', 'noopener');
  return 'downloaded';
}
