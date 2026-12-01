// Independent oracles for the circuit workbench: every expected value is computed here from
// Ohm's law and series/parallel rules, never read from the solver under test.
import test from 'node:test';
import assert from 'node:assert/strict';
import { solveBench } from '../src/core/circuit-workbench.js';

let x = 100;
const part = (id, type, value, extras = {}) => ({ id, type, x: (x += 60), y: 200, rotation: 0, value, ...extras });
const w = (a, b) => ({ id: `w-${a}-${b}`.replace(/:/g, ''), a, b });
const near = (actual, expected, eps = 1e-9, what = '') => assert.ok(Math.abs(actual - expected) <= eps * Math.max(1, Math.abs(expected)), `${what} ${actual} ≠ ${expected}`);
// Battery terminal a is the positive pole; a resistive part's current is positive from a to b.

function kirchhoffChecks(result) {
  // KCL at every node and energy balance: delivered = dissipated.
  const { bench, currents } = result;
  const parent = new Map(), find = p => parent.get(p) === p ? p : find(parent.get(p));
  for (const c of bench.components) for (const s of ['a', 'b']) parent.set(`${c.id}:${s}`, `${c.id}:${s}`);
  const join = (a, b) => parent.set(find(b), find(a));
  for (const wire of bench.wires) join(wire.a, wire.b);
  for (const c of bench.components) if (c.type === 'switch' && c.closed) join(`${c.id}:a`, `${c.id}:b`);
  const net = new Map();
  for (const c of bench.components) {
    if (c.type === 'switch') continue;
    const a = find(`${c.id}:a`), b = find(`${c.id}:b`), i = currents[c.id];
    net.set(a, (net.get(a) || 0) - i); net.set(b, (net.get(b) || 0) + i);
  }
  for (const [node, sum] of net) near(sum, 0, 1e-9, `KCL at ${node}`);
  const delivered = bench.components.filter(c => c.type === 'battery').reduce((s, c) => s - result.voltages[c.id] * currents[c.id], 0);
  const dissipated = bench.components.filter(c => c.type !== 'battery' && c.type !== 'switch').reduce((s, c) => s + currents[c.id] ** 2 * c.value, 0);
  near(delivered, dissipated, 1e-9, 'power balance');
}

test('Series resistors: I = E/(R1+R2), V1 = IR1, V2 = IR2', () => {
  const r = solveBench({ components: [part('E', 'battery', 9), part('R1', 'resistor', 20), part('R2', 'resistor', 40)], wires: [w('E:a', 'R1:a'), w('R1:b', 'R2:a'), w('R2:b', 'E:b')] });
  assert.equal(r.status, 'running');
  const I = 9 / 60;
  near(r.totalCurrent, I); near(r.currents.R1, I); near(r.currents.R2, I);
  near(r.voltages.R1, I * 20); near(r.voltages.R2, I * 40); near(r.sourceVoltage, 9);
  kirchhoffChecks(r);
});

test('Parallel resistors: I = E/R1 + E/R2 and each branch sees the full EMF', () => {
  const r = solveBench({ components: [part('E', 'battery', 9), part('R1', 'resistor', 20), part('R2', 'resistor', 60)], wires: [w('E:a', 'R1:a'), w('E:a', 'R2:a'), w('R1:b', 'E:b'), w('R2:b', 'E:b')] });
  near(r.currents.R1, 9 / 20); near(r.currents.R2, 9 / 60); near(r.totalCurrent, 9 / 20 + 9 / 60);
  near(r.voltages.R1, 9); near(r.voltages.R2, 9);
  kirchhoffChecks(r);
});

test('Mixed circuit: R1 in series with (R2 ∥ R3)', () => {
  const r = solveBench({ components: [part('E', 'battery', 12), part('R1', 'resistor', 10), part('R2', 'resistor', 20), part('R3', 'resistor', 30)], wires: [w('E:a', 'R1:a'), w('R1:b', 'R2:a'), w('R1:b', 'R3:a'), w('R2:b', 'E:b'), w('R3:b', 'E:b')] });
  const rp = 20 * 30 / 50, I = 12 / (10 + rp), vp = I * rp;
  near(r.totalCurrent, I); near(r.voltages.R1, I * 10); near(r.currents.R2, vp / 20); near(r.currents.R3, vp / 30);
  kirchhoffChecks(r);
});

