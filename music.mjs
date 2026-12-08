export const STEPS=16;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const scales={pent:[57,60,62,64,67,69,72,74,76,79,81],minor:[57,59,60,62,64,65,67,69,71,72,74,76,77,79,81],major:[60,62,64,65,67,69,71,72,74,76,77,79,81,83,84]};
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
export function noteAtY(y,name){
 const notes=scales[name]??scales.pent;
 return notes[Math.round((1-clamp(y))*(notes.length-1))];
}
export function pitches(strokes,name){
 return stepsFrom(strokes).map(v=>v===null?null:noteAtY(v,name));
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
