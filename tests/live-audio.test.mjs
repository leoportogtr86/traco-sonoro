import test from 'node:test';
import assert from 'node:assert/strict';
import { createLiveVoice, noteName, frequency } from '../src/live-audio.mjs';
function mock(state = 'running') {
  const calls = [];
  const param = (tag) => ({
    value: 0,
    setValueAtTime: (...x) => calls.push([tag, 'set', ...x]),
    setTargetAtTime: (...x) => calls.push([tag, 'target', ...x]),
    cancelScheduledValues: (...x) => calls.push([tag, 'cancel', ...x]),
  });
  const node = () => ({
    connect(n) {
      return n;
    },
    disconnect() {},
  });
  const ac = {
    state,
    currentTime: 2,
    createOscillator: () => ({
      ...node(),
      frequency: param('pitch'),
      start: (t) => calls.push(['start', t]),
      stop: (t) => calls.push(['stop', t]),
    }),
    createBiquadFilter: () => ({ ...node(), frequency: param('brightness'), Q: param('Q') }),
    createGain: () => ({ ...node(), gain: param('volume') }),
  };
  return { ac, calls, voice: createLiveVoice(ac, node()) };
}
test('toca na primeira posição e segue novas alturas e o brilho sem reiniciar', () => {
  const { voice, calls } = mock();
  assert.equal(voice.update({ x: 0, y: 1 }, 'pent', 'keys'), 57);
  assert.equal(voice.update({ x: 1, y: 0 }, 'pent', 'keys'), 81);
  assert.equal(calls.filter((x) => x[0] === 'start').length, 1);
  assert.equal(calls.find((x) => x[0] === 'pitch' && x[1] === 'target')[2], frequency(81));
  assert.ok(calls.some((x) => x[0] === 'brightness' && x[1] === 'target'));
  assert.equal(noteName(69), 'Lá4');
});
test('soltar corta a voz suavemente; nova pinça inicia outra voz', () => {
  const { voice, calls } = mock();
  voice.update({ x: 0.5, y: 0.5 }, 'pent', 'keys');
  voice.release();
  voice.release();
  assert.equal(calls.filter((x) => x[0] === 'stop').length, 1);
  assert.ok(calls.some((x) => x[0] === 'volume' && x[1] === 'target' && x[2] === 0.0001));
  voice.update({ x: 0.5, y: 0.5 }, 'pent', 'keys');
  assert.equal(calls.filter((x) => x[0] === 'start').length, 2);
});
test('não abre uma voz antes da liberação de áudio pelo navegador', () => {
  const { voice, calls } = mock('suspended');
  assert.equal(voice.update({ x: 0, y: 0 }, 'pent', 'drive'), null);
  assert.equal(calls.length, 0);
});

test('o sintetizador ao vivo usa a tonalidade selecionada', () => {
  const { voice, calls } = mock();
  assert.equal(voice.update({ x: 0, y: 1 }, 'minorBlues', 'keys', 4), 64);
  assert.equal(voice.update({ x: 0, y: 1 }, 'minorBlues', 'keys', 2), 62);
  assert.equal(calls.find((x) => x[0] === 'pitch' && x[1] === 'target')[2], frequency(62));
});
