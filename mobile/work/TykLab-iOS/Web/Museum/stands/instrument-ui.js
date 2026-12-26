import {fmt,scope,projection,advanced,sign} from './image-model.js';
export const instruments=p=>advanced(p)||p.mode==='projector';
export function instrumentUI(p,{action,toggle,control,group}){
 const micro=p.mode==='microscope';
 const trace=action('trace','▶ Путь лучей');
 if(p.mode==='projector')return group(trace,toggle('lamp','Лампа'),toggle('flip','Перевернуть слайд'))+
  group(action('both','Оба пучка'),action('upper','● Верх'),action('lower','● Низ'),action('zoom2','2×'),action('zoom4','4×'));
 if(scope(p))return group(trace,action('low',micro?'10×':'4×'),action('high',micro?'40×':'12×'),action('centre','По центру'));
 if(p.mode==='camera')return group(trace,toggle('raw','Матрица'),toggle('video','Видео'),action('photo','Снимок ↓'));
 return ''
}
export function instrumentParams(p,{control}){
 const micro=p.mode==='microscope';
 const set=scope(p)?(micro?control('micro','Объектив, кратность',.5):control('fo','Фокус объектива',1))+
 control('fe','Фокус окуляра',.5,2,10)+control('length','Между линзами',.05)+(micro?'':control('aperture','Диаметр объектива',.5)):
 control('distance','До предмета',5)+control('focal','Фокус объектива',.5)+control('sensor','До матрицы',.01)+control('stop','Диафрагма f/',1)+control('fps','Частота видео',1);
 return '<div class="imgParams">'+set+'</div>'
}
export function presets(p){
 return {
  both:{point:0,rays:true},upper:{point:1,rays:true},lower:{point:2,rays:true},
  zoom2:{first:true,second:false,f:10,u:15,lamp:true,focus:true,principal:false},
  zoom4:{first:true,second:false,f:10,u:12.5,lamp:true,focus:true,principal:false},
  centre:{aimX:50,aimY:50},
  low:p.mode==='microscope'?{micro:2,fe:5,focus:true}:{fo:20,fe:5,focus:true},
  high:p.mode==='microscope'?{micro:8,fe:5,focus:true}:{fo:24,fe:2,focus:true}
 }
}
export function insight(p,m){
 if(scope(p)){
  if(!m.sharp)return 'Промежуточный образ должен оказаться в переднем фокусе окуляра. '+(m.delta>0?'Придвинь':'Отодвинь')+' окуляр на '+fmt(Math.abs(m.delta),3)+' см.';
  return p.mode==='microscope'?'Объектив '+fmt(p.micro)+'×, окуляр '+fmt(25/m.fe)+'×. Вместе '+fmt(Math.abs(m.mag))+'×. Коснись клетки слева.':'Объектив собирает почти параллельные лучи в перевёрнутое изображение. Укороти фокус окуляра и снова наведи резкость.'
 }
 if(p.mode==='camera')return p.video?'Слева движение непрерывное. Справа камера берёт '+p.fps+' кадров за секунду. Сравни 2 и 24 кадра в секунду.':p.raw?'На матрице изображение перевёрнуто. Отключи «Матрица», чтобы увидеть готовую фотографию.':'Камера повернула изображение на 180°. Прикрой диафрагму и сравни резкость и яркость.';
 if(!p.lamp)return 'Лампа погасла. Слайд остался на месте, но без света проекции нет.';
 if(!projection(p))return 'Для опыта с лампой и двумя пучками нажми «Путь лучей».';
 if(m.type!=='real')return 'Слайд внутри фокуса или на нём. Для проекции отодвинь его дальше фокусного расстояния.';
 if(!m.sharp)return (m.v>p.screen?'Отодвинь':'Придвинь')+' экран. В резкости каждый цветной пучок соберётся в одну точку.';
 return (p.flip?'Два поворота на 180° вернули картинку в исходное положение. ':'Проследи оранжевый луч. Верх слайда попадает вниз. Переверни слайд, чтобы исправить картинку. ')+
  'Увеличение '+fmt(p.screen)+' / '+fmt(p.u)+' = '+fmt(Math.abs(m.mag))+'×.'
}
export function instrumentTheory(p,m,box,eq){
 if(scope(p)){
  const micro=p.mode==='microscope';
  return box('Фокусировка для расслабленного глаза',
   (micro?eq('v₁ = f₁(1 + |β|) = 1,5 × (1 + '+fmt(p.micro)+') = <b>'+fmt(m.v)+' см</b>')+eq('u = f₁(1 + 1/|β|) = 1,5 × (1 + 1/'+fmt(p.micro)+') ≈ <b>'+fmt(m.u,3)+' см</b>'):'')+
   eq('L₀ = '+fmt(m.v)+' + '+fmt(m.fe)+' = <b>'+fmt(m.target)+' см</b>')+
   eq('ΔL = '+fmt(p.length)+' − '+fmt(m.target)+' = <b>'+sign(m.delta,3)+' см</b>')+
   eq((micro?'Γ = −|β| × 25 / f₂ = −'+fmt(p.micro)+' × 25':'Γ = −f₁ / f₂ = −'+fmt(m.fo))+' / '+fmt(m.fe)+' ≈ <b>'+fmt(m.mag)+'×</b>'))+
   '<p>Знак минус означает поворот на 180°. '+(micro?'Кратность объектива задаёт положение препарата. Расстояние наилучшего зрения принято равным 25 см.':'Для далёкой цели v₁ ≈ f₁. Увеличение угловое.')+' Схема условная. Размытие иллюстрирует расфокусировку, поле зрения ограничено, дифракция не учитывается.</p>'
 }
 return box('Объектив и матрица',
  eq('v = fu / (u − f) = '+fmt(p.focal)+' × '+fmt(p.distance)+' / ('+fmt(p.distance)+' − '+fmt(p.focal)+') ≈ <b>'+fmt(m.v,3)+' см</b>')+
  eq('D = f / N = '+fmt(p.focal)+' / '+p.stop+' ≈ <b>'+fmt(m.diameter,3)+' см</b>')+
  eq('Свет относительно f/4 = (4 / '+p.stop+')² ≈ <b>'+fmt(m.light,3)+'×</b>')+
  eq('Между кадрами = 1000 / '+p.fps+' ≈ <b>'+fmt(1000/p.fps,1)+' мс</b>'))+
  '<p>В модели ширина предмета 36 см, матрицы 3,6 см. Участок за объективом растянут для наглядности. Выдержка фиксирована, яркость условная.</p>'
}
