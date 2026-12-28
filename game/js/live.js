import * as THREE from 'three';
import {V,clamp,lerp,ss,noise} from './util.js';
import * as W from './world.js';
import {Post} from './post.js';
import {startSound,updateSound,thump} from './sound.js';
import {Body,BONES} from './body.js';
import {Camera} from './camera.js';
const $=i=>document.getElementById(i),D=Math.PI/180;
const nf=(x,d=1)=>x.toFixed(d).replace('.',',');
// ---- settings ----
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S={blur:calm?60:120,fov:true,shake:!calm,snow:true,slow:true,sound:true,win:true,winp:70,lag:0,comp:true,tv:0,cam:'',gfx:'auto',off:false};
try{Object.assign(S,JSON.parse(localStorage.getItem('skyjump-fx')||'{}'),{off:false})}catch{}
const save=()=>{try{localStorage.setItem('skyjump-fx',JSON.stringify(S))}catch{}};
// ---- scene ----
await Promise.race([document.fonts.load('italic 800 92px "Sofia Sans Extra Condensed"','120 км').catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
const cv=$('view'),ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
const world=W.buildWorld(),post=new Post(ren),fg=new THREE.Scene();fg.add(world.userData.snowMesh);
fg.add(new THREE.HemisphereLight('#c9d8ff','#8fa4dc',2.3));const dl=new THREE.DirectionalLight('#ffd7b8',2.6);dl.position.set(-6,7,3);fg.add(dl);
const rig=new THREE.Group();rig.rotation.order='YXZ';const skis=[-1,1].map(s=>{const h=new THREE.Group();h.add(W.makeSkis());h.rotation.order='YXZ';h.userData.s=s;rig.add(h);return h});fg.add(rig);
const cam=new THREE.PerspectiveCamera(60,16/9,.12,16000);cam.rotation.order='YXZ';
// Sharpness is a budget of drawn pixels, not of screen pixels: a 4K TV must not cost four times the work.
// With the camera on, recognition comes first and the picture gives way.
const steps=[3.6,2.1,1.45,1.0,.7];let lvl=0,q=1,camUse=false;
const wantQ=()=>{const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight,mp=S.gfx==='high'?(camUse?2.8:6):S.gfx==='low'?.7:steps[Math.max(lvl,camUse?1:0)];return Math.min(devicePixelRatio||1,2,Math.sqrt(mp*1e6/(w*h)))};
const setQ=()=>{const n=wantQ();if(Math.abs(n-q)>.01){q=n;size()}};
const ad={ft:[],ms:16,bad:0,good:0,was:0,lock:0,skip:120,slow:0};
function adapt(ms,busy,lat=0){if(S.gfx!=='auto'||busy){ad.ft.length=0;ad.skip=Math.max(ad.skip,60);if(ms<400)ad.ms+=(ms-ad.ms)*.05;return}if(ms<400)ad.ms+=(ms-ad.ms)*.05;if(ad.skip-->0||ms>400)return;ad.ft.push(ms);if(ad.ft.length<50)return;
 const m=ad.ft.sort((a,b)=>a-b)[25];ad.ft=[];const top=camUse?1:0;
 if(lat>120&&lvl<4){if(++ad.slow>1){ad.slow=0;ad.was=0;lvl=Math.max(top,lvl)+1;setQ();ad.skip=40;ad.lock=8}return}ad.slow=0;
 if(ad.lock-->0)return;
 if(ad.was){const gain=ad.was/m;ad.was=0;if(gain<1.1){lvl=Math.max(top,lvl-1);setQ();ad.lock=60;ad.skip=30;return}}// no smoother: a 30 Hz screen, so give the sharpness back
 if(m>21){ad.good=0;if(++ad.bad>1&&lvl<4){ad.was=m;ad.bad=0;lvl=Math.max(top,lvl)+1;setQ();ad.skip=30}}
 else{ad.bad=0;if(lvl>top&&m<17.6&&(!lat||lat<80)&&++ad.good>8){ad.good=0;lvl--;setQ();ad.skip=30;ad.lock=2}}}
function size(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;ren.setPixelRatio(q);ren.setSize(w,h,false);post.size(Math.round(w*q),Math.round(h*q));cam.aspect=w/h}
const resized=()=>{q=wantQ();size()};const ro=new ResizeObserver(resized);ro.observe(cv);resized();
// ---- run-in: metres left to the edge -> position ----
const D0=84,track=[0];for(let s=0;s>-86;s-=.25)track.push(track[track.length-1]+Math.hypot(.25,W.inrunY(s-.25)-W.inrunY(s)));
const inS=d=>{let i=0;while(i<track.length-2&&track[i+1]<d)i++;return -(i+(d-track[i])/(track[i+1]-track[i]))*.25};
// ---- state ----
// mode: body = camera, hand = finger/mouse/keys, auto = watch. clock is real time in seconds; T is game time (slow motion).
const g={ph:'gate',mode:'hand',d:D0,s:inS(D0),y:0,x:0,vx:0,vy:0,v:0,roll:0,rv:0,air:0,land:0,tl:0,best:0,left:9};
try{g.best=+localStorage.getItem('skyjump-best')||0}catch{}
const ctl={tuck:0,lean:0,hx:0,hy:0,arms:1};       // what the game reads, after any added delay
const raw={tuck:0,lean:0,hx:0,hy:0,arms:1};       // what the hand or the camera says right now
let T=0,clock=0,wind=0,events=[],log=[];
function start(mode){startSound();
 const gust=[];let t=1.0,sg=Math.random()<.5?-1:1;while(t<14){gust.push([t,sg*(.45+Math.random()*.55)]);t+=1.7+Math.random()*1.1;sg*=Math.random()<.75?-1:1}
 Object.assign(g,{ph:'run',mode,d:D0,v:0,x:0,roll:0,rv:0,air:0,land:0,tl:0,push:null,power:0,boost:0,edge:0,said:false,landEv:null,touch:0,done:false,gust,tta:9,err:0,hold:0,holdN:0,tuckSum:0,tuckN:0,res:null,left:9});
 events=[];if(mode!=='body')Object.assign(raw,{tuck:0,lean:0,hx:0,hy:0,arms:1});document.body.dataset.st='play';$('panel').hidden=true;$('tune').setAttribute('aria-expanded','false');say('','');cv.focus({preventScroll:true})}
// Moves arrive with the moment they really happened, so a slow camera does not cost the player metres.
function emit(type,t,x={}){const due=t+S.lag/1000;events.push({type,t:(S.comp?t:Math.max(due,clock))-S.tv/1000,due:Math.max(clock,due),...x})}
function say(big,sub,bad){$('big').textContent=big;$('sub').textContent=sub;$('sub').dataset.bad=!!bad;const b=$('call');b.classList.remove('pop');if(big){void b.offsetWidth;b.classList.add('pop')}}
const wait=()=>.45+S.lag/1000+(g.mode==='body'?.25:0);
function resolvePush(p){g.said=true;g.push=p;const e=p?p.t-g.edge:9,tm=Math.exp(-((e/.16)**2));g.power=p?tm*(.2+.8*p.sharp):0;g.boost=3.3*g.power;const ms=Math.round(Math.abs(e)*1000);
 if(!p)say('Толчка не было','Распрямись у самого края',true);else say(tm<.35?(e<0?'Рано':'Поздно'):g.power>.8?'Отличный толчок':p.sharp<.45?'Вяло, резче!':'Хороший толчок',`резкость ${Math.round(p.sharp*100)}%, ${ms<8?'точно в край':`на ${ms} мс ${e<0?'раньше':'позже'} края`}`,g.power<.45)}
function finish(){g.done=true;const dt=g.landEv?g.touch-g.landEv.t:null;let q,word;
 if(dt===null)[q,word]=[0,'без приседа'];else if(dt<-.02)[q,word]=[.35,'присел поздно'];else if(dt<.08)[q,word]=[.7,'в последний миг'];else if(dt<.75)[q,word]=[1,'телемарк'];else [q,word]=[.65,'присел рано'];
 const hold=g.holdN?g.hold/g.holdN:0,arms=g.landEv?.arms??0,style=Math.round((8+7*q+2*arms*q+3*hold)*2)/2,dist=Math.round(W.arc(g.s0)*2)/2,pts=Math.round((dist+3*style)*2)/2;
 const rec=pts>g.best&&g.mode!=='auto';if(rec){g.best=pts;try{localStorage.setItem('skyjump-best',pts)}catch{}}
 g.res={dist,style,pts,rec};say(nf(dist)+' м',q===0?'Жёсткая посадка: присядь перед касанием':word[0].toUpperCase()+word.slice(1)+`, стиль ${nf(style)}`,q<.5);if(q<.5)thump(60,1.2,.7);
 const rows=[['Разгон',`${nf(g.vEdge*3.6,0)} км/ч`,g.tuckN?g.tuckSum/g.tuckN:0],['Толчок',g.push?`${Math.round(g.push.sharp*100)}% резкости`:'не было',g.power],['Ветер',`держал ${Math.round(hold*100)}%`,hold],['Посадка',word,q]];
 $('rows').replaceChildren(...rows.map(([a,b,k])=>{const r=document.createElement('div');const n=document.createElement('span');n.textContent=a;const m=document.createElement('i');const f=document.createElement('u');f.style.width=Math.round(k*100)+'%';m.append(f);const v=document.createElement('span');v.textContent=b;r.append(n,m,v);return r}));
 $('pts').textContent=`Очки: ${nf(pts)}`+(rec?', рекорд!':g.best&&g.mode!=='auto'?`, рекорд ${nf(g.best)}`:g.mode==='auto'?', автопилот':'');$('res').hidden=false}
const windAt=t=>{let a=0,b=0,t0=0;for(const[s,v]of g.gust){if(t>=s){a=b;b=v;t0=s}}return lerp(a,b,ss(t0,t0+.7,t))*(1+.12*noise(t*2.3,1))};
// seconds until the skis touch the snow, by running the flight ahead
function touchIn(sp,pose){let y=g.y,s=g.s,vy=g.vy;const ay=-9.81+5.95*pose*sp/29;for(let t=0;t<1.6;t+=.04){vy+=ay*.04;y+=vy*.04;s+=g.vx*.04;if(y<=W.hillY(s))return t+.02}return 9}
const outAt=t=>{const k=.30;return{s:g.s0+g.v0*(1-Math.exp(-k*t))/k,v:g.v0*Math.exp(-k*t)}};
function auto(){raw.tuck=g.ph==='run'?.96:0;raw.lean=g.ph==='air'?clamp(-wind*.6+.06*Math.sin(T*3),-1,1):0;raw.hx=raw.lean*.25;
 if(g.ph==='run'&&!g.push&&g.left<.012)g.push={t:clock,sharp:.93,auto:1};if(g.ph==='air'&&!g.landEv&&g.tta<.34){g.landEv={t:clock,arms:1}}}
function step(dt,real){
 if(g.ph==='run'){const s=g.d<.01?0:inS(g.d),A=W.inrunA(s);g.v=Math.max(1.2,g.v+(12.4*Math.sin(A)-lerp(.0066,.0006,ctl.tuck)*g.v*g.v)*dt);g.d-=g.v*dt;g.tuckSum+=ctl.tuck*(g.left>.35?1:0);g.tuckN+=g.left>.35?1:0;
  g.s=g.d<=0?0:inS(g.d);g.y=W.inrunY(g.s);g.left=g.d/Math.max(6,g.v*(1+.1*clamp(g.d/50)));
  if(g.d<=0){g.ph='air';g.air=0;g.s=g.y=0;g.edge=clock;g.vEdge=g.v;g.vx=g.v*.985;g.vy=-g.v*Math.tan(11*D)+1.2;thump(110,.9);if(g.push&&g.push.sharp>.12)resolvePush(g.push)}}
 else if(g.ph==='air'){g.air+=dt;if(!g.said&&clock-g.edge>wait())resolvePush(g.push);
  if(g.boost>0){const k=Math.min(g.boost,dt*30*g.power+.01);g.vy+=k;g.boost-=k}
  wind=windAt(g.air);const err=clamp(wind*.6+ctl.lean,-1.3,1.3);g.err=err;if(g.air>1){g.holdN++;if(Math.abs(err)<.24)g.hold++}
  g.rv+=(err*2.3-g.roll*3.2-g.rv*2.6)*dt;g.roll=clamp(g.roll+g.rv*dt,-.8,.8);g.x=clamp(g.x+(err*5-g.x*.4)*dt,-6,6);
  let pose=clamp(1-1.15*Math.max(0,Math.abs(err)-.12),.5,1)*.965;if(ctl.tuck>.35&&g.air>.8)pose*=.8;
  const sp=Math.hypot(g.vx,g.vy);g.vy+=(-9.81+5.95*pose*sp/29)*dt;g.vx+=(-.55-.5*(1-pose)-2.5*ss(205,240,g.s))*dt;g.s+=g.vx*dt;g.y+=g.vy*dt;g.v=sp;
  const gy=W.hillY(g.s),h=g.y-gy;g.tta=touchIn(sp,pose);
  if(h<=0){g.y=gy;g.ph='out';g.land=T;g.touch=clock;g.s0=g.s;g.v0=g.vx;g.tl=0;thump(85,1.3,.9)}}
 else if(g.ph==='out'){g.tl+=dt;const p=outAt(g.tl);g.s=p.s;g.y=W.hillY(g.s);g.v=p.v*1.1;g.roll*=1-dt*3;g.x*=1-dt*.8;wind*=1-dt;if(!g.done&&(g.landEv&&clock-g.touch>.08||clock-g.touch>wait()*.8))finish();
  if(g.tl>3.4&&document.body.dataset.st==='play'){document.body.dataset.st='menu'}if(g.mode==='body'&&g.tl>8)toGate()}}
function toGate(){Object.assign(g,{ph:'gate',d:D0,s:inS(D0),x:0,roll:0,rv:0,v:0,land:0,tl:0});g.y=W.inrunY(g.s);document.body.dataset.st=g.mode==='body'&&cameraOn?'play':'menu';$('res').hidden=true;body.reset();hold=0;Object.assign(raw,{tuck:0,lean:0});say('','')}
// ---- events ----
function handle(e){if(e.type==='push'){if(g.ph==='run'){if(g.left<.75&&e.sharp>=(g.push?.sharp??0))g.push=e}else if(g.ph==='air'&&!g.said&&e.t-g.edge<.6){if(e.sharp>.12)resolvePush(e);else g.push=g.push||e}}
 else if(e.type==='land'){if(g.ph==='air'&&g.air>1&&g.tta<1.35&&!g.landEv||g.ph==='out'&&!g.landEv&&!g.done)g.landEv=e}}
function pump(){while(events.length&&events[0].due<=clock)handle(events.shift());
 log.push([clock,{...raw}]);while(log.length>2&&log[1][0]<=clock-S.lag/1000)log.shift();Object.assign(ctl,log[0][1])}
// ---- body mode ----
const body=new Body(),video=$('cam'),camera=new Camera(video);let cameraOn=false,starting=false,hold=0,lastPose=null;
async function playBody(){camera.id=S.cam||'';startSound();$('body').disabled=true;starting=true;const st=$('stat');$('camnote').textContent='';try{await camera.start(onPose,t=>{$('camnote').textContent=t});cameraOn=camUse=true;setQ();$('pip').hidden=false;$('camnote').textContent='';$('camsel').replaceChildren(...camera.list.map((d,i)=>{const o=document.createElement('option');o.value=d.deviceId;o.textContent=d.label||`Камера ${i+1}`;o.selected=d.deviceId===camera.now;return o}));$('camrow').hidden=camera.list.length<2;g.mode='body';toGate()}
 catch(e){camera.stop();cameraOn=camUse=false;$('camnote').textContent=e.name==='NotAllowedError'?'Камера недоступна. Открой страницу в обычном браузере (Safari или Chrome, не в приложении Claude) и разреши камеру.':e.name==='NotFoundError'?'Камера не найдена на этом устройстве.':'Не получилось запустить распознавание: '+e.message}
 $('body').disabled=false;starting=false}
function stopBody(){camera.stop();cameraOn=camUse=false;setQ();$('pip').hidden=true;g.mode='hand';toGate()}
function onPose(p,aspect,cap){body.lead=clamp(camera.lat/1000,0,.16)*.75;lastPose=p;for(const e of body.update(p||[],aspect,cap))if(g.mode==='body')emit(e.type,clock-(performance.now()/1000-e.t),e.type==='push'?{sharp:e.sharp}:{arms:e.arms});
 if(body.bad>1||body.out.state==='lost')camera.again();const o=body.out;if(g.mode==='body')Object.assign(raw,o.state==='ready'?{tuck:o.tuck,lean:o.lean,hx:o.hx,hy:o.hy,arms:o.arms}:{});drawPip(p)}
const pc=$('skel').getContext('2d');
function shapePip(){const r=(video.videoWidth/video.videoHeight)||16/9,vm=Math.min(innerWidth,innerHeight)/100,w=Math.round(r>1?Math.min(420,Math.max(168,38*vm),innerWidth*.46):Math.min(220,Math.max(100,20*vm)));if($('pip').dataset.k===w+'/'+r)return;$('pip').dataset.k=w+'/'+r;$('pip').style.width=w+'px';$('pip').style.aspectRatio=r;document.body.style.setProperty('--pw',w+'px')}
function drawPip(p){shapePip();const c=pc.canvas,w=c.width=c.clientWidth*2,h=c.height=c.clientHeight*2;if(!p)return;const va=video.videoWidth/video.videoHeight||4/3,ca=w/h,sx=va>ca?h*va:w,sy=va>ca?h:w/va,X=q=>w/2-(q.x-.5)*sx,Y=q=>h/2+(q.y-.5)*sy;
 pc.lineCap='round';pc.lineWidth=5;pc.strokeStyle=body.out.state==='ready'?'#6ff0c2':'#ffb23e';pc.beginPath();for(const[a,b]of BONES)if((p[a].visibility??1)>.4&&(p[b].visibility??1)>.4){pc.moveTo(X(p[a]),Y(p[a]));pc.lineTo(X(p[b]),Y(p[b]))}pc.stroke();pc.fillStyle='#fff';for(const i of[0,11,12,13,14,15,16,23,24,25,26,27,28]){pc.beginPath();pc.arc(X(p[i]),Y(p[i]),6,0,7);pc.fill()}}
let slowFor=0,tried=0;
function gateBody(dt){if(camera.n>60&&camera.lat>130&&tried<2){slowFor+=dt;if(slowFor>2.5){slowFor=0;tried++;camera.repick()}}else slowFor=0;const o=body.out;let a,b='';if(o.state==='search'){a='Встань перед камерой';b='Хватит головы, плеч и пояса, ноги видеть не обязательно'}else if(o.state==='close'){a='Чуть дальше';b='Когда присядешь, плечи должны остаться в кадре'}else if(o.state==='up'){a='Подними камеру';b='Отклони экран ноутбука назад: голова не влезает'}else if(o.state==='down'){a='Опусти камеру';b='Наклони экран ноутбука к себе: снизу нужно место для приседа'}else if(o.state==='calibrate'){a='Стой ровно';b=`Запоминаю твой рост: ${Math.round(o.progress*100)}%`}else if(o.state==='lost'){a='Не вижу тебя';b='Вернись в кадр'}
 else{hold=ctl.tuck>.5?hold+dt:0;a=hold?'Держи позу':'Присядь, как лыжник';b=hold?`Старт через ${nf(Math.max(0,1.2-hold))}`:'Спина вперёд, руки назад';if(hold>=1.2){hold=0;start('body');return}}
 $('ask').textContent=a;$('asks').textContent=b}
// ---- television as a window ----
const head={x:0,y:0,tx:0,ty:0,seen:-99};const ZW=2.4;let winK=1;
function look3d(e){head.tx=clamp(e.clientX/innerWidth*2-1,-1,1);head.ty=clamp(1-e.clientY/innerHeight*2,-1,1);head.seen=clock}
function headStep(dt){let x=head.tx,y=head.ty;if(g.mode==='body'&&cameraOn){x=clamp(ctl.hx*1.5,-1.2,1.2);y=clamp((ctl.hy+.0)*.35,-1,1)}else if(g.mode==='hand'&&g.ph==='air'){x=ctl.lean*.8;y=0}else if(clock-head.seen>5){x=calm?0:Math.sin(clock*.9)*.55;y=calm?0:Math.sin(clock*.6)*.15}
 const k=Math.min(1,dt*14);head.x+=(x-head.x)*k;head.y+=(y-head.y)*k}
function applyWindow(dt){const want=S.win&&!S.off?S.winp/100*(g.ph==='air'?.6:g.ph==='out'?.5:1):0;winK+=(want-winK)*Math.min(1,dt*4);
 const hx=head.x*.42*winK,hy=head.y*.26*winK,m=cam.projectionMatrix.elements;cam.translateX(hx*ZW/m[0]);cam.translateY(hy*ZW/m[5]);m[8]=-hx;m[9]=-hy;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();return[hx,hy]}
// ---- camera & drawing ----
const mv=V(0,0,0),fw=V(0,0,0),up=V(0,0,0);let look=.6,flash=0,fovK=0;
function draw(dt,gdt){const run=g.ph==='run'||g.ph==='gate',air=g.ph==='air',out=g.ph==='out',fx=!S.off;
 const A=run?W.inrunA(g.s):air?Math.atan2(-g.vy,g.vx):W.hillA(g.s),fl=air?ss(0,.7,g.air):0,h0=run?0:g.y-W.hillY(g.s);
 const near=air&&g.landEv?ss(0,.25,clock-g.landEv.t):0,open=fl*(1-near);
 const pitch=run?A:air?lerp(lerp(11*D,A*.5-.05,fl),W.hillA(g.s),Math.max(near,g.air>1?1-ss(.3,2,h0):0)):A;
 rig.position.set(g.x,g.y,-g.s);rig.rotation.set(-pitch,0,-g.roll*.95);
 const tele=air?near:out&&g.landEv?Math.max(0,1-g.tl*.35):0;
 skis.forEach(k=>{const s=k.userData.s;k.position.set(s*lerp(.13,.24,open),.025,tele*s*.28);k.rotation.set(.12*open,-s*.21*open,-s*.3*open)});
 const tl=out?g.tl:0,hard=g.done&&(!g.landEv||g.touch-g.landEv.t<-.02)?1:0,dip=out?Math.exp(-tl*5)*Math.sin(tl*17)*.13+.12*Math.exp(-tl*3):0;
 const low=run?ctl.tuck:air?Math.max(1-ss(0,.2,g.air),near*.7):out?.5*Math.exp(-tl*1.2):0;
 fw.set(0,-Math.sin(pitch),-Math.cos(pitch));up.set(Math.sin(g.roll)*.9,Math.cos(pitch),-Math.sin(pitch)).normalize();
 cam.position.copy(rig.position).addScaledVector(up,lerp(run?1.38:1.0,.84,low)-(S.shake&&fx?dip:0)).addScaledVector(fw,lerp(lerp(.15,-.12,fl),-.05,run?1:0)-(out?.4:near*.35));
 const sk=S.shake&&fx?1:0,rm=sk*((run?.006:out?.008+hard*.05*Math.exp(-tl*1.6):.0016+.004*Math.abs(g.err||0))*g.v/28),n=(f,o)=>noise(T*f,o);cam.position.y+=n(17,1)*rm*1.4;
 const want=run?lerp(A*.88,.25,ss(.75,0,g.left)):air?lerp(.24,.19+A*.31,ss(0,1.4,g.air)):lerp(.50,.22,ss(0,2.6,tl));if(g.ph==='gate')look=want;look+=(want-look)*Math.min(1,dt*(run?14:7));
 cam.rotation.set(-look+n(11,2)*rm+(out?dip*.4*sk:0),-g.roll*.28+n(13,3)*rm*.6,-g.roll*.8-(air?ctl.lean*.10:0)+n(9,4)*rm);
 fovK+=(((run?ss(6,29,g.v)*.75:1)-(out?ss(.4,3,tl):0))-fovK)*Math.min(1,dt*3);
 let f=60+(S.fov&&fx?fovK*15+(air?9*g.power*Math.exp(-g.air*2.6):0):0);if(cam.aspect<1)f=Math.min(96,f*1.24);cam.fov=f;cam.updateProjectionMatrix();const[hx,hy]=applyWindow(dt);cam.updateMatrixWorld();
 const sh=world.userData.shadow,hg=Math.max(0,h0);sh.visible=!run&&g.s>3;sh.position.set(g.x+hg*.12,W.hillY(g.s)+.06,-g.s);sh.rotation.set(-Math.PI/2-W.hillA(g.s),0,0);sh.scale.set(1.5+hg*.16,3+hg*.16,1);sh.material.opacity=clamp(.85-hg*.03,.2,.85);
 const vel=g.ph==='gate'?V(0,0,0):air?V((g.err||0)*5,g.vy,-g.vx):V(0,-Math.sin(A)*g.v,-Math.cos(A)*g.v),str=fx?S.blur/100:0;
 world.userData.snow(cam.position,vel,gdt,S.snow&&fx?.12+clamp(g.v/28)*.36:0,.006+.016*str,air?wind*13:0);
 if(g.land)world.userData.spray(b=>{const p=outAt(Math.max(0,b-g.land));return V(0,W.hillY(p.s),-p.s+.6)},b=>outAt(Math.max(0,b-g.land)).v,T,g.land,g.land+2.6);else world.userData.spray(null,null,0,1,2);
 if((air&&g.s>120)||out)crowd();
 mv.copy(vel).multiplyScalar(.034*str);flash=air&&fx?Math.exp(-g.air*7)*.32*(.3+.7*g.power):0;
 post.render(world,cam,mv,{tunnel:str*clamp((g.v-12)/20)*(air?1:.7),flash,seed:T,n:S.gfx==='high'?20:camUse||S.gfx==='low'?11:20,cx:.5+hx/2,cy:.56+hy/2});
 ren.autoClear=false;ren.clearDepth();ren.render(fg,cam)}
const M=new THREE.Matrix4();let cf=0;
function crowd(){if(cf++%2)return;const c=world.userData.crowd;for(let i=0;i<c.seats.length;i++){const s=c.seats[i];c.im.getMatrixAt(i,M);M.elements[13]=s[1]+.6+(g.land?Math.abs(Math.sin(T*7+i*1.7))*.45:0);c.im.setMatrixAt(i,M)}c.im.instanceMatrix.needsUpdate=true}
// ---- HUD ----
function hud(){const r=g.ph==='run',a=g.ph==='air',gb=g.ph==='gate'&&g.mode==='body'&&cameraOn;
 $('spd').textContent=nf(g.v*3.6,0);$('dst').textContent=a?nf(W.arc(g.s),0)+' м':'';$('speed').hidden=gb;
 $('asking').hidden=!gb;
 $('tuckg').hidden=!r;if(r){$('tuckv').style.height=ctl.tuck*100+'%';$('tuckv').dataset.ok=ctl.tuck>.7;$('tuckt').textContent=ctl.tuck>.7?'Быстро':ctl.tuck>.35?'Ниже':'Присядь'}
 $('bar').hidden=!(r&&g.left<2.6);if(r){$('dot').style.left=clamp(1-g.left/2.6)*86+'%';$('tip').textContent=g.push?'Есть!':g.left<.36?'Толчок!':'Жди края стола'}
 const w=a&&g.air>1,cue=a&&g.air>1&&g.tta<.95;$('bal').hidden=!w;if(w){$('ball').style.left=50+clamp((g.err||0)/1.1,-1,1)*46+'%';$('ball').dataset.ok=Math.abs(g.err)<.24;$('lean').textContent=cue?(g.landEv?'Есть!':'Приседай!'):Math.abs(g.err)<.24?'Держи':wind>0?'Наклонись влево':'Наклонись вправо'}
 $('wind').hidden=!w||cue;if(w){$('wind').style.setProperty('--w',(wind<0?-1:1)*(.55+Math.abs(wind)*.75));$('windt').textContent=wind>0?'Ветер слева':'Ветер справа'}
 if(cameraOn)$('stat').textContent=camera.n>5?`${Math.round(camera.fps)} к/с, ${Math.round(camera.lat)} мс`:'Ищу тебя в кадре';
 if(!$('panel').hidden)$('diag').textContent=`Картинка: ${Math.round(1000/ad.ms)} к/с, ${cv.width}×${cv.height} на экране ${Math.round(innerWidth*devicePixelRatio)}×${Math.round(innerHeight*devicePixelRatio)}. `+(cameraOn?`Камера: ${video.videoWidth}×${video.videoHeight}, ${Math.round(camera.fps)} к/с. Распознавание: ${Math.round(camera.ms)} мс (${camera.mode}${camera.direct?', напрямую':''}), всего ${Math.round(camera.lat)} мс.`:'Камера выключена.')}
// ---- finger, mouse, keys: hold = squat, flick up = push ----
let pid=null,px=0,py=0,trail=[],touch=false;
const flick=()=>{const a=trail[0],b=trail[trail.length-1];if(!a||b.t-a.t<.01)return 0;return(a.y-b.y)/innerHeight/(b.t-a.t)};
const st=()=>document.body.dataset.st;
cv.addEventListener('pointerdown',e=>{if(st()!=='play'||g.mode!=='hand'){look3d(e);return}pid=e.pointerId;px=e.clientX;py=e.clientY;touch=e.pointerType!=='mouse';trail=[{t:e.timeStamp/1000,y:py}];try{cv.setPointerCapture(pid)}catch{}if(g.ph==='run')raw.tuck=1;else if(g.ph==='air'&&!touch)emit('land',clock,{arms:1})});
addEventListener('pointermove',e=>{if(e.target.closest?.('#panel'))return;if(pid===null)look3d(e);if(g.mode!=='hand'||g.ph!=='air')return;if(e.pointerType==='mouse')raw.lean=clamp((e.clientX/innerWidth*2-1)*1.7,-1,1)});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;trail.push({t:e.timeStamp/1000,y:e.clientY});while(trail[0].t<e.timeStamp/1000-.12)trail.shift();if(g.ph==='air'&&touch){raw.lean=clamp((e.clientX-px)/(Math.min(innerWidth,innerHeight)*.3),-1,1);if(e.clientY-py>innerHeight*.09){emit('land',clock,{arms:1});py=1e9}}});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId!==pid)return;pid=null;if(g.ph==='run'){raw.tuck=0;emit('push',clock,{sharp:clamp(.62+flick()*.32,.62,1)})}else if(touch)raw.lean=0});
const keys=new Set();const side=()=>{raw.lean=(keys.has('ArrowRight')?.6:0)-(keys.has('ArrowLeft')?.6:0)};
addEventListener('keydown',e=>{const inField=e.target.closest?.('input,button');if(e.key.toLowerCase()==='e'||e.key.toLowerCase()==='у'){S.off=!S.off;sync()}if(inField||g.mode==='body')return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){keys.add(e.key);if(g.mode==='hand'&&g.ph==='air')side();e.preventDefault()}
 if(e.key===' '||e.key==='ArrowDown'){e.preventDefault();if(e.repeat)return;if(st()!=='play'&&e.key===' '){start('hand');raw.tuck=1}else if(g.mode==='hand'){if(g.ph==='run')raw.tuck=1;else if(g.ph==='air')emit('land',clock,{arms:1})}}});
