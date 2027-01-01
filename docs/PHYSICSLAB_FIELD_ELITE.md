# PhysicsLab 4.1: Field Elite

Ngày: 2027-01-01. Trang: https://physicslab-edulab.pages.dev/#/field

Bản 4.1 không thêm buồng hay hiện tượng mới. Nó làm sâu bốn việc trên PhysicsLab Field có sẵn: hình ảnh dụng cụ, thao tác, phép đo so sánh, và trình diễn trước hội đồng.

Tài liệu đi kèm: [chuẩn bị ngày thi](PHYSICSLAB_FIELD_CONTEST_GUIDE.md), [kiến trúc](PHYSICSLAB_FIELD_ARCHITECTURE.md), [kiểm chứng khoa học](PHYSICSLAB_FIELD_SCIENTIFIC_VALIDATION.md).

## 1. Điểm yếu của bản 4.0

Nhận ra khi xem ảnh chụp thật của cả ba buồng ở 1536 × 864, sáng và tối.

| Điểm yếu | Hậu quả |
| --- | --- |
| Vật đứng trên bàn không có bóng tiếp xúc, bốn cột trống không có công dụng | Cảnh giống một bản thử 3D |
| Trụ đỡ điện tích bằng kim loại | Sai về vật lí: trụ dẫn điện không giữ được điện tích |
| Đầu dò không nối với đồng hồ, vành cuộn dây sáng màu, mặt đồng hồ nhạt | Không rõ dụng cụ nào đo cái gì |
| Góc nhìn chung cho mọi hiện tượng | Khó thấy quỹ đạo là đường tròn |
| Khảo sát chỉ có số đo của lần đang xem | Học sinh không so được hai lần thí nghiệm |
| Khám phá mở đầu bằng lời dẫn chung | Không rõ phải làm gì trước |
| Chuỗi trình diễn không có lời gợi ý cho người nói | Người trình bày phải thuộc lòng |

## 2. Hình ảnh

Dụng cụ dựng lại bằng Blender từ [`build-field-kit.py`](../scripts/blender/build-field-kit.py): 80 lưới, 71 368 tam giác, 1,67 MB.

- Khung sau có thước khắc cm. Trụ điện tích bằng ebonit và sứ cách điện. Đầu dò có dây nối vào đồng hồ.
- Cuộn dây có lõi phenolic tối màu, đế chia độ có số, kẹp và phích cắm. Bản cực là lưới thưa nên vẫn thấy hạt bay bên trong. Bộ phóng có thanh trượt, rút ra khi hạt đã bay.
- Đồng hồ có mặt kính, cọc nối, vít chỉnh không.
- Bóng tiếp xúc tính trong không gian màn hình ([`contact.js`](../src/field/stage/contact.js)), bật ở mức Cao và Vừa. Ánh sáng phòng chụp, nền sáng và tối riêng.

Đường sức, vectơ, mặt cắt và nhãn vẫn được vẽ khác hẳn vật thật. Đường sức đứng yên; mọi chuyển động trên màn hình đều lấy từ nghiệm của mô hình.

### Trước và sau

Ảnh chụp từ ứng dụng thật, cùng góc máy. Trái là 4.0, phải là 4.1.

![Buồng điện trường và buồng hạt, nhìn gần](field/elite-close.webp)

![Toàn trang, buồng điện trường nền sáng và buồng từ trường nền tối](field/elite-pages.webp)

![Chín bước trình diễn ở 1536 × 864](field/elite-tour.webp)

Video: [`field/elite-demo.webm`](field/elite-demo.webm), quay màn hình trang thật, điều khiển bằng chuột. Vòng tròn nhỏ đánh dấu vị trí chuột vì cách quay này không ghi con trỏ.

## 3. Thao tác

