import {stateAt,rad} from './motion-model.js'
export const nice=(v,n=2)=>Number.isFinite(v)?String(+v.toFixed(n)).replace('.',',').replace('-','−'):'—'
const gold='#ffbd60',ice='#6ce2fc',mint='#84eed0',white='#eff8ff',mid='#a4bbd3',dark='#0a1930'
export function illustrate(id,s,{g,box,line,text,dot,grad}){
 const {p,t,option}=s,m=stateAt(s),{x,y,end}=m
 const time='t = '+nice(t)+' с'
 const arrow=(x,y,u,v,col,l=4)=>{
  if(Math.hypot(u-x,v-y)<2)return
  const a=Math.atan2(v-y,u-x)
  line(x,y,u,v,col,l)
  for(const d of [-.54,.54])line(u,v,u-11*Math.cos(a+d),v-11*Math.sin(a+d),col,l)
 }
 const dash=(x,y,u,v,c)=>{g.setLineDash([6,7]);line(x,y,u,v,c,2);g.setLineDash([])}
 const poly=(points,c)=>{g.beginPath();for(const pt of points)g.lineTo(...pt);g.closePath();g.fillStyle=c;g.fill()}
 const card=(label,x=22,y=35,color=white)=>text(label,x,y,color,22,'left')
 const timeBar=()=>{box(22,402,596,5,3,'#334961');if(t>0)box(22,402,596*t/end,5,3,mint)}
 g.lineCap='round';g.lineJoin='round'
 if(id==='chase'){
  card(time);card('А  '+nice(x)+' м',230,35,gold);card('Б  '+nice(y)+' м',435,35,ice)
  const max=Math.max(p.lead+p.a*end,p.b*end),X=d=>60+462*d/max
  function bike(u,v,c,label,pos){
   line(16,v+14,623,v+14,'#547189',4)
   for(let j=0;j<=10;j++)line(60+j*46.2,v+14,60+j*46.2,v+20,'#547189')
   for(const a of [-20,20]){
    dot(u+a,v,15,'#556c88');dot(u+a,v,12,dark)
    const phi=pos/.34
    line(u+a-10*Math.sin(phi),v-10*Math.cos(phi),u+a+10*Math.sin(phi),v+10*Math.cos(phi),'#98b7cf')
   }
   for(const [a,b,d,e] of [[-20,0,-8,-18],[-8,-18,0,0],[0,0,-20,0],[0,0,12,-18],[12,-18,20,0],[-8,-18,12,-18],[12,-18,10,-24]])line(u+a,v+b,u+d,v+e,c,3)
   line(u-8,v-21,u+1,v-37,c,11);line(u+1,v-37,u+12,v-24,white,4)
   const phase=pos*2
   line(u-8,v-20,u+7*Math.cos(phase),v-12,white,5);line(u+7*Math.cos(phase),v-12,u,v+5*Math.sin(phase),white,4)
   dot(u+7,v-46,8,'#ffe0b0');box(u-3,v-55,21,9,5,c)
   text(label,u-32,v-31,c,19)
  }
  bike(X(x),109,gold,'А',x-p.lead);bike(X(y),198,ice,'Б',y)
  if(s.finished&&m.meet<=12)dash(X(x),60,X(y),216,mint)
  const Y=d=>363-115*d/max,T=a=>75+495*a/end
  for(let i=0;i<=4;i++){const u=T(i*end/4);line(u,242,u,363,'#2b4763');text(nice(i*end/4,1),u,388,mid,17)}
  for(let i=0;i<=2;i++){const d=max*i/2;line(75,Y(d),570,Y(d),'#304b66');text(nice(d,1),65,Y(d)+6,mid,16,'right')}
  text('м',23,275,mid,18);text('с',608,389,mid,18)
  for(const [start,v,c] of [[p.lead,p.a,gold],[0,p.b,ice]]){
   if(option)dash(75,Y(start),570,Y(start+v*end),c)
   line(75,Y(start),T(t),Y(start+v*t),c,4);dot(T(t),Y(start+v*t),7,c)
  }
 }else if(id==='strobe'){
  card(time);card('s = '+nice(x)+' м',215,35,ice);card('v = '+nice(m.v)+' м/с',414,35,gold)
  const a=p.tilt*rad,L=Math.min(520,190/Math.sin(a)),scale=L/(4.5*m.a)
  g.save();g.translate(57,99);g.rotate(a)
  box(-20,0,L+35,16,6,grad(0,0,0,16,'#a2bdd6','#344961'))
  const unit=Math.max(.5,Math.ceil(36/scale*2)/2)
  for(let j=0;j<=L/scale;j+=unit){
   line(j*scale,2,j*scale,14,'#1b3853')
   if(j*scale<L-22)text(nice(j),j*scale,37,mid,15)
  }
  text('м',L+7,34,mid,16)
  if(option)for(let k=0;k<=3;k++){
   const u=L*k*k/9
   g.globalAlpha=t>=k?1:.42;dot(u,-14,14,'#305d78');dot(u,-14,10,ice)
   text(k+' с',u,-39,white,16)
  }
  g.globalAlpha=1
  const u=x*scale,sh=g.createRadialGradient(u-5,-21,0,u,-14,18)
  sh.addColorStop(0,'#fffada');sh.addColorStop(.4,gold);sh.addColorStop(1,'#a44b12')
  dot(u,-14,15,sh);line(u,-14,u+10*Math.sin(x/.09),-14-10*Math.cos(x/.09),'#82390b',3)
  g.restore()
  if(p.tilt<24&&!option){dash(57,99,272,99,mid);text(p.tilt+'°',224,91,mid,17)}
  for(let k=1;k<=3;k++){
   const u=23+201*(k-1),len=(2*k-1)*m.a/2
   box(u,335,189,60,10,'#152c44')
   text(k+'-я секунда',u+94,354,mid,16)
   text(t>=k?nice(len)+' м':'…',u+94,381,k===3?gold:ice,22)
   if(t>=k)box(u,390,189*(2*k-1)/5,5,3,k===3?gold:ice)
  }
 }else if(id==='ferry'){
  card(time);card('Снос  '+nice(x)+' м',225,35,gold)
  box(0,55,640,301,0,grad(0,55,550,350,'#15607e','#0f385f'))
  const k=Math.min(21,253/Math.max(1,Math.abs(m.drift))),u=320+k*x,v=334-k*y,top=334-k*12
  for(let i=0;i<55;i++){
   const j=65+(i*53)%285,a=((i*211+t*p.flow*k+960)%700)-40
   line(a,j,a+12+i%21,j,'#78ddf836',2)
  }
  for(const h of [top,334]){
   box(0,h===334?h+12:55,640,h===334?27:h-66,0,'#224c49')
   line(0,h+(h===334?12:-12),640,h+(h===334?12:-12),'#71ae96',4)
   box(320-k,h-10,2*k,20,3,'#d79858')
   line(320-k,h,320+k,h,'#744331')
  }
  line(320,top,320,top-28,white,3);poly([[321,top-28],[344,top-21],[321,top-14]],gold)
  dash(320,334,320,top,'#b3dce4')
  if(option)dash(320,334,320+k*m.drift,top,'#ffde87')
  line(320,334,u,v,white,3)
  const cx=m.drift<0?531:109,cy=269
  box(cx-97,134,196,161,13,'#09233bd9')
  const ax=cx+(m.vx-p.flow)*14,ay=cy-m.vy*14
  text('Скорости, м/с',cx,160,white,17)
  text('Лодка 3',cx-46,186,ice,16);text('Поток '+nice(p.flow),cx+42,186,gold,15)
  const net=cx+m.vx*14
  arrow(cx,cy,ax,ay,ice);arrow(ax,ay,net,ay,gold);arrow(cx,cy,net,ay,mint,3)
  text('12 м',m.drift<0?54:588,(334+top)/2,white,18)
  g.save();g.translate(u,v);g.rotate(p.angle*rad)
  poly([[-13,21],[-12,-11],[0,-30],[12,-11],[13,21]],white)
  box(-9,-12,18,29,6,'#dd832b');box(-7,-8,14,10,4,dark);box(-5,17,10,9,3,'#081934')
  g.restore()
  text('Курс  '+nice(p.angle)+'°',124,393,ice,21);text('Относительно берега  '+nice(Math.hypot(m.vx,m.vy))+' м/с',417,393,mint,18)
 }else{
  card(time);card('Тормоз  '+nice(m.force)+' Н',195,35,gold);card('Δx  '+nice(m.rel)+' м',446,35,ice)
  const k=450/(p.speed*6)
  function view(relative,j){
   const h=57+j*169,base=h+114,offset=relative?x:0,U=78+(x-offset)*k,V=78+(y-offset)*k
   box(15,h,610,157,14,relative?'#102f47':'#16283d')
   text(relative?'С тележки':'С земли',34,h+29,white,21,'left')
   text('Шайба  '+nice(relative?p.speed-m.v:p.speed)+' м/с',600,h+29,ice,19,'right')
   for(let i=-1;i<30;i++){
    const a=36+((i*40-k*offset)%560+560)%560
    if(i>=0&&i<14)line(a,base+6,a+13,base+6,'#607e9a',4)
   }
   box(29,base-37,579,5,2,'#87a5bc')
   box(U-39,base-32,78,23,5,gold)
   for(const dx of [-24,24]){dot(U+dx,base-8,9,dark);dot(U+dx,base-8,4,mid)}
   if(m.force)arrow(U,base-20,U-37,base-20,dark,3)
   box(V-18,base-52,36,15,6,ice);box(V-17,base-51,34,5,3,white)
   if(V-U>12)dash(U,base-58,V,base-58,mint)
   text(relative?'Тележка в покое':'Тележка  '+nice(m.v)+' м/с',35,h+145,gold,18,'left')
   text('x = '+nice(relative?m.rel:y)+' м',596,h+145,mid,18,'right')
  }
  view(option,0);view(!option,1)
 }
 timeBar()
}
