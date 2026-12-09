import { createLiveVoice, frequency } from './live-audio.mjs';

const PLAYBACK_VOICES = {
  keys: { wave: 'sine', cutoff: 2700, volume: 0.24 },
  pluck: { wave: 'triangle', cutoff: 2300, volume: 0.24 },
  drive: { wave: 'sawtooth', cutoff: 1150, volume: 0.15 },
};

export function createAudioEngine({
  audioContextType = () => window.AudioContext || window.webkitAudioContext,
  unlockTimeout = 1800,
  onStateChange = () => {},
} = {}) {
  let context;
  let master;
  let liveVoice;
  let analyser;
  const scheduled = new Set();

  async function unlock() {
    if (!context || context.state === 'closed') {
      const AudioContext = audioContextType();
      if (!AudioContext) throw new Error('Web Audio indisponível');
      const next = new AudioContext({ latencyHint: 'interactive' });
      master = next.createGain();
      master.gain.value = 0.65;
      analyser = next.createAnalyser();
      master.connect(analyser).connect(next.destination);
      liveVoice = createLiveVoice(next, master);
      context = next;
      next.addEventListener('statechange', () => {
        if (context === next) onStateChange(next.state === 'running');
      });
    }
    if (context.state === 'running') return;

    // Retry resume on each user gesture. A touch starts before it grants activation
    // in some browsers, so an earlier resume() can still be pending.
    let timer;
    try {
      await Promise.race([
        context.resume(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Tempo limite para liberar áudio')), unlockTimeout);
        }),
      ]);
      if (context.state !== 'running') throw new Error('Áudio não foi liberado');
    } finally {
      clearTimeout(timer);
    }
  }

  async function testOutput() {
    await unlock();
    const sample = new Float32Array(analyser.fftSize);
    scheduleNote(69, context.currentTime + 0.025, 0.42, 'keys');
    const readPeak = () => {
      analyser.getFloatTimeDomainData(sample);
      return sample.some((value) => Math.abs(value) > 0.004);
    };
    for (let check = 0; check < 6; check++) {
      await new Promise((resolve) => setTimeout(resolve, 60));
      if (readPeak()) return true;
    }
    return false;
  }

  function scheduleNote(note, time, duration, voice) {
    const { wave, cutoff, volume } = PLAYBACK_VOICES[voice] ?? PLAYBACK_VOICES.keys;
    const oscillator = context.createOscillator();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency(note);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    filter.Q.value = 0.45;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscillator.connect(filter).connect(gain).connect(master);
    scheduled.add(oscillator);
    oscillator.onended = () => {
      scheduled.delete(oscillator);
      oscillator.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    oscillator.start(time);
    oscillator.stop(time + duration + 0.01);
  }

  function cancelScheduledNotes() {
    for (const oscillator of scheduled) {
      try {
        oscillator.stop();
      } catch {
        /* It may have ended already. */
      }
    }
    scheduled.clear();
  }

  return {
    unlock,
    testOutput,
    scheduleNote,
    cancelScheduledNotes,
    playLive: (point, { scale, voice, root }) =>
      liveVoice?.update(point, scale, voice, root) ?? null,
    releaseLive: () => liveVoice?.release(),
    get running() {
      return context?.state === 'running';
    },
    get time() {
      return context?.currentTime ?? 0;
    },
  };
}
