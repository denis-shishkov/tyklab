import assert from 'node:assert/strict'
import {optics,route} from './optic-topics.js'
import {initial,solve,panels,relay,bend,shadow,imageAt,power} from './optic-model.js'
import {draw} from './optic-art.js'
import {explain} from './optic-explain.js'
const near=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' ≠ '+y)
assert.equal(route.length,12)
let n=0
for(const id of route){
 const s=initial(id),t=optics[id]
 assert(t.guess[t.correct]&&t.check[1][t.check[2]])
 assert(/^[a-zA-Z0-9_-]{11}$/.test(t.videos[0][0]))
 const goals=new Set()
 function test(i){
  if(i<panels[id].length){
   const c=panels[id][i]
   for(let j=c.min??0;j<=(c.max??c.options.length-1);j+=c.step??1){
    s[c.key]=j;test(i+1)
   }
   return
  }
  n++
  const p=solve(id,s)
  for(const [j,g] of t.goals.entries())if(g[1](s,p,[50,25,-20]))goals.add(j)
  const art=draw(id,s,p)
  assert(!/NaN|undefined|Infinity/.test(art+JSON.stringify(explain(id,s,p))),id+' '+JSON.stringify(s))
  if(id==='b50'&&s.u!==10){
   // The two actual SVG rays must intersect at the signed image coordinates.
   const rays=Array.from(art.matchAll(/<line x1="199" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)" stroke="#69eff5"/g))
   assert.equal(rays.length,2)
   for(const [,y,X,Y] of rays)near(+y+(Y-y)*p.v*4.36/(X-199),119-14*p.m)
  }
  if(id==='b55'){
   near((p.y-182)*Math.cos(s.b*Math.PI/180),(p.x-150)*Math.sin(s.b*Math.PI/180))
   near(p.out,2*(s.b-s.a))
  }
 }
 test(0)
 assert.equal(goals.size,t.goals.length,id)
}
assert.equal(imageAt(10,30),15)
assert.equal(imageAt(10,20),20)
assert.equal(imageAt(10,10),Infinity)
assert.equal(imageAt(10,8),-40)
assert.equal(power(25),4)
assert.equal(power(-20),-5)
near(bend(30,1,1.5),19.47122063449069)
assert.equal(bend(42,1.5,1),null)
assert(bend(42,4/3,1)<90)
assert.equal(shadow(12,20).umbra,6)
assert.equal(shadow(12,20).partial,24)
assert(relay(45,45).ok&&!relay(50,45).ok)
assert(solve('eye',{mode:0,near:1,g:-3,acc:4}).sharp)
assert.equal(solve('z23',{target:2,v:80,ap:1}).blur.toFixed(2),'1.00')
console.log('Optics 23:',n,'instrument settings, ray intersections and numerical controls OK')
