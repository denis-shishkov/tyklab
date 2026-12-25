import {forces,melt,amplitude} from './tour-model.js';
// Observe actions and physical events separately from quiz answers. Restarts keep comparisons.
export function progress(s){
 const {p,n,t}=s,r=s.events??=new Set();
 const mark=(ok,key)=>{if(ok)r.add(key)};
 switch(n){
  case 8:mark(s.v>0,'moving');mark(r.has('moving')&&s.v>0&&forces(s).a===0,'balance');return [r.size,2,'Сдвинь ящик и добейся постоянной скорости.'];
  case 9:mark(t>.4&&p.mass===6&&p.force===6,'equal');return [r.size,1,'У А 3 кг и 3 Н. Выставь вдвое больше у Б и запусти.'];
  case 11:return [s.marks.length+Number(!!s.reveal),4,'Отметь три гири и проверь массу коробки.'];
  case 15:mark(t>2.6,p.belt);return [r.size,2,'Дождись полного периода и смени скорость ленты.'];
  case 16:mark(t>1&&p.link>0&&Math.abs(s.ang2)>.12,'coupled');mark(t>1&&!p.link&&Math.abs(s.ang2)<.01&&Math.abs(s.w)<.01,'alone');return [r.size,2,'Дай Б раскачаться. Затем отключи связь и запусти с начала.'];
  case 19:mark(s.finished&&!s.mixed,p.air);return [r.size,3,'Три пуска с разными настройками воздуха. Перед сменой нажми «Сначала».'];
  case 24:mark(s.after&&p.mass===2&&p.elastic!==1,p.elastic);return [r.size,2,'Сравни упругий удар и сцепку при массе Б 2 кг. Перед сменой нажми «Сначала».'];
  case 39:return [Object.keys(s.probes).length,3,'Установи А и Б, замкни ключ и нажми на три контакта.'];
  case 40:mark(!p.bulb,p.parallel);return [r.size,2,'Сними Б и сравни обе схемы.'];
  case 57:for(const k of ['red','green','blue'])mark(!p[k]&&p.red+p.green+p.blue===2,k);return [r.size,3,'Выключай по одному источнику и возвращай его перед следующим.'];
  case 80:mark(s.finished||t>1800,p.speed);return [r.size,3,'Сравни три скорости. Для каждой дождись касания или 30 минут на часах спутника.'];
  case 89:mark(!p.shape&&s.y>=.4,'down');mark(p.shape&&!p.cargo&&t>.6&&s.y<.14,'up');mark(p.shape&&p.cargo>=8,'sink');return [r.size,3,'Утопи шар, дождись всплытия пустой лодки, затем перегрузи её.'];
  case 93:mark(s.y>.3,'down');mark(s.y<.08,'up');mark(p.squeeze===125,'stop');return [r.size,3,'Опусти и подними водолаза, затем найди равновесие.'];
  case 101:if(s.arc<6)s.reflected=p.fixed;mark(s.arc>=6.3,s.reflected??p.fixed);return [r.size,2,'Дождись отражения от каждого конца в двух запусках.'];
  case 103:mark(p.speaker&&amplitude(p)<.03,'quiet');mark(!p.speaker,'one');return [r.size,2,'Добейся сигнала около нуля. Сравни с одним динамиком.'];
  case 115:mark(melt(s).left===0&&!s.mixed,p.watts);return [r.size,2,'Дождись плавления на двух разных мощностях. Для нового пуска нажми «Сначала».']
 }
}
