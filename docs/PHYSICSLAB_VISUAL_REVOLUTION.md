# PhysicsLab — Trình chiếu và khả năng đọc (2026-12-21)

Nhánh `release/2.5-rc-kntt`, chưa commit, chưa push, chưa deploy.

## HOTFIX REQUIRED — deep-link phòng thí nghiệm

**Đã xác minh trên production** (`https://physicslab-edulab.pages.dev`, hồ sơ trình duyệt trống, không dùng dữ liệu thật).

- Hiện tượng: mở thẳng `#/lab/<bài>` thì bàn nhận thông số của bài đang lưu trước đó, không phải của bài được mở. 11/12 bài lỗi (bài mặc định không lỗi).
- Hậu quả: bàn trống hoặc "ngoài phạm vi mô hình", và thông số sai bị ghi vào phiên lưu. **Phép đo đã ghi không bị mất.**
- Mức độ: cao. Đường dẫn chia sẻ cho học sinh là đúng loại đường dẫn này.
- Nguyên nhân: `src/pages/lab.js` gán `activeExperimentId` trước khi phát sự kiện `change`.
- Phiên đã bị lưu hỏng tự hồi phục khi mở bằng mã đã sửa (thử 11/11), vì `cleanExperimentSetup` bỏ khoá lạ và lấy giá trị mặc định. Khoá trùng tên giữa hai bài có thể giữ giá trị cũ, đã kẹp trong giới hạn.
- Mã hiện tại: 12/12 deep-link đúng qua 4 lần tải lại; chuyển bài 22 lượt không lỗi; 1 phép đo giữ nguyên qua 5 lần đổi đường dẫn; các route `hooke-law`, `ohms-law`, `gas-law`, `advanced-*` mở đúng.

**Phát hành riêng:** `docs/visual-revolution/HOTFIX_LAB_DEEPLINK.patch` (chỉ `lab.js` và một kiểm tra hồi quy). Đã áp lên bản sao của `HEAD` (= `origin/main`) và chạy `npm run check:release`: đạt, 375/375 test. Cách làm: tạo nhánh từ `main`, `git apply`, chạy gate, mở preview Cloudflare, rồi mới merge. Push lên `main` là deploy.

## Trình chiếu 13 mô phỏng

Ảnh trước/sau 1280×720: `docs/visual-revolution/evidence/presentation/`.

Thay đổi: `src/app/presentation-fit.js` và `src/styles/presentation.css`.

- Thanh trên gọn lại; ẩn tiêu đề trùng, tìm nhanh, dòng giải thích chế độ, gợi ý thao tác và thẻ tự kiểm tra của mạch điện.
- Cảnh cao bằng phần màn hình còn lại; bốn cảnh cơ học phóng nguyên khối (khối, xe, vectơ, chữ cùng tỉ lệ).
- Nhãn SVG được tính theo pixel màn hình: tối thiểu 15 px ở 720p, tăng đến khoảng 21,7 px ở 1080p. Sóng trên dây và máng nghiêng giữ cỡ tự nhiên trên màn rộng.
- Viền chữ để nhãn không lẫn vào lưới, đường sức, tia sáng. Không nhãn nào bị dời khỏi vị trí vật lí, trừ tiêu đề từ trường, chữ "MẶT ĐẤT", nhãn đỉnh quỹ đạo và nhãn F_đh.

| Mô phỏng | Chữ nhỏ nhất 720p trước → sau (px) | Cặp nhãn chồng 720p/768p/1080p sau |
| --- | --- | --- |
| Ném xiên | 10,1 → 15 | 0 |
| Máng nghiêng | 15,8 → 19,4 | 1 (`30°` × `P = …`, có từ trước) |
| Newton | 10,1 → 15 | 0 |
| Ma sát | 11 → 15 | 0 |
| Công và động năng | 11,5 → 15 | 0 |
| Va chạm | 11,5 → 15 | 0 |
| Lò xo | nhãn HTML, không đo bằng công cụ SVG | xem ảnh |
| Sóng trên dây | 19,7 → 21 | 0 |
| Mạch điện | 7,6 → 15 | 0 |
| Điện trường | 11,9 → 14,9 | 0 |
| Từ trường | 12,7 → 14,9 | 0 |
| Thấu kính | 11,2 → 14,9 | 0 |
| Khí lí tưởng | 3,5 → 15 (trừ mặt đồng hồ: 5,1) | 0 |

