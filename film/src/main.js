import * as THREE from 'three';
import {V,clamp,lerp,ss,ease,noise} from './util.js';
import {Figure,norm,track,mixPose} from './body.js';
import * as WLD from './world.js';
import {buildRoom,TV} from './room.js';
import fC from '../../node_modules/@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-cyrillic-800-italic.woff2';
import fL from '../../node_modules/@fontsource/sofia-sans-extra-condensed/files/sofia-sans-extra-condensed-latin-800-italic.woff2';
import oC from '../../node_modules/@fontsource-variable/onest/files/onest-cyrillic-wght-normal.woff2';
import oL from '../../node_modules/@fontsource-variable/onest/files/onest-latin-wght-normal.woff2';
const W=1920,H=1080,D=Math.PI/180;export const DUR=18.6;
// ---- key times ----
const Tg=1.9,Tk=6.4,Tl=12.9;
const D0=84;
const inS=(()=>{const a=[0];for(let s=0;s>-86;s-=.25)a.push(a[a.length-1]+Math.hypot(.25,WLD.inrunY(s-.25)-WLD.inrunY(s)));return d=>{let i=0;while(i<a.length-1&&a[i+1]<d)i++;return -(i+(d-a[i])/(a[i+1]-a[i]||1))*.25}})();
const VF=WLD.LAND/(Tl-Tk);
function run(t){ // -> {s,y,A,v(kmh),ph}
 if(t<Tk){const T=Tk-Tg,u=clamp((t-Tg)/T);const vf=VF*1.02,p=vf*T/D0;const f=u<=0?0:Math.pow(u,p);const d=D0*(1-f);const s=d<.01?0:inS(d);return{s,y:WLD.inrunY(s),A:WLD.inrunA(s),v:D0*p*Math.pow(u,p-1)/T,ph:0}}
 if(t<Tl){const s=(t-Tk)*VF;return{s,y:WLD.flightY(s),A:WLD.flightA(s),v:VF*lerp(1.02,1.1,(t-Tk)/(Tl-Tk)),ph:1}}
 const u=t-Tl,k=.26;const s=WLD.LAND+VF*(1-Math.exp(-k*u))/k;return{s,y:WLD.hillY(s)+.02,A:WLD.hillA(s),v:VF*1.08*Math.exp(-k*u),ph:2}}
// ---- poses: person in the room ----
const P={stand:norm({py:.962,pf:0,lean:.05,arm:{sw:.08,ab:.12,el:.25}}),
 crouch:norm({py:.57,pf:-.2,lean:1.22,head:.12,arm:{sw:-.12,ab:.16,el:.08},foot:{x:.13}}),
 load:norm({py:.53,pf:-.17,lean:1.18,head:.1,arm:{sw:-.2,ab:.16,el:.08},foot:{x:.13}}),
 ext:norm({py:1.03,pf:.07,lean:.34,head:.05,arm:{sw:-.35,ab:.2,el:.04},foot:{x:.13,y:.15,pitch:.55}}),
 fly:norm({py:.935,pf:-.09,lean:.72,head:.12,arm:{sw:-.3,ab:.5,el:.05},foot:{x:.13}}),
 flyL:norm({py:.93,pf:-.09,px:-.04,roll:-.16,lean:.7,head:.12,armL:{sw:-.25,ab:.3,el:.1},armR:{sw:-.2,ab:.95,el:.1},foot:{x:.13,dx:0}}),
 flyR:norm({py:.93,pf:-.09,px:.04,roll:.17,lean:.74,head:.12,armL:{sw:-.2,ab:.95,el:.1},armR:{sw:-.25,ab:.3,el:.1},foot:{x:.13}}),
 tele:norm({py:.75,pf:-.02,lean:.12,head:.05,arm:{sw:.05,ab:1.42,el:.12},footL:{x:.09,f:.38},footR:{x:.1,f:-.36,y:.14,pitch:.6}}),
 tel2:norm({py:.86,pf:0,lean:.1,head:.02,arm:{sw:.05,ab:1.3,el:.2},footL:{x:.1,f:.2},footR:{x:.1,f:-.15}}),
 cheer:norm({py:.955,pf:0,lean:-.04,head:-.12,arm:{sw:.1,ab:2.5,el:.35,up:1}}),
 cheer2:norm({py:.90,pf:0,lean:.03,head:-.05,arm:{sw:.1,ab:2.35,el:.9,up:1}})};
