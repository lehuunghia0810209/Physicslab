export const TRUE_FALSE_UPGRADES = Object.freeze({
 '10-intro-q2': {
  version:3,
  prompt:'Một nhóm đo thời gian 10 dao động của con lắc nhiều lần bằng cùng một đồng hồ. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu đo thời gian 10 dao động toàn phần là τ thì chu kì trung bình trong lượt đo là τ/10.',answer:true,explanation:'Chu kì trung bình bằng tổng thời gian chia số dao động toàn phần; đo nhiều dao động giúp giảm ảnh hưởng tương đối của sai số bấm giờ.'},
   {id:'d',text:'Lặp phép đo nhiều lần tự động loại bỏ mọi sai số hệ thống của đồng hồ.',answer:false,explanation:'Lệch hiệu chuẩn vẫn làm các lần đo cùng sai lệch; cần kiểm tra dụng cụ.'}
  ]
 },
 '10-measure-q2': {
  prompt:'Một học sinh đo chiều dài vật bằng thước có vạch 0 bị lệch và lặp lại phép đo. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Kiểm tra điểm 0 hoặc hiệu chuẩn thước có thể phát hiện sai lệch hệ thống.',answer:true,explanation:'Sai lệch điểm 0 cần được phát hiện bằng kiểm tra dụng cụ, không thể chỉ lấy trung bình.'},
   {id:'d',text:'Ghi thêm nhiều chữ số sau dấu phẩy làm phép đo chính xác hơn độ chia của thước.',answer:false,explanation:'Số chữ số ghi phải phù hợp độ phân giải và cách đọc của dụng cụ.'}
  ]
 },
 '10-speed-q2': {
  prompt:'Một học sinh đi 300 m về phía đông rồi quay lại 100 m về phía tây theo cùng con đường. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Quãng đường cả lượt đi là 400 m.',answer:true,explanation:'Quãng đường là tổng độ dài các đoạn: 300+100=400 m.'},
   {id:'d',text:'Độ lớn độ dịch chuyển của học sinh là 400 m.',answer:false,explanation:'Vị trí cuối cách vị trí đầu 200 m về phía đông.'}
  ],
  level:'vận dụng'
 },
 '10-acceleration-q2': {
  version:3,
  prompt:'Trên đồ thị vận tốc–thời gian của xe, xét một khoảng thời gian hữu hạn và các tiếp tuyến tại từng thời điểm. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Độ dốc dây cung giữa hai thời điểm cho gia tốc trung bình trong khoảng đó.',answer:true,explanation:'Độ dốc dây cung bằng độ biến thiên vận tốc chia cho khoảng thời gian.'},
   {id:'d',text:'Gia tốc trung bình trong một khoảng luôn bằng gia tốc tức thời tại mọi thời điểm trong khoảng đó.',answer:false,explanation:'Nếu đồ thị v–t cong, độ dốc tiếp tuyến thay đổi và không luôn bằng độ dốc dây cung.'}
  ]
 },
 '10-freefall-q2': {
  version:3,
  prompt:'Một quả bóng được ném thẳng đứng lên rồi rơi xuống; bỏ qua lực cản không khí và chọn chiều lên là dương. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Ở điểm cao nhất, vận tốc tức thời bằng 0 nhưng gia tốc vẫn hướng xuống.',answer:true,explanation:'Trọng lực tiếp tục tác dụng tại điểm cao nhất nên gia tốc vẫn bằng g hướng xuống.'},
   {id:'d',text:'Chọn chiều lên là dương, trong giai đoạn bóng đi xuống vận tốc và gia tốc trái dấu.',answer:false,explanation:'Khi đi xuống, v<0 và a=−g<0: chúng cùng dấu và bóng nhanh dần.'}
  ]
 },
 '10-kinematics-q2': {
  prompt:'Một vật chuyển động thẳng; học sinh dùng đồ thị x–t và v–t để phân tích chuyển động. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Độ dốc của đồ thị x–t tại một thời điểm biểu thị vận tốc tức thời.',answer:true,explanation:'Vận tốc tức thời là tốc độ biến thiên của tọa độ theo thời gian.'},
   {id:'d',text:'Diện tích đại số dưới đồ thị x–t bằng độ dịch chuyển.',answer:false,explanation:'Độ dịch chuyển được xác định từ diện tích dưới đồ thị v–t, không phải x–t.'}
  ]
 },
 '10-projectile-q2': {
  prompt:'Một vật được ném từ mặt đất và rơi về cùng độ cao, bỏ qua lực cản không khí. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Thành phần vận tốc theo phương ngang không đổi trong suốt chuyển động.',answer:true,explanation:'Không có lực theo phương ngang trong mô hình nên gia tốc ngang bằng 0.'},
   {id:'d',text:'Thành phần vận tốc theo phương thẳng đứng không đổi trong suốt chuyển động.',answer:false,explanation:'Trọng lực tạo gia tốc hướng xuống nên thành phần vận tốc đứng thay đổi.'}
  ]
 },
 '10-forces-q2': {
  version:3,
  prompt:'Một vật chịu đồng thời hai lực vuông góc có độ lớn 6 N và 8 N. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Độ lớn hợp lực bằng 10 N.',answer:true,explanation:'Hai lực vuông góc nên hợp lực có độ lớn √(6²+8²)=10 N.'},
   {id:'d',text:'Hợp lực vuông góc với cả hai lực thành phần.',answer:false,explanation:'Hợp lực có hình chiếu khác 0 theo cả hai hướng lực thành phần nên không vuông góc với chúng.'}
  ],
  level:'vận dụng'
 },
 '10-equilibrium-q2': {
  prompt:'Một xe chuyển động thẳng đều trên đường ngang; lực kéo và lực cản cân bằng nhau, các lực thẳng đứng cũng cân bằng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Tổng vectơ các lực tác dụng lên xe bằng 0.',answer:true,explanation:'Các lực ngang và thẳng đứng đều cân bằng theo giả thiết.'},
   {id:'d',text:'Xe phải đứng yên vì đang ở trạng thái cân bằng.',answer:false,explanation:'Cân bằng động cho phép vật chuyển động thẳng đều.'}
  ]
 },
 '10-friction-q2': {
  prompt:'Một thùng đang đứng yên trên sàn nhám khi người đẩy tăng dần lực theo phương ngang. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Trước khi thùng trượt, ma sát nghỉ có thể thay đổi để cân bằng lực đẩy.',answer:true,explanation:'Ma sát nghỉ tự điều chỉnh đến giới hạn cực đại khi vật còn chưa trượt.'},
   {id:'d',text:'Ngay cả khi lực đẩy bằng 0, ma sát nghỉ luôn có độ lớn μₙN.',answer:false,explanation:'Ma sát nghỉ chỉ xuất hiện với độ lớn cần thiết để chống xu hướng trượt, tối đa μₙN.'}
  ]
 },
 '10-energy-q2': {
  version:3,
  prompt:'Một vật trượt trên mặt sàn nhám dưới tác dụng của lực kéo; xét công của tất cả lực trong quãng đường chuyển động. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu tổng công của các lực dương thì động năng của vật tăng.',answer:true,explanation:'Theo định lí động năng, độ biến thiên động năng bằng tổng công.'},
   {id:'d',text:'Nếu tổng công của các lực bằng 0 thì vật bắt buộc đứng yên.',answer:false,explanation:'Tổng công bằng 0 chỉ cho động năng cuối bằng động năng đầu; vật có thể chuyển động với tốc độ khác 0.'}
  ]
 },
 '10-power-q2': {
  version:3,
  prompt:'Hai học sinh nâng cùng một vật lên cùng độ cao; học sinh thứ nhất hoàn thành công trong nửa thời gian. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu công thực hiện như nhau, công suất trung bình của học sinh thứ nhất gấp đôi.',answer:true,explanation:'Công suất trung bình bằng công chia thời gian.'},
   {id:'d',text:'Công suất tức thời của một lực chỉ phụ thuộc độ lớn lực, không phụ thuộc vận tốc điểm đặt lực.',answer:false,explanation:'Công suất tức thời là tích vô hướng F⃗·v⃗ nên phụ thuộc cả vận tốc và góc giữa lực với vận tốc.'}
  ],
  level:'vận dụng'
 },
 '10-kinetic-q2': {
  prompt:'Một vật được nâng lên cao trong trọng trường; chọn mốc thế năng tùy ý và xét trường hợp có ma sát. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu chọn mốc thế năng tại vị trí vật đang xét thì thế năng tại đó bằng 0.',answer:true,explanation:'Giá trị thế năng phụ thuộc mốc được chọn.'},
   {id:'d',text:'Đổi mốc thế năng làm thay đổi độ biến thiên thế năng giữa hai vị trí.',answer:false,explanation:'Đổi mốc cộng cùng một hằng số vào các giá trị, không làm đổi hiệu thế năng.'}
  ]
 },
 '10-momentum-q2': {
  prompt:'Hai xe va chạm trong một hệ cô lập theo phương thẳng; lực ngoài trong thời gian va chạm không đáng kể. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Tổng động lượng của hệ hai xe được bảo toàn trong va chạm.',answer:true,explanation:'Động lượng toàn hệ bảo toàn khi xung lượng ngoại lực không đáng kể.'},
   {id:'d',text:'Động lượng của từng xe riêng lẻ luôn được bảo toàn trong va chạm.',answer:false,explanation:'Các xe tác dụng lực lên nhau nên động lượng từng xe có thể thay đổi.'}
  ]
 },
 '10-circular-q2': {
  prompt:'Một xe chạy đều trên đường tròn bán kính không đổi. Đánh giá các nhận định về vận tốc và gia tốc của xe.',
  statements:[
   {id:'c',text:'Gia tốc hướng tâm vuông góc với vận tốc tức thời.',answer:true,explanation:'Vận tốc tiếp tuyến còn gia tốc hướng vào tâm đường tròn.'},
   {id:'d',text:'Lực hướng tâm luôn là một loại lực mới, tách biệt với các lực tương tác.',answer:false,explanation:'“Lực hướng tâm” là hợp lực hướng tâm do các lực thực tế tạo nên.'}
  ]
 },
 '10-deformation-q2': {
  prompt:'Một lò xo được kéo trong giới hạn đàn hồi tuyến tính và đồ thị lực–độ biến dạng là đường thẳng qua gốc. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Trong miền này, tăng lực kéo gấp đôi thì độ biến dạng tăng gấp đôi.',answer:true,explanation:'Định luật Hooke cho F tỉ lệ thuận với độ biến dạng trong miền tuyến tính.'},
   {id:'d',text:'Độ dốc của đồ thị F theo độ biến dạng có đơn vị N/m.',answer:true,explanation:'Độ dốc k=ΔF/Δℓ có đơn vị N/m.'}
  ]
 },
 '11-osc-q2': {
  prompt:'Một vật dao động điều hòa trên trục thẳng, với vị trí cân bằng tại x=0. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Khi vật qua vị trí cân bằng, gia tốc bằng 0 và tốc độ đạt cực đại.',answer:true,explanation:'Từ x=Acos(ωt+φ) suy ra a=−ω²x và v²=ω²(A²−x²); tại x=0, a=0 và |v|=ωA đạt cực đại.'},
   {id:'d',text:'Ở biên dao động, vận tốc bằng 0 và độ lớn gia tốc đạt cực đại.',answer:true,explanation:'Ở biên |x|=A, v=0 và |a|=ω²A.'}
  ]
 },
 '11-osc-energy-q2': {
  version:3,
  prompt:'Một con lắc lò xo nằm ngang dao động lí tưởng, chọn thế năng bằng 0 tại vị trí cân bằng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Khi vật qua vị trí cân bằng, động năng bằng cơ năng.',answer:true,explanation:'Tại cân bằng thế năng theo mốc đã chọn bằng 0.'},
   {id:'d',text:'Khi độ lớn li độ bằng nửa biên độ, động năng bằng thế năng.',answer:false,explanation:'Tại |x|=A/2, thế năng bằng kA²/8=W/4, còn động năng bằng 3W/4, nên không bằng nhau.'}
  ]
 },
 '11-damping-q2': {
  version:3,
  prompt:'Một hệ dao động có lực cản; muốn khảo sát cộng hưởng cần thêm ngoại lực tuần hoàn. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Lực cản làm cơ năng dao động chuyển hóa một phần thành nội năng.',answer:true,explanation:'Lực cản làm giảm cơ năng cơ học của hệ.'},
   {id:'d',text:'Biên độ cộng hưởng không phụ thuộc độ cản của hệ.',answer:false,explanation:'Độ cản ảnh hưởng rõ đến độ cao và độ rộng của đỉnh cộng hưởng.'}
  ]
 },
 '11-wavelength-q2': {
  version:3,
  prompt:'Một sóng ngang tuần hoàn truyền trên cùng một sợi dây với tốc độ không đổi; tần số nguồn được tăng lên. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Tích fλ bằng tốc độ truyền sóng trong mô hình này.',answer:true,explanation:'Quan hệ sóng tuần hoàn là v=fλ.'},
   {id:'d',text:'Các phần tử dây chuyển động dọc theo dây cùng với tốc độ truyền sóng.',answer:false,explanation:'Trong mô hình sóng ngang trên dây, các phần tử dao động quanh vị trí cân bằng, còn trạng thái dao động lan dọc dây.'}
  ]
 },
 '11-standing-q2': {
  prompt:'Một sợi dây căng có hai đầu cố định và đang dao động ở một mode sóng dừng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Hai đầu dây cố định là các nút sóng.',answer:true,explanation:'Đầu dây không dịch chuyển nên biên độ dao động tại đó bằng 0.'},
   {id:'d',text:'Khoảng cách giữa một nút và bụng kề nó bằng λ/2.',answer:false,explanation:'Khoảng cách nút–bụng kề là λ/4; hai nút kề cách nhau λ/2.'}
  ]
 },
 '11-interf-q2': {
  version:3,
  prompt:'Hai nguồn sóng kết hợp, dao động cùng pha, tạo giao thoa trên mặt nước. Đánh giá các nhận định.',
  replacements:{
   a:{id:'a',text:'Với hai nguồn cùng pha, hai sóng đến một điểm cách đều hai nguồn có thể tăng cường nhau.',answer:true,explanation:'Hiệu đường đi bằng 0 nên độ lệch pha do truyền sóng bằng 0.'}
  },
  statements:[
   {id:'c',text:'Tại điểm có hiệu đường đi bằng số bán nguyên lần bước sóng, hai sóng đến ngược pha.',answer:true,explanation:'Độ lệch pha do đường đi là bội lẻ của π.'},
   {id:'d',text:'Hai sóng đến ngược pha luôn triệt tiêu hoàn toàn, kể cả khi biên độ của chúng khác nhau.',answer:false,explanation:'Khi ngược pha, biên độ tổng bằng |A₁−A₂|; chỉ bằng 0 nếu A₁=A₂.'}
  ]
 },
 '11-field-q2': {
  prompt:'Một điện tích thử dương được đặt tại điểm trong điện trường do các điện tích nguồn tạo ra. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Vectơ cường độ điện trường cùng hướng lực điện tác dụng lên điện tích thử dương.',answer:true,explanation:'Theo định nghĩa, E⃗=F⃗/q với q dương.'},
   {id:'d',text:'Đơn vị N/C và V/m của cường độ điện trường không tương đương.',answer:false,explanation:'Hai đơn vị tương đương vì 1 V/m = 1 N/C.'}
  ]
 },
 '11-potential-q2': {
  prompt:'Trong điện trường tĩnh, quy ước UAB=VA−VB và xét sự biến thiên điện thế theo chiều đường sức. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Điện thế là đại lượng vô hướng.',answer:true,explanation:'Điện thế tại điểm có giá trị đại số, không có phương chiều.'},
   {id:'d',text:'Vectơ điện trường hướng về phía điện thế cao hơn.',answer:false,explanation:'Điện trường hướng theo chiều điện thế giảm nhanh nhất.'}
  ]
 },
 '11-capacitor-q2': {
  prompt:'Một tụ điện có điện dung cố định được nạp rồi ngắt khỏi nguồn; xem tụ lí tưởng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Điện tích trên tụ liên hệ với hiệu điện thế theo Q=CU.',answer:true,explanation:'Đây là định nghĩa điện dung của tụ trong mô hình tuyến tính.'},
   {id:'d',text:'Điện dung của tụ lí tưởng tăng lên chỉ vì nạp thêm điện tích.',answer:false,explanation:'Điện dung do cấu tạo và môi trường điện môi quyết định, không do lượng điện tích nạp.'}
  ]
 },
 '11-current-q2': {
  version:3,
  prompt:'Một học sinh đo dòng qua điện trở thuần bằng ampe kế và đo hiệu điện thế hai đầu điện trở bằng vôn kế. Đánh giá các nhận định.',
  replacements:{
   b:{id:'b',text:'Mắc ampe kế song song với điện trở để đo dòng qua điện trở.',answer:false,explanation:'Ampe kế được mắc nối tiếp với nhánh cần đo; mắc song song có thể gây dòng rất lớn.'}
  },
  statements:[
   {id:'c',text:'Vôn kế cần mắc song song với điện trở để đo hiệu điện thế giữa hai đầu điện trở.',answer:true,explanation:'Hai đầu vôn kế nối vào đúng hai nút của điện trở nên đo hiệu điện thế giữa hai nút đó.'},
   {id:'d',text:'Quan hệ I=U/R với R cố định áp dụng cho mọi linh kiện ở mọi điều kiện.',answer:false,explanation:'Định luật Ohm dạng này cần phần tử ohmic và điện trở gần như không đổi.'}
  ]
 },
 '11-electric-power-q2': {
  prompt:'Một điện trở thuần được mắc vào nguồn điện áp không đổi; thiết bị 60 W hoạt động một giờ. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Thiết bị 60 W dùng năng lượng 0,06 kWh trong một giờ nếu công suất giữ nguyên.',answer:true,explanation:'A=𝒫t=0,06 kW×1 h=0,06 kWh.'},
   {id:'d',text:'Giữ U không đổi mà tăng R gấp đôi thì công suất điện trở tăng gấp đôi.',answer:false,explanation:'Với U không đổi, 𝒫=U²/R nên công suất giảm còn một nửa.'}
  ],
  level:'vận dụng'
 },
 '11-source-q2': {
  version:3,
  prompt:'Một nguồn một chiều có suất điện động ℰ và điện trở trong r > 0, đang cấp dòng cho tải thuần trở R > 0. Đánh giá các nhận định.',
  replacements:{
   a:{id:'a',text:'Khi nguồn đang phát điện qua tải, điện áp hai cực nhỏ hơn suất điện động.',answer:true,explanation:'Với I>0 và r>0, độ sụt áp trong nguồn Ir làm U=ℰ−Ir<ℰ.'}
  },
  statements:[
   {id:'c',text:'Khi nguồn đang phát điện, điện áp hai cực U=ℰ−Ir.',answer:true,explanation:'Một phần suất điện động tạo độ sụt áp Ir bên trong nguồn.'},
   {id:'d',text:'Giữ ℰ và r không đổi, tăng R tải làm dòng mạch tăng.',answer:false,explanation:'I=ℰ/(R+r), nên tăng R làm dòng giảm.'}
  ],
  level:'vận dụng'
 },
 '11-circuit-q2': {
  prompt:'Hai điện trở thuần được mắc lần lượt thành mạch nối tiếp và mạch song song với nguồn lí tưởng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Trong mạch nối tiếp, cường độ dòng điện qua các điện trở bằng nhau.',answer:true,explanation:'Mạch nối tiếp chỉ có một đường đi của dòng điện.'},
   {id:'d',text:'Trong mạch song song, điện trở tương đương bằng tổng các điện trở nhánh.',answer:false,explanation:'Các nghịch đảo điện trở nhánh cộng lại; điện trở tương đương nhỏ hơn từng nhánh dương.'}
  ]
 },
 '11-lens-extension-q2': {
  version:3,
  prompt:'Một vật thật đặt trong tiêu cự của thấu kính hội tụ mỏng; dùng quy ước dấu đã nêu trong bài. Đánh giá các nhận định.',
  replacements:{
   a:{id:'a',text:'Ảnh do vật trong tiêu cự tạo ra là ảnh ảo và cùng chiều với vật.',answer:true,explanation:'Các tia ló phân kì; đường kéo dài của chúng tạo ảnh ảo cùng chiều với vật.'}
  },
  statements:[
   {id:'c',text:'Các tia ló xuất phát từ cùng một điểm của vật là chùm tia phân kì.',answer:true,explanation:'Vật ở trong tiêu cự nên thấu kính chưa đủ làm chùm tia hội tụ; chỉ đường kéo dài của các tia ló gặp nhau, tạo ảnh ảo lớn hơn vật.'},
   {id:'d',text:'Có thể hứng ảnh ảo này trên màn đặt tại vị trí ảnh.',answer:false,explanation:'Ảnh ảo không phải nơi các tia sáng thật sự hội tụ nên không hứng được trên màn.'}
  ]
 },
 '11-gravity-elective-q2': {
  prompt:'Hai khối lượng điểm dương giữ nguyên, khoảng cách giữa hai tâm được tăng gấp đôi. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Lực hấp dẫn tỉ lệ thuận với tích hai khối lượng khi khoảng cách cố định.',answer:true,explanation:'Theo F=Gm₁m₂/r², tăng một khối lượng gấp đôi làm lực tăng gấp đôi.'},
   {id:'d',text:'Lực hấp dẫn giữa hai khối lượng dương có thể là lực đẩy.',answer:false,explanation:'Tương tác hấp dẫn giữa các khối lượng dương là lực hút.'}
  ],
  level:'vận dụng'
 },
 '12-thermal-q2': {
  prompt:'Với khí kín, dùng quy ước ΔU=A+Q, trong đó A và Q dương khi khí nhận công và nhận nhiệt. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu khí giãn nở đoạn nhiệt và thực hiện công thì ΔU âm.',answer:true,explanation:'Đoạn nhiệt có Q=0; khí thực hiện công nên A<0 và ΔU=A.'},
   {id:'d',text:'Nếu khí vừa nhận công vừa nhận nhiệt thì nội năng tăng theo quy ước này.',answer:true,explanation:'Khi A>0 và Q>0, ΔU=A+Q>0.'}
  ]
 },
 '12-temperature-q2': {
  version:3,
  prompt:'Một nhiệt độ t được đổi sang nhiệt độ tuyệt đối T trước khi dùng trong định luật khí. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'T(K)=t(°C)+273,15.',answer:true,explanation:'Đây là phép đổi giữa hai thang nhiệt độ.'},
   {id:'d',text:'Một vật có nhiệt độ Celsius âm thì nhiệt độ kelvin của vật đó cũng phải âm.',answer:false,explanation:'Ví dụ −10 °C tương ứng 263,15 K, vẫn dương vì hai thang có mốc 0 khác nhau.'}
  ]
 },
 '12-phase-q2': {
  version:3,
  prompt:'Một mẫu chất tinh khiết đang nóng chảy ở áp suất không đổi, còn đồng thời pha rắn và lỏng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Trong mô hình cân bằng, nhiệt độ có thể giữ không đổi trong khi phần chất lỏng tăng.',answer:true,explanation:'Nhiệt cung cấp dùng cho chuyển pha ở nhiệt độ nóng chảy.'},
   {id:'d',text:'Với cùng nhiệt nóng chảy riêng, làm nóng chảy khối lượng gấp đôi cần nhiệt lượng gấp đôi.',answer:true,explanation:'Trong riêng giai đoạn chuyển pha ở nhiệt độ nóng chảy, Q=λm nên Q tỉ lệ thuận với khối lượng đã tan.'}
  ]
 },
 '12-specific-heat-q2': {
  prompt:'Một vật không chuyển pha, có nhiệt dung riêng gần như không đổi trong khoảng khảo sát. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Giữ m và c không đổi, tăng nhiệt lượng gấp đôi thì độ tăng nhiệt độ gấp đôi.',answer:true,explanation:'Từ Q=mcΔT suy ra ΔT tỉ lệ với Q khi m,c cố định.'},
   {id:'d',text:'Nhiệt dung riêng c tăng lên chỉ vì lấy mẫu chất có khối lượng lớn hơn.',answer:false,explanation:'c là tính chất riêng của chất trong điều kiện xác định; nhiệt dung của vật là mc.'}
  ],
  level:'vận dụng'
 },
 '12-calorimetry-q2': {
  version:3,
  prompt:'Hai lượng nước ban đầu ở nhiệt độ khác nhau được trộn trong bình cách nhiệt; bỏ qua nhiệt dung bình. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Với cùng chất lỏng, nhiệt độ cân bằng là trung bình có trọng số theo khối lượng.',answer:true,explanation:'Cùng c nên trọng số nhiệt dung tỉ lệ với khối lượng.'},
   {id:'d',text:'Giữ nhiệt độ ban đầu và khối lượng phần nước nóng, tăng khối lượng phần nước lạnh sẽ làm nhiệt độ cân bằng tăng.',answer:false,explanation:'Trọng số của phần nước lạnh tăng nên nhiệt độ cân bằng dịch về nhiệt độ thấp hơn của phần nước lạnh.'}
  ],
  level:'vận dụng'
 },
 '12-isothermal-q2': {
  version:3,
  prompt:'Một lượng khí lí tưởng cố định biến đổi đẳng nhiệt qua các trạng thái cân bằng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Tích pV không đổi trong quá trình đẳng nhiệt này.',answer:true,explanation:'Từ pV=nRT với n và T không đổi.'},
   {id:'d',text:'Đồ thị p theo V là đường thẳng trong toàn miền quá trình.',answer:false,explanation:'Vì p tỉ lệ nghịch V, đồ thị đẳng nhiệt là nhánh hyperbol.'}
  ]
 },
 '12-isochoric-q2': {
  version:3,
  prompt:'Một bình cứng kín chứa lượng khí lí tưởng cố định được nung nóng từ T₁ đến T₂, cả hai tính bằng kelvin. Đánh giá các nhận định.',
  replacements:{
   a:{id:'a',text:'Nếu T₂>T₁ thì áp suất cuối p₂ lớn hơn áp suất đầu p₁.',answer:true,explanation:'Với lượng khí và thể tích không đổi, p/T không đổi nên p tăng khi T tăng.'}
  },
  statements:[
   {id:'c',text:'Ở thể tích không đổi, áp suất tỉ lệ thuận với nhiệt độ tuyệt đối.',answer:true,explanation:'Từ pV=nRT với V,n cố định suy ra p/T không đổi.'},
   {id:'d',text:'Khi nung nóng trong bình cứng này, thể tích khí tăng tỉ lệ với nhiệt độ tuyệt đối.',answer:false,explanation:'Bình cứng giữ thể tích không đổi; quan hệ V/T không đổi thuộc quá trình đẳng áp của lượng khí cố định, không phải quá trình đang xét.'}
  ]
 },
 '12-magnet-q2': {
  prompt:'Một hạt điện tích chuyển động trong từ trường đều và chỉ chịu lực từ Lorentz. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Lực từ vuông góc vận tốc nên không làm thay đổi động năng của hạt.',answer:true,explanation:'Công suất tức thời F⃗·v⃗ bằng 0.'},
   {id:'d',text:'Khi vận tốc song song với từ trường, lực từ đạt cực đại.',answer:false,explanation:'F=|q|vB|sinα| bằng 0 khi α=0.'}
  ]
 },
 '12-induction-q2': {
  version:3,
  prompt:'Một cuộn dây có N vòng cùng liên kết từ thông; suất điện động cảm ứng phụ thuộc tốc độ biến thiên từ thông. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu cùng độ biến thiên từ thông mỗi vòng xảy ra trong thời gian ngắn hơn thì độ lớn suất điện động trung bình lớn hơn.',answer:true,explanation:'|ℰ|=N|ΔΦ|/Δt.'},
   {id:'d',text:'Suất điện động cảm ứng trung bình trong một khoảng luôn bằng suất điện động tức thời tại mọi thời điểm trong khoảng đó.',answer:false,explanation:'Nếu tốc độ biến thiên từ thông thay đổi, −NΔΦ/Δt không bằng −NdΦ/dt tại mọi thời điểm.'}
  ],
  level:'vận dụng'
 },
 '12-magnetic-force-q2': {
  version:3,
  prompt:'Một đoạn dây thẳng mang dòng điện đặt trong từ trường đều; góc α là góc giữa dòng điện và B. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Độ lớn lực từ cực đại khi α=90°.',answer:true,explanation:'F=BIl|sinα| đạt cực đại khi |sinα|=1.'},
   {id:'d',text:'Nếu đồng thời đảo chiều dòng điện và từ trường thì vectơ lực từ giữ nguyên.',answer:true,explanation:'Hai phép đổi dấu trong Iℓ⃗×B⃗ triệt tiêu nhau, nên vectơ lực giữ nguyên.'}
  ]
 },
 '12-atom-q2': {
  version:3,
  prompt:'Một hạt nhân có số khối A và số proton Z; xét các đồng vị của cùng một nguyên tố. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Số neutron của hạt nhân bằng A−Z.',answer:true,explanation:'A=Z+N nên N=A−Z.'},
   {id:'d',text:'Khối lượng hạt nhân liên kết bằng đúng tổng khối lượng các nucleon tự do tạo nên nó.',answer:false,explanation:'Hạt nhân liên kết có độ hụt khối dương; khối lượng nhỏ hơn tổng các nucleon tự do, với Wlk=Δmc².'}
  ]
 },
 '12-half-life-q2': {
  prompt:'Một mẫu lớn gồm đồng vị phóng xạ có chu kì bán rã T₁/₂; xét số hạt chưa phân rã theo giá trị kì vọng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Sau một chu kì bán rã, số hạt chưa phân rã kì vọng còn một nửa ban đầu.',answer:true,explanation:'Theo N(t)=N₀·2^(−t/T₁/₂), tại t=T₁/₂ thì N=N₀/2.'},
   {id:'d',text:'Chu kì bán rã tăng lên khi ban đầu lấy lượng mẫu lớn hơn.',answer:false,explanation:'Chu kì bán rã là đặc trưng của đồng vị, không phụ thuộc lượng mẫu.'}
  ],
  level:'vận dụng'
 },
 '12-nuclear-q2': {
  version:3,
  prompt:'Một nguồn phóng xạ ion hóa được đánh giá theo hoạt độ và cần bảo vệ phù hợp với loại bức xạ. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Nếu số hạt chưa phân rã giảm một nửa còn hằng số phân rã không đổi, hoạt độ cũng giảm một nửa.',answer:true,explanation:'H=λN nên H tỉ lệ thuận với N khi λ không đổi.'},
   {id:'d',text:'Chỉ biết hoạt độ Bq là đủ để suy ra liều hấp thụ của người đứng gần nguồn.',answer:false,explanation:'Liều còn phụ thuộc loại bức xạ, hình học, thời gian, che chắn và nhiều yếu tố khác.'}
  ]
 },
 '12-ac-elective-q2': {
  version:3,
  prompt:'Một điện áp hình sin có biên độ U₀ > 0 và giá trị hiệu dụng U; so sánh với dạng sóng không hình sin. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Với sóng sin thuần, U₀=√2U.',answer:true,explanation:'Giá trị hiệu dụng của sóng sin là U₀/√2.'},
   {id:'d',text:'Sóng vuông đối xứng chỉ nhận hai mức +U₀ và −U₀ có giá trị hiệu dụng bằng U₀/√2.',answer:false,explanation:'Bình phương điện áp luôn bằng U₀² nên căn bậc hai của trung bình bình phương bằng U₀, không phải U₀/√2.'}
  ]
 },
 '12-quantum-elective-q2': {
  version:3,
  prompt:'Chiếu ánh sáng đơn sắc lên kim loại trong mô hình photon một-photon; xét tần số và cường độ chùm sáng. Đánh giá các nhận định.',
  statements:[
   {id:'c',text:'Giữ tần số, tăng cường độ làm tăng số photon tới mỗi giây nhưng không đổi năng lượng mỗi photon.',answer:true,explanation:'Năng lượng mỗi photon là hf; cường độ liên quan số photon trong một khoảng thời gian.'},
   {id:'d',text:'Giữ tần số lớn hơn ngưỡng và công thoát không đổi, tăng cường độ làm động năng ban đầu cực đại của electron quang điện tăng.',answer:false,explanation:'Wđmax=hf−A chỉ phụ thuộc tần số và công thoát trong mô hình một photon; tăng cường độ làm tăng số photon, không tăng năng lượng mỗi photon.'}
  ]
 }
});
