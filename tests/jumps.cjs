// Прыжки по сценарию: как поза, толчок, ветер, посадка и задержка меняют дальность.
require('./server.cjs').open().then(async({p,close})=>{
 const rows=await p.evaluate(()=>{const k=window.skyjump,out={};
  const play=(name,{tuck=1,sharp=1,off=0,lean=1,land=.3})=>{k.start('hand');let push=0,sat=0;
   for(let i=0;i<3000&&!k.g.res;i++){const g=k.g;k.raw.tuck=g.ph==='run'&&!push?tuck:0;
    if(!push&&(g.ph==='run'&&off<=0&&g.left<.018-off||g.ph==='air'&&off>0&&k.clock-g.edge>=off)){push=1;k.emit('push',k.clock,{sharp})}
    if(g.ph==='air'){k.raw.lean=-lean*k.wind()*.6;if(!sat&&g.tta<land&&g.air>1){sat=1;k.emit('land',k.clock,{arms:1})}}
    k.sim(1/60)}
   out[name]={'км/ч':Math.round(k.g.vEdge*3.6),'метры':k.g.res.dist,'стиль':k.g.res.style}};
  play('идеально',{});play('разгон стоя',{tuck:0});play('вялый толчок',{sharp:.3});play('толчок на 150 мс раньше',{off:-.15});play('без наклона против ветра',{lean:0});play('без приседа',{land:-1});
  k.S.lag=200;play('камера +200 мс',{});k.S.comp=false;play('камера +200 мс, без поправки',{});return out});
 console.table(rows);const m=n=>rows[n]['метры'];
 const ok=m('идеально')>230&&m('разгон стоя')<m('идеально')-80&&m('без наклона против ветра')<m('идеально')-25&&m('камера +200 мс')>m('камера +200 мс, без поправки');
 console.log(ok?'Порядок':'НЕ СХОДИТСЯ');if(!ok)process.exitCode=1;await close()});
