import {instrument} from './minilabs.js'
const $=id=>document.getElementById(id)
const pilot={BY8:['a10','a30','b49'],RU8:['a10','a30','a37']}
const reactions=['Всё ясно','Нужен пример','Неясно, куда нажать','Трудно посчитать']
const prompts={
 m19:['Какие два риска ты заметил?','Запиши порядок работы и покажи его учителю.'],
 m20:['Источник 1 и условия измерения','Источник 2 и условия измерения','Чем объясняется разница? Какому источнику доверяешь и почему?'],
 m21:['Какие данные есть в тексте?','Отдели наблюдение от объяснения. Запиши расчёт и вывод.'],
 m22:['Два источника и свой замер','Вопрос, факты, вывод и ограничение модели. Прочитай текст вслух.'],
 m23:['Роли и сроки без имён','Что меняли и что сохраняли?','Сравни результаты. Какой вклад внесла каждая роль?']
}
const projects={
 t3:'Составь план проверки гипотезы о полёте. Запиши три высоты и соответствующие дальности.',
 t9:'Сравни диффузию при трёх температурах за равное время. Почему результат одного запуска может отличаться?',
 t31:'Проверь давление при трёх глубинах. Меняет ли ответ форма сосуда?',
 t42:'Проверь, как потери меняют высоту возврата скейта при одной высоте старта.'
}
const labTitles=['Число шагов|Шаг шкалы','Начало, мм|Конец, мм','Вода, мл|С телом, мл','Время, с|Путь, м','Объём, см³|Масса, г','Прижим, Н|Трение, Н','Листов|Стопка, мм','Датчик, °C|Шкала, °C','Высота, м|Путь, м','Атомов|Диаметр, нм','T, К|V, л','Было|Стало','Время, с|Путь, м','Сила, Н|Δℓ, см','Объём, см³|Вес, Н','Снаружи, Н|В воде, Н','Масса, г|Сила, Н','ρ, кг/м³|Сила, Н','Объём, л|Груз, кг','Путь, м|Работа, Дж','Сила, Н|Плечо, м','Работа, Дж|КПД, %','Высота, м|E, Дж']
const special={
 p1:'Возьми две шкалы. Запиши единицы, шаг и половину шага. Сравни ошибку округления с паспортной погрешностью, если она указана.',
 p2:'Повтори с разными начальными отметками. Для тонкой проволоки сравни ширину ряда и число витков. Нарисуй прямоугольник и найди площадь по двум длинам.',
 p3:'Проверь вместимость ёмкости водой, сравни отметки до и после погружения. Для бруска сверь с произведением трёх размеров.',
 p4:'Сними несколько времён прохождения одного участка. Построй график пути, отметь, где наклон меняется.',
 p5:'Сравни плотность бруска по размерам и по вытесненной воде. Объясни, что изменят воздушные пузырьки.',
 p6:'Сравни покой, скольжение и качение на одной поверхности. Затем измени только нагрузку. Используй участок равномерного движения.',
 p10:'Для самостоятельной работы используй данное учителем фото с масштабом. Выбери ряд, измерь его длину и раздели на количество диаметров.',
 p19:'Спланируй корпус из фольги. В классе под наблюдением учителя сравни расчёт с массой одинаковых грузиков до ватерлинии.'
}
const key=(c,i)=>c.key+'-'+i.id
export function pilotList(c,progress,btn){
 const path=pilot[c.key]
 if(!path)return ''
 const rows=path.map((id,j)=>{
  const v=progress.review?.[c.key+'-'+id]
  return btn(c.key+'-'+id,'<small>0'+(j+1)+'</small><span>'+c.all.find(i=>i.id===id).name+(reactions[v]?'<em>'+reactions[v]+'</em>':'')+'</span><b>›</b>','eduRow')
 }).join('')
 return '<section class="eduPilot"><div class="eduTag">Мини-маршрут · 8 класс</div><h2>Три задачи на пробу</h2><p>Предскажи результат, проверь на модели и ответь на вопрос. Отметь, что было трудно. Покажи этот экран взрослому.</p>'+rows+'</section>'
}
export function journal(c,i,progress,btn){
 const addr=key(c,i),path=pilot[c.key],pos=path?.indexOf(i.id)??-1
 let result=''
 if(pos!==-1){
  const cur=progress.review?.[addr]
  result='<section class="eduPilot eduRating"><div class="eduTag">Опыт '+(pos+1)+' из 3</div><h2>Как прошло?</h2><div class="eduRatings">'+reactions.map((x,j)=>'<button data-review="'+j+'" aria-pressed="'+(cur===j)+'">'+x+'</button>').join('')+'</div><small>Выбор остаётся на устройстве.</small>'+btn(pos===2?c.key:c.key+'-'+path[pos+1],pos===2?'Посмотреть итоги':'Следующий опыт →','eduNav')+'</section>'
 }
 const project=i.inquiry||(c.grade===7&&projects[i.id])||({a39:'Для одного резистора запиши три пары. На графике I(U) наклон равен 1/R.',a17:'Оставь массу постоянной. Сравни три момента времени.'})[i.id],custom=i.prompts||prompts[i.id]
 if(!i.lab&&!project&&!custom)return result
 const title=i.lab?'Журнал измерений':project?(i.id[0]==='z'?'Записать решение':'Мини-проект'):'Лист исследования'
 const cols=({l1:['Холодная, кг','Смесь, °C'],l5:['Ламп','Ток, А'],l6:['Ветвей','Ток, А'],l7:['Предмет, см','Экран, см']})[i.id]||i.lab?.columns||labTitles[+i.id.slice(1)-1]?.split('|')
 const names=custom||['Что ожидаешь увидеть?','Вывод по данным. Что могло повлиять на результат?']
 const fields=names.map((q,j)=>'<label>'+q+'<textarea data-note="q'+j+'" maxlength="700" rows="2"></textarea></label>')
 if(i.lab||project){
  const [a,b]=project?({a39:['U, В','I, А'],a17:['Время, мин','Вода, °C'],t3:['Высота, м','Путь, м'],t9:['T, К','Справа, шт.'],t31:['Глубина, м','Δp, кПа'],t42:['Потери, Дж','Финиш, м'],z3:['Время, с','t, °C'],z4:['Нагрев, °C','c, Дж/(кг·К)'],z22:['Вход, °','Выход, °'],z57:['P, Вт','кВт·ч'],z1:['Вода, г','Соль, г'],z9:['U, В','I, А'],z12:['h, м','A, Дж'],z24:['s, см','E, МэВ'],z38:['U, В','q, мкКл'],z56:['U, В','I, А']})[i.id]||['Условие','Результат']:cols
  fields.splice(1,0,'<div class="eduTable"><b>'+a+'</b><b>'+b+'</b>'+Array.from({length:6},(_,n)=>'<input data-note="d'+n+'" maxlength="25" placeholder="№ '+(1+(n>>1))+'" aria-label="'+(n%2?b:a)+' замер '+(1+(n>>1))+'">').join('')+'</div>')
 }
 return result+'<details class="eduNotebook"><summary>'+title+' <span id="eduNoteCount"></span></summary><p>'+(project||special[i.id]||(custom?'Заполни своими словами. Сверь ответ с учителем.':'Запиши три пары наблюдений. Укажи, что менялось, и оцени погрешность. Укажи в выводе, использовал ли модель или реальный прибор.'))+'</p>'+fields.join('')+'<small>Сохраняется на устройстве. Не указывай имена и контакты. Проверку практических навыков проводит учитель.</small><div id="eduNoteState" role="status"></div></details>'
}
export function bindNotes(c,i,progress,save){
 const addr=key(c,i)
 const ratings=document.querySelectorAll('[data-review]')
 for(const el of ratings)el.onclick=()=>{
  const state=progress.review??={}
  if(state[addr]===+el.dataset.review)delete state[addr]
  else state[addr]=+el.dataset.review
  for(const b of ratings)b.setAttribute('aria-pressed',String(+b.dataset.review===state[addr]))
  if(!save())el.closest('section').querySelector('small').textContent='Выбор доступен до закрытия.'
 }
 const fields=[...document.querySelectorAll('[data-note]')]
 if(!fields.length)return
 const notes=progress.notes??={}
 const values=notes[addr]||{}
 const count=()=>{
  const filled=fields.filter(b=>b.value.trim()).length
  $('eduNoteCount').textContent=filled?filled+' / '+fields.length:'＋'
 }
 for(const field of fields){
  field.value=values[field.dataset.note]||''
  field.oninput=()=>{
   values[field.dataset.note]=field.value
   notes[addr]=values
   $('eduNoteState').textContent=save()?'Записано на устройстве':'Сохранить не удалось. Не закрывай занятие.'
   count()
  }
 }
 count()
}

