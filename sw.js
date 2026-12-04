/* Ghar Kharcha — offline helper (service worker).
   Keeps the app and its Earth pictures on the phone so it opens with no internet. The family's data never passes through here:
   the server (Supabase) and the live clouds go straight to the network. */
const V='gk-app-7559d639d562';          // changes with every new version of the app
const TEXC='gk-tex-1';               // the Earth pictures: kept across app updates (bump only when the pictures change)
const SHELL=['./','config.js','vendor/supabase.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
const TEX=['tex/day.jpg','tex/nrm.jpg','tex/data.jpg','tex/sky.bin','tex/mw.jpg'];
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(V);await c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})));
  /* the Earth pictures only on the very first install (so it works offline at once); an update doesn't wait for them —
     the app asks for any new picture itself and it is kept then */
  const t=await caches.open(TEXC);if(!(await t.match('tex/day.jpg')))for(const u of TEX){try{if(!(await t.match(u)))await t.add(u)}catch(err){}}
  await self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if((k.startsWith('gk-app-')&&k!==V)||(k.startsWith('gk-tex-')&&k!==TEXC))await caches.delete(k);
  if(self.registration.navigationPreload)try{await self.registration.navigationPreload.disable()}catch(err){}
  await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin!==self.location.origin)return;
  if(u.pathname.endsWith('/version.json'))return;      // which version is current: always the server's answer
  /* the app itself: from the phone at once (new versions arrive in the background and load the next time) */
  if(r.mode==='navigate'){e.respondWith((async()=>{const c=await caches.open(V);return(await c.match('./'))||fetch(r).catch(()=>new Response('<h1>Offline</h1><p>Open the app once with internet first.</p>',{headers:{'content-type':'text/html'}}))})());return}
  /* Earth pictures: kept forever once fetched (the 8K detail too) */
  if(u.pathname.includes('/tex/')){e.respondWith((async()=>{const c=await caches.open(TEXC),hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;
    const res=await fetch(r);if(res.ok)c.put(r,res.clone()).catch(()=>{});return res})());return}
  /* everything else of the app: the kept copy, else the network */
  e.respondWith((async()=>{const c=await caches.open(V),hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;
    try{const res=await fetch(r);if(res.ok&&res.type==='basic')c.put(r,res.clone()).catch(()=>{});return res}catch(err){return new Response('',{status:504})}})())});

// test change
