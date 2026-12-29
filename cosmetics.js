// Ibi's Arcade: pets, themes and everything else coins can buy. All art is original.
(()=>{
const circle=(x,y,r,f,x2='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${x2}/>`;
const oval=(x,y,a,b,f,x2='')=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${x2}/>`;
const path=(d,f,x2='')=>`<path d="${d}" fill="${f}" ${x2}/>`;
const line=(d,c,w,x2='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x2}/>`;
const INK='#1d1b26';

// key: [name, main colour, shade, belly, price]
const ANIMALS={
  cat:['Cat','#ffb347','#e8892b','#fff1d6',500],bunny:['Bunny','#ffd3e0','#f29bb8','#fff',500],bear:['Bear','#c8925f','#9d6b3f','#f3d9bd',500],
  frog:['Frog','#72dc8c','#3fae62','#e6ffd0',500],dog:['Puppy','#e8b77a','#9b6236','#fff4e2',500],fox:['Fox','#ff8748','#d65a1f','#fff',500],
  panda:['Panda','#f7f7fa','#2b2a36','#fff',500],penguin:['Penguin','#4f5b8c','#343d63','#fff',500],koala:['Koala','#aab4c4','#7d879a','#eef1f6',700],
  monkey:['Monkey','#a8714a','#7a4c2e','#f6d3b0',700],owl:['Owl','#9b7ad8','#6c4fae','#efe6ff',700],tiger:['Tiger','#ffa023','#3a2414','#fff3de',900],
  lion:['Lion','#ffd065','#c9701f','#fff0cc',900],axolotl:['Axolotl','#ff9fc4','#ff5c97','#ffe3ee',900],dragon:['Dragon','#8f83ff','#5b4bd6','#d9f7c4',500],
  ghost:['Ghost','#e9f4ff','#a9c8ee','#fff',1200],unicorn:['Unicorn','#fdfbff','#c9a6ff','#fff',1800],phoenix:['Phoenix','#ff6a3d','#d92b52','#ffd873',2000]};
const rarity=k=>{const p=ANIMALS[k][4];return p>=1500?['Legendary','#ffc93c']:p>=900?['Epic','#c77dff']:p>=700?['Rare','#4cc9f0']:['Common','#8d93a5']};

// head drawn on a 64x64 box
function head(k){
  const[,c,d,b]=ANIMALS[k];
  const tri=(l,r,f,inner)=>path(l,f)+path(r,f)+(inner||'');
  const pointy=(f,i)=>path('M11 32Q9 8 15 6Q23 9 31 19Z',f)+path('M53 32Q55 8 49 6Q41 9 33 19Z',f)+path('M15 24Q14 12 17 11Q22 14 25 19Z',i)+path('M49 24Q50 12 47 11Q42 14 39 19Z',i);
  const round=(f,i)=>circle(15,20,10,f)+circle(49,20,10,f)+circle(15,20,5,i)+circle(49,20,5,i);
  const ears={
    cat:pointy(c,'#ff8fab'),fox:pointy(c,'#3a2414'),tiger:round(c,'#ffd9c2'),bear:round(c,b),panda:round(d,'#454353'),
    bunny:oval(22,15,7,15,c,'transform="rotate(-9 22 15)"')+oval(42,15,7,15,c,'transform="rotate(9 42 15)"')+oval(22,15,3,10,d,'transform="rotate(-9 22 15)"')+oval(42,15,3,10,d,'transform="rotate(9 42 15)"'),
    frog:circle(20,21,10,c)+circle(44,21,10,c),penguin:'',
    dog:'',koala:circle(12,25,13,c)+circle(52,25,13,c)+circle(12,25,7,'#ffd1dc')+circle(52,25,7,'#ffd1dc'),
    monkey:circle(9,36,9,c)+circle(55,36,9,c)+circle(9,36,5,b)+circle(55,36,5,b),
    owl:tri('M12 30L11 8L28 19Z','M52 30L53 8L36 19Z',d),
    lion:[0,30,60,90,120,150,180,210,240,270,300,330].map(a=>circle(32+25*Math.cos(a*Math.PI/180),37+24*Math.sin(a*Math.PI/180),8.5,d)).join(''),
    axolotl:[[14,24,4,14],[9,36,1,34],[14,48,5,54],[50,24,60,14],[55,36,63,34],[50,48,59,54]].map(([x,y,X,Y])=>line(`M${x} ${y}L${X} ${Y}`,d,5)+circle(X,Y,3.5,d)).join(''),
    dragon:path('M19 23Q9 14 13 3Q23 9 28 19Z','#ffd36b')+path('M45 23Q55 14 51 3Q41 9 36 19Z','#ffd36b'),
    ghost:'',unicorn:path('M13 30Q10 12 18 9Q25 14 29 20Z',c)+path('M51 30Q54 12 46 9Q39 14 35 20Z',c)+path('M27 18L32 0L37 18Z','#ffd04f')+line('M29 13L35 10M29.5 8L34 6','#e8a520',1.5),
    phoenix:path('M32 20Q22 12 24 1Q30 6 31 12Q33 2 41 0Q37 8 39 12Q43 8 47 8Q44 16 36 21Z','#ffc93c')}[k];
  const face={
    panda:oval(22,37,8,9,d,'transform="rotate(25 22 37)"')+oval(42,37,8,9,d,'transform="rotate(-25 42 37)"'),
    penguin:path('M32 26C24 17 12 24 14 38C16 52 25 57 32 57S48 52 50 38C52 24 40 17 32 26Z',b),
    fox:path('M10 39Q22 38 32 49Q42 38 54 39Q50 58 32 59Q14 58 10 39Z',b),
    tiger:oval(32,48,14,10,b)+line('M32 16v8M24 18l2 6M40 18l-2 6M11 37l8 2M12 45l7-1M53 37l-8 2M52 45l-7-1',d,3),
    dog:oval(32,48,13,10,b)+oval(42,33,8,9,d,'opacity=".55"'),monkey:path('M32 28C24 19 13 26 16 38C10 52 24 59 32 59S54 52 48 38C51 26 40 19 32 28Z',b),
    bear:oval(32,48,11,9,b),lion:oval(32,48,12,9,b),koala:oval(32,43,6,8,'#4b4757'),frog:oval(32,49,15,7,b,'opacity=".8"'),
    owl:circle(23,35,10,b)+circle(41,35,10,b),cat:oval(32,47,11,8,b)+line('M32 17v7M25 19l2 5M39 19l-2 5',d,2.5),
    axolotl:'',dragon:oval(32,49,12,8,b),ghost:'',unicorn:path('M40 17Q56 18 56 36Q50 26 42 28Q48 20 40 17Z','#ff9fd6')+path('M36 16Q48 12 52 22Q44 18 38 22Z','#8fd8ff'),
    bunny:oval(32,48,10,7,b),phoenix:oval(32,48,13,9,b)}[k]||'';
  const eye=x=>`<g class="eye">${circle(x,35,5.2,INK)}${circle(x+1.7,33.2,1.9,'#fff')}${circle(x-1.6,37,.9,'#fff')}</g>`;
  const beak=k==='penguin'||k==='owl'||k==='phoenix';
  const nose={dog:oval(32,43,4,3,INK),bear:oval(32,43,3.6,2.6,INK),lion:path('M28 42h8l-4 4Z','#8a3d1f'),cat:path('M29.5 42h5L32 45Z','#ff6f91'),tiger:path('M29 42h6L32 45.5Z','#ff6f91'),
    bunny:path('M29.5 42h5L32 45Z','#ff6f91'),koala:'',frog:circle(28,41,1,d)+circle(36,41,1,d),dragon:circle(28,45,1.3,d)+circle(36,45,1.3,d),fox:oval(32,44,3,2.3,INK),
    panda:oval(32,43,3.4,2.4,INK),monkey:circle(30,43,1.2,d)+circle(34,43,1.2,d),unicorn:'',ghost:'',axolotl:''}[k]||'';
  const mouth=beak?path('M27 41Q32 39 37 41L32 49Z','#ffb02e'):k==='ghost'?oval(32,47,3.5,4.5,INK):k==='frog'?line('M22 47Q32 55 42 47',INK,2):
    k==='axolotl'?line('M24 44Q32 52 40 44',INK,2):line(`M${k==='koala'?'28 52Q32 55 36 52':'32 45.5Q30 50 26.5 47.5M32 45.5Q34 50 37.5 47.5'}`,INK,1.7);
  return ears+circle(32,37,22,c)+path('M12 44Q18 60 32 59Q46 60 52 44Q46 54 32 54Q18 54 12 44Z',d,`opacity="${k==='panda'||k==='tiger'?0:.28}"`)
    +oval(23,22,8,4,'#fff','opacity=".25" transform="rotate(-30 23 22)"')+face+eye(23)+eye(41)+oval(16,44,3.8,2.6,'#ff5c8a','opacity=".45"')+oval(48,44,3.8,2.6,'#ff5c8a','opacity=".45"')+nose+mouth
    +(k==='dog'?path('M14 22Q2 22 4 40Q8 52 17 40Q18 28 24 20Z',d)+path('M50 22Q62 22 60 40Q56 52 47 40Q46 28 40 20Z',d):'')}
const art=k=>`<svg viewBox="-3 -3 70 70" aria-hidden="true">${head(k)}</svg>`;

// whole pet on a 100x110 box
function petArt(k){
  const[,c,d,b]=ANIMALS[k],limb=k==='panda'?d:c;
  const tails={cat:line('M68 88Q94 86 86 60',c,9)+line('M87 66L86 60',d,9),fox:path('M64 92Q100 96 92 54Q76 62 66 76Z',c)+path('M92 54Q84 60 82 70Q92 70 94 66Z','#fff'),
    dog:line('M68 86Q88 80 86 66',c,9),lion:line('M68 88Q92 90 88 68',c,6)+circle(88,66,7,d),tiger:line('M68 88Q96 88 86 58',c,9)+line('M85 74l8 1M83 64l8-3',d,3.5),
    monkey:line('M66 92Q96 98 92 72Q88 58 78 66Q74 74 82 76',d,6),dragon:path('M64 92Q90 100 92 72L98 74L90 60L80 74L86 73Q84 88 66 82Z',c),
    axolotl:path('M64 90Q98 92 94 62Q78 68 64 80Z',d,'opacity=".8"'),bunny:circle(76,88,10,'#fff'),bear:circle(72,86,7,d),panda:circle(72,86,7,d),
    unicorn:path('M66 80Q98 64 92 96Q86 84 78 92Q84 74 66 88Z','#ff9fd6')+path('M68 84Q90 76 88 90Q82 82 70 92Z','#8fd8ff'),
    phoenix:path('M62 86Q96 80 96 46Q86 58 80 56Q86 70 66 74Z','#ffc93c')+path('M64 92Q90 100 100 76Q88 84 78 80Z',d)}[k]||'';
  const wings={dragon:path('M30 66Q4 46 2 72Q10 68 14 76Q20 70 26 80Z',d)+path('M70 66Q96 46 98 72Q90 68 86 76Q80 70 74 80Z',d),
    phoenix:path('M32 68Q4 40 0 66Q8 66 8 74Q16 72 18 80Q24 76 30 84Z','#ffc93c')+path('M68 68Q96 40 100 66Q92 66 92 74Q84 72 82 80Q76 76 70 84Z','#ffc93c'),
    owl:oval(24,82,9,18,d,'transform="rotate(18 24 82)"')+oval(76,82,9,18,d,'transform="rotate(-18 76 82)"')}[k]||'';
  let body;
  if(k==='ghost')body=path('M26 70Q24 104 24 104Q31 97 37 104Q43 97 50 104Q57 97 63 104Q69 97 76 104Q76 90 74 70Z',c)+oval(20,76,8,5,c,'transform="rotate(-30 20 76)"')+oval(80,76,8,5,c,'transform="rotate(30 80 76)"');
  else{const feet=k==='penguin'||k==='owl'||k==='phoenix'?'#ffb02e':limb;
    body=oval(50,82,24,21,c)+oval(50,86,15,15,b)+(k==='tiger'?line('M28 76l8 3M28 85l8 1M72 76l-8 3M72 85l-8 1',d,3):'')
      +(k==='unicorn'?path('M45 78l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1Z','#ffd04f'):'')
      +oval(36,101,11,6.5,feet)+oval(64,101,11,6.5,feet)+(k==='owl'||k==='penguin'?'':oval(39,89,6,10,limb)+oval(61,89,6,10,limb)+line('M37 96v2M41 96v2M59 96v2M63 96v2',d,1.4,'opacity=".6"'))
      +(k==='penguin'?oval(25,82,6,15,c,'transform="rotate(22 25 82)"')+oval(75,82,6,15,c,'transform="rotate(-22 75 82)"'):'')}
  return `<svg viewBox="-4 -2 108 112" aria-hidden="true">${k==='ghost'?'':`<g class="tail">${tails}</g>`}<g class="wing">${wings}</g>${body}<g transform="translate(14.8 9) scale(1.1)">${head(k)}</g></svg>`}

const free=k=>['cat','bunny','fox','bear','panda','frog','penguin','dragon','dog','koala','monkey','owl'].includes(k);

// key: [name, colour 1, colour 2, price]
const THEMES={violet:['Violet','#6c5cff','#c66bff',0],sunset:['Sunset','#ff7a59','#ff5fa2',300],ocean:['Ocean','#1fb6ff','#3b5bff',300],mint:['Mint','#2fd19a','#1f9fb0',300],
  candy:['Candy','#ff8fc7','#ffd36b',300],night:['Night','#3a3f63','#14152a',300],forest:['Forest','#3f9b57','#0f4c3a',300],rose:['Rose','#ff4d6d','#7a1f4b',300],
  lemon:['Lemon','#ffe259','#ff9f1c',300],aurora:['Aurora ✨','#38f9d7','#8a5bff',800],lava:['Lava ✨','#ff3d00','#ffb300',800],galaxy:['Galaxy ✨','#5b2a86','#0b1033',1000],
  gold:['Solid Gold ✨','#ffd700','#a8740a',1500]};
const FRAMES={mint:['Mint ring',250],flame:['Flame',600],neon:['Neon',600],gold:['Gold',900],rainbow:['Rainbow spin',1200],crown:['Crown',1800]};
const COLORS={pink:['Pink','#ff7fbf',200],cyan:['Cyan','#4fe3ff',200],lime:['Lime','#b6ff4d',200],red:['Red','#ff5d6c',200],gold:['Gold','#ffcf40',400],rainbow:['Rainbow',null,1200]};
const TITLES={sweaty:['Sweaty 💦',150],goblin:['Chess Goblin',300],menace:['Certified Menace',400],brain:['Big Brain 🧠',400],clutch:['Clutch King',600],queen:['Clutch Queen',600],goat:['The GOAT 🐐',1500],royal:['Royalty 👑',2000]};
const BOARDS={wood:['Wood','#f0d9b5','#b58863',400],ocean:['Ocean','#dcefff','#4f8fc9',400],forest:['Forest','#eef2d8','#6f9a55',400],candy:['Candy','#fff0f7','#ff86b6',500],midnight:['Midnight','#9aa3c7','#3b426b',500],gold:['Gold','#fff3c4','#c99a1e',1200]};

// race car skins: [name, body, stripe or pattern, price]
const CARS={taxi:['Taxi','#ffc61a','checks',200],police:['Police','#20242f','police',300],zebra:['Zebra','#f4f4f4','zebra',400],flames:['Flames 🔥','#1d1b26','flames',600],
  shark:['Shark','#5f7f99','shark',600],galaxy:['Galaxy ✨','#3a1d6e','stars',900],ghost:['Ghost ✨','#e9f4ff','ghost',900],gold:['Solid Gold ✨','#ffd21f','shine',1800]};
// a car seen from above, pointing up, on a 64x64 box. color is used when no skin is bought
function carArt(k,color='#ff5d6c'){
  const[,body,look]=Object.hasOwn(CARS,k||'')?CARS[k]:['',color,''];
  const wheels=[[11,12],[45,12],[11,40],[45,40]].map(([x,y])=>`<rect x="${x}" y="${y}" width="8" height="13" rx="3" fill="#15161b"/>`).join('');
  const extra={
    checks:[0,1,2,3,4,5].map(i=>`<rect x="${20+i*4}" y="${i%2?41:45}" width="4" height="4" fill="#111"/>`).join('')+'<rect x="25" y="30" width="14" height="6" rx="2" fill="#fff" stroke="#111"/>',
    police:'<path d="M16 24h32v18H16z" fill="#fff"/><rect x="22" y="31" width="10" height="6" fill="#2f6bff"/><rect x="32" y="31" width="10" height="6" fill="#ff3347"/>',
    zebra:[12,22,32,42,50].map(y=>path(`M17 ${y}l14 5-14 2zM47 ${y+3}l-14 5 14 2z`,'#15161b')).join(''),
    flames:path('M17 6Q22 24 25 14Q28 34 32 18Q36 34 39 14Q42 24 47 6Z','#ff7a1f')+path('M22 6Q25 18 28 11Q31 26 34 14Q38 22 42 6Z','#ffd23f'),
    shark:path('M32 30l5 16h-10z','#3d5870')+path('M20 9l4 7 4-7 4 7 4-7 4 7 4-7','#fff')+circle(23,21,2.5,'#111')+circle(41,21,2.5,'#111'),
    stars:[[23,10,1.6],[40,16,2.2],[28,44,2],[42,48,1.4],[22,52,1.8],[36,8,1.2]].map(([x,y,r])=>circle(x,y,r,'#fff')).join('')+circle(36,47,5,'#ff7ad9','opacity=".8"'),
    ghost:circle(26,13,3,'#1d1b26')+circle(38,13,3,'#1d1b26')+oval(32,21,3,4,'#1d1b26'),
    shine:path('M22 6l6 0-8 52-4-4z','#fff6c2','opacity=".85"')+path('M36 6h3l-8 52h-2z','#fff6c2','opacity=".7"')}[look]||line('M28 8v48M36 8v48','#ffffffaa',3);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">${wheels}<rect x="16" y="3" width="32" height="58" rx="13" fill="${body}" stroke="#0007" stroke-width="2"/>${extra}<path d="M21 25q11-6 22 0l-3 8H24z" fill="#8fd8ff" stroke="#123" stroke-width="1.2"/><path d="M23 48h18l2 6q-11 4-22 0z" fill="#8fd8ff" opacity=".85"/><circle cx="23" cy="6.500" r="2.500" fill="#fff6b0"/><circle cx="41" cy="6.500" r="2.500" fill="#fff6b0"/></svg>`}

// database item prefix -> what it is. field is the column on profiles
const KINDS={pet:{field:'pet',label:'Pets',items:ANIMALS,name:k=>ANIMALS[k][0],price:k=>ANIMALS[k][4]},
  theme:{field:'theme',label:'Themes',items:THEMES,name:k=>THEMES[k][0],price:k=>THEMES[k][3]},
  frame:{field:'frame',label:'Frames',items:FRAMES,name:k=>FRAMES[k][0],price:k=>FRAMES[k][1]},
  color:{field:'name_color',label:'Name colour',items:COLORS,name:k=>COLORS[k][0],price:k=>COLORS[k][2]},
  title:{field:'title',label:'Titles',items:TITLES,name:k=>TITLES[k][0],price:k=>TITLES[k][1]},
  board:{field:'board',label:'Chess boards',items:BOARDS,name:k=>BOARDS[k][0],price:k=>BOARDS[k][3]},
  car:{field:'car',label:'Race cars',items:CARS,name:k=>CARS[k][0],price:k=>CARS[k][3]}};

const css=`
.eye{transform-box:fill-box;transform-origin:center;animation:blink 4.2s infinite}
@keyframes blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.tail{transform-box:fill-box;transform-origin:0% 100%;animation:wag 1.3s ease-in-out infinite alternate}
@keyframes wag{from{transform:rotate(-7deg)}to{transform:rotate(9deg)}}
.wing{transform-box:fill-box;transform-origin:center;animation:flap 1.1s ease-in-out infinite alternate}
@keyframes flap{to{transform:scaleY(.86)}}
.habitat{position:relative;display:grid;justify-items:center;width:100%;border-radius:20px;padding:12px 10px 14px;margin:10px 0;overflow:hidden;background:radial-gradient(120% 80% at 50% 0,color-mix(in srgb,var(--t1) 55%,transparent),transparent 70%),linear-gradient(#17181f,#20222c);text-align:center}
.habitat::before{content:"";position:absolute;left:-20%;right:-20%;bottom:-38px;height:104px;border-radius:50%;background:color-mix(in srgb,var(--t2) 38%,#15161c)}
.habitat>*{position:relative}
.critter{width:150px;height:156px;animation:idle 2.6s ease-in-out infinite;filter:drop-shadow(0 8px 6px rgba(0,0,0,.4));cursor:pointer}
.critter svg{width:100%;height:100%;display:block;overflow:visible}
@keyframes idle{50%{transform:translateY(-4px) scale(.99,1.012)}}
.critter.boing{animation:boing .7s ease-out}
@keyframes boing{20%{transform:scale(1.12,.86)}50%{transform:translateY(-24px) scale(.93,1.08)}80%{transform:scale(1.06,.94)}}
.love{position:absolute!important;top:40px;font-size:24px;pointer-events:none;animation:rise 1s ease-out forwards}
@keyframes rise{to{transform:translateY(-44px) scale(1.4);opacity:0}}
.tag{font:700 10px var(--body);letter-spacing:.08em;text-transform:uppercase;border-radius:99px;padding:3px 9px;color:#111}
.spark{position:absolute!important;width:6px;height:6px;border-radius:50%;background:#ffe9a3;box-shadow:0 0 10px 3px #ffc93c;animation:spark 2.4s ease-in-out infinite}
@keyframes spark{0%,100%{opacity:0;transform:translateY(8px)}50%{opacity:1;transform:translateY(-8px)}}
.pcard{background:color-mix(in srgb,var(--t1) 11%,var(--card));border-color:var(--t1)}
.banner{position:relative;height:104px;background:linear-gradient(120deg,var(--t1),var(--t2));background-size:220% 220%}
.banner::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 18% 30%,#fff4 0 26px,transparent 27px),radial-gradient(circle at 76% 70%,#fff3 0 44px,transparent 45px),radial-gradient(circle at 60% 15%,#fff3 0 10px,transparent 11px)}
.th-aurora,.th-lava,.th-gold{animation:flow 5s ease-in-out infinite}
@keyframes flow{50%{background-position:100% 100%}}
.th-galaxy::after{background:radial-gradient(1.5px 1.5px at 12% 30%,#fff,transparent),radial-gradient(2px 2px at 31% 72%,#fff,transparent),radial-gradient(1px 1px at 47% 22%,#fff,transparent),radial-gradient(2px 2px at 63% 55%,#ffd6ff,transparent),radial-gradient(1.5px 1.5px at 78% 25%,#fff,transparent),radial-gradient(2.5px 2.5px at 90% 68%,#bde0ff,transparent);animation:twinkle 2s ease-in-out infinite}
@keyframes twinkle{50%{opacity:.35}}
.pbody>.av{z-index:1}
.av[class*=fr-]::before{content:"";position:absolute;inset:-4px;border-radius:inherit;border:3px solid;pointer-events:none}
.av.fr-mint::before{border-color:#2fd19a}
.av.fr-flame::before{border-color:#ff7a18;box-shadow:0 0 10px 2px #ff3d00,inset 0 0 6px #ffc400;animation:twinkle .9s infinite}
.av.fr-neon::before{border-color:#3df5ff;box-shadow:0 0 12px 2px #3df5ff}
.av.fr-gold::before{border-color:#ffd04f;border-style:double;border-width:5px;box-shadow:0 0 8px #c8900c;inset:-5px}
.av.fr-rainbow::before{border:0;inset:-4px;padding:3px;background:conic-gradient(from var(--spin),#ff5d6c,#ffcf40,#3ee08f,#4fe3ff,#b47bff,#ff5d6c);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;animation:spin 2.5s linear infinite}
@property --spin{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes spin{to{--spin:360deg}}
.av.fr-crown::before{border-color:#ffd04f}
.crown{position:absolute;top:-52%;left:18%;width:64%!important;height:auto!important;background:none!important;transform:rotate(-8deg)}
.nm.nm{display:inline-flex;align-items:center;gap:5px;max-width:100%;vertical-align:bottom}
h2.nm.nm{display:flex}
.nm>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nm .mini{display:block;flex:none;width:20px;height:20px}.nm .mini svg{width:100%;height:100%;display:block}
.nm-rainbow>span:first-child{background:linear-gradient(90deg,#ff5d6c,#ffcf40,#3ee08f,#4fe3ff,#b47bff,#ff5d6c);background-size:200%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:slide 2.5s linear infinite}
@keyframes slide{to{background-position:200%}}
.ttl{display:inline-block;font:700 11px var(--body);border:1px solid #ffffff30;background:#ffffff12;border-radius:99px;padding:2px 9px}
.ch-sq{background-color:var(--sqL,#e9e6f7)}.ch-dark{background-color:var(--sqD,#8377c9)}
.ch-rank,.ch-file{color:#1d1b26aa}.ch-dark .ch-rank,.ch-dark .ch-file{color:#fff}
${Object.entries(BOARDS).map(([k,[,l,d]])=>`[data-board=${k}]{--sqL:${l};--sqD:${d}}`).join('')}
`;
const style=document.createElement('style');style.textContent=css;document.head.append(style);
window.IbiStyle={ANIMALS,THEMES,FRAMES,COLORS,TITLES,BOARDS,CARS,KINDS,rarity,art,petArt,free,carArt};
})();