test('Cells in series add their EMFs; identical cells in parallel keep E and share the current', () => {
  const series = solveBench({ components: [part('E1', 'battery', 9), part('E2', 'battery', 6), part('L', 'bulb', 12)], wires: [w('E1:a', 'E2:b'), w('E2:a', 'L:a'), w('L:b', 'E1:b')] });
  near(series.totalCurrent, 15 / 12); near(series.sourceVoltage, 15); near(series.voltages.L, 15);
  kirchhoffChecks(series);
  const parallel = solveBench({ components: [part('E1', 'battery', 9), part('E2', 'battery', 9), part('L', 'bulb', 12)], wires: [w('E1:a', 'E2:a'), w('E1:b', 'E2:b'), w('E1:a', 'L:a'), w('L:b', 'E1:b')] });
  assert.equal(parallel.status, 'running');
  near(parallel.voltages.L, 9); near(parallel.currents.L, 9 / 12); near(parallel.totalCurrent, 9 / 12); near(parallel.sourceVoltage, 9);
  near(parallel.currents.E1, parallel.currents.E2, 1e-12, 'identical cells share equally');
  kirchhoffChecks(parallel);
});

test('Incompatible ideal sources in parallel are refused instead of inventing a current', () => {
  const different = solveBench({ components: [part('E1', 'battery', 9), part('E2', 'battery', 6), part('L', 'bulb', 12)], wires: [w('E1:a', 'E2:a'), w('E1:b', 'E2:b'), w('E1:a', 'L:a'), w('L:b', 'E1:b')] });
  assert.equal(different.status, 'conflict'); assert.equal(different.totalCurrent, 0);
  const opposed = solveBench({ components: [part('E1', 'battery', 9), part('E2', 'battery', 9), part('L', 'bulb', 12)], wires: [w('E1:a', 'E2:b'), w('E1:b', 'E2:a'), w('E1:a', 'L:a'), w('L:b', 'E1:b')] });
  assert.equal(opposed.status, 'conflict');
});

test('Open circuit, switch and short circuit', () => {
  const build = closed => ({ components: [part('E', 'battery', 9), part('K', 'switch', 0, { closed }), part('L', 'bulb', 12)], wires: [w('E:a', 'K:a'), w('K:b', 'L:a'), w('L:b', 'E:b')] });
  const open = solveBench(build(false));
  assert.equal(open.status, 'open'); assert.equal(open.totalCurrent, 0); assert.equal(open.currents.L, 0);
  const closed = solveBench(build(true));
  near(closed.totalCurrent, 9 / 12); near(closed.currents.K, 9 / 12, 1e-9, 'switch carries the loop current');
  const broken = solveBench({ components: [part('E', 'battery', 9), part('L', 'bulb', 12)], wires: [w('E:a', 'L:a')] });
  assert.equal(broken.status, 'open');
  const short = solveBench({ components: [part('E', 'battery', 9), part('L', 'bulb', 12)], wires: [w('E:a', 'L:a'), w('L:b', 'E:b'), w('E:a', 'E:b')] });
  assert.equal(short.status, 'short');
});

test('Reversing the source reverses the conventional current, not its size', () => {
  const forward = solveBench({ components: [part('E', 'battery', 9), part('L', 'bulb', 12)], wires: [w('E:a', 'L:a'), w('L:b', 'E:b')] });
  const reversed = solveBench({ components: [part('E', 'battery', 9), part('L', 'bulb', 12)], wires: [w('E:b', 'L:a'), w('L:b', 'E:a')] });
  near(forward.currents.L, 0.75); near(reversed.currents.L, -0.75); near(reversed.totalCurrent, 0.75);
  const wireA = forward.wireCurrents[forward.bench.wires[0].id], wireB = reversed.wireCurrents[reversed.bench.wires[0].id];
  assert.equal(Math.sign(wireA), -Math.sign(wireB), 'wire arrows flip with the source');
});

test('Ammeter in series and voltmeter in parallel read the textbook values within their loading error', () => {
  const r = solveBench({ components: [part('E', 'battery', 9), part('A', 'ammeter'), part('L', 'bulb', 12), part('V', 'voltmeter')], wires: [w('E:a', 'A:a'), w('A:b', 'L:a'), w('L:b', 'E:b'), w('V:a', 'L:a'), w('V:b', 'L:b')] });
  near(r.currents.A, 9 / 12, 2e-3, 'ammeter'); near(r.voltages.V, 9, 2e-3, 'voltmeter');
  assert.ok(Math.abs(r.currents.V) < 1e-5, 'ideal-ish voltmeter draws almost no current');
  kirchhoffChecks(r);
});
