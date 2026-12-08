// Estratégias novas em simulação acelerada: price action multi-tempo, sequência intercalada e martelo
require('../server/core.js'); const C=globalThis.RadarCore;
(async()=>{ for(const [a,b] of [["mtf","alt"],["hammer","alt"]]){
  const kinds={}, ev=[];
  const e=C.createEngine({cfg:{source:'demo', robots:[{strategy:a,tf:'5m',pairs:['EUR/USD','GBP/USD','USD/JPY']},{strategy:b,tf:'1m',pairs:['EUR/USD','AUD/CAD']}]}, demoMs:200, running:[true,true], onEvent:x=>{kinds[x.kind]=(kinds[x.kind]||0)+1; if(x.kind==="signal") ev.push(x.text);}});
  await e.init(); const t0=Date.now(); while(Date.now()-t0<20000){ e.tick(); await new Promise(r=>setTimeout(r,40)); }
  const s=e.snapshot({}); console.log(a,b, s.cfg.robots.map(r=>r.strategy+'@'+r.tf), JSON.stringify(kinds));
  console.log(' ', ev.slice(0,4).join('\n  '));
  console.log('  check R1:', (s.robots[0].check.items||[]).map(i=>i.k+'='+i.ok+' '+i.d.slice(0,80)).join(' | '));
 } process.exit(0); })();