- Vùng bắt chuột 26 px, cảm ứng 38 px. Có vòng báo khi rê chuột, khi đang kéo hiện toạ độ hoặc góc.
- Khi kéo vật, máy quay đứng yên. Nhãn số đo không che vật đang kéo.
- Mỗi buồng có góc nhìn riêng: *Nơi đo*, *Mặt cắt*, *Ngược chiều B* (thấy quỹ đạo là đường tròn), *Ngang với B* (thấy bước xoắn). *Góc chuẩn* hoặc phím `0` đưa về góc ban đầu. Máy quay không tự xoay.

### Khám phá

Cả 17 hiện tượng đi theo một nhịp: một câu hỏi để đoán, một việc làm thử, một điều quan sát, một lời giải thích ngắn. Vòng chỉ chỗ cho biết phải kéo gì. Lời quan sát chỉ hiện sau khi học sinh đã làm. Thước và sổ thí nghiệm không có ở chế độ này.

## 4. Khảo sát

### So sánh A và B

1. Bấm *Giữ làm A*. 2. Đổi một thông số. 3. Chạy lại.

Bảng cho biết thông số nào đổi, thông số nào giữ, số đo của A và B, tỉ số B/A. Nếu chỉ một thông số đổi, máy nêu quan hệ tỉ lệ cần kiểm tra và so với số đo. Nếu nhiều thông số đổi cùng lúc, máy nói rõ là chưa kết luận được. Trên cảnh, lần A hiện màu xám; trên đồ thị điện trường và từ trường, lần A là nét đứt.

Ví dụ đo thật: H⁺, v₀ = 2,00·10⁵ m/s, B đổi từ 55,0 lên 80,0 mT. Bán kính từ 3,80 xuống 2,61 cm, tỉ số 0,688, bằng 55/80.

### Dụng cụ đo

| Dụng cụ | Cách đo |
| --- | --- |
| Đầu dò | E, V, lực lên q₀ hoặc B tại đúng vị trí đầu dò |
| Thước | khoảng cách từ đầu dò tới nguồn, bán kính quỹ đạo |
| Bán kính | tính từ các điểm hạt đã đi qua, cần ít nhất nửa vòng |
| Chu kì | thời gian quay đủ một vòng của đường đã bay |
| Tốc độ, động năng | từ vận tốc tức thời |

Bán kính và chu kì *đo được* tách khỏi giá trị *tính* bằng công thức. Chưa đủ dữ liệu thì máy báo còn thiếu gì, không điền số thay. Số hiển thị có ba chữ số có nghĩa, tệp CSV có bốn. Độ lệch bán kính lớn nhất so với r = mv/(|q|B) là 0,006 % trên 36 cấu hình (4 loại hạt, 3 tốc độ, 4 giá trị B, lấy các quỹ đạo nằm gọn trong buồng). Chạy lại cùng cấu hình cho kết quả giống hệt.

### Sổ thí nghiệm

Lưu hiện tượng, thông số, số đo, nhận xét, thời gian và cặp A/B, tối đa 60 mục, tải được CSV. Khoá lưu là `physicslab.field.v1`, tách khỏi ba kho cũ. Dữ liệu hỏng hoặc khác phiên bản không bị ghi đè. Bản sao lưu ở trang Công cụ nay gồm cả sổ này; khôi phục một bản sao cũ không có sổ thì sổ hiện tại giữ nguyên.

## 5. Chín nhiệm vụ

Mỗi nhiệm vụ có thêm bước *Đo và đối chiếu*: học sinh ghi hai lần đo, máy đặt cạnh điều đã dự đoán. Số đo lấy từ thí nghiệm của học sinh.

| Nhiệm vụ | Hai lần đo |
| --- | --- |
| Điện trường chỉ về đâu? | cách điện tích 5 cm và 10 cm |
| Cộng hai điện trường | q₂ dương và q₂ âm |
| Điện trường và lực điện | q₀ dương và q₀ âm |
| Dự đoán đường bay * | H⁺ và H⁻ |
| Hạt nặng hơn bay thế nào? * | H⁺ và D⁺ |
| Bay nhanh hơn có quay nhanh hơn? * | v₀ = 1,5·10⁵ và 3·10⁵ m/s |
| Điện trường hay từ trường? * | v₀ = 3·10⁵ và 2·10⁵ m/s |
| Công của lực điện | E = 2 và 4 kV/m |
| Khi công thức không còn đúng * | trường thật và trường đều |

