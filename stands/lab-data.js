import {gravity,forces as cart} from './force-model.js';
import {amplitude,bubble,circuit,forces,melt,pulse,spring,water,staticScene} from './tour-model.js';
import {calculate} from './image-model.js';

// Each page keeps a fixed schema. The first pair is the suggested X and Y.
const time='Время, с';
const measurement=(plan,labels,...values)=>({
 plan,labels:labels.split('|'),values:values.map(v=>Number.isFinite(v)?(Math.abs(v)<1e-12?0:+v.toPrecision(7)):null)
});
export function measure(stand,s){
 const {p,t}=s;
 switch(stand.id){
 case 'pendulum':{
  const {L,M,A}=p[s.active],m=s.m[s.active],{angle,speed}=m.at(t);
  return measurement('Выбери один маятник. Сохрани угол и планету, сравни три длины нити. Проверь, как меняется квадрат периода.',
   'Длина, м|Период, с|Период², с²|Амплитуда, °|Масса, кг|g, м/с²|Время, с|Угол, °|Скорость, м/с|Маятник (А=1)',
   L,A?m.T:null,A?m.T**2:null,Math.abs(A),M,m.g,t,angle*180/Math.PI,Math.abs(speed*L),s.active+1)
 }
 case 'hooke':return measurement('Оставь жёсткость постоянной. Меняй груз и жди остановки пружины. Сравни наклон графика с жёсткостью.',
  'Удлинение, м|−F упр., Н|Груз, кг|Жёсткость, Н/м|g, м/с²|Скорость, м/с|Время, с',
  s.x,p.stiffness*s.x,p.load,p.stiffness,gravity[p.world],s.v,t);
 case 'newton':{
  const a=cart(s,0),b=cart(s,1);
  if(p.mode==='interaction')return measurement('Измени массу второй тележки. Сравни ускорения, пока тележки отталкиваются (первые 0,6 с).',
   'Масса Б, кг|Ускорение Б, м/с²|Масса А, кг|Ускорение А, м/с²|Сила А, Н|Сила Б, Н|Время, с',b.m,b.a,a.m,a.a,a.net,b.net,t);
  if(p.mode==='inertia')return measurement('Убери тягу, запусти тележку и сделай несколько замеров. Повтори с трением.',
   'Время, с|Скорость, м/с|Путь, м|Масса, кг|Тяга, Н|Трение, Н',t,s.carts[0].v,s.carts[0].x,a.m,a.thrust,a.drag);
  return measurement('Выбери массу тележки А и меняй тягу. Сравни ускорения при трёх значениях равнодействующей.',
   'ΣF А, Н|Ускорение А, м/с²|Масса А, кг|Тяга, Н|Трение А, Н|Скорость А, м/с|Время, с',a.net,a.a,a.m,a.thrust,a.drag,s.carts[0].v,t)
 }
 case 'free-fall':return measurement('Бросай шар Б горизонтально с одной высоты. Меняй скорость между пусками и записывай время после приземления.',
  'Начальная vₓ Б, м/с|Падение Б, с|Падение А, с|Высота, м|Начальная vᵧ Б ↓, м/с|Смещение Б, м|g, м/с²|Воздух (да=1)|Масса А, кг|Масса Б, кг|Время, с',
  p.vx,s.balls[1].landed,s.balls[0].landed,p.height,p.down,s.balls[1].x,gravity[p.world],+p.air,p.massA,p.massB,t);
 case 'feather':return measurement('После каждого приземления запиши результат. Сравни три плотности воздуха при одной высоте и площади пера.',
  'Воздух, %|Перо, с|Ядро, с|Перо в вакууме, с|Ядро в вакууме, с|Высота, м|Площадь, см²|Время, с|Путь пера, м',
  p.density,...[1,0,3,2].map(i=>s.bodies[i].landed),p.height,p.area,t,s.bodies[1].d);
 case 'imaging':return imaging(p);
 case 'optics':{
  const {selected,items,source}=s.scene,events=stand.snapshot(s).readings;
  const e=selected?events.find(r=>r.id===selected):events[0],obj=items.find(r=>r.id===e?.id);
  const lens=['focus','diverge'].includes(s.mode);
  const reading=measurement(lens?'Выбери линзу. Измени фокусное расстояние трижды и сравни оптическую силу.':'Направь луч на прибор и поверни его. Записывай углы для первого попадания в выбранный прибор при одном цвете.',
   'Падение, °|Выход, °|Лазер, °|Прибор, °|Волна, нм|Фокус, см|Сила, дптр|Прибор №',
   e?.incidence,e?.exit,source.angle,obj?.angle,e?.nm,obj?.f,obj?.f?100/obj.f:null,obj?.id);
  if(lens)reading.axes=[5,6];
  return reading
 }
 case 'tour':return tour(s)
 }
}
function imaging(p){
 const m=calculate(p);
 switch(p.mode){
 case 'eye':return measurement('Не меняй зрение и расстояние до предмета. Подбери силу очков, при которой фокус совпадает с сетчаткой.',
  'Очки, дптр|Сдвиг фокуса, мм|Радиус пятна, мм|Дефект, дптр|Аккомодация, дптр|Близость, дптр|Зрачок, мм',
  p.glasses?p.power:0,m.delta,m.blur,p.defect,p.accommodation,p.near,p.pupil);
 case 'camera':return measurement('Смести матрицу от резкого положения и меняй диафрагму. Сравни размер пятна и яркость.',
  'Число f|Радиус пятна, мм|Свет, отн. ед.|Предмет, см|Фокус, см|Матрица, см',p.stop,m.blur*10,m.light,p.distance,p.focal,p.sensor);
 case 'microscope':return measurement('При одном окуляре меняй увеличение объектива. Каждый раз наводи на резкость.',
  'Объектив, ×|Увеличение, ×|Окуляр, см|Длина, см|Сдвиг, см',p.micro,Math.abs(m.mag),m.fe,p.length,m.delta);
 case 'telescope':case 'binoculars':return measurement('Сравни три окуляра с одним объективом. Перед замером подстрой резкость. Знак увеличения показывает ориентацию.',
  'Окуляр, см|Увеличение, ×|Объектив, см|Длина, см|Апертура, см|Резко (да=1)',p.fe,m.mag,p.fo,p.length,p.aperture,+m.sharp);
 default:return measurement('Меняй расстояние от предмета до прибора при одном фокусе. Сравни положения и размеры изображений. Отрицательная дистанция означает мнимое изображение.',
  'Предмет, см|Изображение, см|Увеличение, ×|Фокус, см|Экран, см|Радиус пятна, см|Фокус 2, см|Зазор, см',
  p.u,m.v,m.mag,m.k?1/m.k:null,p.screen,m.blur,m.second?p.f2:null,m.second?p.gap:null)
 }
}
function tour(s){
 const {n,p,t}=s;
 const sample=(plan,labels,...values)=>measurement(plan,labels+(staticScene(n)?'':'|'+time),...values,...(staticScene(n)?[]:[t]));
 switch(n){
 case 8:return sample('Постепенно увеличивай тягу. Сравни трение до и после начала движения на одном полу.',
  'Тяга, Н|Трение, Н|Скорость, м/с|Порог, Н',p.pull,forces(s).friction,s.v,forces(s).limit);
 case 9:return sample('Оставь одну массу Б. Меняй тягу и сравни ускорения.',
  'Тяга Б, Н|Ускорение Б, м/с²|Масса Б, кг|Скорость Б, м/с|Скорость А, м/с',p.force,p.force/p.mass,p.mass,s.w,s.v);
 case 11:return sample('Подвесь известные грузы по очереди. По удлинению пружины оцени массу коробки.',
  'Масса, г|Удлинение, см',p.load===4&&!s.reveal?null:spring(s).grams,spring(s).cm);
 case 15:{
  const period=2*Math.PI*Math.sqrt(p.length/9.81),belt=[2,4,8][p.belt];
  return sample('При одной длине нити меняй скорость ленты и сравни расстояния между пиками.',
   'Лента, см/с|Шаг, см|Длина, м|Период, с',belt,belt*period,p.length,period)
 }
 case 16:return measurement('Запусти связанные маятники и проследи, как меняется энергия второго груза.',
  'Время, с|Энергия Б, Дж|Энергия А, Дж|Нить Б, м|Связь, Н/м',t,((p.length*s.w)**2+9.81*p.length*s.ang2**2)/2,(s.v**2+9.81*s.ang**2)/2,p.length,[0,1,2.4][p.link]);
 case 19:return sample('Сравни высоту пера в момент касания ядром дна при разном количестве воздуха.',
  'Воздух, %|Высота пера, м|Высота ядра, м',s.fall.p.density,...[1,0].map(i=>Math.max(0,s.fall.p.height-s.fall.bodies[i].d)));
 case 24:return sample('Сравни состояния до и после удара. Проверь, сохраняются ли импульс и энергия.',
  'Скорость А, м/с|Скорость Б, м/с|Импульс, кг·м/с|Энергия, Дж|Масса Б, кг|Коэф. восстановления',
  s.v1,s.v2,2*s.v1+p.mass*s.v2,s.v1**2+p.mass*s.v2**2/2,p.mass,p.elastic/2);
 case 39:case 40:{
  const {total,ia,ib}=circuit(p);
  return sample('Установи обе лампы и замкни цепь. Меняй напряжение, сохраняя соединение. Сравни токи.',
   'Напряжение, В|Общий ток, А|Ток А, А|Ток Б, А|Мощность А, Вт|'+(n===39?'Ламп, шт.|Ключ (замкнут=1)':'Параллельно (да=1)|Лампа Б (есть=1)'),
   p.volts,total,ia,ib,10*ia**2,p.sockets??p.parallel,p.power??p.bulb)
 }
 case 57:return sample('Включай источники по одному. Сравни интенсивности каналов вне тени и опиши цвета теней в наблюдениях.',
  'Источники, шт.|Красный, ед.|Зелёный, ед.|Синий, ед.|Разнос, мм|Ладонь, мм',p.red+p.green+p.blue,p.red*255,p.green*255,p.blue*255,p.spread,p.offset);
 case 80:return measurement('Запусти спутник и следи за высотой в разные моменты полёта.',
  'Время, мин|Высота, км|Скорость, км/с|Старт, км/с',t/60,Math.max(0,Math.hypot(s.x,s.y)-6371),Math.hypot(s.v,s.w),p.speed);
 case 89:return sample('Сделай лодку. Добавляй шайбы и сравнивай массу с предельным объёмом вытесненной воды.',
  'Масса, кг|Вытеснение по модели, л|Объём, л|Шайбы, шт.',water(p).mass,water(p).displaced,water(p).volume,p.cargo);
 case 93:return sample('Повышай давление и найди момент, когда водолаз начинает тонуть.',
  'Давление, кПа|Воздух, мл|Масса, г|Глубина, см',p.squeeze,bubble(p).air,bubble(p).mass,s.y*100);
 case 101:return measurement('Сравни отклонение бусины при прохождении прямой и отражённой волн.',
  'Время, с|Бусина, см|Путь, м|Скорость, м/с|Зажим (да=1)',t,pulse(s,3),s.arc,p.velocity,p.fixed);
 case 103:return sample('Двигай микрофон при постоянной частоте. Найди точки, где сигнал пропадает.',
  'Микрофон, м|Сигнал, A₀|Частота, Гц|Фаза Б, °|Динамик Б (вкл=1)',p.pos,amplitude(p),p.freq,p.phase*90,p.speaker);
 case 115:return measurement('Включи нагрев и записывай показания до и после таяния последнего кусочка льда.',
  'Время, с|Температура, °C|Лёд, г|Теплота, кДж|Мощность, Вт|Лёд в начале, г',t,melt(s).temp,melt(s).left,s.heat/1000,p.watts,s.initialIce)
 }
}
