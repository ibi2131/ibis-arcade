// Ibi's Arcade: UNO table (online, bots, same screen). Rules live in uno-rules.js.
(()=>{
const U=window.IbiUnoRules, SAVE='ibi-uno';
const HEX={r:'#e83e55',y:'#f2b200',g:'#21a861',b:'#2f7cf0'}, CNAME={r:'Red',y:'Yellow',g:'Green',b:'Blue'};
const FACE={S:'⊘',R:'⇄',D:'+2',W:'★',F:'+4'};
const RULES=[['stack','Stacking','+2 goes on +2, +4 goes on anything'],['drawmatch','Draw until you can play',''],['sevenzero','7 and 0','7 swaps hands, 0 passes all hands along'],['teams','Teams (4 players)','Partners sit across']];

function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
let audio;
function beep(freq,len=.07){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=freq;
  g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.01)}catch{}}

const faceOf=c=>U.wild(c)?FACE[c]:FACE[c[1]]||c[1];
const cardName=c=>c==='W'?'Wild':c==='F'?'Wild draw four':CNAME[c[0]]+' '+({S:'skip',R:'reverse',D:'draw two'}[c[1]]||c[1]);
// our own card look: solid tile, big figure, small corner figure
function card(c,tag='div',extra=''){
  const e=h(tag+'.un-card'+extra+(U.wild(c)?'.wild':''),null,h('small',null,faceOf(c)),h('b',null,faceOf(c)),U.wild(c)?h('span.un-quad',null,h('i'),h('i'),h('i'),h('i')):null);
  if(!U.wild(c))e.style.setProperty('--c',HEX[c[0]]);e.title=cardName(c);e.setAttribute('aria-label',cardName(c));if(tag==='button')e.type='button';return e}