const KP=[[0,P.stand],[1.05,P.stand],[1.85,P.crouch],[6.02,P.crouch],[6.24,P.load],[6.47,P.ext,'snap'],[7.15,P.fly],[8.3,P.flyR],[9.3,P.fly],[10.2,P.flyL],[11.3,P.fly],[12.45,P.fly],[12.86,P.tele],[13.7,P.tele],[14.3,P.tel2],[14.75,P.cheer],[15.2,P.cheer2],[15.6,P.cheer],[16.05,P.cheer2],[16.5,P.cheer],[17.2,P.stand]];
const sit=norm({py:.5,pf:-.02,lean:.28,head:.05,arm:{sw:.75,ab:.12,el:.75},foot:{x:.13,f:.42}}),sitUp=norm({py:.5,pf:-.02,lean:.05,head:0,arm:{sw:.1,ab:2.45,el:.4,up:1},foot:{x:.13,f:.42}}),
 sitE=norm({py:.5,pf:.02,lean:.5,head:.05,arm:{sw:.9,ab:.1,el:1.0},foot:{x:.13,f:.38}}),
 st2=norm({py:.955,pf:.42,lean:.04,head:0,arm:{sw:.1,ab:2.45,el:.45,up:1},foot:{x:.13,f:.42}}),st3=norm({py:.955,pf:.42,lean:.04,head:0,arm:{sw:.1,ab:2.2,el:1,up:1},foot:{x:.13,f:.42}});
const KQ=[[0,sit],[3,sitE],[14.2,sitE],[14.9,st2],[15.4,st3],[15.85,st2],[16.4,st3],[17,st2]];
// ---- poses: jumper on skis ----
const F={run:norm({py:.55,pf:-.12,lean:1.38,head:.35,arm:{sw:-.08,ab:.08,el:.02},foot:{x:.13,y:.15}}),
 ext:norm({py:.98,pf:.3,lean:.85,head:.5,arm:{sw:-.1,ab:.1,el:.02},foot:{x:.13,y:.15}}),
 fly:norm({py:.60,pf:.72,lean:1.3,head:.78,arm:{sw:-.14,ab:.2,el:.04},foot:{x:.21,y:.15}}),
 tele:norm({py:.78,pf:.02,lean:.2,head:.1,arm:{sw:.05,ab:1.4,el:.1},footL:{x:.1,f:.32,y:.15},footR:{x:.1,f:-.3,y:.19,pitch:.4}})};
const KJ=[[0,F.run],[Tk-.05,F.run],[Tk+.2,F.ext,'snap'],[Tk+.75,F.fly],[Tl-.5,F.fly],[Tl,F.tele]];
const sway=t=>.16*Math.sin((t-7.1)*1.55)*ss(7,7.8,t)*(1-ss(11.8,12.4,t));

