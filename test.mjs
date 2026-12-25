import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {config,converse,checkedReply} from './connector.mjs';
import {server} from './server.mjs';
import {motion,example,rad} from './physics.js';
import {local} from './assistant.js';
import {quota} from './quota.mjs';
import {mkdtempSync,rmSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request} from 'node:http';
const p=example(),input={question:'Сравни Землю и Луну',state:{pendulums:[p]},history:[]};
test('Периоды в ответе считаются по новым параметрам. Сантиметры и м/с остаются в тексте',()=>{
 const action={pendulums:[p,{...p,world:'moon',L:.5}]};
 assert.equal(checkedReply('Вторая нить 50 см. Период 2,51 с против 2,04 с. График включён.',action,input.state),'Вторая нить 50 см. График включён.');
 assert.equal(checkedReply('А — PERIOD_A, Б — PERIOD_B. Ускорение 1,62 м/с².',action,input.state),'А — 2,04 с, Б — 3,55 с. Ускорение 1,62 м/с².');
 assert.equal(checkedReply('Период PERIOD_A.',{},input.state),'Период 2,04 с.');
});
test('Период, частота и сохранение энергии для трёх планет',()=>{
 const normal=motion(p);
 assert(Math.abs(normal.T-2.04099)<.0001);
 assert.equal(motion({...p,M:10}).T,normal.T);
 assert.equal(motion({...p,L:2}).T,2*motion({...p,L:.5}).T);
 for(const world of ['earth','moon','mars'])for(const L of [.25,1,2.5])for(const A of [-65,0,10,30,65]){
  const m=motion({...p,world,A,L});
  assert(Math.abs(m.at(m.T/4).angle)<1e-8);
  assert(Math.abs(m.at(m.T/2).angle+A*rad)<1e-8);
  assert(Math.abs(m.at(m.T*100).angle-A*rad)<1e-8);
  for(let i=0;i<100;i++){
   const {angle,speed,tension}=m.at(i*.011);
   assert(tension>0);
   assert(Math.abs(.5*(L*speed)**2+m.g*L*(Math.cos(A*rad)-Math.cos(angle)))<.0004)
  }
 }
});
test('Локальные команды',()=>{
 const a=q=>local(q,{p:[p],active:0}).action;
 assert.equal(a('Поставь длину 1,5 м').pendulums[0].L,1.5);
 assert.equal(a('Сравни Землю и Луну').pendulums[1].world,'moon');
 assert.equal(a('Сравни массы').pendulums[1].M,10);
 assert.equal(a('Замедли время').rate,.25);
 assert.equal(a('Покажи силы').force,true);
 assert.equal(a('сравни два угла').pendulums[1].A,65)
});
test('Локальное объяснение не должно запустить другой опыт',()=>{
 const pair=[p,{...p,world:'moon'}];
 const answer=local('Почему второй отстаёт? Объясни простыми словами, опыт не меняй.',{p:pair,m:pair.map(motion),active:1});
 assert.deepEqual(answer.action,{});assert.match(answer.text,/2,46/);
});
async function listen(s){await new Promise(r=>s.listen(0,'127.0.0.1',r));return 'http://127.0.0.1:'+s.address().port}
test('Оба скользящих интервала и изоляция IP сохраняются после перезапуска',()=>{
 const folder=mkdtempSync(join(tmpdir(),'tyklab-')),file=join(folder,'quota.sqlite');
 let q=quota(file,10,100);
 try{
  for(let m=0;m<10;m++){
   for(let j=0;j<10;j++)assert.equal(q.take('192.0.2.1',m*60000),0);
   assert(q.take('192.0.2.1',m*60000+1000)>=59);
  }
  q.close();q=quota(file,10,100);
  assert.equal(q.take('192.0.2.1',600000),85800);
  assert.equal(q.take('192.0.2.2',600000),0);
  assert.equal(q.take('192.0.2.1',86400000),0)
 }finally{q.close();rmSync(file);rmdirSync(folder)}
});
test('Production IP quota, fallback billing, proxy headers and Retry-After',async()=>{
 let calls=0;
 const mock=createServer((req,res)=>{
  calls++;req.resume();
  const content=JSON.stringify({confidence:calls===1?.2:1,action:{},text:'Готово'});
  res.end(JSON.stringify({choices:[{message:{content}}]}));
 });
 const url=await listen(mock);
 const api=server({enabled:true,model:'flash',advanced:'pro',url,threshold:.8},{public:true,minute:2});
 const target=await listen(api);
 function ask(ip,xff){
  return new Promise((ok,fail)=>{
   const headers={host:'tyklab.ru',origin:'https://tyklab.ru','content-type':'application/json','x-forwarded-for':xff};
   if(ip)headers['x-real-ip']=ip;
   const req=request(target+'/api/ask',{method:'POST',headers},res=>{res.resume();ok(res)});
   req.on('error',fail);req.end(JSON.stringify(input));
  })
 }
 try{
  assert.equal((await ask(null,'203.0.113.1')).statusCode,403);
  assert.equal((await ask('192.0.2.1','203.0.113.1')).statusCode,200);assert.equal(calls,2);
  const blocked=await ask('192.0.2.1','203.0.113.2');
  assert.equal(blocked.statusCode,429);assert(Number(blocked.headers['retry-after'])>0);assert.equal(calls,2);
  assert.equal((await ask('192.0.2.2','203.0.113.1')).statusCode,200);assert.equal(calls,3);
 }finally{api.close();mock.close()}
});
test('Проверка двух протоколов, порога уверенности, закрытых маршрутов и неверных команд',async()=>{
 const calls=[];let bad=false,disabled=false;
 const mock=createServer(async(req,res)=>{
  let body='';for await(const chunk of req)body+=chunk;
  const data=JSON.parse(body),native=req.url==='/v1/messages';
  if(disabled){res.writeHead(403);res.end(JSON.stringify({error:'The API key test-only is disabled and cannot be used'}));return}
  calls.push([data.model,req.url,native?req.headers['x-api-key']:req.headers.authorization]);
  const json=JSON.stringify({confidence:data.model==='fast'?.5:.91,text:'Сравни периоды.',action:{pendulums:[p,{...p,world:'moon',L:bad?600:1}],code:'ignored'}});
  res.end(JSON.stringify(native?{content:[{type:'text',text:json}]}:{choices:[{message:{content:json}}]}));
 });
 const url=await listen(mock),conf=config({AI_PLATFORM_PROVIDER_TYPE:'grok',AI_PLATFORM_API_BASE_URL:url+'/v1/chat/completions',AI_PLATFORM_MODEL_NAME:'fast',AI_PLATFORM_ADVANCED_MODEL_NAME:'deep',AI_PLATFORM_API_TOKEN:'test-only',AI_CONFIDENCE_THRESHOLD:'0.8'});
 const app=server(conf),origin=await listen(app);
 try{
  for(const path of ['/.env','/server.mjs','/api/ask','/api/status','/']){
   const r=await fetch(origin+path);assert.equal(r.status,['/','/api/status'].includes(path)?200:404);assert(!(await r.text()).includes('test-only'));
  }
  const opts={method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(input)};
  const reply=await(await fetch(origin+'/api/ask',opts)).json();
  assert.equal(reply.action.pendulums[1].world,'moon');assert(!reply.action.code);
  assert.equal(reply.model,'deep');
  assert.deepEqual(calls,[['fast','/v1/chat/completions','Bearer test-only'],['deep','/v1/chat/completions','Bearer test-only']]);
  assert.deepEqual((await converse({...conf,model:'deep'},{...input,question:'Опыт не меняй, объясни результат'})).action,{});
  assert.equal((await fetch(origin+'/api/ask',{...opts,headers:{...opts.headers,origin:'https://other.invalid'}})).status,403);
  const native={...conf,type:'anthropic',url:url+'/v1/messages',model:'deep'};
  assert.equal((await converse(native,input)).confidence,.91);
  assert.deepEqual(calls.at(-1),['deep','/v1/messages','test-only']);
  assert.deepEqual((await converse({...conf,advanced:''},input)).action,{});
  bad=true;await assert.rejects(converse(conf,input));
  disabled=true;
  const err=await fetch(origin+'/api/ask',opts);
  assert.equal(err.status,502);assert.deepEqual(await err.json(),{error:'disabled_key'});
 }finally{app.close();mock.close()}
});

