// Ibi's Arcade: Mini Golf. Drag back and let go. Fewest strokes wins. Bots, one phone, and online for 2 to 4.
(()=>{
const W=10,H=16,BR=.22,CUP=.36,MAX=8,VMAX=15,STEP=1/240;
// walls/sand/water are [x,y,width,height], bumpers [x,y,radius], slopes [x,y,width,height,pushX,pushY]
const HOLES=[
  {name:'Warm up',tee:[5,14],cup:[5,3],walls:[[0,8,3,.5],[7,8,3,.5]]},
  {name:'Round the wall',tee:[2,14],cup:[2,2.5],walls:[[0,8,7,.6]],sand:[[7.2,2,2.3,2.2]]},
  {name:'Pinball',tee:[5,14],cup:[5,2.5],bumpers:[[5,9,.8],[3,6.5,.6],[7,6.5,.6],[5,4.6,.45]]},
  {name:'The pond',tee:[5,14],cup:[5,2.5],water:[[2.2,6,5.6,3.6]],sand:[[0,4,2.2,1.6],[7.8,4,2.2,1.6]]},
  {name:'Zig zag',tee:[1.5,14.3],cup:[8.5,2],walls:[[0,11,7,.5],[3,7,7,.5],[0,3.8,6.5,.5]]},
  {name:'Uphill',tee:[5,14],cup:[5,2.6],slopes:[[0,6,10,4,0,3.4]],walls:[[3.4,4.2,3.2,.45]]},
  {name:'Sand trap',tee:[5,14.3],cup:[5,4],sand:[[2.5,2,5,1],[2.5,5,5,1.4],[2.5,3,1,2],[6.5,3,1,2]],bumpers:[[2.4,9,.55],[7.6,9,.55]]},
  {name:'The funnel',tee:[5,14],cup:[5,2.2],walls:[[0,9,3.9,.5],[6.1,9,3.9,.5],[3.2,5.2,3.6,.5]],water:[[0,0,2.2,3.4],[7.8,0,2.2,3.4]]},
  {name:'Grand finale',tee:[8.5,14.3],cup:[1.6,1.8],walls:[[3,11.6,7,.45],[0,8.2,6,.45],[4.6,3.2,.45,3]],water:[[7.6,4,2.4,2.4]],slopes:[[0,8.65,3,2.9,2.5,0]],bumpers:[[2.8,4.6,.55],[7,1.8,.5]]}];
const inside=(x,y,[rx,ry,rw,rh])=>x>=rx&&x<=rx+rw&&y>=ry&&y<=ry+rh;

// one step of the ball. returns what happened: 'sunk', 'water', 'stop', 'hit' or nothing
function tick(b,hole){
  let out,speed=Math.hypot(b.vx,b.vy);
  const sand=(hole.sand||[]).some(r=>inside(b.x,b.y,r));
  const slope=(hole.slopes||[]).find(r=>inside(b.x,b.y,r));
  if(slope){b.vx+=slope[4]*STEP;b.vy+=slope[5]*STEP}
  const slow=(speed*.75+1.7)*(sand?4.5:1)*STEP,now=Math.hypot(b.vx,b.vy),k=now>slow?(now-slow)/now:0;
  b.vx*=k;b.vy*=k;b.x+=b.vx*STEP;b.y+=b.vy*STEP;b.t+=STEP;
  const bounce=(nx,ny,depth,power,min)=>{b.x+=nx*depth;b.y+=ny*depth;const d=b.vx*nx+b.vy*ny;if(d<0){
    b.vx-=(1+power)*d*nx;b.vy-=(1+power)*d*ny;if(min){const v=b.vx*nx+b.vy*ny;if(v<min){b.vx+=(min-v)*nx;b.vy+=(min-v)*ny}}if(-d>1)out='hit'}};
  if(b.x<BR)bounce(1,0,BR-b.x,.8);if(b.x>W-BR)bounce(-1,0,b.x-W+BR,.8);
  if(b.y<BR)bounce(0,1,BR-b.y,.8);if(b.y>H-BR)bounce(0,-1,b.y-H+BR,.8);
  for(const[x,y,w,h]of hole.walls||[]){
    const cx=Math.max(x,Math.min(x+w,b.x)),cy=Math.max(y,Math.min(y+h,b.y)),dx=b.x-cx,dy=b.y-cy,d=Math.hypot(dx,dy);
    if(d<BR&&d>0)bounce(dx/d,dy/d,BR-d,.8)}
  for(const[x,y,r]of hole.bumpers||[]){const dx=b.x-x,dy=b.y-y,d=Math.hypot(dx,dy);if(d<r+BR&&d>0)bounce(dx/d,dy/d,r+BR-d,1,4)}
  speed=Math.hypot(b.vx,b.vy);
  if((hole.water||[]).some(r=>inside(b.x,b.y,r)))return'water';
  const cx=hole.cup[0]-b.x,cy=hole.cup[1]-b.y,cd=Math.hypot(cx,cy);
  if(cd<CUP){if(cd<.3&&speed<6.5)return'sunk';b.vx+=cx*30*STEP;b.vy+=cy*30*STEP} // the lip pulls a little
  if((speed<.12&&!slope)||b.t>12)return'stop';
  return out}
const start=(from,vx,vy)=>({x:from[0],y:from[1],vx,vy,t:0});
// plays a whole shot in one go
function roll(hole,from,vx,vy){
  const b=start(from,vx,vy);
  for(;;){const r=tick(b,hole);
    if(r==='sunk')return{x:hole.cup[0],y:hole.cup[1],sunk:true,water:false};
    if(r==='water')return{x:from[0],y:from[1],sunk:false,water:true};
    if(r==='stop')return{x:b.x,y:b.y,sunk:false,water:false}}}
const velocity=(angle,power)=>[Math.cos(angle)*VMAX*power,Math.sin(angle)*VMAX*power];

// walking distance to the cup from every square, so bots go round walls and not into them
const fields=new WeakMap();
function field(hole){
  let f=fields.get(hole);if(f)return f;
  const C=4,cols=W*C,rows=H*C,dist=new Float32Array(cols*rows).fill(1e9),cost=new Float32Array(cols*rows);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=(i+.5)/C,y=(j+.5)/C;
    const blocked=(hole.water||[]).some(r=>inside(x,y,r))||(hole.walls||[]).some(([a,b,w,h])=>inside(x,y,[a-.15,b-.15,w+.3,h+.3]))||(hole.bumpers||[]).some(([a,b,r])=>Math.hypot(x-a,y-b)<r);
    cost[j*cols+i]=blocked?0:(hole.sand||[]).some(r=>inside(x,y,r))?2.5:1}
  const cup=(hole.cup[1]*C|0)*cols+(hole.cup[0]*C|0);dist[cup]=0;const open=[cup];
  while(open.length){
    let best=0;for(let q=1;q<open.length;q++)if(dist[open[q]]<dist[open[best]])best=q;
    const at=open.splice(best,1)[0],i=at%cols,j=at/cols|0;
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const a=i+di,b=j+dj;if((!di&&!dj)||a<0||b<0||a>=cols||b>=rows)continue;
      const to=b*cols+a;if(!cost[to])continue;
      const d=dist[at]+(di&&dj?1.414:1)*cost[to]/C;if(d<dist[to]){if(dist[to]===1e9)open.push(to);dist[to]=d}}}
  f=(x,y)=>dist[(Math.min(rows-1,y*C|0))*cols+Math.min(cols-1,x*C|0)];
  fields.set(hole,f);return f}
