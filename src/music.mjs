export const STEPS = 16;
const clamp = (value) => Math.max(0, Math.min(1, value));

// Each scale starts at 0 and lists semitone offsets within one octave.
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  melodic: [0, 2, 3, 5, 7, 9, 11],
  pent: [0, 3, 5, 7, 10],
  majorPent: [0, 2, 4, 7, 9],
  minorBlues: [0, 3, 5, 6, 7, 10],
  majorBlues: [0, 2, 3, 4, 7, 9],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  whole: [0, 2, 4, 6, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};

export function scaleNotes(name, root = name === 'major' ? 0 : 9) {
  const intervals = Object.hasOwn(SCALES, name) ? SCALES[name] : SCALES.pent;
  const tonic = Number.isInteger(root) && root >= 0 && root <= 11 ? root : 9;
  // Start near middle C: A3 through G♯4, then span two octaves.
  const base = 60 + tonic - (tonic >= 9 ? 12 : 0);
  return [
    ...intervals.map((step) => base + step),
    ...intervals.map((step) => base + 12 + step),
    base + 24,
  ];
}

function slotAt(x) {
  return Math.min(STEPS - 1, Math.floor(clamp(x) * STEPS));
}

export function stepsFrom(strokes) {
  const steps = Array(STEPS).fill(null);
  for (const stroke of strokes) {
    for (let index = 0; index < stroke.length; index++) {
      const end = stroke[index];
      const start = stroke[index - 1] ?? end;
      const from = slotAt(start.x);
      const to = slotAt(end.x);
      const direction = Math.sign(to - from);
      // Interpolate at each grid cell center so fast movements do not leave gaps.
      for (let slot = from; slot !== to; slot += direction) {
        const center = (slot + 0.5) / STEPS;
        const progress = clamp((center - start.x) / (end.x - start.x));
        steps[slot] = clamp(start.y + (end.y - start.y) * progress);
      }
      steps[to] = clamp(end.y);
    }
  }
  return steps;
}

function quantizeHeight(height, notes) {
  return notes[Math.round((1 - clamp(height)) * (notes.length - 1))];
}

export function noteAtY(y, scale, root) {
  return quantizeHeight(y, scaleNotes(scale, root));
}

export function pitches(strokes, scale, root) {
  const notes = scaleNotes(scale, root);
  return stepsFrom(strokes).map((height) =>
    height === null ? null : quantizeHeight(height, notes),
  );
}

export function emptySequence() {
  return Array(STEPS).fill(null);
}

export function hasNotes(sequence) {
  return sequence.some((note) => note !== null);
}

// Store only MIDI pitches. The path and intermediate coordinates are discarded.
export function mergeStroke(sequence, path, scale, root) {
  return pitches([path], scale, root).map((note, index) => note ?? sequence[index]);
}
