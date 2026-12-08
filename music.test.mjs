import test from 'node:test';
import assert from 'node:assert/strict';
import {stepsFrom,pitches,gestureName,midiBytes,STEPS} from './music.mjs';
const diag=[{x:.025,y:.99},{x:.97,y:.01}];
test('preenche as 16 subdivisões e converte subida em notas crescentes',()=>{
 const notes=pitches([diag],'pent');
 assert.equal(notes.length,STEPS);assert.ok(notes.every(Number.isInteger));
 assert.equal(notes[0],57);assert.equal(notes.at(-1),81);assert.ok(notes.every((v,i)=>!i||v>=notes[i-1]));
});
test('separa traços e preserva pausas',()=>{
 const steps=stepsFrom([[{x:.2,y:.3}],[{x:.7,y:.5}]]);
 assert.equal(steps[3],.3);assert.equal(steps[11],.5);assert.equal(steps.filter(n=>n!==null).length,2);
});
test('reconhece círculo e zigue-zague, não uma linha',()=>{
 const circle=Array.from({length:41},(_,i)=>({x:.5+.22*Math.cos(i*Math.PI/20),y:.5+.22*Math.sin(i*Math.PI/20)}));
 const zig=Array.from({length:17},(_,i)=>({x:.1+i*.05,y:.18+.57*Math.abs((i%8)/4-1)}));
 assert.equal(gestureName(circle),'circle');assert.equal(gestureName(zig),'zigzag');
 assert.equal(gestureName(diag),null);
});
test('MIDI tem cabecalho, trilha, tempo e terminação válidos',()=>{
 const a=Buffer.from(midiBytes(pitches([diag],'major'),120));
 assert.equal(a.subarray(0,4).toString(),'MThd');
 assert.equal(a.subarray(14,18).toString(),'MTrk');
 assert.equal(a.readUInt32BE(18),a.length-22);
 assert.equal(a.readUIntBE(26,3),500000);
 assert.deepEqual([...a.subarray(-3)],[255,47,0]);
});
