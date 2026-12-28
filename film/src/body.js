import * as THREE from 'three';
import {V,clamp,lerp} from './util.js';
// ---- smooth-union capsules -> surface nets ----
function mesher(prims,h){
 let mn=[9,9,9],mx=[-9,-9,-9];
 for(const p of prims)for(let i=0;i<3;i++){const a=p.a.getComponent(i),b=p.b.getComponent(i),r=Math.max(p.r1,p.r2)+.05;mn[i]=Math.min(mn[i],a-r,b-r);mx[i]=Math.max(mx[i],a+r,b+r)}
 const N=mn.map((m,i)=>Math.ceil((mx[i]-m)/h)+2),[nx,ny,nz]=N,G=new Float32Array(nx*ny*nz).fill(.2);
 const id=(i,j,k)=>i+nx*(j+ny*k);
 for(const p of prims){const R=Math.max(p.r1,p.r2)+p.k+h*2.5,lo=[],hi=[];
  for(let i=0;i<3;i++){const a=p.a.getComponent(i),b=p.b.getComponent(i);lo[i]=Math.max(0,Math.floor((Math.min(a,b)-R-mn[i])/h));hi[i]=Math.min(N[i]-1,Math.ceil((Math.max(a,b)+R-mn[i])/h))}
  const bx=p.b.x-p.a.x,by=p.b.y-p.a.y,bz=p.b.z-p.a.z,bb=bx*bx+by*by+bz*bz+1e-9;
  for(let k=lo[2];k<=hi[2];k++)for(let j=lo[1];j<=hi[1];j++)for(let i=lo[0];i<=hi[0];i++){
   const x=mn[0]+i*h-p.a.x,y=mn[1]+j*h-p.a.y,z=mn[2]+k*h-p.a.z;const t=clamp((x*bx+y*by+z*bz)/bb);
   const d=Math.hypot(x-bx*t,y-by*t,z-bz*t)-lerp(p.r1,p.r2,t);const q=id(i,j,k),g=G[q];
   const e=clamp(.5+.5*(g-d)/p.k);G[q]=lerp(g,d,e)-p.k*e*(1-e)}}
 const idx=new Int32Array(nx*ny*nz).fill(-1),P=[],Nn=[],C=[],I=[];
 const smp=(x,y,z)=>{const i=clamp(Math.floor(x),0,nx-2),j=clamp(Math.floor(y),0,ny-2),k=clamp(Math.floor(z),0,nz-2),u=x-i,v=y-j,w=z-k;
  const f=(a,b,c)=>G[id(i+a,j+b,k+c)];
  return lerp(lerp(lerp(f(0,0,0),f(1,0,0),u),lerp(f(0,1,0),f(1,1,0),u),v),lerp(lerp(f(0,0,1),f(1,0,1),u),lerp(f(0,1,1),f(1,1,1),u),v),w)};
 const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];const g=new Float32Array(8);
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;
  for(let c=0;c<8;c++){g[c]=G[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(g[c]<0)m|=1<<c}
  if(m===0||m===255)continue;let sx=0,sy=0,sz=0,n=0;
  for(const[a,b]of E){if((g[a]<0)===(g[b]<0))continue;const t=g[a]/(g[a]-g[b]);sx+=lerp(a&1,b&1,t);sy+=lerp(a>>1&1,b>>1&1,t);sz+=lerp(a>>2,b>>2,t);n++}
  const x=i+sx/n,y=j+sy/n,z=k+sz/n;idx[id(i,j,k)]=P.length/3;
  const wx=mn[0]+x*h,wy=mn[1]+y*h,wz=mn[2]+z*h;P.push(wx,wy,wz);
  const e=1.1;let ax=smp(x+e,y,z)-smp(x-e,y,z),ay=smp(x,y+e,z)-smp(x,y-e,z),az=smp(x,y,z+e)-smp(x,y,z-e);const l=Math.hypot(ax,ay,az)||1;Nn.push(ax/l,ay/l,az/l);
  let best=9,col;for(const p of prims){const bx=p.b.x-p.a.x,by=p.b.y-p.a.y,bz=p.b.z-p.a.z;const X=wx-p.a.x,Y=wy-p.a.y,Z=wz-p.a.z;const t=clamp((X*bx+Y*by+Z*bz)/(bx*bx+by*by+bz*bz+1e-9));const d=Math.hypot(X-bx*t,Y-by*t,Z-bz*t)-lerp(p.r1,p.r2,t);if(d<best){best=d;col=p.c}}
  C.push(col.r,col.g,col.b)}
 const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const s=G[id(i,j,k)]<0;
  if(s!==(G[id(i+1,j,k)]<0))quad(idx[id(i,j-1,k-1)],idx[id(i,j,k-1)],idx[id(i,j,k)],idx[id(i,j-1,k)],s);
  if(s!==(G[id(i,j+1,k)]<0))quad(idx[id(i-1,j,k-1)],idx[id(i-1,j,k)],idx[id(i,j,k)],idx[id(i,j,k-1)],s);
  if(s!==(G[id(i,j,k+1)]<0))quad(idx[id(i-1,j-1,k)],idx[id(i,j-1,k)],idx[id(i,j,k)],idx[id(i-1,j,k)],s)}
 return{P,Nn,C,I}}
