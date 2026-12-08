import { createLiveVoice, frequency } from './live-audio.mjs';

const PLAYBACK_VOICES = {
  keys: { wave: 'sine', cutoff: 2700, volume: 0.24 },
  pluck: { wave: 'triangle', cutoff: 2300, volume: 0.24 },
  drive: { wave: 'sawtooth', cutoff: 1150, volume: 0.15 },
};

export function createAudioEngine() {
  let context;
  let master;
  let liveVoice;
  const scheduled = new Set();

  async function unlock() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('Web Audio indisponível');
      context = new AudioContext({ latencyHint: 'interactive' });
      master = context.createGain();
      master.gain.value = 0.65;
      master.connect(context.destination);
      liveVoice = createLiveVoice(context, master);
    }
    if (context.state !== 'running') await context.resume();
    if (context.state !== 'running') throw new Error('Áudio não foi liberado');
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
