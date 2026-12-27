import {exportNotebook} from './report-host.js'
const $=id=>document.getElementById(id)
export function mountMuseum({stop,choose}){
 const panel=$('museumPanel'),wait=$('museumWait')
 let frame,ready=false,intended,timer
 function post(lab,id){frame?.contentWindow?.postMessage({lab,id},'*')}
 function close(){
  panel.hidden=true
  document.querySelectorAll('body>header,body>main').forEach(el=>el.inert=false)
  post('hide')
  $('museumOpen').focus({preventScroll:true})
 }
 function open(id){
  stop()
  if($('modal').open)$('modal').close()
  intended=id
  panel.hidden=false
  document.querySelectorAll('body>header,body>main').forEach(el=>el.inert=true)
  if(!frame){
   wait.hidden=false
   frame=document.createElement('iframe')
   frame.title='Музей ТыкЛаб'
   frame.src='Museum.html'
   panel.prepend(frame)
   timer=setTimeout(()=>{if(!ready)$('waitText').textContent='Не удалось открыть музей. Вернись в 3D и попробуй снова.'},15000)
  }
  if(ready)post('show',id)
 }
 $('exitMuseum').onclick=()=>{if(!ready){clearTimeout(timer);frame.remove();frame=null}close()}
 $('museumOpen').onclick=()=>open()
 window.receiveSlide=slide=>{if(!panel.hidden)frame?.contentWindow?.postMessage({lab:'slideData',slide},'*')}
 addEventListener('message',({source,data})=>{
  if(source!==frame?.contentWindow||!data?.lab)return
  if(data.lab==='video20'){
   if(!panel.hidden&&typeof data.clip==='string'&&Number.isInteger(data.start))
    window.webkit?.messageHandlers?.videoLab?.postMessage(data.clip+'-'+data.start)
   return
  }
  if(data.lab==='ready'){
   clearTimeout(timer);ready=true;wait.hidden=true
   if(!panel.hidden)post('show',intended)
   else post('hide')
   return
  }
  if(panel.hidden)return
  if(data.lab==='pickSlide')window.webkit?.messageHandlers?.slideLab?.postMessage('pick')
  if(data.lab==='close'){
   close()
   if(Number.isInteger(data.index)&&data.index>=0&&data.index<5)choose(data.index)
  }
  if(data.lab==='online'&&/^\/(?:[a-z0-9-]+\/)+$/.test(data.path)){
   const url='https://tyklab.ru'+data.path
   if(window.LabShare)window.LabShare.online(url)
   else if(window.webkit?.messageHandlers?.onlineLab)window.webkit.messageHandlers.onlineLab.postMessage(url)
   else window.open(url,'_blank','noopener')
  }
  if(data.lab==='csv'&&typeof data.csv==='string'&&data.csv.startsWith('\ufeff"Участник на устройстве"')&&data.csv.length<2000000){
   if(window.LabShare)window.LabShare.csv(data.csv)
   else if(window.webkit?.messageHandlers?.reportLab)window.webkit.messageHandlers.reportLab.postMessage(data.csv)
   else{
    const link=document.createElement('a')
    link.download='TykLab.csv'
    link.href=URL.createObjectURL(new Blob([data.csv],{type:'text/csv;charset=utf-8'}))
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   }
  }
  if(data.lab==='notebook')exportNotebook(data)
  if(data.lab==='photo'&&typeof data.png==='string'&&data.png.startsWith('data:image/png;base64,')&&data.png.length<12000000){
   if(window.LabShare)window.LabShare.photo(data.png.slice(22))
   else if(window.webkit?.messageHandlers?.photoLab)window.webkit.messageHandlers.photoLab.postMessage(data.png.slice(22))
   else{const a=document.createElement('a');a.download='tyklab.png';a.href=data.png;a.click()}
  }
 })
 addEventListener('labpause',()=>{if(!panel.hidden)post('pause')})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!panel.hidden)post('pause')})
 window.backMuseum=()=>{if(panel.hidden)return false;if(!ready)$('exitMuseum').click();else post('back');return true}
 return open
}
