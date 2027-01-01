# PhysicsLab — Master Status (2027-01-01)

**Trạng thái hiện tại: ACTIVE DEVELOPMENT, phiên bản 5.0.0, đang chạy trên production.** Tài liệu tổng: [`PHYSICSLAB_FINAL_PROJECT.md`](../PHYSICSLAB_FINAL_PROJECT.md). Các mục phía dưới, trừ mục đầu tiên, là hồ sơ các đợt trước.

## PhysicsLab 5.0: mỗi màn hình mở bằng một câu hỏi (2027-01-01)

| Mục | Giá trị |
| --- | --- |
| Commit mã trên production | `af23313` (tag local `ui-5.0.0`). Sau đó chỉ có commit tài liệu và bài kiểm tra |
| Deployment Cloudflare Pages | `dada663b-563f-4b43-a128-241dc04add9e`, success |
| Kiểm tra trước khi push | các phần của `check:release` chạy riêng, lượt cuối đều exit 0: 563/563 unit test và build, `check:browser` 75 mục, `check:field` 19/19, `check:scene3d` 45 mục, `check:home` 27 mục, `check:online` |
| Kiểm tra production | `check:browser` 75 mục, `check:scene3d` 45 mục, `check:field` 19/19, `check:home` 27/27 PASS. Lượt đầu `check:scene3d` hết giờ ở bốn bàn khi chạy cùng lúc với `check:browser`; chạy riêng thì đạt đủ. `check:browser` lượt đầu dừng vì bài kiểm tra nhận nhầm tệp cảnh ném xiên của trang chủ là trang mô phỏng; đã sửa bài kiểm tra |
| Nhịp khung hình trang chủ | trung vị 8,3 đến 8,4 ms, p95 không quá 8,9 ms ở sáu bàn đang chạy, 1366 × 768 và 1920 × 1080, RTX 2050, Chrome không cửa sổ |
| Quay lui | Cloudflare Pages → bản của `5f19ec7` → Rollback; hoặc `git revert --no-edit rollback-before-5.0..main` rồi push |

Chi tiết: [`PHYSICSLAB_5_0_UI.md`](PHYSICSLAB_5_0_UI.md). Còn chờ người thật: giáo viên duyệt câu hỏi mở đầu; thử trên điện thoại, máy chiếu, Safari, GPU tích hợp.

## PhysicsLab 4.3: lượt hoàn thiện chất lượng (2027-01-01)

| Mục | Giá trị |
| --- | --- |
| Commit mã trên production | `92217b3` (tag local `immersive-4.3.0`). Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `7d03abb9-0c7f-42f2-b553-314e5a6ef8d0`, success |
| Kiểm tra trước khi push | các phần của `check:release` chạy riêng, lượt cuối đều exit 0: 557/557 unit test và build, `check:browser` 75 mục, `check:field` 19/19, `check:scene3d` 44 mục, `check:online` |
| Kiểm tra production | `check:scene3d` 44 mục, `check:field` 19/19, `check:browser` 75 mục PASS |
| Quay lui | Cloudflare Pages → bản của `d6f01da` → Rollback; hoặc `git revert --no-edit rollback-before-4.3..main` rồi push |

Chi tiết: [`PHYSICSLAB_4_3_FINAL_QUALITY.md`](PHYSICSLAB_4_3_FINAL_QUALITY.md).

## PhysicsLab 4.2: Immersive Laboratory (2027-01-01)

| Mục | Giá trị |
| --- | --- |
| Commit mã trên production | `352c964` (tag local `immersive-4.2.0`). Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `4dfa65eb-68b2-48cc-b3c4-a51ebd39e8ed`, success |
| Kiểm tra trước khi push | các phần của `check:release` chạy riêng, đều exit 0: 557/557 unit test và build, `check:browser` 75 mục, `check:field` 19/19, `check:scene3d` 41 mục, `check:online` |
| Kiểm tra production | `check:scene3d` 41 mục, `check:browser` 75 mục, `check:field` 19/19 PASS. `check:field` lần đầu 17/19 khi chạy cùng lúc với hai bộ kia trên một máy; chạy riêng thì đạt đủ |
| Hiệu năng | RTX 2050, 1920 × 1080, mức Cao, toàn cảnh đang chạy: 111 đến 120 FPS ở chín cảnh, đo bằng Chrome không cửa sổ |
| Quay lui | Cloudflare Pages → bản của `b727771` → Rollback; hoặc `git revert --no-edit rollback-before-immersive..main` rồi push |

27 trong 30 trải nghiệm có bàn 3D; bản vẽ 2D giữ nguyên. Chi tiết: [`PHYSICSLAB_4_2_IMMERSIVE_LABORATORY.md`](PHYSICSLAB_4_2_IMMERSIVE_LABORATORY.md). Còn chờ người thật: giáo viên duyệt câu "Thử trước" và góc nhìn; thử trên điện thoại, máy chiếu, Safari, GPU tích hợp.

## PhysicsLab 4.1: Field Elite (2027-01-01)

