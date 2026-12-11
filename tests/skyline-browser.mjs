import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const cameras=JSON.parse(await readFile('data/cameras.json','utf8'));
const cam=cameras.find(c=>c.id.startsWith('skyline-')&&c.views?.some(v=>v.officialEmbed&&v.technical.status==='available'));
assert.ok(cam,'An official image is available');
const view=cam.views.find(v=>v.officialEmbed);
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const page=await browser.newPage();const requests=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route(/^https:\/\//,route=>{requests.push(route.request().url());return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="gray"/></svg>'});});
 await page.goto(`http://127.0.0.1:4173/SnowCamDash/#layout=3&cams=${cam.id},,`);
 await page.waitForSelector('[data-action="activate"]');assert.equal(requests.length,0);
 await page.locator('[data-action="activate"]').click();
 const photo=page.locator('.provider-area > a > img');await photo.waitFor();
 await page.waitForFunction(()=>document.querySelector('.provider-message')?.textContent.includes('Snapshot loaded'));
 assert.equal(await photo.getAttribute('src'),view.url);
 assert.equal(await photo.getAttribute('alt'),view.officialEmbed.title);
 assert.equal(await photo.evaluate(e=>e.getAttributeNames().sort().join(',')),'alt,src');
 assert.equal(await photo.locator('..').getAttribute('href'),view.officialEmbed.href);
 assert.equal(await page.locator('#camera-grid iframe').count(),0);
 await page.locator('[data-action="stop"]').click();assert.equal(await photo.count(),0);
 await page.locator('#reset-view').click();assert.equal(await page.locator('.empty-card').count(),3);
 assert.deepEqual(errors,[]);console.log('PASS: Skyline consent gate, exact official markup, snapshot status, stop and reset; provider imagery replaced by a local test fixture.');
}finally{await browser.close();}
