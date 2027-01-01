# PhysicsLab: tài liệu dự án cuối cùng

Đây là nguồn sự thật duy nhất về trạng thái và cách bảo trì PhysicsLab. Khi tài liệu khác nói khác file này, hãy tin file này, rồi kiểm tra lại bằng mã nguồn. Chi tiết kiến trúc nằm ở [`docs/AI_PROJECT_CONTEXT.md`](docs/AI_PROJECT_CONTEXT.md), ngôn ngữ thiết kế ở [`docs/DESIGN.md`](docs/DESIGN.md).

## 1. Giới thiệu

PhysicsLab là website Vật lí THPT miễn phí bằng tiếng Việt, thuộc hệ sinh thái EduLab. Trang chạy tại https://physicslab-edulab.pages.dev/. Không có tài khoản, máy chủ riêng, quảng cáo hay phần trả phí.

## 2. Đối tượng

- Học sinh lớp 10, 11, 12 tự học hoặc học trên lớp, thường dùng điện thoại.
- Giáo viên cần cảnh thí nghiệm để chiếu và phiếu bài tập để in.

## 3. Mục tiêu

Học sinh thấy hiện tượng trước, thao tác trực tiếp lên dụng cụ, đo, rồi mới dùng công thức. Mỗi con số trên màn hình đến từ mô hình tính toán, không phải từ hình vẽ.

## 4. Ngôn ngữ thiết kế

Digital Science Atelier, bản Signature Edition: nền phẳng, thước chia trên thanh điều hướng, chữ Archivo và STIX Two, dụng cụ dựng bằng Blender. Kim, vạch, vectơ và nhãn vẽ trực tiếp từ mô hình. Quy tắc đầy đủ ở [`docs/DESIGN.md`](docs/DESIGN.md).

## 5. Kiến trúc thư mục

| Đường dẫn | Nội dung |
| --- | --- |
| `src/main.js`, `src/app/` | Khởi động, router, khung trang, trình đọc bài, chấm bài |
| `src/core/` | Mô hình vật lí, bộ chấm điểm, lưu trữ, sao lưu |
| `src/data/` | Danh mục mô phỏng, chương trình, bài học, câu hỏi, mạch mẫu |
| `src/engines/` | Đồng hồ thời gian, đồ thị, vectơ, dụng cụ |
| `src/core/field/`, `src/field/` | PhysicsLab Field: mô hình vật lí; trạng thái, cảnh 3D và điều khiển |
| `src/pages/` | Các trang: học tập, thí nghiệm, lắp mạch, phiếu bài tập, công cụ, 3D |
| `src/simulations/` | Giao diện từng mô phỏng |
| `src/styles/` | CSS theo trang |
| `public/` | Ảnh dụng cụ `kit/`, ảnh thẻ, hình câu hỏi `learning/`, phông chữ, `sw.js` |
| `scripts/` | Kiểm tra tĩnh, kiểm tra trình duyệt, mã dựng Blender |
| `tests/` | Unit test chạy bằng Node |

## 6. Công nghệ

JavaScript thuần (ES modules), Vite, CSS, Canvas và SVG. Node.js từ 22.12. Kiểm tra trình duyệt bằng Playwright. Ảnh dụng cụ render bằng Blender Cycles từ `scripts/blender/render-kit.py`. Gói `three` chỉ dùng cho PhysicsLab Field và chỉ nạp khi mở trang đó.

## 7. Cấu trúc Learning

Mỗi bài đi theo năm bước: hiểu kiến thức, quan sát mô phỏng, thử nghiệm, làm bài và xem phản hồi, tự tóm tắt. Mỗi bài có mục tiêu, kiến thức cần có, kí hiệu và đơn vị, hai ví dụ có lời giải, nhiệm vụ gắn với mô phỏng hoặc bàn thí nghiệm khi có, và phần luyện tập.

- Luyện tập: xem phản hồi từng câu. Kiểm tra: nộp cả bài rồi mới xem.
- Học sinh đã xem lời giải thì điểm bài kiểm tra ngay sau đó không ghi vào tiến độ.
- Trang ôn tập tạo đề theo lớp, chủ đề, và gom các câu từng làm sai.
- Đây là bài luyện tập, không phải đề thi theo cấu trúc chính thức của Bộ.

