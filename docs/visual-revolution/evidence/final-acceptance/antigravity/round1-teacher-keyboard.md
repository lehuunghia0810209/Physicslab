# PhysicsLab Usability Report — Round 1 (Physics Teacher & Keyboard-Only)

## Plans Executed

| Plan | Viewport / Theme | Coverage |
|---|---|---|
| b01 | 1920×1080 dark | Homepage initial load, theme check, overflow |
| b02 | 1920×1080 dark | `HS`→`GV` role toggle, dark toggle, 13-sim library |
| b03 | 1920×1080 light | Teacher `Trình chiếu` mode on homepage, avatar click |
| b04 | 1920×1080 light | `Học tập`, `Thí nghiệm`, `Công cụ`, `Khám phá 3D` in `GV` mode |
| b05 | 1280×720 light/dark | Newton projector above-the-fold, `Trình chiếu`, physics check |
| b06 | 1280×720 light | Newton run, Teacher Studio `Dừng để phân tích`, Focus & `Phân tích` |
| b07 | 1920×1080 light | Newton Teacher Studio `Lớp hiển thị` checkboxes & Save/Restore |
| b08 | 1280×720 light/dark | Inclined Plane projector readability, `Trình chiếu`, dark skip link |
| b09 | 1280×720 light | Inclined Plane 10° static friction check, 35° run & pause |
| b10 | 1280×720 light/dark | Electric Circuits projector above-the-fold & dark full view |
| b11 | 1280×720 light | Electric Circuits parallel preset, light board, component click |
| b12 | 1280×720 light/dark | Lens projector view, real image ray tracing & physics check |
| b13 | 1280×720 light | Lens virtual image (`Ảnh ảo`) & object at focus (`Vật tại F`) |
| b14 | 1280×720 light/dark | Ideal Gas projector view, dark/light, initial state physics |
| b15 | 1280×720 light | Ideal Gas `Phân tích` P–V graph, isothermal/isobaric/isochoric scrub |
| b16 | 1280×720 light/dark | Projectile Motion & Friction projector views, physics check |
| b17 | 1280×720 light/dark | Wave on String, Electric Field, Magnetic Field (Lorentz) |
| b18 | 1280×720 light | Work–Energy, Momentum–Collision, Spring Oscillation |
| b19 | 1920×1080 dark | Magnetic Field slider update + Faraday mode; Inclined Plane Teacher Studio |
| b20 | 1920×1080 light | Teacher Studio reload (`keepStorage:true`), Grade 10 lesson view |
| b21 | 1920×1080 light | Clean Teacher Studio Save → Reload → Restore (`keepStorage:false`) |
| b22 | 1440×900 light | Keyboard-only homepage Tab order, focus outlines, `Ctrl+K` modal |
| b23 | 1440×900 light | Keyboard-only `Shift+Tab` header order & Quick Search focus escape |
| b24 | 1440×900 light/dark | Keyboard-only Dark Mode skip link; Newton SVG drag handles |
| b25 | 1440×900 light | Keyboard-only Electric Circuits board Tab traversal & focus |
| b26 | 1440×900 light | Keyboard-only Electric Circuits add/wire; Inclined Plane handles |
| b27 | 1440×900 light | Keyboard-only Lens (screen/object/focus) & Ideal Gas piston handles |
| b28 | 1440×900 light | Keyboard-only Electric Field charges, Wave handles, Tools vectors |
| b29 | 1440×900 light | Keyboard-only Inclined grip (`ArrowRight`) & scrubber, Projectile, 3D |
| b30 | 1440×900 light | Keyboard-only `GV` toggle, `Trình chiếu`, Newton Spacebar Play/Pause |

**Simulations opened (13 / 13):** Chuyển động ném xiên (`projectile-motion`), Mặt phẳng nghiêng (`inclined-plane`), Định luật Newton (`newton`), Ma sát nghỉ và ma sát trượt (`friction`), Công và động năng (`work-energy`), Động lượng và va chạm (`momentum-collision`), Lò xo và dao động điều hòa (`spring-oscillation`), Sóng trên dây (`wave-on-string`), Định luật Ohm và mạch điện (`electric-circuits`), Điện trường và điện thế (`electric-field`), Từ trường, lực Lorentz và cảm ứng điện từ (`magnetic-field`), Thấu kính hội tụ (`lens`), Khí lí tưởng và các quá trình nhiệt (`ideal-gas`).

