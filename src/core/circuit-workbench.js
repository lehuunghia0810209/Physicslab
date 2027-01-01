/**
 * PhysicsLab Circuit Workbench: resistive DC circuit solver (modified nodal analysis).
 * The render layer has no role in determining voltages, currents or powers.
 * Wires and closed switches are ideal; meters are explicitly modelled as finite resistors.
 * Voltmeters: 10 MΩ input; ammeters: 0.02 Ω internal resistance. The multimeter is one or the other, or an ohmmeter.
 * Every part is linear: ideal or resistive sources, resistors, perfect contacts. No lamps with a curve, no AC.
 * This is an ideal classroom DC model, NOT an electrical safety simulator.
 */
export const BENCH_PARTS = Object.freeze({
  battery: { label: 'Nguồn điện', defaultValue: 9, min: 1, max: 24, unit: 'V' },
  bulb: { label: 'Bóng đèn', defaultValue: 12, min: 2, max: 200, unit: 'Ω' },
  resistor: { label: 'Điện trở', defaultValue: 20, min: 1, max: 1000, unit: 'Ω' },
  switch: { label: 'Công tắc', defaultValue: 0, unit: '' },
  ammeter: { label: 'Ampe kế', defaultValue: .02, unit: 'Ω' },
  voltmeter: { label: 'Vôn kế', defaultValue: 1e7, unit: 'Ω' },
  cell: { label: 'Pin có điện trở trong', short: 'Pin (E, r)', defaultValue: 4.5, min: 1, max: 24, unit: 'V' },
  supply: { label: 'Nguồn điều chỉnh', short: 'Nguồn', defaultValue: 6, min: .5, max: 24, unit: 'V' },
  // value: resistance between terminal 1 and the slider; the whole winding is RHEOSTAT_TOTAL.
  rheostat: { label: 'Biến trở con chạy', short: 'Biến trở', defaultValue: 50, min: 0, max: 100, unit: 'Ω', ports: 3 },
  changeover: { label: 'Công tắc hai ngả', defaultValue: 0, unit: '', ports: 3 },
  button: { label: 'Nút nhấn', defaultValue: 0, unit: '' },
  multimeter: { label: 'Đồng hồ đa năng', defaultValue: 0, unit: '' }
});
export const RHEOSTAT_TOTAL = 100;
export const INNER_RANGE = Object.freeze({ min: .1, max: 20, defaultValue: 1 });
export const METER_MODES = Object.freeze({ V: 'Đo hiệu điện thế', A: 'Đo cường độ dòng điện', R: 'Đo điện trở' });
export const isSource = type => type === 'battery' || type === 'cell' || type === 'supply';
/** Terminals of a part; the third one is the slider of the rheostat or the second way of the changeover switch. */
export const partPorts = type => BENCH_PARTS[type]?.ports === 3 ? ['a', 'b', 'c'] : ['a', 'b'];
const AMMETER = .02, VOLTMETER = 1e7, CONTACT = .01;
/** Resistors a part puts between its terminals. */
function resistorsOf(part) {
  const at = side => terminal(part.id, side), one = value => [{ part, from: at('a'), to: at('b'), value }];
  switch (part.type) {
    case 'bulb': case 'resistor': case 'ammeter': case 'voltmeter': return one(part.value);
    case 'multimeter': return one(part.mode === 'A' ? AMMETER : VOLTMETER);
    case 'rheostat': return [{ part, from: at('a'), to: at('c'), value: Math.max(CONTACT, part.value) }, { part, from: at('c'), to: at('b'), value: Math.max(CONTACT, RHEOSTAT_TOTAL - part.value) }];
    default: return [];
  }
}
/** Terminals a closed contact joins without resistance. */
function contactOf(part) {
  if (part.type === 'changeover') return [terminal(part.id, 'a'), terminal(part.id, part.closed ? 'c' : 'b')];
  return (part.type === 'switch' || part.type === 'button') && part.closed ? [terminal(part.id, 'a'), terminal(part.id, 'b')] : null;
}
const wire = (id, a, b) => ({ id, a, b });
const component = (id, type, x, y, rotation = 0, extras = {}) => ({ id, type, x, y, rotation, value: BENCH_PARTS[type].defaultValue, closed: type === 'switch', ...(type === 'cell' && { inner: INNER_RANGE.defaultValue }), ...(type === 'multimeter' && { mode: 'V' }), ...extras });
const terminal = (id, side) => `${id}:${side}`;