\* Lực từ lên hạt mang điện là phần mở rộng, ngoài SGK Vật lí 12 Kết nối tri thức. Trang ghi rõ điều này.

Đã sửa lời ở hai nhiệm vụ: nhiệm vụ 5 nhắc tới một nút không còn, nhiệm vụ 7 gợi ý hạt chạm bản trong khi mô hình cho thấy hạt chạm thành buồng. **Chưa có giáo viên thẩm định chín nhiệm vụ.**

## 6. Trình diễn

Chín bước, mỗi bước tự đặt lại toàn bộ trạng thái, kể cả máy quay. Khách có thể kéo thử bất cứ lúc nào; *Làm lại bước* đưa về đúng trạng thái đầu. Bước 8 và 9 có lần A được bay thật bằng mô hình, không phải số ghi sẵn.

*Ghi chú* (phím `G`) mở cửa sổ riêng cho người trình bày: lời nói gợi ý, việc cần làm, điều cần thấy, câu hỏi hội đồng có thể hỏi kèm trả lời, căn cứ, đồng hồ, nút chuyển bước, bản in cả chín bước. Nếu trình duyệt chặn cửa sổ, ghi chú hiện trong khung bên.

## 7. Hiệu năng

Máy đo: i5-12450HX, RTX 2050, Chrome, 1920 × 1080, mức Cao, chế độ Trình chiếu. Mỗi hiện tượng chạy 6 giây: nguồn điện đổi chỗ từng khung hình, nguồn từ đổi độ mạnh, hạt bay liên tục, máy quay đổi góc mỗi giây. Thời gian GPU đo bằng `EXT_disjoint_timer_query_webgl2`.

| Hiện tượng | Khung/giây | Khung chậm nhất | GPU giữa / 95 % | CPU giữa / 95 % | Lệnh vẽ | Tam giác |
| --- | --- | --- | --- | --- | --- | --- |
| Hai điện tích trái dấu | 120 | 13,0 ms | 2,7 / 3,8 ms | 1,5 / 2,0 ms | 144 | 98 000 |
| Nam châm | 120 | 16,2 ms | 2,7 / 3,8 ms | 1,5 / 1,9 ms | 130 | 70 000 |
| Ống dây | 120 | 14,2 ms | 2,8 / 4,2 ms | 1,4 / 1,7 ms | 129 | 118 000 |
| Quỹ đạo tròn | 120 | 10,4 ms | 2,3 / 3,2 ms | 0,7 / 1,4 ms | 129 | 145 000 |
| Cân bằng hai lực | 120 | 19,4 ms | 2,2 / 3,0 ms | 0,7 / 1,4 ms | 141 | 152 000 |
| Trường thật của cuộn dây | 120 | 14,8 ms | 2,3 / 2,8 ms | 0,7 / 1,2 ms | 123 | 158 000 |

- 120 là giới hạn của màn hình. Không có khung nào quá 25 ms.
- Lệnh vẽ và tam giác tính cả lượt bóng đổ và bóng tiếp xúc, nên không so trực tiếp được với con số của bản 4.0.
- Khi bỏ giới hạn nhịp màn hình, cảnh điện trường và từ trường đạt 237 đến 289 khung/giây. Ở chế độ đó, các cảnh hạt bay có vài khung tới 70 ms. Chế độ này không xảy ra khi dùng bình thường, và nguyên nhân chưa được xác định.
- Sau 60 lần đổi nhanh buồng và chế độ: hình học 99 → 99, vân 11 → 11, chương trình 20 → 20. Sau 8 lượt vào ra trang: bộ nhớ JS 8,7 → 9,7 MB, listener 105 → 105.
- Mất và khôi phục ngữ cảnh WebGL: thí nghiệm tiếp tục với trạng thái cũ.

## 8. Ai làm gì

