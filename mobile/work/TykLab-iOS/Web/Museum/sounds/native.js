// Some WebKit hosts expose HTML media playback but have no AudioContext.
// Keep the same timing and mixer settings, using a small pool of WAV players.
function carrier(){
 const wav=new Uint8Array(44+2*24000),view=new DataView(wav.buffer);
 const ascii=(offset,s)=>[...s].forEach((ch,i)=>view.setUint8(offset+i,ch.charCodeAt(0)));
 ascii(0,'RIFF');ascii(8,'WAVEfmt ');ascii(36,'data');
 for(const [a,n] of [[4,wav.length-8],[16,16],[24,24000],[28,48000],[40,wav.length-44]])view.setUint32(a,n,true);
 for(const [a,n] of [[20,1],[22,1],[32,2],[34,16]])view.setUint16(a,n,true);
 for(let i=0;i<24000;i++)view.setInt16(44+2*i,Math.round(7500*Math.sin(2*Math.PI*340*i/24000)),true);
 return wav
}
export function nativePlayer(assets,prefs,onFailure){
 let duck=1;
 const pool=[],url={};
 for(const [k,data] of Object.entries({...assets,tone:carrier()}))url[k]=URL.createObjectURL(new Blob([data],{type:'audio/wav'}));
 function volume(a){
  const level=prefs.muted?0:prefs[a.bus]*.007*a.base*duck;
  a.el.volume=Math.min(1,level);a.el.muted=level<.00001
 }
 function play(bus,name,gain,speed=1,loop=false){
  let a=pool.find(a=>!a.active);
  if(!a){
   if(pool.length>=9)return;
   a={el:new Audio()};pool.push(a);
   a.el.onended=()=>{a.active=false};
   a.el.onerror=()=>{a.active=false;if(a.el.error?.code===4)onFailure()}
  }
  const el=a.el;
  Object.assign(a,{base:gain,bus,active:true});el.src=url[name];el.loop=loop;
  volume(a);el.preservesPitch=false;el.playbackRate=Math.max(.5,Math.min(2,speed));
  const token=a.token={};el.play()?.catch(err=>{if(a.token===token){a.active=false;if(err.name==='NotSupportedError')onFailure()}});
  return a
 }
 const stop=a=>{if(a?.active){a.el.pause();a.active=false}};
 return {
  refresh(level){duck=level;for(const a of pool)if(a.active){if(prefs.muted||!prefs[a.bus])stop(a);else volume(a)}},
  stop(bus){for(const a of pool)if(!bus||a.bus===bus)stop(a)},
  effect(bus,name,gain,speed){
   const key=['splash','drip','bubble'].includes(name)?'splash':
    ['clack','impact','switch','fit','spring','shutter','pluck','breakaway'].includes(name)?'clack':'tap';
   play(bus,key,gain*(name==='detent'?.22:.68),speed*(name==='detent'?1.5:name==='impact'?.6:1))
  },
  tone(q){
   const a=play('lab','tone',q.level,q.tone/340,true);
   return {stop:()=>stop(a),change(next){
    if(!a?.active)return;
    a.base=next.level;volume(a);a.el.playbackRate=next.tone/340
   }}
  }
 }
}