const BOT={easy:{tries:30,aim:.14,pow:.14},medium:{tries:110,aim:.05,pow:.06},hard:{tries:220,aim:.018,pow:.025}};
function botShot(level,hole,from,rnd=Math.random){
  const L=BOT[level],f=field(hole),toCup=Math.atan2(hole.cup[1]-from[1],hole.cup[0]-from[0]);
  let best=null,score=1e18;
  for(let i=0;i<L.tries;i++){
    const angle=i%4===0?toCup+(rnd()-.5)*.3:rnd()*Math.PI*2,power=.12+rnd()*.88;
    const r=roll(hole,from,...velocity(angle,power));
    const s=r.sunk?-10+power:r.water?1e6:f(r.x,r.y)+Math.hypot(r.x-hole.cup[0],r.y-hole.cup[1])*.05;
    if(s<score){score=s;best=[angle,power]}}
  return[best[0]+(rnd()-.5)*2*L.aim,Math.max(.08,Math.min(1,best[1]*(1+(rnd()-.5)*2*L.pow)))]}

if(typeof module!=='undefined'){module.exports={W,H,HOLES,MAX,roll,velocity,botShot,tick};return}

const S=window.IbiShell,{h,beep,COL}=S;
const style=document.createElement('style');style.textContent=`
.gf{display:grid;gap:6px;justify-items:center}
.gf canvas{display:block;border-radius:16px;touch-action:none;max-width:100%}
.gf-hole{font-weight:800;font-size:13px;line-height:18px;min-height:18px;color:#bbc}
.gf-card{border-collapse:collapse;margin:0 auto;font-size:12px}
.gf-card td,.gf-card th{padding:3px 7px;border-bottom:1px solid #ffffff14;text-align:center}
body:has(.gf canvas) .em-btn{bottom:auto;top:166px;right:16px;width:38px;height:38px;font-size:19px}
`;document.head.append(style);
const scorecard=(names,card,shown)=>h('table.gf-card',null,
  h('tr',null,h('th',null,'Hole'),names.map((n,i)=>{const c=h('th',null,n.slice(0,7));c.style.color=COL[i];return c})),
  Array.from({length:shown},(_,r)=>h('tr',null,h('td',null,String(r+1)),names.map((_,i)=>h('td',null,String(card[i]?.[r]??'–'))))),
  h('tr',null,h('th',null,'Total'),names.map((_,i)=>h('th',null,String((card[i]||[]).reduce((a,b)=>a+b,0))))));

