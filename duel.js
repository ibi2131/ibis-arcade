// Ibi's Arcade: the shared shell for two player board games (lobby, room codes, invites, plates, rematch).
(()=>{
function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
let audio;
function beep(freq,len=.08,type='triangle'){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type=type;o.frequency.value=freq;
  g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.01)}catch{}}

const style=document.createElement('style');style.textContent=`
.du{display:grid;gap:10px;max-width:440px;margin:0 auto}
.du-head{display:flex;justify-content:space-between;gap:8px}
.du-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.du-p{display:flex;align-items:center;gap:8px;min-width:0;background:var(--card);border:2px solid transparent;border-radius:12px;padding:9px 10px;transition:transform .35s var(--spring)}
.du-p i{flex:none;width:18px;height:18px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 2px #ffffff30}
.du-p div{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:1.25}
.du-p small{display:block;color:var(--mute);font-size:11px}
.du-p.on{border-color:var(--a);transform:scale(1.04)}
.du-say{text-align:center;font-weight:700;min-height:1.5em}
.du-over{display:grid;gap:8px;text-align:center}
.du-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.du-lv button{background:var(--rail);border:2px solid transparent;border-radius:12px;padding:12px 0;font-weight:700}
.du-lv button.on{border-color:var(--a)}
`;document.head.append(style);

// G = {id,name,invite,sides,colors,note(mode,level),solo(api),online(api),stateFn}
function mount(root,mode,net,G){
  const online=mode==='online',page='game/'+G.id;
  let dead=false,poll=null,channel=null,room=null,shown='',syncing=false,again=false,view=null,level='medium';
  const timers=new Set();
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!dead)fn()},ms);timers.add(t);return t};
  const stopTimers=()=>{timers.forEach(clearTimeout);timers.clear()};
  const back=(label,href)=>h('a.ghost',{href},'← '+label);

  // header, two name plates, a status line, the game's own area and the buttons under it
  function frame(backLink,extra){
    const plates=[0,1].map(s=>{const name=h('b'),info=h('small'),el=h('div.du-p',null,h('i'),h('div',null,name,info));el.style.setProperty('--c',G.colors[s]);return{el,name,info}});
    const say=h('div.du-say',{role:'status'}),area=h('div'),over=h('div.du-over');
    root.replaceChildren(h('div.du',null,h('div.du-head',null,backLink,extra),h('div.du-row',null,plates.map(p=>p.el)),say,area,over));
    return{area,over,say:t=>say.textContent=t,
      plates:(names,infos,active,uids)=>plates.forEach((p,s)=>{p.name.textContent=names[s];p.info.textContent=infos[s];p.el.classList.toggle('on',active===s);
        if(uids?.[s])p.el.dataset.uid=uids[s];else delete p.el.dataset.uid})}}

  // ----- bots and same screen -----
  function setup(){
    stopTimers();
    if(mode==='local')return play();
    const box=h('div.box');
    const draw=()=>box.replaceChildren(h('b',null,'How good should the bot be?'),
      h('div.du-lv',null,['easy','medium','hard'].map(k=>h('button'+(k===level?'.on':''),{type:'button',onclick:()=>{level=k;draw()}},k[0].toUpperCase()+k.slice(1)))),
      h('button.btn',{type:'button',onclick:play},'Play'));
    draw();root.replaceChildren(back(G.name,'#'+page),h('h2',{style:'margin:14px 0'},G.name+' vs bot'),box)}
  function play(){
    stopTimers();
    const f=frame(back(G.name,'#'+page),h('button.ghost',{type:'button',onclick:setup},mode==='bots'?'Change level':'New game'));
    G.solo({...f,mode,level,later,again:play,dead:()=>dead})}

  // ----- online -----
  const go=rid=>{location.hash=page+'/online/'+rid};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?'Online '+G.name+" isn't set up in the database yet.":"Couldn't connect. Try again.";
  const lost=text=>{view=null;shown='lost';root.replaceChildren(back('Lobby','#'+page+'/online'),h('div.box',null,text))};

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back(G.name,'#'+page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'It starts as soon as your friend joins.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'grid_create',{kind:G.id})},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'grid_join',{room_code:code.value,kind:G.id})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'The winner gets 35 coins and a point.'));
    const{data,error}=await net.sb.from('grid_rooms').select('id,code,status,host,players,invited').eq('game',G.id).neq('status','done').order('created_at',{ascending:false}).limit(10);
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

  function startView(){
    let armed=false;
    const leave=h('button.ghost.bad',{type:'button',onclick:async()=>{if(!armed){armed=true;leave.textContent='Sure?';return}
      await net.sb.rpc('grid_leave',{rid:room.id});location.hash=page+'/online'}},'Leave game');
    const f=frame(back('Lobby','#'+page+'/online'),leave);
    const api={...f,later,me:net.me,sb:net.sb,dead:()=>dead,sync,
      seat:()=>room.seats.indexOf(net.me),
      names:()=>room.seats.map(u=>u===net.me?'You':net.people()[u]?.display_name||'Friend'),
      // ran after every update: the result and the rematch button
      finish(){
        if(room.status!=='done'){f.over.replaceChildren();return}
        leave.hidden=true;const me=api.seat(),names=api.names();
        if(f.over.childElementCount){f.over.querySelector('.btn').textContent=room.next_room?'Join rematch':'Rematch';return}
        const note=h('div.mute',null,room.coins_paid?(room.winner===me?'+'+room.coins_paid+' coins and 1 point':names[room.winner]+' gets '+room.coins_paid+' coins'):'');
        if(room.winner===me)beep(900,.3);
        f.over.replaceChildren(note,h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('grid_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'))},
      result(){const me=api.seat();return room.winner===null?'Game closed.':room.winner<0?"It's a draw!":room.winner===me?'You win! 🎉':api.names()[room.winner]+' wins!'}};
    view=G.online(api)}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc(G.stateFn||'grid_state',{rid:net.room});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost("That room is gone or you're not in it.");
      if(data.game!==G.id)return void lost('That code is for a different game.');
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('grid_join',{room_code:data.code,kind:G.id});if(r.error)lost(problem(r.error));else again=true;return}
        if(shown!=='wait'){shown='wait';waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      if(shown!=='game'){shown='game';startView()}
      view.update(data);
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function startOnline(){
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('grid_join',{room_code:net.room.slice(5),kind:G.id});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#'+page+'/online/'+data)}
    channel=net.sb.channel('grid-'+net.room).on('postgres_changes',{event:'*',schema:'public',table:'grid_rooms',filter:'id=eq.'+net.room},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;stopTimers();clearInterval(poll);if(channel)net.sb.removeChannel(channel)};
}
window.IbiDuel={mount,h,beep};
})();
