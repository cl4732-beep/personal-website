import * as THREE from 'three';
import {RoundedBoxGeometry} from './shared/RoundedBoxGeometry.js';
import {RoomEnvironment} from './shared/RoomEnvironment.js';
import {rng,hash,sleeve,labelColor,spineAtlas,cover,wood,plaster,rug,vinyl,cv} from './art.js';
const D=window.SITE,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const fmt=d=>new Date(d+'T12:00').toLocaleDateString('en',{month:'long',day:'numeric',year:'numeric'});
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const out=t=>1-(1-t)**4,travel=t=>t*t*t*(t*(6*t-15)+10);
await Promise.all(['60px Caprasimo','500 40px Oswald','40px "Libre Caslon Text"','italic 40px "Libre Caslon Text"','600 40px "Archivo Narrow"','500 40px Figtree','700 40px Figtree'].map(f=>document.fonts.load(f).catch(()=>{})));

// --- page text, usable with or without the room ----------------------------
$('#bio').textContent=D.bio.join(' ');const now=D.books.find(b=>b.now);$('#nowline').textContent=`Reading ${now.t} by ${now.a}.`;
$('#ct').innerHTML=D.links.map(([n,u])=>`<li><a href="${u}">${n}<span>${esc(u.replace(/^mailto:|https:\/\/(www\.)?/g,''))}</span></a></li>`).join('');
$('#pv').innerHTML=D.prev.map(([n,d,u])=>`<li><a href="${u}">${n}<span>${d}</span></a></li>`).join('');
const lists=()=>{const q=$('#q').value.trim().toLowerCase(),hit=(...s)=>!q||s.join(' ').toLowerCase().includes(q);
 $('#el').innerHTML=D.essays.map((e,i)=>hit(e.title,e.desc,e.theme)?`<li><button data-e="${i}">${esc(e.title)}<span>${e.min} min</span></button></li>`:'').join('')||'<li>No record matches.</li>';
 const m=D.books.map((b,i)=>[b,i]).filter(([b])=>hit(b.t,b.u,b.a,D.subjects[b.s],b.y));$('#bh').textContent=m.length+(m.length==1?' book':' books');
 $('#bl').innerHTML=m.map(([b,i])=>`<li><button data-b="${i}">${esc(b.t)}<span>${esc(b.a)}</span></button></li>`).join('')};
lists();$('#q').oninput=lists;

// --- the room ---------------------------------------------------------------
const canvas=$('#room');let R;
try{R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{document.body.classList.add('flat');$('#index').hidden=false}
if(R)start();
function start(){
const q=new URLSearchParams(location.search);let dpr=Math.min(devicePixelRatio,2)*(+q.get('scale')||1);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,30);scene.background=new THREE.Color('#2a1a10');
const pm=new THREE.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.2;
const tex=(c,srgb=1,rx=0,ry=0)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t};
const std=o=>new THREE.MeshStandardMaterial({roughness:.7,...o});
const add=(geo,mat,x,y,z,p=scene,sh=3)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!(sh&1);m.receiveShadow=!!(sh&2);p.add(m);return m};
const box=(w,h,d,r=.004)=>new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1));
const walnut=std({map:tex(wood(1024,512,'#b98554','#5c3416',2)),roughness:.52}),oak=std({map:tex(wood(1024,128,'#b58450','#5f3a1b',5,90)),roughness:.6}),dark=std({map:walnut.map,color:'#a98063',roughness:.7});
const pl=tex(plaster(),0,3,2);const wall=add(new THREE.PlaneGeometry(9,6),std({color:'#f0dcb8',bumpMap:pl,bumpScale:1.6,roughness:.95}),0,2.2,0,scene,2);
const fl=wood(1024,1024,'#7d4e2c','#33190a',11,300),fg=fl.getContext('2d');fg.fillStyle='#1c0d05';for(let y=0;y<1024;y+=128)fg.fillRect(0,y,1024,3);
const floor=add(new THREE.PlaneGeometry(9,6),std({map:tex(fl,1,3,2),roughness:.45}),0,0,3,scene,2);floor.rotation.x=-Math.PI/2;
const carpet=add(new THREE.PlaneGeometry(3.4,1.5),std({map:tex(rug()),roughness:1}),.1,.006,1.75,scene,2);carpet.rotation.x=-Math.PI/2;
add(box(9,.11,.02),std({color:'#efe2c9'}),0,.055,.01);

// cabinet
const CW=4.24,CD=.36,TOP=.86,BAY=1.375,ROW=[.095,.475],RH=.35;
const cab=new THREE.Group();scene.add(cab);
add(box(CW,.028,CD+.02),walnut,0,TOP-.014,CD/2+.01,cab);add(box(CW,.022,CD),walnut,0,.465,CD/2,cab);add(box(CW,.022,CD),walnut,0,.085,CD/2,cab);add(box(CW-.08,.075,CD-.05),dark,0,.0375,CD/2-.02,cab);
for(let i=0;i<4;i++)add(box(.026,TOP-.09,CD),walnut,-CW/2+.013+i*(CW-.026)/3,.08+(TOP-.1)/2,CD/2,cab);add(new THREE.PlaneGeometry(CW,TOP),dark,0,TOP/2,.012,cab,2);
// ledges
const LX=.68,LW=2.98,L1=1.4,L2=2.02;for(const y of[L1,L2]){add(box(LW,.03,.13),oak,LX,y,.065);add(box(LW,.03,.012),oak,LX,y+.012,.128)}

