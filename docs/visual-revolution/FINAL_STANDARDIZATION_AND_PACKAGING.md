# PhysicsLab — Chuẩn hóa học thuật (KNTT) và đóng gói Release Candidate

Ngày: 2026-12-01 · Thực hiện: Claude Code, có Antigravity hỗ trợ tra cứu · Phạm vi: `D:\EduLab\PhysicsLab`, không đụng tới repository khác.

**Trạng thái: READY FOR MANUAL APPROVAL**

Phần kỹ thuật và đóng gói đã hoàn tất. Còn ba việc cần người thực hiện:
- Giáo viên đối chiếu ký hiệu với SGK in.
- Kiểm tra trên thiết bị thật.
- Chủ dự án duyệt commit/phát hành.

## 1. Baseline (đo lại trong phiên này)

- `main` @ `7d55211`; 100 mục thay đổi chưa commit từ các vòng trước được giữ nguyên.
- Unit test: 353/353 PASS trước khi sửa.
- Các số liệu bàn giao khác (71 browser/online, 19 audit, axe, Firefox/WebKit, hiệu năng) đều được chạy lại sau khi chuẩn hóa; kết quả ở mục 5.

## 2. Đối chiếu nguồn

- **Không truy cập được bản SGK gốc của NXB Giáo dục Việt Nam.** Vì vậy không mục nào được ghi là "VERIFIED FROM TEXTBOOK", và không ghi số trang.
- **Antigravity** (`gemini-4-neon-high`, chỉ tìm kiếm web) tra 9 nhóm câu hỏi và báo trích đoạn kèm URL (`docs/standards/evidence/antigravity-kntt-notation-research.md`). Mọi kết quả đều ở mức "snippet only".
- **Claude tự xác minh** bằng tìm kiếm web và đọc trang:
  - KHTN 9 dùng d, d′, h, h′ và h′/h = d′/d.
  - Vật lí 11 dùng v cho tốc độ truyền sóng; li độ sóng là u (mới thấy ở tiêu đề "đồ thị (u – x)").
  - Vật lí 12 dùng p cho áp suất, ΔU = A + Q với A > 0 khi vật nhận công.
- Bảng chuẩn: `docs/standards/PHYSICSLAB_KNTT_NOTATION_MATRIX.md`.
- Kiểm toán công thức: `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`.

## 3. Ký hiệu đã chuẩn hóa

**Không có hàm mô hình vật lí nào thay đổi.** Chỉ đổi ký hiệu, nhãn, câu giải thích và nội dung bài học; giá trị có dấu trong mô hình và CSV giữ nguyên.

- **Thấu kính** (ưu tiên do giáo viên phản ánh):
  - dₒ, dᵢ, hₒ, hᵢ, m → d, d′, h, h′, h′/h.
  - Chiều ảnh ghi riêng bằng chữ.
  - 1/f = 1/d + 1/d′ được ghi là mở rộng có quy ước dấu.
  - Thống nhất ký tự ′ (trước đây bài Learning dùng ʹ).
  - Bộ số liệu của giáo viên: f = 0,10 m, d = 0,30 m, h = 0,02 m → d′ = 0,15 m, h′ = 0,01 m, h′/h = d′/d = 0,5, ảnh thật, ngược chiều. Giá trị có dấu trong mô hình: h′ = −0,01 m, −d′/d = −0,5. Đã có test tương ứng.
- **Sóng:**
  - c → v, kể cả ở bàn đo Laboratory. Đây là sửa lại ký hiệu do chính đợt trước đưa vào.
  - Li độ y → u; vận tốc dao động của phần tử không còn mang chữ u.
- **Khí:**
  - P → p, đồ thị P–V → p–V.
  - Giao diện hiện "Công khí nhận A" = −W và phương trình ΔU = A + Q.
  - Bài Learning "12-thermal" viết lại theo SGK; đáp số không đổi.