let ren,world,room,player,pal,jumper,skis,gcam,rcam,pcam,tvCanvas,tg,tvTex,out,og,bl,bg;
export async function init(){
 for(const[n,s,u,w]of[['Sofia',fC,'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116','800'],['Sofia',fL,'U+0000-00FF,U+2013-2014,U+2212','800'],['Onest',oC,'U+0301,U+0400-045F,U+0490-0491,U+2116','100 900'],['Onest',oL,'U+0000-00FF,U+2013-2014,U+2212','100 900']]){const f=new FontFace(n,`url(${s})`,{unicodeRange:u,weight:w});await f.load();document.fonts.add(f)}
 await document.fonts.ready;
 const c=document.createElement('canvas');ren=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});ren.setPixelRatio(1);ren.setSize(W,H,false);ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFShadowMap;ren.shadowMap.autoUpdate=false;ren.autoClear=true;
 tvCanvas=document.createElement('canvas');tvCanvas.width=W;tvCanvas.height=H;tg=tvCanvas.getContext('2d');tvTex=new THREE.CanvasTexture(tvCanvas);tvTex.colorSpace=THREE.SRGBColorSpace;tvTex.anisotropy=4;
 out=document.createElement('canvas');out.width=W;out.height=H;og=out.getContext('2d');bl=document.createElement('canvas');bl.width=480;bl.height=270;bg=bl.getContext('2d');
 world=WLD.buildWorld();room=buildRoom(tvTex);
 player=new Figure('person',{top:'#ff6a2b',leg:'#27304d',skin:'#e0a583',hair:'#3a241a',shoe:'#f1f1f4'},.019);player.g.position.set(-.46,0,.1);room.add(player.g);
 pal=new Figure('person',{top:'#1fa7a0',leg:'#4a5a86',skin:'#eab493',hair:'#7a3f22',shoe:'#f4e8d6'},.019);pal.long=true;pal.g.position.set(-2.45,0,-.75);pal.g.rotation.y=-.6;pal.g.scale.setScalar(.95);room.add(pal.g);
 jumper=new Figure('jumper',{top:'#ff6a2b',yoke:'#fff1e4',sleeve:'#ff6a2b',fore:'#1b2b63',leg:'#1b2b63',shin:'#ff6a2b',skin:'#e0a583',helm:'#f7f8ff',gog:'#141a33',glove:'#141a33',shoe:'#f2f4fb'},.017);
 jumper.g.rotation.order='YXZ';skis=[makeSk(-1),makeSk(1)];world.add(jumper.g);
 gcam=new THREE.PerspectiveCamera(62,W/H,.12,16000);gcam.rotation.order='YXZ';rcam=new THREE.PerspectiveCamera(38,W/H,.05,40);pcam=new THREE.PerspectiveCamera(40,3/4,.05,20)}