| Mục | Giá trị |
| --- | --- |
| Commit mã trên production | `9492912` (tag local `field-4.1.0`). Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `680e99a5-f0a4-4b0c-a60f-1cb63df57980`, success |
| Kiểm tra trước khi push | `npm run check:release` exit 0: 547/547 unit test, `check:browser` 75 mục, `check:field` 19/19, `check:online` |
| Kiểm tra production | `check:field` 19/19, `check:browser` 75 mục PASS |
| Quay lui | Cloudflare Pages → bản của `9e3a74b` → Rollback; hoặc `git revert --no-edit rollback-before-elite..main` rồi push |

Chi tiết: [`PHYSICSLAB_FIELD_ELITE.md`](PHYSICSLAB_FIELD_ELITE.md). Chuẩn bị ngày thi: [`PHYSICSLAB_FIELD_CONTEST_GUIDE.md`](PHYSICSLAB_FIELD_CONTEST_GUIDE.md). Còn chờ người thật: giáo viên duyệt 9 nhiệm vụ, lời dẫn và ghi chú trình bày; thử trên máy chiếu, điện thoại, Safari, GPU tích hợp.

## PhysicsLab 4.0: PhysicsLab Field (2027-01-01)

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/#/field |
| Commit mã trên production | `9098388` (tag local `field-4.0.0`). Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `40b184cf-55a7-44cc-9166-226edf3121d5`, success |
| Kiểm tra trước khi push | `npm run check:release` exit 0: 518/518 unit test, `check:field` 14/14 |
| Kiểm tra production | `check:field` 14/14, `check:browser` 75 mục PASS |
| Quay lui | Cloudflare Pages → bản của `ecaa46b` → Rollback; hoặc `git revert --no-edit ecaa46b..main` rồi push. Tag local `rollback-before-field` |

Chi tiết: [`PHYSICSLAB_FIELD_RELEASE.md`](PHYSICSLAB_FIELD_RELEASE.md). Còn chờ người thật: giáo viên duyệt 9 nhiệm vụ Field và các câu hỏi cũ; thử trên điện thoại, Safari, máy chiếu.

## Final Educational & Scientific Edition (2026-12-23)

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/ |
| Commit mã trên production | `a4b0ab4` (tag local `final-20261223`), `main` tiến thẳng từ `a633bda`, không force push. Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `48d1abaa-10ea-458a-9e07-088dda206f3c`, success |
| Kiểm tra trước khi push | `npm run check:release`: 472/472 unit test, 80 mục PASS, exit 0 |
| Kiểm tra production | 40 route ở 1366 và 390 px (80/80); 75 kịch bản trình duyệt PASS trên URL thật; 321/321 câu nhận đáp án đúng và từ chối đáp án sai; điểm và ghi chú cũ còn nguyên; ảnh khớp từng byte; không có Service Worker |
| Quay lui | Cloudflare Pages → Deployments → bản của `a633bda` (`d47bddcd`) → Rollback; hoặc `git revert --no-edit a633bda..main` rồi push `main`. Tag local: `rollback-before-final` |

Đợt này thêm: 95 câu có đủ bốn phương án, 76 câu mới, phản hồi từng ý, nhiệm vụ gắn với mô phỏng, mô phỏng con lắc đơn, bàn lực đẩy Ác-si-mét, sáu linh kiện mạch và 11 mạch mẫu, trang phiếu bài tập. Ảnh: [`visual-revolution/evidence/final-edition/`](visual-revolution/evidence/final-edition/).

Đóng góp: Claude thiết kế, viết mã, soạn câu hỏi, dựng ảnh Blender và kiểm tra. Anti Balanced soát độc lập các câu mới và tìm ra một đề hai cách hiểu, đã sửa. Anti High không tham gia: hết hạn mức (429) khi bắt đầu đợt.

Còn chờ người thật: giáo viên duyệt câu hỏi (trước hết `10-forces-q1`, `11-damping-q2`, `11-lens-extension-q2`), đối chiếu SGK gốc, thử trên điện thoại, Safari, máy chiếu và trình đọc màn hình thật.

## Hoàn thiện Signature Edition (2026-12-23)

Báo cáo đầy đủ: [`PHYSICSLAB_FINAL_COMPLETION.md`](PHYSICSLAB_FINAL_COMPLETION.md). Đợt này vẽ lại bốn mô phỏng (điện trường, từ trường, mạch điện, khí), giảm thời gian mỗi khung của mô phỏng va chạm từ 37,2 xuống 21,0 ms (giả lập), và xử lý bảy vấn đề học liệu.

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/ |
| Commit mã trên production | `0a8411a` (tag local `completion-20261223`), `main` tiến thẳng từ `1814cbe`, không force push. Sau đó chỉ có commit tài liệu |
| Deployment Cloudflare Pages | `02e66a21-a3f8-4402-94cc-bbf185b1b94b`, success |
| Kiểm tra trước khi push | `npm run check:release`: 431/431 unit test, 76 mục PASS, exit 0 |
| Kiểm tra production | 36 route ở 1366 và 390 px (72/72); 134 ảnh dụng cụ và ảnh thẻ khớp từng byte; 40/40 câu vừa đổi chấm đúng; điểm cũ còn nguyên; không có Service Worker |
| Quay lui | Cloudflare Pages → Deployments → bản của `1814cbe` (`030eeee4`) → Rollback; hoặc `git revert --no-edit 1814cbe..main` rồi push `main`. Tag local: `rollback-before-completion` |

