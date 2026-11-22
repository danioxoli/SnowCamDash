import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('assets', { recursive: true });
const palettes = [
 ['#bed4df','#eaf0ec','#b4c5ce','#819eaf','#496b80'],
 ['#d4ddd8','#f4f0dd','#a9c3c0','#799d9f','#466c77'],
 ['#d3dce3','#f7ebd8','#b9bccb','#8f9cad','#596f87'],
 ['#bcd8dd','#ecf1e9','#a8c6c7','#739b9c','#426b73'],
 ['#d5dcd3','#f6eedc','#b6c5b0','#839e91','#4b756e'],
 ['#d1d8e6','#f2ebec','#b8bfd2','#879bb8','#506c8e'],
];
for (const [i,p] of palettes.entries()) {
 const shift=i*13;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${p[0]}"/><stop offset="1" stop-color="${p[1]}"/></linearGradient><linearGradient id="snow" x2=".7" y2="1"><stop stop-color="#fbfcf5"/><stop offset="1" stop-color="${p[2]}"/></linearGradient><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".07"/></feComponentTransfer><feBlend in="SourceGraphic" mode="multiply"/></filter></defs><g filter="url(#grain)"><path fill="url(#sky)" d="M0 0h640v480H0z"/><circle cx="${480-shift}" cy="${89+i*4}" r="37" fill="${p[1]}" opacity=".8"/><path fill="${p[2]}" d="m0 276 64-80 44 46 48-81 70 80 54-36 79-105 68 98 55-43 81 104 77-76v297H0Z"/><path fill="url(#snow)" d="M0 358 116 177l29 28 82-116 112 169 58-66 122 180 121-115v223H0Z"/><path fill="${p[3]}" d="m227 89 112 169-44-23-17 22-11-66-17 12-23-114Zm-111 88 29 28-29 60-9-30-31 19Zm281 15 122 180-65-37-17-60-14 7Z"/><path fill="#f1f5ef" d="m227 89-62 91 47-17 16 15 22-27Z"/><path fill="${p[3]}" opacity=".7" d="m0 395 81-78 70 49 101-55 104 86 73-43 120 35 91-46v137H0Z"/><path fill="${p[4]}" d="M0 419q91-50 177-11t188 7 275-4v69H0Z"/><path d="M180 480q100-64 169-79t92-55" stroke="#edf3ee" stroke-width="3" opacity=".3" fill="none"/></g></svg>`;
 await writeFile(`assets/alpine-${i+1}.svg`,svg);
}
console.log('Created six original alpine illustrations.');
