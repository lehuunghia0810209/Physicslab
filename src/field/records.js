// Investigate: run A against the bench as it is now (run B), and the notebook of readings kept on this device.
import { snapshot, compareRuns, settings, outcomes, toCsv } from './compare.js';
import { NOTE_LIMIT } from './notebook.js';
import { PRESETS } from './presets.js';
import { number } from './read.js';
import { escapeHtml as safe } from '../app/icons.js';

const times = ratio => ratio === null ? '' : `×${number(ratio, 3)}`;
const name = label => /^[A-Zv][₀₁₂₃₄₅₆]?$|^q[₀-₆]$/.test(label) ? `<var>${label}</var>` : label;
/** Rows of a comparison: reading, A, B, B/A. Shared by the panel, the missions and the demonstration. */
export const compareTable = (c, show = null) => `<table><thead><tr><th scope="col">Số đo</th><th scope="col">A</th><th scope="col">B</th><th scope="col">B/A</th></tr></thead><tbody>${c.results.filter(r => !show || show.includes(r.key)).map(r => show && { ...r, a: short(r.a), b: short(r.b) } || r).map(r => `<tr><th scope="row">${name(r.label)}</th><td>${r.a}</td><td>${r.b}</td><td>${times(r.ratio)}</td></tr>`).join('')}</tbody></table>`;
/** The sentence under a comparison; a law comes with its own ratio beside the measured one. */
export const verdict = c => `<p>${c.text}</p>${c.law ? `<p class="field-law${c.law.agrees ? '' : ' is-off'}">Theo công thức ×${number(c.law.expected, 3)}, đo được ×${number(c.law.measured, 3)}. ${c.law.agrees ? 'Hai tỉ số khớp nhau.' : c.law.quantity === 'K' ? 'Chưa khớp: hãy ghi khi hạt đã chạm bản ở cả hai lần.' : 'Hai tỉ số chưa khớp: kiểm tra lại cách đo.'}</p>` : ''}`;
const short = text => text === 'chưa đo được' ? '–' : text;
const KEY = { electric: ['q0', 'q1', 'probe'], magnetic: ['type', 'I', 'Br', 'N', 'probe'], particle: ['species', 'speed', 'B', 'E'] }, READ = { electric: ['E', 'V'], magnetic: ['B', 'distance'], particle: ['radius', 'period', 'K'] };
function summary(note) {
  if (note.a) { const c = compareRuns(note.a, note); return `So với A: ${c.changed.map(x => `${name(x.label)} ${x.a} → ${x.b}`).join(', ') || 'không đổi thông số'}. ${c.results.filter(r => READ[note.chamber].includes(r.key) && r.ratio !== null).map(r => `${name(r.label)} ${r.a} → ${r.b} (${times(r.ratio)})`).join('; ')}`; }
  return `${settings(note).filter(([k, , , text]) => KEY[note.chamber].includes(k) && text !== '0').map(([, label, , text]) => `${name(label)} ${text}`).join(', ')}. ${outcomes(note).filter(([k, , value]) => READ[note.chamber].includes(k) && value !== null).map(([, label, , text]) => `${name(label)} ${text}`).join(', ')}`;
}

