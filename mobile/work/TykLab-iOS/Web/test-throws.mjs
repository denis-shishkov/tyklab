import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {signedPhysics} from './mobile-forces.mjs'
import {arc,target,pool,series,cradle,spacing,length,radius,initialThrow,model,measurement,throwPages,seek} from './throws-model.js'
let count=0
function check(value,msg){assert(value,msg);count++}
function near(a,b,tol=1e-8){check(Math.abs(a-b)<tol,a+' vs '+b)}
for(const speed of [10,16,20,24])for(let a=10;a<=80;a++){
 const x=arc(speed,a),y=arc(speed,90-a),d=arc(speed,a,.35)
 near(x.range,y.range)
 near(x.range,speed**2*Math.sin(a*Math.PI/90)/9.81)
 near(d.at(d.time)[1],0);near(x.at(x.time)[1],0)
 check(d.range<x.range&&d.time<x.time)
 check(d.at(d.time/2)[1]>0)
}
for(const height of [4,6,8])for(let speed=5;speed<=24;speed++){
 const p={height,speed,delta:0}
 const m=target(p,10),r=target({...p,zero:true},m.end)
 near(m.x,r.x);near(r.y-m.y,m.drop);near(r.h-m.h,m.drop)
 check(m.hit===(Math.hypot(10,height)/speed<=Math.sqrt(2*height/9.81)))
 if(m.hit)near(m.y,m.h)
 check(target({...p,zero:true},10).hit)
}
const samples=Array.from({length:100},(_,i)=>[i%2?-1:1,0])
for(const n of [5,100])for(const noise of [0,1,2]){
 const s=series({noise,jitter:0,bias:0},samples,n)
 const L=arc(16-noise,35).range,H=arc(16+noise,35).range
 near(s.mean,(L*Math.floor(n/2)+H*Math.ceil(n/2))/n)
 near(s.bins.reduce((a,b)=>a+b),n)
 near(s.sigma,(H-L)*Math.sqrt(Math.floor(n/2)*Math.ceil(n/2))/n)
}
for(const speed of [.5,1,1.8,2])for(let offset=-95;offset<=95;offset++){
 const p={speed,offset},m=pool(p,10),{A,B}=m
 near(A.vx+B.vx,speed);near(A.vz+B.vz,0)
 near(A.v**2+B.v**2,speed**2);near(A.vx*B.vx+A.vz*B.vz,0)
 near(Math.hypot(A.x-B.x,A.z-B.z),.086)
 near(pool(p,0).A.now[0],m.start)
 check(m.end>m.contact&&Number.isFinite(m.end))
 if(Math.abs(offset)===76)near(m.sunk,2)
 if(!offset)near(A.v,0)
}
for(const count of [1,2])for(const middle of [100,300,400])for(const angle of [10,24,32]){
 const rows=cradle({count,middle,angle})
 near(rows[0].energy,.1*count*length*9.81*(1-Math.cos(angle*Math.PI/180)))
 rows.forEach(({q,energy,initial},n)=>{
  check(energy>0&&energy<=initial+1e-7)
  if(n)check(energy<=rows[n-1].energy+1e-7)
  for(let i=1;i<q.length;i++){
   const dx=spacing+length*(Math.sin(q[i])-Math.sin(q[i-1])),dy=length*(Math.cos(q[i])-Math.cos(q[i-1]))
   check(Math.hypot(dx,dy)>2*radius-1e-6)
  }
 })
 if(middle===100)near(rows[79].q.filter(v=>v>angle*Math.PI/360).length,count)
 if(middle===300&&count===2)check(rows[79].q[4]-rows[79].q[3]>.06)
}
const res=await build({entryPoints:['Museum/stands/tour-model.js'],bundle:true,format:'esm',write:false,plugins:[signedPhysics]})
const {create,impact}=await import('data:text/javascript;base64,'+Buffer.from(res.outputFiles[0].contents).toString('base64'))
for(const mass of [1,2,4,5])for(const speed of [1,2,3,4])for(const elastic of [0,1,2]){
 const s=create(24);Object.assign(s.p,{mass,speed,elastic});s.v1=speed;impact(s)
 near(2*s.v1+mass*s.v2,2*speed);near(s.v2-s.v1,speed*elastic/2)
 near(speed**2-s.v1**2-mass*s.v2**2/2,mass/(2+mass)*(1-(elastic/2)**2)*speed**2)
}
for(const {id} of throwPages){
 const s=initialThrow(id);seek(s,99);near(s.t,model(s).end)
 const row=measurement(s);check(row.values.every(Number.isFinite));near(row.values.length,row.labels.length)
}
console.log('Throws and collisions OK:',count)
