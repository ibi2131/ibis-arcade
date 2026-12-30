// Ibi's Arcade: Racing Duel. Top-down circuit racing with power-ups. Bots, same screen and online for 2 to 4.
(()=>{
const T=window.IbiRaceRules,S=window.IbiStyle,h=window.IbiDuel.h;
const{HW,WALL,R,LAPS,STEP,MAXS,TRACKS,ITEMS}=T;
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f'],TEAM=['Blue','Red'],ICON={boost:'🚀',oil:'🛢️',rocket:'🎯',shield:'🛡️'};
const style=document.createElement('style');style.textContent=`
.rc{display:grid;gap:8px;justify-items:center}
.rc-head{display:flex;justify-content:space-between;width:100%;align-items:center;gap:8px}
.rc-stage{position:relative;width:100%;display:flex;justify-content:center}
.rc canvas{display:block;border-radius:18px;touch-action:none}
.rc-say{min-height:1.2em;font-weight:700;font-size:13px;text-align:center}
.rc-pad{display:flex;justify-content:space-between;width:100%;gap:8px;touch-action:none;user-select:none;-webkit-user-select:none}
.rc-pad>div{display:flex;gap:8px}
.rc-pad button{width:72px;height:62px;border-radius:18px;background:var(--card);border:2px solid var(--c);font-size:26px;font-weight:800;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;padding:0}
.rc-pad button.down{background:var(--c);color:#111;transform:scale(.94)}
.rc-pad button.have{box-shadow:0 0 0 3px #fff,0 0 18px var(--c);background:#fff2}
.rc-pad.top{transform:rotate(180deg)}
.rc.duo .rc-pad button{width:66px;height:50px}
.rc-over{position:absolute;left:8%;right:8%;bottom:8%;display:grid;gap:8px;justify-items:center;text-align:center}
.rc-over:empty{display:none}
.rc-board{background:#000c;color:#fff;border-radius:14px;padding:10px 16px;min-width:200px;display:grid;gap:4px;font-weight:700}
.rc-board div{display:flex;justify-content:space-between;gap:14px}
.rc-tracks{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}
.rc-tracks button{background:var(--rail);border:2px solid transparent;border-radius:14px;padding:8px;display:grid;justify-items:center;gap:2px}
.rc-tracks button.on{border-color:var(--a)}.rc-tracks svg{width:100%;height:96px}.rc-tracks small{opacity:.7}
.rc-pick{display:flex;gap:8px;margin:8px 0}.rc-pick button{flex:1;padding:10px 4px;border-radius:12px;background:var(--rail);font-weight:700}.rc-pick button.on{background:var(--a);color:#fff}
body:has(.rc canvas) .em-btn{top:calc(9px + env(safe-area-inset-top,0px));bottom:auto;right:auto;left:calc(50% - 20px);width:40px;height:40px;font-size:20px}
`;document.head.append(style);

// ----- sound -----
let ac,quiet=false;try{quiet=localStorage.getItem('ibi-race-mute')==='1'}catch{}
function audio(){try{ac||=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}return ac}
addEventListener('pointerdown',audio,{passive:true});
function tone(from,to,len,vol,type='square'){if(quiet||!audio())return;try{const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+len+.02)}catch{}}
const SFX={count:()=>tone(440,440,.18,.2),go:()=>tone(880,880,.45,.25),pick:()=>tone(600,1200,.14,.12,'triangle'),boost:()=>tone(160,700,.6,.2,'sawtooth'),
  oil:()=>tone(300,90,.3,.18,'sine'),rocket:()=>tone(900,200,.5,.15,'sawtooth'),shield:()=>tone(500,1000,.3,.12,'sine'),spin:()=>tone(700,80,.8,.22,'sawtooth'),bump:()=>tone(140,60,.1,.2),lap:()=>tone(660,990,.25,.18,'triangle'),win:()=>{tone(523,523,.2,.2);setTimeout(()=>tone(784,784,.5,.2),200)}};

const images={};
function carImage(skin,color){const k=skin+color;if(!images[k]){const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(S.carArt(skin,color));images[k]=i}return images[k]}

function trackSvg(t){T.build(t);const d='M'+t.s.filter((_,i)=>i%4===0).map(p=>`${p.x|0} ${p.y|0}`).join('L')+'Z',p=t.s[0];
  return `<svg viewBox="150 200 2300 3150"><path d="${d}" fill="none" stroke="${t.ground}" stroke-width="360" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#c9ccd6" stroke-width="150" stroke-linejoin="round"/><circle cx="${p.x|0}" cy="${p.y|0}" r="110" fill="${t.edge}"/></svg>`}
function trackPicker(cur,set){const box=h('div.rc-tracks');
  const draw=()=>box.replaceChildren(...TRACKS.map(t=>{const b=h('button'+(t.id===cur?'.on':''),{type:'button',onclick:()=>{cur=t.id;set(cur);draw()}});b.innerHTML=trackSvg(t)+`<b>${t.name}</b><small>${t.blurb}</small>`;return b}));
  draw();return box}
const fmt=s=>s==null?'':(s/60|0)+':'+(s%60).toFixed(1).padStart(4,'0');

function mount(root,mode,net){
  const page='#game/racing-duel',online=mode==='online',rid=online?net.room||'':'';
  let dead=false,raf=0,level='medium',trackId=0,teams=false,withBots=true;
  let G=null;
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const stopRace=()=>{cancelAnimationFrame(raf);if(G){G.stop();G=null}};

  // ----- one race on screen -----
  // o: {track, cars, humans:[{car,side:'bottom'|'top'}], names[], skins[], teams, remote:Set of seats run by other phones, brains:{seat:level}, back, extra, startAt}
  function race(o){
    stopRace();
    const track=T.build(TRACKS[o.track]),{s,N}=track,cars=o.cars,duo=o.humans.length===2,overview=duo;
    const canvas=h('canvas',{ariaLabel:'Race track'}),say=h('div.rc-say',{role:'status'}),over=h('div.rc-over'),g=canvas.getContext('2d');
    let things=[],boxTimes=track.boxes.map(()=>0),gone=new Set(),nextId=0,last=performance.now(),acc=0,camA=null,finished=[],counted=4,lapSeen={},wrong=0,engine=null,engineGain=null,shake=0;
    const road=new Path2D();s.forEach((p,i)=>i?road.lineTo(p.x,p.y):road.moveTo(p.x,p.y));road.closePath();

    const pads=o.humans.map(u=>{
      const c=u.car,keys={},hold=(label,key,aria)=>{const b=h('button',{type:'button',ariaLabel:aria},label);
        const down=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);keys[key]=true;b.classList.add('down')},up=()=>{keys[key]=false;b.classList.remove('down')};
        b.onpointerdown=down;b.onpointerup=b.onpointercancel=b.onlostpointercapture=up;b.oncontextmenu=e=>e.preventDefault();return b};
      const item=h('button',{type:'button',ariaLabel:'Use power-up',onpointerdown:e=>{e.preventDefault();fire(c)}});
      const el=h('div.rc-pad'+(u.side==='top'?'.top':''),null,h('div',null,hold('◀','left','Steer left'),hold('▶','right','Steer right')),h('div',null,item,hold('▼','brake','Brake')));
      el.style.setProperty('--c',o.colors[c.seat]);return{c,keys,item,el,shown:undefined}});
    const sound=h('button.ghost',{type:'button',ariaLabel:'Sound on or off',onclick:()=>{quiet=!quiet;try{localStorage.setItem('ibi-race-mute',quiet?'1':'0')}catch{}sound.textContent=quiet?'🔇':'🔊'}},quiet?'🔇':'🔊');
    const top=pads.find((p,i)=>o.humans[i].side==='top');
    root.replaceChildren(h('div.rc'+(duo?'.duo':''),null,h('div.rc-head',null,o.back,h('div',{style:'display:flex;gap:8px'},sound,o.extra)),top?top.el:null,say,h('div.rc-stage',null,canvas,over),...pads.filter(p=>p!==top).map(p=>p.el)));

    const onKey=e=>{const p=pads.find((_,i)=>o.humans[i].side==='bottom');if(!p)return;const down=e.type==='keydown',k={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'brake'}[e.key];
      if(k){p.keys[k]=down;e.preventDefault()}else if(down&&e.key===' '){fire(p.c);e.preventDefault()}};
    addEventListener('keydown',onKey);addEventListener('keyup',onKey);

    let W=360,H=480;
    const fit=()=>{W=Math.min(root.clientWidth||360,520);H=Math.max(300,Math.min(innerHeight-(duo?290:250),W*1.75));
      const d=Math.min(2,devicePixelRatio||1);canvas.style.width=W+'px';canvas.style.height=H+'px';canvas.width=W*d;canvas.height=H*d;g.dpr=d};
    addEventListener('resize',fit);fit();

    function fire(c){if(!running()||c.done!==null)return;const k=c.item,made=T.use(track,c,cars,(c.seat+1)*10000+(++nextId));
      if(k&&!c.item){SFX[k]?.();if(made)things.push(made)}}
    const running=()=>performance.now()>=o.startAt;
    const mine=()=>cars.filter(c=>!o.remote.has(c.seat));

    function step(dt){
      const time=(performance.now()-o.startAt)/1000;
      for(const p of pads){p.c.steer=(p.keys.right?1:0)-(p.keys.left?1:0);p.c.brake=!!p.keys.brake}
      for(const c of cars){
        if(o.remote.has(c.seat)){ // another phone's car: carry on in a straight line and ease towards what it last said
          const n=c.net;if(n){n.x+=n.vx*dt;n.y+=n.vy*dt;c.x+=c.vx*dt+(n.x-c.x)*Math.min(1,dt*9);c.y+=c.vy*dt+(n.y-c.y)*Math.min(1,dt*9);c.a+=Math.atan2(Math.sin(n.a-c.a),Math.cos(n.a-c.a))*Math.min(1,dt*12)}
          for(const k of['boost','spin','shield'])if(c[k]>0)c[k]=Math.max(0,c[k]-dt);continue}
        if(time<0)continue;
        const lv=o.brains[c.seat]||(c.done!==null?'easy':null);
        if(lv&&T.bot(track,c,cars,lv,time)&&c.done===null)fire(c);
        const spun=c.spin,wall=c.wall;
        T.drive(track,c,dt,lv?T.LEVELS[lv].power:1);
        if(c.wall&&!wall&&pads.some(p=>p.c===c)){SFX.bump();shake=.15}
        // a bot that gets wedged is put back on the road
        if(lv){const at=T.progress(c,N);if(at>c.best){c.best=at;c.stuck=0}else if((c.stuck+=dt)>3){const q=s[c.idx];c.x=q.x;c.y=q.y;c.a=Math.atan2(q.ty,q.tx);c.stuck=0}}
        if(c.done===null&&c.lap>=LAPS){c.done=Math.round(time*10)/10;c.item=null;o.onFinish?.(c)}}
      if(time>=0){const moving=mine().filter(c=>c.done===null);T.bump(cars.filter(c=>c.done===null),moving)}
      track.boxes.forEach((b,i)=>{if(boxTimes[i]>time)return;for(const c of cars)if(Math.hypot(b.x-c.x,b.y-c.y)<R+24){boxTimes[i]=time+5;
        if(!o.remote.has(c.seat)&&!c.item&&c.done===null){c.item=T.roll(T.places(track,cars).indexOf(c),cars.length);if(pads.some(p=>p.c===c))SFX.pick()}break}});
      things=things.filter(t=>{if(gone.has(t.id))return false;if(!T.fly(track,t,cars,dt))return false;
        const v=cars.find(c=>c.done===null&&T.touches(t,c));if(!v)return true;
        if(o.remote.has(v.seat))return t.k==='oil'; // their phone decides if it got them
        if(T.hit(v)&&pads.some(p=>p.c===v)){SFX.spin();shake=.4;try{navigator.vibrate?.(180)}catch{}}
        gone.add(t.id);return false})}

    // ----- drawing -----
    function scene(){
      g.fillStyle=track.ground;g.fillRect(-2000,-2000,6600,7500);
      g.fillStyle='#00000018';for(let x=-400;x<3000;x+=240)for(let y=-400;y<3900;y+=240)g.fillRect(x+((y/240)%2)*120,y,70,70);
      g.lineJoin='round';g.lineCap='round';
      const line=(w,c,dash)=>{g.lineWidth=w;g.strokeStyle=c;g.setLineDash(dash||[]);g.stroke(road)};
      line(WALL*2+26,'#1b1c22');line(WALL*2+4,'#e9e9ef');line(WALL*2+4,'#d94152',[60,60]);line(WALL*2-18,track.ground);line(WALL*2-18,'#00000030');
      line(HW*2+22,track.edge);line(HW*2,'#50535f');line(6,'#ffffff40',[40,50]);g.setLineDash([]);
      const p=s[0];g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(p.ty,p.tx));
      for(let i=0;i<3;i++)for(let j=0;j<10;j++){g.fillStyle=(i+j)%2?'#fff':'#111';g.fillRect(-32+i*21,-HW+j*HW/5,21,HW/5)}g.restore();
      const time=(performance.now()-o.startAt)/1000,pulse=1+Math.sin(performance.now()/160)*.08;
      track.boxes.forEach((b,i)=>{if(boxTimes[i]>time)return;g.save();g.translate(b.x,b.y);g.scale(pulse,pulse);g.rotate(performance.now()/900);
        g.fillStyle='#ffce3a';g.strokeStyle='#fff';g.lineWidth=5;g.beginPath();g.rect(-21,-21,42,42);g.fill();g.stroke();g.rotate(-performance.now()/900);g.fillStyle='#222';g.font='800 32px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('?',0,2);g.restore()});
      for(const t of things){g.save();g.translate(t.x,t.y);
        if(t.k==='oil'){g.fillStyle='#0b0b10';for(const[x,y,r]of[[0,0,30],[18,10,18],[-20,8,16],[4,-20,15]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.fillStyle='#ffffff30';g.beginPath();g.arc(-8,-8,8,0,7);g.fill()}
        else{g.rotate(t.a||0);g.fillStyle='#ffb020';g.beginPath();g.moveTo(-20,-8);g.lineTo(-52-Math.random()*20,0);g.lineTo(-20,8);g.fill();g.fillStyle='#e8404f';g.beginPath();g.moveTo(34,0);g.quadraticCurveTo(14,-14,-22,-11);g.lineTo(-22,11);g.quadraticCurveTo(14,14,34,0);g.fill();g.fillStyle='#fff';g.fillRect(-10,-11,9,22)}
        g.restore()}
      const big=overview?1.7:1.3;
      for(const c of [...cars].sort((a,b)=>(pads.some(p=>p.c===a))-(pads.some(p=>p.c===b)))){
        g.save();g.translate(c.x,c.y);g.globalAlpha=c.done!==null?.45:1;g.scale(big,big);
        g.fillStyle='#0005';g.beginPath();g.ellipse(5,7,34,23,c.a,0,7);g.fill();
        g.rotate(c.a+(c.spin>0?c.spin*11:0));
        if(c.boost>0){g.fillStyle='#ff8a1f';g.beginPath();g.moveTo(-28,-11);g.lineTo(-62-Math.random()*26,0);g.lineTo(-28,11);g.fill();g.fillStyle='#ffe66b';g.beginPath();g.moveTo(-28,-6);g.lineTo(-46-Math.random()*14,0);g.lineTo(-28,6);g.fill()}
        const img=carImage(o.skins[c.seat],o.colors[c.seat]);g.rotate(Math.PI/2);
        if(img.complete&&img.naturalWidth)g.drawImage(img,-33,-33,66,66);else{g.fillStyle=o.colors[c.seat];g.fillRect(-18,-30,36,60)}
        g.restore();
        if(c.shield>0){g.strokeStyle='#8fe9ff';g.lineWidth=6;g.fillStyle='#8fe9ff30';g.beginPath();g.arc(c.x,c.y,42*big,0,7);g.fill();g.stroke()}}}
    function tag(c,angle){g.save();g.translate(c.x,c.y);g.rotate(angle);g.font=`800 ${overview?70:30}px system-ui`;g.textAlign='center';g.lineWidth=overview?14:7;g.strokeStyle='#000b';g.fillStyle=o.colors[c.seat];
      const y=overview?-70:-56;g.strokeText(o.names[c.seat],0,y);g.fillText(o.names[c.seat],0,y);g.restore()}

    function draw(){
      g.setTransform(g.dpr,0,0,g.dpr,0,0);g.clearRect(0,0,W,H);
      const me=pads[0]?.c||cars[0];
      if(overview){const xs=s.map(p=>p.x),ys=s.map(p=>p.y),x0=Math.min(...xs)-WALL,x1=Math.max(...xs)+WALL,y0=Math.min(...ys)-WALL,y1=Math.max(...ys)+WALL,k=Math.min(W/(x1-x0),H/(y1-y0));
        g.save();g.fillStyle=track.ground;g.fillRect(0,0,W,H);g.translate(W/2,H/2);g.scale(k,k);g.translate(-(x0+x1)/2,-(y0+y1)/2);scene();for(const p of pads)tag(p.c,0);g.restore()}
      else{const want=me.a;camA=camA===null?want:camA+Math.atan2(Math.sin(want-camA),Math.cos(want-camA))*.09;
        const k=W/660,jx=shake>0?(Math.random()-.5)*14:0,turn=-camA-Math.PI/2;
        g.save();g.translate(W/2+jx,H*.68+jx);g.scale(k,k);g.rotate(turn);g.translate(-me.x,-me.y);scene();for(const c of cars)if(c!==me)tag(c,-turn);g.restore()}
      hud(me)}

    function hud(me){
      const time=(performance.now()-o.startAt)/1000,order=T.places(track,cars);
      const text=(t,x,y,size,color='#fff',align='left')=>{g.font=`800 ${size}px system-ui`;g.textAlign=align;g.textBaseline='alphabetic';g.lineWidth=size/5;g.strokeStyle='#000b';g.strokeText(t,x,y);g.fillStyle=color;g.fillText(t,x,y)};
      if(!overview){
        const place=order.indexOf(me)+1;text(place+['st','nd','rd','th'][place-1],12,42,36,o.colors[me.seat]);
        text('Lap '+Math.max(1,Math.min(LAPS,me.lap+1))+'/'+LAPS,12,66,17);text(fmt(me.done??Math.max(0,time)),12,88,15,'#ddd');
        const mw=86,mh=116,k=mh/3150,ox=W-mw-8,oy=8;g.fillStyle='#0008';g.fillRect(ox,oy,mw,mh);
        g.save();g.translate(ox+mw/2,oy+mh/2);g.scale(k,k);g.translate(-1300,-1775);g.lineWidth=110;g.strokeStyle='#ffffff90';g.stroke(road);
        for(const c of cars){g.fillStyle=o.colors[c.seat];g.beginPath();g.arc(c.x,c.y,c===me?130:100,0,7);g.fill()}g.restore()}
      else order.forEach((c,i)=>text((i+1)+'. '+o.names[c.seat]+'  '+(c.done!==null?fmt(c.done):'lap '+Math.max(1,Math.min(LAPS,c.lap+1))),10,20+i*17,13,o.colors[c.seat]));
      if(time<0){const n=Math.ceil(-time);if(n<=3){text(String(n),W/2,H*.42,96,'#ffd04f','center');if(n<counted){counted=n;SFX.count()}}else text(track.name,W/2,H*.42,32,'#fff','center')}
      else{if(counted>0){counted=0;SFX.go()}if(time<1)text('GO!',W/2,H*.42,96,'#5ee38f','center')}
      if(!overview&&wrong>.8&&me.done===null)text('WRONG WAY',W/2,H*.3,34,'#ff5d6c','center')}

    function hum(){ // a quiet engine note that rises with speed
      const me=pads[0]?.c;if(!me||!ac)return;
      try{if(!engine){engine=ac.createOscillator();engineGain=ac.createGain();engine.type='sawtooth';engineGain.gain.value=0;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;engine.connect(f).connect(engineGain).connect(ac.destination);engine.start()}
        const v=Math.hypot(me.vx,me.vy);engine.frequency.value=48+v*.17;engineGain.gain.value=quiet||document.hidden||!running()||me.done!==null?0:.05}catch{}}

    const frame=now=>{raf=requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);last=now;acc+=dt;shake-=dt;
      while(acc>=STEP){acc-=STEP;step(STEP)}
      const me=pads[0]?.c;if(me){const p=s[me.idx],along=me.vx*p.tx+me.vy*p.ty;wrong=along<-60?wrong+dt:0;
        if(me.lap>(lapSeen[me.seat]??0)&&me.lap<LAPS){SFX.lap()}lapSeen[me.seat]=Math.max(lapSeen[me.seat]??0,me.lap)}
      for(const p of pads){const k=p.c.item||'';if(k!==p.shown){p.shown=k;p.item.textContent=k?ICON[k]:'·';p.item.classList.toggle('have',!!k)}}
      hum();draw();o.tick?.(dt)};
    raf=requestAnimationFrame(frame);

    G={say:t=>{if(say.textContent!==t)say.textContent=t},over,cars,track,
      // things on the road, shared with the other phones
      events:seat=>({e:things.filter(t=>t.owner===seat).map(t=>[t.id,t.k,Math.round(t.x),Math.round(t.y),t.target??-1,t.at??0]),g:[...gone].slice(-12)}),
      take(seat,e=[],ids=[]){for(const id of ids)gone.add(+id);
        for(const[id,k,x,y,target,at]of e){if(gone.has(id)||things.some(t=>t.id===id)||(k!=='oil'&&k!=='rocket')||Math.floor(id/10000)!==seat+1)continue;
          things.push({id,k,owner:seat,x:+x,y:+y,target:+target,at:(+at||0)%N,age:0});if(k==='rocket')SFX.rocket()}},
      stop(){removeEventListener('resize',fit);removeEventListener('keydown',onKey);removeEventListener('keyup',onKey);try{engine?.stop()}catch{}}};
    return G}

  const board=(rows,title)=>h('div.rc-board',null,title?h('div',{style:'justify-content:center'},title):null,rows.map(([name,time,color])=>h('div',{style:'color:'+color},h('span',null,name),h('span',null,time))));

  // ----- bots and same screen -----
  function setup(){
    stopRace();
    const pick=(list,cur,set)=>{const row=h('div.rc-pick');const draw=()=>row.replaceChildren(...list.map(([v,t])=>h('button'+(v===cur?'.on':''),{type:'button',onclick:()=>{cur=v;set(v);draw()}},t)));draw();return row};
    root.replaceChildren(back('Racing Duel',page),h('h2',{style:'margin:14px 0'},mode==='bots'?'Race the bots':'Two players, one phone'),
      h('div.box',null,h('b',null,'Track'),trackPicker(trackId,v=>trackId=v),
        h('b',null,mode==='bots'?'Bot level':'Bots joining in'),mode==='bots'?pick([['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v):pick([[false,'Just us two'],[true,'Add 2 bots']],withBots,v=>withBots=v),
        h('b',null,'Teams'),pick([[false,'Everyone for themselves'],[true,'2 vs 2']],teams,v=>teams=v),
        h('div.mute',null,(mode==='local'?'One player sits at each end of the phone. ':'')+LAPS+' laps. Drive into the ? boxes for power-ups.'),
        h('button.btn',{type:'button',onclick:solo},'Race')))}
  function solo(){
    const duo=mode==='local',count=duo&&!withBots&&!teams?2:4,track=T.build(TRACKS[trackId]);
    const cars=Array.from({length:count},(_,i)=>T.car(track,i)),colors=cars.map((_,i)=>teams?COL[i%2]:COL[i]);
    const humans=duo?[{car:cars[0],side:'bottom'},{car:cars[1],side:'top'}]:[{car:cars[0],side:'bottom'}];
    const names=cars.map((_,i)=>duo?(i<2?'P'+(i+1):'Bot'):(i?'Bot '+i:'You')),brains={};cars.forEach((c,i)=>{if(i>=humans.length)brains[i]=duo?'medium':level});
    let ended=false,finishedFirst=null;
    const game=race({track:trackId,cars,humans,names,colors,skins:cars.map((_,i)=>i===0?net.car:null),remote:new Set(),brains,
      back:back('Racing Duel',page),extra:h('button.ghost',{type:'button',onclick:setup},'Menu'),startAt:performance.now()+4200,
      onFinish(c){if(ended)return;const human=humans.some(u=>u.car===c);
        if(!finishedFirst){finishedFirst=c;if(human)SFX.win()}
        if(humans.every(u=>u.car.done!==null)){ended=true;const order=T.places(game.track,cars);
          const title=teams?TEAM[finishedFirst.seat%2]+' team wins!':finishedFirst===cars[0]&&!duo?'You win! 🎉':names[finishedFirst.seat]+' wins!';
          game.over.replaceChildren(board(order.map((x,i)=>[(i+1)+'. '+names[x.seat],x.done!==null?fmt(x.done):'still racing',colors[x.seat]]),title),h('button.btn',{type:'button',onclick:solo},'Race again'))}}})}

  // ----- online -----
  const go=id=>{location.hash='game/racing-duel/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online racing isn't set up in the database yet.":"Couldn't connect. Try again.";
  let room=null,shown='',poll=null,channel=null,syncing=false,again=false,link=null,joined=false;
  const lost=text=>{stopRace();shown='lost';root.replaceChildren(back('Lobby',page+'/online'),h('div.box',null,text))};

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('Racing Duel',page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'2 to 4 racers. 4 can race 2 vs 2.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'race_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'race_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'First across the line wins 35 coins and a point.'));
    const{data,error}=await net.sb.from('race_rooms').select('id,code,status,host,players,invited').neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  const sentTo=new Set();
  function waiting(){
    stopRace();const note=h('div.mute',{role:'status'}),host=room.host===net.me,k=room.players.length;
    const invite=f=>h('button.ghost',{type:'button',disabled:sentTo.has(f.id),onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🏁 Race me in Racing Duel! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name;if(!error)sentTo.add(f.id)}},(sentTo.has(f.id)?'Sent to ':'Invite ')+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby',page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/4)'),room.players.map((u,i)=>h('div',null,(u===net.me?'You':net.people()[u]?.display_name||'Friend')+(u===room.host?' · host':'')+(teams&&k===4&&host?' · '+TEAM[i%2]+' team':'')))),
      host?h('div.box',null,h('b',null,'Pick the track'),trackPicker(trackId,v=>trackId=v),
        k===4?h('button.ghost',{type:'button',onclick:()=>{teams=!teams;waiting()}},teams?'Mode: 2 vs 2 (tap to change)':'Mode: everyone for themselves (tap to change)'):null,
        h('button.btn',{type:'button',disabled:k<2,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('race_start',{rid:room.id,track:trackId,teams:teams&&k===4});if(error&&!dead)note.textContent=problem(error);sync()}},k<2?'Waiting for someone to join…':'Start race')):h('div.box',null,h('div.mute',null,'Waiting for the host to pick a track and start.')),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('race_leave',{rid:room.id});location.hash=page+'/online'}},host?'Close room':'Leave room'),
      !host||room.invited||k>=4?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  // Phones talk straight to each other when the network allows it, and through Supabase when it doesn't.
  // Every phone drives its own car and tells the others where it is.
  function match(){
    const seats=room.seats,n=seats.length,me=seats.indexOf(net.me),others=seats.map((_,i)=>i).filter(i=>i!==me),track=T.build(TRACKS[room.track]||TRACKS[0]);
    const nameOf=i=>i===me?'You':net.people()[seats[i]]?.display_name||'Friend',cars=seats.map((_,i)=>T.car(track,i)),mycar=cars[me];
    const colors=seats.map((_,i)=>room.teams?COL[i%2]:COL[i]),key='ibi-race-'+room.id;
    try{const saved=JSON.parse(sessionStorage.getItem(key));if(saved)Object.assign(mycar,saved)}catch{} // back after a reload
    const heard=seats.map(()=>0),startAt=performance.now()+room.in_ms;
    let sendAcc=0,saveAcc=0,tick=0,reported=false,boardKey='';
    let armed=false;
    const leave=h('button.ghost.bad',{type:'button',onclick:async()=>{if(!armed){armed=true;leave.textContent='Sure?';return}
      await net.sb.rpc('race_leave',{rid:room.id});location.hash=page+'/online'}},'Leave');

    const message=()=>({f:me,p:[mycar.x,mycar.y,mycar.vx,mycar.vy].map(Math.round).concat(Math.round(mycar.a*1000)/1000,mycar.lap,mycar.idx,...[mycar.boost,mycar.spin,mycar.shield].map(v=>Math.round(v*10)/10)),d:mycar.done,...game.events(me)});
    const receive=d=>{
      if(!d||!Number.isInteger(d.f)||d.f===me||!cars[d.f]||!Array.isArray(d.p))return;const c=cars[d.f],[x,y,vx,vy,a,lap,idx,boost,spin,shield]=d.p.map(Number);
      if(![x,y,vx,vy,a].every(Number.isFinite))return;
      if(!heard[d.f]){c.x=x;c.y=y;c.a=a}heard[d.f]=performance.now();c.net={x,y,vx,vy,a};c.vx=0;c.vy=0;c.lap=lap;c.idx=((idx%track.N)+track.N)%track.N;c.boost=boost;c.spin=spin;c.shield=shield;
      c.done=typeof d.d==='number'?d.d:c.done;game.take(d.f,d.e,d.g)};

    function results(){
      const anyDone=cars.some(c=>c.done!==null),over=room.status==='done';
      if(!anyDone&&!over){game.over.replaceChildren();return}
      if(mycar.done===null&&!over){game.over.replaceChildren();return}
      const order=T.places(track,cars),k=[over,room.winner,room.next_room,room.coins_paid,mycar.done,order.map(c=>c.seat+':'+c.done)].join();
      if(k===boardKey)return;boardKey=k;
      const won=over&&room.winner!==null&&(room.teams?me%2===room.winner:me===room.winner);
      const title=!over?'Finished!':room.winner===null?'Race closed.':room.teams?TEAM[room.winner]+' team wins!':room.winner===me?'You win! 🎉':nameOf(room.winner)+' wins!';
      const again=over?h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('race_rematch',{rid:room.id});if(dead)return;if(error)return void game.say(problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'):null;
      if(mycar.done===null){game.over.replaceChildren(h('div.rc-board',null,h('div',null,title+' Finish your race!')),...(again?[again]:[]));return}
      game.over.replaceChildren(...[board(order.map((c,i)=>[(i+1)+'. '+nameOf(c.seat),c.done!==null?fmt(c.done):'still racing',colors[c.seat]]),title),
        won&&room.coins_paid?h('div.rc-board',null,'+'+room.coins_paid+' coins and 1 point'):null,
        again].filter(Boolean))}

    function report(){net.sb.rpc('race_finish',{rid:room.id}).then(({error})=>{if(dead)return;if(error&&/too soon|fetch|network/i.test(error.message||''))return void setTimeout(()=>{if(!dead&&room.status==='playing')report()},3000);sync()})}

    const game=race({track:track.id,cars,humans:[{car:mycar,side:'bottom'}],names:seats.map((_,i)=>nameOf(i)),colors,skins:seats.map(u=>u===net.me?net.car:net.people()[u]?.car||null),
      remote:new Set(others),brains:{},back:back('Lobby',page+'/online'),extra:leave,startAt,
      onFinish(c){if(c===mycar&&!reported){reported=true;SFX.win();report()}},
      tick(dt){
        sendAcc+=dt;saveAcc+=dt;const now=performance.now(),slow=others.some(i=>!direct(i));
        if(sendAcc>=1/20){sendAcc=0;tick++;const m=message(),text=JSON.stringify(m);for(const p of peers.values())if(p.dc?.readyState==='open'){try{p.dc.send(text)}catch{}}
          // relayed messages go much less often, to stay inside the free limit
          if(slow&&ready&&!document.hidden&&tick%(n>2?4:2)===0&&(mycar.done===null||tick%20===0))channel.send({type:'broadcast',event:'d',payload:m})}
        if(saveAcc>=1){saveAcc=0;const{x,y,a,vx,vy,idx,lap,done,item}=mycar;try{sessionStorage.setItem(key,JSON.stringify({x,y,a,vx,vy,idx,lap,done,item}))}catch{}}
        const missing=others.filter(i=>now>startAt+4000&&now-heard[i]>4000);
        game?.say(missing.length?'No signal from '+missing.map(nameOf).join(' and '):slow?'📡 Relay connection (a bit laggy)':'⚡ Fast connection');
        results()}});

    // direct connections (WebRTC), set up through the realtime channel
    const peers=new Map();let ready=false;
    const signal=(to,body)=>ready&&channel.send({type:'broadcast',event:'rtc',payload:{from:me,to,...body}});
    const direct=i=>peers.get(i)?.dc?.readyState==='open';
    function peer(i){
      peers.get(i)?.pc.close();
      if(!window.RTCPeerConnection)return null;
      const pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},...(window.IbiIce||[])]}),p={pc,dc:null};peers.set(i,p);
      const use=dc=>{p.dc=dc;dc.onmessage=e=>{try{const d=JSON.parse(e.data);if(d.f===i)receive(d)}catch{}}};
      if(me<i)use(pc.createDataChannel('rc',{ordered:false,maxRetransmits:0}));else pc.ondatachannel=e=>use(e.channel);
      return p}
    const gathered=pc=>new Promise(done=>{if(pc.iceGatheringState==='complete')return done();const t=setTimeout(done,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);done()}})});
    async function offer(i){
      try{const p=peer(i);if(!p)return;await p.pc.setLocalDescription(await p.pc.createOffer());await gathered(p.pc);if(dead||peers.get(i)!==p)return;signal(i,{sdp:p.pc.localDescription.toJSON()})}catch{}}
    async function signalled(d){
      if(!d||!cars[d.from]||d.from===me||(d.to!==undefined&&d.to!==me))return;
      try{
        if(d.hello){if(me<d.from&&!direct(d.from))offer(d.from);return}
        if(d.sdp?.type==='offer'){const p=peer(d.from);if(!p)return;await p.pc.setRemoteDescription(d.sdp);await p.pc.setLocalDescription(await p.pc.createAnswer());await gathered(p.pc);if(dead||peers.get(d.from)!==p)return;signal(d.from,{sdp:p.pc.localDescription.toJSON()})}
        else if(d.sdp?.type==='answer'){const p=peers.get(d.from);if(p&&p.pc.signalingState==='have-local-offer')await p.pc.setRemoteDescription(d.sdp)}
      }catch{}}
    let tries=0,retryTimer=0;const retry=()=>retryTimer=setTimeout(()=>{if(dead)return;for(const i of others)if(me<i&&!direct(i))offer(i);if(++tries<3)retry()},6000);retry();
    link={data:receive,rtc:signalled,update:results,up(){ready=true;channel.send({type:'broadcast',event:'rtc',payload:{from:me,hello:1}});for(const i of others)if(me<i&&!direct(i))offer(i)},
      close(){clearTimeout(retryTimer);for(const p of peers.values())p.pc.close();peers.clear()}};
    if(joined)link.up()}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('race_state',{rid});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('race_join',{room_code:data.code});if(r.error)lost(problem(r.error));else again=true;return}
        const k='wait:'+data.players.join();if(shown!==k){shown=k;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This race already started.');
      if(shown!=='race'){if(data.status==='done'&&!shown.startsWith('wait')&&data.in_ms<-90000)return void lost('That race is over.');shown='race';match()}
      else link.update();
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function startOnline(){
    if(!rid)return lobby();
    if(rid.startsWith('join-')){const{data,error}=await net.sb.rpc('race_join',{room_code:rid.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/racing-duel/online/'+data)}
    channel=net.sb.channel('race-'+rid,{config:{broadcast:{self:false}}})
      .on('postgres_changes',{event:'*',schema:'public',table:'race_rooms',filter:'id=eq.'+rid},()=>sync())
      .on('broadcast',{event:'d'},({payload})=>link?.data(payload))
      .on('broadcast',{event:'rtc'},({payload})=>link?.rtc(payload))
      .subscribe(status=>{if(status==='SUBSCRIBED'&&!dead){joined=true;link?.up()}});
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;stopRace();clearInterval(poll);link?.close();if(channel)net.sb.removeChannel(channel)};
}
window.IbiRace={mount};
})();
