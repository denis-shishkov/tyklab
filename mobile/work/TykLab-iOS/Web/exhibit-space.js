import * as T from 'three'
let rig
function build(){
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!context)return null
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}),scene=new T.Scene()
 const camera=new T.OrthographicCamera(-320,320,165,-165,1,4000)
 const key=new T.DirectionalLight('#ffefd8',2.2),rim=new T.DirectionalLight('#98ceff',2.1)
 key.position.set(-4,7,5);rim.position.set(1,2,-3)
 scene.add(key,rim,new T.HemisphereLight('#f0f8ff','#718abb',1.8))
 const forms=[new T.BoxGeometry(),new T.SphereGeometry(1,28,18),new T.CylinderGeometry(1,1,1,28),new T.ConeGeometry(1,1,24)]
 // One-dimensional, latitude-dependent colour profile. Shared between frames.
 function planetBands(){
  const profile=['#997e72','#c79e80','#b88e72','#edc788','#ead194','#e7c288','#bd9667','#d6ae77','#ffdb95','#f9d487','#f9d690','#d6b882','#dfb273','#d09f69','#ffe3aa','#e5c785','#c5936e','#93735d']
  const values=new Uint8Array(256*4)
  for(let i=0;i<256;i++){
   const j=i/256*(profile.length-1),k=Math.floor(j)
   const c=new T.Color(profile[k]).lerp(new T.Color(profile[k+1]),j-k)
   c.multiplyScalar(.9+.025*Math.cos(i*.83)+.025*Math.cos(i*1.73)).convertLinearToSRGB()
   values.set([c.r*255,c.g*255,c.b*255,255],i*4)
  }
  const map=new T.DataTexture(values,1,256)
  map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  return new T.MeshStandardMaterial({map,roughness:.8})
 }
 const pool=[],mats=new Map(),up=new T.Vector3(0,1,0)
 let n=0
 const point=([x,y,z=0])=>new T.Vector3(x-320,165-y,z)
 function obj(type,p,size,c,alpha=1){
  const k=c+'-'+alpha
  if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1,roughness:.36,metalness:.18}))
  if(!pool[n]){pool[n]=new T.Mesh();scene.add(pool[n])}
  const o=pool[n++];o.visible=true;o.geometry=forms[type];o.material=mats.get(k)
  o.position.copy(point(p));o.scale.set(...size);o.rotation.set(0,0,0);return o
 }
 const sphere=(p,r,c,a)=>obj(1,p,[r,r,r],c,a)
 let bands
 const saturn=(p,r)=>{
  const o=sphere(p,r,'#e1ac74')
  if(!bands)bands=planetBands()
  o.material=bands;o.scale.y*=.91
 }
 const block=(p,w,h,d,c,a)=>obj(0,p,[w,h,d],c,a)
 function rod(p,q,r,c,type=2){
  const dest=point(q),from=point(p),v=dest.clone().sub(from)
  if(v.length()<.001)return
  const o=obj(type,p,[r,v.length(),r],c)
  o.position.lerp(dest,.5);o.quaternion.setFromUnitVectors(up,v.normalize())
 }
 function project(p){
  const v=point(p).project(camera)
  return [320+320*v.x,165-165*v.y]
 }
 return (s,g,draw)=>{
  n=0
  camera.position.setFromSphericalCoords(1800,Math.PI/2-s.tilt,s.az);camera.lookAt(0,0,0);camera.updateMatrixWorld()
  draw({sphere,rod,block,project,saturn})
  for(let i=n;i<pool.length;i++)pool[i].visible=false
  const w=Math.min(g.canvas.width,1500)
  if(canvas.width!==w)renderer.setSize(w,w*330/640,false)
  renderer.render(scene,camera);g.drawImage(canvas,0,0,640,330)
 }
}
export function renderSpace(s,k,draw){
 if(rig===undefined)rig=build()
 if(rig)return rig(s,k.g,draw)
 draw({saturn:([x,y],r)=>k.dot(x,y,r,'#e1ac74'),sphere:([x,y],r,c)=>k.dot(x,y,r,c),rod:([x,y],[u,v],r,c)=>k.line(x,y,u,v,c,r*2),block:([x,y],w,h,d,c)=>k.box(x-w/2,y-h/2,w,h,4,c),project:p=>p.slice(0,2)})
}
