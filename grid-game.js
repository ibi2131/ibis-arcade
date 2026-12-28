// Ibi's Arcade: Tic Tac Toe and Connect Four (online, bots, same screen). The server checks every online move.
(()=>{
const GAMES={
  'tic-tac-toe':{name:'Tic Tac Toe',w:3,h:3,line:3,invite:'❌',marks:['X','O'],sides:['X','O'],colors:['#ff5d6c','#4fc3ff']},
  'connect-four':{name:'Connect Four',w:7,h:6,line:4,invite:'🔴',marks:['',''],sides:['Red','Yellow'],colors:['#ff4d5e','#ffc21f']}};

// ----- rules -----
const lines={};
function linesFor(id){if(lines[id])return lines[id];const{w,h,line:k}=GAMES[id],out=[];
  for(let r=0;r<h;r++)for(let c=0;c<w;c++)for(const[dr,dc]of[[0,1],[1,0],[1,1],[1,-1]]){
    const er=r+dr*(k-1),ec=c+dc*(k-1);if(er<0||er>=h||ec<0||ec>=w)continue;out.push(Array.from({length:k},(_,i)=>(r+dr*i)*w+c+dc*i))}
  return lines[id]=out}
// only the lines through one square can be completed by playing there
const through={};
const threw=id=>through[id]||=Array.from({length:GAMES[id].w*GAMES[id].h},(_,i)=>linesFor(id).filter(l=>l.includes(i)));
const made=(id,b,i)=>threw(id)[i].some(l=>l.every(j=>b[j]===b[i]));
const empty=id=>'.'.repeat(GAMES[id].w*GAMES[id].h);
// where a tap on "at" would land, or -1
function landing(id,b,at){const{w,h}=GAMES[id];
  if(id==='tic-tac-toe')return at>=0&&at<9&&b[at]==='.'?at:-1;
  if(!(at>=0&&at<w))return -1;for(let r=h-1;r>=0;r--)if(b[r*w+at]==='.')return r*w+at;return -1}
const moves=(id,b)=>Array.from({length:id==='tic-tac-toe'?9:GAMES[id].w},(_,i)=>i).filter(i=>landing(id,b,i)>=0);
const put=(b,i,s)=>b.slice(0,i)+s+b.slice(i+1);
const winLine=(id,b)=>linesFor(id).find(l=>b[l[0]]!=='.'&&l.every(i=>b[i]===b[l[0]]))||null;
// -1 draw, 0 or 1 winner, null still going
function result(id,b){const l=winLine(id,b);return l?+b[l[0]]:b.includes('.')?null:-1}

// ----- bots -----
const rnd=a=>a[Math.random()*a.length|0];
const wins=(id,b,at,s)=>{const i=landing(id,b,at);return i>=0&&winLine(id,put(b,i,s))!==null};
function score(id,b,s){const f=String(1-s);let v=0;
  for(const l of linesFor(id)){let m=0,o=0;for(const i of l){if(b[i]===String(s))m++;else if(b[i]===f)o++}
    if(m&&!o)v+=m===3?40:m===2?6:1;else if(o&&!m)v-=o===3?50:o===2?6:1}
  if(id==='connect-four')for(let r=0;r<6;r++){const c=b[r*7+3];if(c===String(s))v+=4;else if(c===f)v-=4}
  return v}
const ORDER={'connect-four':[3,2,4,1,5,0,6],'tic-tac-toe':[4,0,2,6,8,1,3,5,7]};
function search(id,b,s,depth,a,z){
  const list=ORDER[id].filter(m=>landing(id,b,m)>=0);if(!list.length)return 0;
  if(!depth)return score(id,b,s);
  for(const m of list){const i=landing(id,b,m),n=put(b,i,String(s));
    const v=made(id,n,i)?10000+depth:-search(id,n,1-s,depth-1,-z,-a);
    if(v>a)a=v;if(a>=z)break}
  return a}
function choose(id,b,s,level){
  const list=moves(id,b),ttt=id==='tic-tac-toe';
  const win=list.find(m=>wins(id,b,m,String(s))),block=list.find(m=>wins(id,b,m,String(1-s)));
  if(level==='easy'){if(win!==undefined&&Math.random()<.5)return win;if(block!==undefined&&Math.random()<.3)return block;return rnd(list)}
  if(win!==undefined)return win;if(block!==undefined)return block;
  if(level==='medium'&&ttt)return rnd(list);
  const depth=ttt?9:level==='medium'?3:7;
  let best=-1e9,picks=[];
  for(const m of list){const n=put(b,landing(id,b,m),String(s));const v=-search(id,n,1-s,depth-1,-1e9,1e9);
    if(v>best){best=v;picks=[m]}else if(v===best)picks.push(m)}
  // among equals, prefer the middle
  return ttt?rnd(picks):ORDER[id].find(m=>picks.includes(m))}
const Rules={GAMES,empty,landing,moves,put,winLine,result,choose};
if(typeof window==='undefined'){module.exports=Rules;return}

function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
let audio;
function beep(freq,len=.08){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=freq;
  g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.01)}catch{}}

