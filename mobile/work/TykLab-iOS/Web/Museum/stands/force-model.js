export const laws={inertia:'I · Инерция',acceleration:'II · Ускорение',interaction:'III · Пара сил'};
import {worlds} from '../physics.js';
export const gravity=Object.fromEntries(Object.entries(worlds).map(([k,v])=>[k,v[1]]));
export const limits={mass:[.5,6],massB:[.5,6],thrust:[0,12],drag:[0,6],initial:[0,6],load:[0,2],stiffness:[20,100]};
export function defaults(mode){
 if(mode==='spring')return {mode,stiffness:40,load:.4,world:'earth',damping:true};
 return {mode,mass:1,massB:2,thrust:mode==='inertia'?0:4,drag:0,initial:mode==='inertia'?3:0,compare:mode==='acceleration'}
}
export const impulseTime=.6;
export const equilibrium=p=>p.load*gravity[p.world]/p.stiffness;
// Camera stays fixed throughout the ten-second trial, including live edits.
export function trackRange(p){
 const m=p.compare||p.mode==='interaction'?Math.min(p.mass,p.massB):p.mass;
 if(p.mode==='interaction')return Math.max(2,Math.ceil(p.thrust*impulseTime*(10-impulseTime/2)/m));
 const a=(p.thrust-p.drag)/m,t=a<0?Math.min(10,-p.initial/a):10;
 return Math.max(4,Math.ceil(p.initial*t+a*t*t/2))
}
export function restart(s){
 const p=s.p;
 Object.assign(s,{t:0,x:0,v:0,carts:[{x:0,v:p.initial||0},{x:0,v:p.initial||0}],samples:[],finished:false,playing:false});
 if(p.mode==='spring')s.x=equilibrium(p);
 else s.trackRange=trackRange(p);
 record(s)
}
export function create(mode){
 const s={p:defaults(mode),rate:1,points:[],guess:null};
 restart(s);return s
}
export function forces(s,i){
 const {p,t,carts}=s,m=i?p.massB:p.mass;
 const pair=p.mode==='interaction';
 const thrust=pair?(i?1:-1)*(t<impulseTime?p.thrust:0):p.thrust;
 const drag=pair?0:carts[i].v>0?p.drag:Math.min(p.drag,thrust);
 return {m,thrust,drag,net:thrust-drag,a:(thrust-drag)/m}
}
function record(s){
 const last=s.samples.at(-1);
 if(last&&s.t-last[0]<.04)return;
 s.samples.push([s.t,...s.carts.map(c=>c.v)]);
 if(s.samples.length>360)s.samples.shift()
}
export function advance(s,dt){
 const p=s.p;
 if(p.mode==='spring'){
  if(!p.load){s.x=s.v=0;s.playing=false;return}
  // Exact damped harmonic motion between changes to the controls.
  const omega=Math.sqrt(p.stiffness/p.load),b=p.damping?.22*omega:0,f=Math.sqrt(omega**2-b**2);
  const x0=equilibrium(p),q=s.x-x0,c=Math.cos(f*dt),r=Math.sin(f*dt)/f,decay=Math.exp(-b*dt);
  s.x=x0+decay*(q*c+(s.v+b*q)*r);
  s.v=decay*(s.v*c-(b*s.v+omega**2*q)*r);
  s.t+=dt;
  if(p.damping&&Math.hypot(s.x-x0,s.v/omega)<.00002){s.x=x0;s.v=0;s.playing=false}
  return
 }
 const pair=p.mode==='interaction';
 dt=Math.min(10-s.t,dt);
 const active=pair?Math.max(0,Math.min(dt,impulseTime-s.t)):dt;
 s.carts.forEach((c,i)=>{
  const {a}=forces(s,i);
  const duration=!pair&&a<0?Math.min(active,-c.v/a):active;
  c.x+=c.v*duration+a*duration**2/2;
  c.v+=a*duration;
  if(!pair)c.v=Math.max(0,c.v);
  c.x+=c.v*(dt-duration)
 });
 s.t+=dt;record(s);
 if(s.t>=10){s.finished=true;s.playing=false}
}
export function validateForce(op,kind){
 if(!op||Array.isArray(op)||typeof op!=='object')throw Error('action');
 const allowed=kind==='hooke'?['load','stiffness','damping','world','settle','stretch','mark']:['mode','mass','massB','thrust','drag','initial','compare'];
 const out={};
 for(const [k,v] of Object.entries(op)){
  if(!allowed.includes(k))throw Error('field');
  if(k==='mode'||k==='world'){
   if(typeof v!=='string'||!Object.hasOwn(k==='mode'?laws:gravity,v))throw Error('mode')
  }else if(Object.hasOwn(limits,k)){
   if(!Number.isFinite(v)||v<limits[k][0]||v>limits[k][1])throw Error('range')
  }else if(typeof v!=='boolean')throw Error('flag');
  out[k]=v
 }
 return out
}
export function changeForce(s,action){
 const {settle,stretch,mark,...patch}=validateForce(action,s.p.mode==='spring'?'hooke':'newton');
 const changed=patch.mode&&patch.mode!==s.p.mode;
 const prev=s.p;
 s.p={...(changed?defaults(patch.mode):s.p),...patch};
 if(changed){restart(s);s.guess=null}
 const p=s.p;
 if(p.mode==='spring'){
  if(prev.stiffness!==p.stiffness)s.points=[];
  if(!p.load||settle||mark){s.x=equilibrium(p);s.v=0;s.playing=false}
  else if(stretch){s.x=equilibrium(p)+.1;s.v=0;s.playing=true}
  else if(p.load!==prev.load||p.stiffness!==prev.stiffness||p.world!==prev.world)s.playing=true;
  if(mark){
   const x=equilibrium(p);
   if(!s.points.some(a=>a[0]===x))s.points.push([x,p.stiffness*x])
  }
 }else{
  if(p.mode==='interaction'){p.initial=p.drag=0;p.compare=true}
  if(!s.t){s.trackRange=trackRange(p);s.carts.forEach(c=>c.v=p.initial);s.samples=[];record(s)}
 }
}
