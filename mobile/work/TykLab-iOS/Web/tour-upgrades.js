const fmt=(n,d=2)=>String(+n.toFixed(d)).replace('.',',')
export function panels(n,btn){
 const buttons=n===80?btn('sampleOrbits','Сразу три пуска'):
 n===89?btn('maxBoat','До ватерлинии')+btn('addWasher','Ещё шайба'):
 n===93?btn('floatHere','Зависнуть здесь'):
 n===101?btn('replayWave','Замедлить отражение')+btn('otherEnd','Другой конец'):
 n===103?btn('minSound','Поймать минимум')+btn('oneSound','Один динамик'):
 n===115?btn('endIce','Конец плавления')+btn('twiceIce','Сравнить мощности'):
 n===8?btn('ramp','Плавная тяга')+btn('steady','Тянуть ровно'):
 n===9?btn('baseline','Сохранить заезд Б')+btn('double','Удвоить F и m'):
 n===15?btn('twice','Удвоить скорость'):
 n===16?btn('release','Снять пружину')+btn('alone','Пуск без связи'):
 n===24?btn('before','До удара')+btn('after','После удара')+btn('swap','Сравнить'):
 n===19?btn('pump','Откачать и повторить'):
 n===11?btn('zero','Проверить ноль')+btn('testMass','Контроль · 200 г'):''
 return buttons?'<div class="tg-row">'+buttons+'</div><div id="tourResult"></div>':''
}
export function extras(s,op,{restart,start,change,keep,step,create,forces,cartImpact}){
 if(op==='sampleOrbits'){
  const paths=[]
  for(const speed of [6,7.06,7.44]){
   const orbit=create(80)
   orbit.p.speed=speed;restart(orbit);orbit.playing=true
   for(let j=0;j<90&&!orbit.finished;j++)step(orbit,.2)
   paths.push({v:fmt(speed),points:orbit.path})
  }
  restart(s);s.traces=paths;s.view3=false
  s.note='Три траектории из одной точки. Сравни, где высота почти постоянна.'
 }
 if(op==='maxBoat'||op==='addWasher'){
  change(s,'shape',1);change(s,'cargo',op==='maxBoat'?7:s.p.cargo+1)
 }
 if(op==='floatHere'){change(s,'squeeze',125);s.v=0;s.playing=false}
 if(op==='replayWave'||op==='otherEnd'){
  restart(s);if(op==='otherEnd')change(s,'fixed',1-s.p.fixed)
  s.t=5.1/s.p.velocity;s.arc=5.1;s.rate=.25;start(s)
 }
 if(op==='minSound'||op==='oneSound'){
  if(op==='minSound'){change(s,'phase',2);change(s,'pos',0)}
  change(s,'speaker',op==='minSound'?1:0)
 }
 if(op==='endIce'||op==='twiceIce'){
  if(op==='twiceIce'){
   const a=s.p.watts>500?Math.max(100,50*Math.round(s.p.watts/100)):s.p.watts
   s.icePair=[a,2*a];restart(s);change(s,'watts',2*a)
  }else restart(s)
  s.t=s.plateau=334*s.p.ice/s.p.watts;s.heat=334*s.p.ice
  s.path=[[0,0,s.p.ice],[s.t,0,0]];keep(s);s.logged=true
 }
 if(op==='clear'){s.icePair=null;s.gaps={};s.crests=[];s.steps={};s.cut=null}
 if(s.n===24&&['before','after','swap'].includes(op)){
  const swap=op==='swap'
  restart(s);s.freeze=false
  if(swap)change(s,'elastic',s.p.elastic===2?0:2)
  s.t=2.1/s.p.speed;s.x1=-.9
  if(op!=='before')cartImpact(s)
  keep(s);s.note=op==='before'?'Последний момент перед контактом.':s.p.elastic===2?'Упругий удар':!s.p.elastic?'Сцепка':'Частично упругий удар'
 }
 if(op==='twice'){
  if(s.p.belt===2){s.note='Лента уже движется с максимальной скоростью. Выбери 2 или 4 см/с.';return}
  if(s.t)keep(s)
  change(s,'belt',s.p.belt+1);start(s)
 }
 if(op==='release'||op==='alone'){
  if(op==='release'){
   if(!s.p.link){s.note='Связь уже отключена.';return}
   s.cut={t:s.t,E:energyB(s)}
   change(s,'link',0)
   s.note='Пружина снята. Продолжи опыт и следи за энергией Б.'
  }else{
   change(s,'link',0);restart(s);start(s)
  }
 }
 if(op==='pump'){
  if(!s.finished){s.note='Сначала дождись касания ядром дна.';return}
  if(!s.p.air){s.note='Воздух уже откачан. Для новой серии нажми «Сначала» и выбери 100%.';return}
  restart(s);change(s,'air',s.p.air-1);start(s)
 }
 if(op==='ramp'){
  restart(s);s.p.pull=0;s.ramp=true;s.rate=1;start(s)
 }
 if(op==='steady'){
  if(!s.v){s.note='Сначала сдвинь ящик. Попробуй «Плавная тяга».';return}
  change(s,'pull',Math.sign(s.v)*forces(s).kinetic)
  s.note='Тяга уравновешивает трение. Скорость останется постоянной.'
 }
 if(op==='baseline'||op==='double'){
  if(!s.t){s.note='Запусти тележки и сохрани участок графика.';return}
  if(op==='double'&&(Math.abs(s.p.force)>6||s.p.mass>3)){s.note='Для удвоения выбери до 6 Н по модулю и до 3 кг.';return}
  keep(s)
  s.baseline={mass:s.p.mass,force:s.p.force,mixed:s.mixed,points:[[0,0],...s.path.map(r=>[r[0],r[2]]),[s.t,s.w]]}
  restart(s)
  if(op==='double'){
   change(s,'mass',s.p.mass*2);change(s,'force',s.p.force*2);start(s)
  }
  s.note=op==='double'?'Сравни голубую линию Б с зелёной.':'Зелёный след сохранён. Поменяй тягу или массу Б и нажми «Пуск».'
 }
 if(op==='zero'||op==='testMass'){
  change(s,'load',op==='zero'?0:2)
  if(op==='zero')s.zero=true
  s.note=op==='zero'?'Без груза удлинение 0 см. Ноль совпадает.':'Контрольная гиря 200 г растягивает пружину на 4 см. Найди эту отметку на своей шкале.'
 }
}
const energyB=s=>.5*((s.p.length*s.w)**2+9.81*s.p.length*s.ang2**2)
export function result(s,node,forces){
 if(!node)return
 let message=''
 if(s.n===80)message='Круговая скорость · '+fmt(Math.sqrt(398600/8000),3)+' км/с. Сохранено орбит · '+s.traces.length
 else if(s.n===89)message=s.p.shape?'Масса '+fmt(.78+.2*s.p.cargo)+' кг · запас до заливания '+fmt(Math.max(0,1.42-.2*s.p.cargo))+' кг':'Стальной шар · 780 г в объёме 100 мл'
 else if(s.n===93)message='pV = 200 кПа·мл · объём '+fmt(200/s.p.squeeze,3)+' мл · '+(s.p.squeeze===125?'равновесие':s.p.squeeze<125?'всплывает':'погружается')
 else if(s.n===101)message='У конца · '+fmt(6/s.p.velocity,3)+' с при неизменной скорости. '+(s.p.fixed?'Зажим меняет знак.':'Кольцо сохраняет знак.')
 else if(s.n===103)message='В центре при противофазе и двух динамиках сигналы гасят друг друга.'
 else if(s.n===115)message=(s.icePair||[s.p.watts]).map(w=>w+' Вт → '+fmt(334*s.p.ice/w,2)+' с').join(' · ')
 else if(s.n===8){
  const {limit,kinetic,a}=forces(s)
  message='Порог покоя '+limit+' Н · скольжение '+kinetic+' Н'
  if(s.v&&Math.abs(a)<1e-8)message+=' · равномерно, '+fmt(s.v)+' м/с'
  else if(!s.t)message+=' · тяни за кольцо или выбери плавный пуск'
 }else if(s.n===9){
  const eq=r=>fmt(r.force)+' Н / '+fmt(r.mass)+' кг = '+fmt(r.force/r.mass)+' м/с²'
  const r=s.baseline
  message=(r?'Б₁ · '+eq(r)+(r.mixed?' (в конце)':'')+'<br>':'')+(r?'Б₂':'Б')+' · '+eq(s.p)
  if(r&&!r.mixed&&!s.mixed)message+='<br>'+(r.force*s.p.mass===s.p.force*r.mass?'Ускорения равны. Из покоя скорости совпадают.':'Наклоны графиков различаются.')
 }else if(s.n===15){
  const pair=s.crests.slice(-2)
  message=pair.length<2?'Дождись двух гребней при одной скорости.':'Между гребнями · '+fmt(pair[1].t-pair[0].t,3)+' с'
  for(const [v,x] of Object.entries(s.steps))message+='<br>'+v+' см/с × '+fmt(x.t,3)+' с ≈ '+fmt(x.d,2)+' см'
 }else if(s.n===16){
  const E=.5*(s.v*s.v+9.81*s.ang**2),F=energyB(s),K=.5*[0,1,2.4][s.p.link]*(s.ang-s.p.length*s.ang2)**2,total=E+F+K
  message='Доля энергии · А '+fmt(100*E/(total||1),1)+' % · Б '+fmt(100*F/(total||1),1)+' %'+
   '<div style="display:flex;height:9px;border-radius:6px;overflow:hidden;margin:6px 0">'+[E,K,F].map((e,i)=>'<span style="background:'+['#ffb351','#92a9bd','#66dfff'][i]+';width:'+100*e/(total||1)+'%"></span>').join('')+'</div>'+
   (s.cut&&!s.p.link?'При снятии · '+fmt(s.cut.E,3)+' Дж у Б. Сейчас '+fmt(F,3)+' Дж.':'Серый участок — энергия пружины.')
 }else if(s.n===24){
  const u=s.p.speed,M=s.p.mass
  const p=2*s.v1+M*s.v2,K=s.v1*s.v1+M*s.v2*s.v2/2
  message='До удара · '+fmt(2*u)+' кг·м/с · '+fmt(u*u)+' Дж'
  if(s.after)message+='<br>После · '+fmt(p)+' кг·м/с · '+fmt(K)+' Дж<br>Потеря энергии движения · '+fmt(Math.max(0,u*u-K))+' Дж'
  message+='<br>«Сравнить» меняет упругий удар на сцепку и обратно.'
 }else if(s.n===19){
  if(s.finished&&!s.mixed)s.gaps[s.fall.p.density]=Math.max(0,s.fall.bodies[0].d-s.fall.bodies[1].d)
  message='Кадры при касании · g = 9,81 м/с²<svg viewBox="0 0 310 144" role="img" aria-label="Зазор между пером и ядром при трёх давлениях">'+
   [100,25,0].map((p,i)=>{
    const d=s.gaps[p],x=56+i*99,y=109-15*(d||0)
    return '<g transform="translate('+x+' 0)" text-anchor="middle" fill="#cfe5ff" font-size="13"><text y="16">'+p+' %</text><rect x="-41" y="24" width="82" height="92" rx="8" fill="#17344d"/>'+
    (d==null?'':'<circle cx="-16" cy="106" r="7" fill="#ffb965"/><path d="M14 '+(y+3)+' q-6 -15 12 -19 q2 15 -12 19" fill="#82e6fc"/><path d="M-1 109 V'+y+'" stroke="#adeccc" stroke-width="2"/>')+
    '<text y="136">'+(d==null?'—':fmt(d,3)+' м')+'</text></g>'
   }).join('')+'</svg>'
 }else if(s.n===11){
  message=(s.zero?'Ноль проверен. ':'')+'Известные гири · '+s.marks.length+' из 3'
  if(s.marks.length){
   const pts=[0,...s.marks].sort((a,b)=>a-b)
   message+='<svg viewBox="0 0 310 126" role="img" aria-label="Сила от удлинения по нанесённым отметкам"><path d="M37 18 V99 H292" fill="none" stroke="#90b0ca"/><path d="M37 99 L277 21" stroke="#81ead4" stroke-width="2"/><g fill="#cfe5ff" font-size="12"><text x="5" y="13">F, Н</text><text x="210" y="122">Δx, см</text><text x="49" y="16">k = 49,05 Н/м</text>'+
    pts.map(m=>'<circle cx="'+(37+.8*m)+'" cy="'+(99-.26*m)+'" r="4" fill="#ffb965"/><text x="'+(33+.8*m)+'" y="112">'+m/50+'</text><text x="2" y="'+(102-.26*m)+'">'+fmt(m*.00981)+'</text>').join('')+'</g></svg>'
  }
 }
 if(node.dataset.message!==message){node.innerHTML=message;node.dataset.message=message}
}