import {retune,record} from './physics.js';
import {launch,adjust,step,defaults,flight,coefficients,prediction} from './stands/fall-model.js';
import {agents,parseAction} from './stands/agents.js';
import {fall} from './stands/fall.js';
import {pendulum} from './stands/pendulum.js';

test('Оба стенда сохраняют время и паузу при командах Вектора',()=>{
 for(const stand of [pendulum,fall]){
  const s=stand.create(true);
  stand.tick(s,.37);
  const a=stand.local(stand===fall?'На Луну, высота 20 м, включи воздух и график':'Поставь длину 1,5 м',s).action;
  stand.apply(s,parseAction(agents.get(stand.id),a));
  assert.equal(s.t,.37);assert.equal(s.playing,false);
  if(stand===fall){
   assert.equal(s.p.height,20);assert.equal(s.p.world,'moon');assert.equal(s.p.air,true);assert.ok(a.graph)
  }else assert.equal(s.p[0].L,1.5);
 }
});
test('Изменение длины, массы, планеты и числа маятников сохраняет фазу и историю',()=>{
 const s=pendulum.create(false);
 s.t=.12;record(s);const saved=s.history.at(-1).angles[0];
 s.t=1.097;record(s);
 const angle=s.m[0].at(s.t).angle,dir=Math.sign(s.m[0].at(s.t).speed);
 for(const q of [{L:2},{world:'moon'},{M:3}]){
  retune(s,[{...s.p[0],...q},example()]);
  for(const m of s.m){
   assert(Math.abs(m.at(s.t).angle-angle)<1e-8);
   assert.equal(Math.sign(m.at(s.t).speed),dir)
  }
  assert.equal(s.history[1].angles[0],saved);
 }
 const phase=s.m[0].phase(s.t);
 retune(s,[{...s.p[0],A:55}]);
 assert(Math.abs(s.m[0].phase(s.t)-phase)<1e-9);
 pendulum.restart(s);assert.equal(s.t,0);assert.equal(s.history.length,1)
});
test('В вакууме горизонтальная скорость и масса не влияют на время касания',()=>{
 for(const world of ['earth','moon','mars'])for(const height of [1,10,30])for(const vx of [0,8,20]){
  const s=launch({...defaults(),world,height,vx,massA:.1,massB:10});
  const T=Math.sqrt(2*height/coefficients(s.p,0).g);
  for(let n=0;n<100&&!s.finished;n++)step(s,.191);
  assert(s.finished);assert(Math.abs(s.t-T)<1e-10);
  assert.equal(s.balls[0].landed,s.balls[1].landed);
  assert(Math.abs(s.balls[1].x-vx*T)<1e-9)
 }
});
test('Скорость вниз, линейное сопротивление, разделённые моменты контакта',()=>{
 for(const air of [true,false]){
  const p={...defaults(),air,down:4,massA:.3,massB:2},t=prediction(p);
  assert(t[1]<t[0]);
  for(const dt of [.013,.2,5]){
   const s=launch(p);for(let n=0;n<300&&!s.finished;n++)step(s,dt);
   assert(s.finished);s.balls.forEach((b,i)=>assert(Math.abs(b.landed-t[i])<1e-8));
   adjust(s,{vx:12});assert.equal(s.pending,true);assert(s.finished);assert.equal(s.t,s.balls[0].landed)
  }
 }
 const t=prediction({...defaults(),air:true,massA:.1,massB:10});
 assert(t[0]>t[1])
});
test('Смена среды во время падения сохраняет координаты, скорость и прошлый график',()=>{
 const s=launch();step(s,.4);
 const original=structuredClone(s.balls);
 adjust(s,{air:true,world:'moon',massB:3});
 assert.deepEqual(s.balls,original);assert.equal(s.t,.4);
 step(s,.12);
 assert.deepEqual(s.balls[1],flight(original[1],.12,coefficients(s.p,1)));
 adjust(s,{height:12,vx:4});
 assert.equal(s.history[1].height,10);assert.equal(s.balls[1].vx,4);
 assert.equal(s.t,.52);assert(s.changed)
});
test('Вектор принимает только допустимые параметры текущего стенда',()=>{
 const f=agents.get('free-fall');
 const action=parseAction(f,{fall:{massB:.3,air:true,vx:12.5},trace:false,graph:true,code:'ignore',pendulums:[p]});
 assert.deepEqual(action,{fall:{massB:.3,air:true,vx:12.5},trace:false,graph:true});
 for(const patch of [{height:50},{massA:-1},{vx:9.2},{down:NaN},{world:'constructor'},{air:'true'},{other:true}]){
  assert.throws(()=>parseAction(f,{fall:patch}))
 }
 assert.deepEqual(parseAction(agents.get('pendulum'),{fall:{height:20},trace:true}),{});
 assert.deepEqual(fall.local('Включи воздух, но только объясни',fall.create()).action,{})
});

test('Порядок касания берётся из модели после команды, в полёте и после финиша',()=>{
 const s=fall.create(),wrong='Переключил на вакуум. При равной высоте оба шара упадут одновременно.';
 step(s,.52);
 const action={fall:{down:3,world:'mars',height:12}};
 fall.apply(s,action);
 const answer=()=>fall.answer(wrong,s,'Измени скорость вниз',action);
 assert.doesNotMatch(answer(),/одновременно/);
 assert.match(answer(),/Б коснётся земли первым/);
 step(s,10);assert.match(answer(),/Б коснулся земли первым/);
 fall.apply(s,{fall:{down:0}});assert.match(answer(),/оба шара коснутся земли одновременно/i);
 assert.match(answer(),/Прогноз нового запуска/);
 assert.equal(fall.answer('Показываю график.',s,'Покажи график',{}),'Показываю график.')
});

import {preset,trace,editScene,validateOptics,rad as opticalRad,refract,dir} from './stands/optics-model.js';
import {optics} from './stands/optics.js';
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-7,actual+' vs '+expected);

