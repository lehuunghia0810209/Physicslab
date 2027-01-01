# PhysicsLab Field: duyệt hình ảnh

Ảnh chụp bằng Chrome trên máy phát triển (RTX 2050), ngày 2027-01-01. Ảnh gốc nằm trong `docs/field/`.

## Trước và sau

| Trước | Sau |
| --- | --- |
| ![Trang chủ bản 3.0](field/home-before.webp) | ![Trang chủ bản 4.0](field/home-after.webp) |
| ![Khám phá 3D vẽ bằng Canvas](field/explorer3d-before.webp) | ![Hạt bay xoắn ốc trong Field](field/field-helix.webp) |

Cảnh tĩnh vật có lò xo của bản 3.0 không bị bỏ: nó chuyển xuống làm lối vào Phòng thí nghiệm. Khám phá 3D vẫn mở được từ Công cụ và ô tìm kiếm.

## Ba buồng, ba chế độ

![Điện trường và điện thế trên mặt cắt](field/field-electric.webp)
![Ống dây và kim nam châm](field/field-solenoid.webp)
![Khảo sát](field/field-investigate.webp)
![Trình chiếu hai dấu điện tích](field/field-present.webp)
![Điện thoại](field/field-phone.webp)

## Ngôn ngữ hình ảnh

- Một bàn thí nghiệm men xám duy nhất cho cả ba buồng, cùng bảng màu với phần còn lại của trang.
- Dụng cụ dựng trong Blender bằng `scripts/blender/build-field-kit.py`, xuất `public/field/field-kit.glb`: 58 lưới, 59 436 tam giác, 1,2 MB. Bộ phận quay được (mâm, khung cuộn dây, kim đồng hồ) là lưới riêng.
- Ảnh trang chủ và ảnh thẻ bài học chụp từ chính engine.
- Màu giữ nghĩa cố định: xanh lục là E, tím là B, cam là lực, xanh dương là vận tốc, đỏ và xanh là dấu điện tích. Mọi màu đều kèm chữ hoặc kí hiệu.

## Lỗi đã thấy và đã sửa khi duyệt

| Lỗi | Cách sửa |
| --- | --- |
| Dây đồng bị mặt bích che | thu mặt bích, cho dây nhô ra |
| Nhãn chìm trong đường sức | viền chữ cùng màu nền, nhãn tự tránh nhau |
| Khung cuộn dây che vết bay | vẽ thêm vết mờ ở phần bị che |
| Đường sức B quá dày, át quỹ đạo | giãn khoảng cách, giảm độ đậm |
| Vectơ E và đường sức chồng nhau | vectơ trên mặt cắt thành lớp riêng, mặc định tắt |
| Chế độ Trình chiếu trên điện thoại: số đè lên cảnh | xếp số thành một hàng phía trên |
| Hàng chọn hiện tượng biến mất trên điện thoại | giữ chiều cao hàng |

## Còn lại

- Số trên mặt đồng hồ kim nhỏ khi nhìn từ góc tổng thể; số đo đầy đủ luôn có ở nhãn và bảng bên cạnh.
- Chưa xem trên máy chiếu thật và trên Safari.
