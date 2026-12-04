
/* ===== Tela de Gráfico: vários gráficos de forex com TradingView Lightweight Charts (Apache 2.0, https://www.tradingview.com/) =====
   Cada gráfico tem par e tempo gráfico próprios, pode ser adicionado e removido, e mostra os sinais dos robôs do mesmo par/tempo.
   Se a biblioteca não carregar (sem internet na primeira abertura), os gráficos usam o desenho próprio em canvas. */
const hasTV = () => typeof window !== "undefined" && !!window.LightweightCharts;
const tvSec = ms => Math.floor(ms / 1000);
const GX_MAX = 4, GX_TFS = ["1m","5m","15m","30m","1h"];
// Cores do painel escuro (iguais nos temas claro e escuro, como num terminal de trading)
const GXC = { bg:"#0c1016", grid:"#18202a", text:"#8a94a3", line:"#1f2833", up:"#22c98a", down:"#f0454f", acc:"#20d38b", bb2:"#E5C24A", bb3:"#4C7BF0", k:"#2ec4b6", d:"#f0454f", rsi:"#4C8BF5" };
const PANE_W = 84; // largura fixa da escala de preço, para alinhar o gráfico com os painéis de baixo

/* ----- Lista de gráficos (guardada neste aparelho) ----- */
UI.view = UI.view && !Array.isArray(UI.view.n) ? UI.view : { n:{}, scaleAll:{} };
UI.view.n = UI.view.n || {}; UI.view.scaleAll = UI.view.scaleAll || {};
let GX = Array.isArray(UI.charts) ? UI.charts.filter(c=>c&&c.sym&&c.tf).slice(0,GX_MAX) : [];
let gxSeq = GX.reduce((m,c)=>Math.max(m,+c.id||0),0);
GX.forEach(c=>{ if(c.id==null) c.id=++gxSeq; });
const saveView = (()=>{ let tm=null; return ()=>{ clearTimeout(tm); tm=setTimeout(()=>{ UI.charts=GX; ls.set("radar-ui",UI); },300); }; })();
const gxSave = () => { UI.charts=GX; ls.set("radar-ui",UI); };
const fxList = () => (vm&&vm.forex&&vm.forex.length)? vm.forex : (C.ASSETS&&C.ASSETS.forex? C.ASSETS.forex.list : ["EUR/USD","GBP/USD","USD/JPY"]);
// Converte o nome do par entre o formato da IQ Option (EURUSD) e o padrão (EUR/USD)
function fxFit(sym){
  const L=fxList(); if(L.includes(sym)) return sym;
  const plain=String(sym||"").replace("/","").replace(/-OTC$/,"");
  return L.find(x=>x.replace("/","").replace(/-OTC$/,"")===plain) || L[0];
}
function gxDefaults(){
  if(GX.length || !vm) return;
  // um gráfico por robô, com pares diferentes quando possível
  vm.robots.slice(0,2).forEach(r=>{ const used=new Set(GX.map(g=>g.sym)), fx=r.rc.pairs.filter(p=>fxList().includes(p));
    const s=fx.find(p=>!used.has(p)) || fxList().find(p=>!used.has(p)) || fxList()[0]; GX.push({id:++gxSeq, sym:s, tf:GX_TFS.includes(r.rc.tf)? r.rc.tf : "1m"}); });
  if(!GX.length) GX.push({id:++gxSeq, sym:fxList()[0], tf:"1m"});
  gxSave();
}
function gxSel(){ if(curPage!=="grafico") return []; gxDefaults(); return GX.map(c=>({sym:c.sym, tf:c.tf})); }
// Abre um par num gráfico (usado pelos robôs e pela tabela Mercado); devolve o id do gráfico
function gxFocus(i, sym, tf){
  gxDefaults(); if(!GX.length) return null;
  const s=sym&&fxList().includes(fxFit(sym))? fxFit(sym) : null;
  const same=GX.find(c=>c.sym===s && (!tf||c.tf===tf)); if(same) return same.id;
  if(!s) return GX[Math.min(i,GX.length-1)].id;
  const g=GX[Math.min(i,GX.length-1)]; g.sym=s; if(tf&&GX_TFS.includes(tf)) g.tf=tf; gxSave(); return g.id;
}

/* ----- Bandeiras e nomes ----- */
const FLAG={USD:"🇺🇸",EUR:"🇪🇺",GBP:"🇬🇧",JPY:"🇯🇵",AUD:"🇦🇺",CAD:"🇨🇦",CHF:"🇨🇭",NZD:"🇳🇿",SGD:"🇸🇬",HKD:"🇭🇰",NOK:"🇳🇴",SEK:"🇸🇪",DKK:"🇩🇰",PLN:"🇵🇱",TRY:"🇹🇷",ZAR:"🇿🇦",MXN:"🇲🇽",BRL:"🇧🇷",INR:"🇮🇳",CNH:"🇨🇳",RUB:"🇷🇺",THB:"🇹🇭",HUF:"🇭🇺",CZK:"🇨🇿",ILS:"🇮🇱"};
const ccy = s => { const b=String(s).replace("/","").replace(/-OTC$/,""); return [b.slice(0,3), b.slice(3,6)]; };
function flagsEl(sym){ const f=el("span","gx-flags"); ccy(sym).forEach(c=>{ const x=el("span","gx-flag",FLAG[c]||c); x.title=c; f.append(x); }); return f; }
const payTxt = p => p!=null&&isFinite(p)? Math.round(p)+"%" : "—";

