// Presenter notes for the demonstration: a window of their own, so they stay on the presenter's screen while the judges see only the bench.
import { TOUR } from './tour.js';
import { TOUR_NOTES } from '../data/field-tour-notes.js';

const PARTS = [['say', 'Nói'], ['act', 'Làm'], ['see', 'Chỉ cho người xem'], ['question', 'Có thể bị hỏi'], ['answer', 'Trả lời'], ['basis', 'Cơ sở vật lí']];
export const noteHtml = i => `<h2>${i + 1}. ${TOUR[i].title}</h2><p>${TOUR[i].goal}</p><dl>${PARTS.map(([key, label]) => `<div><dt>${label}</dt><dd>${TOUR_NOTES[i][key]}</dd></div>`).join('')}</dl>`;
const STYLE = `*{box-sizing:border-box}body{margin:0;padding:20px 24px 90px;font:18px/1.5 Archivo,system-ui,sans-serif;color:#14201d;background:#fbfcfb}h2{margin:0;font-size:26px}p{margin:4px 0 14px;color:#4c5a56}dl{margin:0}dl div{padding:10px 0;border-top:1px solid #cfd6d3}dt{font-size:14px;font-weight:600;color:#0b5c4d}dd{margin:0}section{display:none}section.now{display:block}
  nav{position:fixed;inset:auto 0 0;display:flex;align-items:center;gap:8px;padding:10px 24px;border-top:1px solid #14201d;background:#fbfcfb}button{min-height:44px;padding:0 14px;border:1px solid #14201d;border-radius:4px;background:none;font:inherit;font-size:16px}button:focus-visible{outline:3px solid #b77d05;outline-offset:2px}output{margin-left:auto;font-variant-numeric:tabular-nums;font-size:22px}
  @media print{nav{display:none}body{padding:0;font-size:12pt}section{display:block;break-inside:avoid;margin-bottom:18pt}h2{font-size:15pt}}`;

export function createNotes(go) {
  let pane = null, clock = 0, began = 0;
  const alive = () => pane && !pane.closed;
  function show(index) { if (alive()) pane.document.querySelectorAll('section').forEach((s, i) => s.classList.toggle('now', i === index)); }
  return {
    show, isOpen: () => !!alive(),
    /** Opens the window, or returns false when the browser blocks it. */
    open(index) {
      if (alive()) { pane.focus(); show(index); return true; }
      pane = window.open('', 'physicslab-field-notes', 'popup,width=560,height=820'); if (!pane) return false;
      const d = pane.document; d.title = 'Ghi chú người trình bày'; d.documentElement.lang = 'vi'; d.head.innerHTML = `<style>${STYLE}</style>`;
      d.body.innerHTML = `${TOUR.map((_, i) => `<section>${noteHtml(i)}</section>`).join('')}<nav><button data-go="-1">Trước</button><button data-go="1">Tiếp</button><button data-print>In cả 9 bước</button><button data-zero>Đặt lại giờ</button><output>0:00</output></nav>`;
      began = Date.now(); clearInterval(clock); clock = setInterval(() => { if (!alive()) return clearInterval(clock); const s = Math.floor((Date.now() - began) / 1000); d.querySelector('output').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);
      d.body.onclick = event => { const b = event.target.closest('button'); if (!b) return; if (b.dataset.go) go(Number(b.dataset.go)); if ('print' in b.dataset) pane.print(); if ('zero' in b.dataset) { began = Date.now(); d.querySelector('output').textContent = '0:00'; } };
      pane.onkeydown = event => { if (event.key === 'ArrowRight' || event.key === 'n') go(1); if (event.key === 'ArrowLeft' || event.key === 'p') go(-1); };
      show(index); return true;
    },
    close() { clearInterval(clock); if (alive()) pane.close(); pane = null; }
  };
}
