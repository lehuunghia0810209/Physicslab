# PhysicsLab — Final Stable Readiness (Codex)

Ngày: 2026-12-01 · Candidate: 2.5.0-RC · Phạm vi: bản working-tree được build trong `D:\EduLab\PhysicsLab`.

## Trạng thái

**READY FOR MANUAL APPROVAL — chưa sẵn sàng tuyên bố Stable.**

Bằng chứng kỹ thuật của RC hiện đạt release gate. Nghiệm thu cuối cùng còn cần giáo viên xác nhận các mục curriculum mở rộng/notation, và người thật kiểm tra trên thiết bị/phòng học thực. Không phát hành lên production trong lượt này.

## Kết quả đã xác minh

| Hạng mục | Kết quả |
|---|---|
| Đáp án Learning độc lập | **245/245 PASS**, 0 lệch khóa; 49 bài, 5 câu/bài. Chi tiết từng câu: [PHYSICSLAB_245_QUESTIONS_VERIFICATION.md](PHYSICSLAB_245_QUESTIONS_VERIFICATION.md). |
| Luồng chấm trên build | **245/245 accepted**, 49/49 bài, 0 page error, 0 console error; [evidence](codex-real-user-acceptance/question-browser-submission.json). |
| Bài toán giáo viên ma sát | Đã xác nhận mô hình hiển thị riêng ma sát trượt 12,26 N và giới hạn ma sát nghỉ 19,62 N; không lấy F kéo trừ cực đại ma sát nghỉ để suy ra ma sát trượt. |
| Learning / route / responsive / lifecycle | Các lượt trước có bằng chứng trong `docs/qa/codex-real-user-acceptance/` và `docs/visual-revolution/evidence/final-acceptance/`; không có thay đổi source mới trong lượt này. |
| KNTT | Trích đoạn chính thức đã kiểm tra cho một số chuẩn (xem câu hỏi-audit). E-book không thay thế việc giáo viên đối chiếu bản in; mở rộng và mục chưa truy cập đầy đủ vẫn được nêu rõ. |
| Repository baseline | `main` tại `7d5521127704a6b6898043400c7cc92bac2b0f06`; worktree đã có thay đổi từ các vòng trước. Các thay đổi được giữ nguyên. |

## Chưa xác nhận — cần người thật

- Giáo viên duyệt phần ký hiệu theo SGK in, cách dùng nội dung mở rộng và 2 lưu ý trong báo cáo 245 câu.
- Chạy toàn bộ luồng chính trên phần cứng/phòng học: lớp học với máy chiếu, máy Windows/macOS, trình đọc màn hình và thiết bị di động thật.
- Kiểm tra Safari thật và VoiceOver/NVDA. Lượt hiện tại chạy Chromium/Playwright; không giả lập các phần cứng/phần mềm này thành kết quả thực.
- Ký duyệt và quyết định phát hành Stable thuộc chủ dự án.

Chi tiết thao tác: [CODEX_FINAL_MANUAL_CHECKLIST.md](CODEX_FINAL_MANUAL_CHECKLIST.md).

## Release gate và artifact

- `npm run check:release` cuối cùng: **PASS**, exit code 0. Bao gồm syntax/import check, toàn bộ unit/core tests, browser QA, production build và online/SW retirement. Log: [release-gate-final.log](codex-real-user-acceptance/release-gate-final.log).
- Bản build được phục vụ cục bộ tại `http://localhost:5198` trong lượt chấm 245 câu; server sẽ dừng sau QA.
- RC package cuối: `work/release/physicslab-2.5.0-rc-kntt-release-20261201/` và `.tar.gz`, 67 file build / 2,581,157 byte; SHA-256 archive `663c0257c0f2157bf21bbc7811f323a4de97fb8129d9cb9d38b10b6651acc1d0`. Manifest gắn với commit `370148f`; 67/67 file khớp SHA-256 với package đã chạy độc lập 245/245 trên static server. Artifact được tạo sau release gate, thư mục `work/` bị gitignore; không deploy, không merge `main`.

## Kết luận phát hành

**READY FOR MANUAL APPROVAL.** Khi mọi mục manual được ký, người phụ trách có thể duyệt một RC chính xác rồi mới cân nhắc Stable. Không có lý do từ audit này để tuyên bố “READY FOR STABLE” trước các xác nhận đó.


## Production deployment — 2026-12-01

Theo yêu cầu trực tiếp của chủ dự án, nhánh `release/2.5-rc-kntt` đã fast-forward lên `main`. Mã ứng dụng được fast-forward lên `main` tại `385ade5100077bf6d251d20354f35ee213ff69f5` (base trước push: `7d5521127704a6b6898043400c7cc92bac2b0f06`). Sau smoke test, commit `973b1a0` bổ sung hồ sơ triển khai và kết quả live; commit này chỉ thay đổi QA docs/logs, không đổi source ứng dụng. Push lên `main` kích hoạt Cloudflare Pages production `https://physicslab-edulab.pages.dev/`.

- HTTP production: 200 OK; phiên bản runtime `2.5.0-RC`. 2/2 asset hash production khớp đúng `dist` trong RC package.
- Browser suite chạy trên URL production: PASS, exit code 0; không có lỗi runtime, console, request. Kết quả JSON: [production-live-browser-report.json](codex-real-user-acceptance/production-live-browser-report.json).
- Lần chạy live đầu tiên ngay sau push timeout ở route Learning và thấy module response MIME `text/html`; mở lại route sau đó và chạy lại toàn bộ suite thành công. Không kết luận lỗi sản phẩm từ lần timeout đầu; lần chạy cuối là kết quả acceptance được ghi nhận.
- Đã push **2.5.0-RC** theo yêu cầu. Đây là triển khai RC lên production, không phải tuyên bố Stable. Các xác nhận giáo viên, Safari thật, screen reader, máy chiếu và thiết bị thật vẫn cần hoàn thành theo checklist thủ công.
- Release gate trước push: `npm run check:release` PASS, exit code 0; log: [release-gate-before-main-push.log](codex-real-user-acceptance/release-gate-before-main-push.log).