const css=`
.un{display:grid;gap:10px;max-width:560px;margin:0 auto;min-width:0}
.un-head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.un-others{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.un-p{flex:1 1 86px;max-width:130px;min-width:0;background:var(--card);border:2px solid transparent;border-radius:12px;padding:7px 8px;text-align:center;transition:transform .35s var(--spring)}
.un-p div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;font-size:.86rem}
.un-p small{display:block;color:var(--mute);font-size:11px}
.un-p.on{border-color:var(--a);background:color-mix(in srgb,var(--a) 24%,var(--card));transform:scale(1.06)}
.un-p.mate{box-shadow:inset 0 -3px var(--ok)}
.un-fan{display:flex;justify-content:center;height:20px;margin:3px 0}
.un-fan i{width:12px;height:19px;border-radius:3px;background:var(--a);border:1.5px solid #fff;margin-left:-6px}
.un-fan i:first-child{margin:0}
.un-table{position:relative;display:grid;justify-items:center;gap:10px;padding:16px 10px;border-radius:18px;background:var(--card);border:3px solid var(--c);transition:border-color .3s}
.un-piles{display:flex;align-items:center;gap:22px}
.un-card{--c:#23212e;position:relative;flex:none;width:58px;height:86px;border-radius:10px;border:3px solid #fff;background:linear-gradient(160deg,#fff3,#0000 45%),var(--c);color:#fff;display:grid;place-items:center;padding:0;box-shadow:0 3px 8px #0007;font-family:var(--disp);text-shadow:0 2px 0 #0005}
.un-card b{font-size:1.9rem;line-height:1}
.un-card small{position:absolute;top:2px;left:5px;font-size:.72rem;font-weight:700}
.un-card.wild b{margin-bottom:18px;font-size:1.6rem}
.un-quad{position:absolute;bottom:8px;display:grid;grid-template-columns:12px 12px;grid-auto-rows:12px;gap:2px}
.un-quad i{border-radius:3px}.un-quad i:nth-child(1){background:#e83e55}.un-quad i:nth-child(2){background:#f2b200}.un-quad i:nth-child(3){background:#21a861}.un-quad i:nth-child(4){background:#2f7cf0}
.un-deck{width:58px;height:86px;padding:0;border-radius:10px;border:3px solid #fff;background:repeating-linear-gradient(45deg,var(--a) 0 8px,#4d3fd0 8px 16px);color:#fff;font:700 .85rem var(--disp);box-shadow:3px 3px 0 #2c247c,6px 6px 0 #1b1650}
.un-deck:disabled{opacity:1;cursor:default}
.un-deck.go{animation:un-bob .65s ease-in-out infinite alternate;box-shadow:0 0 18px var(--a)}
@keyframes un-bob{to{transform:translateY(-6px) scale(1.05)}}
.un-top.pop{animation:un-pop .45s var(--spring)}
@keyframes un-pop{from{transform:translateY(-34px) rotate(-18deg) scale(1.35);opacity:.3}}
.un-info{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;font-size:.82rem;font-weight:600}
.un-info span{background:var(--rail);border-radius:20px;padding:4px 11px}
.un-info .col{background:var(--c);color:#fff}
.un-info .pend{background:var(--bad);color:#2a0910}
.un-say{min-height:2.8em;text-align:center;font-weight:600;line-height:1.4}
.un-say small{display:block;color:var(--mute);font-weight:400}
.un-acts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;min-height:44px}
.un-acts .shout{background:#ffc21f;color:#2a1d00;font-family:var(--disp);animation:un-bob .5s ease-in-out infinite alternate}
.un-hand{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-content:flex-start;padding:12px 4px 6px;max-height:300px;overflow-y:auto}
.un-hand .un-card{cursor:default;opacity:.55;transition:transform .2s var(--spring),opacity .2s}
.un-hand .un-card.ok{opacity:1;cursor:pointer;transform:translateY(-9px);box-shadow:0 8px 14px #0008,0 0 0 2px var(--a)}
.un-hand .un-card.ok:active{transform:translateY(-14px) scale(1.08)}
.un-hand.idle .un-card{opacity:1}
.un-over{position:fixed;inset:0;display:grid;place-items:center;background:#0a0a0ed9;z-index:40;padding:16px}
.un-over.solid{background:var(--bg)}
.un-over .box{width:min(300px,100%);text-align:center;margin:0}
.un-colors{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.un-colors button{height:70px;border:3px solid #fff;border-radius:14px;color:#fff;font:700 1.05rem var(--disp)}
.un-num{display:flex;gap:6px}
.un-num button{flex:1;background:var(--rail);border:2px solid transparent;border-radius:12px;padding:11px 0;font:700 1.15rem var(--disp)}
.un-num button.on{border-color:var(--a)}
.un-num button:disabled{opacity:.3}
.un-rule{display:flex;gap:10px;align-items:flex-start;text-align:left}
.un-rule input{width:18px;height:18px;flex:none;margin:2px 0 0;padding:0;accent-color:var(--a)}
.un-rule>span{flex:1;min-width:0}
.un-rule small{display:block;color:var(--mute)}
.un-set{display:grid;gap:10px}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

function mount(root,mode,net){
  const online=mode==='online';
  let dead=false,ui=null,timer=null,gen=0;
  let g=null,humans=[],viewer=null,lastTop='';
  let room=null,offset=0,syncing=false,again=false,busy=false,poll=null,shown='',closed=false,botKey='';
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const later=(fn,ms)=>{clearTimeout(timer);const mine=gen;timer=setTimeout(()=>{if(!dead&&mine===gen)fn()},ms)};
  const label=s=>{
    if(online){const x=room.seats[s];return x==='bot'?'Bot '+(s+1):x===net.me?'You':net.people()[x]?.display_name||'Player '+(s+1)}
    const k=humans.indexOf(s);return k<0?'Bot '+(s+1):humans.length===1?'You':'Player '+(k+1)};
  const tell=e=>{const who=label(e.s);
    if(e.k==='play'){const v=e.c.slice(1);return who+' played '+cardName(e.c)+(U.wild(e.c)?', picked '+CNAME[e.col]:v==='S'?'. Skip!':v==='R'?'. Reverse!':'')}
    if(e.k==='draw')return who+' drew '+e.cnt+(e.cnt===1?' card':' cards');
    if(e.k==='pass')return who+' passed';
    if(e.k==='uno')return who+' shouted UNO!';
    if(e.k==='catch')return who+' caught '+label(e.t)+' not saying UNO! +2';
    if(e.k==='swap')return who+' swapped hands with '+label(e.t);
    if(e.k==='rotate')return 'All hands moved along!';
    if(e.k==='challenge')return e.won?who+' challenged and caught a bluff! '+label(e.t)+' draws 4':who+' challenged and lost, drew '+e.cnt;
    return ''};

  // ----- the table, shared by every mode -----
  function layout(backLink,extra){
    const others=h('div.un-others'),deck=h('button.un-deck',{type:'button',ariaLabel:'Draw'}),top=h('div'),info=h('div.un-info'),table=h('div.un-table',null,h('div.un-piles',null,deck,top),info);
    const say=h('div.un-say',{role:'status'}),acts=h('div.un-acts'),hand=h('div.un-hand'),over=h('div.un-over');over.hidden=true;
    ui={others,deck,top,info,table,say,acts,hand,over};lastTop='';
    root.replaceChildren(h('div.un',null,h('div.un-head',null,backLink,extra),others,table,say,acts,hand,over))}

  // v: what this player may see. seat: their seat, or null. on: the buttons
  function paint(v,seat,on){
    const n=v.players,start=seat??0;
    const order=Array.from({length:n},(_,i)=>(start+i)%n).filter(s=>s!==seat);
    ui.others.replaceChildren(...order.map(s=>{const c=v.counts[s];
      const id=online&&room.seats[s],p=id&&id!=='bot'&&net.people()[id];
      const chip=h('div.un-p'+(v.turn===s&&v.winner===null?'.on':'')+(v.rules.teams&&seat!==null&&s%2===seat%2?'.mate':''),null,h('div',null,p?net.name(p):label(s)),
        h('div.un-fan',null,Array.from({length:Math.min(c,8)},()=>h('i'))),h('small',null,c+(c===1?(v.called[s]?' card · UNO!':' card'):' cards')));if(p)chip.dataset.uid=id;return chip}));
    ui.table.style.setProperty('--c',HEX[v.color]);
    const t=card(v.top,'div','.un-top');if(lastTop&&lastTop!==v.top+v.n&&v.log.at(-1)?.k==='play'){t.classList.add('pop');beep(520,.08)}lastTop=v.top+v.n;ui.top.replaceChildren(t);
    const mine=seat!==null&&v.turn===seat&&v.winner===null;
    ui.deck.textContent=v.pending&&mine?'+'+v.pending:'DRAW';
    const canDraw=mine&&!v.drawn;ui.deck.disabled=!canDraw;ui.deck.classList.toggle('go',canDraw&&!v.playable.length);ui.deck.onclick=()=>on.act({a:'draw'});
    ui.info.replaceChildren(...[h('span.col',null,CNAME[v.color]),h('span',null,v.dir===1?'↻ clockwise':'↺ reversed'),v.pending?h('span.pend',null,'+'+v.pending+' waiting'):null,h('span',null,v.left+' in deck')].filter(Boolean));
    const lines=v.log.slice(-3).map(tell).filter(Boolean);
    const head=v.winner!==null?label(v.winner)+(label(v.winner)==='You'?' win!':' wins!'):mine?(v.drawn?'You drew a card you can play. Play it or pass.':v.pending?(v.playable.length?'Stack a card, or take '+v.pending+'.':'Tap the deck to take '+v.pending+'.'):v.playable.length?'Your turn!':'Nothing matches. Tap the deck.'):label(v.turn)+"'s turn";
    ui.say.replaceChildren(head,h('small',null,lines.slice(-2).join(' · ')));
    const a=[];
    if(v.winner===null&&seat!==null){
      if(!v.called[seat]&&((mine&&v.counts[seat]===2&&v.playable.length)||v.vuln===seat))a.push(h('button.btn.shout',{onclick:()=>on.shout()},'UNO!'));
      if(v.vuln!==null&&v.vuln!==seat)a.push(h('button.btn.shout',{onclick:()=>on.snitch()},'Catch '+label(v.vuln)+'!'));
      if(mine&&v.drawn)a.push(h('button.btn',{onclick:()=>on.act({a:'pass'})},'Pass'));
      if(v.challenge&&mine)a.push(h('button.ghost',{onclick:()=>on.act({a:'challenge'})},'Challenge the +4'));
    }
    ui.acts.replaceChildren(...a);
    const rank=c=>U.wild(c)?99+(c==='F'):'rygb'.indexOf(c[0])*20+'0123456789SRD'.indexOf(c[1]);
    ui.hand.classList.toggle('idle',!mine);
    let usedDrawn=false;
    ui.hand.replaceChildren(...v.hand.slice().sort((x,y)=>rank(x)-rank(y)).map(c=>{
      let ok=mine&&v.playable.includes(c);if(v.drawn){ok=ok&&!usedDrawn;if(ok)usedDrawn=true}
      const e=card(c,'button',ok?'.ok':'');e.onclick=()=>{if(ok)choose(v,seat,c,on)};return e}))}

  function sheet(...kids){ui.over.classList.remove('solid');ui.over.replaceChildren(h('div.box',null,...kids));ui.over.hidden=false}
  const hide=()=>{ui.over.hidden=true};
  // wilds need a colour, sevens may need a target
  function choose(v,seat,c,on){
    if(U.wild(c))return sheet(h('b',null,'Pick a colour'),h('div.un-colors',null,U.COLORS.map(col=>{const b=h('button',{type:'button',onclick:()=>{hide();on.act({a:'play',card:c,color:col})}},CNAME[col]);b.style.background=HEX[col];return b})),h('button.ghost',{onclick:hide},'Cancel'));
    if(v.rules.sevenzero&&c[1]==='7'&&v.hand.length>1)return sheet(h('b',null,'Swap hands with who?'),
      v.counts.map((k,s)=>s===seat?null:h('button.btn',{onclick:()=>{hide();on.act({a:'play',card:c,target:s})}},label(s)+' ('+k+')')).filter(Boolean),h('button.ghost',{onclick:hide},'Cancel'));
    on.act({a:'play',card:c})}

  // ----- rule switches -----
  const ruleBoxes=(rules,total)=>RULES.filter(r=>r[0]!=='teams'||total===4).map(([k,name,help])=>h('label.un-rule',null,
    h('input',{type:'checkbox',checked:!!rules[k],onchange:e=>{rules[k]=e.target.checked}}),h('span',null,name,help?h('small',null,help):null)));
  const numbers=(min,value,set,max=6)=>h('div.un-num',null,Array.from({length:max},(_,i)=>i+1).map(k=>h('button'+(k===value?'.on':''),{type:'button',disabled:k<min,onclick:()=>set(k)},String(k))));

  // ----- same screen and bots -----
  const saved=()=>{try{const s=JSON.parse(localStorage.getItem(SAVE));return s?.g?.hands&&s.mode===mode?s:null}catch{return null}};
  const keep=()=>{try{g.winner===null?localStorage.setItem(SAVE,JSON.stringify({g,humans,mode})):localStorage.removeItem(SAVE)}catch{}};
  const rules={stack:false,drawmatch:false,sevenzero:false,teams:false};
  function setup(){
    gen++;clearTimeout(timer);let people=mode==='bots'?1:2,total=mode==='bots'?4:2;const box=h('div.box'),old=saved();
    const draw=()=>{box.replaceChildren(...[
      mode==='local'?[h('b',null,'How many people on this phone?'),numbers(2,people,k=>{people=k;total=Math.max(total,k);draw()})]:null,
      h('b',null,'Players at the table'),numbers(Math.max(2,people),total,k=>{total=k;draw()}),
      h('div.mute',null,total===people?'No bots.':(total-people)+(total-people>1?' bots':' bot')+' will play.'),
      h('b',null,'House rules'),ruleBoxes(rules,total),
      h('button.btn',{onclick:()=>{const g2=U.create(total,rules);
        // people sit spread around the table
        humans=Array.from({length:people},(_,i)=>Math.floor(i*total/people));g=g2;g.turn=Math.random()*total|0;start()}},'Deal cards'),
      old?h('button.ghost',{onclick:()=>{g=old.g;humans=old.humans;start()}},'Continue last game'):null].flat().filter(Boolean))};
    draw();root.replaceChildren(back('UNO','#game/uno'),h('h2',{style:'margin:14px 0'},mode==='bots'?'UNO vs bots':'UNO on one phone'),box,h('small.mute',null,'Match the colour or the number. Say UNO before you play your second last card, or get caught and draw 2.'))}
  function start(){
    gen++;clearTimeout(timer);viewer=humans.length===1?humans[0]:null;
    layout(back('UNO','#game/uno'),h('button.ghost',{onclick:e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
      try{localStorage.removeItem(SAVE)}catch{}setup()}},'New game'));
    step()}
  const on={
    act:m=>{if(g.turn!==viewer)return;const ok=m.a==='play'?U.play(g,m.card,m.color,m.target):U[m.a](g);if(ok){if(m.a==='draw')beep(260,.1);step()}},
    shout:()=>{if(U.uno(g,viewer)){beep(880,.2);step()}},
    snitch:()=>{if(U.caught(g,viewer)){beep(140,.3);step()}}};
  function step(){
    clearTimeout(timer);keep();
    const bot=!humans.includes(g.turn);
    if(g.winner===null&&!bot&&humans.length>1&&viewer!==g.turn)return cover();
    paint(U.view(g,viewer),viewer,on);
    if(g.winner!==null)return finishLocal();
    hide();
    if(bot){
      const sloppy=g.vuln!==null&&humans.includes(g.vuln);
      later(()=>{if(sloppy&&g.vuln!==null&&Math.random()<.6)U.caught(g,g.turn);U.act(g);step()},sloppy?2400:1100)}}
  // hide the cards while the phone changes hands
  function cover(){
    const next=g.turn,v=g.vuln;viewer=null;paint(U.view(g,null),null,on);
    ui.over.classList.add('solid');
    ui.over.replaceChildren(h('div.box',null,h('b',{style:'font:700 1.5rem var(--disp)'},'Pass to '+label(next)),h('div.mute',null,g.log.slice(-2).map(tell).join(' · ')),
      h('button.btn',{onclick:()=>{viewer=next;step()}},"I'm "+label(next)+', show my cards'),
      v!==null&&humans.includes(v)?[h('button.ghost',{onclick:()=>{U.uno(g,v);beep(880,.2);keep();cover()}},label(v)+': UNO!'),
        v!==next?h('button.ghost',{onclick:()=>{U.caught(g,next);beep(140,.3);keep();cover()}},'Catch '+label(v)+'!'):null]:null));
    ui.over.hidden=false}
  function finishLocal(){
    const team=g.rules.teams,w=g.winner,text=team?'Team '+label(w)+' & '+label((w+2)%4)+' wins! 🎉':label(w)==='You'?'You win! 🎉':label(w)+' wins! 🎉';
    beep(900,.3);sheet(h('b',{style:'font:700 1.4rem var(--disp)'},text),h('button.btn',{onclick:()=>{const t=U.create(g.players,g.rules);t.turn=w;g=t;start()}},'Play again'),h('button.ghost',{onclick:setup},'Change setup'))}

  // ----- online -----
  const go=id=>{location.hash='game/uno/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full or already started.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online UNO isn't set up in the database yet.":"Couldn't connect. Try again.";
  const lost=text=>root.replaceChildren(back('Lobby','#game/uno/online'),h('div.box',null,text));

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('UNO','#game/uno'),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'Up to 6 players. You pick the rules and when to start.'),h('button.btn',{onclick:e=>run(e.currentTarget,'uno_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'uno_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'The winner gets 35 coins and an UNO point. In teams, both partners do.'));
    const{data,error}=await net.sb.rpc('uno_mine');
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data?.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  let total=0;const roomRules={stack:false,drawmatch:false,sevenzero:false,teams:false};
  function waiting(){
    const host=room.host===net.me,k=room.players.length,note=h('div.mute',{role:'status'});
    total=Math.min(6,Math.max(total||k,k,2));
    const invite=f=>h('button.ghost',{onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🃏 Play UNO with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name}},'Invite '+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    const setupBox=h('div.un-set');
    const draw=()=>setupBox.replaceChildren(...[h('b',null,'Players at the table'),numbers(Math.max(2,k),total,t=>{total=t;draw()}),
      h('div.mute',null,total===k?'No bots.':(total-k)+(total-k>1?' bots':' bot')+' will fill the empty seats.'),h('b',null,'House rules'),ruleBoxes(roomRules,total),
      h('button.btn',{disabled:k<2,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('uno_start',{rid:room.id,total,opts:roomRules});if(dead)return;if(error)note.textContent=problem(error);sync()}},'Deal cards')].flat());
    if(host)draw();
    root.replaceChildren(...[back('Lobby','#game/uno/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/6)'),room.players.map(id=>h('div',null,id===net.me?'You':net.people()[id]?.display_name||'Someone',id===room.host?' · host':'')),
        !host?h('div.mute',null,'Waiting for the host to start.'):k<2?h('div.mute',null,'Waiting for at least one more person. To play alone, use Bots.'):null),
      host?h('div.box',null,setupBox):null,
      h('button.ghost.bad',{onclick:async()=>{await net.sb.rpc('uno_leave',{rid:room.id});location.hash='game/uno/online'}},host?'Close room':'Leave room'),
      k<6&&!room.invited?h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.')):null].filter(Boolean))}

  async function send(fn,args){
    if(busy)return;busy=true;
    const{error}=await net.sb.rpc(fn,{rid:room.id,...args});busy=false;if(dead)return;
    if(error&&!/out of date/.test(error.message))ui.say.replaceChildren(problem(error));
    sync()}
  const netOn={
    act:m=>{ui.hand.classList.add('idle');ui.hand.querySelectorAll('.ok').forEach(e=>e.classList.remove('ok'));ui.deck.disabled=true;
      send('uno_do',{expect:room.n,act:m.a,c:m.card??null,col:m.color??null,target:m.target??null})},
    shout:()=>{beep(880,.2);send('uno_shout',{snitch:false})},
    snitch:()=>{beep(140,.3);send('uno_shout',{snitch:true})}};
  const botPlay=()=>send('uno_do',{expect:room.n,act:'bot'});
  const age=()=>Date.now()+offset-Date.parse(room.updated_at);

  function present(){
    const s=room.turn,me=room.me;
    // only redraw when something changed, so open pickers and scroll stay put
    const key=room.n+'|'+room.status+'|'+room.seats.join()+'|'+room.next_room;
    if(ui.key!==key){ui.key=key;hide();paint(room,me,netOn);if(room.status==='done')finishOnline()}
    if(room.status!=='playing')return;
    const who=room.seats[s];
    if(who==='bot'){
      // one phone runs the bots; the others step in if it goes quiet
      const driver=room.seats.find(x=>x!=='bot')===net.me,sloppy=room.vuln!==null&&room.seats[room.vuln]!=='bot';
      if(botKey!==key&&(driver||age()>7000)){botKey=key;later(()=>{botKey='';if(room.status==='playing'&&room.seats[room.turn]==='bot')botPlay()},driver?(sloppy?2200:700):0)}}
    else if(who!==net.me&&age()>41000&&!ui.acts.querySelector('.skip'))ui.acts.append(h('button.ghost.skip',{onclick:botPlay},'Play their turn for them'))}

  function finishOnline(){
    const w=room.winner;
    if(w===null){ui.say.replaceChildren('Game closed.');return}
    const me=room.me,team=room.rules.teams,iWon=me!==null&&(me===w||(team&&me%2===w%2));
    const text=iWon?'You win! 🎉':team?label(w)+' & '+label((w+2)%4)+' win!':label(w)+' wins!';
    const note=h('div.mute',null,room.coins_paid?(iWon?'+'+room.coins_paid+' coins and 1 UNO point':'Winner gets '+room.coins_paid+' coins'):'No coins this time.');
    if(closed)return;
    sheet(h('b',{style:'font:700 1.4rem var(--disp)'},text),note,
      h('button.btn',{onclick:async()=>{const{data,error}=await net.sb.rpc('uno_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'),
      h('button.ghost',{onclick:()=>{closed=true;hide()}},'Look at table'));
    if(iWon)beep(900,.3)}

  async function sync(){
    if(dead)return;if(syncing||busy){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('uno_state',{rid:net.room});if(dead)return;
      if(error){if(!shown)lost(problem(error));else if(ui?.say)ui.say.replaceChildren('Connection problem, retrying…');if(ui)ui.key='';return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;offset=Date.parse(data.now)-Date.now();
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('uno_join',{room_code:data.code});if(r.error)lost(problem(r.error));else again=true;return}
        const key='wait'+data.players.join();if(shown!==key){shown=key;waiting()}return}
      if(data.me===null)return void lost(data.players.includes(net.me)?'You left this game, so a bot took your seat.':'This game already started.');
      if(shown!=='game'){shown='game';gen++;layout(back('Lobby','#game/uno/online'),
        h('button.ghost.bad',{onclick:async e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
          await net.sb.rpc('uno_leave',{rid:room.id});location.hash='game/uno/online'}},'Leave game'))}
      present();
    }finally{syncing=false;if(again&&!busy){again=false;sync()}}}

  async function startOnline(){
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('uno_join',{room_code:net.room.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/uno/online/'+data)}
    // hands are secret, so there is no live table feed to listen to: just ask often
    poll=setInterval(()=>{if(!document.hidden)sync()},1100);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;gen++;clearTimeout(timer);clearInterval(poll)};
}
window.IbiUno={mount};
})();
