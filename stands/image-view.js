import {drawInstrument,trackable} from './instrument-view.js';
import {drawPorro} from './porro.js';
import {calculate,folded,vision,clamp,fmt,sign} from './image-model.js';
const gold='#ffc067',sky='#76e3ff',mint='#68edbd',pink='#ff8498',gray='#aec2dd',white='#eaf3ff';
const tau=2*Math.PI;
function line(g,x,y,x1,y1,color,w=1,dash=[]){
 g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.strokeStyle=color;g.lineWidth=w;g.setLineDash(dash);g.stroke();g.setLineDash([])
}
function dot(g,x,y,r,color){g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=color;g.fill()}
function gradient(g,x,w,...colors){
 const q=g.createLinearGradient(x,0,x+w,0);colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),v));return q
}
function label(g,value,x,y,col=gray,size=12){
 g.font='700 '+size+'px Manrope, sans-serif';g.textAlign='center';g.textBaseline='middle';
 const w=g.measureText(value).width;
 x=clamp(x,w/2+4,g.canvas.clientWidth-w/2-4);
 g.fillStyle='#061127d9';g.fillRect(x-w/2-3,y-size*.72,w+6,size*1.45);
 g.fillStyle=col;g.fillText(value,x,y)
}
function lens(g,x,y,R,positive){
 const t=clamp(R*.14,4,12),a=positive?.10*t:t,b=positive?1.88*t:-.48*t;
 g.beginPath();g.moveTo(x-a,y-R);g.quadraticCurveTo(x-b,y,x-a,y+R);
 g.lineTo(x+a,y+R);g.quadraticCurveTo(x+b,y,x+a,y-R);g.closePath();
 g.fillStyle=gradient(g,x-t,2*t,'#c7ffff','#449ad4ac','#3551a482','#56cff299','#efffff');g.fill();
 g.lineWidth=1.2;g.strokeStyle='#b9ffff';g.stroke()
}
function arrow(g,x,y,Y,col,w=2.8){
 const dir=Math.sign(Y-y)||1;
 line(g,x,y,x,Y,col,w);
 line(g,x,Y,x-5,Y-dir*8,col,w);line(g,x,Y,x+5,Y-dir*8,col,w)
}
function ray(g,x,y,X,Y,color,dash=false){
 if(!dash)line(g,x,y,X,Y,color+'20',4);
 line(g,x,y,X,Y,color+(dash?'99':'da'),1.35,dash?[4,4]:[])
}
function guide(g,x,h,color){
 line(g,x,32,x,h-32,color+'85',1,[4,5]);
 dot(g,x,h-31,6,color);dot(g,x,h-31,2.4,'#122745')
}
function bench({g,p,m,w,h,y,small,handles}){
 const last=m.second?p.gap:0,sg=m.mirror?-1:1;
 const screen=last+sg*p.screen,img=m.v===null?null:last+sg*m.v;
 const actual=[-p.u,0,last];if(!p.virtual)actual.push(screen);
 const lo=Math.min(...actual),hi=Math.max(...actual);
 const show=img!==null&&img>=lo-2*(hi-lo)-18&&img<=hi+2*(hi-lo)+18;
 if(show)actual.push(img);
 const left=Math.min(...actual,-36),right=Math.max(...actual,48);
 const sx=(w-60)/Math.max(1,right-left),X=x=>30+sx*(x-left);
 const screenExtent=p.virtual?0:Math.min(36,3*Math.abs(m.screenMag)+m.blur);
 const sy=(h/2-42)/Math.max(5,p.diameter*.7,screenExtent,show?Math.min(22,3*Math.abs(m.mag)):5);
 const Y=v=>y-v*sy;
 const src=p.flip?-3:3,focus=img!==null?Y(src*m.mag):0;
 const x0=X(-p.u),x1=X(0),x2=X(last),xs=X(screen);
 if(p.scale){
  const gap=sx>12?5:sx>4?10:20;
  for(let n=Math.ceil(left/gap);n<=right/gap;n++){
   const x=X(n*gap);line(g,x,y-4,x,y+4,'#8ba4c2b0');
   if(n!==0)label(g,''+(n*gap),x,y+14,gray,10)
  }
  for(const f of [-Math.abs(p.f),Math.abs(p.f)])if(m.k&&X(f)>6&&X(f)<w-6){
   dot(g,X(f),y,3,gold);label(g,'F',X(f),y-13,gold,11)
  }
 }
 if(!p.virtual){
  guide(g,xs,h,m.sharp?mint:sky);
  line(g,xs,34,xs,h-34,m.sharp?mint:sky,3);
  const a=Y(src*m.screenMag),size=Math.max(2,m.blur*sy);
  line(g,xs,clamp(a-size,33,h-33),xs,clamp(a+size,33,h-33),'#fff2a1',5);
  label(g,'Экран',xs,h-13,mint,11);
  handles.push({key:'screen',x:xs,step:sg/sx})
 }
 if(p.rays){
  g.save();g.beginPath();g.rect(0,29,w,h-58);g.clip();
  const bundle=p.principal&&m.k?[src,0,...(Math.abs(p.u-p.f)>.001?[src*p.f/(p.f-p.u)]:[])]:[-2,-1,0,1,2].map(i=>p.diameter*i/4);
  for(const [i,r] of bundle.entries()){
   const theta=(r-src)/p.u-m.k*r;
   const exitY=r+last*theta,exitSlope=theta-(m.second?exitY/p.f2:0);
   const color=i===1?gold:i%2?sky:mint;
   ray(g,x0,Y(src),x1,Y(r),color);
   if(m.second)ray(g,x1,Y(r),x2,Y(exitY),color);
   const end=p.virtual?(sg>0?w:0):xs;
   ray(g,x2,Y(exitY),end,Y(exitY+exitSlope*sg*(end-x2)/sx),color);
   if(m.v!==null&&(m.v<0||!p.virtual&&m.v>p.screen))ray(g,p.virtual||m.v<0?x2:xs,p.virtual||m.v<0?Y(exitY):Y(exitY+p.screen*exitSlope),X(img),focus,color,true)
  }
  g.restore()
 }
 arrow(g,x0,y,Y(src),gold);
 label(g,p.mode==='projector'?'Слайд':'Предмет',x0,16,gold,small?10:12);
 dot(g,x0,y,5,gold);handles.push({key:'u',x:x0,step:-1/sx});
 const R=Math.min(h/2-31,Math.max(16,p.diameter*sy/2+6,p.principal?Math.abs(src*sy):0));
 if(m.mirror){
  const bulge=p.flat?0:Math.sign(p.f)*Math.min(R*.55,R*R/(3*sy*Math.abs(p.f)));
  g.beginPath();g.moveTo(x1-bulge,y-R);g.quadraticCurveTo(x1+bulge,y,x1-bulge,y+R);
  g.lineWidth=7;g.strokeStyle='#59748e';g.stroke();g.lineWidth=2;g.strokeStyle=white;g.stroke()
 }else if(p.first)lens(g,x1,y,R,p.f>0);
 else{line(g,x1,40,x1,y-p.diameter*sy/2,gray,4);line(g,x1,h-40,x1,y+p.diameter*sy/2,gray,4)}
 if(!m.mirror&&p.first)handles.push({key:'lens',x:x1,step:1/sx});
 label(g,m.mirror?'Зеркало':p.first?'Линза 1':'Щель',x1,h-13,sky,11);
 if(m.second){
  lens(g,x2,y,Math.max(R,(h-76)/2),p.f2>0);label(g,'Линза 2',x2,16,sky,11);
  handles.push({key:'gap',x:x2,step:1/sx})
 }
 if(show){
  const px=X(img),end=clamp(focus,38,h-37);
  arrow(g,px,y,end,m.type==='virtual'?pink:mint,2);
  if(Math.abs(x0-px)>62&&(!m.second||Math.abs(x2-px)>58))label(g,m.type==='virtual'?'Мнимое':'Образ',px,16,m.type==='virtual'?pink:mint,11)
 }else if(m.type==='infinity')label(g,'Образ на ∞',w-57,16,mint,11);
 else if(img!==null)label(g,(img<0?'← ':'')+'Образ '+fmt(m.v,1)+' см'+(img>0?' →':''),w/2,16,mint,11)
}
function telescope({g,p,m,w,h,y,small,handles}){
 const x=w*.16,sx=w*.67/50,xe=x+sx*p.length,mid=(xe+x)/2;
 const amp=(h*.27)/3,span=p.aperture*amp/2;
 if(p.scale){
  const xf=x+sx*p.fo;
  if(p.objective){dot(g,xf,y,3.8,gold);label(g,'F',xf,y-14,gold)}
  if(p.ocular){dot(g,xe-sx*p.fe,y,3.3,mint);label(g,'F',xe-sx*p.fe,y+16,mint)}
 }
 g.save();g.beginPath();g.rect(0,30,w,h-60);g.clip();
 if(p.rays)for(let i=-2;i<=2;i++){
  const a=i/2*span,b=a*m.a,col=i===0?gold:sky;
  ray(g,0,y-a,x,y-a,col);
  ray(g,x,y-a,xe,y-b,col);
  ray(g,xe,y-b,w,y-b-m.c*a*(w-xe)/sx,col)
 }
 g.restore();
 if(p.objective)lens(g,x,y,span+12,true);
 if(p.ocular)lens(g,xe,y,Math.min(h*.32,Math.max(29,Math.abs(m.a)*span+9)),p.fe>0);
 label(g,p.objective?'Объектив':'Без объектива',x,16,sky,small?10:12);
 label(g,p.ocular?'Окуляр':'Без окуляра',xe,h-13,sky,small?10:12);
 guide(g,xe,h,mint);handles.push({key:'length',x:xe,step:1/sx});
 label(g,fmt(p.length,1)+' см',mid,small?37:16,gold,11);
 if(p.prisms)label(g,'Путь развёрнут',w*.52,h-34,gray,11)
}
// Map vergence monotonically to the opening of the bundle. In the
// teaching view we expand small differences and bound extreme settings.
// All reported distances and the image preview still come from vision().
export function eyeGeometry(p,w,h){
 const m=vision(p),bare=vision(p,false);
 const R=Math.min(h*.385,w*.207),x=w*.44;
 const sx=R*1.64*60,gap=sx*m.gap,xg=x-gap,xr=x+sx*m.retina;
 const spread=d=>p.magnify?1+.64*Math.tanh(d/3.1):1+d*m.gap;
 const shift=r=>p.magnify?R*.51*Math.tanh(r.delta/1.35):sx*r.delta/1000;
 const ratio=spread(p.near-(p.glasses?p.power:0)),incident=spread(p.near);
 const half=p.magnify?R*(.21+.052*p.pupil):p.pupil*.0005*sx;
 const from=half/ratio;
 // With a strong positive lens only a narrower input bundle fits the drawing.
 const aperture=Math.min(1,.69*R/from);
 return {R,x,xg,xr,xf:xr+shift(m),xb:xr+shift(bare),
  height:half*aperture,from:from*aperture,slope:(incident-1)/gap}
}
function target(g,x,y,col,r){
 const halo=g.createRadialGradient(x,y,0,x,y,2.4*r);
 halo.addColorStop(0,col+'99');halo.addColorStop(1,col+'00');
 dot(g,x,y,2.4*r,halo);
 g.lineWidth=4;g.strokeStyle='#04142f';g.beginPath();g.arc(x,y,r,0,tau);g.stroke();
 g.lineWidth=2;g.strokeStyle=col;g.stroke();
 dot(g,x,y,4,'#06162b');dot(g,x,y,2.7,white)
}
function eye({g,p,m,w,h,y,small}){
 const {R,x,xg,xr,xf,xb,height,from,slope}=eyeGeometry(p,w,h);
 const retina='#ffa17b',col=m.sharp?mint:gold,sz=small?11:13,ring=small?7:9;
 const compare=p.glasses&&Math.abs(p.power)>.001&&p.rays;
 const center=(xr+x)/2-.13*R;
 g.beginPath();g.ellipse(center,y,xr-center,R,0,0,tau);
 g.fillStyle=gradient(g,x-.26*R,xr-x+.26*R,'#225473','#173557','#102441');g.fill();
 g.lineWidth=2;g.strokeStyle='#7fa8c9';g.stroke();
 g.beginPath();g.ellipse(center,y,xr-center,R,0,-.8,.8);
 g.strokeStyle=retina;g.lineWidth=5;g.stroke();
 line(g,xr,y-R*.54,xr,y+R*.54,retina+'a0',1.5,[3,4]);
 for(const i of [-1,1])line(g,x-7,y+i*.73*R,x-7,y+i*(height+4),sky,5);
 lens(g,x,y,R*.68,true);
 if(p.glasses){
  if(p.power===0){
   g.fillStyle='#65d6ff40';g.fillRect(xg-3,y-.75*R,6,1.5*R);
   g.strokeStyle=sky;g.lineWidth=1;g.strokeRect(xg-3,y-.75*R,6,1.5*R)
  }else lens(g,xg,y,R*.75,p.power>0)
 }
 function cone(focus,ghost){
  for(const i of [-1,-.5,.5,1]){
   const entry=ghost?Math.min(height,from*(1+slope*(x-xg))):height;
   const end=y-entry*i*(1-(xr-x)/(focus-x));
   ray(g,x,y-entry*i,xr,end,ghost?pink:mint,ghost);
   if(focus>xr)ray(g,xr,end,focus,y,ghost?pink:mint,true)
  }
 }
 if(p.rays){
  if(compare)cone(xb,true);
  const start=slope>0?Math.max(0,xg-1/slope):0;
  for(const i of [-1,-.5,.5,1]){
   const Y=y-from*i;
   if(compare&&Math.abs(i)===1){
    const t=Math.min(x-xg,(.7*R/from-1)/(slope||1e-10));
    ray(g,xg,Y,xg+t,Y-from*i*slope*t,pink,true)
   }
   ray(g,start,Y+from*i*slope*(xg-start),xg,Y,compare?gold:mint);
   ray(g,xg,Y,x,y-height*i,mint);
   if(compare)dot(g,xg,Y,Math.abs(i)===1?3.5:2,white)
  }
  ray(g,start,y,xr,y,gold);
  cone(xf,false)
 }
 // Separate the two annotations even when both focal spots nearly coincide.
 const top=15,bottom=h-15;
 const fx=clamp(xf,x+46,w-(small?61:84));
 line(g,xf,y-ring-3,xf,top+18,col+'ad');
 line(g,xf,top+18,fx,top+9,col+'ad');
 const rx=clamp(xr,x+85,w-37);
 line(g,xr,y+.57*R,rx,bottom-10,retina);
 if(compare){
  const bx=Math.min(xb,rx-(small?77:102));
  line(g,xb,y+6,xb,y+.4*R,pink,1,[3,3]);
  line(g,xb,y+.4*R,bx,bottom-10,pink,1,[3,3]);
  dot(g,xb,y,5,'#182a48');dot(g,xb,y,3.5,pink);
  label(g,'Без очков',bx,bottom,pink,sz)
 }
 target(g,xf,y,col,ring);
 label(g,'Фокус',fx,top,col,sz+1);
 label(g,'Сетчатка',rx,bottom,retina,sz);
 label(g,'Глаз',x,top,white,sz);
 label(g,p.glasses?'Очки':'Без очков',xg,top,p.glasses?sky:gray,sz);
 if(p.glasses)label(g,sign(p.power,3)+' дптр',xg,bottom,sky,sz)
}
export function diagram(canvas,s){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
 const g=canvas.getContext('2d'),y=h/2;
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.lineCap='round';
 if(s.p.scale){
  for(let i=0;i<w;i+=22)line(g,i,0,i,h,'#8ab2ee13');
  for(let i=y%22;i<h;i+=22)line(g,0,i,w,i,'#8ab2ee13')
 }
 s.handles=[];
 if(folded(s.p)){
  const progress=s.flight?(performance.now()-s.flight)/3800:-1;
  drawPorro({g,p:s.p,w,h,small:w<520,progress},{line,lens,dot,label});
  return
 }
 line(g,0,y,w,y,'#b7d5ff78',1,[5,6]);
 if(trackable(s.p)){
  const progress=s.flight?(performance.now()-s.flight)/3800:-1;
  drawInstrument({g,w,h,y,small:w<520,p:s.p,m:calculate(s.p),handles:s.handles,progress},{line,lens,dot,ray,label,guide,arrow});
  return
 }
 const draw=s.p.mode==='eye'?eye:s.p.mode==='binoculars'?telescope:bench;
 draw({g,w,h,y,small:w<520,p:s.p,m:calculate(s.p),handles:s.handles})
}
