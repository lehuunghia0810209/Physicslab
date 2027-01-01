# PhysicsLab 5.0: mỗi màn hình mở bằng một câu hỏi

Lượt làm lại giao diện toàn trang (2027-01-01). Công thức, đơn vị, bài học, câu hỏi, khóa lưu trữ và dữ liệu học sinh không đổi.

## Ba ý chính

1. **Câu hỏi đi trước, dụng cụ trả lời.** Trang chủ, mô phỏng và Phòng thí nghiệm mở bằng một câu hỏi vật lí. Ngay dưới là bàn thí nghiệm thật, kéo được. Câu hỏi nằm ở `src/data/phenomena.js`.
2. **Mỗi mạch kiến thức một màu giấy.** Cơ học vàng, dao động và sóng xanh nhạt, điện tím nhạt, nhiệt đỏ gạch, từ xanh lục đậm, quang gần đen. Chế độ tối có bộ giấy đêm riêng. Thanh trên cùng lấy cùng màu (`tintChrome`).
3. **Ảnh dụng cụ nói được điều gì đó.** Rê chuột hoặc đưa tiêu điểm bàn phím vào một dụng cụ thì thấy cùng bàn đó sau khi đổi đúng một điều kiện, có ghi rõ đổi gì (`src/app/second-look.js`).

## Trang chủ

- Sáu bàn chạy bằng chính engine của mô phỏng (`src/core/home-benches.js`, `src/pages/home-bench.js`): ném xiên (mặc định), sóng nước, lò xo, thấu kính, khí trong xilanh, Field. Mỗi bàn có câu hỏi, cách kéo, số đo và góc máy riêng.
- Máy không có WebGL thấy ảnh dụng cụ. Chế độ giảm chuyển động: bàn đứng yên cho tới khi người dùng thao tác.
- Nhịp màu: màn đầu có màu, tường câu hỏi, dải Field xanh đậm, rồi các phần nền trung tính.

## Ảnh dụng cụ: `public/cutouts/`

- WebP nền trong, một bộ dùng cho cả sáng và tối. `<loại>-<id>.webp` và `<loại>-<id>-then.webp` (sau khi đổi một điều kiện).
- Chụp lại khi cảnh đổi: chạy `scripts/cutouts.cjs` rồi `scripts/cutouts.py`. Riêng ảnh mạch điện chụp từ bản vẽ 2D của bàn mạch với nền ẩn, không có trong script.
- Thay cho `public/sim-cards/`, `public/lab-cards/`, `public/field-cards/`, `public/field/home-*.webp`, `public/kit/hero-*.webp` (71 tệp đã xóa sau khi kiểm tra không còn nơi dùng).

## Lỗi có thật được sửa trong lượt này

- Bàn 3D "Sóng trên dây": nút "Sóng liên tục" và "Đầu tự do" bấm không có tác dụng.
- Liên kết tới phần giữa trang bị thanh trên cùng che (`scroll-padding-top`).
- Ô chọn đáp án chỉ rộng 1 px, khó bấm bằng thiết bị hỗ trợ.
- Công thức thấu kính, khí và điện từ nối bằng dấu "·", dễ đọc nhầm thành phép nhân: nay mỗi công thức một dòng.
- Ray thấu kính bị cắt góc ở khung rộng; chữ "r" của pin lệch sang ô bên cạnh; hàng lọc chủ đề bị cắt ở 1366 px.

## Kiểm tra

`npm run check:home` (`scripts/home-check.cjs`): kéo thật bằng chuột ở cả sáu bàn và so với trạng thái mô hình, bàn phím, tràn chữ, chồng nhãn, tương phản ở ba cỡ màn hình, không WebGL, giảm chuyển động và nhịp khung hình lúc mô phỏng chạy. Kết quả từng lượt ghi ở `PHYSICSLAB_MASTER_STATUS.md`.

## Chưa làm

- Giáo viên chưa duyệt các câu hỏi mở đầu.
- Chưa thử trên điện thoại thật, máy chiếu thật, Safari và GPU tích hợp.
