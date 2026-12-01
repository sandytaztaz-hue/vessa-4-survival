/* VESSA-4 — Rustmoon Salvage. Canvas 2D survival game, 1280x720.
   All art is drawn by this file. No images, no emoji, no external assets.
   ?shot=1..4&still=1 renders a staged screenshot frame (deterministic).
   Without params the game is playable: WASD move, click harvest/attack,
   1/2/3 tools, E fabricator, F craft, M audio. */
'use strict';
var W = 1280, H = 720;
var cv = document.getElementById('game');
var ctx = cv.getContext('2d');

/* ---------- deterministic RNG ---------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function rngRange(r,a,b){return a+r()*(b-a);}
function rngInt(r,a,b){return Math.floor(rngRange(r,a,b+1));}
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function lerp(a,b,t){return a+(b-a)*t;}

/* ---------- palettes per scene ---------- */
var PALETTES = {
  day:   {skyTop:'#f2e3bd', skyMid:'#e3c795', skyBot:'#c99e62', groundTop:'#a9743f', groundBot:'#6e4423',
          haze:'#e8d5a8', mtnFar:'#d9bd8d', mtnNear:'#b98d58', moon:'#f6ecd2', light:'warm', fog:'rgba(232,213,168,0.35)'},
  night: {skyTop:'#0a2833', skyMid:'#0d3540', skyBot:'#123f47', groundTop:'#3d4a44', groundBot:'#1d2a26',
          haze:'#9fd8d2', mtnFar:'#274b52', mtnNear:'#1b363d', moon:'#e8f4ee', light:'cool', fog:'rgba(120,200,190,0.16)'},
  storm: {skyTop:'#8a2f42', skyMid:'#6d2233', skyBot:'#4a1626', groundTop:'#7a3a34', groundBot:'#45201f',
          haze:'#e08a7a', mtnFar:'#8a4048', mtnNear:'#5f2833', moon:'#ffd9d2', light:'storm', fog:'rgba(224,138,122,0.20)'},
  dusk:  {skyTop:'#c98a4a', skyMid:'#a86638', skyBot:'#7c4526', groundTop:'#8a5a30', groundBot:'#54331a',
          haze:'#e8b478', mtnFar:'#bd8250', mtnNear:'#96603a', moon:'#ffe9bd', light:'dusk', fog:'rgba(232,180,120,0.30)'}
};

/* ---------- shared game data ---------- */
var RECIPES = [
  {name:'Rust-Gel Ration',   cost:'2 GLOW + 1 RUST',  costC:'#5fe8a8', effect:'+42 Hunger, +22 HP'},
  {name:'Thermal Rust-Stew', cost:'3 GLOW + 1 RUST',  costC:'#5fe8a8', effect:'+65 Hunger, +45 Thermal'},
  {name:'Hull Patch + Fuel', cost:'2 PLATE + 1 RUST', costC:'#ffd23e', effect:'Repairs & refuels base'},
  {name:'Plate Wall x2',     cost:'3 PLATE',          costC:'#ffd23e', effect:'Blocks & fortifies base'},
  {name:'Ember Beacon',      cost:'2 RUST + 2 PLATE', costC:'#ff9a3d', effect:'Warmth • slows stalkers'}
];
var TOOLS = [
  {n:1, name:'Rust Cutter', desc:'Extracts Rust, Plate & Glow; cuts nearby stalkers.', label:'CUTTER'},
  {n:2, name:'Coil Lance',  desc:'Fires high-velocity plasma bolts. Costs 7 Energy.', label:'LANCE'},
  {n:3, name:'Aegis Field', desc:'Projects a kinetic barrier absorbing 80% damage.', label:'AEGIS'}
];
var HOTBAR = [
  {label:'CUTTER', count:'',  icon:'cutter'},
  {label:'LANCE',  count:'',  icon:'lance'},
  {label:'AEGIS',  count:'',  icon:'aegis'},
  {label:'GEL',    count:'x2', icon:'gel'},
  {label:'WALL',   count:'x2', icon:'wall'},
  {label:'BEACON', count:'x1', icon:'beacon'},
  {label:'SCRAP',  count:'x0', icon:'scrap'},
  {label:'CELL',   count:'x0', icon:'cell'}
];

/* ---------- shot staging (deterministic) ---------- */
var SHOTS = {
  1: {pal:'day', phase:'DAY 1 · SAFE HARVEST', phaseC:'#2fbf71', weather:'CLEAR SKY', timer:'00:29',
      hostiles:0, kills:0, built:0, res:{rust:4, plate:4, glow:2},
      stats:{hp:[96,100], hunger:64, thermal:100, energy:95},
      fab:'NO FAB', fabOpen:true, boss:null, tool:1,
      comms:'Alien daylight window — mine Rust & Glow before nightfall!',
      title:true, hero:{x:600, y:478, s:1.15, pose:'swing', tool:1},
      shelter:{x:432, y:452}, nodes:5, stalkers:[], floats:[{x:880,y:392,t:'+3 RUST',c:'#7dffb0'}]},
  2: {pal:'night', phase:'NIGHT 1 · RUSTMOON HUNT', phaseC:'#ff4d6a', weather:'CLEAR SKY', timer:'00:37',
      hostiles:4, kills:0, built:6, res:{rust:4, plate:4, glow:2},
      stats:{hp:[88,100], hunger:76, thermal:78, energy:82},
      fab:'NO FAB', fabOpen:false, boss:{hp:175, max:175}, tool:2,
      comms:'Seismic spike! Rust Colossus & night pack breaching base perimeter!',
      title:false, hero:{x:640, y:486, s:1.1, pose:'fire', tool:2},
      shelter:{x:432, y:452}, nodes:4,
      stalkers:[{name:'DUSTJAW', x:858, y:432, mood:'CIRCLING', hp:0.8},
                {name:'SILENT MARA', x:985, y:492, mood:'CIRCLING', hp:0.65},
                {name:'REDPAW', x:828, y:566, mood:'BREACHING', hp:0.45},
                {name:'ASH', x:1062, y:402, mood:'CIRCLING', hp:0.7}],
      floats:[{x:790,y:402,t:'-24',c:'#ffd23e'},{x:905,y:478,t:'-19 TURRET',c:'#ffd23e'},{x:560,y:512,t:'-16 SHOCK TRAP',c:'#ffd23e'}],
      bossPos:{x:838, y:330, s:1.0}},
  3: {pal:'storm', phase:'NIGHT 1 · RUSTMOON HUNT', phaseC:'#ff4d6a', weather:'ION STORM', timer:'01:03',
      hostiles:2, kills:0, built:6, res:{rust:4, plate:4, glow:2},
      stats:{hp:[92,100], hunger:84, thermal:56, energy:70},
      fab:'ONLINE', fabOpen:true, boss:null, tool:3,
      comms:'Ion storm active — stay near Ember Beacons & Pulse Turrets!',
      title:false, hero:{x:640, y:482, s:1.1, pose:'brace', tool:3},
      shelter:{x:432, y:452}, nodes:4,
      stalkers:[{name:'DUSTJAW', x:930, y:428, mood:'CIRCLING', hp:0.75},
                {name:'REDPAW', x:1048, y:502, mood:'BREACHING', hp:0.5}],
      floats:[{x:905,y:478,t:'-19 TURRET',c:'#ffd23e'},{x:560,y:512,t:'-16 SHOCK TRAP',c:'#ffd23e'}],
      lightning:[{x:380,y:0,pts:[[380,0],[352,90],[392,150],[348,240],[388,300]]},
                 {x:1010,y:0,pts:[[1010,0],[1042,80],[1002,150],[1050,230]]}]},
  4: {pal:'dusk', phase:'DAY 1 · DUSK HARVEST', phaseC:'#2fbf71', weather:'CLEAR SKY', timer:'02:41',
      hostiles:4, kills:3, built:12, res:{rust:7, plate:6, glow:5},
      stats:{hp:[91,100], hunger:71, thermal:83, energy:88},
      fab:'ONLINE', fabOpen:true, boss:null, tool:1,
      comms:'Dusk on Vessa-4 — base holding, all systems green. Hold the line till dawn.',
      title:false, hero:{x:648, y:472, s:1.15, pose:'build', tool:1},
      shelter:{x:408, y:458}, nodes:6,
      stalkers:[{name:'DUSTJAW', x:940, y:430, mood:'CIRCLING', hp:0.8},
                {name:'SILENT MARA', x:1120, y:505, mood:'CIRCLING', hp:0.65},
                {name:'REDPAW', x:930, y:585, mood:'BREACHING', hp:0.45},
                {name:'ASH', x:1180, y:405, mood:'CIRCLING', hp:0.7}],
      floats:[{x:720,y:330,t:'+3 RUST',c:'#7dffb0'},{x:1010,y:460,t:'-19 TURRET',c:'#ffd23e'},{x:740,y:530,t:'-16 SHOCK TRAP',c:'#ffd23e'},{x:1120,y:380,t:'-24',c:'#ffd23e'}],
      bossSilhouette:{x:1200, y:300, s:0.42},
      dense:true}
};

