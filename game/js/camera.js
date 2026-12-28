// Phone or laptop camera -> body points. Recognition runs in a worker so the picture never waits for it.
// Video stays on this device: frames go only to the worker below.
// mp/ holds @mediapipe/tasks-vision 0.10.21 (vision.js, loader.js, vision.wasm) and the pose_landmarker_lite model as base64.
const workerCode=`(()=>{let lm,mode,M,files,model,busy=false,ts=20;
 const make=async g=>{const k=await M.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetBuffer:new Uint8Array(model),delegate:g},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.6,minTrackingConfidence:.6});
  const c=new OffscreenCanvas(320,240);c.getContext('2d').fillRect(0,0,320,240);let t=0;for(let i=1;i<7;i++){const a=performance.now();k.detectForVideo(c,i);if(i>2)t+=(performance.now()-a)/4}return{k,t}};
 // the graphics chip, or the processor when that is faster (it often is while the chip draws the game)
 const pick=async()=>{let best=null,err;for(const g of ['GPU','CPU']){try{const r=await make(g);if(!best||r.t<best.t*(best.g==='GPU'?.85:1)){best?.k.close();best={...r,g}}else r.k.close()}catch(x){err=String(x&&x.message||x)}}if(!best)throw new Error(err);lm?.close();lm=best.k;mode=best.g;ts=20;return{mode,ms:best.t}};
 const abs=()=>performance.timeOrigin+performance.now();
 const run=(f,at)=>{let p=null;const a=performance.now();try{const r=lm.detectForVideo(f,ts=Math.max(ts+1,Math.round(a)));p=r.landmarks[0]||null;p=p&&p.map(q=>({x:q.x,y:q.y,visibility:q.visibility}))}catch(x){}const asp=(f.displayWidth||f.width)/(f.displayHeight||f.height);f.close();postMessage({p,at,asp,ms:performance.now()-a})};
 self.onmessage=async e=>{const d=e.data;
  if(d.init){try{self.exports={};self.module={exports:self.exports};importScripts(d.lib);M=Object.keys(self.module.exports).length?self.module.exports:self.exports;files={wasmLoaderPath:d.loader,wasmBinaryPath:d.wasm};model=d.model;postMessage({ready:await pick()})}catch(x){postMessage({fail:String(x&&x.message||x)})}return}
  if(d.repick){busy=true;try{postMessage({picked:await pick()})}catch(x){}busy=false;return}
  if(d.again){try{await lm.setOptions({minTrackingConfidence:d.again%2?.6:.61})}catch(x){}return}
  if(d.stream){const rd=d.stream.getReader();let off=1e18,old=0;for(;;){const{done,value}=await rd.read();if(done)break;const n=abs(),ft=value.timestamp/1000;off=Math.min(off+.02,n-ft);const age=n-ft-off;
   // a frame that waited in line is dropped once, the next one is fresh
   if(busy||age>30&&!old){old=1;value.close();continue}old=0;run(value,n-age)}return}
  if(d.frame){if(busy){d.frame.close();postMessage({skip:1});return}run(d.frame,d.at)}}})()`;
const b64=async(u,on)=>{const r=await fetch(u);if(!r.ok)throw new Error('модель '+r.status);const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;on?.(n)}
 const s=await new Blob(parts).text(),out=new Uint8Array(s.length*3/4-(s.endsWith('==')?2:s.endsWith('=')?1:0));for(let i=0,o=0;i<s.length;i+=65536){const c=atob(s.slice(i,i+65536));for(let k=0;k<c.length;k++)out[o++]=c.charCodeAt(k)}return out};
