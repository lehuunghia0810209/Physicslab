/** The six benches of the home page: a question, a real model to answer it, and the sentence that reads the answer off.
 * Nothing here computes physics of its own: every number comes from the model the simulation uses.
 * `view` is the camera of the home page, `only` the labels it keeps, `act` the one thing a click can do for a hand that cannot drag. */
import { DEFAULTS, createProjectile } from './projectile.js';
import { OSCILLATION_DEFAULTS, createOscillation } from './oscillation.js';
import { OPTICS_DEFAULTS, createThinLens } from './optics.js';
import { IDEAL_GAS_DEFAULTS, createIdealGas } from './ideal-gas.js';
import { num, clamp } from '../scene3d/read.js';

const sharpAt = p => createThinLens(p).at(p.objectDistance).imageDistance;
const NEXT = [60, 45, 75, 15, 30];   // what the button throws next: 60° lands where 30° did
export const HOME_BENCHES = Object.freeze([
  {
    id: 'projectile-motion', stage: 'simulation/projectile-motion', href: '#/simulation/projectile-motion', tab: 'Ném xiên', hint: 'Kéo đầu mũi tên để ngắm, thả tay là bắn. Mỗi lần bắn để lại một vệt.',
    view: { toward: [-0.16, -1, 0.17], target: [0.42, 0, 1.75], distance: 10.2, narrow: { target: [-0.3, 0, 1.6], distance: 11.2, wide: 2.1 } }, only: /^(v|range|shot\d)$/,
    p: { ...DEFAULTS, angle: 30 }, extra: { shots: [], widest: 41 }, locked: ['v0'], limits: { angle: [5, 80] }, launch: true, length: p => createProjectile(p).duration,
    remember: (extra, p) => ({ shots: [...extra.shots.filter(old => Math.abs(old.angle - p.angle) >= 1), p].slice(-5) }),
    act: { name: ({ p }) => `Bắn góc ${NEXT[(NEXT.indexOf(p.angle) + 1) % NEXT.length]}°`, run: ({ p }, glide) => glide('angle', NEXT[(NEXT.indexOf(p.angle) + 1) % NEXT.length]) },
    say({ p, t, playing, extra }) {
      const run = createProjectile(p), landed = !playing && t >= run.duration * 0.999, best = extra.shots.reduce((top, old) => { const range = createProjectile(old).range; return range > top[0] ? [range, old.angle] : top; }, [0, 0]);
      if (!landed) return [playing ? 'đang bay' : `góc ${num(p.angle)}°`, best[0] ? `Xa nhất đến giờ: ${num(best[0])} m ở góc ${num(best[1])}°` : 'Tốc độ bắn luôn là 20 m/s'];
      const twin = extra.shots.find(old => Math.abs(old.angle + p.angle - 90) < 1 && Math.abs(old.angle - p.angle) > 2);
      return [`${num(run.range)} m`, Math.abs(p.angle - 45) < 1 ? 'Góc 45°. Không góc nào cho xa hơn' : twin ? `Góc ${num(p.angle)}° rơi đúng chỗ của góc ${num(twin.angle)}°` : run.range >= best[0] ? `Góc ${num(p.angle)}°, xa nhất đến giờ` : `Góc ${num(p.angle)}°. Xa nhất vẫn là ${num(best[0])} m`];
    }
  },
  {
    id: 'wave-interference', kind: 'lab', stage: 'lab/wave-interference', href: '#/lab/wave-interference', tab: 'Sóng nước', hint: 'Kéo chiếc phao đỏ trên mặt nước để dò biên độ từng chỗ.',
    view: { toward: [0.5, -1, 0.48], target: [0.05, 0.1, 0.3], distance: 8.5 }, only: /^(S1|S2|still)$/,
    p: { amplitude: 0.05, wavelength: 1.2, frequency: 1, phaseDifference: 0 }, extra: { floatX: 0.9, floatY: -0.1, reveal: 0 }, running: true, rate: 0.7, limits: { phaseDifference: [-180, 180], floatX: [-1.7, 2.75], floatY: [-2.05, 2.05] },
    act: { name: ({ p }) => p.phaseDifference > 90 ? 'Cho hai nguồn cùng pha' : 'Cho hai nguồn ngược pha', run: ({ p }, glide) => glide('phaseDifference', p.phaseDifference > 90 ? 0 : 180) },
    /** The quiet lines appear once the float has found one of them. */
    after: ({ told, extra }, set) => { if (told.share < 0.08 && !extra.reveal) set('reveal', 1); },
    say({ told: { share = 1 } }) {
      return share < 0.08 ? ['nước đứng yên', 'Hai sóng tới đây ngược pha nên triệt tiêu nhau'] : share > 0.94 ? ['mạnh nhất', 'Hai sóng tới đây cùng pha nên tăng cường nhau'] : [`biên độ ${num(10 * share, 2)} cm`, 'Dời phao sang bên để tìm chỗ nước đứng yên'];
    }
  },
  {
    id: 'spring-oscillation', stage: 'simulation/spring-oscillation', href: '#/simulation/spring-oscillation', tab: 'Lò xo', hint: 'Kéo xe rồi thả. Bút đỏ ghi lần này, vệt xám là lần trước.',
    view: { toward: [-0.06, -1, 0.12], target: [0.1, 0, 1.45], distance: 10.2, narrow: { target: [-0.2, 0, 1.45], distance: 11.6, wide: 1.75 } }, only: /^A[+-]$/,
    p: { ...OSCILLATION_DEFAULTS, amplitude: 0.6 }, extra: { before: null, widest: 1.4 }, launch: true, length: p => createOscillation(p).duration, loop: p => createOscillation(p).period, limits: { amplitude: [0.2, 1.4] },
    remember: (extra, p) => ({ before: p }),
    act: { name: ({ p }) => p.amplitude < 1 ? 'Kéo lệch gấp đôi' : 'Kéo lệch còn một nửa', run: ({ p }, glide) => glide('amplitude', p.amplitude < 1 ? Math.min(1.4, p.amplitude * 2) : p.amplitude / 2) },
    say({ p, extra: { before } }) {
      const period = createOscillation(p).period;
      return [`T = ${num(period)} s`, before && Math.abs(before.amplitude - p.amplitude) > 0.04 ? `Biên độ ${num(before.amplitude, 2)} m hay ${num(p.amplitude, 2)} m, chu kì vẫn thế` : `Biên độ ${num(p.amplitude, 2)} m. Thử kéo xa hơn`];
    }
  },
  {
    id: 'lens', stage: 'simulation/lens', href: '#/simulation/lens', tab: 'Thấu kính', hint: 'Kéo màn dọc thanh ray cho tới khi chữ F hiện rõ.',
    view: { toward: [-0.85, -1, 0.24], target: [0.1, 0, 1.2], distance: 9.6 }, only: /^(F1|F2|obj)$/,
    p: { ...OPTICS_DEFAULTS, objectDistance: 0.25 }, extra: { screenDistance: 0.24 }, limits: { objectDistance: [0.05, 0.6], focalLength: [0.05, 0.25], screenDistance: [0.05, 0.6] },
    act: { name: () => 'Đưa màn vào đúng chỗ', run: ({ p }, glide) => { const at = sharpAt(p); if (at > 0) glide('screenDistance', at); } },
    say({ p, extra }) {
      const image = sharpAt(p), at = `Màn cách thấu kính ${num(extra.screenDistance * 100)} cm`;
      if (!(image > 0)) return ['ảnh ảo', 'Vật nằm trong tiêu cự, không màn nào hứng được ảnh'];
      const off = extra.screenDistance - image; return Math.abs(off) < 0.004 ? ['rõ nét', `${at}, nơi các tia gặp nhau`] : ['còn nhòe', `${at}. Thử đưa ${off > 0 ? 'lại gần' : 'ra xa'}`];
    }
  },
  {
    id: 'ideal-gas', stage: 'simulation/ideal-gas', href: '#/simulation/ideal-gas', tab: 'Khí trong xilanh', hint: 'Đẩy cán piston vào và nhìn kim áp kế.',
    view: { toward: [-0.26, -1, 0.16], target: [0, 0, 1.3], distance: 10.5, narrow: { target: [-0.1, 0, 1.3], distance: 12, wide: 1.65 } }, only: /^(p|py|px)$/,
    p: { ...IDEAL_GAS_DEFAULTS, initialVolume: 0.04, finalVolume: 0.04, finalTemperature: 300 }, running: true, limits: { finalVolume: [0.012, 0.048] },
    measure: p => { const run = createIdealGas(p); return run.at(run.duration); },
    act: { name: ({ p }) => p.finalVolume < 0.03 ? 'Kéo piston về chỗ cũ' : 'Nén còn một nửa', run: ({ p }, glide) => glide('finalVolume', p.finalVolume < 0.03 ? 0.04 : 0.02) },
    say({ p, m }) {
      const ratio = p.initialVolume / m.volume;
      return [`${num(m.pressure / 1000)} kPa`, Math.abs(ratio - 1) < 0.01 ? `Thể tích ${num(m.volume * 1000)} L, nhiệt độ giữ ở 300 K` : `Thể tích còn ${Math.round(100 / ratio)}% thì áp suất gấp ${num(ratio, 2)} lần`];
    }
  },
  {
    id: 'field', field: 'dipole', href: '#/field/dipole', tab: 'Field 3D', hint: 'Kéo một điện tích, đường sức uốn theo tay. Kéo chỗ trống để nhìn quanh.',
    view: { toward: [-0.34, -1, 0.34], target: [0.75, 0, -0.05], distance: 9.7, narrow: { target: [0.75, 0, -0.35], distance: 13.4 } }, only: /^(c-|E$)/,
    act: { name: lab => lab.state.charges[1].q < 0 ? 'Đổi dấu một điện tích' : 'Đổi dấu trở lại', run: lab => lab.change('charges', lab.state.charges.map((c, i) => i === 1 ? { ...c, q: -c.q } : c)) },
    say(lab) {
      const [a, b] = lab.state.charges, { size } = lab.readings(), apart = Math.hypot(...a.p.map((x, i) => x - b.p[i])) * 100;
      return [size ? `E = ${num(size / 1000)} kV/m` : 'quá gần điện tích', `${a.q * b.q < 0 ? 'Trái dấu: đường sức nối hai điện tích' : 'Cùng dấu: đường sức đẩy nhau ra'}, cách nhau ${num(apart, 2)} cm`];
    }
  }
]);