- **Claude**: toàn bộ mã, dụng cụ Blender, nội dung, kiểm tra và tài liệu của bản 4.1.
- **Antigravity**: không đóng góp vào bản này. Ba việc đã giao (High và Balanced) đều dừng vì hết hạn mức `429 RESOURCE_EXHAUSTED` và không tạo ra tệp nào.

## 9. Kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run check:release` trên mã phát hành | PASS, exit 0 |
| Unit test | 547/547 PASS, gồm 29 phép thử mới của bản 4.1 |
| `check:browser`, các trang cũ | 75 mục PASS |
| `check:field` | 19/19 PASS |
| `check:online` | PASS |
| Nội dung cũ | còn đủ 49 bài, 321 câu hỏi, 98 ví dụ, 14 mô phỏng, 16 thí nghiệm |

Hai lỗi tìm thấy khi kiểm tra:

- `check:browser` có lượt hỏng ở phép kéo tiêu điểm thấu kính. Ở chế độ giảm chuyển động, `base.css` đặt thời gian chuyển tiếp 0,01 ms cho mọi phần tử, nên vị trí hiển thị của tay nắm chậm một khung hình so với mô hình. Bộ kiểm tra đọc toạ độ quá sớm và nhấn chuột vào chỗ cũ. Lần sửa đầu tiên của bản 4.1 chẩn đoán chưa đủ: cách đó vẫn sai 21/60 lần đo. Cách hiện tại chờ chuyển tiếp kết thúc, sai 0/60. Mã thấu kính và điều kiện đạt không đổi.
- Mở thẳng địa chỉ trình diễn thì trang xin toàn màn hình khi người dùng chưa bấm gì, trình duyệt từ chối và ghi lỗi vào console. Nay trang chỉ xin khi có thao tác. Khi mở bằng địa chỉ, nhấn `F11`.

## 10. Production và quay lui

| Mục | Giá trị |
| --- | --- |
| Commit mã trên production | `9492912` (tag local `field-4.1.0`). Sau đó chỉ có commit tài liệu |
| Các lần đẩy | `9e3a74b` → `d6308b1` → `9492912`, tiến thẳng, không force push |
| Deployment Cloudflare Pages | `680e99a5-f0a4-4b0c-a60f-1cb63df57980`, success; tên tệp JS trùng bản build đã kiểm tra |
| PhysicsLab Field trên URL thật | `check:field` 19/19 PASS |
| Trang cũ trên URL thật | `check:browser` 75 mục PASS |
| Dữ liệu người dùng | sổ Field còn sau khi tải lại; kho Learning và Experiments không đổi khi dùng Field; tiến độ cũ còn nguyên |
| Kết nối ngoài | không có yêu cầu nào tới máy chủ khác, không có service worker |

Lần đẩy đầu `d6308b1` hỏng hai mục khi kiểm tra trên URL thật (18/19 và phép kéo thấu kính), đã sửa ở `9492912`; xem mục 9.

Quay lui:

- Nhanh nhất: Cloudflare Pages → Deployments → bản của `9e3a74b` → Rollback.
- Bằng Git: `git revert --no-edit rollback-before-elite..main` rồi push `main`. Tag `rollback-before-elite` trỏ vào `9e3a74b`.
- Dữ liệu học sinh an toàn: bản 4.0 không đọc và không xoá `physicslab.field.v1`.

## 11. Giới hạn còn lại

- Chưa có giáo viên thẩm định nhiệm vụ, lời dẫn và ghi chú trình bày.
- Chưa thử trên máy chiếu, điện thoại thật, Safari, GPU tích hợp và trình đọc màn hình. Cỡ màn hình nhỏ mới được thử bằng giả lập trong Chrome.
- Trang cần mạng ở lần mở đầu. Cách chạy không cần mạng nằm trong [tài liệu chuẩn bị ngày thi](PHYSICSLAB_FIELD_CONTEST_GUIDE.md).
- Giới hạn mô hình: xem [kiểm chứng khoa học](PHYSICSLAB_FIELD_SCIENTIFIC_VALIDATION.md).
