// Ibi's Arcade: the rules of Tank Duel and Bomb Arena. No drawing and no network in here.
// Positions are in tiles: the middle of the top left tile is (0.5, 0.5).
(()=>{
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f'];
const SIZE={tank:[11,15],bomb:[11,13]},MAXP=4;
const FUSE=2.3,FLAME=.55,SUDDEN={tank:60,bomb:55};
const LEVELS={easy:{think:.4,aim:.3,fire:.45,dodge:0,bomb:.45},medium:{think:.16,aim:.12,fire:.75,dodge:.6,bomb:.8},hard:{think:.06,aim:.03,fire:1,dodge:.75,bomb:1}};

const rand=(a,b)=>a+Math.random()*(b-a);
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
const at=(s,x,y)=>x<0||y<0||x>=s.W||y>=s.H?'#':s.grid[y*s.W+x];
const put=(s,x,y,c)=>{s.grid=s.grid.slice(0,y*s.W+x)+c+s.grid.slice(y*s.W+x+1)};
const spawns=s=>[[0,0],[s.W-1,s.H-1],[s.W-1,0],[0,s.H-1]];

// ---------- shared ----------
function create(kind,seats,target){
  const[W,H]=SIZE[kind];
  const s={kind,W,H,target,round:0,t:0,phase:'ready',pt:0,last:null,over:false,grid:'',nextId:1,shells:[],bombs:[],flames:[],ups:[],upAt:6,closed:0,
    players:seats.slice(0,MAXP).map((u,i)=>({seat:i,name:u.name,color:COL[i],bot:u.bot||null,out:false,alive:false,wins:0,kills:0,x:0,y:0,a:0,
      input:{a:null,boost:false,sp:0,ej:0},done:{sp:0,ej:0},think:0}))};
  newRound(s);return s}
function newRound(s){
  s.round++;s.t=0;s.phase='ready';s.pt=1.6;s.shells=[];s.bombs=[];s.flames=[];s.ups=[];s.upAt=5;s.closed=0;
  if(s.kind==='tank')tankMap(s);else bombMap(s);
  const sp=spawns(s);
  for(const p of s.players){const[x,y]=sp[p.seat];
    Object.assign(p,{alive:!p.out,x:x+.5,y:y+.5,a:y?-Math.PI/2:Math.PI/2,cool:0,shield:0,triple:0,fast:0,max:1,range:2,spd:0,path:null,think:rand(0,.3)});
    p.done.sp=p.input.sp;p.input.a=null}}
function remove(s,seat){const p=s.players[seat];if(!p||p.out)return;p.out=true;p.alive=false}
const ranking=s=>s.players.filter(p=>!p.out).sort((a,b)=>b.wins-a.wins||b.kills-a.kills||a.seat-b.seat);
function kill(s,p,by,events){
  p.alive=false;
  if(by&&by!==p){by.kills++;events.push({k:'kill',seat:by.seat,of:p.seat})}else events.push({k:'crash',of:p.seat})}

function step(s,dt){
  if(s.over)return[];
  const events=[];
  if(s.phase==='ready'){if((s.pt-=dt)<=0){s.phase='play';for(const p of s.players)p.done.sp=p.input.sp;events.push({k:'go'})}return events}
  if(s.phase==='end'){
    if((s.pt-=dt)<=0){
      const best=ranking(s),in_=s.players.filter(p=>!p.out);
      if(!best.length||best[0].wins>=s.target||in_.length<2||s.round>=s.target*4+4){s.over=true;events.push({k:'over'})}
      else newRound(s)}
    return events}
  s.t+=dt;
  const live=s.players.filter(p=>p.alive);
  for(const p of live)if(p.bot&&(p.think-=dt)<=0){p.think=LEVELS[p.bot].think;(s.kind==='tank'?tankBot:bombBot)(s,p,LEVELS[p.bot])}
  (s.kind==='tank'?tankStep:bombStep)(s,dt,events);
  // the round is over a moment after one player (or nobody) is left
  const left=s.players.filter(p=>p.alive);
  if(left.length<=1||(s.kind==='tank'&&s.t>SUDDEN.tank)){
    if((s.pt+=dt)>1.1){const w=left.length===1?left[0]:null;if(w)w.wins++;s.last=w?w.seat:null;s.phase='end';s.pt=2.4;events.push({k:'round',seat:s.last})}}
  else s.pt=0;
  return events}

// ---------- walking about on the grid ----------
function search(s,sx,sy,pass,done){ // nearest tile that passes the test, and the way there
  const seen=new Map([[sy*s.W+sx,null]]),q=[[sx,sy,0]];
  for(let i=0;i<q.length;i++){const[x,y,d]=q[i];
    if(done(x,y,d)){const path=[];let k=y*s.W+x;while(seen.get(k)!==null){path.unshift([k%s.W,k/s.W|0]);k=seen.get(k)}return path}
    for(const[dx,dy]of DIRS){const nx=x+dx,ny=y+dy,k=ny*s.W+nx;if(nx<0||ny<0||nx>=s.W||ny>=s.H||seen.has(k)||!pass(nx,ny,d+1))continue;seen.set(k,y*s.W+x);q.push([nx,ny,d+1])}}
  return null}

// ---------- tank duel ----------
function tankMap(s){
  const n=s.W*s.H;
  for(;;){
    const g=Array(n).fill('.');
    for(let i=0;i<Math.ceil(n/2);i++){const r=Math.random(),c=r<.13?'#':r<.3?'x':'.';g[i]=c;g[n-1-i]=c} // same from both ends, so it's fair
    s.grid=g.join('');
    for(const[x,y]of spawns(s))for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(at(s,x+dx,y+dy)!=='#'||x+dx>=0&&y+dy>=0&&x+dx<s.W&&y+dy<s.H)if(x+dx>=0&&y+dy>=0&&x+dx<s.W&&y+dy<s.H)put(s,x+dx,y+dy,'.');
    const open=(x,y)=>at(s,x,y)!=='#';
    if(spawns(s).every(([x,y])=>search(s,0,0,open,(a,b)=>a===x&&b===y)))return}}
const solid=(s,x,y)=>at(s,x,y)!=='.';
function free(s,x,y,r){
  for(let cx=Math.floor(x-r);cx<=Math.floor(x+r);cx++)for(let cy=Math.floor(y-r);cy<=Math.floor(y+r);cy++)
    if(solid(s,cx,cy)&&Math.hypot(x-Math.max(cx,Math.min(x,cx+1)),y-Math.max(cy,Math.min(y,cy+1)))<r)return false;
  return true}
function sight(s,ax,ay,bx,by){
  const d=Math.hypot(bx-ax,by-ay),n=Math.ceil(d*6);
  for(let i=1;i<n;i++)if(solid(s,Math.floor(ax+(bx-ax)*i/n),Math.floor(ay+(by-ay)*i/n)))return false;
  return true}
function shoot(s,p,events){
  if(p.cool>0||s.shells.filter(b=>b.owner===p.seat).length>=(p.triple?6:3))return;
  let a=p.a,best=.19;
  for(const q of s.players){if(q===p||!q.alive)continue;const to=Math.atan2(q.y-p.y,q.x-p.x),off=Math.abs(turn(p.a,to));if(off<best&&sight(s,p.x,p.y,q.x,q.y)){best=off;a=to}} // a little help aiming
  p.cool=.45;
  for(const off of p.triple?[-.25,0,.25]:[0])s.shells.push({id:s.nextId++,owner:p.seat,x:p.x,y:p.y,vx:Math.cos(a+off)*6.2,vy:Math.sin(a+off)*6.2,b:1,age:0});
  if(p.triple)p.triple--;
  events.push({k:'fire',seat:p.seat})}
function tankStep(s,dt,events){
  const live=s.players.filter(p=>p.alive);
  for(const p of live){
    p.cool-=dt;p.fast=Math.max(0,p.fast-dt);
    const want=p.input.a;
    if(want!==null){
      const d=turn(p.a,want);p.a+=Math.max(-10*dt,Math.min(10*dt,d));
      if(Math.abs(d)<1.3&&!(p.bot&&p.still)){const v=(p.fast?3.7:2.6)*dt,nx=p.x+Math.cos(p.a)*v,ny=p.y+Math.sin(p.a)*v;
        const clear=(x,y)=>free(s,x,y,.34)&&!live.some(q=>q!==p&&Math.hypot(q.x-x,q.y-y)<.68&&Math.hypot(q.x-x,q.y-y)<Math.hypot(q.x-p.x,q.y-p.y));
        if(clear(nx,p.y))p.x=nx;if(clear(p.x,ny))p.y=ny}}
    if(p.input.sp!==p.done.sp){p.done.sp=p.input.sp;shoot(s,p,events)}
    for(let i=s.ups.length-1;i>=0;i--){const u=s.ups[i];if(Math.hypot(u.x+.5-p.x,u.y+.5-p.y)<.6){
      if(u.k==='S')p.shield=1;else if(u.k==='T')p.triple=4;else p.fast=7;s.ups.splice(i,1);events.push({k:'up',seat:p.seat})}}}
  const gone=new Set();
  for(const b of s.shells){
    b.age+=dt;
    for(let n=0;n<3&&!gone.has(b.id);n++){
      const h=dt/3,nx=b.x+b.vx*h,ny=b.y+b.vy*h,cx=Math.floor(nx),cy=Math.floor(ny),c=at(s,cx,cy);
      if(c==='x'){put(s,cx,cy,'.');gone.add(b.id);events.push({k:'brick'});break}
      if(c==='#'){if(b.b-->0){if(at(s,cx,Math.floor(b.y))==='#')b.vx=-b.vx;else if(at(s,Math.floor(b.x),cy)==='#')b.vy=-b.vy;else{b.vx=-b.vx;b.vy=-b.vy}}else gone.add(b.id);continue}
      b.x=nx;b.y=ny;
      for(const p of s.players){
        if(!p.alive||(p.seat===b.owner&&b.age<.3)||Math.hypot(p.x-b.x,p.y-b.y)>.42)continue;
        gone.add(b.id);if(p.shield){p.shield=0;events.push({k:'block',of:p.seat})}else kill(s,p,s.players[b.owner],events);break}}
    if(b.age>3.5)gone.add(b.id)}
  for(let i=0;i<s.shells.length;i++)for(let j=i+1;j<s.shells.length;j++){const a=s.shells[i],b=s.shells[j];if(a.owner!==b.owner&&Math.hypot(a.x-b.x,a.y-b.y)<.25){gone.add(a.id);gone.add(b.id)}}
  if(gone.size)s.shells=s.shells.filter(b=>!gone.has(b.id));
  if((s.upAt-=dt)<=0){s.upAt=8;
    if(s.ups.length<2)for(let n=0;n<20;n++){const x=Math.random()*s.W|0,y=Math.random()*s.H|0;if(at(s,x,y)!=='.'||s.players.some(p=>p.alive&&Math.hypot(p.x-x-.5,p.y-y-.5)<2))continue;
      s.ups.push({x,y,k:'STF'[Math.random()*3|0]});break}}}
function tankBot(s,p,L){
  p.still=false;
  if(Math.random()<L.dodge)for(const b of s.shells){
    const dx=p.x-b.x,dy=p.y-b.y,v=Math.hypot(b.vx,b.vy),along=(dx*b.vx+dy*b.vy)/v,side=(dx*b.vy-dy*b.vx)/v;
    if(along>0&&along<3.2&&Math.abs(side)<.65){
      const base=Math.atan2(b.vy,b.vx);
      for(const a of[base-Math.PI/2*(Math.sign(side)||1),base+Math.PI/2*(Math.sign(side)||1)])if(free(s,p.x+Math.cos(a)*.5,p.y+Math.sin(a)*.5,.34)){p.input.a=a;return}}}
  let foe=null,near=1e9;for(const q of s.players){if(q===p||!q.alive)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<near){near=d;foe=q}}
  if(!foe){p.input.a=null;return}
  const x=Math.floor(p.x),y=Math.floor(p.y);
  if(near<7&&sight(s,p.x,p.y,foe.x,foe.y)){
    const to=Math.atan2(foe.y-p.y,foe.x-p.x)+rand(-L.aim,L.aim);p.input.a=to;p.still=near<3.5;
    if(Math.abs(turn(p.a,to))<.2&&Math.random()<L.fire)p.input.sp++;return}
  const up=s.ups.find(u=>Math.abs(u.x-x)+Math.abs(u.y-y)<5),fx=up?up.x:Math.floor(foe.x),fy=up?up.y:Math.floor(foe.y);
  const path=search(s,x,y,(a,b)=>at(s,a,b)!=='#',(a,b)=>a===fx&&b===fy);
  if(!path?.length){p.input.a=Math.atan2(foe.y-p.y,foe.x-p.x);return}
  const[tx,ty]=path[0],to=Math.atan2(ty+.5-p.y,tx+.5-p.x);
  // go to the middle of this tile first if the corner is in the way
  const off=Math.hypot(p.x-x-.5,p.y-y-.5);
  p.input.a=off>.16&&!free(s,p.x+Math.cos(to)*.3,p.y+Math.sin(to)*.3,.34)?Math.atan2(y+.5-p.y,x+.5-p.x):to;
  if(at(s,tx,ty)==='x'){p.input.a=to;p.still=true;if(Math.abs(turn(p.a,to))<.25)p.input.sp++}}

// ---------- bomb arena ----------
function bombMap(s){
  const g=[];
  for(let y=0;y<s.H;y++)for(let x=0;x<s.W;x++){
    const corner=spawns(s).some(([cx,cy])=>Math.abs(cx-x)+Math.abs(cy-y)<=2);
    g.push(x%2&&y%2?'#':!corner&&Math.random()<.68?'x':'.')}
  s.grid=g.join('')}
const bombAt=(s,x,y)=>s.bombs.find(b=>b.x===x&&b.y===y);
const blocked=(s,p,x,y)=>at(s,x,y)!=='.'||(b=>!!b&&!b.pass.includes(p.seat))(bombAt(s,x,y));
function blast(s,x,y,range){ // every tile a bomb here would set alight
  const out=[[x,y]];
  for(const[dx,dy]of DIRS)for(let i=1;i<=range;i++){const nx=x+dx*i,ny=y+dy*i,c=at(s,nx,ny);if(c==='#')break;out.push([nx,ny]);if(c==='x'||bombAt(s,nx,ny))break}
  return out}
function drop(s,p,events){
  const x=Math.floor(p.x),y=Math.floor(p.y);
  if(bombAt(s,x,y)||at(s,x,y)!=='.'||s.bombs.filter(b=>b.owner===p.seat).length>=p.max)return;
  s.bombs.push({x,y,owner:p.seat,fuse:FUSE,range:p.range,pass:s.players.filter(q=>q.alive&&Math.abs(q.x-x-.5)<.85&&Math.abs(q.y-y-.5)<.85).map(q=>q.seat)});
  events.push({k:'fire',seat:p.seat})}
function walk(s,p,dt){
  const a=p.input.a;if(a===null)return;
  const c=Math.cos(a),n=Math.sin(a),horizontal=Math.abs(c)>=Math.abs(n),dir=Math.sign(horizontal?c:n),v=(3+p.spd*.45)*dt;
  const key=horizontal?'x':'y',other=horizontal?'y':'x',cell=Math.floor(p[key]);
  let lane=Math.floor(p[other]);
  const open=l=>!(horizontal?blocked(s,p,cell+dir,l):blocked(s,p,l,cell+dir));
  // near a gap: slide round the corner into it
  if(!open(lane)){const lean=p[other]-lane-.5,l=lane+(Math.sign(lean)||0);if(Math.abs(lean)>.18&&open(l)&&!(horizontal?blocked(s,p,cell,l):blocked(s,p,l,cell)))lane=l}
  const gap=lane+.5-p[other];
  if(Math.abs(gap)>.02){const m=Math.sign(gap)*Math.min(Math.abs(gap),v);p[other]+=m;if(Math.abs(gap)>.3)return}
  let next=p[key]+dir*v;const centre=cell+.5;
  if(!open(lane)&&(dir>0?next>centre:next<centre))next=dir>0?Math.max(p[key],centre):Math.min(p[key],centre);
  p[key]=next;p.a=horizontal?(dir>0?0:Math.PI):dir*Math.PI/2}
function explode(s,b,events){
  s.bombs.splice(s.bombs.indexOf(b),1);
  for(const[x,y]of blast(s,b.x,b.y,b.range)){
    s.flames.push({x,y,t:FLAME,owner:b.owner});
    const other=bombAt(s,x,y);if(other)other.fuse=Math.min(other.fuse,.08);
    const u=s.ups.findIndex(u=>u.x===x&&u.y===y&&s.t-u.t>.7);if(u>=0)s.ups.splice(u,1);
    if(at(s,x,y)==='x'){put(s,x,y,'.');if(Math.random()<.34)s.ups.push({x,y,k:'BRF'[Math.random()*3|0],t:s.t})}}
  events.push({k:'boom'})}
let ring;
function spiral(s){const out=[];let x0=0,y0=0,x1=s.W-1,y1=s.H-1;
  while(x0<=x1&&y0<=y1){for(let x=x0;x<=x1;x++)out.push([x,y0]);for(let y=y0+1;y<=y1;y++)out.push([x1,y]);
    if(y1>y0)for(let x=x1-1;x>=x0;x--)out.push([x,y1]);if(x1>x0)for(let y=y1-1;y>y0;y--)out.push([x0,y]);x0++;y0++;x1--;y1--}
  return out}
function bombStep(s,dt,events){
  const live=s.players.filter(p=>p.alive);
  for(const p of live){
    walk(s,p,dt);
    if(p.input.sp!==p.done.sp){p.done.sp=p.input.sp;drop(s,p,events)}
    for(let i=s.ups.length-1;i>=0;i--){const u=s.ups[i];if(u.x===Math.floor(p.x)&&u.y===Math.floor(p.y)){
      if(u.k==='B')p.max=Math.min(5,p.max+1);else if(u.k==='R')p.range=Math.min(7,p.range+1);else p.spd=Math.min(3,p.spd+1);s.ups.splice(i,1);events.push({k:'up',seat:p.seat})}}}
  // once you've stepped off a bomb you can't walk back through it
  for(const b of s.bombs)b.pass=b.pass.filter(i=>{const q=s.players[i];return Math.abs(q.x-b.x-.5)<.85&&Math.abs(q.y-b.y-.5)<.85});
  for(const f of s.flames)f.t-=dt;
  s.flames=s.flames.filter(f=>f.t>0);
  for(const b of s.bombs)b.fuse-=dt;
  for(let b;(b=s.bombs.find(b=>b.fuse<=0));)explode(s,b,events);
  for(const p of live){const f=s.flames.find(f=>f.x===Math.floor(p.x)&&f.y===Math.floor(p.y));if(f&&p.alive)kill(s,p,s.players[f.owner],events)}
  // too slow: the walls start closing in
  if(s.t>SUDDEN.bomb){ring=spiral(s);
    while(s.closed<ring.length-9&&s.t-SUDDEN.bomb>s.closed*.3){const[x,y]=ring[s.closed++];put(s,x,y,'#');
      s.ups=s.ups.filter(u=>u.x!==x||u.y!==y);s.bombs=s.bombs.filter(b=>b.x!==x||b.y!==y);
      for(const p of live)if(p.alive&&Math.floor(p.x)===x&&Math.floor(p.y)===y)kill(s,p,null,events)}
    if(s.t>SUDDEN.bomb+45)for(const p of live)if(p.alive)kill(s,p,null,events)}}
// how soon each tile will be on fire
function danger(s,extra){
  const d=new Map(),bombs=extra?[...s.bombs,extra]:s.bombs;
  for(const f of s.flames)d.set(f.y*s.W+f.x,0);
  for(const b of [...bombs].sort((a,b)=>a.fuse-b.fuse)){const soon=Math.min(b.fuse,d.get(b.y*s.W+b.x)??9);
    for(const[x,y]of blast(s,b.x,b.y,b.range)){const k=y*s.W+x;d.set(k,Math.min(soon,d.get(k)??9))}}
  return d}
function bombBot(s,p,L){
  const x=Math.floor(p.x),y=Math.floor(p.y),d=danger(s),speed=3+p.spd*.45;
  const open=(a,b)=>!blocked(s,p,a,b)&&!s.flames.some(f=>f.x===a&&f.y===b);
  const goto=path=>{if(!path?.length){p.input.a=Math.hypot(p.x-x-.5,p.y-y-.5)>.12?Math.atan2(y+.5-p.y,x+.5-p.x):null;return}
    const[tx,ty]=path[0];p.input.a=Math.atan2(ty+.5-p.y,tx+.5-p.x)};
  if(d.has(y*s.W+x))return goto(search(s,x,y,open,(a,b)=>!d.has(b*s.W+a)));
  const safe=(a,b)=>open(a,b)&&!d.has(b*s.W+a);
  const foes=s.players.filter(q=>q!==p&&q.alive);
  const worth=(a,b)=>{const tiles=blast(s,a,b,p.range);
    return tiles.some(([tx,ty])=>at(s,tx,ty)==='x')||foes.some(q=>tiles.some(([tx,ty])=>Math.floor(q.x)===tx&&Math.floor(q.y)===ty))};
  if(!bombAt(s,x,y)&&s.bombs.filter(b=>b.owner===p.seat).length<p.max&&worth(x,y)&&Math.random()<L.bomb){
    const next=danger(s,{x,y,range:p.range,fuse:FUSE});
    const out=search(s,x,y,(a,b)=>open(a,b)&&(d.get(b*s.W+a)??9)>1,(a,b)=>!next.has(b*s.W+a));
    if(out&&out.length<(FUSE-.6)*speed){p.input.sp++;return goto(out)}}
  if(s.t>SUDDEN.bomb-4){ // head for the middle before the walls arrive
    const cx=s.W>>1,cy=s.H>>1,in_=search(s,x,y,safe,(a,b)=>Math.abs(a-cx)+Math.abs(b-cy)<=2);if(in_)return goto(in_)}
  const path=search(s,x,y,safe,(a,b)=>s.ups.some(u=>u.x===a&&u.y===b))||search(s,x,y,safe,(a,b)=>worth(a,b))
    ||(foes.length?search(s,x,y,safe,(a,b,n)=>Math.abs(a-Math.floor(foes[0].x))+Math.abs(b-Math.floor(foes[0].y))<=2):null);
  goto(path)}

// ---------- what the host sends to the other phones ----------
const r2=v=>Math.round(v*100)/100;
function snapshot(s){
  return{t:r2(s.t),o:s.over?1:0,ph:s.phase,pt:r2(s.pt),r:s.round,l:s.last,g:s.grid,u:s.ups.map(u=>[u.x,u.y,u.k]),
    p:s.players.map(p=>[p.alive?1:0,p.out?1:0,p.wins,p.kills,r2(p.x),r2(p.y),r2(p.a),p.shield,p.triple,p.fast>0?1:0,p.max,p.range,p.spd]),
    s:s.shells.map(b=>[b.id,b.owner,r2(b.x),r2(b.y),r2(b.vx),r2(b.vy)]),b:s.bombs.map(b=>[b.x,b.y,b.owner,r2(b.fuse),b.pass]),f:s.flames.map(f=>[f.x,f.y,r2(f.t)])}}
function apply(s,d){
  if(!d||!Array.isArray(d.p)||typeof d.g!=='string')return;
  const fresh=d.r!==s.round;
  Object.assign(s,{t:+d.t,over:!!d.o,phase:d.ph,pt:+d.pt,round:d.r,last:d.l,grid:d.g});
  s.ups=d.u.map(([x,y,k])=>({x,y,k}));
  s.shells=d.s.map(([id,owner,x,y,vx,vy])=>({id,owner,x,y,vx,vy}));
  s.bombs=d.b.map(([x,y,owner,fuse,pass])=>({x,y,owner,fuse,pass}));
  s.flames=d.f.map(([x,y,t])=>({x,y,t}));
  d.p.forEach((v,i)=>{const p=s.players[i];if(!p)return;const[alive,out,wins,kills,x,y,a,shield,triple,fast,max,range,spd]=v;
    const jump=fresh||!p.alive||Math.hypot(x-p.x,y-p.y)>1.5;
    Object.assign(p,{alive:!!alive,out:!!out,wins,kills,a,shield,triple,fast,max,range,spd,tx:x,ty:y});if(jump){p.x=x;p.y=y}})}
// between two messages from the host, keep everything moving smoothly
function glide(s,dt){
  const k=Math.min(1,dt*14);
  for(const p of s.players)if(p.tx!==undefined){p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}
  for(const b of s.shells){b.x+=b.vx*dt;b.y+=b.vy*dt}
  for(const b of s.bombs)b.fuse-=dt;
  for(const f of s.flames)f.t-=dt;
  s.flames=s.flames.filter(f=>f.t>0)}
// a watching phone starts with nothing until the host has spoken
function blank(s){s.grid='.'.repeat(s.W*s.H);s.shells=[];s.bombs=[];s.flames=[];s.ups=[];s.round=0;for(const p of s.players)p.alive=false}

const make=kind=>({COL,MAXP,create:(_,seats,target)=>create(kind,seats,target),step,remove,ranking,snapshot,apply,glide,blank});
const api={tank:make('tank'),bomb:make('bomb'),FUSE};
if(typeof module!=='undefined')module.exports=api;else window.IbiBattleRules=api;
})();
