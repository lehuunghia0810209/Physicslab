# pressure-gauge.js — notes

- `pressureGaugeMarkup({ pressurePa, maxPa = 1e6, cx = 0, cy = 0, r = 34 })` returns an SVG `<g>` fragment (no `<svg>` root) for an analog Bourdon-tube gauge (áp kế); `r` is the outer bezel radius. The stem and nut stick out below the bezel to about `cy + 1.27r`.
- `gaugeAngle(pressurePa, maxPa = 1e6)` returns the needle angle in degrees, measured clockwise from 12 o'clock (the same direction as SVG `rotate()`).
- Scale: logarithmic from 1 kPa to `maxPa/1000` kPa over 270° (−135° to +135°). `angle = −135 + 270·(log10 p − log10 min)/(log10 max − log10 min)`. A log scale lets one dial show both small and large pressures in the ideal-gas lab.
- Ticks: a labelled major tick at every decade (1, 10, 100, 1000…) up to the max, and minor ticks at 2–9 × each decade. The dial shows the unit "kPa" and the note "thang log".
- Out of range: the needle stops at the end of the scale, a red stop pin lights up, and the dial shows "▲ OVER" / "▼ UNDER". The `data-status` attribute is `ok|over|under|n/a`.
- Invalid input (≤ 0, NaN, ±Infinity, missing): the needle sits at the minimum and the dial shows a grey "n/a". Bad `cx`/`cy`/`r`/`maxPa` values fall back to the defaults, so the markup never contains `NaN`.
- The needle is drawn pointing up and then turned with `rotate(angle cx cy)`, so the exact angle can be read straight from the markup.
- Gradient ids are `pg_<cx>_<cy>-*` (non-alphanumeric characters become `_`). Two gauges at the same position would share ids.
- Coordinates are rounded to 2 decimals to keep the output short.
- Run the tests with `node --test pressure-gauge.test.mjs`. `package.json` sets `"type": "module"` so older Node versions also load the `.js` file as an ES module.
