// Ibi's Arcade: chess (online, bots, same screen). Rules by chess.js, bot brain by Stockfish (GPL v3).
// Piece art: Cburnett, CC BY-SA 3.0, via cm-chessboard.
(()=>{
const CDN='https://cdn.jsdelivr.net/npm/';
// label, rough strength, stockfish skill, search depth, time cap ms, chance of a random move
const LEVELS=[['Baby','~400',0,1,200,.55],['Beginner','~700',0,1,200,.3],['Casual','~1000',0,2,300,.15],['Decent','~1200',2,3,500,.07],
 ['Club','~1500',5,5,800,0],['Strong','~1800',9,8,1200,0],['Expert','~2000',13,10,1800,0],['Master','~2400',17,14,2500,0],['Max','full power',20,22,4000,0]];
const SAVE='ibi-chess';
const read=()=>{try{return JSON.parse(localStorage.getItem(SAVE))}catch{return null}};
const write=v=>{try{v?localStorage.setItem(SAVE,JSON.stringify(v)):localStorage.removeItem(SAVE)}catch{}};
function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}

const script=src=>new Promise((ok,no)=>{const s=h('script',{src,onload:ok,onerror:()=>{s.remove();no()}});document.head.append(s)});
let assets, engineUrl;
function load(){return assets||=(async()=>{
  if(!window.Chess)await script(CDN+'chess.js@0.10.3/chess.js');
  const r=await fetch(CDN+'cm-chessboard@8.7.0/assets/pieces/standard.svg');if(!r.ok)throw 0;
  const holder=h('div',{id:'ch-sprite'});holder.style.cssText='position:absolute;width:0;height:0;overflow:hidden';holder.innerHTML=await r.text();document.body.append(holder);
})().catch(e=>{assets=null;throw e})}
async function engine(){
  if(!engineUrl){const r=await fetch(CDN+'stockfish.js@10.0.2/stockfish.js');if(!r.ok)throw 0;engineUrl=URL.createObjectURL(new Blob([await r.text()],{type:'text/javascript'}))}
  const w=new Worker(engineUrl);w.postMessage('uci');return w}
const piece=code=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 40 40');s.setAttribute('class','ch-pc ch-'+code[0]);
  const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#'+code);s.append(u);return s};

let audio;
function tick(freq){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.frequency.value=freq;
  g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.1)}catch{}}

