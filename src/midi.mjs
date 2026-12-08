const TICKS_PER_QUARTER_NOTE = 480;
const TICKS_PER_STEP = TICKS_PER_QUARTER_NOTE / 2;
const NOTE_LENGTH_TICKS = 191;
const NOTE_ON = 0x90;
const NOTE_OFF = 0x80;
const META_EVENT = 0xff;

const ascii = (value) => Array.from(value, (character) => character.charCodeAt(0));
const bytes = (value, length) =>
  Array.from({ length }, (_, index) => (value >>> ((length - index - 1) * 8)) & 0xff);

function variableLength(value) {
  const result = [value & 0x7f];
  while ((value >>>= 7) > 0) result.unshift((value & 0x7f) | 0x80);
  return result;
}

export function midiBytes(notes, bpm) {
  const microsecondsPerBeat = Math.round(60_000_000 / bpm);
  const events = [
    0,
    META_EVENT,
    0x51,
    3,
    ...bytes(microsecondsPerBeat, 3),
    0,
    0xc0,
    0, // Program change: default piano.
  ];
  let currentTick = 0;
  notes.forEach((note, index) => {
    if (note === null) return;
    const start = index * TICKS_PER_STEP;
    events.push(...variableLength(start - currentTick), NOTE_ON, note, 86);
    events.push(...variableLength(NOTE_LENGTH_TICKS), NOTE_OFF, note, 0);
    currentTick = start + NOTE_LENGTH_TICKS;
  });
  events.push(...variableLength(notes.length * TICKS_PER_STEP - currentTick), META_EVENT, 0x2f, 0);

  return Uint8Array.from([
    ...ascii('MThd'),
    ...bytes(6, 4),
    ...bytes(0, 2),
    ...bytes(1, 2),
    ...bytes(TICKS_PER_QUARTER_NOTE, 2),
    ...ascii('MTrk'),
    ...bytes(events.length, 4),
    ...events,
  ]);
}
