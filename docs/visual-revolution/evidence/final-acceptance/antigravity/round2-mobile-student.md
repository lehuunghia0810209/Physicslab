# PhysicsLab Usability Test Report — Round 2 (Mobile iPhone 13 & New Student)

**Environment:** iPhone 13 touch emulation (`390×664`), Light & Dark themes, 22 plans (`e01`–`e22`), **0 console errors** and **0 horizontal page overflow** (`docWidth: 390`) across all runs.

## Plans Executed (`e01`–`e22`)

| Plan | Theme | Coverage |
|---|---|---|
| `e01` | OS Dark | `#/` OS-dark check, `#/simulations`, `#/lab` |
| `e02` | Dark | Dark filter pill, `#/lab` cards/ticks, Hooke ruler |
| `e03` | Light | `#/lab` Hooke table, Wave bench, Circuit Notebook sync/reload |
| `e04` | Light | `electric-circuits`: centered view, `Xem toàn bàn`, part drag, caption |
| `e05` | L/D | `electric-circuits`: `Bàn trống` 4 parts, voltmeter, labels, Dark contrast |
| `e06` | Light | `electric-circuits`: 2nd battery, self-loop check |
| `e07` | L/D | `inclined-plane`: 30° run to end-stop, scrubber, Dark check |
| `e08` | Light | `inclined-plane` `Phân tích`; `electric-circuits` fit-all drag |
| `e09` | Dark | `wave-on-string`: pulse mode, standing wave `c`/`f`/`λ` |
| `e10` | Light | `electric-circuits`: sticky-header tap & zoomed hint clip |
| `e11` | Light | `newton`: run → `Đẩy trái` → loop, `x–t` graph, `Thả lại từ đầu` |
| `e12` | Light | `electric-circuits`: mid-viewport wiring check |
| `e13` | L/D | `magnetic-field`: Lorentz/Induction sliders, `mWb` flux, scrubber |
| `e14` | Light | `electric-circuits`: paused-animation wiring check |
| `e15` | L/D | `ideal-gas`: gauge, P–V isothermal & `03 Đẳng tích` |
| `e16` | L/D | `electric-circuits`; `ideal-gas` Dark gauge, scrubber, VN P–V readout |
| `e17` | Light | `projectile-motion` (+ focus), `friction` (`Mặt thô`), `work-energy` |
| `e18` | L/D | `momentum-collision`, `spring-oscillation`, parallel 9 V cells |
| `e19` | L/D | `electric-field` (`E`, bold vectors, `Phân tích`), `lens`, Newton lesson |
| `e20` | Light | Parallel 9 V/12 V refusal, `inclined-plane` `v–t`, `friction`, Lab wave `f`/`c` |
| `e21` | Light | `#/lab` Circuit Notebook rows; Hooke recorded table |
| `e22` | Light | Voltmeter wire stub across bulb, `inclined-plane` 55°, Newton `ΣF⃗ = ma⃗` |

**All 13 simulations opened:** `projectile-motion` (`e17`), `inclined-plane` (`e07,e08,e20,e22`), `newton` (`e11`), `friction` (`e17,e20`), `work-energy` (`e17`), `momentum-collision` (`e18`), `spring-oscillation` (`e18`), `wave-on-string` (`e09`), `electric-circuits` (`e04–e06,e08,e10,e12,e14,e16,e18,e20,e22`), `electric-field` (`e19`), `magnetic-field` (`e13`), `lens` (`e19`), `ideal-gas` (`e15,e16`).

---

## Re-Tested Round-1 Findings