/* ----- Montagem dos cartões de gráfico ----- */
function gxCard(g){
  const id=g.id, card=el("article","gx-card gx-chart"); card.id="cp"+id; card.dataset.id=id;
  const head=el("header","gx-head");
  const pair=el("button","gx-pair"); pair.type="button"; pair.id="pp"+id; pair.setAttribute("aria-haspopup","listbox"); pair.title="Escolher o par de moedas";
  const tfs=el("div","gx-tf"); tfs.setAttribute("role","group"); tfs.setAttribute("aria-label","Tempo gráfico");
  GX_TFS.forEach(tf=>{ const b=el("button",null,C.MT[tf]); b.type="button"; b.dataset.tf=tf; b.addEventListener("click",()=>{ g.tf=tf; gxSave(); gxRender(); refresh(); }); tfs.append(b); });
  const tools=el("div","gx-tools");
  const rf=el("button","gx-ic","⟳"); rf.type="button"; rf.title="Voltar para a vela atual e ajustar a escala"; rf.addEventListener("click",()=>{ tvButton(id,"now"); refresh(); });
  const fu=el("button","gx-ic","⤢"); fu.type="button"; fu.title="Tela cheia (Esc para sair)"; fu.dataset.z="full"; fu.addEventListener("click",()=>tvFull(id));
  const rm=el("button","gx-ic gx-rm","✕"); rm.type="button"; rm.title="Remover este gráfico"; rm.addEventListener("click",()=>gxRemove(id));
  tools.append(rf,fu,rm); head.append(pair,tfs,tools);
  const sub=el("div","gx-sub");
  const st=el("span","gx-status"); st.id="gs"+id; st.textContent="Carregando…";
  const zb=el("div","zbar"); zb.id="zb"+id; zb.setAttribute("role","group"); zb.setAttribute("aria-label","Zoom");
  [["out","−","Afastar"],["in","+","Aproximar"],["left","◀","Voltar no tempo"],["right","▶","Avançar no tempo"]].forEach(([z,t,ti])=>{ const b=el("button",null,t); b.type="button"; b.title=ti; b.addEventListener("click",()=>{ if(!(hasTV()&&tvButton(id,z))) cvZoom(id,z); }); zb.append(b); });
  zb.append(el("span","zl","Velas"));
  ["30","60","120","all"].forEach(n=>{ const b=el("button",null,n==="all"?"Tudo":n); b.type="button"; b.dataset.n=n; b.addEventListener("click",()=>{ if(hasTV()) tvShow(id,n); else { V[id].n=n==="all"? 9999 : +n; V[id].off=0; clampView(V[id]); drawChart(); } }); zb.append(b); });
  if(hasTV()){ zb.append(el("span","zl","Escala")); const sc=el("button",null,"Velas"); sc.type="button"; sc.dataset.z="scale"; sc.title="Escala de preço: só as velas, ou velas e todas as linhas"; sc.addEventListener("click",()=>{ UI.view.scaleAll[id]=!UI.view.scaleAll[id]; saveView(); tvApplyScale(id); }); zb.append(sc); }
  sub.append(st,zb);
  const box=el("div","chart-box gx-box loading");
  const cv=el("canvas"); cv.id="cv"+id; cv.tabIndex=0; cv.setAttribute("role","img"); cv.setAttribute("aria-label","Gráfico: role a roda do mouse ou pince para dar zoom, arraste para voltar ou avançar no tempo");
  box.append(cv, el("div","gx-wm","RADAR DE SINAIS"));
  const pS=el("div","gx-pane"); pS.id="ps"+id; pS.hidden=true; const pR=el("div","gx-pane"); pR.id="pr"+id; pR.hidden=true;
  const hint=el("div","hint gx-hint"); hint.id="ch"+id;
  card.append(head,sub,box,pS,pR,hint);
  pair.addEventListener("click",e=>{ e.stopPropagation(); gxMenu(g, pair); });
  return card;
}
function gxRemove(id){
  if(GX.length<=1) return toast("Deixe pelo menos um gráfico na tela");
  const t=TV[id]; if(t){ try{ t.subs.forEach(x=>x.chart.remove()); t.chart.remove(); }catch(e){} delete TV[id]; }
  const c=$("cp"+id); if(c) c.remove(); if(document.body.classList.contains("has-maxi")&&!document.querySelector(".panel.maxi,.gx-chart.maxi")) document.body.classList.remove("has-maxi");
  GX=GX.filter(g=>g.id!==id); delete UI.view.n[id]; delete UI.view.scaleAll[id]; gxSave(); gxRender(); refresh();
}
$("gxAdd").addEventListener("click",()=>{
  gxDefaults(); if(GX.length>=GX_MAX) return toast("Use no máximo "+GX_MAX+" gráficos ao mesmo tempo");
  const used=new Set(GX.map(g=>g.sym)), s=fxList().find(x=>!used.has(x))||fxList()[0], last=GX[GX.length-1];
  const g={id:++gxSeq, sym:s, tf:last? last.tf : "1m"}; GX.push(g); gxSave(); gxRender(); refresh();
  setTimeout(()=>{ const c=$("cp"+g.id); c&&c.scrollIntoView({behavior:"smooth",block:"start"}); },80);
});