addEventListener('keyup',e=>{if(keys.delete(e.key)&&g.mode==='hand')side();if((e.key===' '||e.key==='ArrowDown')&&g.mode==='hand'&&g.ph==='run'&&raw.tuck){raw.tuck=0;emit('push',clock,{sharp:.85})}});
$('body').onclick=playBody;$('go').onclick=()=>{if(cameraOn)stopBody();start('hand')};$('watch').onclick=()=>{if(cameraOn)stopBody();start('auto')};$('stop').onclick=stopBody;$('camsel').onchange=e=>{camera.stop();camera.id=S.cam=e.target.value;save();camera.n=0;camera.pt=0;playBody()};
$('tune').onclick=()=>{const p=$('panel');p.hidden=!p.hidden;$('tune').setAttribute('aria-expanded',!p.hidden)};
const checks=['win','comp','fov','shake','snow','slow','sound'],ranges={blur:'%',winp:'%',lag:' мс',tv:' мс'};
function sync(){for(const k in ranges){$(k).value=S[k];$(k+'v').textContent=S[k]+ranges[k]}for(const k of checks)$('f-'+k).checked=S[k];for(const r of document.getElementsByName('gfx'))r.checked=r.value===S.gfx;$('cmp').setAttribute('aria-pressed',S.off);$('cmp').textContent=S.off?'Включить эффекты':'Сравнить без эффектов'}
$('cmp').onclick=()=>{S.off=!S.off;sync()};for(const k in ranges)$(k).oninput=e=>{S[k]=+e.target.value;S.off=false;sync();save()};for(const k of checks)$('f-'+k).onchange=e=>{S[k]=e.target.checked;sync();save()};
for(const r of document.getElementsByName('gfx'))r.onchange=()=>{S.gfx=r.value;lvl=0;ad.skip=60;setQ();save()};
if(document.fullscreenEnabled){$('full').hidden=false;$('full').onclick=()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{$('full').hidden=true})}}
sync();setQ();
// ---- how late the television is: tap along with a steady flash ----
let beat=null;
function beatStop(t){beat=null;$('beat').hidden=true;$('tvnote').textContent=t}
$('tvtest').onclick=()=>{$('panel').hidden=true;$('beat').hidden=false;$('beatn').textContent='Смотри на экран и нажимай в такт вспышкам';beat={t0:performance.now()+1200,hits:[]};const run=()=>{if(!beat)return;const u=(performance.now()-beat.t0)/800,k=Math.floor(u),f=u-k;$('beatdot').style.transform=`translateX(${(k%2?1-f:f)*100-50}cqw)`;$('beatl').dataset.on=$('beatr').dataset.on='0';if(u>-.1&&f<.12)$(k%2?'beatr':'beatl').dataset.on='1';if(u>24)return beatStop('Не хватило нажатий, попробуй ещё раз');requestAnimationFrame(run)};run()};
const beatHit=()=>{const u=(performance.now()-beat.t0)/800;if(u<1.5)return;beat.hits.push((u-Math.round(u))*800);const n=beat.hits.length;$('beatn').textContent=`Ещё ${12-n}`;if(n>=12){const h=beat.hits.slice(2).sort((a,b)=>a-b),m=h[h.length>>1],sp=h[h.length-3]-h[2];if(sp>140)return beatStop('Нажатия вышли неровными, попробуй ещё раз');S.tv=clamp(Math.round(m/10)*10,0,250);sync();save();beatStop(`Экран опаздывает примерно на ${S.tv} мс, поправка включена`);$('panel').hidden=false}};
$('beat').addEventListener('pointerdown',e=>{if(e.target.id==='beatx')return;e.preventDefault();if(beat)beatHit()});$('beatx').onclick=()=>beatStop('');
addEventListener('keydown',e=>{if(!beat)return;e.stopImmediatePropagation();if(e.key==='Escape')return beatStop('');if(!e.repeat&&e.key===' '){e.preventDefault();beatHit()}},true);
// ---- loop ----
let last=0,beatN=0;g.y=W.inrunY(g.s);
function sim(dt){clock+=dt;if(g.mode==='auto')auto();pump();if(g.ph==='gate'&&g.mode==='body'&&cameraOn)gateBody(dt);
 const slow=S.slow&&!S.off&&g.ph==='air'?1-.6*Math.exp(-g.air*4.2):1;let r=dt*slow;T+=r;const all=r;while(r>1e-6){const h=Math.min(r,1/120);if(g.ph!=='gate')step(h);r-=h}return all}