## 8. Danh sách bài học

49 bài: 17 bài lớp 10, 16 bài lớp 11, 16 bài lớp 12.

**Lớp 10**

| Mã bài | Tên bài | Số câu |
| --- | --- | --- |
| `10-intro` | Đối tượng và phương pháp nghiên cứu Vật lí | 6 |
| `10-measure` | Phép đo và sai số | 7 |
| `10-speed` | Độ dịch chuyển và tốc độ | 7 |
| `10-acceleration` | Gia tốc và biến đổi vận tốc | 6 |
| `10-freefall` | Sự rơi tự do và ném ngang | 7 |
| `10-kinematics` | Chuyển động thẳng và đồ thị | 7 |
| `10-projectile` | Chuyển động ném xiên | 7 |
| `10-forces` | Tổng hợp và phân tích lực | 6 |
| `10-equilibrium` | Điều kiện cân bằng của chất điểm | 7 |
| `10-friction` | Lực ma sát và mặt phẳng nghiêng | 7 |
| `10-energy` | Công và định lí động năng | 6 |
| `10-power` | Công suất và tốc độ thực hiện công | 6 |
| `10-kinetic` | Động năng, thế năng và cơ năng | 7 |
| `10-momentum` | Bảo toàn động lượng và va chạm | 7 |
| `10-circular` | Chuyển động tròn đều | 7 |
| `10-deformation` | Định luật Hooke và đàn hồi | 6 |
| `newton-discovery` | Ba định luật Newton và hợp lực | 7 |

**Lớp 11**

| Mã bài | Tên bài | Số câu |
| --- | --- | --- |
| `11-osc` | Dao động điều hòa | 7 |
| `11-osc-energy` | Năng lượng trong dao động điều hòa | 6 |
| `11-damping` | Dao động tắt dần và cộng hưởng | 7 |
| `11-wavelength` | Bước sóng, tần số, chu kì | 6 |
| `11-standing` | Sóng dừng và phản xạ | 7 |
| `11-interf` | Giao thoa và sóng dừng | 7 |
| `11-field` | Điện tích, điện trường, điện thế | 6 |
| `11-potential` | Điện thế và hiệu điện thế | 6 |
| `11-capacitor` | Tụ điện và điện dung | 6 |
| `11-current` | Dòng điện, định luật Ohm | 7 |
| `11-electric-power` | Năng lượng và công suất điện | 7 |
| `11-source` | Nguồn điện và điện trở trong | 7 |
| `11-circuit` | Mạch nối tiếp, song song và định luật Kirchhoff | 7 |
| `11-lens-extension` | Ảnh qua thấu kính hội tụ | 6 |
| `11-gravity-elective` | Trường hấp dẫn | 6 |
| `wave-discovery` | Sóng cơ và tốc độ truyền sóng | 6 |

**Lớp 12**

| Mã bài | Tên bài | Số câu |
| --- | --- | --- |
| `12-thermal` | Nội năng và nguyên lí I nhiệt động lực học | 7 |
| `12-temperature` | Thang nhiệt độ và nhiệt kế | 6 |
| `12-phase` | Chuyển thể và nhiệt nóng chảy | 7 |
| `12-specific-heat` | Nhiệt dung riêng | 6 |
| `12-calorimetry` | Truyền nhiệt và cân bằng nhiệt | 6 |
| `12-isothermal` | Định luật Boyle – quá trình đẳng nhiệt | 6 |
| `12-isochoric` | Quá trình đẳng tích và đẳng áp | 7 |
| `12-magnet` | Từ trường và lực Lorentz | 6 |
| `12-induction` | Cảm ứng điện từ và định luật Faraday–Lenz | 7 |
| `12-magnetic-force` | Lực từ và dòng điện trong từ trường | 6 |
| `12-atom` | Cấu tạo và năng lượng liên kết hạt nhân | 7 |
| `12-half-life` | Chu kì bán rã | 6 |
| `12-nuclear` | Hạt nhân, phóng xạ và an toàn bức xạ | 7 |
| `12-ac-elective` | Dòng điện xoay chiều | 7 |
| `12-quantum-elective` | Vật lí lượng tử | 6 |
| `ideal-gas-discovery` | Khí lí tưởng và phương trình trạng thái | 7 |