test('Два отражения и замкнутый оптический путь',()=>{
 const path=trace(preset('mirrors'))[0].legs;
 assert.equal(path.length,3);near(path[2].end.y,16);near(path[2].end.x,100);
 for(const l of path.slice(0,2)){near(l.event.incidence,45);near(l.event.exit,45)}
 const scene=editScene(preset('empty'),{edits:[{id:0,x:45},{add:'mirror',x:25,y:32,angle:0},{add:'mirror',x:70,y:32,angle:0}]});
 assert.equal(trace(scene)[0].legs.length,36)
});
test('Белый свет распадается на спектр. На каждой грани выполняется закон Снеллиуса',()=>{
 const paths=trace(preset('spectrum'));assert.equal(paths.length,7);
 for(const [i,p] of paths.entries()){
  assert.equal(p.legs.length,3);
  for(const {event:e} of p.legs.slice(0,2)){
   assert.equal(e.kind,'prism');
   near(e.n1*Math.sin(e.incidence*opticalRad),e.n2*Math.sin(e.exit*opticalRad))
  }
  if(i)assert.ok(p.legs[2].end.y>paths[i-1].legs[2].end.y);
 }
 assert.equal(trace(editScene(preset('spectrum'),{color:'red'})).length,1);
 assert.equal(refract(dir(50),{x:-1,y:0},1.6,1),null)
});
test('Тонкая линза фокусирует параллельный пучок с обеих сторон. Рассеяние даёт мнимый фокус',()=>{
 for(const f of [-40,-18,8,24,60])for(const reverse of [false,true]){
  const scene=editScene(preset('focus'),{edits:[{id:1,f},{id:0,x:reverse?90:10,angle:reverse?180:0}]});
  for(const p of trace(scene)){
   const {start:a,end:b}=p.legs[1];
   near(a.y+(b.y-a.y)/(b.x-a.x)*f*(reverse?-1:1),32)
  }
 }
});
test('Настройки Вектора применяются вместе, отменяются вместе, не затирают ошибкой схему',()=>{
 const s=optics.create();s.scene=preset('spectrum');
 const orig=structuredClone(s.scene);
 const op={preset:'focus',color:'green',count:5,edits:[{id:1,f:18},{add:'mirror',x:75,y:32,angle:25}]};
 const action=parseAction(agents.get('optics'),{optics:op,force:true,playing:true,theory:true});
 assert.deepEqual(action,{optics:op,theory:true});optics.apply(s,action);
 assert.equal(s.scene.items[1].angle,25);
 const before=structuredClone(s.scene);
 optics.apply(s,{optics:{color:'red',edits:[{id:2,x:43}]}});
 assert.deepEqual(s.scene,before);assert.ok(s.warning);
 optics.apply(s,{optics:{undo:true}});assert.deepEqual(s.scene,orig);
 for(const invalid of [{color:'constructor'},{edits:[{id:0,remove:true}]},{edits:[{add:'lens',f:0}]},{edits:[{id:1,x:NaN}]},{edits:[{id:1,code:'html'}]},{count:900}])assert.throws(()=>validateOptics(invalid))
});
test('Без модели можно поставить, повернуть, удалить прибор и выбрать готовую сцену',()=>{
 const s=optics.create();
 const ask=q=>optics.apply(s,optics.local(q,s).action);
 ask('Очисти стол');ask('Добавь зеркало');ask('Поверни на 10°');
 assert.equal(s.scene.items[0].angle,40);
 ask('Удали зеркало');assert.equal(s.scene.items.length,0);
 ask('Покажи фокус');assert.equal(s.scene.items[0].f,24);
 ask('Включи нормали');assert.equal(s.scene.normals,true)
});
test('Установочное описание и значки загружаются, обработчик автономного режима версионирован',async()=>{
 const app=server({enabled:false}),origin=await listen(app);
 try{
  const manifest=await(await fetch(origin+'/manifest.webmanifest')).json();
  assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,'/');
  for(const {src,sizes} of manifest.icons){
   const icon=Buffer.from(await(await fetch(origin+src)).arrayBuffer());
   assert.equal(icon.readUInt32BE(16),parseInt(sizes));
  }
  const sw=await fetch(origin+'/sw.js');
  assert.match(sw.headers.get('content-type'),/javascript/);
  assert.match(await sw.text(),/tyklab-[a-f0-9]{20}/);
  assert.equal((await fetch(origin+'/pwa/sw.js')).status,404)
 }finally{app.close()}
});

test('Команда Вектора для спектра распознаёт вложенный флаг формул, сохраняя проверку остальных полей',()=>{
 const agent=agents.get('optics');
 assert.deepEqual(parseAction(agent,{optics:{preset:'spectrum',theory:true}}),{optics:{preset:'spectrum'},theory:true});
 assert.deepEqual(parseAction(agent,{optics:{preset:'spectrum',theory:true},theory:false}),{optics:{preset:'spectrum'},theory:false});
 assert.throws(()=>parseAction(agent,{optics:{preset:'spectrum',theory:'yes'}}));
 assert.throws(()=>parseAction(agent,{optics:{preset:'spectrum',theory:true,code:'ignore'}}))
});

import {base,calculate,camera,binocular,vision,update,validateImage} from './stands/image-model.js';
import {imaging} from './stands/imaging.js';

test('Предмет в 2F, между F и линзой, на фокусе и за ним',()=>{
 const p=base('bench'),r=camera(p);
 near(r.v,30);near(r.mag,-1);near(r.blur,0);
 const loupe=camera(update(p,{u:10}));
 assert.equal(loupe.type,'virtual');near(loupe.v,-30);near(loupe.mag,3);
 const infinity=camera(update(p,{u:15}));
 assert.equal(infinity.type,'infinity');assert.equal(infinity.v,null);
 assert.throws(()=>update(p,{u:15,focus:true}));
 const diverge=camera(update(p,{f:-15}));
 near(diverge.v,-10);near(diverge.mag,1/3);
 const glass=camera(update(p,{index:1.75}));near(glass.radius,15);near(glass.v,15)
});
test('Проектор сохраняет геометрию при перевороте и диаметр меняет размытие',()=>{
 const p=base('projector'),r=camera(p);
 near(r.v,30);near(r.mag,-2);near(r.blur,0);
 const a=update(p,{screen:40}),b=update(a,{diameter:2.5});
 near(camera(a).blur,2*camera(b).blur);
 assert.deepEqual(camera(p),camera(update(p,{flip:true})));
 const q=update(p,{u:18,f:12,focus:true});
 near(q.screen,36);near(camera(q).blur,0)
});
test('Две линзы дают одну точку пересечения для любого луча из одной точки предмета',()=>{
 for(const f of [-9,12,17])for(const f2 of [-18,27])for(const gap of [8,15,34]){
  const p=update(base('bench'),{f,f2,gap}),m=camera(p);
  for(const height of [-2,0,1.8]){
   const slope=(height-3)/p.u-height/f;
   const hit=height+gap*slope;
   if(m.v!==null)near(hit+m.v*(slope-hit/f2),3*m.mag)
  }
 }
});
test('Сферические зеркала и плоское зеркало',()=>{
 const p=base('mirror');
 near(camera(p).mag,-1);
 const r=camera(update(p,{flat:true}));
 near(r.v,-30);near(r.mag,1);assert.equal(r.type,'virtual');
 near(camera(update(p,{f:-15})).mag,1/3)
});
test('Бинокль, переворачивающие призмы и зрительные трубы Кеплера и Галилея',()=>{
 const p=base('binoculars');
 near(binocular(p).mag,4);near(binocular(p).blur,0);
 near(binocular(update(p,{prisms:false})).mag,-4);
 const gal=update(p,{prisms:false,fe:-5,focus:true});
 near(gal.length,15);near(binocular(gal).mag,4);
 assert(binocular(update(p,{length:24})).blur>0);
 assert.throws(()=>update(p,{objective:false,focus:true}))
});
test('Фокус перед сетчаткой, за ней и на ней, очки и работа вблизи',()=>{
 const p=base('eye');assert(vision(p).delta<0);
 const hyper=update(p,{defect:3});assert(vision(hyper).delta>0);
 for(const defect of [-6,-2,0,2,6]){
  const q=update(p,{defect,focus:true});
  assert.equal(Math.sign(q.power),Math.sign(defect));
  assert(Math.abs(vision(q).delta)<.0001);
  near(vision(q,false).delta,vision({...q,glasses:false}).delta)
 }
 const reading=update(p,{defect:0,near:4});
 assert(vision(reading).delta>0);
 assert(vision(update(reading,{accommodation:4/1.048})).sharp);
 near(vision(update(reading,{pupil:8})).blur,vision(reading).blur*2)
});
test('Действия Вектора в конструкторе не воздействуют на соседние стенды',()=>{
 const agent=agents.get('imaging'),s=imaging.create();
 const action=parseAction(agent,{image:{mode:'eye',defect:3,focus:true},optics:{preset:'empty'},playing:true,theory:true});
 assert.deepEqual(Object.keys(action),['image','theory']);
 imaging.apply(s,action);assert(calculate(s.p).sharp);
 imaging.apply(s,{image:{save:true}});imaging.apply(s,{image:{mode:'binoculars',fe:4,focus:true}});
 near(calculate(s.p).mag,5);imaging.apply(s,{image:{swap:true}});assert.equal(s.p.mode,'eye');
 imaging.apply(s,{image:{undo:true}});assert.equal(s.p.mode,'binoculars');
 for(const patch of [{mode:'constructor'},{f:0},{defect:100},{rays:1},{fe:.5},{code:'bad'},{near:Infinity},{focus:'true'}])assert.throws(()=>validateImage(patch))
});

