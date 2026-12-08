import { STEPS, stepsFrom } from './music.mjs';

function line(ctx, x1, y1, x2, y2, color) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawGrid(ctx, width, height) {
  for (let index = 0; index <= STEPS; index++) {
    const x = (index * width) / STEPS;
    const color = index % 8 === 0 ? '#8295c568' : index % 2 === 0 ? '#a1adc43e' : '#a9b5cc34';
    line(ctx, x, 0, x, height, color);
  }
  for (let index = 1; index < 10; index++) {
    const y = (index * height) / 10;
    line(ctx, 0, y, width, y, '#99a8c335');
  }
}

function drawTrace(ctx, path, color, width, height) {
  if (!path.length) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 2;
  ctx.beginPath();
  ctx.moveTo(path[0].x * width, path[0].y * height);
  for (const point of path.slice(1)) ctx.lineTo(point.x * width, point.y * height);
  ctx.stroke();
  const end = path.at(-1);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(end.x * width, end.y * height, 2.8, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

export function createCanvasRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return function render({ strokes, draft, mode, playStep, hand }) {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width || !height) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const pixelsWide = Math.round(width * density);
    const pixelsHigh = Math.round(height * density);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, width, height);
    drawGrid(ctx, width, height);

    const stepWidth = width / STEPS;
    if (playStep >= 0) {
      ctx.fillStyle = '#5d82eb1e';
      ctx.fillRect(playStep * stepWidth, 0, stepWidth, height);
      ctx.fillStyle = '#2449b8';
      ctx.fillRect(playStep * stepWidth, 0, 2, height);
    }
    stepsFrom(strokes).forEach((y, index) => {
      if (y === null) return;
      ctx.fillStyle = index === playStep ? '#193b9f' : '#728cce';
      const row = Math.max(4, Math.min(height - 4, y * height));
      ctx.fillRect((index + 0.14) * stepWidth, row - 2, 0.72 * stepWidth, 4);
    });
    for (const path of strokes) drawTrace(ctx, path, '#3158c5', width, height);
    drawTrace(ctx, draft, mode === 'melody' ? '#193b9f' : '#7b4924', width, height);

    if (hand) {
      ctx.save();
      ctx.strokeStyle = hand.pinched ? '#193b9f' : '#33415e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hand.point.x * width, hand.point.y * height, hand.pinched ? 8 : 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };
}
