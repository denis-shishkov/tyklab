// A curved mirror in the plane of the viewport, facing a moving 3D scene.
// Rays reflect about the local surface normal, then intersect solid ellipsoids.
function reflected(canvas,mode,bend,distance,t){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 const frame=g.createImageData(w,h),pixels=frame.data;
 const bodies=[];
 function add(x,y,z,a,b,c,color){
  bodies.push([x,y,z,1/a**2,1/b**2,1/c**2,color>>16,(color>>8)&255,color&255])
 }
 const wave=Math.sin(t*3),x=.46*Math.sin(t*.87),z=distance,bob=.035*Math.cos(t*3);
 const suit=0x3371dc,metal=0xa9d9f9,visor=0x132745,gold=0xff993d;
 for(const i of [-1,1]){
  add(x+i*.18,.29,z+.09*wave*i,.13,.26,.15,suit);
  add(x+i*.18,.105,z-.09+.09*wave*i,.16,.105,.23,metal);
  add(x+i*.43,1+bob+.14*wave*i,z,.125,.23,.14,metal);
  add(x+i*.52,.91+bob+.31*wave*i,z-.07,.135,.135,.14,gold)
 }
 add(x,.8+bob,z,.345,.45,.24,suit);
 add(x,1+bob,z-.21,.145,.12,.068,gold);
 add(x,1.52+bob,z,.485,.41,.38,metal);
 add(x,1.51+bob,z-.19,.43,.305,.26,visor);
 for(const i of [-1,1])add(x+i*.16,1.51+bob,z-.439,.046,.078,.035,0x71ffff);
 add(x,1.97+bob,z,.07,.095,.07,0xff7844);
 add(-1.36,.32+Math.abs(Math.sin(t*2))*.95,1.6,.32,.32,.32,0xff8234);
 for(let i=0;i<3;i++)add(1.38,.22+i*.44,2,.22,.22,.22,[0x39e5ba,0xffb944,0xfa6b92][i]);
 const curve=bend/100,eye=4.8;
 function surface(X,Y){
  if(mode===3)return curve*.085*(Math.cos(X*5)+.52*Math.cos(Y*6));
  return (mode===1?1:mode===2?-1:0)*curve*.15*(X*X+Y*Y)
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const u=(i-w/2)*2.02/h,v=(h/2-j)*2.02/h;
  let X=u,Y=v,Z=0;
  for(let k=0;k<4;k++){Z=surface(X,Y);X=u*(1-Z/eye);Y=v*(1-Z/eye)}
  const nx=(surface(X,Y)-surface(X+.001,Y))*1000,ny=(surface(X,Y)-surface(X,Y+.001))*1000;
  const dot=2*(u*nx+v*ny-eye)/(1+nx*nx+ny*ny);
  const a=u-dot*nx,b=v-dot*ny,c=-eye-dot;
  Y+=1.13;
  let depth=c>0?(7-Z)/c:100,R=19,G=31,B=55;
  const floor=b<0?-Y/b:Infinity;
  if(floor<depth){
   depth=floor;
   const check=(Math.floor((X+a*depth)*2)+Math.floor((Z+c*depth)*2))&1;
   R=check?32:56;G=check?61:97;B=check?89:127
  }else if(c>0){
   const px=X+a*depth,py=Y+b*depth;
   if(Math.abs(Math.cos(px*2))>.99||Math.abs(py-1)<.04||Math.abs(py-3)<.03){R=48;G=103;B=137}
   if(Math.abs(py-2.6)<.11){R=30;G=176;B=185}
  }
  for(let k=0;k<bodies.length;k++){
   const q=bodies[k],dx=X-q[0],dy=Y-q[1],dz=Z-q[2];
   const A=a*a*q[3]+b*b*q[4]+c*c*q[5],D=a*dx*q[3]+b*dy*q[4]+c*dz*q[5];
   if(D>=0)continue;
   const det=D*D-A*(dx*dx*q[3]+dy*dy*q[4]+dz*dz*q[5]-1);
   if(det<=0)continue;
   const d=(-D-Math.sqrt(det))/A;if(d<0||d>=depth)continue;
   depth=d;
   const l=(dx+a*d)*q[3],m=(dy+b*d)*q[4],n=(dz+c*d)*q[5];
   const light=(-.48*l+.67*m-.55*n)/Math.sqrt(l*l+m*m+n*n);
   const shade=.55+.47*light,shine=75*Math.max(0,light)**12;
   R=q[6]*shade+shine;G=q[7]*shade+shine;B=q[8]*shade+shine
  }
  const pos=(j*w+i)*4;pixels[pos]=R;pixels[pos+1]=G;pixels[pos+2]=B;pixels[pos+3]=255
 }
 g.putImageData(frame,0,0)
}
const gold='#ffbd69',mint='#78efd5',blue='#89cdff';
function drawOptics(canvas,kind,mode,v,t){
 const g=canvas.getContext('2d'),w=800,h=360;
 const text=(s,x,y,color='#deeaff',size=19)=>{g.fillStyle=color;g.font='700 '+size+'px Manrope,sans-serif';g.textAlign='center';g.fillText(s,x,y)};
 function path(col,width,...pts){g.strokeStyle=col;g.lineWidth=width;g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.stroke()}
 function dot(x,y,r,col){g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 function lens(x,r){g.fillStyle='#78bdff40';g.strokeStyle=blue;g.lineWidth=3;g.beginPath();g.ellipse(x,175,10,r,0,0,7);g.fill();g.stroke()}
 function ray(...pts){
  path(gold,2,...pts);
  const u=t*1.1%(pts.length-1),i=Math.floor(u),a=pts[i],b=pts[i+1];
  dot(a[0]+(b[0]-a[0])*(u-i),a[1]+(b[1]-a[1])*(u-i),4,'#fff7c0')
 }
 g.fillStyle='#09152a';g.fillRect(0,0,w,h);
 for(let i=0;i<80;i++)dot((i*73)%800,(i*179)%360,i%3*.45+.4,'#a5caf567');
 path('#385371',1,[16,175],[542,175]);
 if(kind==='telescope'){
  const r=46+v*1.6;
  for(const i of [-1,1])for(const j of [.52,.91]){
   const y=i*j*r;
   if(!mode)ray([16,175+y],[128,175+y],[394,175],[490,175-y*96/266],[545,175-y*96/266]);
   if(mode===1)ray([16,175+y],[496,175+y],[235-y*.24,175-y*.24],[235,70]);
   if(mode===2)ray([16,175+y],[458,175+y],[177,175-y*.25],[522,175])
  }
  if(!mode){lens(128,r);lens(490,55);text('Объектив',128,329);text('Окуляр',480,267);text('Фокус',393,153,mint)}
  else{
   const X=mode===1?496:458;
   for(const i of [-1,1]){g.beginPath();g.moveTo(X,175+i*12);g.quadraticCurveTo(X,175+i*r*.6,X-13,175+i*r);g.lineWidth=9;g.strokeStyle=blue;g.stroke()}
   if(mode===1){path(mint,7,[191,131],[279,219]);path(blue,10,[204,44],[266,44]);text('Фокус',235,25)}
   else {path(mint,8,[184,130],[177,175],[184,220]);text('Фокус',510,153)}
   text('Главное зеркало',408,330);text('Вторичное',175,265,mint)
  }
  dot(674,171,105,'#263b61');dot(674,171,102,'#02091a');
  const radius=7+175/v;
  for(const x of [651,697]){
   const grad=g.createRadialGradient(x,171,0,x,171,radius);grad.addColorStop(0,'#e7f8ff');grad.addColorStop(.28,'#a9daffb5');grad.addColorStop(1,'#448aff00');
   g.globalCompositeOperation='lighter';dot(x,171,radius,grad);g.globalCompositeOperation='source-over'
  }
  text('Двойная звезда',674,315,mint);
 }else if(kind==='binoculars'){
  lens(75,90);lens(296,54);lens(480,60);
  for(const i of [-1,1])ray([10,175+66*i],[75,175+66*i],[211,175],[296,175-41.25*i],[400,175],[480,175+32*i],[538,175+32*i]);
  text('Объектив',82,294);text('Оборачивающая',290,259);text('система',290,282);text('Окуляр',480,294);
  path(mint,4,[400,114],[400,236]);text('Сетка',400,97,mint);
  g.save();g.beginPath();g.arc(670,175,112,0,7);g.clip();
  const shift=v*.35;g.fillStyle='#85bee0';g.fillRect(550,50,245,250);
  for(let i=0;i<9;i++){g.fillStyle=i%2?'#347568':'#27605e';g.beginPath();g.moveTo(500+i*40,300);g.lineTo(580+i*40-shift,120+(i%3)*23);g.lineTo(670+i*40,300);g.fill()}
  g.fillStyle='#ffe2a6';g.fillRect(657-shift,134,26,94);g.fillStyle='#d04c39';g.fillRect(653-shift,128,34,14);
  const x=670-shift+(mode?v*.45:0);
  path('#12243c',2,[544,175],[800,175]);path('#12243c',2,[x,50],[x,300]);g.restore();
  text('Вид в окуляр',670,320,mint)
 }else{
  const k=v;
  g.fillStyle='#29445b';g.fillRect(18,70,270,205);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){
   const x=43+i*44,y=97+j*51;g.strokeStyle=mint;g.lineWidth=2;g.strokeRect(x-21,y-24,42,48);dot(x+4*Math.sin(i),y+5,7,'#a088dd')
  }
  g.strokeStyle=gold;g.strokeRect(153-100/k,172-100/k,200/k,200/k);
  text('Препарат',153,315);
  dot(548,177,150,'#133b4b');g.save();g.clip();g.translate(548,177);g.scale(k,k);
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const x=44*i+22,y=j*51-24;g.strokeStyle=mint;g.lineWidth=1;g.strokeRect(x-21,y-24,42,48);dot(x,y,7,'#a088dd');
   for(let h=0;h<12;h++)dot(x+14*Math.cos(h*.524+t*.12),y+18*Math.sin(h*.524+t*.12),1.8,'#61c486')
  }
  g.restore();text('Поле зрения',548,351,mint)
 }
}
export function gallery(kind,root){
 const spec={
  mirror:['Комната кривых зеркал',['Плоское','Вогнутое','Выпуклое','Волнистое'],3,'Изгиб',0,100,25],
  telescope:['Почему телескопы большие?',['Линзовый','Ньютона','Кассегрена'],0,'Диаметр, см',5,50,16],
  microscope:['От препарата к клетке',['Срез ткани'],0,'Увеличение фрагмента, ×',2,10,5],
  binoculars:['Как устроен оптический прицел?',['Сетка в фокусе','Сетка смещена'],0,'Глаз левее или правее',-65,65,0]
 }[kind];
 root.hidden=!spec;root.replaceChildren();if(!spec)return ()=>{};
 const [title,names,initial,label,min,max,value]=spec;
 const mirror=kind==='mirror';
 root.innerHTML='<h3>'+title+'</h3><div class="labOptions">'+names.map((n,i)=>'<button data-variant="'+i+'">'+n+'</button>').join('')+'<button id="still">Пауза</button></div><canvas id="galleryView" role="img" aria-label="'+title+'"></canvas><div class="adjustment"><label>'+label+' <output></output><input type="range" min="'+min+'" max="'+max+'" value="'+value+'"></label>'+(mirror?'<label>Расстояние до робота, м <output></output><input type="range" min="10" max="40" value="18"></label>':'')+'</div><p></p><small>Ниже — оптическая скамья со своими настройками.</small>';
 const canvas=root.querySelector('canvas'),[v,z]=root.querySelectorAll('input'),still=root.querySelector('#still');
 canvas.width=mirror?440:800;canvas.height=mirror?248:360;
 let mode=initial,t=0,last=0,frame,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false;
 function draw(){
  if(mirror)reflected(canvas,mode,+v.value,z.value/10,t);
  else drawOptics(canvas,kind,mode,+v.value,t)
 }
 function update(){
  const n=+v.value;
  for(const b of root.querySelectorAll('[data-variant]'))b.setAttribute('aria-pressed',mode===+b.dataset.variant);
  still.textContent=paused?'Продолжить':'Пауза';
  v.previousElementSibling.value=n;if(z)z.previousElementSibling.value=String(z.value/10).replace('.',',');
  v.disabled=mirror&&!mode;
  root.querySelector('p').textContent=mirror?['В плоском зеркале пропорции сохраняются. Сравни высоту робота и мячика.','Вогнутая поверхность собирает отражённые лучи. Двигай робота через фокус и следи за переворотом отражения.','Выпуклое зеркало уменьшает изображение и расширяет поле зрения.','У каждого участка свой наклон. Проследи, где робот вытягивается, а где сжимается.'][mode]:
   kind==='telescope'?['Свет собирает линза.','Большое зеркало собирает свет, наклонное выводит его вбок.','Вторичное зеркало возвращает свет через отверстие в главном.'][mode]+' По сравнению с 5 см площадь в '+(n*n/25).toFixed(1)+' раза больше. Предел разрешения при 550 нм ≈ '+(13.84/n).toFixed(2)+'″. Чем он меньше, тем более тесную пару звёзд можно различить. Схема без учёта потерь и экранирования.':
   kind==='binoculars'?'Объектив строит изображение, линзы переворачивают его ещё раз. Окуляр увеличивает картинку вместе с сеткой. '+(mode?'При смещении глаза сетка сдвигается относительно маяка. Это параллакс.':'Сетка и изображение в одной плоскости. При движении глаза они остаются совмещены.'):
   'Микроскоп рассматривает маленький близкий объект, телескоп собирает почти параллельные лучи от далёких объектов. При увеличении в поле зрения помещается меньше клеток.';
  draw()
 }
 function animate(now){
  if(!visible||paused)return;
  if(now-last>(mirror?66:40)){t+=Math.min(.1,(now-last)/1000);last=now;draw()}
  frame=requestAnimationFrame(animate)
 }
 function play(){cancelAnimationFrame(frame);if(visible&&!paused)frame=requestAnimationFrame(animate)}
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()});
 observer.observe(root);root.oninput=update;root.onclick=e=>{
  if(e.target.dataset.variant!=null)mode=+e.target.dataset.variant;
  else if(e.target===still){paused=!paused;play()}else return;
  update()
 };
 update();return ()=>{observer.disconnect();cancelAnimationFrame(frame);root.oninput=root.onclick=null}
}
