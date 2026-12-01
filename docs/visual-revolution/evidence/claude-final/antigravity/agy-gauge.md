I've written the gauge module, its tests and the notes. I couldn't run anything (shell commands were off-limits), so the tests haven't been run yet.

**What's in the folder:**
- **[pressure-gauge.js](file:///C:/Users/Lenovo/AppData/Local/Temp/claude/0c7ad865fd0e68e0/4d5bf4f5-55a8-40fd-8f21-57f54fffe9ca/scratchpad/claude-final/agy-gauge/pressure-gauge.js)** (about 100 lines, no dependencies) exports `pressureGaugeMarkup` and `gaugeAngle`.
  - **Angles:** measured clockwise from 12 o'clock, so the scale runs from −135° to +135°. With the default max of 1e6 Pa, 1, 10, 100 and 1000 kPa land at −135°, −45°, 45° and 135°.
  - **Needle:** it is drawn pointing up and then rotated by the exact angle, so you can read the angle straight from the markup.
  - **Scale:** there is a labelled tick at every power of ten up to the max, and smaller ticks at 2–9 times each.
  - **Out of range:** the needle stops at the end of the scale, a red stop pin lights up, and the dial shows "▲ OVER" or "▼ UNDER".
  - **Bad input:** for a pressure of 0 or less, NaN, Infinity or a missing value, the needle sits at 1 kPa and the dial shows a grey "n/a". Bad `cx`, `cy`, `r` or `maxPa` values fall back to the defaults, so `NaN` never ends up in the markup.
- **[pressure-gauge.test.mjs](file:///C:/Users/Lenovo/AppData/Local/Temp/claude/0c7ad865fd0e68e0/4d5bf4f5-55a8-40fd-8f21-57f54fffe9ca/scratchpad/claude-final/agy-gauge/pressure-gauge.test.mjs)** covers everything you asked for. It also checks the formula at 101325 Pa, a custom max, the OVER/UNDER text, the gradient ids and the fallback for bad geometry.
- **[NOTES.md](file:///C:/Users/Lenovo/AppData/Local/Temp/claude/0c7ad865fd0e68e0/4d5bf4f5-55a8-40fd-8f21-57f54fffe9ca/scratchpad/claude-final/agy-gauge/NOTES.md)** describes the API and design choices in 15 lines or fewer.

**Things to know:**
- **Extra file:** I added a small [package.json](file:///C:/Users/Lenovo/AppData/Local/Temp/claude/0c7ad865fd0e68e0/4d5bf4f5-55a8-40fd-8f21-57f54fffe9ca/scratchpad/claude-final/agy-gauge/package.json) with `"type": "module"`. Without it, older Node versions would refuse to load the `.js` file as an ES module.
- **Infinity shows as "n/a":** following your rule for non-finite values, `Infinity` shows "n/a" at the minimum, not "OVER".
- **Shared ids:** gradient ids come from `cx`/`cy` only, so two gauges drawn at the same spot would share them.

To run the tests:

```
node --test pressure-gauge.test.mjs
```
