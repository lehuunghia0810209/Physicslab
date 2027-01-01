// Controls of PhysicsLab Field. Each entry reads and writes the shared state; nothing is stored in the page.
import { SPECIES, rangeOf, MAX_CHARGES, pitched, particleOf } from './state.js';
import { PRESETS } from './presets.js';
import { PLANES } from './stage/marks.js';
import { read, number, cm } from './read.js';
import { E_CHARGE, U_MASS } from '../core/field/sources.js';

const slider = (id, label, get, set, [min, max, step], text, more = {}) => ({ kind: 'slider', id, label, get, set, min, max, step, text, ...more });
const toggle = (id, label, get, set) => ({ kind: 'toggle', id, label, get, set });
const AXES = ['x', 'y', 'z'], SUB = '₁₂₃₄₅₆';

export function controlsFor(lab) {
  const { state } = lab, full = state.mode === 'investigate', out = [];
  const spot = (key, limits) => AXES.map((axis, i) => slider(`probe-${axis}`, `Đầu dò ${axis}`, () => state.probes[key][i] * 100, x => { state.probes[key][i] = x / 100; lab.change('probe'); }, [-limits[i], limits[i], 0.1], x => `${number(x, 2)} cm`));
  const plane = key => [
    { kind: 'choice', id: 'plane', label: 'Mặt cắt', options: Object.entries(PLANES).map(([value, p]) => [value, p.label]), get: () => state.slices[key].plane, set: x => { state.slices[key] = { plane: x, offset: 0 }; lab.change('slices', {}); } },
    slider('offset', 'Vị trí mặt cắt', () => state.slices[key].offset * 100, x => { state.slices[key].offset = x / 100; lab.change('slices', {}); }, [-12, 12, 0.5], x => `${number(x, 2)} cm`)];
  const density = slider('density', 'Mật độ đường sức', () => state.density, x => lab.change('density', x), [0.4, 2, 0.1], x => `${number(x * 100, 3)} %`);

  if (state.chamber === 'electric') {
    state.charges.forEach((c, i) => out.push(slider(`charge-${c.id}`, `q${SUB[i]}`, () => c.q * 1e9, x => { c.q = x * 1e-9; lab.change('charges', state.charges); }, [-10, 10, 0.5], x => `${x > 0 ? '+' : ''}${number(x, 2)} nC`, { quantity: true, remove: state.charges.length > 1 ? () => lab.change('charges', state.charges.filter(k => k !== c)) : null })));
    out.push({ kind: 'buttons', id: 'charge-actions', buttons: [
      ...[5, -5].map(q => ({ id: `add${q}`, label: q > 0 ? 'Thêm điện tích +' : 'Thêm điện tích −', disabled: state.charges.length >= MAX_CHARGES, run() { const n = state.charges.length; lab.change('charges', [...state.charges, { id: `n${Date.now()}`, q: q * 1e-9, p: [-0.12 + 0.06 * (n % 5), 0, n % 2 ? 0.1 : -0.09] }]); } })),
      { id: 'flip-test', label: 'Đổi dấu q₀', run() { lab.change('testSign', -state.testSign); } }] });
    if (full) out.push(...spot('electric', [20, 20, 11.8]), ...plane('electric'), density);
  } else if (state.chamber === 'magnetic') {
    const s = state.source, put = patch => lab.change('source', patch);
    if (s.type === 'magnet') out.push(slider('Br', 'Từ dư của nam châm', () => s.Br, x => put({ Br: x }), [-1.4, 1.4, 0.1], x => `${number(x, 2)} T`));
    else {
      const top = s.type === 'wire' ? 20 : 10;
      out.push(slider('I', 'I', () => s.I, x => put({ I: x }), [-top, top, 0.5], x => `${number(x, 2)} A`, { quantity: true }), { kind: 'buttons', id: 'current-actions', buttons: [{ id: 'flip-current', label: 'Đổi chiều dòng điện', run: () => put({ I: -s.I }) }] });
      if (s.type !== 'wire') out.push(slider('N', 'Số vòng N', () => s.N, x => put({ N: x, heights: undefined }), s.type === 'loop' ? [5, 100, 5] : [8, 40, 1], x => `${x} vòng`));
      if (s.type !== 'wire' && full) out.push(slider('R', 'Bán kính R', () => s.R * 100, x => put({ R: x / 100 }), s.type === 'loop' ? [3, 10, 0.5] : [2, 6, 0.5], x => `${number(x, 2)} cm`));
      if (s.type === 'solenoid' && full) out.push(slider('L', 'Chiều dài L', () => s.L * 100, x => put({ L: x / 100, heights: undefined }), [6, 22, 1], x => `${number(x, 2)} cm`));
    }
    if (full) out.push(...spot('magnetic', [20, 20, 11.8]), ...plane('magnetic'), density);
  } else {
    const { beam } = state, r = rangeOf(beam), first = PRESETS[state.preset].beam, put = patch => lab.change('beam', patch), light = SPECIES[beam.species].light;
    const species = light ? ['electron', 'positron'] : ['proton', 'hydride', 'deuteron', 'alpha', 'neutron', ...(full ? ['custom'] : [])];
    out.push({ kind: 'chips', id: 'species', label: 'Hạt', options: species.map(id => [id, SPECIES[id].label, SPECIES[id].name]), get: () => beam.species, set: x => put({ species: x }) });
    if (beam.species === 'custom') out.push(
      slider('q', 'Điện tích q', () => Math.round(particleOf(beam).q / E_CHARGE), x => put({ q: x }), [-3, 3, 1], x => `${x > 0 ? '+' : ''}${number(x, 1)} e`),
      slider('m', 'Khối lượng m', () => particleOf(beam).m / U_MASS, x => put({ m: x * U_MASS }), [1, 12, 0.5], x => `${number(x, 2)} u`));
    if (full || first.speed) out.push(slider('speed', 'v₀', () => beam.speed, x => put({ speed: x }), [0, r.speed, r.speedStep], x => read('v', x), { quantity: true }));
    if (full || first.az % 90) out.push(slider('pitch', 'Góc giữa v₀ và B', () => Math.round(lab.readings().angle0 ?? 0), x => put(pitched(beam, x)), [0, 90, 1], x => `${Math.round(x)}°`));
    if (full || first.B) out.push(slider('B', 'B', () => beam.B, x => put({ B: x }), [0, r.B, r.Bstep], x => read('B', x), { quantity: true }));
    if (full || first.E) out.push(slider('E', 'E', () => beam.E, x => put({ E: x }), [0, r.E, r.Estep], x => read('E', x), { quantity: true }));
    if (full || first.real) out.push(toggle('real', 'Trường thật của cuộn dây', () => beam.real, x => put({ real: x })));
    if (full) {
      out.push(...[['az', 'Hướng v₀, góc ngang'], ['baz', 'Hướng B, góc ngang'], ['eaz', 'Hướng E, góc ngang']].flatMap(([key, label]) => [slider(key, label, () => beam[key], x => put({ [key]: x }), [-180, 180, 5], x => `${x}°`, { group: 'Hướng trong không gian' }), slider(key.replace('az', 'el'), label.replace('góc ngang', 'góc nâng'), () => beam[key.replace('az', 'el')], x => put({ [key.replace('az', 'el')]: x }), [-90, 90, 5], x => `${x}°`, { group: 'Hướng trong không gian' })]));
      out.push(...AXES.map((axis, i) => slider(`r0${axis}`, `Bộ phóng ${axis}`, () => beam.r0[i] * 100, x => put({ r0: beam.r0.map((v, k) => k === i ? x / 100 : v) }), [-11, 11, 0.5], x => `${number(x, 2)} cm`, { group: 'Vị trí bộ phóng' })));
    }
  }
  return out;
}

