# PhysicsLab 2.5 — Release Candidate (2026-12-22)

**Kết luận: đủ điều kiện để chủ dự án nghiệm thu kỹ thuật.** Chưa phát hành: chưa push, chưa merge `main`, chưa deploy. Mọi kiểm thử dưới đây chạy trên trình duyệt máy tính và chế độ giả lập; **chưa thử trên thiết bị thật, chưa có học sinh dùng thử**.

- Nhánh `develop/2.5`, mã nguồn RC: `b8d4476`.
- Production hiện tại: `369773e`. Preview cũ: `44abe97`. Cả hai chưa có nội dung RC này.

## 1. Commit (từ `44abe97`)

| Commit | Nội dung |
| --- | --- |
| `5fce983` | Lorentz và va chạm khớp mô hình; gộp về một workspace |
| `5ef411b` | Bàn Công – động năng; a và v ở bàn Newton |
| `aa54b2f` | Gia tốc nhìn thấy được ở bàn Newton/Ma sát; bố cục Lab trên điện thoại |
| `0910596`, `92c67b4` | Vectơ v, a ở bàn Lò xo; tài liệu |
| `37a031f` | Thư viện mô phỏng theo hiện tượng và chủ đề |
| `03d4132` | Đồ hoạ 7 mô phỏng |
| `8676db3` | Hiện tượng ở màn hình đầu; bảng số đo theo độ không đảm bảo |
| `9dbf1ec` | Đồ hoạ 6 mô phỏng còn lại |
| `a054d37` | Vòng nghiệm thu 1 |
| `b8c7d05` | Newton và Ma sát khác nhau theo hiện tượng; nhãn khối lượng không bị mũi tên cắt |
| `b8d4476` | Nút Chạy không bị che; accessibility, tương phản, nhất quán giao diện |

Gate đầy đủ chạy trên cây cuối của mỗi đợt, không chạy riêng cho từng commit trung gian (gồm `b8c7d05`).

## 2. Đóng góp

| Ai | Phần việc |
| --- | --- |
| Antigravity High | Đồ hoạ 13 mô phỏng và test kèm theo. Đợt này: đồ thị Fms–F và ô phóng to bề mặt (Ma sát), nhấn ΣF và a (Newton), thẻ khối lượng ở ba cảnh, `tests/sim3-physics-visuals.test.js` |
| Antigravity Balanced | Thư viện mô phỏng, bố cục Lab trên điện thoại. Đợt này: tách nhãn đè nhau ở Công – động năng, Va chạm, Lò xo trên màn hình hẹp |
| Claude | Kiến trúc, duyệt và sửa phần của Anti, nút Chạy, accessibility, tương phản, kiểm thử ba trình duyệt, release gate, commit |

## 3. Kết quả khoa học

- Đợt này không sửa tệp nào trong `src/core`: công thức và engine giữ nguyên.
- **Newton** trả lời “lực làm vận tốc thay đổi thế nào”: ΣF và a đậm, P và N mờ hơn vì cân bằng nhau, các vệt cách đều thời gian. a và v nay có dấu, khớp với dấu của ΣF.
- **Ma sát** trả lời “khi nào vật bắt đầu trượt”: đồ thị Fms theo F lấy số từ mô hình; ma sát nghỉ tăng bằng lực kéo tới ngưỡng, sau đó hạ xuống giá trị ma sát trượt không đổi. Test đối chiếu cả hai nhánh.
- Các ghi chú dưới cảnh dùng dấu phẩy thập phân.

## 4. Kết quả UI/UX

| Vấn đề | Trước | Sau |
| --- | --- | --- |
| Nút Chạy trên điện thoại (10 mô phỏng có nút Chạy) | bị che ở 3/10 mô phỏng tại 390×844; 9/10 tại 360×800 | hiện đủ ở 320×568, 360×640, 360×800, 390×844, 412×915, 430×932, cách thanh điều hướng ít nhất 12 px |
| Mũi tên cắt nhãn khối lượng | Newton, Ma sát, Mặt phẳng nghiêng | không còn; có test |
| Viên chú thích dưới cảnh | lệch trái, mất chữ, che thước ở 3 cảnh | căn giữa; ẩn ở điện thoại và trình chiếu, nơi nó che thước |
| Kéo trên cảnh | có thể bôi đen chữ (thấy rõ ở Firefox) | đã chặn |

