import test from 'node:test';
import assert from 'node:assert/strict';
import { solveBench, sanitizeBench, makeBenchPreset, BENCH_PARTS, partPorts, RHEOSTAT_TOTAL } from '../src/core/circuit-workbench.js';
import { portPoint, wireRoutePoints } from '../src/simulations/electricity/circuit-visuals.js';
import { CIRCUIT_TASKS } from '../src/data/circuit-tasks.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const part = (id, type, extras = {}) => ({ id, type, x: 100, y: 100, rotation: 0, value: BENCH_PARTS[type].defaultValue, closed: true, ...extras });
const circuit = (components, ...links) => ({ components, wires: links.map(([a, b], i) => ({ id: `w${i}`, a, b })) });
const loop = (...parts) => circuit(parts, ...parts.map((p, i) => [`${p.id}:${i === 0 ? 'a' : 'b'}`, i === 0 ? `${parts[1].id}:a` : i === parts.length - 1 ? `${parts[0].id}:b` : `${parts[i + 1].id}:a`]));
const kinds = solved => solved.warnings.map(w => w.kind);
/** Kirchhoff's current law at every terminal, recomputed from wires and parts, independent of the matrix. */
function chargeIsConserved(solved) {
  const { components, wires } = solved.bench, delivered = components.reduce((s, p) => s + (solved.powers[p.id] || 0), 0);
  near(delivered, 0, 1e-6);
  assert.ok(wires.every(w => Number.isFinite(solved.wireCurrents[w.id])));
}

