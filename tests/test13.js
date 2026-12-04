// Novo layout da tela de Gráfico: adicionar/remover gráficos, seletor de par só forex, tempo gráfico, painéis e lateral
const {chromium}=require('playwright');
const URL0=process.env.URL0||'http://localhost:3998/';
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:1000}}); const pg=await ctx.newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
 await pg.addInitScript(()=>localStorage.setItem('radar-pin','"1234"'));
 await pg.goto(URL0+'#grafico'); await pg.waitForTimeout(4500);
 const info=()=>pg.evaluate(()=>[...document.querySelectorAll('.gx-chart')].map(c=>c.querySelector('.gx-pt b').textContent+' ['+(c.querySelector('.gx-tf .on')||{}).textContent+'] '+c.querySelector('.gx-status').textContent+' | panes '+[...c.querySelectorAll('.gx-pane')].filter(p=>!p.hidden).length+' | '+(c.querySelector('.tv-cd')||{}).textContent));
 console.log('init', await info());
 await pg.click('#gxAdd'); await pg.waitForTimeout(2500); console.log('added', await info());
 // escolher par
 const last=pg.locator('.gx-chart').last();
 await last.locator('.gx-pair').click(); await pg.waitForTimeout(300);
 console.log('menu items', await pg.locator('.gx-menu li').count(), await pg.evaluate(()=>[...document.querySelectorAll('.gx-menu li b')].map(x=>x.textContent).join(',')));
 await pg.fill('.gx-q','JPY'); await pg.waitForTimeout(200); console.log('filter JPY', await pg.locator('.gx-menu li').count());
 await pg.locator('.gx-menu li').nth(1).click(); await pg.waitForTimeout(2000);
 await last.locator('.gx-tf [data-tf="15m"]').click(); await pg.waitForTimeout(2500);
 console.log('picked', await info());
 await pg.screenshot({path:'gx-desk.png'});
 await pg.locator('#indST').uncheck(); await pg.waitForTimeout(500); console.log('st off', await info());
 await pg.locator('#indST').check(); await pg.waitForTimeout(500);
 await last.locator('.gx-rm').click(); await pg.waitForTimeout(800); console.log('removed', (await info()).length);
 await pg.reload(); await pg.waitForTimeout(4500); console.log('reload', await info());
 console.log('side', await pg.evaluate(()=>[document.getElementById('gxRate').textContent, document.getElementById('gxWin').textContent, document.getElementById('gxOps').textContent, document.querySelectorAll('#gxOpsList li').length, document.querySelectorAll('.gx-run').length]));
 await pg.locator('.gx-chart').first().locator('[data-z="full"]').click(); await pg.waitForTimeout(800); await pg.screenshot({path:'gx-full.png'}); await pg.keyboard.press('Escape');
 await pg.setViewportSize({width:375,height:812}); await pg.waitForTimeout(800);
 console.log('scrollW', await pg.evaluate(()=>document.documentElement.scrollWidth)); await pg.screenshot({path:'gx-mobile.png', fullPage:false});
 await pg.evaluate(()=>window.scrollTo(0,900)); await pg.waitForTimeout(300); await pg.screenshot({path:'gx-mobile2.png'});
 console.log('errs', errs.slice(0,8)); await b.close();
})();