/** State of one home bench in the form a 3D scene reads (src/scene3d/sources.js). Time moves only while it is read, so an unseen bench costs nothing. */
export function benchState(bench, clock = () => performance.now()) {
  let p = { ...bench.p }, extra = { ...bench.extra }, told = {}, t = 0, playing = false, last = 0, measured = null, thrown = null;
  const length = () => bench.length?.(p) ?? Infinity;
  const advance = () => {
    const now = clock(), step = Math.min(0.05, (now - last) / 1000) * (bench.rate || 1); last = now; if (!playing) return;
    t += step; const end = length();
    if (t >= end) { if (bench.loop) t -= bench.loop(p); else { t = end; playing = false; } }
  };
  /** A run that has begun stays on the bench as an earlier one. */
  const store = () => { if (thrown && t > 0 && bench.remember) extra = { ...extra, ...bench.remember(extra, thrown) }; thrown = null; };
  return {
    timed: !!(bench.length || bench.running),
    read() { advance(); return { p, t, playing, rate: 1, extra, told, m: bench.measure ? measured ??= bench.measure(p) : null }; },
    set(key, value) {
      if (bench.locked?.includes(key) || !Number.isFinite(value)) return;
      const limit = bench.limits?.[key], next = limit ? clamp(value, ...limit) : value; measured = null;
      if (key in extra) extra = { ...extra, [key]: next }; else p = { ...p, [key]: key === 'angle' ? Math.round(next) : next };
    },
    report(words) { told = words; },
    seek(at) { if (bench.launch) { store(); t = at; playing = false; } },
    play() { if (!playing && t >= length()) { store(); t = 0; } last = clock(); playing = !playing; if (playing) thrown = p; },
    start() { store(); t = 0; last = clock(); playing = true; thrown = p; },
    rewind() { t = 0; }, control: () => null, slow: () => null
  };
}
