import { createAudioEngine } from './audio-engine.mjs?v=3';
import { createCamera } from './camera.mjs';
import { createCanvasRenderer } from './canvas-renderer.mjs?v=2';
import { demoStrokes } from './demo.mjs';
import { createEditor } from './editor.mjs?v=2';
import { gestureName } from './gestures.mjs';
import { noteName } from './live-audio.mjs';
import { downloadMidi } from './midi-download.mjs';
import { emptySequence, hasNotes, mergeStroke, pitches } from './music.mjs?v=2';
import { createPlayer } from './player.mjs?v=2';
import { bindPointerInput } from './pointer-input.mjs';
import { createUI } from './ui.mjs?v=3';

const ui = createUI(document);
const editor = createEditor();
const audio = createAudioEngine({
  onStateChange: (running) => ui.showLive(liveEnabled, running),
});
const render = createCanvasRenderer(ui.canvas);
let mode = 'melody';
let liveEnabled = true;
let loop = false;
let hand = null;
let lastLiveNote = null;
let playStep = -1;
let notes = emptySequence();
const audioHelp = 'O navegador não liberou o áudio. Clique em Testar som; se estiver numa prévia, abra o site em uma aba.';

function repaint() {
  render({ draft: editor.draft, mode, playStep, hand });
  ui.showTip(!editor.draft.length && playStep < 0 && camera.phase === 'off');
}

async function unlockSound() {
  try {
    await audio.unlock();
  } finally {
    ui.showLive(liveEnabled, audio.running);
  }
}

function shouldPlayLive() {
  return liveEnabled && mode === 'melody';
}

function playPoint(point) {
  if (!point || !editor.contact || !shouldPlayLive()) return;
  const note = audio.playLive(point, ui.readSettings());
  if (note !== null && note !== lastLiveNote) {
    lastLiveNote = note;
    ui.showNote(noteName(note));
  }
}

function releaseLive() {
  audio.releaseLive();
  lastLiveNote = null;
  ui.showNote(null);
}

function startStroke(point, source, id) {
  if (!editor.begin(point, source, id)) return false;
  playPoint(point);
  repaint();
  return true;
}

function moveStroke(point) {
  if (!editor.extend(point)) return;
  playPoint(point);
  repaint();
}

function finishStroke(cancel = false) {
  const path = editor.finish();
  if (!path) return;
  releaseLive();
  if (!cancel) {
    if (mode === 'melody') {
      const { scale, root } = ui.readSettings();
      notes = mergeStroke(notes, path, scale, root);
      ui.say('Rastro apagado. Use Tocar para ouvir as notas.');
    } else runGesture(gestureName(path));
  }
  repaint();
}

function toggleLoop() {
  loop = !loop;
  ui.showLoop(loop);
}

function runGesture(gesture) {
  if (gesture === 'circle') {
    toggleLoop();
    ui.say(loop ? 'Círculo reconhecido. Loop ligado.' : 'Círculo reconhecido. Loop desligado.');
  } else if (gesture === 'zigzag') {
    ui.nextVoice();
    ui.say('Zigue-zague reconhecido. Timbre alterado.');
  } else {
    ui.say('Forma não reconhecida. Tente um círculo fechado ou um zigue-zague.');
  }
}

function setMode(next) {
  finishStroke(true);
  mode = next;
  ui.showMode(mode, camera.phase === 'active');
  ui.say(
    mode === 'melody'
      ? 'Desenhe para compor.'
      : 'Desenhe um círculo ou um zigue-zague. Sua melodia fica intacta.',
  );
}

const player = createPlayer({
  audio: {
    unlock: unlockSound,
    scheduleNote: audio.scheduleNote,
    cancelScheduledNotes: audio.cancelScheduledNotes,
    get time() {
      return audio.time;
    },
  },
  readSequence: () => ({ ...ui.readSettings(), notes, loop }),
  onPlaying(playing) {
    ui.showPlaying(playing);
    if (playing) ui.say('Tocando a sequência de dois compassos.');
  },
  onStep(step) {
    playStep = step;
    repaint();
  },
  onError(reason) {
    ui.say(
      reason === 'empty'
        ? 'Desenhe um traço ou abra a demo primeiro.'
        : audioHelp,
    );
  },
});

