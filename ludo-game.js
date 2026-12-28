// Ibi's Arcade: ludo board and screens (online, bots, same screen). Rules live in ludo-rules.js.
(()=>{
const R=window.IbiLudoRules, SAVE='ibi-ludo';
const COLOR=['#ff4d5e','#2fc46f','#ffc21f','#3d8bff'], SOFT=['#ffd9dd','#d3f5e0','#fff0c2','#d7e7ff'], NAME=['Red','Green','Yellow','Blue'];
const TRACK=[[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],
  [13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14],[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7],[0,6]];
const COLUMN=[[1,2,3,4,5].map(i=>[i,7]),[1,2,3,4,5].map(i=>[7,i]),[13,12,11,10,9].map(i=>[i,7]),[13,12,11,10,9].map(i=>[7,i])];
const YARD=[[0,0],[9,0],[9,9],[0,9]], DONE=[[6.55,7.5],[7.5,6.55],[8.45,7.5],[7.5,8.45]];
// where a token sits on the 15x15 board
function spot(seat,t,p){
  if(p<0){const[x,y]=YARD[seat];return[x+2+(t%2)*2,y+2+(t>>1)*2]}
  if(p===56){const[x,y]=DONE[seat];return[x+((t%2)-.5)*.4,y+((t>>1)-.5)*.4]}
  const[x,y]=p<=50?TRACK[R.square(seat,p)]:COLUMN[seat][p-51];return[x+.5,y+.5]}

function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let audio;
function beep(freq,len=.07){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=freq;
  g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.01)}catch{}}

