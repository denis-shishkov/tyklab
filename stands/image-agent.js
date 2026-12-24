import {validateImage,base,calculate,modes,folded,porroSteps} from './image-model.js';
import {explanationOnly} from '../assistant.js';
const topics={
 eye:'Объясняй положение фокуса относительно сетчатки. Кольцо отмечает фокус, оранжевая дуга — сетчатку. При включённых лучах и ненулевой коррекции розовый пунктир и точка показывают путь и фокус без очков. Если magnify=true, отклонения на рисунке условно увеличены, численные значения точные. Для натурального масштаба задай magnify:false. Для смены дефекта без очков задай также near:0, accommodation:0, glasses:false, power:0, если пользователь не уточнил иначе.',
 projector:'Привязывай объяснение к слайду, его ориентации и положению экрана.',
 bench:'Учитывай, какие линзы установлены. Различай расчётный образ и то, что видно на экране.',
 mirror:'Обрати внимание на форму зеркала и разницу между отражёнными лучами и их продолжениями.',
 binoculars:'Учитывай текущий вид в view и этап porro. Это один канал бинокля с парой призм Порро. У Кеплера объектив переворачивает поле на 180°. Призма 1 меняет верх и низ (отражения 1, 2), призма 2 стоит под прямым углом к первой, меняет лево и право (отражения 3, 4). Они складывают путь света и выпрямляют изображение, увеличение дают линзы. Миниатюры показывают ориентацию поля, а не физические экраны.'
};
function context(state){
 const mode=state?.settings?.mode;
 if(typeof mode!=='string'||!Object.hasOwn(topics,mode))return '';
 return 'Сейчас открыт экран «'+modes[mode]+'». '+topics[mode]+' Относи короткие команды к этому экрану. Сохраняй режим, пока тебя не попросят перейти к другому опыту. Текущие параметры важнее истории переписки.'
}
export function imageGuide({p}){
 const m=calculate(p);
 let hello,prompt,options;
 if(p.mode==='eye'){
  const defect=p.defect<0?'Близорукость':p.defect>0?'Дальнозоркость':'Нормальная рефракция';
  const position=m.sharp?'точно на сетчатке':m.delta<0?'перед сетчаткой':'за сетчаткой';
  const compare=p.glasses&&p.rays&&Math.abs(p.power)>.001;
  hello=defect+(p.glasses?', очки надеты. ':', очки сняты. ')+'Фокус '+position+'. '+
   (compare?'Розовая точка показывает, где был бы фокус без очков.':m.sharp?'Попробуй изменить расстояние до предмета и следи за кольцом.':'Хочешь, покажу, как вернуть фокус на оранжевую линию сетчатки?');
  prompt='Как очки меняют ход лучей?';
  options=[p.glasses&&m.sharp?'Сними очки':m.sharp?'Покажи близорукость без очков':'Настрой очки точно',
   compare?'Что значит розовая точка?':'Почему здесь такой фокус?',
   p.defect<0?'Покажи дальнозоркость без очков':'Покажи близорукость без очков',
   p.near?'Покажи взгляд вдаль':'Покажи чтение с 25 см']
 }else if(p.mode==='binoculars'){
  const inside=folded(p);
  hello=inside?[
   'Посмотри на оранжевый уголок на трёх миниатюрах. Почему понадобились две призмы, чтобы вернуть его на место?',
   'Объектив перевернул поле на 180°. Видишь оранжевый уголок справа внизу? Проследим, куда он попадёт дальше.',
   'Первая призма вернула верх и низ на место. Уголок справа вверху. Как вернуть его влево?',
   'После второй призмы уголок снова слева вверху. Убери призмы и проверь, изменится ли увеличение.'
  ][p.porro]:!p.ocular||!p.objective?'На столе неполная труба. Соберём бинокль и проследим путь света?':
   p.fe<0?'У трубы Галилея рассеивающий окуляр. Убери призмы, если они включены, и проверь, куда смотрит верх изображения.':
   !m.sharp?'Подвинь окуляр, пока лучи после него не станут параллельны.':
   p.prisms?'Здесь путь через призмы развёрнут в прямую. Совпадающие фокусы линз дают резкую картинку. Хочешь заглянуть внутрь?':'Без призм труба Кеплера переворачивает изображение. Вернём его в исходное положение?';
  prompt=inside?(p.porro===2?'Зачем вторая призма?':'Как призмы поворачивают картинку?'):'Как работает окуляр?';
  options=inside?['Запусти путь луча',p.porro===2?'Покажи вторую призму':'Покажи первую призму','Убери призмы','Зачем нужны призмы?']:
   ['Покажи бинокль изнутри','Собери бинокль 5×','Наведи на парусник','Как работает окуляр?']
 }else if(p.mode==='mirror'){
  hello=p.flat?'Перед тобой плоское зеркало. Где встретятся продолжения отражённых лучей?':p.f<0?'Выпуклое зеркало даёт уменьшенный прямой образ. Посмотрим, где он находится?':'Здесь вогнутое зеркало. Приблизь предмет к фокусу и проследи, куда движется изображение.';
  prompt='Где находится образ в зеркале?';
  options=['Покажи плоское зеркало','Покажи выпуклое зеркало','Покажи вогнутое зеркало','Что такое мнимый образ?']
 }else if(p.mode==='bench'){
  hello=!p.first&&!p.second?'На столе пока нет линз. Соберём лупу?':p.second?'Проследи, как вторая линза меняет ход лучей. Можем убрать её для сравнения.':'Подвинь предмет ближе к линзе. Покажу, как из собирающей линзы сделать лупу.';
  prompt='Что изменит вторая линза?';
  options=['Покажи лупу',p.second?'Убери вторую линзу':'Добавь вторую линзу','Поставь предмет в 2F','Покажи рассеивающую линзу']
 }else{
  hello='Собираем проектор. '+(p.virtual?'Переключись с расчётного образа на экран и проверь резкость.':!m.sharp?'Подвинь экран до места, где лучи сходятся в точку.':'Слайд в фокусе. Переверни его и проверь, как изменится картинка на экране.');
  prompt='Как увеличить проекцию?';
  options=['Переверни слайд','Наведи резкость','Поставь слайд в 2F','Покажи формулы']
 }
 const quick=[...new Set(options)];
 return {key:p.mode,hello,prompt,quick:[quick,quick]}
}
// The first thumbnail is the objective. Resolve an explicitly named prism
// independently of the model's numbering of the three thumbnails.
function namedPart(question,mode,action){
 const op=action?.image;
 if((op?.mode||mode)!=='binoculars'||!op||op.undo||op.swap||op.save||op.reset||explanationOnly(question))return action;
 const q=question.trim().toLowerCase().replaceAll('ё','е');
 if(!/^(?:покажи|выдели|подсвети|включи|перейди|(?:а )?теперь)/.test(q)||/убери|сними|не меняй|отключи|без призм/.test(q))return action;
 const first=/(?:перв(?:ую|ой|ая)|1-?ю)\s+призм|призм[ауые]?\s*№?\s*1/.test(q);
 const second=/(?:втор(?:ую|ой|ая)|2-?ю)\s+призм|призм[ауые]?\s*№?\s*2/.test(q);
 if(first&&second)return action;
 const follow=q.match(/^(?:а )?теперь (первую|вторую)[.!?]?$/);
 const part=first?2:second?3:follow?(follow[1]==='первую'?2:3):/^покажи объектив[.!?]?$/.test(q)?1:0;
 if(!part)return action;
 return {...action,image:{...op,porro:part,traceRay:false,rays:true,inside:true,prisms:true}}
}
export const imageAgent={
 resolve:(q,state,action)=>namedPart(q,state?.settings?.mode,action),
 context,
 editor:true,
 rules:`Стенд «Как рождается изображение». Время, пауза и скорость отсутствуют. Отвечай про физику, без медицинских рекомендаций и подбора реальных очков. Это учебная модель. Используй action.image — плоский объект с изменениями, остальные поля сохранятся. Для формул action.theory=true. При объяснении без просьбы показать оставь всё как есть. В settings текущие условия, measurements до изменений. Точные значения после действия добавит сам стенд. Не выводи названия полей JSON в тексте. Ты не видишь пользовательский слайд. При customSlide:true не делай выводов о его содержимом. В бинокле регулируется расстояние между линзами для далёкого объекта, а не зрение человека.
mode: projector — проектор, bench — конструктор линз, mirror — зеркала, binoculars — бинокль, eye — глаз и очки. Смена режима начинает его со стандартной схемы. Общее: object coast (маяк), chart (таблица), rocket (ракета), arrow. rays, scale, principal (главные лучи), flip, reset, undo, save, swap, focus — логические. undo, save, swap только по отдельности. focus автоматически настраивает экран, бинокль или очки по учебной модели.
projector, bench, mirror: u расстояние от предмета до первого прибора 4–90 см, f фокус от 4 до 40 см по модулю, отрицательный у рассеивающей линзы и выпуклого зеркала. screen расстояние от последнего прибора до экрана 2–160 см, diameter диаметр 0.5–10 см. virtual=true показывает расчётный образ, false экран. Тонкие линзы: first,second включают линзы, f2 фокус второй, gap расстояние между ними 3–60 см. В bench индекс стекла index от 1.3 до 1.8 при неизменной кривизне. Зеркало flat=true плоское, для вогнутого f положительный. Примеры {"image":{"mode":"projector","f":12,"u":18,"flip":true,"focus":true}}, {"image":{"mode":"bench","f":20,"u":10,"virtual":true}}.
binoculars: fo фокус объектива 10–32 см, fe фокус окуляра от 2 до 10 см по модулю, length 2–50 см между линзами. objective, ocular, prisms включают части. aperture диаметр 1–6 см. aimX, aimY — наведение в процентах ширины и высоты от левого верхнего угла, флаг маяка в точке (48,5), парусник в (84,69). Для 5-кратного {"image":{"mode":"binoculars","fo":20,"fe":4,"focus":true,"prisms":true}}. Внутренний вид с призмами Порро и положительным окуляром: inside:true. Имена деталей задавай полем part: "objective" — объектив, "prism1" — первая призма, "prism2" — вторая, "overview" — обзор. Например, на «Покажи первую призму» ответь действием {"image":{"part":"prism1"}}. Для запуска анимации пути луча передай {"image":{"mode":"binoculars","traceRay":true}}. Развёрнутая схема линз для расчёта фокуса inside:false. Убрать призмы prisms:false.
eye: defect в дптр от -6 до 6, минус близорукость, плюс дальнозоркость, 0 норма. glasses включают очки, power их сила от -10 до 12 дптр, near величина 1/расстояние в метрах 0–5 (0 даль, 4 чтение 25 см), accommodation 0–6 дптр, pupil 2–8 мм. Оптическая сила очков в 12 мм от глаза НЕ равна рефракции. По просьбе исправить или подобрать обязательно передай focus:true без power, даже если ты можешь оценить силу приблизительно. Не назначай силу в тексте. Для сравнения без очков и с очками одновременно {"image":{"mode":"eye","defect":-3,"focus":true}}. Не подставляй power вместо defect. При просмотре без очков передай glasses:false и не передавай focus:true. Команда меняет видимый стенд, нельзя обещать другие возможности.`,
 parse(input){
  if(!('image' in input))return input.reset||input.restart?{image:{reset:true}}:{};
  let data=input.image;
  if(data&&Object.hasOwn(data,'part')){
   const {part,...fields}=data,porro=['overview','objective','prism1','prism2'].indexOf(part);
   if(porro<0)throw Error('unknown part');
   data={...fields,inside:true,porro,rays:true}
  }
  if(typeof data?.theory==='boolean'){
   const {theory,...op}=data;return {image:validateImage(op),theory}
  }
  return {image:validateImage(data)}
 },reply:text=>text
};
export function localImage(q,s){
 const str=q.toLowerCase().replaceAll('ё','е').replace(/(\d),(\d)/g,'$1.$2');
 const has=r=>r.test(str),image={},action={image};
 if(has(/глаз|очки|очков|зрен|близорук|дальнозорк/))image.mode='eye';
 else if(has(/бинок|окуляр/))image.mode='binoculars';
 else if(has(/зеркал/))image.mode='mirror';
 else if(has(/проектор|слайд/))image.mode='projector';
 else if(has(/луп|две линз|конструктор/))image.mode='bench';
 const mode=image.mode||s.p.mode;
 const p=mode===s.p.mode?s.p:base(mode);
 let why=mode==='eye'?'При близорукости фокус далёкого объекта перед сетчаткой. Рассеивающая линза уменьшает сходимость лучей. При дальнозоркости фокус расслабленного глаза за сетчаткой, и собирающая линза помогает сдвинуть его вперёд.':
 mode==='binoculars'?'Объектив строит перевёрнутое промежуточное изображение. Окуляр увеличивает угол зрения, а пара призм поворачивает изображение на 180°.':
 mode==='mirror'?'В вогнутом зеркале отражённые лучи могут пересечься перед зеркалом. В плоском и выпуклом пересекаются только их продолжения за зеркалом.':
 'Если лучи от одной точки сходятся на экране, эта точка резкая. Перед местом пересечения или за ним виден круг рассеяния. Мнимый образ на экране получить нельзя.';
 if(mode==='binoculars'&&has(/призм|путь луч/))why='Призмы Порро дважды отражают свет каждая. Первая меняет верх и низ, вторая — лево и право. Вместе они выпрямляют изображение и складывают длинный путь света в короткий корпус. Увеличение задают линзы.';
 if(mode==='eye'&&has(/почему здесь такой фокус/)){
  const m=calculate(p);
  return {text:m.sharp?'Лучи от одной точки сходятся точно на сетчатке. Попробуй передвинуть ползунок очков и посмотри, как кольцо сдвинется.':m.delta<0?'Лучи сходятся слишком рано. К сетчатке они уже расходятся, и вместо точки получается пятно. Рассеивающая линза отодвинет фокус.':'На сетчатке лучи ещё не успели сойтись. Кольцо за глазом показывает, где пересеклись бы их продолжения. Увеличь собирающую силу, чтобы приблизить фокус.',action:{}}
 }
 if(mode==='eye'&&has(/розов/))return {text:'Розовая точка отмечает фокус без очков. Кольцо показывает текущий фокус. Когда оно попадает на оранжевую линию сетчатки, изображение становится резким.',action:{}};
 if(explanationOnly(q)||has(/^(почему|объясни|зачем|как |что |где )/)&&!has(/покаж/))return {text:why,action:{}};
 if(has(/отмени|откат/))return {action:{image:{undo:true}},text:'Возвращаю предыдущую схему.'};
 const n=Number(str.match(/[-+]?\d+(?:\.\d+)?/)?.[0]);
 if(has(/сброс|исходн/))image.reset=true;
 if(has(/ракет/))image.object='rocket';
 if(has(/маяк/))image.object='coast';
 if(has(/таблиц/))image.object='chart';
 if(has(/стрелк/))image.object='arrow';
 if(has(/формул|расчет/))action.theory=!has(/скрой|закрой/);
 if(has(/луч/))image.rays=!has(/скрой|выкл|убер/);
 if(has(/наведи|сфокус|резко|резким|подбери|исправь|скорректир/))image.focus=true;
 if(mode==='eye'){
  if(has(/настрой очки точно/))image.focus=true;
  if(has(/увелич.{0,12}отклон/))image.magnify=true;
  if(has(/натуральн|в масштаб|реальн.{0,8}масштаб/))image.magnify=false;
  if(has(/близорук/))image.defect=Number.isFinite(n)?-Math.abs(n):-3;
  else if(has(/дальнозорк/))image.defect=Number.isFinite(n)?Math.abs(n):3;
  else if(has(/нормальн/))image.defect=0;
  else if(has(/дптр|диоптр/)&&Number.isFinite(n))image.power=n;
  if(has(/без очк|сними|убери очк/)){image.glasses=false;delete image.focus}
  else if(has(/надень|с очк|коррекц/))image.focus=true;
  if(has(/без очк/)&&image.defect!=null)Object.assign(image,{near:0,accommodation:0,power:0});
  if(has(/вблизи|чтен/))Object.assign(image,{near:4,accommodation:0});
  if(has(/вдаль/))Object.assign(image,{near:0,accommodation:0})
 }else if(mode==='binoculars'){
  if(has(/парусник/)){image.aimX=84;image.aimY=69;delete image.focus}
  if(has(/собери/))Object.assign(image,{objective:true,ocular:true,prisms:true});
  if(has(/путь луч|ход луч|запусти луч/))image.traceRay=true;
  else if(has(/перв.{0,6}призм|втор.{0,6}призм/)){
   image.porro=has(/перв/)?2:3;image.rays=true;why=porroSteps[image.porro]
  }else if(has(/призм/))image.prisms=!has(/убер|отключ|без/);
  if(has(/изнутри/))image.inside=true;
  if(has(/развернут|линзы и фокус/))image.inside=false;
  if(Number.isFinite(n)&&n>=2&&n<=10){image.fo=20;image.fe=20/n;image.focus=true}
 }else{
  if(has(/переверн/))image.flip=!p.flip;
  if(mode==='mirror'&&has(/мним/))image.virtual=true;
  else if(has(/мним|луп/))Object.assign(image,{first:true,second:false,u:10,f:15,virtual:true});
  if(has(/вторую линз|две линз/))image.second=!has(/убер|сними/);
  if(has(/выпуклое зерк|рассеивающ/))image.f=-Math.abs(p.f);
  if(has(/вогнут|собирающ/))image.f=Math.abs(p.f);
  if(has(/плоск/))image.flat=true;
  if(Number.isFinite(n)&&has(/экран/)){image.screen=n;image.virtual=false}
  else if(Number.isFinite(n)&&has(/фокус/))image.f=n;
  if(has(/2f|двойном фокус/))Object.assign(image,{u:2*Math.abs(p.f),f:Math.abs(p.f),second:false,focus:true})
 }
 return {text:why,action};
}

// If precise focusing is requested, solve for the current model, rather than
// rounding the power of the spectacle lens to the eye's refraction.
export function prepareImage(question,p,action){
 action=namedPart(question,p.mode,action);
 const op=action?.image;
 if(!op||explanationOnly(question)||op.glasses===false||op.focus===false||
    op.undo||op.swap||op.save||op.reset||(op.mode||p.mode)!=='eye')return action;
 if(/без очк|сними|не (?:подбирай|настраивай)|[-+−]?\d+(?:[.,]\d+)?\s*(?:дптр|диоптр)/iu.test(question))return action;
 if(!/настрой.{0,30}точно|точно.{0,30}настрой|подбери.{0,20}очк|наведи резкость|сфокусируй.{0,18}сетчатк/iu.test(question))return action;
 return {...action,image:{...op,focus:true}}
}
