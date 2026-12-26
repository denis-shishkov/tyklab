import {tourAgent} from './tour-agent.js';
import {featherAgent} from './feather-agent.js';
import {forceAgent} from './force-agent.js';
import {imageAgent} from './image-agent.js';
import {opticsAgent} from './optics-agent.js';
import {clean,motion} from '../physics.js';
import {validateFall} from './fall-model.js';
const displayRules='На графике А — оранжевая сплошная линия, Б — голубой пунктир. Зелёной линии нет. Горизонтальная ось — время, вертикальная — угол. Не описывай положение линий на глаз. Стрелки сил показывают соотношение внутри каждого маятника, их длины у разных маятников сравнивать нельзя. weight означает величину силы тяжести mg. На период влияют длина, ускорение свободного падения и амплитуда. Числа из values относятся к состоянию ДО твоего действия. Когда меняешь установку, объясни результат словами. Если нужен период маятника, вместо числа и единицы напиши PERIOD_A для А или PERIOD_B для Б. Стенд подставит результат расчёта.';

export function checkedReply(text,action,state){
 const settings=action.pendulums||state?.pendulums;
 if(!Array.isArray(settings)||!settings.length)return text;
 const periods=settings.slice(0,2).map(p=>p?.A?motion(clean(p)).T.toFixed(2):null);
 // New settings invalidate the old measured values. The client also appends exact readings.
 if(action.pendulums){
  const seconds=/\d+(?:[.,]\d+)?\s*(?:секунд(?:а|ы|у|е|ой)?|сек|с|s)(?![\p{L}\d/])/iu;
  const sentences=text.split(/(?<=[.!?…])\s+/u);
  text=sentences.filter(sentence=>!seconds.test(sentence)).join(' ');
  if(!text.trim())text='Сравни показания стенда после изменения условий.';
 }
 return text.replace(/PERIOD_([ABАБ])/g,(_,id)=>{
  const period=periods['AА'.includes(id)?0:1];
  return period?period.replace('.',',')+' с':'нет колебаний';
 });
}

function pendulumAction(input){
 const a={};
 if(['angles','velocity','kinetic','potential','total'].includes(input.curve))a.curve=input.curve;
 if('pendulums' in input){
  if(!Array.isArray(input.pendulums)||![1,2].includes(input.pendulums.length))throw Error('invalid action');
  a.pendulums=input.pendulums.map(p=>{
   if(!p||typeof p.world!=='string')throw Error('invalid world');
   const params=clean(p);
   if(!Object.keys(params).every(k=>params[k]===p[k]))throw Error('invalid parameters');
   return params
  })
 }
 return a;
}

const fallRules=`Стенд «Кто упадёт первым?». Оранжевый А отпускают, голубой Б бросают вперёд и при желании вниз. Для изменения параметров используй action.fall, передавай только изменяемые поля. Полный пример {"action":{"fall":{"height":10,"vx":8,"down":0,"massA":1,"massB":1,"world":"earth","air":false},"trace":true,"graph":true,"playing":true}}. height — высота обоих в м (1–30 целое), vx — скорость Б вправо (−20…20, минус влево), down — скорость Б вниз (−20…20, минус вверх), обе м/с шаг 0.5. massA и massB — кг, 0.1–10 шаг 0.1. world — earth, moon, mars, saturn, jupiter, g = 9.81, 1.62, 3.71, 10.44, 24.79. air включает условную среду на любой планете. Вакуум air:false. Линейное сопротивление F = −0.35v, ускорение вниз g − 0.35vy/m. При равной массе и down=0 касание одновременное и с воздухом. В вакууме масса не влияет. Равной высоты недостаточно для одновременного падения! При down>0 в вакууме у Б есть фора по скорости вниз, поэтому при новом запуске Б приземлится раньше А. Если условия менялись в полёте, итог определяет симулятор с учётом уже набранной скорости. Не называй победителя при изменении условий, объясни физическую причину. trace — следы, график высоты А сплошной, Б пунктир. Время в секундах. balls — два шара, x вправо от своей точки старта, d вниз от старта, vx и vy текущие скорости. landed — время удара или null, скорости при касании указаны до удара. В полёте смена высоты двигает землю, vx меняет горизонтальную скорость Б, изменение down корректирует скорость вниз на разницу. finished означает, что опыт закончен. При finished настройки действуют на следующий пуск, playing:true запускает его. pending означает, что на экране ещё предыдущий результат. forecast — расчёт времени А и Б для нового запуска без вмешательства, не путай с измерениями. Не выдавай старые значения за новые. Сделай указанные действия сразу, комбинируй их. При просьбе показать опыт запусти его. Не переключай стенд.`;

export const agents=new Map([
 ['tour',tourAgent],
 ['newton',forceAgent('newton')],['hooke',forceAgent('hooke')],
 ['optics',opticsAgent],
 ['imaging',imageAgent],
 ['pendulum',{rules:`Возможны только {"pendulums":[{"M":1,"L":1,"A":30,"world":"earth"}],"rate":1,"graph":true,"force":true,"playing":true,"theory":true}. Никакого кода и ссылок.
Меняй параметры по просьбе. Если можно ответить на вопрос с помощью наглядного сравнения, покажи два маятника, сохрани прочие условия. Если вопрос «почему» о текущем опыте, объясни без смены настроек. При изменении установки передай полные условия для одного или двух маятников. Для паузы и включения графика не передавай pendulums. Список заменяет всю установку, сохраняет время и фазу. selected = индекс выбранного маятника с нуля. Для графика передавай graph:true и curve (angles, velocity, kinetic, potential, total). М — масса в кг от 0.1 до 10 с шагом 0.1 (ключ M латиницей), L — длина в м от 0.25 до 2.5 с шагом 0.05, A — угол в градусах от -65 до 65 целый, world = earth, moon, mars, saturn, jupiter. g = 9.81, 1.62, 3.71. rate = 0.25, 0.5, 1 или 2, меняет только скорость просмотра. graph — график угла, force — стрелки сил, theory — открыть формулу. В values угол angle в радианах, speed в рад/с, tension и weight в Н, period в секундах. Идеальный нелинейный маятник без трения. При угле старта 0 нет колебаний. Не выдумывай числа новых измерений, их добавит симулятор. Не обещай действия вне этих настроек.`+'\n'+displayRules,parse:pendulumAction,reply:checkedReply}],
 ['feather',featherAgent],
 ['free-fall',{rules:fallRules,parse(input){
   const a={};
   if('fall' in input)a.fall=validateFall(input.fall);
   if(typeof input.trace==='boolean')a.trace=input.trace;
   return a
 },reply:text=>text}]
]);
export function parseAction(agent,input){
 if(!input||typeof input!=='object')return {};
 const a=agent.parse(input);
 if(agent.editor){
  if(typeof input.theory==='boolean')a.theory=input.theory;
  if(agent===opticsAgent&&!a.optics&&(input.reset===true||input.restart===true))a.optics={preset:'spectrum'};
  return a
 }
 for(const key of ['graph','force','playing','theory','restart','reset'])if(typeof input[key]==='boolean')a[key]=input[key];
 if([.25,.5,1,2].includes(input.rate))a.rate=input.rate;
 return a;
}