Bộ kiểm tra tự động có thêm chốt: nút Chạy không bị che ở 360×640.

## 5. Trình duyệt (Playwright, Windows)

| | Chromium 156 | Firefox 157 | WebKit 27.2 |
| --- | --- | --- | --- |
| 34 trang, máy tính và điện thoại: lỗi, cuộn ngang | PASS | PASS | PASS |
| 13 mô phỏng và 15 Lab: chạy, đổi thông số, đặt lại | PASS | PASS | PASS |
| Kéo trực tiếp bằng chuột, 12 mô phỏng có tay nắm | PASS | PASS | PASS |
| Nút Chạy ở 6 cỡ điện thoại | PASS | PASS | PASS |
| Cảm ứng, trình chiếu, giữ phiên, release gate | PASS | NOT RUN | NOT RUN |

Firefox trong Playwright không giả lập được chế độ di động đầy đủ, nên cột đó chỉ là cửa sổ hẹp có cảm ứng. WebKit trên Windows **không phải Safari** trên iPhone hay Mac.

- Ma trận Chromium: 13 mô phỏng × máy tính, 390 và 360 px đạt ở mọi trạng thái áp dụng được. Mạch điện, Điện trường, Thấu kính không có chạy/tạm dừng.
- 15/15 Lab mở đúng, ghi số đo, giữ phiên sau khi tải lại, trên máy tính và điện thoại.

## 6. Accessibility và hiệu năng

- axe-core, WCAG 2.x mức A/AA, 34 trang × máy tính/điện thoại × sáng/tối, thêm trình chiếu cho 13 mô phỏng: từ 6 loại vi phạm xuống **0**.
- Tương phản chữ trong cảnh, đo trên điểm ảnh ở trạng thái ban đầu, sáng/tối và trình chiếu: từ 8 nhãn dưới chuẩn xuống **0**. Phép đo bỏ qua Lab vẽ bằng canvas.
- CPU chậm 4 lần, 390 px: 30–41 khung hình/giây ở 10 mô phỏng có chuyển động.
- Gói khởi động: JS 78 kB (gzip 27 kB), CSS 124 kB (gzip 24 kB).
- `npm run check:release`: EXIT 0, 421/421 unit test, 76 mục PASS. `git diff --check` sạch.

## 7. Hạn chế còn lại

- **NOT RUN:** điện thoại, máy tính bảng, máy chiếu và máy yếu thật; Safari thật; trình đọc màn hình; học sinh dùng thử.
- Khi màn hình điện thoại quá thấp, hàng nút Chạy che phần dưới của cảnh cho tới khi cuộn.
- Ở 320 px cảnh vẫn chật.
- Bàn Giao thoa trên điện thoại phải vuốt ngang mới tới núm pha.
- Trên điện thoại, cảnh Khí, Từ trường và Thấu kính có thứ tự phím Tab khác thứ tự nhìn thấy.
- Không dùng thêm Blender hay 3D: chưa thấy cảnh nào học tốt hơn nhờ 3D.

## 8. Cần giáo viên xác nhận

1. Đối chiếu nội dung và kí hiệu với SGK gốc. Dự án chưa có bản gốc để tự xác minh.
2. Ma sát: dùng một ngưỡng ma sát nghỉ cực đại lớn hơn ma sát trượt, và lực ma sát hạ đột ngột khi vật bắt đầu trượt.
3. Newton: dùng chung một hệ số cho ma sát nghỉ và ma sát trượt.
4. Dấu âm của lực ma sát ở bảng số đo bàn Ma sát.
5. Quy tắc bàn tay trái và chiều quay ở cảnh Lorentz.
6. Thấu kính vẽ phóng đại theo chiều dọc (có ghi trên cảnh).
7. Vòng va chạm và vệt tốc độ ở cảnh Khí chỉ để minh hoạ.

## 9. Bước tiếp theo

Chủ dự án xem RC, sau đó quyết định có push `develop/2.5` để lấy bản Preview và thử trên điện thoại thật hay không. Push `main` sẽ deploy production ngay.
