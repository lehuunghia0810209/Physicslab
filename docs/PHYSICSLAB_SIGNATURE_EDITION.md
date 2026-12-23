# PhysicsLab Signature Edition (2026-12-23)

Đợt nâng cấp đồ họa tiếp theo Digital Science Atelier. Nhận diện, bố cục trang, công thức, 49 bài học và 245 câu hỏi giữ nguyên. Phần thay đổi là dụng cụ, cảnh thí nghiệm và cách học sinh quan sát.

> Phần tiếp theo (bốn mô phỏng còn lại, va chạm, bảy câu hỏi mở): [`PHYSICSLAB_FINAL_COMPLETION.md`](PHYSICSLAB_FINAL_COMPLETION.md). Tệp này giữ nguyên số liệu lúc phát hành `1814cbe`.

## Định hướng

Dụng cụ phải giống đồ thật trong phòng thực hành, và chi tiết thêm vào phải giúp đọc hiện tượng. Mọi số đo, kim, vectơ và chuyển động vẫn vẽ trực tiếp từ mô hình tính toán. Quy tắc đầy đủ: [`DESIGN.md`](DESIGN.md).

## Ảnh trước và sau

"Trước" chụp từ production `ebe0904`, "sau" chụp từ bản này. Thư mục: [`visual-revolution/evidence/signature/`](visual-revolution/evidence/signature/).

| Ảnh | Nội dung |
| --- | --- |
| 01-trang-chu | Trang chủ, sáng và tối |
| 02-dung-cu-blender | 16 dụng cụ, bản cũ cạnh bản mới |
| 03, 04-thi-nghiem | Tám bàn thí nghiệm |
| 05, 06-mo-phong | Bảy mô phỏng |
| 07-nen-toi, 08-dien-thoai, 09-trinh-chieu | Nền tối; 390 px giả lập; trình chiếu 1366 × 768 |

## Những cải tiến chính

| Cải tiến | Trước đây thiếu gì | Đã thay đổi | Học sinh quan sát tốt hơn ở đâu |
| --- | --- | --- | --- |
| Bộ dụng cụ Blender dựng lại | Khối trơn, giống đồ chơi | Ốc, nẹp, cọc nối dây, khung cuộn dây, thanh giằng xi lanh, vành thấu kính | Nhận ra dụng cụ và chỗ nối, chỗ cầm |
| Bánh xe lăn | Bánh đứng yên khi xe chạy | Góc quay tính từ quãng đường, không trượt | Bánh quay khớp với đường đi |
| Ma sát | Lực kế bị cắt ở mép, không thấy chỗ tiếp xúc | Lực kế luôn nằm trọn trong cảnh; kính phóng to hai bề mặt, có ghi "minh họa" | Phân biệt mặt nhẵn với mặt thô, lúc nghỉ với lúc trượt |
| Lò xo dao động | Lò xo là hình vẽ phẳng, nhãn năng lượng chạy theo vật | Cuộn dây có vòng trước và vòng sau, đồng hồ pha, nhãn Wđ và Wt đứng yên | Đọc được năng lượng khi vật đang chạy |
| Công và động năng | Công chỉ là thanh số | Thêm diện tích dưới đồ thị F cos α theo s, nối với vị trí xe | Thấy công là diện tích |
| Newton, mặt phẳng nghiêng | Khó thấy vật nhanh dần | Dấu vị trí cách đều thời gian ngay trên ray và ván | Khoảng cách các dấu tăng dần |
| Sóng trên dây | Dây dày, phần tử khó theo dõi | Dây mảnh; ba phần tử đánh dấu với biên độ và chiều vận tốc | Phần tử dao động tại chỗ, còn sóng truyền đi |
| Thấu kính | Ba tia rời nhau | Tô nhạt chùm sáng giữa các tia | Thấy chùm sáng hội tụ tại B′ |
| Bàn và tường phòng thí nghiệm | Nền phẳng một màu | Mặt bàn gỗ sồi và ánh sáng tường dựng bằng Blender | Dụng cụ đứng trên bàn, có độ sâu |
| Nút "Thử lại" | Vật nhảy về chỗ cũ | Cảnh tua ngược về đầu, mỗi khung là một trạng thái đúng của mô hình | Không mất dấu vật |
| Bảng số đo | Đơn vị rơi xuống dòng dưới | Giá trị và đơn vị trên một dòng | Đọc nhanh hơn |

## 15 bàn thí nghiệm

