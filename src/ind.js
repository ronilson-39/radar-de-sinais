
/* ===== Indicadores configuráveis de cada gráfico: adicionar, remover, ocultar e configurar (parâmetros e cores) ===== */
const P_ = (k,l,def,min,max,step) => ({k,l,def,min,max,step:step||1});
const IND_CAT = {
  sma:{ name:"Média móvel simples (SMA)", place:"main", params:[P_("n","Período",20,1,500)], colors:[["c","Linha","#f5a623"]], label:p=>"SMA("+p.n+")" },
  ema:{ name:"Média móvel exponencial (EMA)", place:"main", params:[P_("n","Período",50,1,500)], colors:[["c","Linha","#4C8BF5"]], label:p=>"EMA("+p.n+")" },
  bb: { name:"Bandas de Bollinger", place:"main", params:[P_("n","Período",20,2,300),P_("m","Desvios",2,0.1,10,0.1)], colors:[["c","Bandas","#E5C24A"],["mc","Média","#8a7a3c"]], flags:[["mid","Mostrar a média",false]], label:p=>"BB("+p.n+","+p.m+")" },
  don:{ name:"Canal Donchian", place:"main", params:[P_("n","Período",20,2,300)], colors:[["c","Canal","#26c6da"]], label:p=>"Donchian("+p.n+")" },
  ov: { name:"Indicador MElhor (S/R + canal)", place:"main", params:[P_("sr","Período S/R",45,5,300),P_("trend","Período tendência",34,2,300),P_("mult","Desvio do canal",1.5,0.1,10,0.1)], colors:[["res","Resistência","#FF3B30"],["sup","Suporte","#00E676"],["tb","Guia de tendência","#00B0FF"],["ch","Canal","#FF8A80"]], flags:[["sig","Setas de toque no S/R",true]], label:p=>"MElhor("+p.sr+","+p.trend+","+p.mult+")" },
  st: { name:"Estocástico", place:"pane", params:[P_("k","%K",5,1,100),P_("sk","Suavização %K",3,1,50),P_("d","%D",3,1,50),P_("hi","Nível alto",80,1,99),P_("lo","Nível baixo",20,1,99)], colors:[["c","%K","#2ec4b6"],["c2","%D","#f0454f"]], label:p=>"Estocástico("+p.k+","+p.sk+","+p.d+")" },
  rsi:{ name:"RSI (índice de força relativa)", place:"pane", params:[P_("n","Período",14,2,100),P_("hi","Nível alto",55,1,99),P_("lo","Nível baixo",35,1,99)], colors:[["c","Linha","#4C8BF5"]], label:p=>"RSI("+p.n+")" },
  macd:{ name:"MACD", place:"pane", params:[P_("f","Rápida",12,1,200),P_("s","Lenta",26,2,300),P_("g","Sinal",9,1,100)], colors:[["c","MACD","#4C8BF5"],["c2","Sinal","#f5a623"],["hu","Histograma alta","#22c98a"],["hd","Histograma baixa","#f0454f"]], label:p=>"MACD("+p.f+","+p.s+","+p.g+")" },
  cci:{ name:"CCI", place:"pane", params:[P_("n","Período",20,2,200),P_("hi","Nível alto",100,1,500),P_("lo","Nível baixo",-100,-500,-1)], colors:[["c","Linha","#c084fc"]], label:p=>"CCI("+p.n+")" },
  wr: { name:"Williams %R", place:"pane", params:[P_("n","Período",14,2,200),P_("hi","Nível alto",-20,-99,-1),P_("lo","Nível baixo",-80,-99,-1)], colors:[["c","Linha","#f472b6"]], label:p=>"Williams %R("+p.n+")" },
  atr:{ name:"ATR (volatilidade)", place:"pane", params:[P_("n","Período",14,1,200)], colors:[["c","Linha","#fbbf24"]], label:p=>"ATR("+p.n+")" },
};
const IND_MAX = 10, PANE_MAX = 4;
let indSeq = Date.now()%100000;
function indNew(type, over){
  const C0=IND_CAT[type], it={id:"i"+(++indSeq), type, on:true, p:{}, c:{}, f:{}};
  C0.params.forEach(x=>it.p[x.k]=x.def); C0.colors.forEach(([k,,d])=>it.c[k]=d); (C0.flags||[]).forEach(([k,,d])=>it.f[k]=d);
  if(over){ Object.assign(it.p, over.p||{}); Object.assign(it.c, over.c||{}); }
  return it;
}
const indDefaults = () => [indNew("bb",{p:{n:20,m:2},c:{c:"#E5C24A"}}), indNew("bb",{p:{n:20,m:3},c:{c:"#4C7BF0"}}), indNew("st"), indNew("rsi")];
// garante a lista de indicadores de cada gráfico (e corrige dados antigos ou inválidos)
function indOf(g){
  if(!Array.isArray(g.ind)) g.ind=indDefaults();
  g.ind=g.ind.filter(it=>it&&IND_CAT[it.type]).slice(0,IND_MAX);
  g.ind.forEach(it=>{ const C0=IND_CAT[it.type]; it.p=it.p||{}; it.c=it.c||{}; it.f=it.f||{};
    C0.params.forEach(x=>{ let v=+it.p[x.k]; if(!isFinite(v)) v=x.def; it.p[x.k]=Math.min(x.max,Math.max(x.min,v)); });
    C0.colors.forEach(([k,,d])=>{ if(!/^#[0-9a-f]{6}$/i.test(it.c[k]||"")) it.c[k]=d; });
    (C0.flags||[]).forEach(([k,,d])=>{ if(typeof it.f[k]!=="boolean") it.f[k]=d; }); });
  return g.ind;
}
const indLabel = it => IND_CAT[it.type].label(it.p);

/* ----- Cálculos ----- */
function emaA(a,n){ const o=Array(a.length).fill(null), k=2/(n+1); let e=null, s=0, c=0; for(let i=0;i<a.length;i++){ const v=a[i]; if(v==null) continue; if(e==null){ s+=v; c++; if(c===n){ e=s/n; o[i]=e; } } else { e=v*k+e*(1-k); o[i]=e; } } return o; }
function donch(c,n){ const up=[], lo=[], md=[]; for(let i=0;i<c.length;i++){ if(i<n-1){ up.push(null); lo.push(null); md.push(null); continue; } let h=-Infinity,l=Infinity; for(let j=i-n+1;j<=i;j++){ h=Math.max(h,c[j][2]); l=Math.min(l,c[j][3]); } up.push(h); lo.push(l); md.push((h+l)/2); } return {up,lo,md}; }
function macdA(cl,f,s,g){ const a=emaA(cl,f), b=emaA(cl,s), m=cl.map((_,i)=>a[i]!=null&&b[i]!=null? a[i]-b[i] : null), sg=emaA(m,g); return {m, sg, h:m.map((v,i)=>v!=null&&sg[i]!=null? v-sg[i] : null)}; }
function cciA(c,n){ const tp=c.map(k=>(k[2]+k[3]+k[4])/3), ma=smaA(tp,n); return tp.map((v,i)=>{ if(ma[i]==null) return null; let md=0; for(let j=i-n+1;j<=i;j++) md+=Math.abs(tp[j]-ma[i]); md/=n; return md? (v-ma[i])/(0.015*md) : 0; }); }
function wrA(c,n){ return c.map((k,i)=>{ if(i<n-1) return null; let h=-Infinity,l=Infinity; for(let j=i-n+1;j<=i;j++){ h=Math.max(h,c[j][2]); l=Math.min(l,c[j][3]); } return h>l? (h-k[4])/(h-l)*-100 : -50; }); }
function atrA(c,n){ const tr=c.map((k,i)=>i? Math.max(k[2]-k[3], Math.abs(k[2]-c[i-1][4]), Math.abs(k[3]-c[i-1][4])) : k[2]-k[3]); const o=Array(c.length).fill(null); let a=null; for(let i=0;i<c.length;i++){ if(i<n-1) continue; if(a==null){ let s=0; for(let j=i-n+1;j<=i;j++) s+=tr[j]; a=s/n; } else a=(a*(n-1)+tr[i])/n; o[i]=a; } return o; }

/* ----- Desenho no gráfico ----- */
const indSig = it => JSON.stringify([it.type,it.on,it.p,it.c,it.f]);
function indLine(chart, color, width, style, pane){ return chart.addLineSeries({ color, lineWidth:width||1, lineStyle:style||0, priceLineVisible:false, lastValueVisible:!!pane, crosshairMarkerVisible:false }); }
// cria (ou recria, se a configuração mudou) as séries de cada indicador e preenche com os dados
function indRender(id, g, c, bars){
  const t=TV[id]; if(!t) return []; t.ind=t.ind||new Map();
  const list=indOf(g), keep=new Set(list.map(it=>it.id)), marks=[];
  // remove indicadores apagados ou alterados
  for(const [k,v] of t.ind){ const it=list.find(x=>x.id===k); if(!keep.has(k) || !it || v.sig!==indSig(it)){ indDrop(t,v); t.ind.delete(k); } }
  const cl=c.map(k=>k[4]), ws=(arr)=>arr.map((v,j)=>v==null? {time:bars[j].time} : {time:bars[j].time, value:v});
  const all=!!UI.view.scaleAll[id];
  let paneN=0;
  list.forEach(it=>{
    if(!it.on) return; const C0=IND_CAT[it.type]; let v=t.ind.get(it.id);
    if(C0.place==="pane" && !v && paneN>=PANE_MAX) return;
    if(!v){ v=indMake(t, id, it); t.ind.set(it.id, v); }
    if(C0.place==="pane") paneN++;
    const p=it.p;
    if(it.type==="sma") v.s[0].setData(ws(smaA(cl,p.n)));
    else if(it.type==="ema") v.s[0].setData(ws(emaA(cl,p.n)));
    else if(it.type==="bb"){ const B=bbands(cl,p.n,p.m); v.s[0].setData(ws(B.up)); v.s[1].setData(ws(B.lo)); if(v.s[2]) v.s[2].setData(ws(B.m)); }
    else if(it.type==="don"){ const D=donch(c,p.n); v.s[0].setData(ws(D.up)); v.s[1].setData(ws(D.lo)); v.s[2].setData(ws(D.md)); }
    else if(it.type==="ov"){ const O=C.ovCalc(c.map(k=>({t:k[0],o:k[1],h:k[2],l:k[3],c:k[4]})), {sr:p.sr, trend:p.trend, mult:p.mult});
      v.s[0].setData(ws(O.res)); v.s[1].setData(ws(O.sup)); v.s[2].setData(ws(O.mid)); v.s[4].setData(ws(O.up)); v.s[5].setData(ws(O.lo));
      v.s[3].setData(O.tb.map((x,j)=>x==null? {time:bars[j].time} : {time:bars[j].time, value:x, color: j&&O.tb[j-1]!=null&&x-O.tb[j-1]<0? "#FF5252" : it.c.tb}));
      if(it.f.sig) O.sig.forEach((d,j)=>{ if(d && j<bars.length-1) marks.push({time:bars[j].time, position:d==="buy"?"belowBar":"aboveBar", shape:d==="buy"?"arrowUp":"arrowDown", color:d==="buy"?"#00C800":"#FF0000", size:0.6}); }); }
    else if(it.type==="st"){ const S=stoch(c,p.k,p.sk,p.d); v.s[0].setData(ws(S.K)); v.s[1].setData(ws(S.D)); v.val=[S.K[S.K.length-1],S.D[S.D.length-1]]; }
    else if(it.type==="rsi"){ const R=rsi(cl,p.n); v.s[0].setData(ws(R)); v.val=[R[R.length-1]]; }
    else if(it.type==="macd"){ const M=macdA(cl,p.f,p.s,p.g); v.s[0].setData(M.h.map((x,j)=>x==null? {time:bars[j].time} : {time:bars[j].time, value:x, color:x>=0? it.c.hu : it.c.hd})); v.s[1].setData(ws(M.m)); v.s[2].setData(ws(M.sg)); v.val=[M.m[M.m.length-1],M.sg[M.sg.length-1]]; }
    else if(it.type==="cci"){ const X=cciA(c,p.n); v.s[0].setData(ws(X)); v.val=[X[X.length-1]]; }
    else if(it.type==="wr"){ const X=wrA(c,p.n); v.s[0].setData(ws(X)); v.val=[X[X.length-1]]; }
    else if(it.type==="atr"){ const X=atrA(c,p.n); v.s[0].setData(ws(X)); v.val=[X[X.length-1]]; }
    if(v.pane){ const f=x=>x==null? "—" : (it.type==="atr"? fmt(x) : Math.abs(x)<10? x.toFixed(4) : x.toFixed(2)); v.lab.textContent=indLabel(it)+"  "+(v.val||[]).map(f).join("  ");
      const r=t.chart.timeScale().getVisibleLogicalRange(); if(r) v.chart.timeScale().setVisibleLogicalRange(r); }
    else v.s.forEach(s=>s.applyOptions({ autoscaleInfoProvider: all? (o=>o()) : (()=>null) }));
  });
  t.subs=[...t.ind.values()].filter(v=>v.pane);
  indLegend(id, g);
  return marks;
}
function indDrop(t, v){ try{ if(v.pane){ v.chart.remove(); v.host.remove(); } else v.s.forEach(s=>t.chart.removeSeries(s)); }catch(e){} }
function indMake(t, id, it){
  const C0=IND_CAT[it.type], c=it.c;
  if(C0.place==="main"){
    const ch=t.chart, s=[];
    if(it.type==="sma"||it.type==="ema") s.push(indLine(ch,c.c,2));
    else if(it.type==="bb"){ s.push(indLine(ch,c.c,1), indLine(ch,c.c,1)); if(it.f.mid) s.push(indLine(ch,c.mc,1,2)); }
    else if(it.type==="don") s.push(indLine(ch,c.c,1), indLine(ch,c.c,1), indLine(ch,c.c,1,2));
    else if(it.type==="ov") s.push(indLine(ch,c.res,2), indLine(ch,c.sup,2), indLine(ch,"#787B86",1,2), indLine(ch,c.tb,2), indLine(ch,c.ch,1), indLine(ch,c.ch,1));
    return {sig:indSig(it), s, pane:false};
  }
  // painel abaixo do gráfico, com a mesma escala de tempo
  const wrap=$("pn"+id), host=el("div","gx-pane"); wrap.append(host);
  const LC=window.LightweightCharts, base=tvBase(); base.layout.attributionLogo=false;
  const chart=LC.createChart(host, Object.assign(base, { handleScale:false, handleScroll:false,
    rightPriceScale:{ borderColor:GXC.line, minimumWidth:PANE_W, scaleMargins:{top:0.14,bottom:0.1} }, timeScale:{ visible:false, rightOffset:8 }, crosshair:{ mode:0, horzLine:{visible:false}, vertLine:{visible:true} } }));
  const fixed = (it.type==="st"||it.type==="rsi")? ()=>({priceRange:{minValue:0,maxValue:100}}) : it.type==="wr"? ()=>({priceRange:{minValue:-100,maxValue:0}}) : undefined;
  const L=(col,style)=>chart.addLineSeries({ color:col, lineWidth:1.5, lineStyle:style||0, priceLineVisible:false, lastValueVisible:true, crosshairMarkerVisible:false, autoscaleInfoProvider:fixed });
  const s=[];
  if(it.type==="st") s.push(L(c.c), L(c.c2,2));
  else if(it.type==="macd") s.push(chart.addHistogramSeries({ priceLineVisible:false, lastValueVisible:false }), L(c.c), L(c.c2));
  else s.push(L(c.c));
  if(it.p.hi!=null) [it.p.hi,it.p.lo].forEach(v=>s[0].createPriceLine({price:v, color:"#3a4452", lineWidth:1, lineStyle:2, axisLabelVisible:true, title:""}));
  if(it.type==="macd"||it.type==="cci") s[s.length-1].createPriceLine({price:0, color:"#2a3340", lineWidth:1, lineStyle:0, axisLabelVisible:false, title:""});
  const lab=el("div","gx-plab"); host.append(lab);
  const tools=el("div","gx-ptools"), ed=el("button",null,"⚙"), rm=el("button",null,"✕"); ed.type=rm.type="button"; ed.title="Configurar"; rm.title="Remover indicador";
  ed.addEventListener("click",()=>indPanel(id, it.id)); rm.addEventListener("click",()=>indRemove(id, it.id)); tools.append(ed,rm); host.append(tools);
  const r=t.chart.timeScale().getVisibleLogicalRange(); if(r) chart.timeScale().setVisibleLogicalRange(r);
  return {sig:indSig(it), s, pane:true, chart, host, lab, k:it.type};
}
// legenda dos indicadores do gráfico principal (toque para configurar)
function indLegend(id, g){
  const box=$("il"+id); if(!box) return; box.textContent="";
  indOf(g).filter(it=>IND_CAT[it.type].place==="main").forEach(it=>{
    const b=el("button","gx-ichip"+(it.on?"":" off")); b.type="button"; b.title="Configurar "+IND_CAT[it.type].name;
    const sw=el("i"); sw.style.background=it.c[Object.keys(it.c)[0]]; b.append(sw, document.createTextNode(indLabel(it)));
    b.addEventListener("click",()=>indPanel(id, it.id)); box.append(b); });
}
function indChanged(id){ const g=GX.find(x=>x.id===id); if(!g) return; gxSave(); drawChart(); if($("indModal")&&!$("indModal").hidden) indPanelBody(); }
function indRemove(id, iid){ const g=GX.find(x=>x.id===id); if(!g) return; g.ind=indOf(g).filter(x=>x.id!==iid); indChanged(id); }

/* ----- Janela de indicadores ----- */
let IP={id:null, open:null};
function indModalEl(){
  let m=$("indModal"); if(m) return m;
  m=el("div","modal-bg ind-modal"); m.id="indModal"; m.hidden=true; m.setAttribute("role","dialog"); m.setAttribute("aria-modal","true"); m.setAttribute("aria-labelledby","indTitle");
  const box=el("div","modal ind-box"), h=el("h2"); h.id="indTitle"; const body=el("div","ind-body"); body.id="indBody";
  const act=el("div","modal-actions"), all=el("button","btn","Aplicar a todos os gráficos"), def=el("button","btn","Restaurar padrão"), ok=el("button","btn primary","Fechar");
  [all,def,ok].forEach(b=>b.type="button");
  all.addEventListener("click",()=>{ const g=GX.find(x=>x.id===IP.id); if(!g) return; GX.forEach(o=>{ if(o!==g) o.ind=indOf(g).map(it=>Object.assign(JSON.parse(JSON.stringify(it)),{id:"i"+(++indSeq)})); }); gxSave(); drawChart(); toast("Indicadores aplicados a todos os gráficos"); });
  def.addEventListener("click",()=>{ const g=GX.find(x=>x.id===IP.id); if(!g) return; g.ind=indDefaults(); IP.open=null; indChanged(IP.id); });
  ok.addEventListener("click",()=>{ m.hidden=true; });
  m.addEventListener("click",e=>{ if(e.target===m) m.hidden=true; });
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&!m.hidden){ e.stopPropagation(); m.hidden=true; } }, true);
  act.append(def,all,ok); box.append(h,body,act); m.append(box); document.body.append(m); return m;
}
function indPanel(id, openId){ IP={id, open:openId||null}; const m=indModalEl(); indPanelBody(); m.hidden=false; }
function indPanelBody(){
  const g=GX.find(x=>x.id===IP.id), body=$("indBody"); if(!g||!body) return; const list=indOf(g);
  $("indTitle").textContent="Indicadores · "+g.sym+" "+C.MT[g.tf];
  body.textContent="";
  // adicionar
  const add=el("div","ind-add"), sel=el("select"), btn=el("button","btn primary","＋ Adicionar"); btn.type="button"; sel.setAttribute("aria-label","Indicador para adicionar");
  const og1=el("optgroup"); og1.label="No gráfico"; const og2=el("optgroup"); og2.label="Em painel abaixo";
  Object.entries(IND_CAT).forEach(([k,v])=>{ const o=el("option",null,v.name); o.value=k; (v.place==="main"?og1:og2).append(o); }); sel.append(og1,og2);
  btn.addEventListener("click",()=>{ if(list.length>=IND_MAX) return toast("Use no máximo "+IND_MAX+" indicadores por gráfico");
    const type=sel.value; if(IND_CAT[type].place==="pane" && list.filter(x=>x.on&&IND_CAT[x.type].place==="pane").length>=PANE_MAX) return toast("Use no máximo "+PANE_MAX+" painéis abaixo do gráfico");
    const it=indNew(type); g.ind.push(it); IP.open=it.id; indChanged(g.id); });
  add.append(sel,btn); body.append(add);
  if(!list.length) body.append(el("p","hint","Nenhum indicador neste gráfico. Escolha um acima e toque em Adicionar."));
  const ul=el("ul","ind-list"); body.append(ul);
  list.forEach((it,idx)=>{
    const C0=IND_CAT[it.type], li=el("li","ind-item"+(it.on?"":" off")+(IP.open===it.id?" open":""));
    const row=el("div","ind-row");
    const sw=el("span","ind-sw"); C0.colors.slice(0,2).forEach(([k])=>{ const i=el("i"); i.style.background=it.c[k]; sw.append(i); });
    const nm=el("div","ind-nm"); nm.append(el("b",null,indLabel(it)), el("small",null,C0.name+(C0.place==="pane"?" · painel abaixo":" · no gráfico")));
    const eye=el("button","ind-b",it.on?"👁":"🚫"); eye.type="button"; eye.title=it.on?"Ocultar":"Mostrar"; eye.setAttribute("aria-pressed",String(it.on));
    eye.addEventListener("click",()=>{ it.on=!it.on; indChanged(g.id); });
    const up=el("button","ind-b","↑"); up.type="button"; up.title="Subir"; up.disabled=idx===0; up.addEventListener("click",()=>{ list.splice(idx-1,0,list.splice(idx,1)[0]); indChanged(g.id); });
    const cfg=el("button","ind-b","⚙"); cfg.type="button"; cfg.title="Configurar"; cfg.setAttribute("aria-expanded",String(IP.open===it.id)); cfg.addEventListener("click",()=>{ IP.open= IP.open===it.id? null : it.id; indPanelBody(); });
    const rm=el("button","ind-b ind-rm","🗑"); rm.type="button"; rm.title="Remover"; rm.addEventListener("click",()=>indRemove(g.id,it.id));
    row.append(sw,nm,eye,up,cfg,rm); li.append(row);
    if(IP.open===it.id){
      const f=el("div","ind-form");
      C0.params.forEach(x=>{ const lb=el("label","ind-f"), inp=el("input"); inp.type="number"; inp.min=x.min; inp.max=x.max; inp.step=x.step; inp.value=it.p[x.k]; inp.setAttribute("inputmode","decimal");
        inp.addEventListener("change",()=>{ let v=parseFloat(String(inp.value).replace(",",".")); if(!isFinite(v)) v=x.def; v=Math.min(x.max,Math.max(x.min,v)); if(x.step>=1) v=Math.round(v); it.p[x.k]=v; inp.value=v; indChanged(g.id); });
        lb.append(el("span",null,x.l), inp); f.append(lb); });
      C0.colors.forEach(([k,l])=>{ const lb=el("label","ind-f ind-c"), inp=el("input"); inp.type="color"; inp.value=it.c[k];
        inp.addEventListener("input",()=>{ it.c[k]=inp.value; indChanged(g.id); }); lb.append(el("span",null,l), inp); f.append(lb); });
      (C0.flags||[]).forEach(([k,l])=>{ const lb=el("label","check-line ind-chk"), inp=el("input"); inp.type="checkbox"; inp.checked=!!it.f[k];
        inp.addEventListener("change",()=>{ it.f[k]=inp.checked; indChanged(g.id); }); lb.append(inp, document.createTextNode(" "+l)); f.append(lb); });
      li.append(f);
    }
    ul.append(li);
  });
  body.append(el("p","hint","As mudanças aparecem na hora e ficam salvas neste aparelho. Os robôs continuam usando as configurações da estratégia de cada um."));
}