import {encodeScene,decodeScene} from './stands/image-model.js';
test('Ссылки на опыт сохраняют только проверенные настройки, включая комбинации линз и очков',()=>{
 for(const mode of ['bench','mirror','projector','eye','binoculars']){
  const p=update(base(mode),{focus:true});
  assert.deepEqual(decodeScene(encodeScene(p).split('?')[1]),p)
 }
 assert.throws(()=>decodeScene('mode=eye&power=5000'));
 assert.throws(()=>decodeScene('mode=eye&file=photo'));
 assert.throws(()=>decodeScene('mode=bench&__proto__=bad'))
});

test('Точная коррекция модели учитывает расстояние до очков и уважает заданное вручную значение',()=>{
 const p=base('eye'),approx={image:{glasses:true,power:-3}};
 assert.equal(vision(update(p,approx.image)).sharp,false);
 const action=imaging.prepare('Покажи коррекцию очками, настрой их точно',p,approx);
 assert(vision(update(p,action.image)).sharp);
 assert.deepEqual(imaging.prepare('Поставь −3 дптр',p,approx),approx);
 assert.deepEqual(imaging.prepare('Настрой очки точно, но опыт не меняй',p,{}),{})
});

import {eyeGeometry} from './stands/image-view.js';
test('Увеличенная схема сохраняет направление преломления и сторону фокуса',()=>{
 for(const w of [300,844]){
  for(const defect of [-3,3]){
   const p=update(base('eye'),{defect,focus:true});
   const view=eyeGeometry(p,w,205);
   const exact=eyeGeometry({...p,magnify:false},w,205);
   assert(Math.abs(view.height-view.from)>8);
   assert(Math.abs(view.xb-view.xf)>12);
   assert.equal(Math.sign(view.xb-view.xr),Math.sign(defect));
   assert.equal(Math.sign(view.height-view.from),-Math.sign(p.power));
   near(exact.height/exact.from,1-.012*p.power);
   near((exact.xr-exact.x)/(exact.x-exact.xg),vision(p).retina/.012);
   for(const g of [view,exact])assert(Math.abs(g.xf-g.xr)<.01)
  }
  for(const near of [0,5])for(const power of [-10,0,12])for(const pupil of [2,8]){
   const p=update(base('eye'),{near,power,pupil});
   const v=eyeGeometry(p,w,205);
   assert(v.xg>0&&v.xg<v.x&&v.x<v.xf&&v.xf<w);
   assert(v.from>0&&v.from<=v.R*.75&&v.height<=v.R*.68);
   assert.equal(Math.sign(v.xf-v.xr),Math.sign(vision(p).delta))
  }
 }
});
test('Вектор использует открытый экран и актуальное положение фокуса',()=>{
 const agent=agents.get('imaging');
 const prompts=new Set();
 for(const mode of ['bench','mirror','projector','eye','binoculars']){
  const p=base(mode),guide=imaging.guide({p});
  assert.equal(guide.key,mode);prompts.add(guide.prompt);
  assert(agent.context({settings:p}).includes('Сейчас открыт экран'));
  for(const q of guide.quick[0]){
   const a=imaging.local(q,{p}).action;
   if(a.image)assert.equal(update(p,a.image).mode,mode)
  }
 }
 assert.equal(prompts.size,5);
 assert.equal(agent.context({settings:{mode:'__proto__'}}),'');
 const p=base('eye'),guide=imaging.guide({p});
 assert.match(guide.hello,/перед сетчаткой/);
 const cmd=imaging.local(guide.quick[0][0],{p}).action;
 const corrected=update(p,cmd.image);
 assert.match(imaging.guide({p:corrected}).hello,/точно на сетчатке/);
 assert.equal(imaging.guide({p:corrected}).quick[0][0],'Сними очки');
 const off=update(corrected,{glasses:false,focus:true});
 assert.equal(off.glasses,false);
 assert.equal(vision(off).sharp,false);
 const link=encodeScene({...corrected,magnify:false});
 assert.equal(decodeScene(link.split('?')[1]).magnify,false)
});

