// Ludo rules and bot brain. Seats go clockwise: 0 red, 1 green, 2 yellow, 3 blue.
// A token's progress: -1 yard, 0..50 shared track, 51..55 home column, 56 finished.
(()=>{
const SAFE=[0,8,13,21,26,34,39,47], start=s=>s*13;
const square=(s,p)=>(start(s)+p)%52;

// a fair die: throw away bytes that would favour some faces
function die(){const b=new Uint8Array(1);do{globalThis.crypto.getRandomValues(b)}while(b[0]>=252);return 1+b[0]%6}

const create=seats=>({seats:seats.slice(),pos:Array(16).fill(-1),turn:seats.findIndex(x=>x),die:0,phase:'roll',sixes:0,winner:null,n:0,log:[]});
const copy=g=>({...g,pos:g.pos.slice(),log:g.log.slice()});
const legal=(g,d=g.die,s=g.turn)=>[0,1,2,3].filter(t=>{const p=g.pos[s*4+t];return p<0?d===6:p+d<=56});
const pass=g=>{do{g.turn=(g.turn+1)%4}while(!g.seats[g.turn]);g.sixes=0;g.phase='roll'};
const note=(g,e)=>{g.log.push({n:++g.n,...e});if(g.log.length>12)g.log.shift();return g.log[g.log.length-1]};

function roll(g,d=die()){
  const s=g.turn;g.die=d;g.sixes=d===6?g.sixes+1:0;
  if(g.sixes===3){const e=note(g,{k:'roll',s,d,why:'three'});pass(g);return e}
  if(!legal(g,d).length){const e=note(g,{k:'roll',s,d,why:'none'});if(d===6)g.phase='roll';else pass(g);return e}
  g.phase='move';return note(g,{k:'roll',s,d})}

function move(g,t){
  const s=g.turn,d=g.die,i=s*4+t,from=g.pos[i],to=from<0?0:from+d,cap=[];g.pos[i]=to;
  if(to<=50&&!SAFE.includes(square(s,to)))for(let o=0;o<4;o++)if(o!==s&&g.seats[o])for(let k=0;k<4;k++){const p=g.pos[o*4+k];
    if(p>=0&&p<=50&&square(o,p)===square(s,to)){g.pos[o*4+k]=-1;cap.push(o*4+k)}}
  const e=note(g,{k:'move',s,d,t,from,to,cap});
  if([0,1,2,3].every(k=>g.pos[s*4+k]===56)){g.winner=s;g.phase='over'}
  else if(d===6||cap.length||to===56)g.phase='roll';
  else pass(g);
  return e}

// ---- bot ----
// chance that some opponent can land on this token before it moves again
function danger(g,s,p){
  if(p<0||p>50)return 0;const at=square(s,p);if(SAFE.includes(at))return 0;let safe=1;
  for(let o=0;o<4;o++){if(o===s||!g.seats[o])continue;let reach=0,yard=false;
    for(let k=0;k<4;k++){const q=g.pos[o*4+k];if(q<0){yard=true;continue}if(q>50)continue;
      const gap=(at-square(o,q)+52)%52;if(!gap||q+gap>50)continue;
      reach+=gap<=6?1/6:gap<=12?1/30:0}
    const out=(at-start(o)+52)%52;if(yard&&out>0&&out<=6)reach+=1/36;
    safe*=1-Math.min(reach,.85)}
  return 1-safe}
// how good a position looks for seat s
const W={out:22,home:30,done:25,safe:5,risk:.6,foe:1.3,lead:.3,back:.12};
function worth(g,s){
  let v=0;
  for(let k=0;k<4;k++){const p=g.pos[s*4+k];if(p<0)continue;
    v+=W.out+p+(p>50?W.home:0)+(p===56?W.done:0);
    if(p<=50){const at=square(s,p);if(SAFE.includes(at))v+=W.safe;v-=danger(g,s,p)*(p+W.out+6)*W.risk;
      // sitting just behind an enemy is a chance to strike next turn
      for(let o=0;o<4;o++)if(o!==s&&g.seats[o])for(let j=0;j<4;j++){const q=g.pos[o*4+j];if(q<0||q>50||SAFE.includes(square(o,q)))continue;
        const gap=(square(o,q)-at+52)%52;if(gap>0&&gap<=6&&p+gap<=50)v+=(q+W.out)*W.back/6}}}
  const foes=[0,1,2,3].filter(o=>o!==s&&g.seats[o]).map(o=>[0,1,2,3].reduce((a,k)=>{const p=g.pos[o*4+k];return a+(p<0?0:W.out+p+(p>50?W.home:0))},0));
  if(foes.length)v-=W.foe*foes.reduce((a,b)=>a+b,0)/foes.length+W.lead*Math.max(...foes);
  return v}
function choose(g){
  const s=g.turn,list=legal(g);let best=list[0],top=-Infinity;
  for(const t of list){const x=copy(g);move(x,t);
    let v=x.winner===s?1e9:worth(x,s);
    if(x.turn===s&&x.winner===null)v+=9; // earned another roll
    if(v>top){top=v;best=t}}
  return best}

const api={SAFE,square,die,create,legal,roll,move,choose,danger,worth,copy,W};
if(typeof window!=='undefined')window.IbiLudoRules=api;else module.exports=api;
})();