// the course on screen. view() gives {hole, balls:[{x,y,s,done,out}], turn, canShoot}
function course(view,onShot,cleanup){
  const canvas=h('canvas',{ariaLabel:'Mini golf course'}),title=h('div.gf-hole'),el=h('div.gf',null,title,canvas),g=canvas.getContext('2d');
  let k=30,drag=null,anim=null,raf=0,alive=true;
  function size(){// whatever is left between the top of the course and the bar at the bottom
    const w=Math.min(el.clientWidth||Math.min(innerWidth-28,460),460),hh=Math.max(320,innerHeight-(canvas.getBoundingClientRect().top+scrollY)-74);
    k=Math.min(w/W,hh/H);const r=devicePixelRatio||1;
    canvas.style.width=W*k+'px';canvas.style.height=H*k+'px';canvas.width=Math.round(W*k*r);canvas.height=Math.round(H*k*r);g.setTransform(r*k,0,0,r*k,0,0)}
  const at=e=>{const r=canvas.getBoundingClientRect();return[(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H]};
  canvas.onpointerdown=e=>{if(anim||!view().canShoot)return;e.preventDefault();canvas.setPointerCapture(e.pointerId);drag={from:at(e),to:at(e)}};
  canvas.onpointermove=e=>{if(drag)drag.to=at(e)};
  canvas.onpointercancel=()=>drag=null;
  const pull=()=>{const dx=drag.from[0]-drag.to[0],dy=drag.from[1]-drag.to[1],power=Math.min(1,Math.hypot(dx,dy)/4.2);return{angle:Math.atan2(dy,dx),power}};
  canvas.onpointerup=()=>{if(!drag)return;const{angle,power}=pull();drag=null;if(power<.06||!view().canShoot||anim)return;onShot(...velocity(angle,power))};

  const disc=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
  const box=(x,y,w,hh,r,f)=>{g.fillStyle=f;g.beginPath();g.roundRect(x,y,w,hh,r);g.fill()};
  function paint(now){
    if(!alive)return;raf=requestAnimationFrame(paint);
    if(anim){
      let n=Math.min(240,Math.round((now-anim.last)/1000/STEP));anim.last=now;
      while(n-->0&&anim){const r=tick(anim.ball,anim.hole);
        if(r==='hit')beep(260,.04,'square');
        if(r==='sunk'){beep(880,.18);finish()}else if(r==='water'){beep(120,.3,'sawtooth');finish()}else if(r==='stop')finish()}}
    const v=view(),hole=anim?anim.hole:HOLES[v.hole];if(!hole)return;
    const t=now/1000;
    box(0,0,W,H,0,'#2f8f4e');for(let i=0;i<H;i+=2)box(0,i,W,1,0,'#32985380');
    for(const[x,y,w,hh,px,py]of hole.slopes||[]){box(x,y,w,hh,.2,'#ffffff14');g.strokeStyle='#ffffff66';g.lineWidth=.1;
      const a=Math.atan2(py,px);for(let i=x+1;i<x+w;i+=2)for(let j=y+1;j<y+hh;j+=1.6){const o=(t*1.2%1)-.5,cx=i+Math.cos(a)*o*.7,cy=j+Math.sin(a)*o*.7;
        g.beginPath();g.moveTo(cx-Math.cos(a-.7)*.35,cy-Math.sin(a-.7)*.35);g.lineTo(cx,cy);g.lineTo(cx-Math.cos(a+.7)*.35,cy-Math.sin(a+.7)*.35);g.stroke()}}
    for(const[x,y,w,hh]of hole.sand||[]){box(x,y,w,hh,.45,'#e4c778');for(let i=0;i<w*hh*4;i++)disc(x+(i*.618%1)*w,y+(i*.377%1)*hh,.04,'#b89a50')}
    for(const[x,y,w,hh]of hole.water||[]){box(x,y,w,hh,.45,'#2a7fd4');g.strokeStyle='#ffffff55';g.lineWidth=.08;
      for(let j=y+.5;j<y+hh;j+=.9){g.beginPath();for(let i=x+.2;i<x+w-.2;i+=.2){const yy=j+Math.sin(i*3+t*2+j)*.1;i===x+.2?g.moveTo(i,yy):g.lineTo(i,yy)}g.stroke()}}
    for(const[x,y,w,hh]of hole.walls||[]){box(x+.08,y+.14,w,hh,.12,'#00000040');box(x,y,w,hh,.12,'#c98d4b');box(x,y,w,.14,.07,'#f0bd7c')}
    for(const[x,y,r]of hole.bumpers||[]){disc(x+.08,y+.12,r,'#00000040');disc(x,y,r,'#ff5d8f');disc(x,y,r*.68,'#fff');disc(x,y,r*.4,'#ff5d8f')}
    const[cx,cy]=hole.cup;disc(cx,cy,CUP,'#0c2416');g.strokeStyle='#eee';g.lineWidth=.08;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx,cy-1.4);g.stroke();
    g.fillStyle='#ff4d5e';g.beginPath();g.moveTo(cx,cy-1.4);g.lineTo(cx+.8,cy-1.15+Math.sin(t*4)*.05);g.lineTo(cx,cy-.9);g.fill();
    g.strokeStyle='#ffffff55';g.lineWidth=.06;g.beginPath();g.arc(hole.tee[0],hole.tee[1],.55,0,7);g.stroke();
    const ball=(x,y,i,faded)=>{g.globalAlpha=faded?.45:1;disc(x+.05,y+.09,BR,'#00000055');disc(x,y,BR,'#fff');disc(x,y,BR*.62,COL[i]);g.globalAlpha=1};
    const moving=anim?anim.seat:-1;
    v.balls.forEach((b,i)=>{if(i===moving||b.done||b.out||(anim&&anim.holeNo!==v.hole))return;ball(b.x,b.y,i,i!==v.turn)});
    if(anim)ball(anim.ball.x,anim.ball.y,anim.seat);
    else if(v.canShoot){const b=v.balls[v.turn];
      g.strokeStyle='#fff';g.lineWidth=.07;g.beginPath();g.arc(b.x,b.y,.42+Math.sin(t*5)*.06,0,7);g.stroke();
      if(drag){const{angle,power}=pull(),col=power>.75?'#ff4d5e':power>.45?'#ffd04f':'#fff';
        for(let i=1;i<=9;i++)disc(b.x+Math.cos(angle)*i*power*.42,b.y+Math.sin(angle)*i*power*.42,.1-i*.006,col);
        g.strokeStyle='#d9d9e3';g.lineWidth=.13;g.beginPath();g.moveTo(b.x-Math.cos(angle)*(.4+power),b.y-Math.sin(angle)*(.4+power));g.lineTo(b.x-Math.cos(angle)*(2+power),b.y-Math.sin(angle)*(2+power));g.stroke()}}
    title.textContent='Hole '+((anim?anim.holeNo:v.hole)+1)+' of '+v.count+' · '+hole.name}
  function finish(){const done=anim.done;anim=null;done?.()}
  requestAnimationFrame(()=>{if(alive){size();raf=requestAnimationFrame(paint)}});
  addEventListener('resize',size);
  cleanup(()=>{alive=false;cancelAnimationFrame(raf);removeEventListener('resize',size)});
  return{el,busy:()=>!!anim,
    play(holeNo,seat,from,vx,vy,done){drag=null;beep(200,.06,'square');anim={holeNo,hole:HOLES[holeNo],seat,ball:start(from,vx,vy),last:performance.now(),done}}}}

