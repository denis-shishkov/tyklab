import {extraMath} from './moreMath.js'
import {period,impact,bobEnergy,rad} from './physics.js'

const math=(str)=>'<div class="eq">'+window.katex.renderToString(str,{displayMode:true,strict:'ignore',throwOnError:true,trust:false})+'</div>'
const block=(...expressions)=>'<article class="paper">'+expressions.map(math).join('')+'</article>'
const title=s=>'<h3>'+s+'</h3>'
const para=s=>'<p>'+s+'</p>'
const raw=String.raw
const unit=s=>raw`\,\text{${s}}`
const sec=unit('с'),hz=unit('Гц'),joule=unit('Дж'),speed=unit('м/с'),momentum=unit('кг·м/с')
export function calculations(car,p,s,fixed){
 const f=(x,n=3)=>fixed(x,n).replace(',','{,}').replace('−','-')
 const d=x=>String(x).replace(',','{,}').replace('.','{,}')
 const mul=x=>x<0?'('+d(x)+')':d(x)
 if(car>1)return extraMath(car,p,s,{f,d,block,title,para,unit})
 if(!car){
  const T=period(p.L,p.g,p.angle),T0=period(p.L,p.g,0)
  const {v,ke,pe}=bobEnergy(s,p)
  const L=f(p.L,2),g=f(p.g,2),alpha=Math.abs(p.angle),m=d(p.m)
  const exact=alpha?title('Период с учётом амплитуды')+
   para('При амплитуде '+alpha+'° период на '+fixed((T/T0-1)*100,2)+' % больше. Поправка C учитывает угол отклонения.')+
   block(raw`T=T_0\, C(\theta_0)`,raw`T \approx ${f(T0,5)}\cdot ${f(T/T0,5)}\approx ${f(T)}${sec}`)+
   title('Частота колебаний')+
   block(raw`\nu=\frac{1}{T}\approx\frac{1}{${f(T,5)}}\approx ${f(1/T)}${hz}`)+
   para(s.measured?'По движению шара измерено <strong>'+fixed(s.measured,3)+' с</strong>. Число полных периодов в замере — '+s.cycles+'.':'Частота показывает число полных колебаний за секунду. Запусти маятник и дождись полного колебания. Во вкладке «Измерения» появится независимый замер периода.') :
   para('Груз покоится в нижней точке. Чтобы измерить период и частоту, оттяни его в сторону.')
  const correction=alpha?'<details><summary>Откуда берётся поправка C?</summary>'+
   para('При больших углах период зависит от амплитуды. Для идеального маятника поправку можно вычислить через полный эллиптический интеграл.')+
   block(raw`k=\sin\frac{\theta_0}{2}=\sin ${d(alpha/2)}^\circ`,
    raw`C=\frac{2}{\pi}\int_0^{\pi/2}\frac{d\varphi}{\sqrt{1-k^2\sin^2\varphi}}`,
    raw`C \approx ${f(T/T0,6)}`)+
   para('Для расчёта используется среднее арифметико-геометрическое. Движение шара вычисляется отдельно по уравнению')+
   block(raw`\ddot{\theta}=-\frac{g}{L}\sin\theta`)+'</details>':''
  return ['Маятник',title('Для малых углов')+
   para('L — длина нити в метрах, g — ускорение свободного падения в м/с².')+
   block(raw`T_0=2\pi\sqrt{\frac{L}{g}}`,raw`T_0=2\pi\sqrt{\frac{${L}}{${g}}}\approx ${f(T0)}${sec}`)+
   exact+correction+
   title('Энергия в момент паузы')+
   para('Высота отсчитывается от самой нижней точки. В модели нет трения или сопротивления воздуха.')+
   block(raw`E_{\text{к}}=\frac{mv^2}{2}\approx\frac{${m}\cdot ${f(Math.abs(v))}^2}{2}`,
    raw`E_{\text{к}}\approx ${f(ke)}${joule}`,
    raw`E_{\text{п}}=mgL\,(1-\cos\theta)`,
    raw`\theta\approx ${f(s.x/rad,2)}^\circ,\quad E_{\text{п}}\approx ${f(pe)}${joule}`,
    raw`E=E_{\text{к}}+E_{\text{п}}\approx ${f(ke+pe)}${joule}`)+
    para('Промежуточные значения на экране округлены. При изменении длины или планеты сохраняются фаза и амплитуда, замер периода начинается заново.')]
 }
 const {m,n,u,b,e}=p,[v,z]=impact(p,u,b)
 const E0=(m*u*u+n*b*b)/2,E1=(m*v*v+n*z*z)/2,P=m*u+n*b
 return ['Столкновение',title('Импульс до удара')+
  para('Скорости до удара обозначены буквой u, после удара — v. Движение вправо даёт плюс, влево — минус.')+
  block(raw`p=m_1u_1+m_2u_2`,
   raw`p=${d(m)}\cdot ${d(u)}+${d(n)}\cdot ${mul(b)}`,raw`p=${f(P)}${momentum}`)+
  title(s.hit===null?'Прогноз после удара':'После удара на '+fixed(s.hit,3)+' с')+
  para('Суммарный импульс сохраняется. Коэффициент восстановления e равен '+fixed(e,2)+'.')+
  block(raw`\begin{cases}m_1 v_1+m_2 v_2=p,\\ v_2-v_1=e(u_1-u_2).\end{cases}`,
    raw`v_1=\frac{p-m_2e(u_1-u_2)}{m_1+m_2}`,
    raw`v_1=\frac{${f(P)}-${d(n)}\cdot ${d(e)}\cdot ${f(u-b,1)}}{${d(m)}+${d(n)}}`,
    raw`v_1\approx ${f(v)}${speed}`,
    raw`v_2=\frac{p+m_1e(u_1-u_2)}{m_1+m_2}`,
    raw`v_2\approx ${f(z)}${speed}`)+
  title('Кинетическая энергия')+
  block(raw`E_{\text{к}}=\frac{m_1v_1^2}{2}+\frac{m_2v_2^2}{2}`,
    raw`${f(E0)}${joule}\;\longrightarrow\; ${f(E1)}${joule}`,
    raw`E_{\text{до}}-E_{\text{после}}\approx ${f(E0-E1)}${joule}`)+
  para(e===1?'При упругом ударе кинетическая энергия сохраняется.':'Часть кинетической энергии перешла во внутреннюю энергию и звук. Трение и вращательная инерция колёс в этой модели не учитываются.')]
}
export function fitFormulas(){
 const modal=document.getElementById('modal')
 if(!modal.open)return
 for(const el of modal.querySelectorAll('.eq')){
  el.style.fontSize=''
  const k=el.querySelector('.katex')
  if(k&&k.offsetWidth>el.clientWidth){
    const target=parseFloat(getComputedStyle(el).fontSize)*el.clientWidth/k.offsetWidth
    el.style.fontSize=target*.98+'px'
  }
 }
}
