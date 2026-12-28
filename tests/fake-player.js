import * as THREE from 'three';import {Figure,norm,track} from '../film/src/body.js';import {buildRoom} from '../film/src/room.js';
const c=document.createElement('canvas');const r=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});r.setSize(640,480,false);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.5;
const room=buildRoom(new THREE.Texture());room.add(new THREE.AmbientLight('#ffffff',1.2));const f=new Figure('person',{top:'#d9622f',leg:'#3a4a78',skin:'#e0a583',hair:'#3a241a',shoe:'#f1f1f4'},.016);room.add(f.g);room.userData.front.intensity=6;
const cam=new THREE.PerspectiveCamera(48,4/3,.05,20);cam.position.set(0,.8,-2.75);cam.lookAt(0,.95,0);
const st=norm({py:.962,pf:0,lean:.05,arm:{sw:.08,ab:.12,el:.25}}),cr=norm({py:.57,pf:-.2,lean:1.1,head:.05,arm:{sw:-.12,ab:.16,el:.08}}),ex=norm({py:.985,pf:.04,lean:.2,arm:{sw:-.3,ab:.2,el:.04}}),L=norm({py:.93,pf:-.05,roll:-.2,lean:.25,arm:{sw:-.1,ab:.55,el:.1}}),R=norm({py:.93,pf:-.05,roll:.2,lean:.25,arm:{sw:-.1,ab:.55,el:.1}}),te=norm({py:.72,pf:0,lean:.12,arm:{sw:.05,ab:1.42,el:.12}});
const X=window.TX||10.9;const K=[[0,st],[4,st],[4.6,cr],[X,cr],[X+.28,ex],[X+.9,st],[X+5.3,st],[X+5.55,te],[X+7,te],[X+7.6,st],[22,st]];
window.fr=t=>{f.set(track(K,t));r.shadowMap.needsUpdate=true;r.render(room,cam);return c.toDataURL('image/jpeg',.9)};