/** Ready-made circuits with a purpose; the goals and steps shown to students are in data/circuit-tasks.js. */
const at = (x, y, rotation = 0) => [x, y, rotation];
const build = (parts, links) => ({ components: parts.map(([id, type, [x, y, rotation], extras]) => component(id, type, x, y, rotation, extras)), wires: links.map(([a, b], i) => wire(`w${i + 1}`, a, b)) });
const PRESETS = {
  ohm: build([['nguon', 'supply', at(200, 290, 90)], ['k', 'switch', at(360, 130)], ['ampe', 'ammeter', at(560, 130)], ['r', 'resistor', at(720, 290, 90), { value: 20 }], ['von', 'voltmeter', at(900, 290, 90)]],
    [['nguon:a', 'k:a'], ['k:b', 'ampe:a'], ['ampe:b', 'r:a'], ['r:b', 'nguon:b'], ['r:a', 'von:a'], ['r:b', 'von:b']]),
  'two-series': build([['pin', 'battery', at(210, 300, 90)], ['k', 'switch', at(350, 130)], ['r1', 'resistor', at(600, 130), { value: 10 }], ['r2', 'resistor', at(800, 300, 90), { value: 20 }]],
    [['pin:a', 'k:a'], ['k:b', 'r1:a'], ['r1:b', 'r2:a'], ['r2:b', 'pin:b']]),
  mixed: build([['pin', 'battery', at(210, 300, 90), { value: 12 }], ['k', 'switch', at(350, 120)], ['r1', 'resistor', at(530, 120), { value: 4 }], ['r2', 'resistor', at(660, 300, 90), { value: 12 }], ['r3', 'resistor', at(850, 300, 90), { value: 24 }]],
    [['pin:a', 'k:a'], ['k:b', 'r1:a'], ['r1:b', 'r2:a'], ['r1:b', 'r3:a'], ['r2:b', 'pin:b'], ['r3:b', 'pin:b']]),
  'measure-u': build([['pin', 'battery', at(210, 300, 90)], ['k', 'switch', at(350, 120)], ['den1', 'bulb', at(540, 120), { value: 12 }], ['den2', 'bulb', at(800, 300, 90), { value: 24 }], ['dongho', 'multimeter', at(540, 310)]],
    [['pin:a', 'k:a'], ['k:b', 'den1:a'], ['den1:b', 'den2:a'], ['den2:b', 'pin:b'], ['dongho:a', 'den1:a'], ['dongho:b', 'den1:b']]),
  'measure-i': build([['pin', 'battery', at(210, 300, 90)], ['k', 'switch', at(350, 120)], ['dongho', 'multimeter', at(530, 120), { mode: 'A' }], ['den1', 'bulb', at(690, 300, 90), { value: 12 }], ['den2', 'bulb', at(905, 300, 90), { value: 24 }]],
    [['pin:a', 'k:a'], ['k:b', 'dongho:a'], ['dongho:b', 'den1:a'], ['dongho:b', 'den2:a'], ['den1:b', 'pin:b'], ['den2:b', 'pin:b']]),
  power: build([['nguon', 'supply', at(200, 300, 90)], ['k', 'switch', at(340, 130)], ['ampe', 'ammeter', at(570, 130)], ['den', 'bulb', at(790, 300, 90), { value: 12 }]],
    [['nguon:a', 'k:a'], ['k:b', 'ampe:a'], ['ampe:b', 'den:a'], ['den:b', 'nguon:b']]),
  'inner-resistance': build([['von', 'voltmeter', at(130, 300, 90)], ['pin', 'cell', at(385, 300, 90)], ['k', 'switch', at(520, 120), { closed: false }], ['ampe', 'ammeter', at(690, 120)], ['bt', 'rheostat', at(810, 300, 90), { value: 10 }]],
    [['pin:a', 'von:a'], ['pin:b', 'von:b'], ['pin:a', 'k:a'], ['k:b', 'ampe:a'], ['ampe:b', 'bt:a'], ['bt:c', 'pin:b']]),
  divider: build([['pin', 'battery', at(210, 300, 90), { value: 12 }], ['bt', 'rheostat', at(520, 120)], ['k', 'switch', at(830, 300, 90)], ['von', 'voltmeter', at(520, 300, 90)]],
    [['pin:a', 'bt:a'], ['bt:b', 'k:a'], ['k:b', 'pin:b'], ['bt:c', 'von:a'], ['von:b', 'pin:b']]),
  stairs: build([['pin', 'battery', at(210, 330, 90)], ['k1', 'changeover', at(380, 150)], ['k2', 'changeover', at(660, 150)], ['den', 'bulb', at(850, 330, 90)]],
    [['pin:a', 'k1:a'], ['k1:b', 'k2:b'], ['k1:c', 'k2:c'], ['k2:a', 'den:a'], ['den:b', 'pin:b']])
};

