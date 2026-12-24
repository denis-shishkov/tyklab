// The same terrestrial gravity acts in both chambers. SI units, downward positive.
export const g=9.81;
export const setup=()=>({height:5,density:100,area:80,force:false,trace:true,graph:false});
export const limits={height:[1,15],density:[0,100],area:[10,120]};
export function validateChamber(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw Error('chamber');
 const patch={};
 for(const [k,v] of Object.entries(input)){
  if(Object.hasOwn(limits,k)){
   const [lo,hi]=limits[k];
   if(!Number.isInteger(v)||v<lo||v>hi)throw Error('range')
  }else if(!['force','trace','graph','freeze'].includes(k)||typeof v!=='boolean')throw Error('field');
  patch[k]=v
 }
 return patch
}
export function properties(p,i){
 const feather=i%2===1,m=feather?.002:5,area=feather?p.area/10000:.0095;
 const rho=i<2?1.2*p.density/100:0,cd=feather?1.2:.47;
 return {m,rho,cd,area,k:.5*rho*cd*area/m}
}
// Exact solution of v' = g − k v² for constant k, also valid after
// changing the density with a speed above the new terminal speed.
export function travel(body,dt,k){
 const {d,v}=body;
 if(k===0)return {d:d+dt*(v+.5*g*dt),v:v+g*dt};
 const terminal=Math.sqrt(g/k),a=dt*Math.sqrt(g*k),q=v/terminal,t=Math.tanh(a);
 const log=Math.log1p(2*Math.sinh(a/2)**2+q*Math.sinh(a));
 return {d:d+log/k,v:terminal*(q+t)/(1+q*t)}
}
function impact(body,height,k,upper){
 if(height<=body.d)return 0;
 if(!k)return 2*(height-body.d)/(Math.sqrt(body.v**2+2*g*(height-body.d))+body.v);
 let lo=0,hi=upper;
 for(let j=0;j<48;j++){
  const t=(lo+hi)/2;
  if(travel(body,t,k).d<height)lo=t;else hi=t
 }
 return hi
}
export function forecast(p,i){
 const {k}=properties(p,i);
 return impact({d:0,v:0},p.height,k,25)
}
function sample(s){
 const entry={t:s.t,heights:s.bodies.map(b=>b.landed===null?s.p.height-b.d:0)};
 const a=s.samples;
 if(a.length>1&&s.t-a.at(-2).t<.025)a.pop();
 a.push(entry)
}
export function resetDrop(s){
 Object.assign(s,{bodies:Array.from({length:4},()=>({d:0,v:0,landed:null})),t:0,playing:false,
  finished:false,changed:false,guess:null,samples:[],frozen:false});
 sample(s)
}
export function chamber(){
 const state={p:setup(),rate:.5};resetDrop(state);return state
}
export function advanceDrop(s,dt){
 if(s.finished||dt<=0)return;
 s.bodies=s.bodies.map((b,i)=>{
  if(b.landed!==null)return b;
  const {k}=properties(s.p,i),next=travel(b,dt,k);
  if(next.d<s.p.height-1e-10)return {...next,landed:null};
  const stop=impact(b,s.p.height,k,dt);
  return {...travel(b,stop,k),d:s.p.height,landed:s.t+stop}
 });
 s.finished=s.bodies.every(b=>b.landed!==null);
 s.t=s.finished?Math.max(...s.bodies.map(b=>b.landed)):s.t+dt;
 if(s.finished)s.playing=false;
 sample(s)
}
export function tune(s,input){
 const {freeze,...patch}=validateChamber(input);
 const changed=['height','density','area'].some(k=>k in patch&&patch[k]!==s.p[k]);
 s.p={...s.p,...patch};
 if(changed){
  if(s.finished||!s.t)resetDrop(s);
  else{
   s.changed=true;
   for(const b of s.bodies)if(b.landed===null&&b.d>=s.p.height){b.d=s.p.height;b.landed=s.t}
   s.finished=s.bodies.every(b=>b.landed!==null);
   if(s.finished)s.playing=false;
   sample(s)
  }
 }
 if(freeze){
  if(s.bodies[2].landed!==null)resetDrop(s);
  advanceDrop(s,impact(s.bodies[2],s.p.height,0));
  s.playing=false;s.frozen=true
 }
}
