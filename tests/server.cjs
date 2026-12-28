// Отдаёт папку game и открывает её в браузере. THREE_DIR: папка пакета three, если нет интернета.
const pw=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const G=path.join(__dirname,'../game'),mime={'.js':'text/javascript','.wasm':'application/wasm','.txt':'text/plain','.html':'text/html'};
exports.open=async(args=[],view={width:1280,height:720})=>{
 const srv=http.createServer((q,r)=>{const f=path.join(G,q.url==='/'?'index.html':q.url.split('?')[0]);if(!f.startsWith(G)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))}).listen(0);
 const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',...args]}),p=await b.newPage({viewport:view});
 p.on('pageerror',e=>{console.log('ОШИБКА',e.message);process.exitCode=1});
 if(process.env.THREE_DIR){await p.route('https://cdn.jsdelivr.net/npm/three**',r=>r.fulfill({path:path.join(process.env.THREE_DIR,r.request().url().split(/three@[^/]+\//)[1]),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));await p.route('https://fonts.googleapis.com/**',r=>r.abort())}
 await p.addInitScript(()=>{window.__hold=1});await p.goto('http://localhost:'+srv.address().port+'/');await p.waitForFunction(()=>window.skyjump,null,{timeout:60000});
 return{p,close:async()=>{await b.close();srv.close()}}};