// books
const at=spineAtlas(D.books),bookTex=tex(at.canvas);bookTex.generateMipmaps=true;const bookMat=std({map:bookTex,roughness:.62});
const books=[],perBay=[[],[],[],[],[],[]];
D.books.forEach((b,i)=>{let k;if(b.now)return;if(b.y==2026)k=0;else if(b.y==2025)k=perBay[1].length<21?1:2;else if(b.y==2024)k=3;else if(b.y==2023)k=perBay[4].length<17?4:5;else k=5;perBay[k].push(i)});
function bookGeo(i,w,h,d){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,put=(f,[x,y,W,H])=>{for(let k=0;k<4;k++){const n=f*4+k;uv.setXY(n,x+uv.getX(n)*W,y+uv.getY(n)*H)}};const[s,t,W,H]=at.uv[i],solid=[s+W*.4,t+H*.965,W*.06,H*.004];put(0,solid);put(1,solid);put(2,at.page);put(3,at.page);put(4,at.uv[i]);put(5,at.page);return g}
function place(i,x,y,z,rz=0,flat=0){const b=D.books[i],r=rng(hash(b.t)*3),w=clamp(.026+b.t.length*.00035+r()*.022,.028,.056),h=.215+r()*.07,d=.165+r()*.05;const m=add(bookGeo(i,w,h,d),bookMat,0,0,0);m.userData={kind:'book',i,w,h,d};books[i]=m;return m}
perBay.forEach((ids,k)=>{const x0=-CW/2+.035+(k%3)*(CW-.026)/3,y=ROW[k<3?1:0];let x=x0+(k==2||k==3?.2:0);const stack=k==1||k==5?ids.splice(-3):[];ids.forEach((i,n)=>{const m=place(i);const{w,h,d}=m.userData;const r=rng(i+5);const lean=n==ids.length-1?-.13:n>ids.length-4&&r()>.6?-.03:0;if(lean<-.1)x+=.028;m.position.set(x+w/2,y+h/2,CD-.03-r()*.02-d/2);m.rotation.z=-lean;x+=w+.0012});let sy=y;stack.forEach(i=>{const m=place(i),{w,h,d}=m.userData,r=rng(i);m.rotation.z=Math.PI/2;m.position.set(x+.05+h/2+r()*.02,sy+w/2,CD-.04-d/2);sy+=w+.001})});
{const i=D.books.indexOf(now),m=place(i),{w,h,d}=m.userData;m.rotation.set(0,.22,Math.PI/2,'YXZ');m.position.set(-1.28,TOP+w/2,.24)}
books.forEach(m=>{m.userData.p=m.position.clone();m.userData.q=m.quaternion.clone();m.userData.out=0;m.userData.dim=0});
const tag=(t,x,y)=>{const[c,g]=cv(256,96);g.fillStyle='#e9d6ac';g.fillRect(0,0,256,96);g.strokeStyle='#5b3b1d';g.lineWidth=5;g.strokeRect(8,8,240,80);g.fillStyle='#2b1a10';g.font='62px Caprasimo';g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,52);add(new THREE.PlaneGeometry(.085,.032),std({map:tex(c),roughness:.5}),x,y,CD+.004,scene,2)};
const bx=k=>-CW/2+.09+k*(CW-.026)/3;tag('2026',bx(0),.465);tag('2025',bx(1),.465);tag('2025',bx(2),.465);tag('2024',bx(0),.085);tag('2023',bx(1),.085);tag('2023',bx(2),.085);

// sleeves
const SL=.455,sleeves=[],slGeo=box(SL,SL,.006,.001),edge=std({color:'#e8dcc2'});
D.essays.forEach((e,i)=>{const row=i<5,n=row?i:i-5,x=row?-.6+n*.49:-.36+n*.49,y=(row?L2:L1)+.017;const art=std({map:tex(sleeve(e)),roughness:.55});const g=new THREE.Group();const m=new THREE.Mesh(slGeo,edge);m.castShadow=m.receiveShadow=true;g.add(m);const f=new THREE.Mesh(new THREE.PlaneGeometry(SL,SL),art);f.position.z=.0034;f.receiveShadow=true;g.add(f);g.position.set(x+(row?.0:.04),y+SL/2*.985,.062);g.rotation.x=-.17;f.userData=m.userData={kind:'sleeve',i};scene.add(g);g.userData={p:g.position.clone(),q:g.quaternion.clone(),lift:0};sleeves.push(g)});

