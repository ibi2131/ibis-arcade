// Ibi's Arcade: Battleship. Online, the server holds both fleets so nobody can peek.
(()=>{
// ----- rules -----
// 10x10 sea. A ship is one number: first square * 2, plus 1 if it points down.
const SHIPS=[5,4,3,3,2],NAMES=['Carrier','Battleship','Cruiser','Submarine','Destroyer'];
function cells(code,len){const at=code>>1,down=code&1,r=at/10|0,c=at%10;
  if(!(code>=0&&code<200)||(down?r+len>10:c+len>10))return null;
  return Array.from({length:len},(_,i)=>at+i*(down?10:1))}
function valid(fleet){const seen=new Set();return fleet.length===5&&fleet.every((code,i)=>{const s=cells(code,SHIPS[i]);return s&&s.every(x=>!seen.has(x)&&!!seen.add(x))})}
function randomFleet(rand=Math.random){const out=[],seen=new Set();
  for(const len of SHIPS){let code,s;do{code=rand()*200|0;s=cells(code,len)}while(!s||s.some(x=>seen.has(x)));s.forEach(x=>seen.add(x));out.push(code)}
  return out}
const shipAt=(fleet,x)=>fleet.findIndex((code,i)=>cells(code,SHIPS[i]).includes(x));
// shots is a list of 100 characters: . untouched, o miss, x hit
const sunkList=(fleet,shots)=>fleet.map((code,i)=>[i,code]).filter(([i,code])=>cells(code,SHIPS[i]).every(x=>shots[x]==='x'));
const beaten=(fleet,shots)=>sunkList(fleet,shots).length===5;

// ----- bots: they only know what a person would know -----
function choose(shots,sunk,level,rand=Math.random){
  const pick=a=>a[rand()*a.length|0],open=[...Array(100).keys()].filter(x=>shots[x]==='.');
  const gone=new Set(sunk.flatMap(([i,code])=>cells(code,SHIPS[i]))),hits=[...Array(100).keys()].filter(x=>shots[x]==='x'&&!gone.has(x));
  const near=x=>[[x%10<9,x+1],[x%10>0,x-1],[x<90,x+10],[x>9,x-10]].filter(([ok,y])=>ok&&shots[y]==='.').map(([,y])=>y);
  if(level==='easy'){const n=hits.flatMap(near);return n.length&&rand()<.45?pick(n):pick(open)}
  if(level==='medium'){const n=hits.flatMap(near);return n.length?pick(n):pick(open.filter(x=>((x/10|0)+x)%2===0).length?open.filter(x=>((x/10|0)+x)%2===0):open)}
  // hard: count every way the remaining ships could still be lying
  const score=Array(100).fill(0),left=SHIPS.map((l,i)=>i).filter(i=>!sunk.some(s=>s[0]===i));
  for(const i of left)for(let code=0;code<200;code++){const s=cells(code,SHIPS[i]);if(!s||s.some(x=>shots[x]==='o'||gone.has(x)))continue;
    const on=s.filter(x=>shots[x]==='x').length,w=on?Math.pow(20,on):1;for(const x of s)if(shots[x]==='.')score[x]+=w}
  const top=Math.max(...open.map(x=>score[x]));return pick(open.filter(x=>score[x]===top))}
const Rules={SHIPS,NAMES,cells,valid,randomFleet,shipAt,sunkList,beaten,choose};
if(typeof window==='undefined'){module.exports=Rules;return}
if(!window.IbiDuel)return;
const{h,beep}=window.IbiDuel;

const style=document.createElement('style');style.textContent=`
.bs{display:grid;gap:5px;justify-items:center}
.bs-sea{position:relative;display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);width:min(100%,max(280px,43dvh));aspect-ratio:1;background:#10456e;border:3px solid #2a6c9c;border-radius:12px;overflow:hidden;touch-action:manipulation}
.bs-sea.small{width:max(130px,19dvh);border-width:2px}
.bs-sea.place{touch-action:none}
.bs-sea>button{border:0;border-radius:0;padding:0;background:transparent;box-shadow:inset 0 0 0 .5px #ffffff22;position:relative;min-width:0;min-height:0}
.bs-sea>button.aim:active{background:#ffffff33}
.bs-ship{position:absolute;pointer-events:none;padding:1%}
.bs-ship i{display:block;width:100%;height:100%;background:linear-gradient(#b9c2cc,#7d8895);border-radius:45% 45% 45% 45%/45%;box-shadow:inset 0 -3px 0 #0004}
.bs-ship.across i{border-radius:40% 12% 12% 40%/50% 30% 30% 50%}
.bs-ship.down i{border-radius:50% 50% 30% 30%/40% 40% 12% 12%}
.bs-ship.sunk i{background:linear-gradient(#5b3a3f,#32262b)}
.bs-sea>button.o::after{content:"";position:absolute;inset:34%;border-radius:50%;background:#cfe8ff99;animation:bs-pop .4s var(--spring)}
.bs-sea>button.x::after{content:"";position:absolute;inset:17%;border-radius:50%;background:radial-gradient(#fff3a0,#ff7a1f 45%,#d61f2c 75%);animation:bs-pop .45s var(--spring);z-index:2}
.bs-sea>button.last{box-shadow:inset 0 0 0 2px #ffd24a}
@keyframes bs-pop{from{transform:scale(2.6);opacity:0}}
.bs-label{font-size:12px;color:var(--mute);font-weight:700}
.bs-fleet{display:flex;flex-wrap:wrap;gap:4px 10px;justify-content:center;font-size:11px;color:var(--mute)}
.bs-fleet s{color:var(--bad)}
.bs-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
@keyframes bs-fall{from{transform:translate(-50%,-50%) translateY(-900%) scale(2.2)}to{transform:translate(-50%,-50%) scale(.8)}}
.bs-fx{position:absolute;width:10%;height:10%;pointer-events:none;z-index:6}
.bs-fx i{position:absolute;left:50%;top:50%;border-radius:50%;transform:translate(-50%,-50%)}
.bs-shell{width:42%;height:60%;background:radial-gradient(circle at 35% 30%,#9aa3ad,#15181c 70%);box-shadow:0 0 6px #000;animation:bs-fall .5s cubic-bezier(.5,0,1,1) forwards}
.bs-ring{width:40%;height:40%;border:3px solid #e8f6ff;animation:bs-ring .8s ease-out forwards}
@keyframes bs-ring{to{width:340%;height:340%;opacity:0;border-width:1px}}
.bs-drop{width:22%;height:22%;background:#dff3ff;animation:bs-fly .75s cubic-bezier(.2,.7,.6,1) forwards}
.bs-spark{width:26%;height:26%;background:#ffb020;box-shadow:0 0 8px #ff5a1f;animation:bs-fly .7s ease-out forwards}
.bs-smoke{width:60%;height:60%;background:#3a3f46cc;animation:bs-smoke 1.3s ease-out forwards}
.bs-flash{width:80%;height:80%;background:radial-gradient(#fff,#ffd34d 35%,#ff5a1f 60%,transparent 72%);animation:bs-flash .5s ease-out forwards}
@keyframes bs-fly{60%{transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y)))}to{transform:translate(calc(-50% + var(--x)*1.3),calc(-50% + var(--y) + 220%)) scale(.3);opacity:0}}
@keyframes bs-smoke{to{transform:translate(-50%,-220%) scale(2.4);opacity:0}}
@keyframes bs-flash{from{transform:translate(-50%,-50%) scale(.3)}to{transform:translate(-50%,-50%) scale(3.6);opacity:0}}
.bs-sea>button.pending::after,.bs-ship.pending{display:none}
.bs-sea.quake{animation:bs-quake .45s}
@keyframes bs-quake{20%{transform:translate(-7px,4px)}40%{transform:translate(6px,-5px)}60%{transform:translate(-4px,-2px)}80%{transform:translate(3px,3px)}}
.bs-ship.sinking{animation:bs-sink 1.8s ease-in}
@keyframes bs-sink{0%{opacity:1;filter:brightness(1.8)}15%{transform:translateX(-4%) rotate(-3deg)}30%{transform:translateX(4%) rotate(3deg)}45%{transform:translateX(-3%) rotate(-5deg);filter:brightness(1)}75%{transform:scale(.8) rotate(9deg);opacity:.35}100%{transform:none;opacity:1}}
`;document.head.append(style);

// one sea: ships that may be seen, shots that landed, and a tap handler
function sea({small,fleet,sunk=[],shots='',last=-1,onFire,onFleet}){
  const el=h('div.bs-sea'+(small?'.small':'')+(onFleet?'.place':''));
  for(let x=0;x<100;x++){const s=shots[x]||'.';
    el.append(h('button'+(s==='o'?'.o':s==='x'?'.x':'')+(x===last?'.last':'')+(onFire&&s==='.'?'.aim':''),{type:'button',ariaLabel:'ABCDEFGHIJ'[x%10]+((x/10|0)+1),
      disabled:!onFire&&!onFleet,onclick:onFire&&s==='.'?()=>onFire(x):null}))}
  const ships=new Map((fleet||[]).map((code,i)=>[i,code]));for(const[i,code]of sunk)ships.set(i,code);
  for(const[i,code]of ships){const down=code&1,at=code>>1,len=SHIPS[i];
    const s=h('div.bs-ship.'+(down?'down':'across')+(sunk.some(k=>k[0]===i)?'.sunk':''),null,h('i'));
    s.dataset.i=i;s.style.left=(at%10)*10+'%';s.style.top=(at/10|0)*10+'%';s.style.width=(down?10:len*10)+'%';s.style.height=(down?len*10:10)+'%';el.append(s)}
  return el}
const fleetList=sunk=>h('div.bs-fleet',null,NAMES.map((n,i)=>h(sunk.some(s=>s[0]===i)?'s':'span',null,n+' '+SHIPS[i])));

// drag ships around, tap one to turn it
function placer(area,title,done){
  let fleet=randomFleet();
  const draw=()=>{
    const el=sea({fleet,onFleet:true});let drag=null;
    const at=e=>{const r=el.getBoundingClientRect(),c=Math.floor((e.clientX-r.left)/r.width*10),row=Math.floor((e.clientY-r.top)/r.height*10);return c<0||c>9||row<0||row>9?-1:row*10+c};
    const fits=(i,code)=>{const next=fleet.slice();next[i]=code;return valid(next)?next:null};
    el.onpointerdown=e=>{const x=at(e),i=x<0?-1:shipAt(fleet,x);if(i<0)return;e.preventDefault();el.setPointerCapture(e.pointerId);
      drag={i,grab:cells(fleet[i],SHIPS[i]).indexOf(x),start:x,moved:false}};
    el.onpointermove=e=>{if(!drag)return;const x=at(e);if(x<0)return;if(x!==drag.start)drag.moved=true;if(!drag.moved)return;
      const{i,grab}=drag,down=fleet[i]&1,r=(x/10|0)-(down?grab:0),c=x%10-(down?0:grab);if(r<0||c<0)return;
      const next=fits(i,(r*10+c)*2+down);if(!next)return;fleet=next;
      const s=el.querySelectorAll('.bs-ship')[i];s.style.left=c*10+'%';s.style.top=r*10+'%'};
    el.onpointerup=()=>{if(!drag)return;const{i,moved,grab}=drag;drag=null;
      if(!moved){ // turn it around the square that was tapped, sliding back in if needed
        const code=fleet[i],down=code&1,x=cells(code,SHIPS[i])[grab],r=x/10|0,c=x%10;
        for(const k of[grab,0,1,2,3,4].filter(k=>k<SHIPS[i])){const nr=down?r:r-k,nc=down?c-k:c;if(nr<0||nc<0)continue;
          const next=fits(i,(nr*10+nc)*2+(1-down));if(next){fleet=next;beep(500,.05);break}}}
      draw()};
    area.replaceChildren(h('div.bs',null,h('b',null,title),el,h('small.mute',null,'Drag a ship to move it. Tap it to turn it.'),
      h('div.bs-btns',null,h('button.ghost',{type:'button',onclick:()=>{fleet=randomFleet();draw()}},'Shuffle'),
        h('button.btn',{type:'button',onclick:()=>done(fleet)},'Ready'))))};
  draw()}

let ac,noise;
function audio(){try{ac||=new AudioContext();if(ac.state==='suspended')ac.resume();
  if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}}catch{}return ac}
addEventListener('pointerdown',audio,{passive:true}); // phones only allow sound after a touch
// filtered noise for blasts and water, a falling tone for the thud
function burst(at,len,vol,type,from,to){const t=ac.currentTime+at,src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=noise;f.type=type;
  f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+len);
  src.connect(f).connect(g).connect(ac.destination);src.start(t,Math.random()*.5);src.stop(t+len+.05)}
