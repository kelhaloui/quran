/* Recitation streams from the reciter’s providers. Guide MP3s are fetched separately. */
const CACHE = 'star-journey-v2-2.1.0-01';
const files = ['./','./icon.svg','./app.js','./plan.js','./recite.js','./colours.js','./style.css','./scenes.js','./verses.js','./manifest.webmanifest','./nunito.woff2','./quran.woff2','./NOTICE.txt','./OFL-Amiri.txt','./OFL-Nunito.txt'];
const urls = files.map(file => new URL(file,self.registration.scope).href);
self.addEventListener('install',event=>event.waitUntil(
  caches.open(CACHE).then(cache=>cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())
));
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(key=>(key.startsWith('star-journey-v1-') || key.startsWith('star-journey-v2-')) && key !== CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET')return;
 const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 url.search='';
 const key=url.href===new URL('index.html',self.registration.scope).href?urls[0]:url.href;
 if(!urls.includes(key))return;
 event.respondWith(caches.open(CACHE).then(cache=>cache.match(key)).then(hit=>hit||fetch(req)));
});
