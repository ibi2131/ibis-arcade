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
    s.style.left=(at%10)*10+'%';s.style.top=(at/10|0)*10+'%';s.style.width=(down?10:len*10)+'%';s.style.height=(down?len*10:10)+'%';el.append(s)}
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

const splash=(hit,sunk)=>{if(sunk){beep(150,.5,'sawtooth')}else if(hit)beep(120,.25,'square');else beep(700,.12,'sine')};
const said=(who,hit,sunk)=>sunk!=null?who+' sank the '+NAMES[sunk]+'!':hit?who+' hit something!':who+' missed.';
// the two seas: the one being shot at is big, your own is small
function battle(area,{fleet,theirFleet,mine,theirs,sunkMine,sunkTheirs,last,onFire,owner,target}){
  area.replaceChildren(h('div.bs',null,
    h('div.bs-label',null,target),
    sea({shots:mine,sunk:sunkTheirs,fleet:theirFleet,onFire,last:last?.side===0?last.x:-1}),
    fleetList(sunkTheirs),
    h('div.bs-label',null,owner),
    sea({small:true,fleet,shots:theirs,sunk:sunkMine,last:last?.side===1?last.x:-1})))}

function solo(api){
  const bot=api.mode==='bots';
  const names=bot?['You','Bot']:['Player 1','Player 2'];
  const fleets=[null,null],shots=['.'.repeat(100),'.'.repeat(100)];let turn=0,last=null,over=null;
  const info=()=>[0,1].map(s=>5-sunkList(fleets[s]||[],shots[1-s]).length+' ships left');
  const cover=(who,then)=>{api.plates(names,info(),-1);api.say('');
    api.area.replaceChildren(h('div.box',{style:'text-align:center'},h('h2',null,'Pass the phone to '+names[who]),h('div.mute',null,'No peeking!'),h('button.btn',{type:'button',onclick:then},"I'm "+names[who])))};
  function show(side,canFire){ // side is whose eyes are on the screen
    const foe=1-side;
    battle(api.area,{fleet:fleets[side],theirFleet:over!==null?fleets[foe]:null,mine:shots[side],theirs:shots[foe],sunkTheirs:sunkList(fleets[foe],shots[side]),
      sunkMine:sunkList(fleets[side],shots[foe]),last:last&&{side:last.by===side?0:1,x:last.x},onFire:canFire?x=>fire(side,x):null,
      owner:bot?'Your fleet':names[side]+"'s fleet",target:bot?"Bot's waters: tap to fire":names[foe]+"'s waters"+(canFire?': tap to fire':'')});
    api.plates(names,info(),over!==null?over:turn)}
  function fire(side,x){
    const foe=1-side,before=sunkList(fleets[foe],shots[side]).length,hit=shipAt(fleets[foe],x)>=0;
    shots[side]=shots[side].slice(0,x)+(hit?'x':'o')+shots[side].slice(x+1);last={by:side,x};
    const now=sunkList(fleets[foe],shots[side]),sunk=now.length>before?shipAt(fleets[foe],x):null;splash(hit,sunk!==null);
    const who=bot?names[side]:names[side];
    if(beaten(fleets[foe],shots[side])){over=side;show(bot?0:side,false);api.say(who==='You'?'You sank the whole fleet. You win! 🎉':who+' wins! 🎉');beep(900,.3);
      api.over.replaceChildren(h('button.btn',{type:'button',onclick:api.again},'Play again'));return}
    turn=foe;
    if(bot){show(0,false);api.say(said(who,hit,sunk)+(side===0?' Bot is aiming…':''));
      if(side===0)api.later(()=>fire(1,choose(shots[1],sunkList(fleets[0],shots[1]),api.level)),900);
      else api.later(()=>{show(0,true);api.say(said('Bot',hit,sunk)+' Your turn.')},10)}
    else{show(side,false);api.say(said(who,hit,sunk));api.later(()=>cover(foe,()=>{show(foe,true);api.say(said(names[side],hit,sunk)+' Your shot.')}),1500)}}
  function ready(){turn=bot?0:Math.random()*2|0;
    if(bot){show(0,true);api.say('Fire when ready!')}else cover(turn,()=>{show(turn,true);api.say('You shoot first.')})}
  api.plates(names,['Placing ships','Placing ships'],-1);
  if(bot){fleets[1]=randomFleet();placer(api.area,'Place your fleet',f=>{fleets[0]=f;ready()})}
  else cover(0,()=>{api.say('');placer(api.area,'Player 1, place your fleet',f=>{fleets[0]=f;cover(1,()=>{api.say('');placer(api.area,'Player 2, place your fleet',g=>{fleets[1]=g;ready()})})})})}

function online(api){
  let placing=false,sending=false,key='',seen=-1,latest=null;
  function paint(){
    const room=latest,me=api.seat(),foe=1-me,names=api.names(),done=room.status==='done';
    const ready=room.ready,shots=[room.board.slice(0,100),room.board.slice(100)];
    const left=s=>ready[s]?5-room.sunk[s].length+' ships left':'Placing ships';
    api.plates(names,[left(0),left(1)],done?(room.winner??-1):ready[0]&&ready[1]?room.turn:-1,room.seats);
    if(!room.mine&&!done){if(!placing){placing=true;api.say(ready[foe]?names[foe]+' is ready and waiting.':'');
        placer(api.area,'Place your fleet',async f=>{const{error}=await api.sb.rpc('bs_place',{rid:room.id,ships:f});if(api.dead())return;if(error)api.say("Couldn't send your fleet. Press Ready again.");api.sync()})}
      return api.finish()}
    placing=false;
    const mineTurn=!done&&ready[0]&&ready[1]&&room.turn===me&&!sending;
    const k=[room.board,room.status,room.turn,ready.join(),sending].join();
    if(k!==key){key=k;
      battle(api.area,{fleet:room.mine,theirFleet:done?room.fleets?.[foe]:null,mine:shots[me],theirs:shots[foe],sunkTheirs:room.sunk[foe],sunkMine:room.sunk[me],
        last:room.n?{side:room.turn===me?1:0,x:room.last}:null,
        onFire:mineTurn?async x=>{sending=true;key='';paint();const{error}=await api.sb.rpc('bs_fire',{rid:room.id,expect:latest.n,cell:x});sending=false;if(api.dead())return;key='';await api.sync()}:null,
        owner:'Your fleet',target:names[foe]+"'s waters"+(mineTurn?': tap to fire':'')});
      // tell both players what the last shot did
      let text='';
      if(room.n){const by=room.turn===me?foe:me,hit=shots[by][room.last]==='x';
        const sunk=room.sunk[1-by].find(([i,code])=>cells(code,SHIPS[i]).includes(room.last));
        text=said(by===me?'You':names[by],hit,sunk?sunk[0]:null)+' ';if(room.n!==seen){if(seen>=0)splash(hit,!!sunk);seen=room.n}}else seen=0;
      api.say(done?api.result():!(ready[0]&&ready[1])?'Waiting for '+names[foe]+' to place their ships…':text+(room.turn===me?'Your shot.':names[foe]+' is aiming…'))}
    api.finish()}
  return{update(room){latest=room;paint()}}}

window.IbiBattleship={rules:Rules,mount:(root,mode,net)=>window.IbiDuel.mount(root,mode,net,
  {id:'battleship',name:'Battleship',invite:'🚢',colors:['#4fc3ff','#ffc21f'],stateFn:'bs_view',solo,online})};
})();
