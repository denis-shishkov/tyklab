import './test-curriculum.mjs'
import './test-school.mjs'
import './test-motion.mjs'
import './test-elastic.mjs'
import './test-flight.mjs'
import './test-throws.mjs'
import './test-exhibits.mjs'
import './test-range.mjs'
import assert from 'node:assert/strict'
import {dt,swing,pendulum,period,bobEnergy,retune,impact,travel,carts,width,edge} from './physics.js'
let errT=0,errE=0,errP=0,count=0
for(const L of [.6,1.25,1.6])for(const angle of [-65,-5,1,38,65])for(const g of [1.62,3.71,9.81]){
 const p={L,angle,g,m:1.75},s=pendulum(p),E=bobEnergy(s,p).pe,T=period(L,g,angle)
 for(let i=0;i<10.1*T/dt;i++){
   swing(s,p)
   const {ke,pe}=bobEnergy(s,p)
   errE=Math.max(errE,Math.abs((ke+pe)/E-1))
 }
 assert.equal(s.cycles,10)
 errT=Math.max(errT,Math.abs(s.measured-T))
 const q={...p,g:9.81,L:.85}
 retune(s,p,q)
 const d=bobEnergy(s,q)
 assert.ok(Math.abs(d.ke+d.pe-bobEnergy(pendulum(q),q).pe)<1e-7)
}
assert.ok(errT<1e-6 && errE<1e-7)
assert.deepEqual(impact({m:1,n:1,e:1},2,0),[0,2])
for(let m of [.5,1,3])for(let n of [.5,1,3])for(let e of [0,.3,.85,1])for(let u of [.2,1.5,2])for(let b of [-2,-.5,0]){
 const p={m,n,e,u,b,startA:-2,startB:1.8},s=carts(p)
 for(let i=0;i<5000 && !s.done;i++){
   travel(s,p)
   assert.ok(s.y-s.x>=width-1e-10 && s.x>=-edge-1e-10 && s.y<=edge+1e-10)
 }
 assert.ok(s.done && s.hit!==null)
 assert.ok(Math.abs(s.hit-(p.startB-p.startA-width)/(u-b))<1e-9)
 errP=Math.max(errP,Math.abs(m*s.v+n*s.z-m*u-n*b))
 assert.ok(Math.abs(s.z-s.v-e*(u-b))<1e-10)
 assert.ok(Math.abs((m*u*u+n*b*b-m*s.v*s.v-n*s.z*s.z)/2-m*n/(m+n)*(1-e*e)*(u-b)**2/2)<1e-10)
 count++
}
assert.ok(errP<1e-10)
console.log({pendulums:45,errT,errE,collisions:count,errP})

import {sample,flight} from './mechanics.js'
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' vs '+b)
let extra=0
for(const g of [1.62,3.71,9.81])for(const h of [3,10,20])for(const u of [0,5,10])for(const b of [0,3,6]){
 const p={g,h,u,b},s=sample(2,p,99)
 near(g*s.A**2/2,h);near(b*s.B+g*s.B**2/2,h);near(s.distance,u*s.B)
 assert(s.done && s.B<=s.A && !s.x && !s.y);extra++
}
for(const g of [1.62,3.71,9.81])for(const m of [.25,.5,1])for(const k of [15,25,60])for(const amp of [-15,0,15]){
 const p={g,m,k,amp},s=sample(3,p)
 near(k*s.eq,m*g);near(s.x-s.eq,amp/100)
 const q=sample(3,p,s.period/4)
 near(q.x,s.eq);near(m*q.v**2,k*(amp/100)**2);near(sample(3,p,s.period).x,s.x);extra++
}
for(const m of [.5,1,3])for(const F of [0,.1,1.5,4])for(const u of [0,1,2])for(const start of [-2.95,2.45]){
 const s=sample(4,{m,F,u,start},100)
 if(F||u){assert(s.done);near(s.x,2.95);near(.5*m*(s.v*s.v-u*u),F*s.distance)}else near(s.x,start)
 extra++
}
console.log({extra})
