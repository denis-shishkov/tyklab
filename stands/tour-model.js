import {chamber,advanceDrop,properties,travel,forecast} from './feather-model.js';
const range=(label,min,max,step,v,unit='')=>({label,min,max,step,v,unit});
const choice=(label,choices,v=0)=>({...range(label,0,choices.length-1,1,v),choices});
const mass=()=>range('Масса Б',1,5,.5,2,'кг');
const on=label=>choice(label,['Выкл','Вкл'],1);
export const fields={
 8:{pull:range('Тяга',0,24,.5,5,'Н'),floor:choice('Пол',['Дерево','Лёд','Резина'])},
 9:{force:range('Тяга Б',1,12,1,6,'Н'),mass:range('Масса Б',1,6,.5,2,'кг')},
 11:{load:choice('Груз',['0 г','100 г','200 г','300 г','Коробка'],1)},
 15:{belt:choice('Лента',['2 см/с','4 см/с','8 см/с'],1),length:range('Длина нити',.4,1.6,.1,1,'м')},
 16:{link:choice('Связь',['Нет','Слабая','Сильная'],1),length:range('Нить Б',.6,1.4,.05,1,'м')},
 19:{air:choice('Воздух',['Вакуум','25%','100%'],2)},
 24:{mass:mass(),speed:range('Скорость А',1,4,.5,2,'м/с'),elastic:choice('Удар',['Сцепка','Частично','Упругий'],2)},
 39:{sockets:choice('Установить лампы',['Нет','А','А и Б']),power:choice('Ключ',['Разомкнут','Замкнут']),probe:choice('Контакт',['До А','Между','После Б']),volts:range('Напряжение',2,12,1,6,'В')},
 40:{parallel:choice('Цепь',['Последовательно','Параллельно']),bulb:choice('Лампа Б',['Выкручена','На месте'],1),volts:range('Напряжение',2,12,1,6,'В')},
 57:{red:on('Красный'),green:on('Зелёный'),blue:on('Синий'),offset:range('Ладонь',-120,120,1,0,'мм'),spread:range('Разнос теней',14,86,1,60,'мм')},
 80:{speed:range('Стартовая скорость',4,7.45,.01,6,'км/с')},
 89:{shape:choice('Сталь',['Шар','Лодка']),cargo:range('Шайбы',0,10,1,0,'шт.')},
 93:{squeeze:range('Давление',100,180,1,105,'кПа')},
 101:{fixed:choice('Правый конец',['Кольцо','Зажим'],1),velocity:range('Скорость волны',1,4,.5,2,'м/с'),height:range('Импульс',-10,10,1,8,'см')},
 103:{phase:choice('Сдвиг фазы',['0°','90°','180°']),speaker:on('Динамик Б'),pos:range('Микрофон',-1,1,.01,0,'м'),freq:range('Частота',170,680,10,340,'Гц')},
 115:{watts:range('Мощность',100,1000,50,400,'Вт'),ice:range('Лёд в начале',20,120,10,60,'г')}
};
export const staticScene=n=>[11,39,40,57,103].includes(n);
export const spatial=n=>[15,16,24,57,80,89,93,103].includes(n);
export const fmt=(v,k=2)=>Number(v.toFixed(k)).toString().replace('.',',');
export const clamp=(v,l,h)=>Math.max(l,Math.min(v,h));
const g=9.81,mu=398600,R=6371,r0=8000;
export function restart(s){
 const {p,n}=s;
 Object.assign(s,{t:0,playing:false,finished:false,logged:false,plateau:null,x:0,y:0,a:0,v:0,w:0,b:0,path:[],after:false,mixed:false,
  x1:-3,x2:0,v1:p.speed,v2:0,ang:s.angle??.3,ang2:0,arc:0,heat:0,initialIce:p.ice,peak:0,fall:n===19?chamber():null});
 if(n===80){s.x=r0;s.w=p.speed}
 if(n===93)s.y=.18;
 if(n===89)s.y=-.09;
 if(n===19)s.fall.p.density=[0,25,100][p.air];
 if(n===16||n===15)s.ang=s.angle??.3;
}
export function create(n){
 const p=Object.fromEntries(Object.entries(fields[n]).map(([k,f])=>[k,f.v]));
 if(n===24)p.mass=2;
 const s={n,p,rate:1,records:[],marks:[],probes:{},guess:null,secret:[150,250][Math.floor(Math.random()*2)],traces:[],view3:false,az:.35,tilt:.23};
 restart(s);return s
}
export function setValue(s,k,value){
 const f=fields[s.n][k];if(!f||!Number.isFinite(value))return;
 const v=+clamp(f.min+Math.round((value-f.min)/f.step)*f.step,f.min,f.max).toFixed(4);
 if(v===s.p[k])return;
 s.p[k]=v;
 if(s.n===19)s.fall.p.density=[0,25,100][v];
 if(s.n===80&&s.t===0)s.w=v;
 if(s.n===24&&!s.after)s.v1=s.p.speed;
 if(s.n===115&&k==='ice'&&!s.t)s.initialIce=v;
 if(s.n===39&&k!=='probe')s.probes={};
 if(s.t&&!s.finished&&[19,9,115].includes(s.n))s.mixed=true;
 if(s.n===89){if(k==='shape'&&v===0)s.p.cargo=0;if(!s.finished)s.playing=true}
}
export function forces(s){
 const [limit,kinetic]=[[12,8],[4,2],[18,14]][s.p.floor],friction=s.v>0||s.p.pull>limit?kinetic:s.p.pull;
 return {limit,kinetic,friction,a:(s.p.pull-friction)/4}
}
export function circuit(p){
 const closed=p.power!==0&&(p.sockets??2)===2,b=p.bulb!==0;
 const ia=closed?(p.parallel?p.volts/10:b?p.volts/20:0):0,ib=b?ia:0;
 return {ia,ib,total:p.parallel?ia+ib:ia}
}
export function water(p){
 const mass=.78+(p.shape?p.cargo*.2:0),volume=p.shape?2.2:.1;
 return {mass,volume,displaced:Math.min(mass,volume),floats:mass<=volume}
}
export function bubble(p){
 const air=200/p.squeeze;
 return {air,mass:11.6-air,net:(air-1.6)*g}
}
export function amplitude(p,x=p.pos){
 const phase=2*Math.PI*p.freq*(2*x)/340-p.phase*Math.PI/2;
 return p.speaker?Math.sqrt(Math.max(0,2+2*Math.cos(phase))):1
}
export function pulse(s,x){
 const shape=z=>Math.abs(z)<.55?(1+Math.cos(Math.PI*z/.55))/2:0;
 return s.p.height*(shape(x-s.arc)+(s.p.fixed?-1:1)*shape(12-x-s.arc))
}
export function melt(s){
 const left=Math.max(0,s.initialIce-s.heat/334),temp=Math.max(0,s.heat-s.initialIce*334)/(4.18*(200+s.initialIce));
 return {left,temp}
}
export const spring=s=>{const grams=s.p.load===4?s.secret:s.p.load*100;return {grams,cm:grams/50}};
export function impact(s){
 const m=s.p.mass,e=s.p.elastic/2,u=s.v1;
 s.v1=(2-e*m)*u/(2+m);s.v2=2*(1+e)*u/(2+m);s.after=true;
}
function finish(s){s.playing=false;s.finished=true}
function sample(s,x,y,b=0,max=720){
 if(s.path.length>=max)s.path.shift();s.path.push([x,y,b])
}
function orbit(s,h){
 // Kick-drift-kick in km and seconds. One display second advances 900 s.
 const acc=()=>-mu/Math.hypot(s.x,s.y)**3;
 let a=acc();s.v+=s.x*a*h/2;s.w+=s.y*a*h/2;
 s.x+=s.v*h;s.y+=s.w*h;
 a=acc();s.v+=s.x*a*h/2;s.w+=s.y*a*h/2;
 if(Math.hypot(s.x,s.y)<=R||s.t>=2*Math.PI*Math.sqrt(r0**3/mu)*2)finish(s)
}
export function step(s,dt){
 if(s.finished||dt<=0||staticScene(s.n))return;
 const {n,p}=s;
 if(n===19){
  const c=s.fall,k=properties(c.p,0).k;
  if(travel(c.bodies[0],dt,k).d>=c.p.height){
   let l=0,h=dt;
   for(let j=0;j<35;j++){let m=(l+h)/2;if(travel(c.bodies[0],m,k).d<c.p.height)l=m;else h=m}
   dt=h;finish(s)
  }
  advanceDrop(c,dt);s.t=c.t;return
 }
 const scale=n===80?900:n===115?10:1;
 const count=Math.ceil(dt*180),h=dt/count*scale;
 for(let j=0;j<count&&!s.finished;j++){
  const prev=s.t;s.t+=h;
  switch(n){
   case 8:{
    const {a,friction}=forces(s);
    s.peak=Math.max(s.peak,friction);s.v=Math.max(0,s.v+h*a);s.x+=s.v*h;
    break
   }
   case 9:
    s.x+=s.v*h+.5*h*h;s.v+=h;
    s.y+=s.w*h+.5*p.force/p.mass*h*h;s.w+=p.force/p.mass*h;
    if(s.t>=4)finish(s);
    break;
   case 15:case 16:{
    // Small-angle pendula coupled by a horizontal spring. Unit point masses.
    const L=n===15?p.length:1,D=p.length,k=n===16?[0,1,2.4][p.link]:0;
    for(let half=0;half<2;half++){
     const link=k*(L*s.ang-D*s.ang2);
     s.v+=(-g*s.ang-link)/L*h/2;
     if(n===16)s.w+=(-g*s.ang2+link)/D*h/2;
     if(!half){s.ang+=s.v*h;s.ang2+=s.w*h}
    }
    if(n===15)s.arc+=[2,4,8][p.belt]*h;
    break
   }
   case 24:{
    const gap=s.x2-s.x1-.9;
    if(!s.after&&gap<=s.v1*h){
     const t=Math.max(0,gap/s.v1);s.x1=s.x2-.9;impact(s);
     s.x1+=s.v1*(h-t);s.x2+=s.v2*(h-t)
    }else{s.x1+=s.v1*h;s.x2+=s.v2*h}
    if(s.x2>=3.1)finish(s);break
   }
   case 80:orbit(s,h);break;
   case 89:{
    const {mass,volume,floats}=water(p),d=p.shape?.16:.06;
    const net=floats?clamp(s.y/d,0,1)*volume:clamp(s.y/d,0,1)*.1;
    s.v+=h*(g*(mass-net)/mass-6*s.v);s.y+=h*s.v;
    if(s.y>=.42){s.y=.42;s.v=0}
    break
   }
   case 93:{
    s.v+=h*(-bubble(p).net/10-4*s.v);s.y+=h*s.v;
    if(s.y<0||s.y>.42){s.y=clamp(s.y,0,.42);s.v=0}
    break
   }
   case 101:s.arc+=p.velocity*h;if(s.arc>12.55)finish(s);break;
   case 115:{const before=s.heat;s.heat+=p.watts*h;
    if(before<s.initialIce*334&&s.heat>=s.initialIce*334)s.plateau=prev+(s.initialIce*334-before)/p.watts;
    if(melt(s).temp>=80)finish(s);break}
  }
  const freq=40/scale;
  if(Math.floor(prev*freq)!==Math.floor(s.t*freq)){
   if(n===15)sample(s,s.arc,s.ang,s.t,900);
   else if(n===16)sample(s,s.t,s.ang,s.ang2);
   else if(n===80)sample(s,s.x,s.y);
   else if(n===115)sample(s,s.t,melt(s).temp,melt(s).left,3800);
   else if(n===9)sample(s,s.t,s.v,s.w);
   else if(n===8)sample(s,s.t,p.pull,forces(s).friction,280)
  }
 }
}

