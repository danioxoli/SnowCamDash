// Only the documented Skyline image-and-link format is accepted, never arbitrary HTML.
export function officialImageMarkup(view) {
  const embed=view?.officialEmbed;
  if (!embed) return null;
  if (view.kind!=='image' || !/^https:\/\/embed\.skylinewebcams\.com\/img\/\d+\.jpg$/.test(view.url)) throw new Error('Invalid official image');
  if(typeof embed.href!=='string'||/["<>]/.test(embed.href)) throw new Error('Invalid official source link');
  const href=new URL(embed.href);
  if(href.origin!=='https://www.skylinewebcams.com'||href.username||href.password||!href.pathname.startsWith('/en/webcam/')||!href.pathname.endsWith('.html')) throw new Error('Invalid official source link');
  if(typeof embed.title!=='string'||/["<>]/.test(embed.title)) throw new Error('Invalid official image title');
  const expected=`<a href="${embed.href}" target="_blank"><img src="${view.url}" alt="${embed.title}"></a>`;
  if(embed.html!==expected)throw new Error('Official embed markup was modified');
  return embed.html;
}