const camera = createCamera(ui.video, {
  onPhase(phase) {
    if (phase === 'off') {
      hand = null;
      if (editor.matches('hand')) finishStroke(true);
    }
    ui.showCamera(phase);
    ui.showMode(mode, phase === 'active');
    if (phase === 'permission') ui.say('Aguardando permissão da câmera…');
    if (phase === 'loading') ui.say('Carregando o rastreador de mãos…');
    if (phase === 'active')
      ui.say('Câmera ativa. Faça uma pinça para tocar e solte para silenciar.');
    repaint();
  },
  onHand(next, previous) {
    hand = next;
    if (next?.pinched && !previous?.pinched) startStroke(next.point, 'hand');
    else if (editor.matches('hand') && !next?.pinched) finishStroke();
    else if (editor.matches('hand')) moveStroke(next.point);
    repaint();
  },
  onError(error, stage) {
    if (stage === 'unsupported')
      ui.say('A câmera precisa de HTTPS ou localhost. Use toque ou mouse por enquanto.');
    else if (stage === 'tracking')
      ui.say('O rastreamento parou. Tente ligar a câmera de novo ou use toque/mouse.');
    else if (error?.name === 'NotAllowedError')
      ui.say('Sem permissão para a câmera. Libere-a no navegador ou desenhe com toque/mouse.');
    else if (error?.name === 'NotFoundError')
      ui.say('Nenhuma câmera encontrada. Use toque ou mouse.');
    else
      ui.say(
        'Não consegui iniciar a câmera ou carregar o modelo. Verifique a conexão ou use toque/mouse.',
      );
  },
});

bindPointerInput(ui.canvas, {
  isActive: (id) => editor.matches('pointer', id),
  onStart(point, id) {
    if (!startStroke(point, 'pointer', id)) return false;
    const contact = editor.contact;
    if (shouldPlayLive()) {
      unlockSound()
        .then(() => {
          if (editor.contact === contact) playPoint(editor.draft.at(-1));
        })
        .catch(() => ui.say('Toque em Ativar som para liberar o áudio.'));
    }
    return true;
  },
  onMove: moveStroke,
  onEnd(cancel) {
    if (!cancel && shouldPlayLive() && !audio.running) unlockSound().catch(() => {});
    finishStroke(cancel);
  },
});

ui.bind({
  camera() {
    if (camera.phase === 'active') {
      camera.stop();
      ui.say('Câmera desligada. Você pode desenhar com toque ou mouse.');
    } else {
      // Start audio on the click, before waiting for camera permission.
      if (liveEnabled) unlockSound().catch(() => {
        if (camera.phase === 'active') ui.say(audioHelp);
      });
      camera.start();
    }
  },
  async live() {
    liveEnabled = !(liveEnabled && audio.running);
    ui.showLive(liveEnabled, audio.running);
    if (!liveEnabled) {
      releaseLive();
      ui.say('Você ainda pode desenhar em silêncio e tocar a sequência depois.');
      return;
    }
    try {
      await unlockSound();
      if (!liveEnabled) return;
      ui.say('Som ao vivo ligado. Desenhe para ouvir as notas enquanto se move.');
      playPoint(editor.draft.at(-1));
    } catch {
      ui.say(audioHelp);
    }
  },
  async soundTest(event) {
    const button = event.currentTarget;
    button.disabled = true;
    player.stop();
    try {
      const signal = await audio.testOutput();
      ui.say(signal
        ? 'O app gerou sinal. Se não ouviu a nota, confira se a aba está silenciada e a saída no Mixer de volume.'
        : 'Não detectei sinal. Recarregue a aba e tente Testar som novamente.');
    } catch {
      ui.say(audioHelp);
    } finally {
      button.disabled = false;
      ui.showLive(liveEnabled, audio.running);
    }
  },
  loop: toggleLoop,
  melody: () => setMode('melody'),
  gesture: () => setMode('gesture'),
  play: () => (player.playing ? player.stop() : player.play()),
  clear() {
    finishStroke(true);
    notes = emptySequence();
    player.stop();
    ui.say('Partitura limpa. Desenhe uma nova melodia.');
  },
  demo() {
    setMode('melody');
    player.stop();
    const { scale, root } = ui.readSettings();
    notes = pitches(demoStrokes(), scale, root);
    repaint();
    player.play();
  },
  midi() {
    if (!hasNotes(notes)) {
      ui.say('Desenhe ou abra a demo antes de baixar o MIDI.');
      return;
    }
    const { bpm } = ui.readSettings();
    downloadMidi(notes, bpm);
    ui.say('MIDI exportado. Importe-o na sua DAW.');
  },
});

new ResizeObserver(repaint).observe(ui.stage);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && editor.contact) finishStroke(true);
});
window.addEventListener('pagehide', () => {
  releaseLive();
  camera.stop();
  player.stop();
});
repaint();
