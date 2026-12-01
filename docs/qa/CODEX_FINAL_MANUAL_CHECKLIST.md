# PhysicsLab — Final Manual Acceptance Checklist

Candidate: PhysicsLab 2.5.0-RC · Ngày chuẩn bị: 2026-12-01

Chọn **PASS / FAIL / NOT RUN** và ghi thiết bị, trình duyệt, người duyệt, ngày, ghi chú. Chỉ đánh dấu PASS sau thao tác thật.

## Giáo viên Vật lí

- [ ] Duyệt ký hiệu/điều kiện trong `docs/standards/PHYSICSLAB_KNTT_NOTATION_MATRIX.md` và các mục TCR trong `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`; đối chiếu sách in, ghi ấn bản/trang.
- [ ] Xác nhận các phần mở rộng (công thức thấu kính mỏng với quy ước dấu, lực Lorentz, electives) được đánh dấu đủ rõ so với nội dung cốt lõi KNTT.
- [ ] Xem `12-atom-q3`: số neutron là số đếm không thứ nguyên; thống nhất nhãn tiếng Việt “số nơtron”.
- [ ] Xem `11-field-q4`: quyết định đáp án ngắn “điện trường” có quá rộng so với “cường độ điện trường” hay không.
- [ ] Duyệt câu hỏi, lời giải, giả định, đơn vị, dung sai và các phép tính ở [bảng xác minh 245 câu](PHYSICSLAB_245_QUESTIONS_VERIFICATION.md).
- [ ] Thử góp ý ma sát của giáo viên trong giao diện và xác nhận học sinh phân biệt được ma sát trượt với giới hạn ma sát nghỉ.

## Thiết bị và môi trường lớp học

- [ ] Mở đúng RC package trên một máy tính Windows thực; thử Chrome và Edge phiên bản ghi nhận.
- [ ] Mở đúng RC package trên macOS Safari thật; kiểm tra route, điều khiển, phông/ký hiệu và tải module động.
- [ ] Thử bàn phím và trình đọc màn hình NVDA (Windows) hoặc VoiceOver (Apple); xác nhận tên điều khiển, thứ tự focus, phản hồi câu hỏi và modal.
- [ ] Trình chiếu qua máy chiếu/màn hình lớp học; kiểm tra 1280×720 và 1920×1080, khả năng đọc từ cuối lớp, chế độ trình chiếu, cuộn đến Teacher Studio.
- [ ] Thử điện thoại Android và iPhone/iPad thật: portrait/landscape, chạm, nhập số, cuộn và các bàn cần cuộn ngang.
- [ ] Thử kết nối mạng lớp học thực tế và mở các tuyến Learning, mô phỏng, Laboratory; ghi lại lỗi mạng/chặn tài nguyên nếu có.

## Quyết định phát hành

- [ ] Chủ dự án duyệt manifest/checksum của đúng RC đã nghiệm thu.
- [ ] Xác nhận riêng thời điểm, phiên bản và người có thẩm quyền phát hành Stable. Checklist này không tự thực hiện deploy.

## Trạng thái lúc lập checklist

Các mục giáo viên, Safari thật, screen reader, máy chiếu và thiết bị di động thật: **NOT RUN / cần người thật**. ADB chưa cài trong môi trường audit và không có thiết bị Android được xác nhận. Chỉ đánh dấu lại khi hoàn thành các bước tương ứng.
