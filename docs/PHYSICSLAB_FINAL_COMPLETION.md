# PhysicsLab: hoàn thiện Signature Edition (2026-12-23)

Đợt này đóng bốn hạng mục còn mở sau bản Signature Edition: vẽ lại bốn mô phỏng, sửa hiệu năng va chạm, xử lý bảy vấn đề học liệu, đồng bộ tài liệu. Ngôn ngữ thiết kế và công thức không đổi.

| Hạng mục | Kết quả |
| --- | --- |
| Bốn mô phỏng: điện trường, từ trường, mạch điện, khí | Xong |
| Hiệu năng mô phỏng va chạm | 37,2 → 21,0 ms mỗi khung (trung vị, giả lập) |
| Bảy vấn đề học liệu | 4 CORRECTED, 1 VERIFIED, 2 NEEDS TEACHER REVIEW |
| Tài liệu và commit `e27c968` | Đã đồng bộ và đưa vào `main` cùng đợt này |

## 1. Bốn mô phỏng

"Trước" là production `1814cbe`. Ảnh gồm nền sáng, nền tối và trạng thái đang chạy.

| Mô phỏng | Ảnh | Đã thay đổi | Học sinh thấy rõ hơn |
| --- | --- | --- | --- |
| Điện trường | [electric-field](visual-revolution/evidence/completion/electric-field.webp) | Bàn có khung và trục tọa độ; hai quả cầu nguồn; điện tích thử q₀ đổi dấu được; đường sức chạy tới mép bàn và đứng yên | E là tổng của E₁ và E₂; lực F cùng chiều E khi q₀ > 0, ngược chiều khi q₀ < 0 |
| Từ trường | [magnetic-field](visual-revolution/evidence/completion/magnetic-field.webp) | Lorentz: buồng giữa hai cuộn dây, nhìn dọc theo B và nhìn ngang cùng lúc. Cảm ứng: cuộn dây, điện kế và nam châm trên bàn; đường sức quay theo nam châm | Vì sao góc 90° cho đường tròn, còn góc khác cho đường xoắn ốc; nam châm quay thì kim lệch |
| Mạch điện | [electric-circuits](visual-revolution/evidence/completion/electric-circuits.webp) | Mô-đun có đế và cọc nối, dây đi vuông góc và có màu theo cực; hình vật thật và sơ đồ mạch cùng hiện | Sơ đồ và mạch thật là một mạch |
| Khí lí tưởng | [ideal-gas](visual-revolution/evidence/completion/ideal-gas.webp) | Bếp bật và tắt, khay đá, khóa trục piston khi đẳng tích; đồ thị p–V nhỏ chạy cùng cảnh | Đại lượng nào không đổi trong từng quá trình |

Điện thoại 390 px (giả lập): [mobile-390](visual-revolution/evidence/completion/mobile-390.webp).

Không thêm định luật hay chế độ mới vào mô hình. Lực F = q₀E tính trực tiếp từ điện trường có sẵn. Các hạt khí chỉ minh họa và cảnh có ghi rõ điều đó.

### Dụng cụ Blender mới

Dựng bằng `scripts/blender/render-kit.py`. Có 14 ảnh mới (242 KB) trong `public/kit/`: `field-frame`, `source-positive`, `source-negative`, `test-charge`, `field-chamber`, `coil-edge`, `pivot-stand`, `circuit-panel-day`, `circuit-panel-night`, `module-plate`, `heater-on`, `heater-off`, `ice-tray`, `rod-lock`. `gas-cylinder` được dựng lại. Mỗi cảnh chỉ tải ảnh nó cần.

### Giao diện và điện thoại

- Mạch điện, 390 px: linh kiện mới tự cuộn vào giữa màn hình; ô chỉnh linh kiện nằm ngay dưới bàn; nút "Hủy" cao 44 px; dòng hướng dẫn nằm dưới bàn thay vì che mạch.
- Mạch điện: linh kiện mới không còn chồng mép lên linh kiện có sẵn.
- Từ trường: sửa dòng ghi chú chữ tối trên nền tối.
- Chụp lại 8 ảnh thẻ trong thư viện mô phỏng, nền sáng và nền tối.

## 2. Hiệu năng va chạm

Điều kiện: bản build, Chromium giả lập 390 px, CPU chậm 4 lần, hai bản đo xen kẽ, 5 lượt.

| Lượt | `1814cbe` (ms mỗi khung) | Bản này |
| --- | --- | --- |
| 1 | 39,8 | 21,1 |
| 2 | 37,3 | 27,5 |
| 3 | 37,2 | 21,0 |
| 4 | 37,1 | 18,6 |
| 5 | 36,9 | 20,6 |
| Trung vị | **37,2** | **21,0** |

