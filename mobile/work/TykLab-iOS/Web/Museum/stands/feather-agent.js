import {validateChamber} from './feather-model.js';
import {explanationOnly} from '../assistant.js';
export const featherAgent={
 editor:true,
 rules:`Опыт «Перо и ядро». Две камеры на Земле, в обеих g = 9,81 м/с². Слева воздух регулируется, справа всегда вакуум. В обеих с одинаковой высоты одновременно отпускаются ядро 5 кг и перо 2 г. Без сопротивления при старте из покоя оба падают одинаково. Воздух оказывает сопротивление ρCdSv²/2. У пера отношение площади к массе намного больше. Невесомость и отсутствие воздуха — разные вещи. Учитывай изменение условий в полёте: откачка не обнулит уже набранные скорости. Не выдумывай измерения. В measurements массивы left и vacuum с порядком ядро, перо. d — путь вниз в м, v — скорость вниз в м/с до касания, landed — время до касания или null. forecast — расчёт с нуля.
Управляй через action.chamber. height целое 1–15 м, density целое 0–100 процентов (0 откачать воздух слева, 100 вернуть, справа всегда вакуум), area целое 10–120 см² — площадь пера, force, trace и graph логические. freeze:true показывает стоп-кадр в момент касания в правой камере. playing, restart, reset, theory и rate (0.25, 0.5, 1, 2) на верхнем уровне action. Для стоп-кадра {"chamber":{"freeze":true},"playing":false}. Для сравнения в воздухе и вакууме с начала {"chamber":{"density":100},"restart":true,"playing":true}. Меняй настройки без перезапуска, если не просят начать новый опыт. Не подменяй откачку воздуха изменением гравитации.`,
 parse(input){
  const out={},patch='chamber' in input?validateChamber(input.chamber):{};
  for(const key of ['graph','force','trace'])if(typeof input[key]==='boolean')patch[key]=input[key];
  if(Object.keys(patch).length)out.chamber=patch;
  for(const key of ['restart','reset','playing','theory'])if(typeof input[key]==='boolean')out[key]=input[key];
  if(patch.freeze)out.playing=false;
  if([.25,.5,1,2].includes(input.rate))out.rate=input.rate;
  return out
 },reply:text=>text
};
export function localFeather(q,s){
 const str=q.toLowerCase().replaceAll('ё','е'),patch={},action={};
 const why='В обеих камерах действует земное притяжение. В вакууме ускорение одинаково для ядра и пера. В воздухе сопротивление сильнее замедляет перо, потому что у него большая площадь при очень малой массе.';
 if(explanationOnly(q)||/^(почему|объясни|зачем|кто|что будет)/.test(str))return {text:why,action};
 const height=str.match(/(\d+)\s*(?:метр|м(?![а-я]))/u),area=str.match(/(\d+)\s*см/),density=str.match(/(\d+)\s*%/);
 if(height)patch.height=+height[1];if(area)patch.area=+area[1];
 if(density)patch.density=+density[1];
 else if(/сравни|верни воздух|впусти|наполни|в воздухе|с воздухом|включи воздух/.test(str))patch.density=100;
 else if(/откач|убери воздух|без воздуха|вакуум/.test(str))patch.density=0;
 if(/стоп.?кадр|момент касания|замри/.test(str)){patch.freeze=true;action.playing=false}
 if(/сначала|заново|повтор/.test(str))action.restart=true;
 if(/пуск|запусти|отпусти|брось|урони|повтор|продолж|покажи опыт|покажи перо/.test(str)&&!patch.freeze)action.playing=true;
 if(/пауза|паузу|останови/.test(str))action.playing=false;
 if(/медлен|замедл/.test(str))action.rate=.25;
 if(/формул|расчет/.test(str))action.theory=true;
 for(const [key,re] of [['graph',/график/],['force',/силы|стрелки/],['trace',/след/]])if(re.test(str))patch[key]=!/убери|скрой|выключи/.test(str);
 if(Object.keys(patch).length){
  try{action.chamber=validateChamber(patch)}catch{return {text:'Высота от 1 до 15 м, плотность от 0 до 100%, площадь пера от 10 до 120 см².',action:{}}}
 }
 const text=patch.freeze?'Сравни высоту перьев в момент касания дна в вакууме.':patch.density===0&&s.t&&!s.finished?'Воздух откачан. Теперь ускорения одинаковы, но разница уже набранных скоростей осталась.':why;
 return {text,action}
}