export function mountRecords(root, lab, book, announce) {
  const { state } = lab; let listed = '', gone = null, tabled = '';
  root.innerHTML = `<section class="field-ab" aria-label="So sánh hai lần đo"><div class="field-graph-head"><h3>So sánh A và B</h3><button type="button" class="button" data-run="mark"></button></div><div data-ab></div></section>
    <section class="field-log"><div class="field-graph-head"><h3>Sổ thí nghiệm</h3><span><button type="button" class="button" data-run="record">Ghi số đo</button><button type="button" class="button ghost" data-run="csv">Tải CSV</button></span></div><p class="field-log-state" role="status"></p><ol></ol></section>`;
  const $ = s => root.querySelector(s), here = () => book.list().filter(n => n.chamber === state.chamber);
  function compare() {
    const a = state.marked[state.chamber]; $('[data-run="mark"]').textContent = a ? 'Ghi A mới' : 'Ghi lần A';
    let html = '<p class="subtle">Ghi lần A, đổi đúng một thông số, rồi đo lại. Lần đo đang có trên bàn là B.</p>';
    if (a) {
      const c = compareRuns(a.run, snapshot(lab));
      html = `<dl class="field-changed">${c.changed.length ? c.changed.map(x => `<div><dt>${name(x.label)}</dt><dd>${x.a} → <strong>${x.b}</strong></dd></div>`).join('') : ''}</dl>${c.changed.length ? `<details><summary>Giữ nguyên ${c.fixed.length} thông số</summary><p>${c.fixed.map(x => `${name(x.label)} ${x.text}`).join('; ')}</p></details>` : ''}${compareTable(c)}<div class="field-verdict${c.changed.length > 1 ? ' is-warning' : ''}">${verdict(c)}</div>
        <div class="field-buttons"><button type="button" class="button" data-run="pair" ${c.changed.length ? '' : 'disabled'}>Ghi cặp A và B vào sổ</button><button type="button" class="button ghost" data-run="recall" ${c.changed.length ? '' : 'disabled'}>Về thông số A</button><button type="button" class="button ghost" data-run="unmark">Bỏ A</button></div>`;
    }
    if (html === tabled) return; tabled = html;
    const open = $('[data-ab] details')?.open, held = document.activeElement?.dataset?.run; $('[data-ab]').innerHTML = html;      // numbers change while a particle flies: keep what the student has open and focused
    if (open && $('[data-ab] details')) $('[data-ab] details').open = true; if (held && ['pair', 'recall', 'unmark'].includes(held)) $(`[data-run="${held}"]`)?.focus({ preventScroll: true });
  }
  function notes(force) {
    const own = here(), key = `${state.chamber}|${own.map(n => n.id).join()}|${!!gone}|${book.isSaved()}`; if (key === listed && !force) return; listed = key;
    $('.field-log ol').innerHTML = own.map((n, i) => `<li data-note="${n.id}"><p><strong>${i + 1}. ${safe(PRESETS[n.preset]?.title ?? n.preset)}</strong> <time datetime="${new Date(n.at).toISOString()}">${new Date(n.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</time><button type="button" class="field-remove" data-run="remove" aria-label="Xoá lần ghi ${i + 1}">×</button></p><p>${summary(n)}</p><input type="text" maxlength="300" placeholder="Nhận xét của em" aria-label="Nhận xét cho lần ghi ${i + 1}" value="${safe(n.note)}"></li>`).join('');
    $('[data-run="csv"]').disabled = !own.length;
    $('.field-log-state').innerHTML = book.isDamaged() ? 'Sổ cũ trên máy này không đọc được nên được giữ nguyên. Số đo mới chỉ còn tới khi đóng trang; hãy tải CSV.' : !book.isSaved() ? 'Trình duyệt không cho lưu. Số đo chỉ còn tới khi đóng trang; hãy tải CSV.' : gone ? 'Đã xoá một lần ghi. <button type="button" class="button ghost" data-run="undo">Hoàn tác</button>' : own.length ? '' : 'Chưa có số đo nào của buồng này. Sổ được lưu trên máy này.';
  }
  const add = a => { const note = book.add(snapshot(lab), a); gone = null; notes(true); announce(note ? 'Đã ghi vào sổ.' : `Sổ đã đủ ${NOTE_LIMIT} lần ghi. Hãy tải CSV rồi xoá bớt.`); if (!note) $('.field-log-state').textContent = `Sổ đã đủ ${NOTE_LIMIT} lần ghi. Hãy tải CSV rồi xoá bớt.`; };
  const run = {
    mark() { lab.mark(snapshot(lab)); announce('Đã ghi lần A. Hãy đổi một thông số.'); }, unmark: () => lab.mark(null), recall: lab.recall, record: () => add(), pair: () => add(state.marked[state.chamber].run),
    remove(button) { gone = book.remove(button.closest('[data-note]').dataset.note); notes(true); $('[data-run="undo"]')?.focus({ preventScroll: true }); }, undo() { book.restore(gone); gone = null; notes(true); },
    csv() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff', toCsv(state.chamber, book.list())], { type: 'text/csv' })); a.download = `physicslab-field-${state.chamber}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  };
  root.addEventListener('click', event => { const b = event.target.closest('[data-run]'); if (b) run[b.dataset.run](b); });
  root.addEventListener('change', event => { const row = event.target.closest('[data-note]'); if (row) { book.write(row.dataset.note, event.target.value); if (!book.isSaved()) notes(true); } });
  return () => { compare(); notes(); };
}
