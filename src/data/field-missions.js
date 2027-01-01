// Learning missions of PhysicsLab Field: predict, do, observe, explain, check. Any order is allowed.
// `measure` names two runs the student records; the panel sets the prediction beside the ratio that was really read.
// `evidence` tells the student where to look; it never says whether the prediction was right.
const option = (text, feedback, correct) => ({ text, feedback, ...(correct ? { correct: true } : {}) });
const guess = (text, evidence, correct) => ({ text, evidence, ...(correct ? { correct: true } : {}) });

export const FIELD_MISSIONS = Object.freeze([
  {
    id: 'e-direction', title: 'Điện trường chỉ về đâu?', grade: 11, lesson: '11-field', preset: 'single',
    predict: { question: 'Đầu dò nằm bên phải một điện tích dương. Vectơ E tại đầu dò chỉ về phía nào?', options: [
      guess('Về phía điện tích', 'Nhìn đầu mũi tên E tại đầu dò: nó hướng lại gần hay ra xa quả cầu đỏ?'),
      guess('Ra xa điện tích', 'Kéo đầu dò sang trái, lên trên rồi xuống dưới. Mũi tên E có giữ cùng quy luật không?', true),
      guess('Vòng quanh điện tích', 'So mũi tên E với đường thẳng nối đầu dò và quả cầu: hai hướng trùng nhau hay vuông góc?')] },
    steps: ['Kéo đầu dò đi một vòng quanh điện tích và theo dõi vectơ E.', 'Kéo thanh q₁ sang giá trị âm rồi làm lại.', 'Đọc |E| khi đầu dò cách điện tích khoảng 5 cm và khoảng 10 cm.'],
    measure: { first: 'Đầu dò cách điện tích khoảng 5 cm.', second: 'Đầu dò cách điện tích khoảng 10 cm.', show: ['distance', 'E'] },
    observe: 'Khi đổi dấu điện tích, hướng của E thay đổi thế nào? Độ lớn |E| có đổi không?',
    explain: ['Điện trường của điện tích điểm nằm trên đường thẳng nối điểm đó với điện tích: hướng ra xa điện tích dương, hướng về điện tích âm.', 'Độ lớn E = k|q|/r². Khoảng cách tăng gấp đôi thì E giảm bốn lần.', 'Đường sức là nét vẽ để biết hướng của E, không phải sợi vật chất.'],
    check: { question: 'Tại điểm M cách điện tích điểm 4 cm, E = 900 V/m. Tại điểm cách điện tích đó 12 cm, E bằng bao nhiêu?', options: [
      option('300 V/m', 'Đó là kết quả nếu E tỉ lệ nghịch với r. Đo lại ở 5 cm và 10 cm: số đo giảm 2 lần hay 4 lần?'),
      option('100 V/m', 'Khoảng cách tăng 3 lần nên E giảm 9 lần: 900/9 = 100 V/m.', true),
      option('8100 V/m', 'Ra xa điện tích thì số đo của đầu dò tăng hay giảm?'),
      option('900 V/m', 'Kéo đầu dò ra xa: số đo |E| có giữ nguyên không?')] }
  },
  {
    id: 'superposition', title: 'Cộng hai điện trường', grade: 11, lesson: '11-field', preset: 'same-sign',
    predict: { question: 'Hai điện tích dương bằng nhau. Tại điểm chính giữa, điện trường tổng hợp thế nào?', options: [
      guess('Gấp đôi điện trường của một điện tích', 'Bật "Vectơ thành phần" và đưa đầu dò vào giữa: hai mũi tên nhỏ cùng chiều hay ngược chiều?'),
      guess('Bằng không', 'Đưa đầu dò vào chính giữa (x = 0, z = 0) rồi đọc |E|.', true),
      guess('Hướng về một trong hai điện tích', 'Dịch đầu dò sang trái và sang phải điểm giữa một chút. Hướng của E đổi ra sao?')] },
    steps: ['Bật "Vectơ thành phần" để thấy điện trường của từng điện tích.', 'Đưa đầu dò vào điểm chính giữa, rồi đưa lên trên theo đường trung trực.', 'Đổi một điện tích thành âm và đo lại tại điểm giữa.'],
    measure: { first: 'Hai điện tích cùng dấu, đầu dò ở chính giữa.', second: 'Đổi q₂ thành −5 nC, giữ nguyên đầu dò.', show: ['E', 'V'] },
    observe: 'Trên đường trung trực, vectơ tổng hướng theo phương nào? Khi hai điện tích trái dấu thì sao?',
    explain: ['Mỗi điện tích gây ra điện trường riêng, không phụ thuộc vào điện tích kia. Điện trường tổng hợp là tổng vectơ E = E₁ + E₂.', 'Ở chính giữa hai điện tích bằng nhau và cùng dấu, hai vectơ cùng độ lớn, ngược chiều nên triệt tiêu.', 'Nếu hai điện tích trái dấu, hai vectơ ở điểm giữa cùng chiều nên cộng lại thành gấp đôi.'],
    check: { question: 'Tại một điểm, E₁ = 300 V/m hướng sang phải, E₂ = 400 V/m hướng lên trên. Độ lớn điện trường tổng hợp là', options: [
      option('700 V/m', 'Chỉ cộng độ lớn khi hai vectơ cùng chiều. Bật vectơ thành phần và so độ dài vectơ tổng khi hai vectơ vuông góc.'),
      option('100 V/m', 'Chỉ trừ độ lớn khi hai vectơ ngược chiều. Ở đây hai vectơ vuông góc.'),
      option('350 V/m', 'Lấy trung bình không phải là cộng vectơ. Xem đường chéo của hình chữ nhật dựng từ hai vectơ.'),
      option('500 V/m', 'Hai vectơ vuông góc: E = √(300² + 400²) = 500 V/m.', true)] }
  },
  {
    id: 'electric-force', title: 'Điện trường và lực điện', grade: 11, lesson: '11-field', preset: 'dipole',
    predict: { question: 'Giữ nguyên vị trí đầu dò và đổi dấu điện tích thử q₀. Điều gì xảy ra?', options: [
      guess('Cả E và F đều đổi chiều', 'Bấm "Đổi dấu q₀" và nhìn riêng mũi tên E rồi riêng mũi tên F.'),
      guess('Chỉ E đổi chiều', 'Điện trường ở đây do hai quả cầu gây ra. Khi bấm "Đổi dấu q₀", hai quả cầu có đổi không?'),
      guess('Chỉ F đổi chiều', 'Bấm "Đổi dấu q₀" vài lần. Mũi tên nào đứng yên, mũi tên nào lật lại?', true)] },
    steps: ['Đặt đầu dò ở một chỗ mà cả hai vectơ E và F đều dễ nhìn.', 'Bấm "Đổi dấu q₀" và so sánh trước, sau.', 'Dịch đầu dò tới chỗ E lớn hơn và đọc lại F.'],
    measure: { first: 'Điện tích thử q₀ = +1 nC.', second: 'Bấm Đổi dấu q₀, giữ nguyên đầu dò.', show: ['E', 'F'] },
    observe: 'Vectơ nào phụ thuộc vào điện tích thử, vectơ nào không?',
    explain: ['Điện trường E do các điện tích nguồn tạo ra và tồn tại dù có điện tích thử hay không.', 'Lực điện chỉ xuất hiện khi có điện tích đặt vào: F = q₀E. Điện tích thử dương chịu lực cùng chiều E, điện tích thử âm chịu lực ngược chiều E.'],
    check: { question: 'Một electron đặt trong điện trường đều hướng từ trái sang phải. Lực điện tác dụng lên electron', options: [
      option('hướng sang trái', 'Electron mang điện âm nên F ngược chiều E.', true),
      option('hướng sang phải', 'Đó là lực lên điện tích dương. Chọn q₀ âm và nhìn lại mũi tên F.'),
      option('bằng không vì electron rất nhẹ', 'F = qE không chứa khối lượng. Khối lượng chỉ ảnh hưởng tới gia tốc.'),
      option('vuông góc với điện trường', 'Nhìn F và E tại đầu dò: hai vectơ luôn cùng phương. Lực vuông góc là đặc điểm của lực từ.')] }
  },
  {
    id: 'predict-path', title: 'Dự đoán đường bay', grade: 12, extension: true, lesson: '12-magnet', preset: 'circle',
    predict: { question: 'Proton bay sang phải, từ trường đều hướng về phía bạn. Quỹ đạo của hạt là', options: [
      guess('đường thẳng, nhưng hạt chậm dần', 'Phóng hạt và theo dõi kim đo động năng trong lúc hạt bay.'),
      guess('đường tròn, tốc độ không đổi', 'Phóng hạt, để bay đủ một vòng, rồi so bán kính đo được với công thức.', true),
      guess('đường parabol như vật bị ném ngang', 'Parabol cần lực có hướng không đổi. Nhìn vectơ F khi hạt bay: hướng của nó có đổi không?')] },
    steps: ['Bấm Phóng và để hạt bay ít nhất một vòng.', 'Tạm dừng ở vài vị trí, xem góc giữa vectơ v và vectơ F.', 'Chọn hạt H⁻ rồi phóng lại. Đường xám là lần bay trước.'],
    measure: { first: 'H⁺ đã bay hơn một vòng.', second: 'H⁻ cùng v₀ và B, bay hơn một vòng.', show: ['radius', 'speed', 'K'] },
    observe: 'Vectơ F luôn chỉ về đâu? Đổi dấu điện tích thì hạt cong về phía nào?',
    explain: ['Lực từ F = |q|vB sin α luôn vuông góc với vận tốc, nên chỉ đổi hướng chứ không đổi tốc độ.', 'Khi v vuông góc với B, lực có độ lớn không đổi và đóng vai trò lực hướng tâm: |q|vB = mv²/r, suy ra r = mv/(|q|B).', 'Điện tích trái dấu chịu lực ngược chiều nên cong về phía ngược lại.'],
    check: { question: 'Một hạt bay tròn trong từ trường đều. Trong một vòng, công của lực từ tác dụng lên hạt', options: [
      option('bằng 2πr·F', 'Công thức đó cần lực cùng hướng chuyển động. Tạm dừng và xem góc giữa F và v.'),
      option('bằng động năng của hạt', 'Xem đồ thị động năng theo thời gian: động năng có thay đổi không?'),
      option('bằng không', 'Lực từ luôn vuông góc với vận tốc nên không sinh công; động năng giữ nguyên.', true),
      option('có dấu phụ thuộc vào dấu của q', 'Phóng cả H⁺ và H⁻ rồi so kim đo động năng của hai lần bay.')] }
  },
  {
    id: 'mass', title: 'Hạt nặng hơn bay thế nào?', grade: 12, extension: true, lesson: '12-magnet', preset: 'circle',
    predict: { question: 'Thay H⁺ bằng D⁺: cùng điện tích, khối lượng gấp đôi, cùng tốc độ. Bán kính quỹ đạo sẽ', options: [
      guess('lớn gấp đôi', 'So đường bay mới với đường xám của H⁺, hoặc đọc bán kính đo được ở hai lần.', true),
      guess('nhỏ đi một nửa', 'Hạt nặng hơn khó đổi hướng hơn hay dễ hơn? Kiểm tra bằng đường xám của lần bay trước.'),
      guess('không đổi', 'Để hạt bay hết một vòng rồi đọc dòng "Bán kính đo được".')] },
    steps: ['Phóng H⁺ đủ một vòng rồi ghi lần A.', 'Chọn D⁺, phóng với cùng tốc độ và cùng B.', 'Chọn He²⁺ (khối lượng gấp bốn, điện tích gấp đôi) và dự đoán trước khi phóng.'],
    measure: { first: 'H⁺ đã bay hơn một vòng.', second: 'D⁺ cùng v₀ và B, bay hơn một vòng.', show: ['radius', 'period'] },
    observe: 'Bán kính và chu kì thay đổi bao nhiêu lần? Vì sao D⁺ và He²⁺ bay gần như trùng nhau?',
    explain: ['Với cùng lực từ, hạt có khối lượng lớn hơn có gia tốc nhỏ hơn nên cong ít hơn: r = mv/(|q|B).', 'Chu kì T = 2πm/(|q|B) cũng tăng gấp đôi khi m tăng gấp đôi.', 'D⁺ và He²⁺ có tỉ số m/|q| gần bằng nhau nên quỹ đạo gần như trùng nhau. Máy quang phổ khối dựa vào điều này để tách các hạt theo m/|q|.'],
    check: { question: 'Hai ion cùng tốc độ bay vào cùng một từ trường. Ion 1 có m và +e, ion 2 có 4m và +2e. Tỉ số r₂/r₁ là', options: [
      option('4', 'Điện tích cũng tăng gấp đôi. So đường bay của H⁺ và He²⁺.'),
      option('1/2', 'Hạt He²⁺ bay rộng hơn hay hẹp hơn H⁺ khi bạn thử?'),
      option('8', 'Điện tích lớn hơn làm lực lớn hơn nên bán kính nhỏ đi. q nằm ở mẫu số.'),
      option('2', 'r tỉ lệ với m/|q| nên r₂/r₁ = 4/2 = 2.', true)] }
  },
  {
    id: 'speed', title: 'Bay nhanh hơn có quay nhanh hơn?', grade: 12, extension: true, lesson: '12-magnet', preset: 'circle',
    predict: { question: 'Tăng tốc độ của H⁺ từ 1,5·10⁵ lên 3·10⁵ m/s. Thời gian bay hết một vòng sẽ', options: [
      guess('giảm một nửa', 'Đọc chu kì đo được ở hai lần bay. Nhớ rằng đường tròn cũng đổi kích thước.'),
      guess('tăng gấp đôi', 'Đọc chu kì đo được ở hai lần bay rồi lập tỉ số.'),
      guess('không đổi', 'Đo chu kì ở hai tốc độ thật khác nhau. Hai số có trùng nhau không?', true)] },
    steps: ['Đặt v₀ = 1,5·10⁵ m/s, phóng đủ một vòng và đọc bán kính, chu kì.', 'Bấm "Giữ để so sánh", đặt v₀ = 3·10⁵ m/s rồi phóng lại.', 'Tăng B và xem chu kì đổi thế nào.'],
    measure: { first: 'v₀ = 1,5·10⁵ m/s, bay hơn một vòng.', second: 'v₀ = 3·10⁵ m/s, bay hơn một vòng.', show: ['radius', 'period'] },
    observe: 'Đại lượng nào đổi theo tốc độ, đại lượng nào giữ nguyên?',
    explain: ['Bán kính r = mv/(|q|B) tỉ lệ với tốc độ, nên chu vi quỹ đạo cũng tỉ lệ với tốc độ.', 'Quãng đường dài gấp đôi được bay với tốc độ gấp đôi, nên T = 2πr/v = 2πm/(|q|B) không phụ thuộc tốc độ.', 'Máy gia tốc cyclotron dùng tính chất này: điện trường đổi chiều với tần số cố định dù hạt ngày càng nhanh.'],
    check: { question: 'Muốn hạt bay hết một vòng trong thời gian ngắn hơn, ta cần', options: [
      option('tăng tốc độ của hạt', 'Bạn đã đo chu kì ở hai tốc độ. Hai giá trị có khác nhau không?'),
      option('tăng cảm ứng từ B', 'T = 2πm/(|q|B): B lớn hơn thì chu kì nhỏ hơn.', true),
      option('dùng hạt có khối lượng lớn hơn', 'So chu kì của H⁺ và D⁺: hạt nào bay hết một vòng lâu hơn?'),
      option('giảm tốc độ của hạt', 'Tốc độ nhỏ làm vòng tròn nhỏ lại. Chu kì đo được có đổi không?')] }
  },
  {
    id: 'e-vs-b', title: 'Điện trường hay từ trường?', grade: 12, extension: true, lesson: '12-magnet', preset: 'selector',
    predict: { question: 'Hạt bay thẳng qua vùng có cả điện trường và từ trường. Giảm tốc độ của hạt thì hạt lệch theo', options: [
      guess('lực điện', 'Nhìn hai vectơ Fđ và Ft tại hạt khi tốc độ nhỏ: vectơ nào dài hơn?', true),
      guess('lực từ', 'Lực từ phụ thuộc vào tốc độ thế nào? Kéo thanh tốc độ và so độ dài Ft.'),
      guess('không bên nào, vẫn bay thẳng', 'Phóng với v₀ = 2·10⁵ m/s. Hạt còn đi dọc trục buồng hay lệch về một bản?')] },
    steps: ['Phóng hạt ở 3·10⁵ m/s và xem hai lực Fđ, Ft.', 'Giảm còn 2·10⁵ m/s rồi phóng lại. Sau đó thử 4·10⁵ m/s.', 'Chọn H⁻ và phóng ở 3·10⁵ m/s. Hạt có còn bay thẳng không?'],
    measure: { first: 'v₀ = 3·10⁵ m/s, ghi khi hạt dừng ở thành buồng.', second: 'v₀ = 2·10⁵ m/s, ghi khi hạt dừng.', show: ['speed', 'K'] },
    observe: 'Khi tốc độ đổi, lực nào đổi độ lớn? Khi đổi dấu điện tích, hai lực có còn cân bằng không?',
    explain: ['Lực điện Fđ = |q|E không phụ thuộc tốc độ và tác dụng cả lên hạt đứng yên. Lực từ Ft = |q|vB chỉ có khi hạt chuyển động và tăng theo tốc độ.', 'Hai lực ngược chiều và cân bằng khi |q|E = |q|vB, tức là v = E/B.', 'Điện tích bị giản ước nên mọi hạt có v = E/B đều bay thẳng. Đây là bộ chọn vận tốc.'],
    check: { question: 'Một hạt mang điện đang đứng yên. Trường nào làm nó bắt đầu chuyển động?', options: [
      option('Từ trường đều', 'Hạt đứng yên có v = 0 nên |q|vB = 0. Thử E = 0 và v₀ = 0 rồi bấm Phóng.'),
      option('Cả hai trường như nhau', 'Thử riêng từng trường với hạt đứng yên: đặt E = 0, rồi đặt B = 0.'),
      option('Điện trường', 'Lực điện F = qE không cần hạt chuyển động.', true),
      option('Không trường nào', 'Mở hiện tượng "Thả hạt trong điện trường" và bấm Phóng.')] }
  },
  {
    id: 'electric-work', title: 'Công của lực điện', grade: 11, lesson: '11-potential', preset: 'rest',
    predict: { question: 'Proton được thả từ gần bản dương và chạy tới bản âm. Tăng E gấp đôi thì động năng khi chạm bản sẽ', options: [
      guess('không đổi, vì quãng đường như cũ', 'Để hạt chạm bản ở hai giá trị E rồi so động năng cuối.'),
      guess('tăng gấp đôi', 'Đọc dòng "Công của lực điện" và động năng khi hạt chạm bản ở hai lần thả.', true),
      guess('tăng gấp bốn', 'Lập tỉ số hai động năng cuối, không phải tỉ số hai tốc độ.')] },
    steps: ['Thả hạt với E = 2 kV/m và chờ hạt chạm bản. Ghi động năng cuối.', 'Đặt E = 4 kV/m và làm lại.', 'So công của lực điện với độ tăng động năng ở mỗi lần.'],
    measure: { first: 'E = 2 kV/m, ghi khi hạt đã chạm bản.', second: 'E = 4 kV/m, ghi khi hạt đã chạm bản.', show: ['speed', 'K'] },
    observe: 'Công của lực điện và độ tăng động năng liên hệ với nhau thế nào?',
    explain: ['Trong điện trường đều, công của lực điện là A = qEd, với d là độ dài hình chiếu của đường đi theo phương điện trường.', 'Chỉ có lực điện tác dụng nên A = ΔWđ. E gấp đôi, d không đổi thì động năng cuối gấp đôi, còn tốc độ tăng √2 lần.', 'Viết theo hiệu điện thế: A = qU.'],
    check: { question: 'Proton được tăng tốc từ trạng thái nghỉ qua hiệu điện thế 200 V. Động năng cuối của proton là', options: [
      option('200 J', 'Nhân hiệu điện thế với điện tích của proton, không phải với 1 C.'),
      option('100 eV', 'Toàn bộ công của lực điện thành động năng. Xem hai dòng A và ΔWđ trên bảng số đo.'),
      option('400 eV', 'Proton có điện tích +e. Hạt nào trong phòng thí nghiệm có điện tích +2e?'),
      option('200 eV', 'A = qU = e·200 V = 200 eV, bằng 3,2·10⁻¹⁷ J.', true)] }
  },
  {
    id: 'model-limits', title: 'Khi công thức không còn đúng', grade: 12, extension: true, lesson: '12-magnet', preset: 'real-coils',
    predict: { question: 'Từ trường thật của hai cuộn dây yếu dần khi ra xa tâm. Hạt bay vòng rộng sẽ có quỹ đạo', options: [
      guess('vẫn là một đường tròn khép kín', 'Để hạt bay bốn hoặc năm vòng và nhìn điểm bắt đầu của từng vòng.'),
      guess('không khép kín, vòng sau lệch so với vòng trước', 'Để hạt bay bốn hoặc năm vòng. Các vòng có chồng khít lên nhau không?', true),
      guess('xoắn vào tâm vì hạt mất dần năng lượng', 'Theo dõi kim đo động năng trong lúc hạt bay.')] },
    steps: ['Phóng hạt và để bay ít nhất bốn vòng.', 'Tắt "Trường thật của cuộn dây" để dùng trường đều rồi phóng lại.', 'Bật lại trường thật, giảm tốc độ còn 1·10⁵ m/s và đưa bộ phóng về gần tâm.'],
    measure: { first: 'Trường thật, hạt đã bay hơn một vòng.', second: 'Tắt Trường thật, bay hơn một vòng.', show: ['radius', 'period'] },
    observe: 'Với vòng bay nhỏ ở gần tâm, sự khác nhau giữa trường thật và trường đều còn rõ không?',
    explain: ['Công thức r = mv/(|q|B) cần từ trường đều. Ra xa tâm, B nhỏ hơn nên đoạn quỹ đạo ở đó cong ít hơn và đường bay không khép kín.', 'Động năng vẫn không đổi, vì lực từ luôn vuông góc với vận tốc dù từ trường có đều hay không.', 'Gần tâm hai cuộn dây, từ trường gần như đều nên công thức dùng được. Mô hình nào cũng có phạm vi áp dụng.'],
    check: { question: 'Muốn đo e/m bằng cặp cuộn dây này với sai số nhỏ, nên làm thế nào?', options: [
      option('Cho hạt bay vòng nhỏ gần tâm hai cuộn dây', 'Gần tâm, từ trường gần như đều nên r = mv/(|q|B) cho kết quả tốt.', true),
      option('Cho hạt bay vòng thật rộng để dễ đo bán kính', 'Vòng rộng đi qua vùng B yếu hơn. Xem lại hình các vòng lệch nhau.'),
      option('Tăng tốc độ hạt đến mức lớn nhất', 'Tốc độ lớn làm vòng bay rộng ra. Ở vùng rộng đó từ trường có còn đều không?'),
      option('Đặt hạt sát một trong hai cuộn dây', 'Sát cuộn dây, từ trường thay đổi rất nhanh theo vị trí.')] }
  }
]);
