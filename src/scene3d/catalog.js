/** What each experience opens with: its 3D scene (if it has one), what to try first and the quantities shown as sliders on the full stage.
 * An entry without `scene` keeps its precise drawing; the reason is recorded in docs/PHYSICSLAB_4_2_IMMERSIVE_LABORATORY.md.
 */
const track = () => import('./scenes/track.js'), optics = () => import('./scenes/optics.js'), swing = () => import('./scenes/oscillation.js');
const E = (scene, kits, first, knobs = [], more = {}) => ({ scene, kits, first, knobs, ...more });
const MECH = ['scene3d/mechanics.glb'], VESSEL = ['scene3d/vessels.glb'];

const newton = E(async () => (await track()).newton, MECH, 'Kéo mũi tên lực dài hơn, bấm Chạy và xem xe tăng tốc.', ['force', 'mass', 'friction']);
const friction = E(async () => (await track()).friction, MECH, 'Kéo nhẹ trước, rồi tăng lực dần đến khi khối gỗ bắt đầu trượt.', ['force', 'mass', 'staticCoefficient']);
const work = E(async () => (await track()).work, MECH, 'Kéo lá cờ đích ra xa, rồi cho xe chạy và so công với động năng.', ['force', 'distance', 'friction']);
const collision = E(async () => (await track()).collision, MECH, 'Đổi khối lượng xe thứ hai, rồi cho hai xe va chạm.', ['mass1', 'mass2', 'velocity1', 'restitution']);
const incline = E(async () => (await import('./scenes/incline.js')).incline, MECH, 'Kéo núm kẹp trên cung chia độ để nâng máng, rồi thả xe.', ['angle', 'mass', 'mu']);
const projectile = E(async () => (await import('./scenes/projectile.js')).projectile, MECH, 'Kéo đầu mũi tên để xoay nòng, rồi bấm phóng.', ['angle', 'v0', 'height']);
const spring = E(async () => (await swing()).spring, MECH, 'Kéo xe lệch khỏi vị trí cân bằng rồi thả.', ['amplitude', 'mass', 'stiffness']);
const pendulum = E(async () => (await swing()).pendulum, MECH, 'Kéo quả nặng sang một bên rồi thả.', ['angle', 'length', 'mass']);
const hooke = E(async () => (await swing()).hooke, MECH, 'Kéo quả cân xuống rồi thả; đọc độ dãn khi lò xo đứng yên.');
const rope = E(async () => (await import('./scenes/rope.js')).rope, VESSEL, 'Phát một xung và nhìn nó chạy tới đầu dây rồi dội lại.', ['amplitude', 'frequency']);
const speed = E(rope.scene, VESSEL, 'Phát sóng, đọc đồng hồ khi sóng tới đầu dò, rồi dời đầu dò và đo lại.', ['distance', 'speed', 'frequency']);
const ripple = E(async () => (await import('./scenes/ripple.js')).ripple, VESSEL, 'Cho nguồn S₂ lệch pha và xem các vân giao thoa dịch đi.', ['phaseDifference', 'wavelength', 'frequency'], { start: true });
const lens = E(async () => (await optics()).lens, ['scene3d/optics.glb'], 'Kéo màn để tìm ảnh rõ nét.', ['objectDistance', 'focalLength', 'objectHeight']);
const gas = E(async () => (await import('./scenes/gas.js')).gas, VESSEL, 'Đẩy pít-tông vào và nhìn kim áp kế.', ['amount', 'initialTemperature']);
const lorentz = E(async () => (await import('./scenes/electro.js')).lorentz, ['field/field-kit.glb'], 'Cho hạt bay, rồi tăng từ trường và xem vòng tròn nhỏ lại.', ['magneticField', 'speed', 'mass', 'pitchAngle'], { field: 'circle' });
const induction = E(async () => (await import('./scenes/electro.js')).induction, ['field/field-kit.glb', 'scene3d/electro.glb'], 'Quay nam châm nhanh hơn và xem kim điện kế lệch nhiều hơn.', ['frequency', 'turns', 'magneticField'], { field: 'magnet' });
const buoyancy = E(async () => (await import('./scenes/buoyancy.js')).buoyancy, [...VESSEL, ...MECH], 'Nhúng vật xuống sâu dần và nhìn lực kế.', ['depth', 'volume']);

export const SCENES = Object.freeze({
  'simulation/newton': newton, 'lab/newton-second-law': newton,
  'simulation/friction': friction, 'lab/friction': friction,
  'simulation/work-energy': work, 'lab/work-energy': work,
  'simulation/momentum-collision': collision, 'lab/momentum-collision': collision,
  'simulation/inclined-plane': incline, 'lab/inclined-plane': incline,
  'simulation/projectile-motion': projectile, 'lab/projectile-motion': projectile,
  'simulation/spring-oscillation': spring, 'lab/spring-oscillation': spring,
  'simulation/simple-pendulum': pendulum, 'lab/hooke-law': hooke,
  'simulation/wave-on-string': rope, 'lab/wave-speed': speed, 'lab/wave-interference': ripple,
  'simulation/lens': lens, 'lab/thin-lens': lens,
  'simulation/ideal-gas': gas, 'lab/gas-law': gas,
  'simulation/magnetic-field': { pick: p => p.mode === 'induction' ? induction : lorentz, first: lorentz.first },
  'lab/lorentz-force': lorentz, 'lab/electromagnetic-induction': induction, 'lab/archimedes': buoyancy,
  'simulation/electric-field': E(null, [], 'Kéo một điện tích và xem các đường sức đổi hình.', [], { field: 'dipole' }),
  'simulation/electric-circuits': E(null, [], 'Mở rồi đóng công tắc, xem đèn và số chỉ dòng điện.'),
  'lab/ohms-law': E(null, [], 'Mở rồi đóng công tắc, xem đèn và số chỉ dòng điện.')
});