## 9. Kho câu hỏi

321 câu, tất cả đều tự soạn. 98 ví dụ có lời giải.

| Dạng | Số câu | | Mức | Số câu | | Lớp | Số câu |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Bốn phương án A–D | 110 | | Nhận biết | 96 | | 10 | 113 |
| Đúng/sai bốn ý | 60 | | Thông hiểu | 132 | | 11 | 104 |
| Trả lời số | 102 | | Vận dụng | 73 | | 12 | 104 |
| Trả lời ngắn | 49 | | Vận dụng cao | 20 | | | |

Bốn trạng thái kiểm duyệt luôn ghi riêng, không gộp (`src/data/learning/review-status.js`):

| Trạng thái | Hiện tại |
| --- | --- |
| Phù hợp chương trình GDPT 2018 | Theo bản đồ `src/data/thpt-program.js` |
| Đã kiểm tra nội bộ | Đáp án được tính lại độc lập và có test |
| Đã đối chiếu SGK gốc | Chưa có câu nào. Dự án không có bản SGK gốc |
| Đã được giáo viên duyệt | Chưa có câu nào |

`10-forces-q1`, `11-damping-q2`, `11-lens-extension-q2`: **INTERNAL VERIFIED — TEACHER REVIEW PENDING**.

## 10. Mô phỏng

14 mô phỏng, khai báo trong `src/data/registry.js`: chuyển động ném xiên, mặt phẳng nghiêng, định luật Newton, ma sát, công và động năng, động lượng và va chạm, lò xo, con lắc đơn, sóng trên dây, mạch điện, điện trường, từ trường, thấu kính, khí lí tưởng.

Con lắc đơn giải phương trình phi tuyến, nên chu kì ở góc lớn dài hơn công thức `T = 2π√(l/g)`. Trang so sánh hai kết quả cho học sinh thấy. Chương trình 2018 không nêu tên con lắc đơn trong yêu cầu cần đạt; đây là ví dụ của phần dao động.

## 11. Phòng thí nghiệm

16 bài, khai báo trong `src/core/lab-experiments.js`: định luật II Newton, Hooke, Ohm, tốc độ truyền sóng, thấu kính, khí lí tưởng, ma sát, công và động năng, va chạm, dao động lò xo, giao thoa, lực Lorentz, cảm ứng điện từ, ném xiên, mặt phẳng nghiêng, lực đẩy Ác-si-mét.

Bàn Ác-si-mét: học sinh nhúng vật bằng tay, đọc lực kế và lượng chất lỏng tràn ra, rồi so `P − F` với `ρgV`. Mô hình lấy `g = 9,8 m/s²`, bỏ qua sức căng bề mặt và lực đẩy của không khí.

## 12. Bộ lắp mạch điện

Bộ giải ở `src/core/circuit-workbench.js` dùng phương pháp điện thế nút cho mạch một chiều ở trạng thái ổn định.

- Linh kiện có từ trước: nguồn, điện trở, bóng đèn, công tắc, ampe kế, vôn kế, dây nối.
- Linh kiện mới: pin có điện trở trong, nguồn điều chỉnh 0,5–24 V, biến trở con chạy 100 Ω, công tắc chuyển mạch, nút nhấn, đồng hồ đa năng (V, A, Ω).
- 11 mạch mẫu trong `src/data/circuit-tasks.js`: nối tiếp, song song, định luật Ohm, hai điện trở, hỗn hợp, đo U, đo I, công suất, điện trở trong, chia điện áp, đèn cầu thang.
- Cảnh báo có lí do và cách sửa: ngắn mạch, nguồn mâu thuẫn, mạch hở, pin bị nối tắt, mắc sai ampe kế, mắc sai vôn kế, đo Ω khi mạch còn điện.

Giới hạn: không có dòng xoay chiều, tụ điện, cuộn cảm hay điôt. Điện trở bóng đèn không đổi theo nhiệt độ. Không mô phỏng cháy hỏng linh kiện.

## 13. Dành cho giáo viên

