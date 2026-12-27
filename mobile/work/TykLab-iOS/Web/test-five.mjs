import assert from 'node:assert/strict'
import {models, fresh, rod, heat, ice, vision, lamps, circuit} from './five-model.js'
import {topics,order} from './five-topics.js'
import {art} from './five-art.js'
const near=(x,y)=>assert(Math.abs(x-y)<1e-8, x+' vs '+y)
for(const p of [100,150,200]){
 const state=t=>ice({p,t})
 near(state(0).temp,-10)
 near(state(2100/p).temp,0)
 near(state(18800/p).water,50)
 near(state(35500/p).water,100)
 near(state(39700/p).temp,10)
 for(let t=0;t<=43000/p;t+=.25){
  const a=state(t)
  near(p*t,210*(10+Math.min(a.temp,0))+334*a.water+420*Math.max(0,a.temp))
  if(a.water>0&&a.water<100)near(a.temp,0)
 }
}
for(let t=0;t<=240;t++){
 const a=heat({t,side:0}),b=heat({t,side:1})
 for(const {avg,up,down,copper,glass} of [a,b]){
  near(420*(up+down-40),60*t)
  near((up+down)/2,avg)
  assert(copper>=glass-1e-8&&copper<=80&&glass>=20)
 }
 assert(a.down>=a.up&&b.up>=b.down&&a.down-a.up<=b.up-b.down+1e-8)
}
near(rod(240,0,.00011),80)
for(const r of [6,12,24])for(let u=0;u<=12;u+=.5){
 const a=circuit({r,u,on:true})
 near(a.i*r,u);near(a.w,u*a.i);near(circuit({r,u,on:false}).i,0)
 for(let off=0;off<4;off++){
  const q=lamps({off,u})
  near(q.s*u,2*q.ps);near(q.total*u,q.pa+q.pb)
  if(off)near(q.s,0)
  else near(q.pa,4*q.ps)
 }
}
for(const error of [3,0,-2])for(const nearDist of [0,1,2,4]){
 const a=vision({error,near:nearDist,glasses:-error,focus:nearDist})
 near(a.plane,20);near(a.blur,0)
}
for(const k of order){
 assert(topics[k].videos.every(([clip,offset])=>/^[\w-]{11}$/.test(clip)&&Number.isInteger(offset)))
 for(const t of [0,120,200]){
  const s={...fresh(k),t}
  assert(!/NaN|undefined|Infinity/.test(art(k,s)))
  assert(Object.values(models[k](s)).every(Number.isFinite))
 }
}
console.log('5 lessons: phase changes, energy, heat transport, currents, optics OK')
