// Content review of 2026-12-23 (docs/PHYSICSLAB_LEARNING_INTEGRATION_AUDIT.md, section 6).
// Ids stay; every change raises the version, so earlier scores remain in the history as they were.
const next=(question,change)=>({...question,...change,version:(question.version||1)+1});

// These application questions repeated the numbers of the worked example shown just above them, so the answer could be copied.
// Same law, same difficulty, new data. `values` feeds the independent recomputation in tests/learning-content.test.js.
const freshData=(prompt,answer,explanation,values)=>question=>next(question,{prompt,answer,explanation,verification:{...question.verification,values}});
const swapStatement=(id,statement)=>question=>next(question,{statements:question.statements.map(item=>item.id===id?{id,...statement}:item)});

export const REVIEWED_QUESTIONS={
 '10-acceleration-q3':freshData('Vận tốc của một xe theo một trục tăng từ 5 m/s lên 20 m/s trong 6 s. Gia tốc trung bình bằng bao nhiêu?',2.5,'a = (20 − 5)/6 = 2,5 m/s².',[20,5,6]),
 '10-projectile-q3':freshData('Ném từ mặt đất với v₀=30 m/s, α=45°, g=10 m/s² không đổi; bỏ qua lực cản và vật rơi về mặt đất ngang. Tầm xa bằng bao nhiêu mét?',90,'L = 30²/10 = 90 m.',[30,10]),
 '10-forces-q3':freshData('Hai lực cùng tác dụng lên một chất điểm có độ lớn 5 N và 12 N, vuông góc nhau. Độ lớn hợp lực bằng bao nhiêu N?',13,'F=√(25+144)=13 N.',[5,12]),
 '10-equilibrium-q3':question=>({...freshData('Theo phương ngang, một vật chỉ chịu hai lực: 9 N sang phải và 25 N sang trái. Để vật cân bằng, cần thêm một lực ngang có độ lớn bao nhiêu?',16,'Hợp lực hiện tại 16 N sang trái nên cần 16 N sang phải.',[25,9])(question),formula:'F=25−9'}),
 '10-friction-q3':freshData('Vật 8 kg trên bàn ngang cố định, không có lực ngoài theo phương đứng ngoài trọng lực và phản lực; μₙ=0,25, g=10 m/s². Ma sát nghỉ cực đại bằng bao nhiêu N?',20,'Fₘₛₙ,max=0,25×8×10=20 N.',[0.25,8,10]),
 '10-energy-q3':freshData('Lực kéo không đổi 15 N cùng hướng làm vật dịch chuyển 4 m. Công của lực bằng bao nhiêu?',60,'A=15×4=60 J.',[15,4]),
 '10-power-q3':freshData('Một động cơ thực hiện công 900 J trong 1 phút. Công suất trung bình bằng bao nhiêu oát?',15,'Đổi 1 phút = 60 s; 𝒫=900/60=15 W.',[900,60]),
 '10-kinetic-q3':freshData('Vật 4 kg chuyển động 5 m/s có động năng bao nhiêu?',50,'Wđ=4×5²/2=50 J.',[4,5]),
 '10-momentum-q3':freshData('m₁=3 kg, v₁=4 m/s; m₂=2 kg, v₂=−3 m/s. Tổng động lượng bằng bao nhiêu?',6,'p=3×4+2×(−3)=6 kg·m/s.',[3,4,2,-3]),
 '10-circular-q3':freshData('Vật đi tròn đều với v=6 m/s, r=3 m. Gia tốc hướng tâm bằng bao nhiêu?',12,'aₕₜ=6²/3=12 m/s².',[6,3]),
 '10-deformation-q3':freshData('Lò xo k=80 N/m ở cân bằng chịu lực kéo dọc trục 12 N, trong miền Hooke. Độ dãn bằng bao nhiêu mét?',.15,'Δℓ=12/80=0,15 m.',[12,80]),
 '11-osc-q3':freshData('Con lắc lò xo lí tưởng gồm vật m=0,25 kg và lò xo k=4π² N/m; bỏ qua lực cản. Chu kì bằng bao nhiêu?',.5,'T=2π√(0,25/(4π²))=0,5 s.',[.25,4*Math.PI**2]),
 '11-damping-q3':freshData('Con lắc lò xo tuyến tính có độ cứng không đổi. Biên độ tại hai lần đạt biên lần lượt là 10 cm và 6 cm. Cơ năng tại biên sau bằng bao nhiêu phần trăm so với ban đầu?',36,'(6/10)²×100%=36%.',[10,6]),
 '11-wavelength-q3':freshData('Sóng có v=15 m/s, f=6 Hz. Bước sóng bằng bao nhiêu?',2.5,'λ=15/6=2,5 m.',[15,6]),
 '11-standing-q3':freshData('Dây cố định hai đầu dài 2,4 m có bốn bó. Tính λ.',1.2,'λ=2L/n=2×2,4/4=1,2 m.',[2.4,4]),
 '11-interf-q3':freshData('Hai nguồn cùng pha tạo sóng có λ=3 cm. Tại điểm M, hiệu đường đi Δd=10,5 cm. Hiệu đường đi bằng bao nhiêu bước sóng?',3.5,'Δd/λ=10,5/3=3,5: số bán nguyên nên M thuộc cực tiểu giao thoa.',[10.5,3]),
 '11-potential-q3':freshData('Điện tích q=+5 μC dịch chuyển từ A đến B trong điện trường tĩnh. Với UAB=VA−VB=40 V, công của lực điện bằng bao nhiêu?',.0002,'A=qU=5×10⁻⁶×40=2×10⁻⁴ J.',[.000005,40]),
 '11-capacitor-q3':freshData('Tụ tuyến tính có điện dung không đổi C=100 μF và hiệu điện thế U=20 V. Năng lượng bằng bao nhiêu?',.02,'W=0,5×100×10⁻⁶×400=0,02 J.',[.0001,20]),
 '11-current-q3':freshData('Điện trở thuần R=15 Ω đặt dưới hiệu điện thế một chiều U=6 V. Dòng điện bằng bao nhiêu?',.4,'I=6/15=0,4 A.',[6,15]),
 '11-electric-power-q3':freshData('Thiết bị thuần trở dùng điện một chiều có U=24 V, I=1,5 A. Công suất tiêu thụ bằng bao nhiêu?',36,'𝒫=24×1,5=36 W.',[24,1.5]),
 '11-source-q3':freshData('Nguồn ℰ=9 V, r=0,5 Ω đang phát điện với dòng I=3 A. Điện áp tải bằng bao nhiêu?',7.5,'U=9−3×0,5=7,5 V.',[9,3,.5]),
 '11-circuit-q3':freshData('R₁=15 Ω, R₂=25 Ω mắc nối tiếp. Điện trở tương đương bằng bao nhiêu?',40,'Rtđ=15+25=40 Ω.',[15,25]),
 '11-gravity-elective-q3':freshData('Hai khối lượng điểm m₁=5 kg, m₂=8 kg cách nhau r=2 m giữa hai tâm; G=6,67×10⁻¹¹ N·m²/kg². Độ lớn lực hấp dẫn bằng bao nhiêu?',6.67e-10,'F=6,67×10⁻¹¹×5×8/2²=6,67×10⁻¹⁰ N.',[6.67e-11,5,8,2]),
 '12-temperature-q3':freshData('Đổi 42 °C sang kelvin.',315.15,'T=42+273,15=315,15 K.',[42,273.15]),
 '12-phase-q3':freshData('Băng tinh khiết ở 0 °C nóng chảy hoàn toàn; m=0,35 kg, λ=334000 J/kg. Nhiệt lượng cần cho riêng quá trình nóng chảy bằng bao nhiêu?',116900,'Q=334000×0,35=116900 J.',[334000,.35]),
 '12-calorimetry-q3':freshData('Pha 0,3 kg nước ở 70 °C với 0,2 kg nước ở 20 °C trong bình cách nhiệt; bỏ qua nhiệt dung bình. Nhiệt độ cân bằng là bao nhiêu?',50,'tcb=(0,3×70+0,2×20)/0,5=50 °C.',[.3,70,.2,20]),
 '12-isothermal-q3':freshData('Một lượng khí xác định biến đổi đẳng nhiệt từ p₁=120 kPa, V₁=6 L đến V₂=4 L. p₂ bằng bao nhiêu?',180,'p₂=120×6/4=180 kPa.',[120,6,4]),
 '12-isochoric-q3':freshData('Một lượng khí xác định trong bình kín, cứng có p₁=160 kPa, T₁=320 K, T₂=360 K. p₂ bằng bao nhiêu?',180,'p₂=160×360/320=180 kPa.',[160,360,320]),
 '12-induction-q3':freshData('Cuộn N=250 vòng có độ biến thiên từ thông qua mỗi vòng |ΔΦ|=0,012 Wb trong 0,3 s. Suất điện động cảm ứng trung bình có độ lớn bằng bao nhiêu?',10,'250×0,012/0,3=10 V.',[250,.012,.3]),
 '12-atom-q3':freshData('Hạt nhân sodium-23 có Z=11. Số neutron bằng bao nhiêu?',12,'N=A−Z=23−11=12.',[23,11]),
 '12-half-life-q3':freshData('Ban đầu mẫu có N₀=6400 hạt. Sau 5 chu kì bán rã, số hạt còn lại kì vọng bằng bao nhiêu?',200,'N=6400/2⁵=200.',[6400,5]),
 '12-nuclear-q3':freshData('Hằng số phân rã λ=0,004 s⁻¹, số hạt chưa phân rã N=12000. Hoạt độ bằng bao nhiêu?',48,'H=0,004×12000=48 Bq.',[.004,12000]),
 '12-ac-elective-q3':freshData('Điện áp hình sin có giá trị cực đại U₀=220√2 V. Điện áp hiệu dụng U bằng bao nhiêu?',220,'U=(220√2)/√2=220 V.',[220*Math.SQRT2]),
 '12-quantum-elective-q3':freshData('Một photon có f=6×10¹⁴ Hz; h=6,626×10⁻³⁴ J·s. Năng lượng của photon bằng bao nhiêu?',3.9756e-19,'E=6,626×10⁻³⁴×6×10¹⁴≈3,976×10⁻¹⁹ J.',[6.626e-34,6e14]),

 // "Kirchhoff" does not occur in the 2018 physics curriculum; the question now checks the idea, not a name.
 '11-circuit-q4':question=>next(question,{prompt:'Trong mạch gồm các điện trở mắc song song, đại lượng nào có giá trị như nhau trên mọi nhánh?',accepted:['hiệu điện thế','điện áp','hiệu điện thế hai đầu mỗi nhánh','U'],explanation:'Các nhánh song song có chung hai điểm đầu nên cùng hiệu điện thế.'}),
 // Statement c (U=ℰ−Ir) already implied statement a (U<ℰ).
 '11-source-q2':swapStatement('c',{text:'Nếu ngắt mạch ngoài để I=0, điện áp hai cực bằng suất điện động.',answer:true,explanation:'I=0 nên độ sụt áp Ir=0 và U=ℰ.'}),
 // Statement c repeated statement a.
 '12-phase-q2':swapStatement('c',{text:'Trong khi mẫu nóng chảy, nội năng của mẫu không đổi vì nhiệt độ không đổi.',answer:false,explanation:'Nhiệt lượng nhận vào làm tăng thế năng tương tác phân tử, nên nội năng tăng dù nhiệt độ không đổi.'}),
 // Same fact as 10-kinematics-q4.
 '10-acceleration-q5':question=>next(question,{prompt:'Đồ thị v–t của một xe chuyển động thẳng là đoạn thẳng nằm ngang, ở phía trên trục thời gian. Xe chuyển động thế nào?',explanation:'Vận tốc khác 0 và không đổi nên gia tốc bằng 0: chuyển động thẳng đều.',review:'Đọc đồ thị v–t.',options:[{id:'a',text:'Nhanh dần đều'},{id:'b',text:'Thẳng đều'},{id:'c',text:'Đứng yên'}],answer:'b'}),
 // Same idea as 10-circular-q5.
 '10-circular-q2':swapStatement('d',{text:'Giữ nguyên bán kính, tốc độ tăng gấp đôi thì gia tốc hướng tâm tăng gấp đôi.',answer:false,explanation:'aₕₜ=v²/r nên tốc độ gấp đôi làm gia tốc hướng tâm gấp bốn.'}),
 // Statements b and c were the two readings of one sum.
 '10-forces-q2':swapStatement('b',{text:'Nếu góc giữa hai lực giảm dần từ 90° về 0°, độ lớn hợp lực giảm dần.',answer:false,explanation:'Góc càng nhỏ, hợp lực càng lớn: từ 10 N khi vuông góc lên 14 N khi cùng chiều.'}),
 // Final Edition: these also repeated the data of a worked example in the same lesson.
 '10-measure-q3':question=>({...freshData('Lực kế có độ chia nhỏ nhất 0,2 N. Nếu lấy độ không đảm bảo u bằng nửa độ chia thì u bằng bao nhiêu?',0.1,'Quy ước của bài: u bằng nửa độ chia nhỏ nhất. u = 0,2/2 = 0,1 N, vì vị trí kim chỉ đọc chắc chắn đến khoảng nửa vạch chia.',[0.2])(question),unit:'N'}),
 '11-osc-energy-q3':freshData('Con lắc lò xo lí tưởng có độ cứng 80 N/m dao động với biên độ 5 cm. Cơ năng của con lắc bằng bao nhiêu?',0.1,'Đổi A = 5 cm = 0,05 m. Cơ năng bằng thế năng ở biên: W = kA²/2 = 80·0,05²/2 = 0,1 J. Quên đổi sang mét sẽ ra kết quả lớn gấp 10 000 lần.',[80,0.05]),
 '11-field-q3':freshData('Điện tích điểm Q = +5 nC đặt trong chân không, k = 9·10⁹ N·m²/C². Độ lớn cường độ điện trường tại điểm cách Q 0,3 m bằng bao nhiêu?',500,'E = k|Q|/r² = 9·10⁹·5·10⁻⁹/0,3² = 45/0,09 = 500 V/m. Nhớ đổi 5 nC = 5·10⁻⁹ C và bình phương khoảng cách.',[9000000000,5e-9,0.3]),
 '12-thermal-q3':freshData('Khí được nén, nhận công 300 J đồng thời truyền ra ngoài nhiệt lượng 120 J. Theo quy ước A>0 khi khí nhận công và Q>0 khi khí nhận nhiệt, ΔU bằng bao nhiêu?',180,'Khí nhận công nên A = +300 J; khí toả nhiệt nên Q = −120 J. ΔU = A + Q = 300 − 120 = 180 J: nội năng tăng.',[300,120]),
 '12-magnet-q3':freshData('Hạt có |q| = 3 μC bay với tốc độ 4000 m/s vuông góc với từ trường đều B = 0,2 T. Độ lớn lực từ tác dụng lên hạt bằng bao nhiêu?',0.0024,'v vuông góc B nên sinα = 1: F = |q|vB = 3·10⁻⁶·4000·0,2 = 0,0024 N (2,4 mN).',[0.000003,4000,0.2]),
 '12-magnetic-force-q3':freshData('Đoạn dây thẳng dài 0,4 m mang dòng điện 5 A, đặt vuông góc với từ trường đều B = 0,2 T. Lực từ tác dụng lên đoạn dây bằng bao nhiêu?',0.4,'Dây vuông góc với từ trường nên F = BIl = 0,2·5·0,4 = 0,4 N.',[0.2,5,0.4]),
 '12-specific-heat-q3':freshData('Đun 1,5 kg nước từ 20 °C đến 80 °C. Nhiệt dung riêng của nước 4200 J/(kg·K), bỏ qua mất mát nhiệt. Nhiệt lượng nước nhận được bằng bao nhiêu?',378000,'ΔT = 80 − 20 = 60 K. Q = mcΔT = 1,5·4200·60 = 378 000 J = 378 kJ. Phải dùng độ tăng nhiệt độ, không dùng nhiệt độ cuối.',[1.5,4200,60])
};
