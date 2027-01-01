# Rà soát giao diện và CSS (4.3)

## Kết quả đo

| | 4.2 | 4.3 |
| --- | --- | --- |
| `!important` | 135 | 62 |
| Chiều cao trang Newton, 1440 px | 1718 px | 1522 px |
| Nút Chạy trên trang mô phỏng khi mở bàn 3D | 2 | 1 |
| Viên thuốc, chữ hoa giãn cách, thẻ nổi có bóng | 0 | 0 |

`!important` còn lại: ẩn phần tử, in, giảm chuyển động, và các chỗ phải thắng kiểu viết thẳng trên phần tử. Cách đo: bỏ từng cờ trong trình duyệt, so kiểu đã tính trên 30 trang, ba bề rộng, hai giao diện, có và không rê chuột, với cả thứ tự nạp CSS đảo ngược; chỉ bỏ cờ không đổi kết quả. Sau đó so kiểu của mọi phần tử ở 174 trạng thái.

Đã xóa lớp CSS không còn dùng và khai báo bị chính file đó ghi đè. Không thêm file CSS nào.

## Đã bỏ

- Câu gợi ý lặp: dòng dưới sân khấu, gợi ý kéo của bản vẽ 2D, dòng nhiệm vụ của thí nghiệm. Còn một câu "Thử trước".
- Nút "Các bước khám phá" (trùng mục "Hướng dẫn khám phá" ngay dưới).
- Nhãn "Lớp 10" và "Chưa học" ở từng dòng trong danh sách bài.
- Hai trong ba dòng đếm số mô phỏng ở thư viện.
- Tiêu đề lặp ở Câu hỏi thường gặp và ở đồ thị thí nghiệm.
- Nút chính thứ hai trên trang chủ.

## Thống nhất

Nút quay lại: "Thư viện mô phỏng". Chính tả theo SGK: vật lí, định lí, lí tưởng, chu kì, vectơ. Dùng "piston" ở mọi nơi.

## Đừng tạo lại

1. Trang có bàn 3D chỉ có một cụm chạy, một bộ số đo, một câu gợi ý. Thêm nút vào trang thì xem bàn đã có chưa.
2. Không hiện tên biến trong mã cho người học.
3. Số từ 1000 trở lên dùng `format`, `formatReading` hoặc `num`, không để dấu chấm ngăn nghìn.
4. Không thêm `!important` để thắng quy tắc khác; sửa quy tắc trong file sở hữu nó.
5. Không thêm file kiểu "final-polish". Nhãn trạng thái chỉ hiện khi có điều để nói.
