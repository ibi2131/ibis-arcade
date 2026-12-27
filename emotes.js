// Ibi's Arcade: in-game emotes. Free text shouts, and animated faces made from your own pet.
(()=>{
const S=window.IbiStyle;
const TEXT={ez:'Ez',nice:'Nice one',noob:'Noob',wp:'Well played',gg:'GG',bad:"You're so bad",haha:'Hahaha'};
// name, price (0 = free)
const FACES={laugh:['Dying laughing',0],cry:['Crying',0],angry:['Raging',0],cool:['Too cool',150],love:['Love it',150],shock:['No way',150],sleepy:['Boring',150],party:['Party',150]};
const INK='#1d1b26';
const p=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`, l=(d,c=INK,w=2.4,x='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const o=(x,y,a,b,f,x2='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${x2}/>`;
const heart=(x,y,s,cls)=>`<g transform="translate(${x} ${y}) scale(${s})"><path class="${cls}" d="M0 5C-9-2-6-10 0-5C6-10 9-2 0 5Z" fill="#ff3d6e" stroke="#fff" stroke-width=".8"/></g>`;

function face(mood,pet){
  const k=S.ANIMALS[pet]?pet:'cat',[,c,d,b]=S.ANIMALS[k];
  const skin=k==='panda'?d:c;
  const noEyes=o(23,35,7,7,skin)+o(41,35,7,7,skin), noMouth=o(32,48,12,8,b);
  const bigMouth=p('M21 44Q32 45 43 44Q41 58 32 58Q23 58 21 44Z','#4a1020',`stroke="${INK}" stroke-width="1.6"`)+p('M25 53Q32 48 39 53Q36 57 32 57Q28 57 25 53Z','#ff6f91');
  const frown=l('M25 52Q32 44 39 52');
  const extra={
    laugh:noEyes+l('M18 37Q23 30 28 37M36 37Q41 30 46 37')+noMouth+bigMouth+p('M15 37Q6 40 9 46Q15 47 15 37Z','#63c8ff','class="em-tl"')+p('M49 37Q58 40 55 46Q49 47 49 37Z','#63c8ff','class="em-tr"'),
    cry:noEyes+l('M18 34Q23 39 28 34M36 34Q41 39 46 34')+noMouth+frown+[19,45].map(x=>p(`M${x} 38h7q2 14 0 24h-7q-2-10 0-24Z`,'#63c8ff','class="em-stream" opacity=".85"')).join(''),
    angry:o(32,37,22,22,'#ff2b2b','class="em-red"')+l('M15 26L28 33M49 26L36 33',INK,3.4)+noMouth+frown+`<g class="em-pop">${l('M49 14q5 3 3 8M58 13q-5 3-3 8M47 22q5-2 7 3M60 21q-5-2-7 3','#ff2b2b',2.2)}</g>`,
    cool:`<g class="em-drop">${p('M11 30h19v4q-1 9-9 9t-10-9ZM34 30h19v4q-2 9-10 9t-9-9Z',INK)}${l('M28 31h8M11 31L7 29M53 31l4-2',INK,2.6)}${l('M15 33l5 0M38 33l5 0','#fff',2)}</g>`+noMouth+l('M26 49Q36 54 41 45'),
    love:noEyes+heart(23,35,1.05,'em-beat')+heart(41,35,1.05,'em-beat')+noMouth+bigMouth+heart(8,18,.7,'em-up')+heart(57,12,.9,'em-up late'),
    shock:o(23,34,7.5,8.5,'#fff',`stroke="${INK}" stroke-width="1.6"`)+o(41,34,7.5,8.5,'#fff',`stroke="${INK}" stroke-width="1.6"`)+o(23,34,2.2,2.2,INK)+o(41,34,2.2,2.2,INK)+noMouth+o(32,51,6,8,'#4a1020',`stroke="${INK}" stroke-width="1.6"`)+l('M5 14l6 6M59 14l-6 6M32 2v7','#ffc93c',3,'class="em-pop"'),
    sleepy:noEyes+l('M18 36h10M36 36h10')+noMouth+o(32,49,3.5,3,'#4a1020')+`<g class="em-up"><path d="M46 16h7l-7 8h7" fill="none" stroke="#9fb4ff" stroke-width="2.4"/></g><g class="em-up late"><path d="M54 2h9l-9 10h9" fill="none" stroke="#9fb4ff" stroke-width="2.6"/></g>`,
    party:noEyes+l('M18 37Q23 30 28 37M36 37Q41 30 46 37')+noMouth+bigMouth+p('M20 19L34-2L44 18Z','#6c5cff',`stroke="#fff" stroke-width="1.4"`)+o(34,-1,3.5,3.5,'#ffc93c')+[[4,10,'#ff5d6c'],[58,8,'#3ee08f'],[10,0,'#4fe3ff'],[52,24,'#ffc93c'],[2,30,'#c77dff'],[61,36,'#ff5d6c']].map(([x,y,f],i)=>`<rect class="em-conf" style="animation-delay:${-i*.17}s" x="${x}" y="${y}" width="4" height="4" fill="${f}"/>`).join('')
  }[mood]||'';
  return `<svg class="em-face em-${mood}" viewBox="-5 -5 74 74" aria-hidden="true">${S.art(k).replace(/^<svg[^>]*>|<\/svg>$/g,'')}${extra}</svg>`}

function h(tag,props,...kids){const[t,...c]=tag.split('.'),e=document.createElement(t);if(c.length)e.className=c.join(' ');
  Object.assign(e,props||{});e.append(...kids.flat().filter(k=>k!=null&&k!==false&&k!==''));return e}
const faceEl=(mood,pet)=>{const e=h('span.em-art');e.innerHTML=face(mood,pet);return e};
let audio;
function chirp(a,b){try{audio||=new AudioContext();const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='triangle';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+.16);
  g.gain.setValueAtTime(.13,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.21)}catch{}}

const css=`
.em-btn{position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom,0px));width:52px;height:52px;border-radius:50%;border:2px solid #ffffff40;background:var(--a);font-size:26px;padding:0;z-index:30;box-shadow:0 6px 18px #0008;transition:transform .25s var(--spring),opacity .2s}
.em-btn:active{transform:scale(.88)}.em-btn.wait{opacity:.45}
.em-panel{position:fixed;left:8px;right:8px;bottom:calc(136px + env(safe-area-inset-bottom,0px));max-width:420px;margin-left:auto;max-height:52dvh;overflow-y:auto;background:var(--card);border:1px solid #ffffff24;border-radius:18px;padding:12px;z-index:31;box-shadow:0 14px 40px #000a;display:grid;gap:10px;animation:em-in .25s var(--spring)}
@keyframes em-in{from{transform:translateY(16px) scale(.94);opacity:0}}
.em-says{display:flex;flex-wrap:wrap;gap:6px}
.em-says button{background:var(--rail);border:1px solid #ffffff20;border-radius:99px;padding:9px 13px;font-weight:700}
.em-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.em-grid button{background:var(--rail);border:2px solid transparent;border-radius:14px;padding:4px 2px 6px;display:grid;justify-items:center;gap:2px;font-size:11px;line-height:1.2}
.em-grid button.locked .em-art{opacity:.45;filter:grayscale(.7)}
.em-grid button.sure{border-color:#ffc93c}
.em-art{display:block;width:58px;height:58px}.em-art svg{width:100%;height:100%;display:block;overflow:visible}
.em-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px}
.em-pop-up{position:fixed;z-index:60;pointer-events:none;display:grid;justify-items:center;gap:2px;transform:translateX(-50%);animation:em-show 2.8s var(--spring) forwards}
.em-bubble{background:#fff;color:#1d1b26;border-radius:22px;padding:8px 14px;font:800 1.25rem var(--disp);white-space:nowrap;box-shadow:0 10px 26px #000a}
.em-bubble.art{padding:6px;border-radius:50%}.em-bubble .em-art{width:92px;height:92px}
.em-who{background:#000c;color:#fff;border-radius:99px;padding:2px 9px;font-size:11px;font-weight:700}
@keyframes em-show{0%{transform:translateX(-50%) scale(.2) translateY(30px);opacity:0}10%{transform:translateX(-50%) scale(1.18);opacity:1}16%,88%{transform:translateX(-50%) scale(1);opacity:1}100%{transform:translateX(-50%) translateY(-26px) scale(.8);opacity:0}}
.em-laugh{animation:em-hop .32s ease-in-out infinite alternate}@keyframes em-hop{to{transform:translateY(-6px) rotate(5deg)}}
.em-cry{animation:em-sob .6s ease-in-out infinite alternate}@keyframes em-sob{to{transform:translateY(3px) rotate(-3deg)}}
.em-angry{animation:em-shake .12s linear infinite alternate}@keyframes em-shake{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
.em-shock{animation:em-jump .7s ease-out infinite}@keyframes em-jump{30%{transform:scale(1.15)}}
.em-love,.em-party{animation:em-sway .7s ease-in-out infinite alternate}@keyframes em-sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}
.em-cool{animation:em-sway 1.1s ease-in-out infinite alternate}
.em-sleepy{animation:em-sob 1.4s ease-in-out infinite alternate}
.em-tl,.em-tr{animation:em-tear .5s linear infinite}@keyframes em-tear{to{transform:translateY(8px);opacity:0}}
.em-stream{animation:em-flow .45s ease-in-out infinite alternate}@keyframes em-flow{to{transform:translateY(3px);opacity:.55}}
.em-red{animation:em-red .5s ease-in-out infinite alternate;opacity:.12}@keyframes em-red{to{opacity:.38}}
.em-pop{animation:em-blip .5s ease-in-out infinite alternate}@keyframes em-blip{to{opacity:.3}}
.em-drop{animation:em-glasses 2s ease-out infinite}@keyframes em-glasses{0%{transform:translateY(-30px);opacity:0}30%,100%{transform:translateY(0);opacity:1}}
.em-beat{animation:em-beat .4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}@keyframes em-beat{to{transform:scale(1.22)}}
.em-up{animation:em-rise 1.3s ease-out infinite}.em-up.late{animation-delay:-.65s}@keyframes em-rise{from{transform:translateY(8px);opacity:0}30%{opacity:1}to{transform:translateY(-10px);opacity:0}}
.em-conf{animation:em-fall .9s linear infinite}@keyframes em-fall{to{transform:translateY(22px);opacity:0}}
.has-emotes .wrap{padding-bottom:84px}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);

// net: {sb, me, room (null when playing bots), people(), owned (Set), admin, buy(id)}
function mount(net){
  let dead=false,panel=null,channel=null,ready=false,cool=false,muted=false;
  const timers=new Set(),last={};
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(!dead)fn()},ms);timers.add(t)};
  try{muted=localStorage.getItem('ibi-emotes-off')==='1'}catch{}
  const btn=h('button.em-btn',{type:'button',ariaLabel:'Emotes',onclick:()=>panel?close():open()},'😆');
  document.body.append(btn);
  const me=()=>net.people()[net.me]||{};
  const owns=k=>!FACES[k][1]||net.admin||net.owned.has('emote:'+k);
  const valid=e=>TEXT[e]||(e?.startsWith('face:')&&FACES[e.slice(5)]);

  function show(uid,e,who,pet){
    const art=e.startsWith('face:');
    const anchor=uid&&document.querySelector(`[data-uid="${uid}"]`),r=anchor?.getBoundingClientRect();
    const el=h('div.em-pop-up',{role:'status'},h('div.em-bubble'+(art?'.art':''),null,art?faceEl(e.slice(5),pet):TEXT[e]),h('div.em-who',null,who));
    el.dataset.from=uid||'bot';
    document.querySelectorAll(`.em-pop-up[data-from="${el.dataset.from}"]`).forEach(x=>x.remove());
    const mine=uid===net.me,x=r?r.left+r.width/2:innerWidth*(mine?.68:.5),y=r?r.top:mine?innerHeight*.56:70;
    el.style.left=Math.min(innerWidth-84,Math.max(84,x))+'px';el.style.top=Math.max(8,Math.min(innerHeight-200,y-16))+'px';
    document.body.append(el);art?chirp(420,880):chirp(660,520);later(()=>el.remove(),2900)}

  function send(e){
    if(cool||me().muted)return;close();cool=true;btn.classList.add('wait');later(()=>{cool=false;btn.classList.remove('wait')},3000);
    show(net.me,e,'You',me().pet);
    if(net.room){if(ready)channel.send({type:'broadcast',event:'emote',payload:{u:net.me,e}})}
    else if(Math.random()<.65)later(()=>{ // bots talk back
      const texts=Object.keys(TEXT),faces=Object.keys(FACES),pets=Object.keys(S.ANIMALS);
      const pick=a=>a[Math.random()*a.length|0];
      if(!muted)show(null,Math.random()<.5?pick(texts):'face:'+pick(faces),'Bot',pick(pets))},900+Math.random()*900)}

  function close(){panel?.remove();panel=null}
  function open(){
    close();
    if(me().muted){panel=h('div.em-panel',null,h('div.mute',null,'You have been muted by the admin.'));return void document.body.append(panel)}
    const note=h('span.mute',null,'');
    const faces=Object.entries(FACES).map(([k,[name,price]])=>{const have=owns(k);
      const b=h('button'+(have?'':'.locked'),{type:'button',onclick:async()=>{
        if(owns(k))return send('face:'+k);
        const short=price-(me().coins||0);
        if(short>0)return void(note.textContent=short+' more coins needed');
        if(!b.classList.contains('sure')){b.classList.add('sure');return void(note.textContent='Tap again to buy '+name+' for '+price)}
        b.disabled=true;const ok=await net.buy('emote:'+k);if(dead)return;
        if(!ok){b.disabled=false;return void(note.textContent="Couldn't buy. Try again.")}
        net.owned.add('emote:'+k);open()}},faceEl(k,me().pet),h('span',null,have?name:'🔒 '+price));return b});
    const mute=h('button.ghost',{type:'button',onclick:()=>{muted=!muted;try{localStorage.setItem('ibi-emotes-off',muted?'1':'0')}catch{}open()}},muted?'🔇 Others muted':'🔊 Others on');
    panel=h('div.em-panel',null,h('div.em-says',null,Object.entries(TEXT).map(([k,t])=>h('button',{type:'button',onclick:()=>send(k)},t))),
      h('div.em-grid',null,faces),h('div.em-foot',null,note,mute));
    document.body.append(panel)}

  if(net.room){
    channel=net.sb.channel('emote-'+net.room).on('broadcast',{event:'emote'},({payload})=>{
      const{u,e}=payload||{},p=net.people()[u];
      if(dead||muted||!p||u===net.me||p.muted||!valid(e)||Date.now()-(last[u]||0)<2000)return;
      last[u]=Date.now();show(u,e,p.display_name,p.pet)}).subscribe(s=>{ready=s==='SUBSCRIBED'})}

  return ()=>{dead=true;timers.forEach(clearTimeout);close();btn.remove();document.querySelectorAll('.em-pop-up').forEach(e=>e.remove());if(channel)net.sb.removeChannel(channel)};
}
// shows up in the shop and in the admin's give/take box like any other item
S.KINDS.emote={field:'emote',label:'Emotes',items:FACES,name:k=>FACES[k][0],price:k=>FACES[k][1]};
window.IbiEmotes={TEXT,FACES,face,mount,icon:(k,pet)=>faceEl(k,pet)};
})();
