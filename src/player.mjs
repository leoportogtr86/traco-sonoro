import { STEPS, pitches } from './music.mjs';

export function createPlayer({ audio, readSequence, onPlaying, onStep, onError }) {
  let playing = false;
  let request = 0;
  let timer;
  let animation;
  let cycleStart = 0;
  let stepDuration = 0;
  let playStep = -1;

  function stop() {
    request++;
    playing = false;
    clearTimeout(timer);
    cancelAnimationFrame(animation);
    audio.cancelScheduledNotes();
    playStep = -1;
    onPlaying(false);
    onStep(-1);
  }

  function scheduleCycle(start, token) {
    if (!playing || token !== request) return;
    const { strokes, bpm, scale, root, voice } = readSequence();
    stepDuration = 60 / bpm / 2;
    cycleStart = start;
    playStep = -1;
    pitches(strokes, scale, root).forEach((note, index) => {
      if (note !== null) {
        audio.scheduleNote(note, start + index * stepDuration, stepDuration * 0.88, voice);
      }
    });
    const end = start + STEPS * stepDuration;
    timer = setTimeout(
      () => {
        if (!playing || token !== request) return;
        const next = readSequence();
        if (next.loop && next.strokes.length)
          scheduleCycle(Math.max(audio.time + 0.015, end), token);
        else stop();
      },
      Math.max(0, (end - audio.time) * 1000),
    );
  }

  function animate(token) {
    if (!playing || token !== request) return;
    const step = Math.max(
      -1,
      Math.min(STEPS - 1, Math.floor((audio.time - cycleStart) / stepDuration)),
    );
    if (step !== playStep) {
      playStep = step;
      onStep(step);
    }
    animation = requestAnimationFrame(() => animate(token));
  }

  async function play() {
    const token = ++request;
    if (!readSequence().strokes.length) {
      onError('empty');
      return;
    }
    try {
      await audio.unlock();
    } catch {
      if (token === request) onError('audio');
      return;
    }
    if (token !== request) return;
    playing = true;
    onPlaying(true);
    scheduleCycle(audio.time + 0.06, token);
    animate(token);
  }

  return {
    play,
    stop,
    get playing() {
      return playing;
    },
  };
}