/* ----- Seletor de par (só forex) ----- */
let gxMenuEl=null;
function gxMenuClose(){ if(gxMenuEl){ gxMenuEl.remove(); gxMenuEl=null; } }
document.addEventListener("click",e=>{ if(gxMenuEl && !gxMenuEl.contains(e.target)) gxMenuClose(); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape") gxMenuClose(); });
function gxMenu(g, anchor){
  if(gxMenuEl){ const same=gxMenuEl.dataset.id==String(g.id); gxMenuClose(); if(same) return; }
  const m=el("div","gx-menu"); m.dataset.id=g.id; m.setAttribute("role","dialog"); m.setAttribute("aria-label","Escolher o par de moedas");
  const q=el("input","gx-q"); q.type="search"; q.placeholder="Buscar par (ex.: EUR, JPY)"; q.setAttribute("aria-label","Buscar par");
  const ul=el("ul","gx-list"); ul.setAttribute("role","listbox");
  const pays={}; (vm.watch||[]).forEach(w=>{ const p=w.pays.find(x=>x!=null); if(p!=null) pays[w.sym]=p; });
  const iq=vm.iqCat? Object.fromEntries(vm.iqCat.map(a=>[a[0],a])) : null;
  const draw=()=>{ ul.textContent=""; const f=q.value.trim().toUpperCase().replace("/","");
    fxList().filter(s=>!f||s.replace("/","").includes(f)).forEach(s=>{
      const a=iq&&iq[s], closed=a&&!a[2], pay=a? (a[3]||a[4]) : (pays[s]!=null? pays[s] : (C.DEFAULT_PAY&&C.DEFAULT_PAY[s]));
      const li=el("li"); li.setAttribute("role","option"); li.tabIndex=0; if(s===g.sym){ li.className="on"; li.setAttribute("aria-selected","true"); }
      li.append(flagsEl(s), el("b",null,s), el("span","gx-pay"+(closed?" closed":""), closed? "fechado" : payTxt(pay)));
      const pick=()=>{ g.sym=s; gxSave(); gxMenuClose(); gxRender(); refresh(); };
      li.addEventListener("click",pick); li.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); pick(); } });
      ul.append(li); });
    if(!ul.children.length) ul.append(el("li","empty","Nenhum par encontrado")); };
  q.addEventListener("input",draw); draw();
  m.append(el("div","gx-cap","Pares de forex"), q, ul);
  anchor.closest(".gx-chart").append(m); gxMenuEl=m; setTimeout(()=>q.focus(),30);
}

