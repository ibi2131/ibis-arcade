// Ibi's Arcade: racing tracks, driving, power-ups and bots. No screen code here, so it can be tested on its own.
(()=>{
const HW=105,WALL=185,R=24,LAPS=3,STEP=1/120,MAXS=520,SPACING=14;
const TRACKS=[
  {id:0,name:'Sunny Oval',blurb:'Easy and fast',ground:'#2f7d4a',edge:'#ffffff',
    pts:[[500,700],[1300,420],[2100,700],[2250,1700],[2100,2700],[1300,3000],[500,2700],[350,1700]]},
  {id:1,name:'Snake Pass',blurb:'Lots of bends',ground:'#9a7b45',edge:'#ffe08a',
    pts:[[450,500],[1500,380],[2200,620],[2150,1150],[1350,1300],[1150,1700],[1600,2050],[2200,2250],[2200,2900],[1500,3150],[600,3050],[380,2500],[800,2000],[420,1500],[350,950]]},
  {id:2,name:'Harbour Loop',blurb:'A tight hairpin',ground:'#1f5d86',edge:'#ff7b7b',
    pts:[[500,450],[1300,380],[2100,480],[2250,1100],[1800,1500],[1100,1550],[900,1850],[1200,2150],[2000,2200],[2280,2700],[1900,3100],[900,3120],[400,2750],[350,1500]]},
  {id:3,name:'Night City',blurb:'Sharp corners',ground:'#252a45',edge:'#5ce1ff',
    pts:[[420,420],[1100,400],[1350,650],[1350,1100],[1650,1330],[2150,1350],[2300,1650],[2250,2900],[1950,3150],[1450,3050],[1300,2600],[1000,2350],[500,2300],[330,2000],[330,700]]}];

// smooth closed curve through the points, resampled evenly
function build(t){
  if(t.s)return t;const P=t.pts,n=P.length,raw=[];
  for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];
    for(let k=0;k<40;k++){const u=k/40,u2=u*u,u3=u2*u,f=j=>.5*(2*b[j]+(c[j]-a[j])*u+(2*a[j]-5*b[j]+4*c[j]-d[j])*u2+(3*b[j]-a[j]-3*c[j]+d[j])*u3);raw.push([f(0),f(1)])}}
  const s=[];let left=0;
  for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]);let at=left;
    while(at<len){const u=at/len;s.push({x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u});at+=SPACING}left=at-len}
  s.forEach((p,i)=>{const q=s[(i+1)%s.length],o=s[(i+s.length-1)%s.length],dx=q.x-o.x,dy=q.y-o.y,l=Math.hypot(dx,dy);p.tx=dx/l;p.ty=dy/l});
  t.s=s;t.N=s.length;t.w=2600;t.h=3500;
  t.boxes=[.17,.45,.72].flatMap(f=>[-60,0,60].map(off=>{const p=s[Math.floor(f*s.length)];return{x:p.x-p.ty*off,y:p.y+p.tx*off}}));
  return t}

// the starting grid: two by two, just behind the line
function car(track,seat){
  const{s,N}=build(track),idx=N-6-(seat>>1)*6,p=s[idx],off=seat%2?50:-50;
  return{seat,x:p.x-p.ty*off,y:p.y+p.tx*off,a:Math.atan2(p.ty,p.tx),vx:0,vy:0,idx,lap:-1,steer:0,brake:false,boost:0,spin:0,shield:0,item:null,done:null,offroad:false,wall:false,stuck:0,best:-N}}
const progress=(c,N)=>c.lap*N+c.idx;

// keeps track of how far round the car is. only looks near where it was, so there are no shortcuts
function locate(track,c){
  const{s,N}=track;let best=c.idx,bd=1e18;
  for(let k=-14;k<=22;k++){const i=(c.idx+k+N)%N,d=(c.x-s[i].x)**2+(c.y-s[i].y)**2;if(d<bd){bd=d;best=i}}
  if(best-c.idx<-N/2)c.lap++;else if(best-c.idx>N/2)c.lap--;
  c.idx=best;return Math.sqrt(bd)}

function drive(track,c,dt,power=1){
  const fx=Math.cos(c.a),fy=Math.sin(c.a);
  let f=c.vx*fx+c.vy*fy,l=-c.vx*fy+c.vy*fx;
  const spinning=c.spin>0,top=(c.boost>0?MAXS*1.5:MAXS*power)*(c.offroad&&c.boost<=0?.55:1);
  if(spinning){f*=Math.exp(-2.2*dt)}
  else if(c.brake){f=Math.max(-90,f-620*dt)}
  else if(f<top)f=Math.min(top,f+(c.boost>0?900:330)*dt);
  else f=Math.max(top,f-420*dt);
  l*=Math.exp(-7*dt);
  if(!spinning)c.a+=c.steer*2.7*dt*Math.max(.45,Math.min(1,Math.abs(f)/200));
  const gx=Math.cos(c.a),gy=Math.sin(c.a);
  c.vx=gx*f-gy*l;c.vy=gy*f+gx*l;c.x+=c.vx*dt;c.y+=c.vy*dt;
  for(const k of['boost','spin','shield'])if(c[k]>0)c[k]=Math.max(0,c[k]-dt);
  const d=locate(track,c),p=track.s[c.idx];
  c.offroad=d>HW;c.wall=false;
  if(d>WALL-R){ // the barrier
    const nx=(c.x-p.x)/d,ny=(c.y-p.y)/d;c.x=p.x+nx*(WALL-R);c.y=p.y+ny*(WALL-R);c.wall=true;
    const out=c.vx*nx+c.vy*ny;if(out>0){c.vx-=nx*out*1.3;c.vy-=ny*out*1.3}
    // turn the nose back along the road so nobody stays stuck
    let want=Math.atan2(p.ty,p.tx);if(Math.cos(c.a-want)<0)want+=Math.PI;
    c.a+=Math.atan2(Math.sin(want-c.a),Math.cos(want-c.a))*Math.min(1,3*dt)}
}