function makeSk(s){const g=WLD.makeSkis();const h=new THREE.Group();h.add(g);h.userData.s=s;jumper.g.add(h);return h}
const shake=(t,f,a)=>noise(t*f,3.7+f)*a;
function fpv(t){return t<8.75||t>=11.35}
function renderGame(t,vw,vh){
 const r=run(t),fp=fpv(t),pos=V(0,r.y,-r.s);const sw=sway(t);
 // jumper
 const g=jumper.g;g.position.copy(pos);g.position.x=sw*2.2;
 let pitch;const fl=ss(Tk,Tk+.7,t)*(1-ss(Tl-.35,Tl,t));
 const base=t<Tk?r.A:t<Tl?lerp(lerp(11*D,r.A*.5-.06,ss(Tk,Tk+.7,t)),WLD.hillA(WLD.LAND),ss(Tl-.4,Tl,t)):r.A;pitch=base;
 g.rotation.set(-pitch,0,-sw*.9);
 const J=jumper.set(track(KJ,t));
 for(const h of skis){const s=h.userData.s,S=s<0?'L':'R';const a=J['ank'+S];h.position.set(a.x+s*.0,a.y-.125,a.z);h.rotation.order='YXZ';h.rotation.set(.12*fl,-s*.21*fl,-s*.3*fl)}
 for(const k in jumper.m)jumper.m[k].visible=!fp||false;
 for(const h of skis)h.position.x+=fp?h.userData.s*.03*fl:0;
 // shadow
 const sh=world.userData.shadow,gy=t<Tk?WLD.inrunY(r.s):WLD.hillY(r.s),ga=t<Tk?r.A:WLD.hillA(r.s);const hgt=Math.max(0,r.y-gy);sh.position.set(g.position.x*.9+hgt*.12,gy+.06,-r.s);sh.rotation.set(-Math.PI/2-ga,0,0);sh.scale.set(1.5+hgt*.16,3+hgt*.16,1);sh.material.opacity=clamp(.85-hgt*.035,.2,.85)*(r.s>3||t<Tk?1:0);sh.visible=!(fp&&t<Tk);
 // camera
 const vel=V(0,-Math.tan(r.A),-1).multiplyScalar(r.v);
 if(fp){const landK=ss(Tl-.45,Tl,t),land=Math.exp(-Math.max(0,t-Tl)*5)*(t>Tl?1:0)*Math.sin((t-Tl)*17)*.13;
  const crouch=t<Tk?1:1-ss(Tk,Tk+.22,t);const h=lerp(lerp(1.02,.98,fl),.86,crouch)+landK*.02-land-(t>Tl?.12*Math.exp(-(t-Tl)*3):0),bk=lerp(lerp(.2,-.12,fl),-.05,crouch)-landK*.45;
  const fw=V(0,-Math.sin(pitch),-Math.cos(pitch)),up=V(0,Math.cos(pitch),-Math.sin(pitch));
  gcam.position.copy(g.position).addScaledVector(up,h).addScaledVector(fw,bk);
  const rum=(t<Tk&&t>Tg?.006*r.v/28:0)+(t>Tl?.008*r.v/28:0);gcam.position.y+=shake(t,17,rum*1.4);
  let look;if(t<Tk)look=lerp(r.A*.93+.02,.30,ss(5.6,6.4,t));else if(t<Tl)look=lerp(.30,.47,ss(Tk,Tk+1.5,t))+.05*ss(11.3,12.5,t);else look=lerp(.52,.24,ss(Tl,Tl+2.6,t))+land*.5;
  if(t<Tk)look=lerp(r.A*.90,.30,ss(5.7,6.4,t));
  gcam.rotation.set(-look+shake(t,11,rum),sw*-.25+shake(t+9,13,rum*.6),-sw*.8+shake(t+4,9,rum));
  gcam.fov=lerp(58,72,ss(Tg+.5,Tk,t))+6*Math.exp(-Math.max(0,t-Tk)*2.5)*(t>=Tk?1:0);}
 else{const u=(t-8.75)/2.6,e=u;const az=lerp(.95,-.32,e*e*(3-2*e)*.75+e*.25),R=lerp(3.7,5.2,e),el=lerp(.12,.36,e);const c=g.position.clone().add(V(0,.55,-.5));
  gcam.position.set(c.x+Math.sin(az)*Math.cos(el)*R,c.y+Math.sin(el)*R,c.z+Math.cos(az)*Math.cos(el)*R);gcam.position.x+=shake(t,1.3,.12);gcam.position.y+=shake(t+5,1.1,.1);
  const tgt=c.clone().add(V(0,lerp(.1,-.35,e),-lerp(.35,3.0,e)));gcam.lookAt(tgt);gcam.rotation.z+=-sw*.25;gcam.fov=48}
 gcam.updateProjectionMatrix();
 world.userData.snow(gcam.position,vel,t,clamp(r.v/28)*.42);
 world.userData.spray(b=>{const q=run(b);return V(0,q.y,-q.s+.6)},b=>run(b).v,t,Tl,Tl+2.4);
 {const c=world.userData.crowd,m=new THREE.Matrix4();if(t>11){for(let i=0;i<c.seats.length;i++){const s=c.seats[i];c.im.getMatrixAt(i,m);const j=t>Tl-.3?Math.abs(Math.sin(t*7+i*1.7))*.45:0;m.elements[13]=s[1]+.6+j;c.im.setMatrixAt(i,m)}c.im.instanceMatrix.needsUpdate=true}}
 ren.toneMapping=THREE.NoToneMapping;ren.setViewport(0,0,vw,vh);ren.setScissor(0,0,vw,vh);ren.setScissorTest(true);ren.render(world,gcam);return r}