const nextSeat=(turn,n,skip)=>{for(let i=1;i<=n;i++){const s=(turn+i)%n;if(!skip(s))return s}return turn};

function solo(x){
  const{f,n,names,local,level,size:holes,later}=x;
  const total=names.map(()=>0),card=names.map(()=>[]);
  const v={hole:0,count:holes,turn:0,canShoot:false,balls:[]};
  const c=course(()=>v,(vx,vy)=>shoot(vx,vy),x.cleanup),table=h('div');
  f.area.replaceChildren(c.el,table);
  const human=i=>local||i===0;
  function status(){f.scores(total.map(t=>-t),v.turn);
    const b=v.balls[v.turn];f.say((names[v.turn]==='You'?'Your shot':names[v.turn]+"'s shot")+' · stroke '+(b.s+1))}
  function setHole(){
    const t=HOLES[v.hole].tee;v.balls=names.map(()=>({x:t[0],y:t[1],s:0,done:false}));v.turn=v.hole%n;table.replaceChildren();begin()}
  function begin(){
    status();v.canShoot=human(v.turn);
    if(!human(v.turn))later(()=>{const b=v.balls[v.turn],[a,p]=botShot(level,HOLES[v.hole],[b.x,b.y]);shoot(...velocity(a,p))},700)}
  function shoot(vx,vy){
    const b=v.balls[v.turn],seat=v.turn,from=[b.x,b.y],r=roll(HOLES[v.hole],from,vx,vy);
    v.canShoot=false;b.s++;f.say(names[seat]+'…');
    c.play(v.hole,seat,from,vx,vy,()=>{
      Object.assign(b,{x:r.x,y:r.y});
      let text='';
      if(r.sunk){b.done=true;text=b.s===1?'HOLE IN ONE! 🎉':names[seat]+' sank it in '+b.s}
      else{if(r.water){b.s++;text='Splash! +1 stroke'}if(b.s>=MAX){b.done=true;b.s=MAX;text=names[seat]+' picks up at '+MAX}}
      if(b.done){total[seat]+=b.s;card[seat].push(b.s)}
      f.scores(total.map(t=>-t),seat);if(text)f.say(text);
      if(v.balls.every(q=>q.done))return later(holeOver,1400);
      v.turn=nextSeat(seat,n,i=>v.balls[i].done);later(begin,text?1300:350)})}
  function holeOver(){
    table.replaceChildren(scorecard(names,card,v.hole+1));
    if(v.hole+1>=holes){f.say('Course done! Fewest strokes wins.');f.scores(total.map(t=>-t),-1);return x.over(total.map(t=>-t))}
    f.say('Hole done');later(()=>{v.hole++;setHole()},3500)}
  setHole()}