Còn mở: hai vấn đề học liệu chờ giáo viên (câu 3 phương án; câu chữ của ba câu); thử trên điện thoại, Safari, máy chiếu và trình đọc màn hình thật; học sinh dùng thử; đối chiếu SGK gốc. Đồ họa giữ ổn định từ đây.

## Signature Edition (2026-12-23)

Báo cáo đầy đủ, ảnh trước và sau, hiệu năng: [`PHYSICSLAB_SIGNATURE_EDITION.md`](PHYSICSLAB_SIGNATURE_EDITION.md).

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/ |
| Commit production | `1814cbe` (tag local `signature-20261223`), `main` tiến thẳng từ `ebe0904`, không force push |
| Deployment Cloudflare Pages | `030eeee4-6c6b-4ca4-917f-3492860f8a60`, success |
| Kiểm tra trước khi push | `npm run check:release`: 427/427 unit test, 76 mục PASS, exit 0. Sau đó chỉ xóa hai khoảng trắng cuối dòng và chạy lại `npm run check`: PASS |
| Kiểm tra production | 36 route ở 1366 và 390 px (72/72); 120 ảnh dụng cụ và ảnh thẻ khớp từng byte với bản local; không có Service Worker |
| Quay lui | Cloudflare Pages → Deployments → bản của `ebe0904` → Rollback; hoặc `git revert --no-edit ebe0904..1814cbe` rồi push `main`. Tag local: `rollback-before-signature` |

Còn mở lúc phát hành `1814cbe` (hai ý cuối đã xong ở đợt hoàn thiện): thử trên điện thoại, Safari, máy chiếu và trình đọc màn hình thật; học sinh dùng thử; đối chiếu SGK gốc. Bốn mô phỏng (điện trường, từ trường, mạch điện, khí) mới chỉ đổi dụng cụ, chưa vẽ lại. Mô phỏng va chạm chậm hơn bản trước khoảng 4 ms mỗi khung khi giả lập máy yếu.

## Digital Science Atelier (2026-12-23)

Chỉ thị "Creative Revolution" của chủ dự án: làm lại nhận diện, giao diện và toàn bộ cảnh; được phép push `main` khi hoàn tất và qua cổng kiểm tra. Ngôn ngữ thiết kế: [`DESIGN.md`](DESIGN.md). Commit chính: `57d2bd7`, tiếp theo là commit chứa mục này.

Ảnh: [`visual-revolution/evidence/atelier/`](visual-revolution/evidence/atelier/) (trước/sau, máy tính, điện thoại giả lập, sáng, tối, đang chạy).

### Phát hành

| Mục | Giá trị |
| --- | --- |
| URL | https://physicslab-edulab.pages.dev/ |
| Commit production | `ebe0904` (tag local `atelier-20261223`), `main` tiến thẳng từ `369773e`, không force push |
| Deployment Cloudflare Pages | `778ef83f-dd65-47d0-8f4c-ec3ca0864c4c`, success |
| Kiểm tra trước khi push | `npm run check:release`: 425/425 unit test, 76 mục PASS, exit 0 |
| Kiểm tra production | 36 route ở 1366 và 390 px (72/72) có nội dung và không tràn ngang; chạy bàn Newton; phép đo còn sau khi tải lại; không có Service Worker |
| Quay lui | Cloudflare Pages → Deployments → bản của `369773e` → Rollback; hoặc `git revert --no-edit 369773e..ebe0904` rồi push `main` |

### Thay đổi

- **Khung trang:** thanh ngang có thước chia và kim đỏ chỉ mục đang mở, thay cho sidebar và thẻ bo tròn. Chữ Archivo và STIX Two (tự lưu trữ). Không còn gradient, emoji và nhãn viết hoa hàng loạt.
- **Dụng cụ:** bộ dụng cụ dựng bằng Blender (`scripts/blender/render-kit.py`), dùng trong trang chủ, các bàn thí nghiệm và mô phỏng. Số đo, kim, mặt số và vectơ vẽ trực tiếp từ mô hình, không nằm trong ảnh.
- **15 bàn Laboratory:** mỗi bàn một cách bố trí và một dụng cụ đo đặc trưng. Trên điện thoại, bàn canvas giữ khổ đọc được, tự theo vật và có nút xem toàn cảnh.
- **13 mô phỏng:** mỗi cảnh một không gian riêng. Mô hình tính toán giữ nguyên.
- **Learning:** danh mục theo chương, bài đọc một cột có mục lục, trang ôn tập hai cột. Dữ liệu 49 bài và 245 câu hỏi không đổi trong đợt này.
- **Lỗi thật đã sửa:** đổi trang giữ vị trí cuộn trượt, nút Chạy của mặt phẳng nghiêng bị che trên điện thoại, nhiều nút dưới 44 px, bàn thí nghiệm bị thu nhỏ khó đọc trên điện thoại, nhãn đè lên dụng cụ, hướng dẫn nhắc nút "Chạy" không có trên bàn.

### Ai làm gì

- Antigravity Balanced: bản đầu của thư viện, danh sách thí nghiệm, công cụ, trang Learning.
- Antigravity High: bản đầu của các bàn cơ học, trường, quang học, giao thoa và 12 cảnh mô phỏng; dừng giữa chừng vì hết quota (429).
- Claude: ngôn ngữ thiết kế, bộ dụng cụ Blender, khung trang, trang chủ, bàn Hooke, mạch điện, sổ thí nghiệm, Explorer 3D, hoàn thiện các cảnh, tích hợp và kiểm tra.

