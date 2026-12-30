// Ibi's Arcade: Platform Fighter. Knock the others off the stage. Rooms, bots and online play are shared with arena-game.js.
(()=>{
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f'];
const W=14,H=18,HW=.36,HH=.55,GRAV=30,RUN=6.2,JUMP=12.2,RESPAWN=1.6,LIMIT=180;
// [left, top, right, solid from below as well]
const PLAT=[[2.5,13,11.5,true],[3.2,10,5.8],[8.2,10,10.8],[5.6,7,8.4]];
const SPAWN=[[4,12],[10,12],[5.5,9],[8.5,9]];
const LEVELS={easy:{think:.3,hit:.35,jump:.6},medium:{think:.13,hit:.7,jump:.85},hard:{think:.05,hit:1,jump:1}};
const rand=(a,b)=>a+Math.random()*(b-a);

function create(_,seats,stocks){
  const s={W,H,target:stocks,t:0,phase:'ready',pt:1.8,over:false,hits:[],hid:0,
    players:seats.slice(0,4).map((u,i)=>({seat:i,name:u.name,color:COL[i],bot:u.bot||null,out:false,alive:true,wins:stocks,kills:0,
      x:SPAWN[i][0],y:SPAWN[i][1]-HH,vx:0,vy:0,face:i%2?-1:1,dmg:0,jumps:2,ground:false,swing:0,cool:0,stun:0,safe:1.8,wait:0,by:null,byT:0,think:rand(0,.3),
      input:{a:null,boost:false,sp:0,ej:0},done:{sp:0,ej:0},dir:'side'}))};
  return s}
const ranking=s=>s.players.filter(p=>!p.out).sort((a,b)=>b.wins-a.wins||b.kills-a.kills||a.seat-b.seat);
function remove(s,seat){const p=s.players[seat];if(!p||p.out)return;p.out=true;p.alive=false;p.wins=0}

const stick=a=>a===null?{x:0,up:false,down:false}:{x:Math.abs(Math.cos(a))>.38?Math.sign(Math.cos(a)):0,up:Math.sin(a)<-.72,down:Math.sin(a)>.72};
function attack(s,p,events){
  if(p.cool>0||p.stun>0)return;
  const k=stick(p.input.a);p.dir=k.up?'up':k.down&&!p.ground?'down':'side';p.swing=.16;p.cool=.38;
  events.push({k:'fire',seat:p.seat});
  for(const q of s.players){
    if(q===p||!q.alive||q.safe>0)continue;
    const dx=q.x-p.x,dy=q.y-p.y;
    const hit=p.dir==='side'?dx*p.face>-.2&&dx*p.face<1.35&&Math.abs(dy)<.85:p.dir==='up'?dy<.2&&dy>-1.7&&Math.abs(dx)<.95:dy>-.2&&dy<1.6&&Math.abs(dx)<.9;
    if(!hit)continue;
    q.dmg+=p.dir==='side'?11:9;
    const power=6+q.dmg*.14;
    if(p.dir==='side'){q.vx=p.face*power;q.vy=-power*.55}else if(p.dir==='up'){q.vx=dx*2;q.vy=-power*1.15}else{q.vx=dx*2;q.vy=power}
    q.stun=Math.min(.55,.1+power*.018);q.ground=false;q.by=p.seat;q.byT=s.t;q.jumps=Math.max(q.jumps,1);
    s.hits.push({id:++s.hid,x:(p.x+q.x)/2,y:(p.y+q.y)/2,t:s.t});events.push({k:'hit',of:q.seat,seat:p.seat})}}
function die(s,p,events){
  p.alive=false;p.wins--;p.wait=RESPAWN;
  const by=p.by!==null&&s.t-p.byT<6?s.players[p.by]:null;
  if(by){by.kills++;events.push({k:'kill',seat:by.seat,of:p.seat})}else events.push({k:'crash',of:p.seat})}

function step(s,dt){
  if(s.over)return[];
  const events=[];
  if(s.phase==='ready'){if((s.pt-=dt)<=0){s.phase='play';for(const p of s.players){p.done.sp=p.input.sp;p.done.ej=p.input.ej}events.push({k:'go'})}return events}
  s.t+=dt;
  s.hits=s.hits.filter(h=>s.t-h.t<.25);
  for(const p of s.players){
    if(p.out)continue;
    if(!p.alive){
      if(p.wins>0&&(p.wait-=dt)<=0)Object.assign(p,{alive:true,x:7+(p.seat-1.5)*.8,y:4,vx:0,vy:0,dmg:0,jumps:2,stun:0,safe:2,by:null,ground:false,swing:0,cool:0});
      continue}
    if(p.bot&&(p.think-=dt)<=0){p.think=LEVELS[p.bot].think;bot(s,p,LEVELS[p.bot])}
    p.cool-=dt;p.swing=Math.max(0,p.swing-dt);p.safe=Math.max(0,p.safe-dt);p.stun=Math.max(0,p.stun-dt);
    const k=stick(p.input.a);
    if(!p.stun){
      const want=k.x*RUN,grip=p.ground?18:10;
      p.vx+=Math.max(-grip*RUN*dt,Math.min(grip*RUN*dt,want-p.vx));
      if(k.x)p.face=k.x}
    else p.vx*=1-1.2*dt;
    if(p.input.sp!==p.done.sp){p.done.sp=p.input.sp;if(p.jumps>0&&!p.stun){p.vy=-JUMP*(p.jumps===2?1:.95);p.jumps--;p.ground=false;events.push({k:'jump',seat:p.seat})}}
    if(p.input.ej!==p.done.ej){p.done.ej=p.input.ej;attack(s,p,events)}
    p.vy=Math.min(17,p.vy+GRAV*dt);
    const feet=p.y+HH;
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.ground=false;
    for(const[l,top,r,solid]of PLAT){
      if(p.x+HW<=l||p.x-HW>=r)continue;
      // land on top. the thin ones let you jump up through them, and drop down through them
      if(p.vy>=0&&feet<=top+.02&&p.y+HH>=top&&(solid||!(k.down&&!p.stun))){p.y=top-HH;p.vy=0;p.ground=true;p.jumps=2}
      else if(solid&&p.y+HH>top+.02&&p.y-HH<top+1.1){
        if(p.vy<0&&p.y-HH>top+.6){p.y=top+1.1+HH;p.vy=0}
        else{p.x=p.x<(l+r)/2?l-HW:r+HW;p.vx=0;if(p.vy>0)p.jumps=Math.max(p.jumps,1)}}}
    if(p.x<-1.5||p.x>W+1.5||p.y>H+1.5||p.y<-4)die(s,p,events)}
  const left=s.players.filter(p=>!p.out&&p.wins>0);
  if(left.length<=1||s.t>LIMIT){s.over=true;events.push({k:'over'})}
  return events}

function bot(s,p,L){
  const i=p.input;
  // getting back to the stage comes first
  const off=p.x<2.6||p.x>11.4;
  if(off||p.y>13){
    i.a=p.x<7?0:Math.PI;
    if(p.vy>1&&p.y>10.5&&p.jumps>0&&Math.random()<L.jump)i.sp++;
    if(off||p.y>13)return}
  let foe=null,near=1e9;for(const q of s.players){if(q===p||!q.alive)continue;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<near){near=d;foe=q}}
  if(!foe){i.a=Math.abs(p.x-7)>1?(p.x<7?0:Math.PI):null;return}
  const dx=foe.x-p.x,dy=foe.y-p.y,tx=Math.max(3,Math.min(11,foe.x));
  if(Math.abs(dy)<.8&&Math.abs(dx)<1.25){
    p.face=Math.sign(dx)||p.face;i.a=dx>0?0:Math.PI;
    if(Math.random()<L.hit)i.ej++;return}
  if(Math.abs(dx)<.9&&dy<-.6&&dy>-1.7){i.a=-Math.PI/2;if(Math.random()<L.hit)i.ej++;return}
  if(dy>1.2&&p.ground&&p.y<12&&Math.abs(dx)<2){i.a=Math.PI/2;return}
  i.a=Math.abs(tx-p.x)<.5?null:tx>p.x?0:Math.PI;
  if(dy<-1.2&&p.jumps>0&&(p.ground||p.vy>0)&&Math.abs(dx)<4&&Math.random()<L.jump)i.sp++}

const r2=v=>Math.round(v*100)/100;
const snapshot=s=>({t:r2(s.t),o:s.over?1:0,ph:s.phase,pt:r2(s.pt),h:s.hits.map(h=>[h.id,r2(h.x),r2(h.y)]),
  p:s.players.map(p=>[p.alive?1:0,p.out?1:0,p.wins,p.kills,r2(p.x),r2(p.y),r2(p.vx),r2(p.vy),p.face,Math.round(p.dmg),r2(p.swing),p.dir,p.safe>0?1:0,p.stun>0?1:0,p.ground?1:0,p.jumps,r2(p.wait)])});
function apply(s,d){
  if(!d||!Array.isArray(d.p))return;
  s.t=+d.t;s.over=!!d.o;s.phase=d.ph;s.pt=+d.pt;s.hits=d.h.map(([id,x,y])=>({id,x,y,t:s.t}));
  d.p.forEach((v,i)=>{const p=s.players[i];if(!p)return;const[alive,out,wins,kills,x,y,vx,vy,face,dmg,swing,dir,safe,stun,ground,jumps,wait]=v;
    const jump=!p.alive||p.tx===undefined||Math.hypot(x-p.x,y-p.y)>2.5;
    Object.assign(p,{alive:!!alive,out:!!out,wins,kills,vx,vy,face,dmg,swing,dir,safe:safe?.5:0,stun:stun?.2:0,ground:!!ground,jumps,wait,tx:x,ty:y});
    if(jump){p.x=x;p.y=y}})}
function glide(s,dt){const k=Math.min(1,dt*12);for(const p of s.players){if(p.tx===undefined||!p.alive)continue;p.tx+=p.vx*dt;if(!p.ground){p.ty+=p.vy*dt}p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;p.swing=Math.max(0,p.swing-dt)}}
function blank(s){for(const p of s.players){p.alive=false;p.wait=0}s.hits=[]}

const R={COL,MAXP:4,LEVELS,create,step,remove,ranking,snapshot,apply,glide,blank};
if(typeof module!=='undefined'){module.exports=R;return}

const A=window.IbiArena,beep=window.IbiDuel.beep;
const buzz=()=>{try{navigator.vibrate?.(150)}catch{}};
function painter({s,pads,duo}){
  const mine=seat=>pads.some(p=>p.seat===seat);
  let seenHit=0,seen=null;const trails=[];
  function events(list){for(const e of list){
    if(e.k==='jump'&&mine(e.seat))beep(360,.06,'square');
    else if(e.k==='fire'&&mine(e.seat))beep(240,.05,'square');
    else if(e.k==='hit'){beep(130,.12,'sawtooth');if(mine(e.of))buzz()}
    else if(e.k==='kill'||e.k==='crash'){beep(80,.45,'sawtooth');if(mine(e.of))buzz()}
    else if(e.k==='go')beep(700,.2)}}
  function watch(){
    for(const h of s.hits)if(h.id>seenHit){seenHit=h.id;beep(130,.12,'sawtooth')}
    const now=s.players.map(p=>p.wins);if(seen)now.forEach((n,i)=>{if(n<seen[i]){beep(80,.45,'sawtooth');if(mine(i))buzz()}});seen=now}
  function paint(g,cw,ch){
    const top=62,bottom=duo?170:92,k=Math.min(cw/W,(ch-top-bottom)/(H-2)),ox=(cw-k*W)/2,oy=top+(ch-top-bottom-k*(H-2))/2-k*1.5;
    const disc=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
    const box=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
    const label=(t,x,y,size,color='#fff')=>{g.font=`800 ${size}px system-ui`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=size/5;g.strokeStyle='#000c';g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=color;g.fillText(t,x,y)};
    const sky=g.createLinearGradient(0,0,0,ch);sky.addColorStop(0,'#1a1440');sky.addColorStop(1,'#3b1d52');g.fillStyle=sky;g.fillRect(0,0,cw,ch);
    for(let i=0;i<40;i++)disc((i*97.3)%cw,(i*53.7)%(ch*.8),i%5?1:1.8,'#ffffff55');
    g.save();g.translate(ox,oy);g.scale(k,k);
    for(const[l,t,r,solid]of PLAT){
      if(solid){g.fillStyle='#3a2a55';g.beginPath();g.moveTo(l,t);g.lineTo(r,t);g.lineTo(r-.7,t+1.6);g.lineTo(l+.7,t+1.6);g.fill();box(l,t,r-l,.55,.2,'#8d7bd0');box(l,t,r-l,.22,.11,'#7ef0b0')}
      else{box(l,t,r-l,.28,.14,'#8d7bd0');box(l,t,r-l,.1,.05,'#d9d0ff')}}
    for(const p of s.players){
      if(!p.alive)continue;
      g.save();g.translate(p.x,p.y);g.globalAlpha=p.safe>0?.5+Math.sin(performance.now()/60)*.3:1;
      if(p.stun>0)g.rotate(Math.sin(performance.now()/45)*.3);
      const run=p.ground&&Math.abs(p.vx)>1?Math.sin(performance.now()/60)*.14:0;
      box(-.26,HH-.2+run,.2,.2,.08,'#14121f');box(.06,HH-.2-run,.2,.2,.08,'#14121f');
      box(-HW,-HH,HW*2,HH*2-.14,.28,p.color);box(-HW,.08,HW*2,.16,.04,'#00000033');
      for(const e of[-.13,.13]){disc(e+p.face*.1,-.22,.12,'#fff');disc(e+p.face*.15,-.22,.06,'#14121f')}
      if(p.swing>0){ // the glove and the swoosh
        const[gx,gy]=p.dir==='side'?[p.face*.95,0]:p.dir==='up'?[0,-1.05]:[0,1.05];
        g.strokeStyle='#fff9';g.lineWidth=.16;g.beginPath();g.arc(0,0,1,Math.atan2(gy,gx)-.9,Math.atan2(gy,gx)+.9);g.stroke();
        disc(gx,gy,.27,'#fff');disc(gx,gy,.2,p.color)}
      else disc(p.face*.42,.08,.16,'#fff');
      g.restore();
      label(p.name,p.x,p.y-1,.42,p.color)}
    for(const h of s.hits){g.strokeStyle='#fff';g.lineWidth=.12;for(let i=0;i<8;i++){const a=i*.785,q=.3+(s.t-h.t)*4;g.beginPath();g.moveTo(h.x+Math.cos(a)*q*.5,h.y+Math.sin(a)*q*.5);g.lineTo(h.x+Math.cos(a)*q,h.y+Math.sin(a)*q);g.stroke()}}
    g.restore();
    // an arrow for anyone knocked off screen
    for(const p of s.players){if(!p.alive)continue;const x=ox+p.x*k,y=oy+p.y*k;if(x>0&&x<cw&&y>top-20&&y<ch-bottom+20)continue;
      disc(Math.max(14,Math.min(cw-14,x)),Math.max(top,Math.min(ch-bottom,y)),10,p.color)}
    const list=s.players.filter(p=>!p.out),w=cw/Math.max(1,list.length);
    list.forEach((p,i)=>{const x=w*i+w/2;label(p.name.slice(0,9),x,12,12,p.color);
      label(p.wins?Math.round(p.dmg)+'%':'OUT',x,31,19,p.dmg>90?'#ff5d6c':p.dmg>50?'#ffd04f':'#fff');
      for(let n=0;n<s.target;n++)disc(x-(s.target-1)*5+n*10,48,3.5,n<p.wins?p.color:'#ffffff2e')});
    if(duo){g.fillStyle='#ffffff22';g.fillRect(cw/2-1,ch-150,2,140);label('◀ '+s.players[pads[0].seat].name,cw*.25,ch-158,11);label(s.players[pads[1].seat].name+' ▶',cw*.75,ch-158,11)}
    label(A.clock(LIMIT-s.t),cw/2,66,13,LIMIT-s.t<20?'#ff5d6c':'#bbc');
    if(s.phase==='ready'&&!s.over)label('Get ready!',cw/2,ch*.38,30,'#ffd04f')}
  return{events,watch,paint}}

const FIGHT={kind:'fight',R,max:4,id:'platform-fighter',name:'Platform Fighter',invite:'🥊',length:3,draw:painter,
  lengths:[[2,'2 lives'],[3,'3 lives'],[5,'5 lives']],lengthLabel:'Lives',soloBots:[1,2,3],localBots:[0,1,2],onlineBots:[0,1,2],localDefault:0,soloDefault:1,split:true,
  buttons:[['👊','Hit','ej'],['⤒','Jump','sp']],row:p=>p.wins+(p.wins===1?' life':' lives')+' · '+p.kills+'💥',
  how:'Drag to run, ⤒ to jump (twice in the air), 👊 to hit. Hold up or down while hitting to aim it. The higher their %, the further they fly. Knock everyone off.'};
window.IbiFighter={mount:(root,mode,net)=>A.mount(FIGHT,root,mode,net)};
})();
