import { STEPS } from './music.mjs';

const HEIGHTS = [
  0.78, 0.67, 0.59, 0.45, 0.29, 0.19, 0.31, 0.44, 0.55, 0.64, 0.52, 0.43, 0.34, 0.55, 0.7, 0.77,
];

export function demoStrokes() {
  return [HEIGHTS.map((y, index) => ({ x: (index + 0.5) / STEPS, y }))];
}
