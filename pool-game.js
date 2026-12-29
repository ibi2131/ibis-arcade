// Ibi's Arcade: 8 Ball Pool screen (online, bots, same screen). Physics and rules live in pool-rules.js.
(()=>{
const P=window.IbiPoolRules;if(!P)return;
const{W,H,R}=P,M=34,PI=Math.PI;
const LIMIT=30;
const COLORS=['#f7f4ea','#f4c20d','#1f5fd0','#e0302f','#6a2ea8','#f4781f','#12884a','#8c1f2f','#141414'];
const colorOf=i=>COLORS[i>8?i-8:i];
const round=(v,k)=>Math.round(v*k)/k;

function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
let audio,lastSound=0;
function sound(kind,v=.5){try{audio||=new AudioContext();const t=audio.currentTime;if(t-lastSound<.025&&kind!=='pot')return;lastSound=t;
  const o=audio.createOscillator(),g=audio.createGain();o.type=kind==='ball'?'triangle':'sine';
  o.frequency.setValueAtTime(kind==='ball'?1500+v*500:kind==='rail'?170:kind==='cue'?620:kind==='win'?880:240,t);
  if(kind==='pot')o.frequency.exponentialRampToValueAtTime(70,t+.18);
  const len=kind==='pot'?.2:kind==='win'?.35:.05;
  g.gain.setValueAtTime(Math.max(.02,Math.min(.22,v*.22)),t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+len+.02)}catch{}}

const css=`
.pl{display:grid;gap:8px;margin:0 auto;max-width:760px;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.pl-head{display:flex;justify-content:space-between;gap:8px}
.pl-row{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.pl-p{min-width:0;background:var(--card);border:2px solid transparent;border-radius:12px;padding:7px 9px;transition:transform .35s var(--spring),border-color .2s}
.pl-p.on{border-color:var(--a);transform:scale(1.03)}
.pl-n{display:flex;gap:4px;font-weight:700;white-space:nowrap;overflow:hidden;font-size:.92rem}
.pl-n span{overflow:hidden;text-overflow:ellipsis}.pl-n span.now{color:var(--ok)}
.pl-g{display:flex;gap:3px;align-items:center;min-height:15px;font-size:11px;color:var(--mute)}
.pl-g i{width:12px;height:12px;border-radius:50%;background:var(--c);flex:none}
.pl-g i.st{background:linear-gradient(#fff 24%,var(--c) 24% 76%,#fff 76%)}
.pl-time{position:relative;height:16px;border-radius:8px;background:var(--card);overflow:hidden;font:700 11px/16px var(--disp);text-align:center}
.pl-time i{position:absolute;left:0;top:0;bottom:0;background:#2a9d74;transition:width .3s linear}.pl-time b{position:relative}
.pl-time.low i{background:#e0394b}
.pl-say{text-align:center;font-weight:700;min-height:1.4em;font-size:.95rem}
.pl-play{display:flex;gap:8px;justify-content:center;align-items:stretch}
.pl-side{width:46px;display:grid;grid-template-rows:auto 1fr auto auto;gap:8px;justify-items:center}
.pl-spin{width:42px;height:42px;border-radius:50%;border:0;padding:0;position:relative;background:radial-gradient(circle at 35% 30%,#fff,#cfcabb)}
.pl-spin i,.pl-pad i{position:absolute;width:9px;height:9px;margin:-4.5px;border-radius:50%;background:#e0302f;left:50%;top:50%;pointer-events:none}
.pl-power{position:relative;width:34px;min-height:120px;border-radius:17px;background:var(--rail);border:1px solid var(--line);touch-action:none;overflow:hidden;cursor:grab}
.pl-power b{position:absolute;left:0;right:0;top:0;height:0;background:linear-gradient(#2fd19a,#ffc21f 55%,#ff4d5e);background-size:100% var(--full)}
.pl-power u{position:absolute;left:3px;right:3px;top:3px;height:26px;border-radius:13px;background:#fff;text-decoration:none;display:grid;place-items:center;color:#222;font:800 11px var(--disp);box-shadow:0 2px 6px #0008}
.pl-power.off{opacity:.35;pointer-events:none}
.pl-nudge{width:42px;height:38px;border-radius:10px;background:var(--card);border:0;padding:0;font-weight:800;touch-action:none}
.pl-table{position:relative;line-height:0}
.pl-table canvas{touch-action:none;border-radius:18px;box-shadow:0 10px 26px #0007;max-width:100%}
.pl-pad{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;gap:10px;justify-items:center;background:#15161bee;border-radius:20px;padding:14px;line-height:1.3;z-index:5;width:190px;text-align:center;font-size:12px}
.pl-pad div{position:relative;width:130px;height:130px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#cfcabb);touch-action:none}
.pl-pad div i{width:20px;height:20px;margin:-10px}
.pl-over{display:grid;gap:8px;text-align:center}
.pl-lv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pl-lv.two{grid-template-columns:1fr 1fr}
.pl-lv button{background:var(--rail);border:2px solid transparent;border-radius:12px;padding:12px 0;font-weight:700}
.pl-lv button.on{border-color:var(--a)}
@media(max-width:619px){body:has(.pl-play) .em-btn{top:calc(9px + env(safe-area-inset-top,0px));bottom:auto;right:auto;left:calc(50% - 20px);width:40px;height:40px;font-size:20px}}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

function mount(root,mode,net){
  const online=mode==='online',page='game/8-ball-pool';
  let dead=false,timer=null,poll=null,channel=null,raf=0;
  let level='medium',callRule=true,count=2;
  let st=null,players=2,ui=null,anim=null,dirty=true,thinking=false;
  let aim={dx:1,dy:0},grab=null,dragged=false,power=0,spin={x:0,y:0},call=null,cuePos=null,dragCue=false,remote=null,sinking=[];
  let room=null,n=0,turnEnd=0,warned=0,skipAt=0,shown='',syncing=false,again=false,busy=false,seen=0,lastAim=0;
  const back=(label,href)=>h('a.ghost',{href},'← '+label);
  const later=(fn,ms)=>{clearTimeout(timer);timer=setTimeout(()=>{if(!dead)fn()},ms)};

  // ----- who is who -----
  const meSeat=()=>room?.seats?.indexOf(net.me)??-1;
  const nameOf=i=>{if(online){const u=room.seats[i];return u===net.me?'You':net.people()[u]?.display_name||'Friend'}
    return mode==='local'?'Player '+(i+1):i===0?'You':'Bot'};
  const myTurn=()=>!!st&&!st.over&&!anim&&(online?room.status==='playing'&&st.turn===meSeat()&&!busy:mode==='local'||st.turn===0);
  const needCall=()=>callRule&&st&&P.onEight(st,st.turn%2);
  const canPlace=()=>myTurn()&&(st.hand||st.brk);

  // the white ball where it is right now (a default spot if it was potted)
  function cueSpot(){if(cuePos)return cuePos;if(st.balls[0])return st.balls[0];
    for(let k=0;k<400;k++){const x=P.HEAD-(k%20)*9,y=H/2+((k/20|0)%2?1:-1)*Math.ceil((k/20|0)/2)*25;if(P.free(st.balls,x,y))return[x,y]}return[P.HEAD,H/2]}
  function aimAtSomething(){const[cx,cy]=cueSpot();let best=null,bd=1e12;
    for(const i of P.legal(st)){const b=st.balls[i];if(!b)continue;const d=(b[0]-cx)**2+(b[1]-cy)**2;if(d<bd){bd=d;best=b}}
    if(st.brk)best=[750,H/2];
    if(best){const dx=best[0]-cx,dy=best[1]-cy,l=Math.hypot(dx,dy)||1;aim={dx:dx/l,dy:dy/l}}}
  function newTurn(){power=0;spin={x:0,y:0};call=null;cuePos=null;remote=null;dragCue=false;grab=null;if(st&&!st.over)aimAtSomething();setPower(0);dot();
    // the clock starts when the balls stop; online it also allows for time already gone
    const idle=online&&room?(room.idle||0)+(Date.now()-seen)/1000:0;turnEnd=Date.now()+1000*Math.max(3,Math.min(LIMIT,LIMIT+8-idle))}
  function tick(){
    if(!ui||!st)return;const running=!st.over&&!anim&&(!online||room.status==='playing')&&(online||mode==='local'||st.turn===0);
    const left=Math.ceil((turnEnd-Date.now())/1000);
    ui.time.hidden=!running;if(!running)return;
    ui.time.firstChild.style.width=Math.max(0,Math.min(100,left/LIMIT*100))+'%';ui.time.lastChild.textContent=Math.max(0,left)+'s';
    ui.time.classList.toggle('low',left<=8);
    if(myTurn()&&left<=5&&left>0&&warned!==left){warned=left;sound('rail',.9)}
    if(left>0)return;
    if(online){ // your own phone gives up the turn; the others step in if it has gone quiet
      const mine=st.turn===meSeat();if(busy||Date.now()<skipAt||(!mine&&left>-14))return;skipAt=Date.now()+3000;
      ui.pulling=false;setPower(0);net.sb.rpc('pool_skip',{rid:room.id,expect:n}).then(()=>{if(!dead)sync()});return}
    if(!myTurn())return;ui.pulling=false;closePad();
    st={...st,turn:(st.turn+1)%players,hand:!st.brk,say:'Too slow!'+(st.brk?'':' Ball in hand.')};newTurn();step()}

  // ----- screen -----
  function layout(backLink,extra){
    const plates=[0,1].map(()=>{const names=h('div.pl-n'),balls=h('div.pl-g');return{el:h('div.pl-p',null,names,balls),names,balls}});
    const say=h('div.pl-say',{role:'status'}),over=h('div.pl-over');
    const canvas=h('canvas',{ariaLabel:'Pool table. Drag to turn the cue.'}),table=h('div.pl-table',null,canvas);
    const spinBtn=h('button.pl-spin',{type:'button',ariaLabel:'Spin',onclick:openPad},h('i'));
    const fill=h('b'),knob=h('u',null,'PULL'),track=h('div.pl-power',{role:'slider',ariaLabel:'Shot power: pull down and let go'},fill,knob);
    const nudge=(label,dir,text)=>{let rep=null;const turn=()=>{if(!myTurn())return;const e=.004*dir,x=aim.dx-aim.dy*e,y=aim.dy+aim.dx*e,l=Math.hypot(x,y);aim={dx:x/l,dy:y/l};dirty=true;tellAim()};
      const stop=()=>clearInterval(rep);return h('button.pl-nudge',{type:'button',ariaLabel:label,onpointerdown:()=>{stop();turn();rep=setInterval(turn,60)},onpointerup:stop,onpointerleave:stop,onpointercancel:stop},text)};
    const side=h('div.pl-side',null,spinBtn,track,nudge('Aim a little left',-1,'↺'),nudge('Aim a little right',1,'↻'));
    ui={plates,say,over,canvas,table,side,track,fill,knob,spinBtn,pad:null,tall:true,k:1};
    const time=h('div.pl-time',{hidden:true},h('i'),h('b'));ui.time=time;
    root.replaceChildren(h('div.pl',null,h('div.pl-head',null,backLink,extra),h('div.pl-row',null,plates.map(p=>p.el)),time,say,h('div.pl-play',null,side,table),over));
    canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
    track.addEventListener('pointerdown',e=>{if(!myTurn())return;track.setPointerCapture(e.pointerId);ui.pulling=true;pull(e)});
    track.addEventListener('pointermove',e=>{if(ui.pulling)pull(e)});
    track.addEventListener('pointerup',e=>{if(!ui.pulling)return;ui.pulling=false;pull(e);const p=power;if(p<.04){setPower(0);return}shoot(p)});
    track.addEventListener('pointercancel',()=>{ui.pulling=false;setPower(0)});
    resize()}
  function resize(){if(!ui)return;const c=ui.canvas,width=Math.min(root.clientWidth||360,760),tall=width<620;
    const vw=(tall?H:W)+2*M,vh=(tall?W:H)+2*M,maxW=width-54,maxH=Math.max(340,innerHeight-(tall?268:243));
    const w=Math.floor(Math.min(maxW,maxH*vw/vh)),ht=Math.floor(w*vh/vw),d=Math.min(3,devicePixelRatio||1);
    c.style.width=w+'px';c.style.height=ht+'px';c.width=Math.round(w*d);c.height=Math.round(ht*d);
    ui.tall=tall;ui.k=c.width/vw;ui.side.style.height=ht+'px';ui.track.style.setProperty('--full',ui.track.clientHeight+'px');dirty=true}
  addEventListener('resize',resize);
  const at=e=>{const r=ui.canvas.getBoundingClientRect(),vw=(ui.tall?H:W)+2*M,s=vw/r.width,sx=(e.clientX-r.left)*s,sy=(e.clientY-r.top)*s;
    return ui.tall?[M+W-sy,sx-M]:[sx-M,sy-M]};

  function down(e){if(!myTurn())return;e.preventDefault();ui.canvas.setPointerCapture(e.pointerId);closePad();
    const[x,y]=at(e),c=cueSpot();
    if(needCall())for(let k=0;k<6;k++){const[px,py]=P.POCKETS[k];if(Math.hypot(x-px,y-py)<55){call=k;dirty=true;paintSay();return}}
    if(canPlace()&&Math.hypot(x-c[0],y-c[1])<28){dragCue=true;dragged=false;return}
    // touching never moves the stick: only dragging turns it
    grab={a:Math.atan2(y-c[1],x-c[0]),x,y,turned:false}}
  function move(e){if(!myTurn())return;const[x,y]=at(e);
    if(dragCue){const nx=round(Math.max(R,Math.min(st.hand?W-R:P.HEAD,x)),100),ny=round(Math.max(R,Math.min(H-R,y)),100);
      if(P.free(st.balls,nx,ny)){cuePos=[nx,ny];dragged=true;dirty=true;tellAim()}return}
    if(!grab)return;
    if(!grab.turned&&Math.hypot(x-grab.x,y-grab.y)<6)return;
    const c=cueSpot(),a=Math.atan2(y-c[1],x-c[0]),far=Math.hypot(x-c[0],y-c[1]);
    let turn=a-grab.a;if(turn>PI)turn-=2*PI;if(turn<-PI)turn+=2*PI;
    grab.a=a;if(!grab.turned){grab.turned=true;return}
    if(far<2*R)return; // right on top of the white ball the angle is meaningless
    turn*=Math.min(1,far/150);rotate(turn);tellAim()}
  function up(e){if(!ui)return;if(dragCue&&dragged)aimAtSomething();
    // a clean tap right on a ball aims at it
    else if(grab&&!grab.turned&&e.type==='pointerup'&&myTurn())for(let i=1;i<16;i++){const b=st.balls[i];
      if(b&&Math.hypot(grab.x-b[0],grab.y-b[1])<R*1.8){point(b[0],b[1]);break}}
    dragCue=false;grab=null;dirty=true;tellAim(true)}
  function rotate(t){const c=Math.cos(t),s=Math.sin(t),x=aim.dx*c-aim.dy*s,y=aim.dx*s+aim.dy*c,l=Math.hypot(x,y);aim={dx:x/l,dy:y/l};dirty=true}
  function point(x,y){const c=cueSpot(),dx=x-c[0],dy=y-c[1],l=Math.hypot(dx,dy);if(l<R)return;aim={dx:dx/l,dy:dy/l};dirty=true}
  function pull(e){const r=ui.track.getBoundingClientRect();setPower(Math.max(0,Math.min(1,(e.clientY-r.top-16)/(r.height-32))));tellAim()}
  function setPower(p){power=p;if(!ui)return;const ht=ui.track.clientHeight;ui.fill.style.height=p*ht+'px';ui.knob.style.top=(3+p*(ht-32))+'px';
    ui.knob.textContent=p<.04?'PULL':Math.round(p*100);dirty=true}
  function dot(){if(!ui)return;const i=ui.spinBtn.firstChild;i.style.left=(50+spin.x*30)+'%';i.style.top=(50-spin.y*30)+'%'}
  function closePad(){ui?.pad?.remove();if(ui)ui.pad=null}
  function openPad(){if(!myTurn())return;if(ui.pad)return closePad();
    const i=h('i'),ball=h('div',null,i),label=h('span'),show=()=>{i.style.left=(50+spin.x*40)+'%';i.style.top=(50-spin.y*40)+'%';
      label.textContent=(spin.y>.25?'Follow':spin.y<-.25?'Pull back':'Stop')+(spin.x>.25?' + right':spin.x<-.25?' + left':'');dot()};
    const set=e=>{const r=ball.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height*2;const l=Math.hypot(x,y);
      if(l>1){x/=l;y/=l}spin={x:round(x,100),y:round(y,100)};show()};
    ball.onpointerdown=e=>{ball.setPointerCapture(e.pointerId);set(e)};ball.onpointermove=e=>{if(e.buttons)set(e)};
    ui.pad=h('div.pl-pad',null,h('b',null,'Where the cue hits'),ball,label,h('button.btn',{type:'button',onclick:closePad},'Done'));
    ui.table.append(ui.pad);show()}

  // ----- drawing -----
  function paintBall(g,i,x,y,scale=1){
    const r=R*scale;g.save();g.translate(x,y);if(ui.tall)g.rotate(PI/2); // keep numbers upright
    g.fillStyle='#0004';g.beginPath();g.arc(2.5,3.5,r,0,2*PI);g.fill();
    g.beginPath();g.arc(0,0,r,0,2*PI);g.fillStyle=i>8?'#f7f4ea':colorOf(i);g.fill();
    if(i>8){g.save();g.clip();g.fillStyle=colorOf(i);g.fillRect(-r,-r*.58,2*r,r*1.16);g.restore()}
    if(i){g.fillStyle='#fff';g.beginPath();g.arc(0,0,r*.5,0,2*PI);g.fill();g.fillStyle='#111';g.font=`800 ${r*.68}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(i,0,r*.04)}
    const sh=g.createRadialGradient(-r*.4,-r*.45,r*.1,0,0,r);sh.addColorStop(0,'#ffffff70');sh.addColorStop(.35,'#ffffff00');sh.addColorStop(1,'#00000055');
    g.fillStyle=sh;g.beginPath();g.arc(0,0,r,0,2*PI);g.fill();g.restore()}
  // where the white ball will first touch something
  function ray(c,d){let best=2000,hit=null,wall=null;
    for(let i=1;i<16;i++){const b=st.balls[i];if(!b)continue;const rx=b[0]-c[0],ry=b[1]-c[1],t=rx*d.dx+ry*d.dy;if(t<=0)continue;
      const off=rx*rx+ry*ry-t*t;if(off>=4*R*R)continue;const k=t-Math.sqrt(4*R*R-off);if(k<best){best=k;hit=i}}
    for(const[pos,vel,lo,hi,axis]of[[c[0],d.dx,R,W-R,0],[c[1],d.dy,R,H-R,1]]){if(!vel)continue;const k=((vel>0?hi:lo)-pos)/vel;if(k>=0&&k<best){best=k;hit=null;wall=axis}}
    return{x:c[0]+d.dx*best,y:c[1]+d.dy*best,hit,wall}}
  function draw(){
    const g=ui.canvas.getContext('2d'),k=ui.k;g.setTransform(k,0,0,k,0,0);
    if(ui.tall)g.transform(0,-1,1,0,M,M+W);else g.translate(M,M);
    const wood=g.createLinearGradient(-M,-M,W+M,H+M);wood.addColorStop(0,'#6b3d22');wood.addColorStop(.5,'#8a5330');wood.addColorStop(1,'#5a321c');
    g.fillStyle=wood;g.fillRect(-M,-M,W+2*M,H+2*M);
    g.fillStyle='#0c6b4f';g.fillRect(-13,-13,W+26,H+26);
    const felt=g.createRadialGradient(W/2,H/2,60,W/2,H/2,620);felt.addColorStop(0,'#18956d');felt.addColorStop(1,'#0f7355');
    g.fillStyle=felt;g.fillRect(0,0,W,H);
    g.strokeStyle='#ffffff26';g.lineWidth=2;g.beginPath();g.moveTo(P.HEAD,0);g.lineTo(P.HEAD,H);g.stroke();g.beginPath();g.arc(750,H/2,3,0,2*PI);g.stroke();
    g.strokeStyle='#22a87c';g.lineWidth=9;g.lineCap='round';for(const[x1,y1,x2,y2]of P.RAILS){const ox=x1===x2?(x1?4.5:-4.5):0,oy=y1===y2?(y1?4.5:-4.5):0;g.beginPath();g.moveTo(x1+ox,y1+oy);g.lineTo(x2+ox,y2+oy);g.stroke()}
    g.fillStyle='#ffffffaa';for(const x of[125,250,375,625,750,875])for(const y of[-24,H+24]){g.beginPath();g.arc(x,y,3.5,0,2*PI);g.fill()}
    for(const y of[125,250,375])for(const x of[-24,W+24]){g.beginPath();g.arc(x,y,3.5,0,2*PI);g.fill()}
    const calling=!anim&&st&&!st.over&&needCall();
    P.POCKETS.forEach(([x,y,r],i)=>{const py=i===1?y+4:i===4?y-4:y,px=x===0?3:x===W?W-3:x,yy=py===0?3:py===H?H-3:py;
      g.fillStyle='#050505';g.beginPath();g.arc(px,yy,r+2,0,2*PI);g.fill();
      if(calling){g.strokeStyle=call===i?'#ffc21f':'#ffffff88';g.lineWidth=call===i?7:3;g.beginPath();g.arc(px,yy,r+7,0,2*PI);g.stroke()}});
    if(!st)return;
    const now=performance.now();
    sinking=sinking.filter(s=>now-s.t<260);
    for(const s of sinking){const f=(now-s.t)/260,[px,py]=P.POCKETS[s.k];paintBall(g,s.i,s.x+(px-s.x)*f,s.y+(py-s.y)*f,1-f*.7)}
    if(anim){anim.sim.balls.forEach((b,i)=>{if(b&&b.on)paintBall(g,i,b.x,b.y)});return}
    const theirs=remote&&!myTurn()?remote:null,c=theirs?.cue||(st.over?st.balls[0]:cueSpot());
    st.balls.forEach((b,i)=>{if(b&&i)paintBall(g,i,b[0],b[1])});
    if(!c)return;
    const showing=!st.over&&(myTurn()||theirs||thinking),d=theirs||aim,pw=theirs?theirs.p:power;
    if(showing&&!dragCue){
      const t=ray(c,d);g.lineWidth=2.5;g.strokeStyle=theirs?'#ffffff55':'#ffffffcc';
      g.setLineDash([9,8]);g.beginPath();g.moveTo(c[0]+d.dx*R,c[1]+d.dy*R);g.lineTo(t.x,t.y);g.stroke();g.setLineDash([]);
      g.beginPath();g.arc(t.x,t.y,R,0,2*PI);g.stroke();
      if(t.hit){const b=st.balls[t.hit],ux=(b[0]-t.x)/(2*R),uy=(b[1]-t.y)/(2*R),along=d.dx*ux+d.dy*uy,ok=P.legal(st).includes(t.hit);
        g.strokeStyle=ok?'#ffffffcc':'#ff5d6c';g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]+ux*(30+70*along),b[1]+uy*(30+70*along));g.stroke();
        const tx=d.dx-ux*along,ty=d.dy-uy*along;g.beginPath();g.moveTo(t.x,t.y);g.lineTo(t.x+tx*55,t.y+ty*55);g.stroke();
        if(!ok){g.lineWidth=4;g.beginPath();g.arc(t.x,t.y,R*.5,0,2*PI);g.stroke()}}
      // the cue stick pulls back with the power
      const gap=R+9+pw*85,sx=c[0]-d.dx*gap,sy=c[1]-d.dy*gap,ex=sx-d.dx*330,ey=sy-d.dy*330;g.lineCap='round';
      g.strokeStyle='#0005';g.lineWidth=9;g.beginPath();g.moveTo(sx+3,sy+5);g.lineTo(ex+3,ey+5);g.stroke();
      g.strokeStyle='#e8c58d';g.lineWidth=7;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();
      g.strokeStyle='#3a2416';g.lineWidth=9;g.beginPath();g.moveTo(sx-d.dx*220,sy-d.dy*220);g.lineTo(ex,ey);g.stroke();
      g.strokeStyle='#4aa8e0';g.lineWidth=7;g.beginPath();g.moveTo(sx,sy);g.lineTo(sx-d.dx*5,sy-d.dy*5);g.stroke()}
    paintBall(g,0,c[0],c[1]);
    if(canPlace()){g.strokeStyle='#ffffffaa';g.lineWidth=2.5;g.setLineDash([6,6]);g.beginPath();g.arc(c[0],c[1],R+12,0,2*PI);g.stroke();g.setLineDash([])}}

  function paintSay(){if(!ui||!st)return;let text;
    if(st.over){const win=st.over.winner;
      const mine=online?meSeat()%2===win:mode==='bots'&&win===0;
      const who=players===4?'Team '+nameOf(win)+' & '+nameOf(win+2):nameOf(win);
      text=st.over.why+' '+(mine?(players===4?'Your team wins! 🎉':'You win! 🎉'):who+(who==='You'?' win!':' wins!'))}
    else if(anim)text=' ';
    else if(online&&room.status==='done')text='Game closed.';
    else{const who=nameOf(st.turn),turn=who==='You'?'Your turn':who+"'s turn";
      if(myTurn()&&needCall())text=call===null?'Tap the pocket for the 8 ball':'Now sink the 8 in the gold pocket';
      else if(thinking)text='Bot is aiming…';
      else text=(st.say&&st.say!=='Break!'?st.say+' ':'')+(st.brk&&myTurn()?'Drag to aim, then pull the slider down.':turn)}
    ui.say.textContent=text}
  function paintPlates(){
    [0,1].forEach(side=>{const p=ui.plates[side],g=st.groups[side];
      const seats=players===4?[side,side+2]:[side];
      p.names.replaceChildren(...seats.flatMap((s,j)=>{const el=h('span'+(players===4&&s===st.turn&&!st.over?'.now':''),null,nameOf(s));if(online)el.dataset.uid=room.seats[s];return j?['&',el]:[el]}));
      let dots;if(!g)dots=[h('span',null,'Open table')];
      else{const left=st.balls.map((b,i)=>b&&P.groupOf(i)===g?i:null).filter(i=>i!==null);
        dots=left.length?left.map(i=>{const d=h('i'+(i>8?'.st':''));d.style.setProperty('--c',colorOf(i));return d}):[(()=>{const d=h('i');d.style.setProperty('--c','#141414');return d})(),h('span',null,' on the 8')]}
      p.balls.replaceChildren(...dots);
      p.el.classList.toggle('on',!st.over&&st.turn%2===side)})}
  function refresh(){if(!ui||!st)return;paintPlates();paintSay();
    const can=myTurn();ui.track.classList.toggle('off',!can);ui.spinBtn.disabled=!can;if(!can)closePad();dirty=true}

  // ----- a shot -----
  function roll(from,shot,then){
    const sim=P.start(from,shot);anim={sim,last:performance.now(),then,had:new Set()};remote=null;setPower(0);sound('cue',.4+shot.p*.6);refresh()}
  function frame(now){
    if(dead)return;raf=requestAnimationFrame(frame);if(!ui)return;
    if(anim){const{sim}=anim;let steps=Math.floor((now-anim.last)/(P.STEP*1000));
      if(steps>0){anim.last+=steps*P.STEP*1000;if(steps>900)steps=1e6;
        const before=sim.balls.map(b=>b&&b.on?[b.x,b.y]:null);
        while(steps-->0&&sim.step()){}
        const hard={};for(const[kind,v]of sim.hits)hard[kind]=Math.max(hard[kind]||0,v);sim.hits.length=0;for(const k in hard)sound(k,hard[k]);
        for(const i of sim.potted)if(!anim.had.has(i)){anim.had.add(i);const b=before[i]||[sim.balls[i].x,sim.balls[i].y];sinking.push({i,x:b[0],y:b[1],k:sim.balls[i].pocket,t:now})}}
      dirty=true;if(!sim.moving){const then=anim.then;anim=null;then()}}
    if(sinking.length)dirty=true;
    if(dirty){dirty=false;draw()}}
  raf=requestAnimationFrame(frame);
  const clock=setInterval(tick,250);

  function makeShot(p){return{dx:round(aim.dx,1e5),dy:round(aim.dy,1e5),p:round(Math.max(.05,p),1000),sx:spin.x,sy:spin.y,
    cue:st.hand||st.brk||!st.balls[0]?cueSpot():null,call:needCall()?call:null}}
  function shoot(p){
    if(!myTurn())return setPower(0);
    if(needCall()&&call===null){setPower(0);ui.say.textContent='Tap the pocket for the 8 ball first';return}
    closePad();play(makeShot(p))}
  function play(shot){
    const before=st.balls,after=P.apply(st,P.simulate(before,shot),players,callRule?shot.call:null);
    if(online){ // send it straight away, then watch it roll
      busy=true;const expect=n;n=expect+1;
      net.sb.rpc('pool_shot',{rid:room.id,expect,shot,after}).then(({error})=>{busy=false;if(dead)return;if(error){n=-1;shown=''}sync()})}
    if(online){room.idle=0;seen=Date.now()}
    roll(before,shot,()=>{st=after;newTurn();if(st.over){sound('win',.8)}if(online){refresh();showOver();sync()}else step()})}

  // ----- bots and same screen -----
  function setup(){
    clearTimeout(timer);anim=null;ui=null;st=null;
    const box=h('div.box');
    const pick=(cls,list,now,set)=>h('div.pl-lv'+cls,null,list.map(([v,label])=>h('button'+(v===now?'.on':''),{type:'button',onclick:()=>{set(v);draw()}},label)));
    const draw=()=>box.replaceChildren(...(mode==='bots'
      ?[h('b',null,'How good should the bot be?'),pick('',[['easy','Easy'],['medium','Medium'],['hard','Hard']],level,v=>level=v)]
      :[h('b',null,'How many players?'),pick('.two',[[2,'2 players'],[4,'2 vs 2']],count,v=>count=v),h('div.mute',null,count===4?'Players 1 and 3 against 2 and 4. Pass the phone on each turn.':'Pass the phone on each turn.')]),
      h('b',null,'Call the pocket for the 8?'),pick('.two',[[true,'Yes'],[false,'No']],callRule,v=>callRule=v),
      h('button.btn',{type:'button',onclick:start},'Play'));
    draw();root.replaceChildren(back('8 Ball Pool','#'+page),h('h2',{style:'margin:14px 0'},mode==='bots'?'8 Ball vs bot':'8 Ball, one phone'),box)}
  function start(){players=mode==='local'?count:2;st=P.fresh(P.rack(),mode==='bots'?0:Math.random()*players|0);thinking=false;
    layout(back('8 Ball Pool','#'+page),h('button.ghost',{type:'button',onclick:setup},'New game'));newTurn();step()}
  function step(){
    refresh();
    if(st.over){ui.over.replaceChildren(h('button.btn',{type:'button',onclick:start},'Play again'));return}
    ui.over.replaceChildren();
    if(mode==='bots'&&st.turn===1){thinking=true;refresh();
      later(()=>{const shot=P.choose(st,level,players,callRule);
        aim={dx:shot.dx,dy:shot.dy};cuePos=shot.cue;call=shot.call;refresh();
        const t0=performance.now();const wind=()=>{if(dead||!ui)return;const f=Math.min(1,(performance.now()-t0)/650);setPower(shot.p*f);
          if(f<1)timer=setTimeout(wind,30);else later(()=>{thinking=false;play(shot)},180)};wind()},450)}}

  // ----- online -----
  const go=rid=>{location.hash=page+'/online/'+rid};
  const problem=e=>/no such room/.test(e?.message)?'No room with that code.':/full/.test(e?.message)?'That room is full.':
    ['PGRST202','PGRST205','42P01'].includes(e?.code)?"Online pool isn't set up in the database yet.":"Couldn't connect. Try again.";
  const lost=text=>{ui=null;st=null;root.replaceChildren(back('Lobby','#'+page+'/online'),h('div.box',null,text))};
  function tellAim(force){if(!online||!channel||!myTurn())return;const now=Date.now();if(!force&&now-lastAim<90)return;lastAim=now;
    channel.send({type:'broadcast',event:'aim',payload:{n,dx:round(aim.dx,1e4),dy:round(aim.dy,1e4),p:round(power,100),cue:cuePos}})}

  async function lobby(){
    const code=h('input',{maxLength:5,placeholder:'ROOM CODE',ariaLabel:'Room code',autocapitalize:'characters',autocomplete:'off'});
    const note=h('div.bad',{role:'alert'}),games=h('div');
    const run=async(btn,fn,args)=>{btn.disabled=true;note.textContent='';const{data,error}=await net.sb.rpc(fn,args);btn.disabled=false;if(dead)return;if(error)return void(note.textContent=problem(error));go(data)};
    root.replaceChildren(back('8 Ball Pool','#'+page),h('h2',{style:'margin:14px 0'},'Play online'),
      h('div.box',null,h('b',null,'Make a room'),h('div.mute',null,'1 vs 1, or 4 players for 2 vs 2.'),h('button.btn',{type:'button',onclick:e=>run(e.currentTarget,'pool_create')},'Create room')),
      h('form.box',{onsubmit:e=>{e.preventDefault();if(code.value.trim())run(e.submitter,'pool_join',{room_code:code.value})}},h('b',null,'Join a room'),code,h('button.btn',null,'Join')),
      note,games,h('small.mute',null,'Winners get 35 coins and a point.'));
    const{data,error}=await net.sb.from('pool_rooms').select('id,code,status,host,players,invited').neq('status','done').order('created_at',{ascending:false}).limit(10);
    if(dead)return;if(error)return void(note.textContent=problem(error));
    if(data.length)games.replaceChildren(h('div.box',null,h('b',null,'Open games'),data.map(r=>h('button.ghost',{type:'button',onclick:()=>go(r.id)},
      (r.status==='playing'?'Resume':r.players.includes(net.me)?'Waiting room':(net.people()[r.host]?.display_name||'Someone')+' wants a rematch:')+' '+r.code))))}

  const sent=new Set();
  function waiting(){
    ui=null;const note=h('div.mute',{role:'status'}),host=room.host===net.me,k=room.players.length;
    const invite=f=>h('button.ghost',{type:'button',disabled:sent.has(f.id),onclick:async e=>{const b=e.currentTarget;b.disabled=true;
      const{error}=await net.sb.from('messages').insert({...(f.group?{group_id:f.id}:{recipient:f.id}),body:'🎱 Play 8 Ball Pool with me! Room code: '+room.code});
      b.disabled=!error;b.textContent=(error?"Couldn't send to ":'Sent to ')+f.display_name;if(!error)sent.add(f.id)}},(sent.has(f.id)?'Sent to ':'Invite ')+f.display_name);
    const friends=net.friends().filter(f=>!room.players.includes(f.id));
    root.replaceChildren(...[back('Lobby','#'+page+'/online'),
      h('div.box',{style:'text-align:center'},h('div.mute',null,'Room code'),h('b',{style:'font:700 2.6rem var(--disp);letter-spacing:.18em;user-select:all'},room.code),
        h('button.ghost',{type:'button',onclick:()=>navigator.clipboard.writeText(room.code).then(()=>{note.textContent='Copied.'},()=>{note.textContent='Long press the code to copy it.'})},'Copy code'),note),
      h('div.box',null,h('b',null,'In the room ('+k+'/4)'),room.players.map((u,i)=>h('div',null,(u===net.me?'You':net.people()[u]?.display_name||'Friend')+(u===room.host?' · host':'')+(k>2?' · team '+(i%2+1):''))),
        host?h('button.btn',{type:'button',disabled:k!==2&&k!==4,onclick:async e=>{e.currentTarget.disabled=true;const{error}=await net.sb.rpc('pool_start',{rid:room.id,rack:P.rack()});if(error&&!dead)note.textContent=problem(error);sync()}},k===4?'Start 2 vs 2':'Start game'):null,
        h('div.mute',null,k===3?'3 is an odd number. Wait for a 4th player.':host?(k<2?'Waiting for someone to join…':'You can start now, or wait for 2 more to play 2 vs 2.'):'Waiting for the host to start.')),
      h('button.ghost.bad',{type:'button',onclick:async()=>{await net.sb.rpc('pool_leave',{rid:room.id});location.hash=page+'/online'}},host?'Close room':'Leave room'),
      !host||room.invited||k>=4?null:h('div.box',null,h('b',null,'Invite a friend or a whole group'),friends.length?friends.map(invite):h('div.mute',null,'No friends or groups to invite.'))].filter(Boolean))}

  function showOver(){
    if(!ui||!online||!st)return;
    if(room.status!=='done')return ui.over.replaceChildren();
    if(!st.over){const side=meSeat()%2;ui.say.textContent=room.winner===null?'Game closed.':room.winner===side?'The other side left. You win! 🎉':'Your side left the game.'}
    if(ui.over.childElementCount&&ui.over.dataset.done){ui.over.querySelector('.btn').textContent=room.next_room?'Join rematch':'Rematch';return}
    const won=room.winner===meSeat()%2,note=h('div.mute',null,room.coins_paid?(won?'+'+room.coins_paid+' coins and 1 point':players===4?'The other team gets '+room.coins_paid+' coins each':nameOf(room.winner)+' gets '+room.coins_paid+' coins'):'');
    ui.over.dataset.done='1';
    ui.over.replaceChildren(note,h('button.btn',{type:'button',onclick:async()=>{const{data,error}=await net.sb.rpc('pool_rematch',{rid:room.id});if(dead)return;if(error)return void(note.textContent=problem(error));go(data)}},room.next_room?'Join rematch':'Rematch'))}

  async function sync(){
    if(dead)return;if(syncing||busy||anim){again=true;return}syncing=true;again=false;
    try{
      const{data,error}=await net.sb.rpc('pool_state',{rid:net.room});if(dead)return;
      if(busy||anim)return void(again=true);
      if(error){if(!shown)lost(problem(error));else if(ui)ui.say.textContent='Connection problem, retrying…';return}
      if(!data)return void lost("That room is gone or you're not in it.");
      room=data;seen=Date.now();
      if(data.status==='waiting'){
        if(!data.players.includes(net.me)){const r=await net.sb.rpc('pool_join',{room_code:data.code});if(r.error)lost(problem(r.error));else again=true;return}
        const key='wait:'+data.players.join();if(shown!==key){shown=key;waiting()}return}
      if(!data.seats?.includes(net.me))return void lost('This game already started.');
      players=data.seats.length;callRule=true;
      if(shown!=='game'||!ui){shown='game';st=data.state;n=data.n;
        layout(back('Lobby','#'+page+'/online'),data.status==='done'?null:h('button.ghost.bad',{type:'button',onclick:async e=>{const b=e.currentTarget;if(b.textContent!=='Sure?'){b.textContent='Sure?';return}
          await net.sb.rpc('pool_leave',{rid:room.id});location.hash=page+'/online'}},'Leave game'));newTurn()}
      else if(data.n!==n){const shot=data.shot,next=data.state;
        if(data.n===n+1&&shot?.from&&!document.hidden){n=data.n;roll(shot.from,shot,()=>{st=next;newTurn();if(st.over)sound('win',.8);refresh();showOver();sync()});return}
        n=data.n;st=next;newTurn()}
      refresh();showOver();
    }finally{syncing=false;if(again&&!busy&&!anim){again=false;setTimeout(sync,60)}}}

  async function startOnline(){
    if(!net.room)return lobby();
    if(net.room.startsWith('join-')){const{data,error}=await net.sb.rpc('pool_join',{room_code:net.room.slice(5)});if(dead)return;
      if(error)return void lost(problem(error));return void location.replace('#'+page+'/online/'+data)}
    channel=net.sb.channel('pool-'+net.room,{config:{broadcast:{self:false}}})
      .on('postgres_changes',{event:'*',schema:'public',table:'pool_rooms',filter:'id=eq.'+net.room},()=>sync())
      .on('broadcast',{event:'aim'},({payload:a})=>{if(!st||anim||a.n!==n||st.turn===meSeat())return;
        const l=Math.hypot(+a.dx,+a.dy);if(!l)return;remote={dx:a.dx/l,dy:a.dy/l,p:Math.max(0,Math.min(1,+a.p||0)),cue:Array.isArray(a.cue)?a.cue.map(Number):null};dirty=true})
      .subscribe();
    poll=setInterval(()=>{if(!document.hidden){sync();if(ui&&st&&!anim)showOver()}},1500);sync()}

  if(online)startOnline();else setup();
  return ()=>{dead=true;clearTimeout(timer);clearInterval(clock);clearInterval(poll);cancelAnimationFrame(raf);removeEventListener('resize',resize);if(channel)net.sb.removeChannel(channel)};
}
window.IbiPool={mount};
})();