- **Ma sát, Newton:** μₛ/μₖ → μₙ/μₜ; fₛ/fₖ/F mst → Fₘₛₙ/Fₘₛₜ; Fnet → ΣF; "ma sát động" → "ma sát trượt".
- **Năng lượng:** các bài Learning "10-energy", "10-kinetic", "11-osc-energy", "11-damping" đổi W/K/U/E → A/Wđ/Wt/W và Fd cos → Fs cos.
- **Góc:** θ → α trong 20 file; số lần thay thế được ghi theo từng file.
- **Điện:**
  - N/C → V/m, có chú thích 1 V/m = 1 N/C.
  - ε → ℰ; lực Lorentz ghi là "mở rộng ngoài SGK Vật lí 12".
  - Công suất P → 𝒫 ở bàn mạch.
  - Δx → Δℓ và Fđh = kΔℓ ở bàn Hooke.
- **Quy tắc chữ:** chỉ số dưới dùng ký tự Unicode, không còn dấu gạch dưới trong chữ hiển thị.

## 4. Lỗi phát hiện và sửa trong vòng này

| Mức | Lỗi | Loại | Sửa |
|---|---|---|---|
| P1 (học thuật) | Bài "12-thermal" dùng ΔU = Q − A, tức A mang nghĩa ngược với SGK | Nội dung | Viết lại theo ΔU = A + Q |
| P2 | Mô phỏng sóng dùng "c" cho tốc độ truyền sóng; SGK dùng v (c là tốc độ ánh sáng) | Hiển thị | c → v |
| P2 | Thấu kính dùng dₒ/dᵢ/m, lệch với KHTN 9 và với bài Learning | Hiển thị | Như mục 3 |
| P2 | Bốn bài Learning dùng hệ ký hiệu kiểu sách Mỹ (W, K, U, E, μs, fs) | Nội dung | Chuyển sang ký hiệu SGK |
| P3 | Chữ "F_mst", "A_hợp lực" hiện nguyên dấu gạch dưới | Hiển thị | Dùng chỉ số dưới Unicode |

Khi kiểm tra lại, không phát hiện lỗi nào trong mô hình tính toán.

## 5. Kết quả kiểm thử

| Kiểm tra | Lệnh / phương pháp | Kết quả |
|---|---|---|
| Release gate | `npm run check:release` | **PASS**: 354/354 unit (thêm 1 test bộ số liệu thấu kính), 71/71 browser/online |
| Audit khoa học | `node scripts/scientific-audit.cjs kntt-standardization` | **19/19 PASS** |
| Oracle độc lập | các file `tests/*oracle*`, `newton-continuation`, `incline-release`, `optics` | PASS (nằm trong 354 test trên) |
| Hiển thị công thức | Playwright: 13 mô phỏng × {320, 390, 768, 1440, 1920} × {sáng, tối} | Không tràn trang, không tràn công thức, không ký tự thiếu glyph, không còn ký hiệu cũ. Chữ "N/C" duy nhất còn lại là chú thích quy đổi do tôi chủ ý thêm. |
| Dấu định luật I | Giãn đẳng nhiệt V → 2V, 300 K, 1 mol | A = −1 728,94 J, Q = +1 728,94 J, ΔU = 0; khớp oracle −nRT ln 2 |
| axe (Chromium) | 76 lượt | **0 vi phạm**; 80 nhóm cần xem thủ công (không đổi so với trước) |
| Firefox / WebKit | Playwright smoke | 26/26 mỗi engine |
| Hiệu năng | `scripts/perf-audit.cjs dist`, 3 lần, CPU chậm 4× | thấp nhất 59,6 fps, 0 long task, heap 4,36 → 4,45 MB |

Có cập nhật test: `tests/scientific-oracles.test.js` (của Codex) trước đây khẳng định chuỗi `'ΔU = Q − Wby gas'`. Nay test khẳng định `'ΔU = A + Q'` và kiểm thêm ΔU = −W + Q trên mô hình, nên ý nghĩa (quy ước dấu nhất quán giữa catalog và mô hình) được giữ nguyên.

