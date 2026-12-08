import test from 'node:test';
import assert from 'node:assert/strict';
import { stepsFrom, pitches, noteAtY, scaleNotes, STEPS, emptySequence, hasNotes, mergeStroke } from '../src/music.mjs';
import { gestureName } from '../src/gestures.mjs';
import { midiBytes } from '../src/midi.mjs';
const diag = [
  { x: 0.025, y: 0.99 },
  { x: 0.97, y: 0.01 },
];
test('preenche as 16 subdivisões e converte subida em notas crescentes', () => {
  const notes = pitches([diag], 'pent');
  assert.equal(notes.length, STEPS);
  assert.ok(notes.every(Number.isInteger));
  assert.equal(notes[0], 57);
  assert.equal(notes.at(-1), 81);
  assert.ok(notes.every((v, i) => !i || v >= notes[i - 1]));
});
test('separa traços e preserva pausas', () => {
  const steps = stepsFrom([[{ x: 0.2, y: 0.3 }], [{ x: 0.7, y: 0.5 }]]);
  assert.equal(steps[3], 0.3);
  assert.equal(steps[11], 0.5);
  assert.equal(steps.filter((n) => n !== null).length, 2);
});
test('reconhece círculo e zigue-zague, não uma linha', () => {
  const circle = Array.from({ length: 41 }, (_, i) => ({
    x: 0.5 + 0.22 * Math.cos((i * Math.PI) / 20),
    y: 0.5 + 0.22 * Math.sin((i * Math.PI) / 20),
  }));
  const zig = Array.from({ length: 17 }, (_, i) => ({
    x: 0.1 + i * 0.05,
    y: 0.18 + 0.57 * Math.abs((i % 8) / 4 - 1),
  }));
  assert.equal(gestureName(circle), 'circle');
  assert.equal(gestureName(zig), 'zigzag');
  assert.equal(gestureName(diag), null);
});
test('MIDI tem cabecalho, trilha, tempo e terminação válidos', () => {
  const a = Buffer.from(midiBytes(pitches([diag], 'major'), 120));
  assert.equal(a.subarray(0, 4).toString(), 'MThd');
  assert.equal(a.subarray(14, 18).toString(), 'MTrk');
  assert.equal(a.readUInt32BE(18), a.length - 22);
  assert.equal(a.readUIntBE(26, 3), 500000);
  assert.deepEqual([...a.subarray(-3)], [255, 47, 0]);
});

test('as 15 escalas têm os intervalos esperados em todas as 12 notas base', () => {
  const expected = {
    major: '024579b',
    minor: '023578a',
    harmonic: '023578b',
    melodic: '023579b',
    pent: '0357a',
    majorPent: '02479',
    minorBlues: '03567a',
    majorBlues: '023479',
    dorian: '023579a',
    phrygian: '013578a',
    lydian: '024679b',
    mixolydian: '024579a',
    locrian: '013568a',
    whole: '02468a',
    chromatic: '0123456789ab',
  };
  for (const [scale, packed] of Object.entries(expected)) {
    for (let root = 0; root < 12; root++) {
      const notes = scaleNotes(scale, root),
        intervals = [...packed].map((n) => parseInt(n, 16));
      assert.equal(notes[0] % 12, root);
      assert.deepEqual(
        notes.map((n) => n - notes[0]),
        [...intervals, ...intervals.map((n) => 12 + n), 24],
      );
      assert.equal(noteAtY(1, scale, root), notes[0]);
      assert.equal(noteAtY(0, scale, root), notes.at(-1));
    }
  }
});
test('Mi blues menor muda a sequência do desenho e a nota registrada no MIDI', () => {
  const trace = [[{ x: 0, y: 1 }]];
  const notes = pitches(trace, 'minorBlues', 4);
  assert.equal(notes[0], 64);
  assert.equal(pitches(trace, 'minorBlues', 2)[0], 62);
  assert.deepEqual([...midiBytes(notes, 96)].slice(32, 36), [0, 144, 64, 86]);
});

test('mantém somente as notas e não altera traços anteriores ao mudar a tonalidade', () => {
  const initial = emptySequence();
  assert.equal(hasNotes(initial), false);
  const path = [{ x: 0, y: 1 }];
  const first = mergeStroke(initial, path, 'minorBlues', 4);
  const next = mergeStroke(first, [{ x: 0.5, y: 1 }], 'minorBlues', 2);
  path[0].y = 0;
  assert.equal(hasNotes(next), true);
  assert.equal(next[0], 64);
  assert.equal(next[8], 62);
  assert.deepEqual(next.filter((note) => note !== null), [64, 62]);
  assert.equal(initial[0], null);
});
