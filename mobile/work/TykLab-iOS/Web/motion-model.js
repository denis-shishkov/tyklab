const spec=[
 ['chase','Велопогоня','Кто кого догонит?','Дай А фору. Подбери скорость Б так, чтобы графики пересеклись за 12 секунд. В момент встречи часы остановятся.','велосипедисты погоня путь встреча график скорость'],
 ['strobe','Шар на жёлобе','Почему третья секунда длиннее?','Отпусти шар с покоя. Включи стробоскоп и сравни расстояния между снимками через каждую секунду.','шар наклонная плоскость ускорение путь стробоскоп'],
 ['ferry','Через реку','Как попасть на пристань напротив?','Поворачивай лодку пальцем. Учти снос течением и попробуй причалить в пределах метра от флага.','лодка течение пристань сложение скоростей векторы река'],
 ['puck','Шайба и тормоз','Куда скользнёт шайба?','Через секунду тележка затормозит. Переключай камеры и сравни движение шайбы на гладкой платформе.','шайба тележка торможение инерция система отсчёта платформа']
]
export const motionPages=spec.map(([id,name,desc,text,tags])=>({id,stand:id,name,desc,text,tags,mode:'',hall:0,path:'/mechanics/'+id+'/',grade:id==='puck'?'7–9':'9–11',mobileOnly:true}))
export const settings={
 chase:[['lead','Фора А',4,24,1,12,'м'],['a','Скорость А',1,6,.5,3,'м/с'],['b','Скорость Б',1,9,.5,5,'м/с']],
 strobe:[['tilt','Наклон жёлоба',5,30,1,18,'°']],
 ferry:[['flow','Течение · вправо (+)',-3.5,3.5,.25,1.5,'м/с'],['angle','Курс · вправо (+)',-60,60,.5,0,'°']],
 puck:[['speed','Начальная скорость',1,4,.5,3,'м/с'],['brake','Тормозящая сила',-8,0,.5,-4,'Н']]
}
export const startMotion=id=>({id,p:Object.fromEntries(settings[id].map(([k,,,,,x])=>[k,x])),t:0,rate:1,playing:false,finished:false,option:id==='ferry'})
export const rad=Math.PI/180
export function stateAt({id,p,t}){
 if(id==='chase'){
  const meet=p.b>p.a?p.lead/(p.b-p.a):Infinity
  return {meet,end:Math.min(12,meet),x:p.lead+p.a*t,y:p.b*t}
 }
 if(id==='strobe'){
  const a=5/7*9.81*Math.sin(p.tilt*rad)
  return {end:3,a,x:a*t*t/2,v:a*t}
 }
 if(id==='ferry'){
  const vx=p.flow+3*Math.sin(p.angle*rad),vy=3*Math.cos(p.angle*rad),end=12/vy
  return {vx,vy,end,x:t*vx,y:t*vy,drift:end*vx}
 }
 const a=p.brake/2,stop=a?-p.speed/a:Infinity,h=Math.max(0,Math.min(t-1,stop)),v=Math.max(0,p.speed+a*h)
 const x=p.speed*(Math.min(t,1)+h)+a*h*h/2,y=p.speed*t
 return {end:6,x,y,v,rel:y-x,stop:stop+1,force:t>=1&&t<1+stop?p.brake:0}
}
export function stepMotion(s,dt){
 const {end}=stateAt(s)
 s.t+=dt
 if(s.t>=end-1e-9){s.finished=true;s.playing=false;s.t=end}
}
export function observe(s){
 const m=stateAt(s),{p,t}=s
 const row=(plan,labels,...values)=>({plan,labels:labels.split('|'),values:values.map(x=>+x.toFixed(7))})
 if(s.id==='chase')return row('Измени фору. В какой точке графики пересекаются?','Время, с|А, м|Б, м|Фора, м|Скорость А, м/с|Скорость Б, м/с',t,m.x,m.y,p.lead,p.a,p.b)
 if(s.id==='strobe')return row('Сними серию. Сравни графики пути от времени и от квадрата времени.','Время, с|Путь, м|Квадрат времени, с²|Скорость, м/с|Ускорение, м/с²|Угол, °',t,m.x,t*t,m.v,m.a,p.tilt)
 if(s.id==='ferry')return row('При одном течении сравни снос на противоположном берегу для трёх курсов.','Время, с|Снос, м|Поперёк, м|Курс, °|Течение, м/с|Вдоль берега, м/с|Поперёк реки, м/с',t,m.x,m.y,p.angle,p.flow,m.vx,m.vy)
 return row('Сравни скорость шайбы относительно земли и тележки до и после торможения.','Время, с|Шайба от тележки, м|Шайба от земли, м|Тележка от земли, м|Скорость шайбы, м/с|Скорость тележки, м/с|Относительная скорость, м/с|Сила, Н',t,m.rel,m.y,m.x,p.speed,m.v,p.speed-m.v,m.force)
}
export const interval=s=>s.id==='strobe'||s.id==='puck'?1:stateAt(s).end/9
