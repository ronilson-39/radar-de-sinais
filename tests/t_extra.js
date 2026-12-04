// Gráficos extras: qualquer par de forex com tempo gráfico próprio, carregado sob demanda
require('../server/core.js'); const C=globalThis.RadarCore;
const e=C.createEngine({cfg:{source:'demo', robots:[{strategy:'prob',tf:'5m',pairs:['EUR/USD']},{strategy:'zigzag',tf:'1m',pairs:['GBP/USD']}]}, running:[true,true]});
(async()=>{ await e.init();
  const x=[{sym:'USD/JPY',tf:'15m'},{sym:'EUR/USD',tf:'5m'},{sym:'BTC/USD',tf:'1m'},{sym:'AUD/CAD',tf:'1m'}];
  let s=e.snapshot({x}); console.log('first', s.charts.map(c=>c.sym+'@'+c.tf+':'+c.candles.length+(c.loading?' loading':'')+(c.err?' err='+c.err:'')).join(' | '));
  await new Promise(r=>setTimeout(r,300)); for(let k=0;k<20;k++){ e.tick(); await new Promise(r=>setTimeout(r,50)); }
  s=e.snapshot({x}); console.log('later', s.charts.map(c=>c.sym+'@'+c.tf+':'+c.candles.length+' st='+c.status.map(z=>z.robot+':'+z.state).join(',')+' next='+Math.round(c.nextIn||0)+' pay='+c.pay).join(' | '));
  console.log('forex list', s.forex.length, s.forex.slice(0,5).join(','));
  console.log('robots still fine', s.robots.map(r=>r.state));
  process.exit(0); })();