const samples={
 z1:x=>[x,.36*x],z9:x=>[x,x/(3+.7*x)],z56:x=>[x,x/(3+.7*x)],z12:x=>[x,10*x],z24:x=>[x,x<=4?x/2:2+(x-4)/3],z38:x=>[x,4*x],
 p1:x=>[x,20/x],p2:x=>[x,x+37],p3:x=>[50,50+x],p4:x=>[x,.375*x*x],p5:x=>[x,2.7*x],p6:x=>[x,x/4],
 p8:x=>[x,x],p9:x=>[x,4*Math.sqrt(x/5)],p10:x=>[x,6/x],
 l1:x=>[x,(80+20*x)/(1+x)],l5:x=>[x,1/x],l6:x=>[x,x],l7:x=>[x,10*x/(x-10)],
 l23:x=>[x,9-2*x]
}
function graph(fields){
 const svg=$('noteGraph')
 if(!svg)return
 const pairs=[]
 const parse=v=>v.trim()?Number(v.replace(',','.').replace('−','-')):NaN
 for(let j=0;j<6;j+=2){
  const pair=[parse(fields[j].value),parse(fields[j+1].value)]
  if(pair.every(v=>Number.isFinite(v)&&Math.abs(v)<1e12))pairs.push(pair)
 }
 svg.toggleAttribute('hidden',pairs.length<2)
 if(pairs.length<2)return
 const axis=j=>{
  const arr=pairs.map(p=>p[j])
  const a=Math.min(0,...arr),b=Math.max(0,...arr)
  return [a,b===a?b+1:b]
 }
 const [l,r]=axis(0),[a,b]=axis(1)
 const f=x=>String(+x.toPrecision(4)).replace('.',',')
 const px=x=>54+191*(x-l)/(r-l),py=y=>119-100*(y-a)/(b-a)
 const markers=pairs.map(([x,y])=>'<circle cx="'+px(x)+'" cy="'+py(y)+'" r="4" fill="#ffbf70"/>').join('')
 svg.innerHTML='<path d="M54 19V119H245M54 69H245M149 19V119" fill="none" stroke="#487399"/><g fill="#c1eaff" font-size="12" text-anchor="end"><text x="50" y="23">'+f(b)+'</text><text x="50" y="122">'+f(a)+'</text><text x="65" y="139">'+f(l)+'</text><text x="255" y="139">'+f(r)+'</text></g>'+markers
}
export function attachSamples(i){
 const table=document.querySelector('.eduTable')
 if(!table)return
 const data=[...table.querySelectorAll('input')]
 table.insertAdjacentHTML('afterend','<div class="eduChart"><svg viewBox="0 0 270 148" id="noteGraph" role="img" aria-label="По горизонтали первая колонка, по вертикали вторая"></svg><small>По горизонтали — первый столбец, по вертикали — второй. График появится после двух пар чисел.</small></div>')
 table.addEventListener('input',()=>graph(data))
 graph(data)
 const m=instrument(i.id),slider=$('miniSlider')
 const benchPair=()=>m?.run?.(+slider.value,$('miniSecond')?+$('miniSecond').value:undefined)?.[3]
 const measure=samples[i.id]||(slider&&benchPair()?benchPair:null)
 if(!slider||!measure)return
 slider.parentElement.insertAdjacentHTML('beforeend','<button class="eduNav" id="eduRecord">Записать в журнал</button><small id="sampleStatus" role="status"></small>')
 $('eduRecord').onclick=()=>{
  const vals=measure(+slider.value).map(x=>String(+x.toFixed(5)).replace('.',','))
  const offset=[0,2,4].find(j=>!data[j].value.trim()&&!data[j+1].value.trim())
  if(offset==null){
   $('sampleStatus').textContent='Все строки заняты. Для нового замера очисти пару значений.'
   table.closest('details').open=true
   return
  }
  for(const [k,v] of vals.entries()){
   data[offset+k].value=v
   data[offset+k].dispatchEvent(new Event('input',{bubbles:true}))
  }
  table.closest('details').open=true
  $('sampleStatus').textContent='Строка '+(1+offset/2)+' · '+vals.join(' и ')+'. '+$('eduNoteState').textContent
 }
}
