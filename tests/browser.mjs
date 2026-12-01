import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1120 }, reducedMotion:'reduce' });
const page = await context.newPage();
const errors = [], external = [];
page.on('pageerror', error => errors.push(error.message));
page.on('request', request => {
  if (!request.url().startsWith('http://127.0.0.1:4173')) external.push(request.url());
});
// Keep application checks independent of provider uptime.
await page.route(/^https:\/\//, route => route.fulfill({
  contentType: 'text/html', body: '<!doctype html><title>Provider fixture</title><p>Test provider</p>',
}));
await mkdir('test-results', { recursive: true });
try {
  await page.goto('http://127.0.0.1:4173/SnowCamDash/');
  await page.waitForSelector('.empty-card');
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  assert.equal(await page.locator('.empty-card').count(), 3);
  assert.equal(await page.locator('#camera-grid img, #camera-grid iframe, #camera-grid .status').count(), 0);
  assert.equal(external.length, 0);
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mobile-empty.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1120 });

  await page.getByRole('button', { name: 'Select a webcam for panel 1', exact: true }).click();
  await page.getByRole('button', { name: 'Italy', exact: true }).click();
  await page.getByRole('searchbox').fill('plorr');
  assert.equal(await page.locator('.camera-option').count(), 1);
  await page.locator('.camera-option').click();
  assert.equal(await page.locator('#camera-title-0').innerText(), 'Ritten / Renon');
  assert.equal(await page.locator('.empty-card').count(), 2);
  assert.equal(await page.locator('#camera-grid img').count(), 1);
  assert.equal(await page.locator('iframe').count(), 0);
  assert.equal(external.length, 0, 'Selecting a camera must not contact its provider');
  await page.getByRole('button', { name: 'Enable webcam', exact: true }).click();
  await page.waitForSelector('iframe');
  assert.equal(await page.locator('.status.online').count(), 0);
  assert.ok(external.length > 0);
  const requests = external.length;
  await page.getByRole('button', { name: '6 cams' }).click();
  assert.equal(await page.locator('.camera-card').count(), 6);
  assert.equal(await page.locator('.empty-card').count(), 5);
  assert.equal(await page.locator('iframe').count(), 1);
  await page.waitForTimeout(100);
  assert.equal(external.length, requests, 'Layout changes must not reload existing providers');

  await page.getByRole('button', { name: 'Select a webcam for panel 6', exact: true }).click();
  await page.getByRole('searchbox').fill('Saalbach');
  await page.locator('[data-camera="saalbach"]').click();
  await page.locator('[data-slot="5"] [data-action="activate"]').click();
  assert.equal(await page.locator('iframe').count(), 2);
  await page.getByRole('button', { name: '3 cams' }).click();
  assert.equal(await page.locator('iframe').count(), 1, 'Hidden providers must be removed');
  await page.getByRole('button', { name: '6 cams' }).click();
  assert.equal(await page.locator('#camera-title-5').innerText(), 'Saalbach');
  assert.equal(await page.locator('iframe').count(), 1);
  await page.getByRole('button', { name: 'Stop all providers', exact: true }).click();
  assert.equal(await page.locator('iframe').count(), 0);
  await page.reload();
  await page.waitForSelector('.camera-card');
  assert.equal(await page.locator('.empty-card').count(), 4);
  assert.equal(await page.locator('#camera-title-0').innerText(), 'Ritten / Renon');
  assert.equal(await page.locator('#camera-title-5').innerText(), 'Saalbach');
  assert.equal(await page.locator('iframe').count(), 0);

  await page.getByRole('button', { name: /Change webcam 1/ }).click();
  await page.getByRole('searchbox').fill('xyz-no-place');
  assert.equal(await page.locator('.camera-option').count(), 0);
  assert.ok(await page.locator('.empty-results').isVisible());
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#picker').evaluate(element => element.open), false);
  await page.getByRole('button', { name: '3 cams' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Overflow at ${width}px`);
  }
  await page.getByRole('button', { name: 'Privacy & providers', exact: true }).click();
  await page.locator('#info-dialog').getByRole('button', { name: 'Clear preferences and reset' }).click();
  assert.equal(await page.evaluate(() => localStorage.getItem('snowcamdash:v1')), null);
  assert.equal(await page.locator('.empty-card').count(), 3);
  assert.equal(await page.locator('#camera-grid img, #camera-grid iframe').count(), 0);

  await page.goto('http://127.0.0.1:4173/SnowCamDash/#layout=6&cams=,renon,,,saalbach,');
  await page.waitForFunction(() => document.querySelectorAll('.camera-card').length === 6);
  assert.equal(await page.locator('.empty-card').count(), 4);
  assert.equal(await page.locator('#camera-title-1').innerText(), 'Ritten / Renon');
  assert.equal(await page.locator('#camera-title-4').innerText(), 'Saalbach');
  // Force the clipboard fallback so its link can be checked deterministically.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('Unavailable'); } }, configurable: true }));
  await page.getByRole('button', { name: 'Share this view', exact: true }).click();
  const shared = new URL(await page.getByRole('textbox', { name: 'Shareable link' }).inputValue());
  assert.equal(new URLSearchParams(shared.hash.slice(1)).get('cams'), ',renon,,,saalbach,');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);

  await page.getByRole('button', { name: 'Select a webcam for panel 1', exact: true }).click();
  await page.locator('#provider-filter').selectOption('feratel');
  assert.ok(await page.locator('.camera-option').count()>6);
  await page.locator('#provider-filter').selectOption('All');
  await page.getByRole('searchbox').fill('Livigno');
  await page.locator('.camera-option[data-camera="census-italy-livigno"]').click();
  assert.equal(await page.locator('[data-slot="0"] iframe').count(),0);
  await page.locator('[data-slot="0"] [data-action="activate"]').click();
  const before=await page.locator('[data-slot="0"] iframe').getAttribute('src');
  assert.ok(before.startsWith('https://'));
  await page.locator('[data-slot="0"] .view-select').selectOption('1');
  assert.equal(await page.locator('[data-slot="0"] iframe').count(),0, 'Changing views must pause the provider');
  await page.locator('[data-slot="0"] [data-action="activate"]').click();
  assert.notEqual(await page.locator('[data-slot="0"] iframe').getAttribute('src'),before);
  assert.equal(await page.locator('[data-slot="0"] iframe').getAttribute('sandbox'),'allow-scripts allow-same-origin allow-forms allow-popups allow-presentation');
  await page.getByRole('button', { name: /Change webcam 1/ }).click();
  await page.locator('#access-filter').selectOption('embed');
  assert.ok(Number((await page.locator('#result-count').innerText()).match(/(\d+) webcam sources/)[1])>100);
  await page.keyboard.press('Escape');
  await page.screenshot({path:'test-results/catalog-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'test-results/catalog-mobile.png',fullPage:true});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(errors, []);

  // The same resort in two panels must keep independent viewpoint choices.
  const currentSource = await page.locator('[data-slot="0"]').getAttribute('data-camera');
  await page.goto(`http://127.0.0.1:4173/SnowCamDash/#layout=3&cams=${currentSource},${currentSource},`);
  await page.waitForSelector('[data-slot="1"] .view-select');
  const secondChoice=await page.locator('[data-slot="1"] .view-select').inputValue();
  await page.locator('[data-slot="0"] .view-select').selectOption('2');
  assert.equal(await page.locator('[data-slot="1"] .view-select').inputValue(),secondChoice);
  await page.locator('[data-slot="1"] [data-action="activate"]').click();
  const untouched=await page.locator('[data-slot="1"] iframe').getAttribute('src');
  await page.locator('[data-slot="0"] .view-select').selectOption('1');
  assert.equal(await page.locator('[data-slot="1"] iframe').getAttribute('src'),untouched);

  // Large location lists remain browsable, including honest placeholders.
  await page.getByRole('button', { name: /Change webcam 1/ }).click();
  const firstBatch=await page.locator('.location-group').count();
  await page.locator('#more-locations').click();
  assert.ok(await page.locator('.location-group').count()>firstBatch);
  await page.getByRole('button', { name: 'Italy', exact:true }).click();
  await page.locator('#region-filter').selectOption('Valsassina');
  assert.ok(await page.locator('.camera-option').count()>0);
  await page.locator('#region-filter').selectOption('All');
  await page.locator('#access-filter').selectOption('pending');
  const pendingId=await page.locator('.camera-option').first().getAttribute('data-camera');
  const requestsBeforePlace=external.length;
  await page.locator('.camera-option').first().click();
  assert.equal(await page.locator('[data-slot="0"] .source-preview strong').innerText(),'No webcam available yet');
  assert.equal(await page.locator('[data-slot="0"] img, [data-slot="0"] iframe, [data-slot="0"] .status, [data-slot="0"] [data-action="activate"]').count(),0);
  assert.equal(external.length,requestsBeforePlace);
  await page.reload();
  await page.waitForSelector('.location-card');
  assert.equal(await page.locator('[data-slot="0"]').getAttribute('data-camera'),pendingId);
  await page.getByRole('button', { name: 'Sources & credits', exact:true }).click();
  assert.ok((await page.locator('#info-content').innerText()).includes('Colere'));
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Change webcam 1/ }).click();
  await page.getByRole('searchbox').fill('Colere');
  await page.locator('.camera-option[data-camera="census-italy-colere-presolana"]').click();
  await page.locator('[data-slot="0"] [data-action="activate"]').click();
  const photo=page.locator('[data-slot="0"] .webcam-image');
  assert.ok((await photo.getAttribute('src')).startsWith('https://www.furaco.it/webcam/colere/'));
  assert.equal(await page.locator('[data-slot="0"] .webcam-image-link').getAttribute('href'),'https://www.colere.it/webcam');
  await page.locator('[data-slot="0"] [data-action="stop"]').click();
  await page.getByRole('button', { name: /Change webcam 1/ }).click();
  await page.getByRole('searchbox').fill('Foppolo');
  await page.screenshot({path:'test-results/locations-picker-mobile.png',fullPage:true});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.setViewportSize({width:1440,height:1120});
  await page.screenshot({path:'test-results/locations-picker-desktop.png',fullPage:true});
  await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);

  await page.locator('#reset-view').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('snowcamdash:v1')),null);
  assert.equal(await page.locator('.empty-card').count(),3);
  assert.equal(await page.locator('#camera-grid iframe, #camera-grid img').count(),0);
  assert.equal(await page.locator('#picker').evaluate(el=>el.open),false);

  const blocked = await browser.newContext();
  await blocked.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new Error('Blocked'); } }));
  const other = await blocked.newPage();
  await other.goto('http://127.0.0.1:4173/');
  await other.waitForSelector('.empty-card');
  assert.equal(await other.locator('.empty-card').count(), 3);
  assert.ok((await other.locator('.dashboard-note').innerText()).includes('unavailable'));
  await blocked.close();
  console.log('PASS: English UI, empty first visit, selection before imagery, privacy gate, 3/6 layout, hidden provider cleanup, search, saved choices, partial shared views, reset, clipboard fallback, blocked storage, keyboard controls, responsive widths and zero JS errors.');
} finally {
  await browser.close();
}
