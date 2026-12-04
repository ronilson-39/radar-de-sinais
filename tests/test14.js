// Indicadores: adicionar, configurar (período, cor), ocultar, remover, aplicar a todos e restaurar
const {chromium}=require('playwright');
const URL0=process.env.URL0||'http://localhost:3998/';
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1440,height:1000}}); const pg=await ctx.newPage();
 const errs=[]; pg.on('pageerror',e=>errs.push(e.message)); pg.on('console',m=>{ if(m.type()==='error') errs.push(m.text()); });
 await pg.addInitScript(()=>localStorage.setItem('radar-pin','"1234"'));
 await pg.goto(URL0+'#grafico'); await pg.waitForTimeout(4500);
 const st=()=>pg.evaluate(()=>{ const c=document.querySelector('.gx-chart'); return {chips:[...c.querySelectorAll('.gx-ichip')].map(x=>x.textContent), panes:[...c.querySelectorAll('.gx-plab')].map(x=>x.textContent.split('  ')[0])}; });
 console.log('default', JSON.stringify(await st()));
 const card=pg.locator('.gx-chart').first();
 await card.locator('.gx-fx').click(); await pg.waitForTimeout(300);
 console.log('modal items', await pg.locator('#indBody .ind-item').count());
 await pg.selectOption('#indBody select','macd'); await pg.click('#indBody .ind-add .btn'); await pg.waitForTimeout(600);
 await pg.selectOption('#indBody select','sma'); await pg.click('#indBody .ind-add .btn'); await pg.waitForTimeout(600);
 // sma acabou de ser adicionada e está aberta: muda período e cor
 const form=pg.locator('#indBody .ind-item.open .ind-form');
 await form.locator('input[type=number]').first().fill('9'); await form.locator('input[type=number]').first().dispatchEvent('change'); await pg.waitForTimeout(400);
 await form.locator('input[type=color]').first().evaluate(e=>{ e.value='#ff00ff'; e.dispatchEvent(new Event('input',{bubbles:true})); }); await pg.waitForTimeout(400);
 console.log('after add', JSON.stringify(await st()));
 await pg.screenshot({path:'ind-modal.png'});
 // oculta o primeiro (BB 20,2) e remove o RSI
 await pg.locator('#indBody .ind-item').nth(0).locator('.ind-b').first().click(); await pg.waitForTimeout(300);
 const rsi=pg.locator('#indBody .ind-item', {hasText:'RSI('}); await rsi.locator('.ind-rm').click(); await pg.waitForTimeout(400);
 console.log('hide+remove', JSON.stringify(await st()));
 await pg.click('.ind-modal .modal-actions .btn:has-text("Aplicar a todos")'); await pg.waitForTimeout(800);
 await pg.click('.ind-modal .modal-actions .btn.primary'); await pg.waitForTimeout(300);
 console.log('chart2', await pg.evaluate(()=>[...document.querySelectorAll('.gx-chart')[1].querySelectorAll('.gx-ichip,.gx-plab')].map(x=>x.textContent.split('  ')[0])));
 await pg.screenshot({path:'ind-chart.png'});
 await pg.reload(); await pg.waitForTimeout(4500); console.log('reload', JSON.stringify(await st()));
 // remover painel pelo botão ✕ do próprio painel
 await card.locator('.gx-pane').first().hover(); await card.locator('.gx-ptools button[title="Remover indicador"]').first().click(); await pg.waitForTimeout(500);
 console.log('pane x', JSON.stringify(await st()));
 await card.locator('.gx-fx').click(); await pg.click('.ind-modal .modal-actions .btn:has-text("Restaurar")'); await pg.waitForTimeout(500); await pg.keyboard.press('Escape');
 console.log('restored', JSON.stringify(await st()));
 await pg.setViewportSize({width:375,height:812}); await pg.waitForTimeout(600); await card.locator('.gx-fx').click(); await pg.waitForTimeout(300);
 console.log('scrollW', await pg.evaluate(()=>document.documentElement.scrollWidth)); await pg.screenshot({path:'ind-mobile.png'});
 console.log('errs', errs.slice(0,8)); await b.close();
})();
