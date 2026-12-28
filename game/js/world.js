import * as THREE from 'three';
import {V,clamp,lerp,ss,rng,noise,fbm,ridged,canvasTex,glowTex} from './util.js';
const col=h=>new THREE.Color(h),D=Math.PI/180;
// ---- profile ----
const DS=.5,S0=-90,S1=420,PN=(S1-S0)/DS+1,PY=new Float32Array(PN),AL=new Float32Array(PN);
const i0=-S0/DS;
const angIn=s=>(11+25*ss(-9,-46,s))*D,angLd=s=>35*D*ss(-16,72,s)*(1-ss(188,272,s));
export const TABLE=4.2;const inY=new Float32Array(i0+1);
for(let i=i0-1;i>=0;i--)inY[i]=inY[i+1]+Math.tan(angIn(S0+(i+.5)*DS))*DS;
PY[i0]=-TABLE;for(let i=i0+1;i<PN;i++){const m=Math.tan(angLd(S0+(i-.5)*DS))*DS;PY[i]=PY[i-1]-m;AL[i]=AL[i-1]+Math.hypot(m,DS)}
const samp=(A,s,n)=>{const x=clamp((s-S0)/DS,0,n-1.001),i=Math.floor(x);return lerp(A[i],A[i+1],x-i)};
export const inrunY=s=>samp(inY,Math.min(s,-.01),i0+1),hillY=s=>samp(PY,Math.max(s,0),PN),arc=s=>samp(AL,Math.max(s,0),PN);
export const inrunA=angIn,hillA=angLd;
export const LAND=186;const yL=hillY(LAND),m0=-.12,m1=-Math.tan(35*D)-.1;
export const flightY=s=>{const t=s/LAND,t2=t*t,t3=t2*t;return (t3-2*t2+t)*LAND*m0+(-2*t3+3*t2)*yL+(t3-t2)*LAND*m1};
export const flightA=s=>Math.atan((flightY(s)-flightY(s+.5))/.5);
const FY=hillY(330);
export const hw=s=>s<0?4:lerp(8,15,ss(0,110,s))+16*ss(215,300,s);
export function ground(x,s){const ax=Math.abs(x);
 let b;if(s<0)b=-5.5-s*.33;else if(s<330)b=hillY(s);else b=FY-(s-330)*.075*ss(330,520,s);
 if(s<-85)b=-5.5+85*.33-(-s-85)*.1;
 const e=Math.max(0,ax-hw(s));const am=ss(0,60,e);
 let y=b+(s>-3&&s<330?ss(0,5,e)*1.3:0)+e*.1*(s<330?1:.35)*(1-ss(250,900,s)*.8)+am*(fbm(x*.012+5,s*.012)*22+fbm(x*.05,s*.05,3)*3)*(1-ss(300,460,s)*.75);
 y+=Math.pow(Math.max(0,ax-(s<400?170:320)),1.18)*.115+fbm(x*.0035+2,s*.0035)*70*ss(150,520,ax);
 if(s<0)y=Math.min(y,Math.max(b,ax<9?b:y));
 return y}
