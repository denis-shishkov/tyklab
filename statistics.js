// Public landing pages only. This module is never imported by the school app or the museum WebView.
;(()=>{
 if(location.origin!=='https://tyklab.ru'||self!==top)return
 const footer=document.querySelector('footer')
 if(!footer||document.getElementById('visitChoice'))return
 const eligible=()=>['/','/about/','/android/','/five/'].includes(location.pathname)
 const host='https://www.tyklab.ru'
 // Always ask again in a new document. No shared "adult device" flag on a family tablet.
 let frame=null
 const style=document.createElement('style')
 style.textContent=`
 footer.wrap{flex-wrap:wrap}
 #visitChoice,#visitDialog button{font:600 14px/1.45 system-ui;color:#a6e5f7;border:1px solid #39536d;border-radius:12px;padding:10px 14px;cursor:pointer;background:#14283f}
 #visitChoice{font-size:13px;padding:8px 11px}
 #visitDialog{position:fixed;inset:0;margin:auto;padding:21px;max-width:min(460px,92vw);box-sizing:border-box;max-height:88dvh;overflow:auto;background:#101f33;border:1px solid #335675;border-radius:20px;color:#eff8ff;text-align:left;font:16px/1.5 system-ui}
 #visitDialog::backdrop{background:#020a19cc}
 #visitDialog h2{color:#fff;font-size:21px;margin:0 0 12px}
 #visitDialog p{margin:12px 0;color:#d4e5f7;font-size:15px}
 #visitDialog a{display:inline;color:#9ce7ff;text-decoration:underline}
 #visitDialog button{margin:5px 0;width:100%;min-height:44px}
 `
 document.head.append(style)
 footer.insertAdjacentHTML('beforeend','<button id="visitChoice" type="button">Статистика сайта · выкл.</button>')
 const choice=document.getElementById('visitChoice')
 const dialog=document.createElement('dialog')
 dialog.id='visitDialog'
 dialog.setAttribute('aria-labelledby','visitTitle')
 document.body.append(dialog)
 function stop(){
  frame?.remove();frame=null
  choice.textContent='Статистика сайта · выкл.'
 }
 function allow(){
  if(frame)return
  frame=document.createElement('iframe')
  frame.title='Статистика посещения'
  frame.hidden=true
  frame.referrerPolicy='no-referrer'
  frame.setAttribute('sandbox','allow-scripts allow-same-origin')
  const page=location.pathname
  if(!eligible()){frame=null;return}
  frame.addEventListener('load',()=>frame?.contentWindow?.postMessage({visit:page},host),{once:true})
  frame.src=host+'/_adult-stats/'
  document.body.append(frame)
  choice.textContent='Статистика сайта · разрешена'
 }
 choice.onclick=()=>{
  dialog.innerHTML='<h2 id="visitTitle">Статистика для взрослых</h2>'+
   '<p>По умолчанию выключена. Если вам уже исполнилось 18 лет, вы можете разрешить один учёт просмотра этой страницы.</p>'+
   '<p>Google Analytics и Яндекс Метрика получат адрес раздела без параметров, IP-адрес при подключении и сведения о браузере и устройстве. Сервисы могут использовать cookies. Запись экрана, ответы, отчёты и переписка с Вектором сюда не входят.</p>'+
   '<p>Разрешение действует до ухода со страницы. Его можно отозвать здесь. Уже отправленный просмотр останется в статистике. Опыты доступны при любом выборе.</p>'+
   '<p>Политики <a href="https://policies.google.com/privacy?hl=ru" target="_blank" rel="noopener noreferrer">Google</a> и <a href="https://yandex.ru/legal/confidential/ru/" target="_blank" rel="noopener noreferrer">Яндекса</a></p>'+
   '<button type="button" id="visitNo">'+(frame?'Отключить':'Оставить выключенной')+'</button>'+
   '<button type="button" id="visitYes">'+(frame?'Закрыть':'Мне есть 18 лет · разрешить')+'</button>'
  dialog.querySelector('#visitNo').onclick=()=>{stop();dialog.close()}
  dialog.querySelector('#visitYes').onclick=()=>{allow();dialog.close()}
  dialog.showModal()
 }
 window.addEventListener('pagehide',stop)
 function route(){
  stop()
  if(dialog.open)dialog.close()
  choice.hidden=!eligible()
 }
 route()
 window.addEventListener('tyklab-navigation',route)
 window.addEventListener('popstate',route)
 window.addEventListener('hashchange',stop)
 document.addEventListener('click',e=>{if(e.target.closest('a[href]'))stop()},true)
})()