### NOT RUN

Điện thoại và máy tính bảng thật, Safari, trình đọc màn hình, máy chiếu thật, dùng thử với học sinh. Bài học và câu hỏi chưa đối chiếu SGK gốc; bảy điểm chờ giáo viên ở `PHYSICSLAB_LEARNING_INTEGRATION_AUDIT.md` mục 6 vẫn mở.

## Đợt 2.6 (2026-12-22)

Commit local trên `develop/2.5`, chưa push: `65a94bf` (bàn thí nghiệm, bài học, chấm điểm), `86d982d` (7 cảnh cơ học), và commit chứa tệp này (ảnh thật ở thư viện mô phỏng, tài liệu).

Ảnh trước/sau: [`visual-revolution/evidence/2.6/`](visual-revolution/evidence/2.6/).

### 15 bàn Laboratory

Chủ đề và hiện tượng trung tâm lấy từ `src/core/lab-experiments.js`. "Trước" là bản 2.5: 12 bàn canvas cùng một nền tối, cùng bố cục.

| Bàn | Hiện tượng trung tâm | Hạn chế trước đây | Nét riêng đã làm | Kéo trực tiếp |
| --- | --- | --- | --- | --- |
| Newton II | cùng lực, khối lượng lớn hơn thì a nhỏ hơn | nền tối chung | ray nhôm, xe, lực kế, đồ thị v–t nhỏ | lực kéo |
| Ma sát | nghỉ rồi mới trượt | giống bàn Newton | bàn gỗ, kính phóng bề mặt tiếp xúc, đồ thị F ma sát theo F, trạng thái "Sắp trượt" | lực kéo |
| Công – động năng | A tổng = ΔWđ | công chỉ là con số | công là diện tích dưới đồ thị F–s, cột Wđ bên cạnh | mốc đích (quãng đường) |
| Va chạm | Σp không đổi | hai xe trên nền chung | đệm khí nhìn ngang, thanh Σp trước/sau | vận tốc xe |
| Lò xo dao động | li độ, vận tốc, lực đổi theo pha | không thấy quy luật theo thời gian | bút vẽ x–t trên giấy chạy, đồ thị F–x | biên độ |
| Ném xiên | vₓ đều, vᵧ đổi | cảnh chung | sân ngoài trời, súng xoay theo v, vị trí cách đều Δt | góc phóng |
| Mặt phẳng nghiêng | hợp lực dọc dốc quyết định a | cảnh chung | ván gỗ, thước đo góc, giá đỡ, cột so sánh lực dọc dốc | góc dốc |
| Tốc độ sóng | v = quãng đường / thời gian | dây trên nền tối | dây sáng màu, đồng hồ bấm giờ, thước quãng đường | đầu dò |
| Giao thoa | cực đại, cực tiểu theo hiệu đường đi | ba đường cong rời | bể nước nhìn từ trên, điểm M và hiệu đường đi | pha của nguồn hai |
| Lorentz | F ⟂ v, quỹ đạo tròn | chấm trên lưới | ống tia điện tử trong cuộn Helmholtz, quỹ đạo phát sáng | hướng vận tốc hạt |
| Cảm ứng | kim lệch khi từ thông đổi | đã có cuộn dây | cuộn dây đồng, nam châm quay, điện kế và dao động kí | tay quay nam châm |
| Thấu kính | ảnh rõ khi màn đúng d′ | bàn quang nền chung | phòng tối, ngọn nến, ảnh thật hiện trên màn (rõ/nhòe) | vật sáng |
| Hooke | F tỉ lệ Δl | đã có bàn riêng | **giữ nguyên hình**; chỉ sửa chữ và ảnh thẻ | quả nặng |
| Mạch điện (Ohm) | I theo U và R | đã có bàn riêng | **giữ nguyên hình** | linh kiện, dây |
| Khí lí tưởng | p, V, T | đã có bàn riêng | **giữ nguyên hình** | pit-tông |

Kiểm: `labcheck` 15/15 máy tính và điện thoại, 0 lỗi (mở bằng link, 3 bước, ghi số đo, tải lại còn). Kéo, chạy và "Xem toàn cảnh" 12 bàn canvas: Chromium chuột, Chromium cảm ứng 390, Firefox, WebKit, 0 lỗi. Ba bàn riêng do `check:browser` kiểm. Quỹ đạo phát sáng ở bàn Lorentz mô tả hiện tượng thật của ống tia điện tử, không phải hiệu ứng trang trí.

### 13 mô phỏng

| Mô phỏng | Đợt 2.6 | Dấu hiệu nhận ra |
| --- | --- | --- |
| Ném xiên | cảnh mới | sân cỏ, súng phóng, bóng cách đều Δt |
| Mặt phẳng nghiêng | cảnh mới | ván gỗ, thước đo góc đồng, giá thép |
| Newton | cảnh mới | ray nhôm, xe chở đĩa cân, đầu đo lực |
| Ma sát | cảnh mới | bàn gỗ, lực kế, kính phóng tiếp xúc |
| Công – động năng | cảnh mới | sàn kho, vạch đích, thanh Wđ/A |
| Va chạm | cảnh mới | đệm khí, cổng quang, thẻ động lượng |
| Lò xo | cảnh mới | quả nặng đồng trên ray, thanh Wđ/Wt |
| Sóng, Mạch điện, Điện trường, Từ trường, Thấu kính, Khí | giữ cảnh đợt 4 | mỗi cảnh đã khác nhau sẵn |

