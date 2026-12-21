const $=id=>document.getElementById(id),v=$('v'),c=$('c'),x=c.getContext('2d');
let stream,face='environment',scan=false,hands=false,det,hl,objs=[],marks=[],listening=false,rec,save=false,lang='fi-FI';
const say=t=>{$('say').textContent=t;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=lang;speechSynthesis.speak(u)};
const ind=()=>{$('ind').textContent=(stream?'● KAMERA ':'')+(listening?'● MIKKI':'');$('cam').classList.toggle('a',!!stream);$('scan').classList.toggle('a',scan);$('hand').classList.toggle('a',hands);$('orb').classList.toggle('on',listening)};
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(Error('lataus epäonnistui'))};document.head.append(s)});

async function camOn(){if(stream)return true;try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:face}});v.srcObject=stream;await v.play();v.className=c.className=face=='user'?'mir':'';ind();return true}catch(e){say('Kameraa ei voitu avata: '+e.name);return false}}
function camOff(){stream?.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null;scan=hands=false;objs=[];marks=[];drop();ind()}

async function scanOn(){if(!await camOn())return;try{if(!det){say('Ladataan tunnistusmallia…');await load('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js');await load('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js');det=await cocoSsd.load()}scan=true;ind();say('Skannaus käynnissä. Tulokset ovat arvioita.');detect()}catch(e){say('Skannausvirhe: '+e.message)}}
let busy=false;
async function detect(){if(busy)return;busy=true;while(scan){if(v.videoWidth)objs=await det.detect(v);await new Promise(r=>setTimeout(r,200))}objs=[];busy=false}

