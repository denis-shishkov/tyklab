import {labs} from './exhibits.js'
import {create,update,read,seek,duration,equation,measure} from './exhibit.js'
import assert from 'node:assert/strict'
let seed=35,cases=0
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
function numeric(...args){assert(!args.some(x=>typeof x==='number'&&!Number.isFinite(x)),args.join(' '))}
const k={label:numeric,line:numeric,dot:numeric,arrow:numeric,ball:numeric,box:numeric,bar:numeric,ring:numeric,text:numeric,
 path(pts,...rest){numeric(...rest);for(const q of pts)numeric(...q)},
 graph(fn,...rest){numeric(...rest);for(let i=0;i<=24;i++)numeric(fn(i/24))},
 grad(){return '#606060'},
 g:new Proxy({createRadialGradient:()=>({addColorStop:numeric})},{get:(target,k)=>k in target?target[k]:numeric}),
 space(draw){draw({sphere:numeric,rod:(u,v,...a)=>numeric(...u,...v,...a),block:(q,...a)=>numeric(...q,...a),saturn:numeric,project:q=>q.slice(0,2)})}}
for(const d of labs){
 for(let j=0;j<65;j++){
  const s=create(d)
  const p={}
  for(const [key,a] of Object.entries(d.inputs))p[key]=j<16?(random()<.5?a.min:a.max):a.min+random()*(a.max-a.min)
  update(d,s,p)
  const T=duration(d,s)
  if(d.end)assert(Number.isFinite(T)&&T>0,d.n+' '+T+' '+JSON.stringify(s.p))
  seek(d,s,T*(j%4===0?0:j%4===1?1:random()))
  try{
   const m=read(d,s)
   numeric(...m.out)
   assert(!/NaN|undefined|Infinity/.test(equation(d,measure(d,s).values)))
   d.paint(k,s.p,m.out,s.t,s,m);cases++
  }catch(e){console.error(d.n,s.p,s.t);throw e}
 }
}
console.log('Mixed inputs and render checks',cases)
