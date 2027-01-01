# PhysicsLab 4.2: bàn thí nghiệm 3D cho mô phỏng và Laboratory

Ngày 2027-01-01. 27 trong 30 trải nghiệm có bàn 3D đặt trên đúng engine cũ. Bản vẽ 2D vẫn còn nguyên, mở bằng nút "Sơ đồ".

## Phân loại 30 trải nghiệm

| Trải nghiệm | Mô phỏng | Laboratory | Loại | Thao tác trực tiếp trên bàn 3D |
| --- | --- | --- | --- | --- |
| Định luật Newton | `newton` | `newton-second-law` | Full 3D | kéo mũi tên lực |
| Ma sát | `friction` | `friction` | Full 3D | kéo mũi tên lực; chọn kính, gỗ, giấy nhám |
| Công và động năng | `work-energy` | `work-energy` | Full 3D | kéo lá cờ đích |
| Va chạm | `momentum-collision` | `momentum-collision` | Full 3D | kéo mũi tên vận tốc; chọn kiểu va chạm |
| Mặt phẳng nghiêng | `inclined-plane` | `inclined-plane` | Full 3D | kéo núm kẹp trên cung chia độ; kéo xe tới chỗ thả |
| Ném xiên | `projectile-motion` | `projectile-motion` | 2.5D: chuyển động trong một mặt phẳng, góc "Chính diện" nhìn vuông góc | xoay nòng phóng; giữ quỹ đạo để so |
| Con lắc lò xo | `spring-oscillation` | `spring-oscillation` | 2.5D, đồ thị vẽ đồng bộ trên giấy | kéo lệch rồi thả |
| Con lắc đơn | `simple-pendulum` | | 2.5D | kéo lệch rồi thả |
| Lò xo và định luật Hooke | | `hooke-law` | 2.5D | kéo quả cân rồi thả; thêm quả cân, đổi lò xo |
| Sóng trên dây | `wave-on-string` | `wave-speed` | 2.5D | dời đầu dò |
| Giao thoa | | `wave-interference` | Full 3D, mặt nước | kéo nguồn S₂ để lệch pha |
| Thấu kính | `lens` | `thin-lens` | Full 3D, kèm sơ đồ tia 2D | dời màn, dời vật, đổi tiêu cự |
| Khí lí tưởng | `ideal-gas` | `gas-law` | Full 3D | đẩy pít-tông |
| Từ trường (lực Lorentz, cảm ứng) | `magnetic-field` | `lorentz-force`, `electromagnetic-induction` | Full 3D, dùng lại dụng cụ của Field | đổi hướng hạt; đổi tốc độ quay nam châm |
| Archimedes | | `archimedes` | Full 3D | nhúng vật |
| Mạch điện | `electric-circuits` | `ohms-law` | Precision 2D với ảnh linh kiện thật | giữ nguyên bàn lắp mạch |
| Điện trường | `electric-field` | | Precision 2D | giữ nguyên, có liên kết sang Field |

Bàn mạch điện không chuyển sang 3D: nối dây cần nhìn thẳng. Bàn này đã có sẵn nút "Vật thật | Sơ đồ mạch" và mũi tên chiều dòng điện quy ước. Điện trường 3D đã có đầy đủ trong Field.

## Điều thay đổi với học sinh

- Mỗi trang có một dòng **Thử trước** ngay trên cảnh, không có hướng dẫn nhiều bước. Dòng này mờ đi sau thao tác đầu tiên.
- Một vòng nét đứt chỉ chỗ kéo đầu tiên. Có thể kéo bằng chuột, cảm ứng hoặc phím mũi tên. Phím cách chạy và dừng.
- Mỗi cảnh có ba góc nhìn, trong đó "Tổng quan" là góc chuẩn. Kéo nền để xoay; kéo dụng cụ không làm xoay máy quay.
- Số đo đứng cạnh dụng cụ, ba chữ số có nghĩa, có đơn vị. Nút "Nhãn" ẩn hoặc hiện toàn bộ.
- Nút "Chậm" dùng bộ chỉnh tốc độ có sẵn của trang. Khi đồng hồ khác thời gian thực, tốc độ hiện cạnh `t`.
- Trên điện thoại, số đo và nút tình huống nằm dưới hình.

## Dùng khi dạy hoặc thi khoa học

"Toàn cảnh" mở cảnh ra cả màn hình với số đo cỡ lớn, thanh trượt của thí nghiệm, "Chạy", "Thử lại", "Chậm", "Nhãn", các góc nhìn và mức chất lượng. Nhấn Escape để về trang.

## Phân công

Claude viết toàn bộ mã, kịch bản Blender, kiểm thử và tài liệu. Antigravity được gọi thử cả hai mức Gemini và trả lỗi hết quota (429), nên **không có đóng góp nào** trong bản này.

## Chưa làm, còn chờ người thật

- Giáo viên chưa duyệt các câu "Thử trước" và cách đặt góc nhìn.
- Chưa thử trên điện thoại thật, máy chiếu, Safari hoặc GPU tích hợp. Kích thước điện thoại mới kiểm bằng giả lập của Chrome.
- Con lắc đơn, lò xo và sóng trên dây dùng dụng cụ 3D nhưng chuyển động nằm trong một mặt phẳng, đúng như mô hình.

Xem thêm: [kiến trúc](PHYSICSLAB_3D_SCENE_ARCHITECTURE.md), [kiểm chứng khoa học](PHYSICSLAB_4_2_SCIENTIFIC_VALIDATION.md), [duyệt hình ảnh](PHYSICSLAB_4_2_VISUAL_REVIEW.md).
