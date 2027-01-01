# PhysicsLab: digital science atelier

Design language since the Creative Revolution round (Dec 2026). Read this before changing any screen.

**Product.** Vietnamese high-school students do physics experiments by hand, in a browser.
**Character.** Exact, tactile, schoolroom-honest.
**World.** Teaching-laboratory instruments: hammertone grey enamel, aluminium rail, bakelite, brass, copper wire, beech bench top.
**Moments.** The apparatus. Everything else is quiet.
**Signature.** The engraved scale with a red pointer: every slider, the active section in the header, lesson progress. The red (`--needle`) is used for pointers only.

## Rules

1. One focal point per screen: the phenomenon in a simulation, the apparatus in the Laboratory, the text in a lesson. It comes first, it is the largest thing, and on a phone it is on the first screen.
2. Flat chrome. Panels are areas divided by hairlines (`--line`), not floating cards. No panel inside a panel. No shadow on interface parts (only overlays use `--elevation-3`). Shadows belong to apparatus standing on a surface.
3. Radius: `--radius-s` 3px for controls, `--radius` 5px for stages and panels. Pills are not used. Circles only for round things.
4. Type: Archivo (interface; titles use the expanded width, labels and table heads the condensed width) and STIX Two Text (quantities, formulas, lesson reading). Weights 400, 500, 600. Sentence case; no tracked capitals.
5. Quantity symbols are set in STIX italic: *F*, *v*, *a*, *λ*. Units are upright. Numbers are tabular, decimal comma.
6. Colour means something: force `--pve-force`, velocity `--pve-velocity`, acceleration, friction, field, ray. A vector keeps its colour in every scene. Interface = neutral ramp + `--primary`.
7. No emoji or decorative icons. An icon stays when it replaces a word on a small button.
8. Motion shows physics or confirms an action. No entrance animations on cards, no lift on hover.
9. Copy is plain Vietnamese: name the thing, say what to do. No slogans.
10. One of everything: one run row, one set of readings, one hint, one primary button per screen. A status is written only when it says something ("Đang học", never "Chưa học" on every row).
11. Thousands are grouped with a no-break space (124 717), never a dot.
12. Styles are fixed in the file that owns them. No polish layer, no `!important` to win over another rule.

## Apparatus kit

`scripts/blender/render-kit.py` models and renders every instrument with one material set and one light (Cycles, orthographic, 9° down).
Sprites: `public/kit/*.webp`; sizes and anchors: `src/engines/apparatus-manifest.js`.
Use `src/engines/apparatus.js`: `placeApparatus` (canvas), `apparatusMarkup` (SVG), `contactShadow`, `whenApparatusReady`.
Anything that is a reading (needles, scales, pointers, labels, rays, field lines, particles, the flame) is drawn live over the sprite, never baked in.
`scripts/blender/render-hero.py` renders the home still life.

Signature Edition additions (Dec 2026):

- Cart wheels are separate sprites. Draw carts with `placeCart` / `cartMarkup`; the wheel angle comes from the distance travelled, never from a timer.
- Bench tops and wall light are rendered plates. Paint them inside `still(c, key, paint)` (`bench-kit.js`) so static scenery is drawn once; put everything that changes the picture in the key.
- Laboratory reset plays the scene back to the start (`benches/rewind.js`). Model time is already 0; each shown frame is a true state.
- Equal-time marks sit on the rail or board, as dots. No ghost outlines of the object.
- A close-up that is not to scale says so ("phóng to, minh họa"). Friction surfaces touch and never interpenetrate (`contactProfiles`).
- A readout keeps value and unit on one line.
- After changing how a scene looks, retake its pictures in `public/cutouts/` (`scripts/cutouts.cjs`, then `scripts/cutouts.py`).

Final completion additions (Dec 2026):

