import { midiBytes } from './midi.mjs';

export function downloadMidi(notes, bpm) {
  const data = new Blob([midiBytes(notes, bpm)], { type: 'audio/midi' });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'traco-sonoro.mid';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
