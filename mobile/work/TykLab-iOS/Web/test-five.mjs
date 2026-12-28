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
import {touch} from './five-model.js'
import {courses} from './curriculum.js'
import {readFileSync} from 'node:fs'
assert.equal(order.length,10)
for(const name of ['BY8','RU8'])for(const id of order.slice(5)){
 assert(courses[name].all.some(t=>t.id===id))
 const t=topics[id]
 assert.equal(t.hints[t.check[2]],null)
 assert(t.check[1].every((x,i)=>i===t.check[2]||t.hints[i]))
}
for(const f of ['../../TykLab-iOS/TykLab/TykLabApp.swift','../../TykLab-Android/app/src/pilot/java/com/denisshishkov/tyklab/VideoActivity.java']){
 const list=readFileSync(f,'utf8')
 for(const t of Object.values(topics))for(const [id,time] of t.videos)assert(list.includes('"'+id+'-'+time+'"'),id)
}
for(let hot=50;hot<=300;hot+=25)for(let cold=50;cold<=300;cold+=25){
 const a=models.a10({hot,cold})
 near(a.q,4.2*hot*(80-a.temp))
 near(a.temp+models.a10({hot:cold,cold:hot}).temp,100)
 assert(a.temp>20&&a.temp<80)
}
for(const [level,start,limit] of [[0,21,60],[1,63,80],[2,105,100]]){
 for(let t=0;t<=160;t+=.25){
  const a=models.a12({t,level})
  near(a.start,start);near(a.temp,Math.min(50+t*200/420,limit))
  near(420*(a.temp-50)+a.vapor*a.latent,200*t)
  assert.equal(a.vapor>0,t>start)
 }
}
function checkShares(s,n){
 const sum=models.a24(s).total
 for(const [x,y] of [[0,1],[1,2],[0,2]]){
  const c=structuredClone(s)
  touch(c,x,y)
  near(models.a24(c).total,sum);near(c.charges[x],c.charges[y])
  near(c.charges[3-x-y],s.charges[3-x-y])
  if(n>1)checkShares(c,n-1)
 }
}
for(const b of [0,-4])checkShares({charges:[8,b,0],history:[]},3)
for(let pos=0;pos<=10;pos+=.5)for(const area of [.55,1.1]){
 const l=models.a28({pos,right:0,area}),r=models.a28({pos,right:1,area})
 near(l.r+r.r,11/area);near(l.i*6,l.watts+l.i*l.i*l.r)
 near(l.i,models.a28({pos:10-pos,right:1,area}).i)
}
for(let current=-2;current<=2;current+=.5)for(let height=1;height<=5;height++){
 const b=models.a35({current,height,below:0}),c=models.a35({current,height,below:1})
 near(b.angle,-c.angle);near(b.total**2,400+b.east**2)
 near(b.east,-2e-7*current/(height*.01)*1e6)
 near(b.angle,models.a35({current:-current,height,below:1}).angle)
}
near(models.a35({current:2,height:2,below:0}).angle,-45)
console.log('10 lessons: thermal and electrical balances, charge, magnetism, optics, video IDs, BY/RU OK')