// turntable
const TT=new THREE.Group();TT.position.set(-.36,TOP,.2);TT.scale.setScalar(1.18);scene.add(TT);add(box(.47,.065,.33,.008),walnut,0,.045,0,TT);add(box(.455,.012,.315),std({color:'#1b1816',roughness:.35,metalness:.3}),0,.082,0,TT);for(const x of[-.19,.19])for(const z of[-.12,.12])add(new THREE.CylinderGeometry(.022,.026,.018,20),std({color:'#111'}),x,.008,z,TT);
const alu=std({color:'#c9c6bf',metalness:.95,roughness:.28}),platter=new THREE.Group();platter.position.set(-.055,.09,0);TT.add(platter);add(new THREE.CylinderGeometry(.148,.15,.018,72),alu,0,.008,0,platter);add(new THREE.CylinderGeometry(.144,.144,.003,64),std({color:'#121110'}),0,.0185,0,platter);add(new THREE.CylinderGeometry(.003,.003,.02,10),alu,0,.026,0,platter);
const disc=new THREE.Group();const dm=std({roughness:.24,metalness:.12});add(new THREE.CylinderGeometry(.146,.146,.0022,96),std({color:'#0b0a0b',roughness:.3}),0,0,0,disc);const face=new THREE.Mesh(new THREE.CircleGeometry(.146,96),dm);face.rotation.x=-Math.PI/2;face.position.y=.0013;face.receiveShadow=true;disc.add(face);const back=face.clone();back.rotation.x=Math.PI/2;back.position.y=-.0013;disc.add(back);disc.visible=false;disc.scale.setScalar(1.18);scene.add(disc);
const arm=new THREE.Group();arm.position.set(.155,.115,-.095);TT.add(arm);add(new THREE.CylinderGeometry(.021,.024,.04,28),alu,.155,.105,-.095,TT);const tube=add(new THREE.CylinderGeometry(.0042,.0042,.23,12),alu,0,.012,.095,arm);tube.rotation.x=Math.PI/2;add(box(.014,.009,.032),std({color:'#1a1a1a'}),-.003,.007,.215,arm);const cw=add(new THREE.CylinderGeometry(.015,.015,.034,20),std({color:'#222',roughness:.4}),0,.012,-.045,arm);cw.rotation.x=Math.PI/2;arm.rotation.y=.06;
const lid=new THREE.Group();lid.position.set(0,.09,-.155);TT.add(lid);const acr=new THREE.MeshPhysicalMaterial({color:'#dccfb8',transparent:true,opacity:.17,roughness:.06,side:2,depthWrite:false});for(const[w,h,d,x,y,z]of[[.45,.004,.31,0,.055,.155],[.004,.055,.31,-.224,.028,.155],[.004,.055,.31,.224,.028,.155],[.45,.055,.004,0,.028,.31]])add(new THREE.BoxGeometry(w,h,d),acr,x,y,z,lid,0);lid.rotation.x=-1.18;
// amplifier and speakers
const amp=new THREE.Group();amp.position.set(.42,TOP,.19);scene.add(amp);add(box(.4,.13,.29,.006),walnut,0,.072,0,amp);add(box(.385,.112,.01),std({color:'#cfc6b4',metalness:.7,roughness:.35}),0,.072,.147,amp);const dial=std({color:'#111',emissive:'#ffb257',emissiveIntensity:.2,roughness:.3});add(box(.2,.034,.004),dial,-.07,.1,.153,amp);for(let i=0;i<5;i++){const k=add(new THREE.CylinderGeometry(i==4?.024:.013,i==4?.025:.014,.022,30),alu,-.155+i*.066+(i==4?.055:0),i==4?.078:.045,.162,amp);k.rotation.x=Math.PI/2}
const cone=std({color:'#17130f',roughness:.55}),ring=std({color:'#070605',roughness:.35});function speaker(x,ry){const s=new THREE.Group();s.position.set(x,TOP,.19);s.rotation.y=ry;scene.add(s);add(box(.215,.37,.25,.006),walnut,0,.187,0,s);add(box(.197,.35,.006),std({color:'#6b4327',map:walnut.map}),0,.187,.126,s);for(const[r,y]of[[.077,.125],[.038,.275]]){const t=add(new THREE.TorusGeometry(r,.0085,14,54),ring,0,y,.131,s);const c=add(new THREE.ConeGeometry(r*.94,r*.42,54,1,true),cone,0,y,.128-r*.12,s);c.material.side=2;c.rotation.x=-Math.PI/2;add(new THREE.SphereGeometry(r*.32,24,16),ring,0,y,.112,s)}return s}const sp=[speaker(-1.92,.12),speaker(1.28,-.1)];
// lamp, globe, candle
const lamp=new THREE.Group();lamp.position.set(1.76,TOP,.2);scene.add(lamp);add(new THREE.LatheGeometry([[.001,0],[.06,0],[.062,.012],[.03,.03],[.045,.09],[.05,.12],[.03,.17],[.012,.19],[.012,.27]].map(p=>new THREE.Vector2(...p)),40),std({color:'#dfcfb4',roughness:.35}),0,0,0,lamp);
const pts=[],N=88;const sg=new THREE.CylinderGeometry(.085,.17,.18,N*2,1,true),sp0=sg.attributes.position;for(let i=0;i<sp0.count;i++){const x=sp0.getX(i),z=sp0.getZ(i),k=1+(i%2?.035:-.035);sp0.setX(i,x*k);sp0.setZ(i,z*k)}sg.computeVertexNormals();const shade=std({color:'#f3e3c4',emissive:'#ffb866',emissiveIntensity:0,side:2,roughness:.9});add(sg,shade,0,.33,0,lamp,2);
const lampL=new THREE.PointLight('#ffb060',0,6,1.7);lampL.position.set(1.76,TOP+.34,.24);scene.add(lampL);
const lampUp=new THREE.SpotLight('#ffb468',0,5,1.05,.9,1.6);lampUp.position.set(1.76,TOP+.3,.3);lampUp.target.position.set(1.7,3,-.05);lampUp.castShadow=true;lampUp.shadow.mapSize.set(1024,1024);lampUp.shadow.bias=-.002;lampUp.shadow.radius=6;scene.add(lampUp,lampUp.target);
const globeM=std({color:'#fff0d6',emissive:'#ffae5c',emissiveIntensity:0}),globe=add(new THREE.SphereGeometry(.068,40,30),globeM,-.72,L1+.1,.07);globe.castShadow=false;add(new THREE.CylinderGeometry(.04,.043,.025,30),walnut,-.72,L1+.028,.07);const globeL=new THREE.PointLight('#ffa24f',0,2.6,1.7);globeL.position.set(-.72,L1+.12,.17);scene.add(globeL);
const jar=add(new THREE.CylinderGeometry(.038,.036,.085,36,1,true),new THREE.MeshPhysicalMaterial({color:'#8a3d16',transparent:true,opacity:.5,roughness:.1,side:2}),-1.02,TOP+.043,.27,scene,0);add(new THREE.CylinderGeometry(.031,.031,.045,30),std({color:'#f4dcb8',emissive:'#ff8a3a',emissiveIntensity:.15}),-1.02,TOP+.025,.27,scene,0);const flame=add(new THREE.SphereGeometry(.0075,14,12),new THREE.MeshBasicMaterial({color:'#ffe3a0'}),-1.02,TOP+.062,.27,scene,0);flame.scale.y=2;const candle=new THREE.PointLight('#ff8b3a',0,1.8,1.8);candle.position.set(-1.02,TOP+.1,.31);scene.add(candle);
// Rio, framed
{const f=new THREE.Group();f.position.set(1.68,L1+.175,.05);f.rotation.x=-.1;scene.add(f);add(box(.42,.3,.016),std({color:'#b98d46',metalness:.6,roughness:.4}),0,0,0,f);const m=std({color:'#f8ead2',roughness:.8});add(new THREE.PlaneGeometry(.39,.27),m,0,0,.0085,f,2);new THREE.TextureLoader().load('rio.webp',t=>{t.colorSpace=THREE.SRGBColorSpace;const a=t.image.width/t.image.height;const p=add(new THREE.PlaneGeometry(.36,.36/a),std({map:t,transparent:true,roughness:.8}),0,0,.0095,f,2);if(.36/a>.25)p.scale.setScalar(.25/(.36/a));wake(400)},undefined,()=>{})}
// plants
const leafG=(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(-.55,.12,-.62,.62,0,1.15);s.bezierCurveTo(.62,.62,.55,.12,0,0);const g=new THREE.ShapeGeometry(s,9);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,Math.abs(x)*.32-(y*y)*.22)}g.computeVertexNormals();return g})();
const leafM=std({color:'#fff',side:2,roughness:.5});
function plant(list,ghost){const im=new THREE.InstancedMesh(leafG,ghost?new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:2}):leafM,list.length),o=new THREE.Object3D(),c=new THREE.Color();list.forEach((l,i)=>{o.position.set(...l.p);o.rotation.set(...l.r);o.scale.setScalar(l.s);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(!ghost)im.setColorAt(i,c.setHSL(.24+l.k*.06,.5+l.k*.12,.1+l.k*.1))});im.castShadow=true;im.receiveShadow=!ghost;scene.add(im);return im}
function vine(ax,ay,az,len,r,drift=0){const o=[];let x=ax,y=ay,z=az,dx=(r()-.5)*.012+drift;for(let s=0;s<len;s+=.034){y-=.034*(s<.06?.2:1);x+=dx+Math.sin(s*9+ax*7)*.006;z+=s<.08?.02:0;const side=o.length%2?1:-1;o.push({p:[x+side*.006,y,z],r:[-.25-r()*.5,(r()-.5)*1.1,Math.PI+side*(.7+r()*.6)],s:.048+r()*.034,k:r()})}return o}
{const r=rng(21),l=[];for(let i=0;i<8;i++)l.push(...vine(-2.62+i*.045+r()*.05,2.78,.12+r()*.1,.5+r()*1,r));for(let i=0;i<7;i++)l.push(...vine(1.86+i*.045,L2+.17+r()*.06,.06+r()*.05,.35+r()*.75,r,.002));for(let i=0;i<26;i++){const a=r()*6.28,h=r();l.push({p:[1.98+Math.cos(a)*.05,L2+.13+h*.1,.08+Math.sin(a)*.03],r:[-.4+r()*.5,a,(r()-.5)*1.6],s:.06+r()*.035,k:r()})}
 for(let i=0;i<44;i++){const a=r()*6.28,q=.02+r()*.05;l.push({p:[-1.58+Math.cos(a)*q,TOP+.12+r()*.11,.2+Math.sin(a)*q],r:[(r()-.5)*.8,a,-Math.cos(a)*(.5+r()*.7)],s:.07+r()*.05,k:r()*.8})}plant(l);add(new THREE.CylinderGeometry(.065,.05,.12,40),std({color:'#b9654a',roughness:.85}),1.99,L2+.076,.075);add(new THREE.CylinderGeometry(.068,.055,.12,40),std({color:'#e6ddcf',roughness:.5}),-1.58,TOP+.06,.2)}
