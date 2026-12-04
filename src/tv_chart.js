
/* ----- Gráficos 1 e 2 com TradingView Lightweight Charts (Apache 2.0, https://www.tradingview.com/) -----
   Se a biblioteca não carregar (sem internet na primeira abertura), os gráficos voltam para o desenho próprio em canvas. */
const TV = [null, null];
const hasTV = () => typeof window !== "undefined" && !!window.LightweightCharts;
const tvSec = ms => Math.floor(ms / 1000);
function tvTheme(){
  const bg=cssVar("--card-2")||"#111", fg=cssVar("--muted")||"#888", grid=cssVar("--grid")||"#222";
  return { layout:{ background:{type:"solid", color:bg}, textColor:fg, fontFamily:cssVar("--f-num")||"system-ui" },
    grid:{ vertLines:{color:grid}, horzLines:{color:grid} }, rightPriceScale:{borderColor:grid}, timeScale:{borderColor:grid} };
}
function tvMake(i){
  const box=$("cv"+i).parentElement; let host=$("tv"+i);
  if(!host){ host=el("div","tv-host"); host.id="tv"+i; host.tabIndex=0; host.setAttribute("aria-label","Gráfico "+(i+1)+": role a roda do mouse ou pince para dar zoom, arraste para voltar ou avançar no tempo"); box.append(host);
    const cd=el("div","tv-cd"); cd.id="cd"+i; cd.hidden=true; box.append(cd); }
  $("cv"+i).hidden=true;
  const LC=window.LightweightCharts, th=tvTheme();
  const chart=LC.createChart(host, Object.assign({ autoSize:true,
    crosshair:{ mode:LC.CrosshairMode.Normal },
    localization:{ locale:"pt-BR", priceFormatter:p=>fmt(p), timeFormatter:t=>{ const d=new Date(t*1000); return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+hhmm(t*1000, TV[i]&&TV[i].tf); } },
    handleScale:{ axisPressedMouseMove:true, mouseWheel:true, pinch:true }, handleScroll:{ mouseWheel:false, pressedMouseMove:true, horzTouchDrag:true, vertTouchDrag:false },
  }, th, { timeScale:Object.assign({}, th.timeScale, { timeVisible:true, secondsVisible:false, rightOffset:6, barSpacing:9, minBarSpacing:2, tickMarkFormatter:t=>hhmm(t*1000, TV[i]&&TV[i].tf) }) }));
  const buy=cssVar("--buy")||"#26a69a", sell=cssVar("--sell")||"#ef5350";
  const candles=chart.addCandlestickSeries({ upColor:buy, downColor:sell, wickUpColor:buy, wickDownColor:sell, borderVisible:false, priceFormat:{type:"custom", formatter:p=>fmt(p), minMove:1e-6} });
  const L=(color,width,style)=>chart.addLineSeries({ color, lineWidth:width, lineStyle:style||0, priceLineVisible:false, lastValueVisible:false, crosshairMarkerVisible:false });
  const lines={ e200:L(cssVar("--muted")||"#888",1), e20:L(cssVar("--warn")||"#f5a623",2),
    up:L("#FF8A80",1), lo:L("#B9F6CA",1), mid:L("#787B86",1,2), res:L("#FF3B30",2), sup:L("#00E676",2), tb:L("#00B0FF",2) };
  const t={ chart, candles, lines, key:null, n:0, lastT:0, tf:null, priceLines:[], host };
  chart.timeScale().subscribeVisibleLogicalRangeChange(()=>tvHint(i));
  host.addEventListener("keydown",e=>{ const z={"+":"in","=":"in","-":"out","ArrowLeft":"left","ArrowRight":"right","Home":"now"}[e.key]; if(z){ e.preventDefault(); tvButton(i,z); } });
  host.addEventListener("dblclick",()=>tvButton(i,"now"));
  TV[i]=t; return t;
}
function tvRetheme(){ TV.forEach(t=>{ if(!t) return; t.chart.applyOptions(tvTheme()); const buy=cssVar("--buy"), sell=cssVar("--sell"); t.candles.applyOptions({upColor:buy, downColor:sell, wickUpColor:buy, wickDownColor:sell}); t.lines.e200.applyOptions({color:cssVar("--muted")}); t.lines.e20.applyOptions({color:cssVar("--warn")}); }); }
function tvHint(i){
  const t=TV[i]; if(!t||!t.n) return; const r=t.chart.timeScale().getVisibleLogicalRange(); if(!r) return;
  const shown=Math.max(0,Math.round(Math.min(r.to,t.n-1)-Math.max(r.from,0)+1)), back=Math.max(0,Math.round(t.n-1-r.to));
  $("ch"+i).textContent = shown+" velas na tela"+(back>0? " · "+back+" velas atrás do momento atual" : " · acompanhando a vela atual");
}
function tvDraw(ch,i){
  const t=TV[i]||tvMake(i), box=t.host.parentElement;
  if(!ch||!ch.candles.length){ box.classList.add("loading"); $("ch"+i).textContent=ch&&ch.err? ch.err : "Carregando dados…"; t.candles.setData([]); Object.values(t.lines).forEach(s=>s.setData([])); t.key=null; return; }
  box.classList.remove("loading");
  const c=ch.candles, bars=c.map(k=>({time:tvSec(k[0]), open:k[1], high:k[2], low:k[3], close:k[4]}));
  const key=ch.sym+"|"+ch.tf, lastT=c[c.length-1][0];
  t.tf=ch.tf;
  if(t.key!==key){
    t.candles.setData(bars); t.key=key; t.n=bars.length; t.lastT=lastT;
    const ts=t.chart.timeScale(); ts.setVisibleLogicalRange({from:Math.max(0,bars.length-80), to:bars.length+5});
  } else if(lastT>=t.lastT){
    // só a(s) última(s) vela(s) mudam: atualiza sem redesenhar tudo, mantendo o zoom e a rolagem
    const from=Math.max(0, bars.findIndex(b=>b.time>=tvSec(t.lastT)));
    for(let j=from;j<bars.length;j++) t.candles.update(bars[j]);
    t.n=Math.max(t.n,bars.length); t.lastT=lastT;
  } else { t.candles.setData(bars); t.n=bars.length; t.lastT=lastT; }
  const ln=(arr,on)=>on&&arr? arr.map((v,j)=>v==null? null : {time:bars[j].time, value:v}).filter(Boolean) : [];
  const mm=!!UI.ind.mm, ov=UI.ind.ov&&ch.ov? ch.ov : null;
  t.lines.e20.setData(ln(ch.e20,mm)); t.lines.e200.setData(ln(ch.e200,mm));
  ["up","lo","mid","res","sup"].forEach(k=>t.lines[k].setData(ln(ov&&ov[k],!!ov)));
  t.lines.tb.setData(ov? ov.tb.map((v,j)=>v==null||j===0||ov.tb[j-1]==null? (v==null?null:{time:bars[j].time, value:v}) : {time:bars[j].time, value:v, color:v-ov.tb[j-1]>=0?"#00B0FF":"#FF5252"}).filter(Boolean) : []);
  const marks=[]; if(ov) ov.sig.forEach((d,j)=>{ if(d) marks.push({time:bars[j].time, position:d==="buy"?"belowBar":"aboveBar", shape:d==="buy"?"arrowUp":"arrowDown", color:d==="buy"?"#00C800":"#FF0000"}); });
  t.candles.setMarkers(marks);
  t.priceLines.forEach(p=>t.candles.removePriceLine(p)); t.priceLines=ch.ops.map(o=>t.candles.createPriceLine({price:o.entry, color:o.dir==="buy"?cssVar("--buy"):cssVar("--sell"), lineWidth:1, lineStyle:2, axisLabelVisible:true, title:(o.dir==="buy"?"▲ COMPRA":"▼ VENDA")}));
  tvHint(i); tvCountdown(i, ch);
}
// Contagem regressiva até o fechamento da vela, com a hora do robô (servidor ou aparelho)
const CD=[null,null];
function tvCountdown(i, ch){ const r=vm.robots[i]; CD[i]= r&&r.nextIn!=null&&r.rc.tf===ch.tf? {end:Date.now()+r.nextIn*1000, tf:ch.tf} : null; }
setInterval(()=>{ [0,1].forEach(i=>{ const e=$("cd"+i); if(!e) return; const c=CD[i]; if(!c||curPage!=="grafico"){ e.hidden=true; return; }
  const s=Math.max(0,Math.ceil((c.end-Date.now())/1000)); e.hidden=false; e.textContent=(s>=3600? Math.floor(s/3600)+":" : "")+String(Math.floor(s%3600/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }); }, 250);
function tvButton(i,z){
  const t=TV[i]; if(!t) return false; const ts=t.chart.timeScale(), r=ts.getVisibleLogicalRange(); if(!r) return true;
  const w=r.to-r.from, st=Math.max(1,Math.round(w*0.25));
  if(z==="in"||z==="out"){ const nw=Math.max(15,Math.min(t.n+10, z==="in"? w/1.25 : w*1.25)); ts.setVisibleLogicalRange({from:r.to-nw, to:r.to}); }
  else if(z==="left") ts.setVisibleLogicalRange({from:r.from-st, to:r.to-st});
  else if(z==="right") ts.setVisibleLogicalRange({from:r.from+st, to:r.to+st});
  else { ts.setVisibleLogicalRange({from:Math.max(0,t.n-80), to:t.n+5}); }
  return true;
}
