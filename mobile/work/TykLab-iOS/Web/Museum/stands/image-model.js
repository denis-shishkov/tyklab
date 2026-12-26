// First-order optics. For benches all distances are in cm, for the reduced
// eye all vergences are in dioptres and all internal lengths in metres.
export const modes={projector:'Проектор',bench:'Линзы',mirror:'Зеркала',binoculars:'Бинокль',eye:'Глаз и очки',microscope:'Микроскоп',telescope:'Телескоп',camera:'Камера'};
export const objects={coast:'Маяк',rocket:'Ракета',chart:'Таблица',arrow:'Стрелка',cells:'Клетки',saturn:'Сатурн'};
export const eyes={normal:'Норма',myopia:'Близорукость',hyperopia:'Дальнозоркость'};
export const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export const rnd=(n,k=2)=>Number(n.toFixed(k));
export const fmt=(n,d=2)=>Number.isFinite(n)?String(rnd(n,d)).replace('.',',').replace('-','−'):'∞';
export const sign=(n,d=2)=>(n>0?'+':'')+fmt(n,d);
export const base=mode=>({
 mode,object:mode==='microscope'?'cells':mode==='telescope'?'saturn':mode==='eye'?'chart':mode==='bench'||mode==='mirror'?'arrow':'coast',
 rays:true,scale:true,magnify:true,flip:false,principal:false,virtual:mode!=='projector',
 u:mode==='projector'?15:30,f:mode==='projector'?10:15,screen:30,diameter:5,
 first:true,second:false,f2:16,gap:12,index:1.5,flat:false,
 aimX:mode==='telescope'||mode==='microscope'?50:46,aimY:mode==='telescope'||mode==='microscope'?50:26,objective:true,ocular:true,prisms:true,inside:true,porro:0,fo:mode==='telescope'?24:20,fe:mode==='telescope'?4:5,length:mode==='telescope'?28:mode==='microscope'?12.5:25,aperture:3.2,
 lamp:true,point:0,micro:4,distance:100,focal:5,sensor:5.263158,stop:4,raw:true,video:false,fps:12,
 defect:mode==='eye'?-3:0,glasses:false,power:0,near:0,accommodation:0,pupil:4
});
export const limits={
 point:[0,2],micro:[2,10],distance:[50,300],focal:[2,12],sensor:[2,17],stop:[2,16],fps:[1,30],
 u:[4,90],f:[-40,40],screen:[2,160],diameter:[.5,10],gap:[3,60],f2:[-40,40],index:[1.3,1.8],
 aimX:[0,100],aimY:[0,100],fo:[10,32],fe:[-10,10],length:[2,50],aperture:[1,6],porro:[0,3],defect:[-6,6],power:[-10,12],
 near:[0,5],accommodation:[0,6],pupil:[2,8]
};
const flags=['lamp','raw','video','rays','scale','magnify','principal','flip','virtual','first','second','flat','objective','ocular','prisms','inside','glasses'];
const commands=['traceRay','focus','reset','undo','save','swap'];
function bad(){throw Error('invalid imaging command')}
export function validateImage(op){
 if(!op||typeof op!=='object'||Array.isArray(op))bad();
 const out={};
 for(const [k,v] of Object.entries(op)){
  if(k==='mode'||k==='object'){
   if(typeof v!=='string'||!Object.hasOwn(k==='mode'?modes:objects,v))bad()
  }else if(flags.includes(k)||commands.includes(k)){if(typeof v!=='boolean')bad()}
  else if(Object.hasOwn(limits,k)){
   const [lo,hi]=limits[k];
   if(!Number.isFinite(v)||['porro','point','fps'].includes(k)&&!Number.isInteger(v)||v<lo||v>hi||(['f','f2','fe'].includes(k)&&Math.abs(v)<(k==='fe'?2:4)))bad()
  }else bad();
  out[k]=v
 }
 if(['undo','swap','save'].some(k=>out[k])&&Object.keys(out).length!==1)bad();
 return out
}
export function camera(p){
 const mirror=p.mode==='mirror';
 const k=mirror&&p.flat||!mirror&&!p.first?0:1/p.f;
 const second=!mirror&&p.second;
 // Propagate the on-axis bundle (a,c), and the chief ray from a unit
 // off-axis object through the first lens centre (b,d).
 let a=1,c=1/p.u-k,b=0,d=-1/p.u;
 if(second){
  a+=p.gap*c;b+=p.gap*d;
  c-=a/p.f2;d-=b/p.f2;
 }
 const infinite=Math.abs(c)<1e-10;
 const v=infinite?null:-a/c;
 const mag=infinite?null:b+v*d;
 const blur=Math.abs(a+p.screen*c)*p.diameter/2;
 const screenMag=b+p.screen*d;
 const type=infinite?'infinity':Math.abs(v)<1e-9?'surface':v>0?'real':'virtual';
 return {a,b,c,d,k,second,mirror,v,mag,blur,screenMag,type,sharp:blur<.015,
  // Symmetric thin lenses in air. The two radii have opposite signs.
  radius:mirror?p.flat?null:2*p.f:2*(p.index-1)*p.f}
}
export const folded=p=>p.mode==='binoculars'&&p.inside&&p.prisms&&p.objective&&p.ocular&&p.fe>0;
export const porroSteps=[
 'Две призмы Порро стоят под прямым углом друг к другу. Проследи четыре отражения по номерам.',
 'Объектив строит перевёрнутое изображение. Верх с низом и лево с правом поменялись местами.',
 'Отражения 1 и 2. Первая призма возвращает луч назад и меняет местами верх и низ. Лево и право ещё перепутаны.',
 'Отражения 3 и 4. Вторая призма повёрнута на 90° и меняет местами лево и право. Теперь изображение прямое.'
];
export function binocular(p){
 // y_out=A y_in+B θ_in, θ_out=C y_in+D θ_in. The paired erecting prisms
 // are represented by a 180° field rotation without optical power.
 const i=p.objective?1/p.fo:0,j=p.ocular?1/p.fe:0;
 const a=1-p.length*i,c=-i-a*j,d=1-p.length*j;
 const blur=Math.abs(c)*p.aperture/2;
 const nominal=p.objective&&p.ocular?-p.fo/p.fe:null;
 const target=p.objective&&p.ocular?p.fo+p.fe:null;
 return {a,c,d,blur,nominal,target,mag:(p.prisms?-1:1)*d,sharp:blur<.0005}
}
export function vision(p,use=p.glasses){
 // near is object vergence magnitude: 0 means infinity, 4 means 25 cm
 // measured from the spectacle plane. Equivalent eye power is 60 D at rest.
 const gap=.012,retina=1/(60+p.defect),lens=60+p.accommodation;
 const incoming=(use?p.power:0)-p.near;
 const atEye=incoming/(1-gap*incoming);
 const focus=1/(lens+atEye),delta=(focus-retina)*1000;
 const required=p.defect-p.accommodation;
 const match=p.near+required/(1+gap*required);
 const blur=p.pupil/2*Math.abs(1-retina/focus); // radius on retina, mm
 return {gap,retina,lens,atEye,focus,delta,match,blur,sharp:Math.abs(delta)<.0005,
   angularBlur:blur/(1000*retina),scale:1/(1-gap*incoming)}
}
export const scope=p=>p.mode==='microscope'||p.mode==='telescope';
export const advanced=p=>scope(p)||p.mode==='camera';
export const projection=p=>p.mode==='projector'&&p.first&&!p.second&&p.f>0&&!p.virtual&&!p.principal;
export function calculate(p){
 if(scope(p)){
  const micro=p.mode==='microscope',fe=Math.abs(p.fe);
  const fo=micro?1.5:p.fo,u=micro?fo*(1+1/p.micro):null;
  const v=micro?fo*(1+p.micro):fo,target=v+fe;
  const mag=micro?-p.micro*25/fe:-fo/fe,delta=p.length-target;
  // Radius of angular spread for an axial point seen by a relaxed eye.
  const blur=Math.abs(delta)*((micro?.28:p.aperture)/2)/(v*fe);
  return {fo,fe,u,v,target,mag,delta,blur,sharp:Math.abs(delta)<.002}
 }
 if(p.mode==='camera'){
  const v=1/(1/p.focal-1/p.distance),diameter=p.focal/p.stop;
  const blur=diameter/2*Math.abs(1-p.sensor/v);
  return {v,diameter,mag:-p.sensor/p.distance,blur,sharp:blur<.0015,light:(4/p.stop)**2}
 }
 if(p.mode==='eye')return vision(p);
 if(p.mode==='binoculars')return binocular(p);
 return camera(p)
}
export function update(p,input){
 const op=validateImage(input);
 const {mode,reset,focus,traceRay,save,swap,undo,...patch}=op;
 const next={...(reset||mode&&mode!==p.mode?base(mode||p.mode):p),...patch};
 if('index' in patch&&!('f' in patch)&&next.mode==='bench'){
  const f=rnd(next.f*((mode&&mode!==p.mode||reset?1.5:p.index)-1)/(next.index-1),4);
  if(Math.abs(f)<4||Math.abs(f)>40)throw Error('index');
  next.f=f
 }
 if(traceRay){
  next.rays=true;
  if(next.mode==='projector')Object.assign(next,{lamp:true,first:true,f:Math.abs(next.f),second:false,principal:false,virtual:false})
 }
 if(next.mode==='binoculars'){
  if(traceRay)next.porro=0
  if(traceRay||patch.porro>0||patch.inside===true&&!('prisms' in patch||'objective' in patch||'ocular' in patch||patch.fe<0)){
   next.inside=true;next.prisms=true;next.ocular=next.objective=true;
   if(next.fe<0){next.fe=-next.fe;next.length=next.fo+next.fe}
  }
  if(!folded(next))next.porro=0
 }
 if('power' in patch&&!('glasses' in patch))next.glasses=true;
 if('f2' in patch&&!('second' in patch))next.second=true;
 if('f' in patch&&!('flat' in patch))next.flat=false;
 // An explicit request to remove glasses takes priority over auto-focus.
 if(focus&&!(next.mode==='eye'&&patch.glasses===false)){
  const r=calculate(next);
  if(next.mode==='eye'){
   if(r.match>12||r.match< -10)throw Error('power');
   next.power=rnd(r.match,4);next.glasses=true
  }else if(scope(next)){
   next.length=rnd(r.target,6)
  }else if(next.mode==='camera'){
   next.sensor=rnd(r.v,6)
  }else if(next.mode==='binoculars'){
   if(!r.target||r.target<2)throw Error('tubes');
   next.length=rnd(r.target,6)
  }else{
   if(r.type!=='real')throw Error('virtual');
   if(r.v>160||r.v<2)throw Error('range');
   next.screen=rnd(r.v,6);next.virtual=false
  }
 }
 return next
}
export function describe(p){
 const m=calculate(p);
 if(scope(p))return (m.sharp?fmt(Math.abs(m.mag))+'× · в фокусе':'До резкости '+fmt(Math.abs(m.delta),3)+' см')+' · '+(m.sharp?'перевёрнуто':m.delta>0?'придвинь окуляр':'отодвинь окуляр');
 if(p.mode==='camera')return (m.sharp?'В фокусе':'Расфокус')+' · f/'+fmt(p.stop)+' · '+(p.raw?'На матрице':'Готовый кадр')+(p.video?' · '+p.fps+' кадр/с':'');
 if(p.mode==='projector'&&!p.lamp)return 'Лампа выключена';
 if(p.mode==='eye')return (m.sharp?'Фокус на сетчатке':('Фокус '+(m.delta<0?'перед сетчаткой':'за сетчаткой')+' · '+fmt(Math.abs(m.delta),3)+' мм'))+' · '+(p.glasses?'очки '+sign(p.power,3)+' дптр':'без очков');
 if(p.mode==='binoculars')return (m.sharp&&m.nominal?'Увеличение '+fmt(Math.abs(m.mag))+'× · ':'')+(m.sharp?'В фокусе':'Нужна фокусировка')+' · '+(m.mag<0?'перевёрнуто':'прямое');
 if(m.type==='infinity')return 'Параллельные лучи · изображение на бесконечности';
 if(m.type==='surface')return 'Изображение в плоскости выходной линзы';
 const inverted=(m.mag<0)!==p.flip;
 const orientation=p.flip?(inverted?'перевёрнуто относительно оригинала':'прямо относительно оригинала'):(inverted?'перевёрнутое':'прямое');
 return (m.type==='real'?'Действительное':'Мнимое')+' · '+orientation+' · '+fmt(Math.abs(m.mag))+'× · v = '+fmt(m.v)+' см'
}

export function encodeScene(p){
 const defaults=base(p.mode),args=new URLSearchParams({mode:p.mode});
 for(const [k,v] of Object.entries(p))if(v!==defaults[k])args.set(k,String(v));
 return '#imaging?'+args.toString()
}
export function decodeScene(search){
 const query=new URLSearchParams(search),mode=query.get('mode');
 if(!Object.hasOwn(modes,mode))bad();
 const op=Object.create(null),defaults=base(mode);
 for(const [k,v] of query){
  if(!Object.hasOwn(defaults,k)||!v)bad();
  op[k]=typeof defaults[k]==='number'?Number(v):v==='true'?true:v==='false'?false:v
 }
 return {...defaults,...validateImage(op)}
}
