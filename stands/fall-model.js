import {worlds} from '../physics.js';

export const ranges={height:[1,30,1],vx:[-20,20,.5],down:[-20,20,.5],massA:[.1,10,.1],massB:[.1,10,.1]};
export const defaults=()=>({height:10,vx:8,down:0,massA:1,massB:1,world:'earth',air:false});
export const bullet=()=>({...defaults(),bullet:true,height:2,vx:300,massA:.01,massB:.01});
export const drag=.35; // linear resistance, kg/s
export function validateFall(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('invalid fall settings');
 const result={};
 for(const [key,value] of Object.entries(input)){
  if(key==='world'&&typeof value==='string'&&Object.hasOwn(worlds,value)||
     key==='air'&&typeof value==='boolean')result[key]=value;
  else if(Object.hasOwn(ranges,key)){
   const [min,max,step]=ranges[key];
   if(!Number.isFinite(value)||value<min||value>max||Math.abs(value/step-Math.round(value/step))>1e-7)throw Error('invalid fall value');
   result[key]=value;
  }else throw Error('unknown fall parameter');
 }
 return result;
}
export function initial(p,i){
 return {x:0,d:0,vx:i?p.vx:0,vy:i?p.down:0,landed:null};
}
export function coefficients(p,i){
 const mass=i?p.massB:p.massA;
 return {g:worlds[p.world][1],k:p.air?drag/mass:0,mass};
}
// Positive y points down. Integrate exactly on each interval of constant settings.
export function flight(b,dt,{g,k}){
 const u=k?-Math.expm1(-k*dt)/k:dt;
 const v=k?(dt-u)/k:dt*dt/2;
 return {x:b.x+b.vx*u,d:b.d+b.vy*u+g*v,vx:b.vx*Math.exp(-k*dt),vy:b.vy*Math.exp(-k*dt)+g*u,landed:null};
}
export function remaining(b,p,i){
 const h=p.height-b.d,{g,k}=coefficients(p,i);
 if(h<=0||b.landed!==null)return 0;
 if(!k&&b.vy<0)return (Math.sqrt(b.vy*b.vy+2*g*h)-b.vy)/g;
 if(!k)return 2*h/(Math.sqrt(b.vy*b.vy+2*g*h)+b.vy);
 let lo=0,hi=1;
 while(flight(b,hi,{g,k}).d<p.height)hi*=2;
 for(let j=0;j<44;j++){
  const t=(lo+hi)/2;
  if(flight(b,t,{g,k}).d<p.height)lo=t;else hi=t;
 }
 return hi;
}
export function launch(p=defaults()){
 const balls=[initial(p,0),initial(p,1)];
 return {p,balls,t:0,extent:0,finished:false,pending:false,history:[{t:0,balls,height:p.height}],changed:false};
}
function sample(s){
 const record={t:s.t,balls:s.balls,height:s.p.height};
 // Rate changes and very high frame rates must not grow the trace indefinitely.
 if(s.history.length>1&&s.t-s.history.at(-2).t<.016)s.history.pop();
 s.history.push(record);
 if(s.history.length>2400)s.history.splice(1,1);
}
export function adjust(s,patch){
 const before=s.p;
 const p={...before,...validateFall(patch)};
 if(Object.keys(p).every(k=>p[k]===before[k]))return;
 s.p=p;
 if(s.finished){s.pending=true;return}
 s.changed ||= s.t>0;
 s.balls=s.balls.map((b,i)=>{
  if(b.landed!==null)return b;
  const next={...b};
  if(i&&p.vx!==before.vx)next.vx=p.vx;
  if(i&&p.down!==before.down)next.vy+=p.down-before.down;
  if(next.d>=p.height)return {...next,d:p.height,landed:s.t};
  return next;
 });
 s.finished=s.balls.every(b=>b.landed!==null);
 if(s.finished)s.playing=false;
 if(s.t===0)s.history=[];
 sample(s);
}
export function step(s,dt){
 if(s.finished||dt<=0)return;
 s.balls=s.balls.map((b,i)=>{
  if(b.landed!==null)return b;
  const c=coefficients(s.p,i),next=flight(b,dt,c);
  if(next.d<s.p.height)return next;
  const stop=remaining(b,s.p,i);
  return {...flight(b,stop,c),d:s.p.height,landed:s.t+stop};
 });
 s.finished=s.balls.every(b=>b.landed!==null);
 if(s.finished)s.playing=false;
 s.t=s.finished?Math.max(...s.balls.map(b=>b.landed)):s.t+dt;
 sample(s);
}
export const prediction=p=>[0,1].map(i=>remaining(initial(p,i),p,i));
