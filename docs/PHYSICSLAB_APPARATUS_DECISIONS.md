# Dụng cụ trực quan: quyết định thiết kế (21/12/2026)

## Nguyên tắc

- Hình vẽ chỉ đọc trạng thái từ `src/core/**`; không đổi công thức, storage, registry.
- Blender chỉ tạo **sprite 2.5D** (chiếu trực giao, WebP nền trong suốt) cho vật thể cần nhìn ra chất liệu. Không dùng GLB/WebGL cho hiện tượng 1D/2D: thêm tải và rủi ro mất context mà không thêm thông tin vật lí.
- Vectơ, thang đo, đồ thị, quỹ đạo giữ vẽ Canvas/SVG để số đo chính xác theo pixel.
- Sprite chưa tải hoặc lỗi thì bàn vẫn vẽ hình vector cũ.

## Sprite (`public/apparatus/`)

Tạo lại: `blender -b --factory-startup -P scripts/blender/render-apparatus.py` (1 đơn vị Blender = 10 px canvas, render ×3, mặt tiếp xúc nằm ở mép dưới ảnh).

| Sprite | Dùng ở | Lí do |
| --- | --- | --- |
| `cart-teal`, `cart-orange` | Newton, va chạm, công–động năng, dao động, máng nghiêng | Xe thí nghiệm có bánh, sàn tải, nhãn khối lượng |
| `wood-block` | Ma sát | Ma sát nghỉ/trượt phải đo trên vật trượt, không phải xe lăn |
| `coil` | Cảm ứng điện từ | Thấy rõ cuộn dây nhiều vòng |
| `launcher-base`, `launcher-barrel` | Ném xiên | Nòng quay theo đúng góc phóng |

## Công nghệ theo khu vực

| Khu vực | Quyết định |
| --- | --- |
| 13 mô phỏng | Giữ SVG/Canvas 2D hiện có (đã có dụng cụ và vectơ từ đợt Visual Revolution) |
| Bàn thí nghiệm theo chủ đề | Canvas 2D + sprite 2.5D + thang đo vẽ bằng mã |
| Hooke, mạch điện, bình khí | Giữ nguyên |
| 3D Explorer | Giữ Three.js/Canvas hiện có |

## Lỗi phát hiện và đã sửa trong đợt này

- Mở trực tiếp `#/lab/<id>` làm bàn nhận thông số của bài trước (bàn trống hoặc "ngoài phạm vi mô hình"), và ghi đè vào dữ liệu phiên.
- Thước ném xiên và công–động năng ghi 0–1; thước thấu kính ghi 0–10 không theo đơn vị.
- Ném xiên dùng hai tỉ lệ x, y khác nhau làm méo góc và quỹ đạo.
- Vectơ độ dài 0 vẫn vẽ đầu mũi tên.

## Chưa làm

Presentation, Teacher Studio, Showcase, Learning, Home/thư viện: chưa đánh giá lại trong đợt này.

## Đợt trình chiếu (2026-12-21)

Không tạo asset Blender mới. Chi tiết và số đo: `PHYSICSLAB_VISUAL_REVOLUTION.md`.

- Máng nghiêng: tay nắm góc đặt trên thân máng, cách đỉnh 115 đơn vị; góc vẫn tính từ tia chân máng → con trỏ. Khi hai vùng chạm chồng nhau, chọn tay nắm gần nhất.
- Mũi tên lực không bao giờ bị rút ngắn: 3 px/N cho cả lực kéo và ma sát, để hình không mâu thuẫn với định luật II.
- Máy phóng: nòng xoay quanh đúng điểm phóng của quỹ đạo.
- Vôn kế cảm ứng (đã thêm ở đợt dụng cụ): kim theo `model.at(t).emf`, thang 1-2-5 theo biên độ, ghi số đọc và thang trên hai dòng.
