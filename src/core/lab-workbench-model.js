/** PhysicsLab 1.5: shared, testable interaction geometry for experimental benches.
 * The graphical presentation is not used as a source of scientific measurements.
 */
import { getLabExperiment, defaultLabSetup } from './lab-experiments.js';
import { waveLength } from './lab-16-physics.js';
import { createProjectile } from './projectile.js';
import { archimedesState } from './archimedes.js';

export const BENCH_SIZE = Object.freeze({ width: 960, height: 540 });
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/** One scale for path, launch tower and ground marks, so the launcher stands at its real height. */
export function projectileView(setup) {
  const model = createProjectile(setup), x0 = 146, groundY = 440;
  const decade = 10 ** Math.floor(Math.log10(Math.max(.1, model.range)));
  const span = decade * [1, 2, 4, 5, 10].find(k => k * decade >= model.range - 1e-9);
  const scale = Math.min(700 / span, 300 / Math.max(.1, model.maxHeight));
  return { model, x0, y0: groundY - setup.height * scale, groundY, scale, span };
}

/** Overflow vessel scene, in canvas pixels. The gauge stops being lowered once a floating body has slackened the string. */
export const ARCHIMEDES_VIEW = Object.freeze({ x: 400, surfaceY: 306, perCm: 13 });
export function archimedesHook(setup) {
  const { x, surfaceY, perCm } = ARCHIMEDES_VIEW, state = archimedesState(setup);
  return { x, y: surfaceY + perCm * ((state.floating ? Math.min(setup.depth, state.bottom + .7) : setup.depth) - state.height) - 16 };
}

// Handles are on the physical apparatus, not a disguised slider track.
export const BENCH_HANDLES = Object.freeze({
  'newton-second-law': { key: 'force', label: 'Kéo mũi tên lực', mode: 'horizontal', origin: 321, span: 240 },
  friction: { key: 'force', label: 'Kéo lực kế', mode: 'horizontal', origin: 321, span: 240 },
  'work-energy': { key: 'distance', label: 'Kéo mốc đích đến trên đường ray', mode: 'horizontal', origin: 185, span: 550 },
  'momentum-collision': { key: 'velocity1', label: 'Kéo mũi tên vận tốc xe A', mode: 'velocity', origin: 220, span: 9 },
  'spring-oscillation': { key: 'amplitude', label: 'Kéo vật khỏi vị trí cân bằng', mode: 'horizontal', origin: 407, span: 273 },
  'projectile-motion': { key: 'angle', label: 'Xoay nòng phóng', mode: 'launcher' },
  'inclined-plane': { key: 'angle', label: 'Nâng hoặc hạ đầu máng', mode: 'incline' },
  'wave-speed': { key: 'distance', label: 'Kéo đầu dò dọc theo dây', mode: 'horizontal', origin: 170, span: 590 },
  'wave-interference': { key: 'phaseDifference', label: 'Dịch pha nguồn thứ hai', mode: 'horizontal', origin: 200, span: 500 },
  'thin-lens': { key: 'objectDistance', label: 'Dịch chuyển vật sáng', mode: 'lens', origin: 520, span: 200 },
  'lorentz-force': { key: 'pitchAngle', label: 'Đổi hướng vận tốc hạt', mode: 'angle', centerX: 310, centerY: 305 },
  archimedes: { key: 'depth', label: 'Kéo vật lên hoặc xuống', mode: 'dip' },
  'electromagnetic-induction': { key: 'frequency', label: 'Quay tay phát từ trường', mode: 'dial', centerX: 735, centerY: 395 }
});

export function benchHandleFor(id) {
  const info = BENCH_HANDLES[id];
  if (!info) return null;
  const parameter = getLabExperiment(id).parameters.find(item => item.key === info.key);
  if (!parameter) throw new Error(`Sai cấu hình điều khiển của ${id}`);
  return { ...info, parameter };
}

