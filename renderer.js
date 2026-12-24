import {Scene, OrthographicCamera, WebGLRenderer, Mesh, SphereGeometry, ShaderMaterial} from 'three';
import {rad,clamp,worlds} from './physics.js';
const TAU=Math.PI*2;
const brass='#ffb65c',sky='#83daff';
function globes(){
 const scene=new Scene(),cam=new OrthographicCamera(-1,1,1,-1,.1,10);
 cam.position.z=3;
 let renderer;
 try{
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true});
  if(!gl)return [];
  renderer=new WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
 }catch{return []}
 renderer.setSize(400,400,false);
 const mat=new ShaderMaterial({uniforms:{blue:{value:0}},vertexShader:`varying vec3 N;
 void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 N;uniform float blue;
 float spec(vec3 r,vec3 p,float k){return pow(max(0.,dot(r,normalize(p))),k);}
 void main(){
 vec3 n=normalize(N), r=reflect(vec3(0.,0.,-1.),n);
 vec3 tint=mix(vec3(1.,.55,.14),vec3(.3,.76,1.),blue);
 vec3 glow=mix(vec3(1.,.78,.41),vec3(.59,.87,1.),blue);
 vec3 dark=vec3(.055,.041,.046);
 float y=r.y+.05*sin(11.*r.x+2.*r.z)+.03*sin(14.*r.z);
 vec3 c=dark+tint*(.16+.42*smoothstep(-.19,.44,y)+.26*r.x*r.x);
 c+=glow*(.35*spec(r,vec3(-.6,.6,.5),3.)+.66*spec(r,vec3(-.52,.72,.34),20.));
 c+=tint*(.61*spec(r,vec3(.8,.3,-.25),8.)+.7*spec(r,vec3(.45,-.5,-.4),5.));
 c+=glow*.52*exp(-abs(y+.55)*5.)*(1.-smoothstep(-.8,.2,r.x));
 c+=glow*1.5*spec(r,vec3(-.55,.67,.23),115.);
 c+=vec3(.62,.67,1.)*spec(r,vec3(-.59,.18,-.78),40.);
 c+=glow*1.15*spec(r,vec3(.62,.2,-.76),40.);
 c+=tint*.38*exp(-abs(y-.07)*20.)*smoothstep(.25,1.,r.x);
 c+=glow*(.5+.5*abs(r.x))*pow(1.-n.z,3.);
 c+=vec3(.024)*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 gl_FragColor=vec4(c,1.);}`});
 const mesh=new Mesh(new SphereGeometry(.998,120,88),mat);scene.add(mesh);
 // Bake the two orthographic views once, then composite them in the moving scene.
 const images=[0,1].map(i=>{
  mat.uniforms.blue.value=i;renderer.render(scene,cam);
  const c=document.createElement('canvas');c.width=c.height=400;
  c.getContext('2d').drawImage(renderer.domElement,0,0);return c;
 });
 mesh.geometry.dispose();mat.dispose();renderer.dispose();renderer.forceContextLoss();return images;
}
let spheres;
function fit(c){
 const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio,2);
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return [g,w,h];
}
function line(g,x,y,u,v,col,size=1,dash=[]){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=size;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
function circle(g,x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function text(g,s,x,y,color='#e8f1ff',size=12,align='center'){
 g.fillStyle=color;g.textAlign=align;g.font='700 '+size+'px Manrope,sans-serif';g.fillText(s,x,y)
}
function ball(g,x,y,r,theta,b,hero){
 spheres??=globes();
 g.save();g.translate(x,y);
 const col=b?sky:brass;
 g.rotate(-theta);
 const band=g.createLinearGradient(-r*.16,0,r*.16,0);
 ['#41250c',col,'#fffce7',col,'#6b4c37','#221711',col].forEach((v,i)=>band.addColorStop(i/6,v));
 for(const [w,h,l] of [[.13,.14,1.32],[.21,.2,1.22],[.34,.08,1.10],[.46,.08,1.03]]){g.fillStyle=band;g.fillRect(-w*r/2,-l*r,w*r,h*r)}
 g.rotate(theta);g.shadowColor=b?'#51bcff85':'#ff92266b';g.shadowBlur=r*.55;
 if(spheres[b])g.drawImage(spheres[b],-r,-r,r*2,r*2);
 else{
 const grad=g.createRadialGradient(-r*.35,-r*.51,0,0,0,r);
 ['#fff',col,b?'#2066ae':'#c97318','#352222',col].forEach((v,i)=>grad.addColorStop([0,.31,.52,.79,1][i],v));circle(g,0,0,r,grad)}
 g.restore();
}
export function stage(host){
 const c=document.createElement('canvas');host.append(c);return c;
}
function wire(g,x,y,X,Y,r){
 line(g,x-1,y,X-1,Y,'#3b2b1f',r*.064+1);
 line(g,x,y,X,Y,'#cf9851',r*.056+1);
 line(g,x-.6,y,X-.6,Y,'#fff5cd',r*.016+.6)
}
function arc(g,x,y,R,a,b,col,l,dash=[]){
 g.beginPath();g.arc(x,y,R,Math.PI/2-b,Math.PI/2-a);g.strokeStyle=col;g.lineWidth=l;g.setLineDash(dash);g.stroke();g.setLineDash([]);
}
export function drawHero(c,t){
 let [g,w,h]=fit(c);if(!w)return;
 const x=w*.477,y=-h*.07,R=Math.min(h*.83,w*.67),theta=.53*Math.cos(t*.53),r=R*.168;
 const X=x+R*Math.sin(theta),Y=y+R*Math.cos(theta);
 g.save();g.translate(0,Math.max(0,(h*.83-R)*.48));
 arc(g,x,y,R,-.70,.70,'#ffe9bdac',1.45,[4,6]);
 for(let j=-12;j<=12;j++){
  const a=j*.055,s=Math.sin(a),q=Math.cos(a),end=R+(j%3===0?26:19);
  line(g,x+(R+13)*s,y+(R+13)*q,x+end*s,y+end*q,'#d7e5ff8a',1)
 }
 line(g,x,y,x,y+R+37,'#e1efff6b',1,[5,6]);
 for(let i=1;i<=5;i++){
  const a=theta-Math.sign(Math.sin(.53*t)||1)*i*.15;
  if(Math.abs(a)>.68)continue;
  const u=x+Math.sin(a)*R,v=y+Math.cos(a)*R;
  line(g,x,y,u,v,'#ffd49020');circle(g,u,v,r*.95,'#ffd5960b');
  arc(g,u,v,r*.95,-Math.PI,Math.PI,'#ffe2ad45',1.2);
 }
 g.shadowBlur=14;g.shadowColor='#ffad39';arc(g,x,y,R,Math.min(0,theta),Math.max(0,theta),'#ffbc5fdd',2.2);g.shadowBlur=0;
 circle(g,x,y+R,3.8,'#ffe2ad');wire(g,x,y,X,Y,r);ball(g,X,Y,r,theta,0,true);g.restore()
}
function arrow(g,x,y,u,v,col,label){
 const a=Math.atan2(v,u),X=x+u,Y=y+v;
 line(g,x,y,X,Y,col,2.4);
 for(const d of [-.47,.47])line(g,X,Y,X-8*Math.cos(a+d),Y-8*Math.sin(a+d),col,2.6);
 text(g,label,X+8,Y+(v<0?-3:3),col,14,'left');
}
export function drawLab(c,s){
 const [g,w,h]=fit(c);if(!w)return [];
 const count=s.p.length,d=w/count,longest=Math.max(...s.p.map(p=>p.L)),maxL=longest<=1?1.15:longest+.15*(2.5-longest)/1.5,y=count===2?89:w<540?77:62;
 const r=clamp(d*.052,13,31);
 const maxAng=Math.max(35,...s.p.map(p=>Math.abs(p.A)))*rad;
 const free=Math.max(32,h-y-(s.force?92:55));
 const len=Math.min(free/maxL,(d/2-r-11)/Math.sin(maxAng)/maxL);
 let hit=[];
 for(let i=0;i<count;i++){
  const p=s.p[i],m=s.m[i],{angle:a,weight,tension}=m.at(s.t),x=d*(i+.5),R=p.L*len,X=x+R*Math.sin(a),Y=y+R*Math.cos(a),col=i?sky:brass;
  const size=Math.min(r*(.88+.12*Math.sqrt(p.M)),R*.43);
  if(i)line(g,d,y+4,d,h-24,'#c4dafa42',1,[5,6]);
  if(count===2)text(g,(i?'Б  ·  ':'А  ·  ')+worlds[p.world][0]+'  ·  '+String(p.L).replace('.',',')+' м',x,h-17,col,w<460?11:13);
  line(g,x,y,x,y+R+size+7,'#ebf3ff7a',1,[4,5]);
  arc(g,x,y,R,-maxAng,maxAng,col+'bb',1.4,[4,5]);
  for(let j=-60;j<=60;j+=15){
   if(Math.abs(j)*rad>maxAng)continue;
   const C=Math.cos(j*rad),S=Math.sin(j*rad);
   line(g,x+R*S,y+R*C,x+(R+7)*S,y+(R+7)*C,'#fff8',1.4);
  }
  const cap=clamp(R*.28,12,65);
  arc(g,x,y,cap,Math.min(a,0),Math.max(a,0),col,1.6);
  if(d>276&&R>108)text(g,Math.abs(a/rad).toFixed(0)+'°',x+(a>0?-26:26),y+cap-8,'#edf5ff',12);
  wire(g,x,y,X,Y,size);
  const grad=g.createLinearGradient(x-34,0,x+34,0);['#556680','#bad1ed','#526077','#2b3956'].forEach((s,i)=>grad.addColorStop(i/3,s));
  g.fillStyle=grad;g.fillRect(x-34,y-12,68,6);circle(g,x,y,10,'#202737');circle(g,x,y,7,grad);circle(g,x,y,3,'#151c2d');
  ball(g,X,Y,size,a,i,false);
  if(s.force){
   const f=Math.min(58,Math.max(32,R*.42)),T=f*tension/weight;
   arrow(g,X,Y,0,f,'#ffc272','mg');arrow(g,X,Y,-Math.sin(a)*T,-Math.cos(a)*T,'#80ebff','F');
  }
  hit.push({x,y,X,Y,size,i});
 }
 return hit;
}
export function plot(c,s){
 const [g,w,h]=fit(c);if(!w)return;
 const maxA=Math.max(10,...s.p.map(p=>Math.abs(p.A))),start=Math.max(0,s.t-10),X=t=>36+(w-47)*(t-start)/10,Y=a=>(h-13)/2-(h-42)*a/2/maxA;
 for(const a of [-maxA,0,maxA]){line(g,36,Y(a),w-10,Y(a),'#35445e');text(g,a+'°',29,Y(a)+4,'#adbfdc',11,'right')}
 for(let t=Math.ceil(start/2)*2;t<=start+10;t+=2)text(g,''+t,X(t),h-3,'#b3c6e2',11);
 s.m.forEach((m,i)=>{
  g.beginPath();for(let j=0;j<=360;j++){const t=start+(s.t-start)*j/360;g.lineTo(X(t),Y(m.at(t).angle/rad))}
  g.lineWidth=i?2:2.5;g.strokeStyle=i?sky:brass;g.setLineDash(i?[6,4]:[]);g.stroke();g.setLineDash([]);circle(g,X(s.t),Y(m.at(s.t).angle/rad),3.7,g.strokeStyle);
 })
}