// the window the sun comes through, kept out of sight: only its shadow falls in the room
const sun=new THREE.DirectionalLight('#ffd49a',0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3.4,right:3.4,top:2.6,bottom:-2.6,near:.5,far:14});sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=3.4;scene.add(sun,sun.target);
const win=new THREE.Group();scene.add(win);const gm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:2});const bar=(w,h,x,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),gm);m.position.set(x,y,0);m.castShadow=true;win.add(m)};bar(8,3,0,2.72);bar(8,3,0,-2.72);bar(3,3,-3.05,0);bar(3,3,3.35,0);for(const x of[-.55,.62])bar(.055,2.6,x,0);bar(3.5,.05,0,.12);
let ghost;{const r=rng(5),l=[];for(let i=0;i<22;i++)l.push(...vine(-1.7+r()*2.7,1.6-r()*.5,.2+r()*.5,.4+r()*1.4,r,(r()-.5)*.01).map(o=>({...o,s:o.s*2.1})));ghost=plant(l,1);win.add(ghost)}
const hemi=new THREE.HemisphereLight('#fff','#6b4526',1);scene.add(hemi);const fill=new THREE.DirectionalLight('#ffe7c8',.3);fill.position.set(1,3,6);scene.add(fill);

// --- light through the evening -----------------------------------------------
let T=.18;const c1=new THREE.Color();const mix=(o,stops,t)=>{let i=0;while(i<stops.length-2&&t>stops[i+1][0])i++;const[a,ca]=stops[i],[b,cb]=stops[i+1];o.set(ca).lerp(c1.set(cb),clamp((t-a)/(b-a)))};
function light(){const t=T,day=1-smooth(.38,.62,t),lampOn=smooth(.42,.66,t),dusk=smooth(.3,.55,t)*(1-smooth(.62,.9,t));
 mix(sun.color,[[0,'#ffdca4'],[.2,'#ffb765'],[.5,'#ff6f30'],[1,'#ff5a2a']],t);sun.intensity=4.6*day;const el=lerp(.62,.05,smooth(0,.62,t)),az=lerp(-.72,-.5,t);const dir=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));const aim=new THREE.Vector3(.15,1.35,0);sun.position.copy(aim).addScaledVector(dir,7);sun.target.position.copy(aim);win.position.copy(aim).addScaledVector(dir,3.6);win.lookAt(sun.position);
 mix(hemi.color,[[0,'#ffdcae'],[.4,'#ffb880'],[.58,'#8f8cc0'],[.8,'#5a5688'],[1,'#4a3c50']],t);mix(hemi.groundColor,[[0,'#8a5a34'],[.6,'#4b3350'],[1,'#3a2015']],t);hemi.intensity=lerp(.92,.36,smooth(.2,.8,t));fill.intensity=.36*day+.05;scene.environmentIntensity=lerp(.3,.07,smooth(.3,.8,t));
 lampL.intensity=1.5*lampOn;lampUp.intensity=7*lampOn;shade.emissiveIntensity=1.25*lampOn;globeL.intensity=.62*lampOn;globeM.emissiveIntensity=1.3*lampOn;candle.userData.b=.5*lampOn;flame.visible=lampOn>.05;dial.emissiveIntensity=.15+1.4*lampOn;
 document.body.classList.toggle('night',t>.5);$('#clock').textContent=t<.12?'Afternoon':t<.38?'Golden hour':t<.52?'Sunset':t<.7?'Dusk':'Lamplight';R.shadowMap.needsUpdate=true}

