# PhysicsLab Field: kiểm chứng khoa học

Tài liệu này cho biết mô hình của Field đã được đối chiếu với cái gì, sai khác bao nhiêu và chỗ nào mô hình không áp dụng được. Mọi con số dưới đây đến từ lần chạy trên máy phát triển ngày 2027-01-01.

## Cách kiểm chứng

- `tests/field-oracles.test.js` (26 phép thử) do Antigravity High viết độc lập từ bản đặc tả giao diện, trong lúc engine còn đang được viết. Các phép thử so engine với nghiệm giải tích hoặc với tích phân số trực tiếp (Biot–Savart 20 000 đoạn dây, mặt nam châm chia 200 × 200). Sau đó Claude chỉ đổi hai chỗ trong file: bán kính lõi điện tích từ 8 mm thành 12 mm khi đặc tả đổi, và một tham số đầu vào của phép thử dự đoán.
- `tests/field-engine.test.js`, `tests/field-lines-3d.test.js`, `tests/field-state.test.js` do Claude viết, kiểm tra các trường hợp ở vùng biên, đường sức và trạng thái.
- `scripts/field-check.cjs` đo bán kính và chu kì trên giao diện thật, so với hằng số gõ tay.

Kết quả: toàn bộ các phép thử trên PASS.

## Điện trường và điện thế

| Nội dung | Chuẩn đối chiếu |
| --- | --- |
| Một điện tích, hai dấu | E = k\|q\|/r², cả độ lớn và hướng |
| Hai điện tích | tổng vectơ tính tay; trung điểm và mặt phẳng trung trực của lưỡng cực |
| Điện thế | E = −∇V bằng sai phân trung tâm |
| Gần tâm điện tích | dưới 12 mm engine trả về "không xác định", giao diện ghi "quá gần điện tích" |

## Từ trường

| Nguồn | Chuẩn đối chiếu | Sai số cho phép trong phép thử |
| --- | --- | --- |
| Dây thẳng dài | B = μ₀I/(2πr), quy tắc nắm tay phải | sai số số học |
| Vòng dây, trên trục | công thức giải tích | sai số số học |
| Vòng dây, ngoài trục | Biot–Savart trực tiếp | 10⁻⁶ |
| Vòng dây | div B ≈ 0, curl B ≈ 0 ngoài dây | sai phân |
| Cặp Helmholtz | B = (4/5)^(3/2) μ₀NI/R ở tâm | sai số số học |
| Ống dây | giới hạn rất dài μ₀nI; công thức ống hữu hạn ở tâm | 1 % khi L = 40R |
| Nam châm thẳng | tích phân trực tiếp hai mặt cực; giới hạn lưỡng cực ở xa; liên tục của B pháp tuyến | 10⁻⁴ |

## Chuyển động của hạt

Engine giải m dv/dt = q(E + v × B) bằng phương pháp Boris, góc quay dùng tan chính xác. Bán kính và chu kì trên màn hình được **đo từ các điểm đã bay**, không lấy từ công thức; dòng "tính:" bên dưới mới là công thức.

| Cảnh | Đo từ quỹ đạo | Công thức | Sai khác tương đối |
| --- | --- | --- | --- |
| Quỹ đạo tròn, H⁺, 2·10⁵ m/s, 55 mT | r = 3,79605 cm | 3,79626 cm | 5,7·10⁻⁵ |
| Xoắn ốc, H⁺, góc 70° | r = 2,94287 cm | 2,94304 cm | 5,7·10⁻⁵ |
| Chùm electron, 9,4·10⁶ m/s, 1 mT | r = 5,34419 cm | 5,34449 cm | 5,7·10⁻⁵ |
| Chu kì của ba cảnh trên | | 2πm/(\|q\|B) | dưới 10⁻¹⁴ |
| Thả từ nghỉ giữa hai bản, 2 kV/m | Wđ = 310 eV lúc chạm bản | qEd = 310 eV | khớp số hiển thị |
| Cân bằng hai lực, v = E/B | lệch ngang dưới 10⁻¹⁶ m sau 500 ns | 0 | |

Sai khác 5,7·10⁻⁵ của bán kính đến từ việc quỹ đạo được chia thành đoạn thẳng ngắn, nhỏ hơn nhiều so với ba chữ số hiển thị.

Các phép thử khác: động năng giữ nguyên đến 10⁻¹² sau mười chu kì trong từ trường đều; hạt trung hoà bay thẳng; đổi dấu điện tích cho quỹ đạo đối xứng; vận tốc trôi E × B đúng; sai số giảm bậc hai theo bước thời gian trong trường không đều.

## Giới hạn của mô hình

- Cơ học cổ điển. Ở 1,2·10⁷ m/s, sai khác động năng so với thuyết tương đối khoảng 0,1 %.
- Bỏ qua trọng lực, va chạm với khí, lực giữa các hạt và bức xạ của hạt có gia tốc.
- Điện trường và từ trường tĩnh. Đổi thông số thì hạt được phóng lại, vì mô hình không tính cảm ứng.
- Trường trong buồng được coi là đều, trừ khi bật "Trường thật của cuộn dây". Khi đó quỹ đạo ngoài tâm không khép kín và giao diện không đưa công thức để so.
- Điện trường giữa hai bản là đều, không có hiệu ứng mép.
- Dây thẳng được coi là dài vô hạn. Ống dây là chồng các vòng tròn, không có độ nghiêng của dây quấn.
- Trong lòng nam châm không vẽ đường sức.

## So sánh A/B và phép đo (4.1)

- `tests/field-compare.test.js`: tỉ số bán kính theo B, v₀, loại hạt và góc; E theo q và khoảng cách; B theo I, từ dư, số vòng, khoảng cách tới dây và bán kính vòng; động năng theo E khi thả từ nghỉ. Kỳ vọng lấy từ nghiệm giải tích, số đo lấy từ lần bay thật. Máy không nêu quan hệ tỉ lệ khi nhiều thông số cùng đổi.
- 36 cấu hình (4 loại hạt, 3 tốc độ, 4 giá trị B; chỉ tính quỹ đạo nằm gọn trong buồng): bán kính đo lệch công thức tối đa 5,7·10⁻⁵, chu kì dưới 10⁻¹⁴. Chạy lại cho kết quả giống hệt.
- `tests/field-guides.test.js`: điều quan sát của 17 lời dẫn, hai lần đo của 9 nhiệm vụ và 9 bước trình diễn đều được chạy lại trên mô hình.

## Những gì là minh hoạ

Đường sức, mũi tên, màu điện thế, vết bay và kích thước hạt là cách biểu diễn. Số đường sức tỉ lệ với |q|; đường sức đứng yên. Độ dài vectơ E và B trên cảnh tỉ lệ với căn bậc hai của độ lớn. Các điều này được ghi trong mục "Mô hình và giới hạn" của trang.

## Chưa kiểm chứng

- Chưa có giáo viên Vật lí duyệt 9 nhiệm vụ và lời giải thích.
- Chưa đối chiếu từng trang với bản in SGK. Lực từ lên hạt mang điện được ghi rõ là phần mở rộng so với SGK Vật lí 12 Kết nối tri thức.
- Chưa so với số liệu đo trên thiết bị thật.