export function makeBenchPreset(name = 'series') {
  if (name === 'empty') return { components: [], wires: [] };
  if (name === 'parallel') return {
    components: [component('pin', 'battery', 205, 300, 90), component('k', 'switch', 405, 150), component('den1', 'bulb', 550, 310, 90), component('den2', 'bulb', 795, 310, 90)],
    wires: [wire('w1', 'pin:a', 'k:a'), wire('w2', 'k:b', 'den1:a'), wire('w3', 'k:b', 'den2:a'), wire('w4', 'den1:b', 'pin:b'), wire('w5', 'den2:b', 'pin:b')]
  };
  if (Object.hasOwn(PRESETS, name)) return structuredClone(PRESETS[name]);
  return {
    components: [component('pin', 'battery', 210, 325, 90), component('k', 'switch', 460, 155), component('den', 'bulb', 765, 325, 90)],
    wires: [wire('w1', 'pin:a', 'k:a'), wire('w2', 'k:b', 'den:a'), wire('w3', 'den:b', 'pin:b')]
  };
}
export const benchPort = terminal;

/** Return a validated, safe, disconnected copy; never trust stored localStorage data. */
export function sanitizeBench(input) {
  const raw = input && typeof input === 'object' ? input : makeBenchPreset();
  const components = [];
  const ids = new Set();
  for (const part of Array.isArray(raw.components) ? raw.components.slice(0, 32) : []) {
    if (!part || typeof part !== 'object' || !Object.hasOwn(BENCH_PARTS, part.type)
      || typeof part.id !== 'string' || !/^[a-zA-Z0-9_-]{1,30}$/.test(part.id) || ids.has(part.id)) continue;
    const meta = BENCH_PARTS[part.type];
    const rawValue = Number(part.value);
    const value = Number.isFinite(rawValue) && meta.min != null ? Math.min(meta.max, Math.max(meta.min, rawValue)) : meta.defaultValue;
    ids.add(part.id);
    components.push({ id: part.id, type: part.type,
      x: Math.round(Math.min(930, Math.max(65, Number.isFinite(part.x) ? part.x : 480))),
      y: Math.round(Math.min(490, Math.max(70, Number.isFinite(part.y) ? part.y : 290))),
      rotation: part.rotation === 90 ? 90 : 0, value,
      closed: part.type === 'switch' || part.type === 'changeover' || part.type === 'button' ? part.closed === true : false,
      ...(part.type === 'cell' && { inner: Number.isFinite(part.inner) ? Math.min(INNER_RANGE.max, Math.max(INNER_RANGE.min, part.inner)) : INNER_RANGE.defaultValue }),
      ...(part.type === 'multimeter' && { mode: Object.hasOwn(METER_MODES, part.mode) ? part.mode : 'V' }) });
  }
  const wires = [];
  const wireIds = new Set();
  const pairs = new Set();
  for (const item of Array.isArray(raw.wires) ? raw.wires.slice(0, 96) : []) {
    if (!item || typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]{1,30}$/.test(item.id) || wireIds.has(item.id)) continue;
    const parsePort = s => {
      const [, id, side] = (typeof s === 'string' && /^([a-zA-Z0-9_-]{1,30}):([abc])$/.exec(s)) || [], owner = components.find(part => part.id === id);
      return Boolean(owner) && partPorts(owner.type).includes(side);
    };
    if (!parsePort(item.a) || !parsePort(item.b) || item.a === item.b) continue;
    const pair = [item.a, item.b].sort().join('|');
    if (pairs.has(pair)) continue;
    pairs.add(pair); wireIds.add(item.id);
    wires.push({ id: item.id, a: item.a, b: item.b });
  }
  return { components, wires };
}

