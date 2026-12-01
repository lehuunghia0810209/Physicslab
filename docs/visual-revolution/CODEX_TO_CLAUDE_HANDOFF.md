# PhysicsLab — Scientific audit, QA và bàn giao Codex → Claude

**Final checkpoint: READY FOR CLAUDE HANDOFF**

Checkpoint xác minh: **2026-11-30, 23:36 Asia/Saigon**. Đây là bàn giao thay đổi **local chưa commit**, không phải xác nhận đã cập nhật production. Không còn P0/P1 đã tái hiện nhưng chưa xử lý trên local trong phạm vi các kịch bản bên dưới. Các P2 và giới hạn kiểm chứng được giữ nguyên trong báo cáo.

## 1. Metadata và quyền thực thi

| Mục | Trạng thái thực tế |
| --- | --- |
| Workspace | `D:\EduLab\PhysicsLab` |
| Branch | `main`, không đổi branch |
| Reported baseline | `7d55211` |
| Actual HEAD | `7d5521127704a6b6898043400c7cc92bac2b0f06`, trùng reported baseline |
| Working tree | Dirty: thay đổi có sẵn của người dùng, 18 product files sửa bởi Codex, 2 file QA mới, cập nhật checkpoint/QA docs và evidence |
| Staged | Không có thay đổi staged tại checkpoint |
| Commit / push / deploy | Không thực hiện |
| Dev server | `http://127.0.0.1:5193/`, server do phiên này mở; đã restart khi watcher dev giữ transform shell cũ |
| Production-build preview | `http://127.0.0.1:5195/`, dùng `dist/` cuối; được dùng cho axe và smoke Firefox/WebKit |
| Source freeze | `evidence/final-audit/source-hashes.json`: 20 SHA-256, gồm 18 product files và 2 file QA; đã đối chiếu sau các gate |
| Production | HTTP 200 và smoke 14 route đã kiểm chứng; commit production **NOT VERIFIED**, bản sửa local **NOT DEPLOYED** |
| Anti | **SKIPPED BY USER**: người dùng xác nhận “không có thì bỏ qua anti, codex tự làm hết” |

Người dùng đã yêu cầu đọc và thực hiện tài liệu audit, bao gồm nhận xét giáo viên bổ sung về cách hiển thị lực ma sát. Toàn bộ QA và sửa code của vòng này do Codex thực hiện. Không gọi Claude và không thay đổi quyền/trust/config để ép Anti hoạt động.

## 2. Nguồn đã dùng và phạm vi

Đã đọc tài liệu người dùng tại `C:\Users\Lenovo\OneDrive\Máy tính\PHYSICSLAB — FINAL SCIENTIFIC AUDIT.md`, ảnh nhận xét giáo viên, `AGENTS.md`, `docs/AI_PROJECT_CONTEXT.md`, `CHECKPOINT.md`, `VISUAL_QA.md`, `docs/PHYSICSLAB_VISUAL_ENGINE_ARCHITECTURE.md`, `docs/PHYSICSLAB_VISUAL_ENGINE_MIGRATION.md`, registry, source model/renderer liên quan và các script kiểm thử được liệt kê ở mục 8. Báo cáo Deep Research cũ không được truy xuất lại; không dùng các con số được kể lại làm kết quả hiện tại.

Codebase Memory được dùng để tìm symbol, trace và lấy snippet. Coverage trả `metadata_changed`; kết luận dựa thêm vào source thực tế, không coi graph là bằng chứng đầy đủ hay mới tuyệt đối. Các bản sao trong `physics_extracted/` không được dùng làm source sản phẩm.

Tham chiếu học thuật độc lập với implementation:

- [OpenStax — Projectile Motion](https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion): phân tách chuyển động ngang/đứng khi chỉ có trọng lực.
- [OpenStax — Friction](https://openstax.org/books/university-physics-volume-1/pages/6-2-friction): ma sát nghỉ tự điều chỉnh, ma sát trượt có độ lớn μₖN.
- [OpenStax — First Law of Thermodynamics](https://openstax.org/books/university-physics-volume-2/pages/3-3-first-law-of-thermodynamics): ΔU = Q − W khi W là công do hệ thực hiện.

Phạm vi đã thực hiện: phản hồi lực của giáo viên; oracle và renderer ném xiên; kiểm tra các bất biến chính của 13 mô phỏng; các luồng app bằng release QA; accessibility desktop/mobile, sáng/tối; smoke trên ba engine; đo hiệu năng lặp; đọc production và bàn giao.

Giữ nguyên công thức `src/core/**`, schema/khóa dữ liệu, registry IDs/loaders, dynamic imports, PVE lifecycle, SW retirement, online-only, lesson content và dependency manifests. Registry chỉ sửa ký hiệu công của khí. Không sửa Claude/Copilot configuration, không sửa repository khác.

## 3. Cách trải nghiệm và mức độ độc lập

Codex đã mở profile Playwright riêng, đi từ Home vào ném xiên qua liên kết hiển thị, thử playback/step/reset/modes, xem Ma sát desktop/mobile, Learning và Lab. Source Ma sát đã được đọc trong lượt trước của cuộc trò chuyện, vì vậy đây không phải thử nghiệm mù độc lập.

Release suite hiện tại kiểm tra tìm kiếm/lọc thư viện, Learning → simulation, Teacher Studio/presentation/Escape, Guided/Free Lab, đo/lưu/CSV/Notebook/backup, reload, route lifecycle, mouse/keyboard và touch emulation. Các kiểm tra storage dùng profile test, không dùng dữ liệu trình duyệt thật của người dùng.

Ảnh Codex đã mở trực tiếp gồm các ảnh trước sửa Ma sát/ném xiên, `friction-current.png`, `friction-390-light.png`, `newton-390-dark.png` và `projectile-current-frame-2.png`. Các ảnh khác được capture bởi script, không coi là đã được người độc lập xem từng ảnh. Không có giáo viên/học sinh thật duyệt bản sửa trong phiên này.

## 4. Ma trận 13 mô phỏng

Các PASS là kết quả cụ thể của test; không phải kiểm chứng mọi tổ hợp tham số hay mọi thiết bị. `G` = final release gate; `S` = supplemental scientific browser suite; `A` = axe trên production preview; `X` = Firefox/WebKit smoke. Anti được bỏ theo yêu cầu người dùng cho toàn bộ ma trận.

| Simulation | Model audit | Renderer audit | UX audit | Anti test | Findings | Fixes | Regression tests | Evidence | Final status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Newton | `newton.test.js`, Newton II/dấu lực PASS | N/ma sát tại tiếp xúc, scale không phụ thuộc m, F22→40, ΣF, a PASS | G/A/X | SKIPPED | F01,F03,F14 | Điểm đặt, scale, hợp lực, legend | S + G | `scientific-current.json`, `newton-390-dark.png` | LOCAL CHECKS PASS; setup reset retained |
| Sóng trên dây | `waves.test.js` PASS | 33 phần tử giữ x ở traveling/standing/interference; nút/bụng chỉ standing PASS | G/A/X; touch emulation trong G | SKIPPED | Không tái hiện lỗi khoa học mới | Không đổi model/renderer | S + G | `scientific-current.json` | LOCAL CHECKS PASS |
| Thấu kính | `optics.test.js`, optical geometry/screen tests PASS | Ảnh ảo không hứng màn; vô cực hữu hạn về rendering PASS | G/A/X | SKIPPED | Không tái hiện lỗi mới trong case đã chạy | Không đổi phép dựng tia | S + G | `scientific-current.json` | LOCAL CHECKS PASS |
| Lò xo | `oscillation.test.js` PASS | F hướng về VTCB, chiều dài cả đầu mũi tên tăng đúng theo k; dấu rút gọn PASS | G/A/X | SKIPPED | F08 | Scale theo kx, đầu mũi tên nằm trong chiều dài lực | S + G | `spring-tip-before.log`, `spring-captures.json` | LOCAL CHECKS PASS |
| Ném xiên | Independent SI oracle + `physics.test.js` PASS | Tọa độ, v/a, trail, strobe, comparison và muzzle PASS trong case ghi ở mục 6 | G/A/X | SKIPPED | F05–F07,F09 | Cache/thời gian comparison, zero flight, muzzle, a, labels, listeners | S + oracle + G | 6 time frames, `scientific-current.json` | LOCAL CHECKS PASS |
| Khí lí tưởng | `ideal-gas.test.js`, first law oracle PASS | Kelvin, dấu heat exchanger, ghi chú piston log PASS | G/A/X; touch emulation trong G | SKIPPED | F11,F12 | Ký hiệu công trong catalog, role SVG | S + oracle + A + G | `scientific-current.json`, axe report | LOCAL CHECKS PASS |
| Mặt phẳng nghiêng | `inclined.test.js` PASS | N tại tiếp xúc; scale theo P được công bố và vẫn hiện khi tắt hints PASS | G/A/X | SKIPPED | F01,F04,F12 | Điểm đặt N, ghi chú scale, role SVG | S + G | `hints-before.log`, `scientific-current.json` | LOCAL CHECKS PASS |
| Ma sát | Independent μₖN oracle + `friction.test.js` PASS | Điểm móc/tiếp xúc/CG, lực/hợp lực/a, không dừng vì viewport PASS | G/A/X; keyboard F38→39 PASS | SKIPPED | F01–F03,F10 | Nhãn, lực, khung chạy, bố trí mobile | S + oracle + G | `friction-before.png`, `friction-current.png`, mobile captures | LOCAL CHECKS PASS |
| Công–năng lượng | `work-energy.test.js` PASS | Smoke và G đồng bộ số đo/công/động năng; ma sát tại tiếp xúc | G/A/X | SKIPPED | F01,F12 | Shared contact/ARIA fixes | G + A; shared source reviewed | browser/axe reports | LOCAL CHECKS PASS; không có full independent frame oracle riêng |
| Va chạm | `momentum.test.js` PASS | Hai mặt xe không chồng nhau trước/sau thời điểm chạm; p bảo toàn theo model PASS | G/A/X | SKIPPED | Không tái hiện lỗi chạm mới | Shared coordinate/ARIA fixes | S + G | `scientific-current.json` | LOCAL CHECKS PASS |
| Mạch điện | `circuits.test.js`, workbench solver tests PASS | Chú thích dòng quy ước/electron/tốc độ định tính PASS; G kiểm tra lắp/đo mạch | G/A/X | SKIPPED | F12,F15 | Bảng số đo cuộn được bằng keyboard | S + G + A | axe report, browser report | LOCAL CHECKS PASS; board còn cuộn ngang mobile |
| Điện trường | `electric-field*.test.js` PASS | Khoảng grid x/y cùng scale PASS; hướng/singularity có domain tests | G/A/X | SKIPPED | Không tái hiện lỗi scale mới | Không đổi model/field lines | S + G | `scientific-current.json` | LOCAL CHECKS PASS |
| Từ trường | `electromagnetism.test.js` PASS | v vuông góc F tại interior frame PASS; unit kiểm tra dấu q/Faraday | G/A/X; touch emulation trong G | SKIPPED | Không tái hiện lỗi mới trong case đã chạy | Không đổi model | S + G | `scientific-current.json` | LOCAL CHECKS PASS; không có full frame oracle Faraday riêng |

## 5. Teacher-feedback ledger

| ID | Original feedback | Interpretation / physics expectation | Reproduction / observed | Root cause | Fix / files | Test / evidence | Anti retest | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TF01 | Ma sát tại mặt tiếp xúc | Gốc vector trên tiếp xúc, song song mặt bàn | Gốc cũ lệch khỏi mặt tiếp xúc vài pixel | Renderer anchor | `mechanics-apparatus.js`, `newton/index.js`: đặt đúng contact | S đo pixel; `scientific-current.json` | SKIPPED BY USER | RESOLVED LOCAL |
| TF02 | F tại móc lực kế | F bắt đầu ở chỗ dây gắn vào khối | Ma sát vẽ F cao hơn đầu dây khoảng 42px ở viewport test | Dùng y phía trên khối | F dùng cùng điểm với rope | S so tọa độ F/rope; before/current images | SKIPPED | RESOLVED LOCAL |
| TF03 | Chiều dài phản ánh độ lớn | Cùng scale lực; không ép Fms bằng P | Newton scale cũ thay theo kích thước m; lò xo cũ không tăng theo k | Scale và CSS head | Newton viewport-only scale; spring kx/full-tip scale; cap có // | S: F40/F22 =40/22; k32/k16 =2 tới tận tip | SKIPPED | RESOLVED LOCAL |
| TF04 | F22→40 phải dài hơn | Khi giữ μₖ,N thì Fms không đổi, F và hợp lực tăng | Fms=12.2625N ở F22/38/40 | Model đúng; cần trình bày rõ | Giữ model; nhãn riêng lực kéo/ma sát, giải thích μₖN | Oracle + S; `friction-current.png` | SKIPPED | RESOLVED LOCAL |
| TF05 | Thể hiện hợp lực | ΣF là tổng lực, không là lực tiếp xúc mới | Thiếu vector tổng ở Ma sát | Renderer thiếu tổng lực | Vector tổng nét đứt, tách khỏi vật, có giải thích | S; ΣF25.7375N khi F38 | SKIPPED | RESOLVED LOCAL |
| TF06 | Thể hiện gia tốc | a=ΣF/m, dùng thang khác lực; không vẽ mũi tên giả khi 0 | Ma sát chưa có vector a | Renderer thiếu vector | Vector a màu hồng và thang riêng; nghỉ ghi ΣF=0,a=0 | S + oracle; mobile geometry | SKIPPED | RESOLVED LOCAL |
| TF07 | “Kéo dài ma sát tới P thành bằng P” | Không diễn giải thành Fms=P; so trên cùng scale | Với mặc định P=N49.05N, Fmst12.2625N | Nhận xét gốc mơ hồ | Giữ lực đúng, công bố scale/truncation | Oracle và source/geometry checks | SKIPPED | Không tái hiện yêu cầu Fms=P; không đổi vật lý theo suy đoán |
| TF08 | Ảnh mới: biểu thức dễ làm hiểu Fmst phụ thuộc lực kéo; nên tách F và Fmst hoặc có ô μₖ | Fmst=μₖN trong mô hình, độc lập F ngang khi μₖ,N cố định | Source dùng dấu chấm giữa F/Fms, không phải phép trừ, nhưng nhãn mơ hồ; ô μₖ đã có | PEDAGOGY | HUD `F kéo ...` và `F mst ...`; giải thích độc lập; không thêm ô trùng | F22/38/40 oracle + S; before/current | SKIPPED | RESOLVED LOCAL; live còn nhãn cũ |

Số liệu độc lập cho mặc định m5kg, g9.81, μₛ0.4, μₖ0.25: N49.05N, ngưỡng nghỉ19.62N, Fmst12.2625N. F22 cho ΣF9.7375N, a1.9475m/s²; F38 cho ΣF25.7375N, a5.1475m/s²; F40 cho ΣF27.7375N, a5.5475m/s². Nhận xét giáo viên có nhầm số học: 38−19.62=18.38, không phải12.6; 19.62 là ngưỡng nghỉ, không phải lực trượt. Phản hồi về nguy cơ hiểu nhầm vẫn hợp lý.

Case Newton được đối chiếu riêng: m5kg, μ0.15, g9.81, F−45N → Fms có độ lớn7.3575N hướng +x, ΣF−37.6425N, a−7.5285m/s².

## 6. Projectile-audit ledger

### Mô hình và oracle

Một model ném không cản có tham số v₀0–60m/s, θ0–90°, h₀0–30m, g0.1–25m/s². Ném ngang/đứng/rơi tự do là cấu hình của model này, không có các route riêng. Không có góc âm hay drag trong UI. Earth g9.81; Moon g1.62.

Quy ước +x phải, +y lên; gốc đất ngay dưới điểm phóng. Vật là chất điểm: circle r7 SVG là ký hiệu, không phải bán kính SI dùng để tính va chạm. Dừng tại lần chạm đất đầu tiên, không mô phỏng nảy hay giai đoạn sau tiếp xúc.

Oracle từ input, không gọi hàm model để tính expected:

```text
ux = v0 cos(theta); uy = v0 sin(theta)
T = (uy + sqrt(uy² + 2 g h0)) / g
x = ux t; y = h0 + uy t − g t²/2
vx = ux; vy = uy − g t; ax = 0; ay = −g
H_ground = h0 + uy²/(2g)  [theta thuộc 0..90]
R = ux T
```

Không dùng nghiệm t0 thay nghiệm bay lên; không dùng công thức tầm xa cùng độ cao cho h₀ khác0. Không áp oracle chân không cho drag. Không sửa core vì các oracle hiện tại không tái hiện lỗi model.

| Case SI, g9.81 | T expected/model (s) | R expected/model (m) | H so với đất expected/model (m) | Kết quả renderer/readout |
| --- | --- | --- | --- | --- |
| v20, θ45, h0 | 2.8832080782 | 40.7747196738 | 10.1936799185 | PASS các frame oracle |
| v10, θ0, h20 | 2.0192751094 | 20.1927510938 | 20 | PASS các frame oracle |
| v20, θ30, h10 | 2.7737473939 | 48.0427141366 | 15.0968399592 | PASS numeric UI/graph và sáu ảnh |
| v0, θ0, h0 | 0 | 0 | 0 | Hữu hạn; chỉ điểm đầu strobe hiện |

Node oracle còn chạy các tổ hợp giới hạn v0/60, θ0/90, h0/30 với g0.1/1.62/9.81/25; các test `physics.test.js` kiểm tra năng lượng, đạo hàm, góc bù và validation. Đây là những tập case cụ thể, không phải toàn bộ tích Descartes của controls.

### Đồng bộ hình vẽ

World→SVG dùng cùng `scale` cho x/y: xSVG=60+x·scale, ySVG=350−y·scale. Test so circle và thành phần vector với oracle ở đầu, trước đỉnh, đỉnh, sau đỉnh, sát đất và landing. v lấy từ cùng state; a xuống dưới với thang riêng. Không có vector lực đẩy sau phóng.

`scientific-current.json` lưu input, expected, model state, scene coordinates/scale của từng frame. Sai số model kiểm tra ở mức1e−8 tương đối; scene1e−7 trong fixture; UI/graph làm tròn được so với tolerance0.015 theo đơn vị tương ứng.

UI elevated case lưu `projectile-current-frame-0.png` đến `frame-5.png`: t0, 0.25T, gần đỉnh, 0.75T, 0.999T, landing. Thước thời gian có bước1/1000T nên ảnh gần đỉnh không được gọi là frame chính xác vy0; fixture riêng kiểm tra exact apex. Các readout x/y và cả bốn graph x/y/vx/vy được đối chiếu số và cùng thời gian.

| Finding | Phân loại / reproduction | Root cause | Fix | Regression / evidence | Status |
| --- | --- | --- | --- | --- | --- |
| Strobe sai sau thay thang comparison | RENDERER: cùng model, thêm reference có range lớn | Cache chỉ keyed theo model, không scale | Invalidate tọa độ khi setModel/refit | S so last dot với landing sau refit | RESOLVED LOCAL |
| Bóng nhảy về gốc khi lưu mốc lúc pause | RENDERER: seek65%, save comparison; clock giữ nguyên, bóng về x60 | setComparison gọi setModel→update0 | Giữ thời điểm renderer qua refit | `comparison-before.log/json`; S before/after position | RESOLVED LOCAL |
| Điểm phóng nằm sau miệng nòng | RENDERER/PEDAGOGY | Nòng nhô48 SVG qua launch origin | Miệng nòng kết thúc tại origin | S kiểm tra muzzle endpoint | RESOLVED LOCAL |
| Zero flight giấu cả điểm đầu | RENDERER | dt0 tạo0/0 khi đếm strobe | Trường hợp duration0 hiện điểm đầu | S | RESOLVED LOCAL |
| Listener tăng khi đổi tham số | INTERACTION/PERFORMANCE | Quick actions được bind lại trong refreshModel, ngoài binding ban đầu | Giữ binding một lần/mount | S đếm listener sau nhiều edits | RESOLVED LOCAL |
| Thiếu a / nhãn v và vx chồng ở đỉnh | PEDAGOGY/UX | Chưa vẽ a và dùng chung vị trí nhãn | a xuống, legend thang riêng; tách labels | S và ảnh frame2 | RESOLVED LOCAL |
| Giáo viên nói chung “ném sai” | MODEL claim chưa cụ thể | Không giả định bug công thức | Model giữ nguyên khi oracle PASS | 3 Node oracle tests + existing suite | MODEL ERROR NOT REPRODUCED trong case đã chạy |

Anti result cho toàn bộ mục này: SKIPPED BY USER. Không có xác nhận độc lập hay teacher approval.

## 7. Findings ledger hợp nhất

`S`/`G`/`A`/`X` theo mục4; evidence đều tương đối dưới `evidence/final-audit/`. Anti retest của mọi dòng là SKIPPED BY USER. Findings đã sửa được giữ lại, không xóa lịch sử.

| ID | Severity | Area | Persona | Reproduction | Expected | Actual trước sửa / còn lại | Root cause | Fix | File(s) | Test | Evidence | Anti retest | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F01 | P1 | RENDERER | GV | Xem sơ đồ lực | Điểm đặt vật lý | N ở tâm; F khác điểm dây; ma sát lệch contact | Anchor | Sửa contact/hook, giữ P tại CG | apparatus, Newton, Inclined | S/G | scientific JSON, images | SKIPPED | RESOLVED LOCAL |
| F02 | P1 | PEDAGOGY | HS/GV | F38 | Phân biệt F, Fmst, ΣF | HUD dễ đọc nhầm quan hệ | Nhãn | Nhãn riêng + μₖN note, ΣF/a | friction config, mechanics view/apparatus | Oracle/S | friction before/current | SKIPPED | RESOLVED LOCAL |
| F03 | P1 | RENDERER | HS | m1,F80, seek60%→100% | Vật tiếp tục đi cùng state | Khối dừng ở mép, số đo tăng | Clamp theo nominal12m trong khi model duration có min | Fit hết endpoint thật từ model | mechanics-view | S | scientific-before/current | SKIPPED | RESOLVED LOCAL |
| F04 | P2 | PEDAGOGY | GV | Đổi m trên Inclined, tắt hints | Scale được biết và còn hiện | P luôn80, scale chưa công bố; ghi chú mới ban đầu bị hide | Legend/class | Công bố80SVG=P, dùng class scientific | inclined/index | S/G | hints-before | SKIPPED | RESOLVED LOCAL |
| F05 | P1 | RENDERER | HS | Đổi reference range | Strobe đồng hệ trục | Dot còn scale cũ | Cache | Invalidate khi refit | projectile/scene | S | scientific JSON | SKIPPED | RESOLVED LOCAL |
| F06 | P1 | RENDERER | HS | Pause, save comparison | Bóng và readout cùng t | Bóng về0, readout giữ t | Reinitialization | Preserve renderer time | projectile/scene | S | comparison-before | SKIPPED | RESOLVED LOCAL |
| F07 | P2 | RENDERER | HS | t0 hoặc zero duration | Origin/muzzle khớp, điểm đầu hữu hạn | Muzzle nhô; strobe0/0 | Geometry/edge case | Muzzle tại origin, branch duration0 | projectile/scene | S | scientific JSON | SKIPPED | RESOLVED LOCAL |
| F08 | P2 | RENDERER | GV | k16→32, cùng x | Full tip length gấp2 | Shaft bỏ qua k; head thừa12px, ratio1.75065 | Width/head CSS | kx scale; head co trong chiều dài; // cap | mechanics-view, first-half CSS | S/G | spring-tip-before, spring captures | SKIPPED | RESOLVED LOCAL |
| F09 | P2 | INTERACTION | HS | Edit nhiều tham số ném | Một binding/action | Bind tăng theo refresh | Registration trong refresh | Bỏ registration lặp | projectile/index | S | scientific JSON | SKIPPED | RESOLVED LOCAL |
| F10 | P2 | RESPONSIVE | Mobile | Ma sát390/320 | Nhãn không chồng vật | ΣF/a và caption chồng vùng vật | Scene height/overlay | Cao420 mobile, caption ra ngoài | mechanics-view, first-half CSS | S/G | friction390 images | SKIPPED | RESOLVED LOCAL |
| F11 | P2 | PEDAGOGY | GV | Catalog khí | ΔU=Q−W do khí | Trừ Wreceived | Ký hiệu | Wby gas | registry | Oracle/G | oracles.log | SKIPPED | RESOLVED LOCAL |
| F12 | P1 | ACCESSIBILITY | Keyboard/voice | Axe sáng/tối | Role/name/scroll semantics đúng | Critical ARIA values trên group, nested interactive SVG, label mismatch | Shared markup | Native names/title; value trên scrubber; SVG group; table region tabindex | shell/main/home/lab-discovery/circuit/view/SVGs | A/G/X | accessibility-before/final JSON | SKIPPED | RESOLVED LOCAL |
| F13 | P1 | ACCESSIBILITY | Theme tối | Selected Lab buttons | Text đủ contrast | Chữ trắng trên mint ratio1.56 | On-primary color | Dark text cho chip/tab/lesson mode được chọn | tokens.css | A/G | accessibility-dark-before/final | SKIPPED | RESOLVED LOCAL |
| F14 | P3 | INTERACTION | GV | Đổi F khi đã chạy Newton | Cấu hình mới trở lại setup | Handle/vật về t0 | Model reset semantics | Giữ nguyên; thay đổi cấu hình là lần chạy mới | Newton/model untouched | G | browser report | SKIPPED | RETAINED |
| F15 | P2 | RESPONSIVE | Mobile | Bàn mạch390/320 | Có thể đọc/lắp mạch | Board vẫn cần cuộn ngang | Workspace hình học lớn | Giữ layout/44px; bảng số đo đã keyboard-scroll được | circuit workbench | G/A/X | browser/axe | SKIPPED | RETAINED DESIGN LIMIT |
| F16 | P2 | PERFORMANCE | Máy yếu | CPU4×,3 trials | Đo có dispersion | 2 long tasks, outlier projectile49fps | Chưa trace nguyên nhân | Không tối ưu mù hay đổi model | Không thêm perf hack | Perf | perf-summary/3 logs | SKIPPED | MEASURED; FOLLOW-UP TRACE |
| F17 | P2 | ACCESSIBILITY | Screen reader | Manual review | Có kiểm chứng thủ công |144 incomplete rule groups của axe | SVG/complex paint/empty states cần người đánh giá | Không đổi threshold/exclude rules | No blanket override | A | final axe JSON | SKIPPED | MANUAL REVIEW OPEN |
| F18 | P3 | TEST | QA | Historical real-world script | Fixture khớp app hiện tại | Dừng tại heading Học tập cũ | Fixture lịch sử | Dùng release suite hiện tại; không sửa bài học để hợp fixture cũ | scripts/real-world-audit untouched | Attempt logged | user-flows.log | SKIPPED | DEFERRED HISTORICAL SCRIPT |
| F19 | P3 | ARTIFACT | Maintainer | Dọn snapshot CLI | Chỉ xóa artifact mới | Host chặn lệnh dọn | Automatic approval review | Giữ nguyên, không bypass | .playwright-cli | Không retry destructive path | Tool rejection / notes | SKIPPED | RETAINED BY POLICY |

Các P2 giữ lại: board mạch có thể dùng cuộn ngang/landscape hoặc desktop đã kiểm thử; không thu nhỏ mọi linh kiện làm mất target44px. Manual accessibility vẫn cần người dùng công cụ hỗ trợ thật; chưa có chứng nhận WCAG. Outlier perf chỉ xuất hiện trong stress4× ở mẫu này,1× khoảng60fps; không có workaround cho thiết bị yếu được xác minh ngoài cấu hình desktop1× đã đo, cần trace trước khi sửa code.

## 8. Thay đổi và kiểm thử

### Product source đã sửa

| File | Lý do / tác động / invariant |
| --- | --- |
| `src/simulations/mechanics-apparatus.js` | SVG theo client box; hook/contact/CG; ΣF/a và scale; lực nhỏ không ép min-length; clipping có // |
| `src/simulations/mechanics-view.js` | Fit hết model endpoint; force spring theo kx; caption mobile ngoài stage; HUD và scrubber semantics |
| `src/simulations/friction/index.js` | Giải thích lực trượt theo μₖN, không phụ thuộc lực kéo khi μₖ,N cố định |
| `src/simulations/newton/index.js` | N/ma sát tại contact, lực scale theo viewport không theo m, tổng lực và thang v/a riêng |
| `src/simulations/newton/newton.css` | Phân biệt tổng lực nét đứt |
| `src/simulations/inclined/index.js` | N ở tiếp xúc; scale scientific luôn hiện; interactive SVG role group |
| `src/simulations/projectile/scene.js` | Strobe cache/time, muzzle, zero duration, a, labels; nhóm SVG có control |
| `src/simulations/projectile/index.js` | Legend a/v; không bind lại quick actions khi refresh |
| `src/simulations/projectile/projectile.css` | Màu riêng cho a |
| `src/simulations/simulation-first-half.css` | Tổng lực/a; rút gọn spring; mobile friction420; full-tip spring head không nhô khỏi độ dài lực |
| `src/simulations/thermal/index.js` | Interactive SVG role group |
| `src/data/registry.js` | Chỉ sửa ký hiệu Wby gas; không đổi ID, catalog count hay loader |
| `src/app/shell.js` | Accessible name lấy từ chữ hiển thị; giữ mô tả dài trong title |
| `src/main.js` | HS/GV có trong accessible name, không đổi lưu preference/backup/router |
| `src/pages/home.js` | Progress graphic có role phù hợp với label |
| `src/pages/lab-discovery.js` | Native card names, mô tả mở thí nghiệm vào title; filters không đổi |
| `src/pages/circuit-workbench.js` | Measurement scroll region có tên và tabindex0; solver/data không đổi |
| `src/styles/tokens.css` | Contrast trạng thái selected Lab/lesson ở theme tối |

QA mới: `tests/scientific-oracles.test.js` và `scripts/scientific-audit.cjs`. Cập nhật `CHECKPOINT.md`, `VISUAL_QA.md`, planning files và evidence. Không sửa test/threshold hiện hữu để làm gate PASS. Các lỗi fixture mới được sửa bằng điều kiện chờ render/resize đúng, không thay expected physics.

### Exact commands và kết quả

| Command / category | Actual result |
| --- | --- |
| Baseline `npm run check:release` trước sửa | PASS314/314 unit;71 PASS browser/online; log `baseline-release.log` |
| `node --test tests/scientific-oracles.test.js` | PASS3/3; `oracles.log` |
| `node scripts/scientific-audit.cjs current` | PASS19/19; `scientific.log`, `scientific-current.json` |
| Final `npm run check:release` trên source cuối | PASS317/317 unit,174 modules/build,66 browser +5 online,71 PASS lines; `release-final.log` |
| Browser errors trong gate |0 page errors,0 console errors,0 failed requests; `browser-report.json` |
| `node evidence/final-audit/accessibility.cjs` từ project root với path đầy đủ ở mục12 | PASS76 scans,0 automatic violations;144 incomplete groups; production-build preview5195 |
| Firefox / WebKit smoke trong script trên | PASS26 mỗi engine:13 simulations×1440/390; route/scene/Analyze/scrub, không overflow/nonfinite/page error |
| `node scripts/perf-audit.cjs dist final-1` rồi final-2/final-3 | Hoàn tất3 runs; **MEASURED**, không gộp thành performance PASS; xem mục9 |
| `node scripts/real-world-audit.cjs` | FAIL fixture tại heading cũ trước các scenario; không phải bằng chứng app crash; `user-flows.log` |
| `node .../production-http.cjs`, `node .../production-smoke.cjs` | HTTP200; PASS14 live routes,0 observed page/console/network errors |
| `git diff --check` | PASS; có cảnh báo LF/CRLF của Git, không có whitespace errors |

G bao phủ1920/1440/1024/768/390/360/320px, target>=44px, light/dark, reduced-motion, mouse/keyboard, touch emulation360px ở các handle được script nêu, presentation và route cleanup. Unit `VisualScene mount and destroy can repeat 100 times...` kiểm tra đủ100 observe/disconnect/cleanup. Không suy ra đã test touch thật hoặc mọi handle trên mọi engine.

Firefox/WebKit là smoke hẹp, không phải toàn bộ66-case Chromium gate trên hai engine. WebKit không được gọi là Safari thật. Thiết bị cảm ứng thật, máy chiếu thật, screen reader thật và Safari thật: **NOT RUN**. Accessibility: automated checks PASS, manual coverage **PARTIAL**.

## 9. Performance

Nguồn: `scripts/perf-audit.cjs` hiện hữu;3 runs tuần tự trên cùng máy/build, không chạy browser QA khác cạnh tranh trong cửa sổ đo. Headless Chromium/Edge fallback,1440×900, warm-up500ms, cửa sổ rAF3s sau nhấn Play, CPU1× và4×. Không tái tạo baseline trước sửa nên không có kết luận nhanh/chậm hơn bản cũ.

| Scene | Median1× fps | Samples4× fps | Median4× | Min–max4× | Long tasks trong3 mẫu4× |
| --- | --- | --- | --- | --- | --- |
| Sóng |60.2 |59.2,60.3,58.6 |59.2 |58.6–60.3 |0 |
| Khí |60.2 |58.9,57.0,59.8 |58.9 |57.0–59.8 |0 |
| Từ trường |60.1 |58.9,56.2,56.6 |56.6 |56.2–58.9 |0 |
| Ném xiên |60.2 |58.3,49.0,59.0 |58.3 |49.0–59.0 |1 |
| Newton |60.1 |60.3,57.5,60.0 |60.0 |57.5–60.3 |1 |
| Lò xo |60.1 |55.9,51.3,58.0 |55.9 |51.3–58.0 |0 |

Tổng36 timed cases có2 long tasks (>50ms), đều ở4×;1× không ghi nhận long task trong cửa sổ đo. Rõ outlier ở trial2 nên không dùng một mẫu hoặc các baseline lịch sử khác điều kiện để kết luận regression. Chưa có duration/call stack của từng long task; cần CDP trace nếu tiếp tục tối ưu.

Heap sau GC (MB), ba profile độc lập: start1.29/1.29/1.29; sau180 route requests4.21/4.21/4.21; sau360 requests4.30/4.31/4.30. DOM cuối354 nodes mỗi run. Trường `listeners.domNodes` trong output là số DOM nodes, không phải listener count.

Script chờ h1 chung trong vòng churn, nên360 là số yêu cầu chuyển route, không là bằng chứng360 mount hoàn tất. Không tuyên bố leak-free hoặc event-cleanup toàn diện từ heap này. Unit100 lifecycle và browser RAF cleanup là các bằng chứng riêng. Số fps headless là rAF pacing, không là benchmark thiết bị thật hay bảo đảm số bước physics mỗi giây.

`perf-summary.json` chứa đủ36 rows, samples/median/min/max và heap; `perf-1.log` đến `perf-3.log` là raw output; `perf-source-hashes.json` pin đúng source lúc đo, trùng final source freeze.

## 10. Antigravity và production

### Antigravity

Plugin Management search `Antigravity agy` không trả plugin. Sau đó tìm được `C:\Users\Lenovo\AppData\Local\agy\bin\agy.exe`. Đã thử một prompt black-box read-only bằng `agy --print ... --mode plan --print-timeout120s --output-format json`, yêu cầu không đọc source, không sửa code/config, không deploy.

CLI trả response rỗng và `denied_actions: read_file`, vì headless không thể hỏi cấp quyền. Dòng status SUCCESS của CLI không chứng minh QA thành công. Không có browser action, screenshot, file read, code edit hay findings độc lập nào được xác minh. Không dùng dangerous-skip hoặc thêm allow-rule. Evidence: `antigravity-blackbox.json`. Người dùng sau đó yêu cầu bỏ Anti; trạng thái cuối **SKIPPED BY USER**, không còn là prerequisite.

### Production

URL khai báo trong source chính thức: `index.html:16` og:url `https://physicslab-edulab.pages.dev/`, nhất quán với tên Cloudflare project trong canonical context. Không suy đoán `physicslab.tech` và không dùng EduLab Home làm URL PhysicsLab.

Native web reader không mở được URL; HTTP trực tiếp trả200, server Cloudflare. Playwright profile riêng smoke Home +13 simulations, version hiển thị2.5.0-RC, không có page/console/network error trong lượt chạy. Xem `production-http.json`, `production-smoke.json`, `production-friction.png`.

- **LOCAL VERIFIED:** source freeze và các gate ở trên.
- **PRODUCTION VERIFIED, LIMITED SMOKE:**14 route đã mở thành công.
- **PRODUCTION COMMIT / LOCAL PARITY NOT VERIFIED:** không chứng minh live đang chạy7d55211; version2.5.0-RC không là commit ID.
- Live entry assets: `index-DGxZVFnH.js`, `index-M60sohGd.css`. Final local assets được ghi ở `production-smoke.json.finalLocalEntryAssets`, khác live.
- Live Ma sát vẫn có `F = 22,00 N · Fms = 12,26 N`; local đã tách nhãn. **Các sửa đổi phiên này chưa được deploy.** Không có thay đổi production từ phiên audit.

## 11. Protected files và known limits

Tại lúc bắt đầu yêu cầu thực thi đã có:

```text
D  PhysicsLab_1.2_Roadmap.md
M  browser-check.cjs
?? .claude/
?? PhysicsLab-PWA-Stale-Chunks-Fix.patch
?? browser-smoke.cjs
?? circuit-smoke.html
?? create-preview.py
?? docs/PHYSICSLAB_2_5_DOC_PROPOSALS.md
?? docs/PHYSICSLAB_PWA_FREE_HOTFIX.md
?? docs/REPO_CLEANUP_REPORT.md
?? physics_extracted/
```

Không ghi vào các file/config này, không khôi phục deletion của chủ dự án. Root `browser-check.cjs` khác `scripts/browser-check.cjs` mà release gate sử dụng. Không chạm `C:\d`; nội dung được kể lại từ phiên cũ không được xác minh lại.

Artifact mới: `.planning/2026-11-30-physicslab-final-scientific-audit/`, `.playwright-cli/`, evidence và QA files đã liệt kê. Lệnh dọn snapshot mới bị bộ duyệt tự động của host chặn với lý do `blocked by policy`; không có deletion nào xảy ra và không bypass. Các tệp `work/final-audit/` là helper tạm, bản cần tái lập đã copy vào evidence. Không import evidence vào production bundle.

Known limits cần tiếp tục nếu có yêu cầu: F14–F19; review manual144 incomplete axe groups; real assistive technology/devices/projector; full Firefox/WebKit regression ngoài smoke; trace perf4×; triển khai bản sửa sau khi có quyền rõ ràng. Không có teacher approval hay chứng nhận mọi nội dung49 bài học trong vòng này.

## 12. Tái lập và bằng chứng

Từ PowerShell ở workspace:

```powershell
Set-Location -LiteralPath 'D:\EduLab\PhysicsLab'
npm run dev -- --port 5193 --strictPort
```

Server5193 hiện đã chạy; không mở thêm nếu port đang dùng. Các lệnh QA dùng profile riêng:

```powershell
node --test tests/scientific-oracles.test.js
node scripts/scientific-audit.cjs current
npm run check:release
npm run preview -- --port 5195 --strictPort
node docs/visual-revolution/evidence/final-audit/accessibility.cjs
node docs/visual-revolution/evidence/final-audit/capture.cjs
node docs/visual-revolution/evidence/final-audit/capture-spring.cjs
node scripts/perf-audit.cjs dist final-1
node scripts/perf-audit.cjs dist final-2
node scripts/perf-audit.cjs dist final-3
python docs/visual-revolution/evidence/final-audit/perf-summary.py
node docs/visual-revolution/evidence/final-audit/production-http.cjs
node docs/visual-revolution/evidence/final-audit/production-smoke.cjs
```

`check:release` tự dựng server QA; không cần dev server riêng cho gate. Accessibility helper dùng preview5195 và axe-core đã cài ở `C:/Users/Lenovo/AppData/Roaming/npm/node_modules/@axe-core/cli/node_modules/axe-core/axe.min.js`; Firefox/WebKit binaries đã có trên máy lúc audit. Không thêm dependency vào project. Nếu môi trường sau không có các binary/global tool, ghi BLOCKED thay vì tự cài integration có tài khoản/phí. Chưa cần `npm install`; dependencies đã có và các command đã chạy được.

Evidence chính nằm tại `docs/visual-revolution/evidence/final-audit/`: final release/browser/scientific/axe/perf/production reports, source hashes, before/current screenshots, six projectile frames, spring screenshots và helper tái lập. Những file có `before` là trạng thái/fixture trước sửa tương ứng, không phải kết quả cuối.

## 13. Claude continuation instructions

1. Đọc toàn file này trước; xác minh HEAD, working tree và source hashes. Giữ nguyên work có sẵn của chủ dự án, kể cả deletion.
2. Không gọi lại Anti như prerequisite: người dùng đã cho phép bỏ Anti. Không thay trust/permissions để ép công cụ hoạt động.
3. Không lặp lại vô điều kiện các gate đã PASS trên cùng source. Nếu sửa source, chạy targeted checks và release gate phù hợp; không giảm threshold để PASS.
4. Đọc Teacher-feedback và Projectile ledgers trước khi sửa thêm hình học. Không đổi model đúng để phù hợp renderer; giữ dữ liệu/PVE/online-only/SW retirement.
5. Exact next action nếu tiếp tục: review diff và ảnh cuối cùng với các findings đã resolved; sau đó ưu tiên manual accessibility/P2 perf tracing và board mobile theo yêu cầu chủ dự án. Hiện không có P0/P1 local đã tái hiện cần sửa ngay.
6. Không coi smoke production là chứng minh commit/parity. Nếu người dùng muốn phát hành, cần quyền mới rõ ràng; push main sẽ deploy. Không tự commit/push/deploy trong phiên tiếp quản dựa riêng vào file này.
7. Không tuyên bố Stable, production updated, full cross-browser/device/screen-reader verified hoặc teacher-approved từ các kết quả giới hạn này.

## Final checkpoint

**READY FOR CLAUDE HANDOFF** — các sửa đổi local và gate được yêu cầu đã thực hiện; P2/NOT RUN được ghi cụ thể. Anti bỏ theo yêu cầu người dùng. Source chưa commit, chưa deploy. Không tự gọi Claude. Kết thúc vòng Codex tại đây.