function boardSvg(){
  const rect=(x,y,w,he,f,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${he}" fill="${f}" ${x2}/>`;
  const star=(x,y,f)=>{let d='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?.17:.38;d+=(i?'L':'M')+(x+r*Math.cos(a)).toFixed(3)+' '+(y+r*Math.sin(a)).toFixed(3)}return `<path d="${d}Z" fill="${f}"/>`};
  let s=rect(0,0,15,15,'#fbfaff');
  const line='stroke="#c9c6da" stroke-width=".035"';
  TRACK.forEach(([x,y],i)=>{const owner=i%13===0?i/13:null;s+=rect(x,y,1,1,owner===null?'#fff':COLOR[owner],line);
    if(R.SAFE.includes(i))s+=star(x+.5,y+.5,owner===null?'#b9b5cc':'#fff')});
  COLUMN.forEach((cells,c)=>cells.forEach(([x,y])=>s+=rect(x,y,1,1,COLOR[c],line)));
  YARD.forEach(([x,y],c)=>{s+=rect(x,y,6,6,COLOR[c])+rect(x+.75,y+.75,4.5,4.5,'#fff','rx=".7"');
    for(let t=0;t<4;t++)s+=`<circle cx="${x+2+(t%2)*2}" cy="${y+2+(t>>1)*2}" r=".62" fill="${SOFT[c]}" stroke="${COLOR[c]}" stroke-width=".12"/>`});
  [['6,6 6,9 7.5,7.5',0],['6,6 9,6 7.5,7.5',1],['9,6 9,9 7.5,7.5',2],['6,9 9,9 7.5,7.5',3]].forEach(([p,c])=>s+=`<polygon points="${p}" fill="${COLOR[c]}" stroke="#fff" stroke-width=".06"/>`);
  return `<svg viewBox="0 0 15 15" aria-hidden="true">${s}</svg>`}
const PIPS={1:[4],2:[2,6],3:[2,4,6],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
// how the cube is turned to show each number, and where each face sits on it
const SHOW={1:[0,0],2:[0,-90],3:[-90,0],4:[90,0],5:[0,90],6:[0,180]};
const SIDE={1:'translateZ(var(--z))',2:'rotateY(90deg) translateZ(var(--z))',3:'rotateX(90deg) translateZ(var(--z))',4:'rotateX(-90deg) translateZ(var(--z))',5:'rotateY(-90deg) translateZ(var(--z))',6:'rotateY(180deg) translateZ(var(--z))'};
const PIN=c=>`<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M20 50C16 41 3 31 3 19a17 17 0 0 1 34 0c0 12-13 22-17 31Z" fill="${c}" stroke="#1d1b26" stroke-width="2.5"/><circle cx="20" cy="18.5" r="10.5" fill="#fff"/><circle cx="20" cy="18.5" r="6" fill="${c}"/><path d="M8.5 16a12 12 0 0 1 8-9.5" stroke="#fff" stroke-opacity=".75" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;

const css=`
.ld{display:grid;gap:8px;max-width:min(520px,calc(100dvh - 270px));min-width:290px;margin:0 auto}
.ld>.ghost{justify-self:start}
.ld-head{display:flex;justify-content:space-between;gap:8px}
.ld-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ld-p{display:flex;align-items:center;gap:8px;min-width:0;min-height:68px;background:var(--card);border:2px solid transparent;border-radius:14px;padding:5px 8px;transition:border-color .2s,background .2s}
.ld-p.right{flex-direction:row-reverse;text-align:right}
.ld-p>div:not(.ld-slot){flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:1.3}
.ld-p>div>b:first-child::before{content:"";display:inline-block;width:10px;height:10px;border-radius:50%;background:var(--c);margin-right:5px}
.ld-p small{display:block;color:var(--mute);font-size:11px}
.ld-p.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 24%,var(--card))}
.ld-p.gone{visibility:hidden}
.ld-slot{flex:none;width:54px;height:54px;border-radius:14px;border:2px dashed #ffffff18}
.ld-p.on .ld-slot{border-color:transparent}
.ld-wrap{position:relative;aspect-ratio:1;width:100%;touch-action:manipulation}
.ld-board{position:absolute;inset:0;border-radius:12px;overflow:hidden;box-shadow:0 0 0 4px var(--card)}
.ld-board svg{width:100%;height:100%;display:block}
.ld-t{position:absolute;width:6.8%;height:8.8%;padding:0;border:0;background:none;transform:translate(-50%,-82%) scale(var(--k,1));transform-origin:50% 82%;transition:left var(--step,.17s) linear,top var(--step,.17s) linear,transform .2s;pointer-events:none}
.ld-t svg{display:block;width:100%;height:100%;position:relative;z-index:1;transform-origin:50% 96%}
.ld-t::after{content:"";position:absolute;left:18%;right:18%;bottom:-3%;height:14%;border-radius:50%;background:#0005}
.ld-t.go{cursor:pointer}
.ld-t.go svg{animation:ld-go .45s ease-in-out infinite alternate}
.ld-t.go::before{content:"";position:absolute;left:-12%;right:-12%;bottom:-18%;aspect-ratio:1;height:auto;border-radius:50%;border:3px dashed #1d1b26;animation:ld-turn 2.4s linear infinite;transform-origin:center}
@keyframes ld-go{to{transform:translateY(-16%) scale(1.08)}}
@keyframes ld-turn{to{rotate:360deg}}
.ld-boom{position:absolute;width:12%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;border:4px solid #fff;pointer-events:none;animation:ld-boom .5s ease-out forwards;z-index:70}
@keyframes ld-boom{from{scale:.2}to{scale:1.6;opacity:0}}
.ld-die{display:block;width:54px;height:54px;padding:3px;border:0;background:none;perspective:260px;cursor:default}
.ld-die:disabled{opacity:1}
.ld-die.go{cursor:pointer;animation:ld-bob .5s ease-in-out infinite alternate}
.ld-die.go .ld-cube i{box-shadow:0 0 0 2px var(--c),0 0 14px var(--c)}
@keyframes ld-bob{to{transform:scale(1.1)}}
.ld-cube{display:block;width:48px;height:48px;--z:24px;position:relative;transform-style:preserve-3d;transition:transform var(--toss,.6s) cubic-bezier(.2,.75,.3,1.08)}
.ld-cube.spin{animation:ld-spin .45s linear infinite}
@keyframes ld-spin{to{transform:rotateX(360deg) rotateY(360deg)}}
.ld-cube i{position:absolute;inset:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:7px;border-radius:11px;background:linear-gradient(145deg,#fff,#dedbe8);border:3px solid var(--c);backface-visibility:hidden}
.ld-cube b{margin:1px;border-radius:50%}.ld-cube b.p{background:#1d1b26}
.ld-say{text-align:center;font-weight:600;min-height:1.5em}
.ld-over{position:absolute;inset:0;display:grid;place-items:center;background:#0a0a0eaa;border-radius:12px;z-index:100}
.ld-over .box{width:min(260px,88%);text-align:center}
.ld-pick{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.ld-pick button{background:var(--rail);border:2px solid transparent;border-radius:12px;padding:12px 0;font:700 1.2rem var(--disp)}
.ld-pick button.on{border-color:var(--a)}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

function mount(root,mode,net){
  const online=mode==='online';
  let fast=false;try{fast=localStorage.getItem('ibi-ludo-fast')==='1'}catch{}
  const ms=t=>fast?t*.55:t;
  let dead=false,g=null,view=[],busy=false,seenN=0,ui=null,humans=[],gen=0;
  let room=null,offset=0,syncing=false,again=false,channel=null,poll=null,shown='',acting=false,closed=false;
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const label=s=>{
    if(online){const x=room.seats[s];return x==='bot'?NAME[s]+' bot':x===net.me?'You':net.people()[x]?.display_name||NAME[s]}
    const k=humans.indexOf(s);return k<0?NAME[s]+' bot':humans.length===1?'You':'Player '+(k+1)};

  // ----- the board screen, shared by every mode -----
  function layout(backLink,extra){
    const chips=[0,1,3,2].map(s=>{const name=h('b'),info=h('small'),slot=h('div.ld-slot');return{s,el:h('div.ld-p'+(s===1||s===2?'.right':''),{onclick:()=>{if(ui.die.parentNode===slot&&!ui.die.disabled)tapDie()}},h('div',null,name,info),slot),name,info,slot}});
    chips.forEach(c=>c.el.style.setProperty('--c',COLOR[c.s]));
    const board=h('div.ld-board');board.innerHTML=boardSvg();
    const tokens=Array.from({length:16},(_,i)=>{const b=h('button.ld-t',{type:'button',ariaLabel:NAME[i>>2]+' token '+(i%4+1)});b.style.setProperty('--c',COLOR[i>>2]);b.innerHTML=PIN(COLOR[i>>2]);return b});
    const over=h('div.ld-over');over.hidden=true;
    const cube=h('span.ld-cube',null,[1,2,3,4,5,6].map(d=>{const f=h('i',null,Array.from({length:9},(_,i)=>h('b'+(PIPS[d].includes(i)?'.p':''))));f.style.transform=SIDE[d];return f}));
    const die=h('button.ld-die',{type:'button',ariaLabel:'Roll the dice',disabled:true,onclick:e=>{e.stopPropagation();tapDie()}},cube);
    const say=h('div.ld-say',{role:'status'}),tools=h('div.ch-controls');
    const wrap=h('div.ld-wrap',{onclick:boardTap},board,tokens,over);
    const speed=h('button.ghost',{type:'button',onclick:()=>{fast=!fast;try{localStorage.setItem('ibi-ludo-fast',fast?'1':'0')}catch{}speed.textContent=fast?'Speed: fast':'Speed: normal'}},fast?'Speed: fast':'Speed: normal');
    ui={chips,tokens,over,die,cube,say,tools,wrap,turns:0};
    root.replaceChildren(h('div.ld',null,h('div.ld-head',null,backLink,speed,extra),h('div.ld-row',null,chips[0].el,chips[1].el),wrap,h('div.ld-row',null,chips[2].el,chips[3].el),say,tools));
    chips[0].slot.append(die);face(6,0)}
  // turn the cube to a number; "toss" adds a couple of full tumbles on the way
  function face(d,s,toss){ui.die.style.setProperty('--c',COLOR[s]);const c=ui.cube,[x,y]=SHOW[d];
    if(toss)ui.turns+=2;c.style.setProperty('--toss',toss?ms(.65)+'s':'0s');c.style.transform=`rotateX(${x+ui.turns*360}deg) rotateY(${y+ui.turns*360}deg)`}
  function seatDie(s){const c=ui.chips.find(c=>c.s===s);if(c&&ui.die.parentNode!==c.slot){c.slot.append(ui.die);ui.die.style.setProperty('--c',COLOR[s])}}
  // a tap anywhere near a token that can move picks it, so small fingers don't have to be exact
  function boardTap(e){
    if(!g||g.phase!=='move')return;
    const direct=e.target.closest?.('.ld-t');
    if(e.detail===0&&direct)return pick(ui.tokens.indexOf(direct));
    const r=ui.wrap.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*15,y=(e.clientY-r.top)/r.height*15;let best=-1,bd=2.2;
    ui.tokens.forEach((el,i)=>{if(!el.classList.contains('go'))return;const d=Math.hypot(parseFloat(el.style.left)*.15-x,parseFloat(el.style.top)*.15-.4-y);if(d<bd){bd=d;best=i}});
    if(best>=0)pick(best)}
  // put every token where it belongs, spreading out the ones sharing a square
  function place(){
    const cells={};
    view.forEach((p,i)=>{if(!g.seats[i>>2])return;const k=p<0||p===56?'u'+i:spot(i>>2,i%4,p).join();(cells[k]||=[]).push(i)});
    ui.tokens.forEach((el,i)=>{el.hidden=!g.seats[i>>2]});
    for(const list of Object.values(cells))list.forEach((i,j)=>{let[x,y]=spot(i>>2,i%4,view[i]);const many=list.length>1;
      if(many){const a=j/list.length*Math.PI*2;x+=Math.cos(a)*.27;y+=Math.sin(a)*.22}
      const el=ui.tokens[i];el.style.left=x/.15+'%';el.style.top=y/.15+'%';el.style.setProperty('--k',view[i]===56?.62:many?.76:1);el.style.zIndex=10+Math.round(y*2)+(g.turn===i>>2?1:0)})}
  function players(){
    for(const c of ui.chips){const s=c.s;c.el.classList.toggle('gone',!g.seats[s]);if(!g.seats[s])continue;
      c.el.classList.toggle('on',g.winner===null&&g.turn===s);
      const id=online&&room.seats[s],p=id&&id!=='bot'&&net.people()[id];
      if(p)c.el.dataset.uid=id;else delete c.el.dataset.uid;
      c.name.replaceChildren(p&&id!==net.me?net.name(p):label(s));
      const done=[0,1,2,3].reduce((a,k)=>a+view[s*4+k]+1,0);c.info.textContent=Math.round(done/228*100)+'% · '+[0,1,2,3].filter(k=>view[s*4+k]===56).length+'/4 home'}
    if(g.winner===null)seatDie(g.turn)}
  function idle(){ui.die.disabled=true;ui.die.classList.remove('go');ui.tokens.forEach(t=>t.classList.remove('go'))}
  const offerRoll=()=>{seatDie(g.turn);ui.die.disabled=false;ui.die.classList.add('go');ui.die.style.setProperty('--c',COLOR[g.turn])};
  const offerMove=list=>list.forEach(t=>ui.tokens[g.turn*4+t].classList.add('go'));
  // tokens that would do exactly the same thing don't need a choice
  const same=list=>list.every(t=>view[g.turn*4+t]===view[g.turn*4+list[0]]);

  // ----- animation of one roll or move -----
  const hop=(el,dur,high=55)=>el.firstChild.animate?.([{transform:'translateY(0) scale(1)'},{transform:`translateY(-${high}%) scale(1.14)`,offset:.45},{transform:'translateY(0) scale(1.14,.82)',offset:.88},{transform:'translateY(0) scale(1)'}],{duration:dur,easing:'ease-in-out'});
  function boom(i,p){const[x,y]=spot(i>>2,i%4,p),b=h('div.ld-boom');b.style.left=x/.15+'%';b.style.top=y/.15+'%';ui.wrap.append(b);setTimeout(()=>b.remove(),520)}
  const rattle=()=>{for(let i=0;i<6;i++)setTimeout(()=>beep(170+Math.random()*260,.025),i*ms(75))};
  async function play(e){
    const mine=gen,alive=()=>!dead&&mine===gen;idle();seatDie(e.s);
    if(e.k==='roll'){
      ui.cube.classList.remove('spin');ui.die.style.setProperty('--c',COLOR[e.s]);
      face(e.d,e.s,true);rattle();await sleep(ms(680));
      if(!alive())return;beep(e.d===6?880:440,.14);if(e.d===6)beep(1175,.2);
      ui.say.textContent=label(e.s)+' rolled '+e.d+(e.why==='three'?'. Three sixes, turn lost!':e.why==='none'?'. No move.':'');
      await sleep(ms(e.why?850:120));return}
    const i=e.s*4+e.t,el=ui.tokens[i],dur=ms(170);el.style.setProperty('--step',dur+'ms');
    if(e.from<0){view[i]=0;el.style.setProperty('--step',ms(320)+'ms');place();hop(el,ms(320),110);beep(620,.1);await sleep(ms(340))}
    else for(let p=e.from+1;p<=e.to&&alive();p++){view[i]=p;place();el.style.zIndex=60;hop(el,dur);beep(300+(p%12)*25,.04);await sleep(dur)}
    if(!alive())return;
    if(e.cap?.length){
      beep(140,.35);boom(i,e.to);ui.say.textContent=label(e.s)+' knocked '+e.cap.map(c=>label(c>>2)).filter((v,k,a)=>a.indexOf(v)===k).join(' and ')+' home!';
      // the knocked token scurries back the way it came
      await Promise.all(e.cap.map(async c=>{const t=ui.tokens[c],back=Math.min(28,ms(700)/(view[c]+1));t.style.setProperty('--step',back+'ms');
        for(let p=view[c]-1;p>=0&&alive();p--){view[c]=p;place();await sleep(back)}
        if(!alive())return;view[c]=-1;t.style.setProperty('--step',ms(260)+'ms');place();hop(t,ms(260),120);await sleep(ms(280))}));
      await sleep(ms(200))}
    else if(e.to===56){beep(900,.15);setTimeout(()=>beep(1200,.3),110);boom(i,56);ui.say.textContent=label(e.s)+' got a token home!';await sleep(ms(450))}
    players()}

  // ----- same screen and bots -----
  const saved=()=>{try{return JSON.parse(localStorage.getItem(SAVE))}catch{return null}};
  const keep=()=>{try{g.winner===null?localStorage.setItem(SAVE,JSON.stringify({g,humans})):localStorage.removeItem(SAVE)}catch{}};
  function setup(){
    gen++;let count=mode==='bots'?1:2,bots=true;const box=h('div.box'),old=saved();
    const seatsFor=()=>count===1?[0]:count===2?[0,2]:count===3?[0,1,2]:[0,1,2,3];
    const draw=()=>{const mine=seatsFor(),useBots=count===1||(count<4&&bots);
      const check=h('input',{type:'checkbox',checked:bots,onchange:e=>{bots=e.target.checked;draw()}});
      box.replaceChildren(...[h('b',null,'How many players on this phone?'),
        h('div.ld-pick',null,[1,2,3,4].map(n=>h('button'+(n===count?'.on':''),{type:'button',onclick:()=>{count=n;draw()}},String(n)))),
        count===2||count===3?h('label.ch-check',null,check,count===2?'Add 2 bots':'Add 1 bot'):null,
        h('div.mute',null,[0,1,2,3].filter(s=>mine.includes(s)||useBots).map(s=>NAME[s]+': '+(mine.includes(s)?(count===1?'you':'player '+(mine.indexOf(s)+1)):'bot')).join(' · ')),
        h('button.btn',{onclick:()=>{humans=mine;g=R.create([0,1,2,3].map(s=>mine.includes(s)?'me':useBots?'bot':null));start()}},'Start game'),
        old?h('button.ghost',{onclick:()=>{humans=old.humans;g=old.g;start()}},'Continue last game'):null].filter(Boolean))};
    draw();root.replaceChildren(back('Ludo','#game/ludo'),h('h2',{style:'margin:14px 0'},'Ludo'),box,h('small.mute',null,'Roll a 6 to leave home. A 6, a knock-out or reaching home gives another roll. Stars are safe squares.'))}
  function start(){
    gen++;view=g.pos.slice();busy=false;
    layout(back('Ludo','#game/ludo'),h('button.ghost',{onclick:e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
      try{localStorage.removeItem(SAVE)}catch{}setup()}},'New game'));
    place();players();step()}
  async function step(){
    const mine=gen;if(dead)return;players();keep();
    if(g.winner!==null)return finishLocal();
    if(!humans.includes(g.turn)){busy=true;ui.say.textContent=label(g.turn)+' is playing…';await sleep(ms(300));if(dead||mine!==gen)return;
      await run(g.phase==='roll'?R.roll(g):R.move(g,R.choose(g)),mine);return}
    busy=false;
    const who=humans.length===1?'Your':label(g.turn)+"'s";
    if(g.phase==='roll'){ui.say.textContent=who+' turn. Tap the dice.';offerRoll()}
    else{const list=R.legal(g);ui.say.textContent=who+' move: pick a token.';face(g.die,g.turn);
      if(same(list)){busy=true;await sleep(ms(200));if(dead||mine!==gen)return;await run(R.move(g,list[0]),mine)}else offerMove(list)}}
  async function run(e,mine){busy=true;keep();await play(e);if(dead||mine!==gen)return;view=g.pos.slice();place();step()}
  function finishLocal(){
    idle();const text=label(g.winner)==='You'?'You win! 🎉':label(g.winner)+' wins! 🎉';ui.say.textContent=text;
    ui.over.replaceChildren(h('div.box',null,h('b',null,text),h('button.btn',{onclick:()=>{g=R.create(g.seats);start()}},'Play again'),h('button.ghost',{onclick:setup},'Change players')));ui.over.hidden=false}

  function tapDie(){if(busy||!g)return;if(online)return act('ludo_roll');if(g.phase!=='roll'||!humans.includes(g.turn))return;run(R.roll(g),gen)}
  function pick(i){if(busy||!g||g.phase!=='move'||(i>>2)!==g.turn)return;const t=i%4;if(!R.legal(g).includes(t))return;
    if(online)return act('ludo_play',{token:t});if(humans.includes(g.turn))run(R.move(g,t),gen)}

  // ----- online -----
  const go=id=>{location.hash='game/ludo/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full or already started.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online ludo isn't set up in the database yet.":"Couldn't connect. Try again.";
  const lost=text=>root.replaceChildren(back('Lobby','#game/ludo/online'),h('div.box',null,text));

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('Ludo','#game/ludo'),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'Up to 4 players. You choose when to start.'),h('button.btn',{onclick:e=>run(e.currentTarget,'ludo_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'ludo_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'The winner gets 35 coins and a ludo point.'));
    const{data,error}=await net.sb.from('ludo_rooms').select('id,code,status,host,players,invited').neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  function waiting(){
    const host=room.host===net.me,k=room.players.length,note=h('div.mute',{role:'status'});
    const start=bots=>async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('ludo_start',{rid:room.id,bots});if(dead)return;if(error)note.textContent=problem(error);sync()};
    const invite=f=>h('button.ghost',{onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🎲 Play Ludo with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name}},'Invite '+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby','#game/ludo/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/4)'),room.players.map(id=>h('div',null,id===net.me?'You':net.people()[id]?.display_name||'Someone',id===room.host?' · host':'')),
        !host?h('div.mute',null,'Waiting for the host to start.'):k<2?h('div.mute',null,'Waiting for at least one more person. To play alone, use Bots.'):
        k===4?h('button.btn',{onclick:start(false)},'Start game'):
        [h('button.btn',{onclick:start(true)},'Start with '+(4-k)+(4-k>1?' bots':' bot')),h('button.btn',{onclick:start(false)},'Just us '+k+', no bots')],
        h('button.ghost.bad',{onclick:async()=>{await net.sb.rpc('ludo_leave',{rid:room.id});location.hash='game/ludo/online'}},host?'Close room':'Leave room')),
      room.players.length<4&&!room.invited?h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.')):null].filter(Boolean))}

  async function act(fn,args={}){
    if(acting)return;acting=true;busy=true;idle();const mine=gen;
    let shownMove=null;
    const sent=net.sb.rpc(fn,{rid:room.id,expect:room.n,...args});
    if(fn==='ludo_roll'){seatDie(g.turn);ui.cube.classList.add('spin')} // tumbles while the server picks the number
    else{const next=R.copy(g),e=R.move(next,args.token);shownMove=play(e).then(()=>e)} // the move is already known
    const[{error},e]=await Promise.all([sent,shownMove]);acting=false;busy=false;if(dead||mine!==gen)return;
    ui.cube.classList.remove('spin');
    if(e&&!error)seenN=Math.max(seenN,e.n);
    if(error){shown='';if(!/out of date/.test(error.message))ui.say.textContent=problem(error)}
    sync()}

  const age=()=>Date.now()+offset-Date.parse(room.updated_at);
  function present(){
    if(dead||busy)return;idle();players();ui.tools.replaceChildren();
    if(room.status==='done')return finishOnline();
    const s=g.turn,who=room.seats[s],me=room.seats.indexOf(net.me);
    if(who===net.me){
      if(g.phase==='roll'){ui.say.textContent='Your turn. Tap the dice.';offerRoll()}
      else{const list=R.legal(g);ui.say.textContent='Your move: pick a token.';face(g.die,s);
        if(same(list))act('ludo_play',{token:list[0]});else offerMove(list)}
      return}
    ui.say.textContent=label(s)+(who==='bot'?' is playing…':"'s turn");
    if(who==='bot'){
      // one phone runs the bots; the others step in if it goes quiet
      const driver=room.seats.find(x=>x&&x!=='bot')===net.me;
      if(driver||age()>6000){const n=room.n;setTimeout(()=>{if(!dead&&room.n===n)botPlay()},driver?500:0)}}
    else if(age()>30000&&me>=0)ui.tools.replaceChildren(h('button.ghost',{onclick:botPlay},'Skip their turn'))}
  const botPlay=()=>act(g.phase==='roll'?'ludo_roll':'ludo_play',g.phase==='roll'?{}:{token:R.choose(R.copy(g))});

  function finishOnline(){
    const win=room.winner;
    if(win===null){ui.say.textContent='Game closed.';return}
    const text=room.seats[win]===net.me?'You win! 🎉':label(win)+' wins!';ui.say.textContent=text;
    const note=h('div.mute',null,room.coins_paid?(room.seats[win]===net.me?'+'+room.coins_paid+' coins and 1 ludo point':label(win)+' gets '+room.coins_paid+' coins'):'No coins this time.');
    ui.over.replaceChildren(h('div.box',null,h('b',null,text),note,
      h('button.btn',{onclick:async()=>{const{data,error}=await net.sb.rpc('ludo_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'),
      h('button.ghost',{onclick:()=>{closed=true;ui.over.hidden=true}},'Look at board')));
    ui.over.hidden=closed}

  async function sync(){
    if(dead)return;if(syncing||busy){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('ludo_state',{rid:net.room});if(dead)return;
      if(error){if(!shown)lost(problem(error));else if(ui?.say)ui.say.textContent='Connection problem, retrying…';return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;offset=Date.parse(data.now)-Date.now();
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('ludo_join',{room_code:data.code});if(r.error)lost(problem(r.error));else again=true;return}
        const key='wait'+data.players.join();if(shown!==key){shown=key;waiting()}return}
      if(!data.seats.includes(net.me))return void lost(data.players.includes(net.me)?'You left this game, so a bot took your colour.':'This game already started.');
      const fresh=shown!=='game';
      g={seats:data.seats,pos:data.pos,turn:data.turn,die:data.die,phase:data.phase,sixes:data.sixes,winner:data.winner,n:data.n,log:[]};
      if(fresh){shown='game';gen++;view=data.pos.slice();layout(back('Lobby','#game/ludo/online'),
          h('button.ghost.bad',{onclick:async e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
            await net.sb.rpc('ludo_leave',{rid:room.id});location.hash='game/ludo/online'}},'Leave game'));
        place();players();if(data.die)face(data.die,data.turn)}
      else{const todo=data.log.filter(e=>e.n>seenN);
        if(todo.length&&todo[0].n===seenN+1){busy=true;for(const e of todo){await play(e);if(dead)return}busy=false}
        view=data.pos.slice();place()}
      seenN=data.n;present();
    }finally{syncing=false;if(again&&!busy){again=false;sync()}}}

  async function startOnline(){
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('ludo_join',{room_code:net.room.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/ludo/online/'+data)}
    channel=net.sb.channel('ludo-'+net.room).on('postgres_changes',{event:'*',schema:'public',table:'ludo_rooms',filter:'id=eq.'+net.room},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},1600);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;gen++;clearInterval(poll);if(channel)net.sb.removeChannel(channel)};
}
window.IbiLudo={mount};
})();
