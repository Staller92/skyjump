// Wind, ski rumble, landing and crowd, all made from filtered noise.
let ac,n={};
export function startSound(){if(ac){ac.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ac=new AC();const len=ac.sampleRate*3,b=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=Math.random()*2-1}n.buf=b;
 n.out=ac.createGain();n.out.gain.value=.8;const lim=ac.createDynamicsCompressor();n.out.connect(lim);lim.connect(ac.destination);
 const layer=(type,f,q)=>{const s=ac.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=Math.random();const k=ac.createBiquadFilter();k.type=type;k.frequency.value=f;k.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(k);k.connect(g);g.connect(n.out);s.start();return{k,g}};
 n.low=layer('bandpass',340,.7);n.hi=layer('bandpass',1500,.8);n.rum=layer('lowpass',170,.5);n.hiss=layer('bandpass',3600,.6);n.crowd=layer('bandpass',820,.6)}
const set=(p,v,t=.06)=>p.setTargetAtTime(v,ac.currentTime,t);
export function updateSound({on,v,air,ground,crowd,gust}){if(!ac)return;const k=on?1:0,w=Math.min(1.3,v/30);
 set(n.low.g.gain,k*(air*.75+ground*.18)*w*w*(1+gust*.5));set(n.low.k.frequency,220+330*w+gust*160);
 set(n.hi.g.gain,k*(air*.26+ground*.06)*w*w*(1+gust*.8));set(n.hi.k.frequency,900+1300*w+gust*500);
 set(n.rum.g.gain,k*ground*1.1*w,.03);set(n.hiss.g.gain,k*ground*.13*w,.03);set(n.crowd.g.gain,k*crowd*.5,.25)}
export function thump(f=90,g=1,hiss=0){if(!ac)return;const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.45,t+.25);a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.001,t+.45);o.connect(a);a.connect(n.out);o.start(t);o.stop(t+.5);
 if(hiss){const s=ac.createBufferSource(),q=ac.createBiquadFilter(),h=ac.createGain();s.buffer=n.buf;q.type='bandpass';q.frequency.value=2200;q.Q.value=.4;h.gain.setValueAtTime(hiss,t);h.gain.exponentialRampToValueAtTime(.001,t+1.4);s.connect(q);q.connect(h);h.connect(n.out);s.start(t);s.stop(t+1.5)}}
