
/* ============ Estratégias novas: Price action multi-tempo, Sequência intercalada e Martelo + vela longa ============ */
const MTF_TFS = ["1h","15m","5m"], MTF_W = {"1h":3, "15m":2, "5m":1};
const dirTxt = d => d==="buy"? "COMPRA" : "VENDA";
const cor = x => x.c>x.o? "verde" : x.c<x.o? "vermelha" : "doji";

/* ----- 1) Price action multi-tempo -----
   Topos e fundos (pivôs) do H1, M15 e M5 que o preço tocou 2 ou mais vezes viram níveis de suporte/resistência.
   No M1: a vela toca o nível e rejeita (fecha de volta do lado certo) → entrada na próxima vela.
   O H1 dá a direção preferida: contra a tendência do H1 o nível precisa de 3 ou mais toques. */
function mtfLevels(sym){
  const out=[];
  for(const tf of MTF_TFS){
    const d=DATA[tf]&&DATA[tf].syms[sym]; if(!d||d.candles.length<60) continue;
    const c=d.candles.slice(-300), a=atrArr(c), tol=a[a.length-1]*0.35, pv=pivots(c,2);
    const pts=[...pv.hi.map(j=>({p:c[j].h, kind:"res"})), ...pv.lo.map(j=>({p:c[j].l, kind:"sup"}))];
    const used=new Set();
    pts.forEach((x,i)=>{ if(used.has(i)) return; const grp=[x]; used.add(i);
      pts.forEach((y,k)=>{ if(!used.has(k) && Math.abs(y.p-x.p)<=tol){ grp.push(y); used.add(k); } });
      if(grp.length>=2){ const p=grp.reduce((s,z)=>s+z.p,0)/grp.length; out.push({p, n:grp.length, tf, w:MTF_W[tf]*grp.length, tol}); } });
  }
  // junta níveis próximos de tempos diferentes (o mais forte fica)
  out.sort((a,b)=>b.w-a.w); const lv=[];
  out.forEach(x=>{ const m=lv.find(y=>Math.abs(y.p-x.p)<=Math.max(x.tol,y.tol)); if(m){ m.n+=x.n; m.w+=x.w; if(!m.tfs.includes(x.tf)) m.tfs.push(x.tf); } else lv.push({p:x.p, n:x.n, w:x.w, tfs:[x.tf], tol:x.tol}); });
  return lv.sort((a,b)=>b.w-a.w).slice(0,12); // os 12 níveis mais fortes
}
function mtfTrend(sym){
  const d=DATA["1h"]&&DATA["1h"].syms[sym]; if(!d||d.candles.length<30) return 0;
  const cl=d.candles.map(k=>k.c), e=ema(cl,20), n=e.length-1, a=atrArr(d.candles)[n];
  const s=e[n]-e[n-5]; return s>a*0.3? 1 : s<-a*0.3? -1 : 0;
}
function mtfHit(P, t, L){
  const x=P.c[t], tol=Math.min(L.tol, P.atr[t]*1.5);
  if(x.l<=L.p+tol && x.c>L.p && x.c>=x.o-(x.h-x.l)*0.1 && (x.c-x.l)>=(x.h-x.l)*0.55) return "buy";   // tocou o suporte e fechou acima
  if(x.h>=L.p-tol && x.c<L.p && x.c<=x.o+(x.h-x.l)*0.1 && (x.h-x.c)>=(x.h-x.l)*0.55) return "sell";  // tocou a resistência e fechou abaixo
  return null;
}
function mtfAnalyze(sym, candles, rc){
  const P=prep(candles), n=candles.length, LV=mtfLevels(sym), tr=mtfTrend(sym), A={P, LV, tr};
  // acerto histórico no M1 com os níveis atuais
  const s={w:0,n:0}; for(let t=n-400;t<n-1;t++){ if(t<20) continue; for(const L of LV){ const d=mtfHit(P,t,L); if(!d) continue; const e=P.c[t].c, f=P.c[t+1].c; if(f!==e){ s.n++; if(d==="buy"? f>e : f<e) s.w++; } break; } }
  A.S=s; A.conf=mtfEval(A,sym,n-1,true,rc); A.pend=mtfEval(A,sym,n-1,false,rc); return A;
}
function mtfEval(A,sym,t,confirmed,rc){
  const P=A.P, x=P.c[t], trTxt=A.tr>0?"alta":A.tr<0?"baixa":"lateral";
  let best=null;
  for(const L of A.LV){ const d=mtfHit(P,t,L); if(d){ const against=(d==="buy"&&A.tr<0)||(d==="sell"&&A.tr>0); if(!against||L.n>=3){ best={L,d,against}; break; } } }
  let near=null; if(!best){ for(const L of A.LV){ const dist=Math.abs(x.c-L.p); if(dist<=Math.max(L.tol,P.atr[t])*1.2){ near={L, d:x.c>=L.p?"buy":"sell"}; break; } } }
  const use=best||near, L=use&&use.L, dir=use? use.d : (A.tr<0?"sell":"buy");
  const lvTxt = L? (dir==="buy"?"Suporte ":"Resistência ")+fmt(L.p)+" tocado "+L.n+" vezes ("+L.tfs.map(z=>MT[z]).join(", ")+")" : "";
  const items=[
    {k:"Contexto", ok:A.LV.length>0, d:(A.LV.length? A.LV.length+" níveis de topo/fundo com 2+ toques no H1, M15 e M5" : "Ainda sem níveis com 2+ toques nos tempos maiores (aguardando dados do H1, M15 e M5)")+" · tendência do H1: "+trTxt},
    {k:"Sinal", ok: confirmed? !!best : !!near, d: confirmed? (best? "M1 tocou o "+lvTxt+" e rejeitou"+(best.against?" (contra o H1, nível forte)":"")+" · acerto no M1 "+pctTxt(post(A.S))+" em "+A.S.n : "A última vela do M1 não tocou nenhum nível com rejeição") : (near? "Preço perto do "+lvTxt : "Preço longe dos níveis")},
    {k:"Confirmação", ok: confirmed? !!best : null, d: confirmed? (best? "Vela do M1 fechou "+(dir==="buy"?"acima do suporte":"abaixo da resistência")+": entrada na próxima vela" : "Sem rejeição confirmada") : "Aguardando a vela do M1 tocar o nível e fechar rejeitando"},
    {k:"Invalidação", ok:true, d: L? "Perde validade se o preço fechar "+(dir==="buy"?"abaixo de ":"acima de ")+fmt(dir==="buy"? L.p-L.tol : L.p+L.tol) : "—"}
  ];
  const rk=riskItem(sym,rc); items.push({k:"Risco", ok:rk.ok, d:rk.d});
  const r={dir, items, setup:"Price action MTF: "+(L? (dir==="buy"?"suporte":"resistência")+" "+L.tfs.map(z=>MT[z]).join("/")+" ("+L.n+" toques)" : "—"), stats:A.S, stake:rk.stake};
  r.signal = confirmed && items.every(i=>i.ok===true);
  r.opportunity = !confirmed && !!near && items[0].ok && rk.ok;
  return r;
}

