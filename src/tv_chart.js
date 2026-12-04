
/* ----- Gráficos 1 e 2 com TradingView Lightweight Charts (Apache 2.0, https://www.tradingview.com/) -----
   Se a biblioteca não carregar (sem internet na primeira abertura), os gráficos voltam para o desenho próprio em canvas. */
const TV = [null, null];
const hasTV = () => typeof window !== "undefined" && !!window.LightweightCharts;
const tvSec = ms => Math.floor(ms / 1000);
// Preferências de visualização de cada gráfico, guardadas neste aparelho: quantas velas na tela e o tipo de escala
UI.view = Object.assign({ n:[80,80], scaleAll:[false,false] }, UI.view||{});
const saveView = (()=>{ let tm=null; return ()=>{ clearTimeout(tm); tm=setTimeout(()=>ls.set("radar-ui",UI),400); }; })();
function tvTheme(){
  const bg=cssVar("--card-2")||"#111", fg=cssVar("--muted")||"#888", grid=cssVar("--grid")||"#222";
  return { layout:{ background:{type:"solid", color:bg}, textColor:fg, fontFamily:cssVar("--f-num")||"system-ui" },
    grid:{ vertLines:{color:grid}, horzLines:{color:grid} }, rightPriceScale:{borderColor:grid}, timeScale:{borderColor:grid} };
}
// Linhas que não mexem na escala quando a escala está em "Velas": assim canais e médias longas não espremem as velas
const NO_SCALE = ["e200","up","lo","mid","res","sup"];
function tvApplyScale(i){
  const t=TV[i]; if(!t) return; const all=!!UI.view.scaleAll[i];
  NO_SCALE.forEach(k=>t.lines[k].applyOptions({ autoscaleInfoProvider: all? (orig=>orig()) : (()=>null) }));
  t.chart.priceScale("right").applyOptions({ autoScale:true });
  const b=document.querySelector('#zb'+i+' [data-z="scale"]'); if(b){ b.textContent= all? "Tudo" : "Velas"; b.classList.toggle("on", all); }
}
function tvMake(i){
  const box=$("cv"+i).parentElement; let host=$("tv"+i);
  if(!host){ host=el("div","tv-host"); host.id="tv"+i; host.tabIndex=0; host.setAttribute("aria-label","Gráfico "+(i+1)+": role a roda do mouse ou pince para dar zoom, arraste para voltar ou avançar no tempo, arraste a escala de preço para esticar"); box.append(host);
    const cd=el("div","tv-cd"); cd.id="cd"+i; cd.hidden=true; box.append(cd);
    const oh=el("div","tv-ohlc"); oh.id="oh"+i; box.append(oh); }
  $("cv"+i).hidden=true;
  const LC=window.LightweightCharts, th=tvTheme();
  const chart=LC.createChart(host, Object.assign({ autoSize:true,
    crosshair:{ mode:LC.CrosshairMode.Normal },
    localization:{ locale:"pt-BR", priceFormatter:p=>fmt(p), timeFormatter:t=>{ const d=new Date(t*1000); return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+hhmm(t*1000, TV[i]&&TV[i].tf); } },
    handleScale:{ axisPressedMouseMove:{time:true, price:true}, axisDoubleClickReset:{time:true, price:true}, mouseWheel:true, pinch:true },
    handleScroll:{ mouseWheel:true, pressedMouseMove:true, horzTouchDrag:true, vertTouchDrag:false },
    kineticScroll:{ touch:true, mouse:false },
  }, th, {
    rightPriceScale:Object.assign({}, th.rightPriceScale, { scaleMargins:{top:0.12, bottom:0.08}, entireTextOnly:true }),
    timeScale:Object.assign({}, th.timeScale, { timeVisible:true, secondsVisible:false, rightOffset:8, barSpacing:9, minBarSpacing:1.5, fixLeftEdge:true, lockVisibleTimeRangeOnResize:true, tickMarkFormatter:t=>hhmm(t*1000, TV[i]&&TV[i].tf) }) }));
  const buy=cssVar("--buy")||"#26a69a", sell=cssVar("--sell")||"#ef5350";
  const candles=chart.addCandlestickSeries({ upColor:buy, downColor:sell, wickUpColor:buy, wickDownColor:sell, borderVisible:false, priceFormat:{type:"custom", formatter:p=>fmt(p), minMove:1e-6} });
  const L=(color,width,style)=>chart.addLineSeries({ color, lineWidth:width, lineStyle:style||0, priceLineVisible:false, lastValueVisible:false, crosshairMarkerVisible:false });
  const lines={ e200:L(cssVar("--muted")||"#888",1), e20:L(cssVar("--warn")||"#f5a623",2),
    up:L("#FF8A80",1), lo:L("#B9F6CA",1), mid:L("#787B86",1,2), res:L("#FF3B30",2), sup:L("#00E676",2), tb:L("#00B0FF",2) };
  const t={ chart, candles, lines, key:null, n:0, lastT:0, tf:null, priceLines:[], host, bars:[] };
  TV[i]=t;
  chart.timeScale().subscribeVisibleLogicalRangeChange(r=>{ tvHint(i); if(r&&t.n){ const w=Math.round(r.to-r.from); if(w>=10&&Math.abs(w-UI.view.n[i])>1){ UI.view.n[i]=w; saveView(); tvPresetMark(i); } } });
  // Legenda OHLC da vela sob o cursor (ou da última vela)
  chart.subscribeCrosshairMove(p=>{ const d=p&&p.time!=null? p.seriesData.get(candles) : null; tvOhlc(i, d||t.bars[t.bars.length-1]); });
  host.addEventListener("keydown",e=>{ const z={"+":"in","=":"in","-":"out","ArrowLeft":"left","ArrowRight":"right","Home":"now","f":"full","F":"full"}[e.key]; if(z){ e.preventDefault(); z==="full"? tvFull(i) : tvButton(i,z); } });
  host.addEventListener("dblclick",()=>tvButton(i,"now"));
  tvApplyScale(i);
  return t;
}
function tvOhlc(i, b){
  const e=$("oh"+i); if(!e) return; if(!b){ e.textContent=""; return; }
  const ch=b.close-b.open, pc=b.open? ch/b.open*100 : 0, cls=ch>=0? "up" : "dn";
  e.textContent=""; const it=(k,v,c)=>{ const s=el("span",c||""); s.append(document.createTextNode(k+" "), el("b",c||"",v)); e.append(s); };
  it("A",fmt(b.open)); it("Má",fmt(b.high)); it("Mí",fmt(b.low)); it("F",fmt(b.close),cls);
  e.append(el("span",cls,(ch>=0?"+":"")+pc.toFixed(3).replace(".",",")+"%"));
}
function tvRetheme(){ TV.forEach(t=>{ if(!t) return; t.chart.applyOptions(tvTheme()); const buy=cssVar("--buy"), sell=cssVar("--sell"); t.candles.applyOptions({upColor:buy, downColor:sell, wickUpColor:buy, wickDownColor:sell}); t.lines.e200.applyOptions({color:cssVar("--muted")}); t.lines.e20.applyOptions({color:cssVar("--warn")}); }); }
function tvHint(i){
  const t=TV[i]; if(!t||!t.n) return; const r=t.chart.timeScale().getVisibleLogicalRange(); if(!r) return;
  const shown=Math.max(0,Math.round(Math.min(r.to,t.n-1)-Math.max(r.from,0)+1)), back=Math.max(0,Math.round(t.n-1-r.to));
  $("ch"+i).textContent = shown+" velas na tela"+(back>0? " · "+back+" velas atrás do momento atual (toque em Agora para voltar)" : " · acompanhando a vela atual");
}
function tvShow(i, n){ const t=TV[i]; if(!t||!t.n) return; const w=n==="all"? t.n+8 : Math.min(+n+8, t.n+8); t.chart.timeScale().setVisibleLogicalRange({from:t.n-w+8, to:t.n+8}); t.chart.priceScale("right").applyOptions({autoScale:true}); }
function tvPresetMark(i){ const n=UI.view.n[i], t=TV[i]; document.querySelectorAll('#zb'+i+' [data-n]').forEach(b=>{ const v=b.dataset.n==="all"? (t? t.n+8 : 0) : +b.dataset.n+8; b.classList.toggle("on", Math.abs(v-n)<=2); }); }
function tvDraw(ch,i){
  const t=TV[i]||tvMake(i), box=t.host.parentElement;
  if(!ch||!ch.candles.length){ box.classList.add("loading"); $("ch"+i).textContent=ch&&ch.err? ch.err : "Carregando dados…"; t.candles.setData([]); Object.values(t.lines).forEach(s=>s.setData([])); t.key=null; t.bars=[]; tvOhlc(i,null); return; }
  box.classList.remove("loading");
  const c=ch.candles, bars=c.map(k=>({time:tvSec(k[0]), open:k[1], high:k[2], low:k[3], close:k[4]}));
  const key=ch.sym+"|"+ch.tf, lastT=c[c.length-1][0];
  t.tf=ch.tf; t.bars=bars;
  if(t.key!==key){
    // ativo ou tempo gráfico novo: mantém o mesmo zoom (quantidade de velas) que a pessoa escolheu
    t.candles.setData(bars); t.key=key; t.n=bars.length; t.lastT=lastT;
    const w=Math.max(15,Math.min(UI.view.n[i]||80, bars.length+8)); t.chart.timeScale().setVisibleLogicalRange({from:bars.length-w+8, to:bars.length+8});
    t.chart.priceScale("right").applyOptions({autoScale:true}); tvPresetMark(i);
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
  tvHint(i); tvCountdown(i, ch); tvOhlc(i, bars[bars.length-1]);
}
// Contagem regressiva até o fechamento da vela, com a hora do robô (servidor ou aparelho)
const CD=[null,null];
function tvCountdown(i, ch){ const r=vm.robots[i]; CD[i]= r&&r.nextIn!=null&&r.rc.tf===ch.tf? {end:Date.now()+r.nextIn*1000, tf:ch.tf} : null; }
setInterval(()=>{ [0,1].forEach(i=>{ const e=$("cd"+i); if(!e) return; const c=CD[i]; if(!c||curPage!=="grafico"){ e.hidden=true; return; }
  const s=Math.max(0,Math.ceil((c.end-Date.now())/1000)); e.hidden=false; e.textContent=(s>=3600? Math.floor(s/3600)+":" : "")+String(Math.floor(s%3600/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }); }, 250);
function tvButton(i,z){
  const t=TV[i]; if(!t) return false; const ts=t.chart.timeScale(), r=ts.getVisibleLogicalRange(); if(!r) return true;
  const w=r.to-r.from, st=Math.max(1,Math.round(w*0.25)), live=r.to>=t.n-1;
  if(z==="in"||z==="out"){
    // zoom pelo lado direito: acompanhando a vela atual, ela continua na tela
    const nw=Math.max(15,Math.min(t.n+10, z==="in"? w/1.4 : w*1.4)), to=live? t.n+8 : r.to; ts.setVisibleLogicalRange({from:to-nw, to}); }
  else if(z==="left") ts.setVisibleLogicalRange({from:r.from-st, to:r.to-st});
  else if(z==="right") ts.setVisibleLogicalRange({from:r.from+st, to:r.to+st});
  else { const nw=Math.max(15,Math.min(w, t.n+8)); ts.setVisibleLogicalRange({from:t.n-nw+8, to:t.n+8}); t.chart.priceScale("right").applyOptions({autoScale:true}); }
  return true;
}
// Tela cheia: o painel do gráfico ocupa a tela toda (funciona também no iPhone); Esc ou o botão fecham
function tvFull(i, force){
  const p=$("cp"+i), on= force!=null? force : !p.classList.contains("maxi");
  document.querySelectorAll(".panel.maxi").forEach(x=>{ if(x!==p) x.classList.remove("maxi"); });
  p.classList.toggle("maxi", on); document.body.classList.toggle("has-maxi", on);
  const b=document.querySelector('#zb'+i+' [data-z="full"]'); if(b){ b.textContent= on? "✕ Fechar" : "⤢ Tela cheia"; b.classList.toggle("on", on); }
  if(on){ try{ screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{}); }catch(e){} }
  else { try{ screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock(); }catch(e){} }
  setTimeout(()=>{ if(!hasTV()) drawChart(); if(TV[i]&&TV[i].host) TV[i].host.focus({preventScroll:true}); }, 60);
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ const p=document.querySelector(".panel.maxi"); if(p) tvFull(+p.id.slice(2), false); } });
[0,1].forEach(i=>{
  const zb=$("zb"+i); if(!zb) return;
  zb.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return;
    if(b.dataset.n){ if(hasTV()) tvShow(i, b.dataset.n); else { V[i].n=b.dataset.n==="all"? 9999 : +b.dataset.n; V[i].off=0; clampView(V[i]); drawChart(); } return; }
    if(b.dataset.z==="scale"){ UI.view.scaleAll[i]=!UI.view.scaleAll[i]; saveView(); tvApplyScale(i); return; }
    if(b.dataset.z==="full") tvFull(i); });
  if(!hasTV()){ const sb=zb.querySelector('[data-z="scale"]'); if(sb) sb.hidden=true; const sl=sb&&sb.previousElementSibling; if(sl) sl.hidden=true; }
});
