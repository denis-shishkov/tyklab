import {gold,ice,green,white,muted,dark,fmt,range,tau,clamp,read,duration} from './exhibit.js'
import {renderSpace} from './exhibit-space.js'
export function illustrateLab(d,s,k){
 const {g,line,dot,text,box,grad}=k,m=read(d,s),v=m.out
 const path=(pts,c=ice,w=3,dash=[],fill=null)=>{
  if(!pts.length)return
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.lineJoin='round'
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(w)g.stroke();g.setLineDash([])
 }
 const arrow=(x,y,u,b,c=ice,w=4)=>{
  const t=Math.atan2(b-y,u-x)
  if(Math.hypot(u-x,b-y)<4){dot(x,y,3,c);return}
  line(x,y,u,b,c,w)
  for(const a of [-.54,.54])line(u,b,u-12*Math.cos(t+a),b-12*Math.sin(t+a),c,w)
 }
 const ring=(x,y,r,c=muted,w=2,a=0,b=tau)=>{g.beginPath();g.arc(x,y,Math.max(0,r),a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()}
 const ball=(x,y,r,c=gold)=>{dot(x,y,r,grad(x-r,y-r,x+.5*r,y+r,white,c));dot(x-r*.32,y-r*.4,r*.2,'#ffffffaa')}
 const label=(title,x,y,c=white,size=20,width=270)=>{
  g.font='720 '+size+'px Manrope,system-ui'
  text(title,x,y,c,Math.min(size,size*width/Math.max(1,g.measureText(String(title)).width)))
 }
 const graph=(fn,lo,hi,x=55,y=85,w=530,h=181,c=ice,n=150)=>{
  const Y=a=>y+h*(1-clamp((a-lo)/(hi-lo||1)))
  for(let i=0;i<5;i++)line(x,y+h*i/4,x+w,y+h*i/4,'#33506a',1)
  line(x,y,x,y+h,muted);line(x,Y(0),x+w,Y(0),muted)
  path(range(n+1,i=>[x+i*w/n,Y(fn(i/n))]),c,3)
 }
 const bar=(x,y,w,u,c=ice,h=12)=>{box(x,y,w,h,5,'#28435b');if(u>0)box(x,y,w*clamp(u),h,5,c)}
 const space=draw=>renderSpace(s,k,draw)
 g.save();g.beginPath();g.rect(0,0,640,331);g.clip()
 d.paint({...k,path,arrow,ring,ball,label,graph,bar,space},s.p,v,s.t,s,m)
 g.restore()
 const size=Math.min(3,v.length),W=614/size
 for(let i=0;i<size;i++){
  const c=[gold,ice,green][i],x=14+W*i
  box(x,335,W-5,66,12,dark)
  const [name,unit]=d.labels[i].split(', ')
  label(name,x+W/2-2,359,muted,18,W-15)
  const value=d.value?.(i,s,m)??(fmt(v[i],3)+(unit?' '+unit:''))
  label(value,x+W/2-2,389,c,23,W-16)
 }
 if(d.end)bar(19,408,602,s.t/duration(d,s),green,5)
}