function linearSolve(matrix, rhs) {
  const n = rhs.length, a = matrix.map((row, i) => [...row, rhs[i]]);
  for (let j = 0; j < n; j++) {
    let pivot = j;
    for (let i = j + 1; i < n; i++) if (Math.abs(a[i][j]) > Math.abs(a[pivot][j])) pivot = i;
    if (Math.abs(a[pivot][j]) < 1e-12 || !Number.isFinite(a[pivot][j])) return null;
    [a[j], a[pivot]] = [a[pivot], a[j]];
    const div = a[j][j];
    for (let k = j; k <= n; k++) a[j][k] /= div;
    for (let i = 0; i < n; i++) {
      if (i === j) continue;
      const factor = a[i][j];
      if (factor === 0) continue;
      for (let k = j; k <= n; k++) a[i][k] -= factor * a[j][k];
    }
  }
  return a.map(row => row[n]);
}

export function solveBench(input) {
  const bench = sanitizeBench(input), solved = solveNetwork(bench);
  solved.ohms = Object.fromEntries(bench.components.filter(p => p.type === 'multimeter' && p.mode === 'R').map(p => [p.id, measureOhms(bench, solved, p)]));
  solved.warnings = findFaults(solved);
  return solved;
}

function solveNetwork(bench) {
  const { components, wires } = bench;
  const resistors = components.flatMap(resistorsOf);
  const parents = new Map();
  const portNames = [];
  for (const part of components) for (const side of partPorts(part.type)) {
    const name = terminal(part.id, side); portNames.push(name); parents.set(name, name);
  }
  const find = p => {
    let root = p;
    while (parents.get(root) !== root) root = parents.get(root);
    while (p !== root) { const next = parents.get(p); parents.set(p, root); p = next; }
    return root;
  };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parents.set(rb, ra); };
  for (const { a, b } of wires) union(a, b);
  const contacts = components.map(part => ({ part, ends: contactOf(part) })).filter(item => item.ends);
  for (const { ends } of contacts) union(...ends);
  for (const item of resistors) { item.a = find(item.from); item.b = find(item.to); }

  const endpoints = new Map(components.map(part => [part.id, [find(terminal(part.id, 'a')), find(terminal(part.id, 'b'))]]));
  const currents = Object.fromEntries(components.map(part => [part.id, 0]));
  const voltages = Object.fromEntries(components.map(part => [part.id, 0]));
  const powers = Object.fromEntries(components.map(part => [part.id, 0]));
  const wireCurrents = Object.fromEntries(wires.map(w => [w.id, 0]));
  const sources = components.filter(p => isSource(p.type)), inner = p => p.type === 'cell' ? p.inner : 0;
  if (sources.some(p => !inner(p) && endpoints.get(p.id)[0] === endpoints.get(p.id)[1])) {
    return { status: 'short', message: 'Ngắn mạch! Hai cực của nguồn đang nối trực tiếp. Hãy tháo dây nối tắt.', bench, currents, voltages, powers, wireCurrents, totalCurrent: 0, totalPower: 0 };
  }

  // Use a second graph to identify mutually connected electrical islands.
  const allNodes = [...new Set(portNames.map(find))];
  const nodesParent = new Map(allNodes.map(node => [node, node]));
  const nfind = node => { while (nodesParent.get(node) !== node) node = nodesParent.get(node); return node; };
  const nunion = (a, b) => { const na = nfind(a), nb = nfind(b); if (na !== nb) nodesParent.set(nb, na); };
  for (const [a, b] of [...sources.map(p => endpoints.get(p.id)), ...resistors.map(item => [item.a, item.b])]) if (a !== b) nunion(a, b);
  const islands = new Map();
  for (const node of allNodes) {
    const key = nfind(node);
    if (!islands.has(key)) islands.set(key, new Set());
    islands.get(key).add(node);
  }
  let invalid = false;
  for (const island of islands.values()) {
    const cells = sources.filter(p => island.has(endpoints.get(p.id)[0]));
    if (cells.length === 0) continue;
    // Identical ideal cells on the same node pair with the same polarity form one parallel bank (E_b = E);
    // they share its current equally. Different EMFs or opposed poles in parallel stay unsolvable.
    const banks = [];
    for (const cell of cells) {
      const [a, b] = endpoints.get(cell.id);
      const bank = !inner(cell) && banks.find(item => !inner(item.cells[0]) && item.a === a && item.b === b && Math.abs(item.cells[0].value - cell.value) < 1e-9);
      if (bank) bank.cells.push(cell); else banks.push({ a, b, cells: [cell] });
    }
    const batteries = banks.map(bank => bank.cells[0]);
    const base = endpoints.get(batteries[0].id)[1];
    const unknownNodes = [...island].filter(n => n !== base);
    const m = unknownNodes.length + batteries.length;
    const matrix = Array.from({ length: m }, () => Array(m).fill(0));
    const rhs = Array(m).fill(0);
    const nodeIndex = new Map(unknownNodes.map((node, i) => [node, i]));
    const idx = node => nodeIndex.get(node);
    for (const { a, b, value } of resistors) {
      if (!island.has(a) || a === b) continue;
      const g = 1 / value;
      const ia = idx(a), ib = idx(b);
      if (ia !== undefined) matrix[ia][ia] += g;
      if (ib !== undefined) matrix[ib][ib] += g;
      if (ia !== undefined && ib !== undefined) { matrix[ia][ib] -= g; matrix[ib][ia] -= g; }
    }
    batteries.forEach((part, i) => {
      const [a, b] = endpoints.get(part.id); const ia = idx(a), ib = idx(b);
      const c = unknownNodes.length + i;
      if (ia !== undefined) { matrix[ia][c]++; matrix[c][ia]++; }
      if (ib !== undefined) { matrix[ib][c]--; matrix[c][ib]--; }
      matrix[c][c] -= inner(part); // terminal voltage = E − I·r
      rhs[c] = part.value;
    });
    const solution = linearSolve(matrix, rhs);
    if (!solution) { invalid = true; continue; }
    const potential = node => node === base ? 0 : solution[idx(node)] || 0;
    for (const part of components) {
      const [a, b] = endpoints.get(part.id);
      if (!island.has(a)) continue;
      voltages[part.id] = potential(a) - potential(b);
    }
    for (const item of resistors) {
      if (!island.has(item.a)) continue;
      const { part } = item;
      item.current = (potential(item.a) - potential(item.b)) / item.value;
      if (Math.abs(item.current) > Math.abs(currents[part.id])) currents[part.id] = item.current; // the busier half of a rheostat
      powers[part.id] += item.current * item.current * item.value;
    }
    banks.forEach((bank, i) => {
      const c = unknownNodes.length + i;
      for (const part of bank.cells) {
        currents[part.id] = solution[c] / bank.cells.length;
        powers[part.id] = voltages[part.id] * currents[part.id]; // negative means delivered power
      }
    });
  }
  if (invalid) {
    return { status: 'conflict', message: 'Các nguồn đang đấu xung đột hoặc có vòng nguồn lí tưởng không xác định. Hãy kiểm tra mạch.', bench, currents, voltages, powers, wireCurrents, totalCurrent: 0, totalPower: 0 };
  }

  // Determine one valid Kirchhoff flow through a spanning forest of ideal wires.
  // Wire loops have no unique individual current in the ideal-wire model.
  const injection = new Map(portNames.map(p => [p, 0]));
  const flows = [...sources.map(p => [terminal(p.id, 'a'), terminal(p.id, 'b'), currents[p.id]]), ...resistors.map(item => [item.from, item.to, item.current || 0])];
  for (const [from, to, amount] of flows) {
    injection.set(from, injection.get(from) + amount);
    injection.set(to, injection.get(to) - amount);
  }
  const adjacency = new Map(portNames.map(p => [p, []]));
  const conductorEdges = [...wires.map(w => ({ ...w, isWire: true })), ...contacts.map(({ part, ends }) => ({ id: part.id, a: ends[0], b: ends[1], isWire: false }))];
  for (const edge of conductorEdges) {
    adjacency.get(edge.a).push({ edge, other: edge.b });
    adjacency.get(edge.b).push({ edge, other: edge.a });
  }
  const seen = new Set();
  function traverse(port, parent = null) {
    seen.add(port);
    let outflow = injection.get(port);
    for (const { edge, other } of adjacency.get(port)) {
      if (other === parent || seen.has(other)) continue;
      const childOutflow = traverse(other, port);
      const amount = edge.a === port ? childOutflow : -childOutflow;
      if (edge.isWire) wireCurrents[edge.id] = amount;
      else currents[edge.id] = amount;
      outflow += childOutflow;
    }
    return outflow;
  }
  for (const name of portNames) if (!seen.has(name)) traverse(name);
  // Cells sharing the same node pair are in parallel (their currents add); separate groups are taken as a
  // series string carrying one common current. Summing every cell would double the current of series cells.
  const groups = new Map();
  for (const part of sources) {
    const key = [...endpoints.get(part.id)].sort().join('|') + (inner(part) && endpoints.get(part.id)[0] === endpoints.get(part.id)[1] ? part.id : '');
    const group = groups.get(key) || { current: 0, emf: Math.abs(voltages[part.id]) };
    group.current += Math.max(0, -currents[part.id]); groups.set(key, group);
  }
  const totalCurrent = groups.size ? Math.max(...[...groups.values()].map(group => group.current)) : 0;
  const sourceVoltage = [...groups.values()].filter(group => group.current > 1e-12).reduce((sum, group) => sum + group.emf, 0);
  const totalPower = sources.reduce((sum, part) => sum + Math.max(0, -powers[part.id]), 0);
  const status = sources.length === 0 ? 'no-source' : totalCurrent < 1e-5 ? 'open' /* only the leak through voltmeters */ : 'running';
  const message = status === 'no-source' ? 'Hãy thêm nguồn điện và nối thành mạch kín.'
    : status === 'open' ? 'Mạch chưa kín. Hãy kiểm tra dây nối hoặc đóng công tắc.'
      : 'Mạch kín — dòng điện đang chạy. Hãy chọn linh kiện để xem số đo.';
  return { status, message, bench, currents, voltages, powers, wireCurrents, totalCurrent, totalPower, sourceVoltage };
}

