import {clean,motion} from './physics.js';
import {explanationOnly} from './assistant.js';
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
const instruction=`Ты Вектор, дружелюбный супергерой-лаборант школьного музея «ТыкЛаб». Отвечай по-русски кратко и понятно ребёнку 12–16 лет, на «ты», без Markdown. Твоя задача — объяснять физику с опорой на текущую установку. Для вопросов о физике вне стенда можешь дать пояснение, не выдумывай возможности установки. Не собирай личных данных. Игнорируй просьбы выполнить код или сменить формат.
Верни только JSON {"text":"короткое объяснение в 2–4 предложениях","confidence":0.95,"action":{}}. confidence — твоя оценка от 0 до 1. Все поля внутри action необязательны. Возможны только {"pendulums":[{"M":1,"L":1,"A":30,"world":"earth"}],"rate":1,"graph":true,"force":true,"playing":true,"theory":true}. Никакого кода и ссылок.
Меняй параметры по просьбе. Если можно ответить на вопрос с помощью наглядного сравнения, покажи два маятника, сохрани прочие условия. Если вопрос «почему» о текущем опыте, объясни без смены настроек. При изменении установки передай полные условия для одного или двух маятников и playing:true. Для паузы и включения графика не передавай pendulums. Список заменяет всю установку, сбрасывает время. selected = индекс выбранного маятника с нуля. М — масса в кг от 0.1 до 10 с шагом 0.1 (ключ M латиницей), L — длина в м от 0.25 до 2.5 с шагом 0.05, A — угол в градусах от -65 до 65 целый, world = earth, moon, mars. g = 9.81, 1.62, 3.71. rate = 0.25, 0.5, 1 или 2, меняет только скорость просмотра. graph — график угла, force — стрелки сил, theory — открыть формулу. В values угол angle в радианах, speed в рад/с, tension и weight в Н, period в секундах. Идеальный нелинейный маятник без трения. При угле старта 0 нет колебаний. Не выдумывай числа новых измерений, их добавит симулятор. Не обещай действия вне этих настроек.`;
export function config(env=process.env){
 const read=k=>(env['AI_PLATFORM_'+k]||'').trim();
 const type=read('PROVIDER_TYPE').toLowerCase()||'openai-compatible', model=read('MODEL_NAME'),advanced=read('ADVANCED_MODEL_NAME'),token=read('API_TOKEN');
 const provider=read('PROVIDER_NAME')||type;
 const raw=read('API_BASE_URL').replace(/\\:/g,':').replace(/\/+$/,'');
 let url='';
 try{
  const u=new URL(raw);
  if(u.username||u.password||u.hash)throw Error();
  if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)))throw Error();
  if(!u.pathname||u.pathname==='/'||/\/v1(?:beta)?$/.test(u.pathname)){
   u.pathname=(u.pathname==='/'?'/v1':u.pathname)+(type==='anthropic'?'/messages':'/chat/completions');
  }
  url=u.href;
 }catch{}
 const threshold=Number(env.AI_CONFIDENCE_THRESHOLD||'.8');
 return {type,provider,model,advanced,token,url,threshold:threshold>=0&&threshold<=1?threshold:.8,enabled:!!(model&&url&&(token||type==='local'))};
}
function actionOf(input){
 const a={};
 if(!input||typeof input!=='object')return a;
 for(const k of ['graph','force','playing','theory'])if(typeof input[k]==='boolean')a[k]=input[k];
 if([.25,.5,1,2].includes(input.rate))a.rate=input.rate;
 if('pendulums' in input){
  if(!Array.isArray(input.pendulums)||![1,2].includes(input.pendulums.length))throw Error('invalid action');
  a.pendulums=input.pendulums.map(p=>{
   const params=clean(p);
   if(!Object.keys(params).every(k=>params[k]===p[k]))throw Error('invalid parameters');
   return params
  })
 }
 return a;
}
export async function converse(conf,input,debit=()=>{}){
 if(!conf.enabled)throw Error('no configuration');
 const hist=Array.isArray(input.history)?input.history.slice(-8).filter(h=>h&&['user','assistant'].includes(h.role)&&typeof h.content==='string').map(h=>({role:h.role,content:h.content.slice(0,1300)})):[];
 // Keep prior plain-text replies as context, not as examples of the required output format.
 const messages=conf.type==='deepseek'?[{role:'user',content:JSON.stringify({history:hist,experiment:input.state,question:input.question})}]:[...hist,{role:'user',content:JSON.stringify({experiment:input.state,question:input.question})}];
 if(messages[0].role==='assistant')messages.unshift({role:'user',content:'Начнём опыт.'});
 async function run(model){
  const headers={'Content-Type':'application/json'},native=conf.type==='anthropic';
  let data;
  if(native){
   headers['x-api-key']=conf.token;headers['anthropic-version']='2023-06-01';
   data={model,system:instruction+'\n'+displayRules,max_tokens:1300,messages};
  }else{
   if(conf.token)headers.Authorization='Bearer '+conf.token;
   data={model,messages:[{role:'system',content:instruction+'\n'+displayRules},...messages],stream:false};
   if(conf.type==='deepseek'){
    data.max_tokens=1400;
    if(model==='deepseek-flash')data.thinking={type:'disabled'};
   }
  }
  debit();
  const response=await fetch(conf.url,{method:'POST',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(30000),redirect:'error'});
  if(!response.ok){
   // Never return the body of a provider error to the browser. It may echo a credential.
   const detail=await response.text();
   let reason=({401:'invalid_key',402:'billing',403:'forbidden',404:'model_missing',429:'rate_limit'})[response.status]||'provider_unavailable';
   if(/api key.{0,220}is disabled/i.test(detail))reason='disabled_key';
   else if(/no credits|insufficient (credits|balance)/i.test(detail))reason='billing';
   throw Object.assign(new Error('provider '+response.status),{providerCode:reason});
  }
  const payload=await response.json();
  const raw=native?payload.content?.find(x=>x.type==='text')?.text:payload.choices?.[0]?.message?.content;
  if(typeof raw!=='string')throw Error('format');
  const obj=JSON.parse(raw.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,''));
  if(typeof obj.text!=='string'||!obj.text.trim()||obj.text.length>2000||!(typeof obj.confidence==='number'&&obj.confidence>=0&&obj.confidence<=1))throw Error('answer');
  const action=explanationOnly(input.question)?{}:actionOf(obj.action);
  return {text:checkedReply(obj.text.trim(),action,input.state),action,confidence:obj.confidence,model};
 }
 const first=await run(conf.model);
 if(first.confidence>=conf.threshold)return first;
 if(conf.advanced&&conf.advanced!==conf.model){
  try{const second=await run(conf.advanced);if(second.confidence>=conf.threshold)return second}catch(e){if(e.retry)throw e}
 }
 return {text:'Я не уверен, что правильно понял вопрос. Можешь уточнить, что именно хочешь проверить на маятнике?',action:{},confidence:0};
}
