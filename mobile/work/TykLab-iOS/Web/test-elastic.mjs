import assert from 'node:assert/strict'
import {collision,assembly,oscillators,launch,initialElastic,tickElastic,model,measurement,elasticPages,gravity} from './elastic-model.js'
let count=0
function near(x,y){assert(Math.abs(x-y)<1e-8,x+' ≠ '+y);count++}
for(const a of [1,2.5,4,5])for(const b of [.5,1,2.5,4])for(const speed of [1,3,5]){
 const p={a,b,speed},span=collision(p,0).span
 for(let i=0;i<=40;i++){
  const m=collision(p,i*span/20)
  near(m.va*a+m.vb*b,a*speed)
  near(a*m.va*m.va+b*m.vb*m.vb+m.k*m.squeeze*m.squeeze,a*speed*speed)
  near(m.aa*a+m.ab*b,0)
  near(m.squeeze,Math.max(0,m.xa-m.xb))
  if(i===20){near(m.f,m.peak);near(m.va,m.vb)}
 }
}
for(const k of [20,30,60])for(const mass of [100,250,600]){
 const [r,s,t]=[0,1,2].map(layout=>assembly({k,mass,layout}))
 near(r.K,2*s.K);near(t.K,2*r.K);near(r.x,2*t.x);near(2*r.x,s.x)
 near(s.each,t.each*2);near(r.stretch,s.stretch);near(t.each*2,mass*gravity/1000)
}
for(const k of [50,100,200])for(const mass of [100,350,500]){
 const p={k,mass,cm:2},a=launch(p,0)
 near(4*a.E,launch({...p,cm:4},0).E)
 for(let i=0;i<=60;i++){
  const m=launch(p,i*a.end/60)
  near(m.U+m.kinetic,a.E)
  if(i>=20){near(m.force,0);near(m.v,p.cm/100*Math.sqrt(k/(mass/1000)))}
 }
}
for(const length of [.4,.8,1.2])for(const k of [15,25,40]){
 const [a,b]=[250,1000].map(mass=>oscillators({length,k,mass},50))
 near(b.Ts,a.Ts*2);near(a.Tp,b.Tp)
 for(const x of [a,b]){near(x.ts,10*x.Ts);near(x.tp,10*x.Tp);near(x.cs,10);near(x.cp,10)}
}
for(const {id} of elasticPages){
 const s=initialElastic(id)
 if(model(s).end)for(let i=0;i<60*30&&!s.finished;i++)tickElastic(s,s.rate/60)
 assert(s.finished||id==='springs')
 const r=measurement(s);assert(r.values.every(Number.isFinite));near(r.values.length,r.labels.length)
}
console.log('Elastic models OK:',count)