// --- camera -------------------------------------------------------------------
let view='home',pan=0,panTo=0,W=1,H=1;const mouse=new THREE.Vector2(9,9),par={x:0,y:0},pose={x:0,y:1.28,d:5},goal={...pose},tan=Math.tan(15*Math.PI/180);
const phone=()=>W<761;
function aim(){const a=W/H,fit=(h,w)=>Math.max(h/2/tan,w/2/tan/a),p=phone();let g;
 if(view=='writing')g=p?{x:.2+pan,y:1.72,d:fit(1.7,.95)}:{x:.42+pan,y:1.72,d:fit(1.62,2.5)};
 else if(view=='books')g=p?{x:-1.55+pan,y:.55,d:fit(1.75,.8)}:{x:-.98+pan,y:.5,d:fit(1.16,1.8)};
 else if(view=='play')g=p?{x:-.42,y:.16,d:fit(2.4,1)}:(()=>{const w=1.36*a,sh=Math.min(.54*W,780)/W;return{x:-.44+w*sh/2,y:1.13,d:fit(1.36,1)}})();
 else g=p?(()=>{const d=fit(3.9,1.9);return{x:.12+pan,y:2.56-.13*d*2*tan,d}})():{x:.02,y:1.285,d:fit(3.0,4.5)};
 if(view=='books'&&open!=null&&!p)g.x+=.12;Object.assign(goal,g)}
const lim=()=>view=='books'?(phone()?[0,3.2]:[0,1.96]):view=='writing'?(phone()?[-.75,1]:[-.1,.25]):phone()?[-1.2,1.3]:[0,0];
function size(){W=innerWidth;H=innerHeight;R.setPixelRatio(dpr);R.setSize(W,H,false);cam.aspect=W/H;cam.updateProjectionMatrix();aim();wake(600)}
let awake=0,last=0,busy=false,slow=0;function wake(ms=1200){awake=Math.max(awake,performance.now()+ms);if(!busy&&!document.hidden){busy=true;last=performance.now();requestAnimationFrame(tick)}}
document.addEventListener('visibilitychange',()=>wake(500));

