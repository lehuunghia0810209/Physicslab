// A controlled comparison of two runs, A and B. Plain data in SI units in, plain data out: no page, no scene, no storage.
import { SPECIES, particleOf, direction } from './state.js';
import { PRESETS } from './presets.js';
import { length } from '../core/field/particle.js';
import { read, number, cm } from './read.js';

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), minus = (a, b) => a.map((x, i) => x - b[i]);
const same = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1e-12) : Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-9) : a === b;
const spot = p => `(${p.map(x => cm(x)).join('; ')}) cm`, signed = (x, text) => `${x > 0 ? '+' : ''}${text}`, SUB = '₁₂₃₄₅₆';

/** What is on the bench now and what the instruments read. `at` is the moment in milliseconds. */
export function snapshot(lab, at = Date.now()) {
  const { state } = lab, r = lab.readings(), run = { chamber: state.chamber, preset: state.preset, at };
  if (run.chamber === 'electric') {
    return { ...run, params: { charges: state.charges.map(c => ({ q: c.q, p: [...c.p] })), probe: [...r.p], testSign: state.testSign },
      results: { E: r.E ? r.size : null, V: r.V, F: r.F ? length(r.F) : null, distance: Math.min(...state.charges.map(c => length(minus(r.p, c.p)))) } };
  }
  if (run.chamber === 'magnetic') {
    const { type, I = null, N = null, R = null, L = null, Br = null } = state.source;
    return { ...run, params: { type, I, N, R, L, Br, probe: [...r.p] }, results: { B: r.B ? r.size : null, distance: type === 'wire' ? Math.hypot(r.p[0], r.p[1]) : length(r.p) } };
  }
  const { beam } = state, { q, m } = particleOf(beam);
  return { ...run, params: { species: beam.species, q, m, speed: beam.speed, angle: beam.B ? r.angle0 : null, B: beam.B, E: beam.E, real: !!beam.real, r0: [...beam.r0], directions: [beam.az, beam.el, ...(beam.B ? [beam.baz, beam.bel] : []), ...(beam.E ? [beam.eaz, beam.eel] : [])] },
    results: { radius: r.orbit?.radius ?? null, period: r.orbit?.period ?? null, pitch: pitchOf(lab, r.orbit), speed: r.speed, K: r.K, time: r.t } };
}
/** Way along B covered in the first full turn, read off the recorded track. */
function pitchOf(lab, orbit) {
  if (!orbit?.period || !lab.state.beam.B || lab.state.beam.real) return null;
  const { samples } = lab.flight, axis = direction(lab.state.beam.baz, lab.state.beam.bel), i = samples.findIndex(s => s.t >= orbit.period); if (i < 1) return null;
  const a = samples[i - 1], b = samples[i], f = (orbit.period - a.t) / (b.t - a.t);
  return Math.abs(dot(minus(a.r.map((x, k) => x + f * (b.r[k] - x)), samples[0].r), axis));
}

