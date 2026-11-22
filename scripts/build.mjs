import { cp, mkdir, rm, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { canEmbed } from '../src/providers.js';
const root = resolve(import.meta.dirname, '..');
const dist = resolve(root, 'dist');
if (dist !== resolve(root, 'dist')) throw new Error('Unexpected output directory');
const catalog = JSON.parse(await readFile(resolve(root, 'data/cameras.json'), 'utf8'));
if (catalog.length < 6 || new Set(catalog.map(c => c.id)).size !== catalog.length) throw new Error('Invalid catalog');
for (const cam of catalog) {
 if (!['green','yellow'].includes(cam.rights.openness)) throw new Error(`Non-public source: ${cam.id}`);
 if (cam.type === 'embed' ? !canEmbed(cam) : cam.type !== 'link' || cam.embedUrl !== null || cam.rights.embedAllowed) throw new Error(`Invalid access policy: ${cam.id}`);
 if (!cam.sourceUrl.startsWith('https://') || !cam.rights.reviewedAt || !cam.credit) throw new Error(`Incomplete source: ${cam.id}`);
 if (cam.embedUrl && !/^https:\/\/(www\.youtube-nocookie\.com\/embed\/|www\.foto-webcam\.eu\/webcam\/[a-z0-9-]+\/\?frame=1$)/.test(cam.embedUrl)) throw new Error(`Unapproved embed host: ${cam.id}`);
}
await rm(dist, {recursive:true, force:true});
await mkdir(dist, {recursive:true});
for (const path of ['index.html', 'src', 'assets', 'data', '.nojekyll']) await cp(resolve(root,path), resolve(dist,path), {recursive:true});
console.log('Static site built in dist/ (no runtime dependencies).');
