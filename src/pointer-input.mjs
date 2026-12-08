function position(event, canvas) {
  const bounds = canvas.getBoundingClientRect();
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  return {
    x: clamp((event.clientX - bounds.left) / bounds.width, 0.002, 0.998),
    y: clamp((event.clientY - bounds.top) / bounds.height, 0.015, 0.985),
  };
}

export function bindPointerInput(canvas, { onStart, onMove, onEnd, isActive }) {
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    if (onStart(position(event, canvas), event.pointerId)) {
      canvas.setPointerCapture(event.pointerId);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (isActive(event.pointerId)) onMove(position(event, canvas));
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!isActive(event.pointerId)) return;
    onMove(position(event, canvas));
    onEnd(false);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, (event) => {
      if (isActive(event.pointerId)) onEnd(true);
    });
  }
}