Log: `docs/standards/evidence/` (release, audit, a11y, perf).

## 6. Build và gói Release Candidate

- **Build:** `vite build` trong release gate cho ra 67 file, 2 578 951 byte.
- **Kiểm tra bản build:**
  - Không có secret, source map, tài liệu hay bằng chứng kiểm thử.
  - Không có lệnh `serviceWorker.register`; `sw.js` là worker tự gỡ, đúng kiến trúc online-only.
- **Gói:** `D:\EduLab\PhysicsLab\work\release\physicslab-2.5.0-rc-kntt\`, cùng bản nén `physicslab-2.5.0-rc-kntt.tar.gz`. Thư mục `work/` đã nằm trong `.gitignore`, nên gói không bị commit hay deploy.
  - `dist/`: bản build production.
  - `RELEASE_MANIFEST.json`: phiên bản, thời điểm build, commit gốc, dấu vân tay working tree, SHA-256 từng file.
  - `SHA256SUMS`, `RELEASE_NOTES.md`, `PREVIEW.md`, `PENDING_CONDITIONS.md`.
- **Tạo lại gói:** `node work/release/make-rc-package.cjs`, chạy sau `npm run check:release`.
- **Định danh bản build:**
  - `version` 2.5.0-RC (không đổi).
  - `baseCommit` `7d5521127704a6b6898043400c7cc92bac2b0f06`.
  - `trackedDiffSha256` `c79340cc9b612f4cc18094ece5749d197934c5631a6a3e6b2e8b5e9d237ee2fc`.
  - `untrackedSourceSha256` `44f9639ed5189728b01b349a1241e1ebace564479d9ac1d9270304d562c55b68`.
  - Build lúc 2026-12-01T10:38:36Z.
  - Nếu sửa bất kỳ file nào được git theo dõi, kể cả docs, thì các hash này sẽ đổi.
- **Checksum:**
  - Archive: `e63ac51455fe69e76a1e112a3af9d0386bc272ecf9154a5f190fd85e01231bef` (`sha256sum -c` → OK).
  - 67/67 file trong `SHA256SUMS` đều OK.
  - `dist/assets/index-0plDypLG.js`: `b7fc21274c3efebccb8c20136b581e3b0a36d78935d2b821062f20c97e4d63e7`.
- **Chạy thử chính gói:** phục vụ `dist` của gói bằng `vite preview` ở cổng 5198, mở 20 route (13 mô phỏng, trang chủ, thư viện, Learning, một bài học, Lab, Tools, 3D). Kết quả: 20/20 hiển thị, 0 lỗi console, 0 request lỗi, 0 Service Worker. *Đính chính (Final Closure, mục 11): câu "Đã dừng server sau khi thử" ở bản trước là sai. Server 5198 (PID 25664) vẫn chạy và đã được dừng trong vòng closure. Gói và checksum ở mục này đã bị thay bằng gói ở mục 11.*

## 7. Giới hạn còn lại

- Ký hiệu mới được đối chiếu qua trang chép nội dung SGK. Tám điểm cần giáo viên xác nhận nằm ở mục 4 của file kiểm toán công thức.
- Các P2 đã chấp nhận từ vòng trước giữ nguyên, vì vòng chuẩn hóa không làm chúng nặng thêm:
  - Bàn Hooke trên điện thoại phải cuộn ngang.
  - Nút "Tập trung quan sát" chưa cuộn tới cảnh.
  - Teacher Studio đầy đủ nằm dưới mô phỏng.
- ~~Nội dung 49 bài Learning chưa được rà soát ký hiệu toàn văn.~~ Đã rà soát toàn văn 49/49 bài trong vòng Final Closure (mục 11).
- Thiết bị thật, Safari thật, máy chiếu, NVDA/VoiceOver: **NOT RUN**.

## 8. Checklist nghiệm thu thủ công (chưa ai thực hiện)

- [ ] Giáo viên đối chiếu `PHYSICSLAB_KNTT_NOTATION_MATRIX.md` với SGK in: thấu kính, sóng (u, v), khí (p, ΔU = A + Q), ma sát (μₙ/μₜ), cảm ứng (ℰ hay e_c).
- [ ] Thí nghiệm thấu kính với bộ số liệu f = 10 cm, d = 30 cm, h = 2 cm: kiểm tra d′, h′, chiều ảnh trên mô phỏng, Laboratory và bài Learning.
- [ ] Lực, vectơ và chuyển động ném: Newton, mặt phẳng nghiêng (trường hợp chạm chặn), ném từ độ cao h₀ > 0.
- [ ] Laboratory và Sổ thực hành: ghi phép đo ở bàn mạch, rồi xem số liệu xuất hiện trong sổ.
- [ ] Android thật và iPhone thật: bàn mạch (kéo, nối dây, "Xem toàn bàn"), đọc nhãn ở theme sáng và tối.
- [ ] Safari thật.
- [ ] Máy chiếu lớp học: chế độ GV, Trình chiếu.
- [ ] NVDA hoặc VoiceOver.
- [ ] Giáo viên duyệt các giả thiết mô hình: va chạm mềm ở chặn, một hệ số μ, khí đơn nguyên tử, nguồn lí tưởng, các nội dung mở rộng.

## 9. Trạng thái production

- Production (Cloudflare Pages `physicslab-edulab`) vẫn là commit `7d55211`.
- Chưa commit, push hay deploy. Version giữ nguyên 2.5.0-RC.

## 10. Kế hoạch phát hành (cần phê duyệt ở từng bước)

1. Chủ dự án review diff (`git diff`) và các file mới; nên tách thành hai commit:
   - (a) công việc của Codex, Visual Revolution và nghiệm thu;
   - (b) vòng chuẩn hóa KNTT.
2. Sau khi được phép: `git switch -c release/2.5-rc-kntt`, commit, rồi `git push -u origin release/2.5-rc-kntt`. Theo ghi nhận ngày 2026-11-03, Cloudflare tạo preview cho mọi nhánh khác `main`. Cần xác nhận lại trên dashboard rằng preview đã được tạo, đừng giả định.
3. Chạy checklist ở mục 8 trên URL preview, so sánh với production.
4. Giáo viên nghiệm thu.
5. Merge hoặc fast-forward vào `main`. Bước này tự deploy production, nên cần xác minh production ngay sau đó (các deep link ở mục 6 và một vòng `check:online` trên URL thật nếu có thể).
6. Chỉ đổi nhãn Stable hoặc version khi chủ dự án quyết định.

Gợi ý commit message cho phần (b):

```
docs+fix(physicslab): standardize notation to Kết nối tri thức (KNTT)