Vùng cảnh ở 1366×768 lớn hơn 1,7–2,9 lần. Đổi kích thước và thoát bằng Esc: 13/13 về đúng bố cục cũ.

## Dụng cụ và thao tác

- Máng nghiêng: tay nắm góc dời xuống thân máng (cùng tia nên góc đọc không đổi), tay nắm gần con trỏ nhất được chọn. Đã kéo thử bằng chuột.
- Ma sát: mũi tên ma sát không còn bị cắt ở 53 N, nên ma sát nghỉ 80 N vẽ bằng lực kéo (lỗi có sẵn trong mã đã commit).
- Newton/ma sát: thang lực đứng lại gần mép phải thay vì cắt ngắn mũi tên.
- Máy phóng: trục nòng trùng quỹ đạo (đợt trước lệch 14 px).
- Vôn kế: số đọc và thang đo tách hai dòng.
- Sprite: một ảnh lỗi không còn chặn việc vẽ lại các ảnh khác.
- Blender: đợt này không tạo hay sửa asset.

## Phản biện Antigravity

Balanced (`gemini-4-neon-low`, đọc ảnh chụp):

| # | Nhận xét | Quyết định |
| --- | --- | --- |
| 1 | Hai hàng điều khiển tốn chiều cao | DEFER: đã bỏ dòng giải thích; nút Khám phá/Phân tích là chức năng cần giữ |
| 2 | Thấu kính: A′, B′, ẢNH RÕ dính tia | ACCEPT một phần: thêm viền chữ, chưa dời nhãn |
| 3 | Nhãn F_mst lẫn vào mặt bàn | ACCEPT: thêm viền chữ cho Newton |
| 4 | Cột thiết lập bị cắt | DEFER: nội dung vẫn cuộn tới được |
| 5 | Gợi ý dưới máng bị cắt | ACCEPT: ẩn khi trình chiếu |
| 6 | Nhãn điện tích lẫn đường sức | REJECT: đã có viền chữ, ảnh cho thấy đọc được |
| 7 | Chen chúc ở gốc ném | DEFER |
| 8 | Thẻ tự kiểm tra chiếm chỗ | ACCEPT |
| 9 | Đáy bình khí chật | REJECT: đo không có cặp chồng |
| 10 | Ký hiệu ⊗ lấn nhãn | ACCEPT: làm mờ ký hiệu |

High (`gemini-4-neon-high`, đọc diff):

| # | Nhận xét | Quyết định |
| --- | --- | --- |
| 1 | Mũi tên lực bị kẹp ở mép phải | ACCEPT, đã sửa |
| 2 | Quy tắc CSS 12/13 px không bao giờ áp dụng | ACCEPT, đã xoá |
| 3 | Mũi tên ma sát bị cắt, sai cân bằng lực | ACCEPT, đã sửa |
| 4 | Một sprite lỗi chặn vẽ lại | ACCEPT, dùng `allSettled` |
| 5 | `--fit-h` gây tràn, `--u` không xoá | REJECT: đo không tràn, quy tắc chỉ áp khi trình chiếu, thoát về đúng bố cục |
| 6 | Xe trượt qua tay nắm góc thì hai vùng chồng | DEFER: chọn theo khoảng cách; vòng tròn có lúc chồng hình |
| 7 | Thước thấu kính tràn khung | REJECT: thấu kính cố định x = 495, thước nằm trong 79–911 |
| 8 | Nòng súng lệch quỹ đạo | ACCEPT, đã sửa |
| 9 | Chữ từ trường bị cắt đỉnh | REJECT: ảnh 720p và 1080p không cắt |
| 10 | Vôn kế tốn hiệu năng, tràn chữ | Hiệu năng: REJECT (120 FPS, heap ổn). Tràn chữ: ACCEPT |

