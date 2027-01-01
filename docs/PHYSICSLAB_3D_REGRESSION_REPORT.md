# Kiểm tra hồi quy bàn 3D (4.3)

Chạy: `npm run check:scene3d`. Lọc theo tên: `node scripts/scene3d-check.cjs "thấu kính|áp kế"`.

## Phép thử mới

Các phép thử không dùng công thức của mã vẽ. Chúng lấy điểm ảnh, lưới, toạ độ UV và camera của cảnh đang chạy rồi tính ra vị trí thật.

| Đối tượng | Điều kiện |
| --- | --- |
| Thấu kính, ảnh thật | 4 cặp (f, d): hơn 90 % điểm sáng trên màn, chia cho k = −f/(d − f), phải rơi đúng lên chữ F của vật; khớp hơn hẳn bản lật; chiều cao ảnh bằng \|k\| lần vật; màn đứng đúng tỉ lệ d′/d; k có dấu |
| Thấu kính, ảnh ảo | cùng chiều, cao gấp 2, cùng phía với vật, không có nét nào trên màn (chỉ là vệt sáng loang) |
| Thấu kính, vật tại F | ảnh ở vô cực, không vẽ ảnh, số đo không hỏng |
| Áp kế, sáng và tối | 5 trạng thái: chữ không lật, số tăng theo chiều kim, kim nội suy giữa các số đúng áp suất trong 2 %, số hiển thị đúng trong 1 %, đơn vị kPa |
| Chữ trên dụng cụ | 9 cảnh: mọi thước và mặt đồng hồ đọc xuôi từ camera |
| Nhãn | 27 cảnh, mọi góc nhìn: nhãn không đè nhau, không đè số đo hay nút, không ra ngoài khung |

Thử ngược: đưa lỗi lật ảnh của bản 4.2 trở lại thì cả phép thử thấu kính, áp kế và chữ trên dụng cụ đều FAIL.

## 30 trải nghiệm

- 27 bàn 3D: mỗi bàn được mở, kéo bằng chuột, đổi bằng phím, chạy, tua lại và xem ở mọi góc nhìn. Năm mô phỏng (Newton, va chạm, lò xo, thấu kính, khí) được đối chiếu với công thức viết lại trong bộ kiểm tra.
- Ba trải nghiệm 2D: mở được, có gợi ý, không tải three.js.
- Cỡ 390 × 844 và 1920 × 1080: lượt đo nhãn không có lỗi trên 21 cảnh.
- Bổ sung tình huống: "Đối đầu" (va chạm), "Vật tại F" (thấu kính).

## Hiệu năng

RTX 2050, Chrome không cửa sổ, 1920 × 1080, toàn cảnh đang chạy, đo riêng: 120 FPS ở chín cảnh, khung chậm nhất 1 % từ 8,5 đến 9,3 ms. Chưa đo trên máy yếu hơn.

## Giới hạn

Bể giao thoa và lực Lorentz dùng giá trị minh họa của mô hình (mét, 1 C), không phải cỡ của dụng cụ thật. Lực Lorentz là phần mở rộng so với SGK lớp 12.