Kiểm: tham số nhỏ nhất và lớn nhất ở 1366/390/320 px: không chữ nào ra khỏi cảnh, không NaN, 0 lỗi console. Còn nhãn chạm nhẹ ở hai điểm cực hạn (dốc 80° với 30 kg; ném thẳng đứng từ 30 m). Tay nắm của 12 mô phỏng kéo được trên Chromium, Firefox, WebKit; mạch điện do `check:browser` kiểm. Nút Chạy luôn nằm trên thanh điều hướng ở 6 cỡ điện thoại. CPU chậm 4 lần: 29–44 khung hình/giây, ngang bản trước.

Thư viện mô phỏng dùng ảnh chụp cảnh thật (`public/sim-cards/<id>.webp`), hình vẽ cũ là dự phòng khi ảnh lỗi. Đổi hình của một cảnh thì phải chụp lại ảnh thẻ (cả `public/lab-cards/`).

### Learning và ngân hàng câu hỏi

Chi tiết: [`PHYSICSLAB_LEARNING_INTEGRATION_AUDIT.md`](PHYSICSLAB_LEARNING_INTEGRATION_AUDIT.md). Đã tích hợp sẵn; 245/245 câu và 98/98 ví dụ được đọc và giải lại (Claude, INTERNAL REVIEW), không có đáp án sai; 0 câu đối chiếu SGK gốc; 6 câu cần giáo viên xem.

### Toàn trang

- `npm run check:release` EXIT 0 (425/425 unit, 76 PASS). 34 trang × 5 bề rộng: 0 cuộn ngang, 0 lỗi console, 0 control thiếu tên.
- axe WCAG A/AA mọi trang, sáng/tối, máy tính/điện thoại: lần quét cuối còn 1 lỗi tương phản (gợi ý ở Mặt phẳng nghiêng), đã sửa rồi quét lại trang đó.
- Giảm chuyển động: không hoạt ảnh lặp, nút Chạy vẫn chạy (10 mô phỏng).
- Trình chiếu 3 độ phân giải, 13/13 mô phỏng.

### NOT RUN

Điện thoại/máy tính bảng thật, Safari thật (chỉ WebKit của Playwright), máy chiếu, trình đọc màn hình, học sinh dùng thử, đối chiếu SGK gốc, giáo viên duyệt câu hỏi, Preview Cloudflare của các commit này. Blender không dùng trong đợt 2.6.

### Ai làm gì

- Anti High: 8 bàn canvas (`mechanics.js`, `fields.js`, `ripple-tank.js`, `optical-bench.js` trong `src/pages/benches/`) và 7 cảnh cơ học (`sim-scenes-a.css`, `sim-scenes-b.css`, các `index.js`).
- Anti Balanced: giao diện bài học và câu hỏi (`lesson-assessment.js`, `lesson-reader.js`), trang chọn thí nghiệm (`lab-library.css`, một phần `lab.js`).
- Claude: 4 bàn canvas (lò xo, ném xiên, mặt phẳng nghiêng, tốc độ sóng; `motion.js`), khung chung của bàn, khung nhìn điện thoại, sửa khoa học và nhãn, Learning, bộ chấm điểm, ảnh thẻ, kiểm thử, tích hợp.

## 1. Workspace chính thức
- Chỉ phát triển tại `D:\EduLab\PhysicsLab`. Không tạo bản sao dự án thứ hai.
- Repository: https://github.com/lehuunghia0810209/Physicslab (`origin`). Cloudflare Pages build từ GitHub; `main` là production, nhánh khác có preview. Cấu hình triển khai không đổi.

## 2. HEAD, nhánh, baseline
| Mục | Giá trị |
|---|---|
| Nhánh đang phát triển | `develop/2.5`, từ `44abe97` (chưa push) |
| Production (`origin/main`) | `369773e` (hotfix deep-link) |
| Preview đã nghiệm thu | `release/2.5-visual-revolution` = `44abe97`, https://e5a93ff5.physicslab-edulab.pages.dev |
| Bằng chứng trước hợp nhất | `backup/pre-consolidation-20261221` = `b50e72f` (chỉ local, không phát hành) |
| `main` local | `0ab56a6`, chậm 1 commit so với `origin/main` |

Mọi thay đổi mã đã được commit local trên `develop/2.5`. Không dùng `git reset --hard` hay `git clean`.

## 3. Kết quả hợp nhất
`D:\EduLab\PhysicsLab-vr` là worktree của cùng repository, không phải bản sao rời.

- 30 tệp cũ (13 sửa, 17 chưa theo dõi trùng đường dẫn) được lưu vào `b50e72f` và đối chiếu blob khớp từng tệp trước khi thay.
- Thư mục chính ở `44abe97` build ra đúng asset của Preview: `index-BE6HwsLA.js`, `index-zWYCEoeR.css`.
- Snapshot `_snapshots\physicslab-vr-20261221`: 228/228 tệp và patch trùng nội dung đang có, không chứa gì độc nhất.
- Sau khi gate đạt: đã gỡ worktree `PhysicsLab-vr` và xoá snapshot. `git worktree list` chỉ còn thư mục chính.

