import assert from 'node:assert/strict'
import {motion,paper,trace,tick,initial,place,measureSchool} from './school-model.js'
import {schoolExample} from './school-math.js'
const s=initial()
for (const nSheets of [10,20,50,100]){
 const {d,error}=paper({...s,nSheets})
 assert(Math.abs(d-s.thickness)<=error)
 assert.equal(error,0.5/nSheets)
}
for(const step of [1,2,5]){
 const a={...s,step}
 place(a,'left',11);place(a,'right',48)
 assert(Math.abs(measureSchool('scale',a).values[1]-37)<=step)
 place(a,'left',70);place(a,'right',-2)
 assert.equal(a.right-a.left,step)
}
assert.deepEqual(motion({...s,t:2.5}),{x:5,distance:4,v:0})
assert.deepEqual(motion({...s,t:4.5}),{x:3,distance:6,v:-2})
trace(s,0,2,5);trace(s,2,3,5);trace(s,3,6,1)
assert.deepEqual(s.points,[1,3,5,5,3.5,2.5,1])
s.playing=true
const rows=[]
for(let t=0;t<=6;t++){
 rows.push({source:'Стенд',values:measureSchool('robot',s).values})
 for(let i=0;i<60;i++)tick(s,1/60)
}
assert.deepEqual(rows.at(-1).values,[6,1,-1.5,8,0])
assert(!s.playing&&s.finished)
assert.match(schoolExample('robot',rows),/−1,5 м/)
assert.equal(schoolExample('stack',[{source:'Вручную',values:[1]}]),'')
console.log('OK: ruler bounds, paper uncertainty, robot interpolation, direction and distance, sample calculations')
