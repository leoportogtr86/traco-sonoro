const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function gestureName(path) {
  if (path.length < 7) return null;
  const xs = path.map((point) => point.x);
  const ys = path.map((point) => point.y);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  const span = Math.max(width, height);
  if (span < 0.17 || Math.min(width, height) < 0.09) return null;

  let length = 0;
  for (let index = 1; index < path.length; index++) {
    length += distance(path[index], path[index - 1]);
  }
  const closes = distance(path[0], path.at(-1)) < span * 0.3;
  const roundEnough = Math.min(width, height) / span > 0.42;
  if (closes && roundEnough && length > span * 2.1) return 'circle';

  const minVerticalChange = Math.max(0.047, height * 0.18);
  let direction = 0;
  let turns = 0;
  let lastY = path[0].y;
  for (const point of path) {
    const change = point.y - lastY;
    if (Math.abs(change) < minVerticalChange) continue;
    const next = Math.sign(change);
    if (direction && next !== direction) turns++;
    direction = next;
    lastY = point.y;
  }
  return turns >= 2 && width > 0.16 ? 'zigzag' : null;
}