const SOURCE = { wire: 'Dây dẫn thẳng', loop: 'Vòng dây', solenoid: 'Ống dây', magnet: 'Nam châm' };
/** The settings a student can change on their own: [key, label, value, text]. */
export function settings({ chamber, params: p }) {
  if (chamber === 'electric') return [
    ['count', 'Số điện tích', p.charges.length, `${p.charges.length}`],
    ...p.charges.flatMap((c, i) => [[`q${i}`, `q${SUB[i]}`, c.q, signed(c.q, read('q', c.q))], [`p${i}`, `Vị trí q${SUB[i]}`, c.p, spot(c.p)]]),
    ['probe', 'Vị trí đầu dò', p.probe, spot(p.probe)], ['testSign', 'Điện tích thử q₀', p.testSign, p.testSign > 0 ? '+1 nC' : '−1 nC']];
  if (chamber === 'magnetic') return [
    ['type', 'Nguồn từ trường', p.type, SOURCE[p.type]],
    ...(p.type === 'magnet' ? [['Br', 'Từ dư', p.Br, `${number(p.Br, 2)} T`]] : [['I', 'I', p.I, read('I', p.I)]]),
    ...(p.N === null ? [] : [['N', 'Số vòng N', p.N, `${p.N}`]]), ...(p.R === null ? [] : [['R', 'Bán kính R', p.R, `${cm(p.R)} cm`]]), ...(p.L === null ? [] : [['L', 'Chiều dài L', p.L, `${cm(p.L)} cm`]]),
    ['probe', 'Vị trí đầu dò', p.probe, spot(p.probe)]];
  return [
    ['species', 'Hạt', p.species, SPECIES[p.species].label],
    ...(p.species === 'custom' ? [['q', 'Điện tích q', p.q, signed(p.q, `${Math.round(p.q / 1.602176634e-19)} e`.replace('-', '−'))], ['m', 'Khối lượng m', p.m, `${number(p.m / 1.66053906660e-27, 3)} u`]] : []),
    ['speed', 'v₀', p.speed, read('v', p.speed)], ['B', 'B', p.B, p.B ? read('B', p.B) : '0'], ['E', 'E', p.E, p.E ? read('E', p.E) : '0'],
    ...(p.angle === null ? [] : [['angle', 'Góc giữa v₀ và B', Math.round(p.angle * 100) / 100, `${number(p.angle, 3)}°`]]),
    ...(p.real ? [['real', 'Từ trường', true, 'của cuộn dây thật']] : [['real', 'Từ trường', false, 'đều']]),
    ['r0', 'Điểm phóng', p.r0, spot(p.r0)], ['directions', 'Hướng trong không gian', p.directions, p.directions.map(x => `${x}°`.replace('-', '−')).join('; ')]];
}
const RESULTS = {
  electric: [['E', 'E', 'E'], ['V', 'V', 'V'], ['F', 'Lực lên q₀', 'Fq'], ['distance', 'Tới điện tích gần nhất', 'r']],
  magnetic: [['B', 'B', 'B'], ['distance', 'Khoảng cách', 'r']],
  particle: [['radius', 'Bán kính r', 'r'], ['period', 'Chu kì T', 't'], ['pitch', 'Bước xoắn', 'r'], ['speed', 'Tốc độ v', 'v'], ['K', 'Động năng Wđ', 'K']]
};
/** Readings of a run: [key, label, value, text]. A reading the run does not have yet stays null. */
export const outcomes = run => RESULTS[run.chamber].filter(([key]) => key === 'pitch' ? run.results.pitch > 1e-4 : !['radius', 'period'].includes(key) || run.params.B && !run.params.E && run.params.q).map(([key, label, kind]) => [key, key === 'distance' && run.chamber === 'magnetic' ? run.params.type === 'wire' ? 'Khoảng cách tới dây' : 'Khoảng cách tới tâm' : label, run.results[key], run.results[key] === null ? 'chưa đo được' : read(kind, run.results[key])]);

