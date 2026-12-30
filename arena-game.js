// Ibi's Arcade: Snake Arena and Cell Arena. Bots, two on one phone, and online for 2 to 8.
// Online, the host's phone runs the game: the others send it where they're steering and draw what it sends back.
(()=>{
const h=window.IbiDuel.h,beep=window.IbiDuel.beep;
const BOTS=['Nibbles','Zoomer','Chomp','Noodle','Blobby','Sneaky','Gulp','Muncher'];
const GAMES={
  snake:{kind:'snake',R:window.IbiArenaRules,max:8,id:'snake-arena',name:'Snake Arena',invite:'🐍',how:'Drag to steer. Eat to grow. Make others crash into your body. Hold ⚡ to speed up (it costs length).',score:'longest'},
  cell:{kind:'cell',R:window.IbiArenaRules,max:8,id:'cell-arena',name:'Cell Arena',invite:'🦠',how:'Drag to move. Eat dots and smaller players. Split to lunge at someone, Shoot to drop mass. Green spikes pop big cells.',score:'biggest'}};

const style=document.createElement('style');style.textContent=`
.ar{display:grid;gap:8px;justify-items:center}
.ar-head{display:flex;justify-content:space-between;width:100%;align-items:center;gap:8px}
.ar-say{min-height:1.2em;font-weight:700;font-size:12px;text-align:center;color:var(--mute)}
.ar-stage{position:relative;width:100%;max-width:560px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.ar canvas{display:block;border-radius:18px;touch-action:none;background:#0e1016}
.ar-btns{position:absolute;display:flex;gap:10px;align-items:flex-end}
.ar-btns.bottom{right:10px;bottom:10px}
.ar-btns.top{left:10px;top:10px;transform:rotate(180deg)}
.ar-btns.left{left:10px;bottom:10px;flex-direction:column}
.ar-btns.right{right:10px;bottom:10px;flex-direction:column}
.ar-btns button{width:66px;height:66px;border-radius:50%;background:#ffffff14;border:2px solid var(--c);color:#fff;font-weight:800;font-size:13px;touch-action:none;padding:0;-webkit-user-select:none;user-select:none}
.ar-btns button.down{background:var(--c);color:#111;transform:scale(.92)}
.ar-over{position:absolute;inset:0;display:grid;align-content:center;justify-items:center;gap:10px;background:#000a;border-radius:18px}
.ar-over:empty{display:none}
.ar-board{background:#000d;color:#fff;border-radius:14px;padding:12px 16px;min-width:220px;display:grid;gap:5px;font-weight:700}
.ar-board div{display:flex;justify-content:space-between;gap:18px}
.ar-pick{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 8px}
.ar-pick button{flex:1;min-width:56px;background:var(--rail);border:2px solid transparent;border-radius:12px;padding:11px 8px;font-weight:700}
.ar-pick button.on{border-color:var(--a)}
body:has(.ar canvas) .em-btn{bottom:auto;top:200px;right:22px;width:44px;height:44px;font-size:22px;opacity:.85}
body:has(.ar-stage.board) .em-btn{top:auto;bottom:calc(92px + env(safe-area-inset-bottom,0px));left:28px;right:auto}
`;document.head.append(style);

const pick=(list,cur,set)=>{const row=h('div.ar-pick');const draw=()=>row.replaceChildren(...list.map(([v,t])=>h('button'+(v===cur?'.on':''),{type:'button',onclick:()=>{cur=v;set(v);draw()}},t)));draw();return row};
const clock=t=>{t=Math.max(0,Math.ceil(t));return(t/60|0)+':'+String(t%60).padStart(2,'0')};
const TIMES=[[2,'2 min'],[3,'3 min'],[5,'5 min']];

// G describes one game: {id, name, invite, how, R (rules), max, and optionally a fixed board it draws itself}
function mountArena(G,root,mode,net){
  const R=G.R,{COL}=R,MAXP=G.max,page='#game/'+G.id,online=mode==='online',rid=online?net.room||'':'',cell=G.kind==='cell',board_=!!G.draw;
  const lengths=G.lengths||TIMES,soloBots=G.soloBots||[3,5,7],localBots=G.localBots||[0,2,4,6];
  let dead=false,view=null,minutes=G.length||3,level='medium',botCount=mode==='local'?(G.localDefault??2):(G.soloDefault??5);
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const stopView=()=>{view?.stop();view=null};

  // ----- the game on screen -----
  // o: {state, humans:[{seat,side}], run (this phone runs the rules), back, extra, tick(dt), onOver()}
  function screen(o){
    stopView();
    const s=o.state,duo=o.humans.length===2;
    const canvas=h('canvas',{ariaLabel:G.name}),say=h('div.ar-say',{role:'status'}),over=h('div.ar-over'),stage=h('div.ar-stage'+(board_?'.board':'')),g=canvas.getContext('2d');
    let raf=0,last=performance.now(),acc=0,W=360,H=520,dpr=1,ended=false,toasts=[];
    // side view games put two players next to each other, not face to face
    const pads=o.humans.map(u=>({...u,side:G.split&&duo?(u.side==='top'?'right':'left'):u.side,stick:null,cam:null,keys:{}}));
    const painter=G.draw?.({s,pads,duo,COL});
    const inputOf=pad=>s.players[pad.seat].input;
    const act=(pad,k)=>{if(!s.players[pad.seat].alive)return;inputOf(pad)[k]++;beep(k==='sp'?520:300,.06,'square')};
    const hold=b=>{b.oncontextmenu=e=>e.preventDefault();return b};
    const buttons=pads.map(pad=>{
      const box=h('div.ar-btns.'+pad.side);box.style.setProperty('--c',COL[pad.seat]);
      if(G.buttons){for(const[label,aria,k]of G.buttons){const b=hold(h('button',{type:'button',ariaLabel:aria,onpointerdown:e=>{e.preventDefault();e.stopPropagation();if(s.players[pad.seat].alive)inputOf(pad)[k]++}},label));b.style.fontSize='26px';box.append(b)}}
      else if(G.button){const b=hold(h('button',{type:'button',ariaLabel:G.button[1],onpointerdown:e=>{e.preventDefault();e.stopPropagation();if(s.players[pad.seat].alive)inputOf(pad).sp++}},G.button[0]));b.style.fontSize='26px';box.append(b)}
      else if(cell){const tap=(label,k)=>hold(h('button',{type:'button',onpointerdown:e=>{e.preventDefault();e.stopPropagation();act(pad,k)}},label));
        box.append(tap('Shoot','ej'),tap('Split','sp'))}
      else{const b=hold(h('button',{type:'button',ariaLabel:'Boost'},'⚡'));
        const down=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture?.(e.pointerId);inputOf(pad).boost=true;b.classList.add('down')};
        const up=()=>{inputOf(pad).boost=false;b.classList.remove('down')};
        b.onpointerdown=down;b.onpointerup=b.onpointercancel=b.onlostpointercapture=up;b.style.fontSize='26px';box.append(b)}
      return box});
    stage.append(canvas,...buttons,over);
    root.replaceChildren(h('div.ar',null,h('div.ar-head',null,o.back,o.extra),say,stage));

    const fit=()=>{W=Math.min(root.clientWidth||360,560);H=Math.max(420,Math.round(innerHeight-(duo?156:170)));
      dpr=Math.min(2,devicePixelRatio||1);canvas.style.width=W+'px';canvas.style.height=H+'px';canvas.width=W*dpr;canvas.height=H*dpr};
    addEventListener('resize',fit);fit();

    // drag anywhere on your part of the screen to steer
    const point=e=>{const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
    const padAt=(x,y)=>duo?pads.find(p=>p.side===(G.split?(x<W/2?'left':'right'):y<H/2?'top':'bottom')):pads[0];
    const steer=(pad,x,y)=>{const st=pad.stick,dx=x-st.x,dy=y-st.y,d=Math.hypot(dx,dy);
      st.kx=x;st.ky=y;if(d<9)return;
      if(d>48){st.x=x-dx/d*48;st.y=y-dy/d*48} // the stick follows your thumb so turning back is quick
      inputOf(pad).a=Math.atan2(dy,dx)+(pad.side==='top'&&!board_?Math.PI:0)};
    canvas.onpointerdown=e=>{e.preventDefault();const[x,y]=point(e),pad=padAt(x,y);if(!pad||pad.stick)return;canvas.setPointerCapture?.(e.pointerId);pad.stick={id:e.pointerId,x,y,kx:x,ky:y}};
    canvas.onpointermove=e=>{const[x,y]=point(e),pad=pads.find(p=>p.stick?.id===e.pointerId);if(pad)return steer(pad,x,y);
      if(e.pointerType==='mouse'&&!duo&&!board_)inputOf(pads[0]).a=Math.atan2(y-H/2,x-W/2)};
    // on a board you stop when you let go; snakes and cells keep going
    canvas.onpointerup=canvas.onpointercancel=e=>{for(const p of pads)if(p.stick?.id===e.pointerId){p.stick=null;if(board_)inputOf(p).a=null}};
    canvas.oncontextmenu=e=>e.preventDefault();
    const onKey=e=>{const pad=pads[0],down=e.type==='keydown';if(!pad||e.target.tagName==='INPUT')return;
      if(G.buttons&&down&&!e.repeat&&(e.key===' '||e.key.toLowerCase()==='w')){e.preventDefault();inputOf(pad)[e.key===' '?'sp':'ej']++}
      else if(G.buttons&&(e.key===' '||e.key.toLowerCase()==='w'))e.preventDefault();
      else if(e.key===' '){e.preventDefault();if(G.button){if(down&&!e.repeat&&s.players[pad.seat].alive)inputOf(pad).sp++}else if(cell){if(down&&!e.repeat)act(pad,'sp')}else inputOf(pad).boost=down}
      else if(cell&&e.key.toLowerCase()==='w'){if(down)act(pad,'ej')}
      else if(e.key.startsWith('Arrow')){e.preventDefault();pad.keys[e.key]=down;const k=pad.keys,x=(k.ArrowRight?1:0)-(k.ArrowLeft?1:0),y=(k.ArrowDown?1:0)-(k.ArrowUp?1:0);if(x||y)inputOf(pad).a=Math.atan2(y,x);else if(board_)inputOf(pad).a=null}};
    addEventListener('keydown',onKey);addEventListener('keyup',onKey);

    const mine=seat=>pads.some(p=>p.seat===seat);
    function events(list){
      if(painter)return painter.events(list);
      for(const e of list){
        if(e.k==='kill'){const by=s.players[e.seat],of=s.players[e.of];toasts.push({text:by.name+' ate '+of.name,color:by.color,until:s.t+2.5});
          if(mine(e.seat))beep(880,.15);if(mine(e.of)){beep(140,.4,'sawtooth');try{navigator.vibrate?.(200)}catch{}}}
        else if(e.k==='crash'&&mine(e.of)){beep(140,.4,'sawtooth');try{navigator.vibrate?.(200)}catch{}}
        else if(e.k==='pop'&&mine(e.seat))beep(200,.2,'square')}
      toasts=toasts.slice(-3)}
    // a phone that only watches works out what happened from what changed
    let seen=null;
    function watch(){
      if(painter)return painter.watch();
      const now=s.players.map(p=>({alive:p.alive,kills:p.kills}));
      if(seen)now.forEach((n,i)=>{const was=seen[i];if(!was)return;
        if(n.kills>was.kills&&mine(i))beep(880,.15);
        if(was.alive&&!n.alive&&mine(i)){beep(140,.4,'sawtooth');try{navigator.vibrate?.(200)}catch{}}});
      seen=now}

    // ----- drawing -----
    const disc=(x,y,r,fill)=>{g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
    const label=(text,x,y,size,color='#fff',align='center')=>{g.font=`800 ${size}px system-ui`;g.textAlign=align;g.textBaseline='middle';g.lineWidth=size/5;g.strokeStyle='#000b';g.lineJoin='round';g.strokeText(text,x,y);g.fillStyle=color;g.fillText(text,x,y)};
    function virus([x,y]){const r=R.radius(R.VMASS);g.beginPath();for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,q=i%2?r:r*1.18;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}g.fillStyle='#35c25acc';g.fill();g.strokeStyle='#8dff9e';g.lineWidth=4;g.stroke()}
    function snake(p,seen){
      const path=p.path,len=R.snakeLength(p.food),w=R.snakeWidth(len);if(path.length<2||!path.some(q=>seen(q[0],q[1],60)))return;
      g.globalAlpha=p.safe>s.t?.55:1;g.lineCap='round';g.lineJoin='round';
      const trace=()=>{g.beginPath();g.moveTo(path[0][0],path[0][1]);for(let i=1;i<path.length;i++)g.lineTo(path[i][0],path[i][1])};
      trace();if(p.fast){g.strokeStyle=p.color+'55';g.lineWidth=w*3.2;g.stroke()}
      g.strokeStyle='#000a';g.lineWidth=w*2+4;g.stroke();g.strokeStyle=p.color;g.lineWidth=w*2;g.stroke();
      g.setLineDash([w*.9,w*1.6]);g.strokeStyle='#ffffff38';g.lineWidth=w*1.3;g.stroke();g.setLineDash([]);
      const[hx,hy]=path[0];disc(hx,hy,w*1.15,p.color);
      for(const side of[-1,1]){const ex=hx+Math.cos(p.a)*w*.45+Math.cos(p.a+1.57*side)*w*.55,ey=hy+Math.sin(p.a)*w*.45+Math.sin(p.a+1.57*side)*w*.55;
        disc(ex,ey,w*.42,'#fff');disc(ex+Math.cos(p.a)*w*.15,ey+Math.sin(p.a)*w*.15,w*.22,'#101018')}
      g.globalAlpha=1}

    function drawView(pad,x0,y0,w,hh,flip){
      const me=s.players[pad.seat];
      g.save();g.beginPath();g.rect(x0,y0,w,hh);g.clip();g.translate(x0+w/2,y0+hh/2);if(flip)g.rotate(Math.PI);
      const want=cell?300+R.radius(R.mass(me)||20)*7:470+Math.min(260,me.food),alive=me.alive&&(cell?me.cells.length:me.path.length);
      if(!pad.cam)pad.cam={x:me.x||0,y:me.y||0,w:want};
      if(alive){const k=Math.hypot(me.x-pad.cam.x,me.y-pad.cam.y)>500?1:.18;pad.cam.x+=(me.x-pad.cam.x)*k;pad.cam.y+=(me.y-pad.cam.y)*k}
      pad.cam.w+=(want-pad.cam.w)*.05;
      const k=Math.min(w,hh)/pad.cam.w,cx=pad.cam.x,cy=pad.cam.y,halfW=w/2/k,halfH=hh/2/k;
      const seen=(x,y,m)=>Math.abs(x-cx)<halfW+m&&Math.abs(y-cy)<halfH+m;
      g.save();g.scale(k,k);g.translate(-cx,-cy);
      // the floor
      g.fillStyle='#2a0d16';g.fillRect(cx-halfW-50,cy-halfH-50,halfW*2+100,halfH*2+100);
      disc(0,0,s.R,'#12141c');
      g.save();g.beginPath();g.arc(0,0,s.R,0,7);g.clip();g.fillStyle='#ffffff0d';
      for(let x=Math.floor((cx-halfW)/70)*70;x<cx+halfW+70;x+=70)for(let y=Math.floor((cy-halfH)/70)*70;y<cy+halfH+70;y+=70)g.fillRect(x-2,y-2,4,4);
      g.restore();g.strokeStyle='#ff4d6a';g.lineWidth=8;g.beginPath();g.arc(0,0,s.R,0,7);g.stroke();
      const pulse=1+Math.sin(performance.now()/220)*.12;
      for(const f of s.food){if(!seen(f.x,f.y,30))continue;const color=COL[f.c%COL.length],r=f.v>2?8+Math.min(7,f.v*.6):6;
        if(!cell){disc(f.x,f.y,r*1.9*pulse,color+'30')}disc(f.x,f.y,cell&&f.v>2?11:r*pulse,color)}
      if(cell){
        const blobs=[];for(const p of s.players)if(p.alive)for(const c of p.cells)blobs.push({p,c});
        blobs.sort((a,b)=>a.c.m-b.c.m);
        const hidden=s.viruses.filter(v=>seen(v[0],v[1],90));let drawn=false;
        const spikes=()=>{if(!drawn){drawn=true;hidden.forEach(virus)}};
        for(const{p,c}of blobs){
          if(c.m>R.VMASS*1.3)spikes(); // small cells hide under the spikes, big ones sit on top
          const r=R.radius(c.m);if(!seen(c.x,c.y,r+10))continue;
          g.globalAlpha=p.safe>s.t?.6:1;disc(c.x,c.y,r,p.color);g.strokeStyle='#0006';g.lineWidth=Math.max(3,r*.09);g.beginPath();g.arc(c.x,c.y,r-g.lineWidth/2,0,7);g.stroke();
          const size=Math.max(11/k,Math.min(r*.42,40));label(p.name,c.x,c.y-size*.2,size);if(r*k>16)label(String(Math.round(c.m)),c.x,c.y+size*.85,size*.7,'#ffffffcc');g.globalAlpha=1}
        spikes()}
      else{const order=s.players.filter(p=>p.alive).sort((a,b)=>(a===me)-(b===me));for(const p of order)snake(p,seen);
        for(const p of order)if(p!==me&&p.path.length&&seen(p.path[0][0],p.path[0][1],40))label(p.name,p.path[0][0],p.path[0][1]-30/Math.max(k,.5),13/k)}
      g.restore();
      hud(pad,me,w,hh);
      g.restore()}

    function hud(pad,me,w,hh){
      const L=-w/2,T=-hh/2,order=R.ranking(s),place=order.indexOf(me)+1,rows=order.slice(0,duo?3:5);
      g.fillStyle='#0007';g.beginPath();g.roundRect(L+8,T+8,128,rows.length*17+(place>rows.length?29:12),10);g.fill();
      rows.forEach((p,i)=>{label((i+1)+'. '+p.name.slice(0,10),L+15,T+22+i*17,12,p.color,'left');label(String(p.score),L+130,T+22+i*17,12,p.color,'right')});
      if(place>rows.length){label(place+'. '+me.name.slice(0,10),L+15,T+22+rows.length*17,12,me.color,'left');label(String(me.score),L+130,T+22+rows.length*17,12,me.color,'right')}
      label(clock(s.len-s.t),duo?w/2-40:8,T+22,20,s.len-s.t<15?'#ff5d6c':'#fff');
      if(!duo){const r=38,mx=w/2-r-10,my=T+r+10;disc(mx,my,r,'#0007');for(const p of s.players)if(p.alive)disc(mx+p.x/s.R*r,my+p.y/s.R*r,p===me?4:2.6,p===me?'#fff':p.color)}
      const now=me.alive?Math.round(cell?R.mass(me):me.food):0;
      label((cell?'Size ':'Length ')+now+'   Best '+me.score,L+14,hh/2-(duo?14:18),13,'#ddd','left');
      if(!me.alive&&!me.out&&!s.over&&s.t>0)label('Back in '+Math.max(1,Math.ceil(me.wait)),0,-20,30,'#ffd04f');
      if(!duo)toasts.filter(t=>t.until>s.t).forEach((t,i)=>label(t.text,0,T+104+i*19,13,t.color))}

    function draw(){
      g.setTransform(dpr,0,0,dpr,0,0);
      if(painter)painter.paint(g,W,H);
      else if(duo){const half=H/2;for(const p of pads)drawView(p,0,p.side==='top'?0:half,W,half,p.side==='top');g.fillStyle='#fff3';g.fillRect(0,half-2,W,4)}
      else drawView(pads[0],0,0,W,H,false);
      for(const p of pads){const st=p.stick;if(!st)continue;g.strokeStyle='#ffffff55';g.lineWidth=2;g.beginPath();g.arc(st.x,st.y,48,0,7);g.stroke();
        const d=Math.hypot(st.kx-st.x,st.ky-st.y),q=d>48?48/d:1;disc(st.x+(st.kx-st.x)*q,st.y+(st.ky-st.y)*q,19,COL[p.seat]+'aa')}}

    const frame=now=>{
      raf=requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);last=now;
      if(o.run){acc+=dt;while(acc>=1/60){acc-=1/60;events(R.step(s,1/60))}}
      else{if(!s.over){R.glide(s,dt);s.t=Math.min(s.len??1e9,s.t+dt)}watch()}
      draw();o.tick?.(dt);
      if(s.over&&!ended){ended=true;for(const p of pads){p.stick=null;inputOf(p).boost=false}buttons.forEach(b=>b.hidden=true);o.onOver?.()}};
    raf=requestAnimationFrame(frame);
    view={over,say:t=>{if(say.textContent!==t)say.textContent=t},
      stop(){cancelAnimationFrame(raf);removeEventListener('resize',fit);removeEventListener('keydown',onKey);removeEventListener('keyup',onKey)}};
    return view}

  const board=(s,title)=>h('div.ar-board',null,h('div',{style:'justify-content:center'},title),
    R.ranking(s).map((p,i)=>h('div',{style:'color:'+p.color},h('span',null,(i+1)+'. '+p.name),h('span',null,G.row?G.row(p):p.score+' · '+p.kills+'🍴'))));

  // ----- bots and two on one phone -----
  function setup(){
    stopView();
    const local=mode==='local';
    root.replaceChildren(back(G.name,page),h('h2',{style:'margin:14px 0'},local?'Two players, one phone':G.name+' vs bots'),
      h('div.box',null,h('b',null,local?'Bots joining in':'How many bots?'),
        pick((local?localBots:soloBots).map(n=>[n,n?String(n):'Just us']),botCount,v=>botCount=v),
        h('b',null,'Bot level'),pick([['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v),
        h('b',null,G.lengthLabel||'Match length'),pick(lengths,minutes,v=>minutes=v),
        h('div.mute',null,(local?(board_?'Sit at opposite ends of the phone. ':'Sit at opposite ends of the phone, half the screen each. '):'')+G.how+(G.score?' The '+G.score+' of the match wins.':'')),
        h('button.btn',{type:'button',onclick:solo},'Play')))}
  function solo(){
    const duo=mode==='local',names=duo?['P1','P2']:['You'],humans=names.length;
    const seats=[...names.map(name=>({name})),...BOTS.slice(0,botCount).map(name=>({name,bot:level}))];
    const s=R.create(G.kind,seats,minutes);
    const v=screen({state:s,run:true,humans:duo?[{seat:0,side:'bottom'},{seat:1,side:'top'}]:[{seat:0,side:'bottom'}],
      back:back(G.name,page),extra:h('button.ghost',{type:'button',onclick:setup},'Menu'),
      onOver(){const top=R.ranking(s)[0],won=top.seat<humans;if(won)beep(900,.35);
        v.over.replaceChildren(board(s,!duo&&won?'You win! 🎉':top.name+' wins!'),h('button.btn',{type:'button',onclick:solo},'Play again'),h('button.ghost',{type:'button',onclick:setup},'Change settings'))}})}

  // ----- online -----
  const go=id=>{location.hash='game/'+G.id+'/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?'Online '+G.name+" isn't set up in the database yet.":"Couldn't connect. Try again.";
  let room=null,shown='',poll=null,channel=null,syncing=false,again=false,link=null,joined=false;
  const lost=text=>{stopView();link?.close();link=null;shown='lost';root.replaceChildren(back('Lobby',page+'/online'),h('div.box',null,text))};

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back(G.name,page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'2 to '+MAXP+' players. You can add bots to fill it up.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'arena_create',{kind:G.id})},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'arena_join',{room_code:code.value,kind:G.id})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,(G.score?'The '+G.score+' of the match':'The match winner')+' wins 35 coins and a point.'));
    const{data,error}=await net.sb.from('arena_rooms').select('id,code,status,host,players,invited').eq('game',G.id).neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  const sentTo=new Set();let onlineBots=0;
  const nameIn=(u)=>net.people()[u]?.display_name||'Friend';
  function waiting(){
    stopView();const note=h('div.mute',{role:'status'}),host=room.host===net.me,k=room.players.length;
    onlineBots=Math.max(...(G.onlineBots||[0,2,4,6]).filter(n=>n<=Math.min(onlineBots,MAXP-k)));
    const invite=f=>h('button.ghost',{type:'button',disabled:sentTo.has(f.id),onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:G.invite+' Play '+G.name+' with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name;if(!error)sentTo.add(f.id)}},(sentTo.has(f.id)?'Sent to ':'Invite ')+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby',page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/'+MAXP+')'),room.players.map(u=>h('div',null,(u===net.me?'You':nameIn(u))+(u===room.host?' · host':'')))),
      host?h('div.box',null,h('b',null,G.lengthLabel||'Match length'),pick(lengths,minutes,v=>minutes=v),
        h('b',null,'Add bots'),pick((G.onlineBots||[0,2,4,6]).filter(n=>n<=MAXP-k).map(n=>[n,n?String(n):'None']),onlineBots,v=>onlineBots=v),
        h('b',null,'Bot level'),pick([['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v),
        h('div.mute',null,'Your phone runs the match, so keep this screen open until it ends.'),
        h('button.btn',{type:'button',disabled:k<2,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('arena_start',{rid:room.id,bots:onlineBots,level,minutes});if(error&&!dead)note.textContent=problem(error);sync()}},k<2?'Waiting for someone to join…':'Start match'))
      :h('div.box',null,h('div.mute',null,'Waiting for the host to start. '+G.how)),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('arena_leave',{rid:room.id});location.hash=page+'/online'}},host?'Close room':'Leave room'),
      !host||room.invited||k>=MAXP?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  // Phones talk straight to the host when the network allows it, and through Supabase when it doesn't.
  function match(){
    const seats=room.seats,n=seats.length,me=seats.indexOf(net.me),host=me===0,others=host?seats.map((_,i)=>i).slice(1):[0],key='ibi-arena-'+room.id;
    const roster=[...seats.map(u=>({name:u===net.me?'You':nameIn(u)})),...BOTS.slice(0,room.bots).map(name=>({name,bot:room.level}))];
    let s=R.create(G.kind,roster,room.minutes);
    if(host){try{const saved=JSON.parse(sessionStorage.getItem(key));if(saved?.players?.length===roster.length)s=saved}catch{}}
    else if(R.blank)R.blank(s);
    else{s.food=[];s.viruses=[];for(const p of s.players){p.alive=false;p.cells=[];p.path=[];p.wait=0}}
    let lastSeq=0,heard=performance.now(),sendAcc=0,relayAcc=0,saveAcc=0,quietAcc=0,fulls=0,relays=0,lastSent='',reported=false,armed=false,overKey='';
    const seenInput=[],away=new Set();
    const leave=h('button.ghost.bad',{type:'button',onclick:async()=>{if(!armed){armed=true;leave.textContent=host?'End match for everyone?':'Sure?';return}
      await net.sb.rpc('arena_leave',{rid:room.id});location.hash=page+'/online'}},'Leave');

    const receive=d=>{
      if(!d||typeof d!=='object')return;
      if(host){const p=s.players[d.f];if(!(d.f>0&&d.f<n)||!p||!(d.q>(away[d.f]||0)))return;
        away[d.f]=d.q;
        p.input.a=Number.isFinite(d.a)?d.a:null;p.input.boost=!!d.b;
        const was=seenInput[d.f];if(was){if(d.sp!==was.sp)p.input.sp++;if(d.ej!==was.ej)p.input.ej++}seenInput[d.f]={sp:d.sp,ej:d.ej}}
      else{if(!d.s||!(d.q>lastSeq))return;lastSeq=d.q;heard=performance.now();
        const mineInput=s.players[me].input;R.apply(s,d.s);if(s.players[me])s.players[me].input=mineInput}};

    const snap=full=>({q:Math.round(performance.timeOrigin+performance.now()),s:R.snapshot(s,full)});
    const myInput=()=>{const i=s.players[me].input;return{f:me,a:i.a===null?null:Math.round(i.a*100)/100,b:i.boost?1:0,sp:i.sp,ej:i.ej}};

    function results(){
      if(room.status==='done'&&room.winner!==null)s.over=true; // the last message from the host can go missing
      if(!s.over&&room.status!=='done'){v.over.replaceChildren();return}
      const k=[s.over,room.status,room.winner,room.next_room,room.coins_paid].join();if(k===overKey)return;overKey=k;leave.hidden=true;
      if(!s.over){v.over.replaceChildren(h('div.ar-board',null,h('div',null,'The host left, so the match is over.')));return}
      const top=R.ranking(s)[0],won=room.status==='done'&&room.winner===me;if(won)beep(900,.35);
      v.over.replaceChildren(...[board(s,top.seat===me?'You win! 🎉':top.name+' wins!'),
        room.coins_paid?h('div.ar-board',null,room.winner===me?'+'+room.coins_paid+' coins and 1 point':room.winner<0?'A bot won, so no coins this time.':nameIn(seats[room.winner])+' gets '+room.coins_paid+' coins'):null,
        room.status==='done'?h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('arena_rematch',{rid:room.id});if(dead)return;if(error)return void v.say(problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'):null].filter(Boolean))}

    function report(){const top=R.ranking(s)[0];
      net.sb.rpc('arena_finish',{rid:room.id,winner:top&&top.seat<n?top.seat:-1}).then(({error})=>{if(dead)return;
        if(error&&/too soon|fetch|network/i.test(error.message||''))return void setTimeout(()=>{if(!dead&&room.status==='playing')report()},2000);sync()})}

    function quitters(){if(host)for(const i of room.quit||[])R.remove(s,i)}

    const v=screen({state:s,run:host,humans:[{seat:me,side:'bottom'}],back:back('Lobby',page+'/online'),extra:leave,
      onOver(){if(host&&!reported){reported=true;report()}results()},
      tick(dt){
        sendAcc+=dt;relayAcc+=dt;saveAcc+=dt;quietAcc+=dt;const now=performance.now(),slow=others.filter(i=>!(room.quit||[]).includes(i)).some(i=>!direct(i));
        if(sendAcc>=(host?1/20:1/15)){sendAcc=0;
          const open=[...peers.values()].filter(p=>p.dc?.readyState==='open');
          if(open.length){const text=JSON.stringify(host?snap(fulls++%20===0):{...myInput(),q:Math.round(performance.timeOrigin+now)});for(const p of open){try{p.dc.send(text)}catch{}}}}
        // relayed messages go much less often, to stay inside the free limit
        if(slow&&ready&&!document.hidden&&relayAcc>=1/8&&!(s.over&&relays%8)){relayAcc=0;
          if(host){channel.send({type:'broadcast',event:'d',payload:snap(relays%16===0)});relays++}
          else{const m=myInput(),text=JSON.stringify(m);if(text!==lastSent||quietAcc>.5){lastSent=text;quietAcc=0;channel.send({type:'broadcast',event:'d',payload:{...m,q:Math.round(performance.timeOrigin+now)}})}}}
        else if(s.over&&relayAcc>=1/8){relayAcc=0;relays++}
        if(host&&saveAcc>=1){saveAcc=0;try{sessionStorage.setItem(key,JSON.stringify(s))}catch{}}
        v?.say(!host&&now-heard>3000&&!s.over?"Waiting for the host's phone…":slow?'📡 Relay connection (a bit laggy)':'⚡ Fast connection')}});
    quitters();

    // direct connections (WebRTC), set up through the realtime channel. the host calls everyone
    const peers=new Map();let ready=false;
    const signal=(to,body)=>ready&&channel.send({type:'broadcast',event:'rtc',payload:{from:me,to,...body}});
    const direct=i=>peers.get(i)?.dc?.readyState==='open';
    function peer(i){
      peers.get(i)?.pc.close();
      if(!window.RTCPeerConnection)return null;
      const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},...(window.IbiIce||[])]}),p={pc,dc:null};peers.set(i,p);
      const use=dc=>{p.dc=dc;dc.onmessage=e=>{try{const d=JSON.parse(e.data);if(!host||d.f===i)receive(d)}catch{}}};
      if(host)use(pc.createDataChannel('ar',{ordered:false,maxRetransmits:0}));else pc.ondatachannel=e=>use(e.channel);
      return p}
    const gathered=pc=>new Promise(done=>{if(pc.iceGatheringState==='complete')return done();const t=setTimeout(done,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);done()}})});
    async function offer(i){
      try{const p=peer(i);if(!p)return;await p.pc.setLocalDescription(await p.pc.createOffer());await gathered(p.pc);if(dead||peers.get(i)!==p)return;signal(i,{sdp:p.pc.localDescription.toJSON()})}catch{}}
    async function signalled(d){
      if(!d||!others.includes(d.from)||(d.to!==undefined&&d.to!==me))return;
      try{
        if(d.hello){if(host&&!direct(d.from))offer(d.from);return}
        if(d.sdp?.type==='offer'&&!host){const p=peer(0);if(!p)return;await p.pc.setRemoteDescription(d.sdp);await p.pc.setLocalDescription(await p.pc.createAnswer());await gathered(p.pc);if(dead||peers.get(0)!==p)return;signal(0,{sdp:p.pc.localDescription.toJSON()})}
        else if(d.sdp?.type==='answer'&&host){const p=peers.get(d.from);if(p&&p.pc.signalingState==='have-local-offer')await p.pc.setRemoteDescription(d.sdp)}
      }catch{}}
    let tries=0,retryTimer=0;const retry=()=>retryTimer=setTimeout(()=>{if(dead)return;if(host)for(const i of others)if(!direct(i))offer(i);if(++tries<3)retry()},6000);retry();
    link={data:receive,rtc:signalled,update(){quitters();results()},
      up(){ready=true;channel.send({type:'broadcast',event:'rtc',payload:{from:me,hello:1}});if(host)for(const i of others)if(!direct(i))offer(i)},
      close(){clearTimeout(retryTimer);for(const p of peers.values())p.pc.close();peers.clear()}};
    if(joined)link.up()}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('arena_state',{rid});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost(shown.startsWith('wait')?'The host closed the room.':"That room is gone or you're not in it.");
      if(data.game!==G.id)return void lost('That code is for a different game.');
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('arena_join',{room_code:data.code,kind:G.id});if(r.error)lost(problem(r.error));else again=true;return}
        const k='wait:'+data.players.join();if(shown!==k){shown=k;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This match already started.');
      if(shown!=='game'){if(data.status==='done'&&!shown.startsWith('wait'))return void lost('That match is over.');shown='game';match()}
      else link.update();
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function startOnline(){
    if(!rid)return lobby();
    if(rid.startsWith('join-')){const{data,error}=await net.sb.rpc('arena_join',{room_code:rid.slice(5),kind:G.id});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/'+G.id+'/online/'+data)}
    channel=net.sb.channel('arena-'+rid,{config:{broadcast:{self:false}}})
      .on('postgres_changes',{event:'*',schema:'public',table:'arena_rooms',filter:'id=eq.'+rid},()=>sync())
      .on('broadcast',{event:'d'},({payload})=>link?.data(payload))
      .on('broadcast',{event:'rtc'},({payload})=>link?.rtc(payload))
      .subscribe(status=>{if(status==='SUBSCRIBED'&&!dead){joined=true;link?.up()}});
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;stopView();clearInterval(poll);link?.close();if(channel)net.sb.removeChannel(channel)};
}
window.IbiSnake={mount:(root,mode,net)=>mountArena(GAMES.snake,root,mode,net)};
window.IbiCell={mount:(root,mode,net)=>mountArena(GAMES.cell,root,mode,net)};
window.IbiArena={mount:mountArena,clock};
})();
