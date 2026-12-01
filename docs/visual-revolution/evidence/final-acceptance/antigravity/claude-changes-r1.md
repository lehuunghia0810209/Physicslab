# What Claude changed after round 1 (for your independent re-test)

Claude reproduced your findings in a browser before changing anything. Challenge these decisions if the screen shows they are wrong or incomplete.

## Physics changes (verify on screen against formulas)
1. Inclined plane: when the block rests on the end-stop, v = 0, a = 0, ΣF = 0. Friction is static (label F_msn) and assumed at its limit μN; the stop pushes up the slope with Q_chặn = P·sinθ − μN. A grey stop plate is drawn at the foot. Labels moved so P, Px, Py, N, F_msn, Q do not overlap; the scene is a bit taller; the "θ" number near the foot hides when the block is there.
2. Wave on a string: the slider "Bước sóng" was replaced by "Tốc độ truyền c (do dây quy định)". Changing the source frequency keeps c and changes λ = c/f. In pulse mode the frequency slider and the f/λ readouts are hidden and "Độ rộng xung" is shown. The Laboratory bench "Đo tốc độ truyền sóng" got the same change (sliders f and c).
3. Newton: changing the force (handle, slider, preset buttons) while the block is moving now continues the same motion: x, v and the earlier graph stay, only a changes (kinetic friction opposes v, so pushing back first slows the block). New button "⏮ Thả lại từ đầu" restarts from rest with the current settings; "↺ Đặt lại" restores defaults.
4. Circuits: two identical cells in parallel (same EMF, same polarity) now work as one bank (E_b = E, current shared equally). Different EMFs in parallel are still refused.
5. Electromagnetism: slider values are shown; flux readout is in mWb.

## UI/accessibility changes
6. Circuit bench on phones: dragging a part or terminal never scrolls the page; swiping empty board scrolls; new button "⤢ Xem toàn bàn / 🔍 Phóng to để lắp"; board opens centred.
7. Circuit bench keyboard: every part body and wire is Tab-reachable. Enter selects (shows readings), Space opens/closes a switch, Delete removes the focused item. The wiring tip names terminals ("cực 1 của Nguồn điện") instead of internal ids.
8. Graphs: axes use round tick values (no negative pressure labels; 0,020–0,040 m³ on the P–V graph); the live readout uses Vietnamese quantity names.
9. Teacher Studio layer switches now also hide the Newton/inclined graphs and result explanations. Presentation mode hides the page intro text so more of the apparatus fits on a 1280×720 projector.
10. First page load no longer moves focus into <main>: the first Tab reaches the skip link. Dark-mode skip link is readable. Quick Search keeps focus inside the dialog in both directions.
11. Time scrubbers: arrow keys move 2 % of the run, Page Up/Down 10 %. Inclined-plane grips accept ↑/↓ and show a focus ring; lens handles have an amber focus ring.
12. Contrast fixes measured on rendered pixels: pressure-gauge numbers (dark theme), lens A′B′ (dark), electric-field E caption (light), force-arrow glyph on friction/work (light), circuit part numbers, projectile vector labels, magnetic v/F labels, ideal-gas V target, Laboratory done-step tick (dark). Pressure gauge text now renders at its designed size (no overlap).
13. Header role button shows "HS · Học sinh" / "GV · Giáo viên" on wide screens. Laboratory card "Lắp mạch điện tương tác" shows a circuit preview. Field formula uses bold vectors instead of combining arrows. Momentum diagram: p₁, p₂ (head-to-tail) and p hệ on separate rows.

## Known and NOT changed (tell Claude if you think any must be fixed before release)
- Teacher Studio panel stays below the simulation (not docked).
- In presentation mode at 1280×720 some play buttons still need a short scroll.
- Labels inside library-card illustrations and Laboratory card previews are decorative.
- The projectile origin "0" label is partly covered by the cannon.
