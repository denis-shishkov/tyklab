import {validateForce} from './force-model.js';
import {explanationOnly} from '../assistant.js';
const rules={
 newton:'Тележки. action.mechanics.mode: inertia — первый закон, acceleration — второй, interaction — третий. mass и massB от 0.5 до 6 кг. thrust — тяга 0–12 Н, drag — трение 0–6 Н, initial — начальная скорость 0–6 м/с, compare — сравнение двух масс при равной тяге. Трение не разворачивает тележку назад. В третьем законе тяга задаёт модуль взаимных сил двух тележек в течение первых 0,6 с, затем движение по инерции без трения. Силы приложены к разным телам. Для смены initial нужен restart:true, если опыт уже начат. Для показа отталкивания запусти заново.',
 hooke:'Вертикальная пружина. action.mechanics: load — масса груза 0–2 кг, stiffness — жёсткость 20–100 Н/м, world — earth, moon, mars, saturn, jupiter, damping — затухание, settle:true — установить равновесие, stretch:true — оттянуть ещё на 10 см и отпустить, mark:true — установить равновесие и отметить точку графика. Положительное направление вниз. Fупр = −kx. Равенство модулей kx и mg только в равновесии или при прохождении этой точки. На графике модули. Не подменяй текущую деформацию равновесной.'
};
export function forceAgent(kind){
 return {editor:true,rules:rules[kind]+' Настройки внутри action.mechanics. На верхнем уровне action доступны playing, restart, theory, reset (логические), rate (0.25, 0.5, 1, 2). При просьбе показать опыт запусти его. Не переключай стенд. Объясняй сначала словами, затем с единицами. Измерения до действия, новые числа добавит стенд.',
 parse(input){
  const out={};
  if('mechanics' in input)out.mechanics=validateForce(input.mechanics,kind);
  for(const k of ['restart','reset','playing','theory'])if(typeof input[k]==='boolean')out[k]=input[k];
  if([.25,.5,1,2].includes(input.rate))out.rate=input.rate;
  return out
 },reply:text=>text}
}
export const lessons={
 inertia:['Толкни тележку. Если убрать тягу и трение, остановится ли она сама?','Почему тележка не останавливается?',['Убери трение и запусти','Добавь трение','Покажи второй закон']],
 acceleration:['Две тележки тянет одна и та же сила. Какая быстрее наберёт скорость?','Как связаны сила и ускорение?',['Удвой силу','Сравни две массы','Покажи третий закон']],
 interaction:['Тележки отталкиваются. Сравни стрелки во время толчка. Почему скорости разные?','Почему силы не уравновешиваются?',['Покажи толчок медленно','Сделай массы равными','Покажи первый закон']],
 spring:['Оттяни груз вниз и отпусти. В каком месте сила упругости равна по модулю силе тяжести?','Что произойдёт при удвоении массы?',['Удвой массу','Покажи колебания','Перенеси на Луну']]
};
const why={
 inertia:'В инерциальной системе отсчёта при нулевой сумме сил скорость сохраняется. Трение направлено против движения и замедляет тележку.',
 acceleration:'Ускорение равно сумме сил, делённой на массу. При той же силе вдвое более тяжёлая тележка набирает скорость вдвое медленнее.',
 interaction:'Силы равны по модулю и противоположны, но приложены к разным тележкам. Более лёгкая тележка получает большее ускорение.',
 spring:'Пружина тянет против смещения от естественной длины. В равновесии kx = mg. Для той же пружины удвоение массы удваивает равновесное удлинение.'
};
export function localForce(q,s){
 const p=s.p,t=q.toLowerCase().replaceAll('ё','е').replace(/(\d),(\d)/g,'$1.$2');
 const op={},action={mechanics:op};
 if(explanationOnly(q)||/^(почему|объясни|как |что |зачем)/.test(t))return {text:why[p.mode],action:{}};
 if(/формул|расчет/.test(t))action.theory=true;
 if(/пауз|останови/.test(t))action.playing=false;
 if(/пуск|запусти|продолж/.test(t))action.playing=true;
 if(/сначала|заново/.test(t))action.restart=true;
 if(/медлен/.test(t))action.rate=.25;
 const kg=t.match(/(\d+(?:\.\d+)?)\s*кг/),force=t.match(/(\d+(?:\.\d+)?)\s*н/);
 if(p.mode==='spring'){
  if(kg)op.load=+kg[1];
  if(force)op.stiffness=+force[1];
  if(/удвой масс/.test(t))op.load=p.load*2;
  if(/удвой жестк/.test(t))op.stiffness=p.stiffness*2;
  if(/колеб|оттяни/.test(t))op.stretch=true;
  if(/лун/.test(t))op.world='moon';
  if(/земл/.test(t))op.world='earth';
  if(/сатурн/.test(t))op.world='saturn';
  if(/юпитер/.test(t))op.world='jupiter';
  if(/марс/.test(t))op.world='mars';
  if(/отмет/.test(t))op.mark=true;
  if(/равновес/.test(t))op.settle=true
 }else{
  if(kg)op.mass=+kg[1];
  if(force)op.thrust=+force[1];
  if(/перв|инерц/.test(t))op.mode='inertia';
  if(/втор/.test(t))op.mode='acceleration';
  if(/трет|толчок/.test(t))op.mode='interaction';
  if(/трени/.test(t))op.drag=/убер|без/.test(t)?0:1;
  if(/удвой сил/.test(t))op.thrust=p.thrust*2;
  if(/сравни/.test(t))Object.assign(op,{compare:true,mass:1,massB:2});
  if(/равными/.test(t))op.massB=p.mass;
  if(op.mode||op.compare||op.massB||op.drag===0){action.restart=true;action.playing=true}
 }
 return {action,text:why[op.mode||p.mode]}
}