function thud(at,len,vol,from,to){const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.05)}
const SOUNDS={
  cannon(){thud(0,.35,.8,170,38);burst(0,.3,.7,'lowpass',1800,90)},
  miss(){thud(0,.45,.8,110,32);burst(0,.75,.55,'bandpass',1500,280);burst(.12,.6,.25,'highpass',2500,900)},
  hit(){thud(0,.7,1,130,28);burst(0,.8,.9,'lowpass',2600,60);burst(.05,.25,.4,'highpass',3000,1200)},
  sunk(){SOUNDS.hit();thud(.28,.9,.9,100,25);burst(.28,1,.8,'lowpass',1400,50);burst(.6,1.6,.6,'lowpass',500,40);for(let i=0;i<9;i++)thud(.9+i*.11,.09,.18,180+Math.random()*260,420+Math.random()*300)}};
const sound=k=>{if(audio()&&noise)try{SOUNDS[k]()}catch{}};
const FALL=500,settle={miss:700,hit:800,sunk:1600};
// a shell drops on a square, then water or fire, and a sinking ship if that was the last part
function strike(seaEl,x,kind,ship){
  const cell=seaEl?.children[x];if(!cell)return;cell.classList.add('pending');
  const hull=ship!=null&&seaEl.querySelector('.bs-ship[data-i="'+ship+'"]'),own=hull&&!seaEl.dataset.foe;
  if(hull){if(own)hull.classList.remove('sunk');else hull.classList.add('pending')}
  const fx=h('div.bs-fx'),bit=(cls,style)=>{const e=h('i.'+cls);for(const k in style)e.style.setProperty(k,style[k]);fx.append(e)};
  fx.style.left=(x%10)*10+'%';fx.style.top=(x/10|0)*10+'%';bit('bs-shell');seaEl.append(fx);sound('cannon');
  setTimeout(()=>{
    if(!seaEl.isConnected)return;fx.replaceChildren();cell.classList.remove('pending');
    if(hull){hull.classList.remove('pending');hull.classList.add('sunk','sinking')}
    const boom=kind!=='miss',n=kind==='sunk'?18:11;
    if(boom){bit('bs-flash');bit('bs-smoke');seaEl.classList.add('quake')}else{bit('bs-ring');setTimeout(()=>bit('bs-ring'),140)}
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+Math.random()*.5,d=90+Math.random()*(kind==='sunk'?230:130);bit(boom?'bs-spark':'bs-drop',{'--x':Math.cos(a)*d+'%','--y':(Math.sin(a)*d-(boom?0:110))+'%'})}
    sound(kind);try{navigator.vibrate?.(kind==='sunk'?[120,60,220]:kind==='hit'?110:30)}catch{}
    setTimeout(()=>{fx.remove();seaEl.classList.remove('quake')},1350)
  },FALL)}
