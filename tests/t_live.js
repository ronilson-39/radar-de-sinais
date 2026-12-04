// Mercado real sem internet: simula as respostas da Binance e da Twelve Data trocando o fetch
require('../server/core.js'); const C=globalThis.RadarCore;
const calls=[]; let px=60000;
globalThis.fetch=async(url)=>{
  calls.push(url); const u=new URL(url);
  const json=(o,st=200)=>({ok:st<300, status:st, json:async()=>o});
  if(u.host==='data-api.binance.vision'){
    const sym=u.searchParams.get('symbol');
    if(sym==='FAKEUSDT') return json({code:-1121,msg:'Invalid symbol.'},400);
    if(u.pathname.endsWith('/ticker/price')) return json({symbol:sym, price:String(px)});
    const iv=u.searchParams.get('interval'), n=+u.searchParams.get('limit'), ms={'1m':60e3,'5m':300e3}[iv];
    const now=Date.now(), t0=Math.floor(now/ms)*ms-(n-1)*ms, out=[];
    for(let i=0;i<n;i++){ const o=px*(1+Math.sin(i/7)*0.004), c=o*(1+(i%3-1)*0.001); out.push([t0+i*ms, String(o), String(Math.max(o,c)*1.0005), String(Math.min(o,c)*0.9995), String(c), "1", t0+i*ms+ms-1]); }
    return json(out);
  }
  if(u.host==='api.twelvedata.com') return json({status:'error', code:401, message:'chave inválida'});
  throw new Error('rede bloqueada: '+u.host);
};
(async()=>{
  // 1) sem chave: cripto ao vivo pela Binance, forex avisa que falta a chave
  let e=C.createEngine({cfg:{source:'live', robots:[{strategy:'prob',tf:'5m',pairs:['BTC/USD','ETH/USD','EUR/USD']},{strategy:'zigzag',tf:'1m',pairs:['SOL/USD','MATIC/USD']}]}, running:[true,true]});
  await e.init(); let s=e.snapshot({c:[{sym:'BTC/USD'},{sym:'SOL/USD'}]});
  console.log('1 mode', s.mode, '|', s.notice.join(''));
  console.log('  charts', s.charts.map(c=>c.sym+':'+c.candles.length+(c.err?' err='+c.err:'')).join(' '));
  console.log('  watch', s.watch.map(w=>w.sym+':'+w.priceTxt+(w.err?' ['+w.err+']':'')).join(' | '));
  console.log('  binance syms', [...new Set(calls.filter(c=>c.includes('binance')).map(c=>new URL(c).searchParams.get('symbol')))].join(','));
  // 2) só forex e sem chave: simulação com aviso
  e=C.createEngine({cfg:{source:'live', robots:[{strategy:'prob',tf:'5m',pairs:['EUR/USD']},{strategy:'prob',tf:'5m',pairs:['GBP/USD']}]}});
  await e.init(); s=e.snapshot({}); console.log('2 mode', s.mode, '|', s.notice[0]);
  // 3) chave recusada + cripto: cripto continua ao vivo
  e=C.createEngine({cfg:{source:'live', apiKey:'X', robots:[{strategy:'prob',tf:'5m',pairs:['BTC/USD','EUR/USD']},{strategy:'prob',tf:'5m',pairs:['ETH/USD']}]}});
  await e.init(); s=e.snapshot({}); console.log('3 mode', s.mode, '|', s.notice.join(''));
  process.exit(0);
})();
