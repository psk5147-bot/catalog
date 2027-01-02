// 카달로그 앱 서비스 워커. 저장하는 것은 화면 파일과 암호화된 자료뿐이다(열쇠·주소는 저장하지 않는다).
const VER='78d61f6b2d',SHELL='cat-shell-v1',DATA='cat-data-v1',MAX=700;
const SCOPE=new URL(self.registration.scope).pathname,DREPO=new RegExp('^'+SCOPE.replace(/\/$/,'')+'-d\\d+/d/');   // 자료 묶음 저장소(/catalog-d1/d/...)
// 깔릴 때 화면 파일과 글꼴을 미리 저장한다(처음 한 번 연 직후에 인터넷이 끊겨도 앱이 뜨게). 저장 이름은 아래 netFirst 가 찾는 것과 같다. 못 받아도 설치는 된다
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil((async()=>{try{const c=await caches.open(SHELL);await Promise.all(['','GmarketSansBold.woff2'].map(async f=>{const key=location.origin+SCOPE+f,r=await fetch(key,{cache:'no-cache'});if(r.ok)await c.put(key,r)}))}catch(x){}})())});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('cat-')&&k!==SHELL&&k!==DATA)await caches.delete(k);await self.clients.claim()})()));
let puts=0;
async function trim(){if(++puts%25)return;const c=await caches.open(DATA),ks=await c.keys();for(let i=0;i<ks.length-MAX;i++)await c.delete(ks[i])}
async function cacheFirst(req,key){
 const c=await caches.open(DATA),m=await c.match(key);if(m)return m;
 const r=await fetch(req);if(r.ok)c.put(key,r.clone()).then(trim).catch(()=>{});return r}
async function netFirst(req,key,rel){
 const c=await caches.open(SHELL);
 // 화면 파일은 서버에 새 판이 있는지 매번 물어본다(no-cache). 깃허브 페이지가 받은 파일을 10분 동안 그대로 써도 된다고 알려 주기 때문에, 그냥 받으면 올린 뒤에도 옛 화면이 열릴 수 있다
 const net=(async()=>{let r=await fetch(key,{cache:'no-cache'});if(r.redirected&&req.mode==='navigate')r=await fetch(req);if(r.ok)await c.put(key,r.clone()).catch(()=>{});else if(r.status===404&&rel.startsWith('k/'))await c.delete(key);return r})();
 const slow=new Promise(res=>setTimeout(async()=>res(await c.match(key)),6000));   // 인터넷이 아주 느리면 저장해 둔 것으로
 try{const first=await Promise.race([net,slow]);if(first)return first;return await net}
 catch(e){const m=await c.match(key);if(m)return m;throw e}}
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
 if(u.origin!==location.origin)return;const key=u.origin+u.pathname;   // 주소 뒤 # 부분(열쇠)은 저장 이름에 넣지 않는다
 if(DREPO.test(u.pathname)){e.respondWith(cacheFirst(req,key));return}
 if(!u.pathname.startsWith(SCOPE))return;
 const rel=u.pathname.slice(SCOPE.length);
 e.respondWith(rel.startsWith('d/')?cacheFirst(req,key):netFirst(req,key,rel))});
