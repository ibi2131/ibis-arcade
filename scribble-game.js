// Ibi's Arcade: Scribble. One person draws, everyone else races to guess. Online only.
(()=>{
const W=800,H=600;
const INK=['#1d1b26','#ffffff','#8d93a5','#e83e55','#ff8a1f','#ffcf1f','#21a861','#2fd1d1','#2f7cf0','#7b4dff','#ff6fb5','#8a5a33','#f4c7a1','#0d6b3f'];
const SIZE=[4,10,22,44];

function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
let audio;
function beep(freq,len=.08){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.value=freq;
  g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.01)}catch{}}

function line(x,p){x.strokeStyle=x.fillStyle=INK[p.c]||INK[0];x.lineWidth=SIZE[p.s]||10;x.lineCap=x.lineJoin='round';const a=p.p;
  if(a.length<4){x.beginPath();x.arc(a[0],a[1],x.lineWidth/2,0,7);x.fill();return}
  x.beginPath();x.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)x.lineTo(a[i],a[i+1]);x.stroke()}
// paint bucket
function fill(x,p){
  const[sx,sy]=p.p;if(!(sx>=0&&sx<W&&sy>=0&&sy<H))return;
  const img=x.getImageData(0,0,W,H),d=img.data,at=(sy*W+sx)*4,from=[d[at],d[at+1],d[at+2]],n=parseInt((INK[p.c]||INK[0]).slice(1),16),to=[n>>16,n>>8&255,n&255];
  if(from.every((v,i)=>Math.abs(v-to[i])<8))return;
  const same=i=>Math.abs(d[i]-from[0])+Math.abs(d[i+1]-from[1])+Math.abs(d[i+2]-from[2])<90;
  const seen=new Uint8Array(W*H),stack=[sy*W+sx],hit=[];seen[stack[0]]=1;
  while(stack.length){const q=stack.pop();if(!same(q*4))continue;hit.push(q);const cx=q%W;
    for(const r of[cx>0?q-1:-1,cx<W-1?q+1:-1,q-W,q+W])if(r>=0&&r<W*H&&!seen[r]){seen[r]=1;stack.push(r)}}
  // grow by one pixel so no pale rim is left beside the lines
  for(const q of hit)for(const r of[q,q-1,q+1,q-W,q+W])if(r>=0&&r<W*H){d[r*4]=to[0];d[r*4+1]=to[1];d[r*4+2]=to[2];d[r*4+3]=255}
  x.putImageData(img,0,0)}
const apply=(x,p)=>p.k==='fill'?fill(x,p):line(x,p);
const wipe=x=>{x.fillStyle='#fff';x.fillRect(0,0,W,H)};

