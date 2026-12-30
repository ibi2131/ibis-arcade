// Ibi's Arcade: Memory Match and Reaction Duel. Bots, one phone, and online for 2 to 4.
(()=>{
const h=window.IbiDuel.h,beep=window.IbiDuel.beep;
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f'],TEAM=['Blue','Red'],BOTS=['Nibbles','Zoomer','Chomp'];
const FACES=['🐶','🐱','🦊','🐼','🐸','🦁','🐵','🦄','🐙','🐝','🍕','🍩','🍓','⚽','🚀','🎸','🌈','👻'];
const GAMES={
  memory:{kind:'memory',id:'memory-match',name:'Memory Match',invite:'🧠',sizes:[[8,'8 pairs'],[12,'12 pairs'],[18,'18 pairs']],size:12,sizeLabel:'Board size',
    how:'Flip two cards. Match them and you go again, miss and it\'s the next player\'s turn. Most pairs wins.'},
  react:{kind:'react',id:'reaction-duel',name:'Reaction Duel',invite:'🫵',sizes:[[5,'5 rounds'],[7,'7 rounds'],[10,'10 rounds']],size:7,sizeLabel:'Rounds',
    how:'Fastest correct tap takes the round. Tap too early or on the wrong thing and you\'re out of that round.'}};
const TASK={green:'Tap when it turns GREEN',target:'Tap the dot when it shows up',star:'Tap when you see the ⭐',colour:'Tap when the word matches its colour'};

const style=document.createElement('style');style.textContent=`
.pg{display:grid;gap:10px;max-width:460px;margin:0 auto}
.pg-head{display:flex;justify-content:space-between;gap:8px}
.pg-plates{display:grid;grid-template-columns:repeat(auto-fit,minmax(76px,1fr));gap:6px}
.pg-p{background:var(--card);border:2px solid transparent;border-radius:12px;padding:7px 8px;text-align:center;min-width:0;transition:transform .35s var(--spring)}
.pg-p b{display:block;color:var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}
.pg-p span{font-size:22px;font-weight:800}
.pg-p.on{border-color:var(--c);transform:scale(1.05)}
.pg-say{text-align:center;font-weight:700;min-height:1.4em}
.pg-over{display:grid;gap:8px;text-align:center}
.pg-over:empty{display:none}
.pg-pick{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}
.pg-pick button{flex:1;min-width:60px;background:var(--rail);border:2px solid transparent;border-radius:12px;padding:11px 8px;font-weight:700}
.pg-pick button.on{border-color:var(--a)}
.mm{display:grid;gap:6px;grid-template-columns:repeat(var(--n),1fr);container-type:inline-size;width:100%;margin:0 auto}
.mm button{aspect-ratio:3/4;border:0;background:none;padding:0;perspective:600px;min-width:0}
.mm i{display:block;width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform .4s var(--spring)}
.mm i>span{position:absolute;inset:0;border-radius:10px;display:grid;place-items:center;backface-visibility:hidden;-webkit-backface-visibility:hidden;font-style:normal}
.mm i>span:first-child{background:linear-gradient(145deg,#6d5cff,#3b2fa8);color:#ffffff70;font-weight:800;font-size:18px;box-shadow:inset 0 0 0 2px #ffffff25}
.mm i>span:last-child{background:#eef0fa;transform:rotateY(180deg);font-size:calc(52cqw / var(--n))}
.mm button.up i{transform:rotateY(180deg)}
.mm button.done i>span:last-child{background:#d7dbe8;box-shadow:inset 0 0 0 4px var(--c,#5ee38f)}
.mm button.miss i>span:last-child{background:#ffd9dd}
.rx{display:grid;gap:8px;height:calc(100dvh - 310px);min-height:320px}
.rx.p2{grid-template-rows:1fr 1fr}
.rx.p3,.rx.p4{grid-template:1fr 1fr / 1fr 1fr}
.rx.p3>:last-child{grid-column:1/-1}
.rx.duo{height:calc(100dvh - 270px)}
.rx-zone{position:relative;border:3px solid var(--c);border-radius:18px;background:#14161f;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;color:#fff;padding:0;min-width:0;min-height:0}
.rx-zone.flip{transform:rotate(180deg)}
.rx-zone>div{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:6px;text-align:center;padding:8px;font-weight:800;font-size:22px;pointer-events:none}
.rx-zone small{font-size:13px;font-weight:700;opacity:.85}
.rx-zone .big{font-size:56px;line-height:1.1}
.rx-zone .dot{position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;background:radial-gradient(circle,#fff 0 22%,var(--c) 24% 100%);pointer-events:auto}
.rx-zone.go{background:#17a44b}.rx-zone.wait{background:#8e2433}.rx-zone.foul{background:#3a3d4a}
`;document.head.append(style);

const pick=(list,cur,set)=>{const row=h('div.pg-pick');const draw=()=>row.replaceChildren(...list.map(([v,t])=>h('button'+(v===cur?'.on':''),{type:'button',onclick:()=>{cur=v;set(v);draw()}},t)));draw();return row};
const rand=(a,b)=>a+Math.random()*(b-a);
function seeded(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const buzz=()=>{try{navigator.vibrate?.(120)}catch{}};

// who won: the best total, by team or alone. if every side is level, nobody does
function winners(scores,teams,out=[]){
  const side=i=>teams?i%2:i,total={};
  scores.forEach((v,i)=>{if(!out.includes(i))total[side(i)]=(total[side(i)]||0)+v});
  const sides=Object.keys(total),best=Math.max(...Object.values(total));
  if(sides.length>1&&sides.every(k=>total[k]===best))return[];
  return scores.map((_,i)=>i).filter(i=>!out.includes(i)&&total[side(i)]===best)}
function verdict(win,names,teams,me){
  if(!win.length)return"It's a draw!";
  if(teams)return me>=0&&win.includes(me)?'Your team wins! 🎉':TEAM[win[0]%2]+' team wins!';
  if(win.includes(me)&&win.length===1)return'You win! 🎉';
  return win.map(i=>names[i]).join(' and ')+(win.length>1?' tie for first!':' wins!')}

// ---------- the memory board ----------
function memoryBoard(total,onPick){
  const cols=total>24?6:4;
  const cards=Array.from({length:total},(_,i)=>h('button',{type:'button',ariaLabel:'Card '+(i+1),onclick:()=>onPick(i)},h('i',null,h('span',null,'?'),h('span'))));
  const el=h('div.mm',null,cards);el.style.setProperty('--n',cols);
  // narrow enough that every row is on screen at once
  const rows=Math.ceil(total/cols);el.style.maxWidth=Math.max(240,Math.min(460,(innerHeight-345)/rows*.75*cols))+'px';
  return{el,show(i,face,cls,color){const b=cards[i];if(face!==null&&face!==undefined)b.querySelector('span:last-child').textContent=FACES[face];
    const up=face!==null&&face!==undefined;if(up&&!b.classList.contains('up'))beep(520,.05);
    b.classList.toggle('up',up);b.classList.toggle('done',cls==='done');b.classList.toggle('miss',cls==='miss');if(color)b.style.setProperty('--c',color)}}}

// ---------- one reaction round ----------
// plays the round in every zone at once. every phone given the same type and seed sees the same thing
function reactRound({type,seed,zones,later,onDone,bots={}}){
  const r=seeded(seed),state=zones.map(()=>({ms:null,done:false}));let liveAt=0,finished=false;
  const paint=(cls,fill)=>zones.forEach((z,i)=>{if(state[i].done)return;z.el.className='rx-zone'+(z.flip?' flip':'')+(cls?' '+cls:'');z.body.replaceChildren(...fill(i))});
  const text=(big,small)=>()=>[h('span.big',null,big),small?h('small',null,small):null].filter(Boolean);
  function settle(i,ms){
    const s=state[i];if(s.done||finished)return;s.done=true;s.ms=ms;
    const z=zones[i];z.el.className='rx-zone'+(z.flip?' flip':'')+(ms<0?' foul':'');
    z.body.replaceChildren(h('span.big',null,ms<0?'✖':ms+' ms'),h('small',null,ms<0?(liveAt?'Missed it':'Too soon!'):'Got it'));
    if(ms<0){beep(150,.2,'sawtooth');if(!bots[i])buzz()}else beep(880,.08);
    if(state.every(s=>s.done)){finished=true;later(()=>onDone(state.map(s=>s.ms)),600)}}
  const tap=(i,onDot)=>{if(state[i].done||finished)return;
    if(!liveAt||(type==='target'&&!onDot))return settle(i,-1);
    settle(i,Math.round(performance.now()-liveAt))};
  zones.forEach((z,i)=>{z.el.onpointerdown=e=>{e.preventDefault();if(!bots[i])tap(i,e.target.classList.contains('dot'))}});

  function live(){
    if(finished)return;liveAt=performance.now();beep(1100,.12,'square');
    for(const i in bots){const[base,spread]={easy:[520,170],medium:[390,100],hard:[290,60]}[bots[i]];const extra=type==='green'?0:type==='target'?120:180;
      later(()=>settle(+i,Math.round(base+extra+rand(-spread,spread))),base+extra+rand(-spread,spread))}
    later(()=>zones.forEach((_,i)=>settle(i,-1)),3000)}
  // a bot sometimes jumps the gun
  const slip=()=>{for(const i in bots)if(!state[i].done&&Math.random()<{easy:.05,medium:.025,hard:.008}[bots[i]])settle(+i,-1)};

  paint('',text('👀',TASK[type]));
  const wait=1300;
  if(type==='green'||type==='target'){
    const delay=wait+1200+r()*3200,x=15+r()*70,y=20+r()*60;
    later(()=>paint(type==='green'?'wait':'',type==='green'?text('Wait…'):text('','Wait for the dot…')),wait);
    later(()=>{if(finished)return;
      if(type==='green')paint('go',text('TAP!'));
      else paint('',i=>{const d=h('i.dot');d.style.left=x+'%';d.style.top=y+'%';return[d]});
      // the dot has to sit on the whole zone, not on the centred text
      live()},delay);
    later(slip,wait+600)
  }else{
    const step=type==='star'?750:1100,at=2+(r()*5|0),frames=[];
    const shapes=['🔺','🔵','🟩','🔶','🌙','❤️'],words=[['RED','#ff4d5e'],['BLUE','#3ea8ff'],['GREEN','#3ddc77'],['YELLOW','#ffd94a']];
    let last=-1;
    for(let n=0;n<=at;n++){
      if(type==='star'){let k;do k=r()*shapes.length|0;while(k===last);last=k;frames.push(n===at?'⭐':shapes[k])}
      else{const w=r()*4|0;let ink;do ink=n===at?w:r()*4|0;while(n!==at&&ink===w);frames.push([words[w][0],words[ink][1]])}}
    frames.forEach((f,n)=>later(()=>{if(finished)return;
      paint('',type==='star'?text(f):()=>{const s=h('span.big',null,f[0]);s.style.color=f[1];return[s]});
      if(n===at)live();else{beep(300,.03);slip()}},wait+n*step))}
  return{state}}
const zoneFor=(name,color,flip)=>{const body=h('div'),el=h('button.rx-zone'+(flip?'.flip':''),{type:'button',ariaLabel:name},body);el.style.setProperty('--c',color);el.oncontextmenu=e=>e.preventDefault();return{el,body,flip}};
const fastest=ms=>{let best=null;ms.forEach((v,i)=>{if(v!==null&&v>=0&&(best===null||v<ms[best]))best=i});return best};

function mountParty(G,root,mode,net){
  const page='#game/'+G.id,online=mode==='online',rid=online?net.room||'':'',memory=G.kind==='memory';
  let dead=false,size=G.size,teams=false,count=mode==='local'?2:1,level='medium',gen=0;
  const timers=new Set();
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!dead)fn()},ms);timers.add(t);return t};
  const stop=()=>{gen++;timers.forEach(clearTimeout);timers.clear()};
  const back=(label,href)=>h('a.ghost',{href},'← '+label);

  // header, a plate per player, a status line, the game itself and the end screen
  function frame(backLink,extra,names,team){
    const plates=names.map((n,i)=>{const score=h('span',null,'0'),el=h('div.pg-p',null,h('b',null,(team?(i%2?'🔴 ':'🔵 '):'')+n),score);el.style.setProperty('--c',COL[i]);return{el,score}});
    const say=h('div.pg-say',{role:'status'}),area=h('div'),over=h('div.pg-over');
    root.replaceChildren(h('div.pg',null,h('div.pg-head',null,backLink,extra),h('div.pg-plates',null,plates.map(p=>p.el)),say,over,area));
    return{area,over,say:t=>say.textContent=t,scores:(list,turn,out=[])=>plates.forEach((p,i)=>{p.score.textContent=list[i]??0;p.el.classList.toggle('on',i===turn);p.el.style.opacity=out.includes(i)?.35:1})}}

  // ----- bots and one phone -----
  function setup(){
    stop();
    const local=mode==='local',box=h('div.box');
    const draw=()=>{const four=(local?count:count+1)===4;if(!four)teams=false;box.replaceChildren(...[
      h('b',null,local?'How many players?':'How many bots?'),pick(local?[[2,'2'],[3,'3'],[4,'4']]:[[1,'1'],[2,'2'],[3,'3']],count,v=>{count=v;draw()}),
      local?null:h('b',null,'Bot level'),local?null:pick([['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v),
      h('b',null,G.sizeLabel),pick(G.sizes,size,v=>size=v),
      four?h('b',null,'Teams'):null,four?pick([[false,'Everyone for themselves'],[true,'2 vs 2']],teams,v=>teams=v):null,
      h('div.mute',null,G.how),h('button.btn',{type:'button',onclick:solo},'Play')].filter(Boolean))};
    draw();root.replaceChildren(back(G.name,page),h('h2',{style:'margin:14px 0'},local?'One phone':G.name+' vs bots'),box)}
  function solo(){
    stop();
    const local=mode==='local',n=local?count:count+1;
    const names=Array.from({length:n},(_,i)=>local?'P'+(i+1):i?BOTS[i-1]:'You'),team=teams&&n===4;
    (memory?soloMemory:soloReact)(n,names,team,local)}
  const again=(f,names,scores,team,local)=>{const win=winners(scores,team);if(win.length&&(local||win.includes(0)))beep(900,.35);
    scrollTo(0,0);
    f.over.replaceChildren(h('h2',null,verdict(win,names,team,local?-1:0)),h('button.btn',{type:'button',onclick:solo},'Play again'),h('button.ghost',{type:'button',onclick:setup},'Change settings'))};

  function soloMemory(n,names,team,local){
    const deck=[...Array(size).keys()].flatMap(i=>[i,i]);for(let i=deck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
    const f=frame(back(G.name,page),h('button.ghost',{type:'button',onclick:setup},'Menu'),names,team);
    const scores=names.map(()=>0),done=new Set(),memo=new Map(),recall={easy:.25,medium:.55,hard:.92}[level];
    let turn=0,first=null,busy=false;
    const isBot=()=>!local&&turn>0;
    const board=memoryBoard(deck.length,i=>{if(!busy&&!isBot())flip(i)});
    f.area.replaceChildren(board.el);
    const status=()=>{f.scores(scores,turn);f.say(names[turn]==='You'?'Your turn':names[turn]+"'s turn")};
    function flip(i){
      if(done.has(i)||i===first)return;
      board.show(i,deck[i]);
      if(!local&&Math.random()<recall)memo.set(i,deck[i]);
      if(first===null){first=i;return}
      const a=first;first=null;busy=true;
      if(deck[a]===deck[i]){
        done.add(a);done.add(i);memo.delete(a);memo.delete(i);scores[turn]++;beep(880,.15);
        board.show(a,deck[a],'done',COL[turn]);board.show(i,deck[i],'done',COL[turn]);
        if(done.size===deck.length){f.scores(scores,-1);f.say('All matched!');return again(f,names,scores,team,local)}
        later(()=>{busy=false;status();if(isBot())bot()},500)}
      else{
        board.show(a,deck[a],'miss');board.show(i,deck[i],'miss');
        later(()=>{board.show(a,null);board.show(i,null);turn=(turn+1)%n;busy=false;status();if(isBot())bot()},1200)}}
    function bot(){
      const left=deck.map((_,i)=>i).filter(i=>!done.has(i)),any=list=>list[Math.random()*list.length|0];
      const pairs=[...memo].filter(([i,v])=>[...memo].some(([j,w])=>j!==i&&w===v));
      const a=pairs.length?pairs[0][0]:any(left.filter(i=>!memo.has(i)).length?left.filter(i=>!memo.has(i)):left);
      later(()=>{flip(a);later(()=>{const twin=[...memo].find(([j,v])=>j!==a&&v===deck[a]);
        flip(twin?twin[0]:any(left.filter(i=>i!==a&&!memo.has(i)).length?left.filter(i=>i!==a&&!memo.has(i)):left.filter(i=>i!==a)))},700)},700)}
    status()}

  function soloReact(n,names,team,local){
    const f=frame(back(G.name,page),h('button.ghost',{type:'button',onclick:setup},'Menu'),names,team);
    const scores=names.map(()=>0),my=gen;let round=0,lastType='';
    const zones=local?names.map((name,i)=>zoneFor(name,COL[i],n===2?i===1:i<2)):[zoneFor('You',COL[0],false)];
    const wrap=h('div.rx'+(local?'.p'+n+'.duo':''),null,zones.map(z=>z.el));f.area.replaceChildren(wrap);
    function next(){
      if(my!==gen)return;
      round++;const types=Object.keys(TASK).filter(t=>t!==lastType),type=round===1?'green':types[Math.random()*types.length|0];lastType=type;
      f.say(round>size?'Tie breaker!':'Round '+round+' of '+size);f.scores(scores,-1);
      // against bots there's one zone on screen, and the bots play along out of sight
      const all=local?zones:[zones[0],...names.slice(1).map((nm,i)=>zoneFor(nm,COL[i+1]))];
      const bots={};if(!local)for(let i=1;i<n;i++)bots[i]=level;
      reactRound({type,seed:Math.random()*2e9|0,zones:all,later,bots,onDone(ms){
        if(my!==gen)return;
        const w=fastest(ms);if(w!==null)scores[w]++;f.scores(scores,w??-1);
        f.say(w===null?'Nobody got it':(names[w]==='You'?'You take':names[w]+' takes')+' the round');
        if(!local)zones[0].body.replaceChildren(...ms.map((v,i)=>{const s=h('span',null,names[i]+'  '+(v<0?'✖':v+' ms'));s.style.color=COL[i];return s}));
        const tied=winners(scores,team).length!==(team?2:1);
        if(round>=size&&(!tied||round>=size+3))return again(f,names,scores,team,local);
        later(next,2400)}})}
    later(next,400)}

  // ----- online -----
  const go=id=>{location.hash='game/'+G.id+'/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?'Online '+G.name+" isn't set up in the database yet.":"Couldn't connect. Try again.";
  let room=null,shown='',poll=null,channel=null,syncing=false,again_=false,view=null;const sentTo=new Set();
  const nameIn=u=>u===net.me?'You':net.people()[u]?.display_name||'Friend';
  const lost=text=>{stop();view=null;shown='lost';root.replaceChildren(back('Lobby',page+'/online'),h('div.box',null,text))};

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back(G.name,page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'2 to 4 players. 4 can play 2 vs 2.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'party_create',{kind:G.id})},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'party_join',{room_code:code.value,kind:G.id})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'Winners get 35 coins and a point.'));
    const{data,error}=await net.sb.from('party_rooms').select('id,code,status,host,players,invited').eq('game',G.id).neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  function waiting(){
    stop();const note=h('div.mute',{role:'status'}),host=room.host===net.me,k=room.players.length;if(k<4)teams=false;
    const invite=f=>h('button.ghost',{type:'button',disabled:sentTo.has(f.id),onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:G.invite+' Play '+G.name+' with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name;if(!error)sentTo.add(f.id)}},(sentTo.has(f.id)?'Sent to ':'Invite ')+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby',page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/4)'),room.players.map((u,i)=>h('div',null,nameIn(u)+(u===room.host?' · host':'')+(teams&&host?' · '+TEAM[i%2]+' team':'')))),
      host?h('div.box',null,h('b',null,G.sizeLabel),pick(G.sizes,size,v=>size=v),
        k===4?h('b',null,'Teams'):null,k===4?pick([[false,'Everyone for themselves'],[true,'2 vs 2']],teams,v=>{teams=v;waiting()}):null,
        h('button.btn',{type:'button',disabled:k<2,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('party_start',{rid:room.id,size,teams});if(error&&!dead)note.textContent=problem(error);sync()}},k<2?'Waiting for someone to join…':'Start game'))
      :h('div.box',null,h('div.mute',null,'Waiting for the host to start. '+G.how)),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('party_leave',{rid:room.id});location.hash=page+'/online'}},host?'Close room':'Leave room'),
      !host||room.invited||k>=4?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  function match(){
    stop();
    const seats=room.seats,me=seats.indexOf(net.me),names=seats.map(nameIn);
    let armed=false,paid=false;
    const leave=h('button.ghost.bad',{type:'button',onclick:async()=>{if(!armed){armed=true;leave.textContent='Sure?';return}
      await net.sb.rpc('party_leave',{rid:room.id});location.hash=page+'/online'}},'Leave');
    const f=frame(back('Lobby',page+'/online'),leave,names,room.teams);
    function end(){
      leave.hidden=true;const win=room.winners||[];
      if(!paid){paid=true;if(win.includes(me))beep(900,.35)}
      f.over.replaceChildren(h('h2',null,verdict(win,names,room.teams,me)),
        h('div.mute',null,room.coins_paid?(win.includes(me)?'+'+room.coins_paid+' coins and 1 point':win.map(i=>names[i]).join(' and ')+' got '+room.coins_paid+' coins'):''),
        h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('party_rematch',{rid:room.id});if(dead)return;if(error)return void f.say(problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'))}
    // if someone stops playing, anyone can move the game on once their time is up
    const nudge=()=>{if(room.status==='playing'&&room.left_ms<0)net.sb.rpc('party_tick',{rid:room.id}).then(()=>sync())};
    view=memory?onlineMemory(f,seats,me,names,end,nudge):onlineReact(f,me,names,end,nudge)}

  function onlineMemory(f,seats,me,names,end,nudge){
    let board=null,peek=null,peekUntil=0,sending=false,owner={};
    const draw=()=>{
      const s=room.state,showing=peek&&performance.now()<peekUntil;
      s.cards.forEach((face,i)=>{
        if(showing&&(i===peek.a||i===peek.b))return board.show(i,i===peek.a?peek.sa:peek.sb,'miss');
        const got=s.own[i];board.show(i,face,got!==null?'done':'',got!==null?COL[got]:null)})};
    return{update(){
      const s=room.state;
      if(!board){board=memoryBoard(s.cards.length,async i=>{
        if(sending||room.status!=='playing'||room.turn!==me||room.state.cards[i]!==null||(peek&&performance.now()<peekUntil))return;
        sending=true;const{error}=await net.sb.rpc('memory_flip',{rid:room.id,card:i});sending=false;if(dead)return;if(error&&!/not your turn/.test(error.message))f.say(problem(error));sync()});
        f.area.replaceChildren(board.el);peek=s.peek||null}
      if(s.peek&&(!peek||s.peek.n!==peek.n)){peek=s.peek;peekUntil=performance.now()+1400;later(draw,1420)}
      draw();
      f.scores(room.scores,room.status==='playing'?room.turn:-1,room.quit);
      if(room.status==='done'){f.say('Game over');end()}
      else{f.say((room.turn===me?'Your turn':names[room.turn]+"'s turn")+(room.left_ms<10000?' · '+Math.max(0,Math.ceil(room.left_ms/1000))+'s':''));nudge()}}}}

  function onlineReact(f,me,names,end,nudge){
    const zone=zoneFor('You',COL[me],false),my=gen;f.area.replaceChildren(h('div.rx',null,zone.el));
    let playing=0,sent=0,seenLast=0,finished=false;
    const results=last=>{zone.el.onpointerdown=null;zone.el.className='rx-zone';
      zone.body.replaceChildren(h('span',null,last.winner===null?'Nobody got it':(last.winner===me?'You take':names[last.winner]+' takes')+' the round'),
        ...names.map((nm,i)=>{const v=last.ms[i];const s=h('small',null,nm+'  '+(v===undefined||v===null?'–':v<0?'✖':v+' ms'));s.style.color=COL[i];return s}))};
    const send=(n,ms)=>net.sb.rpc('reaction_tap',{rid:room.id,round:n,ms}).then(({error})=>{if(dead||my!==gen)return;if(error&&/fetch|network/i.test(error.message||''))return void later(()=>send(n,ms),1500);sync()});
    function play(){
      const s=room.state;if(my!==gen||room.status!=='playing'||playing===s.n)return;playing=s.n;
      if(s.got[me]!==undefined){sent=s.n;zone.body.replaceChildren(h('span',null,'Waiting for the others…'));return}
      reactRound({type:s.type,seed:s.seed,zones:[zone],later,onDone(ms){if(my!==gen||sent===s.n)return;sent=s.n;send(s.n,ms[0])}})}
    let holding=false;
    return{update(){
      const s=room.state;
      f.scores(room.scores,-1,room.quit);
      f.say(room.status==='done'?'Game over':s.n>room.size?'Tie breaker!':'Round '+s.n+' of '+room.size);
      if(s.last&&s.last.n!==seenLast){
        const first=seenLast===0;seenLast=s.last.n;results(s.last);
        if(room.status==='playing'){holding=true;later(()=>{holding=false;play()},first?1200:3000)}}
      if(room.status==='done'){finished=true;return end()}
      if(!holding)play();
      nudge()}}}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again_=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('party_state',{rid});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost(shown.startsWith('wait')?'The host closed the room.':"That room is gone or you're not in it.");
      if(data.game!==G.id)return void lost('That code is for a different game.');
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('party_join',{room_code:data.code,kind:G.id});if(r.error)lost(problem(r.error));else again_=true;return}
        const k='wait:'+data.players.join();if(shown!==k){shown=k;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      if(shown!=='game'){shown='game';match()}
      view.update();
    }finally{syncing=false;if(again_){again_=false;sync()}}}

  async function startOnline(){
    if(!rid)return lobby();
    if(rid.startsWith('join-')){const{data,error}=await net.sb.rpc('party_join',{room_code:rid.slice(5),kind:G.id});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/'+G.id+'/online/'+data)}
    channel=net.sb.channel('party-'+rid).on('postgres_changes',{event:'*',schema:'public',table:'party_rooms',filter:'id=eq.'+rid},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;stop();clearInterval(poll);if(channel)net.sb.removeChannel(channel)};
}
window.IbiMemory={mount:(root,mode,net)=>mountParty(GAMES.memory,root,mode,net)};
window.IbiReaction={mount:(root,mode,net)=>mountParty(GAMES.react,root,mode,net)};
})();