- lens d, d′, h, h′ (KHTN 9); wave v, λ = v/f, u; gas p, ΔU = A + Q (A received)
- friction Fₘₛₙ/Fₘₛₜ, μₙ/μₜ, ΣF; energy A, Wđ, Wt, W; angles α; E in V/m; ℰ, 𝒫, Δℓ
- lessons 10-energy, 10-kinetic, 10-friction, 11-osc-energy, 11-damping, 12-thermal aligned
- notation matrix + formula audit (docs/standards); no physics model changed
- gate 354 unit + 71 browser PASS, scientific audit 19/19
```

## 11. Final Closure Patch (2026-12-01)

Mục này thay thế các mục 6–9 ở trên khi có mâu thuẫn. Gói RC và checksum ở mục 6 đã lỗi thời.

### 11.1 Learning 49/49

Kết quả rà soát toàn văn: **32 FIXED · 15 PASS · 2 NEEDS TEACHER REVIEW · 0 BLOCKED**. Bảng từng bài và bằng chứng nằm ở `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`, mục 5.

- Claude đọc từng dòng nội dung và cả 245 câu hỏi, tính lại mọi đáp số.
- Antigravity rà soát độc lập 49 bài. Claude kiểm tra lại từng nhận định trước khi sửa.
- Không thay thế hàng loạt; mỗi thay thế chỉ áp dụng trong khối của đúng một bài và có số lần thay kỳ vọng.

### 11.2 Công thức và ký hiệu đã sửa

**Đổi ký hiệu:**
- Tầm xa R → L (2 bài, trang Công cụ, nhiệm vụ khám phá).
- Công W → A và công suất P → 𝒫 (bài "10-power", "11-electric-power").
- Gia tốc hướng tâm ac → aₕₜ.
- Độ biến dạng Δl → Δℓ.
- K → Wđ (bài "10-momentum").
- μ → μₜ (ví dụ mặt dốc).
- Req → Rtđ.
- emf → suất điện động.
- Hoạt độ A → H.
- U_rms → U (hiệu dụng).
- E_photon, K_max → E, Wđmax; công thoát W → A.
- Nhiệt độ Celsius T → t (bài "12-phase", "12-calorimetry").
- Bỏ dấu gạch dưới hiển thị: A_AB, E_liên kết.

**Lỗi nội dung:**
- Ngộ nhận bị viết ngược về gia tốc âm ("10-acceleration").
- "Hình chiếu của dao động" → "hình chiếu của chuyển động tròn đều"; bỏ điều kiện thừa "dao động nhỏ" ở T = 2π√(m/k) ("11-osc").
- Phân tích lực từ chép nhầm "vận tốc" ("12-magnetic-force").
- Điều kiện k = 0, 1, 2, … trong giao thoa.
- Tiêu đề ví dụ sai mục ở 17 bài.
- Thiếu đơn vị (g, G, c).

**Thay đổi code:**
- Thêm trường tùy chọn `exampleTopics` trong `advanced-builder.js`.
- Không đổi mô hình vật lí, khóa localStorage hay schema dữ liệu.

### 11.3 Sự thật về server 5199

- **Không có hardcode.** `grep` toàn bộ `src/`, `public/`, `index.html` và bản build không thấy `localhost`, `127.0.0.1` hay cổng dev nào. Ứng dụng không phụ thuộc runtime vào bất kỳ cổng nào.
- **5199 là gì.** Đây là `vite preview` mà Claude tự mở trong phiên này (PID 22820, khởi động 06:21) để xem bản build. Đó là địa chỉ xem thử, không phải cấu hình dev hay URL trong mã. Câu "thanh trượt trình chiếu trỏ tới server 5199" trong báo cáo trước là câu Claude viết sai.
- **Server đã dừng.**
  - Lần đầu dừng bằng TaskStop không diệt được tiến trình node con. Vòng closure đã dừng hẳn PID 22820.
  - Server 5198 (PID 25664) của lần smoke-test trước cũng đã dừng. Mục 6 từng ghi là "đã dừng", điều đó không đúng.
  - Không đụng tới 5196 (ITLab), 5193 và 5195 (PhysicsLab, mở từ tối 30/11, chưa xác định ai mở).
- **Bảo vệ chống tái diễn:**
  - Test hồi quy `tests/no-dev-host.test.js`.
  - Bước kiểm tra `DEV_HOST` trong `work/release/make-rc-package.cjs`: script đóng gói dừng lại nếu bản build chứa host/cổng dev.

### 11.4 Kiểm thử RC trên server độc lập

Gói được giải nén ra thư mục mới và phục vụ bằng `python -m http.server 5197` (không dùng Vite, không dùng cổng 5199).

| Kiểm tra | Kết quả |
|---|---|
| Route | 20/20 hiển thị: 13 mô phỏng, trang chủ, thư viện, Learning, một bài học, Lab, Tools, 3D |
| Console và mạng | 0 lỗi console, 0 request lỗi, 0 Service Worker |
| 49 bài Learning | 49 bài × {320, 390, 768, 1440 sáng; 390, 1920 tối}: không tràn ngang, không còn ký hiệu cũ, không thiếu glyph, 0 lỗi console |
| Trình chiếu ở vai trò GV, 1920×1080 | Bật được trên ném xiên, bàn mạch, khí lí tưởng, thấu kính. Không tràn. Slider phản hồi bàn phím; bàn mạch dùng kéo thả, không có slider |
| Điều hướng sau trình chiếu | Trang Learning mở đúng |

Server đã dừng; `netstat` xác nhận cổng 5197 không còn lắng nghe.

### 11.5 Tám điểm cần giáo viên xác nhận

Xem `PHYSICSLAB_KNTT_FORMULA_AUDIT.md`, mục 4. Mỗi điểm ghi: công thức, ngữ cảnh, nguồn đã kiểm tra, mức chắc chắn, rủi ro hiểu nhầm và đề xuất.

Không mục nào được xác minh từ sách in và không có số trang. Mức cao nhất đạt được là SEC hoặc SEC-snippet.

### 11.6 Lỗi còn lại

- Hai bài NEEDS TEACHER REVIEW:
  - "10-speed": Δx hay d;
  - "12-magnet": phạm vi lực Lorentz.
- Các ký hiệu mức STD hoặc TCR cần sách in xác nhận: H, công thoát A, aₕₜ, Wp, e_c.
- Các P2 đã chấp nhận từ trước:
  - Bàn Hooke trên điện thoại phải cuộn ngang;
  - nút "Tập trung quan sát";
  - vị trí Teacher Studio.
- **NOT RUN:** thiết bị thật, Safari thật, máy chiếu, NVDA/VoiceOver.
- Vòng này không chạy lại axe, Firefox/WebKit và hiệu năng. Lý do: thay đổi chỉ là chữ trong dữ liệu bài học, cộng một dòng trong builder; kết quả cũ ở mục 5 vẫn là kết quả gần nhất.

### 11.7 Release gate

| Kiểm tra | Lệnh | Kết quả |
|---|---|---|
| Release gate | `npm run check:release` (chạy sau thay đổi mã cuối cùng) | **PASS**: 356/356 unit, 71/71 browser/online |
| Audit khoa học | `node scripts/scientific-audit.cjs final-closure` | **19/19 PASS**, 0 lỗi |
| Test mới | `learning-content` (ký hiệu KNTT), `no-dev-host` | PASS, nằm trong 356 test trên |

Bằng chứng audit nằm ở `docs/visual-revolution/evidence/final-audit/*final-closure*`.

### 11.8 Checksum cuối cùng

Gói được tạo lại bằng `node work/release/make-rc-package.cjs` sau release gate. Checksum cũ ở mục 6 không còn dùng được.

**Vị trí:**
- Gói: `work/release/physicslab-2.5.0-rc-kntt/`
- Archive: `physicslab-2.5.0-rc-kntt.tar.gz`
- `.gitignore` đã chặn cả hai, nên chúng không bị commit hay deploy.

**Định danh bản build:**
- `builtAt` 2026-12-01T11:54:24.723Z; `version` 2.5.0-RC (không đổi).
- `baseCommit` `7d5521127704a6b6898043400c7cc92bac2b0f06`.
- `trackedDiffSha256` `2f38bb1bbbdf6a54aaa3a8351f9c731ff60f3fd0e9e62212ea01d43cac104696`.
- `untrackedSourceSha256` `302ad0b5a546f96aae0b63246671b64248e2c537a3c84eb7c027edabe0cda359`.

**Checksum:**
- Archive: `b13484cae5ba550975ffcb0bcc427c4dca6d5a9504a601441badea784d04d8bc`. `sha256sum -c` báo OK.
- Sau khi giải nén ra thư mục mới, `SHA256SUMS` báo 67/67 file OK. `dist/` trong gói giống hệt bản build vừa tạo (`diff -rq`).
- `dist/assets/index-BdlCgmqw.js`: `618aca267cc66c554ef1b409e12f4f2af68a143f60f682edf2aee9535bca462c`.
- Bản build có 67 file, 2 581 157 byte. Không có `localhost`/cổng dev, không có `serviceWorker.register`.

Hai hash ở phần định danh chỉ tính trên file được git theo dõi và mã nguồn chưa theo dõi trong `src`, `tests`, `scripts`. Các tài liệu closure (`docs/standards/`, file này, `FINAL_ACCEPTANCE.md`) chưa được theo dõi, nên việc ghi checksum vào đây sau khi đóng gói không làm hai hash sai đi. Nếu sửa bất kỳ file mã hay file được theo dõi nào, phải đóng gói lại.

### 11.9 File thay đổi trong vòng closure

**Mã nguồn:**
- `src/data/learning/advanced-builder.js`, `grade10.js`, `grade10-mechanics.js`, `grade11.js`, `grade12.js`
- `src/pages/tools.js`
- `src/data/exploration-missions.js`

**Test:**
- `tests/learning-content.test.js`: thêm 1 test
- `tests/no-dev-host.test.js`: file mới

**Tài liệu:**
- `docs/standards/PHYSICSLAB_KNTT_FORMULA_AUDIT.md`: mục 4 viết lại, thêm mục 5
- `docs/standards/PHYSICSLAB_KNTT_NOTATION_MATRIX.md`: thêm 9 dòng
- `docs/AI_PROJECT_CONTEXT.md`: thêm ghi chú về `exampleTopics`
- file này
- `FINAL_ACCEPTANCE.md`: phần bổ sung

**Bằng chứng:**
- `docs/visual-revolution/evidence/final-audit/*final-closure*`

**Công cụ đóng gói** (bị `.gitignore` chặn):
- `work/release/make-rc-package.cjs`: thêm kiểm tra `DEV_HOST`
- `work/release/templates/RELEASE_NOTES.md`
- `work/release/templates/PENDING_CONDITIONS.md`

### 11.10 Preview Cloudflare (chỉ làm sau khi chủ dự án phê duyệt)

1. Review `git diff` và các file mới. Nên tách thành ba commit:
   - (a) Visual Revolution và nghiệm thu;
   - (b) chuẩn hóa KNTT;
   - (c) Final Closure.
2. Tạo nhánh, commit và push lên nhánh đó, **không** push lên `main`:
   ```
   git switch -c release/2.5-rc-kntt
   git push -u origin release/2.5-rc-kntt
   ```
3. Cloudflare Pages (`physicslab-edulab`) tạo preview cho mọi nhánh khác `main`, theo ghi nhận ngày 2026-11-03. Cần mở dashboard xác nhận preview build đã thành công, lấy URL preview, rồi chạy smoke 20 route và trình chiếu trên URL đó.
4. Chỉ merge vào `main` sau khi giáo viên nghiệm thu, vì merge sẽ tự deploy production.

### 11.11 Checklist cho thiết bị và giáo viên

- [ ] Giáo viên trả lời 8 điểm ở mục 4 và hai bài NEEDS TEACHER REVIEW của file kiểm toán, đối chiếu với SGK in.
- [ ] Giáo viên đọc nhanh các bài đã FIXED có thay đổi ký hiệu dễ thấy: "10-power", "10-projectile", "11-circuit", "12-nuclear", "12-calorimetry", "12-quantum-elective".
- [ ] Android thật và iPhone thật: bàn mạch, đọc bài Learning ở khổ 320–390 px, theme sáng/tối.
- [ ] Safari thật.
- [ ] Máy chiếu: vai trò GV → Trình chiếu trên ném xiên, khí, thấu kính.
- [ ] NVDA hoặc VoiceOver: thư viện, một bài học, bàn mạch bằng bàn phím.

### 11.12 Trạng thái production

- Production (Cloudflare Pages) vẫn là commit `7d55211`.
- Không commit, push hay deploy.
- Version vẫn 2.5.0-RC; nhãn Stable không đổi.
- Không xóa dữ liệu người dùng; khóa `localStorage` không đổi.

**Trạng thái: READY FOR MANUAL APPROVAL.** Không còn lỗi chặn. Các mục còn lại cần người kiểm tra (giáo viên, thiết bị thật) và cần chủ dự án phê duyệt commit/preview.