export function benchValueFromPoint(id, point, currentValue, setup) {
  const info = benchHandleFor(id);
  if (!info) return null;
  const { parameter: p } = info;
  let fraction;
  if (info.mode === 'horizontal') fraction = (point.x - info.origin) / info.span;
  else if (info.mode === 'reverse') fraction = (info.origin - point.x) / info.span;
  else if (info.mode === 'velocity') fraction = ((point.x - info.origin) / info.span - p.min) / (p.max - p.min);
  else if (info.mode === 'lens') fraction = ((info.origin - point.x) / info.span - p.min) / (p.max - p.min);
  else if (info.mode === 'incline') fraction = (Math.atan2(421 - point.y, Math.max(1, point.x-170))*180/Math.PI - p.min)/(p.max-p.min);
  else if (info.mode === 'angle') {
    const angle = Math.atan2(info.centerY - point.y, point.x - info.centerX) * 180 / Math.PI;
    fraction = (angle - p.min) / (p.max - p.min);
  } else if (info.mode === 'launcher') {
    const { x0, y0 } = projectileView(setup || defaultLabSetup(id));
    fraction = (Math.atan2(y0 - point.y, point.x - x0) * 180 / Math.PI - p.min) / (p.max - p.min);
  } else if (info.mode === 'dip') {
    const { surfaceY, perCm } = ARCHIMEDES_VIEW;
    fraction = ((point.y + 16 - surfaceY) / perCm + archimedesState(setup || defaultLabSetup(id)).height - p.min) / (p.max - p.min);
  } else if (info.mode === 'dial') {
    // A generator dial visually connects rotation rate with the frequency parameter.
    const angle = Math.atan2(info.centerY - point.y, point.x - info.centerX);
    fraction = (clamp(angle, -2.4, 2.4) + 2.4) / 4.8;
  } else return currentValue;
  const raw = p.min + clamp(fraction, 0, 1) * (p.max - p.min);
  const digits = Math.max(0, String(p.step).split('.')[1]?.length || 0);
  const steps = Math.round((raw - p.min) / p.step);
  return Number(clamp(p.min + steps * p.step, p.min, p.max).toFixed(digits));
}

export function benchHandlePoint(id, setup) {
  const info = benchHandleFor(id);
  if (!info) return null;
  const p = info.parameter;
  const fraction = clamp((Number(setup[p.key]) - p.min) / (p.max - p.min), 0, 1);
  if (info.mode === 'horizontal') return { x: info.origin + info.span * fraction, y: id === 'wave-speed' ? 263 : id === 'wave-interference' ? 350 : id === 'spring-oscillation' ? 168 : id === 'friction' || id === 'newton-second-law' ? 330 : 350 };
  if (info.mode === 'velocity') return { x: info.origin + Number(setup[p.key]) * info.span, y: 290 };
  if (info.mode === 'lens') return { x: info.origin - Number(setup[p.key]) * info.span, y: 226 };
  if (info.mode === 'reverse') return { x: info.origin - info.span * fraction, y: 296 };
  if (info.mode === 'incline') {
    const angle=Number(setup[p.key])*Math.PI/180;
    const length=Math.min(530,260/Math.max(.001,Math.sin(angle)));
    return { x:170+length*Math.cos(angle), y:421-length*Math.sin(angle) };
  }
  if (info.mode === 'angle') {
    const angle = Number(setup[p.key]) * Math.PI / 180;
    return { x: info.centerX + 105 * Math.cos(angle), y: info.centerY - 105 * Math.sin(angle) };
  }
  if (info.mode === 'launcher') { const { x0, y0 } = projectileView(setup), a = setup.angle * Math.PI / 180; return { x: x0 + 105 * Math.cos(a), y: y0 - 105 * Math.sin(a) }; }
  if (info.mode === 'dip') return archimedesHook(setup);
  if (info.mode === 'dial') { const angle = -2.4 + fraction * 4.8;return { x:info.centerX+47*Math.cos(angle),y:info.centerY-47*Math.sin(angle) }; }
  return null;
}