const css=`
.sc{display:grid;gap:8px;max-width:560px;margin:0 auto;min-width:0}
.sc-head{display:flex;justify-content:space-between;gap:8px;align-items:center}
.sc-top{display:flex;align-items:center;gap:10px;background:var(--card);border-radius:14px;padding:8px 12px}
.sc-clock{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--rail);font:800 1.1rem var(--disp)}
.sc-clock.low{background:var(--bad);color:#2a0910;animation:sc-tick .5s ease-in-out infinite alternate}@keyframes sc-tick{to{transform:scale(1.1)}}
.sc-word{flex:1;min-width:0;text-align:center}
.sc-word b{display:block;font:800 1.45rem var(--disp);letter-spacing:.22em;white-space:pre-wrap;overflow-wrap:anywhere}
.sc-word small{display:block;color:var(--mute);font-size:11px}
.sc-people{display:flex;gap:6px;overflow-x:auto;padding:3px 1px}
.sc-p{flex:1 0 74px;max-width:120px;background:var(--card);border:2px solid transparent;border-radius:12px;padding:5px 6px;text-align:center}
.sc-p div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700;font-size:12px}
.sc-p small{color:var(--mute);font-size:11px}
.sc-p.draw{border-color:var(--a)}.sc-p.got{background:color-mix(in srgb,var(--ok) 30%,var(--card));border-color:var(--ok)}.sc-p.away{opacity:.4}
.sc-board{position:relative;aspect-ratio:4/3;width:100%;border-radius:14px;overflow:hidden;background:#fff}
.sc-board canvas{display:block;width:100%;height:100%}
.sc-board.pen canvas{touch-action:none;cursor:crosshair}
.sc-over{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:10px;background:#0b0b10e6;color:#fff;text-align:center;padding:14px;overflow-y:auto}
.sc-over b{font:800 1.3rem var(--disp)}
.sc-over .btn{min-width:180px}
.sc-row{display:flex;gap:8px;justify-content:space-between;min-width:190px;font-weight:600}
.sc-tools{display:grid;gap:6px}
.sc-inks{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.sc-inks button{height:30px;border-radius:9px;border:2px solid #ffffff30;padding:0}
.sc-inks button.on{border:3px solid #fff;transform:scale(1.15)}
.sc-kit{display:flex;gap:5px}
.sc-kit button{flex:1;min-width:0;height:38px;border-radius:10px;border:2px solid transparent;background:var(--card);padding:0;display:grid;place-items:center;font-size:17px}
.sc-kit button.on{border-color:var(--a)}
.sc-kit i{display:block;border-radius:50%;background:var(--ink)}
.sc-chat{height:128px;overflow-y:auto;background:var(--card);border-radius:12px;padding:8px 10px;font-size:13px;line-height:1.55;overflow-wrap:anywhere}
.sc-chat .got{color:var(--ok);font-weight:700}.sc-chat .close{color:#ffcf40;font-weight:600}.sc-chat .sys{color:var(--mute);font-style:italic}.sc-chat .in{color:#8fe3c2}
.sc-in{display:flex;gap:6px}.sc-in input{flex:1;min-width:0;margin:0}.sc-in button{flex:none}
.has-emotes .sc-in{padding-right:60px}
.sc-set{display:grid;gap:8px}
.sc-pick{display:flex;gap:6px}.sc-pick button{flex:1;background:var(--rail);border:2px solid transparent;border-radius:12px;padding:10px 0;font-weight:700}.sc-pick button.on{border-color:var(--a)}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

function mount(root,mode,net){
  let dead=false,room=null,shown='',ui=null,poll=null,clock=null,channel=null,offset=0,syncing=false,again=false;
  let ver=-1,have=0,turnKey='',lastChat=0,overKey='';
  let ink=0,size=1,tool='pen',down=null,group=0,queue=[],sending=false,closed=false;
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const name=u=>u===net.me?'You':net.people()[u]?.display_name||'Someone';
  const go=id=>{location.hash='game/scribble/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full or over.':/need two/.test(e?.message)?'Your friend needs to have the game open.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Scribble isn't set up in the database yet.":"Couldn't connect. Try again.";
  const lost=text=>root.replaceChildren(back('Lobby','#game/scribble/online'),h('div.box',null,text));
  const poke=()=>channel?.send?.({type:'broadcast',event:'poke',payload:{}});

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('Scribble','#game/scribble'),h('h2',{style:'margin:14px 0'},'Play Scribble'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'2 to 8 players. Friends can jump in even after it starts.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'scribble_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'scribble_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'Top score at the end gets 35 coins and a point.'));
    const{data,error}=await net.sb.rpc('scribble_mine');
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data?.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.players.includes(net.me)?'Rejoin':(net.people()[r.host]?.display_name||'Someone')+"'s room:")+' '+r.code))))}

  const settings={rounds:3,secs:80,words:''};
  function waiting(){
    const host=room.host===net.me,k=room.players.length,note=h('div.mute',{role:'status'});
    const invite=f=>h('button.ghost',{type:'button',onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🎨 Play Scribble with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name}},'Invite '+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    const picks=(key,list,suffix)=>{const row=h('div.sc-pick');const draw=()=>row.replaceChildren(...list.map(v=>h('button'+(settings[key]===v?'.on':''),{type:'button',onclick:()=>{settings[key]=v;draw()}},v+suffix)));draw();return row};
    root.replaceChildren(...[back('Lobby','#game/scribble/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/8)'),room.players.map(id=>h('div',null,name(id),id===room.host?' · host':'')),
        !host?h('div.mute',null,'Waiting for the host to start.'):k<2?h('div.mute',null,'Waiting for at least one more person.'):null),
      host?h('div.box.sc-set',null,h('b',null,'Rounds'),picks('rounds',[2,3,4,5],''),h('b',null,'Time to draw'),picks('secs',[60,80,100,120],'s'),
        h('b',null,'Your own words (optional)'),h('input',{maxLength:1500,placeholder:'e.g. nani, our car, zoha',value:settings.words,oninput:e=>{settings.words=e.target.value}}),
        h('small.mute',null,'Separate with commas. Great for inside jokes.'),
        h('button.btn',{type:'button',disabled:k<2,onclick:async e=>{e.currentTarget.disabled=true;const b=e.currentTarget;
          const{error}=await net.sb.rpc('scribble_start',{rid:room.id,rounds:settings.rounds,secs:settings.secs,words:settings.words});if(dead)return;if(error){note.textContent=problem(error);b.disabled=false}poke();sync()}},'Start game')):null,
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('scribble_leave',{rid:room.id});location.hash='game/scribble/online'}},host?'Close room':'Leave room'),
      k<8&&!room.invited?h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.')):null].filter(Boolean))}

  // ----- the game screen -----
  function layout(){
    const info=h('b'),sub=h('small'),timer=h('div.sc-clock'),people=h('div.sc-people');
    const canvas=h('canvas',{width:W,height:H,ariaLabel:'Drawing board'}),over=h('div.sc-over'),board=h('div.sc-board',null,canvas,over);over.hidden=true;
    const tools=h('div.sc-tools'),chat=h('div.sc-chat',{role:'log'});
    const input=h('input',{maxLength:60,placeholder:'Type your guess',ariaLabel:'Guess',autocomplete:'off',autocapitalize:'off',enterKeyHint:'send'});
    const form=h('form.sc-in',{onsubmit:async e=>{e.preventDefault();const body=input.value.trim();if(!body)return;input.value='';input.focus();
      const{error}=await net.sb.rpc('scribble_guess',{rid:room.id,body});if(dead)return;if(error)input.value=body;poke();sync()}},input,h('button.btn',null,'Send'));
    const x=canvas.getContext('2d',{willReadFrequently:true});wipe(x);
    ui={info,sub,timer,people,canvas,x,over,board,tools,chat,input,form};ver=-1;have=0;lastChat=0;overKey='';
    const at=e=>{const r=canvas.getBoundingClientRect();return[Math.max(0,Math.min(W-1,Math.round((e.clientX-r.left)/r.width*W))),Math.max(0,Math.min(H-1,Math.round((e.clientY-r.top)/r.height*H)))]};
    const mine=()=>room.drawer===net.me&&room.phase==='draw';
    const push=p=>{queue.push({turn:room.turn,piece:p});flush()};
    canvas.onpointerdown=e=>{if(!mine())return;e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch{}
      const[px,py]=at(e);group=Date.now();
      if(tool==='fill'){const p={k:'fill',c:ink,p:[px,py],g:group};apply(x,p);push(p);return}
      down={k:'line',c:tool==='rub'?1:ink,s:size,p:[px,py],g:group,at:Date.now()}};
    canvas.onpointermove=e=>{if(!down)return;const[px,py]=at(e),a=down.p,lx=a[a.length-2],ly=a[a.length-1];if(Math.abs(px-lx)+Math.abs(py-ly)<3)return;
      line(x,{...down,p:[lx,ly,px,py]});a.push(px,py);
      if(Date.now()-down.at>350||a.length>300)cut()};
    const cut=()=>{const{at:_,...p}=down;push(p);down={...down,p:p.p.slice(-2),at:Date.now()}};
    canvas.onpointerup=canvas.onpointercancel=()=>{if(!down)return;const{at:_,...p}=down;down=null;push(p)};
    ui.push=push;
    root.replaceChildren(h('div.sc',null,h('div.sc-head',null,back('Lobby','#game/scribble/online'),
        h('button.ghost.bad',{type:'button',onclick:async e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
          await net.sb.rpc('scribble_leave',{rid:room.id});poke();location.hash='game/scribble/online'}},'Leave game')),
      h('div.sc-top',null,timer,h('div.sc-word',null,info,sub)),people,board,tools,chat,form));
    drawTools()}
  function drawTools(){
    const set=(fn)=>()=>{fn();drawTools()};
    ui.tools.replaceChildren(h('div.sc-inks',null,INK.map((c,i)=>{const b=h('button'+(i===ink&&tool!=='rub'?'.on':''),{type:'button',ariaLabel:'Colour '+(i+1),onclick:set(()=>{ink=i;if(tool==='rub')tool='pen'})});b.style.background=c;return b})),
      h('div.sc-kit',null,SIZE.map((s,i)=>{const d=h('i');d.style.width=d.style.height=(5+i*6)+'px';return h('button'+(i===size?'.on':''),{type:'button',ariaLabel:'Brush '+(i+1),onclick:set(()=>{size=i;if(tool==='fill')tool='pen'})},d)}),
        [['pen','✏️','Pen'],['fill','🪣','Fill'],['rub','🧽','Eraser']].map(([k,icon,label])=>h('button'+(tool===k?'.on':''),{type:'button',ariaLabel:label,title:label,onclick:set(()=>{tool=k})},icon)),
        h('button',{type:'button',ariaLabel:'Undo',title:'Undo',onclick:()=>ui.push({k:'undo'})},'↶'),
        h('button',{type:'button',ariaLabel:'Clear',title:'Clear',onclick:()=>ui.push({k:'clear'})},'🗑️')))}
  // send drawing pieces one at a time so they stay in order
  async function flush(){
    if(sending)return;sending=true;
    while(queue.length&&!dead){const{turn,piece}=queue[0];
      const{error}=await net.sb.rpc('scribble_draw',{rid:room.id,expect:turn,piece});
      if(error&&!/not your turn/.test(error.message)){await new Promise(r=>setTimeout(r,600));continue}
      queue.shift();if(!queue.length||queue.length%3===0)poke()}
    sending=false;sync()}

  function paintStrokes(){
    const drawing=room.drawer===net.me&&room.phase==='draw';
    if(room.sv!==ver){
      // new turn, undo or clear: redraw from scratch (wait for my own lines to land first)
      if(drawing&&(queue.length||down))return;
      wipe(ui.x);room.strokes.forEach(p=>apply(ui.x,p));ver=room.sv;have=room.count}
    else{if(!drawing)room.strokes.forEach(p=>apply(ui.x,p));have=room.count}}

  function paint(){
    const drawer=room.drawer===net.me,got=room.guessed.includes(net.me),done=room.status==='done';
    ui.info.textContent=done?'Final scores':room.word?(room.phase==='draw'&&!drawer&&!got?room.mask:room.word):room.phase==='pick'?(drawer?'Pick a word':'…'):room.mask?[...room.mask].join(''):'';
    ui.sub.textContent=done?'Game over':'Round '+room.round+'/'+room.rounds+' · '+(drawer?'You are drawing':name(room.drawer)+' is drawing')+
      (room.phase==='draw'&&!drawer&&!got?' · '+room.mask.split(' ').map(w=>w.length).join(' + ')+' letters':'');
    ui.info.style.letterSpacing=room.phase==='draw'&&!drawer&&!got?'.22em':'.02em';
    const order=room.players.slice().sort((a,b)=>(room.scores[b]||0)-(room.scores[a]||0));
    ui.people.replaceChildren(...order.map(u=>{const gain=room.gained[u];
      const el=h('div.sc-p'+(u===room.drawer&&!done?'.draw':'')+(room.guessed.includes(u)?'.got':'')+(room.here.includes(u)?'':'.away'),null,
        h('div',null,(u===room.drawer&&!done?'✏️ ':'')+name(u)),h('small',null,(room.scores[u]||0)+(gain&&room.phase!=='pick'?' +'+gain:'')));el.dataset.uid=u;return el}));
    const pen=drawer&&room.phase==='draw';
    ui.board.classList.toggle('pen',pen);ui.tools.hidden=!pen;ui.form.hidden=false;
    ui.input.placeholder=drawer&&room.phase==='draw'||got?'Chat with people who know it':room.phase==='draw'?'Type your guess':'Say something';
    const top=room.chat.length?room.chat.at(-1).i:0;
    if(top!==lastChat||ui.chatKey!==room.guessed.length+room.phase){ui.chatKey=room.guessed.length+room.phase;
      if(lastChat&&room.chat.some(e=>e.i>lastChat&&e.k==='got'))beep(880,.2);
      lastChat=top;
      ui.chat.replaceChildren(...room.chat.map(e=>h('div.'+e.k,null,e.k==='sys'?e.t:e.k==='got'?name(e.u)+' '+(e.u===net.me?'guessed the word!':e.t):e.k==='close'?(e.u===net.me?'"'+e.t+'" is so close!':name(e.u)+': '+e.t):name(e.u)+': '+e.t)));
      ui.chat.scrollTop=ui.chat.scrollHeight}
    overlay(drawer,done)}

  function overlay(drawer,done){
    const key=done?'done'+room.next_room+closed:room.phase==='pick'?'pick'+room.turn:room.phase==='reveal'?'rev'+room.turn:'';
    if(key===overKey)return;overKey=key;
    let kids=null;
    if(done&&!closed){
      const order=Object.keys(room.scores).sort((a,b)=>room.scores[b]-room.scores[a]),won=room.winners||[],note=h('div');
      if(won.includes(net.me))beep(900,.4);
      kids=[h('b',null,!won.length?'No winner this time':won.includes(net.me)?'You win! 🎉':won.map(name).join(' & ')+' wins! 🎉'),
        order.slice(0,8).map((u,i)=>h('div.sc-row',null,h('span',null,(['🥇','🥈','🥉'][i]||i+1+'.')+' '+name(u)),h('span',null,String(room.scores[u])))),note,
        h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('scribble_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));poke();go(data)}},room.next_room?'Join rematch':'Play again'),
        h('button.ghost',{type:'button',onclick:()=>{closed=true;overKey='x';overlay(drawer,done)}},'See last drawing')].flat()}
    else if(!done&&room.phase==='pick'){
      kids=drawer?[h('b',null,'Your turn! Pick one'),...(room.choices||[]).map((w,i)=>h('button.btn',{type:'button',onclick:async e=>{e.currentTarget.disabled=true;
          await net.sb.rpc('scribble_choose',{rid:room.id,pick:i+1});poke();sync()}},w))]:[h('b',null,name(room.drawer)+' is picking a word…')];
      if(drawer)beep(700,.25)}
    else if(!done&&room.phase==='reveal'){
      kids=[h('div',null,'The word was'),h('b',null,room.word),...room.players.filter(u=>room.gained[u]).sort((a,b)=>room.gained[b]-room.gained[a]).map(u=>h('div.sc-row',null,h('span',null,name(u)),h('span',null,'+'+room.gained[u]))),
        room.guessed.length?null:h('div',null,'Nobody got it 💀')]}
    ui.over.hidden=!kids;ui.over.replaceChildren(...(kids||[]).filter(Boolean))}

  function tick(){
    if(!ui||!room||room.status!=='playing'||!room.deadline){if(ui)ui.timer.textContent='✓';return}
    const s=Math.max(0,Math.ceil((Date.parse(room.deadline)-Date.now()-offset)/1000));
    ui.timer.textContent=s;ui.timer.classList.toggle('low',room.phase==='draw'&&s<=10);
    if(s===0&&!syncing)sync()}

  async function sync(){
    if(dead)return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('scribble_state',{rid:net.room,ver,have});if(dead)return;
      if(error){if(!shown)lost(problem(error));else if(ui)ui.sub.textContent='Connection problem, retrying…';return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;offset=Date.parse(data.now)-Date.now();
      if(!data.players.includes(net.me)){
        if(data.status==='done'){if(shown!=='game')return void lost('That game is over.')}
        else{const r=await net.sb.rpc('scribble_join',{room_code:data.code});if(r.error)lost(problem(r.error));else{poke();again=true}return}}
      if(data.status==='waiting'){const key='wait'+data.players.join();if(shown!==key){shown=key;waiting()}return}
      if(shown!=='game'){shown='game';layout();
        // first look: ask again for the whole drawing
        again=true;room.sv=-2;room.strokes=[]}
      if(room.sv!==-2)paintStrokes();
      paint();tick();
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function start(){
    if(mode!=='online')return void location.replace('#game/scribble/online');
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('scribble_join',{room_code:net.room.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/scribble/online/'+data)}
    channel=net.sb.channel('scribble-'+net.room).on('broadcast',{event:'poke'},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},900);clock=setInterval(tick,250);sync()}
  start();
  return ()=>{dead=true;clearInterval(poll);clearInterval(clock);if(channel)net.sb.removeChannel(channel)};
}
window.IbiScribble={mount};
})();
