// Ibi's Arcade: the menus and online rooms shared by Word Duel and Mini Golf (2 to 4 players)
(()=>{
const h=window.IbiDuel.h,beep=window.IbiDuel.beep;
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f'],TEAM=['Blue','Red'],BOTS=['Nibbles','Zoomer','Chomp'];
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
.pg-pick button.on{border-color:var(--a)}`;document.head.append(style);

const pick=(list,cur,set)=>{const row=h('div.pg-pick');const draw=()=>row.replaceChildren(...list.map(([v,t])=>h('button'+(v===cur?'.on':''),{type:'button',onclick:()=>{cur=v;set(v);draw()}},t)));draw();return row};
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

// G = {id,name,invite,how,sizes,size,sizeLabel,shown?(score),solo(ctx),online(ctx) -> {update(),stop?()}}
function mount(G,root,mode,net){
  const page='#game/'+G.id,online=mode==='online',rid=online?net.room||'':'';
  let dead=false,size=G.size,teams=false,count=mode==='local'?2:1,level='medium';
  const timers=new Set(),cleanups=[];
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!dead)fn()},ms);timers.add(t);return t};
  const stop=()=>{timers.forEach(clearTimeout);timers.clear();cleanups.splice(0).forEach(f=>f())};
  const back=(label,href)=>h('a.ghost',{href},'← '+label);

  function frame(backLink,extra,names,team){
    const plates=names.map((n,i)=>{const score=h('span',null,'0'),el=h('div.pg-p',null,h('b',null,(team?(i%2?'🔴 ':'🔵 '):'')+n),score);el.style.setProperty('--c',COL[i]);return{el,score}});
    const say=h('div.pg-say',{role:'status'}),area=h('div'),over=h('div.pg-over');
    root.replaceChildren(h('div.pg',null,h('div.pg-head',null,backLink,extra),h('div.pg-plates',null,plates.map(p=>p.el)),say,over,area));
    return{area,over,say:t=>say.textContent=t,scores:(list,turn,out=[])=>plates.forEach((p,i)=>{const v=list[i]??0;p.score.textContent=G.shown?G.shown(v):v;p.el.classList.toggle('on',i===turn);p.el.style.opacity=out.includes(i)?.35:1})}}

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
    const f=frame(back(G.name,page),h('button.ghost',{type:'button',onclick:setup},'Menu'),names,team);
    G.solo({f,n,names,team,local,level,size,later,cleanup:fn=>cleanups.push(fn),
      over(scores){const win=winners(scores,team);if(win.length&&(local||win.includes(0)))beep(900,.35);scrollTo(0,0);
        f.over.replaceChildren(h('h2',null,verdict(win,names,team,local?-1:0)),h('button.btn',{type:'button',onclick:solo},'Play again'),h('button.ghost',{type:'button',onclick:setup},'Change settings'))}})}

  // ----- online -----
  const go=id=>{location.hash='game/'+G.id+'/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?'Online '+G.name+" isn't set up in the database yet.":"Couldn't connect. Try again.";
  let room=null,shown='',poll=null,channel=null,syncing=false,again=false,view=null;const sentTo=new Set();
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
      if(!paid){paid=true;if(win.includes(me))beep(900,.35);scrollTo(0,0)}
      f.over.replaceChildren(h('h2',null,verdict(win,names,room.teams,me)),
        h('div.mute',null,room.coins_paid?(win.includes(me)?'+'+room.coins_paid+' coins and 1 point':win.map(i=>names[i]).join(' and ')+' got '+room.coins_paid+' coins'):''),
        h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('party_rematch',{rid:room.id});if(dead)return;if(error)return void f.say(problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'))}
    // if someone stops playing, anyone can move the game on once their time is up
    const nudge=()=>{if(room.status==='playing'&&room.left_ms<0)net.sb.rpc('party_tick',{rid:room.id}).then(()=>sync())};
    view=G.online({f,seats,me,names,end,nudge,later,sync,problem,net,room:()=>room,cleanup:fn=>cleanups.push(fn),gone:()=>dead})}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('party_state',{rid});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost(shown.startsWith('wait')?'The host closed the room.':"That room is gone or you're not in it.");
      if(data.game!==G.id)return void lost('That code is for a different game.');
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('party_join',{room_code:data.code,kind:G.id});if(r.error)lost(problem(r.error));else again=true;return}
        const k='wait:'+data.players.join();if(shown!==k){shown=k;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      if(shown!=='game'){shown='game';match()}
      view.update();
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function startOnline(){
    if(!rid)return lobby();
    if(rid.startsWith('join-')){const{data,error}=await net.sb.rpc('party_join',{room_code:rid.slice(5),kind:G.id});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/'+G.id+'/online/'+data)}
    channel=net.sb.channel('party-'+rid).on('postgres_changes',{event:'*',schema:'public',table:'party_rooms',filter:'id=eq.'+rid},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;stop();clearInterval(poll);if(channel)net.sb.removeChannel(channel)};
}
window.IbiShell={mount,winners,COL,h,beep};
})();