## Hiệu năng

Chromium có giao diện, RTX 2050, 1920×1080, màn 120 Hz:

- 10 mô phỏng có nút chạy: 118–120 FPS, khung p95 9 ms, cả thường và trình chiếu.
- Chuyển mô phỏng: 43–137 ms (máy chủ dev cục bộ, không phải mạng thật).
- Heap 8,0 → 8,2 MB sau 5 vòng 13 mô phỏng; listener và node không đổi.
- Sprite: 148 KB.

Chưa đo trên máy yếu, điện thoại thật, máy chiếu thật.

## Ngoài phòng thí nghiệm

Home, Thư viện, Khám phá 3D, Công cụ, Teacher Studio: không tràn ngang, không lỗi console ở 1280×720 và 390×844; không sửa. 49 bài Learning không có hình vẽ riêng. Trong mã không có trang "Showcase".

## Giới hạn còn lại

- **Điện thoại dọc:** chữ SVG vẫn nhỏ (khoảng 4–12 px) vì viewBox cố định co theo chiều rộng. Chỉ thêm dòng gợi ý xoay ngang/phóng to. Sửa thật cần bố cục dọc riêng cho từng cảnh.
- Tablet 768: còn 4 cặp nhãn chạm nhau (ném xiên, máng nghiêng, Newton, từ trường).
- Mặt đồng hồ áp suất chữ 5–10 px; số đọc áp suất nằm ở ô bên cạnh, cỡ lớn.
- Chưa thử Firefox, Safari, cảm ứng thật, chiếu thật trong lớp.
- Công cụ: 6 nhãn SVG dưới 9 px ở điện thoại.

## Release gate

`npm run check:release`: **PASS** (377/377 unit test, 75 dòng PASS trình duyệt và online, build đạt). `git diff --check`: không lỗi.

## Hotfix deep-link: đã lên Preview, chưa lên production (2026-12-21)

- Nhánh `hotfix/lab-deeplink`, commit `369773ec37fd8e5cd2b291a8c2f774e3cde29487` (cha `0ab56a6`, đúng bản production đang chạy). Tệp đổi: `src/pages/lab.js`, `scripts/browser-check.cjs`.
- `npm run check:release` PASS (375/375 unit test, build, browser, online); `git diff --check` sạch.
- Preview: https://2c9584fd.physicslab-edulab.pages.dev (alias https://hotfix-lab-deeplink.physicslab-edulab.pages.dev).
- Preview, 12 bàn, hồ sơ trình duyệt trống: mở trực tiếp, reload, chuyển bài, phiên cũ, phiên bị production lưu sai, giữ số đo: 0 lỗi.
- Production cùng bộ kiểm thử: 11/12 sai ở lần mở đầu. Đính chính mức độ: tải lại trang là bàn đúng trở lại, kể cả trên production; vì vậy kiểm thử "phiên lưu sai" không phân biệt được bản lỗi và bản vá.
- Rollback sau khi merge: `git revert 369773e` trên `main`, hoặc Rollback trên Cloudflare Pages về deployment `4747dda9` (commit `0ab56a6`).

### Đã phát hành hotfix deep-link lên production (2026-12-21)

- `main` fast-forward `0ab56a6` → `369773ec37fd8e5cd2b291a8c2f774e3cde29487`; Cloudflare deployment `1448bc7c-cf8b-484e-9b2d-7ed3113d7472`.
- Release gate trên đúng commit: PASS, 375/375.
- Production: 12/12 deep-link đúng ngay lần mở đầu; reload, chuyển bài, phiên cũ (kể cả dữ liệu chụp từ bản trước), giữ số đo, console: 0 lỗi.
- Một lần timeout 30 s khi mở `#/lab` ngay sau deploy; 30/30 lần thử sau đó và lần chạy lại toàn bộ đều đạt. Nguyên nhân chưa xác định.
- Rollback: `git revert 369773e` trên `main`, hoặc deployment `4747dda9` (`0ab56a6`).

