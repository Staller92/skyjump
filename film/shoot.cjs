const pw=require('playwright');const fs=require('fs');const{spawn}=require('child_process');
(async()=>{const a=process.argv.slice(2);const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--allow-file-access-from-files']});
const p=await b.newPage();p.on('console',m=>{const s=m.text();if(!/GPU stall|swiftshader/i.test(s))console.log('LOG',s.slice(0,600))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,900)));
await p.goto('file://'+require('path').join(__dirname,'out/index.html'));let t0=Date.now();await p.evaluate(()=>window.boot());console.log('boot',Date.now()-t0);
const get=t=>p.evaluate(t=>window.shot(t),t).then(s=>Buffer.from(s.split(',')[1],'base64'));
if(a[0]==='stills'){for(const t of a.slice(1)){t0=Date.now();fs.writeFileSync(`film/out/s_${(+t).toFixed(2)}.jpg`,await get(+t));console.log(t,Date.now()-t0)}}
else{const[f0,f1,name]=[+a[1],+a[2],a[3]];const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','medium','-threads','2','-color_range','tv',`film/out/${name}.tmp.mp4`],{stdio:['pipe','inherit','inherit']});
for(let f=f0;f<f1;f++){const d=await get(f/30);if(!ff.stdin.write(d))await new Promise(r=>ff.stdin.once('drain',r));if(f%30===0)console.log(name,f)}
ff.stdin.end();const c=await new Promise(r=>ff.on('close',r));if(c===0){fs.renameSync(`film/out/${name}.tmp.mp4`,`film/out/${name}.mp4`);console.log('DONE',name)}else console.log('FAIL',c)}
await b.close()})();
