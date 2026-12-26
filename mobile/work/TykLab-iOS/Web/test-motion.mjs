import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {signedPhysics} from './mobile-forces.mjs'
import {startMotion,stateAt,stepMotion,observe,interval} from './motion-model.js'
import {rail,retuneRail,slide} from './signed.js'
let checks=0
const near=(x,y)=>{checks++;assert(Math.abs(x-y)<1e-7,x+' != '+y)}
const result=await build({stdin:{contents:"export * as newton from './Museum/stands/force-model.js';export * as tour from './Museum/stands/tour-model.js';",resolveDir:process.cwd()},bundle:true,format:'esm',write:false,plugins:[signedPhysics]})
const {newton,tour}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
for (const F of [-4,-2,-.1,0,.1,2,4])for(const u of [-2,-1,0,1,2])for(const start of [-2.85,0,2.85])for(const m of [.5,1,3]){
 const s={}
 rail({m,F,u,start},1000,s)
 near(.5*m*(s.v*s.v-u*u),F*(s.x-start))
 if(F||u)near(Math.abs(s.x),2.95)
 assert(s.distance>=Math.abs(s.x-start)-1e-8)
}
const s={},p={m:1,u:0,F:2}
rail(p,1,s);retuneRail(p,s,-1)
near(s.t,1);near(s.v,2);near(s.distance,1)
rail(p,3,s);near(s.v,0);near(s.distance,3)
rail(p,4,s);near(s.v,-1);near(s.distance,3.5);near(s.x-s.start,2.5)
retuneRail(p,s,0);rail(p,5,s);near(s.v,-1);near(s.distance,4.5)
for(const dir of [-1,1]){
 const c={x:0,v:dir*3}
 slide(c,7,0,1,1);near(c.v,0);near(c.x,dir*4.5)
 slide(c,1,-dir,1,1);near(c.v,0)
 const a=newton.create('inertia')
 newton.changeForce(a,{initial:dir*3,thrust:0,drag:1});newton.advance(a,1)
 newton.changeForce(a,{thrust:-dir*3});newton.advance(a,1.5)
 near(a.carts[0].v,-dir*2);near(a.carts[0].x,dir*2);near(a.carts[0].pathLength,4)
 near(newton.forces(a,0).net,-dir*2)
 const t=tour.create(8)
 tour.setValue(t,'pull',dir*12);tour.step(t,1);near(t.v,0)
 tour.setValue(t,'pull',dir*16);tour.step(t,1);near(t.v,dir*2);near(t.x,dir)
 tour.setValue(t,'pull',0);tour.step(t,2);near(t.v,0);near(t.x,dir*2)
 tour.setValue(t,'pull',-dir*16);tour.step(t,1);near(t.v,-dir*2)
 const b=tour.create(9)
 tour.setValue(b,'force',dir*6);tour.step(b,1);near(b.w,dir*3)
 tour.setValue(b,'force',-dir*6);tour.step(b,2);near(b.w,-dir*3)
}
const a=newton.create('interaction')
newton.changeForce(a,{thrust:-6});newton.advance(a,1);near(a.carts[0].v,-3.6);near(a.carts[1].v,1.8)
for(const id of ['chase','strobe','ferry','puck']){
 const s=startMotion(id)
 for(let i=0;i<10&&!s.finished;i++)stepMotion(s,interval(s))
 assert(s.finished&&observe(s).values.every(Number.isFinite))
 const r=stateAt(s)
 if(id==='chase'){near(s.t,6);near(r.x,30);near(r.y,30);s.p.b=s.p.a;assert.equal(stateAt(s).meet,Infinity)}
 if(id==='strobe'){
  const pos=[0,1,2,3].map(t=>stateAt({...s,t}).x)
  for(const i of [1,2,3])near(pos[i]-pos[i-1],(2*i-1)*pos[1])
 }
 if(id==='ferry'){near(r.drift,6);s.p.angle=-30;near(stateAt(s).drift,0);near(stateAt(s).end,8/Math.sqrt(3))}
 if(id==='puck'){near(r.stop,2.5);near(r.x,5.25);near(r.y,18);near(r.v,0);s.p.brake=0;near(stateAt(s).rel,0)}
}
console.log('Motion & signed physics OK:',checks)

const prop={},drive={m:1,F:1,u:0}
rail(drive,.5,prop);near(prop.fanPhase,.5)
retuneRail(drive,prop,-4);near(prop.fanPhase,.5)
rail(drive,.75,prop);near(prop.fanPhase,0)
retuneRail(drive,prop,0);rail(drive,1.25,prop);near(prop.fanPhase,0)
const model=newton.create('acceleration')
newton.advance(model,.25);near(model.fanPhase,.5)
newton.changeForce(model,{thrust:-1});newton.advance(model,.5);near(model.fanPhase,0)
newton.restart(model);near(model.fanPhase,0)
console.log('Rotor continuity, reverse and rest OK')

for(const [floor,limit,slide] of [[0,12,8],[1,4,2],[2,18,14]]){
 const box=tour.create(8)
 tour.setValue(box,'floor',floor)
 box.ramp=true;box.playing=true
 for(let i=0;i<240;i++)tour.step(box,1/60)
 const v=box.v
 for(let i=0;i<70;i++)tour.step(box,1/60)
 assert(v>0&&box.finished)
 near(box.peak,limit);near(tour.forces(box).friction,slide);near(box.v,v)
}
console.log('Ramp OK on all floors')
