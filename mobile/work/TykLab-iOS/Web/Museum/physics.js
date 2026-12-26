export const worlds={earth:['Земля',9.81],moon:['Луна',1.62],mars:['Марс',3.71],saturn:['Сатурн',10.44],jupiter:['Юпитер',24.79]};
export const example=()=>({L:1,M:1,A:30,world:'earth'});
export const rad=Math.PI/180;
export function motion(p,offset=0){
 const g=worlds[p.world][1], amp=p.A*rad;
 // Complete elliptic integral using arithmetic-geometric mean.
 let x=1,y=Math.cos(amp/2);
 for(let i=0;i<6;i++) [x,y]=[(x+y)/2,Math.sqrt(x*y)];
 const small=2*Math.PI*Math.sqrt(p.L/g),T=small/x;
 // One high-resolution, periodic RK4 trajectory. No accumulated error across cycles.
 const n=1024, dt=T/n, a=t=>-g*Math.sin(t)/p.L;
 let th=amp,v=0;
 const angles=new Float64Array(n+1),omega=new Float64Array(n+1);
 for(let i=0;i<n;i++){
  angles[i]=th;omega[i]=v;
  const k1=a(th),u2=v+dt*k1/2,k2=a(th+dt*v/2),u3=v+dt*k2/2,k3=a(th+dt*u2/2),u4=v+dt*k3,k4=a(th+dt*u3);
  th+=dt*(v+2*u2+2*u3+u4)/6;
  v+=dt*(k1+2*k2+2*k3+k4)/6;
 }
 angles[n]=amp;
 function at(t){
  t+=offset;
  let index=(((t%T)+T)%T)*n/T,i=Math.min(n-1,Math.floor(index)),f=index-i;
  let angle=angles[i]*(1-f)+angles[i+1]*f, speed=omega[i]*(1-f)+omega[i+1]*f;
  return {angle,speed,tension:p.M*(g*Math.cos(angle)+p.L*speed**2),weight:p.M*g}
 }
 return {T,small,g,at,phase:t=>((t+offset)%T+T)%T/T}
}
export const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function clean(p){
 const q=example();
 for(const [k,min,max,steps] of [['L',.25,2.5,20],['M',.1,10,10],['A',-65,65,1]]){
  if(Number.isFinite(p[k])) q[k]=Math.round(clamp(p[k],min,max)*steps)/steps;
 }
 if(Object.hasOwn(worlds,p.world))q.world=p.world;
 return q;
}

// Preserve the point in the cycle. The frequency may change at this instant.
// Holding the bob directly defines a new turning point, without rewinding the clock.
export function retune(s,params,held=-1){
 const next=params.map(clean);
 const models=next.map((p,i)=>{
  const prior=s.m[i]||s.m[0];
  const phase=held===i||!prior?0:prior.phase(s.t);
  const model=motion(p);
  return phase===0&&s.t===0?model:motion(p,phase*model.T-s.t);
 });
 s.p=next;s.m=models;s.active=Math.min(s.active,next.length-1);
 if(next.length===1)for(const r of s.history)for(const k of ['angles','velocity','kinetic','potential','total'])r[k].length=1;
 record(s);
}
export function record(s){
 const point={t:s.t,angles:[],velocity:[],kinetic:[],potential:[],total:[]};
 s.m.forEach((m,i)=>{
  const {angle,speed}=m.at(s.t),{M,L}=s.p[i],v=Math.abs(speed*L);
  const K=M*v*v/2,U=M*m.g*L*(1-Math.cos(angle));
  point.angles.push(angle/rad);point.velocity.push(v);
  point.kinetic.push(K);point.potential.push(U);point.total.push(K+U)
 });
 const h=s.history;
 if(h.at(-1)?.t===s.t||h.length>1&&s.t-h.at(-2).t<.012)h.pop();
 h.push(point);
 while(h[0].t<s.t-10)h.shift();
}