// ---- skeleton: local frame, forward = -z ----
const L={thigh:.44,shin:.44,up:.28,fore:.255};
export function joints(p){
 const J={},f=(x,y,fw)=>V(x,y,-fw),roll=p.roll||0;
 const dir=a=>V(Math.sin(roll)*Math.cos(a),Math.cos(a)*Math.cos(roll),-Math.sin(a));
 const pel=f(p.px||0,p.py,p.pf);J.pel=pel;
 const u1=dir(p.lean*.85),u2=dir(p.lean*1.12),r=V(Math.cos(roll),-Math.sin(roll),0),w=V().crossVectors(u2,r).normalize();// forward of chest
 J.u=u2;J.r=r;J.w=w;
 J.waist=pel.clone().addScaledVector(u1,.12);J.chest=pel.clone().addScaledVector(u1,.27);
 J.sc=J.chest.clone().addScaledVector(u2,.21);
 const ha=dir(p.head??p.lean*.4);J.neck=J.sc.clone().addScaledVector(u2,.07).addScaledVector(ha,.02);
 J.hu=ha;J.hf=V().crossVectors(ha,r).normalize();J.head=J.neck.clone().addScaledVector(ha,.155).addScaledVector(J.hf,.015);
 for(const s of[-1,1]){const S=s<0?'L':'R',F=p['foot'+S]||p.foot,A=p['arm'+S]||p.arm;
  const hip=pel.clone().addScaledVector(r,s*.09).add(V(0,-.02,0));const an=f(s*(F.x??.12)+(F.dx||0),F.y??.085,F.f??0);
  const d=an.clone().sub(hip);let l=d.length();const mxl=L.thigh+L.shin-.004;if(l>mxl){d.multiplyScalar(mxl/l);l=mxl}
  const c=clamp((L.thigh**2+l*l-L.shin**2)/(2*L.thigh*l),-1,1),dn=d.clone().normalize();const pole=V(s*.22,0.15,-1);pole.addScaledVector(dn,-pole.dot(dn)).normalize();
  J['hip'+S]=hip;J['knee'+S]=hip.clone().addScaledVector(dn,L.thigh*c).addScaledVector(pole,L.thigh*Math.sqrt(1-c*c));J['ank'+S]=hip.clone().add(d);
  const fp=F.pitch||0;const yw=s*.14;J['toe'+S]=J['ank'+S].clone().add(V(Math.sin(yw)*.15,-.045-Math.sin(fp)*.15,-.15*Math.cos(fp)));J['heel'+S]=J['ank'+S].clone().add(V(0,-.04+Math.sin(fp)*.05,.045));
  const sh=J.sc.clone().addScaledVector(r,s*.175).addScaledVector(u2,-.015);
  let da=u2.clone().multiplyScalar(-Math.cos(A.sw)).addScaledVector(w,Math.sin(A.sw));da.multiplyScalar(Math.cos(A.ab)).addScaledVector(r,s*Math.sin(A.ab)).normalize();
  const pp=(A.up?u2:w).clone();pp.addScaledVector(da,-pp.dot(da)).normalize();
  const fa=da.clone().multiplyScalar(Math.cos(A.el)).addScaledVector(pp,Math.sin(A.el));
  J['sh'+S]=sh;J['el'+S]=sh.clone().addScaledVector(da,L.up);J['wr'+S]=J['el'+S].clone().addScaledVector(fa,L.fore);J['ha'+S]=J['wr'+S].clone().addScaledVector(fa,.085)}
 return J}
const mix=(a,b,t)=>{if(typeof a==='number'&&typeof b==='number')return lerp(a,b,t);if(typeof a==='object'){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b||{})])){const x=a[k],y=b[k];o[k]=x===undefined?y:y===undefined?x:mix(x,y,t)}return o}return t<.5?a:b};
export const norm=p=>{const q={px:0,roll:0,...p};for(const S of['L','R']){q['foot'+S]={x:.12,dx:0,y:.085,f:0,pitch:0,...(p.foot||{}),...(p['foot'+S]||{})};q['arm'+S]={sw:0,ab:.12,el:.2,...(p.arm||{}),...(p['arm'+S]||{})}}q.head=p.head??p.lean*.4;delete q.foot;delete q.arm;return q};
export const mixPose=(a,b,t)=>mix(a,b,t);
export function track(keys,t){let i=0;while(i<keys.length-1&&t>=keys[i+1][0])i++;if(i===keys.length-1||t<keys[0][0])return keys[t<keys[0][0]?0:i][1];
 const[a,p]=keys[i],[b,q,e]=keys[i+1];let u=(t-a)/(b-a);u=e==='snap'?1-Math.pow(1-u,3):u*u*(3-2*u);return mixPose(p,q,u)}
