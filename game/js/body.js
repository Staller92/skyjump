// From 33 body points to game moves. No drawing and no camera here, so it can be tested on its own.
// Lengths are in torsos (shoulders to hips while standing), so a child and an adult score alike.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
class Smooth{constructor(min=1.2,beta=.6){this.m=min;this.b=beta;this.x=null;this.d=0}
 f(x,dt){if(this.x===null){this.x=x;return x}const a=c=>{const r=2*Math.PI*c*dt;return r/(r+1)};const d=(x-this.x)/dt;this.d+=(d-this.d)*a(1.5);this.x+=(x-this.x)*a(this.m+this.b*Math.abs(this.d));return this.x}
 // where the value is now, not when the camera saw it
 ahead(s){return this.x+this.d*s}}
export class Body{
 constructor(){this.lead=0;this.reset()}
 reset(){this.base=null;this.cal=[];this.hist=[];this.push=null;this.squat=false;this.armed=false;this.last=0;this.bad=0;this.high=null;this.s={lean:new Smooth(2.6,3),tuck:new Smooth(3.5,2.5),hx:new Smooth(2,2.5),hy:new Smooth(2,2.5)};this.out={state:'search',tuck:0,lean:0,hx:0,hy:0,arms:0,progress:0}}
 // lm: [{x,y,visibility}] in 0..1 of a camera picture that is not mirrored; aspect = width/height; t = capture time, seconds
 update(lm,aspect,t){const o=this.out,ev=[];const dt=clamp(t-this.last,.005,.2);
  const P=i=>({x:lm[i].x*aspect,y:lm[i].y}),seen=(i,v=.5,edge=1.02)=>(lm[i].visibility??1)>v&&lm[i].y>-.05&&lm[i].y<edge;
  // Head and shoulders are enough. Hips and feet make it more exact when the camera sees them.
  if(!lm||!lm[24]||!(this.base?[11,12].every(k=>seen(k,.3,1.25)):[0,11,12].every(k=>seen(k)))){if(!this.base||t-this.last>1.2){o.state=this.base?'lost':'search'}return ev}
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),sh=mid(P(11),P(12)),hp=mid(P(23),P(24)),nose=P(0),wide=Math.hypot(P(11).x-P(12).x,P(11).y-P(12).y),hips=seen(23)&&seen(24);
  if(this.base&&(wide>this.base.wide*2.6||wide<this.base.wide*.4||Math.abs(sh.x-this.base.shx)/this.base.tor>2.5)){this.bad++;if(t-this.last>1.2)o.state='lost';return ev}// not this player's body
  if(this.base&&(sh.y-this.base.shy)/this.base.tor<-.3){this.high??=t;if(t-this.high>.8){this.reset();return ev}}else this.high=null;// taller than remembered: measured wrong, start over
  this.bad=0;this.last=t;
  if(!this.base){// stand still for a second: remember this player
   const back=hp.y-sh.y,feet=seen(27)||seen(28),leg=Math.max(P(27).y,P(28).y)-hp.y,tor=hips?Math.hypot(sh.x-hp.x,back):wide*1.35;
   // from the front a squat shows as a short back, and short legs, next to the shoulders
   if(hips&&(back<wide*1.08||Math.abs(sh.x-hp.x)>tor*.10)||hips&&feet&&leg<wide*1.65||wide<.05){this.cal=[];o.state='search';o.progress=0;return ev}
   // head above, and room below for the shoulders of a squat
   const top=nose.y-tor*.14,low=sh.y+tor*1.12;if(top<0||low>1.12){this.cal=[];o.progress=0;o.state=low-top>1.12?'close':top<0?'up':'down';return ev}
   this.cal.push({t,sh,hp,tor,nose,wide});while(this.cal[0].t<t-1.3)this.cal.shift();const c=this.cal,sp=k=>{const v=c.map(k);return Math.max(...v)-Math.min(...v)};
   if(sp(q=>q.sh.y)>tor*.12||sp(q=>q.sh.x)>tor*.2){this.cal=c.slice(-3)}
   o.state='calibrate';o.progress=clamp((t-this.cal[0].t)/1.1);if(o.progress<1)return ev;
   const md=k=>{const v=c.map(k).sort((a,b)=>a-b);return v[v.length>>1]};this.base={hips,wide:md(q=>q.wide),tor:md(q=>q.tor),shy:md(q=>q.sh.y),hpy:md(q=>q.hp.y),shx:md(q=>q.sh.x),nx:md(q=>q.nose.x),ny:md(q=>q.nose.y),bend:md(q=>(q.sh.x-q.hp.x)/q.tor),tilt:(P(12).y-P(11).y)/wide};this.hist=[]}
  o.state='ready';const b=this.base,shD=(sh.y-b.shy)/b.tor,full=hips&&b.hips,hpD=full?(hp.y-b.hpy)/b.tor:shD*.58;
  o.raw={shD,hpD,full};this.s.tuck.f(.5*clamp(shD/1.15)+.5*clamp(hpD/.62),dt);o.tuck=clamp(this.s.tuck.ahead(this.lead));
  // the camera faces the player, so their right is the picture's left
  const tor=Math.hypot(sh.x-hp.x,sh.y-hp.y),move=-(sh.x-b.shx)/b.tor,tilt=(P(12).y-P(11).y)/Math.max(wide,b.wide*.6)-b.tilt;
  const ln=full?-((sh.x-hp.x)/Math.max(tor,b.tor*.75)-b.bend):.5*clamp(move,-.5,.5)+.5*tilt;this.s.lean.f(ln,dt);o.lean=clamp(this.s.lean.ahead(this.lead)/.28,-1,1);
  this.s.hx.f(-(nose.x-b.nx)/b.tor,dt);this.s.hy.f(-(nose.y-b.ny)/b.tor,dt);o.hx=this.s.hx.ahead(this.lead);o.hy=this.s.hy.ahead(this.lead);
  const wr=[P(15),P(16)],span=Math.abs(wr[0].x-wr[1].x)/b.tor,lift=1-clamp(((wr[0].y+wr[1].y)/2-sh.y)/b.tor/.9);o.arms=clamp((span-1)/1.6)*lift;
  // height of the body over time, and its speed from a straight line through the last frames
  const h=this.hist;h.push({t,y:-shD*.8});while(h.length>2&&h[0].t<t-.5)h.shift();
  const w=h.filter(q=>q.t>=t-.105);while(w.length<3&&w.length<h.length)w.unshift(h[h.length-w.length-1]);let v=0,tm=t;
  if(w.length>=3){const n=w.length,mt=w.reduce((a,q)=>a+q.t,0)/n,my=w.reduce((a,q)=>a+q.y,0)/n;let nu=0,de=0;for(const q of w){nu+=(q.t-mt)*(q.y-my);de+=(q.t-mt)**2}v=de>1e-9?nu/de:0;tm=mt}o.vy=v;
  if(o.tuck>.3)this.armed=true;
  if(this.armed&&v>.9){const p=this.push||(this.push={v:0,t:tm});if(v>p.v){p.v=v;p.t=tm}}
  if(this.push&&(v<this.push.v*.62||v<.7)){const p=this.push;this.push=null;const from=Math.min(...h.map(q=>q.y)),rise=h[h.length-1].y-from;if(rise>.22){this.armed=false;ev.push({type:'push',t:p.t,v:p.v,sharp:clamp((p.v-1.2)/4.3)})}}
  // landing: the body drops quickly while standing
  if(!this.squat&&shD>.24&&v<-.35){this.squat=true;ev.push({type:'land',t:t-.03,arms:o.arms})}if(shD<.12)this.squat=false;
  return ev}
}
export const BONES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]];
