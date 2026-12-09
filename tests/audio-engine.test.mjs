import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudioEngine } from '../src/audio-engine.mjs';

function fixture({ behavior = 'running', signal = 0 } = {}) {
  let instance;
  const starts = [];
  const observed = [];
  const node = () => ({ connect: (target) => target, disconnect() {} });
  const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  class Context extends EventTarget {
    state = 'suspended';
    currentTime = 2;
    destination = node();
    resumeCalls = 0;
    constructor() {
      super();
      instance = this;
    }
    resume() {
      this.resumeCalls++;
      if (behavior === 'wait' && this.resumeCalls === 1) return new Promise(() => {});
      if (behavior === 'blocked') return Promise.reject(new Error('blocked'));
      this.state = 'running';
      this.dispatchEvent(new Event('statechange'));
      return Promise.resolve();
    }
    createAnalyser() {
      return { ...node(), fftSize: 32, getFloatTimeDomainData: (samples) => samples.fill(signal) };
    }
    createGain() { return { ...node(), gain: param() }; }
    createBiquadFilter() { return { ...node(), frequency: param(), Q: param() }; }
    createOscillator() {
      return { ...node(), frequency: param(), start: (at) => starts.push(at), stop() {} };
    }
  }
  const audio = createAudioEngine({
    audioContextType: () => Context,
    unlockTimeout: 15,
    onStateChange: (running) => observed.push(running),
  });
  return { audio, starts, observed, get instance() { return instance; } };
}

test('uma liberação pendente termina e o próximo gesto pode ativar o áudio', async () => {
  const { audio, observed } = fixture({ behavior: 'wait' });
  await assert.rejects(audio.unlock(), /Tempo limite/);
  assert.equal(audio.running, false);
  await audio.unlock();
  assert.equal(audio.running, true);
  assert.deepEqual(observed, [true]);
});

test('se o navegador negar a liberação, o diagnóstico não agenda nota', async () => {
  const { audio, starts } = fixture({ behavior: 'blocked' });
  await assert.rejects(audio.testOutput(), /blocked/);
  assert.deepEqual(starts, []);
});

test('o diagnóstico agenda uma nota e confirma sinal, não apenas contexto em execução', async () => {
  const { audio, starts } = fixture({ signal: 0.04 });
  assert.equal(await audio.testOutput(), true);
  assert.deepEqual(starts, [2.025]);
  assert.equal(await fixture().audio.testOutput(), false);
});