const said=(who,hit,sunk)=>sunk!=null?who+' sank the '+NAMES[sunk]+'!':hit?who+' hit something!':who+' missed.';
// the two seas: the one being shot at is big, your own is small
function battle(area,{fleet,theirFleet,mine,theirs,sunkMine,sunkTheirs,last,onFire,owner,target}){
  const big=sea({shots:mine,sunk:sunkTheirs,fleet:theirFleet,onFire,last:last?.side===0?last.x:-1}),small=sea({small:true,fleet,shots:theirs,sunk:sunkMine,last:last?.side===1?last.x:-1});
  big.dataset.foe='1';
  area.replaceChildren(h('div.bs',null,h('div.bs-label',null,target),big,fleetList(sunkTheirs),h('div.bs-label',null,owner),small));
  return{big,small}}

function solo(api){
  const bot=api.mode==='bots';
  const names=bot?['You','Bot']:['Player 1','Player 2'];
  const fleets=[null,null],shots=['.'.repeat(100),'.'.repeat(100)];let turn=0,last=null,over=null;
  const info=()=>[0,1].map(s=>5-sunkList(fleets[s]||[],shots[1-s]).length+' ships left');
  const cover=(who,then)=>{api.plates(names,info(),-1);api.say('');
    api.area.replaceChildren(h('div.box',{style:'text-align:center'},h('h2',null,'Pass the phone to '+names[who]),h('div.mute',null,'No peeking!'),h('button.btn',{type:'button',onclick:then},"I'm "+names[who])))};
  let locked=false;
  function show(side,canFire,inFlight){ // side is whose eyes are on the screen
    const foe=1-side;
    const seas=battle(api.area,{fleet:fleets[side],theirFleet:over!==null?fleets[foe]:null,mine:shots[side],theirs:shots[foe],sunkTheirs:sunkList(fleets[foe],shots[side]),
      sunkMine:sunkList(fleets[side],shots[foe]),last:last&&{side:last.by===side?0:1,x:last.x},onFire:canFire?x=>{if(!locked)fire(side,x)}:null,
      owner:bot?'Your fleet':names[side]+"'s fleet",target:bot?"Bot's waters: tap to fire":names[foe]+"'s waters"+(canFire?': tap to fire':'')});
    if(!inFlight)api.plates(names,info(),over!==null?over:turn);return seas}
  function fire(side,x){
    const foe=1-side,before=sunkList(fleets[foe],shots[side]).length,hit=shipAt(fleets[foe],x)>=0;
    shots[side]=shots[side].slice(0,x)+(hit?'x':'o')+shots[side].slice(x+1);last={by:side,x};
    const now=sunkList(fleets[foe],shots[side]),sunk=now.length>before?shipAt(fleets[foe],x):null,kind=sunk!==null?'sunk':hit?'hit':'miss';
    const who=names[side],won=beaten(fleets[foe],shots[side]);locked=true;
    turn=hit?side:foe;if(won)over=side;
    const eyes=bot?0:side,seas=show(eyes,false,true);
    strike(side===eyes?seas.big:seas.small,x,kind,sunk);api.say(bot&&side===1?'Bot fires…':'Fire!');
    api.later(()=>{
      locked=false;api.plates(names,info(),over!==null?over:turn);
      if(won){api.say(who==='You'?'You sank the whole fleet. You win! 🎉':who+' wins! 🎉');beep(900,.3);
        api.over.replaceChildren(h('button.btn',{type:'button',onclick:api.again},'Play again'));return}
      const text=said(who,hit,sunk);
      if(bot){
        if(turn===0){show(0,true);api.say(text+(side===0?' Shoot again.':' Your turn.'))}
        else{show(0,false);api.say(text+(side===1?' Bot goes again…':' Bot is aiming…'));api.later(()=>fire(1,choose(shots[1],sunkList(fleets[0],shots[1]),api.level)),700)}}
      else if(hit){show(side,true);api.say(text+' Shoot again.')}
      else{show(side,false);api.say(text);api.later(()=>cover(foe,()=>{show(foe,true);api.say(said(names[side],hit,sunk)+' Your shot.')}),1500)}
    },FALL+settle[kind])}
  function ready(){turn=bot?0:Math.random()*2|0;
    if(bot){show(0,true);api.say('Fire when ready!')}else cover(turn,()=>{show(turn,true);api.say('You shoot first.')})}
  api.plates(names,['Placing ships','Placing ships'],-1);
  if(bot){fleets[1]=randomFleet();placer(api.area,'Place your fleet',f=>{fleets[0]=f;ready()})}
  else cover(0,()=>{api.say('');placer(api.area,'Player 1, place your fleet',f=>{fleets[0]=f;cover(1,()=>{api.say('');placer(api.area,'Player 2, place your fleet',g=>{fleets[1]=g;ready()})})})})}

