// Ibi's Arcade: Geo Guess. See a photo, drop a pin on the world map. Bots, pass the phone, and online for 2 to 8.
(()=>{
const h=window.IbiDuel.h,beep=window.IbiDuel.beep;
const COL=['#3ec6ff','#ff5d6c','#ffd04f','#5ee38f','#c084fc','#ff9f43','#f472b6','#a3e635'],TEAM=['Blue','Red'],SECS=75,LENGTHS=[[3,'3'],[5,'5'],[10,'10'],[15,'15']];
const style=document.createElement('style');style.textContent=`
.geo{display:grid;gap:8px;max-width:520px;margin:0 auto}
.geo>*{min-width:0}
.geo-head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.geo-head b{font-family:var(--disp)}
.geo-time{font-variant-numeric:tabular-nums;font-weight:800;min-width:3.2em;text-align:right}
.geo-time.low{color:#ff5d6c}
.geo-photo{position:relative;height:25vh;min-height:150px;border-radius:16px;overflow:hidden;background:var(--rail);display:grid;place-items:center}
.geo-photo img{width:100%;height:100%;object-fit:contain;cursor:zoom-in}
.geo-photo span{position:absolute;right:8px;bottom:8px;background:#000a;color:#fff;border-radius:99px;padding:3px 9px;font-size:11px;pointer-events:none}
.geo-full{position:fixed;inset:0;z-index:60;background:#000;overflow:auto;display:flex}
.geo-full img{margin:auto;max-width:100%;max-height:100%}
.geo-full.big img{max-width:none;max-height:none;width:300%}
.geo-full button{position:fixed;top:calc(10px + env(safe-area-inset-top,0px));right:14px;background:#222c;color:#fff;border-radius:99px;padding:9px 16px;font-weight:700}
.geo-map{position:relative;height:36vh;min-height:220px;border-radius:16px;overflow:hidden;background:#12324a}
.geo-map canvas{display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}
.geo-zoom{position:absolute;right:8px;top:8px;display:grid;gap:6px}
.geo-zoom button{width:38px;height:38px;border-radius:11px;background:#000a;color:#fff;font-size:20px;font-weight:800;padding:0}
.geo-say{text-align:center;font-weight:700;min-height:1.3em;font-size:14px}
.geo-who{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}
.geo-who span{background:var(--card);border-radius:99px;padding:4px 10px;font-size:12px;font-weight:700;border:2px solid var(--c)}
.geo-rows{display:grid;gap:4px;background:var(--card);border-radius:14px;padding:10px 12px}
.geo-rows div{display:flex;align-items:center;gap:8px;font-weight:700}
.geo-rows i{width:12px;height:12px;border-radius:50%;background:var(--c);flex:none}
.geo-rows span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.geo-rows small{color:var(--mute);font-weight:500}
.geo-rows b{font-variant-numeric:tabular-nums}
.geo-name{text-align:center}.geo-name b{font:700 1.35rem var(--disp);display:block}.geo-name a{color:var(--mute);font-size:11px}
.geo-pass{text-align:center;padding:40px 16px}
.geo-pick{display:flex;gap:8px;margin:8px 0;flex-wrap:wrap}.geo-pick button{flex:1;padding:10px 6px;border-radius:12px;background:var(--rail);font-weight:700}.geo-pick button.on{background:var(--a);color:#fff}
body:has(.geo-map) .em-btn{top:56vh;bottom:auto;right:22px;width:40px;height:40px;font-size:20px;opacity:.9}
`;document.head.append(style);

// ----- places and scoring -----
const place=i=>{const p=window.IbiPlaces[i];return p&&{id:i,name:p[0],lat:p[1],lon:p[2],img:p[3],country:p[4],pk:p[5]}};
const km=(a,b,c,d)=>{const r=Math.PI/180;return 12742*Math.asin(Math.min(1,Math.sqrt(Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2)))};
const score=d=>Math.round(5000*Math.exp(-d/2000));
// up to a quarter extra for being quick. it scales with accuracy, so a fast wild guess earns next to nothing
const speedBonus=(pts,left)=>Math.round(pts*.25*Math.max(0,Math.min(1,left/(SECS-5))));
const fmtKm=d=>d<1?'right on it!':Math.round(d).toLocaleString()+' km';
function shuffled(pack){const a=window.IbiPlaces.map((_,i)=>i).filter(i=>pack!=='pk'||window.IbiPlaces[i][5]);for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
// a bot's guess: the real spot, missed by a random distance in a random direction
function botGuess(p,level){const miss=-Math.log(1-Math.random()*.98)*{easy:2800,medium:1100,hard:350}[level],dir=Math.random()*2*Math.PI,r=Math.PI/180;
  const lat=Math.max(-80,Math.min(80,p.lat+miss/111*Math.cos(dir))),lon=p.lon+miss/(111*Math.max(.25,Math.cos(p.lat*r)))*Math.sin(dir);
  return[lat,((lon+540)%360)-180]}
function fileLink(url){const parts=url.split('?')[0].split('/'),name=parts.includes('thumb')?parts[parts.length-2]:parts[parts.length-1];
  return(url.includes('/wikipedia/en/')?'https://en.wikipedia.org':'https://commons.wikimedia.org')+'/wiki/File:'+name}

// ----- the map -----
const mx=lon=>(lon+180)/360, my=lat=>{const s=Math.sin(Math.max(-84,Math.min(84,lat))*Math.PI/180);return .5-Math.log((1+s)/(1-s))/(4*Math.PI)};
const unX=x=>x*360-180, unY=y=>Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI;
const FILL=['#3f7d55','#4a8a58','#5a8f4e','#3d7560','#678b4b'];
let shapes=null;
function world(){
  return shapes||=window.IbiWorld.map(([name,cx,cy,w,rings],i)=>{const path=new Path2D();let lo=1e9,hi=-1e9;
    for(const r of rings){for(let k=0;k<r.length;k+=2){const x=mx(r[k]/10),y=my(r[k+1]/10);if(x<lo)lo=x;if(x>hi)hi=x;k?path.lineTo(x,y):path.moveTo(x,y)}path.closePath()}
    return{name,x:mx(cx/10),y:my(cy/10),w:w/3600,path,fill:FILL[i%5],over:hi>1,under:lo<0}})}

function makeMap(onPick){
  const canvas=h('canvas',{ariaLabel:'World map. Tap to drop your pin.'}),g=canvas.getContext('2d');
  const el=h('div.geo-map',null,canvas,h('div.geo-zoom',null,h('button',{type:'button',ariaLabel:'Zoom in',onclick:()=>zoom(2)},'+'),h('button',{type:'button',ariaLabel:'Zoom out',onclick:()=>zoom(.5)},'−')));
  let W=0,H=0,d=1,k=0,cx=.53,cy=.42,pin=null,marks=[],target=null,pending=0;
  const minK=()=>Math.max(W,H),maxK=()=>Math.max(W,H)*80;
  const clamp=()=>{k=Math.max(minK(),Math.min(maxK(),k));const vx=W/2/k,vy=H/2/k;cx=Math.max(vx,Math.min(1-vx,cx));cy=Math.max(vy,Math.min(1-vy,cy));
    if(vx>.5)cx=.5;if(vy>.5)cy=.5};
  const sx=x=>(x-cx)*k+W/2,sy=y=>(y-cy)*k+H/2;
  const redraw=()=>{pending||=requestAnimationFrame(draw)};
  let fitted=false;
  function fit(){const xs=[mx(target.lon),...marks.map(m=>mx(m.lon))],ys=[my(target.lat),...marks.map(m=>my(m.lat))],x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    k=Math.max(minK(),Math.min(maxK(),(W-90)/Math.max(x1-x0,.02),(H-100)/Math.max(y1-y0,.02)));cx=(x0+x1)/2;cy=(y0+y1)/2-14/k;fitted=true;clamp()}
  function size(){const w=el.clientWidth,q=el.clientHeight;if(!w||!q)return;W=w;H=q;d=Math.min(2,devicePixelRatio||1);canvas.width=W*d;canvas.height=H*d;if(!k)k=minK()*1.05;if(target&&!fitted)fit();clamp();redraw()}
  function zoom(f,px=W/2,py=H/2){const x=cx+(px-W/2)/k,y=cy+(py-H/2)/k;k*=f;k=Math.max(minK(),Math.min(maxK(),k));cx=x-(px-W/2)/k;cy=y-(py-H/2)/k;clamp();redraw()}
  function marker(lat,lon,color,label){const x=sx(mx(lon)),y=sy(my(lat));
    g.fillStyle='#0006';g.beginPath();g.ellipse(x,y,7,3,0,0,7);g.fill();
    g.fillStyle=color;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x-4,y-9,x-12,y-14,x-12,y-22);g.arc(x,y-22,12,Math.PI,0);g.bezierCurveTo(x+12,y-14,x+4,y-9,x,y);g.fill();g.stroke();
    g.fillStyle='#111';g.font='800 12px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(label,x,y-22)}
  function draw(){
    pending=0;if(!W)return;g.setTransform(d,0,0,d,0,0);g.fillStyle='#12324a';g.fillRect(0,0,W,H);
    const paint=(s,shift)=>{g.setTransform(d*k,0,0,d*k,d*(W/2+(shift-cx)*k),d*(H/2-cy*k));g.fillStyle=s.fill;g.fill(s.path);g.lineWidth=.8/k;g.strokeStyle='#e8f3e899';g.stroke(s.path)};
    for(const s of world()){paint(s,0);if(s.over)paint(s,-1);if(s.under)paint(s,1)}
    g.setTransform(d,0,0,d,0,0);
    // country names, only where there is room for them
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';const taken=[];
    for(const s of world()){const room=s.w*k;if(room<34)continue;const x=sx(s.x),y=sy(s.y);if(x<0||x>W||y<0||y>H)continue;
      const size=Math.max(9,Math.min(14,room/9));g.font=`700 ${size}px system-ui`;const tw=g.measureText(s.name).width;if(tw>room*1.25)continue;
      const box=[x-tw/2-2,y-size/2-1,x+tw/2+2,y+size/2+1];if(taken.some(t=>box[0]<t[2]&&box[2]>t[0]&&box[1]<t[3]&&box[3]>t[1]))continue;taken.push(box);
      g.lineWidth=3;g.strokeStyle='#0009';g.strokeText(s.name,x,y);g.fillStyle='#fff';g.fillText(s.name,x,y)}
    if(target){g.setLineDash([6,5]);g.lineWidth=2;for(const m of marks){g.strokeStyle=m.color;g.beginPath();g.moveTo(sx(mx(m.lon)),sy(my(m.lat)));g.lineTo(sx(mx(target.lon)),sy(my(target.lat)));g.stroke()}g.setLineDash([])}
    for(const m of marks)marker(m.lat,m.lon,m.color,m.label);
    if(target){const x=sx(mx(target.lon)),y=sy(my(target.lat));g.fillStyle='#fff';g.beginPath();g.arc(x,y,13,0,7);g.fill();g.fillStyle='#111';g.font='15px system-ui';g.fillText('★',x,y+1)}
    if(pin)marker(pin[0],pin[1],'#ff4d5e','●')}

  // one finger drags, two fingers zoom, a tap drops the pin
  const at=new Map();let moved=0,multi=false;
  const xy=e=>{const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  canvas.onpointerdown=e=>{e.preventDefault();canvas.setPointerCapture?.(e.pointerId);if(!at.size){moved=0;multi=false}else multi=true;at.set(e.pointerId,xy(e))};
  canvas.onpointermove=e=>{const was=at.get(e.pointerId);if(!was)return;const now=xy(e);
    if(at.size===1){moved+=Math.hypot(now[0]-was[0],now[1]-was[1]);cx-=(now[0]-was[0])/k;cy-=(now[1]-was[1])/k;clamp();redraw()}
    else{const other=[...at].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(was[0]-other[0],was[1]-other[1]),after=Math.hypot(now[0]-other[0],now[1]-other[1]);
      cx-=(now[0]-was[0])/2/k;cy-=(now[1]-was[1])/2/k;if(before>8)zoom(after/before,(now[0]+other[0])/2,(now[1]+other[1])/2);else{clamp();redraw()}}
    at.set(e.pointerId,now)};
  canvas.onpointerup=e=>{if(!at.has(e.pointerId))return;const[px,py]=xy(e);at.delete(e.pointerId);
    if(at.size||multi||moved>9||!onPick||target)return;const x=cx+(px-W/2)/k,y=cy+(py-H/2)/k;if(x<0||x>1||y<0||y>1)return;
    pin=[unY(y),unX(x)];beep(660,.05);redraw();onPick(pin)};
  canvas.onpointercancel=e=>at.delete(e.pointerId);
  canvas.onwheel=e=>{e.preventDefault();const[px,py]=xy(e);zoom(e.deltaY<0?1.3:1/1.3,px,py)};
  const watch=new ResizeObserver(size);watch.observe(el);
  return{el,
    get pin(){return pin},
    show(t,list){target=t;marks=list;pin=null;fitted=false;if(W){fit();redraw()}},
    stop(){watch.disconnect();cancelAnimationFrame(pending)}};
}

function mount(root,mode,net){
  const page='#game/geo-guess',online=mode==='online',rid=online?net.room||'':'';
  let dead=false,level='medium',pack='world',people=2,teams=false,rounds=5,map=null,clock=null,full=null;
  const timers=new Set();
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!dead)fn()},ms);timers.add(t);return t};
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const clearAll=()=>{timers.forEach(clearTimeout);timers.clear();clearInterval(clock);clock=null;map?.stop();map=null;full?.remove();full=null};
  const pick=(list,cur,set)=>{const row=h('div.geo-pick');const draw=()=>row.replaceChildren(...list.map(([v,t])=>h('button'+(v===cur?'.on':''),{type:'button',onclick:()=>{cur=v;set(v);draw()}},t)));draw();return row};
  const PACKS=[['world','🌍 Whole world'],['pk','🇵🇰 Pakistan only']];

  function photo(url,onBroken){
    const img=h('img',{alt:'Where is this?',referrerPolicy:'no-referrer'}),box=h('div.geo-photo',null,img,h('span',null,'Tap photo to zoom'));
    let tries=0;img.onerror=()=>{if(dead)return;if(++tries<3)return void later(()=>{img.src=url+(url.includes('?')?'&':'?')+'r='+tries},900*tries);
      if(onBroken)onBroken();else box.replaceChildren(h('div.mute',null,"The photo didn't load. Check your internet."),h('button.ghost',{type:'button',onclick:()=>{tries=0;box.replaceChildren(img);img.src=url}},'Try again'))};
    img.onclick=()=>{full?.remove();const big=h('img',{src:img.src,alt:'',referrerPolicy:'no-referrer'});
      full=h('div.geo-full',{onclick:()=>{full.classList.toggle('big')}},big,h('button',{type:'button',onclick:e=>{e.stopPropagation();full.remove();full=null}},'✕ Close'));document.body.append(full)};
    img.src=url;return box}
  const preload=i=>{const p=place(i);if(p){const im=new Image();im.referrerPolicy='no-referrer';im.src=p.img}};

  // the round screen: photo, map and whatever buttons the mode wants
  function board({backLink,extra,p,title,onBroken,onGuess}){
    full?.remove();full=null;map?.stop();
    const head=h('b',null,title),time=h('div.geo-time'),who=h('div.geo-who'),say=h('div.geo-say',{role:'status'}),under=h('div',{style:'display:grid;gap:8px'});
    const go=h('button.btn',{type:'button',disabled:true,onclick:()=>{if(!map.pin)return;go.disabled=true;onGuess(map.pin)}},'Drop a pin on the map');
    map=makeMap(()=>{go.disabled=false;go.textContent='Guess here'});
    const shot=photo(p.img,onBroken),actions=h('div',{style:'display:grid;gap:8px'},go);
    root.replaceChildren(h('div.geo',null,h('div.geo-head',null,backLink,head,h('div',{style:'display:flex;gap:8px;align-items:center'},extra,time)),who,shot,map.el,say,actions,under));
    scrollTo(0,0);
    return{say:t=>say.textContent=t,who:list=>who.replaceChildren(...list.map(([text,color])=>{const s=h('span',null,text);s.style.setProperty('--c',color);return s})),
      time(secs){time.textContent=secs==null?'':Math.max(0,secs)+'s';time.classList.toggle('low',secs!=null&&secs<=10)},
      locked(text){actions.replaceChildren(h('div.geo-say',null,text))},
      // show the answer and everybody's pins on the same map
      reveal(rows,buttons){
        time.textContent='';full?.remove();full=null;
        map.show(p,rows.filter(r=>r.pin).map(r=>({lat:r.pin[0],lon:r.pin[1],color:r.color,label:r.letter})));
        shot.style.height='18vh';shot.style.minHeight='110px';
        const list=h('div.geo-rows',null,[...rows].sort((a,b)=>b.pts-a.pts).map(r=>{const row=h('div',null,h('i'),h('span',null,r.name+' ',h('small',null,r.pin?fmtKm(r.km):'no guess')),h('b',null,'+'+r.pts.toLocaleString(),r.bonus?h('small',null,' ⚡'+r.bonus.toLocaleString()):null));row.style.setProperty('--c',r.color);return row}));
        say.replaceChildren(h('div.geo-name',null,h('b',null,p.name),p.country,h('br'),h('a',{href:fileLink(p.img),target:'_blank',rel:'noopener'},'Photo: Wikimedia')));
        actions.replaceChildren(...buttons);under.replaceChildren(list)}}}

  const totals=(rows,title)=>h('div.geo-rows',null,title?h('div',{style:'justify-content:center'},title):null,[...rows].sort((a,b)=>b.total-a.total).map((r,i)=>{const row=h('div',null,h('i'),h('span',null,(i+1)+'. '+r.name),h('b',null,r.total.toLocaleString()));row.style.setProperty('--c',r.color);return row}));
  const letter=(name,i)=>/^(P\d|Bot \d)$/.test(name)?name.replace(/\D/g,''):name==='You'?'Y':(name[0]||String(i+1)).toUpperCase();

  // ----- bots and pass the phone -----
  function setup(){
    clearAll();
    root.replaceChildren(back('Geo Guess',page),h('h2',{style:'margin:14px 0'},mode==='bots'?'Play the bots':'Pass the phone'),
      h('div.box',null,h('b',null,'Places'),pick(PACKS,pack,v=>pack=v),
        mode==='bots'?h('b',null,'Bot level'):h('b',null,'How many players?'),
        mode==='bots'?pick([['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v):pick([[2,'2'],[3,'3'],[4,'4']],people,v=>people=v),
        mode==='local'?pick([[false,'Everyone for themselves'],[true,'2 vs 2 (4 players)']],teams,v=>teams=v):null,
        h('b',null,'Rounds'),pick(LENGTHS,rounds,v=>rounds=v),
        h('div.mute',null,'Closer pin = more points, and guessing fast adds a ⚡ speed bonus.'),
        h('button.btn',{type:'button',onclick:solo},'Start')))}

  function solo(){
    clearAll();
    const local=mode==='local',teamed=local&&teams,n=local?(teamed?4:people):3;
    const names=Array.from({length:n},(_,i)=>local?'P'+(i+1):i?'Bot '+i:'You'),colors=names.map((_,i)=>teamed?COL[i%2]:COL[i]),total=names.map(()=>0);
    const deck=shuffled(pack),length=rounds;let round=0,next=0,lefts=[];

    function turn(who,p,guesses){
      const humans=local?n:1;
      if(who>=humans){ // bots guess once the person has
        for(let i=humans;i<n;i++){guesses[i]=botGuess(p,level);lefts[i]=Math.random()*({easy:40,medium:50,hard:60}[level])}return answer(p,guesses)}
      let end=0;
      const begin=()=>{
        clearInterval(clock);
        const b=board({backLink:back('Geo Guess',page),extra:h('button.ghost',{type:'button',onclick:setup},'Menu'),p,title:'Round '+(round+1)+'/'+length,
          onBroken:()=>{clearInterval(clock);if(next<deck.length){const fresh=place(deck[next++]);turn(0,fresh,[])}},
          onGuess:pin=>{clearInterval(clock);guesses[who]=pin;lefts[who]=(end-Date.now())/1000;turn(who+1,p,guesses)}});
        b.who(names.map((nm,i)=>[nm+': '+total[i].toLocaleString(),colors[i]]));
        if(local)b.say(names[who]+', your turn'+(teamed?' ('+TEAM[who%2]+' team)':''));
        end=Date.now()+SECS*1000;b.time(SECS);clock=setInterval(()=>{const left=Math.ceil((end-Date.now())/1000);b.time(left);if(left<=0){clearInterval(clock);guesses[who]=map.pin;lefts[who]=0;turn(who+1,p,guesses)}},250)};
      if(!local)return begin();
      clearInterval(clock);full?.remove();full=null;map?.stop();map=null;
      root.replaceChildren(h('div.geo',null,h('div.geo-head',null,back('Geo Guess',page),h('b',null,'Round '+(round+1)+'/'+length),h('span')),
        h('div.box.geo-pass',null,h('h2',null,'Pass to '+names[who]),h('div.mute',null,'No peeking at other people’s pins.'),h('button.btn',{type:'button',onclick:begin},"I'm "+names[who]+', show me'))));scrollTo(0,0)}

    function answer(p,guesses){
      clearInterval(clock);
      const rows=names.map((nm,i)=>{const pin=guesses[i]||null,d=pin?km(pin[0],pin[1],p.lat,p.lon):null,base=pin?score(d):0,bonus=speedBonus(base,lefts[i]||0),pts=base+bonus;total[i]+=pts;return{name:nm,color:colors[i],letter:letter(nm,i),pin,km:d,pts,bonus}});lefts=[];
      const b=board({backLink:back('Geo Guess',page),extra:null,p,title:'Round '+(round+1)+'/'+length,onGuess(){}});
      beep(rows[0].pts>3000?900:420,.2);
      b.who(names.map((nm,i)=>[nm+': '+total[i].toLocaleString(),colors[i]]));
      b.reveal(rows,[h('button.btn',{type:'button',onclick:()=>{if(++round>=length)return end();turn(0,place(deck[next++]),[])}},round+1>=length?'See who won':'Next photo')])}

    function end(){
      clearAll();
      let title;
      if(teamed){const a=total[0]+total[2],b=total[1]+total[3];title=a===b?"It's a draw!":TEAM[a>b?0:1]+' team wins! ('+Math.max(a,b).toLocaleString()+' to '+Math.min(a,b).toLocaleString()+')'}
      else{const best=Math.max(...total),top=names.filter((_,i)=>total[i]===best);title=top.length>1?"It's a tie!":top[0]==='You'?'You win! 🎉':top[0]+' wins! 🎉'}
      root.replaceChildren(h('div.geo',null,h('h2',{style:'text-align:center'},title),totals(names.map((nm,i)=>({name:nm,color:colors[i],total:total[i]}))),
        h('button.btn',{type:'button',onclick:solo},'Play again'),h('button.ghost',{type:'button',onclick:setup},'Change settings'),back('Geo Guess',page)));scrollTo(0,0);beep(900,.3)}

    turn(0,place(deck[next++]),[]);if(deck[next]!==undefined)preload(deck[next])}

  // ----- online -----
  const go=id=>{location.hash='game/geo-guess/online/'+id};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online Geo Guess isn't set up in the database yet.":"Couldn't connect. Try again.";
  let room=null,shown='',view=null,poll=null,channel=null,syncing=false,again=false,endsAt=0,ticked=0;
  const lost=text=>{clearAll();shown='lost';root.replaceChildren(back('Lobby',page+'/online'),h('div.box',null,text))};

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('Geo Guess',page),h('h2',{style:'margin:14px 0'},'Geo Guess party'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'1v1, free for all with up to 8, or two teams.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'geo_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'geo_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'Highest score wins 35 coins and a point.'));
    const{data,error}=await net.sb.from('geo_rooms').select('id,code,status,host,players,invited').neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  const sentTo=new Set();
  function waiting(){
    clearAll();const note=h('div.mute',{role:'status'}),host=room.host===net.me,k=room.players.length;
    const invite=f=>h('button.ghost',{type:'button',disabled:sentTo.has(f.id),onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🌍 Play Geo Guess with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name;if(!error)sentTo.add(f.id)}},(sentTo.has(f.id)?'Sent to ':'Invite ')+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby',page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/8)'),room.players.map((u,i)=>h('div',null,(u===net.me?'You':net.people()[u]?.display_name||'Friend')+(u===room.host?' · host':'')+(teams&&k>=4&&host?' · '+TEAM[i%2]+' team':'')))),
      host?h('div.box',null,h('b',null,'Places'),pick(PACKS,pack,v=>pack=v),h('b',null,'Rounds'),pick(LENGTHS,rounds,v=>rounds=v),
        k>=4?h('button.ghost',{type:'button',onclick:()=>{teams=!teams;waiting()}},teams?'Mode: two teams (tap to change)':'Mode: everyone for themselves (tap to change)'):null,
        h('button.btn',{type:'button',disabled:k<2,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('geo_start',{rid:room.id,pack,teams:teams&&k>=4,rounds});if(error&&!dead)note.textContent=problem(error);sync()}},k<2?'Waiting for someone to join…':'Start game')):h('div.box',null,h('div.mute',null,'Waiting for the host to start.')),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('geo_leave',{rid:room.id});location.hash=page+'/online'}},host?'Close room':'Leave room'),
      !host||room.invited||k>=8?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  function update(){
    const seats=room.seats,me=seats.indexOf(net.me);
    const names=seats.map((u,i)=>i===me?'You':net.people()[u]?.display_name||'Friend'),colors=seats.map((_,i)=>room.teams?COL[i%2]:COL[i%8]);
    endsAt=performance.now()+room.in_ms;
    const chips=()=>names.map((nm,i)=>[nm+': '+room.scores[i].toLocaleString()+(room.quit.includes(i)?' (left)':room.phase==='guess'&&room.guessed.includes(i)?' ✓':''),colors[i]]);
    const leave=()=>{let armed=false;const b=h('button.ghost.bad',{type:'button',onclick:async()=>{if(!armed){armed=true;b.textContent='Sure?';return}await net.sb.rpc('geo_leave',{rid:room.id});location.hash=page+'/online'}},'Leave');return b};
    const title='Round '+(room.round+1)+'/'+room.rounds;

    if(room.status==='done'){
      const k='done:'+room.next_room;if(shown===k)return;shown=k;clearAll();
      const won=room.winners.includes(room.teams?me%2:me)&&!room.quit.includes(me);
      let head='Game closed.';
      if(room.winners.length){
        if(room.teams)head=room.winners.length>1?"It's a draw!":TEAM[room.winners[0]]+' team wins!';
        else head=won?(room.winners.length>1?'You tied for first! 🎉':'You win! 🎉'):room.winners.map(i=>names[i]).join(' and ')+(room.winners.length>1?' tied!':' wins!')}
      const note=h('div.mute',{style:'text-align:center'},won&&room.coins_paid?'+'+room.coins_paid+' coins and 1 point':'');
      root.replaceChildren(h('div.geo',null,h('h2',{style:'text-align:center'},head),totals(names.map((nm,i)=>({name:nm,color:colors[i],total:room.scores[i]}))),note,
        h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('geo_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'),
        h('div.mute',{style:'text-align:center'},'Photos you saw:'),
        h('div.geo-rows',null,room.results.map(r=>{const p=place(r.place);return h('div',null,h('span',null,p.name+' ',h('small',null,p.country)),h('a',{href:fileLink(p.img),target:'_blank',rel:'noopener'},'📷'))})),
        back('Lobby',page+'/online')));
      scrollTo(0,0);if(won)beep(900,.3);return}

    const key=room.round+':'+room.phase;
    if(room.phase==='guess'){
      if(shown!==key){shown=key;const rnd=room.round,p=place(room.place);
        let saved=null;try{saved=JSON.parse(sessionStorage.getItem('ibi-geo-'+room.id+':'+rnd))}catch{}
        view=board({backLink:back('Lobby',page+'/online'),extra:leave(),p,title,onGuess:async pin=>{
          try{sessionStorage.setItem('ibi-geo-'+room.id+':'+rnd,JSON.stringify(pin))}catch{}
          view.locked('Locked in. Waiting for the others…');
          const{error}=await net.sb.rpc('geo_guess',{rid:room.id,rnd,lat:pin[0],lon:pin[1]});if(dead)return;
          if(error){view.say(problem(error));shown='';}sync()}});
        if(room.next_place!=null)preload(room.next_place);
        if(saved&&room.guessed.includes(me))view.locked('Locked in. Waiting for the others…')}
      if(room.guessed.includes(me))view.locked('Locked in. Waiting for the others…');
      view.who(chips());
      return}
    if(shown!==key){const res=room.results[room.round],p=place(res.place);
      const rows=seats.map((_,i)=>{const g=res.g[i];return{name:names[i],color:colors[i],letter:letter(names[i],i),pin:g?[g[0],g[1]]:null,km:g?g[2]:null,pts:g?g[3]:0,bonus:g?g[4]:0}});
      if(shown!==room.round+':guess'||!view){view=board({backLink:back('Lobby',page+'/online'),extra:leave(),p,title,onGuess(){}})}
      shown=key;
      const skip=room.host===net.me||room.quit.includes(seats.indexOf(room.host));
      const next=h('button.btn',{type:'button',disabled:!skip,onclick:async e=>{e.currentTarget.disabled=true;await net.sb.rpc('geo_tick',{rid:room.id,rnd:room.round,skip:true});sync()}},
        skip?(room.round+1>=room.rounds?'See who won':'Next photo'):'Next one is coming up…');
      view.reveal(rows,[next]);
      beep(me>=0&&rows[me]?.pts>3000?900:420,.2)}
    view.who(chips())}

  // counts down, and asks the server to move on when a clock has run out
  function tick(){
    if(dead||room?.status!=='playing'||!view)return;
    const left=Math.ceil((endsAt-performance.now())/1000),now=performance.now();
    if(room.phase==='guess'){view.time(left);
      const me=room.seats.indexOf(net.me);
      // out of time with a pin already down: send it
      if(left<=0&&map?.pin&&!room.guessed.includes(me)&&ticked<now-1000){ticked=now;net.sb.rpc('geo_guess',{rid:room.id,rnd:room.round,lat:map.pin[0],lon:map.pin[1]}).then(()=>sync());return}}
    if((room.phase==='guess'?left<=-2.5:left<=-.5)&&ticked<now-2000){ticked=now;net.sb.rpc('geo_tick',{rid:room.id,rnd:room.round,skip:false}).then(()=>sync())}}

  async function sync(){
    if(dead||shown==='lost')return;if(syncing){again=true;return}syncing=true;
    try{
      const{data,error}=await net.sb.rpc('geo_state',{rid});if(dead)return;
      if(error){if(!shown)lost(problem(error));return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('geo_join',{room_code:data.code});if(r.error)lost(problem(r.error));else again=true;return}
        const k='wait:'+data.players.join();if(shown!==k){shown=k;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      if(!clock)clock=setInterval(tick,250);
      update();
    }finally{syncing=false;if(again){again=false;sync()}}}

  async function startOnline(){
    if(!rid)return lobby();
    if(rid.startsWith('join-')){const{data,error}=await net.sb.rpc('geo_join',{room_code:rid.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#game/geo-guess/online/'+data)}
    channel=net.sb.channel('geo-'+rid).on('postgres_changes',{event:'*',schema:'public',table:'geo_rooms',filter:'id=eq.'+rid},()=>sync()).subscribe();
    poll=setInterval(()=>{if(!document.hidden)sync()},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;clearAll();clearInterval(poll);if(channel)net.sb.removeChannel(channel)};
}
window.IbiGeo={mount,km,score,speedBonus};
})();
