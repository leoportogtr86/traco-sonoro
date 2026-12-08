const MIN_POINT_DISTANCE = 0.004;
const MAX_POINTS_PER_STROKE = 1000;
const MAX_STROKES = 100;

// Owns the drawing and prevents a pointer and a hand from drawing simultaneously.
export function createEditor() {
  let strokes = [];
  let draft = [];
  let contact = null;

  function begin(point, source, id) {
    if (contact) return false;
    contact = { source, id };
    draft = [point];
    return true;
  }

  function extend(point) {
    if (!contact) return false;
    const last = draft.at(-1);
    if (Math.hypot(point.x - last.x, point.y - last.y) <= MIN_POINT_DISTANCE) return false;
    if (draft.length >= MAX_POINTS_PER_STROKE) draft = draft.filter((_, index) => index % 2 === 0);
    draft.push(point);
    return true;
  }

  function finish({ save = false } = {}) {
    if (!contact) return null;
    const path = draft;
    contact = null;
    draft = [];
    if (save) {
      strokes.push(path);
      if (strokes.length > MAX_STROKES) strokes.shift();
    }
    return path;
  }

  return {
    begin,
    extend,
    finish,
    matches: (source, id) => contact?.source === source && contact.id === id,
    get contact() {
      return contact;
    },
    get draft() {
      return draft;
    },
    get strokes() {
      return strokes;
    },
    replaceStrokes: (paths) => {
      strokes = paths;
    },
  };
}
