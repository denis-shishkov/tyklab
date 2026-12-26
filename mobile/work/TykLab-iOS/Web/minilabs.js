import {benches} from './bench-kit.js'
import './bench-motion.js'
import './bench-fluids.js'
import './bench-heat.js'
import './bench-electric.js'
import './bench-light.js'
import './bench-extra.js'
// Inline models use only the displayed assumptions. All quantities are in SI unless marked.
import photo from './track-photo.js'
function photograph(id){
 if(!['z24','z55'].includes(id))return ''
 return '<section class="eduMini" style="overflow-wrap:anywhere"><div class="eduTag">Снимок из камеры</div><img width="1607" height="1350" style="width:100%;height:auto;border-radius:12px" alt="В точке 2 след альфа-частицы резко меняет направление. Внизу шкала." src="'+photo+'"><p>Найди излом у стрелки 2. Сравни угол между продолжением следа и участком 3 с прямым углом. Оцени длину участка 3 по нижней шкале. Как наклон следа к плоскости снимка влияет на оценку?</p><small>Qwerty123uiop · Wikimedia Commons · AlphaTrackRutherfordScattering3.jpg · без изменений · CC BY-SA 4.0 · https://creativecommons.org/licenses/by-sa/4.0/</small></section>'
}
const cyan='#73e2ff',gold='#ffbc63',ink='#14304b'
const fmt=(x,n=2)=>Number(x.toFixed(n)).toLocaleString('ru-RU')
const line=(x,y,u,v,c=cyan,w=2)=>'<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="'+c+'" stroke-width="'+w+'"/>'
const rect=(x,y,w,h,c=cyan,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
const dot=(x,y,r=5,c=gold)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const label=(s,x,y,c=cyan,size=14)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-weight="700" font-size="'+size+'">'+s+'</text>'
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const models={
 salt:{
 title:'Соль на дне',tag:'Испарилось воды',unit:'г',range:[0,80,5,20],
 note:'В начале 100 г воды и 36 г растворённой соли. При той же температуре в 100 г воды остаётся до 36 г соли. Размер кристаллов на рисунке условный.',
 draw:x=>rect(21,8,103,141,'#44627a')+rect(25,8,95,137,ink)+rect(25,30+x,95,115-x,'#117c9c')+many(x/5,j=>rect(29+j%6*15,132-Math.floor(j/6)*13,11,11,'#e1faff',2))+label('Растворено',207,36)+label(fmt(36-.36*x)+' г',207,58,'white',19)+label('В кристаллах',207,99,gold)+label(fmt(.36*x)+' г',207,125,'white',19)
 },
 filament:{
 title:'Ток и напряжение',tag:'Напряжение',unit:'В',range:[0,6,.25,3],
 note:'Синий — резистор 6 Ом. Золотой — учебная модель нити с растущим сопротивлением R = 3 + 0,7U, где U в вольтах, R в омах. В журнал идёт ток лампы.',
 draw:x=>line(30,18,30,136)+line(30,136,278,136)+label('А',15,24)+label('В',287,141)+label('6',250,151)+label('1',14,41)+line(30,136,252,36,cyan,3)+many(24,i=>{const y=t=>136-100*t/(3+.7*t);return line(30+i*9.25,y(i/4),30+(i+1)*9.25,y((i+1)/4),gold,3)})+line(30+37*x,30,30+37*x,136,'#aabbcf',1)+dot(30+37*x,136-100*x/6,5,cyan)+dot(30+37*x,136-100*x/(3+.7*x))+label(fmt(x/(3+.7*x))+' А',95,23,gold)+label(fmt(x/6)+' А',203,23)
 },
 motor:{
 title:'Подъём за 10 секунд',tag:'Высота',unit:'м',range:[0,2.5,.1,1],
 note:'Груз 1 кг, g ≈ 10 м/с². Сравниваем установки с одинаковыми затратами 30 Дж за 10 с. Найди высоту для работы 18 Дж.',
 draw:h=>rect(21,12,76,15)+line(59,25,59,114-33*h)+rect(39,112-33*h,40,30,gold)+label('1 кг',59,132-33*h,ink)+label('Подъём',190,19)+rect(120,30,5*h*10+0.01,13,cyan)+label(fmt(h*10)+' Дж',192,60)+label('Потери',190,90,gold)+rect(120,99,5*(30-h*10),13,gold)+label(fmt(30-h*10)+' Дж',192,132,gold)
 },
 tracks:{
 title:'Шкала на снимке',tag:'Конец линейки',unit:'см',range:[0,7,.1,2],
 note:'Схема, 1 деление = 1 см. Совмести ползунок с правым концом трека. Здесь калибровка задана ломаной по точкам (0,0), (2,1), (4,2) и (7,3).',
 draw:x=>many(9,i=>line(22+32*i,40,22+32*i,125,'#386083',1)+label(i,22+32*i,143))+many(45,i=>dot(22+i*224/44,78+Math.sin(i*3)*1.6,1.5+i*.043,'#d9faff'))+line(22+32*x,35,22+32*x,128,gold,3)+label('Оценка · '+fmt(x<=4?x/2:2+(x-4)/3)+' МэВ',150,21,gold)
 },
 cap:{
 title:'Заряд на пластинах',tag:'Напряжение',unit:'В',range:[0,6,.5,2],
 note:'Каждая пара знаков соответствует 2 мкКл по модулю на каждой пластине. Диэлектрик и расстояние постоянны.',
 draw:x=>rect(72,20,7,122)+rect(221,20,7,122,gold)+many(x*2,i=>label('+',57,27+10*i,cyan,13)+label('−',243,27+10*i,gold,13))+label('Заряд',150,67)+label(fmt(x*4)+' мкКл',150,95,'white',18)
 },
 lines:{
 title:'Спектр смеси',tag:'Длина волны',unit:'нм',range:[400,700,1,490],
 note:'Сдвинь указатель к каждой линии и запиши положения. Цвет условный. Смотри на деления шкалы.',
 draw:x=>rect(15,35,270,82,'#030918')+many(5,i=>rect(22+([410,450,486,520,656][i]-400)*.85,42,3,68,['#b370ff','#626bff','#5de4ff','#62ee9b','#ff6456'][i]))+many(4,i=>label(400+i*100,23+85*i,141))+line(23+(x-400)*.85,28,23+(x-400)*.85,123,'white',1)+label(fmt(x)+' нм',150,19)
 },
 arcs:{
 title:'След по обе стороны пластины',tag:'Радиус шаблона',unit:'см',range:[2,7,.25,3],
 note:'Одно деление = 1 см. Подбери радиус пунктирной дуги отдельно для каждого участка. Это схема с общим касательным направлением в точке пересечения.',
 draw:x=>many(15,i=>line(10+20*i,7,10+20*i,151,'#355573',1))+many(8,i=>line(10,10+20*i,290,10+20*i,'#355573',1))+rect(147,7,6,142,'#78879a')+'<path d="M30 130 A120 120 0 0 1 150 10 A80 80 0 0 1 230 90" stroke="#73e2ff" stroke-width="4" fill="none"/><path d="M'+(150-20*x)+' '+(10+20*x)+' a'+20*x+' '+20*x+' 0 0 1 '+40*x+' 0" fill="none" stroke="#ffbc63" stroke-width="2.5" stroke-dasharray="5 4"/>'+label(fmt(x)+' см',237,143,gold)
 },

 area:{
  title:'След на снегу',tag:'Площадь',unit:'см²',range:[50,500,25,200],
  note:'Сила 100 Н направлена вниз. Снег показан условно. Чем уже опора, тем больше давление.',
  draw:x=>{
   const w=x*.4
   return rect(6,104,288,18,'#aedff6')+rect(150-w/2,91,w,13,gold)+rect(119,56,62,35,'#477aa8')+
    line(150,10,150,50,gold,3)+line(142,41,150,50,gold,3)+line(158,41,150,50,gold,3)+label('100 Н',190,32,gold)+
    label('p = '+fmt(1000/x)+' кПа',150,146)
  }
 },
 bar:{
  title:'Барометр Торричелли',tag:'Давление',unit:'кПа',range:[55,105,1,100],
  note:'Почти вакуум над ртутью. Разность уровней h = p/(ρg), где ρ ≈ 13 600 кг/м³, g ≈ 9,81 м/с². Только модель.',
  draw:x=>{
   const h=x*1e6/(13600*9.81),y=125-h*.13
   return rect(44,119,108,31,ink)+rect(79,9,38,127,'#305577',9)+rect(86,15,24,115,'#0c182b')+rect(86,y,24,137-y,'#c7dded')+rect(49,125,98,19,'#c7dded')+
   line(128,y,128,125,gold)+line(119,y,140,y,gold)+line(119,125,140,125,gold)+label('h ≈ '+fmt(h,0)+' мм',216,75,gold,17)+label('Ртуть',216,103)
  }
 },
 temp:{
  title:'Два термометра',tag:'Температура воды',unit:'°C',range:[0,50,1,23],
  note:'Сравни жидкостный столбик и цифровой отсчёт после установления равновесия. На шкале 5 промежутков между подписями.',
  draw:x=>rect(65,7,18,129,'#aacbdf',9)+dot(74,136,15,'#aacbdf')+dot(74,136,10,'#ff8368')+rect(70,128-2.2*x,8,10+2.2*x,'#ff8368')+
   many(26,i=>line(88,128-4.4*i,i%5?95:102,128-4.4*i,cyan,1)+(i%5?'':label(i*2,118,133-4.4*i)))+
   rect(158,53,124,50,ink,10)+label(x+',0 °C',220,85,gold,22)
 },
 launch:{
  title:'Полёт с края стола',tag:'Высота',unit:'м',range:[5,45,5,20],
  note:'Горизонтальный старт со скоростью 4 м/с. Воздуха нет, g ≈ 10 м/с². Точки через 0,25 с. Масштабы осей разные.',
  draw:x=>{
   const t=Math.sqrt(x/5),a=30+20*4*t
   return line(10,131,290,131)+rect(10,130-x*2.7,20,x*2.7,'#3b6082')+
    many(81,i=>dot(30+80*t*i/80,130-2.7*x*(1-(i/80)**2),1.5,cyan))+
    many(1+Math.floor(t*4),i=>dot(30+20*i,130-2.7*(x-5*(i/4)**2),4))+
    dot(a,130,5)+label('t ≈ '+fmt(t)+' с',217,25)+label('s ≈ '+fmt(4*t)+' м',150,151,gold)
  }
 },
 rows:{
  title:'Масштаб снимка',tag:'Число атомов',unit:'',range:[10,40,5,20],
  note:'Модель ряда соприкасающихся атомов. Длина ряда 6 нм. Сравни, какой диаметр получился бы для каждого числа атомов.',
  draw:x=>line(18,47,282,47)+line(18,40,18,54)+line(282,40,282,54)+label('6 нм',150,32)+
   many(x,i=>dot(18+264*(i+.5)/x,82,132/x,i%2?gold:cyan))+label('d = '+fmt(6/x,3)+' нм',150,132,gold,18)
 },
 water:{
  title:'Камень в мензурке',tag:'Объём камня',unit:'см³',range:[5,80,5,30],
  note:'Слева вода до погружения, справа после. Модель полностью погружённого камня без пузырьков. Шаг шкалы 10 мл.',
  draw:x=>many(2,i=>{
   const left=35+150*i,b=50+i*x
   return rect(left,7,80,131,'#294567')+rect(left+4,134-b*.92,72,b*.92,'#338db5')+
    (i?dot(left+40,133-Math.cbrt(x)*5,Math.cbrt(x)*5,gold):'')+
    many(14,k=>line(left+3,134-k*9.2,left+(k%5?13:24),134-k*9.2,'#d7f3ff',1.5))+label(b+' мл',left+40,154)
  })
 },
 arm:{
 title:'Держи груз',tag:'Плечо мышцы',unit:'см',range:[2,12,1,3],note:'Груз 10 Н на расстоянии 30 см от оси локтя. Рука горизонтальна, её масса в расчёт не входит. Моменты сил должны совпасть.',
 draw:x=>{
 const a=26+8*x
 return rect(18,89,255,15,'#edb08b',7)+dot(26,96,10,'#da8664')+rect(249,72,34,20,'#73a7cb')+line(a,89,a,25,gold,4)+line(a,25,a-7,35,gold,3)+line(a,25,a+7,35,gold,3)+label(fmt(300/x)+' Н',a+17,16,gold)+line(266,93,266,138)+line(266,138,258,128)+line(266,138,274,128)+label('10 Н',231,135)+label('Локоть',35,126,'white',12)+label('30 см',148,124,'white',12)
 }},
 fish:{
 title:'Плавательный пузырь',tag:'Глубина',unit:'м',range:[0,30,1,10],note:'При 100 кПа пузырь занимает 40 см³. Вода даёт ещё 10 кПа на каждый метр. Количество газа и температура постоянны. Показано только изменение пузыря.',
 draw:x=>{
 const p=100+x*10,v=4000/p
 return rect(0,7,300,146,ink,14)+many(6,i=>line(0,25+i*21,30,25+i*21,'#386083'))+'<path d="M92 80 46 52 46 108Z" fill="#ed9849"/><ellipse cx="153" cy="80" rx="77" ry="40" fill="#ffbf64"/><ellipse cx="143" cy="78" rx="'+41*Math.cbrt(v/40)+'" ry="'+24*Math.cbrt(v/40)+'" fill="#e1faff"/>'+dot(204,70,6,ink)+label(p+' кПа',150,27)+label(fmt(v)+' см³',150,143)
 }},
 head:{
 title:'От башни до крана',tag:'Перепад высоты',unit:'м',range:[1,15,1,5],note:'Вода покоится, кран закрыт. В обоих концах действует атмосфера. Учитываем только добавочное давление столба воды при g ≈ 10 м/с².',
 draw:x=>rect(15,9,92,128,'#335276')+rect(19,128-7*x,84,7*x,cyan)+line(61,126,230,126,cyan,9)+rect(221,111,12,30,gold)+line(118,128-7*x,118,128,gold)+label(x*10+' кПа',211,62,gold,22)+label('у крана',211,85)
 },
 gauge:{
 title:'Жидкостный манометр',tag:'Разница уровней',unit:'см',range:[0,20,1,8],note:'Левое колено соединено с газом, правое открыто. Жидкость — вода. Принято g ≈ 10 м/с².',
 draw:x=>'<path d="M43 32V134H136V32" fill="none" stroke="#396183" stroke-width="26"/><path d="M43 '+(81+2*x)+' V134H136V'+(81-2*x)+'" stroke="'+cyan+'" stroke-width="18" fill="none"/>'+line(74,81-2*x,109,81-2*x,gold)+line(74,81+2*x,109,81+2*x,gold)+line(90,81-2*x,90,81+2*x,gold)+label('Газ',43,21)+label('Воздух',136,21)+label('Δp',224,63,gold)+label(x*100+' Па',224,91,gold,20)
 },
 brown:{
 title:'След одной крупинки',tag:'Температура',unit:'К',range:[200,600,10,300],note:'Модель случайного блуждания при постоянном сопротивлении среды. Отрезки соответствуют одинаковому времени. Чем выше температура, тем больше средний квадрат шага.',
 draw:t=>{
 let a=143,b=80,seed=91+t,s=dot(a,b,4,'white')
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<130;i++){
 const phi=2*Math.PI*rnd(),r=5*Math.sqrt(t/300),x=a+r*Math.cos(phi),y=b+r*Math.sin(phi)
 const u=x<5||x>295?2*a-x:x,v=y<5||y>155?2*b-y:y
 s+=line(a,b,u,v,i<65?'#5390be':cyan,1.8);a=u;b=v
 }
 return s+dot(a,b,6)
 }},
 pond:{
 title:'Плотность пресной воды',tag:'Температура',unit:'°C',range:[0,10,1,4],note:'Табличные значения округлены. Масштаб по вертикали увеличен. У льда около 0 °C плотность примерно 917 кг/м³.',
 draw:x=>{
 const rho=[999.84,999.90,999.94,999.96,999.97,999.96,999.94,999.90,999.85,999.78,999.70]
 const h=i=>121-(rho[i]-999.7)*289
 return line(20,127,280,127)+many(11,i=>rect(23+i*23,h(i),17,126-h(i),i===x?gold:'#518eb4')+label(i,31+i*23,145,'white',11))+label(fmt(rho[x])+' кг/м³',150,22,gold,18)
 }},
 mix:{
 title:'Тепло без потерь',tag:'Масса холодной воды',unit:'кг',range:[1,5,1,2],note:'Горячая вода — 1 кг при 80 °C. Холодная — при 20 °C. Теплоёмкостью сосуда пренебрегаем. Измени пропорцию и объясни, к какой температуре ближе смесь.',
 draw:x=>rect(13,25,76,105,ink)+rect(18,107,66,19,'#ff8368')+rect(107,25,76,105,ink)+rect(112,126-19*x,66,19*x,cyan)+rect(205,25,82,105,ink)+rect(210,126-16*(x+1),72,16*(x+1),'#71cca9')+label('80 °C',51,17,gold)+label('20 °C',145,17)+label(fmt((80+20*x)/(1+x),1)+' °C',246,17,'#90f3c6')+label('1 кг',51,150)+label(x+' кг',145,150)+label('Смесь',246,150)
 },
 split:{
 title:'Гирлянда от 12 В',tag:'Ламп в цепи',unit:'',range:[1,4,1,2],note:'Каждая лампа в модели имеет постоянное сопротивление 12 Ом. Сверху одна цепь, снизу независимые ветви. Сравни общий ток и яркость одной лампы.',
 draw:n=>{
 const lights=(y,parallel)=>line(12,y,175,y)+many(n,i=>{
 const x=27+42*i
 return (parallel?line(x,y,x,y+40)+dot(x,y+20,12,gold):dot(x,y,12,'hsl(40 95% '+(16+52/n**2)+'%)'))+label('×',x,y+(parallel?25:5),'white',14)
 })
 return lights(35,false)+lights(86,true)+line(12,126,175,126)+label('Последовательно',225,14,cyan,11)+label(fmt(1/n)+' А',228,42,gold,18)+label('Параллельно',226,86,cyan,11)+label(n+' А',228,115,gold,18)
 }},
 lens:{
 title:'Линза и экран',tag:'До предмета',unit:'см',range:[15,45,1,25],note:'F = 10 см. Луч через центр идёт прямо, параллельный оси после линзы идёт через фокус. Подбери расстояние, при котором изображение равно предмету.',
 draw:x=>{
 const u=155-3*x,v=155+30*x/(x-10),y=73+270/(x-10)
 return line(4,73,296,73,'#476589')+line(155,12,155,145,cyan,5)+dot(185,73,4)+dot(125,73,4)+line(u,73,u,46,gold,5)+line(u,46,v,y,gold)+line(u,46,155,46)+line(155,46,v,y)+line(v,73,v,y,'#8aefca',5)+label('Экран в '+fmt(10*x/(x-10),1)+' см',150,155,'#8aefca')
 }},
 emf:{
 title:'Внутреннее сопротивление',tag:'Ток',unit:'А',range:[0,2,.1,.5],note:'ЭДС 9 В, внутреннее сопротивление 2 Ом. Наклон прямой позволяет найти сопротивление. Первая точка соответствует разомкнутой цепи.',
 draw:x=>line(30,18,30,131)+line(30,131,280,131)+line(30,25,270,115,gold)+dot(30+120*x,25+45*x,6,'white')+label('9',16,29)+label('5',16,119)+label('0',30,149)+label('2 А',269,149)+label('U = '+fmt(9-2*x)+' В',210,27,gold)
 },
 ruler:{
 title:'Две отметки',tag:'Промежутки',unit:'',range:[2,20,1,5],note:'Отрезок между 20 и 40 мм разделён на одинаковые части. Сосчитай промежутки, а затем найди шаг и погрешность округления.',
 draw:n=>rect(20,48,260,55,ink)+line(30,93,270,93)+many(n+1,i=>line(30+240*i/n,93,30+240*i/n,i&&i<n?76:60,i&&i<n?cyan:gold))+label('20',30,37)+label('40',270,37)+label('Шаг ≈ '+fmt(20/n,3)+' мм',150,132,gold)
 },
 length:{
 title:'Ластик без нуля',tag:'Начало',unit:'мм',range:[0,30,1,12],note:'Перемещай ластик по шкале. Его длина не меняется. Проверь разность отсчётов для трёх положений.',
 draw:n=>rect(10,79,280,52,ink)+many(81,i=>line(14+i*3.4,79,14+i*3.4,i%10?90:102,cyan,1)+(i%10?'':label(i,14+i*3.4,120,'white',11)))+rect(14+n*3.4,43,125.8,34,gold)+label(n,14+n*3.4,32)+label(n+37,14+(n+37)*3.4,32)
 },
 ramp:{
 title:'Старт без толчка',tag:'Время',unit:'с',range:[0.5,4,0.5,2],note:'Шар начинает движение из покоя с постоянным ускорением 0,75 м/с². Метки показаны через каждые полсекунды. Сравни среднюю скорость за разные промежутки.',
 draw:t=>line(17,34,281,134,cyan,4)+many(Math.floor(t*2)+1,i=>dot(20+260*(i/8)**2,27+98*(i/8)**2,3,'#6789a0'))+dot(20+260*(t/4)**2,27+98*(t/4)**2,9)+label('Путь '+fmt(.375*t*t,3)+' м',194,31,gold)
 },
 density:{
 title:'Образцы алюминия',tag:'Объём',unit:'см³',range:[10,90,10,30],note:'Модель однородного образца без пузырьков. Подели массу на объём для каждого образца. Сравни наклон графика массы от объёма с плотностью.',
 draw:v=>rect(17,22,93,116,ink)+rect(22,134-v,83,v,'#3cb9de')+many(11,i=>line(18,134-10*i,31,134-10*i,'white',1))+rect(157,111,125,32,ink)+rect(220-8*Math.cbrt(v),109-16*Math.cbrt(v),16*Math.cbrt(v),16*Math.cbrt(v),'#a2b9d1')+label(fmt(2.7*v)+' г',218,133,gold)+label(v+' см³',66,155)
 },
 friction:{
 title:'Брусок на столе',tag:'Прижим',unit:'Н',range:[4,80,4,36],note:'Равномерное скольжение. Коэффициент трения равен 0,25. Уравновешивай трение тягой и сравнивай измерения при разных нагрузках.',
 draw:n=>rect(8,105,284,10,'#6282a2')+rect(107,50,86,54,ink)+label(n+' Н',150,81,'white')+line(107,80,107-n,80,gold,4)+line(193,80,193+n,80,cyan,4)+dot(107-n,80,4)+dot(193+n,80,4,cyan)+label('Трение '+fmt(n/4)+' Н',72,140,gold)+label('Тяга '+fmt(n/4)+' Н',230,140)
 },
 induction:{
 title:'Магнит проходит сквозь катушку',tag:'Время прохода',unit:'с',range:[1,6,.5,2],note:'Поток через виток сначала линейно растёт на 0,01 Вб, затем падает обратно. Показаны 100 витков и полный проход за выбранное время. Сравни знаки ЭДС на двух участках.',
 draw:t=>line(20,80,285,80,'#8eabc8')+line(20,15,20,145,'#8eabc8')+line(20,80+55/t,20+21*t,80+55/t,gold,4)+line(20+21*t,80-55/t,20+42*t,80-55/t,cyan,4)+label('± '+fmt(2/t)+' В',196,19,cyan)+label('Время →',222,148,'white',12)
 }
}
export const instruments={z1:'salt',z9:'filament',z12:'motor',z24:'tracks',z38:'cap',z51:'lines',z55:'arcs',z56:'filament',p1:'ruler',p2:'length',p4:'ramp',p5:'density',p6:'friction',a37:'induction',m2:'brown',m3:'pond',m6:'head',m8:'gauge',m9:'fish',m10:'arm',a10:'mix',b49:'lens',c23:'emf',l23:'emf',l7:'lens',l1:'mix',l5:'split',l6:'split',t13:'temp',t28:'area',t35:'bar',p3:'water',p8:'temp',p9:'launch',p10:'rows'}
Object.assign(models,benches)
Object.assign(instruments,Object.fromEntries(Object.keys(benches).map(id=>[id,id])))
export const instrument=id=>models[instruments[id]]
const controls=m=>m.a?[m.a,...m.b?[m.b]:[]]:[[m.tag,m.unit,...m.range]]
const state=new Map()
const fields=['miniSlider','miniSecond']
const human=(a,x)=>a[6]?a[6][x]:fmt(x,4)+(a[1]?' '+a[1]:'')
function widget(a,j){
 const [name,unit,lo,hi,step,x,options]=a,el=fields[j]
 const label='<label for="'+el+'">'+name+' <output id="'+(j?'miniOut2':'miniOut')+'"></output></label>'
 const range='<input class="eduKnob" id="'+el+'" type="range" min="'+lo+'" max="'+hi+'" step="'+step+'" value="'+x+'"'+(options?' hidden':'')+'>'
 const buttons=options?'<div role="group" aria-label="'+name+'" class="eduPick">'+options.map((s,k)=>'<button data-idx="'+j+'" data-choice="'+k+'">'+s+'</button>').join('')+'</div>':''
 return label+range+buttons
}
export function mini(id){
 const m=instrument(id)
 if(!m)return ''
 const a=controls(m)
 return '<section class="eduMini"><div class="eduTag">'+m.title+'</div><div class="eduStage" title="Проведи по рисунку влево или вправо"><svg id="miniScene" role="img" aria-label="'+m.title+'" viewBox="0 0 300 160"></svg>'+(m.run?'<div class="eduValues"><strong></strong><strong></strong></div>':'')+'</div><div id="benchOld" hidden></div>'+a.map(widget).join('')+'<div class="benchTools"><button id="benchPin">Сравнить</button>'+(a[0][6]?'':'<button id="benchPlay" aria-label="Автоперебор значений" aria-pressed="false">▶ Пуск</button>')+'<button id="benchReset">Сброс</button></div><small>'+m.note+'</small></section>'+photograph(id)
}
export function attachMini(id,key=''){
 const m=instrument(id)
 if(!m)return
 const $=s=>document.getElementById(s)
 const a=controls(m),sliders=a.map((_,j)=>$(fields[j]))
 const scene=$('miniScene'),section=scene.closest('.eduMini'),pin=$('benchPin'),play=$('benchPlay'),old=$('benchOld')
 const initial=a.map(x=>x[5]),addr=key+'-'+id
 const data=state.get(addr)||{x:initial.slice(),prev:null}
 state.set(addr,data)
 const values=section.querySelectorAll('.eduValues strong')
 function display(inputs,remembered=false){
  const res=m.run?.(...inputs)
  const svg=res?res[0]:m.draw(inputs[0])
  if(remembered){
   old.innerHTML='<div class="eduTag">Было</div><svg viewBox="0 0 300 160" aria-hidden="true">'+svg+'</svg>'
   const s=document.createElement('small')
   s.textContent=a.map((v,j)=>v[0]+' '+human(v,inputs[j])).join(' · ')+(res?' → '+res.slice(1,3).join(' · '):'')
   old.append(s)
   return
  }
  scene.innerHTML=svg
  values.forEach((v,j)=>v.textContent=res[j+1])
  scene.setAttribute('aria-label',m.title+'. '+(res?res.slice(1,3).join(', '):[...scene.querySelectorAll('text')].map(t=>t.textContent).join(' ')))
  a.forEach((v,j)=>{
   const label=human(v,inputs[j])
   sliders[j].value=inputs[j]
   sliders[j].setAttribute('aria-valuetext',label)
   $(j?'miniOut2':'miniOut').textContent=label
  })
  for(const el of section.querySelectorAll('[data-choice]'))el.setAttribute('aria-pressed',String(+el.dataset.choice===inputs[+el.dataset.idx]))
 }
 function compare(){
  old.hidden=!data.prev
  pin.textContent=data.prev?'Убрать':'Сравнить'
  pin.setAttribute('aria-pressed',String(!!data.prev))
  if(data.prev)display(data.prev,true)
  else old.replaceChildren()
 }
 let frame=0
 function stop(){
  if(frame)cancelAnimationFrame(frame)
  frame=0
  if(play){play.textContent='▶ Пуск';play.setAttribute('aria-pressed','false')}
 }
 sliders.forEach((el,j)=>el.oninput=()=>{stop();data.x[j]=+el.value;display(data.x)})
 for(const el of section.querySelectorAll('[data-choice]'))el.onclick=()=>{
  const input=sliders[+el.dataset.idx]; input.value=el.dataset.choice;input.oninput()
 }
 // Scrub the first parameter with a horizontal swipe. Leave a vertical scroll alone.
 let gesture=null
 scene.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,value:+sliders[0].value}
  scene.setPointerCapture(e.pointerId)
 }
 scene.onpointermove=e=>{
  if(!gesture||gesture.id!==e.pointerId)return
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
  if(!gesture.active){
   if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy))return
   gesture.active=true
  }
  const [,,lo,hi,step]=a[0]
  sliders[0].value=gesture.value+step*Math.round(dx*(hi-lo)*1.6/(step*scene.getBoundingClientRect().width))
  sliders[0].oninput()
 }
 scene.onpointerup=scene.onpointercancel=scene.onlostpointercapture=()=>{gesture=null}
 pin.onclick=()=>{stop();data.prev=data.prev?null:data.x.slice();compare()}
 $('benchReset').onclick=()=>{stop();data.x=initial.slice();data.prev=null;display(data.x);compare()}
 if(play)play.onclick=()=>{
  if(frame){stop();return}
  play.textContent='Ⅱ Пауза';play.setAttribute('aria-pressed','true')
  const [,,lo,hi,step]=a[0],start=performance.now()
  const tick=now=>{
   if(!scene.isConnected||document.hidden){stop();return}
   const part=Math.min(1,(now-start)/6500)
   const next=+Math.min(hi,lo+step*Math.round(part*(hi-lo)/step)).toFixed(6)
   if(data.x[0]!==next){data.x[0]=next;display(data.x)}
   if(part>=1)stop()
   else frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
 }
 section.addEventListener('click',e=>{if(e.target.id==='eduRecord')stop()},true)
 display(data.x);compare()
}