export const LAYERS = {
  electric: [['lines', 'Đường sức'], ['slice', 'Điện thế trên mặt cắt'], ['arrows', 'Vectơ E trên mặt cắt'], ['parts', 'Vectơ thành phần'], ['forces', 'Lực lên q₀'], ['measure', 'Thước đo']],
  magnetic: [['lines', 'Đường sức'], ['vectors', 'Kim nam châm'], ['slice', 'Độ lớn B trên mặt cắt'], ['measure', 'Thước đo']],
  particle: [['lines', 'Đường sức'], ['vectors', 'Vận tốc'], ['forces', 'Lực'], ['track', 'Quỹ đạo'], ['measure', 'Thước đo bán kính']]
};

/** Renders the list once per structure; while a slider moves only numbers change, so focus and the pointer are kept. */
export function mountControls(root, lab) {
  let shape = '', items = [];
  const html = c => {
    if (c.kind === 'slider') return `<div class="flab-control"><label for="fc-${c.id}">${c.quantity ? `<var>${c.label}</var>` : c.label}</label><output for="fc-${c.id}"></output>${c.remove ? `<button type="button" class="field-remove" data-remove="${c.id}" aria-label="Bỏ điện tích ${c.label}">×</button>` : ''}<input id="fc-${c.id}" type="range" min="${c.min}" max="${c.max}" step="${c.step}"></div>`;
    if (c.kind === 'toggle') return `<label class="field-check"><input type="checkbox" id="fc-${c.id}">${c.label}</label>`;
    if (c.kind === 'choice') return `<div class="flab-control"><label for="fc-${c.id}">${c.label}</label><select id="fc-${c.id}">${c.options.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`;
    if (c.kind === 'chips') return `<div class="field-chips" role="group" aria-label="${c.label}">${c.options.map(([v, t, name]) => `<button type="button" data-chip="${v}" title="${name}" aria-label="${name}">${t}</button>`).join('')}</div>`;
    return `<div class="field-buttons">${c.buttons.map(b => `<button type="button" class="button" data-run="${b.id}" ${b.disabled ? 'disabled' : ''}>${b.label}</button>`).join('')}</div>`;
  };
  function update() {
    items = controlsFor(lab);
    const now = items.map(c => `${c.id}:${c.min}:${c.max}:${c.options?.length || ''}:${c.buttons?.map(b => b.disabled) || ''}`).join('|');
    if (now !== shape) {
      shape = now; let open = null, text = '';
      for (const c of items) { if (c.group !== open) { if (open) text += '</details>'; if (c.group) text += `<details class="field-group"><summary>${c.group}</summary>`; open = c.group; } text += html(c); }
      root.innerHTML = text + (open ? '</details>' : '');
    }
    for (const c of items) {
      const node = root.querySelector(`#fc-${CSS.escape(c.id)}`);
      if (c.kind === 'slider') { const x = c.get(), out = c.text(x); if (node !== document.activeElement || Math.abs(node.value - x) > c.step) node.value = x; node.setAttribute('aria-valuetext', out); node.parentNode.querySelector('output').textContent = out; }
      else if (c.kind === 'toggle') node.checked = c.get();
      else if (c.kind === 'choice') node.value = c.get();
      else if (c.kind === 'chips') root.querySelectorAll('[data-chip]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.chip === c.get())));
    }
  }
  const find = target => items.find(c => `fc-${c.id}` === target.id);
  root.addEventListener('input', event => { const c = find(event.target); if (c?.kind === 'slider') c.set(Number(event.target.value)); });
  root.addEventListener('change', event => { const c = find(event.target); if (c?.kind === 'toggle') c.set(event.target.checked); if (c?.kind === 'choice') c.set(event.target.value); });
  root.addEventListener('click', event => {
    const b = event.target.closest('button'); if (!b) return;
    if (b.dataset.chip) items.find(c => c.kind === 'chips').set(b.dataset.chip);
    if (b.dataset.remove) items.find(c => c.id === b.dataset.remove).remove();
    if (b.dataset.run) items.flatMap(c => c.buttons || []).find(x => x.id === b.dataset.run).run();
  });
  return update;
}

/** Rows of the reading table: [label, value, note]. Short in Discover, complete in Investigate. */
export function readingRows(lab) {
  const { state } = lab, r = lab.readings(), full = state.mode === 'investigate';
  if (state.chamber === 'electric') return [
    ['Điện trường <var>E</var>', read('E', r.size)], ['Điện thế <var>V</var>', read('V', r.V)], [`Lực lên <var>q</var>₀ = ${r.q0 > 0 ? '+' : '−'}1 nC`, r.F ? read('Fq', Math.hypot(...r.F)) : 'không xác định'],
    ...(full ? [['Thành phần <var>E</var>x; <var>E</var>y; <var>E</var>z', r.E ? r.E.map(x => number(Math.abs(x) < 1e-6 * r.size ? 0 : x, 3)).join('; ') + ' V/m' : 'không xác định'], ['Vị trí đầu dò', r.p.map(x => cm(x)).join('; ') + ' cm']] : [])];
  if (state.chamber === 'magnetic') return [['Cảm ứng từ <var>B</var>', read('B', r.size)], ['Vị trí đầu dò', r.p.map(x => cm(x)).join('; ') + ' cm'], ...(full && r.B ? [['Thành phần <var>B</var>x; <var>B</var>y; <var>B</var>z', r.B.map(x => number(Math.abs(x) < 1e-6 * r.size ? 0 : x * 1e6, 3)).join('; ') + ' µT']] : [])];
  const p = r.prediction, rows = [['Thời gian bay <var>t</var>', read('t', r.t)], ['Tốc độ <var>v</var>', read('v', r.speed)], ['Động năng <var>W</var>đ', read('K', r.K)]];
  const force = Math.hypot(...r.forces.total); if (full) rows.push(['Hợp lực <var>F</var>', force < 1e-21 ? '0 N' : read('F', force)]);
  if (state.beam.B && !state.beam.E && p?.radius !== Infinity) rows.push(['Bán kính đo được', r.orbit ? read('r', r.orbit.radius) : 'cần nửa vòng', p ? `tính: ${read('r', p.radius)}` : 'không có công thức'], ['Chu kì đo được', r.orbit?.period ? read('t', r.orbit.period) : 'cần một vòng', p ? `tính: ${read('t', p.period)}` : 'không có công thức']);
  if (state.beam.B && !state.beam.E && p && p.radius !== Infinity && Math.abs(p.pitch) > 1e-3) rows.push(['Bước xoắn', read('r', Math.abs(p.pitch)), '<var>v</var>∥<var>T</var>']);
  if (state.beam.E) rows.push(['Hiệu điện thế hai bản <var>U</var>', read('V', r.voltage)], ['Công của lực điện <var>A</var>', read('K', r.work), `Δ<var>W</var>đ: ${read('K', r.K - r.K0)}`]);
  return rows;
}
