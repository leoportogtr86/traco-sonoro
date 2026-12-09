const VOICES = ['keys', 'pluck', 'drive'];

export function createUI(document) {
  const byId = (id) => document.getElementById(id);
  const canvas = byId('canvas');
  const video = byId('video');
  const stage = byId('stage');
  const status = byId('status');
  const guide = byId('draw-guide');
  const liveNote = byId('live-note');
  const controls = Object.fromEntries(
    [
      'camera',
      'demo',
      'soundTest',
      'live',
      'play',
      'loop',
      'clear',
      'tempo',
      'root',
      'scale',
      'voice',
      'melody',
      'gesture',
      'midi',
    ].map((id) => [id, byId(id)]),
  );
  const pressed = (button, value) => button.setAttribute('aria-pressed', String(value));

  function showMode(mode, cameraActive) {
    pressed(controls.melody, mode === 'melody');
    pressed(controls.gesture, mode === 'gesture');
    if (mode === 'gesture')
      guide.textContent = 'Faça um círculo para repetir ou um zigue-zague para trocar o timbre.';
    else if (cameraActive)
      guide.textContent = 'Junte polegar e indicador para tocar. Solte para parar.';
    else guide.textContent = 'Com câmera, faça uma pinça. Sem câmera, arraste no quadro.';
  }

  function showCamera(phase) {
    const active = phase === 'active';
    stage.classList.toggle('live', active);
    controls.camera.disabled = phase !== 'off' && !active;
    controls.camera.textContent = active ? 'Desligar câmera' : 'Usar câmera';
  }

  function showLive(enabled, unlocked) {
    pressed(controls.live, enabled);
    if (unlocked) controls.live.dataset.ready = 'true';
    else delete controls.live.dataset.ready;
    byId('live-label').textContent = !enabled
      ? 'Som desligado'
      : unlocked
        ? 'Som ligado'
        : 'Ativar som';
  }

  function showPlaying(playing) {
    controls.play.textContent = playing ? '■ Parar' : '▶︎ Tocar';
    controls.play.setAttribute('aria-label', playing ? 'Parar sequência' : 'Tocar sequência');
  }

  function showNote(name) {
    if (name !== null) liveNote.textContent = 'NOTA AO VIVO · ' + name;
    liveNote.hidden = name === null;
  }

  function bind(actions) {
    for (const [id, handle] of Object.entries(actions))
      controls[id].addEventListener('click', handle);
    controls.tempo.addEventListener('input', () => {
      byId('bpmout').value = controls.tempo.value + ' BPM';
    });
  }

  return {
    canvas,
    video,
    stage,
    bind,
    showMode,
    showCamera,
    showLive,
    showPlaying,
    showNote,
    showLoop: (enabled) => pressed(controls.loop, enabled),
    showTip: (visible) => {
      byId('tip').hidden = !visible;
    },
    say: (message) => {
      status.textContent = message;
    },
    nextVoice: () => {
      controls.voice.value = VOICES[(VOICES.indexOf(controls.voice.value) + 1) % VOICES.length];
    },
    readSettings: () => ({
      bpm: Number(controls.tempo.value),
      root: Number(controls.root.value),
      scale: controls.scale.value,
      voice: controls.voice.value,
    }),
  };
}