// ---- 2D helpers ----
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
const nf=(x,d=1)=>x.toFixed(d).replace('.',',');
function txt(g,s,x,y,size,o={}){g.save();g.font=`${o.w||800} ${size}px ${o.f||'Sofia'}`;g.textAlign=o.a||'left';g.textBaseline=o.b||'alphabetic';g.globalAlpha*=o.al??1;if(o.sh!==0){g.shadowColor='rgba(6,12,36,.55)';g.shadowBlur=o.sh||18;g.shadowOffsetY=2}g.fillStyle=o.c||'#fff';g.letterSpacing=(o.ls||0)+'px';g.fillText(s,x,y);const w=g.measureText(s).width;g.restore();return w}
const BONES=[['shL','shR'],['shL','elL'],['elL','wrL'],['shR','elR'],['elR','wrR'],['shL','hipL'],['shR','hipR'],['hipL','hipR'],['hipL','kneeL'],['kneeL','ankL'],['hipR','kneeR'],['kneeR','ankR'],['ankL','toeL'],['ankR','toeR']];
function skeleton(g,cam,w,h,al,lw){const q={};for(const k in player.J){const v=player.J[k];if(!/^(sh|el|wr|hip|knee|ank|toe|head)/.test(k))continue;const p=v.clone().add(player.g.position).project(cam);q[k]=[(p.x*.5+.5)*w,(.5-p.y*.5)*h]}
 g.save();g.globalAlpha=al;g.lineCap='round';g.strokeStyle='#8ff5e0';g.lineWidth=lw;g.shadowColor='#26e0bd';g.shadowBlur=lw*4;g.beginPath();for(const[a,b]of BONES){g.moveTo(...q[a]);g.lineTo(...q[b])}g.moveTo(...q.head);g.lineTo((q.shL[0]+q.shR[0])/2,(q.shL[1]+q.shR[1])/2);g.stroke();g.fillStyle='#fff';for(const k in q){if(k==='toeL'||k==='toeR')continue;g.beginPath();g.arc(...q[k],lw*1.55,0,7);g.fill()}g.restore();return q}