/* ----- Atualização da tela ----- */
function gxRender(){
  gxDefaults();
  // ajusta os pares ao formato da fonte atual (IQ Option usa EURUSD, as outras EUR/USD)
  let changed=false; GX.forEach(g=>{ const f=fxFit(g.sym); if(f&&f!==g.sym){ g.sym=f; changed=true; } }); if(changed) gxSave();
  const box=$("gxCharts");
  [...box.children].forEach(c=>{ if(!GX.some(g=>"cp"+g.id===c.id)) c.remove(); });
  GX.forEach((g,idx)=>{
    let card=$("cp"+g.id); if(!card){ card=gxCard(g); if(!V[g.id]) V[g.id]={n:80,off:0,lastT:0,cw:8,total:0}; }
    if(box.children[idx]!==card) box.insertBefore(card, box.children[idx]||null);
    if(!hasTV() && !card.dataset.bound){ card.dataset.bound="1"; bindChart(g.id); }
    const ch=vm.charts&&vm.charts[idx]&&vm.charts[idx].sym===g.sym&&vm.charts[idx].tf===g.tf? vm.charts[idx] : null;
    const pair=$("pp"+g.id); pair.textContent="";
    const tx=el("span","gx-pt"); tx.append(el("b",null,g.sym+(ch&&ch.pay!=null?" · "+payTxt(ch.pay):"")), el("small",null,"Forex · "+(ch&&ch.pay!=null? payTxt(ch.pay)+" · " : "")+C.MT[g.tf]));
    pair.append(flagsEl(g.sym), tx, el("span","gx-chev","▾"));
    card.querySelectorAll(".gx-tf [data-tf]").forEach(b=>b.classList.toggle("on", b.dataset.tf===g.tf));
    gxStatus(g.id, ch);
  });
  $("gxAdd").disabled = GX.length>=GX_MAX;
  card_rm_state();
  gxSide();
}
function card_rm_state(){ document.querySelectorAll(".gx-rm").forEach(b=>{ b.disabled=GX.length<=1; }); }
function gxStatus(id, ch){
  const e=$("gs"+id); if(!e) return; let txt="Carregando…", cls="";
  if(ch){ const S=(ch.status||[]);
    const op=S.find(x=>x.state==="op"&&x.here), pd=S.find(x=>x.state==="pend"&&x.here), run=S.find(x=>x.running);
    if(ch.err) { txt=ch.err; cls="err"; }
    else if(op){ txt=(op.dir==="buy"?"▲ COMPRA":"▼ VENDA")+" em curso · Robô "+(op.robot+1); cls=op.dir; }
    else if(pd){ txt="Aguardando confirmação · Robô "+(pd.robot+1); cls="wait"; }
    else if(run) txt="Aguardando sinal… · Robô "+(run.robot+1);
    else if(S.length) txt="Robô "+(S[0].robot+1)+" parado";
    else txt="Só visualização: nenhum robô neste par e tempo"; }
  e.textContent=txt; e.className="gx-status "+cls;
}
function gxSide(){
  const s=vm.stats, tot=s.win+s.loss, rate=tot? Math.round(s.win/tot*100) : null;
  $("gxRate").textContent= rate==null? "—" : rate+"%"; $("gxWin").textContent=s.win; $("gxLoss").textContent=s.loss; $("gxOps").textContent=s.total+s.open;
  const C2=2*Math.PI*33, v=$("gxRingV"); v.style.strokeDasharray=C2; v.style.strokeDashoffset=C2*(1-(rate||0)/100);
  const bots=$("gxBots"); bots.textContent="";
  vm.robots.forEach((r,i)=>{ const row=el("div","gx-bot"), nm=el("div","gx-bot-n");
    const stTxt={op:"em operação", pend:"aguardando confirmação", result:"resultado na tela", skip:"entrada descartada", scan:"analisando", stopped:"parado"}[r.state]||r.state;
    nm.append(el("span","rb r"+(i+1),String(i+1)), el("b",null,r.rc.name), el("small",null,(C.STRAT_NAME[r.rc.strategy]||"")+" · "+C.MT[r.rc.tf]+" · "+stTxt));
    const b=el("button","gx-run"+(r.running?" on":""), r.running? "Parar" : "Iniciar"); b.type="button";
    b.addEventListener("click",()=>{ unlockAudio(); if(!r.running) maybeAutoFloat(); r.running? Src.stop(i) : Src.start(i); });
    row.append(nm,b); bots.append(row); });
  const ul=$("gxOpsList"); ul.textContent=""; const H=(vm.hist||[]).slice(0,8);
  if(!H.length){ ul.append(el("li","empty","As operações indicadas pelos robôs aparecem aqui.")); return; }
  H.forEach(h=>{ const li=el("li"), ic=el("span","gx-oi "+h.dir, h.dir==="buy"?"▲":"▼"), mid=el("div");
    mid.append(el("b",null,h.sym+" · "+(h.dir==="buy"?"COMPRA":"VENDA")), el("small",null,hhmm(h.at||h.t,h.tf)+" · "+(C.MT[h.tf]||h.tf)+" · Robô "+(h.robot+1)));
    const res= h.result==="win"? el("span","gx-res up","WIN"+(h.gale?" G"+h.gale:"")) : h.result==="loss"? el("span","gx-res dn","LOSS") : h.result==="draw"? el("span","gx-res","EMPATE") : el("span","gx-res run",h.gale?"Gale "+h.gale:"Em curso");
    li.append(ic,mid,res); ul.append(li); });
}
function cvZoom(id,z){ const st=Math.max(1,Math.round(V[id].n*0.25)); if(z==="in") zoom(id,1/1.25); else if(z==="out") zoom(id,1.25); else if(z==="left") pan(id,st); else if(z==="right") pan(id,-st); else resetView(id); }