- Bản Atelier trước đó (`ebe0904`) là 34,6 ms, nên phần chậm thêm đã được lấy lại và còn nhanh hơn.
- Lượt 2 chậm hơn các lượt khác. Phép đo có dao động, nhưng cả năm lượt đều nhanh hơn bản cũ.
- **Nguyên nhân:** mỗi khung hình viết lại toàn bộ SVG, kể cả bàn, thước và nhãn đứng yên.
- **Cách sửa** (`src/simulations/momentum/index.js`): phần đứng yên chỉ vẽ lại khi điều kiện thay đổi; hai vật di chuyển bằng `transform`; số đo chỉ ghi khi giá trị đổi.
- **Độ chính xác:** so 24 trạng thái (3 cấu hình, 4 thời điểm, 2 bề rộng) với bản cũ: 0 điểm ảnh khác nhau, số đo giống hệt.

## 3. Bảy vấn đề học liệu

Căn cứ và nguồn đầy đủ: [`PHYSICSLAB_LEARNING_INTEGRATION_AUDIT.md`](PHYSICSLAB_LEARNING_INTEGRATION_AUDIT.md), mục 6.

| # | Vấn đề | Trạng thái | Kết quả |
| --- | --- | --- | --- |
| 1 | Câu chọn một có 3 phương án | NEEDS TEACHER REVIEW | Cách soạn thống nhất ở cả 95 câu, không phải lỗi dữ liệu; khác với đề thi (4 phương án) |
| 2 | Câu `q3` lặp số liệu của ví dụ | CORRECTED | 34 câu có số liệu mới; có test chặn lặp lại |
| 3 | `11-circuit-q4` hỏi tên Kirchhoff | CORRECTED | Hỏi ý nghĩa vật lí thay cho tên định luật |
| 4 | Hai câu Đúng/Sai có ý trùng nhau | CORRECTED | Thay ý c của `11-source-q2` và `12-phase-q2` |
| 5 | Các cặp câu gần trùng | CORRECTED | Đổi `10-acceleration-q5`, `10-circular-q2` ý d, `10-forces-q2` ý b |
| 6 | Nhãn mở rộng của bài thấu kính | VERIFIED | Chương trình Vật lí 2018 không có thấu kính; giữ nhãn |
| 7 | Câu chữ mới của ba câu | NEEDS TEACHER REVIEW | Vật lí đúng; câu chữ cần giáo viên duyệt |

40 câu đổi nội dung, giữ mã câu và tăng `version`. Điểm cũ của học sinh vẫn còn. Số lượng 49 bài, 245 câu, 98 ví dụ không đổi.

## 4. Ai làm gì

- **Claude:** bốn mô phỏng, dụng cụ Blender, hiệu năng va chạm, học liệu, kiểm tra và phát hành.
- **Antigravity High:** được giao điện trường và từ trường, nhưng hết quota (429) trước khi sửa tệp nào. Không có đóng góp mã trong đợt này.
- **Antigravity Balanced:** tính lại độc lập 40 câu vừa đổi (không thấy lỗi) và tìm ba lỗi dùng mạch điện trên điện thoại. Claude đã sửa cả ba.

## 5. Kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| `npm run check:release` | exit 0: 431/431 unit test, build, 76 mục trình duyệt PASS |
| Bốn mô phỏng, sáng và tối, 1366 và 390 px (giả lập) | Không có lỗi trang, không tràn ngang |
| Va chạm sau tối ưu | 24 trạng thái giống hệt bản cũ |
| 40 câu vừa đổi, làm trên giao diện thật ở 390 px | 40/40 đáp án đúng được chấm đúng |
| Dữ liệu cũ của học sinh | Điểm, câu sai và ghi chú của phiên bản trước còn nguyên sau khi mở bài mới |

Lần chạy đầu có 8 unit test và 1 mục trình duyệt báo lỗi vì chúng ghi cứng phiên bản và số liệu cũ của các câu vừa đổi. Đã cập nhật giá trị mong đợi theo nội dung mới, giữ nguyên điều mỗi test kiểm tra, và thêm 4 test mới.

**Chưa kiểm tra:** điện thoại và máy tính bảng thật, Safari, máy chiếu, trình đọc màn hình, học sinh dùng thử, đối chiếu sách giáo khoa gốc.

## 6. Phát hành

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/ |
| Commit mã trên production | `0a8411a` (tag local `completion-20261223`), `main` tiến thẳng từ `1814cbe`, không force push. Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `02e66a21-a3f8-4402-94cc-bbf185b1b94b`, success |
| Kiểm tra trước khi push | `npm run check:release`: 431/431 unit test, 76 mục PASS, exit 0 |
| Kiểm tra production | 36 route ở 1366 và 390 px (72/72); 134 ảnh dụng cụ và ảnh thẻ khớp từng byte; 40/40 câu vừa đổi chấm đúng; điểm cũ còn nguyên; không có Service Worker |
| Quay lui | Cloudflare Pages → Deployments → bản của `1814cbe` (`030eeee4`) → Rollback; hoặc `git revert --no-edit 1814cbe..main` rồi push `main`. Tag local: `rollback-before-completion` |

## 7. Việc còn lại

1. Giáo viên trả lời vấn đề 1 và 7 ở mục 3, và cho biết câu thay số một bước có xứng mức "vận dụng" không.
2. Thử trên điện thoại thật với học sinh.
3. Giữ ổn định đồ họa. Đợt sau tập trung vào chất lượng học liệu và độ tin cậy.