function online(api){
  let placing=false,sending=false,key='',seen=-1,latest=null,locked=false;
  function paint(){
    const room=latest,me=api.seat(),foe=1-me,names=api.names(),done=room.status==='done';
    const ready=room.ready,shots=[room.board.slice(0,100),room.board.slice(100)];
    const left=s=>ready[s]?5-room.sunk[s].length+' ships left':'Placing ships';
    // the ship count waits for the shell to land
    if(!locked&&!(room.n&&seen>=0&&room.n!==seen))api.plates(names,[left(0),left(1)],done?(room.winner??-1):ready[0]&&ready[1]?room.turn:-1,room.seats);
    if(!room.mine&&!done){if(!placing){placing=true;api.say(ready[foe]?names[foe]+' is ready and waiting.':'');
        placer(api.area,'Place your fleet',async f=>{const{error}=await api.sb.rpc('bs_place',{rid:room.id,ships:f});if(api.dead())return;if(error)api.say("Couldn't send your fleet. Press Ready again.");api.sync()})}
      return api.finish()}
    placing=false;
    const mineTurn=!done&&ready[0]&&ready[1]&&room.turn===me&&!sending;
    const k=[room.board,room.status,room.turn,ready.join(),sending].join();
    // a shot in flight is left alone until it lands
    if(k!==key&&!locked){key=k;
      const by=room.n?room.path?.[0]??1-room.turn:null;
      const seas=battle(api.area,{fleet:room.mine,theirFleet:done?room.fleets?.[foe]:null,mine:shots[me],theirs:shots[foe],sunkTheirs:room.sunk[foe],sunkMine:room.sunk[me],
        last:room.n?{side:by===me?0:1,x:room.last}:null,
        onFire:mineTurn?async x=>{if(locked)return;sending=true;key='';paint();const{error}=await api.sb.rpc('bs_fire',{rid:room.id,expect:latest.n,cell:x});sending=false;if(api.dead())return;key='';await api.sync()}:null,
        owner:'Your fleet',target:names[foe]+"'s waters"+(mineTurn?': tap to fire':'')});
      // tell both players what the last shot did
      const tell=()=>{let text='';
        if(room.n){const hit=shots[by][room.last]==='x',sunk=room.sunk[1-by].find(([i,code])=>cells(code,SHIPS[i]).includes(room.last));
          text=said(by===me?'You':names[by],hit,sunk?sunk[0]:null)+' '}
        api.say(done?api.result():!(ready[0]&&ready[1])?'Waiting for '+names[foe]+' to place their ships…':text+(room.turn===me?(by===me?'Shoot again.':'Your shot.'):by===foe?names[foe]+' goes again…':names[foe]+' is aiming…'));
        api.finish()};
      if(room.n&&seen>=0&&room.n!==seen){seen=room.n;
        const hit=shots[by][room.last]==='x',sunk=room.sunk[1-by].find(([i,code])=>cells(code,SHIPS[i]).includes(room.last)),kind=sunk?'sunk':hit?'hit':'miss';
        locked=true;api.say(by===me?'Fire!':names[by]+' fires…');strike(by===me?seas.big:seas.small,room.last,kind,sunk?sunk[0]:null);
        api.later(()=>{locked=false;key='';paint()},FALL+settle[kind]);key=k;return}
      seen=room.n;tell()}
    else if(!locked)api.finish()}
  return{update(room){latest=room;paint()}}}

window.IbiBattleship={rules:Rules,mount:(root,mode,net)=>window.IbiDuel.mount(root,mode,net,
  {id:'battleship',name:'Battleship',invite:'🚢',colors:['#4fc3ff','#ffc21f'],stateFn:'bs_view',solo,online})};
})();
