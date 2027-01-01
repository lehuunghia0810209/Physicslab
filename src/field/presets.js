// Phenomena that open with one press. Values are SI; angles in degrees (azimuth from x towards y, elevation from the xy plane).
const nC = 1e-9;
const charge = (q, ...p) => ({ q: q * nC, p });
const electric = (title, prompt, question, charges, probe, slice = {}) => ({ chamber: 'electric', title, prompt, question, charges, probe, slice: { plane: 'xz', offset: 0, ...slice } });
const magnetic = (title, prompt, question, source, probe, slice = {}) => ({ chamber: 'magnetic', title, prompt, question, source, probe, slice: { plane: 'xz', offset: 0, ...slice } });
const TOWARDS = { baz: -90, bel: 0 };                // B points at the viewer
const particle = (title, prompt, question, beam, more = {}) => ({
  chamber: 'particle', title, prompt, question,
  beam: { species: 'proton', speed: 2e5, az: 0, el: 0, r0: [0, 0, 0.035], E: 0, eaz: 0, eel: 90, B: 0.055, ...TOWARDS, real: false, ...beam }, ...more
});

export const PRESETS = {
  single: electric('Một điện tích', 'Kéo đầu dò lại gần rồi ra xa điện tích. Vectơ E đổi độ dài và hướng thế nào?', 'Nếu đổi dấu điện tích, vectơ E tại đầu dò thay đổi ra sao?',
    [charge(5, 0, 0, 0)], [0.09, 0, 0.04]),
  dipole: electric('Hai điện tích trái dấu', 'Kéo một điện tích. Đường sức đi ra từ đâu và kết thúc ở đâu?', 'Tại trung điểm, hai điện trường thành phần cùng chiều hay ngược chiều?',
    [charge(5, -0.08, 0, 0), charge(-5, 0.08, 0, 0)], [0, 0, 0.07]),
  'same-sign': electric('Hai điện tích cùng dấu', 'Đưa đầu dò vào chính giữa hai điện tích. Số đo |E| bằng bao nhiêu?', 'Còn điểm nào khác có E = 0 không, nếu một điện tích lớn gấp bốn?',
    [charge(5, -0.08, 0, 0), charge(5, 0.08, 0, 0)], [0.02, 0, 0.06]),
  'three-charges': electric('Ba điện tích', 'Đổi dấu từng điện tích và xem vectơ tổng tại đầu dò đổi theo.', 'Vectơ tổng có bằng tổng ba vectơ thành phần không?',
    [charge(5, -0.09, 0, -0.05), charge(5, 0.09, 0, -0.05), charge(-5, 0, 0, 0.08)], [0, 0, 0]),

  magnet: magnetic('Nam châm thẳng', 'Kéo đầu dò vòng quanh nam châm, từ cực bắc sang cực nam.', 'Ở bên cạnh thân nam châm, vectơ B chỉ về phía cực nào?',
    { type: 'magnet', Br: 1.2, size: [0.12, 0.03, 0.03] }, [0.1, 0, 0.05]),
  wire: magnetic('Dây dẫn thẳng', 'Đổi chiều dòng điện. Nắm tay phải: ngón cái theo I, bốn ngón khum theo B.', 'Ra xa gấp đôi thì B còn bao nhiêu phần?',
    { type: 'wire', I: 10 }, [0.07, 0, 0], { plane: 'xy' }),
  loop: magnetic('Vòng dây', 'So sánh B ở tâm vòng dây với B ở cạnh vòng dây.', 'Mặt nào của vòng dây đóng vai trò cực bắc?',
    { type: 'loop', I: 5, N: 50, R: 0.06 }, [0, 0, 0.03]),
  solenoid: magnetic('Ống dây', 'Đưa đầu dò dọc theo lòng ống dây. Chỗ nào B gần như không đổi?', 'Vì sao trong lòng ống dây các đường sức gần như song song và cách đều?',
    { type: 'solenoid', I: 2, N: 20, R: 0.035, L: 0.14 }, [0, 0, 0.02]),

  rest: particle('Thả hạt trong điện trường', 'Hạt đứng yên vẫn bị điện trường kéo đi. Thả hạt và nhìn động năng tăng.', 'Công của lực điện biến thành gì?',
    { speed: 0, r0: [0, 0, -0.075], E: 2000, B: 0 }, { view: 'front' }),
  parabola: particle('Bay ngang qua điện trường đều', 'Phóng hạt vuông góc với đường sức. Quỹ đạo giống chuyển động nào ở lớp 10?', 'Nếu tăng hiệu điện thế giữa hai bản, độ lệch thay đổi thế nào?',
    { speed: 4e5, r0: [-0.11, 0, 0], E: 3000, B: 0 }, { view: 'front' }),
  circle: particle('Hạt trong từ trường', 'Dự đoán đường đi của hạt rồi bấm Phóng. Vectơ lực luôn vuông góc với vận tốc.', 'Vì sao tốc độ không đổi dù luôn có lực tác dụng?', {}),
  'two-signs': particle('Hai dấu điện tích', 'Đường xám là hạt H⁺ vừa bay. Phóng hạt H⁻ với cùng vận tốc.', 'Hai đường tròn khác nhau ở điểm nào, giống nhau ở điểm nào?',
    { species: 'hydride', r0: [0, 0, 0] }, { compare: { species: 'proton' } }),
  helix: particle('Quỹ đạo xoắn ốc', 'Đổi góc giữa v₀ và B. Khi nào quỹ đạo là đường thẳng, khi nào là đường tròn?', 'Thành phần vận tốc nào quyết định bán kính, thành phần nào quyết định bước xoắn?',
    { speed: 3e5, az: 70, r0: [-0.1, 0, 0.029], B: 0.1, baz: 0 }),
  selector: particle('Cân bằng lực điện và lực từ', 'Hạt bay thẳng dù có hai lực. Đổi tốc độ và xem hạt lệch về phía nào.', 'Tốc độ nào để hạt bay thẳng?',
    { speed: 3e5, r0: [-0.11, 0, 0], E: 15000, B: 0.05 }),
  neutral: particle('Hạt không mang điện', 'Nơtron bay qua cả điện trường và từ trường.', 'Vì sao đường đi không cong?',
    { species: 'neutron', speed: 2e5, r0: [-0.11, 0, 0], E: 3000, B: 0.05 }),
  'electron-beam': particle('Chùm electron giữa hai cuộn dây', 'Bộ dụng cụ đo e/m: electron tăng tốc qua khoảng 250 V, từ trường cỡ 1 mT.', 'Từ r, v và B, tính tỉ số e/m như thế nào?',
    { species: 'electron', speed: 9.4e6, r0: [0, 0, -0.05], B: 0.001 }),
  'real-coils': particle('Trường thật của cặp cuộn dây', 'Ra xa tâm, từ trường yếu dần. Quỹ đạo còn khép kín không?', 'Công thức r = mv/|q|B áp dụng được trong điều kiện nào?',
    { speed: 4e5, r0: [0, 0, 0.11], B: 0.05, real: true })
};
export const CHAMBERS = { electric: 'Điện trường', magnetic: 'Từ trường', particle: 'Hạt tích điện' };
/** Names short enough for the row under the stage. */
export const SHORT = {
  single: 'Một điện tích', dipole: 'Hai điện tích trái dấu', 'same-sign': 'Hai điện tích cùng dấu', 'three-charges': 'Ba điện tích', magnet: 'Nam châm thẳng', wire: 'Dây dẫn thẳng', loop: 'Vòng dây', solenoid: 'Ống dây',
  rest: 'Thả từ nghỉ', parabola: 'Bay ngang', circle: 'Quỹ đạo tròn', 'two-signs': 'Hai dấu', helix: 'Xoắn ốc', selector: 'Cân bằng hai lực', neutral: 'Nơtron', 'electron-beam': 'Chùm electron', 'real-coils': 'Cuộn dây thật'
};
export const presetsOf = chamber => Object.entries(PRESETS).filter(([, p]) => p.chamber === chamber);
