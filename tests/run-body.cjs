// Проверяет разбор движений на нарисованном скелете, без камеры и браузера.
require('esbuild').buildSync({entryPoints:[__dirname+'/body.mjs'],bundle:true,platform:'node',format:'cjs',outfile:__dirname+'/out/body.cjs',logLevel:'error'});
global.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})})};
require('./out/body.cjs');