async function handsOn(){if(!await camOn())return;try{if(!hl){say('Ladataan käsimallia…');const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';const m=await import(base+'/vision_bundle.mjs');const files=await m.FilesetResolver.forVisionTasks(base+'/wasm');hl=await m.HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2})}hands=true;ind();say('Eleet: nipistä ja siirrä. Kahdella kädellä muuta kokoa. Voitonmerkki luo muistion.')}catch(e){say('Elevirhe: '+e.message)}}

// video -> näyttö (object-fit: cover)
function pt(px,py){const s=Math.max(c.width/v.videoWidth,c.height/v.videoHeight);return[px*s+(c.width-v.videoWidth*s)/2,py*s+(c.height-v.videoHeight*s)/2]}
const sx=p=>face=='user'?c.width-p[0]:p[0];
let grab=null,two=null,vCount=0;
function drop(){grab?.el.classList.remove('g');grab=two=null;vCount=0}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,0);
function cardAt(px,py){return[...$('ws').children].reverse().find(e=>{const r=e.getBoundingClientRect();return px>r.left-25&&px<r.right+25&&py>r.top-25&&py<r.bottom+25})}
function gestures(){
 const P=marks.map(h=>{const p=pt((h[4].x+h[8].x)/2*v.videoWidth,(h[4].y+h[8].y)/2*v.videoHeight);return{x:sx(p),y:p[1],on:dist(h[4],h[8])<dist(h[0],h[9])*.35,h}}),on=P.filter(p=>p.on);
 if(on.length==2){const el=grab?.el||cardAt(on[0].x,on[0].y)||cardAt(on[1].x,on[1].y);if(el){const d=dist(...on);if(!two)two={el,d,s:el.s};place(two.el,two.el.x,two.el.y,Math.min(2.5,Math.max(.6,two.s*d/two.d)))}grab?.el.classList.remove('g');grab=null}
 else if(on.length==1){two=null;const p=on[0];if(!grab){const el=cardAt(p.x,p.y);if(el){el.classList.add('g');grab={el,dx:el.x-p.x,dy:el.y-p.y}}}else place(grab.el,p.x+grab.dx,p.y+grab.dy,grab.el.s)}
 else drop();
 const vic=P.some(({h})=>{const up=i=>dist(h[0],h[i])>dist(h[0],h[i-2])*1.2;return up(8)&&up(12)&&!up(16)&&!up(20)});
 vCount=vic&&!on.length?vCount+1:0;if(vCount==20)addCard('Uusi muistio')}

function frame(){c.width=innerWidth;c.height=innerHeight;
 if(stream&&v.videoWidth){x.strokeStyle=x.fillStyle='#4fd8ff';x.lineWidth=2;x.font='14px system-ui';
  if(hands){marks=hl.detectForVideo(v,performance.now()).landmarks;gestures();marks.forEach(h=>h.forEach(l=>{const p=pt(l.x*v.videoWidth,l.y*v.videoHeight);x.fillRect(p[0]-3,p[1]-3,6,6)}))}
  objs.forEach(o=>{const[a,b,w,h]=o.bbox,p=pt(a,b),q=pt(a+w,b+h);x.strokeRect(p[0],p[1],q[0]-p[0],q[1]-p[1]);x.save();if(face=='user'){x.translate(c.width,0);x.scale(-1,1)}x.fillText(`${o.class}? ${Math.round(o.score*100)} %`,face=='user'?c.width-q[0]:p[0],p[1]-5);x.restore()})}
 requestAnimationFrame(frame)}

function place(e,px,py,s){Object.assign(e,{x:px,y:py,s});e.style.transform=`translate(${px}px,${py}px) scale(${s})`;store()}
function store(){try{save?localStorage.j=JSON.stringify([...$('ws').children].filter(e=>!e.timer).map(e=>[e.t.textContent,e.x,e.y,e.s])):localStorage.removeItem('j')}catch{}}
function addCard(text,px=20,py=120+$('ws').children.length*30,s=1){const e=document.createElement('div');e.className='card';const b=document.createElement('b'),t=document.createElement('span');b.textContent='✕';t.textContent=text;e.t=t;e.append(b,t);$('ws').append(e);
 b.onpointerdown=ev=>ev.stopPropagation();b.onclick=()=>{if(confirm('Poistetaanko kortti?')){clearInterval(e.timer);e.remove();store()}};
 e.onpointerdown=ev=>{const dx=e.x-ev.clientX,dy=e.y-ev.clientY;e.setPointerCapture(ev.pointerId);e.onpointermove=m=>place(e,m.clientX+dx,m.clientY+dy,e.s);e.onpointerup=e.onpointercancel=()=>e.onpointermove=null};
 place(e,px,py,s);return e}
function timer(min){const end=Date.now()+min*6e4,e=addCard('');const tick=()=>{const s=Math.max(0,Math.round((end-Date.now())/1000));e.t.textContent=`Ajastin ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;if(!s){clearInterval(e.timer);say('Aika loppui.')}};e.timer=setInterval(tick,500);tick();store();say(`Ajastin ${min} min.`)}

function command(q){const s=q.toLowerCase();let m;
 if(m=s.match(/(?:muistio|muista|note)\s+(.+)/)){addCard(m[1]);say('Lisätty.')}
 else if(m=s.match(/(?:ajastin|timer)\D*(\d+)/))timer(+m[1]);
 else if(/sulje kamera|kamera pois|camera off/.test(s)){camOff();say('Kamera suljettu.')}
 else if(/lopeta skan|stop scan/.test(s)){scan=false;ind();say('Skannaus pois.')}
 else if(/eleet pois|gestures off/.test(s)){hands=false;marks=[];drop();ind();say('Eleet pois.')}
 else if(/skann|tunnista|scan/.test(s))scanOn();
 else if(/elee|käde|gesture/.test(s))handsOn();
 else if(/kamera|camera/.test(s))camOn().then(ok=>ok&&say('Kamera päällä.'));
 else if(/mitä näet|what do you see/.test(s))say(objs.length?'Näen ehkä: '+objs.map(o=>o.class).join(', '):'En tunnista mitään. Onko skannaus päällä?');
 else if(/kello|time/.test(s))say('Kello on '+new Date().toLocaleTimeString('fi-FI',{hour:'2-digit',minute:'2-digit'}));
 else if(/apua|help/.test(s))say('Komennot: kamera, sulje kamera, skannaa, lopeta skannaus, mitä näet, eleet, eleet pois, muistio ja teksti, ajastin ja minuutit, kello.');
 else say('En ymmärtänyt: '+q)}

$('orb').onclick=()=>{const R=window.SpeechRecognition||window.webkitSpeechRecognition;if(!R)return say('Selain ei tue puheentunnistusta. Käytä Chromea.');if(listening)return rec.abort();speechSynthesis.cancel();rec=new R();rec.lang=lang;rec.onresult=e=>command(e.results[0][0].transcript);rec.onerror=e=>say('Mikrofoni: '+e.error);rec.onend=()=>{listening=false;ind()};rec.start();listening=true;ind()};
$('cam').onclick=()=>stream?camOff():camOn();
$('flip').onclick=async()=>{const s=scan,h=hands;camOff();face=face=='user'?'environment':'user';if(await camOn()){if(s)scanOn();if(h)handsOn()}};
$('scan').onclick=()=>scan?(scan=false,ind()):scanOn();
$('hand').onclick=()=>hands?(hands=false,marks=[],drop(),ind()):handsOn();
$('note').onclick=()=>{const t=prompt('Muistio:');if(t)addCard(t)};
$('save').onclick=()=>{save=!save;$('save').textContent='Tallenna: '+(save?'kyllä':'ei');store()};
try{const d=JSON.parse(localStorage.j||'null');if(d){save=true;$('save').textContent='Tallenna: kyllä';d.forEach(a=>addCard(...a))}}catch{}
document.addEventListener('visibilitychange',()=>{if(document.hidden){camOff();rec?.abort()}});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
frame();
