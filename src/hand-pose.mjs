const CLOSE_RATIO = 0.28;
const OPEN_RATIO = 0.43;
const LOST_AFTER_MS = 190;
const SMOOTHING = 0.28;

export function trackHand(previous, landmarks, timestamp, aspectRatio = 1) {
  if (!landmarks) {
    return timestamp - (previous?.seenAt ?? 0) > LOST_AFTER_MS ? null : previous;
  }
  const target = { x: 1 - landmarks[8].x, y: landmarks[8].y };
  const distance = (a, b) =>
    Math.hypot((landmarks[a].x - landmarks[b].x) * aspectRatio, landmarks[a].y - landmarks[b].y);
  const ratio = distance(4, 8) / Math.max(0.014, distance(0, 9));
  // Two thresholds keep a nearly closed pinch from switching on and off each frame.
  return {
    point: previous
      ? {
          x: previous.point.x * SMOOTHING + target.x * (1 - SMOOTHING),
          y: previous.point.y * SMOOTHING + target.y * (1 - SMOOTHING),
        }
      : target,
    pinched: previous?.pinched ? ratio <= OPEN_RATIO : ratio < CLOSE_RATIO,
    seenAt: timestamp,
  };
}
