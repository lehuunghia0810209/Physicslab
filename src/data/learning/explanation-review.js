// Fuller explanations for number and short-answer questions: data, principle, substitution with units, conclusion.
// Prompts, answers and tolerances do not change here, so versions and saved scores stay valid.
const EXPLANATIONS={
 // Numeric, grade 10
 '10-intro-q3':'Giá trị trung bình: x̄ = (2 + 4 + 6)/3 = 4 s. Giá trị này không cho biết các lần đo lệch nhau nhiều hay ít, nên khi báo cáo cần ghi thêm độ không đảm bảo.',
 '10-speed-q3':'Tốc độ trung bình = quãng đường / thời gian: v = 120/20 = 6 m/s. Vật đi đều nên tốc độ tại mọi thời điểm cũng bằng 6 m/s.',
 '10-acceleration-q3':'Gia tốc trung bình là độ biến thiên vận tốc trong một đơn vị thời gian: a = Δv/Δt = (20 − 5)/6 = 2,5 m/s². Phải lấy hiệu hai vận tốc, không lấy 20/6.',
 '10-freefall-q3':'Vật rơi từ nghỉ với gia tốc g: h = gt²/2 = 10·2²/2 = 20 m. Hay nhầm nhất là quên bình phương thời gian hoặc quên chia 2.',
 '10-kinematics-q3':'Gia tốc không đổi nên v = v₀ + at = 4 + 2·3 = 10 m/s. Vận tốc đầu 4 m/s phải được cộng vào phần tăng thêm 6 m/s.',
 '10-projectile-q3':'Phóng và rơi ở cùng độ cao: L = v₀²·sin2α/g. Với α = 45°, sin90° = 1 nên L = 30²/10 = 90 m.',
 '10-forces-q3':'Hai lực vuông góc nên dùng định lí Pythagoras: F = √(5² + 12²) = √169 = 13 N. Cộng thẳng 5 + 12 = 17 N chỉ đúng khi hai lực cùng chiều.',
 '10-equilibrium-q3':'Hợp lực hiện có: 25 − 9 = 16 N, hướng sang trái. Vật cân bằng khi hợp lực bằng 0, nên cần thêm lực 16 N hướng sang phải.',
 '10-friction-q3':'Mặt ngang và không có lực đứng nào khác nên N = mg = 8·10 = 80 N. Ma sát nghỉ cực đại: F = μₙN = 0,25·80 = 20 N. Kéo ngang dưới 20 N thì vật chưa trượt.',
 '10-energy-q3':'Lực cùng hướng độ dịch chuyển nên cosα = 1: A = F·s = 15·4 = 60 J.',
 '10-power-q3':'Đổi thời gian ra giây: 1 phút = 60 s. 𝒫 = A/t = 900/60 = 15 W. Không đổi đơn vị sẽ ra 900 J/phút, không phải oát.',
 '10-kinetic-q3':'Wđ = mv²/2 = 4·5²/2 = 50 J. Chỉ tốc độ được bình phương, khối lượng thì không.',
 '10-momentum-q3':'Chọn chiều dương là chiều v₁. Động lượng có dấu theo chiều vận tốc: p = 3·4 + 2·(−3) = 6 kg·m/s, cùng chiều dương. Bỏ dấu trừ sẽ ra kết quả sai là 18.',
 '10-circular-q3':'Gia tốc hướng tâm: a = v²/r = 6²/3 = 12 m/s², luôn hướng vào tâm quỹ đạo.',
 '10-deformation-q3':'Lò xo cân bằng nên lực đàn hồi bằng lực kéo: kΔℓ = F, Δℓ = 12/80 = 0,15 m (15 cm).',
 'n3-num-basic':'Định luật II Newton: a = F/m = 18/6 = 3 m/s², cùng hướng với hợp lực.',
 'n3-num-friction':'Tìm hợp lực trước: lực kéo và ma sát ngược chiều nên F = 20 − 8 = 12 N. Sau đó a = F/m = 12/4 = 3 m/s². Dùng ngay 20 N sẽ ra 5 m/s², sai vì bỏ quên ma sát.',
 // Numeric, grade 11
 '11-osc-q3':'T = 2π√(m/k) = 2π√(0,25/(4π²)) = 2π·0,5/(2π) = 0,5 s. Chu kì không phụ thuộc biên độ.',
 '11-damping-q3':'Ở biên, cơ năng W = kA²/2 tỉ lệ với bình phương biên độ: W₂/W₁ = (6/10)² = 0,36 = 36%. Biên độ còn 60% nhưng cơ năng chỉ còn 36%.',
 '11-wavelength-q3':'Bước sóng là quãng đường sóng truyền trong một chu kì: λ = v/f = 15/6 = 2,5 m.',
 '11-standing-q3':'Dây hai đầu cố định, mỗi bó dài λ/2: L = nλ/2, suy ra λ = 2L/n = 2·2,4/4 = 1,2 m.',
 '11-interf-q3':'Δd/λ = 10,5/3 = 3,5. Đây là số bán nguyên và hai nguồn cùng pha, nên M nằm trên một vân cực tiểu.',
 '11-potential-q3':'Công của lực điện: A = qUAB = 5·10⁻⁶·40 = 2·10⁻⁴ J. Kết quả dương nghĩa là lực điện sinh công dương khi điện tích đi từ A đến B.',
 '11-capacitor-q3':'W = CU²/2 = 100·10⁻⁶·20²/2 = 0,02 J. Phải đổi 100 μF = 10⁻⁴ F và bình phương hiệu điện thế.',
 '11-current-q3':'Định luật Ohm: I = U/R = 6/15 = 0,4 A.',
 '11-electric-power-q3':'𝒫 = UI = 24·1,5 = 36 W, tức là mỗi giây thiết bị tiêu thụ 36 J điện năng.',
 '11-source-q3':'Độ giảm thế trong nguồn: Ir = 3·0,5 = 1,5 V. Hiệu điện thế hai cực: U = ℰ − Ir = 9 − 1,5 = 7,5 V, nhỏ hơn suất điện động.',
 '11-circuit-q3':'Mắc nối tiếp thì điện trở cộng lại: R = 15 + 25 = 40 Ω, lớn hơn từng điện trở thành phần.',
 '11-lens-extension-q3':'1/f = 1/d + 1/d′ nên d′ = fd/(d − f) = 10·30/(30 − 10) = 15 cm. Kết quả dương: ảnh thật, ở phía bên kia thấu kính.',
 '11-gravity-elective-q3':'F = Gm₁m₂/r² = 6,67·10⁻¹¹·5·8/2² = 6,67·10⁻¹⁰ N. Lực rất nhỏ nên ta không nhận thấy các vật quanh mình hút nhau.',
 'w3-num-speed':'Mỗi chu kì sóng đi được một bước sóng nên v = λf = 3·2 = 6 m/s.',
 'w3-num-wavelength':'Từ v = λf suy ra λ = v/f = 4/8 = 0,5 m. Cùng tốc độ truyền, tần số càng lớn thì bước sóng càng ngắn.',
 // Numeric, grade 12
 '12-temperature-q3':'T(K) = t(°C) + 273,15 = 42 + 273,15 = 315,15 K. Lấy tròn 273 sẽ được 315 K, cũng được chấp nhận.',
 '12-phase-q3':'Băng đã ở 0 °C nên chỉ cần nhiệt nóng chảy: Q = λm = 334 000·0,35 = 116 900 J. Nhiệt độ không đổi trong suốt quá trình này.',
 '12-calorimetry-q3':'Nhiệt toả bằng nhiệt thu: 0,3·(70 − t) = 0,2·(t − 20), vì cùng là nước nên c triệt tiêu. Suy ra t = (0,3·70 + 0,2·20)/0,5 = 50 °C, lệch về phía phần nước nhiều hơn.',
 '12-isothermal-q3':'Đẳng nhiệt nên p₁V₁ = p₂V₂: p₂ = 120·6/4 = 180 kPa. Thể tích giảm thì áp suất tăng, kết quả hợp lí.',
 '12-isochoric-q3':'Bình cứng nên V không đổi, p/T không đổi: p₂ = p₁T₂/T₁ = 160·360/320 = 180 kPa.',
 '12-induction-q3':'Mỗi vòng dây đều góp một suất điện động: |ℰ| = N|ΔΦ|/Δt = 250·0,012/0,3 = 10 V.',
 '12-atom-q3':'Số khối A = Z + N nên N = A − Z = 23 − 11 = 12 neutron.',
 '12-half-life-q3':'Sau mỗi chu kì số hạt còn một nửa; sau 5 chu kì còn N = 6400/2⁵ = 6400/32 = 200 hạt. Đây là giá trị trung bình, thực tế có dao động thống kê nhỏ.',
 '12-nuclear-q3':'Hoạt độ H = λN = 0,004·12 000 = 48 Bq, tức là trung bình mỗi giây có 48 hạt nhân phân rã.',
 '12-ac-elective-q3':'Điện áp hình sin: U = U₀/√2 = 220√2/√2 = 220 V. Lưới điện "220 V" có giá trị cực đại khoảng 311 V.',
 '12-quantum-elective-q3':'E = hf = 6,626·10⁻³⁴·6·10¹⁴ ≈ 3,98·10⁻¹⁹ J, khoảng 2,5 eV, ứng với ánh sáng nhìn thấy.',
 'g3-num-isochoric':'Bình cứng: p/T không đổi nên p₂ = p₁T₂/T₁ = 100·600/300 = 200 kPa. Nhiệt độ kelvin gấp đôi thì áp suất gấp đôi.',
 'g3-num-boyle':'Đẳng nhiệt: p₁V₁ = p₂V₂ nên V₂ = 100·3/150 = 2 L. Áp suất tăng 1,5 lần thì thể tích giảm 1,5 lần.',
 // Short, grade 10
 '10-intro-q4':'Biến phụ thuộc là đại lượng được đo vì nó thay đổi theo biến độc lập. Ví dụ khi đổi chiều dài dây để đo chu kì con lắc, chu kì là biến phụ thuộc.',
 '10-measure-q4':'Sai số hệ thống làm mọi lần đo lệch về cùng một phía, ví dụ do vạch 0 bị lệch. Lấy trung bình không khử được; phải hiệu chỉnh dụng cụ.',
 '10-speed-q4':'Độ dịch chuyển Δx = x₂ − x₁ có dấu cho biết chiều. Nó khác quãng đường: đi rồi quay về chỗ cũ thì độ dịch chuyển bằng 0 còn quãng đường thì không.',
 '10-acceleration-q4':'Độ dốc của đồ thị v–t cho biết vận tốc thay đổi nhanh thế nào, tức là gia tốc. Tiếp tuyến tại một điểm cho gia tốc tức thời.',
 '10-freefall-q4':'Rơi tự do là chuyển động chỉ dưới tác dụng của trọng lực. Khi đó mọi vật ở cùng một nơi có cùng gia tốc g, dù nặng hay nhẹ.',
 '10-kinematics-q4':'Trong khoảng Δt nhỏ, vật dịch chuyển v·Δt, đúng bằng diện tích một dải hẹp dưới đồ thị v–t. Cộng các dải lại được độ dịch chuyển; phần dưới trục thời gian mang dấu âm.',
 '10-projectile-q4':'Vận tốc ngang không đổi nên x tỉ lệ với t, còn y chứa t². Khử t thì y là hàm bậc hai của x: quỹ đạo là một phần parabol.',
 '10-forces-q4':'Hợp lực thay thế cho tất cả các lực cùng tác dụng lên vật và quyết định gia tốc của vật theo F = ma.',
 '10-equilibrium-q4':'Sơ đồ lực tách riêng vật cần xét và chỉ vẽ các lực tác dụng lên vật đó, nhờ vậy không lẫn lực đặt lên vật khác.',
 '10-friction-q4':'Khi hai mặt chưa trượt trên nhau, ma sát là ma sát nghỉ. Độ lớn của nó tự thay đổi theo lực tác dụng, tối đa bằng μₙN.',
 '10-energy-q4':'mv²/2 là động năng, năng lượng vật có do chuyển động. Muốn dừng vật phải lấy đi đúng lượng năng lượng này.',
 '10-power-q4':'Công suất 𝒫 = A/t cho biết công được thực hiện nhanh hay chậm. Hai máy cùng công, máy xong trước có công suất lớn hơn.',
 '10-kinetic-q4':'Cơ năng là tổng động năng và thế năng. Khi chỉ có trọng lực hay lực đàn hồi sinh công, tổng này không đổi.',
 '10-momentum-q4':'Xung lượng F·Δt bằng độ biến thiên động lượng của vật. Kéo dài thời gian va chạm thì lực giảm: đó là vai trò của túi khí.',
 '10-circular-q4':'Chu kì T là thời gian đi hết một vòng, tần số f = 1/T là số vòng trong một giây.',
 '10-deformation-q4':'k là độ cứng, đơn vị N/m: lực cần để lò xo dãn thêm mỗi mét. Lò xo cứng có k lớn.',
 'n3-short-resultant':'Hợp lực là tổng vectơ của các lực tác dụng lên vật. Theo định luật II Newton, chính hợp lực quyết định gia tốc, không phải từng lực riêng lẻ.',
 // Short, grade 11
 '11-osc-q4':'Biên độ A là độ lệch lớn nhất khỏi vị trí cân bằng và luôn dương. Khoảng cách giữa hai biên là 2A.',
 '11-osc-energy-q4':'Động năng Wđ = mv²/2 gắn với chuyển động. Trong dao động điều hoà nó lớn nhất ở vị trí cân bằng và bằng 0 ở biên.',
 '11-damping-q4':'Lực cản lấy dần cơ năng của hệ nên biên độ giảm theo thời gian: dao động tắt dần. Bộ giảm xóc xe máy được chế tạo để dao động tắt nhanh.',
 '11-wavelength-q4':'Chu kì T là thời gian của một dao động đầy đủ, liên hệ với tần số qua T = 1/f.',
 '11-standing-q4':'Ở nút sóng, sóng tới và sóng phản xạ luôn triệt tiêu nên phần tử đứng yên. Hai nút liên tiếp cách nhau λ/2.',
 '11-interf-q4':'Hai sóng cùng tần số và có hiệu pha không đổi gọi là hai sóng kết hợp. Nếu hiệu pha thay đổi, các vân cực đại và cực tiểu không đứng yên để quan sát.',
 '11-field-q4':'Cường độ điện trường E = F/q cho biết điện trường mạnh hay yếu tại một điểm. Nó là vectơ, cùng hướng lực tác dụng lên điện tích dương.',
 '11-potential-q4':'Hiệu điện thế UAB = VA − VB bằng công của lực điện khi dịch chuyển một đơn vị điện tích dương từ A đến B.',
 '11-capacitor-q4':'Điện dung C = Q/U cho biết tụ tích được bao nhiêu điện tích với mỗi vôn. Đơn vị là fara (F).',
 '11-current-q4':'Vôn kế đo hiệu điện thế và mắc song song với đoạn mạch cần đo. Điện trở vôn kế rất lớn nên hầu như không làm thay đổi mạch.',
 '11-electric-power-q4':'1 kWh là điện năng thiết bị 1000 W tiêu thụ trong 1 giờ: 1000·3600 = 3,6·10⁶ J. Đây là đơn vị năng lượng, không phải công suất.',
 '11-source-q4':'Suất điện động ℰ là công nguồn điện thực hiện khi đưa một đơn vị điện tích đi hết một vòng kín. Khi mạch hở, vôn kế lí tưởng mắc vào hai cực chỉ đúng ℰ.',
 '11-circuit-q4':'Các nhánh song song có chung hai điểm đầu nên hiệu điện thế hai đầu mỗi nhánh bằng nhau. Dòng điện thì chia theo điện trở từng nhánh.',
 '11-lens-extension-q4':'Chùm tia song song với trục chính, sau thấu kính hội tụ, cắt nhau tại tiêu điểm ảnh. Khoảng cách từ đó đến quang tâm là tiêu cự f.',
 '11-gravity-elective-q4':'Mọi vật có khối lượng đều hút nhau bằng lực hấp dẫn. Lực này giữ Mặt Trăng quay quanh Trái Đất và tạo ra trọng lực.',
 'w3-short-node':'Bước sóng λ là khoảng cách giữa hai điểm gần nhau nhất trên phương truyền sóng dao động cùng pha, ví dụ hai đỉnh liên tiếp.',
 // Short, grade 12
 '12-thermal-q4':'Nội năng là tổng động năng chuyển động nhiệt và thế năng tương tác của các phân tử. Nó thay đổi khi hệ nhận công hoặc nhiệt lượng.',
 '12-temperature-q4':'Kelvin (K) là đơn vị nhiệt độ của hệ SI. Độ chia 1 K bằng 1 °C nhưng gốc của thang Kelvin là độ không tuyệt đối.',
 '12-phase-q4':'Nóng chảy là chuyển từ thể rắn sang thể lỏng; quá trình ngược lại là đông đặc. Chất rắn kết tinh nóng chảy ở một nhiệt độ xác định.',
 '12-specific-heat-q4':'Nhiệt dung riêng c là nhiệt lượng cần để 1 kg chất nóng thêm 1 K. Nước có c lớn nên nóng lên chậm và nguội chậm.',
 '12-calorimetry-q4':'Khi hai vật đạt cùng nhiệt độ thì không còn truyền nhiệt giữa chúng: đó là nhiệt độ cân bằng, nằm giữa hai nhiệt độ ban đầu.',
 '12-isothermal-q4':'Đẳng nhiệt nghĩa là nhiệt độ không đổi. Với một lượng khí xác định, khi đó pV không đổi.',
 '12-isochoric-q4':'Đẳng áp nghĩa là áp suất không đổi. Với một lượng khí xác định, khi đó thể tích tỉ lệ thuận với nhiệt độ kelvin.',
 '12-magnet-q4':'Tesla (T) là đơn vị của cảm ứng từ. Từ trường 1 T tác dụng lực 1 N lên 1 m dây vuông góc mang dòng 1 A.',
 '12-induction-q4':'Định luật Lenz: dòng điện cảm ứng có chiều sao cho từ trường nó sinh ra chống lại sự biến thiên từ thông đã sinh ra nó.',
 '12-magnetic-force-q4':'Cảm ứng từ B đặc trưng cho độ mạnh và hướng của từ trường tại một điểm; độ lớn B = F/(Il) khi dây vuông góc với từ trường.',
 '12-atom-q4':'Proton và neutron gọi chung là nucleon. Tổng số nucleon chính là số khối A.',
 '12-half-life-q4':'Sau mỗi chu kì bán rã, trung bình một nửa số hạt nhân còn lại phân rã. Phân rã là ngẫu nhiên nên không đoán được hạt nào phân rã trước.',
 '12-nuclear-q4':'1 becquerel (Bq) là một phân rã trong một giây. Bq cho biết nguồn hoạt động mạnh hay yếu, chưa cho biết liều mà người nhận.',
 '12-ac-elective-q4':'Giá trị hiệu dụng bằng giá trị của dòng điện không đổi toả cùng nhiệt lượng trên cùng điện trở trong cùng thời gian.',
 '12-quantum-elective-q4':'Photon là hạt ánh sáng, mỗi hạt mang năng lượng E = hf và chuyển động với tốc độ c trong chân không.',
 'g3-short-temperature':'Nhiệt độ tuyệt đối đo từ độ không tuyệt đối, đơn vị kelvin. Các tỉ số trong định luật chất khí phải dùng nhiệt độ này.'
};
// One substitution into one given relation is understanding, not application (question design standard, levels).
const STILL_APPLICATION=new Set(['n3-num-friction','11-damping-q3','12-calorimetry-q3','12-thermal-q3','10-forces-q3','10-friction-q3']);
// Display order only: ids, answers and scoring stay. Breaks the true-false-true-false rhythm of the bank.
const ORDERS=[[1,0,2,3],[0,1,3,2],[1,3,0,2],[2,0,3,1],[1,2,3,0],[0,1,2,3]];
const orderOf=id=>ORDERS[[...id].reduce((sum,char)=>(sum*31+char.charCodeAt(0))%9973,7)%6];

export function reviewExplanation(question){
 const explanation=EXPLANATIONS[question.id]||question.explanation;
 if(question.type==='numeric')return {...question,explanation,level:STILL_APPLICATION.has(question.id)?'vận dụng':'thông hiểu'};
 if(question.type==='true-false')return {...question,statements:orderOf(question.id).map(i=>question.statements[i])};
 return {...question,explanation};
}
