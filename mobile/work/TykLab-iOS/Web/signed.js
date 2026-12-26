// Applied force is signed. Static and kinetic thresholds are magnitudes.
export function resistance(v,F,limit,kinetic=limit){
 return v?Math.sign(v)*kinetic:Math.abs(F)<=limit?F:Math.sign(F)*kinetic
}
export function slide(c,t,F,m,limit,kinetic=limit){
 // Split exactly at rest, then recompute friction for the remainder.
 function step(dt,a){
  const dx=c.v*dt+a*dt*dt/2
  c.x+=dx;c.pathLength=(c.pathLength||0)+Math.abs(dx);c.v+=a*dt
 }
 const acc=()=>(F-resistance(c.v,F,limit,kinetic))/m
 const a=acc()
 if(c.v*a<0&&-c.v/a<=t+1e-12){
  const h=Math.min(t,-c.v/a)
  step(h,a);c.v=0
  step(t-h,acc())
 }else step(t,a)
}
export function railTime(x,v,a){
 // Earliest contact with either end, including a tangency before a reversal.
 let end=Infinity
 for(const target of [-2.95,2.95]){
  const d=target-x
  if(!d){if((v||a)*target>0)return 0;continue}
  if(!a){if(d*v>0)end=Math.min(end,d/v);continue}
  const disc=v*v+2*a*d
  if(disc < -1e-12)continue
  const root=Math.sqrt(Math.max(0,disc))
  for(const time of [(-v+root)/a,(-v-root)/a])if(time>0)end=Math.min(end,time)
 }
 return end
}
export function rail(p,t,s){
 const start=s.start??p.start??((p.u||p.F)<0?2.85:-2.85),a=p.F/p.m
 const leg=s.leg??{x:start,v:p.u,t:0,path:0}
 const end=leg.t+railTime(leg.x,leg.v,a)
 t=Math.min(t,end)
 const h=t-leg.t,dx=leg.v*h+a*h*h/2,x=leg.x+dx
 const turn=leg.v*a<0?-leg.v/a:Infinity
 const length=h>turn?Math.abs(leg.v*turn)-Math.sign(leg.v)*dx:Math.abs(dx)
 const fanPhase=(leg.phase||0)+Math.sign(p.F)*Math.sqrt(Math.abs(p.F))*h
 Object.assign(s,{fanPhase,leg,t,a,start,end,x,v:Math.abs(leg.v+a*h)<1e-12?0:leg.v+a*h,dx,elapsed:h,distance:leg.path+length,done:t>=end})
}
export function retuneRail(p,s,F){
 p.F=F
 s.leg={x:s.x,v:s.v,t:s.t,path:s.distance,phase:s.fanPhase}
 rail(p,s.t,s)
}
