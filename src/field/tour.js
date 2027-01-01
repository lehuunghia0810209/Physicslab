// A nine-step class demonstration that runs the same way every time. Each step sets its own state, so any step can be opened first.
export const TOUR = Object.freeze([
  { preset: 'dipole', text: 'Điện trường quanh hai điện tích trái dấu. Đường sức đi ra từ điện tích nào, kết thúc ở đâu?' },
  { preset: 'dipole', text: 'Kéo quả cầu đỏ lại gần quả cầu xanh. Đường sức được tính lại ngay tại vị trí mới.' },
  { preset: 'dipole', layers: { slice: true }, text: 'Kéo đầu dò trên mặt đo. Đọc E và V: nơi nào V = 0 mà E vẫn khác 0?' },
  { preset: 'magnet', text: 'Sang từ trường. Kim nam châm nằm dọc theo đường sức ở mọi điểm.' },
  { preset: 'circle', run: true, text: 'Phóng hạt H⁺ vuông góc với B. Lực từ luôn vuông góc với vận tốc.' },
  { preset: 'circle', run: true, seconds: 1.3e-6, text: 'Hạt đi trọn một vòng. So bán kính đo được với kết quả của r = mv/(|q|B).' },
  { preset: 'two-signs', text: 'Đổi dấu điện tích, giữ nguyên v₀ và B. Cả lớp dự đoán: hạt H⁻ bay về phía nào?' },
  { preset: 'two-signs', run: true, mode: 'investigate', text: 'Phóng H⁻ và so với đường xám. Trên đồ thị, tốc độ có thay đổi không?' },
  { preset: 'circle', mission: 'predict-path', mode: 'discover', text: 'Học sinh tự làm: dự đoán, phóng hạt, rồi trả lời câu kiểm tra.' }
]);
/** Put the laboratory in the state a step needs. */
export function setStep(lab, index) {
  const step = TOUR[index];
  lab.open(step.preset); lab.change('layers', { slice: false, ...step.layers });
  if (step.seconds) lab.flight.advance(step.seconds);
  if (step.run) lab.launch();
  return step;
}
