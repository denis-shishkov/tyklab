import * as T from 'three'
import {R,halfX,halfZ,radius,spacing,length} from './throws-model.js'
import {nice as f} from './motion-art.js'
const sun='#ffb357',sky='#66dfff',mint='#84eed0',white='#eff8ff',mid='#a8bfd9'
let studio
function setup(){
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context)return
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,12)
 const key=new T.DirectionalLight('#fff0d6',2.4),rim=new T.DirectionalLight('#82cdff',2.3)
 key.position.set(-1.5,4,3);rim.position.set(1,1,-2)
 scene.add(key,rim,new T.HemisphereLight('#f0f8ff','#446487',1.8))
 const forms=[new T.BoxGeometry(),new T.SphereGeometry(1,32,24),new T.CylinderGeometry(1,1,1,32)]
 const up=new T.Vector3(0,1,0),pool=[],mats=new Map()
 let k=0
 function object(type,pos,size,color){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:type===1?.24:.48,metalness:type===1?.35:.08}))
  if(!pool[k]){pool[k]=new T.Mesh();scene.add(pool[k])}
  const o=pool[k++];o.visible=true;o.geometry=forms[type];o.material=mats.get(color)
  o.position.set(...pos);o.scale.set(...size);o.rotation.set(0,0,0);return o
 }
 function rod(a,b,r,c){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a))
  const o=object(2,a.map((x,i)=>(x+b[i])/2),[r,v.length(),r],c)
  o.quaternion.setFromUnitVectors(up,v.normalize())
 }
 return {object,rod,camera,begin(){k=0},render(g){
  for(let i=k;i<pool.length;i++)pool[i].visible=false
  const w=Math.min(1536,g.canvas.width)
  if(canvas.width!==w)renderer.setSize(w,w*.5,false)
  renderer.render(scene,camera);g.drawImage(canvas,0,29,640,320)
 }}
}
export function space(s,m,{g,box,line,text,dot}){
 if(studio===undefined)studio=setup()||null
 const pool=s.id==='pool',W=pool?1.96:1.04,H=W/2,center=pool?0:.196
 const camera=studio?.camera
 if(camera){
  Object.assign(camera,{left:-W/2,right:W/2,top:H/2,bottom:-H/2});camera.updateProjectionMatrix()
  camera.position.set(4*Math.sin(s.az)*Math.cos(s.tilt),center+4*Math.sin(s.tilt),4*Math.cos(s.az)*Math.cos(s.tilt))
  camera.lookAt(0,center,0);camera.updateMatrixWorld();studio.begin()
 }
 const pos=(x,y,z)=>{
  if(!camera)return [320+x*640/W,189+(pool?z:center-y)*640/W]
  const v=new T.Vector3(x,y,z).project(camera)
  return [320+320*v.x,189-160*v.y]
 }
 const mesh=(...args)=>studio?.object(...args),rod=(...args)=>studio?.rod(...args)
 const arrow=(x,y,a,b,col)=>{
  const t=Math.atan2(b-y,a-x)
  if(Math.hypot(a-x,b-y)<4)return
  line(x,y,a,b,col,3)
  for(const d of [-.5,.5])line(a,b,a-10*Math.cos(t+d),b-10*Math.sin(t+d),col,3)
 }
 if(pool){
  mesh(0,[0,-.055,0],[1.28,.074,.88],'#173a53')
  mesh(0,[0,-.01,0],[1.22,.02,.82],'#11645d')
  for(const sign of [-1,1]){
   mesh(0,[0,.016,sign*.41],[1.11,.04,.04],'#21877d')
   mesh(0,[sign*.61,.016,0],[.04,.04,.69],'#21877d')
   for(const z of [-halfZ,halfZ]){
    mesh(2,[sign*halfX,.018,z],[.071,.024,.071],'#071326')
   }
  }
  if(!studio){
   box(106,48,428,282,10,'#14645b')
   for(const z of [-halfZ,halfZ])for(const x of [-halfX,halfX])dot(...pos(x,0,z),22,'#061321')
  }
  for(const [q,col] of [[m.A,white],[m.B,sun]]){
   const [x,z]=q.now
   if(!q.sunk){
    if(studio){mesh(1,[x,R,z],[R,R,R],col);mesh(2,[x,.002,z],[R,.002,R],'#0c4844')}
    else dot(...pos(x,R,z),16,col)
   }
  }
  studio?.render(g)
  g.setLineDash([6,6])
  line(...pos(m.start,R,m.A.z),...pos(m.A.x,R,m.A.z),white,2)
  for(const [q,col] of [[m.A,sky],[m.B,sun]]){
   if(q.v>0)line(...pos(q.x,R,q.z),...pos(q.x+q.vx*q.time,R,q.z+q.vz*q.time),col,2)
  }
  g.setLineDash([])
  text('А  '+f(m.A.v)+' м/с',24,29,sky,21,'left')
  text('Б  '+f(m.B.v)+' м/с',321,29,sun,21)
  text(m.after?'После удара':'Прогноз',567,29,mid,17,'right')
  box(12,344,616,68,12,'#071625')
  text(m.A.v?'Угол 90°':'А стоит',31,375,white,22,'left')
  text('p = pₐ + pᵦ',30,401,mid,18,'left')
  const dx=100*m.A.vx/s.p.speed,dz=100*m.A.vz/s.p.speed,y=378-dz/2
  arrow(226,y,326,y,mint)
  arrow(226,y,226+dx,y+dz,sky);arrow(226+dx,y+dz,326,y,sun)
  text('В лузах  '+m.sunk+' / 2',603,385,mint,22,'right')
 }else{
  const c=s.p.middle===100?white:sun
  for(const z of [-.097,.097]){
   rod([-.442,.4,z],[.442,.4,z],.009,'#b3cde3')
   for(const x of [-.43,.43])rod([x,.4,z],[x,-.054,z],.007,'#7399b7')
  }
  mesh(0,[0,-.065,0],[.88,.022,.28],'#254567')
  const centers=m.q.map((a,i)=>{
   const x=(i-2)*spacing,bob=[x+length*Math.sin(a),length*(1-Math.cos(a)),0]
   const col=i===2?c:i<s.p.count?sky:white
   for(const z of [-.097,.097])rod([x,length,z],bob,.0017,'#adcee9')
   mesh(1,bob,[radius,radius,radius],col)
   if(!studio){
    const p=pos(...bob);line(...pos(x,length,0),...p,mid,2);dot(...p,24,col)
   }
   return pos(...bob)
  })
  studio?.render(g)
  text('Центр  '+s.p.middle+' г',23,30,c,23,'left')
  text(f(s.t)+' с',551,30,mint,22,'right')
  if(!s.playing&&!s.t)text('↔',centers[0][0],centers[0][1]+49,sky,28)
  box(12,345,616,68,12,'#071625')
  text('Энергия  '+f(m.energy,3)+' Дж',26,372,white,21,'left')
  text(f(100*m.energy/m.initial,1)+' %',608,372,mint,20,'right')
  line(35,393,605,393,'#3b516c',6);line(35,393,35+s.t*142.5,393,mint,6)
  dot(35+s.t*142.5,393,8,mint)
 }
}