function mount(root,mode,net){
  const online=mode==='online';
  let room=null,offset=0,ver=0,syncing=false,again=false,channel=null,poll=null,shown='',flagged=0,closed=false;
  let dead=false,game,cfg,worker=null,thinking=false,selected=null,hint=null,last=null,flipped=false,over=null,clock=null,timer=null,sureResign=false;
  const kill=()=>{if(worker)worker.terminate();worker=null;thinking=false};
  const mine=()=>mode==='local'||game.turn()===cfg.color;

  // ----- setup screen -----
  function setup(){
    kill();clearInterval(timer);const saved=read();
    const sel=(label,opts,val)=>{const s=h('select',null,opts.map(([v,t])=>h('option',{value:v},t)));s.value=val;return[h('label',null,label,s),s]};
    const[lv,level]=sel('Bot level',LEVELS.map((l,i)=>[i,`${l[0]} (${l[1]})`]),2);
    const[co,color]=sel('You play',[['w','White'],['b','Black'],['r','Random']],'w');
    const[ti,time]=sel('Clock',[[0,'No clock'],[3,'3 minutes'],[5,'5 minutes'],[10,'10 minutes']],0);
    const face=h('input',{type:'checkbox'});
    root.replaceChildren(h('a.ghost',{href:'#game/chess'},'← Chess'),h('h2',{style:'margin:14px 0'},mode==='bot'?'Play a bot':'Same screen'),
      h('div.box',null,mode==='bot'?[lv,co]:h('label.ch-check',null,face,'Sitting face to face (flip the far pieces)'),ti,
        h('button.btn',{onclick:()=>begin({level:+level.value,color:color.value==='r'?(Math.random()<.5?'w':'b'):color.value,minutes:+time.value,face:face.checked})},'Start game'),
        saved&&saved.mode===mode?h('button.ghost',{onclick:()=>begin(saved.cfg,saved)},'Continue last game'):null,
        mode==='bot'?h('small.mute',null,'Levels are rough estimates. Bot games give no coins or rating.'):null))}

  function begin(c,saved){
    cfg=c;game=new window.Chess();selected=hint=last=null;over=null;sureResign=false;
    if(saved){for(const m of saved.moves)last=game.move(m)}
    clock=cfg.minutes?(saved?.clock||{w:cfg.minutes*60000,b:cfg.minutes*60000}):null;
    flipped=mode==='bot'&&cfg.color==='b';layout();after()}

  // ----- game screen -----
  let board,status,top,bottom,controls,overlay,moves;
  function layout(){
    board=h('div.ch-board'+(cfg.face?'.ch-face':''));status=h('div.ch-status',{role:'status'});top=h('div.ch-player');bottom=h('div.ch-player');
    controls=h('div.ch-controls');overlay=h('div.ch-over');overlay.hidden=true;moves=h('div.ch-moves.mute');
    root.replaceChildren(h('div.ch-game',null,h('a.ghost',{href:'#game/chess'},'← Chess'),top,h('div.ch-wrap',null,board,overlay),bottom,status,controls,moves));
    board.onpointerdown=down;
    clearInterval(timer);let then=Date.now();
    if(clock)timer=setInterval(()=>{const now=Date.now(),gap=now-then;then=now;if(over||document.hidden||!game.history().length)return;
      const t=game.turn();clock[t]=Math.max(0,clock[t]-gap);
      if(!clock[t]){const other=t==='w'?'b':'w',bare=game.board().flat().filter(p=>p&&p.color===other).length===1;
        end(bare?'Draw: time ran out, but no mating material':(other==='w'?'White':'Black')+' wins on time')}else bars()},200)}

  const squares=()=>{const out=[];for(let r=8;r>=1;r--)for(let f=0;f<8;f++)out.push('abcdefgh'[f]+r);return flipped?out.reverse():out};
  function draw(animate){
    const targets=selected?game.moves({square:selected,verbose:true}):[];
    const king=game.in_check()?squares().find(s=>{const p=game.get(s);return p&&p.type==='k'&&p.color===game.turn()}):null;
    board.replaceChildren(...squares().map((s,i)=>{
      const dark=('abcdefgh'.indexOf(s[0])+ +s[1])%2===1,p=game.get(s),t=targets.find(m=>m.to===s);
      const d=h('div.ch-sq'+(dark?'.ch-dark':'')+(last&&(last.from===s||last.to===s)?'.ch-last':'')+(selected===s?'.ch-sel':'')+(hint&&(hint.from===s||hint.to===s)?'.ch-hint':'')+(king===s?'.ch-check':'')+(t?(p?'.ch-take':'.ch-dot'):''));
      d.dataset.sq=s;if(p)d.append(piece(p.color+p.type));
      if(i%8===0)d.append(h('span.ch-rank',null,s[1]));if(i>=56)d.append(h('span.ch-file',null,s[0]));
      return d}));
    if(animate&&last){const a=board.querySelector(`[data-sq="${last.from}"]`),b=board.querySelector(`[data-sq="${last.to}"]`),el=b?.querySelector('.ch-pc');
      if(el){const x=a.offsetLeft-b.offsetLeft,y=a.offsetTop-b.offsetTop,turned=cfg.face&&el.classList.contains('ch-b')?' rotate(180deg)':'';
        el.animate([{transform:`translate(${x}px,${y}px)${turned}`},{transform:'translate(0,0)'+turned}],{duration:180,easing:'ease-out'})}}
    bars()}
  function bars(){
    const gone={w:[],b:[]},start={p:8,n:2,b:2,r:2,q:1},worth={p:1,n:3,b:3,r:5,q:9},score={w:0,b:0};
    for(const c of 'wb'){for(const t in start){const have=game.board().flat().filter(p=>p&&p.color===c&&p.type===t).length;for(let i=have;i<start[t];i++)gone[c].push(c+t);score[c]+=have*worth[t]}}
    const bar=(el,c)=>{const name=mode==='local'?(c==='w'?'White':'Black'):c===cfg.color?'You':online?who(c==='w'?room.white:room.black):LEVELS[cfg.level][0]+' bot';
      const other=c==='w'?'b':'w',lead=score[c]-score[other],ms=clock?.[c];
      el.className='ch-player'+(!over&&game.turn()===c?' ch-turn':'');
      if(online)el.dataset.uid=c==='w'?room.white:room.black;
      el.replaceChildren(...[h('b',null,name),h('span.ch-taken',null,gone[other].map(piece),lead>0?h('small',null,'+'+lead):null),
        clock?h('span.ch-clock',null,Math.floor(Math.ceil(ms/1000)/60)+':'+String(Math.ceil(ms/1000)%60).padStart(2,'0')):null].filter(Boolean))};
    bar(bottom,flipped?'b':'w');bar(top,flipped?'w':'b')}

  function verdict(){
    if(game.in_checkmate())return 'Checkmate! '+(game.turn()==='w'?'Black':'White')+' wins';
    if(game.in_stalemate())return 'Draw by stalemate';
    if(game.insufficient_material())return 'Draw: not enough pieces to mate';
    if(game.in_threefold_repetition())return 'Draw by threefold repetition';
    if(game.in_draw())return 'Draw by the fifty-move rule';
    return null}
  function save(){if(!online)write(over?null:{mode,cfg,clock,moves:game.history()})}
  function end(text){over=text;kill();selected=hint=null;clearInterval(timer);save();draw();say();buttons();
    overlay.replaceChildren(h('div.box',null,h('b',null,text),h('button.btn',{onclick:()=>begin(cfg)},'Rematch'),h('button.ghost',{onclick:()=>{overlay.hidden=true}},'Look at board')));overlay.hidden=false}
  function say(){status.textContent=over||(online?(mine()?'Your move':who(cfg.color==='w'?room.black:room.white)+"'s move")+(game.in_check()?' · check!':''):thinking?'Bot is thinking…':(mode==='local'?(game.turn()==='w'?'White':'Black')+' to move':'Your move')+(game.in_check()?' · check!':''));
    const list=game.history();moves.textContent=list.map((m,i)=>(i%2?'':(i/2+1)+'. ')+m).join(' ');moves.scrollTop=moves.scrollHeight}
  function buttons(){
    const b=(text,fn,off)=>h('button.ghost',{onclick:fn,disabled:!!off},text);
    if(online){const offer=room.draw_offer;
      return controls.replaceChildren(b('Flip',()=>{flipped=!flipped;draw()}),...(over?[b(rematchLabel(),rematch),b('Lobby',()=>{location.hash='game/chess/online'})]:
        [b(offer===net.me?'Draw offered':offer?'Accept draw':'Offer draw',()=>call('chess_draw'),offer===net.me),
         b(sureResign?'Sure?':'Resign',()=>{if(!sureResign){sureResign=true;return buttons()}sureResign=false;call('chess_resign')})]))}
    controls.replaceChildren(
      b('Undo',undo,!game.history().length||(mode==='bot'&&!game.history({verbose:true}).some(m=>m.color===cfg.color))),
      b('Hint',askHint,over||thinking||!mine()),
      b('Flip',()=>{flipped=!flipped;draw()}),
      b(sureResign?'Sure?':'Resign',()=>{if(!sureResign){sureResign=true;return buttons()}
        end((mode==='bot'?cfg.color:game.turn())==='w'?'Black wins by resignation':'White wins by resignation')},over),
      b('New',()=>{write(null);setup()}))}
  function after(animate){
    const v=verdict();draw(animate);if(v)return end(v);save();say();buttons();
    if(mode==='bot'&&!mine())botMove()}

  // ----- moving -----
  function tryMove(from,to){
    const options=game.moves({square:from,verbose:true}).filter(m=>m.to===to);if(!options.length)return false;
    if(options[0].flags.includes('p')){ // promotion: let them pick
      overlay.replaceChildren(h('div.box.ch-promo',null,h('b',null,'Promote to'),h('div',null,['q','r','b','n'].map(t=>h('button.ghost',{ariaLabel:{q:'Queen',r:'Rook',b:'Bishop',n:'Knight'}[t],onclick:()=>{overlay.hidden=true;commit({from,to,promotion:t})}},piece(game.turn()+t))))));
      overlay.hidden=false;return true}
    commit({from,to});return true}
  function commit(m,animate=true){const done=game.move(m);if(!done)return;last=done;selected=hint=null;sureResign=false;tick(done.captured?220:420);if(online)return send(done,animate);after(animate)}
  function down(e){
    const sq=e.target.closest('.ch-sq')?.dataset.sq;if(!sq||over||thinking||!mine())return;e.preventDefault();
    if(selected&&selected!==sq&&tryMove(selected,sq))return;
    const p=game.get(sq);if(!p||p.color!==game.turn()){selected=null;return draw()}
    const again=selected===sq;selected=sq;draw();
    // dragging
    const el=board.querySelector(`[data-sq="${sq}"] .ch-pc`),x=e.clientX,y=e.clientY;let ghost=null;
    const move=ev=>{if(!ghost&&Math.hypot(ev.clientX-x,ev.clientY-y)<8)return;
      if(!ghost){ghost=el.cloneNode(true);ghost.classList.add('ch-ghost');ghost.style.width=ghost.style.height=board.clientWidth/8+'px';document.body.append(ghost);el.style.opacity=.3}
      ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px'};
    const stop=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);ghost?.remove();el.style.opacity=''};
    const up=ev=>{const dragged=!!ghost;stop();if(dead)return;
      if(dragged){const to=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.ch-sq')?.dataset.sq;if(to&&to!==sq&&selected===sq){ // drop
          if(game.moves({square:sq,verbose:true}).some(m=>m.to===to)){const ms=game.moves({square:sq,verbose:true}).filter(m=>m.to===to);if(ms[0].flags.includes('p'))tryMove(sq,to);else commit({from:sq,to},false)}}}
      else if(again){selected=null;draw()}};
    const cancel=()=>stop();
    addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',cancel)}

  function undo(){
    kill();overlay.hidden=true;game.undo();if(mode==='bot'&&game.turn()!==cfg.color)game.undo();
    const wasOver=over;over=null;selected=hint=last=null;last=game.history({verbose:true}).at(-1)||null;if(wasOver&&clock)layout();after()}

  // ----- stockfish -----
  async function ask(skill,depth,ms,done){
    kill();thinking=true;say();buttons();const fen=game.fen();
    let w;try{w=await engine()}catch{thinking=false;status.textContent="Couldn't load the bot. Check your internet, then tap Retry.";controls.prepend(h('button.ghost',{onclick:()=>after()},'Retry'));return}
    if(dead||over||game.fen()!==fen){w.terminate();return}
    worker=w;
    w.onmessage=e=>{const line=String(e.data);if(!line.startsWith('bestmove')||worker!==w)return;kill();if(game.fen()!==fen||over)return;
      const u=line.split(' ')[1];done({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]})};
    w.postMessage('setoption name Skill Level value '+skill);
    const past=game.history({verbose:true}).map(m=>m.from+m.to+(m.promotion||'')).join(' ');
    w.postMessage('position startpos'+(past?' moves '+past:''));w.postMessage(`go depth ${depth} movetime ${ms}`)}
  function botMove(){
    const[, ,skill,depth,ms,random]=LEVELS[cfg.level],started=Date.now(),fen=game.fen();
    const play=m=>setTimeout(()=>{if(dead||over||game.fen()!==fen)return;thinking=false;commit(m)},Math.max(0,500-(Date.now()-started)));
    if(Math.random()<random){const all=game.moves({verbose:true});thinking=true;say();buttons();return void play(all[Math.random()*all.length|0])}
    ask(skill,depth,ms,m=>{thinking=true;play(m)})}
  function askHint(){ask(20,12,1200,m=>{hint=m;draw();say();buttons()})}

  // ----- online -----
  const who=id=>net.people()[id]?.display_name||'Your opponent';
  const picker=opts=>{const s=h('select',null,opts.map(([v,t])=>h('option',{value:v},t)));return s};
  const go=id=>{location.hash='game/chess/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is already full.':
    e?.code==='PGRST202'||e?.code==='PGRST205'||e?.code==='42P01'?"Online chess isn't set up in the database yet.":"Couldn't connect. Try again.";
  const back=(label,href)=>h('a.ghost',{href},'← '+label);

  async function lobby(){
    const color=picker([['r','Random'],['w','White'],['b','Black']]),time=picker([[10,'10 minutes'],[5,'5 minutes'],[3,'3 minutes'],[0,'No clock']]);
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('Chess','#game/chess'),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('label',null,'You play',color),h('label',null,'Clock',time),
        h('button.btn',{onclick:e=>run(e.currentTarget,'chess_create',{mins:+time.value,color:color.value})},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'chess_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'A win gets 35 coins and moves your chess rating. Games under 4 moves don\'t count.'));
    const{data,error}=await net.sb.from('chess_rooms').select('id,code,status,host,invited,white,black').neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Your open games'),data.map(r=>{
      const foe=r.status==='playing'?(r.white===net.me?r.black:r.white):r.invited===net.me?r.host:r.invited;
      return h('button.ghost',{onclick:()=>go(r.id)},r.status==='playing'?'Resume vs '+who(foe):r.invited===net.me?who(foe)+' wants a rematch':'Room '+r.code+' · waiting')})))}

  function waiting(){
    const note=h('div.mute',{role:'status'});
    const copy=h('button.ghost',{onclick:()=>{navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})}},'Copy code');
    const invite=f=>h('button.ghost',{onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'♟ Play chess with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=error?"Couldn't send to "+f.display_name:'Sent to '+f.display_name}},'Invite '+f.display_name);
    root.replaceChildren(back('Lobby','#game/chess/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,room.invited?'Waiting for '+who(room.invited)+' to accept':'Room code'),
        room.invited?null:h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        room.invited?null:copy,note,h('small.mute',null,'This screen starts the game by itself when they join.')),
      room.invited?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),net.friends().length?net.friends().map(invite):h('div.mute',null,'No friends or groups yet.')))}

  const reasons={mate:'by checkmate',time:'on time',resign:'by resignation',stalemate:'by stalemate',material:'(not enough pieces to mate)',repetition:'by repetition',fifty:'by the fifty-move rule',agreed:'by agreement'};
  const rematchLabel=()=>room.next_room?'Join rematch':'Rematch';
  async function rematch(){const{data,error}=await net.sb.rpc('chess_rematch',{rid:room.id});if(dead)return;if(error)return void(status.textContent=problem(error));go(data)}
  function result(){
    const mineSide=cfg.color,won=room.winner===mineSide,delta=mineSide==='w'?room.white_delta:room.black_delta;
    over=(room.winner==='draw'?'Draw ':won?'You win ':who(room.winner==='w'?room.white:room.black)+' wins ')+(reasons[room.reason]||'');
    const reward=delta==null?'Under 4 moves, so it doesn\'t count.':[won&&room.coins_paid?'+'+room.coins_paid+' coins':null,'Chess rating '+(delta>0?'+':'')+delta].filter(Boolean).join(' · ');
    overlay.replaceChildren(h('div.box',null,h('b',null,over),h('div.mute',null,reward),h('button.btn',{onclick:rematch},rematchLabel()),h('button.ghost',{onclick:()=>{overlay.hidden=true;closed=true}},'Look at board')));
    overlay.hidden=closed}

  async function call(fn){const{error}=await net.sb.rpc(fn,{rid:room.id});if(dead)return;if(error)status.textContent=problem(error);sync()}
  async function send(done,animate){
    const ending=game.in_checkmate()?'mate':game.in_stalemate()?'stalemate':game.insufficient_material()?'material':game.in_threefold_repetition()?'repetition':game.in_draw()?'fifty':null;
    ver++;thinking=true;draw(animate);status.textContent='Sending…';
    const{error}=await net.sb.rpc('chess_move',{rid:room.id,ply:game.history().length-1,san:done.san,ending});
    thinking=false;if(dead)return;
    if(error){shown='';await sync();if(!over)status.textContent="That move didn't send. Try again.";return}
    sync()}

  function tickClock(){
    if(!room||room.status!=='playing'||!cfg.minutes)return;
    const turn=room.moves.length%2?'b':'w';clock={w:room.white_ms,b:room.black_ms};
    if(room.moves.length){clock[turn]=Math.max(0,clock[turn]-(Date.now()+offset-Date.parse(room.turn_started)));
      if(!clock[turn]&&Date.now()-flagged>3000){flagged=Date.now();const bare=game.board().flat().filter(p=>p&&p.color!==turn).length===1;
        net.sb.rpc('chess_flag',{rid:room.id,bare}).then(()=>{if(!dead)sync()})}}
    bars()}

  async function sync(){
    if(dead||thinking)return;if(syncing){again=true;return}syncing=true;const at=ver;
    try{
      const{data,error}=await net.sb.rpc('chess_state',{rid:net.room});
      if(dead||at!==ver)return;
      if(error){if(!shown)root.replaceChildren(back('Lobby','#game/chess/online'),h('div.box',null,problem(error)));else if(status&&!over)status.textContent='Connection problem, retrying…';return}
      if(!data){root.replaceChildren(back('Lobby','#game/chess/online'),h('div.box',null,'That room is gone or isn\'t yours.'));return}
      room=data;offset=Date.parse(data.now)-Date.now();
      if(data.status==='waiting'){
        if(data.host!==net.me){const r=await net.sb.rpc('chess_join',{room_code:data.code});if(!r.error)again=true;return}
        if(shown!=='waiting'){shown='waiting';waiting()}return}
      let fresh=false;
      if(shown!=='game'){shown='game';fresh=true;cfg={color:data.white===net.me?'w':'b',minutes:data.minutes,face:false};game=new window.Chess();
        selected=hint=last=null;over=null;flipped=cfg.color==='b';clock=data.minutes?{w:data.white_ms,b:data.black_ms}:null;layout();
        root.querySelector('a.ghost').replaceWith(back('Lobby','#game/chess/online'));clearInterval(timer);timer=setInterval(tickClock,200)}
      const have=game.history(),same=have.every((m,i)=>data.moves[i]===m);
      if(!same){game=new window.Chess()}
      const todo=data.moves.slice(game.history().length);
      for(const m of todo)last=game.move(m)||last;
      if(todo.length||!same||fresh){selected=null;overlay.hidden=true;const animate=!fresh&&same&&todo.length===1;if(animate)tick(last.captured?220:420);draw(animate)}
      if(data.status==='done'){const key=data.winner+(data.next_room||'');if(over===null||overlay.dataset.key!==key){overlay.dataset.key=key;result()}draw();thinking=false}
      tickClock();say();buttons();
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function startOnline(){
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('chess_join',{room_code:net.room.slice(5)});if(dead)return;
      if(error)return void root.replaceChildren(back('Lobby','#game/chess/online'),h('div.box',null,problem(error)));return void location.replace('#game/chess/online/'+data)}
    channel=net.sb.channel('chess-'+net.room).on('postgres_changes',{event:'*',schema:'public',table:'chess_rooms',filter:'id=eq.'+net.room},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},2500);sync()}

  root.replaceChildren(h('div.mute',null,'Loading chess…'));
  load().then(()=>{if(!dead)online?startOnline():setup()},()=>{if(!dead)root.replaceChildren(h('div.box',null,"Couldn't load chess. Check your internet.",h('a.ghost',{href:'#game/chess'},'Back')))});
  return ()=>{dead=true;kill();clearInterval(timer);clearInterval(poll);if(channel)net.sb.removeChannel(channel);document.querySelectorAll('.ch-ghost').forEach(e=>e.remove())};
}
window.IbiChess={mount};
})();