const PW=330,PH=440;
function composite(t,vw,vh,r){const g=tg;g.save();g.globalCompositeOperation='source-over';g.globalAlpha=1;g.imageSmoothingQuality='high';g.drawImage(ren.domElement,0,H-vh,vw,vh,0,0,W,H);
 // speed blur
 const sp=clamp((r.v-12)/18)*(fpv(t)?1:.0);if(sp>0){const cy=H*(t<Tk?.42:.40);for(const e of[.004,.008,.016,.03]){const k=1+e*sp,w=W*k,h=H*k;g.globalAlpha=e>.02?.3:.5;og.globalAlpha=1;og.drawImage(tvCanvas,0,0);g.drawImage(out,W/2-w/2,cy-cy*k,w,h)}g.globalAlpha=1}
 // bloom
 bg.globalCompositeOperation='source-over';bg.filter='none';bg.drawImage(tvCanvas,0,0,480,270);bg.globalCompositeOperation='multiply';bg.drawImage(bl,0,0);bg.drawImage(bl,0,0);bg.drawImage(bl,0,0);bg.globalCompositeOperation='copy';bg.filter='blur(9px)';bg.drawImage(bl,0,0);bg.filter='none';
 g.globalCompositeOperation='lighter';g.globalAlpha=.38;g.drawImage(bl,0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=1;
 const vg=g.createRadialGradient(W/2,H*.48,H*.45,W/2,H*.5,H*1.08);vg.addColorStop(0,'rgba(6,10,34,0)');vg.addColorStop(1,'rgba(6,10,34,.55)');g.fillStyle=vg;g.fillRect(0,0,W,H);
 // take-off & landing flash
 const fk=t>=Tk?Math.exp(-(t-Tk)*7)*.38:0;if(fk>.01){g.fillStyle=`rgba(255,244,230,${fk})`;g.fillRect(0,0,W,H)}
 g.restore()}
const OR='#ff7a3a',GR='#6ff0c2';
function hud(t,r){const g=tg;g.save();
 const M=72;
 // bottom scrim
 const k=g.createLinearGradient(0,H-330,0,H);k.addColorStop(0,'rgba(8,14,42,0)');k.addColorStop(1,'rgba(8,14,42,.62)');g.fillStyle=k;g.fillRect(0,H-330,W,330);
 if(t<14.05){// speed
  const a=ss(Tg-.6,Tg,t)*(1-ss(13.7,14.05,t));g.globalAlpha=a;
  const n=txt(g,nf(r.v*3.6),W-M-118,H-78,150,{a:'right'});txt(g,'км/ч',W-M-104,H-78,58,{c:'#d5e0ff'});g.globalAlpha=1}
 if(t<Tg){const u=clamp((t-.4)/(Tg-.4));const n=Math.floor(u*4);for(let i=0;i<3;i++){g.beginPath();g.arc(W/2+(i-1)*120,170,40,0,7);g.fillStyle=t>Tg-.38?'#38e08f':i<n?'#ff4a38':'rgba(10,18,50,.65)';g.shadowColor=g.fillStyle;g.shadowBlur=i<n?50:0;g.fill()}g.shadowBlur=0}
 else if(t<Tg+.5){g.globalAlpha=1-ss(Tg+.2,Tg+.5,t);for(let i=0;i<3;i++){g.beginPath();g.arc(W/2+(i-1)*120,170,40,0,7);g.fillStyle='#38e08f';g.shadowColor='#38e08f';g.shadowBlur=50;g.fill()}g.shadowBlur=0;g.globalAlpha=1}
 // timing bar
 if(t>Tg&&t<Tk+1.25){const a=ss(3.6,4.1,t)*(1-ss(Tk+.9,Tk+1.25,t));g.globalAlpha=a;const x=W/2-330,y=H-120,w=660;rr(g,x,y,w,20,10);g.fillStyle='rgba(12,20,58,.75)';g.fill();const zx=x+w*.86;rr(g,zx-34,y-5,68,30,8);g.fillStyle='rgba(111,240,194,.35)';g.fill();g.fillStyle=GR;g.fillRect(zx-2.5,y-14,5,48);
  const u=clamp((t-3.6)/(Tk-3.6));const mx=lerp(x+10,zx-3,t<Tk?u*u*.35+u*.65:1);g.beginPath();g.arc(mx,y+10,19,0,7);g.fillStyle=t<Tk?'#fff':OR;g.shadowColor=OR;g.shadowBlur=t<Tk?0:40;g.fill();g.shadowBlur=0;
  if(t<Tk)txt(g,t>5.95?'ТОЛЧОК!':'ЖДИ КРАЯ СТОЛА',W/2,y-34,t>5.95?86:54,{a:'center',c:t>5.95?OR:'#fff'});g.globalAlpha=1}
 if(t>=Tk&&t<Tk+1.6){const u=t-Tk,s=1+.5*Math.exp(-u*11);g.save();g.globalAlpha=ss(0,.08,u)*(1-ss(1.25,1.6,u));g.translate(W/2,300);g.scale(s,s);txt(g,'ОТЛИЧНЫЙ ТОЛЧОК',0,0,128,{a:'center'});txt(g,'на 12 мс раньше края',0,62,54,{a:'center',c:GR});g.restore()}
 // distance
 if(t>Tk+1.2&&t<13.5){const a=ss(Tk+1.2,Tk+1.7,t)*(1-ss(12.96,13.06,t));g.globalAlpha=a;const d=WLD.arc(Math.min(r.s,WLD.LAND));const w=txt(g,nf(d),W/2+70,176,170,{a:'right'});txt(g,'м',W/2+88,176,84,{c:'#d5e0ff'});g.globalAlpha=1}
 // balance gauge
 if(t>Tk+1.2&&t<12.7){const a=ss(Tk+1.2,Tk+1.7,t)*(1-ss(12.3,12.7,t));g.globalAlpha=a;const cx=W/2,cy=H+118,R=250;g.lineCap='round';const arcw=(a0,a1,c,w)=>{g.beginPath();g.arc(cx,cy,R,-Math.PI/2+a0,-Math.PI/2+a1);g.strokeStyle=c;g.lineWidth=w;g.stroke()};arcw(-.75,.75,'rgba(12,20,58,.75)',22);arcw(-.2,.2,'rgba(111,240,194,.75)',22);
  const an=-sway(t)*3.4;const px=cx+Math.sin(an)*R,py=cy-Math.cos(an)*R;g.beginPath();g.arc(px,py,20,0,7);const ok=Math.abs(an)<.24;g.fillStyle=ok?'#fff':OR;g.shadowColor=ok?GR:OR;g.shadowBlur=30;g.fill();g.shadowBlur=0;txt(g,ok?'ДЕРЖИ ПОЗУ':an>0?'ВЕТЕР СЛЕВА':'ВЕТЕР СПРАВА',cx,H-172,54,{a:'center',c:ok?'#fff':OR});g.globalAlpha=1}
 // result
 if(t>=Tl+.12){const u=t-Tl-.12,s=1+.45*Math.exp(-u*10);const big=1-ss(14.35,14.9,t);
  if(big>0){g.save();g.globalAlpha=ss(0,.1,u)*big;g.translate(W/2,330);g.scale(s,s);txt(g,nf(Math.round(WLD.arc(WLD.LAND)*2)/2)+' м',0,0,270,{a:'center'});txt(g,'ЛИЧНЫЙ РЕКОРД',0,92,92,{a:'center',c:OR});g.restore()}
  const b=ss(14.5,15.0,t);if(b>0){g.save();g.globalAlpha=b;g.fillStyle='rgba(9,16,46,.62)';g.fillRect(0,0,W,H);const x=300,w=W-600;txt(g,'ТАБЛИЦА ВЕЧЕРА',W/2,220,120,{a:'center'});[['1','Игрок 1',nf(Math.round(WLD.arc(WLD.LAND)*2)/2)+' м','rgba(255,106,43,.95)'],['2','Игрок 2','твой ход','rgba(31,167,160,.95)']].forEach((q,i)=>{const y=330+i*230;rr(g,x,y,w,190,28);g.fillStyle=q[3];g.fill();txt(g,q[0],x+60,y+140,150,{sh:0});txt(g,q[1],x+190,y+136,130,{sh:0});txt(g,q[2],x+w-60,y+136,130,{a:'right',sh:0})});g.restore()}}
 g.restore()}
function pip(t){const a=ss(2.0,2.5,t)*(1-ss(14.0,14.4,t));if(a<=0)return;
 pcam.position.set(-.3,.85,-2.75);pcam.lookAt(-.46,1.0,.1);room.userData.front.intensity=5;pcam.updateMatrixWorld();pcam.updateProjectionMatrix();ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.5;ren.setViewport(0,0,PW,PH);ren.setScissor(0,0,PW,PH);ren.setScissorTest(true);ren.render(room,pcam);room.userData.front.intensity=0;
 const g=tg,x=64,y=H-64-PH;g.save();g.globalAlpha=a;rr(g,x-5,y-5,PW+10,PH+10,33);g.fillStyle='rgba(255,255,255,.92)';g.fill();rr(g,x,y,PW,PH,28);g.clip();g.save();g.translate(x+PW,y);g.scale(-1,1);g.drawImage(ren.domElement,0,H-PH,PW,PH,0,0,PW,PH);g.restore();g.fillStyle='rgba(8,14,42,.18)';g.fillRect(x,y,PW,PH);g.translate(x,y);g.save();g.translate(PW,0);g.scale(-1,1);skeleton(g,pcam,PW,PH,a,3.4);g.restore();
 const k=g.createLinearGradient(0,0,0,80);k.addColorStop(0,'rgba(8,14,42,.8)');k.addColorStop(1,'rgba(8,14,42,0)');g.fillStyle=k;g.fillRect(0,0,PW,80);txt(g,'Камера телефона',22,40,25,{f:'Onest',w:600,sh:0});g.restore()}
// room camera
const CA=[V(1.62,1.62,3.15),V(-.28,1.08,-1.9)],dF=TV.h/2/Math.tan(19*D),CF=[V(0,TV.c.y,TV.c.z+dF),TV.c.clone()];
function roomCam(t){const k=ease(2.5,3.95,t)*(1-ease(14.2,15.6,t));const dr=t<8?t*.035:(t-15.5)*.03;const p=CA[0].clone().add(V(-dr,0,-dr*1.5)),l=CA[1].clone();if(t>8){p.add(V(.12,.02,.25));l.x-=.12}
 const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),m=new THREE.Matrix4();q0.setFromRotationMatrix(m.lookAt(p,l,V(0,1,0)));q1.setFromRotationMatrix(m.lookAt(CF[0],CF[1],V(0,1,0)));rcam.position.lerpVectors(p,CF[0],k);rcam.quaternion.slerpQuaternions(q0,q1,ss(0,.9,k));rcam.updateMatrixWorld();rcam.updateProjectionMatrix();return k}