/* ----- Indicadores calculados no aparelho ----- */
function smaA(a,n){ const o=Array(a.length).fill(null); let s=0, c=0; for(let i=0;i<a.length;i++){ const v=a[i]; if(v==null){ s=0; c=0; continue; } s+=v; c++; if(c>n){ s-=a[i-n]; c=n; } if(c===n) o[i]=s/n; } return o; }
function bbands(cl,n,k){ const m=smaA(cl,n), up=[], lo=[]; for(let i=0;i<cl.length;i++){ if(m[i]==null){ up.push(null); lo.push(null); continue; } let v=0; for(let j=i-n+1;j<=i;j++) v+=(cl[j]-m[i])**2; const sd=Math.sqrt(v/n); up.push(m[i]+k*sd); lo.push(m[i]-k*sd); } return {m,up,lo}; }
function stoch(c,n,sk,sd){ const raw=c.map((k,i)=>{ if(i<n-1) return null; let hh=-Infinity, ll=Infinity; for(let j=i-n+1;j<=i;j++){ hh=Math.max(hh,c[j][2]); ll=Math.min(ll,c[j][3]); } return hh>ll? (k[4]-ll)/(hh-ll)*100 : 50; }); const K=smaA(raw,sk); return {K, D:smaA(K,sd)}; }
function rsi(cl,n){ const o=Array(cl.length).fill(null); let g=0,l=0; for(let i=1;i<cl.length;i++){ const d=cl[i]-cl[i-1], up=Math.max(d,0), dn=Math.max(-d,0); if(i<=n){ g+=up; l+=dn; if(i===n){ g/=n; l/=n; o[i]=l? 100-100/(1+g/l) : 100; } } else { g=(g*(n-1)+up)/n; l=(l*(n-1)+dn)/n; o[i]=l? 100-100/(1+g/l) : 100; } } return o; }

/* ----- Gráfico TradingView ----- */
const TV = {};
const tvBase = () => ({ autoSize:true,
  layout:{ background:{type:"solid", color:GXC.bg}, textColor:GXC.text, fontFamily:cssVar("--f-num")||"ui-monospace,monospace", fontSize:11 },
  grid:{ vertLines:{color:GXC.grid}, horzLines:{color:GXC.grid} },
  crosshair:{ mode:window.LightweightCharts.CrosshairMode.Normal },
  rightPriceScale:{ borderColor:GXC.line, minimumWidth:PANE_W },
  localization:{ locale:"pt-BR" } });