export const HAZE=col('#6f7fae');
export function buildWorld(){
 const S=new THREE.Scene();S.fog=new THREE.FogExp2(HAZE,.00052);
 const R=rng(7);
 // sky
 const sky=new THREE.Mesh(new THREE.SphereGeometry(14000,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.1+3.;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float e=v.y;float g=pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(-.45,0.,-1.))),0.),3.);
  vec3 top=vec3(.035,.075,.21),mid=vec3(.16,.22,.47),hz=mix(vec3(.38,.37,.6),vec3(1.,.53,.36),g);
  vec3 c=mix(hz,mid,smoothstep(0.,.23,e));c=mix(c,top,smoothstep(.15,.7,e));
  vec2 q=v.xz/(e+.12);float cl=smoothstep(.5,.85,fb(q*vec2(.55,1.5)+4.))*smoothstep(.02,.12,e)*(1.-smoothstep(.3,.75,e));
  c=mix(c,mix(vec3(.45,.38,.62),vec3(1.,.56,.47),g*.9+.1),cl*.65);
  float st=step(.9985,h(floor(v.xz/(e+.3)*330.)))*smoothstep(.3,.7,e);c+=st*.5;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }`}));sky.renderOrder=-10;S.add(sky);
 // mountains
 const sun=V(-.80,.40,-.02).normalize();
 {const nx=230,nz=120,P=[],C=[],I=[];const H=(x,z)=>{const d=z-2200;const v=ss(0,2600,d);const side=ss(300,3000,Math.abs(x+z*.05));
   return -330+v*(ridged(x*.00034+3.1,z*.00034+1.7,7)*3300*(.6+.4*side)-250)+ss(0,1500,d)*60};
  const hs=[];const px=i=>(i/(nx-1)-.5)*17000,pz=j=>2000+Math.pow(j/(nz-1),1.25)*7500;
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)hs.push(H(px(i),pz(j)));
  const lit=col('#ff9d86'),sh=col('#46568f'),rock=col('#2c3358'),c=col(0),n=V(0,0,0);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=px(i),z=pz(j),y=hs[j*nx+i],e=38;const hx=H(x+e,z)-H(x-e,z),hz=H(x,z+e)-H(x,z-e);n.set(-hx,2*e,hz).normalize();
   const l=clamp(n.dot(sun)*1.7-.25),alt=ss(150,900,y);P.push(x,y,-z);
   c.copy(sh).lerp(lit,Math.min(1,l*1.25)*alt);const st=ss(.72,.5,n.y+fbm(x*.004,z*.004,3)*.12);c.lerp(rock,st*.6*(1-l*alt*.55));
   const forest=ss(200,-60,y+fbm(x*.003,z*.003)*120);c.lerp(col('#1c2b4a'),forest*.8);
   c.lerp(HAZE,clamp(.05+.38*ss(2500,9500,z)+.35*ss(150,-300,y)));C.push(c.r,c.g,c.b)}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;I.push(a,a+1,a+nx,a+1,a+nx+1,a+nx)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  S.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide})));}
 // terrain
 {const nu=150,ns=330,P=[],C=[],I=[],X=i=>{const u=i/(nu-1)*2-1;return Math.sign(u)*(Math.abs(u)*60+Math.pow(Math.abs(u),3.2)*1500)};
  const sv=j=>j<230?-150+j*2.4:402+Math.pow((j-230)/100,1.7)*2600;const c=col(0),n=V(0,0,0);
  for(let j=0;j<ns;j++)for(let i=0;i<nu;i++){const x=X(i),s=sv(j);let y=ground(x,s);const e=2;n.set(-(ground(x+e,s)-ground(x-e,s)),2*e,(ground(x,s+e)-ground(x,s-e))).normalize();
   if(s>0&&s<335&&Math.abs(x)<hw(s)-.5)y-=1.2;
   P.push(x,y,-s);const l=clamp(n.dot(sun)*.8+.35);c.copy(col('#2f4070')).lerp(col('#8ea0d2'),l);
   const near=(1-ss(0,45,Math.abs(x)-hw(s)))*(s>-10&&s<390?1:.25);c.lerp(col('#c9d8f4'),near*.45);
   const f=ss(-.25,.2,fbm(x*.006+9,s*.006))*(s>420?1:0);c.lerp(col('#1d2c48'),f*.75);C.push(c.r,c.g,c.b)}
  for(let j=0;j<ns-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i;I.push(a,a+1,a+nu,a+1,a+nu+1,a+nu)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  S.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true})));}
 // hill
 const HL=335;
 const hillTex=canvasTex(1024,4096,(g,w,h)=>{const y=s=>h-s/HL*h,px=h/HL;g.fillStyle='#9fb4e0';g.fillRect(0,0,w,h);
  for(let s=0;s<HL;s+=8){for(const sd of[0,w]){const r=g.createRadialGradient(sd,0,0,sd,0,w*.62);r.addColorStop(0,'rgba(255,246,232,.34)');r.addColorStop(1,'rgba(255,250,240,0)');if((s/8|0)%4===1){g.save();g.translate(0,y(s+4));g.scale(1,.42);g.fillStyle=r;g.fillRect(0,-w,w,2*w);g.restore()}}}
  for(let i=0;i<9000;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.10)':'rgba(70,95,160,.07)';g.fillRect(R()*w,R()*h,2+R()*3,8+R()*70)}
  for(let i=0;i<w;i+=7){g.fillStyle='rgba(80,105,170,.05)';g.fillRect(i,0,2,h)}
  const sAt=d=>{let a=0,b=HL;for(let i=0;i<30;i++){const m=(a+b)/2;arc(m)<d?a=m:b=m}return a};
  const line=(d,c,t)=>{g.fillStyle=c;g.fillRect(0,y(sAt(d))-t*px/2,w,t*px)};
  for(let d=10;d<250;d+=10){const Y=y(sAt(d));for(let i=0;i<150;i++){g.fillStyle=`rgba(24,60,52,${.35+R()*.4})`;g.fillRect(R()*w,Y+(R()-.5)*4,3+R()*6,2+R()*2)}}
  for(let d=100;d<=240;d+=20){if(d===200||d===240)continue;line(d,'#2f6fe0',.42)}
  line(200,'#f03a34',1.1);line(240,'#f03a34',.6);line(242.5,'#f03a34',.6);
  g.font='italic 800 92px "Sofia Sans Extra Condensed"';g.textAlign='center';g.textBaseline='middle';
  for(let d=100;d<=240;d+=20){const Y=y(sAt(d));for(const x of[w*.11,w*.89]){g.save();g.translate(x,Y-56);g.scale(1,1.0);g.fillStyle=d===200||d===240?'#d92b2b':'#1f4fb0';g.fillText(d,0,0);g.restore()}}
 });hillTex.anisotropy=8;
 {const P=[],U=[],I=[],nx=14,ns=170;for(let j=0;j<ns;j++){const s=j/(ns-1)*HL;for(let i=0;i<=nx;i++){const u=i/nx;const x=(u*2-1)*hw(s);P.push(x,hillY(s)+.02,-s);U.push(u,s/HL)}}
  for(let j=0;j<ns-1;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i;I.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  S.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:hillTex})));}
 // ribbons helper
 const ribbon=(f0,f1,sA,sB,n,mat,uv=1)=>{const P=[],U=[],I=[];for(let j=0;j<=n;j++){const s=lerp(sA,sB,j/n);const a=f0(s),b=f1(s);P.push(...a,...b);U.push(0,s*uv,1,s*uv)}for(let j=0;j<n;j++){const a=j*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const m=new THREE.Mesh(g,mat);S.add(m);return m};
 const basic=(c,o={})=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,...o});
 // boards along landing hill
 const boardTex=canvasTex(1024,64,(g,w,h)=>{g.fillStyle='#142a5e';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle=['#ff6a2b','#f3f6ff','#1fa7a0','#f3f6ff'][i];g.beginPath();const x=i*256;g.moveTo(x+60,h);g.lineTo(x+92,0);g.lineTo(x+170,0);g.lineTo(x+138,h);g.fill()}});boardTex.wrapS=THREE.RepeatWrapping;
 for(const sd of[-1,1]){const g0=s=>[sd*hw(s),hillY(s)-.3,-s],g1=s=>[sd*(hw(s)+.05),hillY(s)+1.0,-s];
  const m=ribbon(g0,g1,3,300,150,basic('#cfd8ee',{map:boardTex}));const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++){const v=uv.getY(i),u=uv.getX(i);uv.setXY(i,v/24,u)}
  ribbon(s=>[sd*hw(s),hillY(s)+1.0,-s],s=>[sd*(hw(s)+.02),hillY(s)+1.13,-s],3,300,150,basic('#fff3dd'));}
 // inrun
 const trackTex=canvasTex(512,1024,(g,w,h)=>{g.fillStyle='#a3b7e2';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=R()<.5?'rgba(255,255,255,.18)':'rgba(60,90,160,.12)';g.fillRect(R()*w,R()*h,2,10+R()*60)}
  for(const x of[.405,.595]){g.fillStyle='#5f7cc0';g.fillRect((x-.036)*w,0,.072*w,h);g.fillStyle='#8fb0ee';g.fillRect((x-.022)*w,0,.03*w,h);g.fillStyle='#f4f8ff';g.fillRect((x+.036)*w,0,3,h);g.fillRect((x-.036)*w-3,0,3,h)}
  for(const x of[.1,.9])for(let i=0;i<260;i++){g.fillStyle=`rgba(20,58,46,${.4+R()*.5})`;g.fillRect(x*w+(R()-.5)*34,R()*h,3,10+R()*10)}
  g.fillStyle='rgba(30,60,140,.35)';for(let i=0;i<4;i++)g.fillRect(0,i*h/4,w,5)});trackTex.wrapT=THREE.RepeatWrapping;trackTex.anisotropy=8;
 const T0=-88;
 ribbon(s=>[-1.55,inrunY(s),-s],s=>[1.55,inrunY(s),-s],T0,0,140,new THREE.MeshBasicMaterial({map:trackTex,side:THREE.DoubleSide}),1/8);
 const ledTex=canvasTex(256,32,(g,w,h)=>{g.fillStyle='#1b3f8c';g.fillRect(0,0,w,h);g.fillStyle='#bfe6ff';g.fillRect(0,0,w*.62,h)});ledTex.wrapS=THREE.RepeatWrapping;
 for(const sd of[-1,1]){const x=sd*1.55;
  ribbon(s=>[x,inrunY(s)-.5,-s],s=>[x+sd*.04,inrunY(s)+.62,-s],T0,0,140,basic('#23386f'));
  const m=ribbon(s=>[x-sd*.012,inrunY(s)+.26,-s],s=>[x-sd*.012,inrunY(s)+.36,-s],T0,0,140,basic('#ffffff',{map:ledTex,fog:false}));const uv=m.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)/3,uv.getX(i));
  ribbon(s=>[x-sd*.02,inrunY(s)+.62,-s],s=>[x+sd*.16,inrunY(s)+.64,-s],T0,0,140,basic('#e9f0ff'));}
 // table front + side structure
 {const m=new THREE.Mesh(new THREE.PlaneGeometry(3.3,TABLE+1.5),basic('#1b2b57'));m.position.set(0,-TABLE/2-.75,.0);S.add(m);
  const e=new THREE.Mesh(new THREE.BoxGeometry(3.2,.16,.12),basic('#ff5a2a',{fog:false}));e.position.set(0,-.07,-.02);S.add(e);
  for(const sd of[-1,1])for(let s=-6;s>T0;s-=9){const y=inrunY(s)-1.0,gY=ground(0,s)-2;const p=new THREE.Mesh(new THREE.BoxGeometry(.35,y-gY,.35),basic('#26365f'));p.position.set(sd*1.4,(y+gY)/2,-s);S.add(p)}
  ribbon(s=>[-1.7,inrunY(s)-.55,-s],s=>[1.7,inrunY(s)-.55,-s],T0,0,100,basic('#1a2850'));}
 // trees
 {const P=[],C=[];const tier=(y0,y1,r,c0,c1)=>{const n=10;for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,ra=r*(i%2?1:.8),rb=r*((i+1)%n%2?1:.8);P.push(Math.cos(a)*ra,y0,Math.sin(a)*ra,0,y1,0,Math.cos(b)*rb,y0,Math.sin(b)*rb);const k=.8+.35*Math.cos(a+2.4);for(const q of[c0,c1,c0])C.push(q.r*k,q.g*k,q.b*k)}};
  const d=col('#1a2f45'),m=col('#33506e'),w=col('#b7c6e8');tier(.07,.38,.19,d,m);tier(.22,.54,.16,d,m.clone().lerp(w,.15));tier(.38,.70,.128,d,m.clone().lerp(w,.3));tier(.54,.86,.095,d.clone().lerp(m,.5),m.clone().lerp(w,.5));tier(.70,1,.062,m,w.clone().multiplyScalar(.9));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
  const N=11000,im=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),N);const M=new THREE.Matrix4(),q=new THREE.Quaternion(),c=col(0);let n=0,gd=0;
  while(n<N&&gd++<200000){const near=R()<.55;const s=near?-120+R()*520:380+Math.pow(R(),1.3)*1500;const sd=R()<.5?-1:1;const x=sd*(near?hw(s)+5+Math.pow(R(),1.7)*210:20+R()*720);
   if(s>270&&s<420&&Math.abs(x)<85)continue;if(s>400&&Math.abs(x-60*Math.sin(s*.004))<90&&s<1500)continue;if(s<12&&Math.abs(x)<(s<0?17:15))continue;if(near&&s>=12&&Math.abs(x)-hw(s)<7)continue;if(!near&&fbm(x*.006+9,s*.006)<-.12)continue;if(near&&fbm(x*.03,s*.03,3)<-.3)continue;
   const h=(8+R()*13)*(s<20?.62:near&&Math.abs(x)-hw(s)<16?.72:1);M.compose(V(x,ground(x,s)-.6,-s),q.setFromAxisAngle(V(0,1,0),R()*6.3),V(h*(.85+R()*.3),h,h*(.85+R()*.3)));im.setMatrixAt(n,M);
   const li=(1-ss(3,34,Math.abs(x)-hw(s)))*(s>-20&&s<330?1:.3);const b=.72+R()*.35+li*.42;c.setRGB(b*(1+li*.15),b,b*(1-li*.12));im.setColorAt(n,c);n++}
  im.count=n;im.frustumCulled=false;S.add(im);}
 // glows
 const glow=(arr,size,c,op=1)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));const m=new THREE.Points(g,new THREE.PointsMaterial({map:glowTex,size,color:c,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.frustumCulled=false;S.add(m);return m};
 // floodlights along hill
 {const big=[],post=basic('#1c2849');for(let s=14;s<330;s+=32)for(const sd of[-1,1]){const x=sd*(hw(s)+3.2),y=ground(x,s),h=s>270?21:13;const p=new THREE.Mesh(new THREE.CylinderGeometry(.1,.16,h+2,6),post);p.position.set(x,y+h/2-1,-s);S.add(p);
   const l=new THREE.Mesh(new THREE.BoxGeometry(1.6,.7,.15),basic('#fffaf0',{fog:false}));l.position.set(x-sd*.3,y+h,-s);l.rotation.y=sd*.9;S.add(l);big.push(x-sd*.3,y+h,-s)}
  glow(big,15,'#ffe9c8',.55);glow(big,3.2,'#ffffff',.9);
  const il=[];for(let s=-84;s<0;s+=12)for(const sd of[-1,1]){il.push(sd*2.5,inrunY(s)+3.4,-s);const p=new THREE.Mesh(new THREE.CylinderGeometry(.04,.05,4,5),post);p.position.set(sd*2.5,inrunY(s)+1.5,-s);S.add(p)}
  glow(il,3.6,'#cfe4ff',.75);glow(il,.8,'#ffffff',1);}
 // village
 {const a=[],b=[],hs=[];for(let i=0;i<620;i++){const s=470+Math.pow(R(),1.1)*1300,x=60*Math.sin(s*.004)+(R()+R()+R()-1.5)*190;const y=ground(x,s);if(i<230)hs.push([x,y,s]);(R()<.8?a:b).push(x+3,y+3,-s+3)}
  const road=[];for(let s=420;s<2200;s+=17)road.push(60*Math.sin(s*.004)+14,ground(60*Math.sin(s*.004)+14,s)+6,-s);
  glow(a,15,'#ffb35e',.95);glow(b,15,'#ffe6c4',.9);glow(road,18,'#ff9a45',.85);
  const w=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),basic('#39436e'),hs.length),r=new THREE.InstancedMesh(new THREE.ConeGeometry(.82,1,4,1),basic('#a9b8e2'),hs.length),M=new THREE.Matrix4(),q=new THREE.Quaternion();
  hs.forEach(([x,y,s],i)=>{const h=5+R()*3,z=9+R()*5;M.compose(V(x,y+h/2-1,-s),q.identity(),V(z,h,z));w.setMatrixAt(i,M);M.compose(V(x,y+h+1.4,-s),q.setFromAxisAngle(V(0,1,0),Math.PI/4),V(z*1.05,5,z*1.05));r.setMatrixAt(i,M)});w.frustumCulled=r.frustumCulled=false;S.add(w,r)}
 // stands & crowd (U shape around outrun)
 {const seats=[],M=new THREE.Matrix4(),c=col(0),q=new THREE.Quaternion();const cx=0,cs=305;const step=basic('#2b3a68');
  for(let r=0;r<13;r++){const rad=38+r*1.5,yy=hillY(330)+1.2+r*.95;const P=[],I=[];const n=70;for(let i=0;i<=n;i++){const a=Math.PI*(i/n);const X=Math.cos(a),Z=Math.sin(a);for(const[rr,y]of[[rad-.75,yy-1.0],[rad-.75,yy],[rad+.75,yy]])P.push(X*rr,y,-(cs+Z*rr*.95))}
   for(let i=0;i<n;i++)for(let k=0;k<2;k++){const a=i*3+k;I.push(a,a+3,a+1,a+1,a+3,a+4)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);S.add(new THREE.Mesh(g,step));
   for(let a=.02;a<Math.PI-.02;a+=.62/rad){if(R()<.12)continue;seats.push([Math.cos(a)*rad+R()*.2,yy,-(cs+Math.sin(a)*rad*.95),a])}}
  const im=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.24,.6,2,5),new THREE.MeshBasicMaterial(),seats.length);const pal=['#e8483b','#f4f6ff','#ffb02e','#2f7de0','#1fa58f','#40507f','#d9dff2','#c33a62','#26335c'];
  seats.forEach(([x,y,z],i)=>{M.compose(V(x,y+.6,z),q.identity(),V(1,.9+R()*.25,1));im.setMatrixAt(i,M);im.setColorAt(i,c.set(pal[R()*pal.length|0]).multiplyScalar(.65+R()*.45))});im.frustumCulled=false;S.add(im);
  S.userData.crowd={im,seats};
  const fl=[];for(let i=0;i<9;i++){const a=Math.PI*(i+.5)/9,X=Math.cos(a)*62,Z=-(cs+Math.sin(a)*60),y=hillY(330);const p=new THREE.Mesh(new THREE.CylinderGeometry(.2,.3,30,6),basic('#1c2849'));p.position.set(X,y+15,Z);S.add(p);fl.push(X,y+30,Z)}
  glow(fl,34,'#fff0d2',.6);glow(fl,8,'#fff',1);}
 // snow streaks (drawn in the sharp foreground pass)
 const NS=700,sp=new Float32Array(NS*3);for(let i=0;i<NS*3;i++)sp[i]=R();const sg=new THREE.BufferGeometry(),sa=new Float32Array(NS*6);sg.setAttribute('position',new THREE.BufferAttribute(sa,3));
 const sm=new THREE.LineBasicMaterial({color:'#dfe9ff',transparent:true,opacity:.4,fog:false,depthWrite:false});const sl=new THREE.LineSegments(sg,sm);sl.frustumCulled=false;S.userData.snowMesh=sl;
 const BX=[34,24,44],WD=[1.2,-2,.6];
 const off=[0,0,0];S.userData.snow=(cam,vel,dt,op,len,wx=0)=>{WD[0]=1.2+wx;for(let k=0;k<3;k++)off[k]+=WD[k]*dt;const c=[cam.x,cam.y,cam.z],r=[(WD[0]-vel.x)*len,(WD[1]-vel.y)*len,(WD[2]-vel.z)*len];
  for(let i=0;i<NS;i++)for(let k=0;k<3;k++){const B=BX[k],o=sp[i*3+k]*B+off[k],p=c[k]+((((o-c[k])%B)+B)%B)-B/2;sa[i*6+k]=p;sa[i*6+3+k]=p-r[k]}
  sg.attributes.position.needsUpdate=true;sm.opacity=op;sl.visible=op>.01};
 // spray
 const NP=1500,pg=new THREE.BufferGeometry(),pp=new Float32Array(NP*3),ps=[];for(let i=0;i<NP;i++)ps.push([R(),R(),R(),R(),R()]);pg.setAttribute('position',new THREE.BufferAttribute(pp,3));const spm=new THREE.PointsMaterial({map:glowTex,size:.42,color:'#eaf2ff',transparent:true,opacity:.0,depthWrite:false,fog:false});const spr=new THREE.Points(pg,spm);spr.frustumCulled=false;S.add(spr);
 S.userData.spray=(posAt,velAt,t,t0,t1)=>{spr.visible=t>t0&&t<t1+1;if(!spr.visible)return;ps.forEach((r,i)=>{const born=t0+(r[0]<.45?r[0]*.25:(r[0]-.45)/.55*(t1-t0)),a=t-born;if(a<0||a>1.0){pp.set([0,-999,0],i*3);return}const b=posAt(born),v=velAt(born),sd=r[1]<.5?-1:1;pp.set([b.x+sd*(.15+a*(1+5*r[2])),b.y+.05+a*(1.5+4.5*r[3])-4.6*a*a,b.z+v*(-.55-.45*r[4])*a],i*3)});pg.attributes.position.needsUpdate=true;spm.opacity=.55};
 // lights for skier
 S.add(new THREE.HemisphereLight('#c9d8ff','#8fa4dc',2.3));const dl=new THREE.DirectionalLight('#ffd7b8',2.6);dl.position.set(-6,7,3);S.add(dl);const d2=new THREE.DirectionalLight('#9fc0ff',1.2);d2.position.set(5,3,-6);S.add(d2);
 const shd=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,4,64,64,64);r.addColorStop(0,'rgba(20,34,84,1)');r.addColorStop(.4,'rgba(20,34,84,.75)');r.addColorStop(1,'rgba(20,34,84,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-4}));shd.rotation.order='YXZ';S.add(shd);S.userData.shadow=shd;
 return S}
export function makeSkis(c1='#ff6a2b',c2='#fff3e2'){const g=new THREE.Group();const n=60,L=2.45,w=.056,tail=-1.02;const mk=(x0,x1,c,dy)=>{const P=[],I=[];for(let i=0;i<=n;i++){const u=i/n,z=tail+u*L;const tip=clamp((u-.84)/.16);const k=(u>.95?Math.sqrt(Math.max(0,1-((u-.95)/.05)**2)):1);const y=.15*tip*tip+dy;P.push(x0*w*k,y,-z,x1*w*k,y,-z)}for(let i=0;i<n;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}const b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.Float32BufferAttribute(P,3));b.setIndex(I);b.computeVertexNormals();return new THREE.Mesh(b,new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,roughness:.35}))};
 g.add(mk(-1,1,c1,.022),mk(-.22,.22,c2,.0245),mk(-1,1,'#1a2347',0));const b=new THREE.Mesh(new THREE.BoxGeometry(.07,.05,.3),new THREE.MeshStandardMaterial({color:'#20294f'}));b.position.set(0,.045,.03);g.add(b);return g}
