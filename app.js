import {STEPS,stepsFrom,pitches,gestureName,midiBytes} from './music.mjs?v=4';
import {createLiveVoice,noteName} from './live-audio.mjs?v=4';
const $=id=>document.getElementById(id);
const tonic=()=>Number($('root').value);
const canvas=$('canvas'),ctx=canvas.getContext('2d'),video=$('video'),stage=$('stage');
let strokes=[],draft=[],source=null,contact=null,mode='melody',loop=false,playing=false;
let stream=null,model=null,frame=0,session=0,hand=null,pinched=false,lastVideo=-1,lastSeen=0,lastAnalysis=0;
let liveOn=true,liveVoice=null,lastLiveNote=null,currentGesture=0;
let audio=null,master=null,nodes=new Set(),timer=null,startAt=0,stepDur=0,playStep=-1,playVisual=0,playToken=0;
const say=s=>{$('status').textContent=s;};
function unlockAudio(){
 if(!audio){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw Error('Web Audio indisponível');
  audio=new Audio({latencyHint:'interactive'});master=audio.createGain();master.gain.value=.65;master.connect(audio.destination);liveVoice=createLiveVoice(audio,master);
 }
 const ready=audio.state==='running'?Promise.resolve():audio.resume();
 return ready.then(()=>{$('live-label').textContent=liveOn?'Som ligado':'Som desligado';$('live').dataset.ready='true';});
}
function soundTrace(p){
 if(!p||!liveOn||mode!=='melody'||!source||!liveVoice)return;
 const n=liveVoice.update(p,$('scale').value,$('voice').value,tonic());
 if(n!==null&&n!==lastLiveNote){lastLiveNote=n;$('live-note').textContent='NOTA AO VIVO · '+noteName(n);$('live-note').hidden=false;}
}
function silenceLive(){liveVoice?.release();lastLiveNote=null;$('live-note').hidden=true;}
function begin(p,src,id){if(source)return false;source=src;contact=id;draft=[p];currentGesture++;
 soundTrace(p);repaint();return true;
}
function extend(p){const last=draft.at(-1);if(!last||Math.hypot(p.x-last.x,p.y-last.y)>.004){
 if(draft.length>=1000)draft=draft.filter((_,i)=>i%2===0);draft.push(p);soundTrace(p);repaint();
}}
function end(cancel=false){
 if(!source)return;
 const path=draft;silenceLive();draft=[];source=null;contact=null;
 if(!cancel&&path.length){
  if(mode==='melody'){strokes.push(path);if(strokes.length>100)strokes.shift();say('Traço gravado. Use Tocar para repetir no ritmo do BPM.');}
  else {
    const g=gestureName(path);
    if(g==='circle'){setLoop(!loop);say(loop?'Círculo reconhecido. Loop ligado.':'Círculo reconhecido. Loop desligado.');}
    else if(g==='zigzag'){const v=['keys','pluck','drive'];$('voice').value=v[(v.indexOf($('voice').value)+1)%3];say('Zigue-zague reconhecido. Timbre alterado.');}
    else say('Forma não reconhecida. Tente um círculo fechado ou um zigue-zague.');
  }
 }
 repaint();
}
function repaint(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio||1);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 for(let i=0;i<=STEPS;i++){ctx.strokeStyle=i%8===0?'#8295c568':i%2===0?'#a1adc43e':'#a9b5cc34';ctx.beginPath();ctx.moveTo(i*w/STEPS,0);ctx.lineTo(i*w/STEPS,h);ctx.stroke();}
 for(let j=1;j<10;j++){ctx.strokeStyle='#99a8c335';ctx.beginPath();ctx.moveTo(0,j*h/10);ctx.lineTo(w,j*h/10);ctx.stroke();}
 if(playStep>=0){ctx.fillStyle='#5d82eb1e';ctx.fillRect(playStep*w/STEPS,0,w/STEPS,h);ctx.fillStyle='#2449b8';ctx.fillRect(playStep*w/STEPS,0,2,h);}
 const data=stepsFrom(strokes);
 data.forEach((y,i)=>{if(y===null)return;ctx.fillStyle=i===playStep?'#193b9f':'#728cce';ctx.fillRect((i+.14)*w/STEPS,Math.max(4,Math.min(h-4,y*h))-2,.72*w/STEPS,4);});
 function trace(path,color){
  if(!path.length)return;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle=color;ctx.shadowColor=color;ctx.shadowBlur=2;ctx.beginPath();path.forEach((p,i)=>i?ctx.lineTo(p.x*w,p.y*h):ctx.moveTo(p.x*w,p.y*h));ctx.stroke();ctx.fillStyle=color;ctx.beginPath();ctx.arc(path.at(-1).x*w,path.at(-1).y*h,2.8,0,2*Math.PI);ctx.fill();ctx.shadowBlur=0;
 }
 strokes.forEach(s=>trace(s,'#3158c5'));trace(draft,mode==='melody'?'#193b9f':'#7b4924');
 if(hand){ctx.strokeStyle=pinched?'#193b9f':'#33415e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(hand.x*w,hand.y*h,pinched?8:5,0,Math.PI*2);ctx.stroke();}
 $('tip').hidden=Boolean(strokes.length||draft.length||stream);
}
new ResizeObserver(repaint).observe(stage);
function pos(e){const r=canvas.getBoundingClientRect();return {x:Math.max(.002,Math.min(.998,(e.clientX-r.left)/r.width)),y:Math.max(.015,Math.min(.985,(e.clientY-r.top)/r.height))};}
canvas.addEventListener('pointerdown',e=>{if(e.button!==0||!begin(pos(e),'pointer',e.pointerId))return;canvas.setPointerCapture(e.pointerId);if(liveOn&&mode==='melody'){
 const active=currentGesture;
 try { unlockAudio().then(()=>{if(source==='pointer'&&active===currentGesture)soundTrace(draft.at(-1));}).catch(()=>say('Toque em Som ao vivo para ativar o áudio.')); } catch {say('Este navegador não oferece Web Audio.');}
}});
canvas.addEventListener('pointermove',e=>{if(source==='pointer'&&e.pointerId===contact)extend(pos(e));});
canvas.addEventListener('pointerup',e=>{if(source==='pointer'&&e.pointerId===contact){extend(pos(e));if(liveOn&&mode==='melody'&&audio?.state!=='running'){try{unlockAudio().catch(()=>{});}catch{}}end();}});
for(const evt of ['pointercancel','lostpointercapture'])canvas.addEventListener(evt,e=>{if(source==='pointer'&&e.pointerId===contact)end(true);});
function drawGuide(){
 $('draw-guide').textContent=mode==='gesture'?'Faça um círculo para repetir ou um zigue-zague para trocar o timbre.':stage.classList.contains('live')?'Junte polegar e indicador para tocar. Solte para parar.':'Com câmera, faça uma pinça. Sem câmera, arraste no quadro.';
}
function modeTo(v){
 end(true);mode=v;$('melody').setAttribute('aria-pressed',v==='melody');$('gesture').setAttribute('aria-pressed',v==='gesture');drawGuide();
 say(v==='melody'?'Desenhe para compor.':'Desenhe um círculo ou um zigue-zague. Sua melodia fica intacta.');
}
$('melody').onclick=()=>modeTo('melody');$('gesture').onclick=()=>modeTo('gesture');
function setLoop(value){loop=value;$('loop').setAttribute('aria-pressed',String(loop));}
$('loop').onclick=()=>setLoop(!loop);
$('live').onclick=()=>{
 liveOn=!(liveOn&&audio?.state==='running');$('live').setAttribute('aria-pressed',String(liveOn));
 if(!liveOn){$('live-label').textContent='Som desligado';silenceLive();say('Você ainda pode desenhar em silêncio e tocar a sequência depois.');return;}
 try {unlockAudio().then(()=>{if(liveOn){say('Som ao vivo ligado. Desenhe para ouvir as notas enquanto se move.');soundTrace(draft.at(-1));}}).catch(()=>say('Não consegui liberar o áudio. Tente tocar na tela de novo.'));}catch{say('Este navegador não oferece Web Audio.');}
};
$('tempo').oninput=e=>{$('bpmout').value=e.target.value+' BPM';};
function stop(){
 playToken++;playing=false;clearTimeout(timer);cancelAnimationFrame(playVisual);playStep=-1;nodes.forEach(n=>{try{n.stop();}catch{}});nodes.clear();$('play').textContent='▶︎ Tocar';$('play').setAttribute('aria-label','Tocar sequência');repaint();
}
function sound(midi,t,dur,voice){
 const f=440*2**((midi-69)/12),osc=audio.createOscillator(),g=audio.createGain(),filter=audio.createBiquadFilter();
 osc.type=voice==='drive'?'sawtooth':voice==='pluck'?'triangle':'sine';osc.frequency.value=f;
 filter.type='lowpass';filter.frequency.value=voice==='drive'?1150:voice==='pluck'?2300:2700;filter.Q.value=.45;
 const vol=voice==='drive'?.15:.24;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.014);
 g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 osc.connect(filter).connect(g).connect(master);nodes.add(osc);osc.onended=()=>{nodes.delete(osc);osc.disconnect();filter.disconnect();g.disconnect();};osc.start(t);osc.stop(t+dur+.01);
}
async function play(){
 let token=++playToken;
 if(!strokes.length){say('Desenhe um traço ou abra a demo primeiro.');return;}
 try{
  await unlockAudio();
 }catch{say('Não consegui iniciar o som neste navegador.');return;}
 if(token!==playToken)return;
 playing=true;$('play').textContent='■ Parar';$('play').setAttribute('aria-label','Parar sequência');
 function cycle(at){
  if(!playing||token!==playToken)return;
  stepDur=60/Number($('tempo').value)/2;startAt=at;playStep=-1;
  pitches(strokes,$('scale').value,tonic()).forEach((n,i)=>{if(n!==null)sound(n,at+i*stepDur,stepDur*.88,$('voice').value);});
  timer=setTimeout(()=>loop&&strokes.length?cycle(Math.max(audio.currentTime+.015,at+STEPS*stepDur)):stop(),Math.max(0,(at+STEPS*stepDur-audio.currentTime)*1000));
 }
 function anim(){if(!playing||token!==playToken)return;const s=Math.max(-1,Math.min(STEPS-1,Math.floor((audio.currentTime-startAt)/stepDur)));if(s!==playStep){playStep=s;repaint();}playVisual=requestAnimationFrame(anim);}
 cycle(audio.currentTime+.06);anim();say('Tocando a sequência de dois compassos.');
}
$('play').onclick=()=>playing?stop():play();
$('clear').onclick=()=>{end(true);stop();strokes=[];repaint();say('Partitura limpa. Desenhe uma nova melodia.');};
$('demo').onclick=()=>{
 end(true);stop();modeTo('melody');
 strokes=[[.78,.67,.59,.45,.29,.19,.31,.44,.55,.64,.52,.43,.34,.55,.70,.77].map((y,i)=>({x:(i+.5)/STEPS,y}))];
 repaint();play();
};
$('midi').onclick=()=>{
 if(!strokes.length){say('Desenhe ou abra a demo antes de baixar o MIDI.');return;}
 const blob=new Blob([midiBytes(pitches(strokes,$('scale').value,tonic()),Number($('tempo').value))],{type:'audio/midi'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='traco-sonoro.mid';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);say('MIDI exportado. Importe-o na sua DAW.');
};
const version='0.10.22-rc.20250304';
const cdn='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@'+version;
const modelUrl='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
function stopCamera(){
 session++;cancelAnimationFrame(frame);if(source==='hand')end(true);
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;stage.classList.remove('live');
 hand=null;pinched=false;lastVideo=-1;lastAnalysis=0;lastSeen=0;
 $('camera').textContent='Usar câmera';drawGuide();$('camera').disabled=false;repaint();
}
function drawCamera(ts){
 if(!stream||!model)return;
 try{
  if(video.readyState>=2&&video.currentTime!==lastVideo&&ts-lastAnalysis>34){
   lastAnalysis=ts;lastVideo=video.currentTime;
   const marks=model.detectForVideo(video,ts).landmarks?.[0];
   if(marks){
    lastSeen=ts;const p={x:1-marks[8].x,y:marks[8].y};
    hand=hand?{x:hand.x*.28+p.x*.72,y:hand.y*.28+p.y*.72}:p;
    const distance=(a,b)=>Math.hypot((marks[a].x-marks[b].x)*(video.videoWidth/video.videoHeight||1),marks[a].y-marks[b].y);
    const ratio=distance(4,8)/Math.max(.014,distance(0,9));
    if(ratio<.28&&!pinched){pinched=true;begin(hand,'hand');}
    else if(ratio>.43&&pinched){pinched=false;if(source==='hand')end();}
    else if(pinched&&source==='hand')extend(hand);
   }else if(ts-lastSeen>190){
    hand=null;pinched=false;if(source==='hand')end();
   }
   repaint();
  }
 }catch{stopCamera();say('O rastreamento parou. Tente ligar a câmera de novo ou use toque/mouse.');return;}
 frame=requestAnimationFrame(drawCamera);
}
$('camera').onclick=async()=>{
 if(stream){stopCamera();say('Câmera desligada. Você pode desenhar com toque ou mouse.');return;}
 if(!navigator.mediaDevices?.getUserMedia){say('A câmera precisa de HTTPS ou localhost. Use toque ou mouse por enquanto.');return;}
 // Unlock Web Audio on the same user click, before the browser permission awaits.
 if(liveOn){try{unlockAudio().catch(()=>{});}catch{}}
 const attempt=++session;$('camera').disabled=true;say('Aguardando permissão da câmera…');
 try{
  const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
  if(attempt!==session){s.getTracks().forEach(t=>t.stop());return;}
  stream=s;video.srcObject=s;await video.play();
  if(attempt!==session)return;
  if(!model){
   say('Carregando o rastreador de mãos…');
   const {FilesetResolver,HandLandmarker}=await import(cdn+'/vision_bundle.mjs');
   const fs=await FilesetResolver.forVisionTasks(cdn+'/wasm');
   model=await HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:modelUrl,delegate:'CPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.5});
  }
  if(attempt!==session)return;
  stage.classList.add('live');$('camera').textContent='Desligar câmera';$('camera').disabled=false;drawGuide();
  say('Câmera ativa. Faça uma pinça para tocar e solte para silenciar.');frame=requestAnimationFrame(drawCamera);
 }catch(e){
  if(attempt!==session)return;stopCamera();
  say(e.name==='NotAllowedError'?'Sem permissão para a câmera. Libere-a no navegador ou desenhe com toque/mouse.':e.name==='NotFoundError'?'Nenhuma câmera encontrada. Use toque ou mouse.':'Não consegui iniciar a câmera ou carregar o modelo. Verifique a conexão ou use toque/mouse.');
 }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&source)end();});
window.addEventListener('pagehide',()=>{silenceLive();stopCamera();stop();});
repaint();
