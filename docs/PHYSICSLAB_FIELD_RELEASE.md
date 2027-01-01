# PhysicsLab 4.0.0: PhysicsLab Field

Ngày phát hành: 2027-01-01. Trang: https://physicslab-edulab.pages.dev/#/field

## Có gì mới

- **PhysicsLab Field**, phòng thí nghiệm điện từ ba chiều: điện trường, từ trường, chuyển động của hạt tích điện; 17 hiện tượng mở sẵn.
- Ba cách dùng trên cùng một thí nghiệm. *Khám phá* ít nút, có lời dẫn. *Khảo sát* có đủ thông số, đồ thị, bảng số liệu và tải CSV. *Trình chiếu* toàn màn hình, số lớn, câu hỏi cho lớp.
- 9 nhiệm vụ: dự đoán, thử, quan sát, giải thích, kiểm tra. Làm theo thứ tự nào cũng được; kết quả lưu cùng tiến độ học tập.
- Trang chủ đặt Field lên đầu bằng ảnh chụp từ engine. Ba bài học lớp 11 và 12, phiếu học tập và Teacher Studio có liên kết sang Field.

Giữ nguyên: 49 bài học, 321 câu hỏi, 14 mô phỏng, 16 thí nghiệm, các khoá lưu dữ liệu. Khám phá 3D rời thanh điều hướng, mở từ Công cụ hoặc ô tìm kiếm.

## Trình diễn chín bước

Mở `#/field/dipole?mode=present&tour`, hoặc bấm "Dẫn 9 bước" trong chế độ Trình chiếu. Bấm "Tiếp", hoặc phím N và P. Mỗi bước tự đặt lại trạng thái nên chạy lần nào cũng như nhau.

1. Điện trường của hai điện tích trái dấu. 2. Kéo điện tích. 3. Đầu dò đọc E và V. 4. Nam châm và kim nam châm. 5. Phóng H⁺ vuông góc với B. 6. So bán kính đo với công thức. 7. Đổi dấu, cả lớp dự đoán. 8. Phóng H⁻, so với đường xám và xem đồ thị tốc độ. 9. Học sinh làm nhiệm vụ.

Trang cần mạng ở lần mở đầu. Mọi tài nguyên của Field nằm trên chính trang, không gọi dịch vụ ngoài.

## Hiệu năng đo được

Máy đo: Intel i5-12450HX, RTX 2050, Chrome, màn hình 120 Hz.

| Phép đo | Kết quả |
| --- | --- |
| Nhịp khung hình khi hạt bay, 1440 × 900 và 1920 × 1080, mức Cao | 8,3 ms, bằng nhịp màn hình |
| Thời gian vẽ một khung, kể cả chờ GPU, mức Cao | 1,4 đến 2,9 ms |
| Tính lại khi kéo điện tích | trung bình 1,0 ms, lâu nhất 2,7 ms |
| Tính lại khi đổi số vòng ống dây | trung bình 4,2 ms, lâu nhất 6,0 ms |
| Lệnh vẽ, tam giác | khoảng 45 và 57 000 |
| Mã tải thêm khi mở Field | khoảng 250 kB nén, cộng mô hình 1,2 MB |
| Bộ nhớ sau 8 lượt ra vào | tăng khoảng 1 MB, số listener không đổi |
| Dựng hình hoàn toàn bằng CPU (không GPU), 1366 × 768 | khoảng 9 khung/giây ở mức Rất nhẹ |

Máy này không bật GPU tích hợp nên chưa đo được trên GPU tích hợp.

## Kiểm tra trước khi phát hành

`npm run check:release` trên mã của bản phát hành: exit 0. Gồm 518/518 unit test, build, bộ kiểm tra trình duyệt của các trang cũ, 14/14 mục của `check:field` và bộ `check:online`. `check:field` chạy thêm trên bản build: 14/14 PASS.

Trong lúc làm, bộ kiểm tra mới đã tìm ra và giúp sửa: rò rỉ bộ nhớ khi rời trang, phím N bị chặn khi nút đang được chọn, lớp báo lỗi che nút Phóng khi không có WebGL, lỗi xoá tài nguyên sau khi khôi phục ngữ cảnh, và máy rất yếu không tự hạ chất lượng.

Ba kiểm tra cũ được sửa theo thay đổi của sản phẩm, không hạ yêu cầu: bước mở Khám phá 3D đi bằng địa chỉ vì mục này rời thanh điều hướng; phép thử liên kết bài học chấp nhận thêm loại `field` và đòi có ảnh; kiểm tra tĩnh cho phép gói đã khai báo trong `package.json`.

## Ai làm gì

- **Claude**: kiến trúc, engine, đường sức, bộ tích phân, dụng cụ Blender, cảnh 3D, giao diện, nhiệm vụ, tích hợp, kiểm tra trình duyệt, tài liệu.
- **Antigravity High** (`gemini-4-neon-high`): `tests/field-oracles.test.js`, 26 phép thử vật lí độc lập.
- **Antigravity Balanced**: được giao nhiệm vụ học tập nhưng hết hạn mức trước khi viết được gì. Claude làm phần đó.

## Giới hạn và việc còn lại

- Chưa có giáo viên duyệt nội dung 9 nhiệm vụ.
- Chưa thử trên điện thoại thật, Safari, máy chiếu và trình đọc màn hình. Các cỡ màn hình nhỏ mới được thử bằng giả lập trong Chrome.
- 16 thí nghiệm và 14 mô phỏng cũ không được vẽ lại trong đợt này; chúng chỉ được kiểm tra để chắc chắn không hỏng.
- Giới hạn vật lí: xem [kiểm chứng khoa học](PHYSICSLAB_FIELD_SCIENTIFIC_VALIDATION.md).

## Quay lui

- Nhanh nhất: Cloudflare Pages → Deployments → bản của `ecaa46b` → Rollback.
- Bằng Git: `git revert --no-edit ecaa46b..main` rồi push `main`. Tag `rollback-before-field` trỏ vào `ecaa46b`.
- Dữ liệu học sinh không bị ảnh hưởng: kết quả nhiệm vụ nằm trong phiên `field` của tiến độ, bản cũ bỏ qua phần này.

## Trạng thái production

| Mục | Giá trị |
| --- | --- |
| Commit mã trên production | `9098388` (tag local `field-4.0.0`), `main` tiến thẳng từ `ecaa46b`, không force push |
| Deployment Cloudflare Pages | `40b184cf-55a7-44cc-9166-226edf3121d5`, success; tên tệp JS trên production trùng bản build đã kiểm tra |
| PhysicsLab Field trên URL thật | `check:field` 14/14 PASS |
| Trang cũ trên URL thật | `check:browser` 75 mục PASS, exit 0 |
| Quét route ở 1366 và 390 px | 81/82 PASS ở lượt quét. Trang dao động lò xo bị chụp trước khi tải xong vì ba bộ kiểm tra chạy cùng lúc; chạy riêng bốn lần đều sẵn sàng sau 126 đến 203 ms, không lỗi |
| Dữ liệu cũ | phiên và lịch sử đã có vẫn còn sau khi làm nhiệm vụ Field; không có khoá localStorage mới |