const col=h=>new THREE.Color(h);
export class Figure{
 constructor(kind,c,h=.02){this.kind=kind;this.h=h;this.g=new THREE.Group();this.c={};for(const k in c)this.c[k]=col(c[k]);this.m={};}
 part(n,prims,rough=.9){let m=this.m[n];if(!m){m=this.m[n]=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:rough}));m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;this.g.add(m)}
  const r=mesher(prims,this.h),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(r.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(r.Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(r.C,3));g.setIndex(r.I);m.geometry.dispose();m.geometry=g}
 set(pose){const J=joints(pose),c=this.c;this.J=J;const o=(v,a,b=0,d=0)=>v.clone().addScaledVector(J.r,a).addScaledVector(J.u,b).addScaledVector(J.w,d);
  const cp=(a,b,r1,r2,k,c)=>({a,b,r1,r2,k,c});const top=[],leg=[];
  const jk=this.kind==='jumper';const b=jk?.9:1;
  for(const[s,S]of[[-1,'L'],[1,'R']]){
   top.push(cp(o(J.pel,s*.052,.03),o(J.sc,s*.082,-.09),.112*b,.118*b,.07,c.top));
   top.push(cp(o(J.sc,s*.05,-.01),J['sh'+S],.075,.066*b,.06,c.yoke||c.top));
   top.push(cp(J['sh'+S],J['el'+S],.062*b,.052*b,.035,c.sleeve||c.top),cp(J['el'+S],J['wr'+S],.05*b,.041*b,.03,c.fore||c.top));
   leg.push(cp(o(J.pel,s*.05,-.01),J['hip'+S],.112*b,.1*b,.05,c.leg));
   leg.push(cp(J['hip'+S],J['knee'+S],.092*b,.064*b,.03,c.leg),cp(J['knee'+S],J['ank'+S],.061*b,jk?.05:.047,.03,c.shin||c.leg));}
  if(!jk){top.push(cp(o(J.sc,-.05,.035,-.075),o(J.sc,.05,.035,-.075),.052,.052,.04,c.top));}
  this.part('top',top);this.part('leg',leg);
  const f=J.hf,u=J.hu,H=(a,b,d)=>J.head.clone().addScaledVector(J.r,a).addScaledVector(u,b).addScaledVector(f,d);
  const skin=[cp(J.sc.clone().addScaledVector(J.u,.02),J.neck.clone().addScaledVector(u,.05),.052,.05,.03,c.skin),cp(H(0,.02,-.005),H(0,-.045,.022),.09,.068,.04,c.skin),cp(H(0,-.01,.085),H(0,-.028,.098),.012,.015,.02,c.skin)];
  if(!jk)for(const S of['L','R'])skin.push(cp(J['wr'+S],J['ha'+S],.03,.034,.02,c.skin));
  if(!jk)for(const s of[-1,1])skin.push(cp(H(s*.088,.0,-.005),H(s*.096,.022,-.012),.014,.018,.012,c.skin));this.part('skin',skin,.7);
  if(jk){this.part('helm',[cp(H(0,.03,-.02),H(0,.045,.015),.118,.108,.05,c.helm),cp(H(0,-.03,-.045),H(0,-.02,-.02),.1,.09,.04,c.helm)],.35);
   this.part('gog',[cp(H(-.045,.012,.075),H(.045,.012,.075),.034,.034,.02,c.gog)],.15);
   this.part('glove',['L','R'].map(S=>cp(J['wr'+S],J['ha'+S],.042,.044,.02,c.glove)));}
  else{const h=[cp(H(0,.045,-.018),H(0,.03,-.035),.1,.1,.04,c.hair),cp(H(0,.075,.03),H(0,.06,-.02),.066,.08,.04,c.hair)];
   if(this.long)h.push(cp(H(0,0,-.06),H(0,-.17,-.085),.08,.05,.05,c.hair));this.part('hair',h);
   if(!this.eyes){this.eyes=[];for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(i<2?.0105:.011,10,8),new THREE.MeshStandardMaterial({color:i<2?0x1a1412:c.hair,roughness:.4}));this.g.add(m);this.eyes.push(m)}}
   this.eyes.forEach((m,i)=>{const s=i%2?1:-1;m.position.copy(H(s*.034,i<2?.005:.034,i<2?.083:.081));if(i>1){m.scale.set(1.7,.4,.7)}})}
  const sh=[];for(const S of['L','R']){sh.push(cp(J['heel'+S],J['toe'+S],jk?.055:.05,.042,.03,c.shoe));if(jk)sh.push(cp(J['ank'+S],J['ank'+S].clone().lerp(J['knee'+S],.3),.058,.056,.03,c.shoe))}
  this.part('shoe',sh);return J}
}