function online(x){
  const{f,me,names,end,nudge,later,sync,problem,net,room}=x;
  let seen=null,sending=false;
  const v={hole:0,count:9,turn:0,canShoot:false,balls:[]};
  const c=course(()=>v,async(vx,vy)=>{
    const r=room(),s=r.state,b=s.balls[me],res=roll(HOLES[s.hole],[b.x,b.y],vx,vy);
    if(sending||r.status!=='playing'||r.turn!==me)return;
    sending=true;v.canShoot=false;const n=s.n+1;seen=n;
    // show your own shot straight away, then tell everyone
    let landed=false,saved=false;const after=()=>{if(landed&&saved){sending=false;update()}};
    c.play(s.hole,me,[b.x,b.y],vx,vy,()=>{landed=true;after()});
    const{error}=await net.sb.rpc('golf_shot',{rid:r.id,n,vx,vy,x:res.x,y:res.y,sunk:res.sunk,water:res.water});
    if(x.gone())return;if(error){f.say(problem(error));seen=null}
    await sync();saved=true;after()},x.cleanup);
  const table=h('div');f.area.replaceChildren(c.el,table);
  function update(){
    const r=room(),s=r.state;v.count=r.size;
    if(seen===null)seen=s.n;
    // someone else's shot: roll it before showing where things ended up
    if(s.shot&&s.shot.n>seen&&!c.busy()){
      seen=s.shot.n;const q=s.shot;v.hole=q.hole;v.canShoot=false;v.turn=q.seat;
      f.say(names[q.seat]+' shoots…');
      return c.play(q.hole,q.seat,q.from,q.v[0],q.v[1],()=>update())}
    if(c.busy()||sending)return;
    v.hole=Math.min(s.hole,r.size-1);v.balls=s.balls.map((b,i)=>({...b,out:r.quit.includes(i)}));v.turn=r.turn;
    v.canShoot=r.status==='playing'&&r.turn===me&&!s.balls[me].done;
    f.scores(r.scores,r.status==='playing'?r.turn:-1,r.quit);
    const q=s.shot,note=!q?'':q.sunk?(q.s===1?'HOLE IN ONE! 🎉 · ':names[q.seat]+' sank it in '+q.s+' · '):q.water?'Splash! +1 · ':'';
    table.replaceChildren(...(s.hole>0||r.status==='done'?[scorecard(names,names.map((_,i)=>s.card[i]||[]),Math.min(r.size,s.hole+(r.status==='done'?1:0)))]:[]));
    if(r.status==='done'){f.say(note+'Game over');return end()}
    const secs=Math.max(0,Math.ceil(r.left_ms/1000));
    f.say(note+(r.turn===me?'Your shot':names[r.turn]+"'s shot")+(secs<=15?' · '+secs+'s':''));
    nudge()}
  return{update}}

const GOLF={id:'mini-golf',name:'Mini Golf',invite:'⛳',sizes:[[3,'3 holes'],[6,'6 holes'],[9,'9 holes']],size:6,sizeLabel:'Course',shown:v=>-v||0,solo,online,
  how:'Drag back anywhere and let go to putt, the further you pull the harder you hit. Fewest strokes wins. Water costs a stroke, '+MAX+' strokes max per hole.'};
window.IbiGolf={mount:(root,mode,net)=>S.mount(GOLF,root,mode,net)};
})();
