import * as T from 'three';
import {amplitude,bubble} from './tour-model.js';
const gold=0xffa831,blue=0x38ceff,light=0xe3f6ff,metal=0x687e99,dark=0x203044;
let rig;
function setup(){
 const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true});
 if(!context)return false;
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-6,6,3.13,-3.13,.1,80);
 scene.add(new T.HemisphereLight(0xebf8ff,0x88a9df,1.8));
 const key=new T.DirectionalLight(0xfff0cc,2.4),rim=new T.DirectionalLight(0x5eceff,2);
 key.position.set(-4,7,5);rim.position.set(3,3,-4);scene.add(key,rim);
 const grid=new T.GridHelper(16,32,0x448db4,0x244562);grid.position.y=-2.44;scene.add(grid);
 const shapes=[new T.BoxGeometry(),new T.SphereGeometry(1,32,20),new T.CylinderGeometry(1,1,1,32)];
 const pool=[],mats=new Map(),up=new T.Vector3(0,1,0);let used=0;
 function shape(index,x,y,z,w,h,d,col,opacity=1){
  const k=col+'-'+opacity;
  if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:col,metalness:.23,roughness:.36,opacity,transparent:opacity<1,depthWrite:opacity===1}));
  if(!pool[used]){pool[used]=new T.Mesh();scene.add(pool[used])}
  const o=pool[used++];o.geometry=shapes[index];o.material=mats.get(k);o.visible=true;o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,0,0);return o
 }
 const box=(...a)=>shape(0,...a),ball=(x,y,z,r,c,o)=>shape(1,x,y,z,r,r,r,c,o);
 function rod(a,b,r,col,opacity=1){
  const v=new T.Vector3(...b).sub(new T.Vector3(...a));
  const o=shape(2,...a.map((x,i)=>(x+b[i])/2),r,v.length(),r,col,opacity);
  o.quaternion.setFromUnitVectors(up,v.normalize());return o
 }
 return function(s,w,h){
  used=0;
  const {p,n}=s;
  cam.position.set(15*Math.sin(s.az)*Math.cos(s.tilt),15*Math.sin(s.tilt),15*Math.cos(s.az)*Math.cos(s.tilt));cam.lookAt(0,0,0);
  if(n===15||n===16){
   box(0,2.48,0,9,.14,.23,metal);
   for(let x of [-4.3,4.3]){rod([x,-2.36,0],[x,2.5,0],.07,metal);box(x,-2.38,0,1,.1,1.8,metal)}
   function bob(x,L,a,c){const pt=[x+L*Math.sin(a),2.42-L*Math.cos(a),0];rod([x,2.42,0],pt,.022,light);ball(...pt,.28,c);return pt}
   const A=bob(n===15?0:-2,n===15?2.45*p.length:3,s.ang,gold);
   if(n===16){
    let B=bob(2,p.length*3,s.ang2,blue);
    if(p.link){let prev=A;for(let i=1;i<=52;i++){let b=[A[0]+(B[0]-A[0])*i/52,A[1]+(B[1]-A[1])*i/52+.11*Math.sin(i*Math.PI/2),.11*Math.cos(i*Math.PI/2)];rod(prev,b,.025,light);prev=b}}
   }else{
    box(0,-2.13,0,2.9,.15,9,dark);for(let pt of s.path.filter((v,i)=>s.arc-v[0]<16&&i%2===0))ball(2.45*p.length*Math.sin(pt[1]),-2, (s.arc-pt[0])*.25,.045,gold);
    rod(A,[A[0],-2,0],.017,gold)
   }
  }else if(n===24){
   for(let z of [-.49,.49])box(0,-.8,z,10.8,.15,.13,light);
   for(let x of [-4,4])box(x,-1.65,0,.32,1.55,1.32,metal);
   for(let [x,c,m] of [[s.x1,gold,2],[s.x2,blue,p.mass]]){
    x*=1.43;box(x,-.34,0,1.28,.33,1.1,c);box(x,-.05,0,1.12,.25,.95,dark);
    for(let i=0;i<m*2;i++)box(x,.12+i*.118,0,.76,.105,.71,c);
    for(let a of [-.4,.4])for(let b of [-.51,.51]){
     rod([x+a,-.53,b-.08],[x+a,-.53,b+.08],.2,dark);ball(x+a,-.53,b*1.17,.09,c)
    }
   }
  }else if(n===80){
   const f=.00029;
   ball(0,0,0,6371*f,0x1678c2);ball(0,0,0,1.91,blue,.12);
   for(let i=0;i<34;i++){let a=i*13.4,b=Math.sin(i*31.15);ball(1.7*Math.cos(a)*Math.cos(b),1.7*Math.sin(a)*Math.cos(b),1.7*Math.sin(b),.235,0x49b8a3)}
   for(let i=0;i<96;i++)ball(8000*f*Math.cos(i*Math.PI/48),8000*f*Math.sin(i*Math.PI/48),0,.017,metal);
   for(let i=0;i<s.path.length;i+=3)ball(s.path[i][0]*f,s.path[i][1]*f,0,.023,gold);
   const x=s.x*f,y=s.y*f;box(x,y,0,.23,.22,.21,gold);box(x,y,0,.84,.12,.08,light)
  }else if(n===89||n===93){
   const y=1.05-s.y*7.7;
   if(n===89){
    box(0,-.55,0,7,3.15,3.3,0x339bed,.32);box(0,-2.21,0,7.2,.15,3.5,metal);
    if(p.shape){
     box(0,y,0,3.6,.12,1.85,metal);
     for(let i of [-1,1]){box(i*1.77,y+.58,0,.1,1.2,1.85,metal);box(0,y+.58,i*.9,3.6,1.2,.08,light,.55)}
     for(let i=0;i<p.cargo;i++){let x=i%5*.62-1.24;rod([x,y+.08,i<5?.4:-.4],[x,y+.35,i<5?.4:-.4],.26,gold)}
    }else ball(0,y+.23,0,.24,light)
   }else{
    rod([0,-2.4,0],[0,2.15,0],1.3,blue,.18);
    rod([0,2.15,0],[0,2.48,0],.64,metal);
    rod([0,y-.2,0],[0,y+.6,0],.35,light,.35);
    ball(0,y+.35,0,Math.cbrt(bubble(p).air)*.23,light);rod([0,y-.2,0],[0,y-.36,0],.21,gold)
   }
  }else if(n===57){
   // Ray projection of each occluder from each point light onto a common screen.
   const colors=[0xff3030,0x39ff64,0x437eff],on=[p.red,p.green,p.blue];
   const occluders=[[0,-.2,1.4,1.45],[0,-1.5,.9,1.8],...[-.54,-.18,.18,.54].map((x,i)=>[x,.9,.29,[1.34,1.75,1.52,1.1][i]]),[-.86,-.1,.42,.95]];
   const panel=screenTexture(occluders,p);
   const wall=box(0,0,-2,10,5,.06,light);wall.material=panel;
   for(let [x,y,a,b] of occluders)box((x+p.offset/60)*.64,y*.64,0,a*.64,b*.64,.1,dark);
   for(let i=0;i<3;i++){
    const x=(i-1)*p.spread/60/.5625;ball(x,0,3.556,.16,on[i]?colors[i]:metal);
    if(on[i])rod([x,0,3.556],[p.offset/60+(1-i)*p.spread/60,0,-2],.013,colors[i])
   }
  }else{
   for(let k of [-1,1]){box(k*4.85,0,0,.55,2.7,1.6,dark);for(let y of [-.67,.67])rod([k*4.6,y,0],[k*4.48,y,0],.53,k<0||p.speaker?gold:metal)}
   for(let i=-40;i<=40;i++){const a=amplitude(p,i/40);box(i*.105,0,0,.065,.035+a*1.4,.16,blue)}
   rod([p.pos*4.2,-2.4,.52],[p.pos*4.2,.1,.52],.055,metal);ball(p.pos*4.2,.17,.52,.2,gold)
  }
  for(let j=used;j<pool.length;j++)pool[j].visible=false;
  if(w!==canvas.width||h!==canvas.height)renderer.setSize(w,h,false);
  renderer.render(scene,cam);return canvas
 }
}
let panel;
function screenTexture(rects,p){
 if(!panel){let c=document.createElement('canvas');c.width=640;c.height=320;panel=new T.MeshBasicMaterial({map:new T.CanvasTexture(c)});panel.map.colorSpace=T.SRGBColorSpace}
 const g=panel.map.image.getContext('2d');
 for(let i=0;i<3;i++){
  const on=[p.red,p.green,p.blue][i];
  g.globalCompositeOperation=i?'lighter':'source-over';g.fillStyle=on?['red','lime','blue'][i]:'black';
  const all=new Path2D();all.rect(0,0,640,320);
  if(on)for(let [x,y,w,h] of rects)all.rect(320+64*(x-w/2+p.offset/60+(1-i)*p.spread/60),160-64*(y+h/2),w*64,h*64);
  g.fill(all,'evenodd')
 }
 panel.map.needsUpdate=true;return panel
}
export function render3(s,c,g){
 rig??=setup();
 if(!rig){s.view3=false;s.no3=true;return false}
 g.drawImage(rig(s,Math.min(1440,c.width),Math.min(752,c.height)),0,0,720,376);return true
}