| R1 ID | Summary | Status | Evidence & Notes |
|---|---|---|---|
| **M-01** | Circuit board clips off-screen; new parts row; hint clips | **PARTIAL** | `⤢ Xem toàn bàn` fits full circuit (`e04/03`), part drag never scrolls page (`e04/05`). However, `Bàn trống` still aligns parts in 1 row with overlapping wires (`e05/02`, `e18/05`), and zoomed-in bottom hint pill still clips left (`e04/06`, `e10/01`). |
| **M-02** | Hooke ruler & table clip off-screen | **PARTIAL** | Ruler ticks (`0,0–1,6 m`) now fit (`e02/05`), but `THƯỚC ĐỘ DÃN`, stand pole, left hint (`e02/05`), and table columns `Δx, k, u(k)` (`e21/02`) still clip. |
| **M-03 / S-01 / S-04** | Magnetic blank sliders; `0,01 Wb` flux error; Induction nav & prompts | **PARTIAL** | All slider values (`e13/03,06`) and `5,00 mWb` flux (`e13/05`) **FIXED**. Still no top return toggle to Lorentz (`e13/04`) and `Bàn khám phá` still shows Lorentz prompts in Induction mode (`e13`). |
| **M-04 / S-02** | Ideal Gas P–V `0,0` ticks, negative P, blank isochore, `pressure` | **FIXED** | Round `0,020–0,040 m³` ticks, `P ≥ 0`, centered isochore (`e15/04,05`), localized `Áp suất theo thể tích` (`e16/06`), crisp Dark gauge (`e16/04`). |
| **M-05** | Play buttons off-screen below canvas; Focus mode scroll | **NOT FIXED** | `Chạy`/`Phát xung` stay below KPIs on `inclined-plane` (`e07/04`), `wave-on-string` (`e09/02`), `magnetic-field` (`e13/03`), `ideal-gas` (`e16/05`). `⛶ Tập trung quan sát` still strands user at footer (`e17/02`). |
| **M-06** | Circuit 3-col caption, raw IDs, fake graph btn, hidden cols | **PARTIAL** | Caption wraps cleanly (`e04/06`), raw IDs replaced by `cực 1 của Vôn kế` (`e05/04`), fake `↗ Xem đồ thị` removed (`e04`). `Sổ tay quan sát` still lacks a visual scroll cue (`e03/04`). |
| **M-07 / S-12** | Canvas overlaps, 0 J bar, light contrast, jargon | **PARTIAL** | Contrast fixes (gauge, `A'B'`, `E`, force glyphs, circuit numbers, projectile, magnetic, `V` target, done tick) & momentum rows **FIXED** (`e16–e19`). Still broken: `friction` handle covers `F tác dụng` & `|F|>Fmsn,max` and `N` covers `5 kg` (`e17/03`); `work-energy` clips `m` in `s=12,00` and fills `0,00 J` bar 100% (`e17/05,06`); `projectile` `a=g` overlaps `MẶT ĐẤT` (`e17/01`); `inclined-plane` still shows `80 đơn vị hình (SVG)` (`e07/01`); `momentum` ghost label overlaps `p hệ` (`e18/01`); `lens` ticks/diamond tiny (`e19/03`). |
| **M-08** | Dark mode ignores OS scheme; dark active filter | **PARTIAL** | Active dark filter pill **FIXED** (`e02/01`). Fresh load with `colorScheme:"dark"` still opens Light (`e01/01`). |
| **M-09** | Narrow 35% time scrubbers (3 sims) | **FIXED** | Full-width tracks on `inclined-plane` (`e07/05`), `magnetic-field` (`e13/03`), `ideal-gas` (`e16/05`). |
| **M-10** | Wrong spring thumbnail on Circuit lab card | **FIXED** | Circuit diagram preview shown (`e02/02`). |
| **S-03** | Inclined plane drops `v` to `0` at ramp bottom | **PARTIAL** | `a` now also zeroes with stop plate & `Q_chặn`, but `v–t` cliff remains (see Disagreements). |
| **S-05** | Lab Notebook fails to sync Circuit measurements | **FIXED** | Syncs count (`1`–`2`), readable metadata, persists across reload (`e03/05,06`, `e21/01`). Guided step 3 still says `"Ghi số đo"` vs button `"＋ Ghi phép đo"`. |
| **S-06** | Voltmeter spawns on battery; broken wire stub | **PARTIAL** | Spawns in free space (`e05/03`) and human labels fixed, but left voltmeter wire still renders a 6 px stub off-left instead of connecting to bulb (`e22/01`). |
| **S-08** | `electric-field` `Phân tích` no-op, no ticks, green `+` | **NOT FIXED** | `Phân tích` adds no graph/tools; axes lack meter ticks; `+` remains green (`e19/01`). |
| **S-09** | `friction` `THẾ NĂNG / CÔNG` bar 100% at rest | **FIXED** | Misleading bar removed on flat surface (`e17/04`, `e20/03`). |
| **S-10** | Combining vector arrow tofu boxes (`□`) | **FIXED** | Bold vectors in `electric-field` (`e19`), clean arrows `ΣF⃗ = ma⃗` in Newton lesson (`e22/03`). |
| **S-11** | Hooke Step 1 says hang mass while 0.5 kg hung; Lab clutter | **NOT FIXED** | Hooke Step 1 still `"Treo quả cân — Đang làm"` with `0,50 kg` hung (`e02`); `Trạm thực hành chuyên sâu` still sits above Notebook (`e21/02`). |