const LAW = (quantity, expected, statement) => ({ quantity, expected, statement });
/** Textbook relation for one changed setting, or a sentence that says why there is none. */
function relation(key, a, b) {
  const p = a.params, n = b.params;
  if (a.chamber === 'electric') {
    if (p.charges.length > 1 || !p.charges[0].q || !n.charges[0]?.q) return key === 'testSign' ? 'E do các điện tích nguồn gây ra nên không đổi; lực F = q₀E đổi chiều và giữ độ lớn.' : 'Có nhiều điện tích: E là tổng vectơ nên không tỉ lệ đơn giản với một q hay một khoảng cách.';
    if (key === 'q0') return LAW('E', Math.abs(n.charges[0].q / p.charges[0].q), 'E tỉ lệ thuận với |q|: E = k|q|/r².');
    if (key === 'probe' || key === 'p0') return LAW('E', (a.results.distance / b.results.distance) ** 2, 'E tỉ lệ nghịch với bình phương khoảng cách: E = k|q|/r².');
    return 'E do điện tích nguồn gây ra nên không đổi; lực F = q₀E đổi chiều và giữ độ lớn.';
  }
  if (a.chamber === 'magnetic') {
    if (key === 'I' && p.I) return LAW('B', Math.abs(n.I / p.I), 'Tại một điểm cố định, B tỉ lệ thuận với I.');
    if (key === 'Br' && p.Br) return LAW('B', Math.abs(n.Br / p.Br), 'Tại một điểm cố định, B tỉ lệ thuận với từ dư của nam châm.');
    if (key === 'N' && p.type === 'loop') return LAW('B', n.N / p.N, 'Các vòng dây chồng lên nhau nên B tỉ lệ thuận với số vòng N.');
    if (key === 'probe' && p.type === 'wire') return LAW('B', a.results.distance / b.results.distance, 'Quanh dây dài, B tỉ lệ nghịch với khoảng cách: B = μ₀I/(2πr).');
    if (key === 'R' && p.type === 'loop' && length(p.probe) < 1e-6) return LAW('B', p.R / n.R, 'Tại tâm vòng dây, B tỉ lệ nghịch với bán kính: B = μ₀NI/(2R).');
    if (p.type === 'solenoid' && (key === 'N' || key === 'L')) return 'Trong lòng ống dây dài, B gần bằng μ₀NI/L. Ống dây ở đây ngắn nên số đo lệch khỏi công thức đó.';
    return 'Ở vị trí này không có công thức đơn giản ở phổ thông. Hãy so trực tiếp hai số đo.';
  }
  if (p.real || n.real) return 'Từ trường của cuộn dây thật không đều nên r = mv/(|q|B) chỉ gần đúng. Hãy so trực tiếp hai quỹ đạo.';
  if (key === 'E' && p.E && n.E && !p.B && !p.speed) return LAW('K', n.E / p.E, 'Thả từ nghỉ và đi cùng một quãng đường d, động năng Wđ = |q|Ed tỉ lệ thuận với E.');
  if (p.E || n.E) return 'Có điện trường nên không dùng được r = mv/(|q|B). Hãy so quỹ đạo và động năng.';
  if (!p.q || !n.q) return 'Hạt không mang điện không chịu lực từ nên bay thẳng, không có bán kính quỹ đạo.';
  if (!p.B || !n.B || !p.speed || !n.speed) return 'Một trong hai lần không có lực từ nên không có bán kính để so.';
  const across = x => Math.sin(x.params.angle * Math.PI / 180), turn = Math.sign(p.q) !== Math.sign(n.q) ? ' Điện tích trái dấu nên hạt quay theo chiều ngược lại.' : '';
  if (key === 'B') return LAW('radius', p.B / n.B, 'Bán kính và chu kì đều tỉ lệ nghịch với B: r = mv/(|q|B), T = 2πm/(|q|B).');
  if (key === 'speed') return LAW('radius', n.speed / p.speed, 'Bán kính tỉ lệ thuận với v. Chu kì T = 2πm/(|q|B) không chứa v nên giữ nguyên.');
  if (key === 'species' || key === 'q' || key === 'm') return LAW('radius', n.m / Math.abs(n.q) / (p.m / Math.abs(p.q)), `Cùng v và B, bán kính tỉ lệ thuận với m/|q|.${turn}`);
  if (key === 'angle') return across(a) < 1e-6 || across(b) < 1e-6 ? 'Khi v₀ song song với B, lực từ bằng không và hạt bay thẳng.' : LAW('radius', across(b) / across(a), 'Chỉ thành phần của v₀ vuông góc với B làm hạt quay: r = mv sin α/(|q|B).');
  return 'Từ trường đều nên đổi chỗ phóng hoặc quay cả hệ không làm đổi bán kính và chu kì.';
}

/** Compare run B with run A. `law` is filled only when exactly one setting changed and both readings exist. */
export function compareRuns(a, b) {
  const empty = { comparable: false, changed: [], fixed: [], controlled: false, results: [], law: null };
  if (a.chamber !== b.chamber) return { ...empty, text: 'Hai lần đo ở hai buồng khác nhau nên không so được.' };
  const before = settings(a), after = new Map(settings(b).map(s => [s[0], s])), changed = [], fixed = [];
  for (const [key, label, value, text] of before) {
    const other = after.get(key); after.delete(key);
    if (!other) { changed.push({ key, label, a: text, b: '–' }); continue; }
    if (same(value, other[2])) fixed.push({ key, label, text }); else changed.push({ key, label, a: text, b: other[3], ratio: typeof value === 'number' && typeof other[2] === 'number' && value ? other[2] / value : null });
  }
  for (const [key, label, , text] of after.values()) changed.push({ key, label, a: '–', b: text });
  // One act can touch several rows: another source brings its own numbers, turning v₀ changes an angle, switching a field on brings its direction.
  const drop = (...keys) => { for (const k of keys) { const i = changed.findIndex(c => c.key === k); if (i >= 0) changed.splice(i, 1); } }, has = key => changed.some(c => c.key === key);
  if (has('type')) drop('I', 'N', 'R', 'L', 'Br');
  if (has('count')) for (const c of [...changed]) if (/^[qp]\d$/.test(c.key) && (c.a === '–' || c.b === '–')) drop(c.key);
  if (has('species')) drop('q', 'm');
  if (has('angle') || a.params.directions?.length !== b.params.directions?.length) drop('directions');
  if (has('B') && (a.params.angle === null || b.params.angle === null)) drop('angle');
  const second = new Map(outcomes(b).map(r => [r[0], r])), results = outcomes(a).map(([key, label, value, text]) => { const other = second.get(key) || [key, label, null, '–']; return { key, label, a: text, b: other[3], ratio: value && other[2] !== null ? other[2] / value : null }; });
  const out = { comparable: true, changed, fixed, controlled: changed.length === 1, results, law: null, text: '' };
  if (!changed.length) return { ...out, text: 'Chưa đổi thông số nào so với lần A. Hãy đổi đúng một thông số.' };
  if (changed.length > 1) return { ...out, text: `Đã đổi ${changed.length} thông số nên chưa biết thay đổi nào gây ra kết quả. Hãy đưa về chỉ một thông số khác lần A.` };
  const law = relation(changed[0].key, a, b);
  if (typeof law === 'string') return { ...out, text: law };
  const ratio = results.find(r => r.key === law.quantity)?.ratio;
  if (!ratio) return { ...out, text: `${law.statement} ${a.chamber === 'particle' ? 'Cho hạt bay ít nhất nửa vòng ở cả hai lần để đo được bán kính.' : 'Đưa đầu dò tới chỗ đo được ở cả hai lần.'}` };
  return { ...out, law: { ...law, measured: ratio, agrees: Math.abs(ratio / law.expected - 1) <= 0.02 }, text: law.statement };
}