// cars bounce off each other. only cars in "mine" get moved
function bump(cars,mine){
  for(const a of mine)for(const b of cars){if(a===b)continue;const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);if(d>=R*2||!d)continue;
    const nx=dx/d,ny=dy/d,push=(R*2-d)/(mine.includes(b)?2:1);a.x+=nx*push;a.y+=ny*push;
    const rel=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(rel<0){a.vx-=nx*rel*.6;a.vy-=ny*rel*.6}}}

// ----- power-ups -----
const ITEMS={boost:'🚀 Boost',oil:'🛢️ Oil',rocket:'🎯 Rocket',shield:'🛡️ Shield'};
// cars at the back get the better ones
function roll(place,count,rand=Math.random){
  const back=count>1?place/(count-1):.5,w={boost:2+back*3,rocket:back*3+.3,oil:3-back*2,shield:2-back};
  let t=rand()*Object.values(w).reduce((a,b)=>a+b,0);for(const k in w)if((t-=w[k])<0)return k;return'boost'}
const places=(track,cars)=>[...cars].sort((a,b)=>a.done!==null||b.done!==null?(a.done??1e9)-(b.done??1e9):progress(b,track.N)-progress(a,track.N));
function hit(c){if(c.done!==null)return false;if(c.shield>0){c.shield=0;return false}c.spin=1.1;c.boost=0;return true}
// uses the car's item. returns the thing it puts on the road, if any
function use(track,c,cars,id){
  const k=c.item;if(!k||c.spin>0)return null;c.item=null;
  if(k==='boost'){c.boost=1.5;return null}
  if(k==='shield'){c.shield=7;return null}
  if(k==='oil')return{k:'oil',id,owner:c.seat,x:c.x-Math.cos(c.a)*60,y:c.y-Math.sin(c.a)*60,age:0};
  const order=places(track,cars),me=order.indexOf(c);
  return{k:'rocket',id,owner:c.seat,target:me>0?order[me-1].seat:-1,x:c.x,y:c.y,at:c.idx,age:0}}
// moves a thing on the road. returns false when it should disappear
function fly(track,o,cars,dt){
  o.age+=dt;
  if(o.k==='oil')return o.age<25;
  const t=cars.find(c=>c.seat===o.target),near=t&&Math.hypot(t.x-o.x,t.y-o.y)<260;
  let tx,ty;
  if(near){tx=t.x;ty=t.y}else{o.at=(o.at+Math.max(1,Math.round(1150*dt/SPACING*1)))%track.N;const p=track.s[(o.at+4)%track.N];tx=p.x;ty=p.y}
  const dx=tx-o.x,dy=ty-o.y,d=Math.hypot(dx,dy)||1,step=Math.min(d,1150*dt);o.x+=dx/d*step;o.y+=dy/d*step;o.a=Math.atan2(dy,dx);
  return o.age<(t?6:2)}
const touches=(o,c)=>Math.hypot(o.x-c.x,o.y-c.y)<(o.k==='oil'?R+22:R+14)&&(o.k==='oil'?o.owner!==c.seat||o.age>1.2:o.owner!==c.seat);

// ----- bots -----
const LEVELS={easy:{power:.78,look:9,wobble:.35,smart:0},medium:{power:.9,look:11,wobble:.15,smart:.6},hard:{power:1,look:12,wobble:.03,smart:1}};
function bot(track,c,cars,level,t){
  const L=LEVELS[level],{s,N}=track,lane=((c.seat*53)%90-45)+Math.sin(t*.9+c.seat*2)*L.wobble*80;
  const p=s[(c.idx+L.look)%N],far=s[(c.idx+L.look+14)%N],tx=p.x-p.ty*lane,ty=p.y+p.tx*lane;
  const want=Math.atan2(ty-c.y,tx-c.x),diff=Math.atan2(Math.sin(want-c.a),Math.cos(want-c.a));
  c.steer=Math.max(-1,Math.min(1,diff*2.6));
  const bend=Math.abs(Math.atan2(Math.sin(Math.atan2(far.ty,far.tx)-c.a),Math.cos(Math.atan2(far.ty,far.tx)-c.a)));
  c.brake=bend>1.35&&Math.hypot(c.vx,c.vy)>MAXS*.72;
  if(!c.item||Math.random()>STEP*(.6+L.smart*2))return false;
  const me=progress(c,N),gaps=cars.filter(o=>o!==c).map(o=>progress(o,N)-me);
  if(!L.smart)return true;
  return c.item==='shield'||c.item==='boost'&&bend<.5||c.item==='oil'&&gaps.some(g=>g<0&&g>-30)||c.item==='rocket'&&gaps.some(g=>g>0)}

const api={HW,WALL,R,LAPS,STEP,MAXS,TRACKS,ITEMS,LEVELS,build,car,progress,locate,drive,bump,roll,places,hit,use,fly,touches,bot};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else window.IbiRaceRules=api;
})();
