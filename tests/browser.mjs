import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const { chromium }=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const browser=await chromium.launch({channel:'chrome',headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1120}});
const page=await context.newPage();const errors=[];const external=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173'))external.push(r.url());});
// Isolate application behavior from third-party uptime; separately verify real sources.
await page.route(/https:\/\/(www\.youtube-nocookie\.com|www\.foto-webcam\.eu)\//,route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Provider fixture</title><p>Test player</p>'}));
await mkdir('test-results',{recursive:true});
try{
 await page.goto('http://127.0.0.1:4173/SnowCamDash/');
 await page.waitForSelector('.camera-card');
 assert.equal(await page.locator('.camera-card').count(),3);assert.equal(await page.locator('iframe').count(),0);assert.equal(external.length,0);
 assert.equal(await page.locator('.player-tools:visible').count(),0);
 await page.screenshot({path:'test-results/desktop.png',fullPage:true});
 await page.getByRole('button',{name:'Attiva webcam',exact:true}).first().click();await page.waitForSelector('iframe');
 assert.equal(await page.locator('.status.online').count(),0);
 assert.ok(external.length>0);const requests=external.length;
 await page.getByRole('button',{name:'6 cam',exact:false}).click();assert.equal(await page.locator('.camera-card').count(),6);
 assert.equal(await page.locator('iframe').count(),1);await page.waitForTimeout(100);assert.equal(external.length,requests,'layout must not reload existing players');
 await page.getByRole('button',{name:'Interrompi i player',exact:true}).click();assert.equal(await page.locator('iframe').count(),0);
 await page.getByRole('button',{name:/Cambia webcam 1/}).click();
 await page.getByRole('button',{name:'Italia',exact:true}).click();
 await page.getByRole('searchbox').fill('plorr');assert.equal(await page.locator('.camera-option').count(),1);
 await page.locator('.camera-option').click();assert.equal(await page.locator('#camera-title-0').innerText(),'Renon');
 await page.reload();await page.waitForSelector('.camera-card');assert.equal(await page.locator('.camera-card').count(),6);assert.equal(await page.locator('#camera-title-0').innerText(),'Renon');assert.equal(await page.locator('iframe').count(),0);
 await page.getByRole('button',{name:/Cambia webcam 1/}).click();await page.getByRole('searchbox').fill('xyz-no-place');assert.equal(await page.locator('.camera-option').count(),0);assert.ok(await page.locator('.empty-results').isVisible());await page.keyboard.press('Escape');assert.equal(await page.locator('#picker').evaluate(el=>el.open),false);
 await page.getByRole('button',{name:'3 cam',exact:false}).click();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'test-results/mobile.png',fullPage:true});
 for(const width of [320,390,768,1024,1440]){await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow at ${width}px`);}
 await page.getByRole('button',{name:'Privacy e player',exact:true}).click();await page.getByRole('button',{name:'Cancella preferenze e ripristina'}).click();assert.equal(await page.evaluate(()=>localStorage.getItem('snowcamdash:v1')),null);
 await page.goto('http://127.0.0.1:4173/SnowCamDash/#layout=6&cams=renon,saalbach,la-plagne,weisssee,sassolungo,zell-am-see');await page.waitForFunction(()=>document.querySelectorAll('.camera-card').length===6);assert.equal(await page.locator('#camera-title-0').innerText(),'Renon');
 assert.deepEqual(errors,[]);
 const blocked=await browser.newContext();await blocked.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked');}});});const other=await blocked.newPage();await other.goto('http://127.0.0.1:4173/');await other.waitForSelector('.camera-card');assert.ok((await other.locator('.dashboard-note').innerText()).includes('non disponibile'));await blocked.close();
 console.log('PASS: privacy gate, 3/6 layout, no player reload, stop, search, filters, persistence, shared URLs, reset, blocked storage, keyboard dismissal, responsive widths, zero JS errors.');
}finally{await browser.close();}