## Đợt hoàn thiện (2026-12-21), nhánh `release/2.5-visual-revolution` trên nền `369773e`

> Lịch sử: worktree và snapshot nêu dưới đây đã được hợp nhất về `D:\EduLab\PhysicsLab` rồi xoá; trạng thái hiện tại ở `PHYSICSLAB_MASTER_STATUS.md`.

Worktree `D:\EduLab\PhysicsLab-vr`; chưa commit, chưa push. Bản sao lưu phần chưa commit: `D:\EduLab\_snapshots\physicslab-vr-20261221`.

### Điện thoại dọc và máy tính bảng
- Dưới 900 px, cảnh SVG khung ngang được dựng rộng 660 px trong khung vuốt ngang, chữ tối thiểu 11 px, có nút "Xem toàn cảnh". Trước: chữ 2,3–6 px ở bảy cảnh.
- Bàn canvas Laboratory rộng 660 px dưới 600 px; vuốt nền thì cuộn, kéo từ tay nắm thì không cuộn.
- Link một thí nghiệm mở thẳng vào bàn (trước: bàn cách đầu trang 1400–2700 px).
- Ẩn tiêu đề lặp và dòng "Dùng Tab" trên điện thoại.
- Đo 320/390/430/768/1280/1920: không còn cặp nhãn SVG chồng nhau; không cuộn ngang trang. Trình chiếu 1280×720, 1366×768, 1920×1080: 13/13 về đúng bố cục khi thoát, có Teacher Studio.
- Còn nhỏ: số trên mặt đồng hồ áp suất (4,7 px, giá trị có ở ô số bên cạnh); chữ cơ học 9,4–10 px.

### Kiểm thử
- `npm run check:release` PASS: 377/377 unit, 76 dòng PASS; thêm kiểm thử điện thoại và link Lab. `git diff --check` sạch.
- Giả lập máy yếu (Chromium tắt GPU, giảm CPU, cùng một máy, **không phải thiết bị thật**): ×4 được 47–75 FPS; ×6 được 28–45 FPS; mở trang dưới 2 s.

### Phản biện Antigravity (đợt này)
| Nguồn | Nhận xét | Quyết định |
|---|---|---|
| High | Khung phóng to của bàn khí gắn lúc bàn còn ẩn | Nhận, sửa |
| High | Nút toàn cảnh kẹt sau khi xoay máy; thiếu kiểm tra SVG; chế độ đầu dò khoá cuộn; khung cuộn chưa dùng được bằng bàn phím | Nhận, sửa |
| High | Nhãn trục y lật sang phía âm khi xe gần đỉnh dốc | Nhận, sửa |
| High | Tay nắm SVG không kéo được vì `touch-action` | Bác: kiểm thử chạm piston, núm từ trường, góc dốc, ngắm bắn đều chạy |
| High | Nhãn N/P đặt sai; hàm vẽ chạy sau khi huỷ | Bác: nhãn N đã căn phải, P vẫn trên mặt sàn, hàm vẽ có chặn `disposed`/`active` |
| Balanced | Thiếu gợi ý vuốt; tiêu đề lặp; hướng dẫn "Dùng Tab" | Nhận, sửa |
| Balanced | Cảnh bị cắt ở chế độ phóng to | Bác một phần: chủ ý, đã thêm gợi ý |
| Balanced | Đổi tên "Đầu dò"; thống nhất thanh điều khiển; nhãn dày quanh máy phóng | Hoãn: cần chủ dự án quyết |

### Laboratory theo góc nhìn học sinh
Đối chiếu theo `src/data/thpt-program.js` (Chương trình GDPT của Bộ). **Chưa đối chiếu SGK Kết nối tri thức vì không có bản gốc: cần giáo viên xác nhận.**

