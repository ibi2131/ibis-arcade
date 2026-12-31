// Ibi's Arcade: keeps a copy of the site on the phone so bot and same phone games work with no internet.
// The internet copy always wins when it can be reached, so updates show up by themselves.
const BOX='ibi-v1';
const FILES=['./','air-game.js','arena-game.js','arena-rules.js','battle-game.js','battle-rules.js','battleship-game.js','checkers-game.js','chess-game.js','cosmetics.js','duel.js','emotes.js','fighter-game.js','geo-game.js','geo-map.js','geo-places.js','golf-game.js','grid-game.js','ludo-game.js','ludo-rules.js','party-game.js','party-shell.js','pool-game.js','pool-rules.js','race-game.js','race-tracks.js','scribble-game.js','uno-game.js','uno-rules.js','word-game.js','words.js',
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/dist/umd/supabase.js',
  // the chess rules and the chess bot
  'https://cdn.jsdelivr.net/npm/chess.js@0.10.3/chess.js','https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js',
  'https://cdn.jsdelivr.net/npm/cm-chessboard@8.7.0/assets/pieces/standard.svg'];
const OUTSIDE=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
// ?v=3 and ?v=4 are the same file, only the newest copy is kept
const key=url=>{const u=new URL(url,self.location);return u.origin===self.location.origin?u.origin+u.pathname.replace(/\/index\.html$/,'/'):u.href};
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(BOX).then(c=>Promise.allSettled(FILES.map(async f=>{
  const r=await fetch(f,{cache:'reload'});if(r.ok)await c.put(key(f),r)}))))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const req=e.request,u=new URL(req.url);
  // never the database, logins or anything that changes something
  if(req.method!=='GET'||!(u.origin===self.location.origin||OUTSIDE.includes(u.hostname)))return;
  e.respondWith((async()=>{
    const box=await caches.open(BOX),kept=await box.match(key(req.url));
    const live=fetch(req).then(r=>{if(r.ok||r.type==='opaque')e.waitUntil(box.put(key(req.url),r.clone()).catch(()=>{}));return r});
    if(!kept)return live;
    // on a connection that hangs, give up after 8 seconds and use the saved copy
    return Promise.race([live.then(r=>r.ok||r.type==='opaque'?r:kept,()=>kept),new Promise(done=>setTimeout(()=>done(kept),8000))])})())});