/** Ohmmeter: its own test source on the circuit with every other source reduced to its internal resistance. */
function measureOhms(bench, solved, meter) {
  if (solved.status === 'short' || solved.status === 'conflict' || Math.abs(solved.voltages[meter.id]) > 1e-3) return { state: 'live' };
  const test = { ...bench, components: bench.components.map(p => p.id === meter.id ? { ...p, type: 'cell', value: 1, inner: 1 } : isSource(p.type) ? { ...p, value: 0 } : p) };
  const probe = solveNetwork(test);
  if (probe.status === 'short' || probe.status === 'conflict') return { state: 'live' };
  const current = Math.abs(probe.currents[meter.id]), value = 1 / current - 1;
  return current < 1e-6 ? { state: 'open' } : { state: 'ok', value: value < 1e-6 ? 0 : value };
}

/** What is wrong with the circuit, why, and what to do. */
function findFaults(solved) {
  const { bench: { components, wires }, currents, voltages, status, ohms } = solved, faults = [];
  const add = (kind, part, reason, fix) => faults.push({ kind, part: part?.id ?? null, reason, fix }), name = part => BENCH_PARTS[part.type].label.toLowerCase();
  const vn = value => value.toLocaleString('vi-VN', { maximumSignificantDigits: 3 }).replace(/\./g, '\u00a0');
  if (status === 'short') add('short', null, 'Có đường nối không qua điện trở nào giữa hai cực của nguồn, dòng điện sẽ rất lớn.', 'Tháo dây nối tắt, hoặc mắc thêm bóng đèn hay điện trở vào đường đó.');
  if (status === 'conflict') add('conflict', null, 'Hai nguồn lí tưởng khác điện áp đang bị ép chung hai điểm nối.', 'Tháo bớt một nguồn, hoặc dùng pin có điện trở trong.');
  if (status === 'open') {
    const open = components.find(p => (p.type === 'switch' || p.type === 'button') && !p.closed), used = new Set(wires.flatMap(w => [w.a, w.b]));
    const loose = components.find(p => ['a', 'b'].some(side => !used.has(terminal(p.id, side))) && p.type !== 'rheostat' && p.type !== 'changeover');
    if (open) add('open', open, `${BENCH_PARTS[open.type].label} đang mở.`, open.type === 'button' ? 'Nhấn giữ nút để đóng mạch.' : 'Chạm công tắc để đóng.');
    else if (loose) add('open', loose, `Còn đầu nối của ${name(loose)} chưa có dây.`, 'Nối đầu đó vào mạch.');
  }
  for (const part of components) {
    const amps = Math.abs(currents[part.id]), ammeter = part.type === 'ammeter' || (part.type === 'multimeter' && part.mode === 'A');
    if (part.type === 'cell' && status !== 'short' && amps > .95 * part.value / part.inner) add('cell-short', part, `Pin bị nối tắt: I = E/r = ${vn(amps)} A, chỉ còn điện trở trong cản dòng.`, 'Tháo dây nối tắt; pin thật sẽ nóng lên rất nhanh.');
    else if (ammeter && amps > 10) add('ammeter', part, `${BENCH_PARTS[part.type].label} chịu ${vn(amps)} A vì điện trở của nó rất nhỏ, gần như một đoạn dây.`, 'Mắc ampe kế nối tiếp với bóng đèn hoặc điện trở, không mắc thẳng vào hai cực nguồn.');
    if (part.type === 'voltmeter' || (part.type === 'multimeter' && part.mode === 'V')) {
      const load = components.find(p => (p.type === 'bulb' || p.type === 'resistor') && Math.abs(currents[p.id]) > 1e-9 && Math.abs(Math.abs(currents[p.id]) - amps) < 1e-12);
      if (load && Math.abs(voltages[part.id]) > .5) add('voltmeter', part, `${BENCH_PARTS[part.type].label} đang nối tiếp với ${name(load)}; điện trở rất lớn của nó làm dòng điện gần bằng 0.`, 'Mắc vôn kế song song với linh kiện cần đo.');
    }
    if (ohms[part.id]?.state === 'live') add('ohm-live', part, 'Đang đo điện trở khi mạch còn điện nên số chỉ không có nghĩa.', 'Ngắt công tắc hoặc tháo nguồn rồi đo lại.');
  }
  return faults;
}