import {pages,experiments,home,savedPage,origin as canonicalOrigin} from './stands/pages.js';
import {channel} from './stands/porro.js';
import {folded} from './stands/image-model.js';
test('Страницы музея доступны по обычным ссылкам и без исполнения JavaScript',async()=>{
 const app=server({enabled:false}),origin=await listen(app);
 try{
  const read=async path=>{
   const r=await fetch(origin+path);assert.equal(r.status,200,path);return r.text()
  };
  const sitemap=await read('/sitemap.xml'),root=await read('/');
  assert.match(await read('/robots.txt'),/Sitemap: https:\/\/tyklab.ru\/sitemap.xml/);
  const titles=new Set();
  for(const d of pages){
   const html=await read(d.path);
   assert(html.includes('rel="canonical" href="'+canonicalOrigin+d.path+'"'));
   assert.equal(sitemap.includes('<loc>'+canonicalOrigin+d.path+'</loc>'),d!==savedPage);
   assert.equal((html.match(/<h1>/g)||[]).length,1,d.path);
   assert(html.includes('name="description" content="'+d.desc+'"'));
   titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
   if(d!==home&&d!==savedPage)assert(root.includes('href="'+d.path+'"'),d.id);
   if(d.stand){
    assert(html.includes('<h1>'+d.name+'</h1>'));assert(html.includes(d.text));
    assert.equal((await fetch(origin+d.path,{method:'HEAD'})).status,200)
   }
  }
  assert.equal(titles.size,pages.length);
  assert(!root.includes('data:image/png;base64,'));
  const scripts=[...root.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)];
  assert.equal(scripts.length,2);
  for(const [,path] of scripts)assert.match((await fetch(origin+path)).headers.get('cache-control'),/immutable/);
  assert.equal((await fetch(origin+'/optics/missing/')).status,404);
  assert.equal((await fetch(origin+'/optics/glasses?defect=2',{redirect:'manual'})).headers.get('location'),'/optics/glasses/?defect=2');
  assert((await read('/optics/glasses/?glasses=true')).includes('<h1>Глаз и очки</h1>'));
  const sw=await read('/sw.js');assert(!/__FILES__|__PAGES__|__BUILD__/.test(sw));
  for(const page of experiments)assert(sw.includes(page.path))
 }finally{app.close()}
});
test('В паре Порро четыре поворота на 90° и выход параллелен входу',()=>{
 for(const [w,h] of [[307,205],[820,270],[520,150]]){
  const {path,project,prisms,d}=channel(w,h);
  const legs=path.slice(1).map((v,i)=>v.map((q,k)=>q-path[i][k]));
  assert(legs[0][0]>0&&legs[4][0]>0);
  for(let i=0;i<4;i++){
   near(legs[i].reduce((s,a,j)=>s+a*legs[i+1][j],0),0);
   const prism=prisms[i<2?0:1](0),edge=i%2;
   for(let j=0;j<3;j++)near((prism[edge][j]+prism[edge+1][j])/2,path[i+1][j])
  }
  for(const shape of prisms)for(const t of [-.19*d,.19*d])for(const point of shape(t)){
   const [x,y]=project(point);assert(x>0&&x<w&&y>0&&y<h)
  }
 }
});
test('Вектор выбирает этапы Порро и сохраняет увеличение при снятии призм',()=>{
 const s=imaging.create();s.p=base('binoculars');
 for(const [q,n] of [['Покажи первую призму',2],['Покажи вторую призму',3],['Запусти путь луча',0]]){
  imaging.apply(s,imaging.local(q,s).action);assert.equal(s.p.porro,n);assert(folded(s.p));
  assert.deepEqual(decodeScene(encodeScene(s.p).split('?')[1]),s.p)
 }
 assert.equal(s.replay,true);
 imaging.apply(s,imaging.local('Убери призмы',s).action);assert(!folded(s.p));assert.equal(calculate(s.p).mag,-4);
 assert.deepEqual(update(base('binoculars'),s.p),s.p);
 assert.throws(()=>validateImage({porro:2.5}));assert.throws(()=>validateImage({porro:4}));
 const laser=optics.create();
 for(const mode of ['spectrum','focus','mirrors','diverge','empty']){
  optics.apply(laser,{optics:{preset:mode}});assert.equal(optics.guide(laser).key,mode)
 }
 optics.apply(laser,{optics:{undo:true}});assert.equal(optics.guide(laser).key,'diverge')
});

test('Порядковый номер призмы не совпадает с номером миниатюры',()=>{
 const agent=agents.get('imaging'),settings=base('binoculars');
 for(const [q,n] of [['Покажи первую призму',2],['Покажи вторую призму',3],['А теперь вторую',3]]){
  const wrong={image:{porro:n-1}};
  assert.equal(agent.resolve(q,{settings},wrong).image.porro,n);
  assert.equal(imaging.prepare(q,settings,wrong).image.porro,n)
 }
 assert.equal(agent.parse({image:{part:'prism1'}}).image.porro,2);
 assert.equal(agent.parse({image:{part:'prism2'}}).image.porro,3);
 assert.throws(()=>agent.parse({image:{part:'lens3'}}));
 assert.deepEqual(imaging.prepare('Зачем нужна первая призма?',settings,{}),{})
});

import {create as experiment,changeForce,advance,forces,equilibrium,validateForce} from './stands/force-model.js';
import {newton,hooke} from './stands/force.js';
import {presets as opticalPresets} from './stands/instrument-ui.js';
test('Проектор сохраняет ориентацию оригинала после второго переворота',()=>{
 const p=base('projector');
 for(const n of [2,4]){
  const q=update(p,opticalPresets(p)['zoom'+n]),m=calculate(q);
  near(m.mag,-n);near(m.screenMag,-n);assert(m.sharp);
  const turned=update(q,{flip:true});
  assert.match(imaging.snapshot({p:turned}).description,/прямо относительно/);
  assert.equal(update(turned,{lamp:false,traceRay:true}).lamp,true)
 }
});
test('Микроскоп, телескоп и камера проверяют фокус и сохраняют параметры ссылки',()=>{
 for(const mode of ['microscope','telescope','camera']){
  const p=base(mode),m=calculate(p);
  assert(m.sharp);
  const q=update(p,mode==='camera'?{video:true,fps:24,sensor:8}:{length:10});
  assert.equal(calculate(q).sharp,false);
  const r=update(q,{focus:true});assert(calculate(r).sharp);
  assert.deepEqual(decodeScene(encodeScene(r).split('?')[1]),r);
  if(mode==='microscope'){
   near(m.mag,-20);near(1/m.fo,1/m.u+1/m.v);near(-m.v/m.u,-4);
   near(calculate(update(p,opticalPresets(p).high)).mag,-40)
  }else if(mode==='telescope'){
   near(m.mag,-6);near(m.target,28);near(calculate(update(p,opticalPresets(p).high)).mag,-12)
  }else{
   near(1/m.v,1/p.focal-1/p.distance);near(calculate(update(p,{stop:8})).light,.25)
  }
  for(const q of imaging.guide({p}).quick[0]){
   const op=imaging.local(q,{p}).action.image;
   if(op)assert.equal(update(p,op).mode,mode)
  }
 }
 assert.throws(()=>validateImage({fps:0}));assert.throws(()=>validateImage({point:3}))
});
test('Инерция и трение вплоть до остановки без обратного разгона',()=>{
 const s=experiment('inertia');advance(s,2);
 near(s.carts[0].x,6);near(s.carts[0].v,3);
 changeForce(s,{drag:2});advance(s,3);
 near(s.carts[0].x,8.25);near(s.carts[0].v,0);near(forces(s,0).a,0);
 changeForce(s,{thrust:1});advance(s,1);near(s.carts[0].v,0)
});
test('Второй закон сохраняет пройденный путь и скорость при изменении силы',()=>{
 const s=experiment('acceleration');advance(s,1);
 near(s.carts[0].v,4);near(s.carts[1].v,2);near(s.carts[0].x,2);
 changeForce(s,{thrust:0});advance(s,1);near(s.carts[0].x,6);near(s.carts[0].v,4)
});
test('Третий закон даёт противоположные импульсы при разных массах',()=>{
 const s=experiment('interaction');changeForce(s,{mass:1,massB:3});
 near(forces(s,0).net,-forces(s,1).net);advance(s,.5);advance(s,.3);
 near(s.carts[0].v,-2.4);near(s.carts[1].v,.8);near(forces(s,0).a,0);
 near(s.carts[0].x+3*s.carts[1].x,0)
});
test('Закон Гука, период без затухания, колебания и переход на Луну',()=>{
 const s=experiment('spring');near(equilibrium(s.p),.0981);
 changeForce(s,{mark:true});changeForce(s,{load:.8,mark:true});near(s.x,.1962);
 assert.equal(s.points.length,2);
 changeForce(s,{stiffness:80,mark:true});near(s.x,.0981);assert.equal(s.points.length,1);
 changeForce(s,{damping:false,stretch:true});advance(s,Math.PI/10);
 near(s.x,-.0019);near(s.v,0);advance(s,Math.PI/10);near(s.x,.1981);
 changeForce(s,{damping:true,world:'moon'});advance(s,10);near(s.x,.0162);
 changeForce(s,{load:0});near(s.x,0)
});
test('Вектор принимает команды только для своего механического стенда',()=>{
 assert.throws(()=>validateForce({stiffness:30},'newton'));
 assert.throws(()=>validateForce({mass:1},'hooke'));
 assert.throws(()=>validateForce({stiffness:0},'hooke'));
 for(const stand of [newton,hooke]){
  const s=stand.create(),agent=agents.get(stand.id);
  for(const q of stand.guide(s).quick[0]){
   const a=parseAction(agent,stand.local(q,s).action);
   stand.apply(s,a);assert(stand.snapshot(s).measurements)
  }
 }
});