function tick(dt){const gd=sim(dt);headStep(dt);draw(dt,gd);hud();
 updateSound({on:S.sound&&g.ph!=='gate',v:g.v,air:g.ph==='air'?1:0,ground:g.ph==='run'?1:g.ph==='out'?Math.exp(-g.tl*.5):0,crowd:g.ph==='out'?Math.max(.25,1-g.tl*.16):g.ph==='air'?ss(130,230,g.s)*.4:0,gust:clamp(Math.abs(wind),0,1)})}
function loop(now){if(cameraOn&&last&&now-last<12){requestAnimationFrame(loop);return}// 60 pictures a second are enough while the camera works
 const dt=Math.min(.1,(now-last)/1000||.016);if(last&&!document.hidden)adapt(now-last,starting,cameraOn&&camera.n>40?camera.lat:0);last=now;// while recognition starts or the player gets ready, draw less often and leave the power to it
 beatN++;const skip=starting?beatN%10:cameraOn&&g.ph==='gate'?beatN%2:0;if(skip)sim(dt);else tick(dt);if(!window.__hold)requestAnimationFrame(loop)}
$('load').remove();document.body.dataset.st='menu';requestAnimationFrame(loop);
window.skyjump={adapt,ad,get q(){return q},g,S,raw,ctl,body,camera,emit,tick,sim,start,wind:()=>wind,get clock(){return clock}};