export function observe(s){
 const {n,p,t}=s,f=fmt,meters=x=>f(x)+' м',speed=x=>f(x)+' м/с';
 let a,b,c,e;
 switch(n){
 case 8:{
  const {limit,friction,a:acc}=forces(s);
  a='Трение · '+f(friction)+' Н';b='Скорость · '+speed(s.v);c='Порог · '+limit+' Н';
  e='a = (F − Fтр) / m = ('+f(p.pull)+' − '+f(friction)+') / 4 = '+f(acc,3)+' м/с². Масса 4 кг. После срыва подбери тягу, при которой скорость постоянна.';break}
 case 9:
  a='А · '+speed(s.v);b='Б · '+speed(s.w);c='Разрыв · '+meters(Math.abs(s.y-s.x));
  e='aА = 3 Н / 3 кг = 1 м/с². aБ = '+p.force+' / '+f(p.mass)+' = '+f(p.force/p.mass)+' м/с². Наклон графика скорости равен ускорению. Изменение силы сохраняет набранную скорость.';break;
 case 11:{
  const {grams,cm}=spring(s),hidden=p.load===4&&!s.reveal;
  a='Удлинение · '+f(cm)+' см';b='Отметки · '+s.marks.length+' из 3';c=hidden?'Масса · ?':grams+' г';
  e=hidden?'m = kΔx / g. Сравни '+f(cm)+' см со своими отметками. После ответа откроется расчёт.':
    'F = mg = '+f(grams/1000,3)+' × 9,81 = '+f(grams*.00981,4)+' Н. '+(grams?'k = F / Δx = '+f(grams*.00981,4)+' / '+f(cm/100,3)+' = 49,05 Н/м. ':'')+'m = 49,05 × '+f(cm/100,3)+' / 9,81 = '+grams+' г (после перевода из кг).';break}
 case 15:{
  const T=2*Math.PI*Math.sqrt(p.length/g),v=[2,4,8][p.belt];
  a='Период · '+f(T)+' с';b='Шаг · '+f(T*v)+' см';c='Лента · '+v+' см/с';
  e='T ≈ 2π√(L/g) = 2π√('+f(p.length)+'/9,81) ≈ '+f(T)+' с. Шаг = vT ≈ '+v+' × '+f(T)+' ≈ '+f(T*v)+' см при постоянной скорости. Модель малых углов.';break}
 case 16:{
  const E=.5*(s.v*s.v+g*s.ang**2),F=.5*((p.length*s.w)**2+g*p.length*s.ang2**2),k=[0,1,2.4][p.link];
  a='А · '+f(E,3)+' Дж';b='Б · '+f(F,3)+' Дж';c='Связь · '+f(.5*k*(s.ang-p.length*s.ang2)**2,3)+' Дж';
  e='Для каждого груза массой 1 кг при малых углах E ≈ (L²ω² + gLθ²)/2. Для А (('+f(s.v,3)+')² + 9,81 × ('+f(s.ang,3)+')²)/2 ≈ '+f(E,3)+' Дж. Энергия связи k(Δx)²/2, k = '+f(k)+' Н/м. Сумма сохраняется при неизменных параметрах.';break}
 case 19:{
  let d=s.fall.bodies;
  a='Воздух · '+s.fall.p.density+'%';b='Зазор · '+meters(Math.max(0,d[0].d-d[1].d));c='Высота · 5 м';
  e='В вакууме t = √(2h/g) = √(10/9,81) ≈ 1,01 с. При постоянной выбранной плотности прогноз для пера '+f(forecast(s.fall.p,1))+' с. Плотность пропорциональна давлению при одинаковой температуре. Кадр фиксируется при касании ядром дна слева.';break}
 case 24:{
  const P=2*s.v1+p.mass*s.v2,K=s.v1*s.v1+p.mass*s.v2**2/2;
  a='А · '+speed(s.v1);b='Б · '+speed(s.v2);c='Энергия · '+f(K)+' Дж';
  e='p = mАvА + mБvБ = 2 × ('+f(s.v1)+') + '+f(p.mass)+' × '+f(s.v2)+' ≈ '+f(P)+' кг·м/с. Eк = Σmv²/2 ≈ '+f(K)+' Дж. '+(s.after?'Потеря кинетической энергии '+f(p.speed**2-K)+' Дж.':'А весит 2 кг, Б покоится.');break}
 case 39:case 40:{
  const {ia,ib,total}=circuit(p);
  a='А · '+f(ia)+' А';b='Б · '+f(ib)+' А';c='Общий · '+f(total)+' А';
  e='Модель двух ламп с постоянным сопротивлением по 10 Ом. '+(p.parallel?'I = IА + IБ = '+f(ia)+' + '+f(ib)+' = '+f(total)+' А.':total?'I = U/(RА + RБ) = '+p.volts+'/20 = '+f(total)+' А. Напряжение на А и Б по '+f(p.volts/2)+' В.':'Контур разомкнут, I = 0 А.')+' Мощность А = I²R = '+f(ia)+'² × 10 = '+f(10*ia*ia,3)+' Вт.';break}
 case 57:
  a='Красный · '+p.red;b='Зелёный · '+p.green;c='Синий · '+p.blue;
  e='Каналы RGB в точке = 255 × (R, G, B). Вне тени ('+[p.red,p.green,p.blue].map(v=>255*v).join(', ')+'). В тени только красного источника (0, '+255*p.green+', '+255*p.blue+'). Модель точечных источников.';break;
 case 80:{
  const r=Math.hypot(s.x,s.y);
  a='Высота · '+f(Math.max(0,r-R),0)+' км';b='Скорость · '+f(Math.hypot(s.v,s.w))+' км/с';c=r<=R?'Касание Земли':'Время · '+f(t/60,1)+' мин';
  e='vкр = √(GM/r₀) = √(398600/8000) ≈ 7,06 км/с. h = r − 6371 ≈ '+f(Math.max(0,r-R),0)+' км. Земля сферическая, без атмосферы. 1 с показа равна 15 мин полёта при 1×. Стартовая скорость применяется при новом запуске.';break}
 case 89:{
  const {mass,volume,displaced,floats}=water(p);
  a='Масса · '+f(mass)+' кг';b='Вытеснит · '+f(displaced)+' л';c=floats?'На плаву':'Тонет';
  e='Для равновесия нужно V = m/ρ = '+f(mass)+'/1 = '+f(mass)+' л. До погружения доступно '+f(volume)+' л. '+(floats?'FА = mg ≈ '+f(mass*g)+' Н.':'Этого недостаточно. После заливания вода заполнит лодку.')+' Одна шайба 200 г. Осадка показана схематично.';break}
 case 93:{
  const {mass,air}=bubble(p);
  a='Пузырёк · '+f(air)+' мл';b='Плотность · '+f(mass/10,3)+' г/мл';c=mass>10?'Вниз':mass<10?'Вверх':'Равновесие';
  e='При постоянной температуре V = p₀V₀/p = 100 × 2 / '+p.squeeze+' ≈ '+f(air)+' мл. Плотность = (11,6 − '+f(air)+') / 10 ≈ '+f(mass/10,3)+' г/мл. Объём пипетки 10 мл, влияние глубины не учитывается.';break}
 case 101:
  a='Бусина · '+f(pulse(s,3))+' см';b='Путь · '+meters(s.arc);c=p.fixed?'Зажим':'Кольцо';
  e='Шнур 6 м. При постоянной скорости время до отражения t = L/v = 6/'+f(p.velocity)+' = '+f(6/p.velocity)+' с. В точке крепления два импульса дают ноль, у свободного конца складываются.';break;
 case 103:
  a='Сигнал · '+f(amplitude(p))+' A₀';b='Волна · '+meters(340/p.freq);c='Фаза Б · '+p.phase*90+'°';
  e='λ = v/f = 340/'+p.freq+' ≈ '+meters(340/p.freq)+'. '+(p.speaker?'A/A₀ = 2|cos(π × 2 × '+f(p.pos)+' / λ − '+fmt(p.phase*Math.PI/4,3)+')| ≈ '+f(amplitude(p))+'.':'Работает один источник, A/A₀ = 1.')+' Показана амплитуда двух встречных плоских волн вдоль одной оси. При прослушивании громкость сигнала зависит от амплитуды в точке микрофона.';break;
 case 115:{
  const {left,temp}=melt(s);
  a='Лёд · '+f(left,1)+' г';b='Вода · '+f(temp,1)+' °C';c=s.plateau?'Плавление · '+f(s.plateau)+' с':'Теплота · '+f(s.heat/1000,1)+' кДж';
  e='Q = λm = 334 × '+s.initialIce+' = '+334*s.initialIce+' Дж. При постоянной мощности t = Q/P = '+334*s.initialIce+'/'+p.watts+' ≈ '+f(334*s.initialIce/p.watts)+' с. В начале 200 г воды и лёд при 0 °C. Потерь нет. 1 с показа равна 10 с нагрева при 1×.';break}
 }
 return {labels:[a,b,c],equation:e}
}
