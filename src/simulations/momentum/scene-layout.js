/**
 * Pure geometry and layout helpers for the 1D momentum & collision scene.
 * All positions, strobe marks, ruler ticks and before/after momentum bars are
 * computed strictly from the physics model state — never faked.
 */

export function niceRulerStep(span, targetTicks = 6) {
  const safeSpan = Math.max(1e-6, Math.abs(span));
  const raw = safeSpan / Math.max(2, targetTicks);
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return step * mag;
}

export function collisionCartSize(mass, stageWidth) {
  const compact = stageWidth < 520;
  const m = Math.max(0.5, Number(mass) || 1);
  if (compact) {
    return {
      width: Math.round(Math.min(76, 56 + 4.2 * Math.sqrt(m))),
      height: Math.round(Math.min(58, 46 + 2.4 * Math.sqrt(m)))
    };
  }
  return {
    width: Math.round(Math.min(118, 78 + 7.5 * Math.sqrt(m))),
    height: Math.round(Math.min(82, 58 + 4.4 * Math.sqrt(m)))
  };
}

export function computeCollisionBounds(model) {
  const samples = [model.at(0), model.at(model.duration)];
  if (model.collisionTime !== null && model.collisionTime !== undefined) {
    samples.push(model.at(model.collisionTime));
  }
  const xs = samples.flatMap(s => [s.x1, s.x2]);
  let minX = Math.min(0, ...xs);
  let maxX = Math.max(model.parameters.separation, ...xs);
  const rawSpan = Math.max(6, maxX - minX);
  const pad = Math.max(1.2, rawSpan * 0.12);
  minX -= pad;
  maxX += pad;
  return { minX, maxX, span: maxX - minX };
}

export function createWorldMapper(bounds, stageWidth, cart1Width, cart2Width) {
  const padLeft = Math.max(cart1Width + 14, 72);
  const padRight = Math.max(cart2Width + 14, 72);
  const usable = Math.max(80, stageWidth - padLeft - padRight);
  const pxPerMeter = usable / Math.max(1e-6, bounds.span);
  const toPx = x => padLeft + (x - bounds.minX) * pxPerMeter;
  const toPct = x => (toPx(x) / Math.max(1, stageWidth)) * 100;
  return { padLeft, padRight, usable, pxPerMeter, toPx, toPct };
}

export function computeRulerTicks(bounds, mapper, stageWidth) {
  const target = stageWidth < 460 ? 5 : 8;
  const step = niceRulerStep(bounds.span, target);
  const half = step / 2;
  const first = Math.ceil(bounds.minX / half - 1e-9) * half;
  const ticks = [];
  for (let m = first; m <= bounds.maxX + 1e-9; m += half) {
    const clean = Math.abs(m) < 1e-9 ? 0 : Number(m.toFixed(6));
    const major = Math.abs(clean / step - Math.round(clean / step)) < 1e-5;
    const x = mapper.toPx(clean);
    if (x >= 18 && x <= stageWidth - 18) {
      ticks.push({ value: clean, x, major });
    }
  }
  return { step, ticks };
}

/**
 * Equal-time strobe snapshots strictly from model.at(t).
 * Equal time gaps mean spacing between consecutive marks is directly proportional to |v|.
 */
export function computeCollisionStrobe(model, currentTime, steps = 8) {
  const count = Math.max(4, Math.min(12, Math.round(steps)));
  const dt = model.duration / count;
  const marks = [];
  if (!(currentTime > 1e-6)) return { dt, marks };
  for (let i = 0; i <= count; i++) {
    const t = i * dt;
    if (t > currentTime - 1e-6) break;
    const s = model.at(t);
    marks.push({ index: i, t, x1: s.x1, x2: s.x2, collided: s.collided });
  }
  return { dt, marks };
}

/**
 * Before- and after-collision momentum bar layout on ONE shared linear scale,
 * so conservation of total system momentum (p hệ trước === p hệ sau) is visually exact.
 */
export function computeMomentumComparison(model, state, stageWidth) {
  const { mass1, mass2, velocity1, velocity2 } = model.parameters;
  const p1Before = mass1 * velocity1;
  const p2Before = mass2 * velocity2;
  const totalBefore = p1Before + p2Before;
  const p1After = mass1 * model.velocity1After;
  const p2After = mass2 * model.velocity2After;
  const totalAfter = p1After + p2After;

  const maxAbs = Math.max(
    1e-6,
    Math.abs(p1Before), Math.abs(p2Before), Math.abs(totalBefore),
    Math.abs(p1After), Math.abs(p2After), Math.abs(totalAfter)
  );
  const compact = stageWidth < 500;
  const padX = compact ? 10 : 16;
  const gap = compact ? 8 : 14;
  const cardWidth = Math.max(120, (stageWidth - padX * 2 - gap) / 2);
  const top = compact ? 48 : 48;
  const cardHeight = compact ? 98 : 106;
  // Reserve space inside each card for the short row label (left) and signed bar zone (right).
  const labelW = compact ? 28 : 40;
  const valuePad = compact ? 10 : 14;
  const barAreaW = Math.max(48, cardWidth - labelW - valuePad * 2);
  const maxHalfBar = barAreaW * 0.44;
  const pxPerUnit = maxHalfBar / maxAbs;

  const buildPanel = (x, title, active, rows) => {
    const zeroX = x + labelW + valuePad + barAreaW / 2;
    return {
      x, y: top, width: cardWidth, height: cardHeight,
      title, active, zeroX,
      rows: rows.map((row, idx) => {
        const y = top + (compact ? 36 : 40) + idx * (compact ? 22 : 24);
        const signedPx = row.value * pxPerUnit;
        return { ...row, y, zeroX, signedPx, endX: zeroX + signedPx };
      })
    };
  };

  return {
    compact,
    maxAbs,
    pxPerUnit,
    before: buildPanel(padX, compact ? 'TRƯỚC' : 'TRƯỚC VA CHẠM', !state.collided, [
      { key: 'p1', label: 'p₁', value: p1Before, cls: 'p1' },
      { key: 'p2', label: 'p₂', value: p2Before, cls: 'p2' },
      { key: 'pt', label: 'Σp', value: totalBefore, cls: 'total' }
    ]),
    after: buildPanel(padX + cardWidth + gap, compact ? 'SAU' : 'SAU VA CHẠM', Boolean(state.collided), [
      { key: 'p1', label: 'p′₁', value: p1After, cls: 'p1' },
      { key: 'p2', label: 'p′₂', value: p2After, cls: 'p2' },
      { key: 'pt', label: 'Σp′', value: totalAfter, cls: 'total' }
    ])
  };
}
