export function extraMath(i,p,s,{f,d,block,title,para,unit}){
 const r=String.raw, m=unit('м'),sec=unit('с'),N=unit('Н')
 if(i===2)return ['Кто упадёт первым?',
 title('Шар A · падение из покоя')+para('Оба шара стартуют одновременно в вакууме. Высота h измеряется от точки касания. Направление вниз считаем положительным.')+
 block(r`h=\frac{gt_A^2}{2}`,r`t_A=\sqrt{\frac{2h}{g}}=\sqrt{\frac{2\cdot ${p.h}}{${d(p.g)}}}\approx ${f(s.A)}${sec}`)+
 title('Шар B · бросок')+para('Начальная скорость вниз равна '+d(p.b).replace('{,}',',')+' м/с. Горизонтальная скорость не входит в уравнение падения.')+
 block(r`h=v_y t_B+\frac{gt_B^2}{2}`,r`t_B=\frac{\sqrt{v_y^2+2gh}-v_y}{g}`,
 r`t_B=\frac{\sqrt{(${d(p.b)})^2+2\cdot ${d(p.g)}\cdot ${p.h}}-(${d(p.b)})}{${d(p.g)}}`,
 r`t_B\approx ${f(s.B)}${sec}`,r`L=v_x t_B\approx ${d(p.u)}\cdot ${f(s.B,5)}\approx ${f(s.range)}${m}`)+
 para(p.b<0?'Шар B сначала летит вверх и падает позже.':p.b?'Шар B коснётся земли раньше за счёт начальной скорости вниз.':'Времена одинаковы при любой скорости вперёд. Масштаб дальности на сцене подобран отдельно.')]
 if(i===3)return ['Закон Гука',title('Равновесие')+para('Удлинение x отсчитывается от свободной длины пружины. Ось направим вниз. В равновесии сила упругости уравновешивает силу тяжести.')+
 block(r`F_{\text{упр}}=-kx,\qquad kx_0=mg`,r`x_0=\frac{mg}{k}=\frac{${d(p.m)}\cdot ${d(p.g)}}{${p.k}}\approx ${f(s.eq,4)}${m}`)+
 title('Период')+block(r`T=2\pi\sqrt{\frac{m}{k}}=2\pi\sqrt{\frac{${d(p.m)}}{${p.k}}}\approx ${f(s.period)}${sec}`,
 r`\nu=\frac{1}{T}\approx ${f(1/s.period)}${unit('Гц')}`)+
 title('В момент паузы')+para('Груз отпустили без начальной скорости. Смещение от равновесия в начале равно '+p.amp+' см. Сопротивлением и массой пружины пренебрегаем.')+
 block(r`x=x_0+\Delta x\cos\left(\frac{2\pi t}{T}\right)`,r`t\approx ${f(s.t)}${sec},\quad x\approx ${f(s.x,4)}${m}`,r`F_{\text{упр}}\approx -${p.k}\cdot(${f(s.x,5)})\approx ${f(-s.force)}${N}`)]
 const h=f(s.elapsed,3),v=f(s.leg.v,3),a=f(s.a,3)
 return ['Второй закон Ньютона',title('Ускорение тележки')+para('Вправо — плюс. Если тяга и скорость направлены в разные стороны, тележка замедляется. При неизменной ненулевой тяге она развернётся, если раньше не достигнет края.')+
 block(r`F_x=ma_x,\qquad a_x=\frac{F_x}{m}`,r`a_x=\frac{${d(p.F)}}{${d(p.m)}}\approx ${a}${unit('м/с²')}`)+
 title('С последней смены тяги')+block(r`v_x=v_{0x}+a_x\Delta t`,r`v_x\approx ${v}+(${a})\cdot ${h}\approx ${f(s.v)}${unit('м/с')}`,
 r`\Delta x=v_{0x}\Delta t+\frac{a_x\Delta t^2}{2}`,r`\Delta x\approx ${v}\cdot ${h}+\frac{(${a})\cdot ${h}^2}{2}`,r`\Delta x\approx ${f(s.dx)}${m}`)+
 title('Весь заезд')+block(r`x-x_0\approx ${f(s.x-s.start)}${m},\quad S\approx ${f(s.distance)}${m}`)+
 para('Путь складывается из длин участков до и после разворота. Перемещение учитывает знак направления. На любом конце рельса замер завершается.')]
}