import {chamber,advanceDrop,forecast,tune,validateChamber,travel,properties} from './stands/feather-model.js';
import {feather} from './stands/feather.js';
test('Без воздуха ядро и перо достигают дна одновременно на любой высоте',()=>{
 for(const height of [1,5,15]){
  const s=chamber();tune(s,{density:0,height});advanceDrop(s,4);
  assert(s.finished);
  for(const b of s.bodies){
   near(b.landed,Math.sqrt(2*height/9.81));
   near(b.v,Math.sqrt(2*height*9.81))
  }
 }
});
test('Две камеры · стоп-кадр, сопротивление и время касания без привязки к FPS',()=>{
 for(const area of [10,80,120]){
  const s=chamber();tune(s,{area,freeze:true});
  assert.equal(s.playing,false);assert.equal(s.finished,false);
  near(s.t,Math.sqrt(10/9.81));near(s.bodies[2].landed,s.bodies[3].landed);
  if(area===80)assert.equal((5-s.bodies[1].d).toFixed(2),'3.38');
  for(let n=0;n<2000&&!s.finished;n++)advanceDrop(s,1/75);
  const t=s.bodies.map(b=>b.landed);
  assert(t[2]<t[0]&&t[0]<t[1]);t.forEach((v,i)=>near(v,forecast(s.p,i)));
  assert.equal(s.bodies[1].d,5)
 }
});
test('Откачка сохраняет скорости, а возврат воздуха тормозит быстрое перо',()=>{
 const s=chamber();advanceDrop(s,.5);
 const before=structuredClone(s.bodies);tune(s,{density:0});
 assert.deepEqual(s.bodies,before);near(s.t,.5);
 const lead=before[0].v-before[1].v;
 advanceDrop(s,.25);near(s.bodies[0].v-s.bodies[1].v,lead);
 const fast=s.bodies[1].v;
 tune(s,{density:100});advanceDrop(s,.05);assert(s.bodies[1].v<fast);
 assert(s.changed);
 const a={d:0,v:0},k=properties(s.p,1).k;
 near(travel(a,1,k).d,Math.log(Math.cosh(Math.sqrt(9.81*k)))/k);
 assert.throws(()=>validateChamber({density:-1}));assert.throws(()=>validateChamber({area:121}));
 assert.throws(()=>validateChamber({world:'moon'}))
});
test('Вектор открывает опыт с пером и управляет обеими камерами',()=>{
 const s=feather.create(),agent=agents.get('feather');
 assert.equal(fall.destination('Покажи перо и ядро'),'feather');
 assert.equal(fall.destination('Покажи два шара'),null);
 const ask=q=>feather.apply(s,parseAction(agent,feather.local(q,s).action));
 ask('Отпусти с 8 м');assert.equal(s.p.height,8);
 ask('Покажи стоп-кадр');near(s.t,Math.sqrt(16/9.81));
 ask('Откачай воздух');assert.equal(s.p.density,0);
 ask('Верни воздух, но опыт не меняй');assert.equal(s.p.density,0);
 assert.equal(parseAction(agent,{chamber:{freeze:true},playing:true}).playing,false);
 assert.throws(()=>parseAction(agent,{chamber:{height:99}}))
});

import {tour,routes} from './stands/tour-data.js';
import * as lab from './stands/tour-model.js';
import {progress as tourProgress} from './stands/tour-progress.js';
const nearLab=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' ≠ '+b);
function runLab(s,seconds){
 for(let j=0;j<Math.round(60*seconds);j++)lab.step(s,1/60);
 return s
}
test('Все 16 опытов имеют маршрут, два вопроса и устойчивые показания',()=>{
 assert.equal(tour.length,16);
 assert.deepEqual(routes.flat().sort((a,b)=>a-b),tour.map(x=>x.n));
 for(const d of tour){
  for(const list of [d.pre,d.post])assert.equal(list.filter(a=>a.startsWith('+')).length,1);
  const s=lab.create(d.n);
  for(const [k,f] of Object.entries(lab.fields[d.n]))for(const v of [f.min,f.max]){
   lab.setValue(s,k,v);runLab(s,.3);const stats=lab.observe(s);
   assert.doesNotMatch(JSON.stringify(stats),/NaN|undefined|Infinity/);
   assert(tourProgress(s).length===3)
  }
 }
});
test('Трение покоя, постоянная скорость, сравнение ускорений и шкала',()=>{
 const a=lab.create(8);lab.setValue(a,'pull',12);runLab(a,1);nearLab(a.x,0);
 lab.setValue(a,'pull',14);runLab(a,1);nearLab(a.v,1.5);
 lab.setValue(a,'pull',8);runLab(a,1);nearLab(a.v,1.5);
 const b=lab.create(9);lab.setValue(b,'mass',6);runLab(b,3);nearLab(b.x,b.y);
 const c=lab.create(11);lab.setValue(c,'load',4);nearLab(lab.spring(c).cm*50,c.secret)
});
test('Лента не меняет фазу, два связанных маятника обмениваются энергией',()=>{
 const a=lab.create(15),b=lab.create(15);lab.setValue(b,'belt',2);
 runLab(a,6);runLab(b,6);nearLab(a.ang,b.ang);nearLab(2*a.arc,b.arc);
 const c=lab.create(16),d=lab.create(16);lab.setValue(d,'link',0);
 runLab(c,10);runLab(d,10);nearLab(d.ang2,0);
 assert(c.path.some(pt=>Math.abs(pt[2])>.25));
 nearLab(c.v**2+c.w**2+9.81*(c.ang**2+c.ang2**2)+(c.ang-c.ang2)**2,(9.81+1)*.09,.0001)
});
test('Фотофиниш при трёх плотностях и закон сохранения импульса',()=>{
 const gaps=[0,1,2].map(air=>{const s=lab.create(19);lab.setValue(s,'air',air);runLab(s,3);assert(s.finished);return s.fall.bodies[0].d-s.fall.bodies[1].d});
 nearLab(gaps[0],0);assert(gaps[2]>gaps[1]&&gaps[1]>0);
 for(let m=1;m<=5;m+=.5)for(let e=0;e<=2;e++){
  const a=lab.create(24);lab.setValue(a,'mass',m);lab.setValue(a,'elastic',e);runLab(a,2);
  assert(a.after);nearLab(2*a.v1+m*a.v2,4);
  if(!e)nearLab(a.v1,a.v2);
  if(e===2)nearLab(a.v1**2+.5*m*a.v2**2,4)
 }
});
test('Одна цепочка, разрыв, независимые ветви, масса воды и водолаз',()=>{
 nearLab(lab.circuit({sockets:1,volts:6,power:1}).ia,0);
 assert.deepEqual(lab.circuit({sockets:2,volts:6,power:1}),{ia:.3,ib:.3,total:.3});
 nearLab(lab.circuit({volts:6,bulb:0,parallel:0}).ia,0);
 nearLab(lab.circuit({volts:6,bulb:0,parallel:1}).ia,.6);
 nearLab(lab.circuit({volts:6,bulb:1,parallel:1}).total,1.2);
 assert(!lab.water({shape:0}).floats);
 assert(lab.water({shape:1,cargo:7}).floats);
 assert(!lab.water({shape:1,cargo:8}).floats);
 nearLab(lab.bubble({squeeze:125}).net,0);
 assert(lab.bubble({squeeze:110}).net>0&&lab.bubble({squeeze:150}).net<0)
});
test('Круговая орбита за два оборота, падение при малой скорости',()=>{
 const s=lab.create(80);lab.setValue(s,'speed',7.06);runLab(s,16);
 nearLab(Math.hypot(s.x,s.y),8000,10);
 const drop=runLab(lab.create(80),6);
 assert(drop.finished&&Math.hypot(drop.x,drop.y)<=6371)
});
test('Отражение волны, противофаза и температурное плато',()=>{
 const a=lab.create(101);runLab(a,3);nearLab(lab.pulse(a,6),0);lab.setValue(a,'fixed',0);nearLab(lab.pulse(a,6),16);
 const b=lab.create(103);nearLab(lab.amplitude(b.p),2);lab.setValue(b,'phase',2);nearLab(lab.amplitude(b.p),0);lab.setValue(b,'speaker',0);nearLab(lab.amplitude(b.p),1);
 const c=lab.create(115),d=lab.create(115);lab.setValue(d,'watts',800);assert.equal(d.initialIce,60);runLab(c,3);nearLab(lab.melt(c).temp,0);
 runLab(c,3);runLab(d,3);nearLab(c.plateau,2*d.plateau);nearLab(lab.melt(c).temp,lab.melt(d).temp)
});

