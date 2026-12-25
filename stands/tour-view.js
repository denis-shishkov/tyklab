import {drawChambers} from './feather-view.js';
import {amplitude,bubble,circuit,clamp,fmt,forces,melt,pulse,spring,water} from './tour-model.js';
import {render3} from './tour-space.js';
const gold='#ffbd60',ice='#69ddff',mint='#72f1c2',paper='#e9f4ff',dim='#98b0ce',ink='#0b172a',rail='#516b8e',tau=2*Math.PI;
export function draw(s,c){
 if(s.n===19)return drawChambers(c,s.fall);
 const w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
 const d=Math.min(devicePixelRatio,2);
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=w*d;c.height=h*d}
 const g=c.getContext('2d'),{n,p,t}=s;
 g.setTransform(c.width/720,0,0,c.height/376,0,0);
 const bg=g.createRadialGradient(320,130,10,360,182,460);bg.addColorStop(0,'#1b3853');bg.addColorStop(1,'#081225');g.fillStyle=bg;g.fillRect(0,0,720,376);
 function line(x,y,X,Y,color=rail,k=2,dash=[]){g.strokeStyle=color;g.lineWidth=k;g.setLineDash(dash);g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();g.setLineDash([])}
 function box(x,y,a,b,col,r=6){g.fillStyle=col;g.beginPath();g.roundRect(x,y,a,b,r);g.fill()}
 function text(str,x,y,col=paper,size=18,align='center'){g.fillStyle=col;g.textAlign=align;g.font='700 '+size+'px Manrope, sans-serif';g.textBaseline='middle';g.fillText(str,x,y)}
 function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
 function glow(x,y,r,col){const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,col+'90');grad.addColorStop(1,col+'00');dot(x,y,r,grad)}
 function ball(x,y,r,col=gold){
  const grad=g.createRadialGradient(x-r*.35,y-r*.45,0,x,y,r);
  for(const [a,b] of [[0,'#ffffff'],[.18,col],[.51,col],[.89,'#12213a'],[1,col]])grad.addColorStop(a,b);
  dot(x,y,r,grad);dot(x-r*.28,y-r*.47,r*.09,paper)
 }
 function path(arr,color,k=3){g.strokeStyle=color;g.lineWidth=k;g.beginPath();for(const [x,y] of arr)g.lineTo(x,y);g.stroke()}
 function arrow(x,y,X,Y,col){if(Math.hypot(X-x,Y-y)<1)return;line(x,y,X,Y,col,4);let a=Math.atan2(Y-y,X-x);for(let z of [-.5,.5])line(X,Y,X-13*Math.cos(a+z),Y-13*Math.sin(a+z),col,4)}
 function coil(x,y,X,Y,k=12){const pts=[[x,y]],a=Math.atan2(Y-y,X-x);
  for(let i=1;i<k*2;i++){let b=(i%2?7:-7);pts.push([x+(X-x)*i/(2*k)-b*Math.sin(a),y+(Y-y)*i/(2*k)+b*Math.cos(a)])}
  path([...pts,[X,Y]],ice,3)}
 function cart(x,y,col,name){
  box(x-46,y-33,92,41,'#08172a',9);box(x-43,y-36,86,33,col,8);box(x-39,y-32,78,23,'#162a42');text(name,x,y-21,paper,16);
  for(let a of [-28,28]){dot(x+a,y,12,'#071326');dot(x+a,y,8,rail);dot(x+a,y,4,col)}
 }
 function plot(x,y,W,H,title,arr,maxX,maxY,second=false){
  box(x,y,W,H,'#09162ace',12);text(title,x+15,y+20,dim,16,'left');
  const left=x+44,bottom=y+H-28,dx=(W-66)/maxX,dy=(H-68)/maxY;
  for(let i=0;i<3;i++){line(left,bottom-dy*maxY*i/2,x+W-18,bottom-dy*maxY*i/2,rail,1);text(fmt(maxY*i/2,1),left-6,bottom-dy*maxY*i/2,dim,14,'right')}
  text('0',left,bottom+15,dim,14);text(fmt(maxX,1),x+W-22,bottom+15,dim,14);
  for(let j=1;j<=(second?2:1);j++){
   const pts=arr.map(a=>[left+a[0]*dx,bottom-a[j]*dy]);if(!pts.length)continue;
   if(j===2)g.setLineDash([6,5]);path(pts,j===1?gold:ice,j===1?4:3);g.setLineDash([]);dot(...pts.at(-1),4,j===1?gold:ice)
  }
 }
 for(let x=0;x<720;x+=24)for(let y=0;y<376;y+=24)dot(x,y,1,'#ffffff15');
 if(s.view3&&render3(s,c,g))return;
 if(n===8){
  const {friction}=forces(s),x=129+Math.min(79,s.x*12);
  for(let j=-1;j<13;j++){const u=j*35-s.x*29%35;box(u,243,33,22,['#aa7e51','#72bce7','#435061'][p.floor],3)}
  box(x-47,149,94,94,'#bb7743');box(x-40,156,80,80,'#71452c');line(x-36,160,x+36,232,'#dc9c62',8);line(x+36,160,x-36,232,'#dc9c62',8);box(x-31,181,62,31,ink);text('4 кг',x,197);
  arrow(x,120,x+p.pull*7,120,gold);arrow(x,281,x-friction*7,281,ice);
  text('Тяга  '+fmt(p.pull)+' Н',x,92,gold);text('Трение  '+fmt(friction)+' Н',x,311,ice);
  const a=s.path[0]?.[0]||0;
  plot(396,64,302,241,'Тяга и трение · Н / с',s.path.map(([t,x,y])=>[t-a,x,y]),7,24,true);
  text(s.v>0?'Скользит':'Покой',185,41,mint,21);text('Пик трения  '+fmt(s.peak)+' Н',540,333,ice)
 }else if(n===9){
  const max=Math.max(9,s.x,s.y)+1;
  for(let j=0;j<2;j++){
   const y=131+j*140,col=j?ice:gold,x=77+(j?s.y:s.x)*275/max;
   line(33,y+13,390,y+13,rail,7);line(33,y+11,390,y+11,paper,1);
   text((j?'Б    '+p.force+' Н    '+fmt(p.mass):'А    3 Н    3')+' кг',40,y-74,col,19,'left');
   cart(x,y,col,fmt(j?s.y:s.x,1)+' м')
  }
  plot(399,64,304,248,'Скорость · м/с  /  время · с',s.path,4,Math.max(4,Math.ceil(s.w)),true);text('А — сплошная    Б ╌ пунктир',360,342,dim)
 }else if(n===11){
  const {cm,grams}=spring(s),end=113+cm*26;
  box(107,28,283,15,rail);box(129,43,9,297,rail);box(84,340,298,10,rail);
  coil(266,44,266,end);line(266,end,266,end+13,paper,3);
  box(218,end+11,96,44,p.load===4?'#b387fa':gold,9);text(p.load===4&&!s.reveal?'?':grams+' г',266,end+33,ink,22);
  line(168,113,461,113,dim,1,[5,6]);line(266,end,433,end,gold,3);
  for(let i=0;i<=12;i++){let y=113+i*13;line(442,y,442+(i%2?9:24),y,paper,2);if(!(i%2))text(i/2+'',487,y,dim,16)}
  text('см',481,78);text('Твоя шкала',590,78,mint,18);for(let m of [0,...s.marks]){box(520,100+m*.52,134,26,'#1b4c58');text(m+' г',587,113+m*.52,mint,16)}
  text('Ноль',192,94,dim,17)
 }else if(n===15||n===16){
  const l=n===15?156*p.length:175,x0=n===15?360:203;
  box(75,26,570,13,rail);line(79,27,641,27,ice,2);
  function bob(X,L,a,c){const x=X+L*Math.sin(a),y=36+L*Math.cos(a);
   line(X,36,X,36+L,rail,1,[6,6]);line(X,36,x,y,paper,3);dot(X,36,7,c);ball(x,y,22,c);return [x,y]}
  const A=bob(x0,l,s.ang,gold);
  if(n===16){
   const B=bob(517,175*p.length,s.ang2,ice);
   if(p.link)coil(A[0]+22,A[1],B[0]-22,B[1],p.link*9);
   const max=Math.max(0,t-10);
   for(let j of [1,2])path(s.path.filter(r=>r[0]>=max).map(r=>[52+61*(r[0]-max),320-r[j]*80]),j===1?gold:ice,3);
   line(47,320,667,320,rail,1);text('А',116,196,gold,24);text('Б',619,196,ice,24);
  }else{
   box(35,279,650,80,'#9b7955',10);box(46,283,626,72,'#302d32',8);
   for(let j=0;j<28;j++){let x=660-j*23-s.arc*23%23;if(x>=47)line(x,284,x,292,dim,1)}
   for(let j=0;j<23;j++){let k=(j/23+t*3)%1;dot(A[0]+(656-A[0])*k,A[1]+(319-s.ang*75-A[1])*k,1.6,gold)}
   const pts=s.path.filter(q=>s.arc-q[0]<26).map(q=>[656-(s.arc-q[0])*23,319-q[1]*75]);
   path(pts,gold,4);for(let j=1;j<pts.length;j+=2)dot(pts[j][0],pts[j][1]+Math.sin(j*21)*4,1,gold);
   arrow(156,247,62,247,mint);text('Лента',112,221,mint)
  }
 }else if(n===24){
  line(22,230,698,230,rail,12);line(24,225,696,225,ice,2);
  for(let i=0;i<=12;i++)line(54+i*51,240,54+i*51,249,dim);
  for(const [x,v,m,col,k] of [[s.x1,s.v1,2,gold,'А'],[s.x2,s.v2,p.mass,ice,'Б']]){
   const X=360+x*92;cart(X,211,col,k+' '+fmt(m)+' кг');arrow(X,161,X+v*22,161,col);text(fmt(v)+' м/с',X,133,col,16)
  }
  text(s.after?'После удара':'До удара',360,58,paper,23);
  text('Импульс А',152,289,gold);text('Импульс Б',563,289,ice);
  text(fmt(2*s.v1)+'   +   '+fmt(p.mass*s.v2)+'   =   '+fmt(2*s.v1+p.mass*s.v2)+' кг·м/с',360,326,mint,23)
 }else if(n===39||n===40){
  const {ia,ib,total}=circuit(p);
  function wire(x,y,X,Y,i){line(x,y,X,Y,i?mint:rail,6);if(i)line(x,y,X,Y,ink,2,[10,15])}
  const par=p.parallel,top=90;
  wire(94,top,244,top,total);wire(94,top,94,175,total);wire(94,208,94,291,total);wire(94,291,633,291,total);wire(633,top,633,291,total);
  line(61,175,127,175,gold,7);line(76,208,112,208,ice,7);text(p.volts+' В',47,194,paper,17);text('+',61,149,gold);
  if(n===39){wire(244,top,p.power?286:280,p.power?90:56,total);wire(286,90,633,90,total);dot(244,90,7,paper);dot(286,90,7,paper)}
  else wire(244,90,633,90,total);
  if(par)for(const x of [342,535]){wire(x,90,x,195,x===342?ia:ib);wire(x,195,x,291,x===342?ia:ib)}
  function lamp(x,y,i,tag,off){
   if(off){dot(x,y,29,ink);text('×',x,y,dim,32);text(tag+' · пусто',x,y+51,dim,16);return}
   if(i)glow(x,y,52+Math.min(i*72,75),gold);
   dot(x,y,33,i?gold:dim);dot(x,y,29,i?'#ffe89b':ink);
   for(let z of [-1,1])line(x-14,y+14*z,x+14,y-14*z,i?'#b77514':rail,4);
   text(tag,x,y+52,paper,18)
  }
  lamp(342,par?192:90,ia,'А',p.sockets===0);lamp(535,par?192:90,ib,'Б',p.bulb===0||p.sockets<2);
  if(n===39){
   for(let i=0;i<3;i++){
    const x=[168,438,630][i],col=p.probe===i?gold:ice;
    dot(x,90,17,col);text(i+1,x,90,ink,16);line(x,110,x,188,col,1,[4,4]);
    box(x-57,190,114,60,col);box(x-54,193,108,54,ink);
    text(s.probes[i]!=null?fmt(s.probes[i])+' А':'—',x,220,col,21)
   }
  }
  text(total?'Контур замкнут':'Разрыв цепи',360,338,total?mint:dim,20)

 }else if(n===57){
  function hand(x,y,col,scale=1){
   g.save();g.translate(x,y);g.scale(scale,scale);box(-39,-6,82,92,col,29);box(-24,50,53,98,col,6);
   for(let j=0;j<4;j++){let l=[66,84,76,54][j];box(j*21-39,-l,18,l+41,col,10)}
   g.rotate(-.63);box(-60,-29,22,78,col,11);g.restore()
  }
  g.save();g.beginPath();g.roundRect(35,42,650,218,14);g.clip();
  const off=document.createElement('canvas');off.width=720;off.height=376;
  const h=off.getContext('2d');
  // Accumulate the three unoccluded channels in screen space.
  g.fillStyle='#000';g.fillRect(0,0,720,376);
  for(let i=0;i<3;i++)if([p.red,p.green,p.blue][i]){
   const x=360+p.offset+(1-i)*p.spread;
   g.globalCompositeOperation='lighter';g.fillStyle=['#f00000','#00f000','#0000f0'][i];

   h.clearRect(0,0,720,376);h.globalCompositeOperation='source-over';h.fillStyle=g.fillStyle;h.fillRect(0,0,720,376);
   h.globalCompositeOperation='destination-out';h.save();h.translate(x,140);
   function cut(x,y,w,b,r){h.beginPath();h.roundRect(x,y,w,b,r);h.fill()}
   cut(-39,-6,82,92,29);cut(-24,50,53,98,6);
   for(let j=0;j<4;j++){let l=[66,84,76,54][j];cut(j*21-39,-l,18,l+41,10)}
   h.rotate(-.63);cut(-60,-29,22,78,11);h.restore();g.drawImage(off,0,0)
  }
  g.restore();
  for(let i=0;i<3;i++){
   const x=112+248*i,col=['#ff5264','#69ff93','#538cff'][i],on=[p.red,p.green,p.blue][i];
   if(on)glow(x,323,63,col);dot(x,323,28,rail);dot(x,323,23,on?col:ink);text('RGB'[i],x,323,on?ink:dim,20)
  }
  hand(360+p.offset,244,ink,.24)
 }else if(n===80){
  const k=.0169,pt=([x,y])=>[346+x*k,189-y*k];
  for(let j=1;j<=155;j++)dot(720*Math.abs(Math.sin(j*137)),376*Math.abs(Math.cos(j*11)),j%7===1?1.4:.6,dim);
  g.strokeStyle=rail;g.lineWidth=1;g.setLineDash([6,5]);g.beginPath();g.arc(346,189,8000*k,0,tau);g.stroke();g.setLineDash([]);
  glow(346,189,147,ice);ball(346,189,6371*k,'#248bec');
  g.save();g.beginPath();g.arc(346,189,6371*k,0,tau);g.clip();
  for(let j=0;j<21;j++){
   const X=346+77*Math.sin(3*j),Y=189+95*Math.sin(2*j);
   dot(X,Y,9+j%5*4,'#67dfbd66');dot(X+16,Y+5,9,'#94dfaa88')
  }
  g.restore();text('Земля',346,189,paper,21);
  for(let [i,tr] of s.traces.entries()){let col=[ice,mint,'#ea9dff'][i];path(tr.points.map(pt),col,2);text(tr.v+' км/с',82,103+i*31,col)}
  path(s.path.map(pt),gold,3);let [x,y]=pt([s.x,s.y]);
  arrow(x,y,x+s.v*8,y-s.w*8,gold);box(x-24,y-6,48,12,'#72b4ff',1);box(x-7,y-10,14,20,paper,2);
  text('Старт',546,202,dim,16);text('r₀ = 8000 км',591,327,ice,16)
 }else if(n===89||n===93){
  const boat=n===89,y=110+s.y*505;
  const tank=(x,W)=>{box(x,52,W,289,'#b3edff24',18);box(x+6,108,W-12,226,'#2699df5c',12);line(x+5,108,x+W-5,108,ice,3);for(let i=0;i<11;i++)line(x+10,118+i*20,x+24,118+i*20,dim)};
  if(boat){
   tank(32,416);
   if(p.shape){
    const Y=y-(water(p).floats?80:63);
    g.beginPath();g.moveTo(98,Y);g.lineTo(392,Y);g.lineTo(335,y);g.lineTo(148,y);g.closePath();g.fillStyle=water(p).floats?'#132842':'#214568';g.fill();g.lineWidth=8;g.strokeStyle='#bccde1';g.stroke();
    for(let i=0;i<p.cargo;i++)box(164+i%5*33,y-16-Math.floor(i/5)*17,28,14,gold,5)
   }else ball(244,y-22,22,'#adc6e0');
   const {displaced}=water(p);text('Вытеснение',573,69,dim);
   for(let j of [0,1]){
    let x=485+101*j,l=j?displaced:.1;
    box(x,114,77,161,'#a5eaff30');box(x+4,270-l*66,69,l*66,ice,4);
    text(fmt(l)+' л',x+39,94,ice,16);text(j?'Сейчас':'Шар',x+38,301,paper,16)
   }
  }else{
   const {air}=bubble(p),b=air*32;
   box(192,28,105,51,rail);tank(129,233);
   box(221,y-40,48,73,'#b2d8e6',19);box(226,y-36,38,64,'#2585bd',16);
   box(226,y-36,38,b,paper,15);box(235,y+23,20,20,gold,6);
   for(let i of [-1,1])arrow(245+201*i,170,245+i*(177-(p.squeeze-100)*.7),170,gold);
   line(272,y,477,170,dim,1,[4,5]);dot(556,168,91,rail);dot(556,168,87,'#236ca7');
   ball(556,168,Math.cbrt(air)*46,ice);text('Воздух',556,292,paper);text(fmt(air)+' мл',556,320,ice,20)
  }
 }else if(n===101){
  const points=Array.from({length:181},(_,j)=>[48+j*624/180,188-9*pulse(s,j/30)]);
  line(48,188,672,188,rail,1,[5,6]);path(points,ice,4);
  for(let j=0;j<points.length;j+=6)dot(...points[j],4,paper);
  line(360,77,360,281,dim,2,[4,7]);ball(...points[90],13,gold);text('Бусина · 3 м',360,328,gold);
  line(675,42,675,330,paper,6);dot(...points.at(-1),11,p.fixed?gold:paper);dot(...points.at(-1),6,ink);
  text(p.fixed?'Зажим':'Кольцо',603,44);arrow(280,40,s.arc<6?423:155,40,mint);
  text('Дёрни здесь',94,328,ice,16)
 }else if(n===103){
  for(let j=0;j<280;j++){
   let x=j/140-1,v=amplitude(p,x);
   box(80+2*j,66,2.1,172,'rgba(75,213,255,'+v*.32+')',0);
  }
  for(let i=0;i<2;i++){
   const x=i?670:50;box(x-28,67,56,169,rail,10);
   for(let y of [106,189]){dot(x,y,24,ink);ball(x,y,15,i&&!p.speaker?rail:gold)}
  }
  const X=360+p.pos*280;
  line(X,62,X,294,gold,3);ball(X,146,16,paper);box(X-6,159,12,39,paper);
  const pts=Array.from({length:281},(_,j)=>[80+j*2,327-amplitude(p,j/140-1)*32]);path(pts,ice,3);dot(X,327-amplitude(p,p.pos)*32,7,gold);
  text('Микрофон   '+fmt(p.pos)+' м',360,31,paper);text('−1 м',81,351,dim);text('0',360,351,dim);text('+1 м',640,351,dim)
 }else if(n===115){
  const {left,temp}=melt(s);
  glow(170,303,125,'#ff7327');box(44,297,253,32,'#613a30');box(52,299,236,10,gold);
  box(68,59,208,235,'#88ccef33',18);box(73,132,198,154,'#279ce6a0',12);
  for(let j=0;j<6;j++){
   const k=42*Math.cbrt(left/120);
   if(k>.1){box(110+j%3*58-k/2,126+Math.floor(j/3)*36,k,k,'#c4faff',5)}
  }
  box(231,47,18,195,paper);box(236,223-temp*1.98,8,14+temp*1.98,'#ff576a');dot(240,232,11,'#ff576a');
  text(fmt(temp,1)+' °C',143,89,paper,22);text(p.watts+' Вт',170,350,gold);
  plot(316,62,383,252,'Температура · °C   /   время · с',[[0,0],...s.path],Math.max(100,t),80);
  text('Осталось льда   '+fmt(left,1)+' г',495,345,ice)
 }
}
