// Ibi's Arcade: Word Duel. Everyone hunts the same hidden 5 letter word. Bots, one phone, and online for 2 to 4.
(()=>{
const SIZES=[[3,'3 words'],[5,'5 words'],[7,'7 words']];
// g = right letter, right spot. y = in the word somewhere else. x = not (or not that many times) in the word
function marks(guess,ans){
  const out=['x','x','x','x','x'],left={};
  for(let i=0;i<5;i++)if(guess[i]===ans[i])out[i]='g';else left[ans[i]]=(left[ans[i]]||0)+1;
  for(let i=0;i<5;i++)if(out[i]!=='g'&&left[guess[i]]>0){out[i]='y';left[guess[i]]--}
  return out.join('')}
// what a bot types next, given what it has seen. easy forgets things, hard uses every clue
function botGuess(level,seen,list,rnd=Math.random){
  const use=level==='hard'?seen:level==='medium'?seen.slice(-2):seen.slice(-1).filter(()=>rnd()<.6);
  const tried=new Set(seen.map(s=>s[0]));
  const fits=list.filter(w=>!tried.has(w)&&use.every(([g,m])=>marks(g,w)===m));
  const from=fits.length?fits:list;
  // hard starts with a word that has five different common letters
  if(level==='hard'&&!seen.length){const good=from.filter(w=>new Set(w).size===5&&[...w].filter(c=>'aeorstln'.includes(c)).length>=4);if(good.length)return good[rnd()*good.length|0]}
  return from[rnd()*from.length|0]}
if(typeof module!=='undefined'){module.exports={marks,botGuess};return}

const S=window.IbiShell,{h,beep,COL}=S,W=window.IbiWords;
const style=document.createElement('style');style.textContent=`
.wd{display:grid;gap:8px;justify-items:center;--t:clamp(32px,calc((100dvh - 500px)/6),52px)}
.wd-rows{display:grid;gap:4px}
.wd-row{display:grid;grid-template-columns:repeat(5,var(--t));gap:4px}
.wd-row i{height:var(--t);border-radius:8px;border:2px solid #ffffff1f;display:grid;place-items:center;font:800 calc(var(--t)*.55) var(--disp);font-style:normal;text-transform:uppercase}
.wd-row i.on{border-color:#ffffff66;animation:wd-pop .15s}
.wd-row i.g,.wd-key.g{background:#2e9e58;border-color:#2e9e58;color:#fff}
.wd-row i.y,.wd-key.y{background:#c79a1c;border-color:#c79a1c;color:#fff}
.wd-row i.x{background:#3a3d4a;border-color:#3a3d4a;color:#fff}
.wd-row.flip i{animation:wd-flip .5s both;animation-delay:calc(var(--i)*.12s)}
.wd-row.no{animation:wd-no .35s}
.wd-others{display:flex;gap:14px;justify-content:center;min-height:0;flex-wrap:wrap}
.wd-others>div{display:grid;gap:2px;justify-items:center;font-size:11px;font-weight:700}
.wd-mini{display:grid;grid-template-columns:repeat(5,9px);gap:2px}
.wd-mini i{width:9px;height:9px;border-radius:2px;background:#ffffff14}
.wd-mini i.g{background:#2e9e58}.wd-mini i.y{background:#c79a1c}.wd-mini i.x{background:#565a6b}
.wd-kb{display:grid;gap:5px;width:100%;user-select:none;-webkit-user-select:none}
.wd-kr{display:flex;gap:4px;justify-content:center}
.wd-key{flex:1;max-width:42px;height:46px;padding:0;border:0;border-radius:7px;background:var(--card);font-weight:800;text-transform:uppercase;min-width:0;touch-action:manipulation}
.wd-key.wide{flex:1.6;max-width:62px;font-size:12px}
.wd-key.x{opacity:.35}
body:has(.wd) .em-btn{bottom:auto;top:176px;right:16px;width:40px;height:40px;font-size:20px}
@keyframes wd-pop{50%{transform:scale(1.12)}}
@keyframes wd-flip{0%{transform:rotateX(0)}49%{transform:rotateX(90deg);background:none;border-color:#ffffff66}100%{transform:rotateX(0)}}
@keyframes wd-no{25%,75%{transform:translateX(-7px)}50%{transform:translateX(7px)}}
`;document.head.append(style);

// the grid and keyboard. onGuess(word) is called with a real word
function board(onGuess,cleanup){
  const rows=h('div.wd-rows'),others=h('div.wd-others'),kb=h('div.wd-kb'),el=h('div.wd',null,others,rows,kb);
  let typed='',open=false,count=0,list=[],max=6;const keys={};
  const draw=(flipRow=-1)=>{
    rows.replaceChildren(...Array.from({length:max},(_,r)=>{
      const done=list[r],live=r===list.length&&open;
      const row=h('div.wd-row'+(r===flipRow?'.flip':''),null,Array.from({length:5},(_,i)=>{
        const ch=done?done[0][i]||'':live?typed[i]||'':'',cls=done?'.'+done[1][i]:live&&typed[i]?'.on':'';
        const c=h('i'+cls,null,ch);c.style.setProperty('--i',i);return c}));
      return row}));
    const rank={x:1,y:2,g:3},best={};
    for(const[w,m]of list)for(let i=0;i<5;i++)if(w[i]&&(rank[m[i]]||0)>(rank[best[w[i]]]||0))best[w[i]]=m[i];
    for(const k in keys)keys[k].className='wd-key'+(best[k]?' '+best[k]:'')};
  const nope=()=>{const row=rows.children[list.length];row?.classList.remove('no');void row?.offsetWidth;row?.classList.add('no');beep(150,.15,'sawtooth')};
  function press(k){
    if(!open)return;
    if(k==='back')typed=typed.slice(0,-1);
    else if(k==='enter'){if(typed.length<5||!W.ALL.has(typed))return nope();const w=typed;typed='';return onGuess(w)}
    else if(typed.length<5){typed+=k;beep(400+typed.length*40,.03)}
    draw()}
  for(const[i,line]of['qwertyuiop','asdfghjkl','zxcvbnm'].entries()){
    const key=(k,label,wide)=>h('button.wd-key'+(wide?'.wide':''),{type:'button',ariaLabel:label||k,onclick:()=>press(k)},label||k);
    const row=[...line].map(c=>keys[c]=key(c));
    if(i===2){row.unshift(key('enter','Enter',true));row.push(key('back','⌫',true))}
    kb.append(h('div.wd-kr',null,row))}
  const onKey=e=>{if(e.ctrlKey||e.metaKey||e.altKey||/INPUT|TEXTAREA/.test(e.target.tagName))return;
    const k=e.key.toLowerCase();if(k==='enter'){e.preventDefault();press('enter')}else if(k==='backspace')press('back');else if(/^[a-z]$/.test(k))press(k)};
  addEventListener('keydown',onKey);cleanup(()=>removeEventListener('keydown',onKey));
  return{el,
    // show these rows of [word, marks]. a new one flips over
    set(next,canType,rowsMax=6){const flip=next.length>count?next.length-1:-1;if(next.length!==count||canType!==open||rowsMax!==max){list=next;open=canType;max=rowsMax;count=next.length;if(!open)typed='';draw(flip)}},
    reset(){count=0;list=[];typed='';open=false;draw()},
    // the other players: colours only
    others(all){others.replaceChildren(...all.map(o=>{const name=h('span',null,o.name+(o.note?' '+o.note:''));name.style.color=o.color;
      return h('div',null,h('div.wd-mini',null,Array.from({length:30},(_,i)=>h('i'+(o.marks[i/5|0]?'.'+o.marks[i/5|0][i%5]:'')))),name)}))}}}

function solo(x){
  const{f,n,names,team,local,level,size,later}=x;
  const scores=names.map(()=>0),deck=[...W.A];let round=0,gen=0,live=true;
  x.cleanup(()=>{live=false});
  const b=board(w=>guess(w),x.cleanup);f.area.replaceChildren(b.el);
  let ans='',seen=[],turn=0,done=[],first=false;
  const max=()=>local?Math.max(6,n*2):6;
  const award=(i,tries)=>{const p=7-Math.min(6,tries)+(first?0:1);first=true;scores[i]+=p;return p};
  function next(){
    if(!live)return;
    round++;gen++;ans=deck.splice(Math.random()*deck.length|0,1)[0];first=false;b.reset();
    seen=names.map(()=>[]);done=names.map(()=>false);turn=(round-1)%n;
    draw();
    if(!local)for(let i=1;i<n;i++)botTurn(i,gen)}
  function draw(){
    f.scores(scores,local?turn:-1);
    if(local){b.set(seen[0],true,max());f.say('Word '+round+' of '+size+' · '+names[turn]+"'s guess")}
    else{b.set(seen[0],!done[0],6);f.say(done[0]?'Waiting for the bots…':'Word '+round+' of '+size);
      b.others(names.slice(1).map((nm,j)=>({name:nm,color:COL[j+1],marks:seen[j+1].map(s=>s[1]),note:done[j+1]?(seen[j+1].at(-1)?.[1]==='ggggg'?'✓':'✖'):''})))}}
  function guess(w){
    const m=marks(w,ans);
    if(local){
      seen[0].push([w,m]);
      if(m==='ggggg'){const p=award(turn,Math.ceil(seen[0].length/n));draw();beep(880,.2);return finish(names[turn]+' got it! +'+p)}
      if(seen[0].length>=max()){draw();return finish('Nobody got it')}
      turn=(turn+1)%n;draw();return}
    seen[0].push([w,m]);
    if(m==='ggggg'){done[0]=true;award(0,seen[0].length);beep(880,.2)}else if(seen[0].length>=6)done[0]=true;
    draw();check()}
  function botTurn(i,g){
    // once you're finished the bots hurry up
    const wait=done[0]?900:({easy:17000,medium:13000,hard:10000}[level])*(.6+Math.random()*.8);
    const at=performance.now()+wait;
    const tick=()=>{if(g!==gen||!live||done[i])return;
      if(performance.now()<at&&!done[0])return void later(tick,400);
      const w=botGuess(level,seen[i],W.A),m=marks(w,ans);seen[i].push([w,m]);
      if(m==='ggggg'){done[i]=true;award(i,seen[i].length)}else if(seen[i].length>=6)done[i]=true;
      draw();if(done[i])check();else botTurn(i,g)};
    later(tick,done[0]?900:400)}
  function check(){if(done.every(Boolean))finish(seen[0].at(-1)?.[1]==='ggggg'?'You got it!':'Out of guesses')}
  function finish(text){
    gen++;b.set(seen[0],false,max());f.scores(scores,-1);f.say(text+' · The word was '+ans.toUpperCase());
    const g=gen;
    later(()=>{if(g!==gen)return;if(round>=size){f.say('The last word was '+ans.toUpperCase());return x.over(scores)}next()},3500)}
  next()}

function online(x){
  const{f,me,names,end,nudge,later,sync,problem,net,room}=x;
  let mine=[],have=0,fetching=false,sending=false,seenLast=null,holding=false;
  const b=board(async w=>{
    const r=room();if(sending||holding||r.status!=='playing')return;
    sending=true;const{error}=await net.sb.rpc('word_guess',{rid:r.id,round:r.state.n,word:w});sending=false;if(x.gone())return;
    if(error)f.say(problem(error));sync()},x.cleanup);
  f.area.replaceChildren(b.el);
  // your own letters are kept on the server so nobody else can read them
  async function load(){
    if(fetching)return;fetching=true;const r=room();
    const{data,error}=await net.sb.rpc('word_mine',{rid:r.id});fetching=false;if(x.gone()||error||!data)return;
    if(data.n===room().state.n){mine=data.words;have=data.n}update()}
  function update(){
    const r=room(),s=r.state;
    f.scores(r.scores,-1,r.quit);
    const last=s.last;
    if(seenLast===null){seenLast=last?.n??0;if(last&&r.status==='done')seenLast=0}
    if(last&&last.n!==seenLast){
      // a round just ended: show your finished grid and the word for a moment
      seenLast=last.n;holding=true;
      const rows=(last.marks[me]||[]).map((m,i)=>[mine[i]||'     ',m]);b.set(rows,false);
      others(last.marks,[]);
      f.say((last.marks[me]?.at(-1)==='ggggg'?'You got it! ':'')+'The word was '+last.word.toUpperCase());beep(700,.2);
      later(()=>{holding=false;mine=[];b.reset();update()},4500)}
    if(r.status==='done'){
      if(!holding){f.say('Game over · The last word was '+(last?.word||'').toUpperCase());f.area.hidden=true;end()}
      return}
    if(holding)return;
    const my=s.marks[me]||[];
    if(have!==s.n){have=s.n;mine=[];b.reset()}
    if(my.length>mine.length)return void load();
    b.set(my.map((m,i)=>[mine[i],m]),!x.gone()&&my.length<6&&my.at(-1)!=='ggggg'&&!r.quit.includes(me));
    others(s.marks,r.quit);
    const finished=my.length>=6||my.at(-1)==='ggggg';
    const secs=Math.max(0,Math.ceil(r.left_ms/1000));
    f.say((finished?'Waiting for the others…':s.n>r.size?'Tie breaker!':'Word '+s.n+' of '+r.size)+(secs<=60?' · '+secs+'s':''));
    nudge()}
  function others(all,quit){b.others(names.map((nm,i)=>({i,name:nm,color:COL[i],marks:all[i]||[],note:quit.includes(i)?'left':(all[i]||[]).at(-1)==='ggggg'?'✓':(all[i]||[]).length>=6?'✖':''})).filter(o=>o.i!==me))}
  return{update}}

const WORD={id:'word-duel',name:'Word Duel',invite:'🔤',sizes:SIZES,size:3,sizeLabel:'How many words?',solo,online,
  how:'Find the hidden 5 letter word in 6 guesses. Green is right, yellow is in the wrong spot. Fewer guesses means more points, +1 for being first.'};
window.IbiWord={mount:(root,mode,net)=>S.mount(WORD,root,mode,net)};
})();
