const MIN_POINT_DISTANCE = 0.004;
const MAX_POINTS_PER_STROKE = 1000;

// Only the active stroke lives here. Finishing it releases all stored points.
export function createEditor() {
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

  function finish() {
    if (!contact) return null;
    const path = draft;
    contact = null;
    draft = [];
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
  };
}
