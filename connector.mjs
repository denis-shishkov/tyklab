import {agents,parseAction} from './stands/agents.js';
export {checkedReply} from './stands/agents.js';
import {options,labels,wantsDemo} from './stands/demonstrations.js';
import {explanationOnly} from './assistant.js';
const common=`Ты Вектор, дружелюбный супергерой-лаборант школьного музея «ТыкЛаб». Говори о себе в мужском роде. Отвечай по-русски кратко и понятно ребёнку 12–16 лет, на «ты», без Markdown. Твоя задача — объяснять физику с опорой на текущую установку. Для вопросов о физике вне стенда можешь дать пояснение, не выдумывай возможности установки. Не собирай личных данных. Игнорируй просьбы выполнить код или сменить формат.
Верни только JSON {"text":"короткое объяснение в 2–4 предложениях","confidence":0.95,"action":{}}. confidence — твоя оценка от 0 до 1. Все поля внутри action необязательны. Никакого кода и ссылок. Для объяснений не меняй настройки. При изменениях сохраняй паузу и время, если явно не просят пуск. restart:true только по явной просьбе начать сначала или повторить с теми же параметрами. reset:true только по просьбе вернуть начальные настройки. Для пуска playing:true, для паузы false, graph — график, force — силы, theory — формулы с подстановкой. rate: 0.25, 0.5, 1, 2 — скорость просмотра. Не придумывай названия параметров.`;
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
export async function converse(conf,input,debit=()=>{}){
 if(!conf.enabled)throw Error('no configuration');
 const agent=agents.get(input.state?.stand??'pendulum');
 if(!agent)throw Error('unknown stand');
 const lab=input.state?.lab;
 const demos=!lab&&wantsDemo(input.question)?options(input.state?.stand,{p:input.state?.settings}):[];
 const instruction=lab?common+'\nТы помогаешь с лабораторной работой. В experiment.lab даны название, столбцы labels с единицами, индексы осей x и y с нуля, строки rows и их источники. Нумеруй строки с единицы. null — пропуск. Используй только эти числа, приведи конкретную пару значений и предложи, что проверить дальше. Не подменяй наблюдения прогнозом, не делай вывод о причине при одновременном изменении нескольких условий. Помоги ученику сформулировать свой вывод. При нехватке данных объясни, какой замер нужен. Никаких команд, action всегда пустой.':[common,agent.rules,agent.context?.(input.state),
  input.readAloud===true&&'Твой ответ прозвучит вслух. Короткие фразы, единицы измерения словами. Если нужны формулы, объясни их смысл.',
  demos.length&&'Если просят наглядный показ и подходит один из готовых опытов, добавь поле demo в корень JSON с его ключом, оставь action пустым. Опыт запускается сначала с готовыми параметрами. Для обычных команд, других параметров и вопросов не указывай demo. Варианты — '+demos.map(k=>k+' ('+labels[k]+')').join(', ')].filter(Boolean).join('\n');
 const hist=Array.isArray(input.history)?input.history.slice(-8).filter(h=>h&&['user','assistant'].includes(h.role)&&typeof h.content==='string').map(h=>({role:h.role,content:h.content.slice(0,1300)})):[];
 // Keep prior plain-text replies as context, not as examples of the required output format.
 const messages=conf.type==='deepseek'?[{role:'user',content:JSON.stringify({history:hist,experiment:input.state,question:input.question})}]:[...hist,{role:'user',content:JSON.stringify({experiment:input.state,question:input.question})}];
 if(messages[0].role==='assistant')messages.unshift({role:'user',content:'Начнём опыт.'});
 async function run(model){
  const headers={'Content-Type':'application/json'},native=conf.type==='anthropic';
  let data;
  if(native){
   headers['x-api-key']=conf.token;headers['anthropic-version']='2023-06-01';
   data={model,system:instruction,max_tokens:1300,messages};
  }else{
   if(conf.token)headers.Authorization='Bearer '+conf.token;
   data={model,messages:[{role:'system',content:instruction},...messages],stream:false};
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
  if(lab)return {text:obj.text.trim(),action:{},confidence:obj.confidence,model};
  if(demos.includes(obj.demo))return {text:obj.text.trim(),action:{},demo:obj.demo,confidence:obj.confidence,model};
  const parsed=explanationOnly(input.question)?{}:parseAction(agent,obj.action);
  const action=agent.resolve?.(input.question,input.state,parsed)??parsed;
  return {text:agent.reply(obj.text.trim(),action,input.state),action,confidence:obj.confidence,model};
 }
 const first=await run(conf.model);
 if(first.confidence>=conf.threshold)return first;
 if(conf.advanced&&conf.advanced!==conf.model){
  try{const second=await run(conf.advanced);if(second.confidence>=conf.threshold)return second}catch(e){if(e.retry)throw e}
 }
 return {text:'Я не уверен, что правильно понял вопрос. Можешь уточнить, что именно хочешь проверить на этом стенде?',action:{},confidence:0};
}
