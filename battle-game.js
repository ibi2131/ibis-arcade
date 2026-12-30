// Ibi's Arcade: how Tank Duel and Bomb Arena look and sound. The rooms, bots and online play are shared with arena-game.js.
(()=>{
const B=window.IbiBattleRules,A=window.IbiArena,beep=window.IbiDuel.beep;
const buzz=()=>{try{navigator.vibrate?.(200)}catch{}};

function painter(kind){
  return({s,pads,duo})=>{
    const mine=seat=>pads.some(p=>p.seat===seat),rubble=[];
    let shown=s.grid,seen=null;
    const boom=()=>beep(90,.35,'sawtooth'),died=seat=>{beep(140,.4,'sawtooth');if(mine(seat))buzz()};
    function events(list){
      for(const e of list){
        if(e.k==='fire'&&mine(e.seat))beep(kind==='tank'?220:420,.07,'square');
        else if(e.k==='boom')boom();
        else if(e.k==='kill'||e.k==='crash')died(e.of);
        else if(e.k==='up'&&mine(e.seat))beep(900,.12);
        else if(e.k==='block')beep(600,.15,'square');
        else if(e.k==='go')beep(700,.2);
        else if(e.k==='round'&&mine(e.seat))beep(880,.3)}}
    // a watching phone works out what happened from what changed
    function watch(){
      const now={alive:s.players.map(p=>p.alive),shots:s.shells.map(x=>x.id),bombs:s.bombs.length,flames:s.flames.length,phase:s.phase};
      if(seen){
        now.alive.forEach((a,i)=>{if(seen.alive[i]&&!a&&s.phase==='play')died(i)});
        if(now.flames>seen.flames)boom();
        if(now.shots.some(id=>!seen.shots.includes(id))||now.bombs>seen.bombs)beep(kind==='tank'?220:420,.05,'square');
        if(seen.phase==='ready'&&now.phase==='play')beep(700,.2)}
      seen=now}

    function paint(g,W,H){
      const top=duo?92:58,bottom=92,k=Math.min((W-8)/s.W,(H-top-bottom)/s.H),ox=(W-k*s.W)/2,oy=top+(H-top-bottom-k*s.H)/2;
      const disc=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
      const box=(x,y,w,h,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
      const label=(t,x,y,size,color='#fff',align='center')=>{g.font=`800 ${size}px system-ui`;g.textAlign=align;g.textBaseline='middle';g.lineWidth=size/5;g.strokeStyle='#000c';g.lineJoin='round';g.strokeText(t,x,y);g.fillStyle=color;g.fillText(t,x,y)};
      g.fillStyle='#0e1016';g.fillRect(0,0,W,H);
      g.save();g.translate(ox,oy);g.scale(k,k);
      for(let y=0;y<s.H;y++)for(let x=0;x<s.W;x++){g.fillStyle=(x+y)%2?(kind==='tank'?'#242833':'#1f3a29'):(kind==='tank'?'#20242e':'#1c3425');g.fillRect(x,y,1.01,1.01)}
      // crates and bricks that just broke throw a few bits about
      if(shown!==s.grid){if(shown.length===s.grid.length)for(let i=0;i<shown.length;i++)if(shown[i]==='x'&&s.grid[i]==='.')for(let n=0;n<7;n++){const a=Math.random()*7,v=1+Math.random()*3;rubble.push({x:i%s.W+.5,y:(i/s.W|0)+.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.45})}shown=s.grid}
      for(let i=0;i<s.grid.length;i++){const c=s.grid[i],x=i%s.W,y=i/s.W|0;if(c==='.')continue;
        box(x+.04,y+.1,.94,.94,.14,'#0007');
        if(c==='#'){box(x+.03,y+.03,.94,.94,.14,'#6d7489');box(x+.03,y+.03,.94,.78,.14,'#98a0b8');box(x+.2,y+.18,.6,.46,.08,'#848ca4')}
        else{const main=kind==='tank'?'#b5653f':'#b98a4a',dark=kind==='tank'?'#7d3f27':'#7b5626';box(x+.04,y+.04,.92,.92,.1,main);
          g.strokeStyle=dark;g.lineWidth=.07;g.beginPath();
          if(kind==='tank'){for(const q of[.35,.65]){g.moveTo(x+.05,y+q);g.lineTo(x+.95,y+q)}g.moveTo(x+.5,y+.05);g.lineTo(x+.5,y+.35);g.moveTo(x+.28,y+.35);g.lineTo(x+.28,y+.65);g.moveTo(x+.72,y+.65);g.lineTo(x+.72,y+.95)}
          else{g.rect(x+.13,y+.13,.74,.74);g.moveTo(x+.13,y+.13);g.lineTo(x+.87,y+.87);g.moveTo(x+.87,y+.13);g.lineTo(x+.13,y+.87)}
          g.stroke()}}
      const pulse=1+Math.sin(performance.now()/180)*.08;
      const icons={S:'🛡️',T:'🔱',F:kind==='tank'?'⚡':'👟',B:'💣',R:'🔥'};
      for(const u of s.ups){disc(u.x+.5,u.y+.5,.38*pulse,'#fff');disc(u.x+.5,u.y+.5,.32*pulse,'#31384c');g.font='.42px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(icons[u.k]||'?',u.x+.5,u.y+.53)}
      for(const b of s.bombs){const x=b.x+.5,y=b.y+.5,late=b.fuse<.8,size=.34*(1+Math.sin(b.fuse*(late?28:11))*.08);
        disc(x+.04,y+.1,size,'#0008');disc(x,y,size,late&&Math.sin(b.fuse*30)>0?'#c8323f':'#14161f');disc(x-size*.3,y-size*.32,size*.22,'#ffffff70');
        g.strokeStyle=B.tank.COL[b.owner];g.lineWidth=.07;g.beginPath();g.arc(x,y,size,0,7);g.stroke();
        g.strokeStyle='#d8b06a';g.beginPath();g.moveTo(x+size*.4,y-size*.8);g.quadraticCurveTo(x+.3,y-.5,x+.4,y-.3);g.stroke();disc(x+.4,y-.3,.08+Math.random()*.04,'#ffd04f')}
      for(const f of s.flames){const x=f.x+.5,y=f.y+.5,q=Math.min(1,f.t/.3);
        box(f.x+(1-q)*.3,f.y+(1-q)*.3,1-(1-q)*.6,1-(1-q)*.6,.3,'#ff6a1f');disc(x,y,.38*q+Math.random()*.06,'#ffb020');disc(x,y,.2*q,'#fff3b0')}
      for(const p of s.players){if(!p.alive)continue;g.save();g.translate(p.x,p.y);
        if(mine(p.seat)&&(s.phase==='ready'||s.t<3)){g.strokeStyle='#fff';g.lineWidth=.07;g.beginPath();g.arc(0,0,.62*pulse,0,7);g.stroke()}
        if(kind==='tank'){
          g.rotate(p.a);box(-.38,-.3,.8,.7,.1,'#0006');
          box(-.42,-.4,.84,.2,.08,'#15171f');box(-.42,.2,.84,.2,.08,'#15171f');
          box(-.34,-.27,.68,.54,.12,p.color);box(-.34,.1,.68,.17,.08,'#0003');
          box(.05,-.085,.52,.17,.06,'#e9ecf5');disc(-.02,0,.21,p.color);disc(-.02,0,.21,'#0002');disc(-.07,-.05,.08,'#fff6');
          g.rotate(-p.a);if(p.shield){g.strokeStyle='#8fe9ff';g.lineWidth=.07;g.fillStyle='#8fe9ff30';g.beginPath();g.arc(0,0,.55,0,7);g.fill();g.stroke()}}
        else{
          const step=Math.sin(performance.now()/90)*(p.input.a!==null?.06:0);
          disc(.03,.3,.3,'#0006');box(-.2,.2+step,.16,.2,.07,'#20222c');box(.04,.2-step,.16,.2,.07,'#20222c');
          box(-.25,-.06,.5,.36,.14,p.color);disc(0,-.17,.29,'#f4f6fc');
          const fx=Math.cos(p.a),fy=Math.sin(p.a);if(fy>-.5){box(-.2+fx*.08,-.26+fy*.04,.4,.2,.08,'#ffd9b8');for(const e of[-.08,.08])disc(e+fx*.1,-.16+fy*.05,.038,'#14161f')}
          g.strokeStyle='#9aa0b5';g.lineWidth=.05;g.beginPath();g.moveTo(0,-.45);g.lineTo(0,-.58);g.stroke();disc(0,-.61,.09,p.color)}
        g.restore()}
      for(const b of s.shells){disc(b.x-b.vx*.04,b.y-b.vy*.04,.09,'#ffb02080');disc(b.x,b.y,.14,B.tank.COL[b.owner]);disc(b.x,b.y,.08,'#fff')}
      for(let i=rubble.length-1;i>=0;i--){const r=rubble[i];r.t-=1/60;if(r.t<=0){rubble.splice(i,1);continue}r.x+=r.vx/60;r.y+=r.vy/60;g.fillStyle=kind==='tank'?'#d98a5f':'#d9ab66';g.fillRect(r.x-.06,r.y-.06,.12,.12)}
      for(const p of s.players)if(p.alive)label(p.name,p.x,p.y-.82,11/k,p.color);
      g.restore();

      // score line: a dot for every round needed
      const list=s.players.filter(p=>!p.out),side=duo?82:0,cw=(W-side*2)/Math.max(1,list.length); // two players: keep clear of the corner buttons
      
      const hud=flip=>{g.save();if(flip){g.translate(W/2,H/2);g.rotate(Math.PI);g.translate(-W/2,-H/2)}
        const y=flip?20:16;
        list.forEach((p,i)=>{const x=side+cw*i+cw/2;label(p.name.slice(0,9),x,y,13,p.alive?p.color:'#777c8c');
          for(let n=0;n<s.target;n++)disc(x-(s.target-1)*6+n*12,y+15,4,n<p.wins?p.color:'#ffffff2e')});g.restore()};
      hud(false);if(duo)hud(true);
      const limit=kind==='tank'?60:55,left=limit-s.t;
      if(!duo&&s.phase==='play')label(left>0?A.clock(left):kind==='bomb'?'Walls closing!':'0:00',W/2,46,13,left<10?'#ff5d6c':'#aab');
      if(!s.over){
        const mid=oy+k*s.H/2;
        const banner=(text,color)=>{const draw=()=>{g.font='800 28px system-ui';const w=g.measureText(text).width+36;box(W/2-w/2,mid-26,w,52,14,'#000c');label(text,W/2,mid,28,color)};draw()};
        if(s.phase==='ready'&&s.round)banner('Round '+s.round,'#ffd04f');
        else if(s.phase==='end'){const w=s.last===null?null:s.players[s.last];banner(w?(w.name==='You'?'You take it!':w.name+' takes it!'):'Draw!',w?w.color:'#fff')}
        else{const out=pads.filter(p=>!s.players[p.seat].alive);if(!duo&&out.length&&s.phase==='play')label("You're out. Watching…",W/2,oy+14,13,'#ddd')}}
    }
    return{events,watch,paint}}}

const shared={max:4,lengths:[[2,'First to 2'],[3,'First to 3'],[5,'First to 5']],lengthLabel:'Rounds to win',
  soloBots:[1,2,3],localBots:[0,1,2],onlineBots:[0,1,2],localDefault:0,soloDefault:1,
  row:p=>p.wins+(p.wins===1?' round':' rounds')+' · '+p.kills+'💥'};
const TANK={...shared,kind:'tank',R:B.tank,id:'tank-duel',name:'Tank Duel',invite:'💥',length:3,button:['🔥','Fire'],draw:painter('tank'),
  how:'Drag to drive, tap 🔥 to fire. One hit takes a tank out. Shells bounce off steel once and smash bricks.'};
const BOMB={...shared,kind:'bomb',R:B.bomb,id:'bomb-arena',name:'Bomb Arena',invite:'💣',length:2,button:['💣','Drop bomb'],draw:painter('bomb'),
  how:'Drag to walk, tap 💣 to drop a bomb, then get out of the way. Blow up crates for power ups. Last one standing takes the round.'};
window.IbiTank={mount:(root,mode,net)=>A.mount(TANK,root,mode,net)};
window.IbiBomb={mount:(root,mode,net)=>A.mount(BOMB,root,mode,net)};
})();
