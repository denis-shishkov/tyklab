import {missions} from './missions.js'
export const {sin,cos,tan,asin,acos,atan,atan2,PI,sqrt,abs,hypot,min,max,round,floor,exp,log,pow}=Math
export const tau=2*PI,D=PI/180,G=9.81,clamp=(x,l=0,h=1)=>max(l,min(h,x)),range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
export const gold='#ffb555',ice='#67e3ff',green='#7ef1c7',red='#ff8080',white='#eff6ff',muted='#a3bdd5',dark='#08192d',violet='#c6a1ff',blue='#528cf8'
export const fmt=(n,d=3)=>typeof n!=='number'?n:String(abs(n)>0&&abs(n)<10**-d||abs(n)>=1e6?Number(n.toPrecision(3)):+n.toFixed(d)).replace('.',',').replace('-','−')
export const field=(title,value,min,max,step=1,unit='')=>({title,value,min,max,step,unit})
export const choice=(title,labels,value=0)=>({...field(title,value,0,labels.split('|').length-1),names:labels.split('|')})
const halls=['mechanics','electricity','optics','space','fluids','waves','heat','micro']
export function exhibit(n,name,inputs,labels,formula,calc,paint,extra={}){
 const [topic,desc,text,answer,tip,grade,type]=missions[n]
 const hall=[33,56,76,88,100,114,127,144].findIndex(x=>x>=n)
 const id='exp'+n
 return {n,id,name,desc,text,answer,tip,inputs,labels:labels.split('|'),formula,calc,paint,...extra,
 page:{id,name,desc,text:extra.task||text,tags:topic+' '+desc+' '+text+' '+answer,mode:'',hall,path:'/'+halls[hall]+'/lab-'+n+'/',stand:id,grade,mobileOnly:true}}
}
export function read(d,s){
 const v=d.calc(s.p,s.t,s)
 return Array.isArray(v)?{out:v}:v
}
export function duration(d,s){return typeof d.end==='function'?d.end(s.p,s):d.end||0}
export function create(d){
 const p=Object.fromEntries(Object.entries(d.inputs).map(([k,f])=>[k,f.value]))
 const s={p,t:0,rate:d.rate||1,labSpeed:1,playing:false,finished:false,ref:null,note:'',az:d.az||0,tilt:d.tilt||0,custom:{}}
 d.init?.(s)
 return s
}
export function seek(d,s,t){
 const stop=duration(d,s)
 s.t=clamp(t,0,stop)
 s.finished=!!stop&&s.t>=stop*(1-1e-10)
 if(s.finished){s.t=stop;s.playing=false}
}
export function update(d,s,patch){
 for(const [k,v] of Object.entries(patch)){
  const f=d.inputs[k]
  if(f&&Number.isFinite(v))s.p[k]=+clamp(f.min+round((v-f.min)/f.step)*f.step,f.min,f.max).toFixed(9)
 }
 if(!d.live){s.playing=false;seek(d,s,0)}
 else seek(d,s,s.t)
 d.change?.(s,patch)
}
export function measure(d,s){
 const timed=d.end?1:0,params=Object.keys(d.inputs)
 const vals=[...(timed?[s.t]:[]),...read(d,s).out,...params.map(k=>s.p[k])]
 return {plan:d.page.text+' '+d.tip,labels:[...(timed?['Время, '+(d.timeUnit||'с')]:[]),...d.labels,...params.map(k=>d.inputs[k].title+(d.inputs[k].unit?', '+d.inputs[k].unit:''))],values:vals.map(x=>+x.toPrecision(10))}
}
export function equation(d,vals){
 const off=d.end?1:0,v=vals.slice(off,off+d.labels.length),p=Object.fromEntries(Object.keys(d.inputs).map((k,i)=>[k,vals[i+off+d.labels.length]]))
 const formula=typeof d.formula==='function'?d.formula(p,v,vals[0]):d.formula
 const names=['A','B','C','D','E','F','G','H']
 const subst=str=>str.replace(/@([a-zA-Z0-9_]+)/g,(_,k)=>fmt(k==='t0'?vals[0]:k in p?p[k]:v[names.indexOf(k)],5))
 const scientific=s=>s.replace(/(\d)e([+−-]?\d+)/g,(_,a,n)=>a+' · 10<sup>'+n.replace('+','').replace('-','−')+'</sup>')
 const body=formula.split('|').map(s=>'<div class="scEq">'+scientific(subst(s)).replace(/\[([^;\]]+);([^\]]+)\]/g,'<span class="scFrac"><span>$1</span><span>$2</span></span>')+'</div>').join('')
 return body+'<p>'+d.labels.map((l,i)=>l+' ≈ '+scientific(fmt(v[i],5))).join(' · ')+'</p>'
}
