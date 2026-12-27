// UNO rules and bot. Cards: colour letter + r y g b, then 0-9, S skip, R reverse, D draw two. "W" wild, "F" wild draw four.
(()=>{
const COLORS=['r','y','g','b'];
function deck(){const d=[];for(const c of COLORS){d.push(c+'0');for(const v of '123456789SRD')d.push(c+v,c+v)}for(let i=0;i<4;i++)d.push('W','F');return d}
function random(n){const b=new Uint32Array(1),top=Math.floor(4294967296/n)*n;do{globalThis.crypto.getRandomValues(b)}while(b[0]>=top);return b[0]%n}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
const wild=c=>c==='W'||c==='F';

function create(players,rules={},cards=shuffle(deck())){
  const g={players,rules:{stack:false,drawmatch:false,sevenzero:false,teams:false,...rules},deck:cards.slice(),discard:[],hands:Array.from({length:players},()=>[]),
    color:'r',turn:0,dir:1,pending:0,ptype:null,bluff:false,from:null,drawn:null,called:Array(players).fill(false),vuln:null,winner:null,n:0,log:[]};
  if(players!==4)g.rules.teams=false;
  for(let i=0;i<7;i++)for(let s=0;s<players;s++)g.hands[s].push(g.deck.pop());
  let c=g.deck.pop();while(!/^[rygb][0-9]$/.test(c)){g.deck.unshift(c);c=g.deck.pop()}
  g.discard=[c];g.color=c[0];return g}
const top=g=>g.discard[g.discard.length-1];
const seat=(g,from,steps)=>((from+g.dir*steps)%g.players+g.players)%g.players;
const note=(g,e)=>{g.log.push({n:++g.n,...e});if(g.log.length>12)g.log.shift()};
function playable(g,c){
  if(g.pending)return g.rules.stack&&(c==='F'||(g.ptype==='D'&&c.slice(1)==='D'));
  return wild(c)||c[0]===g.color||(!wild(top(g))&&c.slice(1)===top(g).slice(1))}
const moves=(g,s=g.turn)=>s!==g.turn?[]:(g.drawn?[g.drawn]:g.hands[s]).filter(c=>playable(g,c));
function take(g,s,k){let got=0;for(;got<k;got++){
    if(!g.deck.length){if(g.discard.length<2)break;const keep=g.discard.pop();g.deck=shuffle(g.discard);g.discard=[keep]}
    g.hands[s].push(g.deck.pop())}
  if(g.hands[s].length>1)g.called[s]=false;return got}
function advance(g,steps=1){g.turn=seat(g,g.turn,steps);g.drawn=null}
// anyone who forgot to say UNO is safe once the next player does something
const moved=g=>{if(g.vuln!==null&&g.vuln!==g.turn)g.vuln=null};

function play(g,c,color,target){
  const s=g.turn,i=g.hands[s].indexOf(c);
  if(g.winner!==null||i<0||!moves(g).includes(c))return false;
  if(wild(c)&&!COLORS.includes(color))return false;
  const swap=g.rules.sevenzero&&c.slice(1)==='7'&&g.hands[s].length>1;
  if(swap&&(!(target>=0&&target<g.players)||target===s))return false;
  moved(g);const old=g.color;
  g.hands[s].splice(i,1);g.discard.push(c);g.color=wild(c)?color:c[0];g.drawn=null;
  note(g,{k:'play',s,c,col:g.color});
  if(!g.hands[s].length){g.winner=s;g.vuln=null;return true}
  let steps=1;const v=c.slice(1);
  if(c==='F'){g.bluff=g.hands[s].some(x=>x[0]===old);g.pending+=4;g.ptype='F';g.from=s}
  else if(v==='D'){g.pending+=2;g.ptype='D';g.from=null}
  else if(v==='S')steps=2;
  else if(v==='R'){g.dir=-g.dir;if(g.players===2)steps=2}
  else if(swap){[g.hands[s],g.hands[target]]=[g.hands[target],g.hands[s]];g.called[s]=g.called[target]=false;note(g,{k:'swap',s,t:target})}
  else if(g.rules.sevenzero&&v==='0'){const old2=g.hands.slice();for(let p=0;p<g.players;p++)g.hands[seat(g,p,1)]=old2[p];g.called.fill(false);note(g,{k:'rotate',s})}
  if(g.hands[s].length===1&&!g.called[s])g.vuln=s;else if(g.hands[s].length!==1){g.called[s]=false;if(g.vuln===s)g.vuln=null}
  advance(g,steps);return true}
function draw(g){
  const s=g.turn;if(g.winner!==null||g.drawn)return false;moved(g);
  if(g.pending){const got=take(g,s,g.pending);g.pending=0;g.ptype=null;g.from=null;note(g,{k:'draw',s,cnt:got});advance(g);return true}
  let cnt=0,c=null;
  do{if(!take(g,s,1))break;cnt++;c=g.hands[s][g.hands[s].length-1]}while(g.rules.drawmatch&&!playable(g,c));
  note(g,{k:'draw',s,cnt});
  if(c&&playable(g,c))g.drawn=c;else advance(g);return true}
function pass(g){if(g.winner!==null||!g.drawn)return false;note(g,{k:'pass',s:g.turn});advance(g);return true}
function challenge(g){
  const s=g.turn,f=g.from;if(g.winner!==null||g.ptype!=='F'||f===null)return false;moved(g);
  if(g.bluff){take(g,f,4);g.pending-=4;if(!g.pending)g.ptype=null;g.from=null;note(g,{k:'challenge',s,t:f,won:true})}
  else{const got=take(g,s,g.pending+2);g.pending=0;g.ptype=null;g.from=null;note(g,{k:'challenge',s,t:f,won:false,cnt:got});advance(g)}
  return true}
function uno(g,s){
  if(g.winner!==null)return false;
  if(g.vuln===s){g.vuln=null;g.called[s]=true}else if(g.turn===s&&g.hands[s].length<=2&&!g.called[s])g.called[s]=true;else return false;
  note(g,{k:'uno',s});return true}
function caught(g,by){
  const v=g.vuln;if(g.winner!==null||v===null||v===by)return false;g.vuln=null;take(g,v,2);note(g,{k:'catch',s:by,t:v});return true}

// ---- bot: returns what it wants to do, without looking at anyone else's cards ----
function think(g){
  const s=g.turn,hand=g.hands[s],list=moves(g);
  if(g.pending&&g.ptype==='F'&&g.from!==null&&!list.length&&g.hands[g.from].length>=5)return{a:'challenge'};
  if(!list.length)return{a:g.drawn?'pass':'draw'};
  const next=seat(g,s,1),mate=g.rules.teams&&(next+2)%4===s,danger=!mate&&g.hands[next].length<=2;
  const count=(c,skip)=>{const rest=hand.slice();rest.splice(rest.indexOf(skip),1);return rest.filter(x=>x[0]===c).length};
  const best=skip=>COLORS.reduce((a,c)=>count(c,skip)>count(a,skip)?c:a,'r');
  let pick=null,high=-1e9;
  for(const c of list){const v=c.slice(1);let score;
    if(c==='F')score=danger?80:5;else if(c==='W')score=8;
    else{score=v==='D'?(danger?90:40):v==='S'?(danger?70:35):v==='R'?(g.players===2?35:30):20+(+v);
      if(mate&&(v==='D'||v==='S'))score-=30;score+=count(c[0],c)*4}
    if(g.rules.sevenzero&&hand.length>1){
      if(v==='7')score+=(hand.length-1-Math.min(...g.hands.filter((_,i)=>i!==s).map(h=>h.length)))*20;
      if(v==='0')score+=(hand.length-1-g.hands[seat(g,s,-1)].length)*15}
    if(score>high){high=score;pick=c}}
  let target=null;for(let i=0;i<g.players;i++)if(i!==s&&(target===null||g.hands[i].length<g.hands[target].length))target=i;
  return{a:'play',card:pick,color:wild(pick)?best(pick):null,target}}
function act(g,m=think(g)){
  if(m.a==='play'){if(g.hands[g.turn].length===2)uno(g,g.turn);return play(g,m.card,m.color,m.target)}
  return{draw,pass,challenge}[m.a](g)}

// what one player is allowed to see
const view=(g,me)=>({players:g.players,rules:g.rules,counts:g.hands.map(h=>h.length),hand:me===null?[]:g.hands[me].slice(),top:top(g),color:g.color,turn:g.turn,dir:g.dir,
  pending:g.pending,challenge:g.ptype==='F'&&g.from!==null&&me===g.turn,playable:me===null?[]:moves(g,me),drawn:me===g.turn?g.drawn:null,
  vuln:g.vuln,called:g.called.slice(),left:g.deck.length,winner:g.winner,n:g.n,log:g.log.slice()});

const api={COLORS,deck,shuffle,wild,create,playable,moves,play,draw,pass,challenge,uno,caught,think,act,view};
if(typeof window!=='undefined')window.IbiUnoRules=api;else module.exports=api;
})();
