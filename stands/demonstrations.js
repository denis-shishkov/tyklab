import {explanationOnly,fmt} from '../assistant.js';
import {forces,impulseTime} from './force-model.js';

// Scripts are trusted local actions. Read measurements lazily after each stop.
const choices={
 pendulum:['length','mass'],feather:['air'],'free-fall':['throw','weight'],
 inertia:['inertia'],acceleration:['acceleration'],interaction:['interaction']
};
export const labels={
 length:'Длина и период',mass:'Масса маятника',air:'Перо и вакуум',throw:'Бросок вперёд',weight:'Лёгкий и тяжёлый',
 inertia:'Тележка без тяги',acceleration:'Сила и масса',interaction:'Взаимный толчок'
};
export function options(stand,s){
 const key=stand==='newton'?s.p?.mode:stand;
 return Object.hasOwn(choices,key)?choices[key]:[]
}
export function wantsDemo(q){
 return !explanationOnly(q)&&!/не (?:надо|показывай|запускай|меняй|хочу|трогай)|без (?:показа|опыта|демонстрации)|\d|формул|график|стоп.кадр|лун|марс|стрелк|замедл|настройк|сброс|пауза|только текст/iu.test(q)
  &&/покажи|продемонстрируй|давай проверим|проведи|устро[йи]|демонстрац|на примере|наглядно|на опыте|проиллюстрируй|докажи/iu.test(q)
}
export function identify(q,available){
 q=q.toLowerCase().replaceAll('ё','е');
 if(!available.length||!wantsDemo(q))return;
 const [first,second]=available;
 if(second&&/масс|тяжел|легк|вес/.test(q))return second;
 if(/^(?:покажи|запусти|проведи|устрой) (?:мне )?(?:демонстрацию|опыт|эксперимент|как это работает)[.!? ]*$/.test(q))return first;
 if(({
  length:/длин|ритм|качел|период/,
  air:/перо|пера|перыш|ядр|вакуум|без воздуха|пада|паден|упад/,
  throw:/вперед|горизонтальн|упад|пада|паден|бросок/,
  inertia:/инерци|трени|первый закон|без тяги/,
  acceleration:/ускорен|масс|второй закон/,
  interaction:/толк|третий закон|взаимодейств/
 })[first]?.test(q))return first
}
const start={restart:true,playing:false,rate:.5,graph:false,force:false};
export function* demonstrate(key,s){
 if(key==='length'||key==='mass'){
  const mass=key==='mass',a={L:.5,M:1,A:20,world:'earth'},b=mass?{...a,M:4}:{...a,L:2};
  yield {action:{...start,pendulums:[a,b],rate:1},focus:'period',say:mass?
   'У маятника Б груз в четыре раза тяжелее. Длины нитей одинаковые. Кто вернётся первым?':
   'Нить Б в четыре раза длиннее. Считай, сколько раз короткий маятник вернётся на старт за один цикл длинного.'};
  yield {until:s.m[1].T};
  const [A,B]=s.m.map(m=>fmt(m.T));
  yield {focus:'period',say:mass?
   'Оба вернулись за '+A+' с. Тяжёлый груз сильнее притягивается к Земле, но его и труднее разогнать. Масса сокращается в формуле периода.':
   'У короткого период '+A+' с, у длинного '+B+' с. За одно колебание длинного короткий сделал два. Период растёт как квадратный корень из длины.'};
  return
 }
 if(key==='air'){
  yield {action:{...start,chamber:{height:5,density:100,area:80,trace:true,force:true,graph:false}},focus:'dropHeight',
   say:'Отпускаю перо и ядро с пяти метров. Слева воздух, справа вакуум. Следи за пером слева.'};
  yield {land:true};
  const [ball,feather]=s.bodies;
  yield {focus:'dropTime',say:'Слева ядро упало за '+fmt(ball.landed)+' с, а перо за '+fmt(feather.landed)+' с. По сравнению с весом пера сопротивление воздуха велико.'};
  yield {action:{...start,chamber:{density:0}},focus:'dropNote',say:'Откачаем воздух и слева. Массы оставим прежними. Повторим бросок.'};
  yield {land:true};
  yield {focus:'dropTime',say:'Теперь все четыре тела коснулись дна одновременно, за '+fmt(s.bodies[1].landed)+' с. Без сопротивления воздуха ускорение у них одинаковое.'};
  return
 }
 if(key==='throw'||key==='weight'){
  const mass=key==='weight';
  yield {action:{...start,trace:true,fall:{height:10,vx:mass?0:8,down:0,massA:1,massB:mass?5:1,air:false,world:'earth'}},
   say:mass?'У шара А масса один килограмм, у Б пять. Отпускаю оба с одной высоты в вакууме.':
   'Шар А отпускаю, шар Б бросаю вперёд. Воздуха нет. Сравни их высоту в каждый момент.'};
  yield {land:true};
  yield {focus:'period',say:'Оба коснулись земли за '+fmt(s.balls[0].landed)+' с. '+(mass?
   'Без воздуха масса не влияет на ускорение падения. Теперь добавим воздух.':
   'Горизонтальная скорость меняет дальность, но не время падения. А если бросить Б ещё и вниз?')};
  yield {action:{...start,fall:mass?{air:true}:{down:4}},say:mass?'Повторяем с сопротивлением воздуха.':'Добавляю шару Б скорость вниз, четыре метра в секунду.'};
  yield {land:true};
  yield {focus:'period',say:'Время шара А '+fmt(s.balls[0].landed)+' с, шара Б '+fmt(s.balls[1].landed)+' с. '+(mass?
   'При одной и той же скорости сила сопротивления здесь одинакова. Лёгкий шар она тормозит сильнее.':
   'У шара Б уже на старте была скорость вниз. Поэтому он оказался на земле раньше.')};
  return
 }
 const setup={...start,mechanics:{mass:1,massB:2,drag:0,initial:0,thrust:4,compare:true}};
 if(key==='inertia'){
  yield {action:{...setup,mechanics:{...setup.mechanics,compare:false,initial:3,thrust:0}},focus:'forceData',
   say:'Тележка уже движется. Тяги и трения нет. Посмотрим, изменится ли скорость.'};
  yield {until:1.5};
  yield {action:{mechanics:{drag:2}},focus:'forceData',say:'Скорость всё ещё '+s.carts[0].v+' м/с. Так проявляется инерция. Добавлю трение, не прерывая путь.'};
  yield {until:3.1};
  yield {focus:'forceData',say:'Скорость стала равна нулю. Тележку остановило трение. Для изменения скорости нужна ненулевая сумма сил.'};
 }else if(key==='acceleration'){
  yield {action:setup,focus:'forceData',say:'Тяга у обеих тележек одинаковая. Тележка Б вдвое тяжелее. Сравним, как быстро они разгонятся.'};
  yield {until:1};
  const [a,b]=s.carts;
  yield {focus:'forceData',say:'Через секунду скорость А равна '+Math.round(a.v)+' м/с, а Б всего '+Math.round(b.v)+' м/с. При одной и той же силе удвоение массы уменьшило ускорение вдвое.'};
 }else if(key==='interaction'){
  yield {action:{...setup,rate:.25},focus:'forceHint',say:'Тележки отталкиваются. Смотри на стрелки во время толчка. Они равны по длине и направлены в разные стороны.'};
  yield {until:impulseTime/2};
  yield {focus:'forceHint',say:'Стоп-кадр. На каждую тележку действует сила в '+Math.abs(forces(s,0).net)+' Н. Силы приложены к разным тележкам, поэтому они не уравновешивают друг друга.'};
  yield {until:impulseTime+.25};
  yield {focus:'forceData',say:'После толчка у А скорость по модулю '+fmt(Math.abs(s.carts[0].v),1)+' м/с, у Б '+fmt(s.carts[1].v,1)+' м/с. Более лёгкая тележка разогналась сильнее.'}
 }
}
