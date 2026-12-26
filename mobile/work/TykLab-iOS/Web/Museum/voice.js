// Input and output have independent browser support. Never open a microphone
// during setup, replay, navigation or speech synthesis.
export function pronounce(text){
 const units={кг:['килограмм','килограмма','килограммов'],см:['сантиметр','сантиметра','сантиметров'],м:['метр','метра','метров'],с:['секунда','секунды','секунд'],Н:['ньютон','ньютона','ньютонов'],Гц:['герц','герца','герц'],'°':['градус','градуса','градусов'],'%':['процент','процента','процентов']};
 return text.replace(/(\d+(?:[,.]\d+)?)\s*(м\/с²|м\/с|кг|см|м|с|Н|Гц|°|%)(?![а-яА-ЯёЁ/²³])/gu,(_,n,u)=>{
  const fraction=/[,.]/.test(n),last=n%10;
  const form=fraction?1:n%100>=11&&n%100<=14?2:last===1?0:last>=2&&last<=4?1:2;
  const suffix=u==='м/с²'?' в секунду в квадрате':u==='м/с'?' в секунду':'';
  return n+' '+units[suffix?'м':u][form]+suffix
 }).replaceAll('≈',' примерно ').replaceAll('×',' на ').replaceAll('√',' корень из ').replaceAll('²',' в квадрате ').replaceAll('·',', ').replace(/\s+/g,' ').trim()
}
const $=id=>document.getElementById(id);
export function installVoice({sound,locked,send,interrupt}){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 const synth=window.speechSynthesis;
 const canSpeak=!!(synth&&window.SpeechSynthesisUtterance);
 const canHear=!!(Recognition&&window.isSecureContext);
 const button=$('talk'),speak=$('speak'),info=$('voiceInfo'),consent=$('voiceConsent');
 let lastAnswer='',enabled=false,chosen=false,agreed=false,recording,finishVoice,busy=false;
 function message(text=''){info.hidden=!text;info.textContent=text}
 function render(){
  const blocked=locked();
  $('replay').hidden=blocked||!canSpeak||!lastAnswer||!!recording||!!finishVoice||busy;
  $('voiceStop').hidden=!busy&&!recording&&!finishVoice;
  $('showDemo').hidden=busy||!!recording||!!finishVoice||!$('demoList').childElementCount;
  button.hidden=blocked;button.disabled=!canHear||busy&&!recording;
  speak.hidden=blocked;speak.disabled=!canSpeak;
  speak.setAttribute('aria-pressed',String(enabled));
  speak.title=!canSpeak?'Озвучка недоступна':enabled?'Отключить озвучку':'Озвучивать ответы';
  button.title=button.ariaLabel=!canHear?'Голосовой ввод недоступен':recording?'Закончить вопрос':'Задать вопрос голосом';
  button.classList.toggle('listening',!!recording);
  $('assistant').classList.toggle('talking',!!finishVoice||!!recording);
  if(!blocked&&!canHear&&!info.textContent)message('Голосовой ввод недоступен. Напиши вопрос.')
 }
 function cancel(){
  if(consent.open)consent.close();
  if(recording)recording.cancel();
  finishVoice?.(true);
  busy=false;message();render()
 }
 function listen(){
  if(locked()||busy||!canHear||document.hidden)return;
  interrupt();
  if(!chosen&&canSpeak)enabled=true;
  let rec;
  try{rec=new Recognition()}catch{message('Не удалось включить микрофон. Напиши вопрос.');return}
  rec.lang='ru-RU';rec.continuous=false;rec.interimResults=true;
  let timer,final='',ending=false;
  function end(error,abort=false){
   if(recording!==session)return;
   recording=null;clearTimeout(timer);
   if(abort)try{rec.abort()}catch{}
   sound.duck(1);message(error);render();
   if(!error&&final&&!abort&&!locked()&&!document.hidden)send(final)
  }
  const session=recording={
   cancel:()=>end('',true),
   stop(){
    if(ending)return;
    ending=true;clearTimeout(timer);
    timer=setTimeout(()=>end('Не удалось распознать речь. Попробуй ещё раз.',true),4000);
    try{rec.stop()}catch{end('Не удалось завершить запись.',true)}
   }
  };
  rec.onstart=()=>{if(recording===session)message('Слушаю… Скажи вопрос Вектору.')};
  rec.onresult=e=>{
   if(recording!==session)return;
   let draft='';final='';
   for(const result of Array.from(e.results)){
    const part=result[0].transcript.trim();
    if(result.isFinal)final+=' '+part;
    draft+=' '+part
   }
   final=final.trim().slice(0,650);
   message('Слышу'+draft.slice(0,650));
   if(final)session.stop()
  };
  rec.onerror=e=>end(({
   'not-allowed':'Разреши доступ к микрофону в настройках браузера или напиши вопрос.',
   'service-not-allowed':'Распознавание заблокировано браузером. Напиши вопрос.',
   'audio-capture':'Микрофон недоступен. Проверь подключение.',
   'no-speech':'Не расслышал. Попробуй ещё раз.',
   network:'Сервис распознавания недоступен. Проверь сеть или напиши вопрос.'
  })[e.error]||'Не получилось распознать речь. Напиши вопрос.',true);
  rec.onend=()=>end(final?'':'Не расслышал. Попробуй ещё раз.');
  sound.duck(0);message('Подключаю микрофон…');render();
  timer=setTimeout(session.stop,30000);
  try{rec.start()}catch{end('Не удалось запустить микрофон. Напиши вопрос.',true)}
 }
 button.onclick=()=>{
  if(recording)return recording.stop();
  if(!agreed){interrupt();consent.showModal();return}
  listen()
 };
 $('acceptMic').onclick=()=>{agreed=true;consent.close();listen()};
 $('declineMic').onclick=()=>consent.close();
 speak.onclick=()=>{
  chosen=true;enabled=!enabled;
  if(!enabled)finishVoice?.(true);
  message(enabled&&sound.muted()?'Включи общий звук, чтобы услышать Вектора.':'');
  render()
 };
 $('replay').onclick=()=>{
  if(sound.muted()){message('Включи общий звук, чтобы услышать Вектора.');return}
  message();say(lastAnswer,new AbortController().signal,true)
 };
 const audible=()=>enabled&&canSpeak&&!locked()&&!sound.muted()&&!document.hidden;
 async function say(text,signal,replay=false){
  const allowed=()=>replay?canSpeak&&!locked()&&!sound.muted()&&!document.hidden:audible();
  if(!allowed()||signal.aborted)return false;
  const phrases=pronounce(text).match(/.{1,155}(?:[.!?](?=\s|$)|\s|$)|.{1,155}/gu)||[];
  for(const phrase of phrases){
   if(!allowed()||signal.aborted)return false;
   const ok=await new Promise(resolve=>{
    let timer;
    function finish(stop=false,failed=false){
     if(finishVoice!==finish)return;
     finishVoice=null;clearTimeout(timer);signal.removeEventListener('abort',abort);
     if(stop)synth.cancel();
     sound.duck(1);render();
     if(failed)message('Не получилось озвучить ответ. Текст остался в чате.');
     resolve(!stop&&!failed)
    }
    const abort=()=>finish(true);
    finishVoice=finish;signal.addEventListener('abort',abort,{once:true});
    sound.duck(.18);render();
    try{
     const u=new SpeechSynthesisUtterance(phrase.trim());u.lang='ru-RU';u.rate=1.03;
     const russian=synth.getVoices().filter(v=>/^ru([-_]|$)/i.test(v.lang));
     const voice=russian.find(v=>v.localService)||russian[0];
     if(voice)u.voice=voice;
     u.onend=()=>finish();u.onerror=()=>finish(false,true);
     timer=setTimeout(()=>finish(true,true),Math.max(8000,phrase.length*155));
     synth.speak(u)
    }catch{finish(true,true)}
   });
   if(!ok)return false
  }
  return true
 }
 for(const id of ['stageMute','soundMute','level-ui','level-lab'])$(id).addEventListener(id.startsWith('level')?'input':'click',()=>{
  if(sound.muted())finishVoice?.(true)
 });
 $('voiceStop').onclick=interrupt;
 document.addEventListener('keydown',e=>{if(e.key==='Escape')interrupt()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 window.addEventListener('pagehide',interrupt);
 document.addEventListener('click',e=>{if(e.target.closest('#listenWave'))interrupt()},true);
 return {cancel,say,render,remember(text){lastAnswer=text;render()},setBusy(value){busy=value;render()},audible}
}
