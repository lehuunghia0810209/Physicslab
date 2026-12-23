// One short task per link from a lesson to a simulation or a Laboratory bench: what to do, what to look for.
// To add a link, add a line; tests/lesson-tasks.test.js checks that ids exist and that every experiment link has a task.
const sim=(id,task,look)=>({type:'simulation',id,task,look});
const lab=(id,task,look)=>({type:'lab',id,task,look});

export const LESSON_TASKS=Object.freeze({
 '10-measure':[lab('hooke-law','Đo độ dãn của lò xo với cùng một lực ba lần rồi lấy trung bình.','Các lần đo lệch nhau bao nhiêu so với độ chia của thước?')],
 '10-speed':[sim('projectile-motion','Phóng một vật rồi dừng ở ba thời điểm khác nhau.','Tốc độ có giống nhau ở ba thời điểm không?'),lab('projectile-motion','Đo tầm xa và thời gian bay, tính tốc độ trung bình theo phương ngang.','So sánh với v₀cosα.')],
 '10-acceleration':[sim('newton','Giữ khối lượng, tăng lực kéo từ 20 N lên 40 N.','Độ dốc của đồ thị v–t thay đổi thế nào?'),lab('newton-second-law','Đo gia tốc với ba lực kéo khác nhau.','Mỗi giây vận tốc tăng thêm bao nhiêu?')],
 '10-freefall':[sim('projectile-motion','Đặt góc 0° và độ cao 20 m, thử hai vận tốc đầu khác nhau.','Thời gian rơi có thay đổi không? Tầm xa thì sao?'),lab('projectile-motion','Giữ độ cao, đổi vận tốc đầu với góc nhỏ nhất.','Đại lượng nào quyết định thời gian bay?')],
 '10-kinematics':[sim('projectile-motion','Phóng xiên rồi xem các đồ thị theo thời gian.','Đồ thị nào là đường thẳng, đồ thị nào là đường cong?'),lab('projectile-motion','Ghi thời gian bay và tầm xa của ba lần phóng.','Chuyển động ngang có đều không?')],
 '10-projectile':[sim('projectile-motion','Giữ v₀, thử lần lượt góc 30°, 45° và 60°.','Hai góc nào cho cùng tầm xa? Góc nào bay cao nhất?'),lab('projectile-motion','Đo tầm xa với năm góc phóng, độ cao đầu bằng 0.','Tầm xa lớn nhất ở góc nào?')],
 '10-forces':[sim('newton','Bật các vectơ lực, tăng dần lực kéo.','Hợp lực thay đổi thế nào khi lực kéo và ma sát ngược chiều?'),lab('archimedes','Nhúng dần vật vào nước và đọc lực kế.','Lực nào làm số chỉ lực kế giảm? Lực đó hướng nào?')],
 '10-equilibrium':[sim('newton','Tìm lực kéo để vật chuyển động đều khi có ma sát.','Khi đó hợp lực bằng bao nhiêu?'),lab('archimedes','Treo vật chìm hẳn trong nước rồi ghi số chỉ lực kế.','Tổng của lực kế và lực đẩy có bằng trọng lượng không?')],
 '10-friction':[sim('friction','Tăng dần lực kéo từ 0 cho đến khi vật bắt đầu trượt.','Lực ma sát thay đổi thế nào ngay trước và ngay sau khi trượt?'),lab('friction','Đo lực ma sát với năm lực kéo khác nhau.','Vật bắt đầu trượt ở lực kéo nào?')],
 '10-energy':[sim('work-energy','Giữ lực, đổi góc của lực kéo từ 0° lên 60°.','Công của lực kéo giảm bao nhiêu?'),lab('work-energy','Đo tổng công với ba quãng đường khác nhau.','Tổng công có bằng độ biến thiên động năng không?')],
 '10-power':[sim('work-energy','Chạy hai lần với hai lực kéo khác nhau trên cùng quãng đường.','Lần nào thực hiện công nhanh hơn?'),lab('work-energy','Đo tổng công trên hai quãng đường khác nhau.','Nếu mất cùng thời gian, lần nào công suất trung bình lớn hơn?')],
 '10-kinetic':[sim('projectile-motion','Phóng vật lên cao và theo dõi tốc độ.','Ở vị trí nào động năng nhỏ nhất? Vì sao không bằng 0?'),lab('projectile-motion','So sánh tốc độ lúc phóng và lúc chạm đất khi độ cao đầu bằng 0.','Cơ năng có được bảo toàn không?')],
 '10-momentum':[sim('momentum-collision','Cho hệ số đàn hồi e = 1 rồi e = 0.','Đại lượng nào không đổi trong cả hai lần?'),lab('momentum-collision','Đổi khối lượng xe 2 và ghi động lượng trước, sau va chạm.','Hai giá trị có bằng nhau không?')],
 '10-deformation':[lab('hooke-law','Đo độ dãn với năm lực khác nhau.','Đồ thị F–Δℓ có đi qua gốc không? Độ dốc bằng bao nhiêu?')],
 '11-osc':[sim('simple-pendulum','Kéo quả nặng lệch 5° rồi thả; sau đó tăng chiều dài dây gấp bốn.','Chu kì tăng mấy lần? Đổi khối lượng thì sao?'),sim('spring-oscillation','Giữ độ cứng, tăng khối lượng vật gấp bốn.','Chu kì tăng gấp mấy lần?'),lab('spring-oscillation','Đo li độ và gia tốc ở năm pha khác nhau.','Gia tốc có luôn trái dấu li độ không?')],
 '11-osc-energy':[sim('simple-pendulum','Thả con lắc từ 30° và xem các thanh năng lượng.','Động năng lớn nhất ở vị trí nào?'),sim('spring-oscillation','Tăng biên độ gấp đôi.','Cơ năng tăng gấp mấy lần?'),lab('spring-oscillation','Đo động năng và thế năng tại hai li độ khác nhau.','Tổng của chúng có đổi không?')],
 '11-damping':[sim('simple-pendulum','Thả con lắc từ 30° với lực cản bằng 0, rồi bật lực cản.','Biên độ thay đổi thế nào sau mỗi chu kì? Chu kì có đổi nhiều không?'),lab('hooke-law','Xác định độ cứng k của lò xo.','Dùng k để tính tần số riêng của hệ.')],
 '11-wavelength':[sim('wave-on-string','Giữ bước sóng, tăng tần số gấp đôi.','Tốc độ truyền v = λf thay đổi thế nào?'),lab('wave-speed','Đo thời gian sóng truyền với ba quãng đường.','Độ dốc x–t có phụ thuộc tần số nguồn không?')],
 '11-standing':[sim('wave-on-string','Chọn chế độ sóng dừng rồi giảm dần bước sóng.','Số bụng thay đổi thế nào? Hai nút liên tiếp cách nhau bao nhiêu bước sóng?'),lab('wave-interference','Đặt độ lệch pha 180° rồi so sánh với 0°.','Khi nào hai sóng triệt tiêu nhau?')],
 '11-interf':[sim('wave-on-string','Chọn chế độ giao thoa và đổi độ lệch pha.','Độ lệch pha nào cho biên độ lớn nhất?'),lab('wave-interference','Đo li độ tổng hợp với năm độ lệch pha.','Giá trị nào làm li độ bằng 0?')],
 '11-field':[sim('electric-field','Kéo đầu dò ra xa điện tích gấp đôi khoảng cách ban đầu.','Độ lớn điện trường còn bao nhiêu phần?')],
 '11-potential':[sim('electric-field','Đặt hai điện tích trái dấu, tìm điểm có điện thế bằng 0.','Ở điểm đó điện trường có bằng 0 không?')],
 '11-current':[sim('electric-circuits','Lắp mạch có biến trở rồi đo U và I.','U tăng gấp đôi thì I thay đổi thế nào?'),lab('ohms-law','Đo I với năm giá trị U, giữ nguyên điện trở.','Đồ thị I–U có phải đường thẳng qua gốc không?')],
 '11-electric-power':[sim('electric-circuits','Lắp một bóng đèn, tăng dần điện áp nguồn.','Độ sáng tăng nhanh hơn hay chậm hơn điện áp?'),lab('ohms-law','Đọc công suất ở hai điện áp gấp đôi nhau.','Công suất tăng gấp mấy lần?')],
 '11-source':[lab('ohms-law','Mở mạch mẫu “Đo điện trở trong”, đọc vôn kế khi khoá mở và khi khoá đóng.','Vì sao số chỉ giảm khi có dòng điện?')],
 '11-circuit':[sim('electric-circuits','Mắc hai bóng đèn nối tiếp rồi chuyển sang song song.','Cách mắc nào đèn sáng hơn? Vì sao?'),lab('ohms-law','So sánh điện trở tương đương khi mắc nối tiếp và song song.','Giá trị nào nhỏ hơn từng điện trở?')],
 '11-lens-extension':[sim('lens','Kéo vật từ xa vào gần cho đến khi qua tiêu điểm.','Ảnh đổi từ thật sang ảo ở vị trí nào?'),lab('thin-lens','Tìm vị trí màn để có ảnh rõ với ba khoảng cách vật.','1/d + 1/d′ có không đổi không?')],
 '12-thermal':[sim('ideal-gas','Chọn quá trình đẳng áp rồi cho khí nóng lên.','Phần nhiệt nào biến thành công, phần nào làm tăng nội năng?'),lab('gas-law','Giữ nhiệt độ, thay đổi thể tích.','Nội năng của khí lí tưởng có thay đổi không?')],
 '12-isothermal':[sim('ideal-gas','Chọn quá trình đẳng nhiệt và nén khí còn một nửa thể tích.','Áp suất tăng gấp mấy lần?'),lab('gas-law','Đo áp suất với năm thể tích khác nhau.','Tích pV thay đổi bao nhiêu phần trăm?')],
 '12-isochoric':[sim('ideal-gas','Chọn quá trình đẳng tích, tăng nhiệt độ từ 300 K lên 600 K.','Áp suất tăng gấp mấy lần?'),lab('gas-law','Giữ thể tích, đo áp suất ở ba nhiệt độ.','Tỉ số p/T có không đổi không?')],
 '12-magnet':[sim('magnetic-field','Tăng tốc độ hạt gấp đôi, giữ nguyên từ trường.','Bán kính quỹ đạo và chu kì thay đổi thế nào?'),lab('lorentz-force','Đo lực từ với năm giá trị cảm ứng từ.','Lực có tỉ lệ thuận với B không?')],
 '12-induction':[sim('magnetic-field','Chọn chế độ cảm ứng, tăng tần số từ thông.','Suất điện động cực đại thay đổi thế nào?'),lab('electromagnetic-induction','Đo suất điện động với năm tần số.','Khi từ thông cực đại, suất điện động bằng bao nhiêu?')],
 'newton-discovery':[sim('newton','Giữ lực kéo, tăng khối lượng gấp đôi, ma sát bằng 0.','Gia tốc còn bao nhiêu phần?'),lab('newton-second-law','Đo gia tốc với năm lực kéo.','Độ dốc của đồ thị a–ΣF cho biết đại lượng nào?')],
 'wave-discovery':[sim('wave-on-string','Quan sát một điểm đánh dấu trên dây khi sóng đi qua.','Điểm đó đi theo sóng hay chỉ dao động lên xuống?'),lab('wave-speed','Đổi tần số nguồn, đo lại tốc độ truyền.','Tốc độ truyền có thay đổi không?')],
 'ideal-gas-discovery':[sim('ideal-gas','Thử ba quá trình với cùng một lượng khí.','Mỗi quá trình giữ đại lượng nào không đổi?'),lab('gas-law','Đo p và V ở hai nhiệt độ khác nhau.','Tỉ số pV/T có như nhau không?')]
});
export const tasksForLesson=id=>LESSON_TASKS[id]||[];