// --- small timeline -------------------------------------------------------------
const jobs=new Set();const run=(ms,fn,ease=travel,delay=0)=>new Promise(res=>{if(calm.matches){fn(1);R.shadowMap.needsUpdate=true;wake(300);return res()}const j={t0:performance.now()+delay,ms,fn,ease,res};jobs.add(j);wake(ms+delay+400)});
let playing=null,spin=0,spinTo=0,armTo=.06,open=null,hover=null,subject='';let token=0;
const discAt=(p,rx,ry=0)=>{disc.position.copy(p);disc.rotation.set(rx,ry,0)};const platterPos=new THREE.Vector3();
const vt={};function dress(i){vt[i]??=tex(vinyl(labelColor[D.essays[i].id],D.essays[i].title));dm.map=vt[i];dm.needsUpdate=true}
async function play(i,focus=true){if(playing===i)return;const my=++token;shut();if(playing!=null)await putAway(true);if(my!=token)return;playing=i;go('play');const e=D.essays[i],s=sleeves[i],u=s.userData;$('#tip').textContent='';dress(i);
 const sh=$('#sheet');sh.querySelector('h2').textContent=e.title;sh.querySelector('.lead').textContent=e.desc;sh.querySelector('.meta').textContent=`${e.theme}, ${e.when}, ${e.min} min`;sh.querySelector('.text').innerHTML=e.html;sh.scrollTop=0;$('#next').textContent=phone()?'Next record':`Next record: ${D.essays[(i+1)%D.essays.length].title}`;
 setTimeout(()=>{if(my!=token)return;sh.hidden=false;sh.classList.remove('in');void sh.offsetWidth;sh.classList.add('in');if(focus)sh.focus({preventScroll:true})},calm.matches?0:650);
 const up=u.p.clone().add(new THREE.Vector3(0,.06,.34)),rest=new THREE.Vector3(-.94,TOP+SL/2*.98,.1);const qUp=new THREE.Quaternion(),qR=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.24,.1,0));
 await run(480,t=>{s.position.lerpVectors(u.p,up,t);s.quaternion.slerpQuaternions(u.q,qUp,t)});if(my!=token)return;
 disc.visible=true;TT.localToWorld(platterPos.set(-.055,.113,0));const a=up.clone().add(new THREE.Vector3(0,0,-.006)),b=a.clone().add(new THREE.Vector3(0,.34,0));
 await Promise.all([run(420,t=>discAt(new THREE.Vector3().lerpVectors(a,b,t),Math.PI/2)),run(1000,t=>{s.position.lerpVectors(up,rest,t);s.position.z+=Math.sin(t*Math.PI)*.16;s.quaternion.slerpQuaternions(qUp,qR,t)},travel,260),run(900,t=>{const p=new THREE.Vector3().lerpVectors(b,platterPos,t);p.y+=Math.sin(t*Math.PI)*.16;p.z+=Math.sin(t*Math.PI)*.3;discAt(p,Math.PI/2*(1-smooth(.2,.95,t)))},travel,420)]);
 if(my!=token)return;scene.remove(disc);platter.add(disc);disc.scale.setScalar(1);disc.position.set(0,.0215,0);disc.rotation.set(0,0,0);spinTo=3.49;armTo=-.36;arm.userData.live=true;sound(true);history.replaceState(null,'','#'+e.id)}
async function putAway(quick){const i=playing;if(i==null)return;playing=null;spinTo=0;armTo=.06;arm.userData.live=false;sound(false);$('#sheet').hidden=true;const s=sleeves[i],u=s.userData,p0=s.position.clone(),q0=s.quaternion.clone();platter.remove(disc);scene.add(disc);disc.scale.setScalar(1.18);disc.visible=false;await run(quick?380:700,t=>{s.position.lerpVectors(p0,u.p,t);s.position.z+=Math.sin(t*Math.PI)*.3;s.quaternion.slerpQuaternions(q0,u.q,t)})}
$('#sheet').addEventListener('scroll',e=>{const s=e.target,p=s.scrollTop/Math.max(1,s.scrollHeight-s.clientHeight);if(arm.userData.live){armTo=lerp(-.36,-.62,p);wake(700)}},{passive:true});

