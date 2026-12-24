import {validateOptics,colors,objectAt,presets} from './optics-model.js';
import {explanationOnly} from '../assistant.js';
export const opticsAgent={
 context(state){
  const k=state?.preset;
  return typeof k==='string'&&Object.hasOwn(presets,k)?'Открыт опыт «'+presets[k]+'». Учитывай реальные приборы в scene. Не заменяй текущий опыт другим без просьбы.':''
 },
 rules:`Ты в лазерной лаборатории. Управляй столом через action.optics. Не применяй команды других стендов, времени нет. Не упоминай паузу и скорость времени. action.theory=true открывает расчёт. theory находится рядом с optics, не внутри. Все поля необязательны. Для вопроса об объяснении ничего не меняй. Для команд меняй только запрошенное.
Пример {"text":"Поворачиваю зеркало","confidence":0.99,"action":{"optics":{"edits":[{"id":1,"rotate":15}],"normals":true}}}.
Готовые опыты задаются preset внутри optics и заменяют стол. spectrum — радужный спектр из белого света и призмы, focus — 5 голубых параллельных лучей и собирающая линза №1 с f=24 см, diverge — рассеивающая, mirrors — отражение от двух зеркал №1 и №2 под 45°, empty — пусто, источник (10,32) светит вправо. Для демонстрации явлений предпочитай готовые опыты. Пример {"optics":{"preset":"focus","edits":[{"id":1,"f":15}],"color":"green","count":3}}.
Стол 100×64 см, x вправо, y вниз от левого верхнего угла. scene.source это лазер id=0, items — приборы, selected — id выбранного. edits — упорядоченный список до 16 изменений. Добавить на луч автоматически {"add":"mirror","angle":45}, {"add":"lens","f":-20}, {"add":"prism","n":1.55}. Указывай x,y если попросили или строишь схему. До 10 приборов, нельзя накладывать друг на друга или выходить за края, держи центры в 15 см от краёв. Менять существующий, включая лазер, через id: {"id":0,"x":12,"y":32,"angle":0}. Удаление {"id":1,"remove":true}. angle абсолютный, rotate относительный в градусах, плюс по часовой. При 0 источник вправо, зеркало и линза вертикальны, вершина призмы вверх. f от 8 до 60 или от -60 до -8 см. n 1.30–1.80 при 550 нм. Первый свободный id присваивается автоматически. select выбирает id. color white/red/orange/yellow/green/cyan/blue/violet, count 1/3/5/7, normals и grid логические. Отмена действия {"optics":{"undo":true}}. Не передавай ключи вне схемы. Для белого света используется 7 длин волн, один лазер монохроматический. Углы от нормали, в градусах. readings — измерения до изменения. Числа после команды выводит сам стенд. Не выдумывай результат.`,
 parse(input){
  if(!('optics' in input))return {};
  const data=input.optics;
  // Some providers group the formula toggle with the scene fields.
  // Lift only that known boolean. Validate every remaining optical field.
  if(typeof data?.theory==='boolean'){
   const {theory,...scene}=data;
   return {optics:validateOptics(scene),theory}
  }
  return {optics:validateOptics(data)}
 },reply:text=>text,editor:true
};
export function localOptics(q,s){
 const str=q.toLowerCase().replaceAll('ё','е').replace(/(\d),(\d)/g,'$1.$2');
 const explain=()=>({text:/призм|спектр|бел/.test(str)?'У разных цветов немного разный показатель преломления. В нашем стекле фиолетовый свет обычно отклоняется сильнее красного. У одноцветного лазера радуги нет.':/зеркал|отраж/.test(str)?'Угол отражения равен углу падения. Оба измеряются от нормали — перпендикуляра к зеркалу.':'Собирающая линза сводит параллельные оси лучи в фокус. Рассеивающая разводит их так, будто они выходят из мнимого фокуса.',action:{}});
 if(explanationOnly(q)||/^(почему|объясни|зачем)/.test(str))return explain();
 const op={},action={optics:op},scene=s.scene;
 let text='Готово. Следи за лучами на столе.';
 if(/отмени|откат/.test(str))return {text:'Возвращаю предыдущую схему.',action:{optics:{undo:true}}};
 if(/формул|расчет/.test(str))action.theory=!/скрой|закрой/.test(str);
 const key=/очист|пустой/.test(str)?'empty':/спектр|радуг|дисперс|сбро/.test(str)?'spectrum':/два зеркал|двумя зеркал|двойное отраж/.test(str)?'mirrors':/покажи рассе/.test(str)?'diverge':/покажи фокус|собери пучок/.test(str)?'focus':null;
 if(key)op.preset=key;
 if(/нормал|углы/.test(str))op.normals=!/скро|убер|выкл/.test(str);
 if(/сетк/.test(str))op.grid=!/скро|убер|выкл/.test(str);
 for(const [color,name] of Object.entries(colors))if(str.includes(name.toLowerCase().replaceAll('ё','е').slice(0,-2)))op.color=color;
 const count=str.match(/(1|3|5|7|один|три|пять|семь)\s*луч/);
 if(count)op.count=Number(count[1])||({один:1,три:3,пять:5,семь:7})[count[1]];
 const type=/зеркал/.test(str)?'mirror':/линз/.test(str)?'lens':/призм/.test(str)?'prism':/лазер|источник/.test(str)?'laser':null;
 const number=str.match(/(?:№|номер|зеркало|линзу|призму)\s*(\d+)/);
 const selected=objectAt(scene,scene.selected);
 const id=number?Number(number[1]):type==='laser'?0:!type||type===selected.type?scene.selected:scene.items.find(p=>p.type===type)?.id;
 const edit={id};
 if(/добав|поставь нов|установи нов|поставь (?:зеркало|линзу|призму)/.test(str)&&type&&type!=='laser'){
  delete edit.id;edit.add=type;
  if(type==='lens'&&/рассеива/.test(str))edit.f=-22
 }else if(/удал|убери (?:зеркал|призм|линз)/.test(str))edit.remove=true;
 const rot=str.match(/(-?\d+(?:\.\d+)?)\s*(?:°|градус)/);
 if(rot)edit[/повер|поверн|крути/.test(str)?'rotate':'angle']=Number(rot[1])*(/против|влево/.test(str)?-1:1);
 const focal=str.match(/фокус[^\d-]*(-?\d+)/);
 if(focal)edit.f=Number(focal[1]);
 const xy=q.toLowerCase().match(/(?:в точку|на позицию|координаты)\s*\(?\s*(\d+)[,; ]+\s*(\d+)/);
 if(xy){edit.x=+xy[1];edit.y=+xy[2]}
 if(edit.add||Object.keys(edit).length>1)op.edits=[edit];
 if(!Object.keys(op).length&&!('theory' in action))return /как|что|фокус|зеркал|призм|линз/.test(str)?explain():{text:'Попробуй «Покажи спектр», «Добавь зеркало», «Поверни на 15 градусов» или «Включи нормали».',action:{}};
 if(key)text=key==='focus'?'Параллельные лучи встречаются в фокусе F. Меняй фокусное расстояние и следи за точкой пересечения.':key==='spectrum'?explainSpectrum():key==='mirrors'?'Два параллельных зеркала возвращают лучу исходное направление.':'Схема готова.';
 return {text,action}
}
function explainSpectrum(){return 'Свет проходит через две грани призмы. Из-за дисперсии цвета расходятся после выхода из стекла.'}
