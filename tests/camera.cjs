// Весь путь через настоящее распознавание: нарисованный игрок снимается в видео, видео подаётся вместо камеры.
const fs=require('fs'),path=require('path'),pw=require('playwright'),O=path.join(__dirname,'out');fs.mkdirSync(O,{recursive:true});
(async()=>{const film=path.join(O,'player.mjpeg');
 if(!fs.existsSync(film)){console.log('Снимаю игрока, это несколько минут');require('esbuild').buildSync({entryPoints:[__dirname+'/fake-player.js'],bundle:true,format:'iife',outfile:O+'/player.js',logLevel:'error'});fs.writeFileSync(O+'/player.html','<body><script src=player.js></script>');
  const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage();await p.addInitScript(()=>{window.TX=10.35});await p.goto('file://'+O+'/player.html');const all=[];for(let i=0;i<660;i++)all.push(Buffer.from((await p.evaluate(t=>window.fr(t),i/30)).split(',')[1],'base64'));fs.writeFileSync(film,Buffer.concat(all));await b.close()}
 const{p,close}=await require('./server.cjs').open(['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture='+film],{width:640,height:360});
 await p.click('#body');await p.waitForFunction(()=>window.skyjump.camera.on,null,{timeout:120000});
 await p.evaluate(()=>{const k=window.skyjump;let last=performance.now(),seen=0;window.R=[];
  // ждём конца ролика, чтобы калибровка пришлась на стоящего игрока
  const up=k.body.update.bind(k.body);k.body.update=(l,...a)=>{const v=up(l,...a);if(!seen){if(l[24]&&Math.abs(l[15].x-l[16].x)>2.6*Math.abs(l[11].x-l[12].x))seen=performance.now();k.body.reset()}else if(performance.now()-seen<2000)k.body.reset();return v};
  let had=null;setInterval(()=>{const n=performance.now();k.sim(Math.min(.2,(n-last)/1000));last=n;if(k.g.res&&k.g.res!==had){had=k.g.res;R.push({'метры':had.dist,'стиль':had.style,'толчок, мс от края':k.g.push?Math.round((k.g.push.t-k.g.edge)*1000):null,'резкость':k.g.push?+k.g.push.sharp.toFixed(2):null})}},16)});
 await p.waitForFunction(()=>R.length>1,null,{timeout:110000}).catch(()=>{});const r=await p.evaluate(()=>R);console.table(r);const ok=r.some(x=>x['резкость']>.4);console.log(ok?'Порядок: толчок распознан через камеру':'Толчок не распознан');if(!ok)process.exitCode=1;await close()})();