export function frame(t){
 player.set(track(KP,t));const inRoom=t<3.95||t>14.2;const k=roomCam(t);
 if(inRoom)pal.set(track(KQ,t));
 ren.shadowMap.needsUpdate=true;
 const q=!inRoom||k>.55?1:k>.2?.75:.5;const vw=W*q|0,vh=H*q|0;
 const r=renderGame(t,vw,vh);composite(t,vw,vh,r);hud(t,r);pip(t);
 if(!inRoom){og.drawImage(tvCanvas,0,0);return out}
 tvTex.needsUpdate=true;room.userData.refl.material.opacity=.3+.05*noise(t*3,1);
 ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.12;ren.setViewport(0,0,W,H);ren.setScissorTest(false);ren.render(room,rcam);
 const g=og;g.globalAlpha=1;g.drawImage(ren.domElement,0,0);
 const wk=1-ss(.55,.95,k);
 if(wk>0){// light bloom
  bg.globalCompositeOperation='source-over';bg.filter='none';bg.drawImage(out,0,0,480,270);bg.globalCompositeOperation='multiply';bg.drawImage(bl,0,0);bg.globalCompositeOperation='copy';bg.filter='blur(10px)';bg.drawImage(bl,0,0);bg.filter='none';g.globalCompositeOperation='lighter';g.globalAlpha=.28*wk;g.drawImage(bl,0,0,W,H);g.globalCompositeOperation='source-over';g.globalAlpha=1;
  const vg=g.createRadialGradient(W/2,H*.48,H*.5,W/2,H*.5,H*1.1);vg.addColorStop(0,'rgba(8,8,22,0)');vg.addColorStop(1,`rgba(8,8,22,${.6*wk})`);g.fillStyle=vg;g.fillRect(0,0,W,H)}
 // tracking overlay
 const ta=ss(.35,.8,t)*(1-ss(2.5,3.0,t));if(ta>0){const Q=skeleton(g,rcam,W,H,ta,4.5);const pp=room.userData.phone.clone().project(rcam),x=(pp.x*.5+.5)*W,y=(.5-pp.y*.5)*H;g.save();g.globalAlpha=ta*.34;g.strokeStyle='#8ff5e0';g.lineWidth=1.6;g.beginPath();for(const j of['head','shR','elR','wrR','hipR','kneeR','ankR','kneeL','ankL','shL']){g.moveTo(x,y);g.lineTo(...Q[j])}g.stroke();g.globalAlpha=ta;const pu=(t*1.3)%1;g.lineWidth=3;g.globalAlpha=ta*(1-pu);g.beginPath();g.arc(x,y,14+pu*46,0,7);g.stroke();g.restore()}
 const cap=(s1,a)=>{if(a<=0)return;g.save();g.globalAlpha=a;const q=g.createLinearGradient(0,H-260,0,H);q.addColorStop(0,'rgba(8,8,24,0)');q.addColorStop(1,'rgba(8,8,24,.78)');g.fillStyle=q;g.fillRect(0,H-260,W,260);txt(g,s1,W/2,H-82,92,{a:'center'});g.restore()};
 cap('Телефон под телевизором, а джойстик — ты сам',ss(.15,.5,t)*(1-ss(2.45,2.85,t)));
 cap('Прыгаем по очереди',ss(15.3,15.7,t)*(1-ss(16.6,16.9,t)));
 const e=ss(16.75,17.3,t);if(e>0){g.fillStyle=`rgba(9,12,34,${.80*e})`;g.fillRect(0,0,W,H);g.save();g.globalAlpha=e;const s=lerp(1.06,1,ss(16.75,18.6,t));g.translate(W/2,H/2+40);g.scale(s,s);txt(g,'SKYJUMP',0,30,330,{a:'center',ls:4});g.fillStyle=OR;g.save();g.translate(0,86);const uw=ss(16.95,17.7,t)*760;g.beginPath();g.moveTo(-uw/2,0);g.quadraticCurveTo(uw*.1,-6,uw/2,44);g.quadraticCurveTo(uw*.1,8,-uw/2,9);g.fill();g.restore();txt(g,'Концепт игры',0,190,54,{a:'center',f:'Onest',w:500,c:'#d5e0ff'});g.restore()}
 if(t<.2){g.fillStyle=`rgba(5,6,16,${1-t/.2})`;g.fillRect(0,0,W,H)}
 return out}
window.boot=async()=>{await init();return DUR};
window.shot=(t,q=.93)=>frame(t).toDataURL('image/jpeg',q);