- Field lines, helix and p–V point are drawn from the model over the sprites. Field lines are still: only the test charge and the arrows answer the student. Nothing travels along a field line.
- Two views of one object share one state: the chamber along B and from the side; the circuit as apparatus and as a diagram.
- Static scenery is its own SVG layer, rewritten only when the setup or the stage size changes. Per-frame code moves elements with `transform` (`momentum/index.js`).
- Field colours: E teal, E₁ violet, E₂ blue, F orange. Leads: red from the + pole, black from the − pole, blue in between.
- Particles in the gas are illustrative and the scene says so.

Final edition additions (Dec 2026):

- The student moves the body itself: the pendulum bob, the hanging block, the rheostat slider and the push button take the pointer and the arrow keys.
- A comparison shows two bars from two independent routes (P − F from the gauge, ρgV from the overflow), never one number drawn twice.
- A circuit warning names the fault, its reason and the fix.
- Answer feedback sits in the row it refers to. Colour is always paired with a mark (✓, ×) and words.
- Printed worksheets are black on white; answers start on their own page.

## PhysicsLab Field (3D)

- One enamel bench carries all three rooms; instruments come from `scripts/blender/build-field-kit.py`. Do not add a second material language.
- Axes on screen are the physics axes, z up, 1 scene unit = 10 cm.
- Meaning of colour is fixed: green E, violet B, orange force, blue velocity, red and blue for the sign of charge. Every colour has a letter or sign beside it.
- Field lines stand still. Nothing travels along them. Arrow length follows the square root of the strength, and the page says so.
- The camera moves only when the user asks. Drawing stops when nothing changes.
- Labels carry an outline in the background colour and step aside from each other. The reading beside the probe is the only boxed label.
- The phenomenon is never covered: numbers in Present sit in the empty corner, controls below the stage.
- Every real object touches what it stands on: contact shading on the instruments, none on field lines, arrows or planes. An insulated part looks insulated, and every probe is wired to the meter.
- Each phenomenon has its own views (at the probe, on the plane, facing B, across B). `0` returns to the standard view.
- Hover shows a ring, dragging shows the value. The reading never covers the handle. A cue ring appears in Discover only, until the student has acted.
- Run A is always grey: grey track, grey arrow, dashed curve.
- A hidden stretch of a track shows faintly through the instrument in front of it.

## 3D benches (simulations and Laboratory)

- The bench is the centre of the page; the precise 2D drawing stays one button away ("Sơ đồ").
- One sentence says what to try first. It fades after the first action and never changes size.
- Apparatus has material and contact shadow. Arrows, rays and lines are marks: flat colour, fixed meaning (orange force, blue velocity, violet field or weight, green path and emf).
- Red is only for pointers, time studs, focal points and lines that are read.
- Readings: top right, three significant digits, unit, no box. On a phone they stand under the picture.
- Three views per bench; the camera moves only when asked. Each physics topic has its own apparatus, not one table for all.
- Labels find a free place by themselves (`Labels.arrange`); a label whose subject is out of the picture goes.
- Scales change in 1-2-5 steps and never during a drag.

## Questions, paper and second looks (5.0)

- A screen opens with a physics question the student can answer with the bench below it. The name of the topic is the small line, not the heading. Questions live in `src/data/phenomena.js`.
- Each strand owns one paper colour (`data-paper`): mechanics yellow, oscillation and waves blue, electricity violet, thermal brick, magnetism dark green, optics near black. The dark theme has its own night papers. Paper is for the first screen, the question band and the picture of an instrument; everything else stays neutral so the colour can rest.
- Instruments stand directly on the paper, cut out, with their own shadow. No frame, badge, pill, gradient or glow around them.
- Hover or focus on an instrument shows the same bench after one named change, and says which. It never just lifts or zooms.
- Home heroes share the grid, not the staging: each has its own camera, size, reading and way to be dragged.
- Separate formulas go on separate lines. Never join them with a middle dot: it reads as multiplication.
- On a phone a link to a bench shows the question, the whole scene and Run on the first screen.

## Files

`fonts.css` → `tokens.css` → `base.css` (elements, controls, instrument slider) → `shell.css` (header, phone tabs, search) → `stage.css` (parts shared by all simulations). Pages own their own file.
Do not add an "override" stylesheet on top; change the file that owns the rule.
