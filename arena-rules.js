// Ibi's Arcade: the rules of Snake Arena and Cell Arena. No drawing and no network in here.
(()=>{
const TAU=Math.PI*2,RESPAWN=3,MAXP=8;
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f','#b98cff','#ff9a3c','#ff7ac8','#e8ecf5'];
const WORLD={snake:1100,cell:1150};
// snake
const SPEED=165,FAST=300,TURN=3.6,START=110,PER=7,GAP=8,SFOOD=230;
// cell
const CMASS=20,CFOOD=330,VIRUSES=12,VMASS=100,CELLS=8;
const LEVELS={easy:{think:.45,see:260,probe:70,sharp:false},medium:{think:.18,see:420,probe:120,sharp:false},hard:{think:.07,see:620,probe:170,sharp:true}};

const rand=(a,b)=>a+Math.random()*(b-a);
const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const inCircle=r=>{const a=Math.random()*TAU,d=Math.sqrt(Math.random())*r;return[Math.cos(a)*d,Math.sin(a)*d]};
const radius=m=>4*Math.sqrt(m);
const snakeLength=food=>START+food*PER;
const snakeWidth=len=>Math.min(20,11+len/170);
const cellSpeed=m=>225*Math.pow(m/CMASS,-.27);

const W={snake:{},cell:{}};

// ---------- shared ----------
function create(kind,seats,minutes){
  const s={kind,R:WORLD[kind],t:0,len:minutes*60,food:[],nextId:1,nextCell:1,gone:[],viruses:[],over:false,
    players:seats.map((u,i)=>({seat:i,name:u.name,color:COL[i%COL.length],bot:u.bot||null,out:false,alive:false,wait:0,score:0,kills:0,
      input:{a:null,boost:false,sp:0,ej:0},done:{sp:0,ej:0},think:0,x:0,y:0,a:0,food:0,path:[],cells:[]}))};
  if(kind==='cell')for(let i=0;i<VIRUSES;i++){const[x,y]=inCircle(s.R-90);s.viruses.push([Math.round(x),Math.round(y)])}
  while(s.food.length<(kind==='snake'?SFOOD:CFOOD))addFood(s);
  for(const p of s.players)spawn(s,p);
  return s}
function addFood(s,x,y,v=s.kind==='cell'?2:1,c){
  if(x===undefined)[x,y]=inCircle(s.R-30);
  const f={id:s.nextId++,x:Math.round(x),y:Math.round(y),v,c:c??(Math.random()*COL.length|0)};s.food.push(f);return f}
function eatFood(s,i){s.gone.push({id:s.food[i].id,t:s.t});s.food.splice(i,1)}

// the spot furthest from everyone out of a handful of tries
function safeSpot(s,p){
  let best=null,far=-1;
  for(let n=0;n<14;n++){
    const[x,y]=inCircle(s.R-260);let near=1e9;
    for(const q of s.players){if(q===p||!q.alive)continue;
      if(s.kind==='snake')for(let i=0;i<q.path.length;i+=6)near=Math.min(near,Math.hypot(q.path[i][0]-x,q.path[i][1]-y));
      else for(const c of q.cells)near=Math.min(near,Math.hypot(c.x-x,c.y-y)-radius(c.m))}
    if(s.kind==='cell')for(const[vx,vy]of s.viruses)near=Math.min(near,Math.hypot(vx-x,vy-y));
    if(near>far){far=near;best=[x,y]}}
  return best}
function spawn(s,p){
  const[x,y]=safeSpot(s,p),a=Math.atan2(-y,-x);
  p.alive=true;p.wait=0;p.a=a;p.x=x;p.y=y;p.food=0;p.input.a=a;p.input.boost=false;p.burn=0;p.safe=s.t+2;
  if(s.kind==='snake'){p.path=[];for(let i=0;i<=START/GAP;i++)p.path.push([x-Math.cos(a)*i*GAP,y-Math.sin(a)*i*GAP])}
  else p.cells=[{id:s.nextCell++,x,y,m:CMASS,vx:0,vy:0,merge:0}]}
function die(s,p){p.alive=false;p.wait=RESPAWN;p.cells=[];p.path=[]}
function remove(s,seat){const p=s.players[seat];if(!p||p.out)return;if(p.alive)die(s,p);p.out=true}

function step(s,dt){
  if(s.over)return[];
  const events=[];s.t+=dt;
  for(const p of s.players){
    if(p.out)continue;
    if(!p.alive){if((p.wait-=dt)<=0){spawn(s,p);events.push({k:'spawn',seat:p.seat})}continue}
    if(p.bot&&(p.think-=dt)<=0){p.think=LEVELS[p.bot].think;W[s.kind].bot(s,p,LEVELS[p.bot])}}
  W[s.kind].step(s,dt,events);
  while(s.food.length<(s.kind==='snake'?SFOOD:CFOOD))addFood(s);
  while(s.gone.length&&s.gone[0].t<s.t-1.5)s.gone.shift();
  if(s.t>=s.len){s.t=s.len;s.over=true;events.push({k:'over'})}
  return events}
const ranking=s=>s.players.filter(p=>!p.out).sort((a,b)=>b.score-a.score||b.kills-a.kills||a.seat-b.seat);

// ---------- snake ----------
function killSnake(s,p,by,events){
  const body=p.path,value=Math.max(6,Math.round(p.food*.6)),n=Math.min(40,Math.max(6,Math.round(value/3)));
  for(let i=0;i<n;i++){const q=body[Math.floor(i*(body.length-1)/n)];addFood(s,q[0]+rand(-9,9),q[1]+rand(-9,9),Math.max(1,Math.round(value/n)),p.seat)}
  if(s.food.length>SFOOD+200)s.food.splice(0,s.food.length-SFOOD-200);
  die(s,p);
  if(by&&by!==p){by.kills++;events.push({k:'kill',seat:by.seat,of:p.seat})}else events.push({k:'crash',of:p.seat})}

W.snake.step=(s,dt,events)=>{
  const live=s.players.filter(p=>p.alive);
  for(const p of live){
    if(p.input.a!==null){const d=turn(p.a,p.input.a);p.a+=Math.max(-TURN*dt,Math.min(TURN*dt,d))}
    const fast=p.input.boost&&p.food>3,v=fast?FAST:SPEED;p.fast=fast;
    p.x+=Math.cos(p.a)*v*dt;p.y+=Math.sin(p.a)*v*dt;
    // boosting burns length and leaves it behind
    if(fast&&(p.burn+=dt)>.22){p.burn=0;p.food-=1;const t=p.path[p.path.length-1];addFood(s,t[0],t[1],1,p.seat)}
    const head=p.path[0],next=p.path[1];
    if(!next||Math.hypot(p.x-next[0],p.y-next[1])>=GAP)p.path.unshift([p.x,p.y]);else{head[0]=p.x;head[1]=p.y}
    const want=Math.ceil(snakeLength(p.food)/GAP)+1;if(p.path.length>want)p.path.length=want;
    const w=snakeWidth(snakeLength(p.food));
    for(let i=s.food.length-1;i>=0;i--){const f=s.food[i];if(Math.abs(f.x-p.x)<w+14&&Math.abs(f.y-p.y)<w+14&&Math.hypot(f.x-p.x,f.y-p.y)<w+9){p.food+=f.v;eatFood(s,i)}}
    p.score=Math.max(p.score,Math.round(p.food))}
  const dead=[];
  for(const p of live){
    const w=snakeWidth(snakeLength(p.food));
    if(Math.hypot(p.x,p.y)>s.R-w*.5){dead.push([p,null]);continue}
    if(s.t<p.safe)continue;
    for(const q of live){
      if(q===p||s.t<q.safe)continue;
      const reach=w*.6+snakeWidth(snakeLength(q.food))*.75;
      if(q.path.some(([x,y])=>Math.abs(x-p.x)<reach&&Math.abs(y-p.y)<reach&&Math.hypot(x-p.x,y-p.y)<reach)){dead.push([p,q]);break}}}
  for(const[p,by]of dead)if(p.alive)killSnake(s,p,by,events)};

// how much room there is going a certain way: 1 is clear
function clear(s,p,a,far){
  for(let d=25;d<=far;d+=22){
    const x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;
    if(Math.hypot(x,y)>s.R-30)return d/far*.9;
    for(const q of s.players){if(q===p||!q.alive)continue;
      for(let i=0;i<q.path.length;i+=2){const b=q.path[i];if(Math.abs(b[0]-x)<28&&Math.abs(b[1]-y)<28)return(d-25)/far*.9}}}
  return 1}
W.snake.bot=(s,p,L)=>{
  let goal=null,best=0;
  for(const f of s.food){const d=Math.hypot(f.x-p.x,f.y-p.y);if(d>L.see)continue;
    const off=Math.abs(turn(p.a,Math.atan2(f.y-p.y,f.x-p.x)));
    if(d<95&&off>.8)continue; // too tight to turn onto: going for it just means circling it
    const score=(f.v+.5)/(d+60)*(1-off/6);if(score>best){best=score;goal=f}}
  let want=goal?Math.atan2(goal.y-p.y,goal.x-p.x):p.a+rand(-.5,.5);
  if(Math.hypot(p.x,p.y)>s.R-200)want=Math.atan2(-p.y,-p.x);
  let boost=false;
  if(L.sharp&&p.food>25){ // cut across in front of a nearby snake
    for(const q of s.players){if(q===p||!q.alive)continue;
      const tx=q.x+Math.cos(q.a)*110,ty=q.y+Math.sin(q.a)*110,d=Math.hypot(tx-p.x,ty-p.y);
      if(d<230){want=Math.atan2(ty-p.y,tx-p.x);boost=d>60;break}}}
  let pick=want,top=-1e9;
  for(const off of[0,.45,-.45,.95,-.95,1.6,-1.6,2.5,-2.5]){
    const a=want+off,score=clear(s,p,a,L.probe)*10-Math.abs(off);if(score>top){top=score;pick=a}}
  p.input.a=pick;p.input.boost=boost&&clear(s,p,pick,L.probe)===1};

// ---------- cell ----------
const mass=p=>p.cells.reduce((n,c)=>n+c.m,0);
const centre=p=>{const t=mass(p)||1;return[p.cells.reduce((n,c)=>n+c.x*c.m,0)/t,p.cells.reduce((n,c)=>n+c.y*c.m,0)/t]};

function split(s,p){
  const a=p.input.a??p.a;
  for(const c of [...p.cells].sort((x,y)=>y.m-x.m)){
    if(p.cells.length>=CELLS)break;if(c.m<36)continue;
    c.m/=2;c.merge=s.t+10;
    p.cells.push({id:s.nextCell++,x:c.x+Math.cos(a)*radius(c.m),y:c.y+Math.sin(a)*radius(c.m),m:c.m,vx:Math.cos(a)*620,vy:Math.sin(a)*620,merge:s.t+10})}}
function eject(s,p){
  const a=p.input.a??p.a;
  for(const c of p.cells){if(c.m<36)continue;c.m-=14;
    const f=addFood(s,c.x+Math.cos(a)*(radius(c.m)+12),c.y+Math.sin(a)*(radius(c.m)+12),12,p.seat);f.vx=Math.cos(a)*520;f.vy=Math.sin(a)*520}}
function pop(s,p,c){
  const pieces=Math.min(CELLS-p.cells.length+1,6);if(pieces<2)return;
  const each=c.m/pieces;c.m=each;c.merge=s.t+10;
  for(let i=1;i<pieces;i++){const a=TAU*i/pieces+Math.random();p.cells.push({id:s.nextCell++,x:c.x,y:c.y,m:each,vx:Math.cos(a)*430,vy:Math.sin(a)*430,merge:s.t+10})}}

W.cell.step=(s,dt,events)=>{
  const live=s.players.filter(p=>p.alive),drag=Math.exp(-4*dt);
  const keep=c=>{const d=Math.hypot(c.x,c.y),max=s.R-radius(c.m)*.6;if(d>max){c.x*=max/d;c.y*=max/d}};
  for(const f of s.food)if(f.vx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=drag;f.vy*=drag;const d=Math.hypot(f.x,f.y);if(d>s.R-12){f.x*=(s.R-12)/d;f.y*=(s.R-12)/d}if(Math.hypot(f.vx,f.vy)<15){f.vx=0;f.vy=0}}
  for(const p of live){
    if(p.input.sp>p.done.sp){p.done.sp=p.input.sp;split(s,p)}
    if(p.input.ej>p.done.ej){p.done.ej=p.input.ej;eject(s,p)}
    if(p.input.a!==null)p.a=p.input.a;
    const[cx,cy]=centre(p);
    for(const c of p.cells){
      const v=p.input.a===null?0:cellSpeed(c.m);
      c.x+=(Math.cos(p.a)*v+c.vx)*dt;c.y+=(Math.sin(p.a)*v+c.vy)*dt;c.vx*=drag;c.vy*=drag;
      const d=Math.hypot(cx-c.x,cy-c.y);if(d>1){const pull=Math.min(d,(s.t>c.merge?110:45)*dt);c.x+=(cx-c.x)/d*pull;c.y+=(cy-c.y)/d*pull}
      if(c.m>120)c.m-=c.m*.0025*dt;
      keep(c)}
    for(let i=0;i<p.cells.length;i++)for(let j=i+1;j<p.cells.length;j++){
      const a=p.cells[i],b=p.cells[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||.01,sum=radius(a.m)+radius(b.m);
      if(s.t>a.merge&&s.t>b.merge){if(d<Math.max(radius(a.m),radius(b.m))){a.x=(a.x*a.m+b.x*b.m)/(a.m+b.m);a.y=(a.y*a.m+b.y*b.m)/(a.m+b.m);a.m+=b.m;p.cells.splice(j--,1)}}
      else if(d<sum&&Math.hypot(a.vx-b.vx,a.vy-b.vy)<260){const push=(sum-d)/2;a.x-=dx/d*push;a.y-=dy/d*push;b.x+=dx/d*push;b.y+=dy/d*push}}
    for(const c of p.cells){
      const r=radius(c.m);
      for(let i=s.food.length-1;i>=0;i--){const f=s.food[i];
        if(Math.abs(f.x-c.x)<r&&Math.abs(f.y-c.y)<r&&Math.hypot(f.x-c.x,f.y-c.y)<r&&!(f.vx&&f.c===p.seat&&f.v>1)){c.m+=f.v;eatFood(s,i)}}}
    for(const c of [...p.cells])if(c.m>VMASS*1.3)for(const v of s.viruses)if(Math.hypot(v[0]-c.x,v[1]-c.y)<radius(c.m)-radius(VMASS)*.4){
      c.m+=15;pop(s,p,c);const[x,y]=inCircle(s.R-90);v[0]=Math.round(x);v[1]=Math.round(y);events.push({k:'pop',seat:p.seat});break}}
  // bigger cells swallow smaller ones
  const all=[];for(const p of live)for(const c of p.cells)all.push({p,c});
  all.sort((a,b)=>b.c.m-a.c.m);const eaten=new Set();
  for(let i=0;i<all.length;i++){const big=all[i];if(eaten.has(big.c))continue;
    for(let j=i+1;j<all.length;j++){const small=all[j];
      if(small.p===big.p||eaten.has(small.c)||s.t<small.p.safe||s.t<big.p.safe||big.c.m<small.c.m*1.2)continue;
      if(Math.hypot(big.c.x-small.c.x,big.c.y-small.c.y)<radius(big.c.m)-radius(small.c.m)*.4){
        big.c.m+=small.c.m;eaten.add(small.c);small.p.cells.splice(small.p.cells.indexOf(small.c),1);
        if(!small.p.cells.length){die(s,small.p);big.p.kills++;events.push({k:'kill',seat:big.p.seat,of:small.p.seat})}
        else events.push({k:'bite',seat:big.p.seat,of:small.p.seat})}}}
  for(const p of live)if(p.alive){p.score=Math.max(p.score,Math.round(mass(p)));[p.x,p.y]=centre(p)}};

W.cell.bot=(s,p,L)=>{
  const[x,y]=centre(p),big=Math.max(...p.cells.map(c=>c.m));
  let vx=0,vy=0,danger=false,prey=null,best=0;
  for(const q of s.players){if(q===p||!q.alive)continue;
    for(const c of q.cells){const d=Math.hypot(c.x-x,c.y-y)||1;
      if(c.m>big*1.15){const gap=d-radius(c.m);if(gap<L.see*.55){const w=(L.see*.55-gap+40)/100;vx-=(c.x-x)/d*w*w;vy-=(c.y-y)/d*w*w;danger=true}}
      else if(big>c.m*1.25&&d<L.see*1.2){const score=c.m*4/(d+80);if(score>best){best=score;prey={c,d}}}}}
  if(!danger){
    if(prey&&(L!==LEVELS.easy||prey.d<200)){vx=prey.c.x-x;vy=prey.c.y-y;
      if(L!==LEVELS.easy&&p.cells.length<(L.sharp?5:3)&&big/2>prey.c.m*1.25&&prey.d<260&&prey.d>radius(big)*.6&&s.t>(p.splitAt||0)){p.splitAt=s.t+(L.sharp?6:12);p.input.sp++}}
    else{let goal=null,top=0;for(const f of s.food){const d=Math.hypot(f.x-x,f.y-y);if(d>L.see)continue;const score=f.v/(d+40);if(score>top){top=score;goal=f}}
      if(goal){vx=goal.x-x;vy=goal.y-y}else{vx=-x+rand(-200,200);vy=-y+rand(-200,200)}}}
  const n=Math.hypot(vx,vy)||1;vx/=n;vy/=n;
  if(big>VMASS*1.3)for(const[ax,ay]of s.viruses){const d=Math.hypot(ax-x,ay-y)||1;if(d<radius(big)+90){vx-=(ax-x)/d*1.4;vy-=(ay-y)/d*1.4}}
  // don't get pinned against the edge
  const out=Math.hypot(x,y);if(out>s.R-220){const k=(out-(s.R-220))/110;vx-=x/out*k;vy-=y/out*k}
  p.input.a=Math.atan2(vy,vx)};

// ---------- what the host sends to the other phones ----------
const r1=v=>Math.round(v*10)/10;
function snapshot(s,full){
  const d={t:Math.round(s.t*100)/100,o:s.over?1:0,p:s.players.map(p=>{
    const base=[p.alive?1:0,p.out?1:0,p.score,p.kills,p.alive?0:r1(p.wait)];
    if(s.kind==='snake')return base.concat(r1(p.x),r1(p.y),Math.round(p.a*100)/100,Math.round(p.food),p.fast?1:0,s.t<p.safe?1:0);
    return base.concat(s.t<p.safe?1:0,[p.cells.flatMap(c=>[c.id,Math.round(c.x),Math.round(c.y),Math.round(c.m)])])}),
    g:s.gone.map(g=>g.id),n:s.food.filter(f=>f.vx||s.kind==='snake'&&f.id>s.nextId-25).map(f=>[f.id,Math.round(f.x),Math.round(f.y),f.v,f.c])};
  if(full){d.f=s.food.flatMap(f=>[f.id,Math.round(f.x),Math.round(f.y),f.v,f.c]);d.v=s.viruses;
    if(s.kind==='snake')d.b=s.players.map(p=>p.path.filter((_,i)=>i%3===0||i===p.path.length-1).flatMap(q=>[Math.round(q[0]),Math.round(q[1])]))}
  return d}
function apply(s,d){
  if(!d||!Array.isArray(d.p))return;
  s.t=+d.t||0;s.over=!!d.o;
  if(Array.isArray(d.f)){s.food=[];for(let i=0;i<d.f.length;i+=5)s.food.push({id:d.f[i],x:d.f[i+1],y:d.f[i+2],v:d.f[i+3],c:d.f[i+4]})}
  if(Array.isArray(d.v))s.viruses=d.v;
  const have=new Map(s.food.map(f=>[f.id,f]));
  for(const[id,x,y,v,c]of d.n||[]){const f=have.get(id);if(f){f.x=x;f.y=y}else s.food.push({id,x,y,v,c})}
  if(d.g?.length){const g=new Set(d.g);s.food=s.food.filter(f=>!g.has(f.id))}
  d.p.forEach((a,i)=>{const p=s.players[i];if(!p)return;const was=p.alive;
    p.alive=!!a[0];p.out=!!a[1];p.score=a[2];p.kills=a[3];p.wait=a[4];
    if(!p.alive){p.cells=[];p.path=[];return}
    if(s.kind==='snake'){
      const[x,y,ang,food,fast,safe]=a.slice(5);p.food=food;p.fast=!!fast;p.safe=safe?s.t+1:0;p.net={x,y,a:ang};
      if(!was||!p.path.length||Math.hypot(x-p.x,y-p.y)>120){p.x=x;p.y=y;p.a=ang;p.path=[[x,y]];
        for(let j=1;j<=snakeLength(food)/GAP;j++)p.path.push([x-Math.cos(ang)*j*GAP,y-Math.sin(ang)*j*GAP])}
      const body=d.b?.[i];
      // the whole body, for a phone that has only just started watching
      if(body?.length>=4&&!p.synced){p.synced=true;p.path=[];for(let j=0;j<body.length-2;j+=2){const n=Math.max(1,Math.round(Math.hypot(body[j+2]-body[j],body[j+3]-body[j+1])/GAP));
        for(let k=0;k<n;k++)p.path.push([body[j]+(body[j+2]-body[j])*k/n,body[j+1]+(body[j+3]-body[j+1])*k/n])}}
    }else{
      p.safe=a[5]?s.t+1:0;const old=new Map(p.cells.map(c=>[c.id,c])),list=a[6]||[],next=[];
      for(let j=0;j<list.length;j+=4){const[id,x,y,m]=list.slice(j,j+4),c=old.get(id)||{id,x,y,m};c.tx=x;c.ty=y;c.tm=m;next.push(c)}
      p.cells=next}})}
// between two messages from the host, keep everything moving smoothly
function glide(s,dt){
  const k=Math.min(1,dt*10);
  for(const p of s.players){if(!p.alive)continue;
    if(s.kind==='snake'){
      const n=p.net;if(!n)continue;const v=p.fast?FAST:SPEED;
      n.x+=Math.cos(n.a)*v*dt;n.y+=Math.sin(n.a)*v*dt;p.a+=turn(p.a,n.a)*k;
      p.x+=Math.cos(p.a)*v*dt+(n.x-p.x)*k;p.y+=Math.sin(p.a)*v*dt+(n.y-p.y)*k;
      const next=p.path[1];if(!next||Math.hypot(p.x-next[0],p.y-next[1])>=GAP)p.path.unshift([p.x,p.y]);else{p.path[0][0]=p.x;p.path[0][1]=p.y}
      const want=Math.ceil(snakeLength(p.food)/GAP)+1;if(p.path.length>want)p.path.length=want}
    else{for(const c of p.cells)if(c.tx!==undefined){c.x+=(c.tx-c.x)*k;c.y+=(c.ty-c.y)*k;c.m+=(c.tm-c.m)*k}
      if(p.cells.length)[p.x,p.y]=centre(p)}}}

const api={COL,MAXP,GAP,RESPAWN,LEVELS,create,step,remove,ranking,snapshot,apply,glide,radius,mass,snakeLength,snakeWidth,VMASS};
if(typeof module!=='undefined')module.exports=api;else window.IbiArenaRules=api;
})();