// books
const coverM=std({roughness:.55}),coverP=new THREE.Mesh(new THREE.PlaneGeometry(1,1),coverM);coverP.castShadow=false;
function pull(i,focus){if(open===i)return;shut(true);if(playing!=null){token++;putAway(true)}go('books',true);open=i;document.body.classList.add('open');const m=books[i],u=m.userData,b=D.books[i];coverM.map?.dispose();coverM.map=tex(cover(b));coverM.needsUpdate=true;m.add(coverP);coverP.position.set(u.w/2+.0006,0,0);coverP.rotation.set(0,Math.PI/2,0);coverP.scale.set(u.d*.985,u.h*.99,1);
 const[lo,hi]=lim();panTo=clamp(u.p.x-(phone()?-1.55:-.98)+(phone()?0:.18),lo,hi);if(phone()){panTo=clamp(u.p.x+1.55,-.5,3.6)}
 const c=$('#card');c.hidden=false;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');c.querySelector('h2').textContent=b.t;c.querySelector('.by').textContent=b.a;c.querySelector('.blurb').textContent=b.b;c.querySelector('.when').textContent=b.now?'Reading now':b.d?`Finished ${fmt(b.d)}`:'Finished, date not noted';const a=c.querySelector('a');a.href=b.g;a.textContent=b.g.includes('search')?'Find on Goodreads':'Goodreads';if(focus)c.focus({preventScroll:true});$('#tip').textContent='';u.t0=performance.now();wake(1800)}
function shut(keep){if(open!=null){open=null;if(!keep){$('#card').hidden=true;document.body.classList.remove('open')}wake(1500)}}
function go(v,keep){if(v=='index'){$('#index').hidden=false;$('#q').focus({preventScroll:true});return}if(v!='play'&&playing!=null){token++;putAway()}if(v!=view){view=v;pan=panTo=0}if(!keep&&v!='play')shut();document.body.dataset.view=v;document.body.classList.toggle('open',open!=null);$$('nav [data-go]').forEach(b=>b.setAttribute('aria-current',b.dataset.go==v||(v=='play'&&b.dataset.go=='writing')));if(v!='play')history.replaceState(null,'',v=='home'?location.pathname+location.search:'#'+v);aim();wake(1800);tipFor(null);hint()}
function hint(){const t=$('#tip');if(view=='writing')t.textContent='Pick a record to read it';else if(view=='books'&&open==null)t.textContent=phone()?'Drag along the shelf, tap a book':'Drag along the shelf, or pick a book'}
$('#filters').innerHTML=[['','All 122'],...Object.entries(D.subjects)].map(([k,n])=>`<button data-s="${k}" aria-pressed="${!k}">${n}</button>`).join('');
$('#filters').onclick=e=>{const b=e.target.closest('button');if(!b)return;subject=b.dataset.s;$$('#filters button').forEach(x=>x.setAttribute('aria-pressed',x==b));shut();wake(1200)};

// --- pointer --------------------------------------------------------------------
const ray=new THREE.Raycaster();const targets=[...sleeves.flatMap(s=>s.children),...books];
function pick(){ray.setFromCamera(mouse,cam);const h=ray.intersectObjects(targets,false)[0];return h?h.object.userData:null}
function tipFor(u){hover=u;canvas.classList.toggle('hit',!!u);if(!u){if(view=='home'||view=='play')$('#tip').textContent='';return}if(u.kind=='sleeve'){const e=D.essays[u.i];$('#tip').innerHTML=`<b>${esc(e.title)}</b>${esc(e.desc)}`}else{const b=D.books[u.i];$('#tip').innerHTML=`<b>${esc(b.t)}</b>${esc(b.a)}`}}
let drag=null;canvas.addEventListener('pointermove',e=>{mouse.set(e.clientX/W*2-1,1-e.clientY/H*2);if(e.pointerType=='mouse'){par.x=mouse.x;par.y=mouse.y}if(drag){const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved){const[lo,hi]=lim();panTo=clamp(drag.p-dx/H*goal.d*tan*2,lo,hi)}}else if(e.pointerType=='mouse'){const u=pick();if(u?.i!==hover?.i||u?.kind!==hover?.kind){tipFor(u);if(!u)hint()}}wake(900)});
canvas.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,p:panTo,moved:false};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointerup',e=>{const d=drag;drag=null;if(!d||d.moved||Math.abs(e.clientY-d.y)>12)return;mouse.set(e.clientX/W*2-1,1-e.clientY/H*2);const u=pick();if(!u){if(open!=null){shut();hint()}return}if(u.kind=='sleeve'){if(phone()&&view=='home')go('writing');else play(u.i)}else if(phone()&&view=='home')go('books');else if(open===u.i)shut();else pull(u.i)});
canvas.addEventListener('pointercancel',()=>drag=null);canvas.addEventListener('pointerleave',()=>{if(!drag){tipFor(null);hint()}});
canvas.addEventListener('wheel',e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(view=='home'){if(d>20)go('writing');return}if(view=='play'){$('#sheet').scrollBy(0,d);return}const[lo,hi]=lim();panTo=clamp(panTo+d*.0016,lo,hi);wake(900)},{passive:false});
addEventListener('click',e=>{const g=e.target.closest('[data-go]'),n=e.target.closest('[data-e]'),b=e.target.closest('[data-b]');if(g){$('#index').hidden=g.dataset.go!='index';go(g.dataset.go)}if(n){$('#index').hidden=true;play(+n.dataset.e)}if(b){$('#index').hidden=true;pull(+b.dataset.b,true)}const h=e.target.closest('.text a[href^="#"]');if(h){const i=D.essays.findIndex(x=>'#'+x.id==h.getAttribute('href'));if(i>=0){e.preventDefault();play(i)}}});
$('#stop').onclick=()=>go('writing');$('#next').onclick=()=>play((playing+1)%D.essays.length);$('#shut').onclick=()=>{shut();hint()};const step=n=>{let i=open??0;do i=(i+n+D.books.length)%D.books.length;while(subject&&D.books[i].s!=subject);pull(i)};$('#prevb').onclick=()=>step(-1);$('#nextb').onclick=()=>step(1);$('#xindex').onclick=()=>$('#index').hidden=true;
addEventListener('keydown',e=>{if(e.target.matches('input'))return e.key=='Escape'&&($('#index').hidden=true);if(e.key=='Escape'){if(!$('#index').hidden)$('#index').hidden=true;else if(open!=null)shut();else go(view=='play'?'writing':'home')}if(e.key=='ArrowRight'||e.key=='ArrowLeft'){const d=e.key=='ArrowRight'?1:-1;if(open!=null)step(d);else if(view=='play')play((playing+d+9)%9);else{const[lo,hi]=lim();panTo=clamp(panTo+d*.4,lo,hi);wake(900)}}});
$('#time').oninput=e=>{T=e.target.value/1000;light();wake(900)};
// crackle, only when asked for
let ac,gain,wantS=false,on=false;function sound(p){on=p;if(gain)gain.gain.setTargetAtTime(p&&wantS?.5:0,ac.currentTime,.25)}
$('#crackle').onclick=e=>{wantS=!wantS;e.target.setAttribute('aria-pressed',wantS);if(wantS&&!ac){ac=new AudioContext();const n=ac.sampleRate*6,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){l=l*.985+(Math.random()-.5)*.02;d[i]=l*.35;if(Math.random()<.00022){const a=.15+Math.random()*.5;for(let k=0;k<60&&i+k<n;k++)d[i+k]+=(Math.random()-.5)*a*Math.exp(-k/9)}}const s=ac.createBufferSource();s.buffer=b;s.loop=true;gain=ac.createGain();gain.gain.value=0;s.connect(gain).connect(ac.destination);s.start()}sound(on||wantS&&playing!=null)};