const w0=(w,r)=>w.postMessage({stream:r},[r]);
export class Camera{
 constructor(video){this.v=video;this.busy=false;this.lat=0;this.fps=0;this.n=0;this.ms=0;this.id='';this.list=[]}
 async start(onPose,onStep){this.onPose=onPose;onStep('Разреши доступ к камере');
  // the camera's own wide shape: asking for 4:3 would cut the sides off
  const want={width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60}},get=v=>navigator.mediaDevices.getUserMedia({audio:false,video:v});
  this.stream=await get(this.id?{...want,deviceId:{exact:this.id}}:{...want,facingMode:'user'}).catch(e=>{if(e.name==='OverconstrainedError'){this.id='';return get(want)}throw e});
  const tr=this.stream.getVideoTracks()[0];try{const z=tr.getCapabilities?.().zoom;if(z&&z.min<(tr.getSettings().zoom??1))await tr.applyConstraints({advanced:[{zoom:z.min}]})}catch{}
  this.now=tr.getSettings?.().deviceId||'';this.list=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='videoinput');
  this.v.srcObject=this.stream;await this.v.play();
  if(!this.w){const base=new URL('.',document.baseURI).href;onStep('Загружаю распознавание');const model=await b64(base+'mp/pose-lite.txt',n=>onStep(`Загружаю распознавание: ${(n/1e6).toFixed(1).replace('.',',')} из 7,7 МБ`));onStep('Запускаю распознавание');
   const w=new Worker(URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'})));
   this.mode=await new Promise((ok,no)=>{const to=setTimeout(()=>no(new Error('распознавание не запустилось')),60000);w.onerror=e=>{clearTimeout(to);no(new Error(e.message||'worker'))};w.onmessage=e=>{clearTimeout(to);e.data.ready?ok(e.data.ready.mode):no(new Error(e.data.fail))};w.postMessage({init:1,lib:base+'mp/vision.js',loader:base+'mp/loader.js',wasm:base+'mp/vision.wasm',model:model.buffer},[model.buffer])});
   this.w=w;w.onmessage=e=>this.got(e.data)}
  this.on=true;this.capDelay=30;this.watch();
  // Chrome hands camera frames straight to the worker, past the busy drawing thread
  this.direct=false;if(self.MediaStreamTrackProcessor){try{const track=this.stream.getVideoTracks()[0].clone(),p=new MediaStreamTrackProcessor({track,maxBufferSize:1});this.track2={track};w0(this.w,p.readable);this.direct=true}catch{}}}
 // how old a frame is when the browser shows it to us; also feeds frames where there is no direct way
 watch(){if(!this.on)return;const v=this.v,go=(now,m)=>{if(!this.on)return;const n=performance.now(),ct=m?.captureTime;if(ct&&n-ct>0&&n-ct<400)this.capDelay+=(Math.min(90,n-ct)-this.capDelay)*.1;if(!this.direct)this.frame(performance.timeOrigin+(ct&&n-ct<400?ct:n-this.capDelay));this.watch()};
  v.requestVideoFrameCallback?v.requestVideoFrameCallback(go):setTimeout(()=>go(),30)}
 async frame(at){if(this.busy||this.v.readyState<2)return;this.busy=true;try{const f=await createImageBitmap(this.v);this.w.postMessage({frame:f,at},[f])}catch{this.busy=false}}
 got(d){if(d.picked){this.mode=d.picked.mode;return}this.busy=false;if(d.skip||!this.on)return;const now=performance.now(),cap=d.at-performance.timeOrigin-(this.direct?this.capDelay*.7:0);this.lat+=(now-cap-this.lat)*.1;this.ms+=((d.ms||0)-this.ms)*.1;if(this.pt)this.fps+=(1000/Math.max(5,now-this.pt)-this.fps)*.08;this.pt=now;this.n++;this.pose=d.p;this.onPose(d.p,d.asp,cap/1000)}
 repick(){this.w?.postMessage({repick:1})}
 // drop the tracked body and look for the player afresh
 again(){const n=performance.now();if(n-(this.ag||0)<350)return;this.ag=n;this.w?.postMessage({again:this.an=(this.an||0)+1})}
 stop(){this.on=false;this.busy=false;this.stream?.getTracks().forEach(t=>t.stop());this.track2?.track?.stop?.();this.stream=null;this.v.srcObject=null}
}
