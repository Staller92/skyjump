// synthetic player: the film's skeleton seen by a phone under the TV, with noise, at 30 fps
import * as THREE from 'three';import {joints,norm,track} from '../film/src/body.js';import {Body} from '../game/js/body.js';
const cam=new THREE.PerspectiveCamera(50,4/3,.05,20);cam.position.set(0,.7,-2.6);cam.lookAt(0,.9,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
const map={0:'head',11:'shL',12:'shR',13:'elL',14:'elR',15:'wrL',16:'wrR',23:'hipL',24:'hipR',25:'kneeL',26:'kneeR',27:'ankL',28:'ankR',31:'toeL',32:'toeR'};
const P={st:norm({py:.962,pf:0,lean:.05,arm:{sw:.08,ab:.12,el:.25}}),cr:norm({py:.57,pf:-.2,lean:1.22,head:.12,arm:{sw:-.12,ab:.16,el:.08}}),half:norm({py:.8,pf:-.1,lean:.6}),ex:norm({py:1.0,pf:.05,lean:.2,arm:{sw:-.3,ab:.2,el:.04}}),
 L:norm({py:.93,pf:-.05,roll:-.18,lean:.3,arm:{sw:-.2,ab:.5,el:.1}}),R:norm({py:.93,pf:-.05,roll:.18,lean:.3,arm:{sw:-.2,ab:.5,el:.1}}),te:norm({py:.75,pf:0,lean:.12,arm:{sw:.05,ab:1.42,el:.12}})};
const run=(ext,amp=.004,fps=30,seed=1)=>{let r=seed;const rnd=()=>{r=(r*16807)%2147483647;return r/2147483647*2-1};
 const K=[[0,P.st],[2.2,P.st],[3,P.cr],[6,P.cr],[6+ext,P.ex],[7,P.st],[7.6,P.L],[8.6,P.L],[9.2,P.R],[10.2,P.R],[10.7,P.st],[11.5,P.st],[11.8,P.te],[13,P.te]];
 const b=new Body(),ev=[],log={};for(let t=0;t<13;t+=1/fps){const J=joints(track(K,t)),lm=Array.from({length:33},()=>({x:0,y:0,visibility:0}));for(const i in map){const v=J[map[i]].clone().project(cam);lm[i]={x:v.x*.5+.5+rnd()*amp,y:.5-v.y*.5+rnd()*amp,visibility:1}}
  for(const e of b.update(lm,4/3,t+100))ev.push(`${e.type}@${(e.t-100).toFixed(3)} sharp=${e.sharp?.toFixed(2)??'-'} v=${e.v?.toFixed(2)??'-'} seen@${t.toFixed(2)}`);for(const q of[1,2.1,5,8.4,10,11.4])if(Math.abs(t-q)<.5/fps)log[q]=`${b.out.state} tuck ${b.out.tuck.toFixed(2)} lean ${b.out.lean.toFixed(2)} hx ${b.out.hx.toFixed(2)}`}
 return{ev,log}};
console.log(run(.25).log);for(const e of[.18,.25,.35,.5,.8,1.0])console.log('ext',e,'peak at',(6+e/2).toFixed(3),run(e).ev,);
let er=[];for(let s=1;s<40;s++){const v=run(.28,.006,30,s*977).ev;const p=v.filter(x=>x.startsWith('push'));er.push(p.length===1?+(p[0].match(/@([\d.]+)/)[1]-6.14).toFixed(3):'N'+p.length)}console.log('timing error over noise runs',er.join(' '));

{console.log('--- close, waist up');cam.fov=40;cam.aspect=16/9;cam.position.set(0,1.0,-1.75);cam.lookAt(0,1.17,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
const vis=(v)=>v.y>1?.2:.95;const K=[[0,P.st],[2.2,P.st],[3,P.cr],[6,P.cr],[6.28,P.ex],[7,P.st],[7.6,P.L],[8.6,P.L],[9.2,P.R],[10.2,P.R],[10.7,P.st],[11.5,P.st],[11.8,P.te],[13,P.te]];
const b=new Body(),ev=[];for(let t=0;t<13;t+=1/30){const J=joints(track(K,t)),lm=Array.from({length:33},()=>({x:0,y:0,visibility:0}));for(const i in map){const v=J[map[i]].clone().project(cam);lm[i]={x:v.x*.5+.5+(Math.random()-.5)*.006,y:.5-v.y*.5+(Math.random()-.5)*.006};lm[i].visibility=vis(lm[i])}
for(const e of b.update(lm,16/9,t+100))ev.push(e.type+'@'+(e.t-100).toFixed(2)+' sharp '+(e.sharp??0).toFixed(2));for(const q of[.4,1,2.1,5,8.4,10,11.4,12.5])if(Math.abs(t-q)<1/60)console.log(q,b.out.state,'tuck',b.out.tuck.toFixed(2),'lean',b.out.lean.toFixed(2),'shoulders y',((lm[11].y+lm[12].y)/2).toFixed(2),'hips y',lm[23].y.toFixed(2),b.out.raw?.full)}console.log(ev.join(' | '))}