/* ----- 2) Sequência intercalada -----
   Depois de uma tendência de alta, baixa ou lateralização surge uma sequência intercalada de cores
   (vermelha, verde, vermelha, verde… ou o inverso). Com 4 ou mais velas intercaladas, a entrada é na próxima vela
   seguindo a alternância: se a última fechou verde → VENDA; se fechou vermelha → COMPRA. */
const ALT_MIN = 4;
function altRun(P,t){ let n=0; for(let i=t;i>0;i--){ const a=colorOf(P.c[i]), b=colorOf(P.c[i-1]); if(!a) break; n++; if(!b||b===a) break; } return n; }
function altCtx(P,start){ const i=Math.max(25,start-1); const s=P.e20[i]-P.e20[i-8], a=P.atr[i]; return s>a*0.5? "alta" : s<-a*0.5? "baixa" : "lateralização"; }
function altAnalyze(sym, candles, rc){
  const P=prep(candles), n=candles.length, A={P}, s={w:0,n:0};
  for(let t=30;t<n-1;t++){ if(altRun(P,t)!==ALT_MIN) continue; const d=colorOf(P.c[t])===1?"sell":"buy", e=P.c[t].c, f=P.c[t+1].c; if(f!==e){ s.n++; if(d==="buy"? f>e : f<e) s.w++; } }
  A.S=s; A.conf=altEval(A,sym,n-1,true,rc); A.pend=altEval(A,sym,n-1,false,rc); return A;
}
function altEval(A,sym,t,confirmed,rc){
  const P=A.P, run=altRun(P,t), last=colorOf(P.c[t]), dir= last===1? "sell" : "buy", ctx=altCtx(P,t-run+1);
  const need=confirmed? ALT_MIN : ALT_MIN-1, ok=run>=need;
  const seq=P.c.slice(t-Math.min(run,6)+1,t+1).map(cor).join(", ");
  const items=[
    {k:"Contexto", ok:true, d:"Antes da sequência: "+ctx},
    {k:"Sinal", ok, d: ok? run+" velas intercaladas ("+seq+") · acerto histórico "+pctTxt(post(A.S))+" em "+A.S.n : "Só "+run+" vela(s) intercalada(s): são necessárias "+ALT_MIN},
    {k:"Confirmação", ok: confirmed? ok : null, d: confirmed? (ok? "Alternância confirmada: entrada de "+dirTxt(dir)+" na próxima vela (vela "+(dir==="buy"?"verde":"vermelha")+")" : "Sequência ainda curta") : "Aguardando a próxima vela fechar "+(last===1?"vermelha":"verde")+" para completar "+ALT_MIN},
    {k:"Invalidação", ok:true, d:"Perde validade se duas velas seguidas fecharem da mesma cor"}
  ];
  const rk=riskItem(sym,rc); items.push({k:"Risco", ok:rk.ok, d:rk.d});
  const r={dir, items, setup:"Sequência intercalada: "+run+" velas após "+ctx, stats:A.S, stake:rk.stake};
  r.signal = confirmed && items.every(i=>i.ok===true);
  r.opportunity = !confirmed && ok && rk.ok;
  return r;
}