| Bài | Lớp · chủ đề | Học sinh đổi | Kết quả cần rút ra |
|---|---|---|---|
| newton-second-law | 10 · Động lực học | lực, khối lượng | a = ΣF/m |
| hooke-law | 10 · Biến dạng | quả cân | F = k·Δl |
| ohms-law | 11 · Dòng điện | mạch, nguồn, điện trở | I = U/R |
| wave-speed | 11 · Sóng | quãng đường đầu dò | v = d/t |
| thin-lens | 11 · mở rộng | vị trí vật | quan hệ d, d′, f |
| gas-law | 12 · Khí lí tưởng | thể tích, nhiệt | pV = nRT |
| friction | 10 · Động lực học | lực kéo | ngưỡng trượt, Fms |
| work-energy | 10 · Công, năng lượng | quãng đường | A = ΔWđ |
| momentum-collision | 10 · Động lượng | vận tốc | p trước = p sau |
| spring-oscillation | 11 · Dao động | biên độ | a = −ω²x |
| wave-interference | 11 · Sóng | độ lệch pha | tăng cường, triệt tiêu |
| lorentz-force | 12 · Từ trường | hướng vận tốc, B | F = qvB sinα |
| electromagnetic-induction | 12 · Cảm ứng | tần số quay | e tỉ lệ tốc độ biến thiên từ thông |
| projectile-motion | 10 · Động học | góc phóng | tầm xa theo góc |
| inclined-plane | 10 · (chung mục ma sát, chưa gắn `labId`) | góc nghiêng | a theo góc và ma sát |

Cả 15 bài mở ra thấy bàn và một câu chỉ thao tác; thanh trượt nâng cao đóng mặc định. Chưa kiểm với học sinh thật. Hai điểm còn mở (thanh 5 bước, trạm chuyên sâu) đã xử lý ở mục dưới.

Ảnh từ mã cuối: `docs/visual-revolution/evidence/final/`.

### Sửa UX cuối trước Preview (chủ dự án yêu cầu)
- Thanh hướng dẫn của cả bốn loại bàn còn 3 bước: Thử, Quan sát, Kết luận. Không khoá thao tác; không còn bước bắt mở danh mục dụng cụ. "Kết luận" hoàn thành khi có 3 giá trị khác nhau và đã viết kết luận hoặc xuất dữ liệu.
- "Trạm thực hành chuyên sâu" đóng mặc định; mở bằng tay hoặc bằng link `#/lab/advanced-*`. Chức năng và dữ liệu giữ nguyên.
- 15/15 bàn, máy tính và điện thoại: mở bằng link vào đúng bàn, 3 bước, ghi số đo và tải lại vẫn còn (12 bàn dùng chung), 0 lỗi console.
- Antigravity Balanced: nhận đổi "tay nắm" thành "dụng cụ" và thu gọn thanh hướng dẫn trên điện thoại.

## Preview (2026-12-21)

- Commit `44abe97bbe1369f2627fda29a7406c57cc2f51be` (cha `369773e`), nhánh `release/2.5-visual-revolution`.
- Cloudflare deployment `e5a93ff5-3d1c-452c-ba23-5b50ac4119fb`: https://e5a93ff5.physicslab-edulab.pages.dev (alias https://release-2-5-visual-revolutio.physicslab-edulab.pages.dev).
- Trước commit: `check:release` PASS (377/377 unit, 76 PASS), `git diff --check` sạch; `gstack-checks`: build PASS, test PASS, báo UNMAPPED 2 tệp (repo chưa khai báo ánh xạ test).
- Trên Preview: browser-check PASS (71 mục); 15 bàn Lab máy tính và điện thoại 0 lỗi; 12 deep-link, phiên cũ, giữ số đo 0 lỗi; 13 mô phỏng × 320/390/768/1280 không chồng nhãn, không cuộn ngang; trình chiếu 3 độ phân giải và Teacher Studio 13/13; kéo chạm đạt.
- Chưa kiểm: điện thoại thật, Safari, Firefox, máy chiếu thật, máy cấu hình yếu thật, học sinh dùng thử, đối chiếu SGK Kết nối tri thức.
- Production vẫn là `369773e`.
