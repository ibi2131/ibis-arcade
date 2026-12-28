// Ibi's Arcade: 8 ball physics, rules and bots. No screen code in here.
// Only + - * / and sqrt are used, so a shot replays exactly the same on every phone.
(()=>{
const W=1000,H=500,R=13.5,STEP=1/480,MAXV=2300,FOOT=750,HEAD=250;
const POCKETS=[[0,0,27],[500,-11,23],[1000,0,27],[0,500,27],[500,511,23],[1000,500,27]];
const CM=36,SM=28; // gap in the cushion at corner and side pockets
const RAILS=[[CM,0,500-SM,0],[500+SM,0,W-CM,0],[CM,H,500-SM,H],[500+SM,H,W-CM,H],[0,CM,0,H-CM],[W,CM,W,H-CM]];
const round=(v,k)=>Math.round(v*k)/k;
const groupOf=i=>i>0&&i<8?'solid':i>8?'stripe':null;

function rack(rand=Math.random){
  const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const solids=shuffle([1,2,3,4,5,6,7]),stripes=shuffle([9,10,11,12,13,14,15]);
  // one of each in the back corners, 8 in the middle of the third row
  const a=solids.pop(),b=stripes.pop(),rest=shuffle([...solids,...stripes]),slots=[];
  const corner=rand()<.5?[a,b]:[b,a];
  for(let r=0;r<5;r++)for(let i=0;i<=r;i++)slots.push(r===2&&i===1?8:r===4&&i===0?corner[0]:r===4&&i===4?corner[1]:rest.pop());
  const balls=Array(16).fill(null);balls[0]=[HEAD,H/2];let n=0;
  for(let r=0;r<5;r++)for(let i=0;i<=r;i++)balls[slots[n++]]=[round(FOOT+r*(R*1.7321+.15),100),round(H/2+(i-r/2)*(2*R+.2),100)];
  return balls}

// ----- physics -----
function start(balls,shot){
  const b=balls.map(p=>p&&{x:p[0],y:p[1],vx:0,vy:0,on:true});
  if(shot.cue)b[0]={x:shot.cue[0],y:shot.cue[1],vx:0,vy:0,on:true};
  if(!b[0])b[0]={x:HEAD,y:H/2,vx:0,vy:0,on:true};
  const len=Math.sqrt(shot.dx*shot.dx+shot.dy*shot.dy)||1,v=MAXV*Math.max(.02,Math.min(1,shot.p));
  b[0].vx=shot.dx/len*v;b[0].vy=shot.dy/len*v;
  const sim={balls:b,first:null,potted:[],rail:false,moving:true,hits:[],steps:0};
  let follow=shot.sy||0,side=shot.sx||0;
  const pot=(i,k)=>{const p=b[i];p.on=false;p.vx=p.vy=0;p.pocket=k;sim.potted.push(i);sim.hits.push(['pot',1])};
  sim.step=()=>{
    if(!sim.moving)return false;sim.steps++;let alive=false;
    for(let i=0;i<16;i++){const p=b[i];if(!p||!p.on)continue;
      let s=Math.sqrt(p.vx*p.vx+p.vy*p.vy);if(s===0)continue;
      const ns=s-(105+.55*s)*STEP;
      if(ns<=5){p.vx=p.vy=0;continue}
      p.vx*=ns/s;p.vy*=ns/s;p.x+=p.vx*STEP;p.y+=p.vy*STEP;alive=true}
    for(let i=0;i<16;i++){const p=b[i];if(!p||!p.on)continue;
      for(let j=i+1;j<16;j++){const q=b[j];if(!q||!q.on)continue;
        const dx=q.x-p.x,dy=q.y-p.y,d2=dx*dx+dy*dy;if(d2>=4*R*R||d2===0)continue;
        const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,push=(2*R-d)/2;
        p.x-=nx*push;p.y-=ny*push;q.x+=nx*push;q.y+=ny*push;
        const rel=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;if(rel<=0)continue;
        const cvx=p.vx,cvy=p.vy,J=rel*.975; // .975: a tiny bit of energy is lost
        p.vx-=J*nx;p.vy-=J*ny;q.vx+=J*nx;q.vy+=J*ny;alive=true;
        sim.hits.push(['ball',Math.min(1,rel/900)]);
        if(i===0&&sim.first===null){sim.first=j;
          // top spin carries the cue ball on, back spin pulls it back
          if(follow){const sp=Math.sqrt(cvx*cvx+cvy*cvy)*follow*.42,l=Math.sqrt(cvx*cvx+cvy*cvy)||1;p.vx+=cvx/l*sp;p.vy+=cvy/l*sp}}}}
    for(let i=0;i<16;i++){const p=b[i];if(!p||!p.on)continue;
      let done=false;
      for(let k=0;k<6;k++){const[px,py,pr]=POCKETS[k],dx=p.x-px,dy=p.y-py;if(dx*dx+dy*dy<pr*pr){pot(i,k);done=true;break}}
      if(done)continue;
      if(p.x<0||p.x>W||p.y<0||p.y>H){ // slipped through a pocket mouth
        let best=0,bd=1e12;for(let k=0;k<6;k++){const dx=p.x-POCKETS[k][0],dy=p.y-POCKETS[k][1],d=dx*dx+dy*dy;if(d<bd){bd=d;best=k}}
        pot(i,best);continue}
      for(const[x1,y1,x2,y2]of RAILS){
        const cx=p.x<x1?x1:p.x>x2?x2:p.x,cy=p.y<y1?y1:p.y>y2?y2:p.y,dx=p.x-cx,dy=p.y-cy,d2=dx*dx+dy*dy;
        if(d2>=R*R||d2===0)continue;
        const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;p.x=cx+nx*R;p.y=cy+ny*R;
        const vn=p.vx*nx+p.vy*ny;if(vn>=0)continue;
        p.vx-=1.78*vn*nx;p.vy-=1.78*vn*ny;
        sim.hits.push(['rail',Math.min(1,-vn/900)]);
        if(sim.first!==null)sim.rail=true;
        if(i===0&&side){p.vx+=ny*side*-vn*.45;p.vy-=nx*side*-vn*.45;side*=.45}}}
    sim.moving=alive&&sim.steps<9600;return sim.moving};
  sim.result=()=>({balls:b.map(p=>p&&p.on?[round(p.x,100),round(p.y,100)]:null),first:sim.first,potted:sim.potted.slice(),rail:sim.rail,
    pockets:Object.fromEntries(sim.potted.map(i=>[i,b[i].pocket]))});
  return sim}
function simulate(balls,shot){const s=start(balls,shot);while(s.step())s.hits.length=0;return s.result()}

// ----- rules -----
const fresh=(balls,turn=0)=>({balls,turn,groups:[null,null],hand:false,brk:true,over:null,say:'Break!'});
const left=(balls,g)=>balls.filter((p,i)=>p&&groupOf(i)===g).length;
const onEight=(st,side)=>!!st.groups[side]&&left(st.balls,st.groups[side])===0;
// which balls may the player hit first?
function legal(st){const side=st.turn%2,g=st.groups[side],out=[];
  for(let i=1;i<16;i++){if(!st.balls[i])continue;
    if(g){if(onEight(st,side)?i===8:groupOf(i)===g)out.push(i)}else if(st.brk||i!==8)out.push(i)}
  return out.length?out:[8]}
const spot=balls=>{for(let x=FOOT;x<W-R;x+=R){if(balls.every(p=>!p||(p[0]-x)*(p[0]-x)+(p[1]-H/2)*(p[1]-H/2)>4*R*R))return[x,H/2]}return[FOOT,H/2]};

// st = before the shot, res = what the physics said, call = pocket named for the 8 (or null)
function apply(st,res,players,call=null){
  const side=st.turn%2,mine=st.groups[side],was8=onEight(st,side),balls=res.balls.map(p=>p&&p.slice()),groups=st.groups.slice();
  const scratch=res.potted.includes(0);let foul=null;
  if(scratch)foul='Scratch';
  else if(res.first===null)foul="Didn't hit anything";
  else if(!st.brk&&!legal(st).includes(res.first))foul=res.first===8?'Hit the 8 first':'Hit the wrong ball first';
  else if(!res.potted.length&&!res.rail&&!st.brk)foul='Nothing reached a cushion';
  const next={balls,turn:st.turn,groups,hand:false,brk:false,over:null,say:''};
  if(res.potted.includes(8)){
    if(st.brk)balls[8]=spot(balls.filter((p,i)=>p&&i!==8));
    else{const right=was8&&!foul&&(call===null||res.pockets[8]===call);
      next.over={winner:right?side:1-side,why:right?'Sank the 8!':!was8?'Sank the 8 too early':foul?foul+' on the 8':'8 went in the wrong pocket'};
      next.say=next.over.why;if(scratch)balls[0]=null;return next}}
  const sunk=res.potted.filter(i=>i&&i!==8);
  if(!foul&&!st.brk&&!mine&&sunk.length){groups[side]=groupOf(sunk[0]);groups[1-side]=groups[side]==='solid'?'stripe':'solid'}
  const own=groups[side];
  const again=!foul&&(own?sunk.some(i=>groupOf(i)===own):sunk.length>0||(st.brk&&res.potted.includes(8)));
  if(scratch)balls[0]=null;
  if(foul){next.hand=true;next.say=foul+'! Ball in hand.'}
  else if(groups[side]&&!mine)next.say=(groups[side]==='solid'?'Solids':'Stripes')+' it is!';
  else if(again)next.say='Nice pot, go again.';
  else next.say=sunk.length?'Potted for the other team.':'No pot.';
  if(!again)next.turn=(st.turn+1)%players;
  return next}

// ----- bots -----
const free=(balls,x,y)=>x>=R&&x<=W-R&&y>=R&&y<=H-R&&balls.every((p,i)=>!p||i===0||(p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y)>4*R*R+1);
// is the straight path from a to b clear of every ball except the listed ones?
function clear(balls,ax,ay,bx,by,skip){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1;
  return balls.every((p,i)=>{if(!p||skip.includes(i))return true;
    let t=((p[0]-ax)*dx+(p[1]-ay)*dy)/l2;t=t<0?0:t>1?1:t;const x=ax+dx*t-p[0],y=ay+dy*t-p[1];return x*x+y*y>=4*R*R})}
const AIM=[[18,12],[500,2],[982,12],[18,488],[500,498],[982,488]];
function ideas(st,cue){
  const out=[];
  for(const i of legal(st)){const[tx,ty]=st.balls[i];
    for(let k=0;k<6;k++){const[px,py]=AIM[k],ux=px-tx,uy=py-ty,ud=Math.sqrt(ux*ux+uy*uy)||1;
      const gx=tx-ux/ud*2*R,gy=ty-uy/ud*2*R,cx=gx-cue[0],cy=gy-cue[1],cd=Math.sqrt(cx*cx+cy*cy)||1;
      const cut=(cx*ux+cy*uy)/(cd*ud);if(cut<.22)continue;
      if(!clear(st.balls,cue[0],cue[1],gx,gy,[0,i])||!clear(st.balls,tx,ty,px,py,[0,i]))continue;
      out.push({dx:cx/cd,dy:cy/cd,far:cd+ud,cut,ball:i,pocket:k,gx,gy,ux:ux/ud,uy:uy/ud,score:cut*cut/(1+(cd+ud)/700)*((k===1||k===4)?.85:1)})}}
  return out.sort((a,b)=>b.score-a.score)}
function choose(st,level,players=2,call=true,rand=Math.random){
  const side=st.turn%2,wobble={easy:.045,medium:.016,hard:.0022}[level];
  const jitter=s=>{const n=(rand()+rand()-1)*wobble,x=s.dx-s.dy*n,y=s.dy+s.dx*n,l=Math.sqrt(x*x+y*y);return{...s,dx:x/l,dy:y/l}};
  const tidy=s=>({dx:round(s.dx,1e5),dy:round(s.dy,1e5),p:round(s.p,1000),sx:s.sx||0,sy:s.sy||0,cue:s.cue||null,call:s.call??null});
  if(st.brk){const cy=250+(rand()-.5)*40,dx=FOOT-HEAD,dy=250-cy,l=Math.sqrt(dx*dx+dy*dy);
    return tidy({...jitter({dx:dx/l,dy:dy/l}),p:level==='easy'?.75:1,cue:st.hand?[HEAD,round(cy,100)]:null})}
  let cue=st.balls[0],place=null;
  if(st.hand||!cue){ // put the white ball behind the easiest pot
    let best=null;
    for(const i of legal(st))for(let k=0;k<6;k++){const[tx,ty]=st.balls[i],[px,py]=AIM[k],ux=px-tx,uy=py-ty,ud=Math.sqrt(ux*ux+uy*uy)||1;
      for(const back of[90,160]){const x=tx-ux/ud*(2*R+back),y=ty-uy/ud*(2*R+back);
        if(!free(st.balls,x,y)||!clear(st.balls,x,y,tx,ty,[0,i])||!clear(st.balls,tx,ty,px,py,[0,i]))continue;
        if(!best||ud<best.ud)best={x:round(x,100),y:round(y,100),ud}}}
    if(!best)for(let n=0;n<200;n++){const x=40+rand()*920,y=40+rand()*420;if(free(st.balls,x,y)){best={x:round(x,100),y:round(y,100)};break}}
    cue=place=best?[best.x,best.y]:[HEAD,250]}
  const list=ideas(st,cue);
  const powerFor=s=>Math.min(.95,.16+s.far/1900+(1-s.cut)*.22);
  const judge=shot=>{const res=simulate(st.balls,shot),after=apply(st,res,players,call?shot.call:null);
    if(after.over)return after.over.winner===side?1e4:-1e4;
    if(after.hand)return -500;
    let v=after.turn%2===side?200:0;
    const g=after.groups[side];if(g)v+=(7-left(after.balls,g))*20;
    const og=after.groups[1-side];if(og)v-=(7-left(after.balls,og))*24;
    // think about what is left on the table for whoever shoots next
    if(level==='hard'&&after.balls[0]){const n=ideas(after,after.balls[0])[0];if(n)v+=(after.turn%2===side?1:-1)*n.score*90}
    return v};
  let best=null,bv=-1e9;
  const tries=level==='easy'?3:level==='medium'?6:14,pows=level==='hard'?[0,.14,-.07,.3]:level==='medium'?[0,.15]:[0];
  for(const s of list.slice(0,tries))for(const extra of pows)for(const sy of level==='hard'&&!extra?[0,-.6,.5]:[0]){
    const shot={dx:s.dx,dy:s.dy,p:Math.max(.1,Math.min(1,powerFor(s)+extra)),sy,sx:0,cue:place,call:onEight(st,side)?s.pocket:null};
    const v=judge(shot)+s.score*60;if(v>bv){bv=v;best=shot}}
  if(!best||bv<0){ // nothing to pot: find any safe hit
    for(let n=0;n<(level==='easy'?20:90);n++){
      const t=st.balls[legal(st)[Math.floor(rand()*legal(st).length)]];let dx,dy;
      if(n%2){dx=rand()*2-1;dy=rand()*2-1}else{dx=t[0]-cue[0]+(rand()-.5)*30;dy=t[1]-cue[1]+(rand()-.5)*30}
      const l=Math.sqrt(dx*dx+dy*dy)||1,shot={dx:dx/l,dy:dy/l,p:.25+rand()*.6,sx:0,sy:0,cue:place,call:onEight(st,side)?Math.floor(rand()*6):null};
      const v=judge(shot);if(v>bv){bv=v;best=shot}if(bv>=0&&n>25)break}}
  return tidy(jitter(best))}

const Rules={W,H,R,STEP,MAXV,POCKETS,RAILS,AIM,HEAD,rack,start,simulate,fresh,apply,legal,left,onEight,groupOf,free,clear,choose};
if(typeof window==='undefined'){module.exports=Rules;return}
window.IbiPoolRules=Rules;
})();