const css=`
.gr{display:grid;gap:10px;max-width:440px;margin:0 auto}
.gr-head{display:flex;justify-content:space-between;gap:8px}
.gr-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.gr-p{display:flex;align-items:center;gap:8px;min-width:0;background:var(--card);border:2px solid transparent;border-radius:12px;padding:9px 10px;transition:transform .35s var(--spring)}
.gr-p i{flex:none;font:800 1.3rem var(--disp);font-style:normal;color:var(--c);width:18px;height:18px;display:grid;place-items:center}
.gr-c4 .gr-p i{border-radius:50%;background:var(--c)}
.gr-p div{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:1.25}
.gr-p small{display:block;color:var(--mute);font-size:11px}
.gr-p.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 22%,var(--card));transform:scale(1.04)}
.gr-say{text-align:center;font-weight:700;min-height:1.5em}
.gr-ttt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:min(100%,360px);margin:0 auto}
.gr-ttt button{aspect-ratio:1;padding:0;border:0;border-radius:18px;background:var(--card);color:var(--c);font:800 4rem/1 var(--disp);transition:transform .2s var(--spring),background .2s}
.gr-ttt button:enabled:active{transform:scale(.93)}
.gr-ttt button:disabled{opacity:1;cursor:default}
.gr-ttt span{display:block;animation:gr-pop .35s var(--spring)}
@keyframes gr-pop{from{transform:scale(.2) rotate(-40deg);opacity:0}}
.gr-ttt button.win{background:color-mix(in srgb,var(--c) 34%,var(--card));animation:gr-glow .6s ease-in-out infinite alternate}
.gr-c4b{display:grid;grid-template-columns:repeat(7,1fr);gap:0;background:#2a3fb8;border-radius:16px;padding:6px;box-shadow:0 8px 0 #1a2878}
.gr-col{display:grid;gap:0;padding:0;border:0;background:none;border-radius:10px;min-width:0}
.gr-col:enabled:active,.gr-col:enabled:hover{background:#ffffff1c}.gr-col:disabled{opacity:1;cursor:default}
.gr-hole{position:relative;aspect-ratio:1;margin:7%;border-radius:50%;background:#10121f;box-shadow:inset 0 3px 6px #000a}
.gr-hole b{position:absolute;inset:0;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 4px #0002,inset 0 -5px 0 #0003}
.gr-hole b.drop{animation:gr-drop var(--t) cubic-bezier(.4,0,.8,.6),gr-squash .22s var(--t) ease-out}
@keyframes gr-drop{from{transform:translateY(calc(var(--r)*-117% - 100%))}}
@keyframes gr-squash{40%{transform:scale(1.12,.86)}}
.gr-hole.win b{animation:gr-glow .5s ease-in-out infinite alternate}
.gr-hole.last:not(.win)::after{content:"";position:absolute;inset:38%;border-radius:50%;background:#ffffffb0}
@keyframes gr-glow{to{filter:brightness(1.55);transform:scale(1.07)}}
.gr-over{display:grid;gap:8px;text-align:center}
.gr-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.gr-lv button{background:var(--rail);border:2px solid transparent;border-radius:12px;padding:12px 0;font-weight:700}
.gr-lv button.on{border-color:var(--a)}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

function mount(root,mode,net){
  const id=net.game,G=GAMES[id],online=mode==='online';
  let dead=false,timer=null,poll=null,channel=null,ui=null,shown='';
  let board=empty(id),turn=0,opener=0,level='medium',thinking=false,lastAt=-1,score=[0,0];
  let room=null,syncing=false,again=false,busy=false;
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const page='game/'+id;
  const later=(fn,ms)=>{clearTimeout(timer);timer=setTimeout(()=>{if(!dead)fn()},ms)};

  function layout(backLink,extra){
    const plates=[0,1].map(s=>{const name=h('b'),info=h('small'),el=h('div.gr-p',null,h('i',null,G.marks[s]),h('div',null,name,info));el.style.setProperty('--c',G.colors[s]);return{el,name,info}});
    const say=h('div.gr-say',{role:'status'}),over=h('div.gr-over');let cells,grid;
    if(id==='tic-tac-toe'){
      cells=Array.from({length:9},(_,i)=>h('button',{type:'button',ariaLabel:'Square '+(i+1),onclick:()=>tap(i)}));grid=h('div.gr-ttt',null,cells)}
    else{cells=Array.from({length:42},()=>h('div.gr-hole'));
      grid=h('div.gr-c4b',null,Array.from({length:7},(_,c)=>h('button.gr-col',{type:'button',ariaLabel:'Column '+(c+1),onclick:()=>tap(c)},Array.from({length:6},(_,r)=>cells[r*7+c]))))}
    ui={plates,say,over,cells,grid,drawn:empty(id)};
    root.replaceChildren(h('div.gr'+(id==='connect-four'?'.gr-c4':''),null,h('div.gr-head',null,backLink,extra),h('div.gr-row',null,plates.map(p=>p.el)),say,grid,over))}

  // draw the board; only new pieces animate
  function paint(canTap){
    const win=winLine(id,board)||[];
    ui.cells.forEach((el,i)=>{const s=board[i],fresh=s!=='.'&&ui.drawn[i]!==s;
      if(id==='tic-tac-toe'){
        el.disabled=!canTap||s!=='.';
        if(ui.drawn[i]!==s){el.replaceChildren(...(s==='.'?[]:[h('span',null,G.marks[+s])]));if(s!=='.')el.style.setProperty('--c',G.colors[+s])}
        el.classList.toggle('win',win.includes(i))}
      else{
        if(ui.drawn[i]!==s){if(s==='.')el.replaceChildren();else{const d=h('b.drop'),r=Math.floor(i/7);d.style.setProperty('--c',G.colors[+s]);d.style.setProperty('--r',r);d.style.setProperty('--t',(.18+r*.05)+'s');el.replaceChildren(d)}}
        el.classList.toggle('win',win.includes(i));el.classList.toggle('last',i===lastAt);
        if(win.includes(i))el.firstChild?.classList.remove('drop')}
      if(fresh)beep(s==='0'?520:380)});
    ui.drawn=board;
    if(id==='connect-four')[...ui.grid.children].forEach((b,c)=>{b.disabled=!canTap||board[c]!=='.'})}
  function plates(names,infos,active,uids){ui.plates.forEach((p,s)=>{p.name.replaceChildren(names[s]);p.info.textContent=infos[s];p.el.classList.toggle('on',active===s);
    if(uids?.[s])p.el.dataset.uid=uids[s];else delete p.el.dataset.uid})}

  // ----- bots and same screen -----
  const human=s=>mode==='local'||s===0;
  const nameOf=s=>mode==='local'?'Player '+(s+1):s===0?'You':'Bot';
  function setup(){
    clearTimeout(timer);score=[0,0];
    if(mode==='local'){opener=0;return start()}
    const box=h('div.box');
    const draw=()=>box.replaceChildren(h('b',null,'How good should the bot be?'),
      h('div.gr-lv',null,['easy','medium','hard'].map(k=>h('button'+(k===level?'.on':''),{type:'button',onclick:()=>{level=k;draw()}},k[0].toUpperCase()+k.slice(1)))),
      h('div.mute',null,id==='tic-tac-toe'&&level==='hard'?"Hard never loses. A draw is the best you'll get.":'You go first. It swaps every round.'),
      h('button.btn',{type:'button',onclick:()=>{opener=0;start()}},'Play'));
    draw();root.replaceChildren(back(G.name,'#'+page),h('h2',{style:'margin:14px 0'},G.name+' vs bot'),box)}
  function start(){
    board=empty(id);turn=opener;lastAt=-1;thinking=false;
    layout(back(G.name,'#'+page),mode==='bots'?h('button.ghost',{type:'button',onclick:setup},'Change level'):null);
    step()}
  function step(){
    const res=result(id,board),mine=res===null&&human(turn);
    plates([nameOf(0),nameOf(1)],[0,1].map(s=>G.sides[s]+' · '+score[s]+' won'),res===null?turn:res>=0?res:-1);
    paint(mine);
    if(res!==null){
      if(res>=0){score[res]++;beep(900,.3);plates([nameOf(0),nameOf(1)],[0,1].map(s=>G.sides[s]+' · '+score[s]+' won'),res)}
      ui.say.textContent=res<0?"It's a draw!":nameOf(res)==='You'?'You win! 🎉':nameOf(res)+' wins! 🎉';
      ui.over.replaceChildren(h('button.btn',{type:'button',onclick:()=>{opener=1-opener;start()}},'Play again'));return}
    ui.say.textContent=mine?(mode==='local'?nameOf(turn)+"'s turn":'Your turn'):'Bot is thinking…';
    if(!mine){thinking=true;later(()=>{const m=choose(id,board,turn,level);thinking=false;apply(m)},450)}}
  function apply(at){const i=landing(id,board,at);if(i<0)return;board=put(board,i,String(turn));lastAt=i;turn=1-turn;step()}

  function tap(at){
    if(online)return move(at);
    if(!thinking&&result(id,board)===null&&human(turn))apply(at)}

  // ----- online -----
  const go=rid=>{location.hash=page+'/online/'+rid};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online "+G.name+" isn't set up in the database yet.":"Couldn't connect. Try again.";
  const lost=text=>root.replaceChildren(back('Lobby','#'+page+'/online'),h('div.box',null,text));

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back(G.name,'#'+page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'It starts as soon as your friend joins.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'grid_create',{kind:id})},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'grid_join',{room_code:code.value,kind:id})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'The winner gets 35 coins and a point.'));
    const{data,error}=await net.sb.from('grid_rooms').select('id,code,status,host,players,invited').eq('game',id).neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  function waiting(){
    const note=h('div.mute',{role:'status'});
    const invite=f=>h('button.ghost',{type:'button',onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:G.invite+' Play '+G.name+' with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name}},'Invite '+f.display_name);
    const friends=net.friends();
    root.replaceChildren(...[back('Lobby','#'+page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note,h('div.mute',null,'Waiting for your friend to join…')),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('grid_leave',{rid:room.id});location.hash=page+'/online'}},'Close room'),
      room.invited?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  async function move(at){
    if(busy||!room||room.status!=='playing'||room.seats[room.turn]!==net.me)return;const i=landing(id,board,at);if(i<0)return;
    busy=true;const n=room.n;board=put(board,i,String(room.turn));lastAt=i;paint(false);
    const{error}=await net.sb.rpc('grid_move',{rid:room.id,expect:n,at});busy=false;if(dead)return;
    if(error){shown='';ui=null}sync()}

  function present(){
    const me=room.seats.indexOf(net.me),done=room.status==='done';
    board=room.board;lastAt=room.last??-1;
    const names=room.seats.map(u=>u===net.me?'You':net.people()[u]?.display_name||'Friend');
    plates(names,G.sides,done?(room.winner??-1):room.turn,room.seats);
    paint(!done&&room.turn===me);
    ui.say.textContent=!done?(room.turn===me?'Your turn':names[room.turn]+"'s turn"):room.winner===null?'Game closed.':room.winner<0?"It's a draw!":room.winner===me?'You win! 🎉':names[room.winner]+' wins!';
    if(!done){ui.over.replaceChildren();return}
    if(ui.over.childElementCount){const b=ui.over.querySelector('.btn');b.textContent=room.next_room?'Join rematch':'Rematch';return}
    const note=h('div.mute',null,room.coins_paid?(room.winner===me?'+'+room.coins_paid+' coins and 1 point':names[room.winner]+' gets '+room.coins_paid+' coins'):'');
    if(room.winner===me)beep(900,.3);
    ui.over.replaceChildren(note,h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('grid_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'))}

  async function sync(){
    if(dead)return;if(syncing||busy){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('grid_state',{rid:net.room});if(dead)return;
      if(busy){again=true;return}
      if(error){if(!shown)lost(problem(error));else if(ui)ui.say.textContent='Connection problem, retrying…';return}
      if(!data)return void lost("That room is gone or you're not in it.");
      if(data.game!==id)return void lost('That code is for a different game.');
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('grid_join',{room_code:data.code,kind:id});if(r.error)lost(problem(r.error));else again=true;return}
        if(shown!=='wait'){shown='wait';waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      if(shown!=='game'||!ui){shown='game';layout(back('Lobby','#'+page+'/online'),
        h('button.ghost.bad',{type:'button',onclick:async e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
          await net.sb.rpc('grid_leave',{rid:room.id});location.hash=page+'/online'}},'Leave game'));
        ui.drawn=data.board;fill(data.board)}
      present();
    }finally{syncing=false;if(again&&!busy){again=false;sync()}}}
  // pieces already on the board when you open it, without the drop animation
  function fill(b){ui.cells.forEach((el,i)=>{const s=b[i];if(s==='.')return;
    if(id==='tic-tac-toe'){el.style.setProperty('--c',G.colors[+s]);el.replaceChildren(h('span',null,G.marks[+s]))}
    else{const d=h('b');d.style.setProperty('--c',G.colors[+s]);el.replaceChildren(d)}})}

  async function startOnline(){
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('grid_join',{room_code:net.room.slice(5),kind:id});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#'+page+'/online/'+data)}
    channel=net.sb.channel('grid-'+net.room).on('postgres_changes',{event:'*',schema:'public',table:'grid_rooms',filter:'id=eq.'+net.room},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;clearTimeout(timer);clearInterval(poll);if(channel)net.sb.removeChannel(channel)};
}
window.IbiGrid={mount,rules:Rules};
})();
