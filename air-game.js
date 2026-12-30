// Ibi's Arcade: air hockey. Bots, same screen (2 or 4 fingers) and online 1v1 / 2v2.
// The table is W by H. Side 0 defends the bottom goal, side 1 the top.
(()=>{
const W=600,H=1000,PR=26,MR=44,GOAL=240,MAXV=2200,STEP=1/240,WIN=7,HOLD=7; // HOLD: seconds you may keep the puck on your side
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
// where a mallet on this side is allowed to be
const keep=(side,x,y)=>[clamp(x,MR,W-MR),side?clamp(y,MR,H/2-MR):clamp(y,H/2+MR,H-MR)];
const mouth=x=>Math.abs(x-W/2)<GOAL/2;

// one tick of the puck and mallets. returns {goal:side that scored, hit:mallet index, speed, wall:speed}
function step(p,mallets,dt){
  const out={goal:null,hit:null,speed:0,wall:0};
  for(const m of mallets){const dx=m.tx-m.x,dy=m.ty-m.y,d=Math.hypot(dx,dy),max=(m.max||4200)*dt,k=d>max?max/d:1;
    const nx=m.x+dx*k,ny=m.y+dy*k;m.vx+=((nx-m.x)/dt-m.vx)*.35;m.vy+=((ny-m.y)/dt-m.vy)*.35;m.x=nx;m.y=ny}
  if(!p)return out;
  const slow=Math.exp(-.28*dt);p.vx*=slow;p.vy*=slow;p.x+=p.vx*dt;p.y+=p.vy*dt;
  const walls=()=>{
    if(p.x<PR){p.x=PR;if(p.vx<0){out.wall=Math.max(out.wall,-p.vx);p.vx*=-.9}}
    if(p.x>W-PR){p.x=W-PR;if(p.vx>0){out.wall=Math.max(out.wall,p.vx);p.vx*=-.9}}
    if(mouth(p.x))for(const px of [W/2-GOAL/2,W/2+GOAL/2])for(const py of [0,H]){ // the goal posts
      const dx=p.x-px,dy=p.y-py,d=Math.hypot(dx,dy);if(d>=PR||!d)continue;const nx=dx/d,ny=dy/d,v=p.vx*nx+p.vy*ny;
      p.x=px+nx*PR;p.y=py+ny*PR;if(v<0){p.vx-=1.9*v*nx;p.vy-=1.9*v*ny}}
    else{
      if(p.y<PR){p.y=PR;if(p.vy<0){out.wall=Math.max(out.wall,-p.vy);p.vy*=-.9}}
      if(p.y>H-PR){p.y=H-PR;if(p.vy>0){out.wall=Math.max(out.wall,p.vy);p.vy*=-.9}}}};
  walls();
  for(let i=0;i<mallets.length;i++){const m=mallets[i];let dx=p.x-m.x,dy=p.y-m.y,d=Math.hypot(dx,dy);
    if(d>=PR+MR)continue;if(!d){dx=0;dy=m.side?1:-1;d=1}
    const nx=dx/d,ny=dy/d,rel=(p.vx-m.vx)*nx+(p.vy-m.vy)*ny;p.x=m.x+nx*(PR+MR);p.y=m.y+ny*(PR+MR);
    if(rel<0){p.vx-=1.88*rel*nx;p.vy-=1.88*rel*ny;out.hit=i;out.speed=Math.max(out.speed,-rel)}}
  const v=Math.hypot(p.vx,p.vy);if(v>MAXV){p.vx*=MAXV/v;p.vy*=MAXV/v}
  walls();
  // pinned against a side wall: squeeze the puck out along the wall
  for(const m of mallets){const dx=p.x-m.x,dy=p.y-m.y;if(Math.hypot(dx,dy)<PR+MR-1&&(p.x<=PR||p.x>=W-PR))p.y=m.y+(dy<0?-1:1)*Math.sqrt(Math.max(0,(PR+MR)**2-dx*dx))}
  if(p.y<-PR)out.goal=0;else if(p.y>H+PR)out.goal=1;
  return out}

const LEVELS={easy:{speed:520,wait:.26,miss:70,power:.55},medium:{speed:950,wait:.13,miss:32,power:.8},hard:{speed:1700,wait:.04,miss:8,power:1}};
// where the puck will cross height y, following bounces off the side walls
function crossing(p,y){const t=(y-p.y)/p.vy;let x=p.x+p.vx*t-PR;const w=W-2*PR;x=((x%(2*w))+2*w)%(2*w);return (x>w?2*w-x:x)+PR}
// decides where a bot wants its mallet. role: 'solo', 'def' or 'att'
function think(m,p,level,role,rand=Math.random){
  const L=LEVELS[level],f=y=>m.side?H-y:y; // look at the table with this bot's goal at the bottom
  m.max=L.speed;const home=role==='att'?H*.72:H-120;
  if(!p){[m.tx,m.ty]=keep(m.side,W/2,f(home));return}
  const q={x:p.x,y:f(p.y),vx:p.vx,vy:m.side?-p.vy:p.vy},my=f(m.y),noise=()=>(rand()-.5)*L.miss;
  let x,y;
  const mine=q.y>H/2-10&&(role==='solo'||(role==='att'?q.y<H*.8:q.y>H*.72));
  if(mine&&q.vy<700*(L.power+.2)){
    const gx=W/2+noise()*3,dx=gx-q.x,dy=-q.y,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;
    if(my<q.y+8&&q.y<H-105){ // the mallet is past the puck: go round the side so it isn't knocked into our own goal
      x=q.x+(q.x>W/2?-1:1)*(PR+MR+30);y=q.y+PR+MR+20}
    else if(q.y>=H-105){ // tight against our own end: knock it out from the side, never down into the goal
      const d=q.x>W/2?-1:1,from=q.x-d*110;
      if(Math.abs(m.x-clamp(from,MR,W-MR))<30&&my>H-MR-25){x=q.x+d*130;y=H-MR}else if(my>H-MR-25||Math.abs(m.x-q.x)>PR+MR+8){x=from;y=H-MR}else{x=from;y=q.y-130}}
    else{const behindX=clamp(q.x-ux*(PR+MR+10),MR,W-MR),behindY=clamp(q.y-uy*(PR+MR+10),H/2+MR,H-MR);
      if(Math.hypot(m.x-behindX,my-behindY)<70){x=q.x+ux*150*L.power+noise();y=q.y+uy*150*L.power}
      else{x=behindX+noise();y=behindY}}
  }else{
    y=home;
    if(q.vy>80&&level!=='easy')x=crossing(q,Math.max(home,q.y))+noise();else x=W/2+(q.x-W/2)*.6+noise();
    x=clamp(x,W/2-GOAL/2,W/2+GOAL/2)}
  [m.tx,m.ty]=keep(m.side,x,f(y))}

const rules={W,H,PR,MR,GOAL,MAXV,STEP,WIN,HOLD,LEVELS,keep,step,think};
if(typeof module!=='undefined'&&module.exports){module.exports=rules;return}

const h=window.IbiDuel.h,S=window.IbiStyle;
const style=document.createElement('style');style.textContent=`
.ah{display:grid;gap:8px;justify-items:center}
.ah-head{display:flex;justify-content:space-between;width:100%;align-items:center;gap:8px}
.ah-score{display:flex;gap:10px;width:100%}
.ah-score div{flex:1;background:var(--card);border-radius:14px;padding:5px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;border-left:5px solid var(--c);min-width:0}
.ah-score span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:700}.ah-score b{font:800 1.6rem var(--disp)}
.ah canvas{touch-action:none;user-select:none;-webkit-user-select:none;display:block;border-radius:26px}
.ah-table{position:relative}
.ah-over{position:absolute;left:0;right:0;bottom:16%;display:grid;justify-items:center;gap:8px;text-align:center;pointer-events:none}.ah-over>*{pointer-events:auto}.ah-over .mute{background:#000b;border-radius:99px;padding:3px 12px;color:#fff}.ah-over .mute:empty{display:none}.ah-over .btn{width:auto;min-width:180px}
.ah-say{min-height:1.3em;font-weight:700;text-align:center;font-size:13px}
.ah-lv{display:flex;gap:8px;margin:10px 0}.ah-lv button{flex:1;padding:10px;border-radius:12px;background:var(--rail);font-weight:700}.ah-lv button.on{background:var(--a);color:#fff}
body:has(.ah canvas) .em-btn{top:calc(9px + env(safe-area-inset-top,0px));bottom:auto;right:auto;left:calc(50% - 20px);width:40px;height:40px;font-size:20px}
`;document.head.append(style);

let ac;
function audio(){try{ac||=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}return ac}
addEventListener('pointerdown',audio,{passive:true});
function tone(from,to,len,vol,type='triangle'){if(!audio())return;try{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.02)}catch{}}
const clack=v=>tone(900,320,.07,clamp(v/2500,.08,.5),'square'),tick=v=>tone(420,200,.05,clamp(v/3500,.04,.25)),horn=()=>{tone(220,210,.6,.4,'sawtooth');tone(330,315,.6,.3,'sawtooth')};
const COL=['#3ec6ff','#ff5d6c'];

function mount(root,mode,net){
  const page='#game/air-hockey',online=mode==='online',rid=net.room||'';
  let dead=false,raf=0,level='medium',size=2;
  const timers=new Set(),later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!dead)fn()},ms);timers.add(t)};
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  let G=null; // the game on screen
  const stopGame=()=>{cancelAnimationFrame(raf);timers.forEach(clearTimeout);timers.clear();if(G)removeEventListener('resize',G.fit);G=null};

  // ----- the table on screen -----
  function table(o){ // o: {back,extra,names,flip,mallets,control(mallet)->bool}
    stopGame();
    const canvas=h('canvas',{ariaLabel:'Air hockey table'}),say=h('div.ah-say',{role:'status'}),over=h('div.ah-over'),scores=[0,1].map(s=>{const name=h('span'),num=h('b',null,'0'),el=h('div',null,name,num);el.style.setProperty('--c',COL[s]);return{el,name,num}});
    const order=o.flip?[1,0]:[0,1];order.forEach(s=>{scores[s].name.textContent=o.names[s];if(o.uids)scores[s].el.dataset.uid=o.uids[s]});
    root.replaceChildren(h('div.ah',null,h('div.ah-head',null,o.back,o.extra),h('div.ah-score',null,order.map(s=>scores[s].el)),say,h('div.ah-table',null,canvas,over)));
    const g=canvas.getContext('2d'),fingers=new Map();
    let scale=1;
    const fit=()=>{const maxW=Math.min(root.clientWidth||360,520),maxH=Math.max(340,innerHeight-230);scale=Math.min(maxW/W,maxH/H);
      const d=Math.min(2,devicePixelRatio||1);canvas.style.width=W*scale+'px';canvas.style.height=H*scale+'px';canvas.width=W*scale*d;canvas.height=H*scale*d;g.setTransform(scale*d,0,0,scale*d,0,0)};
    const at=e=>{const r=canvas.getBoundingClientRect();let x=(e.clientX-r.left)/scale,y=(e.clientY-r.top)/scale;if(o.flip){x=W-x;y=H-y}return[x,y]};
    // the mallet sits a little ahead of the finger so you can see it
    const aim=(m,e)=>{const[x,y]=at(e);[m.tx,m.ty]=keep(m.side,x,y+(e.pointerType==='touch'?(m.side?55:-55):0))};
    canvas.onpointerdown=e=>{const[x,y]=at(e);const taken=new Set(fingers.values());
      const near=o.mallets.filter(m=>o.control(m)&&!taken.has(m)&&(o.mallets.filter(o.control).length===1||(m.side===(y<H/2?1:0)))).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
      if(!near)return;e.preventDefault();fingers.set(e.pointerId,near);canvas.setPointerCapture?.(e.pointerId);aim(near,e)};
    canvas.onpointermove=e=>{const m=fingers.get(e.pointerId);if(m)aim(m,e)};
    canvas.onpointerup=canvas.onpointercancel=e=>fingers.delete(e.pointerId);
    G={say:t=>{if(say.textContent!==t)say.textContent=t},over,fit,scores:sc=>[0,1].forEach(s=>scores[s].num.textContent=sc[s])};
    addEventListener('resize',fit);fit();
    G.draw=(puck,flash)=>{
      g.save();if(o.flip){g.translate(W,H);g.rotate(Math.PI)}
      g.fillStyle='#0f2942';g.fillRect(0,0,W,H);
      g.lineWidth=4;g.strokeStyle='#ffffff30';g.beginPath();g.moveTo(0,H/2);g.lineTo(W,H/2);g.stroke();g.beginPath();g.arc(W/2,H/2,90,0,7);g.stroke();
      for(const s of [0,1]){const y=s?0:H;g.strokeStyle=COL[s]+'66';g.beginPath();g.arc(W/2,y,150,0,7);g.stroke();
        g.fillStyle='#05101c';g.fillRect(W/2-GOAL/2,s?0:H-18,GOAL,18);g.fillStyle=COL[s];g.fillRect(W/2-GOAL/2,s?0:H-7,GOAL,7)}
      const disc=(x,y,r,fill)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill()};
      for(const m of o.mallets){disc(m.x+4,m.y+7,MR,'#0006');disc(m.x,m.y,MR,COL[m.side]);disc(m.x,m.y,MR*.68,'#00000035');disc(m.x,m.y,MR*.4,COL[m.side]);disc(m.x-5,m.y-6,MR*.16,'#ffffff90');
        if(m.label){g.save();g.translate(m.x,m.y);if(o.flip)g.rotate(Math.PI);g.fillStyle='#fff';g.font='700 24px system-ui';g.textAlign='center';g.fillText(m.label,0,m.side===(o.flip?1:0)?MR+28:-MR-12);g.restore()}}
      if(puck){disc(puck.x+3,puck.y+6,PR,'#0007');disc(puck.x,puck.y,PR,'#f4f6fb');disc(puck.x,puck.y,PR*.62,'#1d1b26')}
      if(flash){g.save();g.translate(W/2,H/2);if(o.flip)g.rotate(Math.PI);g.textAlign='center';g.font='800 92px system-ui';g.lineWidth=10;g.strokeStyle='#000a';g.strokeText(flash.text,0,30);g.fillStyle=flash.color;g.fillText(flash.text,0,30);g.restore()}
      g.restore()};
    return G}

  const rest=(side,i,n)=>({side,x:n===4?W*(i?.7:.3):W/2,y:side?H*.14:H*.86,vx:0,vy:0});
  const mallet=(side,i,n)=>{const m=rest(side,i,n);m.tx=m.x;m.ty=m.y;return m};
  const serve=side=>({x:W/2,y:side?H*.3:H*.7,vx:0,vy:0});

  // ----- bots and same screen -----
  function setup(){
    stopGame();
    const box=h('div.box'),pick=(list,cur,set)=>h('div.ah-lv',null,list.map(([v,t])=>h('button'+(v===cur?'.on':''),{type:'button',onclick:()=>{set(v);draw()}},t)));
    const draw=()=>box.replaceChildren(...[h('b',null,'How many players?'),pick([[2,'1 vs 1'],[4,'2 vs 2']],size,v=>size=v),
      mode==='bots'?h('b',null,'Bot level'):null,mode==='bots'?pick([['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v):null,
      h('div.mute',null,mode==='bots'?(size===4?'You and a bot against two bots. ':'')+'First to '+WIN+'.':(size===4?'Two players at each end of the phone. ':'One player at each end of the phone. ')+'First to '+WIN+'.'),
      h('button.btn',{type:'button',onclick:solo},'Play')].filter(Boolean));
    draw();root.replaceChildren(back('Air Hockey',page),h('h2',{style:'margin:14px 0'},mode==='bots'?'Air Hockey vs bots':'Air Hockey on one phone'),box)}

  function solo(){
    const bots=mode==='bots',mallets=[];
    for(let i=0;i<size;i++){const side=i%2,m=mallet(side,i>>1,size);m.bot=bots&&i>0;m.role=size===4?(i>>1?'att':'def'):'solo';mallets.push(m)}
    const names=bots?[size===4?'Your team':'You',size===4?'Bots':'Bot']:['Blue','Red'];
    const t=table({back:back('Air Hockey',page),extra:h('button.ghost',{type:'button',onclick:setup},'New game'),names,flip:false,mallets,control:m=>!m.bot});
    let score=[0,0],puck=serve(Math.random()*2|0),pause=performance.now()+800,over=false,flash=null,last=performance.now(),acc=0,brain=0,half=puck.y>H/2,held=0;
    const frame=now=>{raf=requestAnimationFrame(frame);acc+=Math.min(.05,(now-last)/1000);last=now;
      while(acc>=STEP){acc-=STEP;brain-=STEP;const live=!over&&now>pause;
        if(brain<=0){brain=LEVELS[level].wait;for(const m of mallets)if(m.bot)think(m,live?puck:null,level,m.role)}
        const out=step(live?puck:null,mallets,STEP);
        if(out.hit!==null&&out.speed>60)clack(out.speed);else if(out.wall>150)tick(out.wall);
        if(live&&out.goal===null){if((puck.y>H/2)!==half){half=!half;held=0}else if((held+=STEP)>HOLD){ // too long on one side: the other side gets it
            puck=serve(half?1:0);half=!half;held=0;pause=now+500;tone(500,250,.25,.25)}}
        if(out.goal!==null){held=0;score[out.goal]++;t.scores(score);horn();pause=now+1400;puck=serve(1-out.goal);
          half=puck.y>H/2;flash={text:'GOAL!',color:COL[out.goal],until:now+1100};
          if(score[out.goal]>=WIN){over=true;puck=null;const who=bots?(out.goal===0?(size===4?'Your team wins! 🎉':'You win! 🎉'):(size===4?'The bots win!':'The bot wins!')):names[out.goal]+' wins! 🎉';
            flash={text:out.goal===0?'BLUE WINS':'RED WINS',color:COL[out.goal],until:Infinity};if(bots)flash.text=out.goal?'YOU LOSE':'YOU WIN';t.say(who);
            t.over.replaceChildren(h('button.btn',{type:'button',onclick:solo},'Play again'))}}}
      t.draw(now>pause-600?puck:null,flash&&now<flash.until?flash:null)};
    raf=requestAnimationFrame(frame)}

  // ----- online -----
  const go=id=>{location.hash='game/air-hockey/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online air hockey isn't set up in the database yet.":"Couldn't connect. Try again.";
  let room=null,shown='',poll=null,channel=null,syncing=false,again=false,link=null;
  const lost=text=>{stopGame();shown='lost';root.replaceChildren(back('Lobby',page+'/online'),h('div.box',null,text))};

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('Air Hockey',page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'1 vs 1, or 4 players for 2 vs 2.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'air_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'air_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'First to '+WIN+'. Winners get 35 coins and a point.'));
    const{data,error}=await net.sb.from('air_rooms').select('id,code,status,host,players,invited').neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  const sentTo=new Set();
  function waiting(){
    stopGame();const note=h('div.mute',{role:'status'}),host=room.host===net.me,k=room.players.length;
    const invite=f=>h('button.ghost',{type:'button',disabled:sentTo.has(f.id),onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🏒 Play Air Hockey with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name;if(!error)sentTo.add(f.id)}},(sentTo.has(f.id)?'Sent to ':'Invite ')+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby',page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/4)'),room.players.map((u,i)=>h('div',null,(u===net.me?'You':net.people()[u]?.display_name||'Friend')+(u===room.host?' · host':'')+(k>2?' · team '+(i%2?'red':'blue'):''))),
        host?h('button.btn',{type:'button',disabled:k!==2&&k!==4,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('air_start',{rid:room.id});if(error&&!dead)note.textContent=problem(error);sync()}},k===4?'Start 2 vs 2':'Start game'):null,
        h('div.mute',null,k===3?'3 is an odd number. Wait for a 4th player.':host?(k<2?'Waiting for someone to join…':'You can start now, or wait for 2 more to play 2 vs 2.'):'Waiting for the host to start.')),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('air_leave',{rid:room.id});location.hash='game/air-hockey/online'}},host?'Close room':'Leave room'),
      !host||room.invited||k>=4?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  // ----- the live match -----
  // Phones talk straight to each other when the network allows it, and through Supabase when it doesn't.
  // Whoever last hit the puck (or has it in their half) runs it and tells the others.
  function match(){
    const seats=room.seats,n=seats.length,me=seats.indexOf(net.me),side=me%2,others=seats.map((_,i)=>i).filter(i=>i!==me);
    const nameOf=i=>net.people()[seats[i]]?.display_name||'Friend';
    const mallets=seats.map((_,i)=>{const m=mallet(i%2,i>>1,n);if(n===4&&i!==me)m.label=nameOf(i);return m});
    const names=[0,1].map(s=>s===side?(n===4?'Your team':'You'):n===4?nameOf(s)+' & '+nameOf(s+2):nameOf(s));
    let armed=false;
    const leave=h('button.ghost.bad',{type:'button',onclick:async()=>{if(!armed){armed=true;leave.textContent='Sure? You lose';return}
      await net.sb.rpc('air_leave',{rid:room.id});location.hash='game/air-hockey/online'}},'Leave game');
    const t=table({back:back('Lobby',page+'/online'),extra:leave,names,uids:[seats[0],seats[1]],flip:side===1,mallets,control:m=>m===mallets[me]});

    let score=room.score.slice(),goals=room.n,puck=null,owner=0,claim=0,pause=0,flash=null,last=performance.now(),acc=0,sendAcc=0,reporting=false,finished=false,held=0;
    const heard=seats.map((_,i)=>i===me?Infinity:0),since=performance.now();
    function fresh(toSide){ // a new puck for the side that was scored on
      puck=serve(toSide);owner=toSide;held=0;claim=goals*100000;pause=performance.now()+1300}
    fresh(score[0]>score[1]?1:score[1]>score[0]?0:goals%2);t.scores(score);

    // messages from the other phones
    const receive=d=>{
      if(!d||!Number.isInteger(d.f)||d.f===me||!mallets[d.f])return;heard[d.f]=performance.now();
      if(d.g>goals){sync();return}if(d.g<goals)return;
      if(Array.isArray(d.m)){const m=mallets[d.f];[m.tx,m.ty]=keep(m.side,+d.m[0]||0,+d.m[1]||0);m.max=9000}
      const newer=d.s>claim||(d.s===claim&&d.o===d.f&&d.o<owner),same=d.s===claim&&d.o===owner&&d.f===owner;
      if(newer){if(d.o!==owner)held=0;claim=d.s;owner=d.o}
      if((newer||same)&&Array.isArray(d.p)&&puck){[puck.x,puck.y,puck.vx,puck.vy]=d.p.map(Number)}};
    const message=()=>{const m=mallets[me],d={f:me,g:goals,s:claim,o:owner,m:[Math.round(m.x),Math.round(m.y)]};
      if(puck&&(owner===me||d.s>confirmed))d.p=[puck.x,puck.y,puck.vx,puck.vy].map(Math.round);return d};
    let confirmed=0; // highest claim another phone has taken over

    // direct connections (WebRTC), set up through the realtime channel
    const peers=new Map();let ready=false;
    const signal=(to,body)=>ready&&channel.send({type:'broadcast',event:'rtc',payload:{from:me,to,...body}});
    const direct=i=>peers.get(i)?.dc?.readyState==='open';
    function peer(i){
      peers.get(i)?.pc.close();
      if(!window.RTCPeerConnection)return null;
      const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},...(window.IbiIce||[])]}),p={pc,dc:null};peers.set(i,p);
      const use=dc=>{p.dc=dc;dc.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.f===i){receive(d);if(d.s>confirmed)confirmed=d.s}}catch{}}};
      if(me<i)use(pc.createDataChannel('ah',{ordered:false,maxRetransmits:0}));else pc.ondatachannel=e=>use(e.channel);
      return p}
    // wait until the phone knows its addresses, so one message carries everything
    const gathered=pc=>new Promise(done=>{if(pc.iceGatheringState==='complete')return done();const t=setTimeout(done,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);done()}})});
    async function offer(i){
      try{const p=peer(i);if(!p)return;await p.pc.setLocalDescription(await p.pc.createOffer());await gathered(p.pc);if(dead||peers.get(i)!==p)return;signal(i,{sdp:p.pc.localDescription.toJSON()})}catch{}}
    async function signalled(d){
      if(!d||!mallets[d.from]||d.from===me||(d.to!==undefined&&d.to!==me))return;
      try{
        if(d.hello){if(me<d.from&&!direct(d.from))offer(d.from);return}
        if(d.sdp?.type==='offer'){const p=peer(d.from);if(!p)return;await p.pc.setRemoteDescription(d.sdp);await p.pc.setLocalDescription(await p.pc.createAnswer());await gathered(p.pc);if(dead||peers.get(d.from)!==p)return;signal(d.from,{sdp:p.pc.localDescription.toJSON()})}
        else if(d.sdp?.type==='answer'){const p=peers.get(d.from);if(p&&p.pc.signalingState==='have-local-offer')await p.pc.setRemoteDescription(d.sdp)}
      }catch{}}
    link={data:d=>{receive(d);if(d.s>confirmed)confirmed=d.s},rtc:signalled,up(){ready=true;channel.send({type:'broadcast',event:'rtc',payload:{from:me,hello:1}});for(const i of others)if(me<i&&!direct(i))offer(i)},
      close(){for(const p of peers.values())p.pc.close();peers.clear()},
      // the server's score moved
      update(){
        if(room.n>goals){const scorer=room.score[0]>score[0]?0:1;goals=room.n;score=room.score.slice();t.scores(score);horn();reporting=false;
          flash={text:'GOAL!',color:COL[scorer],until:performance.now()+1100};fresh(1-scorer)}
        if(room.status==='done'&&!finished){finished=true;puck=null;leave.hidden=true;const won=room.winner===side;
          flash=room.winner===null?null:{text:won?'YOU WIN':'YOU LOSE',color:COL[room.winner],until:Infinity};
          t.say(room.winner===null?'Game closed, nobody gets points.':won?'You win! 🎉':(n===4?'The other team wins!':nameOf(room.winner)+' wins!'))}
        if(finished){const label=room.next_room?'Join rematch':'Rematch';
          if(t.over.childElementCount&&t.over.dataset.done)t.over.querySelector('.btn').textContent=label;
          else{const note=h('div.mute',null,room.coins_paid?(room.winner===side?'+'+room.coins_paid+' coins and 1 point':''):'');t.over.dataset.done='1';
            t.over.replaceChildren(note,h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('air_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},label))}}}};
    // keep trying for a direct line for a little while
    let tries=0;const retry=()=>later(()=>{for(const i of others)if(me<i&&!direct(i))offer(i);if(++tries<3)retry()},6000);retry();

    function report(){reporting=true;const expect=goals;net.sb.rpc('air_goal',{rid:room.id,expect}).then(({error})=>{if(dead)return;
      if(error&&/too soon|fetch|network/i.test(error.message||''))return later(()=>{if(goals===expect)report()},1200);
      for(const p of peers.values())if(p.dc?.readyState==='open')p.dc.send(JSON.stringify({f:me,g:expect+1,s:0,o:0}));
      if(ready)channel.send({type:'broadcast',event:'d',payload:{f:me,g:expect+1,s:0,o:0}});sync()})}

    const frame=now=>{raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;acc+=dt;sendAcc+=dt;
      const missing=others.filter(i=>now-heard[i]>3000),waitingFor=!finished&&missing.length?missing[0]:null;
      const live=!finished&&waitingFor===null&&now>pause&&puck&&!reporting;
      while(acc>=STEP){acc-=STEP;const before=puck?.y;
        const out=step(live?puck:null,mallets,STEP);
        if(out.hit!==null&&out.speed>60){clack(out.speed);
          // hitting the puck in your own half makes it yours
          if(out.hit===me&&owner!==me&&(puck.y>H/2?0:1)===side){owner=me;claim++}}
        else if(out.wall>150)tick(out.wall);
        if(!live)continue;
        if(owner===me){
          if(out.goal!==null){if(out.goal!==side&&!reporting){report();break}puck=serve(1-out.goal);puck.vy=0}
          // over the middle: the other side's first player runs it now
          else if((puck.y-H/2)*(before-H/2)<0){const to=puck.y>H/2?0:1;held=0;if(to!==side){owner=to;claim++}}
          else if((held+=STEP)>HOLD&&(puck.y>H/2?0:1)===side){held=0;puck=serve(1-side);owner=1-side;claim++;pause=now+500;tone(500,250,.25,.25)}}
        else if(out.goal!==null){puck.x=clamp(puck.x,PR,W-PR);puck.y=clamp(puck.y,-PR*2,H+PR*2);puck.vx=puck.vy=0}}
      // direct messages 30 times a second, relayed ones much less to stay inside the free limit
      const slow=others.some(i=>!direct(i));
      if(sendAcc>=1/30){sendAcc=0;const text=JSON.stringify(message());for(const p of peers.values())if(p.dc?.readyState==='open'){try{p.dc.send(text)}catch{}}
        link.tick=(link.tick||0)+1;if(!finished&&slow&&ready&&!document.hidden&&link.tick%(n===4?5:3)===0)channel.send({type:'broadcast',event:'d',payload:message()})}
      if(!finished){
        if(waitingFor!==null){const gone=now-Math.max(heard[waitingFor],since);t.say('Waiting for '+nameOf(waitingFor)+'…');
          if(gone>15000&&!t.over.childElementCount)t.over.replaceChildren(h('button.ghost',{type:'button',onclick:()=>net.sb.rpc('air_leave',{rid:room.id,gone:true}).then(()=>sync())},'They left. Close the game (no winner)'))}
        else{if(t.over.childElementCount)t.over.replaceChildren();t.say(slow?'📡 Relay connection (a bit laggy)':'⚡ Fast connection')}}
      t.draw(finished||reporting||now<pause-600?null:puck,flash&&now<flash.until?flash:null)};
    raf=requestAnimationFrame(frame);link.update()}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('air_state',{rid});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('air_join',{room_code:data.code});if(r.error)lost(problem(r.error));else again=true;return}
        const key='wait:'+data.players.join();if(shown!==key){shown=key;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      if(shown!=='game'){if(data.status==='done'&&!shown.startsWith('wait'))return void lost(data.winner===null?'That game was closed.':data.winner===data.seats.indexOf(net.me)%2?'That game is over. You won.':'That game is over. You lost.');
        shown='game';match();if(ready_)link.up()}
      else link.update();
    }finally{syncing=false;if(again){again=false;sync()}}}

  let ready_=false; // the realtime channel is connected
  async function startOnline(){
    if(!rid)return lobby();
    if(rid.startsWith('join-')){const{data,error}=await net.sb.rpc('air_join',{room_code:rid.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/air-hockey/online/'+data)}
    channel=net.sb.channel('air-'+rid,{config:{broadcast:{self:false}}})
      .on('postgres_changes',{event:'*',schema:'public',table:'air_rooms',filter:'id=eq.'+rid},()=>sync())
      .on('broadcast',{event:'d'},({payload})=>link?.data(payload))
      .on('broadcast',{event:'rtc'},({payload})=>link?.rtc(payload))
      .subscribe(status=>{if(status==='SUBSCRIBED'&&!dead){ready_=true;link?.up()}});
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;stopGame();clearInterval(poll);link?.close();if(channel)net.sb.removeChannel(channel)};
}
window.IbiAir={mount,rules};
})();
