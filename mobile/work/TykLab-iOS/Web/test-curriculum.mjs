import assert from 'node:assert/strict'
import {courses} from './curriculum.js'
import {practice} from './practice.js'
import labs from './course-labs.js'
import {lessons} from './lessons.js'
import {sequence} from './sequence.js'
assert.equal(lessons.length,52)
assert.equal(practice.length,24)
assert.equal(Object.keys(courses).length,10)
assert.equal(courses.BY7.all.length,68)
assert.equal(courses.RU7.all.length,97)
assert.deepEqual(courses.BY7.all.slice(0,48).map(i=>i.id),[...Array.from({length:42},(_,i)=>'t'+(i+1)),...Array.from({length:6},(_,i)=>'p'+(i+1))])
for(const c of Object.values(courses)){
 assert.equal(c.all.length,new Set(c.all.map(i=>i.id)).size)
 for(const i of c.all){
  assert(sequence.includes(i.exp))
  {
   assert(i.name&&i.task&&i.label&&i.ref)
   if(!i.lab)assert(i.ask&&i.body&&i.hint&&i.choices.length===3&&new Set(i.choices).size===3)
  }
 }
}
const answers=[4,37,35,1.5,4,9,.1,2,8,.3,12,30,5.6,8,5,4,2,10.5,5,-42,40,80,55]
let checks=0
for(const [i,p] of practice.slice(1).entries()){
 const [min,max,step,v]=p.range
 assert(Math.abs(p.calc(v)-answers[i])<1e-8,p.name)
 for(let x=min;x<=max;x+=step){
  assert(Number.isFinite(p.calc(x)),p.name)
  if(i===8)assert(Math.abs(5*(p.calc(x)/4)**2-x)<1e-8)
  if(i===17)assert(Math.abs(100*p.calc(x)-x)<1e-8)
  if(i===21)assert(p.calc(x)<=100)
  checks++
 }
}

const expected=[50,840,0.6,30,14,6,4,2,3,8,80,0.3,8,12,40,75,3,4,10,150,12,13,4,2,Math.PI**2,Math.PI**2,500,1.5,20]
for(const [i,p] of labs.slice(1).entries()){
 const [lo,hi,step,x]=p.range
 assert(Math.abs(p.calc(x)-expected[i])<1e-8,p.name)
 for(let v=lo;v<hi+step/2;v+=step){
  assert(Number.isFinite(p.calc(v)),p.name)
  checks++
 }
}
for(const [grade,n] of [6,7,12,4,6].entries())assert.equal(courses['BY'+(grade+7)].all.filter(i=>i.lab).length,n)
const all=Object.values(courses).flatMap(c=>c.all)
console.log('tracks',Object.keys(courses).length,'items',all.length,'unique',new Set(all.map(i=>i.id)).size,'numeric checks',checks)