/* ----- 3) Martelo + vela longa -----
   Depois de uma sequência em tendência de alta forma-se um martelo vermelho (corpo pequeno, pavio de cima longo).
   Espera-se a segunda vela fechar vermelha e mais longa que o martelo → VENDA na próxima vela.
   O espelho também vale: após queda, martelo verde com pavio de baixo longo e a segunda vela verde mais longa → COMPRA. */
function hmIs(x, d){ const b=body(x), R=rng_(x)||1e-12;
  return d==="sell"? (bear(x) && upper(x)>=Math.max(2*b, R*0.5) && lower(x)<=Math.max(b, R*0.2))
                   : (bull(x) && lower(x)>=Math.max(2*b, R*0.5) && upper(x)<=Math.max(b, R*0.2)); }
function hmTrend(P,h,d){ let k=0; for(let i=h-3;i<h;i++) if(d==="sell"? bull(P.c[i]) : bear(P.c[i])) k++; const mv=P.c[h-1].c-P.c[h-4].o; return k>=2 && (d==="sell"? mv>0 : mv<0); }
function hmSetup(P,h){ for(const d of ["sell","buy"]) if(h>5 && hmIs(P.c[h],d) && hmTrend(P,h,d)) return d; return null; }
function hmConf(P,h,t,d){ const x=P.c[t]; return (d==="sell"? bear(x) : bull(x)) && body(x)>body(P.c[h]) && rng_(x)>=rng_(P.c[h])*0.6; }
function hmAnalyze(sym, candles, rc){
  const P=prep(candles), n=candles.length, A={P}, s={w:0,n:0};
  for(let t=10;t<n-1;t++){ const d=hmSetup(P,t-1); if(!d||!hmConf(P,t-1,t,d)) continue; const e=P.c[t].c, f=P.c[t+1].c; if(f!==e){ s.n++; if(d==="buy"? f>e : f<e) s.w++; } }
  A.S=s; A.conf=hmEval(A,sym,n-2,n-1,rc); A.pend=hmEval(A,sym,n-1,null,rc); return A;
}
function hmEval(A,sym,h,ci,rc){
  const P=A.P, d=hmSetup(P,h), dir=d||"sell", x=P.c[h];
  const items=[
    {k:"Contexto", ok:!!d, d: d? "Sequência de "+(d==="sell"?"alta":"queda")+" antes do martelo" : "Sem martelo depois de uma sequência em tendência"},
    {k:"Sinal", ok:!!d, d: d? "Martelo "+(d==="sell"?"vermelho com pavio de cima longo":"verde com pavio de baixo longo")+" · acerto histórico "+pctTxt(post(A.S))+" em "+A.S.n : "A vela "+cor(x)+" não forma martelo"}
  ];
  let conf; if(ci==null) conf={ok:null, d:"Aguardando a segunda vela fechar "+(dir==="sell"?"vermelha":"verde")+" e mais longa que o martelo"};
  else { const ok=!!d && hmConf(P,h,ci,d); conf={ok, d: ok? "Segunda vela fechou "+(dir==="sell"?"vermelha":"verde")+" e mais longa: entrada de "+dirTxt(dir)+" na próxima vela" : "A segunda vela não fechou "+(dir==="sell"?"vermelha":"verde")+" mais longa que o martelo"}; }
  items.push({k:"Confirmação", ok:conf.ok, d:conf.d}, {k:"Invalidação", ok:true, d:"Perde validade se o preço passar "+(dir==="sell"?"da máxima ":"da mínima ")+"do martelo ("+fmt(dir==="sell"?x.h:x.l)+")"});
  const rk=riskItem(sym,rc); items.push({k:"Risco", ok:rk.ok, d:rk.d});
  const r={dir, items, setup:"Martelo + vela longa ("+(dir==="sell"?"após alta":"após queda")+")", stats:A.S, stake:rk.stake};
  r.signal = items.every(i=>i.ok===true);
  r.opportunity = ci==null && !!d && rk.ok;
  return r;
}