*(Physics checks verified: parallel identical 9 V cells share current equally at `0,375 A` each, `I_total = 0,75 A` in `e18/06`; mismatched 9 V + 12 V parallel cells refused in `e20/01`; Lab wave bench has `f` and `c` sliders in `e20/04`.)*

---

## New Findings & Regressions

### N-01 · Regression: Newton loop replays old rightward motion while showing leftward `-45 N` force
- **Simulation:** `#/simulation/newton`
- **Severity:** **P1** (wrong physics on screen)
- **Steps to reproduce:** `e11` steps #5–#17: tap `Chạy`, wait 1.3 s, tap `Đẩy trái` (`-45 N`), wait 2.2 s until playback loops past `3,92 s` back to `t = 0,20 s`.
- **Actual result:** At `t = 0,20 s`, the canvas arrow (`-45,00 N`), badge (`ĐẨY SANG TRÁI`), and slider (`-45,00 N`) show a leftward push, while KPIs and motion show rightward acceleration (`a = +2,93 m/s²`, `ΣF = +14,64 N`, `v = +0,59 m/s`, `x = +0,06 m` from the earlier `+22 N` segment).
- **Expected result:** Either the displayed force arrow/badge/slider tracks `F(t)` during replay, or playback stops at `t_end` instead of looping mixed-force segments.
- **Evidence:** `out/e11/04-newton-after-decel-paused.png`, `out/e11/result.json` (step #16).
- **Suggested fix:** Bind displayed force vector/badge to the active trajectory segment's `F(t)` at time `t`, or disable auto-loop after mid-run force edits.

### N-02 · Circuit Workbench: Fit-all drag highlights page text, allows self-shorting a part, misaligned button
- **Simulation:** `#/simulation/electric-circuits`
- **Severity:** **P2**
- **Steps to reproduce:** `e08` steps #12–#19 (`Xem toàn bàn` → add `Nguồn điện` → drag it); `e05` steps #22–#31 (tap `Cực 1` then `Cực 2` of `Vôn kế`); `e04` step #7.
- **Actual result:** Dragging a part in `Xem toàn bàn` mode fails to move it and selects paragraph text below; tapping both terminals of the same part wires it to itself (`Đang nối cực 1 của Vôn kế với cực 2 của Vôn kế`); the `⤢ Xem toàn bàn / 🔍 Phóng to để lắp` button text is top-aligned in an oversized box.
- **Expected result:** Consistent part dragging (or clear read-only cue in overview), block wiring a component's own two terminals directly, and vertically centered toolbar button text.
- **Evidence:** `out/e08/02-circuits-bat2-moved.png`, `out/e05/04-series-voltmeter-wired.png`, `out/e04/02-circuits-board-default.png`.
- **Suggested fix:** Apply `user-select: none` and pointer-capture scaling in fit-all mode, reject `from.partId === to.partId` when creating wires, and match toolbar button flexbox alignment.

### N-03 · Hooke's Law mobile canvas clips right heading (`THƯỚC ĐỘ DÃN`) and left stand/hint
- **Simulation:** `#/lab` → `Lò xo Hooke`
- **Severity:** **P2**
- **Steps to reproduce:** `e02` steps #15–#22.
- **Actual result:** `THƯỚC ĐỘ DÃN` cuts off `"N"` at the right edge; the stand vertical rod and `"Kéo quả cân ↕ · "` are cut off on the left.
- **Expected result:** Entire stand, ruler label, and hint fit inside the SVG `viewBox` on 390 px screens.
- **Evidence:** `out/e02/05-hooke-apparatus-dark.png`.
- **Suggested fix:** Widen SVG `viewBox` padding or scale text/margins responsively instead of cropping the SVG container.

---

## Disagreements with Claude

1. **Inclined plane end-stop (`v = 0`, `F_msn = μN`, `Q_chặn = P·sinθ − μN`) — Disagree.**
   - *Physics:* Against a rigid stop, equilibrium only requires $F_{\text{msn}} + Q_{\text{chặn}} = P\sin\theta = 19{,}62\text{ N}$ with $0 \le F_{\text{msn}} \le \mu_s N = 8{,}50\text{ N}$. The split is **statically indeterminate** (after an abrupt impact, the stop alone can supply $19{,}62\text{ N}$ with $F_{\text{msn}} \approx 0$). Showing `Ma sát: 8,50 N` in the KPI card (while omitting $Q_{\text{chặn}}$ there) reinforces the misconception that static friction always equals $\mu N$.
   - *Screen evidence:* `out/e20/02-incline-vt-graph-actual.png` still draws an unphysical vertical cliff from `7,46 m/s` to `0,00 m/s` at the same instant `t = 2,68 s`, contradicting its own subtitle (*"chuyển động thẳng biến đổi đều"*) and hiding $v_{\text{cuối}} = \sqrt{2as} = 7{,}46\text{ m/s}$ from the `Vận tốc` KPI card (crucial on mobile where short runs end while scrolling back up). Stop at arrival ($v = 7{,}46\text{ m/s}$) or separate a post-impact interval $t > 2{,}68\text{ s}$ and report $F_{\text{msn}} + Q_{\text{chặn}} = 19{,}62\text{ N}$ as indeterminate.
2. **Newton continuous motion — Agree with the physics, disagree with loop behavior.**
   - Keeping $x, v$ continuous and flipping kinetic friction against $v$ ($\Sigma F = -45 - 7{,}36 = -52{,}36\text{ N}, a = -10{,}47\text{ m/s}^2$ in `e11`) teaches Newton II accurately, but auto-looping caused **N-01** (`-45 N` leftward force with `+14,64 N` rightward acceleration). Fix replay sync before release.
3. **Wave speed slider `c` (`λ = c/f`) — Agree, with one standing-wave caveat.**
   - Physically correct ($c = \sqrt{T/\mu}$ depends on the string; verified `f: 1,5→2,0 Hz` keeps `c = 6,00 m/s` and updates `λ: 4,00→3,00 m` in `e09`). Caveat: in `02 Sóng dừng` on the `10,00 m` string, arbitrary `f = 2,00 Hz` gives $L = 3{,}33\lambda$ (violating fixed-end resonance $L = n\lambda/2$); note this boundary condition or mark harmonic frequencies.
4. **"Known and NOT changed" — Partially disagree.**
   - Deferring the cannon-covered `"0"` (`e17/01`) and decorative card previews is reasonable (P3). However, deferring mobile playback visibility (**M-05**) leaves 4 animated sims (`inclined-plane`, `wave-on-string`, `magnetic-field`, `ideal-gas`) with `Chạy` off-screen below KPIs even though `newton`/`friction`/`work-energy`/`spring-oscillation` already place `Chạy` above KPIs, and `⛶ Tập trung quan sát` still fails to scroll to the canvas (`e17/02`). That should be fixed before release.
