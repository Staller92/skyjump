// Camera motion blur from depth: every pixel is smeared along its own path,
// so near trees streak and far mountains stay sharp. Plus a light bloom.
import * as THREE from 'three';
const quadVS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post{
 constructor(ren){this.ren=ren;this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.mesh.frustumCulled=false;this.sc=new THREE.Scene();this.sc.add(this.mesh);
  const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
  this.rt=new THREE.WebGLRenderTarget(4,4,{...o,samples:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});
  this.b1=new THREE.WebGLRenderTarget(4,4,{...o,depthBuffer:false});this.b2=new THREE.WebGLRenderTarget(4,4,{...o,depthBuffer:false});
  const mat=(fs,un)=>new THREE.ShaderMaterial({vertexShader:quadVS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false});
  this.bright=mat('varying vec2 u;uniform sampler2D t;void main(){vec3 c=texture2D(t,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(2.))*smoothstep(.62,1.15,l),1.);}',{t:{value:null}});
  this.gauss=mat('varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.2;for(int i=1;i<=4;i++){float w=i==1?.17:i==2?.12:i==3?.07:.04;c+=(texture2D(t,u+d*float(i)*1.6).rgb+texture2D(t,u-d*float(i)*1.6).rgb)*w;}gl_FragColor=vec4(c,1.);}',{t:{value:null},d:{value:new THREE.Vector2()}});
  this.final=mat(`varying vec2 u;uniform sampler2D tC,tB;uniform highp sampler2D tD;uniform mat4 P,IP;uniform vec3 dv;uniform vec2 ct;uniform int N;uniform float tunnel,flash,seed,asp;
  void main(){float z=texture2D(tD,u).r;vec4 p=IP*vec4(vec3(u,z)*2.-1.,1.);p/=p.w;vec4 q=P*vec4(p.xyz+dv,1.);vec2 v=u-(q.xy/q.w*.5+.5);
   vec2 e=(u-ct)*vec2(min(asp,1.8),1.);float r=length(e);
   v+=(u-ct)*tunnel*.05*smoothstep(.25,1.,r);
   float m=length(v);v*=min(1.,.16/max(m,1e-5));
   float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+seed,vec2(.06711056,.00583715))));
   vec3 c=vec3(0.);for(int i=0;i<20;i++){if(i>=N)break;float k=(float(i)+j)/float(N);c+=min(texture2D(tC,u-v*k).rgb,vec3(3.));}c/=float(N);
   c+=texture2D(tB,u).rgb*.8;c*=1.-smoothstep(.45,1.15,r)*(.38+.32*tunnel);c=mix(c,vec3(1.,.95,.88),flash);
   c=max(c,0.);float g=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(g),c,1.18),0.);c*=1.10;c=mix(c,c*c*(3.-2.*min(c,1.)),.22);c+=(j-.5)/255.;gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,{tC:{value:null},tB:{value:null},tD:{value:null},P:{value:null},IP:{value:null},dv:{value:new THREE.Vector3()},ct:{value:new THREE.Vector2(.5,.56)},N:{value:20},tunnel:{value:0},flash:{value:0},seed:{value:0},asp:{value:1}})}
 size(w,h){this.rt.setSize(w,h);const a=Math.max(2,w>>2),b=Math.max(2,h>>2);this.b1.setSize(a,b);this.b2.setSize(a,b)}
 pass(m,to){this.mesh.material=m;this.ren.setRenderTarget(to);this.ren.render(this.sc,this.cam)}
 // move: how far the camera travelled while the shutter was open, world units
 render(scene,cam,move,o){const r=this.ren;r.autoClear=true;r.setRenderTarget(this.rt);r.render(scene,cam);
  this.bright.uniforms.t.value=this.rt.texture;this.pass(this.bright,this.b1);
  const g=this.gauss.uniforms;for(let i=0;i<2;i++){const k=1+i*1.6;g.t.value=this.b1.texture;g.d.value.set(k/this.b1.width,0);this.pass(this.gauss,this.b2);g.t.value=this.b2.texture;g.d.value.set(0,k/this.b1.height);this.pass(this.gauss,this.b1)}
  const f=this.final.uniforms;f.tC.value=this.rt.texture;f.tD.value=this.rt.depthTexture;f.tB.value=this.b1.texture;f.P.value=cam.projectionMatrix;f.IP.value=cam.projectionMatrixInverse;f.dv.value.copy(move).transformDirection(cam.matrixWorldInverse).multiplyScalar(move.length());
  f.N.value=o.n;f.tunnel.value=o.tunnel;f.ct.value.set(o.cx,o.cy);f.flash.value=o.flash;f.seed.value=(o.seed*61)%97;f.asp.value=cam.aspect;this.pass(this.final,null)}
}
