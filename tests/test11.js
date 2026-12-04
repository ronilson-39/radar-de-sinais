// Gráficos com TradingView Lightweight Charts: abre o servidor local (modo simulação) e confere os dois gráficos
const {chromium}=require('playwright');
const URL0=process.env.URL0||'http://localhost:3998/';
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1280,height:900}, deviceScaleFactor:2}); const pg=await ctx.newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
 await pg.addInitScript(()=>localStorage.setItem('radar-pin','"1234"'));
 await pg.goto(URL0+'#grafico'); await pg.waitForTimeout(4000);
 console.log('lib', await pg.evaluate(()=>!!window.LightweightCharts), 'hosts', await pg.locator('.tv-host').count(), 'canvas hidden', await pg.evaluate(()=>[0,1].map(i=>document.getElementById('cv'+i).hidden)));
 const hint=()=>pg.evaluate(()=>[0,1].map(i=>document.getElementById('ch'+i).textContent+' | '+(document.getElementById('cd'+i)||{}).textContent));
 console.log('init', await hint());
 await pg.click('#cp0 [data-z="in"]'); await pg.click('#cp0 [data-z="left"]'); await pg.waitForTimeout(300); console.log('btns', await hint());
 await pg.locator('#tv1').scrollIntoViewIfNeeded(); const box=await pg.locator('#tv1').boundingBox(); await pg.mouse.move(box.x+box.width/2, box.y+box.height/2); await pg.mouse.wheel(0,400); await pg.waitForTimeout(300);
 await pg.mouse.down(); await pg.mouse.move(box.x+box.width/2+200, box.y+box.height/2,{steps:6}); await pg.mouse.up(); await pg.waitForTimeout(300); console.log('wheel+drag', await hint());
 await pg.locator('#indOV').check(); await pg.waitForTimeout(1500);
 await pg.screenshot({path:'tv-graficos.png'});
 await pg.click('#cp0 [data-z="now"]'); await pg.waitForTimeout(300); console.log('now', await hint());
 await pg.click('#pc1 button:nth-child(2)').catch(()=>{}); await pg.waitForTimeout(1500); console.log('titles', await pg.evaluate(()=>[0,1].map(i=>document.getElementById('ct'+i).textContent)));
 await pg.emulateMedia({colorScheme:'light'}); await pg.waitForTimeout(500); await pg.screenshot({path:'tv-graficos-claro.png'});
 await pg.setViewportSize({width:375,height:812}); await pg.waitForTimeout(800);
 console.log('scrollW', await pg.evaluate(()=>document.documentElement.scrollWidth)); await pg.screenshot({path:'tv-mobile.png'});
 console.log('errs', errs.slice(0,8)); await b.close();
})();
