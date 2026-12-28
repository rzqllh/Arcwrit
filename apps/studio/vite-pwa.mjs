import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
export const offlinePlugin={
 name:'studio-offline',
 apply:'build',
 closeBundle(){
  const root='dist', files=['/index.html','/manifest.webmanifest','/studio-icon.svg',...readdirSync(join(root,'assets')).map(x=>'/assets/'+x)]
  const hash=createHash('sha256')
  for(const f of files)hash.update(readFileSync(join(root,f)))
  const cache='arcwrit-studio-'+hash.digest('hex').slice(0,16)
  writeFileSync(join(root,'sw.js'),`const CACHE=${JSON.stringify(cache)},FILES=${JSON.stringify(files)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('arcwrit-studio-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
if(event.request.mode==='navigate')event.respondWith(caches.open(CACHE).then(cache=>cache.match('/index.html')).then(hit=>hit||fetch(event.request)));
else if(FILES.includes(url.pathname))event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.pathname)).then(hit=>hit||fetch(event.request)));});
`)
 }
}
