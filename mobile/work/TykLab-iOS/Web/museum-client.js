// Appended at build time within the museum router. The parent hosts 3D experiments.
let mobilePaused=false,navDepth=0
const twinModes={'pendulum':0,'tour-collision':1,'free-fall':2,'hooke':3,'newton-acceleration':4}
import {predict} from '../predict.js'
import {neighbours} from '../sequence.js'
import {schoolRoute} from '../learn.js'
function mobilePage(d){
 if(schoolRoute({homePage:d===home,params,byId,go:(dest,search)=>{address(dest||home,search);route()}})){
  page='school'
  document.body.dataset.page=page
 }
 predict(d,$('vectorForecast'),participating())
 neighbours(d,byId,$('labNeighbours'))
 const twin=participating()?null:twinModes[d.id]
 $('onlineGuide').hidden=participating()||!!d.mobileOnly
 $('labTwin').hidden=twin==null
 $('labTwin').onclick=()=>leave(twin)
 $('onlineGuide').onclick=()=>parent.postMessage({lab:'online',path:currentPage.path},'*')
}
function freezeMuseum(){
 interrupt();sound.leave()
 mobilePaused=true
 if(s?.playing){s.playing=false;refresh(false)}
 last=performance.now()
 if(document.activeElement?.blur)document.activeElement.blur()
}
function leave(index){
 freezeMuseum()
 parent.postMessage({lab:'close',index},'*')
}
$('native3d').onclick=()=>leave()
document.addEventListener('click',e=>{
 if(e.target.id==='imFile'&&window.webkit?.messageHandlers?.slideLab){
  e.preventDefault()
  parent.postMessage({lab:'pickSlide'},'*')
 }
},true)
function museumBack(){
 if($('fCalc')?.open){$('fCalc').close();return}
 if($('clearReport')?.open){$('clearReport').close();return}
 if($('dialog').open){$('dialog').close();return}
 if(inst.classList.contains('full')){inst.classList.remove('full');full();return}
 if(navDepth>0){history.back();return}
 if(page!=='home'){address(home,'',true);route();return}
 leave()
}
addEventListener('message',e=>{
 if(e.source!==parent)return
 const cmd=e.data?.lab
 if(cmd==='back')museumBack()
 if(cmd==='slideData'&&$('imFile')){
  const slide=e.data.slide
  try{
   const bytes=Uint8Array.from(atob(slide.data),c=>c.charCodeAt(0))
   const transfer=new DataTransfer()
   transfer.items.add(new File([bytes],'slide',{type:slide.type}))
   $('imFile').files=transfer.files
   $('imFile').dispatchEvent(new Event('change'))
  }catch{if($('imError')){$('imError').textContent='Выбери PNG, JPEG или WebP до 15 МБ.';$('imError').hidden=false}}
 }
 if(cmd==='hide')freezeMuseum()
 if(cmd==='pause'){freezeMuseum();mobilePaused=false}
 if(cmd==='show'){
  sound.restore();mobilePaused=false;last=performance.now();lastHero=0
  if(e.data.id==='five'){address(home,'?school=BY8-five');route();return}
  if(e.data.id==='school'){$('schoolTab').click();return}
  const d=byId.get(e.data.id)
  if(d&&d!==currentPage){address(d);route()}
  else requestAnimationFrame(paint)
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog').open&&!inst.classList.contains('full'))museumBack()},true)
route()
requestAnimationFrame(frame)
parent.postMessage({lab:'ready'},'*')