// --- frame --------------------------------------------------------------------
const v=new THREE.Vector3(),qq=new THREE.Quaternion(),qOpen=new THREE.Quaternion();let shadowAt=0,moving=false;const white=new THREE.Color('#fff');
function tick(n){const dt=Math.min(.05,(n-last)/1000),raw=n-last;last=n;const k=x=>calm.matches?1:1-Math.exp(-dt*x);let live=n<awake;
 for(const j of jobs){const t=clamp((n-j.t0)/j.ms);if(n>=j.t0){j.fn(j.ease(t));moving=true}if(t>=1){jobs.delete(j);j.res()}}
 pan+=(panTo-pan)*k(7);aim();for(const a of['x','y','d'])pose[a]+=(goal[a]-pose[a])*k(3.6);
 const px=calm.matches?0:par.x*.07,py=calm.matches?0:par.y*.035;cam.userData.x=lerp(cam.userData.x??0,px,k(4));cam.userData.y=lerp(cam.userData.y??0,py,k(4));cam.position.set(pose.x+cam.userData.x,pose.y+cam.userData.y+.03,pose.d);cam.lookAt(pose.x+cam.userData.x*.25,pose.y,.1);cam.updateMatrixWorld();
 spin=lerp(spin,spinTo,k(2));platter.rotation.y-=calm.matches?0:spin*dt;arm.rotation.y+=(armTo-arm.rotation.y)*k(2.2);if(spinTo&&!calm.matches)live=true;
 sleeves.forEach((s,i)=>{if(i===playing||jobs.size&&s.position.distanceTo(s.userData.p)>.2)return;const h=hover?.kind=='sleeve'&&hover.i==i?1:0;const l=s.userData.lift+=(h-s.userData.lift)*k(11);if(l>.001){s.position.copy(s.userData.p);s.position.y+=l*.018;s.position.z+=l*.05;moving=true}});
 const dist=phone()?.62:.7;books.forEach((m,i)=>{const u=m.userData,h=hover?.kind=='book'&&hover.i==i&&open==null?1:0,o=open===i?1:0;const pull=(subject&&D.books[i].s!=subject)?1:0;u.dim+=(pull-u.dim)*k(8);u.h1=(u.h1??0)+(h-(u.h1??0))*k(13);const was=u.out;u.out=calm.matches?o:clamp(u.out+(o?dt/1.05:-dt/.7));if(u.out==was&&u.h1<.001&&u.dim<.001&&!u.dirty)return;u.dirty=u.out>0||u.h1>.001||u.dim>.001;const a=smooth(0,.42,u.out),b=travel(clamp((u.out-.25)/.75));
  m.position.copy(u.p);m.position.z+=u.h1*.045+a*.24-u.dim*.05;m.quaternion.copy(u.q);if(b>0){v.set(cam.position.x-(phone()?0:.16),cam.position.y+(phone()?.13:0),cam.position.z-(phone()?1.62:.98));m.position.lerp(v,b);qOpen.setFromEuler(new THREE.Euler(.04-par.y*.12,-Math.PI/2+.32+par.x*.2,0));m.quaternion.slerp(qOpen,b)}moving=true;if(!o&&u.out==0&&coverP.parent==m&&open==null)m.remove(coverP)});
 const fl=candle.userData.b??0;if(fl>.01&&!calm.matches){candle.intensity=fl*(1+.16*Math.sin(n*.011)+.1*Math.sin(n*.027+2));flame.scale.y=2+.3*Math.sin(n*.017);live=true}else candle.intensity=fl;
 const sway=sun.intensity>.05&&!calm.matches;if(sway){win.children.at(-1).rotation.z=Math.sin(n*.0007)*.035;win.children.at(-1).position.x=Math.sin(n*.00046)*.05;live=true}
 if(n-shadowAt>(moving?0:sway?55:1e9)){R.shadowMap.needsUpdate=true;shadowAt=n}moving=false;
 R.render(scene,cam);
 if(raw>34&&raw<400)slow++;else slow=Math.max(0,slow-.5);if(slow>50&&dpr>.7&&!q.has('scale')){dpr*=.8;slow=0;R.setPixelRatio(dpr);R.setSize(W,H,false)}
 if((live||jobs.size)&&!document.hidden)requestAnimationFrame(tick);else busy=false}
const hr=new Date().getHours();T=q.has('t')?+q.get('t'):hr>=19||hr<5?.94:hr>=17?.34:.18;$('#time').value=T*1000;light();addEventListener('resize',size);size();
const hs=location.hash.slice(1),ei=D.essays.findIndex(e=>e.id==hs);go(ei>=0?'writing':['writing','books'].includes(hs)?hs:'home');Object.assign(pose,goal);if(ei>=0)setTimeout(()=>play(ei),400);document.documentElement.dataset.ready=1;window.__room={go,play,pull,set:t=>{T=t;light();wake(500)},R}}
