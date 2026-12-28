import * as THREE from 'three';
import {V,clamp,lerp,ss,rng,noise,canvasTex,glowTex} from './util.js';
export const TV={w:1.9,h:1.06875,c:V(0,1.32,-2.9)};
export function buildRoom(tvTex){const S=new THREE.Scene();S.background=new THREE.Color('#0b0d16');const R=rng(21);
 const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.9,...o});const add=(g,m,x,y,z,sh=1)=>{const k=new THREE.Mesh(g,m);k.position.set(x,y,z);k.castShadow=!!sh;k.receiveShadow=true;S.add(k);return k};const box=(a,b,c)=>new THREE.BoxGeometry(a,b,c);
 const wood=canvasTex(1024,1024,(g,w,h)=>{const n=9;for(let i=0;i<n;i++){let y=-R()*400;while(y<h){const l=330+R()*380,b=R();g.fillStyle=`rgb(${128+b*26|0},${88+b*20|0},${60+b*14|0})`;g.fillRect(i*w/n,y,w/n,l);for(let k=0;k<26;k++){g.fillStyle=`rgba(60,34,18,${R()*.13})`;g.fillRect(i*w/n+R()*w/n,y,1+R()*2,l)}g.fillStyle='rgba(30,16,8,.55)';g.fillRect(i*w/n,y,w/n,2);y+=l}g.fillStyle='rgba(30,16,8,.55)';g.fillRect(i*w/n,0,2,h)}});wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.repeat.set(2.6,2.6);
 const fl=add(new THREE.PlaneGeometry(8,9),std('#ffffff',{map:wood,roughness:.6}),0,0,.9,0);fl.rotation.x=-Math.PI/2;
 const wall='#4b5678';const bw=add(new THREE.PlaneGeometry(8,2.9),std(wall),0,1.45,-3.02,0);const lw=add(new THREE.PlaneGeometry(9,2.9),std('#465072'),-3.5,1.45,.9,0);lw.rotation.y=Math.PI/2;const rw=add(new THREE.PlaneGeometry(9,2.9),std('#465072'),3.5,1.45,.9,0);rw.rotation.y=-Math.PI/2;
 const ce=add(new THREE.PlaneGeometry(8,9),std('#59617c'),0,2.8,.9,0);ce.rotation.x=Math.PI/2;const bk=add(new THREE.PlaneGeometry(8,2.9),std('#5b6486'),0,1.45,5.2,0);bk.rotation.y=Math.PI;
 add(box(8,.1,.03),std('#c9cfe2'),0,.05,-3.0,0);add(box(.03,.1,9),std('#c9cfe2'),-3.48,.05,.9,0);
 // bias light
 const bl=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.3),new THREE.MeshBasicMaterial({map:canvasTex(256,256,g=>{const r=g.createRadialGradient(128,128,30,128,128,128);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(.45,'rgba(255,255,255,.38)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,256,256)}),color:'#5a83e8',transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false}));bl.position.set(0,1.32,-3.0);S.add(bl);
 // TV
 add(box(TV.w+.035,TV.h+.035,.045),std('#07080c',{roughness:.4}),0,TV.c.y,TV.c.z-.028);
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(TV.w,TV.h),new THREE.MeshBasicMaterial({map:tvTex,toneMapped:false}));scr.position.copy(TV.c);S.add(scr);
 const refl=new THREE.Mesh(new THREE.PlaneGeometry(1.75,1.5),new THREE.MeshBasicMaterial({map:glowTex,color:'#7ea2ee',transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));refl.rotation.x=-Math.PI/2;refl.position.set(.1,.006,-1.9);S.add(refl);S.userData.refl=refl;
 // console
 add(box(2.5,.36,.42),std('#b9b2a6',{roughness:.6}),0,.38,-2.78);for(const x of[-.625,.625])add(box(1.22,.31,.02),std('#a89f91',{roughness:.6}),x,.38,-2.565);for(const x of[-1.1,1.1])for(const z of[-2.92,-2.64])add(box(.04,.2,.04),std('#3a2c22'),x,.1,z);
 // phone on stand
 const ph=new THREE.Group();const pb=new THREE.Mesh(new THREE.BoxGeometry(.082,.165,.009),std('#10131d',{roughness:.3}));ph.add(pb);const ps=new THREE.Mesh(new THREE.PlaneGeometry(.074,.156),new THREE.MeshBasicMaterial({color:'#7fe8d2'}));ps.position.z=.0052;ph.add(ps);S.userData.phoneScreen=ps;ph.position.set(0,.665,-2.62);ph.rotation.x=-.12;S.add(ph);add(box(.09,.022,.08),std('#1c2233'),0,.57,-2.63);S.userData.phone=ph.position;
 add(box(.17,.05,.12),std('#8f3f33'),.92,.585,-2.76);add(box(.15,.04,.11),std('#e0b35c'),.92,.63,-2.76);const vz=add(new THREE.CylinderGeometry(.05,.07,.2,16),std('#6f93a8',{roughness:.4}),-.98,.66,-2.78);
 // rug
 const rug=canvasTex(512,512,(g,w)=>{g.fillStyle='#5b6fa0';g.fillRect(0,0,w,w);g.strokeStyle='#e9e2d3';g.lineWidth=10;g.strokeRect(26,26,w-52,w-52);g.lineWidth=4;for(let i=0;i<7;i++){g.beginPath();for(let x=60;x<=w-60;x+=56)g.lineTo(x,85+i*57+(((x-60)/56)%2?18:-18));g.stroke()}for(let i=0;i<9000;i++){g.fillStyle=R()<.5?'rgba(0,0,0,.07)':'rgba(255,255,255,.06)';g.fillRect(R()*w,R()*w,3,2)}});
 const rg=add(new THREE.PlaneGeometry(2.5,2.1),std('#ffffff',{map:rug}),0,.012,-.15,0);rg.rotation.x=-Math.PI/2;
 // floor lamp
 add(new THREE.CylinderGeometry(.14,.15,.03,20),std('#23242c'),-2.75,.015,-2.5);add(new THREE.CylinderGeometry(.012,.012,1.55,8),std('#23242c'),-2.75,.78,-2.5);const ls=new THREE.Mesh(new THREE.CylinderGeometry(.15,.23,.3,28,1,true),new THREE.MeshBasicMaterial({color:'#ffd49a',side:THREE.DoubleSide}));ls.position.set(-2.75,1.62,-2.5);S.add(ls);
 const lg=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:'#ff9d4a',opacity:.45,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));lg.scale.set(2.2,2.2,1);lg.position.copy(ls.position);S.add(lg);
 // armchair
 const ch=new THREE.Group();const cm=std('#b9674a'),cd=std('#a5583e');const rb=(w,h,d,x,y,z,m=cm)=>{const s=new THREE.Shape(),r=.05;const a=w/2-r,b=h/2-r;s.absarc(a,b,r,0,Math.PI/2);s.absarc(-a,b,r,Math.PI/2,Math.PI);s.absarc(-a,-b,r,Math.PI,1.5*Math.PI);s.absarc(a,-b,r,1.5*Math.PI,2*Math.PI);const g=new THREE.ExtrudeGeometry(s,{depth:d-.06,bevelSize:.03,bevelThickness:.03,bevelSegments:4,curveSegments:6});g.translate(0,0,-(d-.06)/2);const k=new THREE.Mesh(g,m);k.position.set(x,y,z);k.castShadow=k.receiveShadow=true;ch.add(k)};
 rb(.62,.17,.66,0,.33,0,cd);rb(.86,.2,.72,0,.19,0);rb(.15,.42,.74,-.4,.36,0);rb(.15,.42,.74,.4,.36,0);const bkr=rb(.86,.62,.17,0,.58,.36);ch.position.set(-2.45,0,-.75);ch.rotation.y=-.6;S.add(ch);S.userData.chair=ch;
 // plant
 add(new THREE.CylinderGeometry(.17,.13,.32,20),std('#e6e0d4'),2.3,.16,-2.62);for(let i=0;i<24;i++){const a=i*2.4,l=.6+R()*.45,til=.12+R()*.7;const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(.07,l*.45,0,l);s.quadraticCurveTo(-.07,l*.45,0,0);const k=new THREE.Mesh(new THREE.ShapeGeometry(s),std(i%3?'#3f7a55':'#2f6347',{side:THREE.DoubleSide}));k.position.set(2.3,.3,-2.62);k.rotation.set(til,a,0,'YXZ');k.castShadow=true;S.add(k)}
 // pictures + shelf right
 const pic=(w,h,x,y,f)=>{add(box(w+.05,h+.05,.025),std('#efe9dc'),x,y,-3.0);const k=add(new THREE.PlaneGeometry(w,h),std('#fff',{map:canvasTex(256,320,f)}),x,y,-2.985,0)};
 pic(.42,.56,1.75,1.62,(g,w,h)=>{g.fillStyle='#e8b27a';g.fillRect(0,0,w,h);g.fillStyle='#d5714a';g.beginPath();g.arc(w*.6,h*.4,46,0,7);g.fill();g.fillStyle='#3e5a7d';g.beginPath();g.moveTo(0,h);g.lineTo(w*.4,h*.45);g.lineTo(w,h*.95);g.lineTo(w,h);g.fill();g.fillStyle='#2b3f5f';g.beginPath();g.moveTo(0,h);g.lineTo(0,h*.75);g.lineTo(w*.8,h);g.fill()});
 pic(.3,.4,2.32,1.72,(g,w,h)=>{g.fillStyle='#e9e3d5';g.fillRect(0,0,w,h);g.fillStyle='#4c7a6b';g.beginPath();g.arc(w/2,h*.42,70,0,7);g.fill();g.fillStyle='#d9a441';g.fillRect(w*.2,h*.62,w*.6,26)});
 // window left wall
 const win=canvasTex(512,512,(g,w,h)=>{const k=g.createLinearGradient(0,0,0,h);k.addColorStop(0,'#0e1838');k.addColorStop(.7,'#3a4a85');k.addColorStop(1,'#8a6d92');g.fillStyle=k;g.fillRect(0,0,w,h);for(let i=0;i<9;i++){const x=i*62-20,t=250+R()*130;g.fillStyle=i%2?'#141b36':'#1a2344';g.fillRect(x,t,70,h);for(let y=t+14;y<h;y+=22)for(let q=8;q<60;q+=17)if(R()<.42){g.fillStyle=R()<.7?'#ffc678':'#cfe0ff';g.fillRect(x+q,y,8,11)}}});
 const wn=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.5),new THREE.MeshBasicMaterial({map:win}));wn.position.set(-3.48,1.55,-.9);wn.rotation.y=Math.PI/2;S.add(wn);for(const[a,b,c,d]of[[1.8,.06,0,.76],[1.8,.06,0,-.76],[.06,1.56,.87,0],[.06,1.56,-.87,0],[.04,1.5,0,0]])add(box(.05,b,a),std('#e7eaf4'),-3.46,1.55+d,-.9+c);
 for(const z of[-2.0,.2]){const P=new THREE.PlaneGeometry(.55,2.45,40,1);const p=P.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*50)*.035);P.computeVertexNormals();const k=add(P,std('#c9b9a0',{side:THREE.DoubleSide}),-3.38,1.35,z);k.rotation.y=Math.PI/2}
 // lights
 S.add(new THREE.HemisphereLight('#aebcf0','#5b4636',1.05));const pl=new THREE.PointLight('#ffb066',9,7,1.7);pl.position.set(-2.6,1.75,-2.2);S.add(pl);
 const sp=new THREE.SpotLight('#ffd9ae',31,12,.85,.7,1.7);sp.position.set(2.3,2.75,2.3);sp.target.position.set(-.5,.4,-.8);sp.castShadow=true;sp.shadow.mapSize.set(2048,2048);sp.shadow.bias=-.0006;sp.shadow.normalBias=.045;sp.shadow.radius=5;S.add(sp,sp.target);
 const fr=new THREE.PointLight('#fff0e0',0,7,1.2);fr.position.set(.5,1.7,-2.2);S.add(fr);S.userData.front=fr;
 const tl=new THREE.PointLight('#8fb2ff',6,6,1.6);tl.position.set(0,1.25,-2.2);S.add(tl);S.userData.tv=tl;
 return S}
