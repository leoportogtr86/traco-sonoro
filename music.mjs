export const STEPS=16;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const scales=Object.freeze({
 major:[0,2,4,5,7,9,11],
 minor:[0,2,3,5,7,8,10],
 harmonic:[0,2,3,5,7,8,11],
 melodic:[0,2,3,5,7,9,11],
 pent:[0,3,5,7,10],
 majorPent:[0,2,4,7,9],
 minorBlues:[0,3,5,6,7,10],
 majorBlues:[0,2,3,4,7,9],
 dorian:[0,2,3,5,7,9,10],
 phrygian:[0,1,3,5,7,8,10],
 lydian:[0,2,4,6,7,9,11],
 mixolydian:[0,2,4,5,7,9,10],
 locrian:[0,1,3,5,6,8,10],
 whole:[0,2,4,6,8,10],
 chromatic:[0,1,2,3,4,5,6,7,8,9,10,11]
});
export function scaleNotes(name,root=name==='major'?0:9){
 const steps=Object.hasOwn(scales,name)?scales[name]:scales.pent;
 const tonic=Number.isInteger(root)&&root>=0&&root<=11?root:9;
 // Keep the two-octave range near middle C (A3 through G♯4 as starting notes).
 const base=60+tonic-(tonic>=9?12:0);
 return [...steps.map(n=>base+n),...steps.map(n=>base+12+n),base+24];
}
export function stepsFrom(strokes){
 const out=Array(STEPS).fill(null);
 for(const path of strokes) for(let i=0;i<path.length;i++){
  const b=path[i],a=path[i-1]||b;
  const slot=p=>Math.min(STEPS-1,Math.floor(clamp(p.x)*STEPS));
  let from=slot(a),to=slot(b);
  if(from===to){out[to]=clamp(b.y);continue;}
  const dir=Math.sign(to-from);
  for(let s=from;s!==to;s+=dir){
   const t=clamp(((s+.5)/STEPS-a.x)/(b.x-a.x));
   out[s]=clamp(a.y+(b.y-a.y)*t);
  }
  out[to]=clamp(b.y);
 }
 return out;
}
function quantize(y,notes){
 return notes[Math.round((1-clamp(y))*(notes.length-1))];
}
export function noteAtY(y,name,root){
 return quantize(y,scaleNotes(name,root));
}
export function pitches(strokes,name,root){
 const notes=scaleNotes(name,root);
 return stepsFrom(strokes).map(v=>v===null?null:quantize(v,notes));
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function gestureName(path){
 if(path.length<7)return null;
 const width=Math.max(...path.map(p=>p.x))-Math.min(...path.map(p=>p.x));
 const height=Math.max(...path.map(p=>p.y))-Math.min(...path.map(p=>p.y));
 const span=Math.max(width,height);
 if(span<.17||Math.min(width,height)<.09)return null;
 let length=0;for(let i=1;i<path.length;i++)length+=dist(path[i],path[i-1]);
 if(dist(path[0],path.at(-1))<span*.30&&length>span*2.1&&Math.min(width,height)/span>.42)return 'circle';
 let dir=0,turns=0,last=path[0].y;
 for(const p of path){const dy=p.y-last;if(Math.abs(dy)<Math.max(.047,height*.18))continue;
  const s=Math.sign(dy);if(dir&&s!==dir)turns++;dir=s;last=p.y;
 }
 return turns>=2&&width>.16?'zigzag':null;
}
const ascii=s=>Array.from(s,c=>c.charCodeAt(0));
const word=(n,len)=>Array.from({length:len},(_,i)=>(n>>>((len-i-1)*8))&255);
const vlq=n=>{const a=[n&127];while((n>>=7)>0)a.unshift((n&127)|128);return a;};
export function midiBytes(notes,bpm){
 const tempo=Math.round(60000000/bpm),events=[0,255,81,3,...word(tempo,3),0,192,0];
 let cursor=0;
 notes.forEach((n,i)=>{if(n===null)return;const start=i*240,end=start+191;
  events.push(...vlq(start-cursor),144,n,86,...vlq(end-start),128,n,0);cursor=end;
 });
 events.push(...vlq(notes.length*240-cursor),255,47,0);
 return Uint8Array.from([...ascii('MThd'),...word(6,4),0,0,0,1,1,224,...ascii('MTrk'),...word(events.length,4),...events]);
}