const NO_SCALE = ["e200","up","lo","mid","res","sup","bb3u","bb3l"];
function tvApplyScale(id){
  const t=TV[id]; if(!t) return; const all=!!UI.view.scaleAll[id];
  NO_SCALE.forEach(k=>t.lines[k].applyOptions({ autoscaleInfoProvider: all? (orig=>orig()) : (()=>null) }));
  t.chart.priceScale("right").applyOptions({ autoScale:true });
  const b=document.querySelector('#zb'+id+' [data-z="scale"]'); if(b){ b.textContent= all? "Tudo" : "Velas"; b.classList.toggle("on", all); }
}
function tvMake(id){
  const box=$("cv"+id).parentElement, host=el("div","tv-host"); host.id="tv"+id; host.tabIndex=0; host.setAttribute("aria-label","Gráfico: role a roda do mouse ou pince para dar zoom, arraste para voltar ou avançar no tempo");
  const cd=el("div","tv-cd"); cd.id="cd"+id; cd.hidden=true; const oh=el("div","tv-ohlc"); oh.id="oh"+id;
  box.append(host, oh, cd); $("cv"+id).hidden=true;
  const LC=window.LightweightCharts, tfOf=()=>TV[id]&&TV[id].tf;
  const chart=LC.createChart(host, Object.assign(tvBase(), {
    localization:{ locale:"pt-BR", priceFormatter:p=>fmt(p), timeFormatter:t=>{ const d=new Date(t*1000); return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+hhmm(t*1000, tfOf()); } },
    handleScale:{ axisPressedMouseMove:{time:true, price:true}, axisDoubleClickReset:{time:true, price:true}, mouseWheel:true, pinch:true },
    handleScroll:{ mouseWheel:true, pressedMouseMove:true, horzTouchDrag:true, vertTouchDrag:false },
    kineticScroll:{ touch:true, mouse:false },
    rightPriceScale:{ borderColor:GXC.line, minimumWidth:PANE_W, scaleMargins:{top:0.12, bottom:0.08}, entireTextOnly:true },
    timeScale:{ borderColor:GXC.line, timeVisible:true, secondsVisible:false, rightOffset:8, barSpacing:9, minBarSpacing:1.5, fixLeftEdge:true, lockVisibleTimeRangeOnResize:true, tickMarkFormatter:t=>hhmm(t*1000, tfOf()) } }));
  const candles=chart.addCandlestickSeries({ upColor:GXC.up, downColor:GXC.down, wickUpColor:GXC.up, wickDownColor:GXC.down, borderVisible:false, priceFormat:{type:"custom", formatter:p=>fmt(p), minMove:1e-6}, priceLineColor:GXC.acc, priceLineStyle:2 });
  const L=(color,width,style)=>chart.addLineSeries({ color, lineWidth:width, lineStyle:style||0, priceLineVisible:false, lastValueVisible:false, crosshairMarkerVisible:false });
  const lines={ bb3u:L(GXC.bb3,1), bb3l:L(GXC.bb3,1), bb2u:L(GXC.bb2,1), bb2l:L(GXC.bb2,1),
    e200:L("#6b7686",1), e20:L("#f5a623",2), up:L("#FF8A80",1), lo:L("#B9F6CA",1), mid:L("#787B86",1,2), res:L("#FF3B30",2), sup:L("#00E676",2), tb:L("#00B0FF",2) };
  const t={ chart, candles, lines, key:null, n:0, lastT:0, tf:null, priceLines:[], host, bars:[], subs:[], sync:false };
  TV[id]=t;
  chart.timeScale().subscribeVisibleLogicalRangeChange(r=>{ tvHint(id); tvSyncSubs(id,r); if(r&&t.n){ const w=Math.round(r.to-r.from); if(w>=10&&Math.abs(w-(UI.view.n[id]||0))>1){ UI.view.n[id]=w; saveView(); tvPresetMark(id); } } });
  chart.subscribeCrosshairMove(p=>{ const d=p&&p.time!=null? p.seriesData.get(candles) : null; tvOhlc(id, d||t.bars[t.bars.length-1]); });
  host.addEventListener("keydown",e=>{ const z={"+":"in","=":"in","-":"out","ArrowLeft":"left","ArrowRight":"right","Home":"now","f":"full","F":"full"}[e.key]; if(z){ e.preventDefault(); z==="full"? tvFull(id) : tvButton(id,z); } });
  host.addEventListener("dblclick",()=>tvButton(id,"now"));
  tvApplyScale(id); gxPanesOf(id);
  return t;
}
// Painéis de baixo (Estocástico e RSI): gráficos menores com a mesma escala de tempo do gráfico principal
function gxPanesOf(id){
  const t=TV[id]; if(!t) return;
  const want=[["st",$("ps"+id)],["rsi",$("pr"+id)]];
  want.forEach(([k,host])=>{ if(!host) return; const on=!!UI.ind[k]; let sb=t.subs.find(x=>x.k===k);
    host.hidden=!on;
    if(on && !sb){
      const LC=window.LightweightCharts, base=tvBase(); base.layout.attributionLogo=false; const c=LC.createChart(host, Object.assign(base, { handleScale:false, handleScroll:false,
        rightPriceScale:{ borderColor:GXC.line, minimumWidth:PANE_W, scaleMargins:{top:0.12,bottom:0.1} }, timeScale:{ visible:false, rightOffset:8 }, crosshair:{ mode:0, horzLine:{visible:false}, vertLine:{visible:true} } }));
      const mk=(color,style)=>c.addLineSeries({ color, lineWidth:1.5, lineStyle:style||0, priceLineVisible:false, lastValueVisible:true, crosshairMarkerVisible:false, autoscaleInfoProvider:()=>({priceRange:{minValue:0,maxValue:100}}) });
      sb={k, chart:c, host, a:mk(k==="st"?GXC.k:GXC.rsi), b:k==="st"? mk(GXC.d,2) : null, lab:el("div","gx-plab")};
      const lv = k==="st"? [80,20] : [55,35];
      lv.forEach(v=>sb.a.createPriceLine({price:v, color:"#3a4452", lineWidth:1, lineStyle:2, axisLabelVisible:true, title:""}));
      host.append(sb.lab); t.subs.push(sb);
      const r=t.chart.timeScale().getVisibleLogicalRange(); if(r) c.timeScale().setVisibleLogicalRange(r);
    }
    if(!on && sb){ sb.chart.remove(); sb.lab.remove(); t.subs=t.subs.filter(x=>x!==sb); }
  });
}
function gxPanes(){ Object.keys(TV).forEach(id=>gxPanesOf(+id)); }
function tvSyncSubs(id, r){ const t=TV[id]; if(!t||!r) return; t.subs.forEach(sb=>{ try{ sb.chart.timeScale().setVisibleLogicalRange(r); }catch(e){} }); }
function tvOhlc(id, b){
  const e=$("oh"+id); if(!e) return; e.textContent=""; if(!b) return;
  const ch=b.close-b.open, pc=b.open? ch/b.open*100 : 0, cls=ch>=0? "up" : "dn";
  const it=(k,v,c)=>{ const s=el("span"); s.append(document.createTextNode(k+" "), el("b",c||"",v)); e.append(s); };
  it("A",fmt(b.open)); it("Má",fmt(b.high)); it("Mí",fmt(b.low)); it("F",fmt(b.close),cls);
  e.append(el("span",cls,(ch>=0?"+":"")+pc.toFixed(3).replace(".",",")+"%"));
  if(UI.ind.bb) e.append(el("span","gx-ind","BB(20,2) BB(20,3)"));
}
function tvRetheme(){ /* o painel do gráfico usa cores fixas de terminal escuro */ }
function tvHint(id){
  const t=TV[id]; if(!t||!t.n) return; const r=t.chart.timeScale().getVisibleLogicalRange(); if(!r) return;
  const shown=Math.max(0,Math.round(Math.min(r.to,t.n-1)-Math.max(r.from,0)+1)), back=Math.max(0,Math.round(t.n-1-r.to));
  $("ch"+id).textContent = shown+" velas na tela"+(back>0? " · "+back+" velas atrás do momento atual (toque em ⟳ para voltar)" : " · acompanhando a vela atual");
}
function tvShow(id, n){ const t=TV[id]; if(!t||!t.n) return; const w=n==="all"? t.n+8 : Math.min(+n+8, t.n+8); t.chart.timeScale().setVisibleLogicalRange({from:t.n-w+8, to:t.n+8}); t.chart.priceScale("right").applyOptions({autoScale:true}); }
function tvPresetMark(id){ const n=UI.view.n[id], t=TV[id]; document.querySelectorAll('#zb'+id+' [data-n]').forEach(b=>{ const v=b.dataset.n==="all"? (t? t.n+8 : 0) : +b.dataset.n+8; b.classList.toggle("on", Math.abs(v-n)<=2); }); }
function tvDraw(ch,id){
  if(!$("cv"+id)) return;
  const t=TV[id]||tvMake(id), box=t.host.parentElement;
  if(!ch||!ch.candles.length){ box.classList.add("loading"); $("ch"+id).textContent=ch&&ch.err? ch.err : "Carregando dados…"; if(t.key!==null){ t.candles.setData([]); Object.values(t.lines).forEach(s=>s.setData([])); t.subs.forEach(sb=>{ sb.a.setData([]); sb.b&&sb.b.setData([]); }); } t.key=null; t.bars=[]; tvOhlc(id,null); CD[id]=null; return; }
  box.classList.remove("loading");
  const c=ch.candles, bars=c.map(k=>({time:tvSec(k[0]), open:k[1], high:k[2], low:k[3], close:k[4]}));
  const key=ch.sym+"|"+ch.tf, lastT=c[c.length-1][0];
  t.tf=ch.tf; t.bars=bars;
  if(t.key!==key){
    // par ou tempo gráfico novo: mantém o mesmo zoom (quantidade de velas) que a pessoa escolheu
    t.candles.setData(bars); t.key=key; t.n=bars.length; t.lastT=lastT;
    const w=Math.max(15,Math.min(UI.view.n[id]||80, bars.length+8)); t.chart.timeScale().setVisibleLogicalRange({from:bars.length-w+8, to:bars.length+8});
    t.chart.priceScale("right").applyOptions({autoScale:true}); tvPresetMark(id);
  } else if(lastT>=t.lastT){
    const from=Math.max(0, bars.findIndex(b=>b.time>=tvSec(t.lastT)));
    for(let j=from;j<bars.length;j++) t.candles.update(bars[j]);
    t.n=Math.max(t.n,bars.length); t.lastT=lastT;
  } else { t.candles.setData(bars); t.n=bars.length; t.lastT=lastT; }
  // linhas: com "espaços em branco" onde não há valor, para manter o alinhamento com as velas
  const ln=(arr,on)=>on&&arr? arr.map((v,j)=>v==null? {time:bars[j].time} : {time:bars[j].time, value:v}) : [];
  const cl=c.map(k=>k[4]);
  const bb=UI.ind.bb? [bbands(cl,20,2), bbands(cl,20,3)] : null;
  t.lines.bb2u.setData(ln(bb&&bb[0].up,!!bb)); t.lines.bb2l.setData(ln(bb&&bb[0].lo,!!bb)); t.lines.bb3u.setData(ln(bb&&bb[1].up,!!bb)); t.lines.bb3l.setData(ln(bb&&bb[1].lo,!!bb));
  const mm=!!UI.ind.mm, ov=UI.ind.ov&&ch.ov? ch.ov : null;
  t.lines.e20.setData(ln(ch.e20,mm)); t.lines.e200.setData(ln(ch.e200,mm));
  ["up","lo","mid","res","sup"].forEach(k=>t.lines[k].setData(ln(ov&&ov[k],!!ov)));
  t.lines.tb.setData(ov? ov.tb.map((v,j)=>v==null? {time:bars[j].time} : (j===0||ov.tb[j-1]==null? {time:bars[j].time, value:v} : {time:bars[j].time, value:v, color:v-ov.tb[j-1]>=0?"#00B0FF":"#FF5252"})) : []);
  // marcações: sinais do indicador MElhor e as entradas dos robôs (COMPRA/VENDA, com o resultado)
  const byT=new Map(), first=bars[0].time;
  if(ov) ov.sig.forEach((d,j)=>{ if(d) byT.set(bars[j].time+"o", {time:bars[j].time, position:d==="buy"?"belowBar":"aboveBar", shape:d==="buy"?"arrowUp":"arrowDown", color:d==="buy"?"#00C800":"#FF0000", size:0.6}); });
  (ch.marks||[]).forEach(m=>{ const tt=tvSec(m.t); if(tt<first) return; const col= m.result==="win"? GXC.up : m.result==="loss"? GXC.down : "#38bdf8";
    byT.set(tt+"r"+m.robot, {time:tt, position:m.dir==="buy"?"belowBar":"aboveBar", shape:m.dir==="buy"?"arrowUp":"arrowDown", color:col, size:1.2, text:(m.dir==="buy"?"COMPRA":"VENDA")+(m.result==="win"?" ✓":m.result==="loss"?" ✗":"")}); });
  t.candles.setMarkers([...byT.values()].sort((a,b)=>a.time-b.time));
  t.priceLines.forEach(p=>t.candles.removePriceLine(p)); t.priceLines=(ch.ops||[]).map(o=>t.candles.createPriceLine({price:o.entry, color:o.dir==="buy"?GXC.up:GXC.down, lineWidth:1, lineStyle:2, axisLabelVisible:true, title:(o.dir==="buy"?"▲ COMPRA":"▼ VENDA")+" · R"+(o.robot+1)}));
  // painéis de baixo
  t.subs.forEach(sb=>{
    if(sb.k==="st"){ const S=stoch(c,5,3,3); sb.a.setData(ln(S.K,true)); sb.b.setData(ln(S.D,true)); const k=S.K[S.K.length-1], d=S.D[S.D.length-1]; sb.lab.textContent="Estocástico(5,3,3) "+(k!=null?k.toFixed(2):"—")+"  "+(d!=null?d.toFixed(2):"—"); }
    else { const R=rsi(cl,14); sb.a.setData(ln(R,true)); const v=R[R.length-1]; sb.lab.textContent="RSI(14) "+(v!=null?v.toFixed(2):"—"); }
    const r=t.chart.timeScale().getVisibleLogicalRange(); if(r) sb.chart.timeScale().setVisibleLogicalRange(r); });
  tvHint(id); tvOhlc(id, bars[bars.length-1]);
  CD[id]= ch.nextIn!=null? {end:Date.now()+ch.nextIn*1000} : null;
}
// Contagem regressiva até o fechamento da vela, com a hora do robô (servidor ou aparelho)
const CD={};
setInterval(()=>{ GX.forEach(g=>{ const e=$("cd"+g.id); if(!e) return; const c=CD[g.id]; if(!c||curPage!=="grafico"){ e.hidden=true; return; }
  const s=Math.max(0,Math.ceil((c.end-Date.now())/1000)); e.hidden=false; e.classList.toggle("soon", s<=10); e.textContent=(s>=3600? Math.floor(s/3600)+":"+String(Math.floor(s%3600/60)).padStart(2,"0") : Math.floor(s%3600/60))+":"+String(s%60).padStart(2,"0"); }); }, 250);
