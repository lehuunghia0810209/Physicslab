// The nine-step demonstration. Each step sets its own state, so it runs the same way every time and any step can be opened first.
import { snapshot } from './compare.js';

export const TOUR = Object.freeze([
  { preset: 'dipole', view: 'home', title: 'Điện trường', goal: 'Đường sức cho biết hướng của E trong không gian.' },
  { preset: 'dipole', view: 'front', title: 'Kéo nguồn điện trường', goal: 'Trường phụ thuộc vào vị trí của các điện tích.' },
  { preset: 'dipole', view: 'slice', layers: { slice: true }, title: 'Đo E và V', goal: 'Ở mặt phẳng giữa, V = 0 nhưng E khác 0.' },
  { preset: 'magnet', view: 'home', title: 'Từ trường nam châm', goal: 'Kim nam châm nằm dọc theo đường sức từ.' },
  { preset: 'circle', view: 'home', run: true, title: 'Lực từ lên hạt', goal: 'Lực luôn vuông góc với vận tốc nên tốc độ không đổi.' },
  { preset: 'circle', view: 'field', run: true, seconds: 1.3e-6, layers: { measure: true }, title: 'Đo quỹ đạo', goal: 'Bán kính đo được trùng với r = mv/(|q|B).' },
  { preset: 'two-signs', view: 'field', title: 'Đổi dấu điện tích', goal: 'Dự đoán trước: H⁻ cong về phía nào?' },
  { preset: 'two-signs', view: 'field', first: { species: 'proton' }, run: true, title: 'So sánh A và B', goal: 'Đổi một thông số, giữ các thông số khác, so số đo.' },
  { preset: 'circle', view: 'field', first: {}, layers: { measure: true }, title: 'Mời thử một giá trị khác', goal: 'Chọn B mới, đoán bán kính, rồi phóng để kiểm tra.' }
]);
/** Put the laboratory in the state a step needs. `first` is a run that is really flown for a little over one turn and held as run A. */
export function setStep(lab, index) {
  const step = TOUR[index];
  lab.open(step.preset, step.view); lab.change('layers', { lines: true, arrows: false, vectors: true, slice: false, parts: false, track: true, forces: true, measure: false, ...step.layers });
  if (step.first) {
    const own = { ...lab.state.beam }; lab.change('beam', step.first); lab.flight.advance(lab.readings().prediction.period * 1.05);
    lab.mark(snapshot(lab)); lab.change('beam', own);
  }
  if (step.seconds) lab.flight.advance(step.seconds);
  if (step.run) lab.launch();
  return step;
}
