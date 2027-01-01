# Chuẩn bị trình diễn PhysicsLab Field ở ngày thi

Dành cho người trình bày và người hỗ trợ kĩ thuật.

## Tối hôm trước

1. Cập nhật Chrome hoặc Edge, khởi động lại máy. Tắt tự cập nhật Windows trong ngày thi nếu được.
2. Chuẩn bị bản chạy trên máy, phòng khi mất mạng:

   ```
   cd D:\EduLab\PhysicsLab
   npm run build
   npm run preview
   ```

   Mở địa chỉ hiện trong cửa sổ lệnh, thường là `http://127.0.0.1:4173`, rồi thêm `/#/field/dipole?mode=present&tour`. Bản này không cần mạng. Giữ cửa sổ lệnh mở trong lúc trình diễn.
3. Chạy đủ chín bước một lần trên đúng máy sẽ mang đi, có cắm sạc.
4. Mở *Ghi chú* (phím `G`), bấm in cả chín bước, mang theo bản giấy.

## Trước giờ trình bày 15 phút

- Cắm sạc. Trong Windows, chọn chế độ nguồn hiệu năng cao.
- Vào Settings → System → Display → Graphics, chọn trình duyệt, đặt *High performance* để dùng card RTX.
- Nối máy chiếu, chọn *Extend* nếu muốn để ghi chú ở màn hình laptop. Chọn *Duplicate* thì hội đồng cũng thấy ghi chú.
- Đặt độ phân giải máy chiếu 1920 × 1080 hoặc 1366 × 768, thu phóng trình duyệt 100 %, nhấn `F11`.
- Phòng sáng thì dùng nền sáng, phòng tối thì dùng nền tối.
- Đóng các thẻ và chương trình nặng khác.
- Mở `#/field/dipole?mode=present&tour`, đi qua cả chín bước một lượt rồi quay lại bước 1.

## Phím dùng khi trình bày

| Phím | Việc |
| --- | --- |
| `N`, `P` | bước sau, bước trước |
| `Space` | phóng hoặc dừng hạt |
| `R` | đưa hạt về đầu |
| `0` | về góc nhìn chuẩn |
| `G` | mở ghi chú |
| `Esc` | thoát trình chiếu |

*Làm lại bước* đưa mọi thứ về đúng trạng thái đầu của bước đang xem, kể cả khi khách đã kéo thử.

## Khi có sự cố

| Hiện tượng | Cách xử lí |
| --- | --- |
| Cảnh 3D tắt rồi hiện thông báo | Chờ vài giây, cảnh tự khôi phục. Nếu không, tải lại trang: địa chỉ mở lại đúng chuỗi trình diễn |
| Hình giật | Vào Khảo sát, cuối khung bên chọn Chất lượng hình: Vừa, rồi trở lại Trình chiếu |
| Mất mạng | Trang đang mở vẫn chạy. Nếu phải tải lại, dùng bản trên máy |
| Không thấy cửa sổ ghi chú | Trình duyệt đã chặn cửa sổ mới. Ghi chú hiện trong khung bên, hoặc dùng bản giấy |
| Máy không có WebGL | Trang vẫn đo và vẽ đồ thị, chỉ không có cảnh 3D |

## Nên nói thẳng với hội đồng

- Đây là mô phỏng. Số đo đến từ mô hình vật lí được giải bằng máy tính, không phải từ cảm biến.
- Hạt bay được chiếu chậm hàng triệu lần và được phóng to để nhìn thấy.
- Lực từ lên hạt mang điện là phần mở rộng, ngoài SGK Vật lí 12 Kết nối tri thức.
- Chín nhiệm vụ chưa được giáo viên thẩm định, trừ khi việc đó đã làm xong trước ngày thi.
