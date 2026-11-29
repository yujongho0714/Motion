/* fxkit.js — 여러 게임에서 같이 쓰는 효과음(SFX) · 진동(HAP) · 속성 상성 · 몬스터 목록
 *
 *  SFX.init(audioContext)          브라우저 오디오 컨텍스트를 넘겨주면 sfx/*.mp3 를 불러와요
 *  SFX.play('thunder',{v:.8,rate:1})   한 번 재생 (아직 안 불러왔으면 false → 다음부터 소리 남)
 *  SFX.loop('flame_loop') → {stop()}   반복 재생 (충전 소리 등)
 *  SFX.cast(type,lv) / SFX.charge(type) / SFX.hit(eff,big)   속성별 소리 묶음
 *  HAP.play('cast',{ty:'FIRE',lv:2})   진동 패턴 (안드로이드 크롬만. 세기는 켜짐/꺼짐 비율로 흉내)
 *  FXKIT.eff('FIRE',['GRASS'])  → 2 (굉장함) / 1 / .5 / 0
 *  FXKIT.loadEnemies()          → Promise<몬스터[]> (mag/enemies.json)
 */
(function(G){'use strict';
const TYPES=['NORMAL','FIRE','WATER','GRASS','ELECTRIC','ICE','FIGHTING','POISON','GROUND','FLYING','PSYCHIC','BUG','ROCK','GHOST','DRAGON','DARK','STEEL','FAIRY'];
const KO={NORMAL:'노말',FIRE:'불꽃',WATER:'물',GRASS:'풀',ELECTRIC:'전기',ICE:'얼음',FIGHTING:'격투',POISON:'독',GROUND:'땅',FLYING:'비행',PSYCHIC:'에스퍼',BUG:'벌레',ROCK:'바위',GHOST:'고스트',DRAGON:'드래곤',DARK:'악',STEEL:'강철',FAIRY:'페어리'};
const COL={NORMAL:'#c8b79a',FIRE:'#ff7a2a',WATER:'#4aa8ff',GRASS:'#5cd05c',ELECTRIC:'#ffe23a',ICE:'#8aeaff',FIGHTING:'#e0503a',POISON:'#b560e0',GROUND:'#d0a050',FLYING:'#a0b8ff',PSYCHIC:'#ff6ab0',BUG:'#a8d02a',ROCK:'#b8a060',GHOST:'#8a6ad0',DRAGON:'#6a50ff',DARK:'#8a7a8a',STEEL:'#a8b8c8',FAIRY:'#ffa0d8'};
/* 상성: s=효과 굉장 h=별로 n=없음 */
const CH={NORMAL:{h:['ROCK','STEEL'],n:['GHOST']},FIRE:{s:['GRASS','ICE','BUG','STEEL'],h:['FIRE','WATER','ROCK','DRAGON']},WATER:{s:['FIRE','GROUND','ROCK'],h:['WATER','GRASS','DRAGON']},
GRASS:{s:['WATER','GROUND','ROCK'],h:['FIRE','GRASS','POISON','FLYING','BUG','DRAGON','STEEL']},ELECTRIC:{s:['WATER','FLYING'],h:['ELECTRIC','GRASS','DRAGON'],n:['GROUND']},
ICE:{s:['GRASS','GROUND','FLYING','DRAGON'],h:['FIRE','WATER','ICE','STEEL']},FIGHTING:{s:['NORMAL','ICE','ROCK','DARK','STEEL'],h:['POISON','FLYING','PSYCHIC','BUG','FAIRY'],n:['GHOST']},
POISON:{s:['GRASS','FAIRY'],h:['POISON','GROUND','ROCK','GHOST'],n:['STEEL']},GROUND:{s:['FIRE','ELECTRIC','POISON','ROCK','STEEL'],h:['GRASS','BUG'],n:['FLYING']},
FLYING:{s:['GRASS','FIGHTING','BUG'],h:['ELECTRIC','ROCK','STEEL']},PSYCHIC:{s:['FIGHTING','POISON'],h:['PSYCHIC','STEEL'],n:['DARK']},
BUG:{s:['GRASS','PSYCHIC','DARK'],h:['FIRE','FIGHTING','POISON','FLYING','GHOST','STEEL','FAIRY']},ROCK:{s:['FIRE','ICE','FLYING','BUG'],h:['FIGHTING','GROUND','STEEL']},
GHOST:{s:['PSYCHIC','GHOST'],h:['DARK'],n:['NORMAL']},DRAGON:{s:['DRAGON'],h:['STEEL'],n:['FAIRY']},DARK:{s:['PSYCHIC','GHOST'],h:['FIGHTING','DARK','FAIRY']},
STEEL:{s:['ICE','ROCK','FAIRY'],h:['FIRE','WATER','ELECTRIC','STEEL']},FAIRY:{s:['FIGHTING','DRAGON','DARK'],h:['FIRE','POISON','STEEL']}};
function eff(att,def){let m=1;const c=CH[att];if(!c)return 1;for(const d of def){if(c.n&&c.n.includes(d))m*=0;else if(c.s&&c.s.includes(d))m*=2;else if(c.h&&c.h.includes(d))m*=.5}return m}

/* ===================== 효과음 ===================== */
const CAST={NORMAL:'dash',FIRE:'fireball_launch',WATER:'splash',GRASS:'leaf',ELECTRIC:'zap',ICE:'freeze',FIGHTING:'fight',POISON:'poison',GROUND:'quake',FLYING:'wing_flap',PSYCHIC:'psychic',BUG:'rb9_buzz',ROCK:'rock',GHOST:'ghost',DRAGON:'roar',DARK:'st27pb_shadow_burst',STEEL:'blade',FAIRY:'twinkle'};
const CHG={FIRE:'fire_charge',WATER:'water_charge',ELECTRIC:'elec_charge',ICE:'ice_charge',FAIRY:'st27pb_gem_form',GHOST:'skull_charge',DARK:'st27pb_conjure',PSYCHIC:'og11_gem_hum'};
const ULT={FIRE:'explosion',ELECTRIC:'thunder',GROUND:'og11_quake_sub',ROCK:'og11m_star_crash',WATER:'ep_boom',ICE:'shatter',DRAGON:'hyper_loop',GHOST:'st27pb_shadow_burst'};
const SFX={ac:null,buf:{},ing:{},base:'sfx/',on:true,
 init(ac){SFX.ac=ac;['hit_light','hit_heavy','super_eff','not_eff','twinkle','beam_charge','ko','crit','miss','ep_rise'].forEach(SFX.load)},
 load(n){if(!SFX.ac||SFX.buf[n]||SFX.ing[n])return;SFX.ing[n]=1;
  fetch(SFX.base+n+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((ok,no)=>SFX.ac.decodeAudioData(b,ok,no))).then(x=>{SFX.buf[n]=x}).catch(()=>{SFX.ing[n]=0})},
 play(n,o){o=o||{};if(!SFX.on||!SFX.ac)return false;const b=SFX.buf[n];if(!b){SFX.load(n);return false}
  try{const s=SFX.ac.createBufferSource(),g=SFX.ac.createGain();s.buffer=b;s.playbackRate.value=o.rate||1;g.gain.value=o.v==null?.8:o.v;s.connect(g).connect(SFX.ac.destination);s.start(0);return s}catch(e){return false}},
 loop(n,o){o=o||{};const b=SFX.buf[n];if(!SFX.on||!SFX.ac||!b){SFX.load(n);return{stop(){}}}
  try{const s=SFX.ac.createBufferSource(),g=SFX.ac.createGain(),t=SFX.ac.currentTime;s.buffer=b;s.loop=true;s.playbackRate.value=o.rate||1;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(o.v==null?.5:o.v,t+.1);s.connect(g).connect(SFX.ac.destination);s.start(0);
   return{stop(){try{const u=SFX.ac.currentTime;g.gain.cancelScheduledValues(u);g.gain.setValueAtTime(g.gain.value,u);g.gain.linearRampToValueAtTime(0,u+.12);s.stop(u+.15)}catch(e){}}}}catch(e){return{stop(){}}}},
 charge(ty){return SFX.loop(CHG[ty]||'beam_charge',{v:.45})},
 cast(ty,lv){SFX.play(CAST[ty]||'hit_light',{v:.7+.1*(lv||1),rate:lv>1?.92:1})},
 ult(ty){SFX.play(ULT[ty]||'explosion',{v:1})},
 hit(e,big){if(e>=2){SFX.play('hit_heavy',{v:.7});SFX.play('super_eff',{v:.8})}else if(e<1){SFX.play('not_eff',{v:.7})}else SFX.play(big?'hit_heavy':'hit_light',{v:.7})},
 preload(list){list.forEach(SFX.load)},
 NAMES:'ap28mc_cutter_final ap28mc_cutter_slash ap28mc_cutter_whet ap28mc_cutter_zip beam_charge blade clash clash_loop claw crit crowd_gasp dash dodge elec_charge elec_loop ep_boom ep_rise ep_shatter explosion fight fire_charge fireball_launch flame_loop flame_start freeze ghost heal hit_heavy hit_light hyper_loop ice_charge ice_loop inhale ko land leaf lg13r3f_moon_crash lg13r3f_moon_swell mf4_whoosh miss not_eff og11_creak og11_gem_hum og11_quake_sub og11_root_burst og11_rumble_loop og11_stomp og11_thud og11m_star_crash og11ma_star_launch poison psychic quake rb9_buzz roar rock shatter shell_hit sing skull_charge skull_impact slash spin_loop splash st27pb_conjure st27pb_gem_form st27pb_mane_gather st27pb_mane_throw st27pb_shadow_burst steam super_eff thunder twinkle water_charge water_loop whirl wing_flap withdraw zap'.split(' ')};

/* ===================== 진동 =====================
 * 안드로이드 크롬의 navigator.vibrate 는 [켜짐,꺼짐,켜짐,…](ms) 패턴만 돼요. 세기 조절이 없어서
 * "짧게 켜고 길게 끄면 약함 / 길게 켜고 짧게 끄면 세게 느껴짐"(듀티비)으로 세기와 질감을 흉내냅니다.
 * (아이폰 사파리는 지원하지 않아요) */
const clampN=(v,a,b)=>v<a?a:v>b?b:v;
const HP={
 buzz(ms,duty,per){per=per||18;const on=Math.max(2,Math.round(per*duty)),off=Math.max(1,per-on),a=[];for(let t=0;t<ms;t+=per)a.push(on,off);return a},
 ramp(ms,d0,d1,per){per=per||18;const a=[],n=Math.max(1,Math.round(ms/per));for(let i=0;i<n;i++){const d=d0+(d1-d0)*i/Math.max(1,n-1);a.push(Math.max(2,Math.round(per*d)),Math.max(1,per-Math.max(2,Math.round(per*d))))}return a},
 wave(ms,lo,hi,period,per){per=per||18;const a=[];for(let t=0;t<ms;t+=per){const d=lo+(hi-lo)*(.5-.5*Math.cos(t/period*6.283)),on=Math.max(2,Math.round(per*d));a.push(on,Math.max(1,per-on))}return a},
 crackle(ms,max){const a=[];let t=0,r=7;while(t<ms){const on=4+(r=(r*73+19)%23)%(max||14),off=8+(r=(r*57+11)%41)%36;a.push(on,off);t+=on+off}return a},
 thud(ms,tail){return[ms,tail||40]},
 cat(){const o=[];for(const a of arguments)for(const v of a)o.push(v);return o.slice(0,96)}};
/* 속성별 발사 질감 (lv 1~3: 세질수록 길고 강해짐) */
function castPat(ty,lv){lv=clampN(lv||1,1,3);const d=.35+.2*lv;
 switch(ty){
 case'FIRE':return HP.cat(HP.ramp(90,.35,1),HP.crackle(60+70*lv,12));
 case'WATER':return HP.wave(160+110*lv,.2,.85,110);
 case'GRASS':return lv>2?[10,40,10,40,14,40,14,40,18]:[10,45,10,45,14].slice(0,lv*2+1);
 case'ELECTRIC':return HP.cat(HP.buzz(70+30*lv,.92,10),[6,30,6,30,6,50,10]);
 case'ICE':return HP.cat([14,45,14,80],HP.buzz(60+40*lv,.3,14));
 case'FIGHTING':return lv>1?[70,55,90,45,70+20*lv]:[60,40,50];
 case'POISON':return HP.wave(260+60*lv,.15,.55,170);
 case'GROUND':return HP.cat([60+20*lv,40],HP.buzz(120+80*lv,.7,16));
 case'FLYING':return HP.cat(HP.ramp(90,.2,.9),HP.ramp(110,.9,.15));
 case'PSYCHIC':return[30,60,40,90,50+10*lv,120,30];
 case'BUG':return HP.buzz(160+60*lv,.4,9);
 case'ROCK':return[80,70,90+20*lv,40];
 case'GHOST':return[20,80,16,140,12,220,8];
 case'DRAGON':return HP.cat(HP.ramp(200+80*lv,.3,1),HP.thud(70,40));
 case'DARK':return[50,40,70+20*lv,30];
 case'STEEL':return HP.cat([30,25,24,25,18,30],HP.buzz(80+30*lv,.5,12));
 case'FAIRY':return[8,40,8,60,8,90,8,130,8];
 default:return HP.cat([40+10*lv,40],lv>1?[40,30]:[])}}
const HAP={on:true,
 tune:(function(){try{return JSON.parse(localStorage.getItem('hapTune')||'{}')}catch(e){return{}}})(), /* 속성별 세기 배수 예: HAP.setTune('FIRE',1.5) */
 setTune(ty,k){HAP.tune[ty]=k;try{localStorage.setItem('hapTune',JSON.stringify(HAP.tune))}catch(e){}},
 gain:1.4, /* 진동 세기 보정: 켜짐 시간에 곱함 (패드의 '세기 −/+' 버튼) */
 vib(p){try{if(HAP.on&&navigator.vibrate)navigator.vibrate(Array.isArray(p)?p.map((v,i)=>i%2?v:Math.max(3,Math.round(v*HAP.gain))):p)}catch(e){}},
 stop(){try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}},
 charge(lv){const d=[0,.18,.4,.8][clampN(lv||1,1,3)];return HP.buzz(380,d,lv>2?10:16)},
 /* name: cast charge lv hit kill hurt swing click win */
 pat(n,o){o=o||{};switch(n){
  case'cast':{let p=castPat(o.ty,o.lv);if(o.lv>2)p=[55,30].concat(p);const k=HAP.tune[o.ty]||1;return k===1?p:p.map((v,i)=>i%2?v:Math.round(v*k))}
  case'charge':return HAP.charge(o.lv);
  case'lv':return o.lv>2?[30,30,30,30,70]:[20,40,20];
  case'hit':return o.eff>=2?[45,25,45,25,30]:o.eff<1?[8]:[18];
  case'kill':return[30,40,60];
  case'hurt':return HP.cat([120,40],HP.buzz(140,.8,14));
  case'swing':return[25];
  case'click':return[10];
  case'win':return[40,60,40,60,120];
  default:return[o.ms||40]}},
 play(n,o){HAP.vib(HAP.pat(n,o))}};
HAP.P=HP;

/* ===================== 몬스터(레조넌스 스프라이트) ===================== */
function loadEnemies(base){base=base||'mag/';return fetch(base+'enemies.json').then(r=>r.json()).then(a=>a.map(function(e){const[k,name,types,w,h,n,hw,hh,hn]=e;
 const m={k,name,types,w,h,n,hw,hh,hn,idle:new Image(),hurt:new Image()};if(e.length>9){const q=e;m.sa={w:q[9],h:q[10],n:q[11],im:new Image()};m.sa.im.src=base+k+'/Shoot-Anim.png';m.ca={w:q[12],h:q[13],n:q[14],im:new Image()};m.ca.im.src=base+k+'/Charge-Anim.png'}m.idle.src=base+k+'/Idle-Anim.png';m.hurt.src=base+k+'/Hurt-Anim.png';return m}))}
/* row: 0=정면(아래) 4=뒷모습(위) */
function drawMon(ctx,m,x,y,s,row,fr,hurt,flip){const im=hurt?m.hurt:m.idle;if(!im.complete||!im.naturalWidth)return;const w=hurt?m.hw:m.w,h=hurt?m.hh:m.h,f=hurt?0:fr%m.n;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,f*w,row*h,w,h,-w*s/2,-h*s,w*s,h*s);ctx.restore()}

/* kind: 'sa'(발사) | 'ca'(충전) — 이미지가 있을 때만 그림, 없으면 false 반환 */
function drawAnim(ctx,m,kind,x,y,s,row,fr,flip){const a=m[kind];if(!a||!a.im.complete||!a.im.naturalWidth)return false;const f=fr%a.n;ctx.save();ctx.imageSmoothingEnabled=false;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(a.im,f*a.w,Math.min(row,Math.floor(a.im.naturalHeight/a.h)-1)*a.h,a.w,a.h,-a.w*s/2,-a.h*s,a.w*s,a.h*s);ctx.restore();return true}
G.FXKIT={TYPES,KO,COL,CH,eff,SFX,HAP,loadEnemies,drawMon,drawAnim};G.SFX=SFX;G.HAP=HAP;
})(typeof window!=='undefined'?window:globalThis);