function tvButton(id,z){
  const t=TV[id]; if(!t) return false; const ts=t.chart.timeScale(), r=ts.getVisibleLogicalRange(); if(!r) return true;
  const w=r.to-r.from, st=Math.max(1,Math.round(w*0.25)), live=r.to>=t.n-1;
  if(z==="in"||z==="out"){ const nw=Math.max(15,Math.min(t.n+10, z==="in"? w/1.4 : w*1.4)), to=live? t.n+8 : r.to; ts.setVisibleLogicalRange({from:to-nw, to}); }
  else if(z==="left") ts.setVisibleLogicalRange({from:r.from-st, to:r.to-st});
  else if(z==="right") ts.setVisibleLogicalRange({from:r.from+st, to:r.to+st});
  else { const nw=Math.max(15,Math.min(w, t.n+8)); ts.setVisibleLogicalRange({from:t.n-nw+8, to:t.n+8}); t.chart.priceScale("right").applyOptions({autoScale:true}); }
  return true;
}
// Tela cheia: o cartão do gráfico ocupa a tela toda (funciona também no iPhone); Esc ou o botão fecham
function tvFull(id, force){
  const p=$("cp"+id); if(!p) return; const on= force!=null? force : !p.classList.contains("maxi");
  document.querySelectorAll(".gx-chart.maxi").forEach(x=>{ if(x!==p){ x.classList.remove("maxi"); } });
  p.classList.toggle("maxi", on); document.body.classList.toggle("has-maxi", on);
  const b=p.querySelector('[data-z="full"]'); if(b){ b.textContent= on? "✕" : "⤢"; b.title= on? "Sair da tela cheia" : "Tela cheia (Esc para sair)"; }
  if(on){ try{ screen.orientation&&screen.orientation.lock&&screen.orientation.lock("landscape").catch(()=>{}); }catch(e){} }
  else { try{ screen.orientation&&screen.orientation.unlock&&screen.orientation.unlock(); }catch(e){} }
  setTimeout(()=>{ if(!hasTV()) drawChart(); if(TV[id]&&TV[id].host) TV[id].host.focus({preventScroll:true}); }, 60);
}
document.addEventListener("keydown",e=>{ if(e.key==="Escape" && !gxMenuEl){ const p=document.querySelector(".gx-chart.maxi"); if(p) tvFull(+p.dataset.id, false); } });
