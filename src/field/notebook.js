// The notebook of PhysicsLab Field: readings a student chose to keep, on this device only. It never touches the other stores of PhysicsLab.
import { SPECIES } from './state.js';

export const FIELD_KEY = 'physicslab.field.v1';
export const NOTE_LIMIT = 60;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x), finite = x => typeof x === 'number' && Number.isFinite(x), maybe = x => x === null || finite(x);
const point = p => Array.isArray(p) && p.length === 3 && p.every(finite);
const PARAMS = {
  electric: p => Array.isArray(p.charges) && p.charges.length > 0 && p.charges.length <= 6 && p.charges.every(c => record(c) && finite(c.q) && point(c.p)) && point(p.probe) && Math.abs(p.testSign) === 1,
  magnetic: p => ['wire', 'loop', 'solenoid', 'magnet'].includes(p.type) && ['I', 'N', 'R', 'L', 'Br'].every(k => maybe(p[k])) && point(p.probe),
  particle: p => Object.hasOwn(SPECIES, p.species) && ['q', 'm', 'speed', 'B', 'E'].every(k => finite(p[k])) && maybe(p.angle) && typeof p.real === 'boolean' && point(p.r0) && Array.isArray(p.directions) && p.directions.length <= 6 && p.directions.every(finite)
};
const RESULTS = { electric: ['E', 'V', 'F', 'distance'], magnetic: ['B', 'distance'], particle: ['radius', 'period', 'pitch', 'speed', 'K', 'time'] };
const validRun = run => record(run) && Object.hasOwn(PARAMS, run.chamber) && typeof run.preset === 'string' && run.preset.length < 40 && finite(run.at) && record(run.params) && PARAMS[run.chamber](run.params) && record(run.results) && RESULTS[run.chamber].every(k => maybe(run.results[k]));
const validNote = n => validRun(n) && typeof n.id === 'string' && /^[\w-]{1,40}$/.test(n.id) && typeof n.note === 'string' && n.note.length <= 300 && (n.a === undefined || validRun(n.a) && n.a.chamber === n.chamber);

/** Throws when the data is not a notebook this version can read. */
export function validateNotebook(data) {
  if (!record(data) || data.version !== 1 || !Array.isArray(data.notes) || data.notes.length > NOTE_LIMIT || !data.notes.every(validNote)) throw new Error('Sổ thí nghiệm Field trong dữ liệu không hợp lệ.');
  return data;
}

export function createNotebook(storage) {
  let memory = { version: 1, notes: [] }, damaged = false, saved = true;
  function load() {                                    // read again before every change: another tab may have written meanwhile
    if (damaged) return memory;
    let text = null; try { text = storage.getItem(FIELD_KEY); } catch { saved = false; return memory; }
    if (text === null) return saved ? memory = { version: 1, notes: [] } : memory;
    try { memory = validateNotebook(JSON.parse(text)); } catch { damaged = true; }          // the stored text stays as it is, for rescue
    return memory;
  }
  function store(notes) {
    memory = { version: 1, notes };
    if (damaged) { saved = false; return; }
    try { storage.setItem(FIELD_KEY, JSON.stringify(memory)); saved = true; } catch { saved = false; }
  }
  load();
  return {
    get: () => structuredClone(load()), list: () => load().notes, isDamaged: () => damaged,
    /** false while notes live in this page only: storage full, blocked, or holding data of another version. */
    isSaved: () => saved && !damaged,
    add(run, a) {
      const { notes } = load(); if (notes.length >= NOTE_LIMIT) return null;
      const note = structuredClone({ ...run, ...(a ? { a } : {}), id: `n${run.at.toString(36)}-${Math.random().toString(36).slice(2, 6)}`, note: '' }); store([...notes, note]); return note;
    },
    write(id, text) { store(load().notes.map(n => n.id === id ? { ...n, note: text.slice(0, 300) } : n)); },
    remove(id) { const { notes } = load(), index = notes.findIndex(n => n.id === id), gone = notes[index]; if (gone) store(notes.filter(n => n !== gone)); return gone && { note: gone, index }; },
    restore({ note, index }) { const notes = [...load().notes]; notes.splice(index, 0, note); store(notes.slice(0, NOTE_LIMIT)); }
  };
}
