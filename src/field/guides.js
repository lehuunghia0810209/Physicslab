// First steps in Discover: one prediction, one action, one thing to look at, one reason. `cue` names the handle to touch first.
// `done` tells when the action has really been carried out, so the observation never appears before it.
import { rangeOf } from './state.js';
import { length } from '../core/field/particle.js';

const moved = (p, from, far = 0.015) => Math.hypot(...p.map((x, i) => x - from[i])) >= far;
const probed = key => (lab, start) => moved(lab.state.probes[key], start.probes[key]);
const flown = lab => lab.flight.samples.length > 1 && (!!lab.flight.ended || lab.flight.state.t >= rangeOf(lab.state.beam).slow * 1.2);
const guide = (cue, ask, options, answer, act, see, why, done) => ({ cue, ask, options, answer, act, see, why, done });

export const GUIDES = Object.freeze({
  single: guide('probe', 'Đưa đầu dò ra xa gấp đôi thì E còn bao nhiêu?', ['Một nửa', 'Một phần tư'], 1, 'Kéo đầu dò ra xa điện tích.',
    'Mũi tên E ngắn lại, số đo giảm nhanh.', 'E = k|q|/r²: khoảng cách gấp đôi thì E giảm bốn lần.', probed('electric')),
  dipole: guide('charge', 'Đường sức đi ra từ quả cầu nào?', ['Quả đỏ, dương', 'Quả xanh, âm'], 0, 'Kéo quả cầu đỏ sang chỗ khác.',
    'Đường sức được tính lại. Mũi tên vẫn đi từ quả đỏ sang quả xanh.', 'Đường sức bắt đầu ở điện tích dương và kết thúc ở điện tích âm. Nó cho biết hướng của E, không phải sợi vật chất.', (lab, start) => lab.state.charges.some((c, i) => start.charges[i] && moved(c.p, start.charges[i].p))),
  'same-sign': guide('probe', 'Hai điện tích bằng nhau. Ở chính giữa, E bằng bao nhiêu?', ['Bằng 0', 'Gấp đôi'], 0, 'Kéo đầu dò vào chính giữa hai quả cầu.',
    'Càng gần điểm giữa, số đo E càng tiến về 0.', 'Hai điện trường ở đó bằng nhau và ngược chiều nên triệt tiêu.', lab => length(lab.state.probes.electric) < 0.02),
  'three-charges': guide(null, 'Đổi q₃ sang dương thì E tại đầu dò tăng hay giảm?', ['Tăng', 'Giảm'], 1, 'Kéo thanh q₃ từ −5 lên +5 nC.',
    'E giảm từ 11,1 xuống còn khoảng 2,9 kV/m và đổi chiều.', 'Điện trường cộng theo quy tắc vectơ. Khi q₃ dương, phần của nó ngược chiều với phần của hai điện tích dưới.', lab => lab.state.charges[2]?.q > 4e-9),

  magnet: guide('probe', 'Ở ngoài nam châm, B hướng từ cực nào sang cực nào?', ['Từ N sang S', 'Từ S sang N'], 0, 'Kéo đầu dò từ cực N vòng sang cực S.',
    'Gần cực N, mũi tên B chỉ ra xa. Gần cực S, nó chỉ vào.', 'Ở ngoài nam châm, đường sức từ đi ra từ cực bắc và đi vào cực nam.', (lab, start) => moved(lab.state.probes.magnetic, start.probes.magnetic, 0.05)),
  wire: guide(null, 'Đổi chiều dòng điện thì vectơ B thế nào?', ['Đổi chiều', 'Giữ nguyên'], 0, 'Bấm "Đổi chiều dòng điện".',
    'Các kim nam châm quay nửa vòng, còn số đo B không đổi.', 'Nắm tay phải: ngón cái theo I, bốn ngón khum theo B. Độ lớn B = μ₀I/(2πr) không phụ thuộc chiều dòng điện.', (lab, start) => lab.state.source.I * start.source.I < 0),
  loop: guide(null, 'Tăng số vòng N gấp đôi thì B tại đầu dò thế nào?', ['Gấp đôi', 'Không đổi'], 0, 'Kéo thanh N từ 50 lên 100 vòng.',
    'Số đo B gấp đôi, hình dạng đường sức giữ nguyên.', 'Mỗi vòng góp một từ trường như nhau tại đầu dò nên B tỉ lệ thuận với N.', (lab, start) => lab.state.source.N >= start.source.N * 1.8),
  solenoid: guide('probe', 'Trong lòng ống dây, B ở giữa hay ở miệng ống lớn hơn?', ['Ở giữa', 'Ở miệng ống'], 0, 'Kéo đầu dò dọc theo lòng ống dây tới miệng ống.',
    'B gần như không đổi ở giữa và còn khoảng một nửa ở miệng ống.', 'Ở giữa có vòng dây ở cả hai phía cùng góp từ trường. Ở miệng ống chỉ còn một phía.', lab => Math.abs(lab.state.probes.magnetic[2]) > 0.06),

  rest: guide(null, 'Thả hạt H⁺ đứng yên. Nó đi về phía bản nào?', ['Bản âm', 'Bản dương'], 0, 'Bấm Phóng để thả hạt.',
    'Hạt đi nhanh dần về bản âm, động năng tăng.', 'q dương nên lực F = qE cùng chiều E. Công của lực điện chuyển thành động năng.', flown),
  parabola: guide(null, 'Hạt bay ngang vào giữa hai bản. Quỹ đạo là đường gì?', ['Parabol', 'Một phần đường tròn'], 0, 'Bấm Phóng.',
    'Hạt lệch về bản âm, càng đi xa càng lệch nhanh.', 'Theo phương ngang không có lực; theo phương đứng lực không đổi. Chuyển động giống vật ném ngang.', flown),
  circle: guide(null, 'Lực từ luôn vuông góc với vận tốc. Hạt bay theo đường nào?', ['Đường tròn', 'Đường thẳng'], 0, 'Bấm Phóng.',
    'Hạt quay tròn, tốc độ và động năng không đổi.', 'Lực vuông góc với vận tốc chỉ đổi hướng bay và không sinh công: r = mv/(|q|B).', flown),
  'two-signs': guide(null, 'Hạt H⁻ bay vào với cùng v₀ và B. Nó cong về phía nào?', ['Ngược với H⁺', 'Giống H⁺'], 0, 'Bấm Phóng rồi so với đường xám của H⁺.',
    'Hai đường tròn cong về hai phía, to gần bằng nhau.', 'Đổi dấu q thì lực từ đổi chiều. Khối lượng H⁺ và H⁻ gần bằng nhau nên bán kính gần bằng nhau.', flown),
  helix: guide(null, 'v₀ không vuông góc với B. Quỹ đạo là đường gì?', ['Xoắn ốc', 'Đường tròn'], 0, 'Bấm Phóng.',
    'Hạt vừa quay vừa tiến đều dọc theo B.', 'Phần vận tốc vuông góc với B làm hạt quay. Phần song song với B không chịu lực nên giữ nguyên.', flown),
  selector: guide(null, 'Tăng v₀ thì hạt lệch theo lực nào?', ['Lực từ', 'Lực điện'], 0, 'Kéo v₀ lên 5·10⁵ m/s rồi bấm Phóng.',
    'Ft dài hơn Fđ nên hạt lệch theo lực từ.', 'Lực từ |q|vB tăng theo v, lực điện |q|E thì không. Hai lực cân bằng khi v = E/B = 3·10⁵ m/s.', (lab, start) => lab.state.beam.speed > start.beam.speed && flown(lab)),
  neutral: guide(null, 'Nơtron bay qua điện trường và từ trường. Nó có lệch không?', ['Không lệch', 'Có lệch'], 0, 'Bấm Phóng.',
    'Nơtron bay thẳng và không có mũi tên lực nào.', 'Nơtron có q = 0 nên lực điện và lực từ đều bằng 0.', flown),
  'electron-beam': guide(null, 'Tăng B thì đường tròn của electron to ra hay nhỏ lại?', ['Nhỏ lại', 'To ra'], 0, 'Kéo B lên 1,5 mT rồi bấm Phóng.',
    'Đường tròn nhỏ lại, động năng vẫn khoảng 251 eV.', 'r = mv/(|q|B) nên B tăng thì r giảm. Đo r, v và B thì tính được e/m = v/(rB).', (lab, start) => lab.state.beam.B > start.beam.B && flown(lab)),
  'real-coils': guide(null, 'Ở xa tâm, từ trường yếu hơn. Quỹ đạo có khép kín không?', ['Không khép kín', 'Khép kín'], 0, 'Bấm Phóng và chờ vài vòng.',
    'Sau mỗi vòng, đường bay lệch khỏi vòng trước.', 'Nơi B yếu, hạt cong ít hơn. Công thức r = mv/(|q|B) chỉ đúng khi B đều.', flown)
});
