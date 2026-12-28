// Ibi's Arcade: Checkers. The server checks every online move.
(()=>{
// ----- rules -----
// 64 squares, row 0 at the top. r/b are men, R/B are kings. Side 0 is red and moves up.
const START=Array.from({length:64},(_,i)=>{const r=i>>3;return(r+i%8)%2===1?(r<3?'b':r>4?'r':'.'):'.'}).join('');
const sideOf=p=>p==='.'?-1:p==='r'||p==='R'?0:1;
const DIRS={r:[[-1,-1],[-1,1]],b:[[1,-1],[1,1]],R:[[-1,-1],[-1,1],[1,-1],[1,1]],B:[[-1,-1],[-1,1],[1,-1],[1,1]]};
const set=(b,i,c)=>b.slice(0,i)+c+b.slice(i+1);
const sq=(r,c)=>r<0||r>7||c<0||c>7?-1:r*8+c;
function jumpsFrom(b,at){const p=b[at],out=[];if(p==='.')return out;
  for(const[dr,dc]of DIRS[p]){const r=at>>3,c=at%8,mid=sq(r+dr,c+dc),to=sq(r+2*dr,c+2*dc);
    if(to>=0&&b[to]==='.'&&b[mid]!=='.'&&sideOf(b[mid])!==sideOf(p))out.push([mid,to])}
  return out}
function step(b,from,to){ // one hop; returns the new board and what happened
  let p=b[from];const jump=Math.abs((to>>3)-(from>>3))===2,crown=(p==='r'&&to>>3===0)||(p==='b'&&to>>3===7);
  let n=set(b,from,'.');if(jump)n=set(n,(from+to)/2,'.');
  return{b:set(n,to,crown?p.toUpperCase():p),jump,crown}}
// every complete turn for a side, as lists of squares. Capturing is compulsory.
function moves(b,side){
  const jumps=[],steps=[];
  const chain=(board,path)=>{const at=path[path.length-1];for(const[,to]of jumpsFrom(board,at)){const s=step(board,at,to),next=[...path,to];
    if(s.crown||!jumpsFrom(s.b,to).length)jumps.push(next);else chain(s.b,next)}};
  for(let i=0;i<64;i++){if(sideOf(b[i])!==side)continue;chain(b,[i]);
    if(!jumps.length)for(const[dr,dc]of DIRS[b[i]]){const to=sq((i>>3)+dr,i%8+dc);if(to>=0&&b[to]==='.')steps.push([i,to])}}
  return jumps.length?jumps:steps}
function apply(b,path){let cap=0,crown=false;const man=b[path[0]]===b[path[0]].toLowerCase();
  for(let i=1;i<path.length;i++){const s=step(b,path[i-1],path[i]);b=s.b;if(s.jump)cap++;if(s.crown)crown=true}
  return{b,cap,crown,quiet:!cap&&!man}}
// -1 draw, 0 or 1 winner, null still going
const result=(b,toMove,quiet)=>!moves(b,toMove).length?1-toMove:quiet>=80?-1:null;

// ----- bots -----
function value(b,side){let v=0;for(let i=0;i<64;i++){const p=b[i];if(p==='.')continue;const s=sideOf(p),r=i>>3,c=i%8;
  let x=p==='R'||p==='B'?165:100+(s===0?7-r:r)*4+((s===0&&r===7)||(s===1&&r===0)?9:0);
  if(c>1&&c<6&&r>1&&r<6)x+=6;v+=s===side?x:-x}
  return v}
function search(b,side,depth,a,beta,clock){
  if(clock.n++%500===0&&Date.now()>clock.end)throw clock;
  const list=moves(b,side);if(!list.length)return-10000-depth;
  const forced=list[0].length>1&&Math.abs((list[0][1]>>3)-(list[0][0]>>3))===2;
  if(depth<=0&&!forced)return value(b,side);
  for(const m of list){const v=-search(apply(b,m).b,1-side,depth-1,-beta,-a,clock);if(v>=beta)return v;if(v>a)a=v}
  return a}
function choose(b,side,level,rand=Math.random,budget=900){
  const list=moves(b,side);if(list.length<2)return list[0]||null;
  if(level==='easy'&&rand()<.55)return list[rand()*list.length|0];
  const max=level==='easy'?1:level==='medium'?4:12,clock={n:1,end:Date.now()+budget};let best=list[rand()*list.length|0];
  try{for(let d=1;d<=max;d++){let top=-1e9,picks=[];
    for(const m of list){const v=-search(apply(b,m).b,1-side,d-1,-1e9,-top+1,clock);if(v>top){top=v;picks=[m]}else if(v===top)picks.push(m)}
    best=picks[rand()*picks.length|0]}}catch(e){if(e!==clock)throw e}
  return best}
const Rules={START,sideOf,moves,apply,result,choose,jumpsFrom};
if(typeof window==='undefined'){module.exports=Rules;return}
if(!window.IbiDuel)return;
const{h,beep}=window.IbiDuel;

// ----- board -----
const style=document.createElement('style');style.textContent=`
.ck{position:relative;width:100%;aspect-ratio:1;border-radius:14px;overflow:hidden;box-shadow:0 8px 22px #0007;touch-action:manipulation}
.ck button{position:absolute;width:12.5%;height:12.5%;border:0;border-radius:0;padding:0;background:#e9d8b4}
.ck button.d{background:#7b5136}
.ck button.can::after{content:"";position:absolute;inset:36%;border-radius:50%;background:#2fd19acc}
.ck button.from{background:#4a8a5c}.ck button.was{background:#a3743f}
.ck-p{position:absolute;width:12.5%;height:12.5%;pointer-events:none;transition:left .22s ease,top .22s ease;z-index:1}
.ck-p i{position:absolute;inset:11%;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 3px #ffffff30,inset 0 0 0 7px #0002,0 4px 0 #0006;display:grid;place-items:center;font-style:normal;font-size:min(5vw,22px);color:#ffd24a;transition:transform .2s var(--spring),opacity .25s}
.ck-p.hot i{box-shadow:0 0 0 3px #2fd19a,inset 0 0 0 7px #0002,0 4px 0 #0006}
.ck-p.sel i{transform:translateY(-6%) scale(1.1)}
.ck-p.gone i{transform:scale(.2);opacity:0}
`;document.head.append(style);
const COLORS=['#e0394b','#2b2d36'];

// a board that can be tapped; flip shows side 1 at the bottom
function board(area,flip,onMove){
  const wrap=h('div.ck');area.replaceChildren(wrap);
  const pos=i=>flip?63-i:i,place=(el,i)=>{const p=pos(i);el.style.left=(p%8)*12.5+'%';el.style.top=(p>>3)*12.5+'%'};
  const cells=Array.from({length:64},(_,i)=>{const el=h('button'+(((i>>3)+i%8)%2?'.d':''),{type:'button',ariaLabel:'Square '+(i+1),onclick:()=>tap(i)});place(el,i);return el});
  wrap.append(...cells);
  const pieces=new Map();let state=START,legal=[],path=[],shown=state,last=[];
  const piece=(c,i)=>{const el=h('div.ck-p',null,h('i'));el.style.setProperty('--c',COLORS[sideOf(c)]);place(el,i);wrap.append(el);return el};
  const crown=(el,c)=>el.firstChild.textContent=c==='R'||c==='B'?'♛':'';
  // move the piece elements to match a board
  function draw(b){
    for(let i=0;i<64;i++){const el=pieces.get(i);if(el&&(b[i]==='.'||el.side!==sideOf(b[i]))){pieces.delete(i);el.classList.add('gone');setTimeout(()=>el.remove(),260)}}
    for(let i=0;i<64;i++){if(b[i]==='.')continue;let el=pieces.get(i);if(!el){el=piece(b[i],i);el.side=sideOf(b[i]);pieces.set(i,el)}crown(el,b[i])}
    shown=b}
  function hop(from,to){const el=pieces.get(from);if(!el)return;pieces.delete(from);
    const s=step(shown,from,to);if(s.jump){const mid=(from+to)/2,dead=pieces.get(mid);if(dead){pieces.delete(mid);dead.classList.add('gone');setTimeout(()=>dead.remove(),260)}}
    pieces.set(to,el);place(el,to);shown=s.b;crown(el,s.b[to]);beep(s.jump?240:s.crown?880:400)}
  function marks(){
    const next=new Set(path.length?legal.filter(m=>path.every((s,i)=>m[i]===s)).map(m=>m[path.length]):[]),hot=new Set(legal.map(m=>m[0]));
    cells.forEach((el,i)=>{el.classList.toggle('can',next.has(i));el.classList.toggle('from',path.includes(i));el.classList.toggle('was',!path.length&&last.includes(i))});
    pieces.forEach((el,i)=>{el.classList.toggle('hot',!path.length&&hot.has(i));el.classList.toggle('sel',path.length&&path[path.length-1]===i)})}
  function tap(i){
    if(!legal.length)return;
    if(path.length&&legal.some(m=>path.every((s,k)=>m[k]===s)&&m[path.length]===i)){
      hop(path[path.length-1],i);path.push(i);
      const done=legal.find(m=>m.length===path.length&&m.every((s,k)=>path[k]===s));
      if(done){const move=done.slice();legal=[];path=[];marks();onMove(move)}else marks();return}
    if(legal.some(m=>m[0]===i)){if(shown!==state)draw(state);path=[i];marks();beep(560,.04);return}
    if(path.length){draw(state);path=[];marks()}}
  return{
    // show a position; "turns" are the moves the person here may make
    show(b,turns=[],lastPath=[]){if(path.length>1&&b===state&&turns.length)return; // keep a half finished jump
      state=b;legal=turns;path=[];last=lastPath;draw(b);marks()},
    // play a move that someone else made, hop by hop
    animate(path_,after,later){let i=1;legal=[];path=[];marks();
      const next=()=>{if(i>=path_.length){after();return}hop(path_[i-1],path_[i]);i++;later(next,280)};next()},
    get board(){return shown}}}

const count=(b,side)=>[...b].filter(c=>sideOf(c)===side).length;
const infos=b=>['Red · '+count(b,0)+' left','Black · '+count(b,1)+' left'];

function solo(api){
  let b=START,turn=0,quiet=0,last=[];
  const human=()=>api.mode==='local'||turn===0;
  const names=api.mode==='local'?['Player 1','Player 2']:['You','Bot'];
  const bd=board(api.area,false,path=>done(path));
  function done(path){const r=apply(b,path);b=r.b;quiet=r.quiet?quiet+1:0;last=path;turn=1-turn;next()}
  function next(){
    const res=result(b,turn,quiet);
    api.plates(names,infos(b),res===null?turn:res>=0?res:-1);
    const list=res===null&&human()?moves(b,turn):[];bd.show(b,list,last);
    if(res!==null){beep(900,.3);api.say(res<0?"It's a draw!":names[res]==='You'?'You win! 🎉':names[res]+' wins! 🎉');
      api.over.replaceChildren(h('button.btn',{type:'button',onclick:api.again},'Play again'));return}
    const must=list.length&&Math.abs((list[0][1]>>3)-(list[0][0]>>3))===2;
    api.say(human()?(api.mode==='local'?names[turn]+"'s turn":'Your turn')+(must?': you have to jump':''):'Bot is thinking…');
    if(!human())api.later(()=>{const m=choose(b,turn,api.level);bd.animate(m,()=>done(m),api.later)},450)}
  next()}

function online(api){
  let bd=null,n=-1,sending=false,busy=false,latest=null;
  const paint=room=>{
    const me=api.seat(),names=api.names(),done=room.status==='done';
    api.plates(names,infos(room.board),done?(room.winner??-1):room.turn,room.seats);
    const list=!done&&room.turn===me?moves(room.board,me):[];bd.show(room.board,list,room.path||[]);
    const must=list.length&&Math.abs((list[0][1]>>3)-(list[0][0]>>3))===2;
    api.say(done?api.result():room.turn===me?'Your turn'+(must?': you have to jump':''):names[room.turn]+"'s turn");api.finish()};
  return{update(room){
    latest=room;
    if(!bd){bd=board(api.area,api.seat()===1,async path=>{sending=true;const expect=n;n=expect+1;
        const{error}=await api.sb.rpc('ck_move',{rid:latest.id,expect,path});sending=false;if(api.dead())return;if(error)n=-1;api.sync()});
      n=room.n;return paint(room)}
    if(sending||busy)return;
    // the other player's move slides across the board
    if(room.n===n+1&&room.path&&bd.board!==room.board&&!document.hidden){n=room.n;busy=true;return bd.animate(room.path,()=>{busy=false;paint(latest)},api.later)}
    n=room.n;paint(room)}}}

window.IbiCheckers={rules:Rules,mount:(root,mode,net)=>window.IbiDuel.mount(root,mode,net,
  {id:'checkers',name:'Checkers',invite:'👑',colors:COLORS,solo,online})};
})();