import {readSound,soundEvents,trackDrag} from './stands/sound-events.js';
test('Перетаскивание реагирует на изменение значения и пропускает дрожание у границы',()=>{
 const steps=[];
 const shift=trackDrag(v=>steps.push(v),.5,.4);
 shift(.501,.401);shift(.506,.398);shift(.51,.399);
 assert.deepEqual(steps,[]);
 shift(.514,.4);shift(.514,.55);shift(.514,.55);shift(1,.55);
 for(let i=0;i<30;i++)shift(1,.55);
 assert.deepEqual(steps,[.514,.55,1]);
 const angle=trackDrag(v=>steps.push(v),.5);
 angle(.5);angle(.47);angle(.47);angle(.49);
 assert.deepEqual(steps.slice(3),[.47,.49])
});
import {experiments as soundPages} from './stands/pages.js';
test('Слуховой контроль есть у всех 16 установок, открытие и перерисовка бесшумны',()=>{
 for(const page of soundPages.filter(d=>d.stand==='tour')){
  const s=lab.create(page.n),q=readSound('tour',s);
  assert.deepEqual(soundEvents(null,q),[]);
  assert.deepEqual(soundEvents(q,readSound('tour',s)),[]);
  assert.equal(q.key,'tour:'+page.n)
 }
});
test('Столкновение звучит ровно при контакте, в том числе в замедлении',()=>{
 for(const rate of [.25,1,2]){
  const s=lab.create(24);s.playing=true;s.rate=rate;
  let previous=readSound('tour',s),hits=0;
  while(!s.finished){
   lab.step(s,rate/60);const q=readSound('tour',s);
   if(soundEvents(previous,q).some(e=>e.name==='impact')){
    assert(s.after);nearLab(s.t,1.05,rate/60+.00001);hits++
   }
   previous=q
  }
  assert.equal(hits,1);lab.restart(s);assert.deepEqual(soundEvents(previous,readSound('tour',s)),[])
 }
});
test('В вакууме удар не слышен, в воздухе считывается касание',()=>{
 for(const air of [0,1,2]){
  const s=lab.create(19);lab.setValue(s,'air',air);const q=readSound('tour',s);
  runLab(s,2);const hits=soundEvents(q,readSound('tour',s)).filter(e=>e.name==='impact');
  assert.equal(hits.length,air?1:0)
 }
});
test('Микрофон следует за амплитудой и частотой модели',()=>{
 const s=lab.create(103),read=()=>readSound('tour',s);
 nearLab(read().level,1);lab.setValue(s,'phase',2);nearLab(read().level,0);
 lab.setValue(s,'pos',.25);nearLab(read().level,1);
 lab.setValue(s,'freq',680);nearLab(read().level,0);assert.equal(read().tone,680);
 lab.setValue(s,'speaker',0);nearLab(read().level,.5)
});
test('Переходы между стендами не дают ложных ударов, слышны только события',()=>{
 const s=lab.create(89),start=readSound('tour',s);runLab(s,.3);const wet=readSound('tour',s);
 assert.deepEqual(soundEvents(start,wet).map(e=>e.name),['splash']);
 const spring=lab.create(11),a=readSound('tour',spring);
 assert.deepEqual(soundEvents(wet,a),[]);lab.setValue(spring,'load',2);
 assert.equal(soundEvents(a,readSound('tour',spring))[0].name,'spring');
 const m=lab.create(115),cold=readSound('tour',m);runLab(m,6);
 assert.equal(soundEvents(cold,readSound('tour',m))[0].name,'drip')
});