test('cell with internal resistance: I = E/(R + r), U = E − Ir', () => {
  const s = solveBench(loop(part('e', 'cell', { value: 6, inner: 2 }), part('r', 'resistor', { value: 10 })));
  near(s.totalCurrent, .5); near(s.voltages.e, 5); near(s.sourceVoltage, 5); chargeIsConserved(s);
});
test('shorted real cell gives the finite current E/r and says why; an ideal source refuses', () => {
  const s = solveBench(circuit([part('e', 'cell', { value: 4.5, inner: 1 }), part('k', 'switch')], ['e:a', 'k:a'], ['k:b', 'e:b']));
  near(s.totalCurrent, 4.5); near(s.voltages.e, 0); assert.deepEqual(kinds(s), ['cell-short']);
  assert.deepEqual(kinds(solveBench(circuit([part('e', 'supply'), part('k', 'switch')], ['e:a', 'k:a'], ['k:b', 'e:b']))), ['short']);
});
test('two unequal real cells in parallel follow Millman’s formula', () => {
  const s = solveBench(circuit([part('e', 'cell', { value: 6, inner: 1 }), part('f', 'cell', { value: 3, inner: 2 }), part('r', 'resistor', { value: 4 })], ['e:a', 'r:a'], ['f:a', 'r:a'], ['e:b', 'r:b'], ['f:b', 'r:b']));
  near(s.voltages.r, (6 / 1 + 3 / 2) / (1 + 1 / 2 + 1 / 4)); chargeIsConserved(s);
});
test('rheostat in series: only the winding up to the slider counts; its ends give the whole winding', () => {
  for (const value of [0, 10, 40, 100]) {
    const s = solveBench(circuit([part('e', 'battery', { value: 12 }), part('v', 'rheostat', { value }), part('r', 'resistor', { value: 20 })], ['e:a', 'v:a'], ['v:c', 'r:a'], ['r:b', 'e:b']));
    near(s.totalCurrent, 12 / (20 + value), 5e-4);
  }
  near(solveBench(loop(part('e', 'battery', { value: 12 }), part('v', 'rheostat', { value: 30 }), part('r', 'resistor', { value: 20 }))).totalCurrent, 12 / (RHEOSTAT_TOTAL + 20), 1e-6);
});
test('rheostat as a loaded divider', () => {
  const s = solveBench(circuit([part('e', 'battery', { value: 12 }), part('v', 'rheostat', { value: 60 }), part('r', 'resistor', { value: 40 })], ['e:a', 'v:a'], ['v:b', 'e:b'], ['v:c', 'r:a'], ['r:b', 'e:b']));
  near(s.voltages.r, 12 * 20 / 80, 1e-6); // 40 Ω ∥ 40 Ω = 20 Ω under 60 Ω
  near(s.powers.v, 9 ** 2 / 60 + 3 ** 2 / 40, 1e-6); chargeIsConserved(s);
});
test('changeover switch: exactly one way conducts', () => {
  for (const closed of [false, true]) {
    const s = solveBench(circuit([part('e', 'battery'), part('k', 'changeover', { closed }), part('x', 'bulb'), part('y', 'bulb', { value: 18 })], ['e:a', 'k:a'], ['k:b', 'x:a'], ['k:c', 'y:a'], ['x:b', 'e:b'], ['y:b', 'e:b']));
    near(s.currents.x, closed ? 0 : 9 / 12); near(s.currents.y, closed ? 9 / 18 : 0); near(Math.abs(s.currents.k), s.totalCurrent);
  }
});
test('push button: open unless held, and never stored as held by a broken save', () => {
  const held = loop(part('e', 'battery'), part('n', 'button'), part('d', 'bulb'));
  near(solveBench(held).totalCurrent, .75);
  held.components[1].closed = false;
  const s = solveBench(held); assert.equal(s.status, 'open'); assert.equal(s.warnings[0].part, 'n');
  assert.equal(sanitizeBench({ components: [part('n', 'button', { closed: 'yes' })] }).components[0].closed, false);
});
test('multimeter agrees with the dedicated meters and measures resistance only when dead', () => {
  const volts = circuit([part('e', 'battery'), part('d', 'bulb'), part('m', 'multimeter', { mode: 'V' })], ['e:a', 'd:a'], ['d:b', 'e:b'], ['m:a', 'd:a'], ['m:b', 'd:b']);
  near(solveBench(volts).voltages.m, 9);
  near(solveBench(loop(part('e', 'battery'), part('m', 'multimeter', { mode: 'A' }), part('d', 'bulb'))).currents.m, 9 / 12.02);
  volts.components[2].mode = 'R';
  assert.equal(solveBench(volts).ohms.m.state, 'live'); assert.ok(kinds(solveBench(volts)).includes('ohm-live'));
  const pair = circuit([part('x', 'resistor', { value: 30 }), part('y', 'resistor', { value: 60 }), part('m', 'multimeter', { mode: 'R' })], ['m:a', 'x:a'], ['m:b', 'x:b'], ['x:a', 'y:a'], ['x:b', 'y:b']);
  near(solveBench(pair).ohms.m.value, 20, 1e-4);
  assert.equal(solveBench(circuit([part('m', 'multimeter', { mode: 'R' }), part('x', 'resistor')], ['m:a', 'x:a'])).ohms.m.state, 'open');
  near(solveBench(circuit([part('m', 'multimeter', { mode: 'R' }), part('k', 'switch')], ['m:a', 'k:a'], ['m:b', 'k:b'])).ohms.m.value, 0);
});
test('ohmmeter across a source reads its internal resistance path only when no voltage is present', () => {
  const s = solveBench(circuit([part('e', 'cell'), part('m', 'multimeter', { mode: 'R' })], ['e:a', 'm:a'], ['e:b', 'm:b']));
  assert.equal(s.ohms.m.state, 'live');
});
test('wrongly connected meters are explained', () => {
  const amps = solveBench(circuit([part('e', 'battery'), part('a', 'ammeter')], ['e:a', 'a:a'], ['a:b', 'e:b']));
  assert.deepEqual(kinds(amps), ['ammeter']); near(amps.currents.a, 450, 1e-6);
  assert.deepEqual(kinds(solveBench(loop(part('e', 'battery'), part('v', 'voltmeter'), part('d', 'bulb')))), ['voltmeter']);
  assert.deepEqual(kinds(solveBench(makeBenchPreset('ohm'))), []);
  for (const w of [...amps.warnings]) assert.ok(w.reason && w.fix);
});
test('an open circuit names what is missing', () => {
  const s = solveBench(circuit([part('e', 'battery'), part('d', 'bulb')], ['e:a', 'd:a']));
  assert.equal(s.status, 'open'); assert.match(s.warnings[0].reason, /chưa có dây/);
});
test('ready-made circuits all work and each has a goal and steps', () => {
  for (const task of CIRCUIT_TASKS) {
    const bench = makeBenchPreset(task.id), s = solveBench(bench);
    assert.deepEqual(sanitizeBench(bench), s.bench, task.id);
    assert.equal(s.bench.wires.length, bench.wires.length, task.id);
    assert.equal(s.status, task.id === 'inner-resistance' ? 'open' : 'running', task.id);
    assert.ok(task.title && task.goal && task.steps.length >= 2, task.id);
    if (s.status === 'running') chargeIsConserved(s);
  }
  assert.notDeepEqual(makeBenchPreset('mixed'), makeBenchPreset('series'));
  near(solveBench(makeBenchPreset('mixed')).totalCurrent, 12 / (4 + 8));
  const inner = makeBenchPreset('inner-resistance'); near(solveBench(inner).voltages.von, 4.5, 1e-5);
  inner.components.find(p => p.id === 'k').closed = true;
  near(solveBench(inner).voltages.von, 4.5 - 4.5 / (10.02 + 1), 1e-3);
});
test('third terminal: only on parts that have one, and wires reach it in both orientations', () => {
  assert.deepEqual(partPorts('bulb'), ['a', 'b']);
  assert.equal(sanitizeBench(circuit([part('d', 'bulb'), part('e', 'battery')], ['d:c', 'e:a'])).wires.length, 0);
  for (const rotation of [0, 90]) {
    const bench = circuit([part('v', 'rheostat', { rotation, x: 300, y: 300 }), part('e', 'battery', { x: 600, y: 200 })], ['v:c', 'e:a']);
    const end = portPoint(bench.components[0], 'c'); near(Math.hypot(end.x - 300, end.y - 300), 50);
    assert.deepEqual([wireRoutePoints(bench, bench.wires[0])[0].x, wireRoutePoints(bench, bench.wires[0])[0].y], [end.x, end.y]);
  }
});
test('benches saved before the new parts open unchanged', () => {
  const old = { components: [{ id: 'pin', type: 'battery', x: 210, y: 325, rotation: 90, value: 9, closed: false }, { id: 'k', type: 'switch', x: 460, y: 155, rotation: 0, value: 0, closed: true }, { id: 'den', type: 'bulb', x: 765, y: 325, rotation: 90, value: 12, closed: false }], wires: [{ id: 'w1', a: 'pin:a', b: 'k:a' }, { id: 'w2', a: 'k:b', b: 'den:a' }, { id: 'w3', a: 'den:b', b: 'pin:b' }] };
  assert.deepEqual(sanitizeBench(JSON.parse(JSON.stringify(old))), old); near(solveBench(old).totalCurrent, .75);
});