- Trang **Phiếu bài tập** (`#/worksheet` hoặc `#/worksheet/<mã bài>`): lọc theo lớp, bài, mức, dạng; thêm nhiệm vụ thí nghiệm; in hoặc lưu PDF; đáp án nằm ở trang riêng và chỉ in khi chọn.
- Chiếu từng câu toàn màn hình, bấm mới hiện đáp án.
- Vai trò giáo viên chỉ đổi giao diện trên máy đó. Không có lớp học, tài khoản hay thu bài.

## 14. Tiến độ học

Tiến độ gồm bài đã học, điểm tốt nhất, điểm các lần gần đây, câu cần làm lại và ghi chú. Mỗi lần làm bài lưu kèm phiên bản của từng câu, nên câu được sửa về sau không làm sai lịch sử cũ.

## 15. Lưu trữ

Mọi dữ liệu nằm trong trình duyệt của người dùng.

| Khóa | Nội dung |
| --- | --- |
| `physicslab.progress.v1` | Bài đã xem, tiến độ, phiên học |
| `physicslab.learning.v1` | Lần làm bài, lịch sử điểm (`history`, không bắt buộc), câu sai, ghi chú |
| `physicslab.experiments.v1` | Bản nháp và các lần chạy thí nghiệm |
| `physicslab.field.v1` | Sổ thí nghiệm của PhysicsLab Field (từ 4.1) |
| `physicslab.circuit-workbench.v1` | Mạch đang lắp, bảng số đo, mạch mẫu đang chọn (`task`, không bắt buộc) |
| `physicslab.theme`, `physicslab.role`, `physicslab.lab-mode`, `physicslab.simulation-mode`, `physicslab.simulation-hints` | Tùy chọn giao diện |

Các trường mới đều không bắt buộc, nên dữ liệu cũ mở được mà không cần chuyển đổi. Không đổi tên khóa. Dữ liệu hỏng hoặc khác phiên bản được giữ nguyên, không ghi đè.

## 16. Kiểm thử

| Lệnh | Việc |
| --- | --- |
| `npm run check:core` | Kiểm tra cú pháp và unit test |
| `npm run check` | Như trên và build |
| `npm run check:browser` | Thao tác thật trong trình duyệt |
| `npm run check:release` | Toàn bộ, bắt buộc trước khi phát hành |

Test PASS không có nghĩa là chuyên gia đã duyệt nội dung.

## 17. Quy tắc sửa nội dung

1. Đọc [`docs/standards/PHYSICSLAB_QUESTION_DESIGN_STANDARD.md`](docs/standards/PHYSICSLAB_QUESTION_DESIGN_STANDARD.md).
2. Không đổi `id` của câu hỏi. Câu đã phát hành mà đổi nội dung thì phải tăng `version`.
3. Tính lại đáp án độc lập và thêm phép tính đó vào test. Không sửa test cho khớp với đáp án sai.
4. Không chép đề hay sách. Không ghi nguồn chưa kiểm tra.
5. Khi giáo viên duyệt một câu, chuyển `id` sang `TEACHER_APPROVED` và ghi tên người duyệt trong tài liệu.

## 18. Quy tắc thêm mô phỏng

1. Viết mô hình trong `src/core/`, không phụ thuộc giao diện, và test so với lời giải giải tích.
2. Tạo `src/simulations/<tên>/` và khai báo trong registry bằng dynamic import.
3. Dừng vòng lặp và gỡ sự kiện khi rời trang.
4. Thêm ảnh thẻ sáng và tối, hướng dẫn, ba gợi ý khám phá, và cập nhật số đếm trong test.

## 19. Quy tắc thêm bài thí nghiệm

1. Khai báo trong `LAB_EXPERIMENTS` và khai báo sai số dụng cụ trong `src/core/equipment.js`.
2. Vẽ bàn trong `src/pages/benches/`. Học sinh phải thao tác trực tiếp lên dụng cụ.
3. Nối với yêu cầu cần đạt trong `src/data/thpt-program.js`. Nếu không có yêu cầu phù hợp thì ghi rõ.
4. Kiểm tra ở 390 px và 1440 px, nền sáng và tối.

## 20. Build và deploy

`npm ci`, rồi `npm run build` tạo thư mục `dist/`. Mỗi lần push lên `main`, Cloudflare Pages tự phát hành. Nhánh khác tạo bản xem trước. Không force push. Chỉ push `main` khi chủ dự án đồng ý và `check:release` PASS.