Core physics calculations checked out accurately on Newton, Inclined Plane (both sliding and static friction), Circuits (series/parallel Ohm's law), Lens (real, virtual, focus), Ideal Gas ($PV=nRT$, $U=\frac{3}{2}nRT$), Projectile, Friction, Wave, Electric Field, and Lorentz force. The issues below are real usability, presentation, data-display, and keyboard-access defects observed directly in Chromium.

---

## Findings

### TK-01 — Electric Circuits: Component bodies and wires are unreachable by keyboard
- **Feature:** Electric Circuits (`#/simulation/electric-circuits`)
- **Severity:** **P1**
- **Steps to reproduce:** `b25` steps #5–#18; `b26` steps #12–#20. Tab through `Bàn thực hành`.
- **Actual result:** Focus only visits terminal circles (`Cực 1`/`Cực 2`) and exits the board to `Tại sao bóng đèn sáng?`. No component body (`Nguồn điện`, `Công tắc`, `Bóng đèn`) or wire can be focused. A keyboard user cannot open/close the switch, inspect per-part measurements, edit V/Ω, move parts, or delete a wire. Starting a wire via keyboard also leaks raw ID `part1:b`.
- **Expected result:** Every placed component and wire should be Tab-reachable (or selectable via arrow keys/list) to toggle switches, open `Xem & thao tác`, and delete parts/wires.
- **Evidence:** `out/b25/01-kb-circuits-tab-first-svg.png`, `out/b26/01-kb-circuits-wired-attempt.png`
- **Suggested fix:** Add `tabindex="0"` and `role="button"` with clear Vietnamese labels to each component group and wire path; support `Enter`/`Space` to select/toggle and `Delete` to remove.

### TK-02 — Magnetic Field: Blank slider values and 2× rounding error in Faraday flux readout
- **Feature:** Magnetic Field (`#/simulation/magnetic-field`)
- **Severity:** **P1**
- **Steps to reproduce:** `b17` steps #18–#20; `b19` steps #0–#8 (move `Tốc độ v`, then click `Khảo sát cảm ứng`).
- **Actual result:** All five `<strong>` value readouts in `Thiết lập thí nghiệm` (`q, m, v, B, θ` and `B₀, S, N, f, R`) render completely blank even after moving sliders—students cannot read the parameters producing $F=4{,}00\text{ N}$. In Faraday mode, the canvas displays `Φ = 5,00 mWb` ($0{,}5\times 0{,}01\text{ Wb}$), while the card directly beneath displays `Từ thông Φ: 0,01 Wb` (= 10 mWb, 100% error from 2-decimal rounding).
- **Expected result:** Every slider should display its live numeric value and unit; flux readout should match `5,00 mWb` (or `0,005 Wb`).
- **Evidence:** `out/b17/06-mfield-1280-dark-full.png`, `out/b19/01-mfield-after-slider-move.png`, `out/b19/02-mfield-faraday-induction.png`
- **Suggested fix:** Bind each slider's output element to its formatted value on initial render and input events; display `Φ` in `mWb` (or 3–4 decimals in `Wb`).

### TK-03 — Ideal Gas: P–V graph ticks all round to `0,0` with negative pressure, and gauge dial clips
- **Feature:** Ideal Gas (`#/simulation/ideal-gas`)
- **Severity:** **P1**
- **Steps to reproduce:** `b14` step #12; `b15` steps #2–#7 (switch to `Phân tích`, scrub isothermal expansion).
- **Actual result:** On the P–V graph (`0,02–0,04 m³`), all five x-axis ticks round to `0,0`, making Boyle's law unreadable; the y-axis starts at physically impossible `-14.966,0 Pa`; the caption mixes English (`pressure = 113.379,04 Pa`, similar to `position`/`velocity` on Newton in `b06`). On the cylinder, the analog gauge labels (`1/10/100/1000/kPa/thang log`) overlap and clip.
- **Expected result:** P–V x-axis ticks should show 3 decimals (or litres), pressure y-axis should floor at `0 Pa`, and gauge labels should be legible without overlap.
- **Evidence:** `out/b15/01-gas-isothermal-end.png`, `out/b14/03-gas-1280-dark-full.png`
- **Suggested fix:** Auto-format graph axis decimals from data range, clamp pressure min to `0`, localize series labels, and enlarge/simplify the gauge dial.

### TK-04 — Teacher Studio: Broken layer toggles and panel buried ~1500 px below the live canvas
- **Feature:** Teacher Studio (`GV` mode across simulations, verified on Newton & Inclined Plane)
- **Severity:** **P1**
- **Steps to reproduce:** `b06` steps #6–#12; `b07` steps #9–#21; `b19` steps #14–#18.
- **Actual result:** On Newton, unchecking `Đồ thị` leaves both `x–t` and `v–t` graphs visible; unchecking `Số đo` and `Giải thích` leaves the answer summary (`Hợp lực 10,96 N tạo gia tốc 1,46 m/s²`) visible; unchecking `Vectơ` hides canvas vectors (`Hiện vectơ` unchecks) while Teacher Studio's `Vectơ` box stays checked. On Inclined Plane, `Đồ thị` hides graphs, but `Giải thích` leaves the force summary visible. Furthermore, Teacher Studio sits at the bottom of the page, so a teacher cannot see the animation while clicking `Dừng để phân tích`. (Note: clean `Lưu cấu hình` → `reload` → `Khôi phục` in `b21` did persist `m` and `F`, though `g` drifted `9,81→9,80` due to 0.1 slider step.)
- **Expected result:** Every `Lớp hiển thị` checkbox should reliably hide/show its layer and stay synced with canvas toggles; `Dừng để phân tích` should be accessible beside the canvas.
- **Evidence:** `out/b06/01-newton-present-full.png`, `out/b07/02-newton-teacher-layers-off.png`, `out/b19/03-incline-teacher-graphs-off.png`
- **Suggested fix:** Wire all four layer flags uniformly across every simulation's graph/summary/vector nodes, and dock Teacher Studio as a compact sticky bar above the canvas in `GV` mode.

### TK-05 — Classroom Projector (1280×720): `Trình chiếu` mode still clips 50%–100% of the simulation below the fold
- **Feature:** Presentation mode (`Trình chiếu`) across Newton, Inclined Plane, Electric Circuits, Ideal Gas, Projectile
- **Severity:** **P1**
- **Steps to reproduce:** `b05` steps #7–#13; `b08` steps #4–#11; `b10` steps #4–#11; `b14` steps #4–#11.
- **Actual result:** `Trình chiếu` only hides the left sidebar. Tall top bars, hero titles, and mode strips consume 360–680 px of the 720 px height, cutting Newton/Inclined Plane/Ideal Gas canvases in half (hiding Play/Pause and readouts) and pushing Electric Circuits' `Bàn thực hành` 100% below the fold (redundant double header). On Newton/Inclined Plane/Wave, parameter sliders stack vertically below the canvas even at 1920×1080 (`b07`).
- **Expected result:** `Trình chiếu` should collapse the hero header/chrome so the full apparatus, key readouts, and Play/Pause fit inside 1280×720.
- **Evidence:** `out/b05/02-newton-1280-light-present.png`, `out/b08/01-incline-1280-light-present.png`, `out/b10/01-circuits-1280-light-present.png`, `out/b14/01-gas-1280-light-present.png`
- **Suggested fix:** In `Trình chiếu`, hide the page hero/breadcrumb, merge Electric Circuits' duplicate title, and place compact playback + key metrics alongside the canvas.

### TK-06 — Teacher mode (`GV`) is undiscoverable behind an unlabeled `HS` button
- **Feature:** Global Header role toggle
- **Severity:** **P2**
- **Steps to reproduce:** `b01` step #2; `b02` steps #2–#4.
- **Actual result:** The header displays only a bare `HS` square next to an `HS` avatar with no visible text or tooltip indicating that clicking it switches to Teacher mode (`GV`) and reveals `Trình chiếu` and `Teacher Studio`.
- **Expected result:** A teacher visiting for the first time should immediately recognize how to enable Teacher mode.
- **Evidence:** `out/b01/01-home-1920-dark.png`, `out/b02/01-after-click-HS.png`
- **Suggested fix:** Label the control `Học sinh / Giáo viên` (or `Chế độ: HS ▾`) instead of cryptic initials.

### TK-07 — Quick Search (`Ctrl+K`) modal lacks focus trap and accessible input name
- **Feature:** Quick Search modal (`#quick-search-toggle` / `Ctrl+K`)
- **Severity:** **P2**
- **Steps to reproduce:** `b22` steps #28–#41; `b23` steps #8–#18.
- **Actual result:** Pressing `Tab` or `Shift+Tab` inside the open modal escapes to hidden background elements (`Bắt đầu học miễn phí`, FAQ summaries) behind the blurred backdrop; pressing `Escape` drops focus to `BODY` instead of the trigger button. `#quick-search-input` reports `name: ""` and `outline: none`.
- **Expected result:** Focus must cycle within the modal while open, return to the trigger on `Escape`, and label/highlight the search input.
- **Evidence:** `out/b22/03-kb-quick-search-open.png`, `out/b23/01-kb-dark-skiplink-focus.png`
- **Suggested fix:** Trap Tab/Shift+Tab inside the dialog (`aria-modal="true"`), restore focus on close, and add `aria-label` + visible focus ring to `#quick-search-input`.

### TK-08 — Page load steals focus to `<main>` and Dark Mode skip link is invisible white-on-white
- **Feature:** Global keyboard navigation & skip link (`Đi đến nội dung`)
- **Severity:** **P2**
- **Steps to reproduce:** `b22` steps #2–#3; `b23` step #2; `b24` steps #2–#8.
- **Actual result:** On route load, `<main>` receives focus automatically, so the first `Tab` skips the skip link, sidebar, and header (users must `Shift+Tab` backwards to reach navigation or `HS/GV`). Reaching `Đi đến nội dung` in Dark Mode shows white text on a white background (near-zero contrast).
- **Expected result:** Initial Tab should reach the skip link first, and the skip link must maintain ≥4.5:1 contrast in Dark Mode.
- **Evidence:** `out/b24/01-kb-dark-skiplink-real.png`
- **Suggested fix:** Avoid auto-focusing `<main>` on initial load (only on client-side route transitions if needed), and set dark text (`#0d262b`) or a dark teal pill for `.skip-link` in dark theme.

### TK-09 — Keyboard SVG handles & time scrubbers: missing focus rings, `ArrowUp` ignored on slope grip, 1,000-step scrubbers
- **Feature:** Inclined Plane, Lens, Ideal Gas keyboard controls
- **Severity:** **P2**
- **Steps to reproduce:** `b15` steps #4–#7; `b26` steps #23–#32; `b27` steps #6–#12; `b29` steps #2–#9.
- **Actual result:** Inclined Plane's `inclined-cart-grip` has no visible focus outline (`outline: none`), and Lens's `optics-screen`/`optics-object-handle` have only a barely visible white glow (`outline: none`). `inclined-grip` ("Kéo lên hoặc xuống để đổi góc dốc") ignores `ArrowUp` (only responds to `ArrowRight`). Time scrubbers on Inclined Plane and Ideal Gas use 1,000 fine steps (10 presses = `0,02 s`; 100 presses = `1,00 s` of `10 s`) inside a 129 px stub track missing the current time before `/ 10,00 s`.
- **Expected result:** Every focusable SVG handle should show a clear ≥2 px outline, respond to both `ArrowUp/Down` and `ArrowLeft/Right`, and time scrubbers should span full width with ~1–2% keyboard step size.
- **Evidence:** `out/b26/02-kb-incline-handle1.png`, `out/b27/02-kb-lens-handle2.png`, `out/b15/02-gas-isochoric-end.png`
- **Suggested fix:** Apply the same 3 px focus outline used on Newton/Ideal Gas handles, map `ArrowUp/Down` on `inclined-grip`, set scrubber `step="10"` (or `max="100"`), and give scrubber inputs `width: 100%`.

### TK-10 — Classroom readability: Label collisions, tiny Lens arrows, and missing-glyph `□` vector notation
- **Feature:** Inclined Plane, Newton, Lens, Electric Field, Momentum
- **Severity:** **P2**
- **Steps to reproduce:** `b05` step #2; `b09` step #5; `b12` step #12; `b17` steps #11–#19; `b18` step #6.
- **Actual result:** At 10° on Inclined Plane, the `+` handle covers `Fms nghỉ = 6,81 N`, `P`/`Py` overlap, and canvas text exposes dev jargon (`80 đơn vị hình (SVG)`). On Newton, `ΣF` covers `x = 0`. On Momentum, 5 momentum labels pile up at top right. On Electric Field, vector arrows in `E□ = Σ kqᵢr□ᵢ/|rᵢ|³` render as tofu boxes (`□`) and yellow `E = 11,32 N/C` on white lacks contrast. On Lens, default `0,02 m` object and `0,01 m` image arrows are ~6–12 px tall and mix a `cm` ruler with `m` sliders.
- **Expected result:** Labels should never collide with handles/vectors, formulas should render valid vector notation, and Lens arrows should be large enough to read from the back of a room in consistent `cm` units.
- **Evidence:** `out/b09/01-incline-10deg-static.png`, `out/b12/03-lens-1280-dark-full.png`, `out/b17/04-efield-1280-light-full.png`, `out/b18/02-momentum-full.png`
- **Suggested fix:** Add collision offsets for force/momentum labels, replace combining Unicode arrows with HTML/SVG overbars or bold vectors, darken Electric Field probe text, and scale Lens object height/units to `cm`.

### TK-11 — Virtual Lab (`#/lab`): Electric circuit lab card displays a spring-mass thumbnail
- **Feature:** Virtual Lab (`#/lab`)
- **Severity:** **P2**
- **Steps to reproduce:** `b04` steps #8–#11 (open `Thí nghiệm` in sidebar).
- **Actual result:** The `Lắp mạch điện tương tác` card displays a hanging spring with mass (`Quả nặng`, `Thước đo`), identical to `Lò xo Hooke`.
- **Expected result:** The card thumbnail should depict an electric circuit apparatus.
- **Evidence:** `out/b04/02-thi-nghiem-gv.png`
- **Suggested fix:** Assign a circuit-board SVG illustration to the `Lắp mạch điện tương tác` card.