Cả 15 bàn dùng bộ dụng cụ mới. 12 bàn canvas có thêm ánh sáng tường và nút tua ngược; bàn Hooke có tường và mặt bàn mới. Thay đổi nhiều nhất: cảm ứng, Lorentz, công và động năng, tốc độ sóng, mặt phẳng nghiêng. Bàn mạch điện và bàn khí lí tưởng chỉ đổi dụng cụ, giữ nguyên cách vẽ.

## 13 mô phỏng

Chín cảnh có thay đổi cách vẽ: Newton, ma sát, công và động năng, lò xo, sóng, mặt phẳng nghiêng, ném xiên, thấu kính, va chạm. Va chạm và ném xiên thay đổi ít. Bốn cảnh điện trường, từ trường, mạch điện và khí lí tưởng chỉ nhận dụng cụ mới và bảng số đo mới.

## Giao diện

Khung trang không đổi. Đã dọn khoảng cách, hàng nút điều khiển, bảng số đo, đồ thị, thư viện và sổ thí nghiệm. 56 ảnh thẻ được chụp lại từ cảnh thật, cả nền sáng và nền tối.

## Điện thoại và hiệu năng

Đo bằng Chromium giả lập điện thoại 390 px, CPU chậm 4 lần. Chưa đo trên máy thật.

| Cảnh | Trước (ms mỗi khung) | Sau |
| --- | --- | --- |
| Mô phỏng Newton | 25,2 | 19,6 |
| Mô phỏng ma sát | 39,1 | 37,9 |
| Mô phỏng công và động năng | 37,1 | 24,0 |
| Mô phỏng va chạm | 34,6 | **38,5 (chậm hơn)** |
| Mô phỏng lò xo | 30,3 | 23,2 |
| Mô phỏng sóng | 18,9 | 13,5 |
| Mô phỏng mặt phẳng nghiêng | 28,2 | 27,4 |
| Bàn Newton | 36,2 | 34,0 |
| Bàn công và động năng | 39,5 | 34,7 |
| Bàn cảm ứng | 45,0 | 38,6 |
| Bàn Lorentz | 44,1 | 39,9 |

Phần đứng yên của bàn thí nghiệm chỉ vẽ một lần rồi giữ lại (`still()` trong `bench-kit.js`). Đổi lại, bộ ảnh dụng cụ tăng từ 731 KB lên 1408 KB. Mỗi cảnh chỉ tải ảnh nó cần.

## Ai làm gì

- **Claude:** định hướng, bộ dụng cụ và ảnh trang chủ bằng Blender, bánh xe, ánh sáng và mặt bàn, nút tua ngược, cuộn lò xo; hoàn thiện ma sát, mặt phẳng nghiêng, thấu kính, ném xiên; hiệu năng, kiểm tra, tích hợp.
- **Antigravity High:** bản đầu của cảnh Newton, công và động năng, sóng, lò xo (đồng hồ pha). Dừng vì hết quota (429); Claude làm tiếp phần còn lại.
- **Antigravity Balanced:** chỉnh CSS của khung mô phỏng, bảng số đo, đồ thị, thư viện, bài học và sổ thí nghiệm.

## Kiểm tra

- `npm run check:release`: exit 0, 427/427 unit test, 76 mục trình duyệt PASS.
- 15 bàn và 13 mô phỏng, sáng và tối, máy tính và 390 px giả lập: không có lỗi trang.
- 10 mô phỏng: tạm dừng thì đứng yên, chạy thì chuyển động, đặt lại thì về hình ban đầu.
- Giảm chuyển động: không có hoạt ảnh lặp. Trình chiếu ở ba độ phân giải: không cuộn ngang.

**Chưa kiểm tra:** điện thoại và máy tính bảng thật, Safari thật, máy chiếu thật, trình đọc màn hình, học sinh dùng thử, đối chiếu SGK gốc.

## Phát hành

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/ |
| Commit production | `1814cbe` (tag local `signature-20261223`), `main` tiến thẳng từ `ebe0904`, không force push |
| Deployment Cloudflare Pages | `030eeee4-6c6b-4ca4-917f-3492860f8a60`, success |
| Kiểm tra trước khi push | `npm run check:release`: 427/427 unit test, 76 mục PASS, exit 0. Sau đó chỉ xóa hai khoảng trắng cuối dòng và chạy lại `npm run check`: PASS |
| Kiểm tra production | 36 route ở 1366 và 390 px (72/72); 120 ảnh dụng cụ và ảnh thẻ khớp từng byte với bản local; không có Service Worker |
| Quay lui | Cloudflare Pages → Deployments → bản của `ebe0904` → Rollback; hoặc `git revert --no-edit ebe0904..1814cbe` rồi push `main`. Tag local: `rollback-before-signature` |
