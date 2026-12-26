import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {signedPhysics} from './mobile-forces.mjs'
import {pair,chute,film,flightPages,initialFlight,measurement,fpsList,seek,model} from './flight-model.js'
let count=0
function check(value,msg){assert(value,msg);count++}
function near(a,b,tol=1e-8){check(Math.abs(a-b)<tol,a+' vs '+b)}
for(const [angle,lower,diff] of [[125,-60,.1],[8,-4,.1],[125,-60,0]]){
 const rows=pair({angle,lower,diff})
 for(const {ea,eb,A,B,gap} of rows){
  near(ea,rows[0].ea,.00002);near(eb,rows[0].eb,.00002)
  for(const [x,y,a,b] of [A,B]){
   near(Math.hypot(x,y),1);near(Math.hypot(x-a,y-b),1)
  }
  if(!diff)near(gap,0)
 }
 if(diff)check(angle===125?rows[360].gap>1:rows[360].gap<.001)
}
for(const height of [1,3.4,5,8])for(const fps of fpsList){
 const p={height,fps},{zero,last}=film(p,0)
 const r=film(p,last/fps,zero,last)
 check(r.correct&&r.valid&&r.dt<r.landing&&r.landing-r.dt<=1/fps)
 check(r.y(last)<height);near(r.y(last+1),height);near(r.y(zero),0)
 near(r.estimate,2*height/r.dt**2);check(r.error>0)
 check(!film(p,0,last,zero).valid)
}
for(const mass of [50,75,100])for(const area of [10,24,40])for(const open of [2,7,12]){
 const p={mass,area,open}
 const at=t=>chute(p,t),h=.00001
 near(at(open-h).v,at(open+h).v,.00021)
 for(let i=1;i<200;i++){
  const t=i/10,r=at(t)
  near(r.weight-r.drag,r.a*mass)
  near((at(t+h).v-at(t-h).v)/(2*h),r.a,.0001)
  near((at(t+h).d-at(t-h).d)/(2*h),r.v,.0001)
  check(r.v>0)
 }
 check(at(open+1.25).a<0)
 near(at(20).v,at(20).after,.0005)
}
for(const {id} of flightPages){
 const s=initialFlight(id);seek(s,50);near(s.t,model(s).end)
 const r=measurement(s);check(r.values.every(Number.isFinite));near(r.values.length,r.labels.length)
}
const res=await build({entryPoints:['Museum/stands/tour-model.js'],bundle:true,format:'esm',write:false,plugins:[signedPhysics]})
const {create,step,setValue,restart}=await import('data:text/javascript;base64,'+Buffer.from(res.outputFiles[0].contents).toString('base64'))
const tape=create(15)
step(tape,2.1);setValue(tape,'belt',2);step(tape,4.2)
near(tape.steps[4].t,2*Math.PI/Math.sqrt(9.81),.0001)
near(tape.steps[4].d*2,tape.steps[8].d,.0001)
for(const length of [.6,1,1.4]){
 const s=create(16);setValue(s,'length',length)
 const second=()=>.5*((length*s.w)**2+9.81*length*s.ang2**2)
 const total=()=>.5*(s.v*s.v+9.81*s.ang**2+(s.ang-length*s.ang2)**2)+second()
 const initial=total()
 step(s,10);near(initial,total(),.0001)
 const captured=second();setValue(s,'link',0);step(s,3);near(second(),captured,.0001)
 restart(s);step(s,4);near(second(),0)
}
let gap=-1
for(const air of [0,1,2]){
 const s=create(19);setValue(s,'air',air);step(s,2)
 const [a,b]=s.fall.bodies
 near(a.d,5,1e-6);check(a.d-b.d>gap);gap=a.d-b.d
 if(!air)near(gap,0)
}
console.log('Flight and pendulums OK:',count)