## 4. Thay đổi giữ lại khi hợp nhất (đã commit ở `5fce983`)
- Khôi phục 3 quy tắc trình chiếu trong `src/styles/presentation.css` bị mất nhầm trước Preview (ẩn chữ phụ, làm mờ lưới từ trường, viền chữ cảnh thấu kính), kèm một assert trong `browser-check.cjs`.
- Sửa hình Lorentz: từ trường vẽ ngang khớp với quỹ đạo, hạt đi đúng chiều mũi tên vận tốc, α > 90° trôi ngược, thêm ô "nhìn dọc theo B" (đường tròn, lực hướng tâm).
- Sửa hình va chạm: hai xe chạm mặt nhau thay vì xuyên qua. Mô hình động lượng không đổi.
- `tests/lab-scene-geometry.test.js`; tài liệu (`AGENTS.md`, `AI_PROJECT_CONTEXT.md`, tệp này).

## 5. Thay đổi cũ đã xử lý
| Loại | Nội dung |
|---|---|
| Đã có trong Visual Revolution | 15 tệp chưa theo dõi và 5 tệp sửa giống hệt |
| Bản cũ đã bị thay thế | Thanh hướng dẫn 5 bước trong `lab.js`, `browser-check.cjs`; dòng gợi ý "xoay ngang máy" |
| Còn giá trị, đã tích hợp lại | 3 quy tắc `presentation.css` |

**Cần chủ dự án quyết (giữ nguyên trong thư mục, không xoá):**
- `PhysicsLab_1.2_Roadmap.md`: trước hợp nhất đang bị xoá nhưng chưa commit. Hiện vẫn còn tệp.
- Chưa theo dõi: `.claude/`, `.planning/`, `.playwright-cli/`, `physics_extracted/` (172 tệp), `PhysicsLab-PWA-Stale-Chunks-Fix.patch`, `browser-smoke.cjs`, `circuit-smoke.html`, `create-preview.py`, `docs/BAO_CAO_TONG_QUAN_PHYSICSLAB.md`, `docs/PHYSICSLAB_2_5_DOC_PROPOSALS.md`, `docs/PHYSICSLAB_PWA_FREE_HOTFIX.md`, `docs/REPO_CLEANUP_REPORT.md`, `docs/visual-revolution/HOTFIX_LAB_DEEPLINK.patch` (đã phát hành, có thể bỏ).
- `work/` (khoảng 270 MB, bị ignore): kết quả QA cũ.

## 6. Kiểm thử (mã cuối, 2026-12-21)
- `npm run check:release`: PASS, 381/381 unit, 76 dòng PASS (gồm Learning, Teacher Studio, trình chiếu, kéo chạm). `git diff --check` sạch.
- 15 bàn Lab, máy tính và điện thoại: 0 lỗi (mở bằng link, 3 bước, ghi số đo, tải lại còn).
- Trên mã hợp nhất, trước khi sửa Lorentz/va chạm: 12 deep-link và phiên cũ 0 lỗi; 13 mô phỏng × 320/390/430/768/1280 không chồng nhãn, không cuộn ngang; trình chiếu 3 độ phân giải 13/13.
- Antigravity High phản biện hai sửa đổi khoa học: không thấy lỗi.
- Chưa kiểm: điện thoại thật, Safari, Firefox, máy chiếu thật, máy yếu thật, học sinh dùng thử.

## 7. Kiến trúc mô phỏng
13 mô phỏng đăng ký ở `src/data/registry.js`, mô hình ở `src/core/`, cảnh ở `src/simulations/`. Chi tiết: `AI_PROJECT_CONTEXT.md` mục 4 và 9a.

## 8. Kiến trúc Laboratory
- `src/pages/lab.js` điều phối; bàn riêng Hooke, mạch điện, khí; 12 bàn chung.
- Bàn canvas: `lab-live-stage.js`; bốn bàn "1.7": `lab-16-workbench.js`. Hình của 12 bàn nằm ở `src/pages/benches/`.
- Hình học và tay nắm: `src/core/lab-workbench-model.js`. Gợi ý Thử → Quan sát → Kết luận: `lab-guide.js`.

## 9. Blender assets
`public/apparatus/`: `cart-teal`, `cart-orange`, `wood-block`, `coil`, `launcher-barrel`, `launcher-base` (WebP). Dựng bằng `scripts/blender/render-apparatus.py`. Xem `PHYSICSLAB_APPARATUS_DECISIONS.md`.

## 10. Learning
49 bài, đợt này không sửa ngân hàng câu hỏi. Chưa coi toàn bộ 49 bài được nghiệm thu học thuật (xem `docs/learning/`).

## 11. Hạn chế
- **SGK Kết nối tri thức chưa được đối chiếu** (không có bản gốc). Chỉ đối chiếu theo `src/data/thpt-program.js`.
- Số trên đồng hồ áp suất còn nhỏ; chữ cảnh cơ học trên điện thoại 9,4–10 px.
- `inclined-plane` chưa gắn `labId` trong bảng chương trình.

## 12. Việc tiếp theo (theo mức ưu tiên)
Danh sách lập từ ảnh chụp bàn khi đang chạy; chưa có phản hồi của học sinh thật.

