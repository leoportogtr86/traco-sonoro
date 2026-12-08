import { noteAtY } from './music.mjs';

const names = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
export const noteName = (n) => names[n % 12] + (Math.floor(n / 12) - 1);
export const frequency = (n) => 440 * 2 ** ((n - 69) / 12);
const shapes = {
  keys: { wave: 'sine', cut: 850, sweep: 1750, level: 0.2 },
  pluck: { wave: 'triangle', cut: 580, sweep: 2000, level: 0.16 },
  drive: { wave: 'sawtooth', cut: 420, sweep: 1280, level: 0.11 },
};
const limit = (v) => Math.max(0, Math.min(1, v));

export function createLiveVoice(audio, destination) {
  let active = null;
  function release() {
    if (!active) return;
    const { osc, filter, level } = active;
    active = null;
    const t = audio.currentTime;
    level.gain.cancelScheduledValues(t);
    level.gain.setTargetAtTime(0.0001, t, 0.018);
    osc.onended = () => {
      osc.disconnect();
      filter.disconnect();
      level.disconnect();
    };
    osc.stop(t + 0.095);
  }
  function update(point, scale, voice, root) {
    if (audio.state !== 'running') return null;
    const shape = shapes[voice] ?? shapes.keys;
    const n = noteAtY(point.y, scale, root);
    const t = audio.currentTime,
      cut = shape.cut + limit(point.x) * shape.sweep;
    if (active && active.wave !== shape.wave) release();
    if (!active) {
      const osc = audio.createOscillator(),
        filter = audio.createBiquadFilter(),
        level = audio.createGain();
      osc.type = shape.wave;
      osc.frequency.setValueAtTime(frequency(n), t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cut, t);
      filter.Q.value = 0.35;
      level.gain.setValueAtTime(0.0001, t);
      level.gain.setTargetAtTime(shape.level, t, 0.014);
      osc.connect(filter).connect(level).connect(destination);
      osc.start(t);
      active = { osc, filter, level, n, cut, wave: shape.wave };
    } else {
      if (n !== active.n) {
        active.osc.frequency.setTargetAtTime(frequency(n), t, 0.012);
        active.n = n;
      }
      if (Math.abs(cut - active.cut) > 14) {
        active.filter.frequency.setTargetAtTime(cut, t, 0.025);
        active.cut = cut;
      }
    }
    return n;
  }
  return { update, release };
}
