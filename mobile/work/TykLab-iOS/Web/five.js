import {topics,order} from './five-topics.js'
import {fresh,models,clamp,touch} from './five-model.js'
import {art,fmt} from './five-art.js'

import {active,record,ratings} from './trial-data.js'
import {bindTrial,unbindTrial} from './trial-panel.js'
const ordinary={states:{},statuses:{}}
let sandbox,sessionCode
function scope(){
 if(!active){sandbox=null;sessionCode=null;return ordinary}
 if(sessionCode!==active.id){sessionCode=active.id;sandbox={states:{},statuses:{}}}
 return sandbox
}
function response(id){
 if(active)return ratings[active.rows[id]?.rating]||''
 try{return ratings[Number.parseInt(localStorage.getItem('tyklab.five.rate.'+id),10)]||''}catch{return ''}
}
const sig=(x,d=1)=>(x>0?'+':'')+fmt(x,d)
const icon=`<span class="fvFace" aria-hidden="true"></span>`
const fraction=(a,b)=>`<span class="fFrac"><span>${a}</span><span>${b}</span></span>`
const pill=(action,label)=>`<button data-action="${action}">${label}</button>`
const set=(key,values)=>`<div class="fSet">${values.map(([v,label])=>`<button data-set="${key}" data-v="${v}">${label}</button>`).join('')}</div>`
const slider=(key,label,min,max,step)=>`<label class="fSlider"><span>${label}<b data-label="${key}"></b></span><input type="range" min="${min}" max="${max}" step="${step}" data-slider="${key}"></label>`
const timer=()=>`<div class="fTime">${pill('play','▶ Пуск')}${slider('t','Время',0,240,1)}</div>`
function controls(id){
 switch(id){
 case 'a10':return slider('cold','Холодная · 20 °C',50,300,25)+slider('hot','Горячая · 80 °C',50,300,25)+'<div class="fActions">'+pill('mix','Смешать')+pill('equal','По 100 г')+'</div>'
 case 'a12':return timer()+set('level',[[2,'У моря'],[1,'Высокогорье'],[0,'В камере']])+'<div class="fActions">'+pill('compare70','К 70 с')+pill('boil','Начало кипения')+'</div>'
 case 'a24':return '<div class="fActions">'+pill('join01','А и Б')+pill('join12','Б и В')+pill('join02','А и В')+'</div><div id="fLog"></div>'+set('trial',[[0,'Заново · +8 и 0'],[1,'Разные знаки · +8 и −4']])
 case 'a28':return slider('pos','Ползунок от левого края',0,10,.5)+set('right',[[0,'Левая клемма'],[1,'Правая клемма']])+set('area',[[.55,'0,55 мм²'],[1.1,'1,1 мм²']])
 case 'a35':return slider('current','Ток · плюс к северу',-2,2,.5)+set('current',[[2,'К северу'],[0,'Разомкнуть'],[-2,'К югу']])+set('below',[[0,'Провод над'],[1,'Провод под']])+slider('height','До провода',1,5,1)
 case 'a11':return '<div id="fBudget"></div>'+timer()+set('p',[[100,'100 Вт'],[150,'150 Вт'],[200,'200 Вт']])+`<div class="fActions">${pill('start','Первая капля')+pill('half','Половина')+pill('end','Без льда')}</div>`
 case 'a8':return timer()+set('side',[[0,'Греть снизу'],[1,'Греть сверху']])+`<div class="fActions">${pill('ink','Капнуть краситель')+pill('last','К 240 с')}</div>`
 case 'a29':return slider('u','Напряжение источника',0,12,.5)+set('r',[[6,'6 Ом'],[12,'12 Ом'],[24,'24 Ом']])+`<div class="fActions">${pill('switch','Разомкнуть')+pill('record','＋ Записать')}</div><div class="fTable"></div>
 <div class="fMystery">${pill('mystery','Найти неизвестное сопротивление')}
 <div id="fSolve" hidden><p>Маркировка стёрлась. Раздели показание V на показание А. Какой резистор я поставил?</p><div class="fActions">${[6,12,24].map(v=>pill('pick'+v,v+' Ом')).join('')}</div></div><small role="status" id="fResult"></small></div>`
 case 'a30':return `<div class="fActions">${pill('lamp0','Вынуть левую')+pill('lamp1','Вынуть правую')}</div>`+slider('u','У обоих источников',3,12,1)
 case 'b51':return set('error',[[3,'Миопия'],[0,'Норма'],[-2,'Дальнозоркость']])+slider('glasses','Очки',-5,5,.25)+
  set('near',[[0,'Вдаль'],[1,'1 м'],[2,'50 см'],[4,'25 см']])+slider('focus','Аккомодация',0,6,.25)
 }
}
const sAmps=i=>i.toFixed(2).replace('.',',')+' А'
function summary(id,s,a){
 switch(id){
 case 'a10':return ['Всего|'+a.total+' г','Смесь|'+(s.mixed?fmt(a.temp)+' °C':'?'),'Передано|'+(s.mixed?fmt(a.q/1000,2)+' кДж':'—')]
 case 'a12':return ['Вода|'+fmt(a.temp)+' °C','До кипения|'+fmt(Math.max(0,a.start-s.t))+' с','Пар|'+fmt(a.vapor,2)+' г']
 case 'a24':return ['Касания|'+s.history.length+' из 3','Всего|'+sig(a.total)+' нКл','Шар В|'+sig(a.c)+' нКл']
 case 'a28':return ['Реостат|'+fmt(a.r)+' Ом','Ток|'+sAmps(a.i),'Лампа|'+fmt(a.watts,2)+' Вт']
 case 'a35':return ['Отклонение|'+fmt(Math.abs(a.angle))+'°','Куда|'+(a.east>0?'К востоку':a.east<0?'К западу':'На север'),'Поле тока|'+fmt(Math.abs(a.east))+' мкТл']
 case 'a11':return ['Лёд|'+fmt(100-a.water)+' г','Вода|'+fmt(a.water)+' г','Получено|'+fmt(a.q/1000,2)+' кДж']
 case 'a8':return ['Медь|'+fmt(a.copper)+' °C','Стекло|'+fmt(a.glass)+' °C','Слои · разница|'+fmt(Math.abs(a.up-a.down))+' °C']
 case 'a29':return ['Вольтметр|'+fmt(a.v)+' В','Амперметр|'+fmt(a.i,3)+' А','Мощность|'+fmt(a.w,2)+' Вт']
 case 'a30':return ['Цепочка|'+fmt(a.s,2)+' А','Развилка|'+fmt(a.total,2)+' А','Горит ламп|'+(2*!!a.s+!!a.a+!!a.b)+' из 4']
 case 'b51':return ['До фокуса|'+fmt(a.plane,2)+' мм','До сетчатки|20 мм','Фокус|'+(!a.delta?'На сетчатке':a.delta>0?'Перед ней':'За ней')]
 }
}
function insight(id,s,a){
 switch(id){
 case 'a10':return !s.mixed?'Порции готовы. На какой отметке встретятся стрелки? Нажми «Смешать».':s.hot===s.cold?'Обе порции изменили температуру на 30 °C. Что будет, если добавить холодной воды?':'Горячая порция остыла на '+fmt(80-a.temp)+' °C. Холодная нагрелась на '+fmt(a.temp-20)+' °C. Каждая обменялась с другой энергией '+fmt(a.q/1000,2)+' кДж.'
 case 'a12':return s.t<a.start?'Температура растёт. Пунктир показывает продолжение опыта. Посмотри, когда график станет горизонтальным.':'Пошли пузырьки пара. Сдвинь время вправо. Масса пара растёт при тех же '+a.limit+' °C.'
 case 'a24':return !s.history.length?'Знак плюс означает нехватку электронов. В какую сторону двинутся электроны, если соединить А и Б?':s.history.at(-1).x===s.history.at(-1).y?'Заряды у пары уже равны, обмена нет.':'Стрелка над шарами показывает, куда перешли электроны при последнем касании. Проверь сумму со знаками.'
 case 'a28':return a.length===0?'Ползунок на подключённой клемме. Ток ограничивает только лампа.':(s.right?'Считай витки справа.':'Считай витки слева.')+' Золотая часть включена в цепь. Для 0,50 А в цепи должно быть 12 Ом вместе с лампой.'
 case 'a35':return !s.current?'Без тока стрелку направляет поле Земли. Включи ток к северу.':'Красный конец отклонился на '+fmt(Math.abs(a.angle))+'° к '+(a.east>0?'востоку':'западу')+'. Сравни со стрелкой суммы справа. Что изменится, если отодвинуть провод?'
 case 'a11':return a.temp<0?'Пока лёд нагревается. Следи за термометром до 0 °C.':a.water<100?'Сейчас '+fmt(a.water)+' г воды. Полученная энергия растёт, хотя температура не меняется.':'Вся решётка разрушилась. Теперь та же плита повышает температуру воды.'
 case 'a8':return !s.t?'Слева стержни касаются горячего блока. Датчики стоят на дальних концах. Внизу отдельный опыт с водой.':s.side?'Тёплый слой уже сверху. Вода у дна почти не прогрелась. Сравни с нагревом снизу при том же времени.':'Нагретая вода поднимается, холодная уходит вниз. Проверь разницу температур, переставив нагреватель наверх.'
 case 'a29':return !s.on?'Ключ разомкнут. На источнике есть напряжение, но на резисторе в этой цепи оба прибора показывают ноль.':s.u===0?'При нулевом напряжении ток равен нулю. Чтобы измерить сопротивление, добавь напряжение.':s.points.length?'Сиреневые точки — твои замеры. Измени сопротивление. Какие точки остались на новой прямой?':'Янтарная точка движется вместе с показаниями приборов. Запиши несколько пар U и I.'
 case 'a30':return !s.off?'Сравни мощности одинаковых ламп. В какой цепи каждая получает полное напряжение?':s.off===3?'Оба пути разорваны. Верни одну лампу и найди единственный замкнутый путь.':'В цепочке есть разрыв. В параллельной цепи вторая лампа по-прежнему подключена к обоим полюсам источника.'
 case 'b51':return a.delta===0?(s.near?'Лучи встретились на сетчатке. Текст вблизи виден резко.':'Лучи встретились на сетчатке. Теперь поднеси текст к глазу.'):s.near&&s.glasses===-s.error?'Оставь очки и настрой ползунок «Аккомодация» для ближнего текста.':a.delta>0?'Лучи пересеклись слишком рано. Уменьши оптическую силу очков или расслабь хрусталик.':'На сетчатке лучи ещё не встретились. Пунктир показывает, где они сошлись бы. Добавь оптическую силу.'
 }
}
function maths(id,s,a){
 const row=x=>`<div class="fEq">${x}</div>`
 switch(id){
 case 'a10':return 'Горячая вода отдаёт столько же энергии, сколько получает холодная. У обеих порций одна удельная теплоёмкость c. Сократим её в равенстве.'+
 row('m₁(80 − T) = m₂(T − 20)')+
 row('T = '+fraction(s.hot+' · 80 + '+s.cold+' · 20',s.hot+' + '+s.cold)+' ≈ '+fmt(a.temp,2)+' °C')+
 'Массы взяты в граммах, температуры в °C. Каждому грамму для нагрева на 1 °C нужно 4,2 Дж.'+
 row('Q = cm₂(T − 20)')+row('Q ≈ 4,2 · '+s.cold+' · '+fmt(a.temp-20,2)+' ≈ '+fmt(a.q,0)+' Дж')+'Вычисления до округления. Для горячей порции получится такая же величина.'
 case 'a12':return 'В таблице для давления '+fmt(a.pressure,2)+' кПа находим температуру кипения '+a.limit+' °C. Теплоёмкость 100 г воды равна 420 Дж/°C.'+
 row('Q₁ = 420 · ('+a.limit+' − 50) = '+fmt(a.heat/1000,1)+' кДж')+
 row('t₁ = '+fraction('Q₁','P')+' = '+fraction(a.heat+' Дж','200 Вт')+' = '+a.start+' с')+
 'Получено энергии к выбранному моменту'+row('Q = Pt ≈ '+fmt(a.energy,0)+' Дж')+
 (s.t<a.start?'До кипения вся энергия идёт на нагрев.'+row('T = 50 + '+fraction(fmt(a.energy,0),'420')+' ≈ '+fmt(a.temp,2)+' °C'):'Избыток энергии превращает воду в пар. При этом давлении для 1 г нужно '+a.latent+' Дж.'+row('m = '+fraction('Q − Q₁','L')+' ≈ '+fraction(fmt(a.energy-a.heat,0),a.latent)+' г ≈ '+fmt(a.vapor,2)+' г'))
 case 'a24':{
  const h=s.history.at(-1)
  return 'Складывай заряды вместе со знаками. Единица здесь — нанокулон. Сумма зарядов трёх шаров'+row('q = ('+sig(a.a)+') + ('+sig(a.b)+') + ('+sig(a.c)+') = '+sig(a.total)+' нКл')+
  (h?'Последняя пара — '+ 'АБВ'[h.i]+' и '+'АБВ'[h.j]+'. После касания заряд каждого равен половине суммы зарядов пары.'+row('q′ = '+fraction('('+sig(h.x)+') + ('+sig(h.y)+')','2')+' = '+sig((h.x+h.y)/2)+' нКл'):'При касании двух одинаковых шаров каждый из пары получает'+row('q′ = '+fraction('q₁ + q₂','2'))+'Сделай касание и вернись за подстановкой.')
 }
 case 'a28':return 'Удельное сопротивление нихрома ρ = 1,1 Ом · мм²/м. Длина рабочей части — '+fmt(a.length)+' м, площадь сечения — '+fmt(s.area,2)+' мм².'+
 row('R = '+fraction('ρℓ','S')+' = '+fraction('1,1 · '+fmt(a.length),fmt(s.area,2))+' = '+fmt(a.r)+' Ом')+
 'Прибавь 4 Ом лампы. Напряжение на всей цепи 6 В.'+row('I = '+fraction('U','R + R<sub>л</sub>')+' = '+fraction('6',fmt(a.r)+' + 4')+' ≈ '+sAmps(a.i))+
 row('P<sub>л</sub> = I²R<sub>л</sub> ≈ '+fmt(a.watts,2)+' Вт')
 case 'a35':return 'Чем больше ток и чем ближе провод, тем сильнее его поле. При токе в амперах и расстоянии в сантиметрах поле длинного провода в микротеслах равно'+
 row('B₁ = 20 · '+fraction('|I|','r')+' = 20 · '+fraction(fmt(Math.abs(s.current)),s.height)+' = '+fmt(Math.abs(a.east),2)+' мкТл')+
 'Справа два взаимно перпендикулярных поля образуют стороны прямоугольного треугольника. Отклонение от севера найдём по их отношению.'+
 row('tg α = '+fraction('B₁','B₂')+' ≈ '+fraction(fmt(Math.abs(a.east),2),'20'))+row('α ≈ '+fmt(Math.abs(a.angle))+'°')+'B₂ — горизонтальная составляющая поля Земли. Направление отклонения определяем по правилу правой руки.'
 case 'a11':return 'Чтобы нагреть 0,1 кг льда от −10 °C до 0 °C, нужно 2 100 Дж. Затем вся мощность P идёт на плавление.'+
 row('Q = λm = 334 000 Дж/кг × 0,1 кг = 33 400 Дж')+row('Δt = '+fraction('Q','P')+' = '+fraction('33 400 Дж',s.p+' Вт')+' ≈ '+fmt(a.duration,2)+' с')+
 'Это длительность ровного участка. С начала опыта получено'+row('Pt = '+s.p+' Вт × '+fmt(s.t,2)+' с ≈ '+fmt(a.q,0)+' Дж')
 case 'a8':return 'Вода в стакане получает 60 Дж каждую секунду. Среднюю температуру найдём по массе всей воды 0,2 кг и теплоёмкости 4 200 Дж/(кг · °C).'+row('Q = Pt ≈ '+fmt(60*s.t,0)+' Дж')+row('T<sub>ср</sub> = 20 °C + '+fraction('Q','cm')+' ≈ '+fmt(a.avg)+' °C')+'По '+fmt(a.avg)+' °C получилось бы после полного перемешивания. У верхнего датчика сейчас '+fmt(a.up)+' °C, у нижнего '+fmt(a.down)+' °C.'
 case 'a29':return 'В формулу подставляем напряжение именно на резисторе.'+row('I = '+fraction('U','R')+' = '+fraction(fmt(a.v)+' В',s.r+' Ом')+' ≈ '+fmt(a.i,4)+' А')+
 row('P = UI ≈ '+fmt(a.w,3)+' Вт')+(a.i?'Проверь наоборот. Раздели напряжение на ток, чтобы найти сопротивление.':'При нулевом токе вычислить R через U/I нельзя.')
 case 'a30':return 'Сопротивление каждой лампы R = 12 Ом. В цепочке'+row(s.off?'I = 0 А · разрыв':'I = '+fraction('U','2R')+' = '+fraction(s.u+' В','24 Ом')+' ≈ '+fmt(a.s,3)+' А')+
 'В каждой замкнутой параллельной ветви ток равен U/R. В разомкнутой — нулю.'+row('I = I₁ + I₂ ≈ '+fmt(a.a,3)+' + '+fmt(a.b,3)+' ≈ '+fmt(a.total,3)+' А')+
 'Мощность левой лампы в каждой схеме P = I²R. Получилось '+fmt(a.ps,2)+' Вт в цепочке и '+fmt(a.pa,2)+' Вт в параллельной ветви.'
 case 'b51':return 'Оптическая сила расслабленного глаза в модели равна '+(50+s.error)+' дптр. Добавляем силу очков и аккомодацию.'+
 row('D = '+(50+s.error)+' + ('+sig(s.glasses,2)+') + '+fmt(s.focus,2)+' = '+fmt(a.d+s.near,2)+' дптр')+
 'По формуле тонкой линзы D = 1/d + 1/b. Здесь d — расстояние до предмета, b — расстояние до изображения. Для далёкого предмета 1/d принимаем за ноль.'+
 row('b = '+fraction('1','D − 1/d')+' = '+fraction('1',fmt(a.d+s.near,2)+' − '+s.near)+' м ≈ '+fmt(a.plane,2)+' мм')
 }
}
const previews={a10:{cold:200},a12:{level:2,t:79},a24:{},a28:{pos:6},a35:{current:2},a11:{t:150},a8:{t:200,ink:true},a29:{u:9},a30:{u:9},b51:{glasses:-3}}
export function thumb(id){
 const s=Object.assign(fresh(id),previews[id])
 return `<svg aria-hidden="true" viewBox="0 0 420 260">${art(id,s,0,'thumb'+id)}</svg>`
}
const keyFor=(c,id)=>c.country==='RU'&&id==='b51'?'RU9':c.country+'8'
export function feature(c){
 return `<button class="fvInvite" data-edu="${c.country}8-five">${icon}<span><b>Десять опытов с Вектором</b><small>Тепло, заряды, ток, магниты и зрение · 8 класс</small></span><strong>›</strong></button>`
}
export function hub(c){
 const {statuses}=scope()
 return `<div class="fv" id="fiveHome"><button class="fBack" data-edu="${c.key}">‹ Все темы · 8 класс</button>
 <div class="fEyebrow">Лаборатория Вектора</div><h1>Десять опытов</h1>
 <p>Выбери вопрос. Сделай прогноз, проверь его на установке и попробуй объяснить результат.</p>
 ${[5,0].map(start=>`<h2 class="fSeries">${start?'Новая пятёрка · 06–10':'Первая пятёрка · 01–05'}</h2><div class="fDeck">${order.slice(start,start+5).map((id,i)=>{
 const j=start+i
 const t=topics[id]
 return `<button data-edu="${keyFor(c,id)}-${id}" style="--accent:${t.color}"><div>${thumb(id)}</div><span class="fEyebrow">${String(j+1).padStart(2,'0')}　${t.tag}${c.country==='RU'&&id==='b51'?' · РФ 9 класс':''}</span><strong>${t.title}</strong><span>${t.q}</span><b>${statuses[id]?.passed?'Решено ✓':'Начать →'}</b><small>${response(id)}</small></button>`
 }).join('')}</div>`).join('')}</div>`
}
const canWeb=()=>window.parent===window&&/^https?:$/.test(location.protocol)
const playerId=(id,start)=>id+'-'+start
export function videos(t){
 return t.videos.map(([id,start,author,title,prompt])=>`<div class="fClip"><div class="fEyebrow">${author}</div>
 <h3>${title}</h3><p>${prompt}</p>
 <div class="fClipSlot"></div>
 ${window.parent===window&&!canWeb()?`<a href="https://www.youtube.com/watch?v=${id}&amp;t=${start}s" rel="noopener noreferrer" target="_blank">Смотреть на YouTube ↗</a>`:pill('video-'+playerId(id,start),'▶ Смотреть'+(start?' с '+Math.floor(start/60)+':'+String(start%60).padStart(2,'0'):''))}
 </div>`).join('')+`<p class="fNote">Для видео нужен интернет. При открытии плеера YouTube получит данные о подключении. Все задания работают и без видео.</p>`
}
export const isFive=id=>Object.hasOwn(topics,id)
export function stage(c,id){
 const t=topics[id],next=id==='b51'?null:order[order.indexOf(id)+1]
 return `<article class="fv" id="fiveLesson" style="--accent:${t.color}">
 <div class="fTop"><button data-edu="${c.country}8-five" class="fBack">‹ Десять опытов</button><span>${t.tag}　${String(order.indexOf(id)+1).padStart(2,'0')} / 10</span></div>
 <div class="fGrid"><section class="fBench">
 <div class="fCap"><strong>${t.title}</strong>${pill('reset','↺ Сброс')}</div>
 <p class="fStep">${t.task}</p>
 <svg id="fArt" role="img" aria-label="${t.title}" viewBox="0 0 420 260"></svg>
 <div id="fReads"></div><div id="fControls">${controls(id)}</div>
 <div class="fBottom">${id==='a11'?pill('zoom','Частицы'):''}${pill('pin','Сравнить')+pill('math','Расчёт')}</div>
 <div id="fOld" hidden></div></section>
 <section class="fGuide">
 <div class="fTabs">${['Опыт','Разбор','Видео'].map((a,i)=>pill('tab'+i,a)).join('')}</div>
 <div class="fTab">
 <div class="fAsk">${icon}<div><small>Вектор · твой прогноз</small><h2>${t.q}</h2></div></div>
 <div class="fPredict" data-options="${t.guess.length}">${t.guess.map((g,i)=>pill('guess'+i,g)).join('')}</div>
 <p id="fForecast"></p><div class="fNotes"><p class="fTask">${t.task}</p>
 <div id="fObservation"></div>
 <div id="fEvidence"></div>
 ${pill('tab1','Почему так?　→')}</div>
 </div>
 <div class="fTab" hidden>${t.steps.map(([h,p])=>`<h3>${h}</h3><p>${p}</p>`).join('')}<p class="fNote">${t.limit}</p>${pill('math','Показать расчёт')}</div>
 <div class="fTab" hidden>${videos(t)}</div>
 </section></div>
 <section class="fTest"><div class="fEyebrow">Проверь себя</div><h3>${t.check[0]}</h3><div class="fOptions">${t.check[1].map((x,i)=>pill('check'+i,x)).join('')}</div>
 <p id="fAnswer" role="status"></p>
 <div class="fRating"><h3>Как прошёл опыт?</h3>
 <div class="fActions">${ratings.map((x,j)=>pill('rate'+j,x)).join('')}</div>
 <small>${active?'Ответ попадёт в отчёт этой пробы.':'Ответ виден на этом устройстве в списке опытов.'}</small></div><button class="fNext" data-edu="${next?keyFor(c,next)+'-'+next:c.country+'8-five'}">${next?'Дальше · '+topics[next].title+' →':'К списку опытов →'}</button></section>
 <dialog id="fCalc"><div class="fCap"><strong>Расчёт</strong>${pill('close','Закрыть ×')}</div><div class="fMath"></div></dialog>
 </article>`
}
let cleanup=()=>{}
export function stopFive(){unbindTrial();cleanup();cleanup=()=>{}}
try{for(const id of order)if(localStorage.getItem('tyklab.five.'+id)==='ok')ordinary.statuses[id]={passed:true}}catch{}
export function mountFive(id,onPass,refresh){
 const {states,statuses}=scope()
 const root=document.querySelector('#fiveLesson'),t=topics[id]
 const $=q=>root.querySelector(q),all=q=>[...root.querySelectorAll(q)]
 const button=name=>$('button[data-action="'+name+'"]')
 const st=statuses[id]??={}
 let s=states[id]??=fresh(id),running=false,clock=0,raf,prev=0,paused=false
 const stop=()=>{running=false;cancelAnimationFrame(raf);if(button('play'))button('play').textContent='▶ Пуск'}
 const cap=()=>id==='a11'?43000/s.p:id==='a12'?160:240
 function picture(){
  $('#fArt').innerHTML=art(id,s,clock)
 }
 function update(){
  const a=models[id](s),read=summary(id,s,a)
  picture()
  $('#fReads').innerHTML=read.map(x=>{const [key,v]=x.split('|');return `<span>${key}<b>${v}</b></span>`}).join('')
  for(const el of all('[data-slider]')){
   const k=el.dataset.slider
   if(k==='t')el.max=cap()
   el.value=s[k]
   $('[data-label="'+k+'"]').textContent=({cold:s.cold+' г',hot:s.hot+' г',pos:s.pos!=null?fmt(s.pos)+' м':'',height:s.height+' см',current:s.current!=null?sig(s.current)+' А':''})[k]??(k==='t'?fmt(s.t,1)+' с':k==='u'?fmt(s.u)+' В':sig(s[k],2)+' дптр')
  }
  for(const b of all('[data-set]'))b.setAttribute('aria-pressed',String(+b.dataset.v===s[b.dataset.set]))
  if(id==='a11'){
   button('zoom').textContent=s.zoom?'График':'Частицы'
   const parts=[Math.min(2100,a.q),33400*a.melt,Math.max(0,a.q-35500)]
   const legend=['Нагрев льда','Плавление','Нагрев воды']
   const colors=['#73d3fa','#f6bd66','#ff857a']
   $('#fBudget').innerHTML='<div class="fBar">'+parts.map((q,i)=>`<i style="background:${colors[i]};width:${q/430}%"></i>`).join('')+'</div><div class="fCosts">'+parts.map((q,i)=>`<span style="color:${colors[i]}">${legend[i]}<br>${fmt(q/1000,2)} кДж</span>`).join('')+'</div>'
  }
  if(id==='a8')button('ink').textContent=s.ink?'Убрать краситель':'Капнуть краситель'
  if(id==='a29'){
   $('#fSolve').hidden=!s.mystery
   button('mystery').textContent=s.mystery?'Закончить поиск':'Найти неизвестное сопротивление'
   $('[data-set="r"]').parentElement.hidden=!!s.mystery
   $('.fTable').hidden=!!s.mystery
   button('switch').textContent=s.on?'Разомкнуть':'Замкнуть'
   button('record').disabled=!!s.mystery||!a.i||s.points.some(([u,i])=>u===s.u&&a.i===i)
   $('.fTable').innerHTML=!s.points.length?'':`<table><thead><tr><th>U, В</th><th>I, А</th><th>U/I, Ом</th></tr></thead><tbody>${s.points.map(([v,i])=>`<tr><td>${fmt(v)}</td><td>${fmt(i,3)}</td><td>${fmt(v/i)}</td></tr>`).join('')}</tbody></table>`+pill('clear','Очистить замеры')
  }
  if(id==='a30')for(let m=0;m<2;m++)button('lamp'+m).textContent=(s.off&(1<<m)?'Вставить ':'Вынуть ')+(m?'правую':'левую')
  const seen=st.seen??=new Set()
  if(id==='a10'){
   button('mix').textContent=s.mixed?'Разлить заново':'Смешать'
   if(s.mixed&&s.hot===100)seen.add(s.cold)
  }
  if(id==='a12'&&s.t===70&&!running)seen.add(s.level)
  if(id==='a24'){
   for(const b of all('[data-action^="join"]'))b.disabled=s.history.length>=3
   $('#fLog').innerHTML=s.history.map(({i,j,x,y},step)=>'<div>'+(step+1)+'. '+'АБВ'[i]+' и '+'АБВ'[j]+'　'+sig(x)+' и '+sig(y)+' → по '+sig((x+y)/2)+' нКл</div>').join('')||'Пары ещё не касались'
   if(!s.trial&&s.history.length===2&&a.c===2)seen.add('shared')
  }
  if(id==='a28'&&s.area===.55&&a.i===.5)seen.add(s.right)
  if(id==='a35'&&s.height===2){
   if(s.current===2&&!s.below)seen.add('north')
   if(s.current===-2&&!s.below&&seen.has('north'))seen.add('south')
   if(s.current===-2&&s.below&&seen.has('south'))seen.add('mirror')
  }
  if(id==='a11'&&a.melt>0&&a.melt<1)seen.add(Math.floor(a.water/10))
  if(id==='a8'&&s.t>=60){seen.add(s.side+':'+Math.round(s.t));if(seen.has((1-s.side)+':'+Math.round(s.t)))seen.add('pair')}
  if(id==='a30'&&(s.off===1||s.off===2))seen.add('break')
  if(id==='b51'&&s.error===3&&a.delta===0&&s.glasses===-3&&(s.near===0||s.near===4))seen.add(s.near)
  const met=({
   a10:seen.has(100)&&seen.has(200),a12:seen.has(2)&&seen.has(1),a24:seen.has('shared'),
   a28:seen.has(0)&&seen.has(1),a35:seen.has('mirror'),a11:seen.size>=2,a8:seen.has('pair'),a29:id==='a29'&&[3,6].every(u=>s.points.some(([v,i])=>v===u&&Math.abs(v/i-12)<.001)),a30:seen.size>0,b51:seen.size>=2})[id]
  const prompts={
   a10:!seen.has(100)?'Сначала смешай по 100 г.':'Оставь 100 г горячей воды. Цель — 40 °C.',
   a12:seen.has(1)?'Нажми «К 70 с» и выбери «У моря».':seen.has(2)?'Выбери «Высокогорье» на отметке 70 с.':'Нажми «К 70 с». Сравни море и высокогорье.',
   a24:s.history?.length>=2?'Начни заново с +8 и 0. Сначала А и Б, потом Б и В.':'Два касания. Цель для В — +2 нКл.',
   a28:seen.size?'Теперь добейся 0,50 А с '+(seen.has(0)?'правой':'левой')+' клеммой при 0,55 мм².':'Добейся 0,50 А при сечении 0,55 мм².',
   a35:s.height!==2?'Верни расстояние 2 см.':!seen.has('north')?'Провод над компасом. Нажми «К северу».':!seen.has('south')?'Провод над компасом. Нажми «К югу».':'Оставь −2 А и верни отклонение к западу.',
   a11:'Сравни две стадии таяния.',a8:'Сравни режимы на одной отметке после первой минуты.',a29:'Запиши 3 В и 6 В при 12 Ом.',a30:'Вынь одну лампу.',b51:'Настрой близорукий глаз вдаль и на 25 см в одних очках −3 дптр.'}
  const findings={
   a10:'Когда холодной воды вдвое больше, получается 40 °C вместо 50 °C.',
   a12:'На 70-й секунде при 80 °C в горах уже идёт кипение. У моря при 83,3 °C его ещё нет.',
   a24:'В получил половину от +4 нКл. Сумма зарядов осталась +8 нКл.',
   a28:'Положения разные, а в цепи каждый раз 4 м обмотки. Ток одинаковый.',
   a35:'Обе перемены вернули красный конец на 45° к западу от севера.',
   a11:'Масса воды растёт при тех же 0 °C.',a8:'При подогреве снизу температуры слоёв ближе.',a29:'При тех же 12 Ом ток вырос с 0,25 до 0,5 А.',a30:'У второй лампы есть независимый путь.',b51:'Для 25 см понадобилось ещё 4 дптр аккомодации.'}
  if(active&&met&&!active.rows[id]?.goal)record('goal')
  $('#fObservation').textContent=insight(id,s,a)
  $('#fEvidence').textContent=met?'✓ '+findings[id]:'Задача · '+prompts[id]
  $('#fEvidence').classList.toggle('met',met)
  if(typeof st.guess==='number'){
   const correct=st.guess===t.correct
   $('#fForecast').textContent=met?(correct?'Прогноз подтвердился.':'Проверь свой прогноз ещё раз. '+t.guess[t.correct]+'.'):'Прогноз записан. Проверь его на установке.'
  }
  if(st.pin){
   $('#fOld').hidden=false
   $('#fOld').innerHTML=`<span>Было · ${st.pin.label}</span><b>${st.pin.read.join('　')}</b>`
  }else $('#fOld').hidden=true
  button('pin').textContent=st.pin?'Убрать снимок':'Сравнить'
 }
 function tick(now){
  if(!root.isConnected||paused||document.hidden)return
  const dt=prev?Math.min(.15,(now-prev)/1000):0
  if(!prev||dt>=.048){
   clock+=dt;prev=now
   if(running){
    s.t=Math.min(cap(),s.t+dt*16)
    if(s.t>=cap())stop()
    update()
   }
  }
  if(running)raf=requestAnimationFrame(tick)
 }
 function animate(){cancelAnimationFrame(raf);prev=0;if(!paused)raf=requestAnimationFrame(tick)}
 function freeze(){stop();paused=true}
 function resume(){paused=false;animate()}
 const vis=()=>document.hidden?freeze():resume()
 const msg=e=>{if(e.source!==window.parent)return
  if(e.data?.lab==='hide'||e.data?.lab==='pause')freeze()
  if(e.data?.lab==='show')resume()
 }
 const view=new IntersectionObserver(([entry])=>entry.isIntersecting?resume():freeze(),{rootMargin:'150px'})
 view.observe($('#fArt'))
 document.addEventListener('visibilitychange',vis)
 window.addEventListener('message',msg)
 const capture=e=>{if(e.key==='Escape'&&$('#fCalc').open){e.stopImmediatePropagation();$('#fCalc').close()}}
 root.addEventListener('keydown',capture,true)
 cleanup=()=>{freeze();view.disconnect();document.removeEventListener('visibilitychange',vis);window.removeEventListener('message',msg);$('#fCalc')?.close();root.remove()}
 function tab(i){
  root.dataset.tab=i
  all('.fTabs button').forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
  all('.fTab').forEach((el,j)=>el.hidden=i!==j)
  all('.fClipSlot').forEach(el=>el.replaceChildren())
 }
 function action(k,b){
  const n=Number(k.at(-1)),a=models[id](s)
  if(k.startsWith('tab')){
   if(n!==0)stop()
   tab(n)
   if(!b.closest('.fTabs'))$('.fTabs').scrollIntoView({block:'center'})
   return
  }
  if(k.startsWith('video-')){stop();watchVideo(t,k,b,all);return}
  if(k.startsWith('guess')){
   if(matchMedia('(max-width:800px)').matches)requestAnimationFrame(()=>$('.fBench').scrollIntoView({block:'start'}))
   st.guess=n
   all('.fPredict button').forEach((x,j)=>x.setAttribute('aria-pressed',j===n))
  }
  if(k.startsWith('rate')){
   if(!active)try{localStorage.setItem('tyklab.five.rate.'+id,n)}catch{$('.fRating small').textContent='Не удалось сохранить ответ на устройстве.'}
   all('.fRating button').forEach((el,j)=>el.setAttribute('aria-pressed',j===n))
   return
  }
  if(k.startsWith('check')){
   const ok=n===t.check[2]
   all('.fOptions button').forEach((x,j)=>x.dataset.result=j===n?ok?'yes':'no':'')
   $('#fAnswer').textContent=(ok?'Верно! ':'Сверь с опытом. ')+(ok?t.check[3]:t.hints?.[n]??t.check[3])
   if(ok)st.passed=true
   if(ok&&!active){try{localStorage.setItem('tyklab.five.'+id,'ok')}catch{};onPass()}
   return
  }
  if(k==='play'){
   if(running){stop();update()}
   else{if(s.t>=cap())s.t=0;running=true;paused=false;b.textContent='Ⅱ Пауза';animate()}
  }
  if(k==='reset'){
   if($('#fResult'))$('#fResult').textContent=''
   stop();s=states[id]=fresh(id);st.pin=null;st.seen=new Set();st.guess=null
   $('#fForecast').textContent=''
   $('#fAnswer').textContent=st.passed?'Этот вопрос уже решён ✓':''
   all('.fOptions button').forEach(x=>delete x.dataset.result)
   all('.fPredict button').forEach(x=>x.removeAttribute('aria-pressed'));animate()
  }
  if(k==='math'&&s.mystery){
   $('.fMath').innerHTML='Сопротивление неизвестно. Воспользуйся показаниями двух приборов.'+(a.i?'<div class="fEq">R = '+fraction('U','I')+' ≈ '+fraction(fmt(a.v)+' В',fmt(a.i,3)+' А')+'</div>':' Сначала получи ненулевой ток.')
   $('#fCalc').showModal();return
  }
  if(k==='math'){
   stop();$('.fMath').innerHTML=maths(id,s,a);$('#fCalc').showModal();$('#fCalc').scrollTop=0;return
  }
  if(k==='close'){$('#fCalc').close();return}
  if(k==='pin'){
   const label={
    a10:s.cold+' г холодной, '+s.hot+' г горячей',
    a12:(id==='a12'?fmt(a.pressure,2)+' кПа, '+fmt(s.t)+' с':''),
    a24:s.charges?.map(q=>sig(q)).join(' / ')+' нКл',
    a28:(s.right?'справа':'слева')+', '+(id==='a28'?fmt(s.pos)+' м, '+fmt(s.area,2)+' мм²':''),
    a35:(s.current??0)+' А, '+(s.below?'под':'над')+', '+s.height+' см',
    a11:s.p+' Вт, '+fmt(s.t??0)+' с, '+(id==='a11'?fmt(a.temp)+' °C':''),a8:(s.side?'сверху':'снизу')+', '+fmt(s.t??0)+' с',a29:s.mystery?'Неизвестный резистор':s.r+' Ом',a30:s.u+' В',b51:'очки '+sig(s.glasses??0,2)+' дптр, текст '+(s.near?100/s.near+' см':'вдали')}[id]
   st.pin=st.pin?null:{label,read:summary(id,s,a).map(v=>v.replace('|',' '))}
  }
  if(k==='mix')s.mixed=!s.mixed
  if(k==='equal'){s.hot=s.cold=100;s.mixed=false}
  if(k==='compare70'||k==='boil'){stop();s.t=k==='boil'?a.start:70}
  if(k.startsWith('ball')){
   if(s.picked==null)s.picked=n
   else{touch(s,s.picked,n);s.picked=null}
  }
  if(k.startsWith('join')){touch(s,+k[4],+k[5]);s.picked=null}
  if(k==='zoom')s.zoom=!s.zoom
  if(['start','half','end','last'].includes(k)){
   stop();s.t=({start:a.start,half:(a.start+a.end)/2,end:a.end,last:240})[k]
  }
  if(k==='ink')s.ink=!s.ink
  if(k==='switch')s.on=!s.on
  if(k==='mystery'){
   s.mystery=!s.mystery
   s.u=6;s.on=true
   if(s.mystery)s.r=[6,12,24][Math.floor(Math.random()*3)]
   $('#fResult').textContent=''
  }
  if(k.startsWith('pick')&&s.mystery){
   if(!a.i)$('#fResult').textContent='Для измерения замкни цепь и задай напряжение выше нуля.'
   else if(+k.slice(4)===s.r){
    s.mystery=false
    $('#fResult').textContent='Точно! '+fmt(a.v)+' В / '+fmt(a.i,3)+' А ≈ '+s.r+' Ом.'
   }else $('#fResult').textContent='Проверь деление. Попробуй выставить 6 В и ещё раз считай ток.'
  }
  if(k==='record'&&a.i){s.points.push([a.v,a.i]);if(s.points.length>6)s.points.shift()}
  if(k==='clear')s.points=[]
  if(k.startsWith('lamp'))s.off^=1<<n
  update()
 }
 if(id==='a28'){
  const svg=$('#fArt')
  let dragging=null
  function move(e){
   if(e.pointerId!==dragging)return
   const x=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
   s.pos=clamp(Math.round((x-60)/15)/2,0,10)
   update()
  }
  svg.onpointerdown=e=>{
   if(!e.target.hasAttribute('data-coil')||dragging!==null)return
   dragging=e.pointerId;svg.setPointerCapture(dragging);move(e)
  }
  svg.onpointermove=move
  svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=e=>{if(e.pointerId===dragging)dragging=null}
 }
 root.oninput=e=>{
  const k=e.target.dataset.slider;if(!k)return
  if(k==='t')stop()
  if(id==='a10')s.mixed=false
  s[k]=+e.target.value;update()
 }
 root.onclick=e=>{
  const b=e.target.closest('[data-action],[data-set]');if(!b)return
  if(b.dataset.set){
   const key=b.dataset.set
   if(key==='p'||key==='side'||key==='level')stop()
   if(key==='trial'){s.picked=null;s.history=[];s.charges=[8,+b.dataset.v?-4:0,0]}
   s[key]=+b.dataset.v
   if(key==='p')s.t=Math.min(s.t,cap())
   update()
  }else action(b.dataset.action,b)
 }
 tab(0)
 const rated=response(id)
 if(rated)action('rate'+ratings.indexOf(rated))
 if(typeof st.guess==='number')action('guess'+st.guess)
 if(st.passed)$('#fAnswer').textContent='Этот вопрос уже решён ✓'
 bindTrial(root,id,refresh,stop)
 update();animate()
}

export function watchVideo(t,k,b,all){
   const v=t.videos.find(([id,time])=>'video-'+playerId(id,time)===k)
   if(!v)return
   const [clip,start]=v
   if(canWeb()){
    all('.fClipSlot').forEach(el=>el.replaceChildren())
    b.previousElementSibling.innerHTML=`<iframe title="${v[3]}" src="https://www.youtube-nocookie.com/embed/${clip}?playsinline=1&amp;start=${start}" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe><a href="https://www.youtube.com/watch?v=${clip}&amp;t=${start}s" target="_blank" rel="noopener noreferrer">Если не загружается · YouTube ↗</a>`
   }else if(window.FivePlayer)window.FivePlayer.watch(clip,start)
   else if(window.parent!==window&&window.webkit?.messageHandlers?.videoLab)window.parent.postMessage({lab:'video20',clip,start},'*')
   else b.previousElementSibling.textContent='В этой офлайн-сборке плеер отключён. Найти на YouTube можно по названию и автору.'
   return
  }
