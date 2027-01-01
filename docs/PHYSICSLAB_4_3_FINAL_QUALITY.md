# PhysicsLab 4.3: lượt hoàn thiện chất lượng (2027-01-01)

Bản này sửa và dọn sản phẩm đang có, không thêm mô phỏng hay bài học. Chi tiết: [giao diện và CSS](PHYSICSLAB_UI_UNSLOP_AUDIT.md), [bàn 3D](PHYSICSLAB_3D_REGRESSION_REPORT.md).

## Baseline

`main` = `d6f01da` (4.2.0): 49 bài, 321 câu hỏi, 98 ví dụ, 14 mô phỏng, 16 thí nghiệm, 27/30 trải nghiệm có bàn 3D, 557 unit test. Các số này không đổi ở 4.3.

## Đã sửa

| Vấn đề | Nguyên nhân | Cách sửa | Kiểm tra giữ lại |
| --- | --- | --- | --- |
| Trang mô phỏng có hai nút Chạy, hai đồng hồ, hai bộ số đo, ba nhóm tình huống | Bàn 3D đặt chồng lên trang 2D cũ | Khi bàn 3D mở, phần thuộc bản vẽ 2D ẩn đi; "Sơ đồ" trả lại đủ, "Phân tích" vẫn có bảng số đo | ảnh trước và sau |
| Số lớn hiện "1.200 kg·m/s", "1.000 K", dễ đọc thành 1,2 và 1,0 | `vi-VN` ngăn hàng nghìn bằng dấu chấm | Ngăn bằng khoảng trắng không ngắt (SI Brochure 5.4.4) ở mọi chỗ định dạng số | `format-reading`, `sim2-thermal` |
| Nhãn 3D đè nhau hoặc ra ngoài khung: 55 trạng thái ở 1440 × 900 | Nhãn chỉ né nhau theo chiều dọc, không biết số đo và nút | Bộ xếp nhãn tìm chỗ trống quanh vật, ẩn nhãn khi vật ra khỏi khung hoặc hết chỗ | `check:scene3d`, mọi góc nhìn |
| Ma sát ghi "Đang trượt" khi t = 0 | Nhãn chỉ xét lực, không xét thời gian | "Lực kéo đã vượt ma sát nghỉ cực đại" đến khi chạy | |
| Sổ thực hành hiện `focalLength=0.1` cho học sinh | In thẳng tên biến | Dùng tên đại lượng và đơn vị của thí nghiệm | |
| Bảng thông số Sóng trên dây nằm cuối trang | Trang không dùng bố cục chung | Bảng đứng cạnh cảnh | |
| Hai thanh kéo ở Công cụ không có tên cho trình đọc màn hình | `<output>` đứng trước nên nhận nhãn thay `<input>` | `aria-label` | |
| Tìm "vật lý" không ra "vật lí" | Hai cách viết i/y | Bộ tìm kiếm coi hai cách viết là một | |

Hai test cũ đổi giá trị kỳ vọng từ `124.717` và `3.742` sang dạng có khoảng trắng, theo quy ước SI nêu trên. `online-check` chờ nút chạy đang hiện (của trang hoặc của bàn 3D), vì nút của trang nay ẩn khi bàn 3D mở. Không nới điều kiện nào khác.

## Chưa làm và giới hạn

- Giáo viên chưa duyệt nội dung và câu "Thử trước". Chưa thử trên điện thoại và máy chiếu thật.
- WCAG 2.2 AA chỉ được lấy mẫu: 18 trang × 7 bề rộng, kiểm tràn ngang, tên phần tử và tương phản chữ trên nền phẳng. Chưa kiểm bằng trình đọc màn hình.
- Antigravity hết hạn mức (HTTP 429) nên không có lượt duyệt độc lập của công cụ thứ hai.
- Ba trải nghiệm vẫn là 2D chính xác: điện trường, mạch điện (mô phỏng và thí nghiệm).

## Kiểm tra, phát hành, quay lui

Ghi ở đầu [`PHYSICSLAB_MASTER_STATUS.md`](PHYSICSLAB_MASTER_STATUS.md).