/* ---------- canvas helpers ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function panel(x,y,w,h){ctx.fillStyle='rgba(10,14,16,0.82)';rr(x,y,w,h,10);ctx.fill();ctx.strokeStyle='rgba(255,255,255,0.20)';ctx.lineWidth=1;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.06)';rr(x+1.5,y+1.5,w-3,h-3,8);ctx.stroke();}
function pill(x,y,w,h,fill,stroke){ctx.fillStyle=fill;rr(x,y,w,h,h/2);ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function txt(s,x,y,size,color,weight,align){ctx.fillStyle=color;ctx.font=(weight||'bold')+' '+size+'px Arial, sans-serif';ctx.textAlign=align||'left';ctx.textBaseline='middle';ctx.fillText(s,x,y);}
function bar(x,y,w,h,frac,c1,c2){ctx.fillStyle='rgba(0,0,0,0.55)';rr(x,y,w,h,4);ctx.fill();
  var g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,c1);g.addColorStop(1,c2);
  ctx.fillStyle=g;rr(x+1,y+1,(w-2)*clamp(frac,0,1),h-2,3);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.35)';ctx.fillRect(x+2,y+1.5,(w-4)*clamp(frac,0,1),2);}
function shadow(x,y,rx,ry,a){ctx.save();ctx.fillStyle='rgba(0,0,0,'+a+')';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();ctx.restore();}
function labelPill(cx,y,s,sub){ctx.font='bold 10px Arial';var w=ctx.measureText(s).width+18;
  ctx.fillStyle='rgba(8,10,12,0.85)';rr(cx-w/2,y-10,w,20,10);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=1;ctx.stroke();
  txt(s,cx,y+0.5,10,'#ffffff','bold','center');
  if(sub){ctx.font='bold 8px Arial';var w2=ctx.measureText(sub).width+12;
    ctx.fillStyle='rgba(8,10,12,0.7)';rr(cx-w2/2,y+12,w2,13,6);ctx.fill();txt(sub,cx,y+18.5,8,'#ffd23e','bold','center');}}

/* ---------- environment ---------- */
function drawSky(pal, shot){
  var g=ctx.createLinearGradient(0,0,0,330);
  g.addColorStop(0,pal.skyTop);g.addColorStop(0.55,pal.skyMid);g.addColorStop(1,pal.skyBot);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,332);
  /* giant moon */
  var mx=640,my=185,mr=132;
  var halo=ctx.createRadialGradient(mx,my,mr*0.7,mx,my,mr*2.1);
  halo.addColorStop(0,'rgba(255,244,214,0.34)');halo.addColorStop(1,'rgba(255,244,214,0)');
  ctx.fillStyle=halo;ctx.fillRect(mx-mr*2.2,my-mr*2.2,mr*4.4,mr*4.4);
  var mg=ctx.createRadialGradient(mx-40,my-50,20,mx,my,mr);
  mg.addColorStop(0,'#ffffff');mg.addColorStop(0.6,pal.moon);mg.addColorStop(1,'#c9b48a');
  ctx.fillStyle=mg;ctx.beginPath();ctx.arc(mx,my,mr,0,Math.PI*2);ctx.fill();
  /* craters */
  var cr=[[600,150,16],[668,132,11],[640,205,20],[700,190,9],[585,205,8],[655,240,13],[615,258,7]];
  ctx.fillStyle='rgba(120,100,70,0.20)';
  for(var i=0;i<cr.length;i++){ctx.beginPath();ctx.arc(cr[i][0],cr[i][1],cr[i][2],0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='rgba(255,255,255,0.25)';
  for(var i=0;i<cr.length;i++){ctx.beginPath();ctx.arc(cr[i][0]-3,cr[i][1]-3,cr[i][2]*0.55,0,Math.PI*2);ctx.fill();}
  /* stars for night/storm */
  if(shot.pal==='night'||shot.pal==='storm'){
    var r=mulberry32(77);
    ctx.fillStyle='rgba(255,255,255,0.8)';
    for(var s=0;s<90;s++){var sx=r()*W,sy=r()*250;ctx.globalAlpha=0.25+r()*0.6;ctx.fillRect(sx,sy,1.6,1.6);}
    ctx.globalAlpha=1;
  }
  /* mountains: far + near ridges */
  ridge(pal.mtnFar, 300, 46, 11, 0.55);
  ridge(pal.mtnNear, 308, 66, 23, 0.9);
  /* haze band over horizon */
  ctx.fillStyle=pal.fog;ctx.fillRect(0,268,W,44);
}
function ridge(color, baseY, amp, seed, alpha){
  var r=mulberry32(seed);
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,332);
  var x=0,y=baseY;
  while(x<W){ctx.lineTo(x,y);var nx=x+60+r()*90;var ny=baseY-r()*amp;ctx.lineTo((x+nx)/2, Math.min(y,ny)-8+r()*10);x=nx;y=ny;}
  ctx.lineTo(W,332);ctx.closePath();ctx.fill();ctx.restore();
}
function drawGround(pal, shot){
  var g=ctx.createLinearGradient(0,300,0,H);
  g.addColorStop(0,pal.groundTop);g.addColorStop(1,pal.groundBot);
  ctx.fillStyle=g;ctx.fillRect(0,300,W,H-300);
  var r=mulberry32(41);
  /* darker patches */
  for(var i=0;i<26;i++){var px=r()*W,py=320+r()*380,pr=30+r()*90;
    ctx.fillStyle='rgba(0,0,0,0.10)';ctx.beginPath();ctx.ellipse(px,py,pr,pr*0.32,0,0,Math.PI*2);ctx.fill();}
  /* speckles */
  for(var s=0;s<900;s++){var sx=r()*W,sy=305+r()*410;
    ctx.fillStyle=r()>0.5?'rgba(255,220,170,0.20)':'rgba(0,0,0,0.20)';
    ctx.fillRect(sx,sy,1+r()*2.4,1+r()*1.6);}
  /* stones with highlight + shadow */
  for(var st=0;st<70;st++){var sx2=r()*W,sy2=315+r()*395,sw=3+r()*9;
    ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.ellipse(sx2,sy2+2,sw,sw*0.4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=st%3?'#8a6a4a':'#a5805c';ctx.beginPath();ctx.ellipse(sx2,sy2,sw,sw*0.55,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,235,200,0.5)';ctx.beginPath();ctx.ellipse(sx2-sw*0.25,sy2-sw*0.2,sw*0.45,sw*0.22,0,0,Math.PI*2);ctx.fill();}
  /* cracks */
  ctx.strokeStyle='rgba(30,15,5,0.35)';ctx.lineWidth=1.4;
  for(var c=0;c<9;c++){var cx=r()*W,cy=330+r()*360;ctx.beginPath();ctx.moveTo(cx,cy);
    for(var k=0;k<4;k++){cx+=(r()-0.5)*46;cy+=8+r()*22;ctx.lineTo(cx,cy);}ctx.stroke();}
  /* drifting dust motes */
  var dr=mulberry32(99);
  for(var d=0;d<40;d++){ctx.fillStyle='rgba(255,230,190,0.14)';ctx.beginPath();ctx.arc(dr()*W,310+dr()*380,1+dr()*2.4,0,Math.PI*2);ctx.fill();}
  /* lightning for storm */
  if(shot.lightning){
    for(var L=0;L<shot.lightning.length;L++){var pts=shot.lightning[L].pts;
      ctx.save();ctx.shadowColor='#fff';ctx.shadowBlur=18;
      ctx.strokeStyle='#ffe9f2';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
      for(var p=1;p<pts.length;p++)ctx.lineTo(pts[p][0],pts[p][1]);ctx.stroke();ctx.restore();
      ctx.strokeStyle='rgba(255,120,150,0.5)';ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
      for(var p2=1;p2<pts.length;p2++)ctx.lineTo(pts[p2][0],pts[p2][1]);ctx.stroke();}
  }
}
/* glow resource node: glowcaps + crystals with light pool */
function drawNode(x,y,s,seed){
  var r=mulberry32(seed);
  ctx.fillStyle='rgba(110,255,180,0.16)';ctx.beginPath();ctx.ellipse(x,y+8,52*s,14*s,0,0,Math.PI*2);ctx.fill();
  var glow=ctx.createRadialGradient(x,y-14,2,x,y-14,44*s);
  glow.addColorStop(0,'rgba(140,255,190,0.5)');glow.addColorStop(1,'rgba(140,255,190,0)');
  ctx.fillStyle=glow;ctx.fillRect(x-46*s,y-60*s,92*s,92*s);
  /* glowcaps */
  for(var i=0;i<3;i++){var gx=x-16*s+i*16*s+r()*6-3,gy=y-4-r()*8,gh=14*s+r()*8;
    ctx.fillStyle='#cfe8c8';ctx.fillRect(gx-2,gy-gh,4,gh);
    var cg=ctx.createLinearGradient(gx-11,gy-gh-8,gx+11,gy-gh+2);
    cg.addColorStop(0,'#b8ffd9');cg.addColorStop(1,'#3ecf8e');
    ctx.fillStyle=cg;ctx.beginPath();ctx.arc(gx,gy-gh,10*s,Math.PI,0);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.85)';ctx.fillRect(gx-5,gy-gh-7,2.4,2.4);ctx.fillRect(gx+3,gy-gh-4,2,2);}
  /* crystals */
  for(var j=0;j<3;j++){var kx=x-24*s+j*22*s+r()*8,ky=y+2;
    var kg=ctx.createLinearGradient(kx,ky-26*s,kx,ky);
    kg.addColorStop(0,'#d8f6ff');kg.addColorStop(1,'#5fb8d8');
    ctx.fillStyle=kg;ctx.beginPath();ctx.moveTo(kx,ky-26*s);ctx.lineTo(kx+6*s,ky);ctx.lineTo(kx-6*s,ky);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.7)';ctx.beginPath();ctx.moveTo(kx,ky-26*s);ctx.lineTo(kx+2.5*s,ky-6*s);ctx.lineTo(kx-1*s,ky-6*s);ctx.closePath();ctx.fill();}
}

/* ---------- base structures ---------- */
function poly(pts,fill,stroke,lw){ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||1;ctx.stroke();}}
function drawShelter(x,y,s){
  shadow(x,y+4,86*s,10*s,0.35);
  var g=ctx.createLinearGradient(x-80*s,y-70*s,x+80*s,y);
  g.addColorStop(0,'#9aa4ab');g.addColorStop(0.5,'#6d787f');g.addColorStop(1,'#3d454b');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-82*s,y);ctx.ellipse(x,y,82*s,72*s,0,Math.PI,0);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.35)';ctx.lineWidth=1.4;
  for(var i=-5;i<=5;i++){ctx.beginPath();ctx.ellipse(x,y,Math.abs(i)*14*s+8,72*s*Math.sqrt(Math.max(0,1-Math.pow(i/6.4,2))),0,Math.PI,0);ctx.stroke();}
  ctx.strokeStyle='rgba(255,240,200,0.5)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,82*s,72*s,0,Math.PI*1.15,Math.PI*1.75);ctx.stroke();
  /* door + lamp */
  ctx.fillStyle='#141a1c';rr(x-13*s,y-34*s,26*s,34*s,4);ctx.fill();
  ctx.strokeStyle='#8a949a';ctx.lineWidth=1.5;ctx.stroke();
  var lg=ctx.createRadialGradient(x+26*s,y-30*s,2,x+26*s,y-30*s,26*s);
  lg.addColorStop(0,'rgba(255,200,110,0.9)');lg.addColorStop(1,'rgba(255,200,110,0)');
  ctx.fillStyle=lg;ctx.fillRect(x,y-56*s,52*s,52*s);
  ctx.fillStyle='#ffd27a';ctx.beginPath();ctx.arc(x+26*s,y-30*s,4.5*s,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(255,210,122,0.25)';ctx.beginPath();ctx.ellipse(x+8*s,y+2,34*s,6*s,0,0,Math.PI*2);ctx.fill();
}
function drawWall(x,y,s){
  shadow(x,y+3,52*s,7*s,0.35);
  var g=ctx.createLinearGradient(x-48*s,y-58*s,x+48*s,y);
  g.addColorStop(0,'#8f9aa1');g.addColorStop(0.5,'#5f6a71');g.addColorStop(1,'#39424a');
  ctx.fillStyle=g;rr(x-48*s,y-58*s,96*s,58*s,3);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.4)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.28)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-48*s,y-56*s);ctx.lineTo(x+48*s,y-56*s);ctx.stroke();
  ctx.strokeStyle='rgba(0,0,0,0.45)';ctx.beginPath();ctx.moveTo(x,y-58*s);ctx.lineTo(x,y);ctx.stroke();
  ctx.fillStyle='#2c343a';
  [[-38,-46],[38,-46],[-38,-12],[38,-12],[-10,-46],[10,-12]].forEach(function(b){
    ctx.beginPath();ctx.arc(x+b[0]*s,y+b[1]*s,2.6*s,0,Math.PI*2);ctx.fill();});
  ctx.fillStyle='rgba(255,220,150,0.35)';ctx.fillRect(x-44*s,y-8*s,88*s,2*s);
}
function drawTrap(x,y,s,hot){
  shadow(x,y+3,44*s,6*s,0.35);
  ctx.fillStyle='#4a4f52';rr(x-40*s,y-8*s,80*s,10*s,3);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=1;ctx.stroke();
  for(var i=0;i<5;i++){var sx=x-32*s+i*16*s;
    var g=ctx.createLinearGradient(sx,y-30*s,sx,y-8*s);
    g.addColorStop(0,'#e8eef2');g.addColorStop(1,'#7d8890');
    ctx.fillStyle=g;poly([[sx-6*s,y-8*s],[sx,y-30*s],[sx+6*s,y-8*s]],g);
    ctx.fillStyle='rgba(255,255,255,0.9)';ctx.fillRect(sx-1,y-28*s,2,4);}
  if(hot){ctx.strokeStyle='rgba(120,220,255,0.9)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x-38*s,y-14*s);ctx.lineTo(x-20*s,y-30*s);ctx.lineTo(x+2*s,y-12*s);ctx.lineTo(x+24*s,y-30*s);ctx.lineTo(x+38*s,y-14*s);ctx.stroke();}
}
function drawTurret(x,y,s,firing){
  shadow(x,y+3,40*s,7*s,0.4);
  ctx.fillStyle='#565e64';rr(x-26*s,y-16*s,52*s,16*s,4);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.4)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#6d767d';ctx.beginPath();ctx.arc(x,y-20*s,13*s,0,Math.PI*2);ctx.fill();
  var ang=-0.5;
  var bx=x+Math.cos(ang)*34*s, by=y-20*s+Math.sin(ang)*34*s;
  ctx.strokeStyle='#2c3337';ctx.lineWidth=7*s;ctx.beginPath();ctx.moveTo(x,y-20*s);ctx.lineTo(bx,by);ctx.stroke();
  ctx.strokeStyle='#9aa4ab';ctx.lineWidth=2*s;ctx.beginPath();ctx.moveTo(x,y-20*s);ctx.lineTo(bx,by);ctx.stroke();
  ctx.fillStyle='#ffb13d';ctx.beginPath();ctx.arc(bx,by,4.5*s,0,Math.PI*2);ctx.fill();
  if(firing){
    var fg=ctx.createRadialGradient(bx,by,2,bx,by,26*s);
    fg.addColorStop(0,'rgba(255,240,180,0.95)');fg.addColorStop(1,'rgba(255,180,60,0)');
    ctx.fillStyle=fg;ctx.beginPath();ctx.arc(bx,by,26*s,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(255,220,120,0.9)';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+44*s,by-24*s);ctx.stroke();}
}
function drawBeacon(x,y,s){
  var lg=ctx.createRadialGradient(x,y+4,4,x,y+4,64*s);
  lg.addColorStop(0,'rgba(255,170,70,0.4)');lg.addColorStop(1,'rgba(255,170,70,0)');
  ctx.fillStyle=lg;ctx.fillRect(x-66*s,y-60*s,132*s,132*s);
  shadow(x,y+3,26*s,5*s,0.35);
  ctx.fillStyle='#3a4147';ctx.fillRect(x-3*s,y-52*s,6*s,54*s);
  ctx.fillStyle='#565e64';rr(x-16*s,y-6*s,32*s,8*s,3);ctx.fill();
  var og=ctx.createRadialGradient(x-3*s,y-62*s,1,x,y-58*s,13*s);
  og.addColorStop(0,'#fff3c8');og.addColorStop(0.5,'#ffb13d');og.addColorStop(1,'#ff7a1a');
  ctx.fillStyle=og;ctx.beginPath();ctx.arc(x,y-58*s,11*s,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(255,200,110,0.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y-58*s,15*s,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='rgba(255,190,90,0.28)';ctx.beginPath();ctx.ellipse(x,y+4,30*s,6*s,0,0,Math.PI*2);ctx.fill();
}
function drawFabricator(x,y,s,online){
  shadow(x,y+3,44*s,7*s,0.4);
  var g=ctx.createLinearGradient(x-36*s,y-52*s,x+36*s,y);
  g.addColorStop(0,'#7d8890');g.addColorStop(0.5,'#4c565d');g.addColorStop(1,'#2e353b');
  ctx.fillStyle=g;rr(x-36*s,y-52*s,72*s,54*s,5);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle='#10161a';rr(x-24*s,y-40*s,48*s,16*s,3);ctx.fill();
  ctx.fillStyle=online?'#57e6a8':'#8a949a';ctx.font='bold '+(9*s)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(online?'ONLINE':'FAB',x,y-31*s);
  ctx.fillStyle=online?'#57e6a8':'#ff5a4d';ctx.fillRect(x-24*s,y-18*s,20*s,4*s);
  ctx.fillStyle='#ffd23e';ctx.fillRect(x+2*s,y-18*s,10*s,4*s);
  ctx.fillStyle='#8a949a';ctx.font='bold '+(8*s)+'px Arial';ctx.fillText('FIELD FABRICATOR',x,y-8*s);
}
function drawCrates(x,y,s){
  shadow(x,y+3,64*s,7*s,0.35);
  crate(x-24*s,y-26*s,44*s,26*s,'#7a6a4a');crate(x+22*s,y-20*s,38*s,20*s,'#6a6250');
  crate(x-2*s,y-52*s,40*s,26*s,'#84744f');
}
function crate(x,y,w,h,c){
  var g=ctx.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#a8905e');g.addColorStop(1,c);
  ctx.fillStyle=g;ctx.fillRect(x,y,w,h);
  ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);
  ctx.strokeStyle='rgba(255,235,180,0.35)';ctx.beginPath();ctx.moveTo(x+2,y+2);ctx.lineTo(x+w-2,y+2);ctx.stroke();
  ctx.strokeStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.moveTo(x,y+h/2);ctx.lineTo(x+w,y+h/2);ctx.stroke();
}
function drawOrePile(x,y,s){
  shadow(x,y+3,46*s,6*s,0.35);
  var r=mulberry32(7);
  for(var i=0;i<9;i++){var ox=x-24*s+r()*48*s,oy=y-4-r()*20*s,or=6*s+r()*9*s;
    ctx.fillStyle=i%2?'#a8522e':'#c06a38';ctx.beginPath();ctx.arc(ox,oy,or,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,200,140,0.45)';ctx.beginPath();ctx.arc(ox-or*0.3,oy-or*0.35,or*0.4,0,Math.PI*2);ctx.fill();}
}
function drawLandingPad(x,y,s){
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(x,y,86*s,20*s,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#3d454b';ctx.beginPath();ctx.ellipse(x,y,80*s,18*s,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffd23e';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(x,y,62*s,13*s,0,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#ffd23e';ctx.font='bold '+(11*s)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('V-4',x,y-1*s);
  ctx.fillStyle='rgba(255,255,255,0.35)';
  poly([[x-78*s,y-4*s],[x-62*s,y],[x-78*s,y+4*s]],'rgba(255,255,255,0.35)');
  poly([[x+78*s,y-4*s],[x+62*s,y],[x+78*s,y+4*s]],'rgba(255,255,255,0.35)');
}
function drawBeaconArray(x,y,s){
  for(var i=0;i<3;i++){var bx=x-46*s+i*46*s;
    ctx.fillStyle='#3a4147';ctx.fillRect(bx-2*s,y-44*s,4*s,44*s);
    ctx.fillStyle=i===1?'#ff5a4d':'#57e6a8';ctx.beginPath();ctx.arc(bx,y-48*s,4*s,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='rgba(255,90,77,0.2)';ctx.beginPath();ctx.arc(bx,y-48*s,10*s,0,Math.PI*2);ctx.fill();}
}

/* ---------- hero: Ryn, realistic armoured person ---------- */
/* Local space: feet at (0,0), up is -y, total height ~118 units. s scales. */
function seg(x1,y1,x2,y2,w,cTop,cBot,rim){
  var dx=x2-x1,dy=y2-y1,len=Math.sqrt(dx*dx+dy*dy)||1;
  var nx=-dy/len*w/2, ny=dx/len*w/2;
  var g=ctx.createLinearGradient(x1,y1,x2,y2);
  g.addColorStop(0,cTop);g.addColorStop(1,cBot);
  poly([[x1+nx,y1+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x1-nx,y1-ny]],g,'rgba(10,12,14,0.55)',1);
  if(rim){ctx.strokeStyle='rgba(255,225,170,0.85)';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(x2+nx*0.9,y2+ny*0.9);ctx.lineTo(x1+nx*0.9,y1+ny*0.9);ctx.stroke();}
}
function plate(cx,cy,w,h,r,cTop,cBot){
  var g=ctx.createLinearGradient(cx,cy-h,cx,cy+h);
  g.addColorStop(0,cTop);g.addColorStop(0.55,cBot);g.addColorStop(1,'#23282c');
  ctx.fillStyle=g;rr(cx-w/2,cy-h/2,w,h,r);ctx.fill();
  ctx.strokeStyle='rgba(8,10,12,0.6)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.strokeStyle='rgba(255,240,210,0.5)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(cx-w/2+3,cy-h/2+1.5);ctx.lineTo(cx+w/2-3,cy-h/2+1.5);ctx.stroke();
}
function scratches(x,y,w,h,n,seed){
  var r=mulberry32(seed);
  ctx.strokeStyle='rgba(220,225,230,0.5)';ctx.lineWidth=0.8;
  for(var i=0;i<n;i++){var sx=x+r()*w,sy=y+r()*h;
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+3+r()*7,sy+(r()-0.5)*4);ctx.stroke();}
  ctx.fillStyle='rgba(20,14,8,0.35)';
  for(var j=0;j<n;j++){ctx.fillRect(x+r()*w,y+r()*h,1.6,1.6);}
}
function drawHero(x,y,s,pose,tool,rimWarm){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  var rimC = rimWarm ? 'rgba(255,205,140,0.9)' : 'rgba(170,225,255,0.8)';
  /* strong ground shadow + contact shadow */
  ctx.fillStyle='rgba(0,0,0,0.45)';ctx.beginPath();ctx.ellipse(4,2,44,8,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(0,0,0,0.55)';ctx.beginPath();ctx.ellipse(2,1,26,4.5,0,0,Math.PI*2);ctx.fill();
  /* pose body language: lean into the action, never a stiff doll */
  if(pose==='swing')ctx.rotate(0.08);
  else if(pose==='fire')ctx.rotate(0.06);
  else if(pose==='brace'){ctx.scale(1,0.88);ctx.rotate(-0.05);}
  else if(pose==='build')ctx.rotate(0.10);
  var steel='#8d979e', steelD='#5b656c', steelL='#b9c2c8', dark='#33393e';
  if(pose==='build'){
    /* kneeling: right knee on the ground, left foot planted */
    seg(8,-58,22,-10,15,steel,steelD,true);
    seg(22,-10,4,-5,12,'#7d8890','#3a4147');
    poly([[16,-10],[30,-10],[30,-2],[14,-2]],'#454d53');
    ctx.fillStyle='#23282c';ctx.fillRect(14,-4,16,3);
    seg(-6,-58,-14,-30,13,'#4c545a','#2c3236');
    seg(-14,-30,-12,-8,12,'#454d53','#272c30');
    poly([[-24,-10],[-4,-10],[-2,-2],[-26,-2]],'#2e3438');
  }
  if(pose!=='build'){
  /* ---- back leg (darker, planted behind) ---- */
  seg(-8,-56,-14,-30,13,'#4c545a','#2c3236');
  seg(-14,-30,-12,-8,12,'#454d53','#272c30');
  poly([[-22,-10],[-2,-10],[0,-2],[-24,-2]],'#2e3438'); /* back boot */
  ctx.fillStyle='#1d2124';ctx.fillRect(-22,-4,22,3);
  }
  /* ---- backpack (behind torso, left side) ---- */
  var bg=ctx.createLinearGradient(-34,-92,-16,-56);
  bg.addColorStop(0,'#6d5b3f');bg.addColorStop(1,'#3d3323');
  ctx.fillStyle=bg;rr(-36,-94,20,38,6);ctx.fill();
  ctx.strokeStyle='rgba(8,10,12,0.6)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#4a4030';rr(-34,-90,16,10,3);ctx.fill();           /* tank */
  ctx.fillStyle='#7d8890';ctx.fillRect(-31,-90,3,10);
  ctx.fillStyle='#c8b06a';ctx.fillRect(-34,-76,16,3);               /* strap */
  ctx.fillStyle='#5b656c';ctx.beginPath();ctx.arc(-26,-94,3,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#8d979e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-30,-96);ctx.lineTo(-34,-108);ctx.stroke(); /* antenna */
  ctx.fillStyle='#ff5a4d';ctx.beginPath();ctx.arc(-34,-108,2.2,0,Math.PI*2);ctx.fill();
  if(pose!=='build'){
  /* ---- front leg: thigh + greave + boot (lunge forward) ---- */
  seg(8,-58,13,-32,16,steel,steelD,true);
  seg(13,-32,10,-9,14,'#7d8890','#3a4147',true);
  plate(11,-20,15,12,4,'#9aa4ab','#565e64');                         /* knee pad */
  poly([[2,-10],[20,-10],[22,-1],[0,-1]],'#454d53');                 /* front boot */
  ctx.fillStyle='#23282c';ctx.fillRect(0,-3,22,3);
  ctx.fillStyle='rgba(255,240,210,0.5)';ctx.fillRect(2,-9,18,1.4);
  }
  /* ---- torso: abdomen + chest plates ---- */
  plate(2,-66,30,20,5,'#7d8890','#41484e');                          /* abdomen */
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.fillRect(-12,-64,28,2);
  plate(2,-82,40,26,7,steelL,steelD);                               /* chest */
  ctx.strokeStyle='rgba(255,240,210,0.55)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(20,-94);ctx.lineTo(20,-72);ctx.stroke();/* rim light right edge */
  /* chest lamp + pouches + chest seam */
  var lg2=ctx.createRadialGradient(12,-80,1,12,-80,10);
  lg2.addColorStop(0,'rgba(140,240,255,0.95)');lg2.addColorStop(1,'rgba(140,240,255,0)');
  ctx.fillStyle=lg2;ctx.beginPath();ctx.arc(12,-80,10,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#bfefff';ctx.beginPath();ctx.arc(12,-80,3.4,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#5b4632';rr(-12,-76,10,12,2);ctx.fill();            /* pouch */
  ctx.fillStyle='#6d5b3f';rr(-14,-88,8,8,2);ctx.fill();
  scratches(-16,-94,36,24,5,31);
  /* ---- pauldrons ---- */
  var pg=ctx.createRadialGradient(24,-92,2,24,-92,16);
  pg.addColorStop(0,'#c3ccd2');pg.addColorStop(1,'#5b656c');
  ctx.fillStyle=pg;ctx.beginPath();ctx.arc(24,-90,14,Math.PI*0.9,Math.PI*1.95);ctx.fill();
  ctx.strokeStyle='rgba(8,10,12,0.6)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.strokeStyle=rimC;ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(24,-90,14,Math.PI*1.55,Math.PI*1.95);ctx.stroke();
  var pg2=ctx.createRadialGradient(-18,-90,2,-18,-90,13);
  pg2.addColorStop(0,'#9aa4ab');pg2.addColorStop(1,'#454d53');
  ctx.fillStyle=pg2;ctx.beginPath();ctx.arc(-18,-90,11,Math.PI*0.9,Math.PI*1.95);ctx.fill();
  ctx.strokeStyle='rgba(8,10,12,0.6)';ctx.lineWidth=1.2;ctx.stroke();
  /* ---- helmet: dome + reflective visor with face hint ---- */
  var hg=ctx.createLinearGradient(-12,-116,16,-94);
  hg.addColorStop(0,'#c3ccd2');hg.addColorStop(0.6,'#7d8890');hg.addColorStop(1,'#3a4147');
  ctx.fillStyle=hg;ctx.beginPath();ctx.arc(2,-102,13.5,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(8,10,12,0.65)';ctx.lineWidth=1.3;ctx.stroke();
  ctx.strokeStyle=rimC;ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(2,-102,13.5,Math.PI*1.35,Math.PI*1.95);ctx.stroke();
  ctx.fillStyle='#5b656c';ctx.fillRect(-12,-108,4,10);               /* side lamp housing */
  ctx.fillStyle='#8fe8ff';ctx.fillRect(-11,-106,2,6);
  /* visor: reflective, hint of face inside */
  var vg=ctx.createLinearGradient(0,-110,0,-98);
  vg.addColorStop(0,'#d8f6ff');vg.addColorStop(0.45,'#5fc8e8');vg.addColorStop(1,'#1d5a72');
  ctx.fillStyle=vg;rr(-6,-109,20,9,4.5);ctx.fill();
  ctx.strokeStyle='rgba(8,10,12,0.7)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='rgba(10,16,20,0.55)';rr(2,-108,10,7,3);ctx.fill(); /* face shadow inside visor */
  ctx.fillStyle='rgba(255,255,255,0.95)';ctx.fillRect(5,-106,1.8,1.8);ctx.fillRect(10,-106,1.8,1.8); /* eye glints */
  ctx.fillStyle='rgba(255,255,255,0.75)';ctx.fillRect(-4,-108,8,1.4); /* visor sky reflection */
  ctx.fillStyle='#454d53';ctx.fillRect(-8,-96,20,3);                 /* jaw guard */
  scratches(-10,-114,24,20,4,77);
  /* ---- arms + two-handed tool ---- */
  if(pose==='fire'){
    /* lance aimed right, both hands on grip */
    seg(20,-88,34,-74,12,steel,steelD,true);                          /* front upper arm */
    seg(34,-74,46,-72,10,'#7d8890','#3a4147',true);                   /* front forearm */
    seg(-14,-88,-2,-76,11,'#5b656c','#2c3236');                       /* rear arm across body */
    seg(-2,-76,30,-72,9,'#6d767d','#33393e');
    drawLance(44,-72,1);
    /* gauntlets */
    ctx.fillStyle='#454d53';ctx.beginPath();ctx.arc(46,-72,5,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(30,-72,5,0,Math.PI*2);ctx.fill();
  } else if(pose==='build'){
    /* kneeling activation: right hand reaching to the beacon panel, left braced on knee */
    seg(20,-88,34,-66,12,steel,steelD,true);
    seg(34,-66,48,-36,10,'#7d8890','#3a4147',true);
    seg(-14,-88,-4,-66,11,'#5b656c','#2c3236');
    seg(-4,-66,-12,-36,9,'#6d767d','#33393e');
    ctx.fillStyle='#454d53';ctx.beginPath();ctx.arc(48,-36,5,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(-12,-36,5,0,Math.PI*2);ctx.fill();
    /* cutter slung across the backpack */
    ctx.save();ctx.translate(-24,-76);ctx.rotate(-0.6);
    ctx.strokeStyle='#3a4147';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-14,12);ctx.lineTo(14,-12);ctx.stroke();
    ctx.strokeStyle='#8fe8c8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,-12);ctx.lineTo(20,-16);ctx.stroke();
    ctx.restore();
    /* activation spark at the fingertips */
    var sg=ctx.createRadialGradient(52,-36,1,52,-36,12);
    sg.addColorStop(0,'rgba(140,255,210,0.95)');sg.addColorStop(1,'rgba(140,255,210,0)');
    ctx.fillStyle=sg;ctx.beginPath();ctx.arc(52,-36,12,0,Math.PI*2);ctx.fill();
  } else if(pose==='brace'){
    /* braced block: left forearm up, Aegis arc in front, weight back on the rear leg */
    seg(20,-88,30,-96,12,steel,steelD,true);
    seg(30,-96,44,-88,10,'#7d8890','#3a4147',true);
    seg(-14,-88,-2,-72,11,'#5b656c','#2c3236');
    seg(-2,-72,14,-76,9,'#6d767d','#33393e');
    ctx.fillStyle='#454d53';ctx.beginPath();ctx.arc(44,-88,5,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(14,-76,5,0,Math.PI*2);ctx.fill();
    var ag2=ctx.createRadialGradient(58,-58,10,58,-58,72);
    ag2.addColorStop(0,'rgba(120,220,255,0.04)');ag2.addColorStop(0.85,'rgba(120,220,255,0.10)');ag2.addColorStop(1,'rgba(140,230,255,0.5)');
    ctx.fillStyle=ag2;ctx.beginPath();ctx.arc(58,-58,70,Math.PI*0.6,Math.PI*1.5);ctx.fill();
    ctx.strokeStyle='rgba(160,235,255,0.9)';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(58,-58,70,Math.PI*0.65,Math.PI*1.45);ctx.stroke();
  } else {
    /* swing: mid-swing follow-through, cutter arcing up-right, torso twisted */
    seg(20,-88,38,-82,12,steel,steelD,true);
    seg(38,-82,54,-96,10,'#7d8890','#3a4147',true);
    seg(-14,-88,2,-78,11,'#5b656c','#2c3236');
    seg(2,-78,30,-88,9,'#6d767d','#33393e');
    drawCutterSwing(30,-88,1);
    ctx.fillStyle='#454d53';ctx.beginPath();ctx.arc(54,-96,5,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(30,-88,5,0,Math.PI*2);ctx.fill();
    /* swing motion arc */
    ctx.strokeStyle='rgba(140,255,210,0.35)';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(30,-70,62,Math.PI*1.15,Math.PI*1.75);ctx.stroke();
  }
  ctx.restore();
}
function drawCutter(hx,hy,s){
  ctx.save();ctx.translate(hx,hy);ctx.scale(s,s);
  ctx.strokeStyle='#3a4147';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(30,-22);ctx.stroke();
  ctx.strokeStyle='#c3ccd2';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(30,-23);ctx.stroke();
  /* glowing cutter head */
  var g=ctx.createRadialGradient(34,-25,1,34,-25,12);
  g.addColorStop(0,'rgba(140,255,210,0.95)');g.addColorStop(1,'rgba(140,255,210,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(34,-25,12,0,Math.PI*2);ctx.fill();
  poly([[28,-30],[44,-34],[40,-20],[30,-18]],'#8fe8c8','#2c5a48',1);
  ctx.strokeStyle='rgba(140,255,210,0.9)';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(40,-32);ctx.lineTo(48,-38);ctx.moveTo(42,-24);ctx.lineTo(50,-28);ctx.stroke();
  ctx.restore();
}
function drawLance(hx,hy,s){
  ctx.save();ctx.translate(hx,hy);ctx.scale(s,s);
  ctx.strokeStyle='#2c3337';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(52,2);ctx.stroke();
  ctx.strokeStyle='#9aa4ab';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(52,1);ctx.stroke();
  ctx.fillStyle='#ffb13d';ctx.beginPath();ctx.arc(54,2,5,0,Math.PI*2);ctx.fill();
  var g=ctx.createRadialGradient(58,2,1,58,2,20);
  g.addColorStop(0,'rgba(255,230,150,0.95)');g.addColorStop(1,'rgba(255,160,40,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(58,2,20,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(255,220,120,0.95)';ctx.lineWidth=2.5;
  ctx.beginPath();ctx.moveTo(56,2);ctx.lineTo(78,0);ctx.moveTo(56,2);ctx.lineTo(74,8);ctx.stroke();
  ctx.restore();
}
function drawCutterSwing(hx,hy,s){
  /* cutter mid-swing: shaft passes through both hands, head high after the strike */
  ctx.save();ctx.translate(hx,hy);ctx.scale(s,s);
  ctx.strokeStyle='#3a4147';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(40,-22);ctx.stroke();
  ctx.strokeStyle='#c3ccd2';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-1);ctx.lineTo(40,-23);ctx.stroke();
  var g=ctx.createRadialGradient(44,-25,1,44,-25,12);
  g.addColorStop(0,'rgba(140,255,210,0.95)');g.addColorStop(1,'rgba(140,255,210,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(44,-25,12,0,Math.PI*2);ctx.fill();
  poly([[38,-31],[54,-34],[50,-20],[40,-18]],'#8fe8c8','#2c5a48',1);
  ctx.restore();
}

/* ---------- enemies ---------- */
function drawStalker(st, s){
  var x=st.x, y=st.y;
  shadow(x,y+3,52*s,8*s,0.4);
  /* legs */
  ctx.strokeStyle='#3d3230';ctx.lineWidth=6*s;ctx.lineCap='round';
  [[-26,0],[-10,2],[10,2],[26,0]].forEach(function(l){
    ctx.beginPath();ctx.moveTo(x+l[0]*s,y-22*s);ctx.lineTo(x+(l[0]+l[1])*s,y-2*s);ctx.stroke();});
  /* body: dusty quadruped with fur shading */
  var bg=ctx.createLinearGradient(x-40*s,y-44*s,x+40*s,y-8*s);
  bg.addColorStop(0,'#8a7a6a');bg.addColorStop(0.5,'#6a5a4a');bg.addColorStop(1,'#453a30');
  ctx.fillStyle=bg;ctx.beginPath();ctx.ellipse(x,y-26*s,42*s,20*s,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.4)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.strokeStyle='rgba(255,230,200,0.25)';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.ellipse(x,y-30*s,38*s,16*s,0,Math.PI*1.15,Math.PI*1.7);ctx.stroke();
  /* back spikes */
  ctx.fillStyle='#4a3e34';
  for(var i=0;i<4;i++){var sx=x-24*s+i*16*s;
    poly([[sx-4*s,y-42*s],[sx,y-54*s],[sx+4*s,y-42*s]],'#4a3e34');}
  /* tail */
  ctx.strokeStyle='#5a4a3a';ctx.lineWidth=5*s;ctx.beginPath();
  ctx.moveTo(x-40*s,y-30*s);ctx.quadraticCurveTo(x-58*s,y-38*s,x-52*s,y-14*s);ctx.stroke();
  /* head + snout + glowing eyes */
  var hg2=ctx.createLinearGradient(x+30*s,y-52*s,x+58*s,y-28*s);
  hg2.addColorStop(0,'#7a6a58');hg2.addColorStop(1,'#4a3e34');
  ctx.fillStyle=hg2;ctx.beginPath();ctx.ellipse(x+42*s,y-40*s,16*s,11*s,0.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#3a2e26';ctx.beginPath();ctx.ellipse(x+56*s,y-36*s,7*s,5*s,0.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ff3d2e';ctx.beginPath();ctx.arc(x+44*s,y-44*s,2.8*s,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffb13d';ctx.beginPath();ctx.arc(x+38*s,y-42*s,2*s,0,Math.PI*2);ctx.fill();
  /* name + mood + hp */
  ctx.font='bold 10px Arial';var w=ctx.measureText(st.name).width+16;
  ctx.fillStyle='rgba(8,10,12,0.85)';rr(x-w/2,y-88*s,w,18,9);ctx.fill();
  txt(st.name,x,y-79*s,10,'#ffffff','bold','center');
  txt(st.mood,x,y-66*s,8,st.mood==='BREACHING'?'#ff5a4d':'#ffd23e','bold','center');
  ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(x-w/2+4,y-58*s,w-8,3);
  ctx.fillStyle=st.mood==='BREACHING'?'#ff5a4d':'#57e6a8';ctx.fillRect(x-w/2+4,y-58*s,(w-8)*st.hp,3);
}
function drawBoss(x,y,s){
  shadow(x,y+4,150*s,16*s,0.5);
  /* legs */
  ctx.fillStyle='#3d2a1c';rr(x-78*s,y-58*s,34*s,58*s,6);ctx.fill();
  rr(x+44*s,y-58*s,34*s,58*s,6);ctx.fill();
  /* massive torso: riveted rust plates */
  var tg=ctx.createLinearGradient(x-110*s,y-210*s,x+110*s,y-40*s);
  tg.addColorStop(0,'#a85a28');tg.addColorStop(0.5,'#7a3d1a');tg.addColorStop(1,'#4a2410');
  ctx.fillStyle=tg;rr(x-108*s,y-208*s,216*s,158*s,18);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=2;ctx.stroke();
  ctx.strokeStyle='rgba(255,200,130,0.35)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x-108*s,y-200*s);ctx.lineTo(x+108*s,y-200*s);ctx.stroke();
  /* glowing seams */
  ctx.strokeStyle='rgba(255,110,40,0.9)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(x-70*s,y-150*s);ctx.lineTo(x-20*s,y-120*s);ctx.lineTo(x+30*s,y-150*s);ctx.lineTo(x+80*s,y-118*s);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-90*s,y-80*s);ctx.lineTo(x+90*s,y-80*s);ctx.stroke();
  /* rivets */
  ctx.fillStyle='rgba(0,0,0,0.45)';
  for(var i=0;i<6;i++){for(var j=0;j<4;j++){
    ctx.beginPath();ctx.arc(x-88*s+i*35*s,y-188*s+j*42*s,3*s,0,Math.PI*2);ctx.fill();}}
  /* rust blotches */
  ctx.fillStyle='rgba(60,30,10,0.5)';
  ctx.beginPath();ctx.ellipse(x-50*s,y-100*s,26*s,16*s,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(x+58*s,y-170*s,20*s,12*s,0,0,Math.PI*2);ctx.fill();
  /* arms */
  ctx.fillStyle='#6a3416';rr(x-136*s,y-190*s,30*s,110*s,10);ctx.fill();
  rr(x+106*s,y-190*s,30*s,110*s,10);ctx.fill();
  ctx.fillStyle='#c8a06a';poly([[x-136*s,y-84*s],[x-106*s,y-84*s],[x-112*s,y-64*s],[x-130*s,y-64*s]],'#c8a06a');
  poly([[x+106*s,y-84*s],[x+136*s,y-84*s],[x+130*s,y-64*s],[x+112*s,y-64*s]],'#c8a06a');
  /* horned head */
  var hg3=ctx.createLinearGradient(x-52*s,y-290*s,x+52*s,y-200*s);
  hg3.addColorStop(0,'#8a4a20');hg3.addColorStop(1,'#542a10');
  ctx.fillStyle=hg3;rr(x-52*s,y-288*s,104*s,86*s,12);ctx.fill();
  ctx.strokeStyle='rgba(0,0,0,0.5)';ctx.lineWidth=2;ctx.stroke();
  /* horns */
  ctx.fillStyle='#e8dcc0';
  poly([[x-52*s,y-280*s],[x-96*s,y-330*s],[x-44*s,y-258*s]],'#e8dcc0');
  poly([[x+52*s,y-280*s],[x+96*s,y-330*s],[x+44*s,y-258*s]],'#e8dcc0');
  ctx.strokeStyle='rgba(120,90,50,0.6)';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(x-70*s,y-300*s);ctx.lineTo(x-56*s,y-272*s);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+70*s,y-300*s);ctx.lineTo(x+56*s,y-272*s);ctx.stroke();
  /* glowing eyes + jaw */
  ctx.fillStyle='#ff2e1e';ctx.beginPath();ctx.arc(x-22*s,y-252*s,6*s,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(x+22*s,y-252*s,6*s,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(255,60,30,0.35)';ctx.beginPath();ctx.arc(x-22*s,y-252*s,12*s,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(x+22*s,y-252*s,12*s,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#1d1008';rr(x-34*s,y-228*s,68*s,16*s,4);ctx.fill();
  ctx.fillStyle='#e8e0c8';
  for(var t=0;t<6;t++){ctx.fillRect(x-30*s+t*11*s,y-228*s,5*s,7*s);}
  labelPill(x,y-348*s,'RUST COLOSSUS — BREACHING');
}
function drawBossSilhouette(x,y,s){
  shadow(x,y+3,60*s,7*s,0.4);
  ctx.fillStyle='#241610';
  ctx.beginPath();ctx.ellipse(x,y-40*s,34*s,40*s,0,0,Math.PI*2);ctx.fill();
  ctx.fillRect(x-34*s,y-78*s,68*s,40*s);
  poly([[x-34*s,y-72*s],[x-52*s,y-104*s],[x-24*s,y-76*s]],'#241610');
  poly([[x+34*s,y-72*s],[x+52*s,y-104*s],[x+24*s,y-76*s]],'#241610');
  ctx.fillStyle='#ff3d2e';ctx.beginPath();ctx.arc(x-12*s,y-62*s,3*s,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(x+12*s,y-62*s,3*s,0,Math.PI*2);ctx.fill();
  labelPill(x,y-118*s,'RUST COLOSSUS — DISTANT');
}

/* ---------- HUD ---------- */
function drawStats(shot){
  panel(14,12,216,134);
  var rows=[['HEALTH',shot.stats.hp[0]+' / '+shot.stats.hp[1],shot.stats.hp[0]/shot.stats.hp[1],'#ff4d5e','#ff8a7a'],
            ['HUNGER',shot.stats.hunger+'%',shot.stats.hunger/100,'#2fbf71','#7dffb0'],
            ['THERMAL / O2',shot.stats.thermal+'%',shot.stats.thermal/100,'#ff9a3d','#ffd23e'],
            ['SUIT ENERGY',shot.stats.energy+'%',shot.stats.energy/100,'#3d9bff','#7dc8ff']];
  for(var i=0;i<4;i++){var ry=26+i*26;
    txt(rows[i][0],24,ry,10,'#ffffff','bold');
    txt(rows[i][1],220,ry,10,'#ffffff','bold','right');
    bar(24,ry+8,196,7,rows[i][2],rows[i][3],rows[i][4]);}
  var cy=136;
  chip(24,cy,'● RUST '+shot.res.rust,'#ff9a3d');
  chip(92,cy,'● PLATE '+shot.res.plate,'#c8ccd2');
  chip(164,cy,'● GLOW '+shot.res.glow,'#5fe8a8');
}
function chip(x,y,s,color){
  ctx.font='bold 10px Arial';var w=ctx.measureText(s).width+12;
  ctx.fillStyle='rgba(8,10,12,0.85)';rr(x,y-9,w,18,9);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=1;ctx.stroke();
  txt(s,x+6,y+0.5,10,color,'bold');
}
function drawBanner(shot){
  var bw=560,bx=(W-bw)/2;
  ctx.fillStyle='rgba(10,14,16,0.85)';rr(bx,12,bw,34,17);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1;ctx.stroke();
  pill(bx+8,17,168,24,shot.phaseC);
  txt(shot.phase,bx+92,29.5,11,'#ffffff','bold','center');
  pill(bx+184,17,108,24,'rgba(255,255,255,0.10)','rgba(255,255,255,0.25)');
  txt(shot.weather,bx+238,29.5,10,'#ffffff','bold','center');
  txt(shot.timer,bx+316,29.5,12,'#ffd23e','bold','center');
  txt('HOSTILES '+shot.hostiles+' · KILLS '+shot.kills+' · BUILT '+shot.built,bx+548,29.5,11,'#ffffff','bold','right');
  if(shot.boss){
    ctx.fillStyle='rgba(10,14,16,0.85)';rr(bx+150,52,260,26,13);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.stroke();
    txt('RUST COLOSSUS',bx+168,60,10,'#ffffff','bold');
    txt(shot.boss.hp+' / '+shot.boss.max,bx+398,60,10,'#ffffff','bold','right');
    bar(bx+162,66,236,7,shot.boss.hp/shot.boss.max,'#ff4d5e','#ff8a7a');
  }
}
function drawRadar(shot){
  var cx=1204,cy=78,r=60;
  ctx.fillStyle='rgba(8,12,14,0.88)';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.35)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.14)';ctx.lineWidth=1;
  [20,40].forEach(function(rr2){ctx.beginPath();ctx.arc(cx,cy,rr2,0,Math.PI*2);ctx.stroke();});
  ctx.beginPath();ctx.moveTo(cx-r,cy);ctx.lineTo(cx+r,cy);ctx.moveTo(cx,cy-r);ctx.lineTo(cx,cy+r);ctx.stroke();
  txt('N',cx,cy-r+9,10,'#ffffff','bold','center');
  txt('S',cx,cy+r-9,10,'#ffffff','bold','center');
  var rrng=mulberry32(5);
  for(var i=0;i<8;i++){var a=rrng()*Math.PI*2,d=8+rrng()*44;
    ctx.fillStyle='#5fe8a8';ctx.beginPath();ctx.arc(cx+Math.cos(a)*d,cy+Math.sin(a)*d,2.4,0,Math.PI*2);ctx.fill();}
  shot.stalkers.forEach(function(st,i){
    var a2=-0.6+i*0.9,d2=34+((i*13)%22);
    ctx.fillStyle='#ff5a4d';ctx.beginPath();
    ctx.moveTo(cx+Math.cos(a2)*d2,cy+Math.sin(a2)*d2-5);
    ctx.lineTo(cx+Math.cos(a2)*d2+4,cy+Math.sin(a2)*d2+3);
    ctx.lineTo(cx+Math.cos(a2)*d2-4,cy+Math.sin(a2)*d2+3);ctx.closePath();ctx.fill();});
  ctx.fillStyle='#ffd23e';ctx.beginPath();ctx.arc(cx,cy,4,0,Math.PI*2);ctx.fill();
  /* legend + buttons */
  chip(1086,150,'▲ STALKER','#ff5a4d');chip(1162,150,'■ BASE','#ffd23e');chip(1224,150,'◆ NODE','#5fe8a8');
  btn(1096,162,74,24,shot.fabOpen?'HIDE [E]':'CRAFT [E]');
  btn(1178,162,88,24,'AUDIO ON [M]');
}
function btn(x,y,w,h,s){
  ctx.fillStyle='rgba(16,20,22,0.9)';rr(x,y,w,h,12);ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,0.3)';ctx.lineWidth=1;ctx.stroke();
  txt(s,x+w/2,y+h/2+0.5,10,'#ffffff','bold','center');
}
function drawFabricator(shot){
  var x=14,y=156,w=216;
  if(!shot.fabOpen){
    panel(x,y,w,32);
    txt('FIELD FABRICATOR',x+12,y+16,11,'#ffffff','bold');
    pill(x+w-62,y+9,50,15,'rgba(255,255,255,0.12)');
    txt(shot.fab,x+w-37,y+16.5,8,'#c8ccd2','bold','center');
    return;
  }
  var h=322;
  panel(x,y,w,h);
  txt('FIELD FABRICATOR',x+12,y+16,11,'#ffffff','bold');
  pill(x+w-62,y+9,50,15,shot.fab==='ONLINE'?'#1d7a4d':'rgba(255,255,255,0.12)');
  txt(shot.fab,x+w-37,y+16.5,8,'#ffffff','bold','center');
  /* resource boxes */
  var boxes=[['RUST',shot.res.rust],['PLATE',shot.res.plate],['GLOW',shot.res.glow]];
  for(var b=0;b<3;b++){
    ctx.fillStyle='rgba(255,255,255,0.08)';rr(x+12+b*66,y+30,58,34,6);ctx.fill();
    txt(String(boxes[b][1]),x+41+b*66,y+44,13,'#ffffff','bold','center');
    txt(boxes[b][0],x+41+b*66,y+58,8,'#c8ccd2','bold','center');}
  var ry=y+76;
  for(var i=0;i<RECIPES.length;i++){
    var rc=RECIPES[i];
    ctx.fillStyle='rgba(255,255,255,0.06)';rr(x+8,ry,w-16,46,6);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;ctx.stroke();
    txt(rc.name,x+16,ry+10,11,'#ffffff','bold');
    pill(x+w-44,ry+4,32,12,'#1d7a4d');
    txt('SUIT',x+w-28,ry+10,7,'#ffffff','bold','center');
    txt(rc.cost,x+16,ry+24,10,rc.costC,'bold');
    txt(rc.effect,x+16,ry+38,9,'#c8ccd2','normal');
    ry+=50;
  }
}
function drawBottom(shot){
  /* comms ticker */
  ctx.font='bold 11px Arial';
  var cw=ctx.measureText(shot.comms).width+150;
  var cx=(W-cw)/2;
  ctx.fillStyle='rgba(8,10,12,0.88)';rr(cx,606,cw,26,13);ctx.fill();
  ctx.strokeStyle='rgba(255,210,62,0.4)';ctx.lineWidth=1;ctx.stroke();
  txt('[VESSA COMMS] '+shot.comms,cx+cw/2,619.5,11,'#ffd23e','bold','center');
  /* tool line */
  var tool=TOOLS[shot.tool-1];
  txt('['+tool.n+'] '+tool.name+' — '+tool.desc,640,645,11,'#ffffff','bold','center');
  /* hotbar */
  var sw=54,gap=6,total=8*sw+7*gap,sx=(W-total)/2;
  for(var i=0;i<8;i++){
    var hx=sx+i*(sw+gap);
    var active=(i===shot.tool-1);
    ctx.fillStyle=active?'rgba(60,90,80,0.95)':'rgba(10,14,16,0.88)';
    rr(hx,656,sw,48,8);ctx.fill();
    ctx.strokeStyle=active?'#57e6a8':'rgba(255,255,255,0.25)';ctx.lineWidth=active?2:1;ctx.stroke();
    txt(String(i+1),hx+7,664,9,'#c8ccd2','bold');
    drawHotIcon(HOTBAR[i].icon,hx+27,680);
    txt(HOTBAR[i].label,hx+27,697,8,active?'#7dffb0':'#ffffff','bold','center');
    if(HOTBAR[i].count)txt(HOTBAR[i].count,hx+sw-6,664,9,'#ffd23e','bold','right');
  }
}
function drawHotIcon(kind,x,y){
  ctx.save();ctx.translate(x,y);
  if(kind==='cutter'){ctx.strokeStyle='#8fe8c8';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-9,7);ctx.lineTo(9,-7);ctx.stroke();
    ctx.fillStyle='#8fe8c8';ctx.beginPath();ctx.arc(11,-9,3,0,Math.PI*2);ctx.fill();}
  else if(kind==='lance'){ctx.strokeStyle='#ffb13d';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(11,0);ctx.stroke();
    ctx.fillStyle='#ffb13d';ctx.beginPath();ctx.arc(12,0,3,0,Math.PI*2);ctx.fill();}
  else if(kind==='aegis'){ctx.strokeStyle='#7dc8ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,8,Math.PI,0);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-8,0);ctx.lineTo(8,0);ctx.stroke();}
  else if(kind==='gel'){ctx.fillStyle='#57e6a8';rr(-7,-6,14,12,3);ctx.fill();}
  else if(kind==='wall'){ctx.fillStyle='#9aa4ab';ctx.fillRect(-9,-6,18,12);ctx.strokeStyle='#39424a';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(0,6);ctx.stroke();}
  else if(kind==='beacon'){ctx.strokeStyle='#ffb13d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(0,-4);ctx.stroke();
    ctx.fillStyle='#ffb13d';ctx.beginPath();ctx.arc(0,-6,4,0,Math.PI*2);ctx.fill();}
  else if(kind==='scrap'){ctx.strokeStyle='#8d979e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.stroke();}
  else {ctx.strokeStyle='#8d979e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(0,7);ctx.moveTo(-7,0);ctx.lineTo(7,0);ctx.stroke();}
  ctx.restore();
}
function drawTitleBlock(){
  txt('VESSA-4 ORBIT · SECTOR 07',18,528,12,'#ffd23e','bold');
  txt('VESSA-4',16,574,52,'#ffffff','bold');
  txt('RUSTMOON SALVAGE',18,606,13,'#ffe9bd','bold');
}
function drawFloats(shot){
  shot.floats.forEach(function(f){
    ctx.save();ctx.font='bold 16px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.shadowColor='rgba(0,0,0,0.9)';ctx.shadowBlur=6;
    ctx.fillStyle=f.c;ctx.fillText(f.t,f.x,f.y);ctx.restore();});
}

/* ---------- shot staging ---------- */
var NODEPOS = {
  1: [[900,430,1.0],[1150,470,0.9],[1050,595,0.9],[330,600,0.9],[300,470,0.85]],
  2: [[180,470,0.9],[1150,470,0.9],[990,600,0.85],[120,600,0.9]],
  3: [[900,430,1.0],[1150,470,0.9],[990,600,0.85],[330,600,0.9]],
  4: [[270,470,0.85],[460,590,0.9],[560,600,0.85],[700,380,0.95],[760,590,0.9],[860,600,0.85]]
};
function drawWorld(shot,n){
  var pal=PALETTES[shot.pal];
  drawSky(pal,shot);
  drawGround(pal,shot);
  NODEPOS[n].forEach(function(nd,i){drawNode(nd[0],nd[1],nd[2],100+n*10+i);});
  if(n===4){
    /* DENSE final: the whole base at once, every structure labelled */
    drawShelter(408,458,1);labelPill(408,372,'BASE — SHELTER');
    drawWall(320,520,1);labelPill(320,462,'PLATE WALL');
    drawWall(560,420,1);labelPill(560,362,'PLATE WALL');
    drawWall(700,545,1);
    drawBeaconArray(1230,520,1);labelPill(1225,468,'BEACON ARRAY');
    drawLandingPad(1130,545,1);labelPill(1130,578,'LANDING PAD');
    drawBeacon(730,442,1);labelPill(800,350,'EMBER BEACON');
    drawBeacon(1060,440,1);labelPill(1050,340,'EMBER BEACON');
    drawTurret(800,465,1,true);labelPill(800,408,'PULSE TURRET');
    drawTurret(980,480,1,true);labelPill(950,518,'PULSE TURRET');
    drawTrap(560,520,1,true);labelPill(560,468,'SHOCK TRAP');
    drawTrap(820,545,1,false);labelPill(820,492,'SHOCK TRAP');
    drawFabricator(330,565,1,true);labelPill(330,592,'FIELD FABRICATOR');
    drawCrates(620,560,1);labelPill(620,496,'STORAGE CRATES');
    drawOrePile(1000,565,1);drawOrePile(1060,580,1);labelPill(1060,515,'ORE PILE');
    if(shot.bossSilhouette)drawBossSilhouette(shot.bossSilhouette.x,shot.bossSilhouette.y,shot.bossSilhouette.s);
  } else {
    drawShelter(shot.shelter.x,shot.shelter.y,1);labelPill(shot.shelter.x,shot.shelter.y-84,'BASE — SHELTER');
    if(n===1){/* day: open ground, harvest focus */}
    if(n===2){
      drawWall(330,505,1);labelPill(330,448,'PLATE WALL');
      drawTrap(560,520,1,true);labelPill(560,472,'SHOCK TRAP');
      drawTurret(740,470,1,true);labelPill(740,505,'PULSE TURRET');
      drawFabricator(300,575,1,false);labelPill(300,592,'FIELD FABRICATOR');
      drawBoss(shot.bossPos.x,shot.bossPos.y,0.72);
    }
    if(n===3){
      drawWall(330,505,1);labelPill(330,448,'PLATE WALL');
      drawBeacon(790,440,1);labelPill(790,382,'EMBER BEACON');
      drawTrap(560,520,1,true);labelPill(560,472,'SHOCK TRAP');
      drawTurret(700,470,1,true);labelPill(700,414,'PULSE TURRET');
      drawFabricator(300,575,1,true);labelPill(300,592,'FIELD FABRICATOR');
    }
  }
  shot.stalkers.forEach(function(st){drawStalker(st,1);});
  drawHero(shot.hero.x,shot.hero.y,shot.hero.s,shot.hero.pose,shot.hero.tool,shot.pal!=='night');
  labelPill(shot.hero.x,shot.hero.y-150*shot.hero.s,'RYN — SALVAGE SCOUT');
  drawFloats(shot);
  /* vignette */
  var vg=ctx.createRadialGradient(640,360,240,640,360,780);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,0.20)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
}
function drawHUD(shot){
  drawStats(shot);
  drawBanner(shot);
  drawRadar(shot);
  drawFabricator(shot);
  drawBottom(shot);
  if(shot.title)drawTitleBlock();
}
function renderShot(n){
  var shot=SHOTS[n];
  ctx.clearRect(0,0,W,H);
  drawWorld(shot,n);
  drawHUD(shot);
}

/* ---------- playable game ---------- */
var live=null;
function newLive(){
  return {pal:'day', phase:'DAY 1 · SAFE HARVEST', phaseC:'#2fbf71', weather:'CLEAR SKY', timer:'01:00',
    hostiles:0, kills:0, built:0, res:{rust:4, plate:4, glow:2},
    stats:{hp:[100,100], hunger:80, thermal:100, energy:100},
    fab:'NO FAB', fabOpen:false, boss:null, tool:1,
    comms:'Alien daylight window — mine Rust & Glow before nightfall!',
    title:true, hero:{x:640, y:480, s:1.1, pose:'swing', tool:1},
    shelter:{x:432, y:452}, stalkers:[], floats:[], bossPos:null,
    hx:640, hy:480, time:60, night:false, audio:true, turretCd:0, sel:0, msg:''};
}
function liveShot(){
  var s=live;
  return {pal:s.pal, phase:s.phase, phaseC:s.phaseC, weather:s.weather, timer:s.timer,
    hostiles:s.stalkers.length, kills:s.kills, built:s.built, res:s.res, stats:s.stats,
    fab:s.fab, fabOpen:s.fabOpen, boss:s.boss, tool:s.tool, comms:s.comms, title:s.title,
    hero:{x:s.hx, y:s.hy, s:1.1, pose:s.tool===2?'fire':(s.tool===3?'brace':'swing'), tool:s.tool},
    shelter:s.shelter, stalkers:s.stalkers, floats:s.floats, bossPos:s.bossPos,
    bossSilhouette:null, dense:false};
}
var keys={};
window.addEventListener('keydown',function(e){
  keys[e.key.toLowerCase()]=true;
  if(e.key==='1')live.tool=1;if(e.key==='2')live.tool=2;if(e.key==='3')live.tool=3;
  if(e.key.toLowerCase()==='e'){live.fabOpen=!live.fabOpen;live.fab=live.fabOpen?'ONLINE':'NO FAB';}
  if(e.key.toLowerCase()==='f')craftSelected();
  if(e.key.toLowerCase()==='m')live.audio=!live.audio;
});
window.addEventListener('keyup',function(e){keys[e.key.toLowerCase()]=false;});
cv.addEventListener('click',function(e){
  var r=cv.getBoundingClientRect();
  var mx=(e.clientX-r.left)*W/r.width, my=(e.clientY-r.top)*H/r.height;
  var best=null,bd=1e9;
  NODEPOS[1].forEach(function(nd){var d=Math.hypot(nd[0]-mx,nd[1]-my);if(d<bd){bd=d;best=nd;}});
  if(best&&bd<220){
    live.res.rust+=3;live.res.glow+=1;
    live.floats.push({x:best[0],y:best[1]-40,t:'+3 RUST',c:'#7dffb0'});
    live.comms='Harvested a glow node — Rust +3, Glow +1.';
  } else {
    var st=null,sd=1e9;
    live.stalkers.forEach(function(s2){var d=Math.hypot(s2.x-mx,s2.y-my);if(d<sd){sd=d;st=s2;}});
    if(st&&sd<160){st.hp-=0.4;live.floats.push({x:st.x,y:st.y-100,t:'-24',c:'#ffd23e'});
      if(st.hp<=0){live.stalkers.splice(live.stalkers.indexOf(st),1);live.kills++;}}
  }
});
function craftSelected(){
  var rc=RECIPES[live.sel%RECIPES.length];
  var need={};
  rc.cost.split('+').forEach(function(p){var m=p.trim().match(/(\d+)\s+(\w+)/);if(m)need[m[2].toLowerCase()]=+m[1];});
  var ok=true;for(var k in need){if((live.res[k]||0)<need[k])ok=false;}
  if(!ok){live.comms='Not enough resources for '+rc.name+'.';return;}
  for(var k2 in need)live.res[k2]-=need[k2];
  live.built++;live.comms='Fabricated '+rc.name+' — '+rc.effect+'.';
  if(rc.name==='Plate Wall x2')live.built++;
  if(rc.name==='Ember Beacon')live.fab='ONLINE';
}
function spawnNight(){
  live.night=true;live.pal='night';live.phase='NIGHT 1 · RUSTMOON HUNT';live.phaseC='#ff4d6a';
  live.time=60;live.title=false;
  live.stalkers=[
    {name:'DUSTJAW',x:858,y:432,mood:'CIRCLING',hp:0.8},
    {name:'SILENT MARA',x:985,y:492,mood:'CIRCLING',hp:0.65},
    {name:'REDPAW',x:828,y:566,mood:'BREACHING',hp:0.45},
    {name:'ASH',x:1062,y:402,mood:'CIRCLING',hp:0.7}];
  live.boss={hp:175,max:175};live.bossPos={x:838,y:345,s:0.72};
  live.built=6;live.fab='NO FAB';live.fabOpen=false;
  live.comms='Seismic spike! Rust Colossus & night pack breaching base perimeter!';
}
var lastT=0;
function frame(t){
  if(!live)return;
  var dt=Math.min(0.05,(t-lastT)/1000||0.016);lastT=t;
  var sp=240*dt;
  if(keys['w']||keys['arrowup'])live.hy-=sp;
  if(keys['s']||keys['arrowdown'])live.hy+=sp;
  if(keys['a']||keys['arrowleft'])live.hx-=sp;
  if(keys['d']||keys['arrowright'])live.hx+=sp;
  live.hx=clamp(live.hx,250,1240);live.hy=clamp(live.hy,340,600);
  live.time-=dt;
  var mm=Math.floor(Math.max(0,live.time)/60),ss=Math.floor(Math.max(0,live.time)%60);
  live.timer=(mm<10?'0':'')+mm+':'+(ss<10?'0':'')+ss;
  if(live.time<=0){if(!live.night)spawnNight();else{live.night=false;live.pal='day';live.phase='DAY 1 · SAFE HARVEST';live.phaseC='#2fbf71';live.time=60;live.stalkers=[];live.boss=null;live.bossPos=null;live.title=true;live.comms='Dawn breaks over Vessa-4 — the base held.';}}
  /* stalkers creep toward the hero */
  live.stalkers.forEach(function(st){
    var d=Math.hypot(live.hx-st.x,live.hy-st.y);
    if(d>90){st.x+=(live.hx-st.x)/d*26*dt;st.y+=(live.hy-st.y)/d*26*dt;}
    else if(Math.random()<dt*0.5){live.stats.hp[0]=Math.max(0,live.stats.hp[0]-2);}
  });
  /* turret auto-fire */
  live.turretCd-=dt;
  if(live.turretCd<=0&&live.stalkers.length){
    live.turretCd=0.9;
    var st0=live.stalkers[0];st0.hp-=0.25;
    live.floats.push({x:st0.x,y:st0.y-100,t:'-19 TURRET',c:'#ffd23e'});
    if(st0.hp<=0){live.stalkers.splice(0,1);live.kills++;}
  }
  if(live.floats.length>6)live.floats.splice(0,live.floats.length-6);
  var sh=liveShot();
  ctx.clearRect(0,0,W,H);
  drawWorld(sh, live.night?2:1);
  drawHUD(sh);
  requestAnimationFrame(frame);
}

/* ---------- boot ---------- */
(function boot(){
  var q=new URLSearchParams(window.location.search);
  var shotN=parseInt(q.get('shot')||'0',10);
  var still=q.get('still')==='1';
  window.__vessa={shot:shotN, still:still};
  if(shotN>=1&&shotN<=4){
    renderShot(shotN);
    window.__vessa.done=true;
    if(!still){/* staged shot also animates subtly: keep static for determinism */}
  } else {
    live=newLive();
    requestAnimationFrame(frame);
  }
})();