import {relations,solve} from './stands/notebook.js';
test('Расчётный лист доступен на каждом стенде. Проверяем прямую и обратную подстановку',()=>{
 for(const d of experiments){
  const s=({tour:()=>lab.create(tour.find(q=>q.mode===d.mode).n),imaging:()=>({p:base(d.mode)}),optics:()=>({scene:preset(d.mode)}),pendulum:()=>pendulum.create(true),'free-fall':fall.create,feather:feather.create,newton:()=>experiment(d.mode),hooke:()=>experiment('spring')})[d.stand]();
  const rows=relations(d.stand,s);assert(rows.length,d.path);
  for(const r of rows){
   const vars=Object.fromEntries(Object.entries(r.fields).map(([k,v])=>[k,v[1]]));
   const a=solve(r,r.lhs,vars).answer;
   assert(Number.isFinite(a),r.display);
   if(a===0||Object.entries(vars).some(([k,v])=>k!==r.lhs&&v===0))continue;
   for(const k of Object.keys(vars))if(k!==r.lhs)assert.ok(Math.abs(solve(r,k,{...vars,[r.lhs]:a}).answer-vars[k])<1e-6,r.display+' '+k)
  }
 }
});
test('Верхний бросок, пули и гравитация. Энергия маятника сохраняется',()=>{
 for(const world of ['saturn','jupiter']){
  const state=pendulum.create(true);pendulum.apply(state,{pendulums:[{...p,world}]});
  const first=state.history.at(-1).total[0];pendulum.tick(state,.31);
  assert(Math.abs(state.history.at(-1).total[0]-first)<.001);
  assert(state.m[0].g>9.81);
  const x=launch({...defaults(),vx:-10,down:-10,world});step(x,.25);assert(x.balls[1].d<0&&x.balls[1].x<0);
  step(x,10);assert(x.balls[1].landed>x.balls[0].landed)
 }
 const y=launch({...defaults(),vx:300});step(y,5);assert.equal(y.balls[0].landed,y.balls[1].landed)
});
import {pronounce} from './voice.js';
import {options,labels,identify,demonstrate} from './stands/demonstrations.js';
test('Голосовой показ требует явного запроса и учитывает стенд',()=>{
 const keys=options('pendulum',{});
 assert.equal(identify('Покажи как масса меняет период',keys),'mass');
 assert.equal(identify('Покажи, почему перо падает медленнее',options('feather',{})),'air');
 for(const q of ['Почему так?', 'Покажи формулу периода','Покажи длину 2 м','Только объясни, покажи на опыте маятника','Не запускай демонстрацию'])assert.equal(identify(q,keys),undefined);
 assert.equal(identify('Покажи опыт',options('imaging',{})),undefined);
 assert.equal(pronounce('1,43 с · 2 м/с · 9,81 м/с² · 11 Н'), '1,43 секунды , 2 метра в секунду , 9,81 метра в секунду в квадрате , 11 ньютонов');
});
test('Восемь демонстраций используют физику стендов и завершаются после измерений',()=>{
 const done=new Set();
 for(const [stand,initial] of [[fall,fall.create],[feather,feather.create],[pendulum,()=>pendulum.create(true)],...['inertia','acceleration','interaction'].map(mode=>[newton,()=>experiment(mode)])]){
  for(const key of options(stand.id,initial())){
   const state=initial(),events=[];
   for(const cue of demonstrate(key,state)){
    if(cue.action){
     const a=parseAction(agents.get(stand.id),cue.action);
     stand.apply(state,a);
     if(!stand.editor&&a.restart)stand.restart(state)
    }
    if(cue.until||cue.land){
     let frames=0;
     while(!state.finished&&state.t<(cue.until??Infinity)){
      assert(++frames<500);
      stand.tick(state,Math.min(.037,(cue.until??Infinity)-state.t))
     }
     events.push(state.t)
    }
    if(cue.say)assert.doesNotMatch(cue.say,/NaN|undefined|null/)
   }
   assert(events.length);
   if(key==='mass'||key==='length')assert.equal(state.m[1].T/state.m[0].T,key==='mass'?1:2);
   if(key==='air'){assert(events[0]>events[1]);assert.equal(new Set(state.bodies.map(b=>b.landed)).size,1)}
   if(key==='weight'||key==='throw')assert(state.balls[0].landed>state.balls[1].landed);
   if(key==='inertia')assert.equal(state.carts[0].v,0);
   if(key==='acceleration')assert.equal(state.carts[0].v,2*state.carts[1].v);
   if(key==='interaction')assert.equal(state.carts[0].v,-2*state.carts[1].v);
   done.add(key)
  }
 }
 assert.deepEqual(done,new Set(Object.keys(labels)))
});
test('Модель выбирает только известную демонстрацию на активном стенде',async()=>{
 let demo='mass';
 const mock=createServer((req,res)=>{
  req.resume();
  const content=JSON.stringify({confidence:1,action:{},demo,text:'Проверим вместе.'});
  res.end(JSON.stringify({choices:[{message:{content}}]}))
 });
 const conf={enabled:true,url:await listen(mock),model:'demo',threshold:.8};
 const check=question=>converse(conf,{...input,question,state:{...input.state,stand:'pendulum'}});
 try{
  assert.equal((await check('Покажи на примере')).demo,'mass');
  assert.equal((await check('Только объясни на примере')).demo,undefined);
  demo='air';
  assert.equal((await check('Покажи на примере')).demo,undefined)
 }finally{mock.close()}
});

import {measure} from './stands/lab-data.js';
import {number as labNumber,insight,pairs,paper,csv as labCSV} from './stands/lab-chart.js';
test('Для каждого стенда лабораторная работа задаёт оси, единицы и числовые показания',()=>{
 for(const page of experiments){
  const stand={hooke,newton,imaging,pendulum,optics,feather,'free-fall':fall}[page.stand]||{id:'tour'};
  const s=page.stand==='tour'?lab.create(page.n):page.stand==='imaging'?{p:base(page.mode)}:
   page.stand==='newton'?experiment(page.mode):stand.create(true);
  if(stand===optics){s.scene=preset(page.mode);s.mode=page.mode;s.paths=trace(s.scene)}
  const {labels,values,plan,axes=[0,1]}=measure(stand,s);
  assert(plan&&labels.length===values.length&&values.length>=2,page.id);
  assert(values.every(v=>Number.isFinite(v)||v===null));
  assert(axes.every(i=>labels[i]));
  if(page.mode!=='empty')assert(values.filter(Number.isFinite).length>=2,page.id)
 }
});
test('Время падения появляется только после удара, скрытый груз не раскрывается',()=>{
 const s=fall.create(),t=lab.create(11);
 assert.deepEqual(measure(fall,s).values.slice(1,3),[null,null]);
 step(s,5);assert(s.finished);assert(measure(fall,s).values[1]>1);
 lab.setValue(t,'load',4);assert.equal(measure({id:'tour'},t).values[0],null);
 const p=pendulum.create(true);p.p[0].A=0;assert.equal(measure(pendulum,p).values[1],null)
});
test('Отчёт безопасно выводит текст, обрабатывает пропуски и повторные измерения',()=>{
 assert.equal(labNumber(' −1,25 '),-1.25);assert.equal(labNumber(''),null);
 for(const bad of ['3 см','5..2','=1+2','Infinity','0x11'])assert(Number.isNaN(labNumber(bad)));
 const labels=['Длина, м','Время, с'],rows=[[1.5,2],[1.5,4],[null,7]].map(values=>({source:'Стенд',values}));
 const d={x:0,y:1,rows,idea:'<script>bad()</script>',conclusion:'Тест & проверка'};
 assert.equal(pairs(d).length,2);assert.match(insight(d,labels),/среднее Y ≈ 3/);
 const html=paper(d,labels,'Маятник','01.01.2026');
 assert.doesNotMatch(html,/<script>|NaN|undefined/);assert.match(html,/&lt;script&gt;/);
 assert.equal(html.split('<circle ').length,3);assert.match(labCSV(rows,labels),/"1,5";"2"/)
});
test('Разбор таблицы Вектором никогда не меняет стенд',async()=>{
 const mock=createServer((req,res)=>{
  req.resume();
  const content=JSON.stringify({confidence:1,action:{reset:true,playing:true},demo:'mass',text:'Сравни две точки.'});
  res.end(JSON.stringify({choices:[{message:{content}}]}))
 });
 try{
  const c={enabled:true,url:await listen(mock),model:'test',threshold:.8};
  const r=await converse(c,{question:'Покажи на примере',state:{stand:'pendulum',lab:{x:0,y:1,rows:[[1,2],[2,4]]}}});
  assert.deepEqual(r.action,{});assert.equal(r.demo,undefined);assert.equal(r.text,'Сравни две точки.')
 }finally{mock.close()}
});
