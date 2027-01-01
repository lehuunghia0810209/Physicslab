// Presenter notes of the nine-step demonstration: what to say, do and point at, a question a judge may ask, an honest answer, the physics behind it.
export const TOUR_NOTES = Object.freeze([
  {
    say: 'Đây là hai điện tích trái dấu, mỗi điện tích có độ lớn 5 nC. Các đường xanh cho biết hướng của điện trường tại mọi điểm.',
    act: 'Xoay nhẹ cảnh một lần để thấy đường sức nằm trong không gian, rồi bấm "Góc chuẩn".',
    see: 'Mũi tên trên đường sức đi từ quả đỏ sang quả xanh. Đầu dò cao 7 cm đọc E = 5,99 kV/m.',
    question: 'Đường sức này vẽ sẵn hay tính ra?',
    answer: 'Tính ra. Từ mỗi điện tích, chương trình đi từng bước ngắn theo hướng của E tại chỗ đó. Di chuyển điện tích thì mọi đường được tính lại. Số đường tỉ lệ với |q|.',
    basis: 'Điện trường của điện tích điểm E = k|q|/r² và nguyên lí chồng chất: E là tổng vectơ của các điện trường thành phần.'
  },
  {
    say: 'Em sẽ kéo một nguồn điện trường. Kết quả thay đổi ngay theo vị trí mới.',
    act: 'Kéo quả cầu đỏ lại gần quả cầu xanh, rồi kéo ra xa.',
    see: 'Đường sức dày lên ở khoảng giữa hai quả cầu khi chúng lại gần nhau. Số đo E ở đầu dò đổi theo.',
    question: 'Nếu kéo hai điện tích trùng nhau thì sao?',
    answer: 'Mô hình điện tích điểm cho E tăng không giới hạn khi tới tâm điện tích. Vì vậy đầu dò không báo số trong vòng 12 mm quanh tâm một điện tích.',
    basis: 'Nguyên lí chồng chất điện trường. Điện tích điểm đứng yên trong chân không.'
  },
  {
    say: 'Màu trên mặt cắt là điện thế. Đỏ là dương, xanh là âm, giữa hai đường liền nhau là 100 V.',
    act: 'Kéo đầu dò sang trái và sang phải trên mặt cắt, rồi đưa về chính giữa.',
    see: 'Ở mặt phẳng chính giữa, V = 0 nhưng E vẫn khác 0.',
    question: 'Tại sao V = 0 mà vẫn có điện trường?',
    answer: 'V là tổng đại số nên hai phần trái dấu bù nhau. E là tổng vectơ, ở đây hai phần cùng chiều nên không bù nhau. E cho biết V thay đổi nhanh thế nào, không cho biết V lớn hay nhỏ.',
    basis: 'V = Σ kq/r, mốc V = 0 ở vô cực. Đường sức luôn vuông góc với mặt đẳng thế.'
  },
  {
    say: 'Bây giờ là từ trường của một nam châm thẳng. Mỗi kim nhỏ quay theo hướng của B tại chỗ nó đứng.',
    act: 'Kéo đầu dò từ cực bắc vòng sang cực nam.',
    see: 'Kim nằm dọc theo đường sức. Mũi tên B chỉ ra xa ở cực bắc và chỉ vào ở cực nam.',
    question: 'Đường sức từ khác đường sức điện ở chỗ nào?',
    answer: 'Đường sức từ khép kín, không có điểm đầu và điểm cuối. Phần nằm bên trong nam châm không vẽ ở đây để hình dễ nhìn.',
    basis: 'Nam châm được mô hình hoá là khối nhiễm từ đều, từ dư 1,2 T, kích thước 12 × 3 × 3 cm.'
  },
  {
    say: 'Một proton bay vào vùng có từ trường đều. Mũi tên cam là lực từ, mũi tên xanh là vận tốc.',
    act: 'Bấm Dừng khi hạt đi được khoảng một phần tư vòng, rồi bấm Tiếp tục.',
    see: 'Lực luôn vuông góc với vận tốc. Tốc độ giữ 2,00·10⁵ m/s, động năng giữ 209 eV.',
    question: 'Có lực tác dụng mà sao tốc độ không tăng?',
    answer: 'Lực từ vuông góc với vận tốc nên không sinh công. Nó chỉ đổi hướng chuyển động. Phần này mở rộng ngoài SGK Vật lí 12 Kết nối tri thức.',
    basis: 'Lực từ lên hạt mang điện: F = |q|vB sin α. Công của lực từ bằng 0.'
  },
  {
    say: 'Nhìn ngược chiều từ trường, quỹ đạo là một đường tròn. Thước đo nối tâm quỹ đạo với hạt.',
    act: 'Chờ hạt bay hết một vòng, rồi chỉ vào hai dòng bán kính và chu kì.',
    see: 'Bán kính đo được 3,80 cm, chu kì 1,19 µs, trùng với công thức tới ba chữ số.',
    question: 'Đo và tính có phải cùng một công thức không?',
    answer: 'Không. Quỹ đạo được giải từng bước từ F = q(E + v × B). Bán kính đo trên vết bay đó: nửa khoảng cách giữa điểm đầu và điểm sau nửa vòng. Công thức chỉ dùng để đối chiếu.',
    basis: 'r = mv/(|q|B), T = 2πm/(|q|B). Lời giải số dùng phương pháp Boris, sai số bán kính dưới 0,01 %.'
  },
  {
    say: 'Giữ nguyên tốc độ và từ trường, chỉ đổi dấu điện tích. Mời thầy cô đoán: hạt H⁻ cong về phía nào?',
    act: 'Chờ câu trả lời. Chưa bấm Phóng.',
    see: 'Đường xám là quỹ đạo của H⁺ đã bay trước đó.',
    question: 'Ion H⁻ có thật không?',
    answer: 'Có. H⁻ là nguyên tử hiđro nhận thêm một electron. Các máy gia tốc dùng ion này. Khối lượng của nó chỉ hơn proton khoảng 0,1 %.',
    basis: 'Lực từ đổi chiều khi q đổi dấu. Bán kính phụ thuộc vào |q|.'
  },
  {
    say: 'Đây là phép so sánh có kiểm soát: lần A là H⁺, lần B là H⁻, mọi thông số khác giữ nguyên.',
    act: 'Để H⁻ bay hết một vòng, rồi chỉ vào bảng A và B.',
    see: 'Hai bán kính cùng là 3,80 cm khi làm tròn. Hạt quay theo chiều ngược lại.',
    question: 'Làm sao biết khác biệt là do dấu điện tích?',
    answer: 'Chỉ một thông số thay đổi. Nếu đổi từ hai thông số trở lên, chương trình báo ngay rằng chưa kết luận được nguyên nhân.',
    basis: 'Nguyên tắc thí nghiệm so sánh: đổi một yếu tố, giữ các yếu tố còn lại.'
  },
  {
    say: 'Lần A đã ghi với B = 55 mT. Mời thầy cô chọn một từ trường khác và đoán bán kính trước khi phóng.',
    act: 'Kéo thanh B tới giá trị giám khảo chọn, bấm Phóng, chờ nửa vòng.',
    see: 'Tỉ số B/A của bán kính khớp với tỉ số theo công thức. Ví dụ B = 110 mT thì bán kính còn một nửa, 1,90 cm.',
    question: 'Phần mềm này thay được thí nghiệm thật không?',
    answer: 'Không. Nó giúp nhìn thấy trường và thử nhiều trường hợp an toàn. Mô hình bỏ qua va chạm với khí còn lại, sai số dụng cụ và hiệu ứng tương đối tính. Muốn kiểm chứng tự nhiên vẫn cần thí nghiệm thật.',
    basis: 'r tỉ lệ nghịch với B khi m, v và q không đổi.'
  }
]);
