import {makeFan} from './fan.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rad,width,edge} from './physics.js'
const V=T.Vector3, PH=2.66, len=p=>1.35*p.L
const clamp=T.MathUtils.clamp
export function makeStage(canvas,overlay,drag) {
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.05,110)
 const ctx=overlay.getContext('2d')
 let W,H,dpr,mode,p,s,marks=true,dirty=true,yaw=14,pitch=13,zoom=1
 const group=(parent,x=0,y=0,z=0)=>{const a=new T.Group();a.position.set(x,y,z);parent.add(a);return a}
 const stand=group(scene),rail=group(scene)
 // Studio lighting. Evaluate broad softboxes and rim strips in the reflection direction.
 function alloy(color,gloss=.6){
   return new T.ShaderMaterial({
     uniforms:{base:{value:new T.Color(color)},gloss:{value:gloss}},
     vertexShader:`
       varying vec3 N,P;
       void main(){ vec4 p=modelViewMatrix*vec4(position,1.); P=p.xyz; N=normalMatrix*normal;
         gl_Position=projectionMatrix*p; }`,
     fragmentShader:`
       uniform vec3 base;
       uniform float gloss;
       varying vec3 N,P;
       float box(vec2 uv,vec2 size,float blur){
         vec2 f=abs(uv)-size;
         return 1.-smoothstep(-blur,blur,max(f.x,f.y));
       }
       void main(){
         vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
         float fres=pow(clamp(1.-dot(n,v),0.,1.),3.);
         float key=max(0.,dot(n,normalize(vec3(-.6,.9,.42))));
         float rim=max(0.,dot(n,normalize(vec3(.8,.42,-.8))));
         vec3 sky=mix(vec3(.06,.12,.23),vec3(.62,.79,1.),smoothstep(-.06,.92,r.y));
         sky+=vec3(.31,.43,.63)*exp(-abs(r.y+.6)*7.);
         vec3 c=base*(.16+1.12*key+.4*rim+.26*max(n.y,0.));
         c+=base*sky*.62+vec3(.18,.37,.75)*rim*rim*gloss;
         float b=.20-.146*gloss;
         float panel=box(r.xy-vec2(-.43,.57),vec2(.31,.115),b)*smoothstep(.0,.36,r.z);
         float strip=box(r.xy-vec2(.81,.22),vec2(.042,.58),b*.6);
         float over=box(r.xy-vec2(.07,.955),vec2(.62,.03),b*.48);
         float side=box(r.xy-vec2(-.87,.0),vec2(.07,.59),b);
         c+=gloss*(panel*vec3(1.21,1.14,1.01)+strip*vec3(.55,.82,1.14)+over*vec3(.58,.8,1.)+side*vec3(.23,.36,.61));
         c+=fres*(.11+gloss*.73)*vec3(.43,.69,1.);
         gl_FragColor=vec4(c,1.);
         #include <colorspace_fragment>
       }`})
 }
 const matte=alloy(0x182338,.14), black=alloy(0x0b1220,.09),iron=alloy(0x405374,.39),silver=alloy(0x92abc4,.73),gold=alloy(0xff921b,.91),blue=alloy(0x009de8,.78)
 const flat=color=>new T.MeshBasicMaterial({color}),ice=flat(0x70edff),fire=flat(0xffc35e),white=flat(0xe4f6ff)
 function mesh(par,g,m,x=0,y=0,z=0){const o=new T.Mesh(g,m);par.add(o);o.position.set(x,y,z);return o}
 function block(par,x,y,z,w,h,d,m,r=.025){
  return mesh(par,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 }
 function disc(par,x,y,z,r,h,m,axis='y',seg=48){
  const o=mesh(par,new T.CylinderGeometry(r,r,h,seg),m,x,y,z)
  if(axis==='z')o.rotation.x=Math.PI/2
  if(axis==='x')o.rotation.z=Math.PI/2
  return o
 }
 function ring(par,x,y,z,r,t,m,axis='y'){
   let o=mesh(par,new T.TorusGeometry(r,t,8,112),m,x,y,z)
   if(axis==='y')o.rotation.x=Math.PI/2
   return o
 }
 const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=128
 const cc=texCanvas.getContext('2d'),g=cc.createRadialGradient(64,64,0,64,64,64)
 for(const [f,a] of [[0,1],[.22,.63],[.5,.23],[.8,.046],[1,0]])g.addColorStop(f,'rgba(255,255,255,'+a+')')
 cc.fillStyle=g;cc.fillRect(0,0,128,128)
 const tex=new T.CanvasTexture(texCanvas)
 function spot(par,x,y,z,w,d,color,opacity){
   const o=mesh(par,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({color,map:tex,transparent:true,opacity,depthWrite:false}),x,y,z)
   o.rotation.x=-Math.PI/2;return o
 }
 function glow(par,x,y,z,sz,color,opacity){
   const o=new T.Sprite(new T.SpriteMaterial({map:tex,color,opacity,blending:T.AdditiveBlending,depthWrite:false}))
   par.add(o);o.position.set(x,y,z);o.scale.setScalar(sz);return o
 }
 // Perspective work surface with fading grid.
 const floor=mesh(scene,new T.PlaneGeometry(90,90),new T.ShaderMaterial({
   transparent:true,depthWrite:false,vertexShader:`varying vec2 X;void main(){X=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 X; void main(){
     vec2 q=X*2.; vec2 w=max(fwidth(q),vec2(.0001));
     vec2 l=abs(fract(q-.5)-.5)/w;float grid=1.-min(1.,min(l.x,l.y));
     float a=1.-smoothstep(1.,10.,length(X*vec2(.78,1.)));
     gl_FragColor=vec4(mix(vec3(.024,.068,.15),vec3(.3,.57,.88),grid*.29),a*.81);
   }`}),0,-.045,0)
 floor.rotation.x=-Math.PI/2;floor.renderOrder=-5
 spot(stand,0,-.038,0,6.6,4.2,0x000715,1)
 spot(stand,.08,-.034,0,5.3,3.8,0x000000,.95)
 const deck=group(stand,0,0,-.08);deck.scale.z=.59
 for(const [r,y,h,m] of [[1.63,.011,.081,black],[1.68,.06,.05,iron],[1.68,.091,.022,ice],[1.7,.15,.1,matte],[1.69,.211,.024,silver],[1.65,.231,.03,iron],[1.57,.25,.012,matte]])
    disc(deck,0,y,0,r,h,m,'y',112)
 ring(deck,0,.261,0,1.49,.008,ice)
 ring(deck,0,.263,0,1.37,.007,silver)
 for(const r of [.52,.56,1.16])ring(deck,0,.261,0,r,.005,iron)
 spot(stand,-.91,.27,-.42,1.45,.96,0x000010,.92)
 spot(stand,0,.27,0,2.14,1.13,0x09234b,.73)
 for(let i=0;i<8;i++){
   const a=i/4*Math.PI
   disc(deck,Math.sin(a)*1.25,.262,Math.cos(a)*1.25,.034,.014,black,'y',12)
   disc(deck,Math.sin(a)*1.25,.269,Math.cos(a)*1.25,.021,.009,silver,'y',6)
 }
 for(let i=0;i<60;i++){
   const a=i/30*Math.PI,r=1.425
   block(deck,Math.sin(a)*r,.263,Math.cos(a)*r,.012,.008,i%5?.046:.086,i%5?silver:white,0).rotation.y=a
 }
 for(const i of [-1,1]){
    for(let j=0;j<3;j++)block(stand,i*(1.02+j*.08),.158,.72-j*.044,.042,.032,.033,ice,0)
 }
 glow(stand,0,.1,.91,1.28,0x008aff,.24)
 // Support column, articulated bearing and suspended bob.
 const post=group(stand,-.98,0,-.46)
 for(const [r,y,h,m] of [[.263,.29,.06,black],[.23,.342,.065,iron],[.196,.383,.028,ice],[.193,.46,.135,matte],[.173,.55,.055,silver],[.12,1.56,2.03,silver],[.158,.74,.34,iron],[.161,.91,.022,black],[.161,.943,.03,gold],[.154,2.49,.24,iron],[.16,2.36,.027,ice]])disc(post,0,y,0,r,h,m)
 block(post,0,1.64,.116,.048,1.405,.018,black,.009)
 block(post,0,1.64,.126,.012,1.294,.009,ice,0)
 block(stand,-.49,PH,-.46,1.36,.26,.33,iron,.07)
 block(stand,-.49,PH,-.287,1.14,.135,.026,black,.013)
 block(stand,-.53,PH,-.268,.54,.026,.008,ice,0)
 for(const x of [-.967,-.18])disc(stand,x,PH,-.255,.039,.028,silver,'z',8)
 for(const [r,z,d,m] of [[.165,-.22,.55,matte],[.172,-.092,.1,silver],[.149,.021,.127,iron],[.137,.087,.025,black],[.114,.105,.018,gold],[.081,.119,.018,fire],[.063,.136,.021,matte],[.029,.148,.02,silver]])disc(stand,0,PH,z,r,d,m,'z')
 const arm=group(stand,0,PH,0),string=disc(arm,0,0,0,.012,1,flat(0xc0d5ed))
 const bob=group(arm)
 mesh(bob,new T.SphereGeometry(.202,64,40),gold)
 for(const [r,y,h,m] of [[.087,.195,.054,iron],[.073,.226,.018,fire],[.054,.256,.052,silver],[.031,.289,.034,matte]])disc(bob,0,y,0,r,h,m)
 ring(bob,0,0,0,.201,.008,iron)
 ring(bob,0,-.014,0,.2,.004,fire)
 const shadow=spot(stand,0,.274,0,1,.62,0x020712,.91)
 const reflected=spot(stand,0,.28,0,1.19,.73,0xff8421,.46)
 // Track, engraved scale, wheel hubs, couplers and sliding weights.
 spot(rail,0,-.04,0,12,4,0x000000,1)
 for(const x of [-3.34,-2,0,2,3.34]){
   block(rail,x,.047,0,.45,.16,1.18,black,.05)
   block(rail,x,.105,0,.39,.066,1.1,iron)
 }
 block(rail,0,.235,0,7.77,.22,1.14,iron,.055)
 block(rail,0,.252,.573,7.53,.115,.016,matte,.008)
 block(rail,0,.166,.571,7.43,.016,.02,ice,0)
 block(rail,0,.352,0,7.62,.04,1.01,matte)
 for(const q of [-1,1]){
  block(rail,0,.392,.34*q,7.65,.07,.115,silver)
  block(rail,3.83*q,.35,0,.14,.53,1.22,matte)
  block(rail,3.83*q,.58,0,.141,.032,1.23,fire)
 }
 for(let i=-37;i<=37;i++)block(rail,i*.1,.28,.586,.012,i%5?.045:.09,.006,i%10?silver:ice,0)
 const wheels=[]
 function cart(mat,light,id){
  const o=group(rail)
  spot(o,0,.374,0,1.92,1.15,0x000000,.93)
  block(o,0,.73,0,1.02,.31,.83,mat,.058)
  block(o,0,.88,0,.82,.055,.68,black)
    const weight=block(o,0,1,0,.757,1,.61,iron,.06)
    for(let k=-1;k<=1;k++)block(weight,k*.12,0,.31,.058,.5,.015,light,.007)
  block(o,0,.68,.414,.91,.074,.022,black)
  block(o,0,.68,.431,.55,.027,.012,light,0)
  block(o,0,.737,0,width,.155,.52,matte)
  for(const q of [-1,1]){
   block(o,.544*q,.74,0,.072,.192,.55,black)
   for(const z of [-1,1]){
    let w=group(o,q*.337,.577,z*.35)
    wheels.push({w,id})
    for(const [r,k,d,m] of [[.15,0,.168,black],[.11,.09,.024,iron],[.077,.106,.017,light],[.053,.12,.02,matte],[.025,.136,.018,silver]])disc(w,0,0,k*z,r,d,m,'z',32)
    disc(w,.083,0,.123*z,.013,.017,white,'z',12)
   }
  }
  return {o,weight}
 }
 const A=cart(gold,fire,0),B=cart(blue,ice,1)
 const flash=glow(rail,0,.74,.34,1.7,0xffdf83,0)
 // Suspension, free-fall tower and calibrated landing deck.
 const spring=group(stand,0,PH-.11,0),load=group(stand)
 const helix=new T.CatmullRomCurve3(Array.from({length:361},(_,j)=>{
   const a=j*Math.PI/15
   return new V(.115*Math.cos(a),-j/360,.115*Math.sin(a))
 }))
 mesh(spring,new T.TubeGeometry(helix,384,.018,8,false),silver)
 for(const [y,r,h,m] of [[.205,.038,.16,silver],[.154,.17,.045,iron],[0,.225,.28,gold],[-.135,.23,.03,fire],[.132,.23,.03,fire],[-.169,.19,.04,iron]])disc(load,0,y,0,r,h,m)
 const tower=group(scene)
 spot(tower,0,-.038,0,7,3.8,0x000715,1)
 for(const [y,w,h,d,m] of [[.075,4.35,.17,1.3,black],[.16,4.24,.032,1.23,ice],[.22,4.32,.11,1.26,iron],[.28,4.24,.022,1.17,matte]])block(tower,0,y,0,w,h,d,m)
 for(let j=0;j<=36;j++)block(tower,-1.8+j*.1,.296,.48,.012,.01,j%5?.08:.18,j%5?silver:white,0)
 const pillar=group(tower,-1.83,.3,-.25)
 block(pillar,0,1.2,0,.19,2.4,.21,iron)
 block(pillar,-.06,1.2,.11,.015,2.36,.015,ice)
 for(let j=0;j<=20;j++)block(pillar,.035,.15+j*.1,.11,j%5?.055:.1,.014,.017,j%5?silver:white,0)
 for(const [y,m] of [[.06,black],[.15,silver],[2.28,ice],[2.36,matte]])disc(pillar,0,y,0,.17,.07,m)
 const balls=[gold,blue].map((m,j)=>{
  const o=group(tower)
  mesh(o,new T.SphereGeometry(.15,40,28),m)
  ring(o,0,0,0,.15,.008,j?ice:fire)
  return {o,shadow:spot(tower,0,.302,0,.95,.8,0x010409,1)}
 })
 const dropA=-1.24,dropB=-.51
 const dx=()=>Math.min(.2,2.26/Math.max(.001,Math.abs(s.range)))
 const height=()=>1+p.h*.065
 const fallY=h=>.45+h*height()/(p.h+Math.min(0,p.b)**2/(2*p.g))
 const dropX=()=>p.u<0?-dropB:dropB
 const springScale=()=>Math.min(1.42,1.3/(s.eq+.15))
 const springY=x=>1.77-springScale()*x
 // Batch rigid parts by material while keeping all moving subassemblies independent.
 function batch(parent,skip=[]){
   const bins=new Map()
   for(const obj of parent.children){
     if(!obj.isMesh||obj.material.transparent||skip.includes(obj))continue
     if(!bins.has(obj.material))bins.set(obj.material,[])
     bins.get(obj.material).push(obj)
   }
   for(const [mat,parts] of bins){
     if(parts.length<2)continue
     const shapes=parts.map(obj=>{
       obj.updateMatrix()
       const shape=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
       obj.removeFromParent()
       obj.geometry.dispose()
       return shape.applyMatrix4(obj.matrix)
     })
     mesh(parent,mergeGeometries(shapes),mat)
   }
 }
 for(const object of [deck,post,stand,rail,tower,pillar,load,...wheels.map(item=>item.w)])batch(object)
 for(const car of [A,B])batch(car.o,[car.weight])
 const fan=makeFan(A.o,{group,mesh,block,disc,ring,batch,iron,black,matte,silver,gold,ice,fire})
 function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;if(!W||!H)return
  dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(3200000/(W*H)))
  renderer.setPixelRatio(dpr);renderer.setSize(W,H,false)
  overlay.width=W*dpr;overlay.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)
  dirty=true
 }
 new ResizeObserver(resize).observe(canvas)
 function project(x,y,z=0){
  const a=new V(x,y,z).project(camera)
  return [(a.x+1)*W/2,(1-a.y)*H/2]
 }
 function paint(){
  if(!dirty||!W||!H||!s)return
  dirty=false
  const pend=mode===0||mode===3||mode===2
  stand.visible=mode===0||mode===3;rail.visible=!pend;tower.visible=mode===2
  arm.visible=mode===0
  spring.visible=load.visible=mode===3
  fan(mode===4,p.F,s.fanPhase)
  B.o.visible=flash.visible=mode===1
  const a=yaw*rad,b=pitch*rad
  const compact=W<590&&H>254
  const target=new V(pend?-.04:0,pend?(compact?1.55:1.27):mode===4?(H<245?1.36:1.43):.86,0)
  let dist=Math.max(mode===4?4.7:pend?(compact?4.25:3.92):4.15,(mode===2?5.65:pend?(compact?4.86:5.32):9.35)*H/W)/(.536*zoom)
  camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(dist).add(target)
  camera.aspect=W/H;camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(mode===2){
    pillar.scale.y=(height()+.24)/2.4
    for(const [j,obj] of balls.entries()){
      obj.o.position.set(j?dropX()+s.distance*dx():p.u<0?-dropA:dropA,fallY(j?s.y:s.x),0)
      obj.shadow.position.x=obj.o.position.x;obj.shadow.material.opacity=.95/Math.max(1,obj.o.position.y*1.6)
    }
  }else if(mode===3){
    load.position.y=springY(s.x)
    spring.scale.y=PH-.11-load.position.y-.265
    shadow.position.x=reflected.position.x=0;shadow.material.opacity=.7;reflected.material.opacity=.32
  }else if(mode===4){
    A.o.position.x=s.x;A.weight.scale.y=.075+.049*p.m;A.weight.position.y=.9+A.weight.scale.y/2
    for(const {w,id} of wheels)if(!id)w.rotation.z=-s.x/.15
  }else if(pend){
    let l=len(p)
    arm.rotation.z=s.x;string.position.y=-l/2;string.scale.y=l;bob.position.y=-l
    bob.scale.setScalar(.85+.15*Math.cbrt(p.m))
    shadow.position.x=reflected.position.x=l*Math.sin(s.x)
    const ht=PH-l*Math.cos(s.x)
    shadow.material.opacity=.85/Math.max(1,ht);reflected.material.opacity=.43/Math.max(1,ht)
  }else{
    A.o.position.x=s.x;B.o.position.x=s.y
    for(const {w,id} of wheels)w.rotation.z=-(id?s.y:s.x)/.15
    for(const [car,mass] of [[A,p.m],[B,p.n]]){
      const size=.12+.137*mass;car.weight.scale.y=size;car.weight.position.y=.9+size/2
    }
    flash.material.opacity=s.hit===null?0:Math.max(0,1-(s.t-s.hit)*5)
    flash.position.x=s.x+width/2
  }
  renderer.render(scene,camera)
  ctx.clearRect(0,0,W,H)
  if(marks)mode===0?drawArc():mode===1?drawCars():extraLabels()
 }
 function path(pts,col,width=1,dash=[],fill=false){
   ctx.beginPath();for(const pt of pts)ctx.lineTo(...pt)
   ctx.strokeStyle=ctx.fillStyle=col;ctx.lineWidth=width;ctx.setLineDash(dash);fill?ctx.fill():ctx.stroke();ctx.setLineDash([])
 }
 const amber='#ffbb61',aqua='#8de9ff'
 function tag(pt,msg,col,small=false){
   let [x,y]=pt
   ctx.font='750 '+(small?12:15)+'px "Manrope Variable", sans-serif'
   const w=ctx.measureText(msg).width+20
   x=clamp(x,w/2+6,W-w/2-6)
   ctx.textAlign='center';ctx.textBaseline='middle'
   if(!small){
    ctx.beginPath()
    if(ctx.roundRect)ctx.roundRect(x-w/2,y-15,w,30,10);else ctx.rect(x-w/2,y-15,w,30)
    ctx.fillStyle='#0a1930ed';ctx.fill();ctx.strokeStyle=col+'77';ctx.lineWidth=1;ctx.stroke()
   }
   ctx.fillStyle=col;ctx.fillText(msg,x,y)
 }
 function extraLabels(){
   const f=n=>n.toFixed(2).replace('.',',')
   if(mode===2){
    const A=balls[0].o.position,B=balls[1].o.position
    path([project(p.u<0?-dropA:dropA,fallY(p.h)),project(p.u<0?-dropA:dropA,.45)],amber,1.5,[4,5])
    path(Array.from({length:61},(_,j)=>{
      const t=j*s.B/60
      return project(dropX()+p.u*t*dx(),fallY(p.h-p.b*t-p.g*t*t/2))
    }),aqua,1.5,[4,5])
    for(const [j,obj,col] of [[0,A,amber],[1,B,aqua]]){
      const xy=project(obj.x,obj.y);xy[0]+=j?39:-39;xy[1]-=28;if(xy[1]<(W>600?103:68)&&H>254)xy[1]+=56
      tag(xy,(j?'B · ':'A · ')+f(j?s.y:s.x)+' м',col)
    }
   }else if(mode===3){
    const y=springY(s.eq)
    path([project(-.77,y,.24),project(.82,y,.24)],aqua,1.4,[4,5])
    tag(project(1.05,y),'Баланс',aqua,true)
    const xy=project(0,load.position.y);xy[0]-=66
    tag(xy,f(p.m)+' кг',amber)
    tag(project(.75,2.15),p.k+' Н/м',aqua,true)
   }else{
    for(const railEnd of [-2.95,2.95])if(Math.abs(s.x-railEnd)>.48)path([project(railEnd,.43,.48),project(railEnd,1.8,.48)],aqua,1.5,[4,4])
    const [cx,cy]=project(s.x,1.74),d=Math.sign(p.F)
    const size=Math.abs(project(s.x,2.34)[1]-cy)
    const y=Math.max(H<245?64:W<590?75:90,cy)
    const offset=Math.max(16,size*.84+6),x=cx+d*offset
    const w=d*Math.min(Math.max(0,d<0?x-12:W-x-12),14+Math.abs(p.F)*W*.038)
    if(Math.abs(w)>5){path([[x,y],[x+w,y]],amber,3);path([[x+w-7*d,y-5],[x+w+2*d,y],[x+w-7*d,y+5]],amber,1,[],true)}
    const space=d<0?x:W-x
    const t=space>Math.abs(w)+90&&d?x+w+d*49:cx
    const bottom=project(s.x,.02,.9)[1]+16
    if(H<235){
     tag([54,H-19],f(p.F)+' Н',amber)
     tag([139,H-19],f(p.m)+' кг',aqua)
    }else if(t===cx)tag([cx,Math.min(H-21,bottom)],f(p.F)+' Н  ·  '+f(p.m)+' кг',amber)
    else{
     tag([t,Math.max(74,y)],f(p.F)+' Н',amber)
     tag([cx,Math.min(H-21,bottom)],f(p.m)+' кг',aqua,true)
    }
   }
 }
 function drawArc(){
   const l=len(p),th=s.x
   const pt=(t,r=l)=>project(r*Math.sin(t),PH-r*Math.cos(t),.012)
   const arc=(a,b,r)=>Array.from({length:77},(_,i)=>pt(a+(b-a)*i/76,r))
   const origin=pt(0,.15)
   path([origin,pt(0)],'#b6dfff98',1.45,[6,6])
   const amp=Math.abs(rad*p.angle)
   const extent=Math.max(amp,55*rad)
   path(arc(-extent,extent,l),'#a3d8ff80',1.4,[4,6])
   const px=project(l*Math.sin(th),PH-l*Math.cos(th)),rr=Math.abs(project(l*Math.sin(th)+.21,PH-l*Math.cos(th))[0]-px[0])
   if(amp>.04){
     for(const t of [-amp,amp]){
      const [x,y]=pt(t)
      if(Math.hypot(x-px[0],y-px[1])>rr*2.15){
       ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.strokeStyle='#a7d6ff94';ctx.fillStyle='#74bbff12';ctx.setLineDash([4,4]);ctx.fill();ctx.stroke();ctx.setLineDash([])
      }
     }
   }
   const r=.42*l
   path([pt(0,0),...arc(0,th,r)],'#ffa53a20',1,[],true)
   path(arc(0,th,r),amber,2)
   for(let i=-60;i<=60;i+=5){
     const t=i*rad
     path([pt(t,r+.025),pt(t,r+(i%15?.052:.084))],'#bbdcff9c',1.2)
   }
   const at=pt(0,r+.12)
   const side=Math.sign(p.angle)||1
   at[0]-=side*34
   tag(at,Math.round(Math.abs(th/rad))+'°',amber)
   const mid=pt(th,.55*l),pos=pt(p.angle*rad,.55*l)
   pos[0]+=side*57;pos[1]-=13
   path([mid,pos],'#99dcff9a',1)
   tag(pos,p.L.toFixed(2).replace('.',',')+' м',aqua)
 }
 function drawCars(){
   const dx=Math.abs(project(s.y,1.63)[0]-project(s.x,1.63)[0])
   const shift=clamp((106-dx)/2,14,55)
   for(const [x,v,m,c,id] of [[s.x,s.v,p.m,amber,'A'],[s.y,s.z,p.n,aqua,'B']]){
     let scale=W<550?1.3:1
     const tail=project(x,1.63*scale),top=project(x,1.63*scale)
     top[1]=Math.max(H<240?67:W<590?74:92,top[1]-26)
     tail[1]=Math.max(top[1]+21,tail[1])
     const dir=Math.sign(v)
     let distance=Math.min(W*.135,Math.abs(v)*W*.062)
     const end=[tail[0]+dir*distance/2,tail[1]]
     if(distance>5){
       path([[tail[0]-dir*distance/2,tail[1]],end],c,3)
       path([[end[0]-dir*8,end[1]-5], [end[0]+dir*3,end[1]],[end[0]-dir*8,end[1]+5]],c,1,[],true)
     }
     top[0]+=id==='A'?-shift:shift
     tag(top,(Math.abs(v)<.005?'0,00':v.toFixed(2).replace('.',','))+' м/с',c)
     const bottom=project(x,.03,.77)
     bottom[0]+=id==='A'?-10:10;bottom[1]+=18
     tag(bottom,id+' · '+String(m).replace('.',',')+' кг',c,true)
   }
 }
 // Project touch rays into the physical plane of the experiment.
 const ray=new T.Raycaster(),plane=new T.Plane(new V(0,0,1),0)
 function point(x,y){
   ray.setFromCamera(new T.Vector2(x/W*2-1,1-y/H*2),camera)
   return ray.ray.intersectPlane(plane,new V())
 }
 const fingers=new Map()
 let action=null,gap=0
 function coords(e){let r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function separation(){let [a,b]=fingers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))}
 canvas.onpointerdown=e=>{
  if(!s)return
  canvas.setPointerCapture(e.pointerId)
  const [x,y]=coords(e)
  fingers.set(e.pointerId,[x,y])
  if(fingers.size>1){action=null;gap=separation();return}
  let id='camera'
  const dist=([a,b])=>Math.hypot(a-x,b-y)
  if(mode===2){
    if(balls.some(({o})=>dist(project(o.position.x,o.position.y))<43))id='h'
  }else if(mode===3){
    if(dist(project(0,load.position.y))<48)id='amp'
  }else if(mode===4){
    if(Math.min(dist(project(s.x,.83)),dist(project(s.x,1.74)))<Math.max(38,W*.075*zoom))id='start'
  }else if(!mode){
    const l=len(p),r=dist(project(l*Math.sin(s.x),PH-l*Math.cos(s.x)))
    if(r<Math.max(39,H*.082*zoom))id='angle'
  }else{
    let a=dist(project(s.x,.83)),b=dist(project(s.y,.83))
    if(Math.min(a,b)<Math.max(38,W*.075*zoom))id=a<b?'startA':'startB'
  }
  action={id,x,y,offset:['start','startA','startB'].includes(id)?point(x,y).x-(id==='startB'?s.y:s.x):0}
   if(id!=='camera')drag('hold')
 }
 canvas.onpointermove=e=>{
   if(!fingers.has(e.pointerId))return
   const [x,y]=coords(e)
   fingers.set(e.pointerId,[x,y])
   if(fingers.size>1){const next=separation();zoom=clamp(zoom*next/gap,.75,1.6);gap=next;dirty=true;return}
   if(!action)return
   const {id}=action
   if(id==='camera'){
     yaw=clamp(yaw+(action.x-x)*.28,mode?-43:-67,mode?43:67)
     pitch=clamp(pitch+(y-action.y)*.22,4,48)
     action.x=x;action.y=y
   }else{
     const q=point(x,y)
     if(!q)return
     if(id==='amp')drag(id,Math.round(clamp(((1.77-q.y)/springScale()-s.eq)*100,-15,15)))
     else if(id==='h')drag(id,Math.round(clamp((q.y-1.45)/.065,3,20)))
     else if(id==='start')drag(id,clamp(q.x-action.offset,-2.85,2.85))
     else if(id==='angle')drag(id,Math.round(clamp(Math.atan2(q.x,Math.max(.01,PH-q.y))/rad,-65,65)))
     else{
      const k=q.x-action.offset
      drag(id,id==='startA'?clamp(k,-edge+.02,s.y-width-.02):clamp(k,s.x+width+.02,edge-.02))
     }
   }
   dirty=true
 }
 canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=e=>{if(fingers.delete(e.pointerId))action=null}
 canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),.75,1.6);dirty=true}
 function home(){yaw=mode===4?37:mode?12:14;pitch=mode===4?10:mode===1?19:13;zoom=1;dirty=true}
 canvas.addEventListener('webglcontextrestored',()=>{dirty=true})
 resize()
 return {update(i,params,state){p=params;s=state;if(mode!==i){mode=i;home()}dirty=true},paint,home,
   toggle(){marks=!marks;dirty=true;return marks},refresh(){dirty=true}}
}
