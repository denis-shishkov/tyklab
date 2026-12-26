// SI units. Fixed-step RK4 for the full nonlinear pendulum equation.
export const rad = Math.PI / 180, dt = 1 / 240
export function period(L,g,deg) {
  // K(sin(theta/2)) = pi / (2 AGM(1, cos(theta/2))).
  let a = 1, b = Math.cos(deg * rad / 2)
  for(let i=0;i<6;i++) [a,b]=[(a+b)/2, Math.sqrt(a*b)]
  return 2*Math.PI*Math.sqrt(L/g)/a
}
export function pendulum(p) {
  return {x:p.angle*rad,w:0,t:0,mark:0,side:Math.sign(p.angle),measured:0,cycles:0}
}
export function retune(s,old,p) {
  // Retune at identical phase and amplitude, starting a fresh timing interval.
  if(p.g!==old.g || p.L!==old.L) {
    s.w*=Math.sqrt((p.g/p.L)/(old.g/old.L))
    s.mark=null
    s.measured=s.cycles=0
  }
}
export function swing(s,p,h=dt){
  const k=-p.g/p.L, a=x=>k*Math.sin(x), {x,w}=s
  const k1=a(x), w2=w+k1*h/2, k2=a(x+w*h/2)
  const w3=w+k2*h/2,k3=a(x+w2*h/2),w4=w+k3*h,k4=a(x+w3*h)
  s.x=x+h/6*(w+2*w2+2*w3+w4)
  s.w=w+h/6*(k1+2*k2+2*k3+k4)
  // Interpolate a zero of angular velocity on the original side.
  if(w*s.side>0 && s.w*s.side<=0){
    const t=s.t+h*w/(w-s.w)
    if(s.mark!==null){s.measured=t-s.mark;s.cycles++}
    s.mark=t
  }
  s.t+=h
}
export function bobEnergy(s,p){
  const v=s.w*p.L
  return {v,ke:p.m*v*v/2,pe:p.m*p.g*p.L*2*Math.sin(s.x/2)**2}
}
export const width=1.16, edge=3.12
export function carts(p){
  return {x:p.startA,y:p.startB,v:p.u,z:p.b,t:0,hit:null,done:false}
}
export function impact({m,n,e},u,b) {
  const j=(1+e)*(u-b)*m*n/(m+n)
  return [u-j/m,b+j/n]
}
export function travel(s,p,h=dt) {
  if(s.done)return
  function move(t){s.x+=s.v*t;s.y+=s.z*t;s.t+=t}
  if(s.hit===null && s.v>s.z){
    const until=Math.max(0,(s.y-s.x-width)/(s.v-s.z))
    if(until<=h){
      move(until)
      s.hit=s.t
      ;[s.v,s.z]=impact(p,s.v,s.z)
      h-=until
    }
  }
  let end=Infinity
  if(s.v<0)end=Math.min(end,(-edge-s.x)/s.v)
  if(s.z>0)end=Math.min(end,(edge-s.y)/s.z)
  if(s.hit!==null)end=Math.min(end,s.hit+2.5-s.t)
  move(Math.max(0,Math.min(end,h)))
  if(end<=h)s.done=true
}
