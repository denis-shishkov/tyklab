import {nativePlayer} from './sounds/native.js';
import tap from './sounds/tap.wav';
import clack from './sounds/clack.wav';
import splash from './sounds/splash.wav';
import {readSound,soundEvents,trackDrag} from './stands/sound-events.js';
const $=id=>document.getElementById(id);
const key='tyklab-sound-v1';
const bounded=(x,min,max)=>Math.max(min,Math.min(x,max));

export function installSound(){
 const prefs={muted:false,ui:35,lab:45};
 try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.muted===true)prefs.muted=true;
  for(const k of ['ui','lab'])if(Number.isFinite(saved?.[k]))prefs[k]=bounded(saved[k],0,100)
 }catch{}
 const Audio=window.AudioContext||window.webkitAudioContext;
 const canPlay=!!document.createElement('audio').canPlayType?.('audio/wav');
 const native=!Audio&&canPlay?nativePlayer({tap,clack,splash},prefs,unavailable):null;
 const panel=$('soundPanel'),buttons=[$('soundMute'),$('stageMute')].filter(Boolean),dialog=$('dialog')||$('modal');
 let duck=1,ctx,buses,noise,bed,mic,timeout,previous,ready=false,failed=!Audio&&!native;
 const buffers={},playing=new Set(),recent=new Map();
 function enabled(bus){return !failed&&!prefs.muted&&prefs[bus]>0&&!document.hidden}
 function dim(){return failed||prefs.muted||!prefs.ui&&!prefs.lab}
 function ramp(param,target,tc=.012){
  if(param.value!==target)param.setTargetAtTime(target,ctx.currentTime,tc)
 }
 function update(){
  for(const b of buttons){
   b.classList.toggle('quiet',dim());b.disabled=failed;
   b.setAttribute('aria-label',b.title=failed?'Звук недоступен':dim()?'Включить звук':'Выключить звук')
  }
  $('soundState').textContent=failed?'Звук недоступен в этом браузере':dim()?'Звук выключен':'Звук включён';
  for(const k of ['ui','lab']){
   $('level-'+k).value=prefs[k];$('value-'+k).textContent=prefs[k]+'%';
   $('level-'+k).disabled=failed;
   if(buses)ramp(buses[k].gain,enabled(k)?prefs[k]*.007*duck:0)
  }
  native?.refresh(duck);
  if(!enabled('lab'))stopMic();
  micLabel()
 }
 function save(){try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}update()}
 function unavailable(){if(!failed){failed=true;hush();update()}}
 function wake(){
  if(dim()||document.hidden)return;
  if(native){ready=true;return}
  try{
   if(!ctx){
    ctx=new Audio({latencyHint:'interactive'});
    const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.ratio.value=8;
    compressor.attack.value=.002;compressor.release.value=.12;compressor.connect(ctx.destination);
    buses={};
    for(const k of ['ui','lab']){
     const bus=buses[k]=ctx.createGain();bus.gain.value=prefs[k]*.007*duck;bus.connect(compressor)
    }
    // Local, mono PCM16 assets. Decode synchronously for the very first tap.
    for(const [name,data] of Object.entries({tap,clack,splash})){
     const wav=new DataView(data.buffer,data.byteOffset,data.byteLength);
     const buf=buffers[name]=ctx.createBuffer(1,(data.length-44)/2,wav.getUint32(24,true)),out=buf.getChannelData(0);
     for(let i=0;i<out.length;i++)out[i]=wav.getInt16(44+2*i,true)/32768
    }
    noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
    const out=noise.getChannelData(0);
    for(let i=0;i<out.length;i++)out[i]=Math.random()*2-1;
    ready=true
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
  }catch{unavailable()}
 }
 function voice(bus,source,gain,pan=0){
  const level=ctx.createGain();level.gain.value=gain;
  let end=level;
  if(pan&&ctx.createStereoPanner){
   const stereo=ctx.createStereoPanner();stereo.pan.value=pan;level.connect(stereo);end=stereo
  }
  end.connect(buses[bus]);
  const v={bus,source,level};
  playing.add(v);source.onended=()=>{playing.delete(v);source.disconnect();level.disconnect();if(end!==level)end.disconnect()};
  return v
 }
 function fade(v){
  if(!v||v.fading)return;
  if(native){v.stop();return}
  v.fading=true;
  v.level.gain.cancelScheduledValues(ctx.currentTime);
  v.level.gain.setTargetAtTime(0,ctx.currentTime,.006);
  v.source.stop(ctx.currentTime+.04)
 }
 function effect(bus,name,gain=1,speed=1,pan=0){
  if(!ready||!enabled(bus)||playing.size>18)return;
  const now=native?performance.now()/1000:ctx.currentTime,k=bus+name+pan;
  if(now-(recent.get(k)??-1)<(name==='detent'?.075:name==='bubble'?.13:.045))return;
  recent.set(k,now);
  if(native){native.effect(bus,name,gain,speed);return}
  const clip=(which,g,r=1,delay=0,offset=0,length)=>{
   const src=ctx.createBufferSource();src.buffer=buffers[which];src.playbackRate.value=r*speed;
   const v=voice(bus,src,g*gain,pan);src.connect(v.level);
   if(length){
    const t=now+delay+length/(speed*r);
    v.level.gain.setValueAtTime(g*gain,Math.max(now,t-.04));v.level.gain.linearRampToValueAtTime(0,t);
    src.start(now+delay,offset,length)
   }else src.start(now+delay,offset)
  };
  const ping=(from,to,seconds,g,delay=0)=>{
   const src=ctx.createOscillator(),t=now+delay;
   src.frequency.setValueAtTime(from*speed,t);src.frequency.exponentialRampToValueAtTime(to*speed,t+seconds);
   const v=voice(bus,src,0,pan);src.connect(v.level);
   v.level.gain.setValueAtTime(0,t);v.level.gain.linearRampToValueAtTime(g*gain,t+.005);
   v.level.gain.exponentialRampToValueAtTime(.00005,t+seconds);
   src.start(t);src.stop(t+seconds+.005)
  };
  const puff=(freq,secs,g)=>{
   const src=ctx.createBufferSource();src.buffer=noise;
   const v=voice(bus,src,0,pan),filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq*speed;
   src.connect(filter);filter.connect(v.level);
   v.level.gain.linearRampToValueAtTime(g*gain,now+.017);
   v.level.gain.exponentialRampToValueAtTime(.0001,now+secs);
   src.start(now);src.stop(now+secs)
  };
  switch(name){
   case 'tap':clip('tap',.68);break;
   case 'nav':clip('tap',.45,.82);ping(430,640,.095,.15);break;
   case 'detent':clip('tap',.24,1.63);break;
   case 'save':ping(540,980,.17,.22);clip('clack',.3,1.12);break;
   case 'reply':ping(620,770,.14,.15);break;
   case 'play':clip('tap',.52);ping(320,530,.115,.18);break;
   case 'pause':clip('tap',.43,.93);ping(505,300,.11,.14);break;
   case 'tick':clip('tap',.68,.78);ping(550,530,.068,.12);break;
   case 'fit':clip('clack',.68,.8);clip('tap',.46,.82,.055);break;
   case 'shutter':clip('clack',.7,1.21);clip('tap',.52,.62,.084);puff(1800,.13,.26);break;
   case 'switch':clip('tap',.85,.86);clip('clack',.49,1.33,.038);break;
   case 'probe':ping(860,860,.095,.18);break;
   case 'scan':ping(488,1050,.28,.18);break;
   case 'spring':clip('clack',.44,.85);ping(405,287,.29,.17);ping(840,602,.19,.09);break;
   case 'impact':clip('clack',.72,.73);ping(165,64,.18,.42);puff(520,.12,.28);break;
   case 'breakaway':puff(720,.28,.42);break;
   case 'pump':puff(2600,.51,.28);clip('tap',.45,.7);break;
   case 'rustle':puff(3400,.21,.23);break;
   case 'pluck':ping(318,277,.42,.28);ping(636,554,.18,.14);break;
   case 'splash':clip('splash',.84);break;
   case 'bubble':clip('splash',.65,1.25,0,.005,.14);break;
   case 'drip':clip('splash',.62,1.3,0,.455,.23);break;
  }
 }
 function stopMic(){
  clearTimeout(timeout);fade(mic);mic=null;micLabel()
 }
 function micLabel(){
  const button=$('listenWave');
  if(!button)return;
  const label=mic?'Остановить звук':enabled('lab')?'Слушать 8 с':'Включить и слушать 8 с';
  if(button.textContent!==label)button.textContent=label;
  button.setAttribute('aria-pressed',String(!!mic));
  if(failed){button.disabled=true;button.textContent='Звук недоступен'}
 }
 function listen(){
  if(mic){stopMic();return}
  if(!previous?.tone||failed)return;
  if(!enabled('lab')){prefs.muted=false;prefs.lab||=45;save()}
  wake();if(!ready)return;
  if(native){mic=native.tone(previous);timeout=setTimeout(stopMic,8000);micLabel();return}
  const osc=ctx.createOscillator();osc.frequency.value=previous.tone;
  mic=voice('lab',osc,0);osc.connect(mic.level);osc.start();
  ramp(mic.level.gain,.23*previous.level);
  const handle=mic;
  osc.stop(ctx.currentTime+8.05);
  timeout=setTimeout(()=>{if(handle===mic)stopMic()},8000);micLabel()
 }
 function texture(q){
  if(native)return;
  const power=q.run&&(q.slide||q.roll||q.sand||q.heat);
  if(!ready||!enabled('lab')||!power){
   fade(bed);bed=null;return
  }
  if(!bed){
   const src=ctx.createBufferSource();src.loop=true;src.buffer=noise;
   bed=voice('lab',src,0);
   const filter=bed.filter=ctx.createBiquadFilter();
   filter.type='bandpass';filter.Q.value=1.3;src.connect(filter);filter.connect(bed.level);src.start()
  }
  const freq=q.sand?4200:q.heat?840:q.slide?[1050,2500,510][q.surface]:180+220*q.roll;
  const level=q.sand?.022*q.sand:q.heat?.055*q.heat:q.slide?.16*Math.sqrt(q.slide):.15*Math.sqrt(q.roll);
  ramp(bed.filter.frequency,freq*Math.sqrt(q.rate),.04);
  ramp(bed.level.gain,level,.035)
 }
 function leave(){
  previous=null;stopMic();bed=null;native?.stop('lab');
  for(const v of playing)if(v.bus==='lab')fade(v)
 }
 function updateScene(id,s){
  if(failed){micLabel();return}
  const q=readSound(id,s);
  if(previous&&q.key!==previous.key)leave();
  if(!document.hidden&&!dialog.open){
   if(ready&&enabled('lab'))for(const e of soundEvents(previous,q))effect('lab',e.name,e.gain,e.speed,e.pan);
   texture(q);
   if(native&&mic&&q.tone)mic.change(q);
   else if(mic&&q.tone){ramp(mic.source.frequency,q.tone);ramp(mic.level.gain,.23*q.level)}
  }
  if(q.tone&&!previous?.tone)micLabel();
  previous=q
 }

 function mute(){
  if(dim()){prefs.muted=false;if(!prefs.ui&&!prefs.lab){prefs.ui=35;prefs.lab=45}}
  else prefs.muted=true;
  save();
  if(prefs.muted){fade(bed);bed=null;for(const v of playing)fade(v)}
  else{wake();effect(prefs.ui?'ui':'lab',prefs.ui?'nav':'tick')}
 }
 for(const b of buttons)b.onclick=mute;
 for(const k of ['ui','lab']){
  const el=$('level-'+k);
  el.oninput=()=>{
   prefs[k]=+el.value;if(prefs[k])prefs.muted=false;
   save();wake();
   if(!prefs[k])for(const v of playing)if(v.bus===k)fade(v);
   if(k==='lab'&&!prefs.lab)bed=null
  };
  el.onchange=()=>effect(k,k==='ui'?'tap':'fit')
 }
 function open(on){
  panel.hidden=!on;$('soundSettings').setAttribute('aria-expanded',String(on));
  if(on)$('level-ui').focus({preventScroll:true})
 }
 $('soundSettings').onclick=()=>open(panel.hidden);
 $('soundClose').onclick=()=>{open(false);$('soundSettings').focus()};
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!panel.hidden){open(false);$('soundSettings').focus()}
  if(!e.repeat&&['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key))wake()
 },true);
 function detent(fraction){
  if(!mic)effect('ui','detent',1,.84+bounded(fraction,0,1)*.34)
 }
 const hasLabSound=k=>['power','bulb','sockets','load','red','green','blue','link','parallel'].includes(k);
 const feedback={
  tap(key){
   wake();
   if(!mic&&!(enabled('lab')&&hasLabSound(key)))effect('ui','tap')
  },
  drag(x,y){
   feedback.tap();
   return trackDrag(detent,x,y)
  },
  range(value,min,max){
   const fraction=v=>(v-min)/(max-min||1);
   const move=feedback.drag(fraction(value));
   return v=>move(fraction(v))
  }
 };
 document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#soundControls'))open(false);
  if(e.target.closest('#labStage,#imBefore,input[type=range]'))wake()
 },true);
 document.addEventListener('click',e=>{
  const b=e.target.closest('button, a[href], summary, input[type=checkbox],input[type=radio]');
  if(!b||b.disabled||b.closest('#soundControls,#stageMute'))return;
  if(b.id==='listenWave'){listen();return}
  wake();
  if(mic&&b.closest('#editorDock,#labStage'))return;
  if(b.dataset.do==='photo'){effect('lab','shutter');return}
  if(b.dataset.do==='focus'||b.dataset.porro){effect('lab','fit',.7,1.3);return}
  if(b.matches('[data-add],[data-color],[data-op=set]')&&enabled('lab')&&
    (b.hasAttribute('data-add')||b.hasAttribute('data-color')||hasLabSound(b.dataset.key)))return;
  const name=b.matches('a')?'nav':b.matches('#play,[data-op=start],[data-action=play]')?
   previous?.run?'pause':'play':b.matches('.save,[data-op=save],[data-op=mark],[data-op=ease]')?'save':'tap';
  effect('ui',name)
 },true);
 document.addEventListener('input',e=>{
  const el=e.target;
  if(el.type!=='range'||el.closest('#soundPanel')||mic)return;
  const fraction=(+el.value-Number(el.min||0))/(+el.max-Number(el.min||0)||1);
  detent(fraction)
 },true);
 function hush(){
  native?.stop();stopMic();bed=null;
  for(const v of playing)fade(v)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush();else micLabel()});
 window.addEventListener('pagehide',hush);
 new MutationObserver(()=>{if(dialog.open)hush()}).observe(dialog,{attributes:true,attributeFilter:['open']});
 update();
 function restore(){
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(saved&&typeof saved.muted==='boolean'){
    prefs.muted=saved.muted;
    for(const k of ['ui','lab'])if(Number.isFinite(saved[k]))prefs[k]=bounded(saved[k],0,100);
    update()
   }
  }catch{}
 }
 window.addEventListener('storage',e=>{if(e.key===key)restore()});
 return {leave,restore,feedback,muted:()=>prefs.muted||(!prefs.ui&&!prefs.lab),duck(factor){duck=factor;if(duck<1)stopMic();update()},updateScene(id,s){try{updateScene(id,s)}catch{unavailable()}},reply(){effect('ui','reply')}}
}