| # | Bàn | Vấn đề | Hướng sửa gọn nhất | Lý do |
|---|---|---|---|---|
| 1 | work-energy | ĐÃ LÀM: mũi tên F và Fms, quãng đường s, bốn thanh A lực kéo / A ma sát / A tổng / ΔWđ trên canvas; bảng HTML tương đương trên điện thoại | — | Kết luận A tổng = ΔWđ. Còn lại: bảng đo "TRỤC X/Y" bên dưới vẫn dùng thuật ngữ cũ (mục 2) |
| 2 | 8 bàn canvas | Số đo ghi "TRỤC X · ĐẠI LƯỢNG ĐO", 3 chữ số lẻ, ma sát "−12,25" không giải thích chiều | Ghi tên đại lượng, làm tròn theo dụng cụ, nêu "ngược chiều kéo" | Dễ hiểu |
| 3 | newton, friction | Chuyển động khó thấy (vạch nền đều, không có mũi tên vận tốc) | Thước mét và vệt vị trí theo thời gian | Quan sát được hiện tượng |
| 4 | 4 bàn "1.7" | Hai khối tiêu đề, thanh điều khiển khác các bàn còn lại | Bỏ tiêu đề lặp trên mọi cỡ màn | Nhất quán |
| 5 | wave-speed, wave-interference, thin-lens, inclined-plane, hooke, ohms, gas | Chưa rà khi đang chạy ở đợt này | Chụp và rà trước khi sửa | Chưa có bằng chứng |

Không thêm bài hoặc thí nghiệm mới chỉ để tăng số lượng; không thay engine vật lí.

## 13. Cho phiên Claude/Copilot sau
1. `cd D:\EduLab\PhysicsLab`; đọc `AGENTS.md`, tệp này, `docs/AI_PROJECT_CONTEXT.md`.
2. `git status --short --branch`: làm trên `develop/2.5` (hoặc nhánh tạo từ nó), giữ thay đổi chưa commit.
3. Kiểm bằng `npm run check:release`.
4. Không commit, push, merge hay deploy khi chưa được phê duyệt.

## Mô hình đồng phát triển (chủ dự án, 2026-12-22)

Claude là lead developer; Antigravity Balanced/High được trực tiếp viết code trong phạm vi file được giao (`agy --mode accept-edits`, không shell), Claude review diff và kiểm thử. Được commit local sau khi kiểm thử; không push, merge, deploy.

Đợt 1: Anti High — ảnh cách đều thời gian, thước mét, mũi tên v cho bàn Newton/Ma sát (`motionCues`, `tests/lab-motion-cues.test.js`). Anti Balanced — bố cục bàn thí nghiệm trên điện thoại (`lab-1-5.css`). Claude — thấu kính (nhãn, d′ theo cm), dấu phẩy thập phân ở `lab-16-scenes.js`, tiêu đề ô số đo, tích hợp và QA. Đợt này đóng mục 3 (chuyển động khó thấy) trong bảng ưu tiên.

Đợt 2 (`0910596`): Anti High — mũi tên v, a ở bàn Lò xo (`springCues`, `tests/lab-spring-cues.test.js`). Anti Balanced — bỏ tiêu đề lặp và nhãn phiên bản ở các bàn `lab16`, gọn trên điện thoại. Đóng mục 4 (tiêu đề đôi) trong bảng ưu tiên. Gate 389/389, 76 PASS. Còn mở: mục 2 (thuật ngữ, số lẻ, dấu ma sát ở bảng số đo).

## Đợt 3 (2026-12-22): toàn bộ mô phỏng, thư viện, màn hình đầu

- Anti Balanced viết: thư viện mô phỏng (`library.js`, `library.css`): hình theo hiện tượng, nhóm theo chủ đề, thẻ ngang trên điện thoại.
- Anti High viết: 7 cảnh mô phỏng (va chạm, công–động năng, lò xo, mặt phẳng nghiêng, thấu kính, Newton, ma sát), các `scene-layout.js` và 3 tệp test `tests/sim-*.test.js`.
- Claude viết: đầu trang gọn và thứ tự cảnh/nút trên điện thoại (`sim-compact.css`, `phone-compact.css`), bảng số đo theo độ không đảm bảo (`format-reading.js`), giải thích dấu âm ở bàn Ma sát, vật/ảnh bàn Thấu kính cao hơn (tỉ lệ dọc 2,5, có ghi trên cảnh), sửa lỗi của đợt Anti (chữ Động lượng bị viền đè; `top !important` làm lò xo lệch ray), hàng thẻ chủ đề một nhóm trên máy tính.
- Kiểm: `npm run check:release` EXIT 0 (398/398, 76 PASS) trên cây gộp; 15/15 Lab máy tính và điện thoại 0 lỗi; `git diff --check` sạch. Các commit trung gian không chạy gate riêng. `/verify` (gstack-checks) không chạy: repo chưa được tin cậy.
- Còn mở: nhãn khối lượng bị mũi tên lực cắt qua (Newton, mặt phẳng nghiêng); 6 mô phỏng còn lại (ném xiên, sóng, mạch điện, điện trường, từ trường, khí) mới sửa bố cục, chưa nâng đồ hoạ; Teacher Studio và trình chiếu chưa rà lại bằng mắt; Blender chưa dùng; chưa kiểm thiết bị thật, Safari, Firefox; chưa đối chiếu SGK gốc.

