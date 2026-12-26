import * as T from 'three'
import {model,chute} from './flight-model.js'
import {nice as f} from './motion-art.js'
const sun='#ffb351',sky='#66dfff',mint='#84eed0',paper='#eff8ff',mid='#aac1d9',panel='#09182a',rail='#29405a'
let rig
function buildRig(){
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context)return null
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.5,2.5,2.25,-2.25,.1,30)
 const lamp=new T.DirectionalLight(0xfff2d8,3),rim=new T.DirectionalLight(0x87ceff,2)
 lamp.position.set(-4,7,5);rim.position.set(4,4,-3)
 scene.add(lamp,rim,new T.HemisphereLight(0xfafaff,0x596687,1.9))
 const sph=new T.SphereGeometry(1,28,18),rod=new T.CylinderGeometry(1,1,1,16),up=new T.Vector3(0,1,0)
 function mesh(shape,color,r){
  const o=new T.Mesh(shape,new T.MeshStandardMaterial({color,roughness:.27,metalness:.27}))
  o.scale.set(r,shape===rod?1:r,r);scene.add(o);return o
 }
 const pin=mesh(rod,0xd1e4ff,.09)
 pin.rotation.x=Math.PI/2;pin.scale.y=.74
 const sets=[sun,sky].map(color=>[mesh(rod,color,.032),mesh(sph,color,.117),mesh(rod,color,.032),mesh(sph,color,.16)])
 return {renderer,scene,camera,paint(A,B){
  ;[A,B].forEach(([x,y,u,v],i)=>{
   const [r,a,q,b]=sets[i],z=i?.19:-.19
   a.position.set(x,-y,z);b.position.set(u,-v,z)
   r.position.set(x/2,-y/2,z);q.position.set((x+u)/2,-(y+v)/2,z)
   r.quaternion.setFromUnitVectors(up,new T.Vector3(x,-y,0))
   q.quaternion.setFromUnitVectors(up,new T.Vector3(u-x,y-v,0))
  })
  renderer.render(scene,camera)
 }}
}
export function flightArt(s,{g,box,line,text,dot,grad}){
 const m=model(s),p=s.p
 const path=(pts,color,width=2)=>{
  g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.lineJoin='round';g.stroke()
 }
 const arrow=(x,y,n,col)=>{
  if(Math.abs(n)<.001){dot(x,y,4,col);return}
  const a=Math.sign(n)
  line(x,y,x,y+n,col,5);path([[x-8,y+n-10*a],[x,y+n],[x+8,y+n-10*a]],col,4)
 }
 if(s.id==='chaos'){
  if(rig===undefined)rig=buildRig()
  const z=rig?.camera
  if(z){
   z.position.set(10*Math.sin(s.az)*Math.cos(s.tilt),10*Math.sin(s.tilt),10*Math.cos(s.az)*Math.cos(s.tilt))
   z.lookAt(0,0,0);z.updateMatrixWorld()
  }
  const pos=(x,y,d)=>{
   const v=z?new T.Vector3(x,-y,d).project(z):{x:x/2.5,y:-y/2.25}
   return [320+150*v.x,140-135*v.y]
  }
  for(const [k,d,col] of [['A',-.19,sun],['B',.19,sky]]){
   const tail=s.history.slice(Math.max(0,m.index-150),m.index+1).map(r=>pos(r[k][2],r[k][3],d))
   for(let j=1;j<tail.length;j++){
    g.globalAlpha=.12+.83*j/tail.length;line(...tail[j-1],...tail[j],col,3)
   }
   g.globalAlpha=1
   if(!rig){
    const [x,y,a,b]=m[k]
    path([[320,140],pos(x,y,d),pos(a,b,d)],col,4)
    dot(...pos(x,y,d),7,col);dot(...pos(a,b,d),10,col)
   }
  }
  if(rig){
   const w=Math.min(900,Math.ceil(g.canvas.width*300/640))
   if(rig.renderer.domElement.width!==w)rig.renderer.setSize(w,w*.9,false)
   rig.paint(m.A,m.B);g.drawImage(rig.renderer.domElement,170,5,300,270)
  }
  text('А   '+f(p.angle,1)+'°',22,37,sun,25,'left')
  text('Б   '+f(p.angle+p.diff,1)+'°',22,73,sky,25,'left')
  text(f(s.t)+' с',549,37,paper,24,'right')
  text('Δ '+f(p.diff,1)+'°',549,73,mid,22,'right')
  text('Между концами',616,219,mid,18,'right')
  text(f(m.gap,4)+' м',616,253,mint,26,'right')
  box(12,276,616,134,14,panel)
  const X=t=>58+540*t/16,Y=d=>379-20*d
  for(const d of [0,2,4]){line(58,Y(d),598,Y(d),rail);text(d,39,Y(d)+6,mid,17)}
  for(const t of [0,4,8,12,16])text(t,X(t),401,mid,17)
  text('м',34,291,mid,15);text('с',618,400,mid,16)
  path(s.history.slice(0,m.index+1).map((r,i)=>[X(i/60),Y(r.gap)]),mint,3)
  line(X(s.t),294,X(s.t),379,paper,1);dot(X(s.t),Y(m.gap),5,mint)
  return
 }
 if(s.id==='film'){
  box(17,14,231,300,16,panel)
  const Y=i=>56+226*m.y(i)/p.height
  for(let i=0;i<=10;i++){
   const y=56+22.6*i
   line(91,y,i%5?103:115,y,mid)
   if(!(i%5))text(f(p.height*(1-i/10))+' м',81,y+6,mid,18,'right')
  }
  line(91,56,91,282,mid);line(89,282,227,282,mint,4)
  for(let i=m.zero;i<m.index;i+=Math.max(1,Math.floor(p.fps/10)))dot(164,Y(i)-15,5,'#43759b')
  dot(164,Y(m.index)-15,16,grad(153,Y(m.index)-29,175,Y(m.index),'#ffe7a7','#fa891b'))
  dot(159,Y(m.index)-21,4,paper)
  text('Кадр '+m.index,271,48,paper,29,'left');text(p.fps+' кадр/с',552,46,mid,20,'right')
  const cue=m.index===m.zero?'Отпускание':m.index<m.zero?'Груз закреплён':m.index>m.last?'Касание дна':m.index===m.last?'Последний до касания':'Свободное падение'
  text(cue,271,85,mint,22,'left')
  for(const [x,k,c] of [[270,'A',sun],[448,'B',sky]]){
   box(x,105,162,52,10,panel);text((k==='A'?'А':'Б')+'   '+(s[k]??'—'),x+81,140,c,25)
  }
  text('Δt  '+(m.valid?f(m.dt,4)+' с':'—'),271,200,paper,23,'left')
  text('g ≈ '+(m.valid?f(m.estimate,3)+' м/с²':'?'),271,246,sky,30,'left')
  text(m.valid?'Ошибка  '+f(m.error)+' %':'Выбери два кадра',271,286,mid,21,'left')
  const X=i=>39+562*i/(m.last+1)
  box(16,329,608,79,12,panel)
  for(let i=0;i<=m.last+1;i++)line(X(i),355,X(i),i%5?369:383,rail,p.fps===120?1:3)
  for(const [i,c] of [[m.zero,mid],[m.last,mid],[s.A,sun],[s.B,sky]])if(i!=null)line(X(i),339,X(i),396,c,4)
  dot(X(m.index),364,10,paper);return
 }
 const X=t=>308+292*t/20,Y=v=>348-v*3.1
 box(12,14,236,390,18,grad(0,0,0,410,'#235687','#102844'))
 for(let i=0;i<10;i++){
  const y=20+((i*71+3600-m.d*2)%360),x=i%2?34:210
  line(x,y,x,y+21,'#719bbf',2)
 }
 const y=208
 if(m.deployed){
  const r=(64+p.area*.81)*(.14+.86*Math.sqrt(m.fill))
  for(let i=-1;i<=1;i++)line(130+r*i,120,130,y+4,paper,2)
  g.beginPath();g.ellipse(130,120,r,30+39*m.fill,0,Math.PI,2*Math.PI);g.fillStyle=sun;g.fill()
  g.beginPath();g.ellipse(130,120,r*.39,30+39*m.fill,0,Math.PI,2*Math.PI);g.fillStyle='#ffecbf';g.fill()
 }else box(113,y-38,34,41,9,sun)
 box(100,y,60,44,7,grad(105,y,160,y+44,paper,'#4abfe5'));box(125,y,10,44,1,'#2c779f')
 arrow(59,221,Math.sqrt(m.v)*11,sky)
 arrow(201,221,Math.sign(m.a)*Math.min(89,Math.sqrt(Math.abs(m.a))*18),sun)
 text('v',60,345,sky,28);text('a',200,345,sun,28)
 text(f(s.t,2)+' с',130,382,paper,24)
 text('v  '+f(m.v,1)+' м/с',273,45,sky,27,'left')
 text('a  '+f(m.a,1)+' м/с²',273,85,sun,27,'left')
 text('Сопротивление  '+f(m.drag,0)+' Н',273,123,paper,21,'left')
 text('Сила тяжести  '+f(m.weight,0)+' Н',273,155,mid,21,'left')
 box(261,175,365,229,14,panel)
 for(let v=0;v<=40;v+=20){line(308,Y(v),600,Y(v),rail);text(v,286,Y(v)+6,mid,17)}
 text('м/с',289,202,mid,15)
 for(let i=0;i<=20;i+=5)text(i,X(i),375,mid,17)
 text('с',614,394,mid,16)
 box(X(p.open),193,X(3)-X(0),155,3,'#ffb35118');g.setLineDash([6,5]);line(X(p.open),194,X(p.open),348,sun);line(X(p.open+3),Y(m.after),600,Y(m.after),mint);g.setLineDash([])
 const pts=[]
 for(let i=0;i<s.t*12;i++)pts.push([X(i/12),Y(chute(p,i/12).v)])
 pts.push([X(s.t),Y(m.v)]);path(pts,sky,3);dot(X(s.t),Y(m.v),6,paper)
}