/* ── Export ── */
const COLUMNS = {
  electric: [['Số điện tích', r => r.params.charges.length], ['q1 (nC)', r => r.params.charges[0].q * 1e9], ['q2 (nC)', r => r.params.charges[1] ? r.params.charges[1].q * 1e9 : null], ...['x', 'y', 'z'].map((axis, i) => [`Đầu dò ${axis} (cm)`, r => r.params.probe[i] * 100]), ['E (V/m)', r => r.results.E], ['V (V)', r => r.results.V], ['F lên 1 nC (µN)', r => r.results.F && r.results.F * 1e6], ['Tới điện tích gần nhất (cm)', r => r.results.distance * 100]],
  magnetic: [['Nguồn', r => SOURCE[r.params.type]], ['I (A)', r => r.params.I], ['N', r => r.params.N], ['R (cm)', r => r.params.R && r.params.R * 100], ['L (cm)', r => r.params.L && r.params.L * 100], ['Từ dư (T)', r => r.params.Br], ...['x', 'y', 'z'].map((axis, i) => [`Đầu dò ${axis} (cm)`, r => r.params.probe[i] * 100]), ['B (mT)', r => r.results.B && r.results.B * 1e3], ['Khoảng cách (cm)', r => r.results.distance * 100]],
  particle: [['Hạt', r => SPECIES[r.params.species].label], ['q (e)', r => r.params.q / 1.602176634e-19], ['m (u)', r => r.params.m / 1.66053906660e-27], ['v0 (m/s)', r => r.params.speed], ['B (mT)', r => r.params.B * 1e3], ['E (V/m)', r => r.params.E], ['Góc v0 và B (độ)', r => r.params.angle], ['Trường', r => r.params.real ? 'cuộn dây thật' : 'đều'], ['t (ns)', r => r.results.time * 1e9], ['r đo được (cm)', r => r.results.radius && r.results.radius * 100], ['T đo được (ns)', r => r.results.period && r.results.period * 1e9], ['v (m/s)', r => r.results.speed], ['Wđ (eV)', r => r.results.K / 1.602176634e-19]]
};
/** Four significant digits, decimal comma: a spreadsheet set to Vietnamese reads them as numbers. */
const plain = x => x === null || x === undefined ? '' : typeof x === 'number' ? String(Number(x.toPrecision(4))).replace('.', ',') : x;
export function toCsv(chamber, notes) {
  const quote = x => `"${String(x).replace(/"/g, '""').replace(/^([=+@\t]|-(?!\d))/, "'$1")}"`, when = at => new Date(at).toLocaleString('vi-VN');
  return [['Lần', 'Thời gian', 'Hiện tượng', ...COLUMNS[chamber].map(c => c[0]), 'Nhận xét'], ...notes.filter(n => n.chamber === chamber).map((n, i) => [i + 1, when(n.at), PRESETS[n.preset]?.title ?? n.preset, ...COLUMNS[chamber].map(([, get]) => plain(get(n))), n.note])].map(r => r.map(quote).join(';')).join('\r\n');
}