## 21. Giới hạn khoa học và sư phạm

- Nội dung chưa được giáo viên duyệt và chưa đối chiếu với SGK gốc.
- Các mô hình đã đơn giản hóa; giả định ghi ngay trên trang.
- Kiểm tra điện thoại dùng trình duyệt giả lập. Chưa thử trên điện thoại, Safari, máy chiếu hay trình đọc màn hình thật.
- Chưa có số liệu về hiệu quả học tập với học sinh thật.

## 22. Những thứ không được đổi

- Khóa lưu trữ, `id` bài học, câu hỏi, mô phỏng và thí nghiệm.
- `public/sw.js`: file này gỡ Service Worker cũ trên máy người dùng. Không thêm lại chế độ offline.
- Dynamic import của các trang và mô phỏng.
- Logo và dòng "Thuộc hệ sinh thái EduLab".
- Nhánh `backup/pre-consolidation-20261221` và các file chưa rõ chủ sở hữu trong thư mục dự án.

## 23. Quay lui

- Nhanh nhất: Cloudflare Pages → Deployments → bản của `a633bda` (`d47bddcd`) → Rollback.
- Quay về 4.3: bản của `5f19ec7`, hoặc `git revert --no-edit rollback-before-5.0..main` rồi push.
- Quay về 4.2: bản của `d6f01da`, hoặc `git revert --no-edit rollback-before-4.3..main` rồi push.
- Bằng Git: `git revert --no-edit a633bda..main` rồi push `main`. Không reset, không force push.
- Tag trên máy: `rollback-before-final` (trước bản cuối), `final-20261223` (bản cuối).
- Quay lui không làm mất dữ liệu học sinh: các trường mới đều không bắt buộc và bản cũ bỏ qua chúng.

## 24. Trạng thái cuối

**ACTIVE DEVELOPMENT, phiên bản 5.0.0 (2027-01-01).** Chế độ bảo trì của bản 3.0 kết thúc khi chủ dự án mở lại phát triển cho PhysicsLab Field. Phần còn lại của trang vẫn theo quy tắc cũ: sửa lỗi, sửa nội dung theo góp ý của giáo viên, cập nhật gói phụ thuộc.

Giao diện 5.0: [câu hỏi mở đầu, màu giấy, ảnh dụng cụ](docs/PHYSICSLAB_5_0_UI.md).

Lượt hoàn thiện 4.3: [tổng quan](docs/PHYSICSLAB_4_3_FINAL_QUALITY.md), [giao diện, kèm danh sách lỗi không được tạo lại](docs/PHYSICSLAB_UI_UNSLOP_AUDIT.md), [hồi quy bàn 3D](docs/PHYSICSLAB_3D_REGRESSION_REPORT.md).

Bàn 3D của mô phỏng và Laboratory (4.2): [tổng quan](docs/PHYSICSLAB_4_2_IMMERSIVE_LABORATORY.md), [kiến trúc](docs/PHYSICSLAB_3D_SCENE_ARCHITECTURE.md), [kiểm chứng khoa học](docs/PHYSICSLAB_4_2_SCIENTIFIC_VALIDATION.md), [duyệt hình ảnh](docs/PHYSICSLAB_4_2_VISUAL_REVIEW.md).

PhysicsLab Field: [kiến trúc](docs/PHYSICSLAB_FIELD_ARCHITECTURE.md), [kiểm chứng khoa học](docs/PHYSICSLAB_FIELD_SCIENTIFIC_VALIDATION.md), [duyệt hình ảnh](docs/PHYSICSLAB_FIELD_VISUAL_REVIEW.md), [phát hành 4.0](docs/PHYSICSLAB_FIELD_RELEASE.md), [bản 4.1 Field Elite](docs/PHYSICSLAB_FIELD_ELITE.md), [chuẩn bị ngày thi](docs/PHYSICSLAB_FIELD_CONTEST_GUIDE.md).

Commit, mã deployment và kết quả kiểm tra production ghi ở đầu [`docs/PHYSICSLAB_MASTER_STATUS.md`](docs/PHYSICSLAB_MASTER_STATUS.md).

Còn chờ người thật: giáo viên duyệt câu hỏi, đối chiếu SGK gốc, thử trên thiết bị thật.
