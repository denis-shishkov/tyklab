import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {config,converse} from './connector.mjs';
import {parseEnv} from 'node:util';
import {isIP} from 'node:net';
import {quota} from './quota.mjs';
import {origin,byPath,pages,home,savedPage,pageTitle,reading} from './stands/pages.js';
// The downloadable build is self-contained. On the site, serve its heavy
// assets once and leave just the page-specific content in each HTML response.
function splitBundle(source,assets){
 function asset(data,ext,type){
  const hash=createHash('sha256').update(data).digest('hex').slice(0,20);
  const path='/assets/'+hash+'.'+ext;
  assets.set(path,{data,type,immutable:true});return path
 }
 function extract(tag){
  const i=source.indexOf('<'+tag+'>'),j=source.indexOf('</'+tag+'>',i);
  if(i<0||j<0)throw Error('Missing '+tag+' in built page');
  const body=source.slice(i+tag.length+2,j);
  source=source.slice(0,i)+'<!--'+tag+'-->'+source.slice(j+tag.length+3);
  return body
 }
 const css=extract('style').replace(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g,(_,data)=>asset(Buffer.from(data,'base64'),'png','image/png'));
 const js=extract('script');
 const style=asset(Buffer.from(css),'css','text/css; charset=utf-8');
 const script=asset(Buffer.from(js),'js','text/javascript; charset=utf-8');
 return source.replace('<!--style-->','<link rel="stylesheet" href="'+style+'">')
  .replace('<!--script-->','<script src="'+script+'"></script>')
}
function render(template,page){
 const meta='<title>'+pageTitle(page)+'</title><meta name="description" content="'+page.desc+'">'+
  '<meta name="robots" content="'+(page===savedPage?'noindex':'index,follow')+'"><link rel="canonical" href="'+origin+page.path+'">';
 let doc=template.replace(/<main class="wrap" id="(home|saved)"( hidden)?>[\s\S]*?<\/main>/g,(block,id)=>{
  const active=page.id===id;
  return active?block.replace(' hidden>','>'):block.replace('id="'+id+'">','id="'+id+'" hidden>').replace('<h1>','<h2>').replace('</h1>','</h2>')
 });
 return Buffer.from(doc.replace(/<title>.*?<link rel="canonical">/,()=>meta)
  .replace('<section id="reading" class="wrap"></section>',()=>'<section id="reading" class="wrap">'+reading(page)+'</section>'))
}
export function server(conf,options={}){
 const html=readFileSync(new URL('./index.html',import.meta.url));
 const assets=new Map();
 const template=splitBundle(html.toString(),assets);
 const files=[...assets.keys()];
 assets.set('/robots.txt',{type:'text/plain; charset=utf-8',data:Buffer.from('User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')});
 assets.set('/sitemap.xml',{type:'application/xml; charset=utf-8',data:Buffer.from('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.filter(p=>p!==savedPage).map(p=>'<url><loc>'+origin+p.path+'</loc></url>').join('')+'</urlset>')});
 const fingerprint=createHash('sha256').update(html);
 for(const [name,type] of Object.entries({'manifest.webmanifest':'application/manifest+json','icon-192.png':'image/png','icon-180.png':'image/png','icon-512.png':'image/png','sw.js':'text/javascript'})){
  let data=readFileSync(new URL('./pwa/'+name,import.meta.url));
  fingerprint.update(data);
  if(name==='sw.js')data=Buffer.from(data.toString().replace('__BUILD__',fingerprint.digest('hex').slice(0,20)).replace('__PAGES__',JSON.stringify([...byPath.keys()])).replace('__FILES__',JSON.stringify(files)));
  assets.set('/'+name,{data,type})
 }
 const prod=options.public===true;
 const budget=quota(options.file,options.minute,options.day);
 let active=0;
 const app=createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control','no-store');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src blob:; worker-src 'self'; frame-src https://www.tyklab.ru/_adult-stats/; manifest-src 'self'; font-src data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  function end(status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data))}
  const host=req.headers.host;
  if(req.url==='/healthz'&&req.method==='GET')return end(200,{ok:true});
  if(prod?host!=='tyklab.ru':!['127.0.0.1:','localhost:'].some(h=>host===h+req.socket.localPort))return end(403,{});
  if(['HEAD','GET'].includes(req.method)){
   const path=req.url.split('?')[0],page=byPath.get(path);
   if(page){
    const data=render(template,page);
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':data.length});return res.end(data)
   }
   const redirect=path==='/index.html'?home:byPath.get(path+'/');
   if(redirect){
    res.writeHead(308,{Location:redirect.path+req.url.slice(path.length)});return res.end()
   }
  }
  if(['HEAD','GET'].includes(req.method)&&assets.has(req.url)){
   const {data,type,immutable}=assets.get(req.url);
   if(immutable)res.setHeader('Cache-Control','public, max-age=31536000, immutable');
   res.writeHead(200,{'Content-Type':type,'Content-Length':data.length});return res.end(data)
  }
  const current=typeof conf==='function'?conf():conf;
  if(req.method==='GET'&&req.url==='/api/status')return end(200,{enabled:current.enabled,provider:current.provider});
  if(req.method!=='POST'||req.url!=='/api/ask')return end(404,{});
  if(req.headers.origin!==(prod?'https://':'http://')+host||req.headers['content-type']?.split(';')[0]!=='application/json')return end(403,{});
  // Only the edge proxy connects to the private service. It overwrites X-Real-IP.
  const ip=prod?req.headers['x-real-ip']:req.socket.remoteAddress;
  if(!ip||!isIP(ip))return end(403,{});
  if(!current.enabled)return end(503,{});
  let body;
  try{
   let raw='';req.setEncoding('utf8');
   for await(const part of req){raw+=part;if(raw.length>20000)return end(413,{})}
   body=JSON.parse(raw);
   if(typeof body.question!=='string'||body.question.length>650||!body.question.trim())throw Error();
  }catch{return end(400,{})}
  if(active>=8)return end(503,{error:'busy'});
  active++;
  try{
   const debit=()=>{
    const retry=budget.take(ip);
    if(retry)throw Object.assign(Error('quota'),{retry});
   };
   end(200,await converse(current,body,debit));
  }catch(e){
   if(e.retry){res.setHeader('Retry-After',e.retry);return end(429,{error:'ip_limit',retry:e.retry})}
   end(502,{error:e.providerCode||(e.name==='TimeoutError'?'timeout':'provider_unavailable')})
  }finally{active--}
 });
 app.once('close',()=>budget.close());
 return app;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const env=fileURLToPath(new URL('./.env',import.meta.url));
 function read(){try{return {...(existsSync(env)?parseEnv(readFileSync(env,'utf8')):{}),...process.env}}catch{return process.env}}
 const prod=process.env.TYKLAB_PUBLIC==='1';
 const settings=read(),port=Number(settings.PORT||4318);
 if(prod)settings.AI_PLATFORM_API_TOKEN=readFileSync('/run/secrets/deepseek','utf8').trim();
 const conf=config(settings);
 if(prod&&!conf.enabled)throw Error('Missing DeepSeek configuration');
 const app=server(prod?conf:()=>config(read()),{public:prod,file:prod?'/data/quota.sqlite':':memory:',minute:Number(settings.AI_PER_MINUTE||10),day:Number(settings.AI_PER_DAY||100)});
 app.on('error',e=>{console.error(e.code==='EADDRINUSE'?'Порт занят. Выбери другой PORT в .env.':'Не удалось запустить музей.');process.exitCode=1});
 app.listen(port,prod?'0.0.0.0':'127.0.0.1',()=>console.log('ТыкЛаб   '+(prod?'https://tyklab.ru':'http://127.0.0.1:'+app.address().port)+'\nВектор   '+(conf.enabled?conf.provider:'Локальный режим')));
}
