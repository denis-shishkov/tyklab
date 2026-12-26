import {courses} from './curriculum.js'
import {instrument,mini} from './minilabs.js'
import assert from 'node:assert/strict'
const unique=new Set(),titles=new Set(),secondary=new Set()
let count=0,probes=0
for(const c of Object.values(courses).filter(c=>c.grade<9)){
 for(const {id} of c.all){
  const m=instrument(id)
  count++
  assert(m?.title&&m.note&&mini(id).includes('miniScene'),id)
  if(unique.has(id))continue
  unique.add(id);titles.add(m.title)
  const [a,b,s,v]=m.range,ys=m.b?[m.b[2],m.b[5],m.b[3]]:[undefined]
  function probe(x,y){
   const res=m.run?.(x,y)||[m.draw(x)]
   if(m.run)assert(res[1]!=null&&res[2]!=null,id)
   assert(res[0].length>70&&!/NaN|undefined|Infinity|<script/.test(res.join()),id+' '+x+' '+y)
   if(res[3])assert(res[3].length===2&&res[3].every(Number.isFinite),id)
   probes++;return res.join()
  }
  const middle=m.b?m.b[5]:undefined
  assert(new Set([a,v,b,a+s].map(x=>probe(x,middle))).size>1,id)
  for(let i=0;i<=Math.round((b-a)/s);i++)for(const y of ys)probe(+(a+i*s).toFixed(6),y)
  if(m.b){
   secondary.add(id)
   const [, ,l,h,step]=m.b
   for(let j=0;j<=Math.round((h-l)/step);j++)probe(v,+(l+j*step).toFixed(6))
   assert([a,v,b].some(x=>probe(x,l)!==probe(x,h)),id+' second')
  }
 }
}
assert.equal(count,282);assert.equal(unique.size,171)
function read(id,x,y){return instrument(id).run(x,y).slice(1,3).join(' ')}
const examples=[
 ['t15',7,7,'Путь 14 м Сдвиг 0 м'],['t24',-10,2,'Опора 0 Н'],['t26',-5,5,'Равновесие'],['t39',-5,4,'50 Дж'],
 ['t40',20,200,'4 Дж'],['t47',6,2,'8 л'],['t49',3,40,'Баланс'],['p18',1050,0,'10,5 Н'],['p14',4,50,'8 см'],['p11',12,360,'100 кПа'],['p22',150,0,'80 %'],
 ['a9',.1,70,'10 °C'],['a11',200,100,'0 °C'],['a12',75,95,'Кипение'],['a15',30,1,'30 Дж'],['a21',3,1,'10 Н/Кл'],['a29',6,12,'0,5 А'],['a32',3,1,'Ток 0 А'],['a34',4,4,'0 мкТл'],['b48',30,2,'19,5°'],['b51',-3,0,'На сетчатке'],['b50',30,15,'Резко']]
for(const [id,x,y,ans] of examples)assert(read(id,x,y).includes(ans),id+' '+read(id,x,y))
console.log({count,unique:unique.size,models:titles.size,twoControls:secondary.size,probes,examples:examples.length})
