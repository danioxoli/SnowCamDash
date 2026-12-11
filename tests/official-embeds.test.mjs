import test from 'node:test';
import assert from 'node:assert/strict';
import { officialImageMarkup } from '../src/official-embeds.js';
const view={kind:'image',url:'https://embed.skylinewebcams.com/img/3717.jpg',officialEmbed:{href:'https://www.skylinewebcams.com/en/webcam/italia/lombardia/sondrio/livigno.html',title:'Livigno'}};
view.officialEmbed.html=`<a href="${view.officialEmbed.href}" target="_blank"><img src="${view.url}" alt="Livigno"></a>`;
test('official embed remains unchanged and rejects modified or injected markup',()=>{
 assert.equal(officialImageMarkup(view),view.officialEmbed.html);
 for(const field of ['href','title','html'])assert.throws(()=>officialImageMarkup({...view,officialEmbed:{...view.officialEmbed,[field]:view.officialEmbed[field]+'" onclick="alert(1)'}}));
 assert.throws(()=>officialImageMarkup({...view,url:'https://evil.test/image.jpg'}));
 assert.throws(()=>officialImageMarkup({...view,kind:'webcam'}));
 assert.equal(officialImageMarkup({kind:'image'}),null);
});