export function benchGuidance(id) {
  return ({
    'newton-second-law': ['Kéo mũi tên lực ở đầu xe.', 'Khối lượng không đổi: lực tổng hợp càng lớn thì gia tốc càng lớn.', 'Thử đổi khối lượng để kiểm tra a = ΣF/m.'],
    friction: ['Kéo lực kế, quan sát khi nào vật bắt đầu trượt.', 'Lực ma sát nghỉ tự điều chỉnh cho đến ngưỡng cực đại.', 'So sánh với ma sát trượt khi vật đã chuyển động.'],
    'work-energy': ['Kéo mốc ĐÍCH để chọn quãng đường, rồi bấm Kéo xe.', 'Quan sát A tổng và ΔWđ thay đổi và luôn bằng nhau khi xe chạy.', 'Kết luận: A tổng = ΔWđ (định lí động năng).'],
    'momentum-collision': ['Thay đổi vận tốc xe A bằng mũi tên trên xe.', 'Bấm Cho va chạm để thấy hai xe tiến đến và bật ra.', 'Tổng động lượng không đổi nếu hệ cô lập.'],
    'spring-oscillation': ['Kéo vật dọc lò xo để tạo biên độ.', 'Bấm Thả vật để xem dao động theo thời gian.', 'Tìm thời điểm gia tốc hướng về vị trí cân bằng.'],
    'projectile-motion': ['Xoay nòng phóng bằng đầu tay nắm phát sáng.', 'Bấm Phóng để theo dõi viên đạn và quỹ đạo.', 'Đổi góc phóng để kiểm chứng tầm xa (khi hai điểm cùng độ cao).'],
    'inclined-plane': ['Kéo đầu trên của máng để đổi góc.', 'Bấm Thả xe để xem xe bắt đầu trượt hay đứng yên.', 'So sánh với góc ngưỡng của ma sát.'],
    'wave-speed': ['Kéo cổng đo sang một vị trí mới trên dây.', 'Bấm Phát sóng để quan sát xung sóng đi qua cổng.', 'Đo quãng đường và thời gian để tính tốc độ.'],
    'wave-interference': ['Dịch nút điều khiển pha của nguồn 2.', 'Quan sát hai sóng và sóng tổng hợp.', 'Thử pha đối nhau để tìm giao thoa triệt tiêu.'],
    'thin-lens': ['Kéo vật sáng đến gần hoặc xa thấu kính.', 'Quan sát các tia cơ bản và vị trí ảnh.', 'Khi vật gần tiêu điểm, ảnh có thể ở rất xa.'],
    'lorentz-force': ['Kéo hướng vận tốc hạt so với từ trường.', 'Quan sát quỹ đạo xoắn hoặc tròn của hạt.', 'Kiểm tra thành phần vận tốc vuông góc với B.'],
    archimedes: ['Kéo vật xuống chất lỏng và theo dõi số chỉ lực kế.', 'Ghi 3 phép đo khi vật chìm một phần, rồi so sánh P − F với trọng lượng phần chất lỏng tràn ra.', 'Hạ sâu thêm khi vật đã chìm hoàn toàn: số chỉ còn đổi không?', 'Đổi chất lỏng hoặc chọn gỗ để xem khi nào vật nổi.'],
    'electromagnetic-induction': ['Kéo tay điều khiển máy phát lên/xuống để thay đổi tần số.', 'Quan sát từ trường quay và kim vôn kế.', 'Tăng số vòng dây và so sánh suất điện động.']
  })[id] || ['Tương tác trực tiếp với vật thể.', 'Quan sát và dự đoán thay đổi.', 'Ghi phép đo, so sánh kết quả.'];
}

/** Local readout at a placed probe, valid only for phenomena with position-dependent data. */
export function benchLocalObservation(id,setup,point,time=0) {
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(time)) return null;
  if (id === 'wave-speed' || id === 'wave-interference') {
    const x = Math.max(0,(point.x-128)/42);
    const phase=2*Math.PI*(x/waveLength(setup)-setup.frequency*time);
    const local=id==='wave-speed'
      ? 0.5*Math.sin(phase)
      : setup.amplitude*(Math.sin(phase)+Math.sin(phase+(setup.phaseDifference||0)*Math.PI/180));
    return Object.freeze({label:`Li độ tại x = ${x.toFixed(2)} m`,value:local,unit:'m'});
  }
  if (id === 'projectile-motion') {
    const theta = setup.angle*Math.PI/180;
    const view=projectileView(setup),ux=setup.v0*Math.cos(theta),range=view.model.range;
    if(ux<=0)return null;
    const x=clamp((point.x-view.x0)/view.scale,0,range);
    const timeAtX=x/ux;
    const height=Math.max(0,setup.height+setup.v0*Math.sin(theta)*timeAtX-.5*setup.g*timeAtX**2);
    return Object.freeze({label:`Độ cao tại x = ${x.toFixed(2)} m`,value:height,unit:'m'});
  }
  return null;
}

/**
 * Where to draw the charge. B points to the right in the side view; "face" is the same motion seen looking along B
 * (a circle). Offsets are screen pixels (y grows downward); the pixel radius is clamped for display only.
 */
export function lorentzView({ charge, mass, speed, magneticField, pitchAngle }, time) {
  const theta = pitchAngle * Math.PI / 180, along = speed * Math.cos(theta), across = speed * Math.sin(theta);
  const omega = Math.abs(charge * magneticField / mass), sense = Math.sign(charge) || 1;
  const radius = omega ? Math.min(80, Math.max(across ? 16 : 0, across / omega * 14)) : 0;
  const x = Math.min(360, Math.max(-250, along * 16 * time));
  const y = omega ? -radius * Math.sin(omega * time) : -Math.min(180, across * 16 * time);
  return { x, y, radius, face: { x: sense * radius * Math.cos(omega * time), y: -radius * Math.sin(omega * time) } };
}

/** Cart centres such that the two faces, not the two centres, meet when the point masses of the model collide. */
export function collisionCartCentres({ x1, x2 }, { origin = 260, scale = 25, width = 110 } = {}) {
  const b = Math.min(900, Math.max(60 + width, origin + x2 * scale + width / 2));
  return { a: Math.min(b - width, Math.max(60, origin + x1 * scale - width / 2)), b };
}