## Đợt 4 và nghiệm thu (2026-12-22) — kết luận: PARTIAL

Phạm vi nâng cấp đã làm và kiểm trên Chromium giả lập; phần cần thiết bị thật và người dùng thật là NOT RUN, nên không ghi COMPLETE.

Tác giả: Anti High viết đồ hoạ 6 mô phỏng còn lại (`*-visuals.js`, `tests/sim2-*.test.js`). Claude viết phần sửa nghiệm thu: 8 nhóm nhãn đè nhau, nút Chạy ngay dưới cảnh trên điện thoại, kéo được giữa khối Newton, vectơ v của bàn Va chạm, “ẩn vectơ” cho Điện trường/Từ trường, dòng bấm mở 44 px, 2 kiểm tra mới trong `browser-check.cjs`. Anti Balanced không viết thêm trong đợt này. Blender: không dùng.

### Mô phỏng (máy tính 1366 và điện thoại 390; chuột và cảm ứng CDP)

Cột: ban đầu / đang chạy / tạm dừng / đổi thông số / đặt lại / kéo trực tiếp.

| Mô phỏng | Trạng thái | Kéo | Điểm riêng để quan sát | Còn lại |
| --- | --- | --- | --- | --- |
| Ném xiên | 5/5 PASS | PASS | vị trí theo Δt đều, vₓ không đổi, vᵧ đổi | — |
| Mặt phẳng nghiêng | 5/5 PASS | PASS | phân tích P thành Px, Py | mũi tên cắt qua nhãn khối lượng |
| Định luật Newton | 5/5 PASS | PASS | ΣF, a, v; ảnh hoạt nghiệm | như trên; gần giống bàn Ma sát |
| Ma sát | 5/5 PASS | PASS | ngưỡng ma sát nghỉ, lực kế | như trên |
| Công – động năng | 5/5 PASS | PASS | thanh Wđ, A kéo, A ms | — |
| Va chạm | 5/5 PASS | PASS | thẻ p trước/sau, vectơ v | nhiều số trên điện thoại |
| Lò xo | 5/5 PASS | PASS | ±A, VTCB, thanh Wđ/Wt | — |
| Sóng trên dây | 5/5 PASS | PASS | phần tử chỉ dao động lên xuống | — |
| Mạch điện | ban đầu PASS; không có chạy/tạm dừng | lắp linh kiện (browser-check) | chiều dòng điện, độ sáng theo công suất | — |
| Điện trường | ban đầu, thông số, đặt lại PASS | PASS | E₁ + E₂ = E | — |
| Từ trường | 5/5 PASS | nút góc (thanh trượt) | q, B, v, F và chiều quay | — |
| Thấu kính | ban đầu, thông số PASS; cảnh tĩnh | PASS | tia sáng, ảnh thật/ảo, tỉ lệ dọc ghi trên cảnh | — |
| Khí lí tưởng | 5/5 PASS | PASS | tốc độ hạt theo T, va chạm thành | nút Chạy hụt ~8 px dưới màn hình đầu ở 390 |

### Laboratory

| Bàn | Chạy/tạm dừng | Thông số, đặt lại | Kéo (chuột, cảm ứng) | Ghi số đo |
| --- | --- | --- | --- | --- |
| Newton, Ma sát, Công, Va chạm, Lò xo dao động, Lorentz, Cảm ứng, Ném xiên, Mặt phẳng nghiêng, Tốc độ sóng | PASS | PASS | PASS | PASS |
| Giao thoa | PASS | PASS | PASS; điện thoại phải vuốt ngang tới núm pha | PASS |
| Thấu kính | cảnh tĩnh | PASS | PASS | PASS |
| Hooke, Mạch Ohm, Khí | theo browser-check | theo browser-check | theo browser-check và touch-check | theo browser-check |

15/15 bàn mở đúng, giữ số đo và phiên sau tải lại (`labcheck`), máy tính và điện thoại, 0 lỗi.

### Toàn trang

- 34 trang × 320/390/768/1366/1920: 0 cuộn ngang, 0 lỗi console, 0 control thiếu tên; nút dưới 44 px đã sửa.
- Trình chiếu 1280×720, 1366×768, 1920×1080: không nhãn chồng, thoát khôi phục kích thước; Teacher Studio có đủ 13/13.
- CPU chậm 4 lần: 31–47 khung hình/giây, tối đa 2 khung > 50 ms trong 1,5 s.
- `npm run check:release` EXIT 0 (414/414, 76 PASS), `git diff --check` sạch.

### NOT RUN / cần giáo viên xác nhận

- NOT RUN: điện thoại/tablet thật, Safari, Firefox, máy chiếu, máy yếu thật, trình đọc màn hình, đo độ tương phản (axe), học sinh dùng thử.
- Giáo viên xác nhận: đối chiếu SGK Kết nối tri thức gốc; quy tắc bàn tay trái ở cảnh Lorentz; tỉ lệ vẽ dọc của thấu kính; vòng va chạm và vệt tốc độ ở cảnh Khí chỉ là minh hoạ; dấu âm của lực ma sát.
- Trên điện thoại, cảnh Khí/Từ trường/Thấu kính đổi thứ tự hiển thị bằng CSS nên thứ tự Tab khác thứ tự nhìn.
