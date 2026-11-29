/* 모션 게임 선수 정보: 이름·띠·경험치·기록·얼굴. 이 기기(브라우저)에만 저장돼요. */
(function(){
const K='jdm_players',FA='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.13/';
let ld=null;
const J={
  BELTS:['흰띠','노랑띠','초록띠','파랑띠','빨강띠','검정띠'],BC:['#f2f2f2','#ffd43b','#51e08a','#4dabff','#ff4d6d','#555'],
  all(){try{const a=JSON.parse(localStorage.getItem(K));return Array.isArray(a)?a:[]}catch(e){return[]}},
  save(a){localStorage.setItem(K,JSON.stringify(a))},
  add(name,belt){const a=J.all(),p={id:Date.now().toString(36),name:String(name).trim().slice(0,10),belt:+belt||0,xp:0,best:{},hist:[],face:[]};a.push(p);J.save(a);return p},
  upd(id,fn){const a=J.all(),p=a.find(x=>x.id===id);if(p){fn(p);J.save(a)}return p},
  del(id){J.save(J.all().filter(x=>x.id!==id))},
  lv:xp=>1+Math.floor(Math.sqrt(xp/40)),
  need:lv=>40*lv*lv,
  award(id,game,score){let r={gain:0,lv:1,pb:false};J.upd(id,p=>{const g=10+Math.max(0,score)*3,L=J.lv(p.xp);p.xp+=g;p.hist=(p.hist||[]).concat({g:game,s:score,t:Date.now()}).slice(-30);const pb=score>(p.best[game]||0)&&score>0;if(pb)p.best[game]=score;r={gain:g,lv:J.lv(p.xp),up:J.lv(p.xp)>L,pb}});return r},
  match(d){let b=null,m=.5;for(const p of J.all())for(const f of p.face||[]){let s=0;for(let i=0;i<128;i++){const x=f[i]-d[i];s+=x*x}s=Math.sqrt(s);if(s<m){m=s;b=p}}return b},
  loadFace(){return ld||(ld=new Promise((ok,no)=>{const go=async()=>{try{const n=faceapi.nets;await Promise.all([n.tinyFaceDetector.loadFromUri(FA+'model'),n.faceLandmark68Net.loadFromUri(FA+'model'),n.faceRecognitionNet.loadFromUri(FA+'model')]);ok()}catch(e){ld=null;no(e)}};if(window.faceapi)return go();const s=document.createElement('script');s.src=FA+'dist/face-api.js';s.onload=go;s.onerror=()=>{ld=null;no(new Error('face-api'))};document.head.appendChild(s)}))},
  async detect(el){const r=await faceapi.detectAllFaces(el,new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.4})).withFaceLandmarks().withFaceDescriptors();return r.map(f=>({cx:f.detection.box.x+f.detection.box.width/2,w:f.detection.box.width,d:Array.from(f.descriptor)}))}
};
window.JDP=J;
})();
