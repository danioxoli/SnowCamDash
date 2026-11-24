// Browser evidence, not GDPR certification. Provider responses are blocked unless --live is explicit.
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const args = process.argv.slice(2);
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback;
const base = option('--url', 'http://127.0.0.1:4173/SnowCamDash/');
const live = args.includes('--live');
const catalog = JSON.parse(await readFile(new URL('../data/cameras.json', import.meta.url), 'utf8'));
const camera = option('--camera', 'renon');
if (!catalog.some(c => c.id === camera && c.type === 'embed')) throw new Error('Choose an embedded camera ID from data/cameras.json');
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const requests = [], snapshots = [], responses = [], failures = [];
let phase = 'before-activation';
const cleanURL = value => { const u = new URL(value); return u.origin + u.pathname; };
page.on('response', response => {
  if (new URL(response.url()).origin !== new URL(base).origin)
    responses.push({phase, url:cleanURL(response.url()), status:response.status()});
});
page.on('requestfailed', request => failures.push({phase, url:cleanURL(request.url()), error:request.failure()?.errorText}));
page.on('request', request => {
  if (new URL(request.url()).origin !== new URL(base).origin)
    requests.push({ phase, url: cleanURL(request.url()), type: request.resourceType() });
});
await context.route('**/*', route => {
  const external = new URL(route.request().url()).origin !== new URL(base).origin;
  return external && !live ? route.fulfill({ contentType: 'text/html', body: '<title>Audit fixture</title>' }) : route.continue();
});
async function snapshot() {
  snapshots.push({ phase, cookies: (await context.cookies()).map(({name, domain, secure, httpOnly, sameSite, expires}) => ({name, domain, secure, httpOnly, sameSite, expires})),
    storageKeys: await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage) })),
    frames: page.frames().map(f => cleanURL(f.url())).filter(Boolean) });
}
try {
  await page.goto(base + '#layout=3&cams=' + encodeURIComponent(camera));
  // Use saved preferences too, so URL grammar changes cannot silently skip the test.
  await page.evaluate(id => localStorage.setItem('snowcamdash:v1', JSON.stringify({layout:3,cameras:[id,null,null,null,null,null]})), camera);
  await page.goto(base);
  await page.locator('[data-action="activate"]').first().waitFor();
  await page.waitForTimeout(1500);
  await snapshot();
  phase = 'enabled';
  await page.locator('[data-action="activate"]').first().click();
  await page.waitForTimeout(live ? 8000 : 500);
  await snapshot();
  const sandbox = await page.locator('.provider-area iframe').first().getAttribute('sandbox').catch(() => null);
  await page.locator('#pause-all').click();
  phase = 'after-stop';
  await page.waitForTimeout(1500);
  await snapshot();
  const remaining = await page.locator('.provider-area iframe, .provider-area .webcam-image').count();
  const findings = {
    noExternalRequestsBeforeActivation: !requests.some(r => r.phase === 'before-activation'),
    activationObserved: requests.some(r => r.phase === 'enabled'),
    noNewExternalRequestsAfterStop: !requests.some(r => r.phase === 'after-stop'),
    providerElementsRemoved: remaining === 0,
    ...(live ? {successfulProviderResponseObserved: responses.some(r => r.status >= 200 && r.status < 300)} : {}),
  };
  const report = { checkedAt: new Date().toISOString(), base, camera, mode: live ? 'live sample' : 'isolated fixture', findings, sandbox, requests, responses, failures, snapshots,
    certification: false,
    limitations: ['One camera and one fresh Chrome session, not every provider, region or device.', 'Fixture mode does not measure actual provider cookies or tracking.', 'Cookie absence does not prove absence of fingerprinting, server logging or international transfers.', 'HttpOnly cookie metadata is included, values and URL queries are omitted. Third-party frame storage and legal bases require separate review.', 'Stop removes frames but cannot undo processing or cookies already created.', 'Controller identity, purposes, retention, lawful bases, transfers, rights requests and source licences need human review.'] };
  const output = option('--output', 'reports/privacy/' + new Date().toISOString().replace(/[:.]/g, '-'));
  await mkdir(output, {recursive:true});
  await writeFile(output + '/report.json', JSON.stringify(report,null,2));
  console.log(JSON.stringify({mode:report.mode, findings, report:output + '/report.json'}));
  if (Object.values(findings).some(v => !v)) process.exitCode = 1;
} finally { await browser.close(); }
