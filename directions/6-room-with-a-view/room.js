// The room: one scene that every element lives in. app.js tells it where to look and what is picked up.
import * as THREE from 'three';
import {RoundedBoxGeometry} from './shared/RoundedBoxGeometry.js';
import {RoomEnvironment} from './shared/RoomEnvironment.js';
import {rng,hash,sleeve,labelColor,spineAtlas,cover,wood,plaster,vinyl,cv,setFace,slats,lettering} from './art.js';
import {createView,hour} from './view.js';
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),smooth=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),E3=(x,y,z,o)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,o)),travel=t=>t*t*t*(t*(6*t-15)+10);
export const LOOKS={
 white:{face:'Host Grotesk',w:800,wall:'#e6e3dc',trim:'#f4f2ed',letter:'#17130f',cloth:'#f2efe8',tint:'#ffffff'},
 teal:{face:'Gloock',w:400,wall:'#2b6f70',trim:'#efe3d6',letter:'#f9dccb',cloth:'#e9b79c',tint:'#ffffff'},
 walnut:{face:'Saira',w:600,wall:'#d8b08c',slats:1,trim:'#1d1713',letter:'#f3e6cf',cloth:'#8f3f22',tint:'#ffffff'}};
export const WIN={x:-1.42,y:1.81,w:1.62,h:1.42},TOP=.86,L1=1.38,L2=2,SL=.455;
export function createRoom(canvas,D,calm){
const R=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});R.autoClear=false;
const Q=new URLSearchParams(location.search);let dpr=Math.min(devicePixelRatio||1,2)*(+Q.get('scale')||1);
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.08;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.05,30),tan=Math.tan(15*Math.PI/180);
scene.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;
const tex=(c,srgb=1,rx=0,ry=0)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t};
const std=o=>new THREE.MeshStandardMaterial({roughness:.7,...o});
const add=(geo,mat,x,y,z,p=scene,sh=3)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=!!(sh&1);m.receiveShadow=!!(sh&2);p.add(m);return m};
const box=(w,h,d,r=.004)=>new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.1,h/2.1,d/2.1));
const cyl=(a,b,h,n=30)=>new THREE.CylinderGeometry(a,b,h,n);

// ---- wall, floor, cabinet, ledges
const walnut=std({map:tex(wood(1024,512,'#b07c4e','#53301a',2)),roughness:.5}),dark=std({map:walnut.map,color:'#a08068'}),ledgeM=std({roughness:.6}),trimM=std({roughness:.55}),wallM=std({roughness:.95}),clothM=std({side:2,roughness:1});
const plasterT=tex(plaster(),0,4,3.9);let slatT;
add(new THREE.PlaneGeometry(13,9),wallM,0,3.9,0,scene,2);
const fl=wood(1024,1024,'#7a4e30','#301809',11,300),fg=fl.getContext('2d');fg.fillStyle='#1c0d05';for(let y=0;y<1024;y+=128)fg.fillRect(0,y,1024,3);
add(new THREE.PlaneGeometry(13,10),std({map:tex(fl,1,4,3.33),roughness:.42}),0,0,5,scene,2).rotation.x=-Math.PI/2;
add(box(13,.12,.022),trimM,0,.06,.011);
const CW=4.7,CD=.36,ROW=[.095,.475],BAY=(CW-.026)/3;
add(box(CW,.028,CD+.02),walnut,0,TOP-.014,CD/2+.01);add(box(CW,.022,CD),walnut,0,.465,CD/2);add(box(CW,.022,CD),walnut,0,.085,CD/2);add(box(CW-.08,.075,CD-.05),dark,0,.0375,CD/2-.02);
for(let i=0;i<4;i++)add(box(.026,TOP-.09,CD),walnut,-CW/2+.013+i*BAY,.08+(TOP-.1)/2,CD/2);add(new THREE.PlaneGeometry(CW,TOP),dark,0,TOP/2,.012,scene,2);
for(const y of[L1,L2]){add(box(2.74,.03,.13),ledgeM,1.1,y,.065);add(box(2.74,.03,.012),ledgeM,1.1,y+.012,.128)}

// ---- the window, with the painted view behind the glass
const view=createView(R,WIN.w/WIN.h,()=>calm.matches);
const rr=(w,h,r)=>{const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s};
const pane=new THREE.Mesh(new THREE.PlaneGeometry(WIN.w,WIN.h),new THREE.ShaderMaterial({toneMapped:false,blending:THREE.NoBlending,uniforms:{m:{value:view.rt.texture}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform sampler2D m;void main(){vec2 e=min(u,1.-u);float s=smoothstep(0.,.05,e.x)*smoothstep(0.,.05,e.y);gl_FragColor=vec4(texture2D(m,u).rgb*(.72+.28*s),0.);}'}));
pane.position.set(WIN.x,WIN.y,.006);pane.userData={kind:'window'};scene.add(pane);
{const f=rr(WIN.w+.15,WIN.h+.15,.2);f.holes.push(rr(WIN.w-.02,WIN.h-.02,.14));const m=new THREE.Mesh(new THREE.ExtrudeGeometry(f,{depth:.05,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:3,curveSegments:18}),trimM);m.position.set(WIN.x,WIN.y,.004);m.castShadow=m.receiveShadow=true;scene.add(m);add(box(WIN.w+.26,.03,.13,.008),trimM,WIN.x,WIN.y-WIN.h/2-.09,.065)}
const curtains=[-1,1].map(s=>{const g=new THREE.PlaneGeometry(.3,1.86,40,24),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),k=1-Math.exp(-((y+.25)**2)/.05)*.36;p.setX(i,x*k-s*(1-k)*-.09);p.setZ(i,Math.sin((x/.3+.5)*Math.PI*9)*.022*k+.05)}g.computeVertexNormals();return add(g,clothM,WIN.x+s*(WIN.w/2+.16),WIN.y+.06,.07)});
const rodM=std({color:'#a98a57',metalness:.8,roughness:.35}),rod=add(cyl(.011,.011,WIN.w+.72,16),rodM,WIN.x,WIN.y+1,.12);rod.rotation.z=Math.PI/2;for(const s of[-1,1])add(new THREE.SphereGeometry(.024,20,14),rodM,WIN.x+s*(WIN.w/2+.37),WIN.y+1,.12);

// ---- name, painted on the wall
const nameM=std({transparent:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}),nameP=add(new THREE.PlaneGeometry(1,1),nameM,0,3,.005,scene,2);

// ---- books on the shelf
const bookMat=std({roughness:.6}),B=D.books,books=[],per=[[],[],[],[],[],[]],now=B.find(b=>b.now),nowI=B.indexOf(now);let at0=null;
B.forEach((b,i)=>{let k;if(b.now)return;if(b.y==2026)k=0;else if(b.y==2025)k=per[1].length<23?1:2;else if(b.y==2024)k=3;else if(b.y==2023)k=per[4].length<18?4:5;else k=5;per[k].push(i)});
const spec=i=>{const b=B[i],r=rng(hash(b.t)*3);return{w:clamp(.028+b.t.length*.00036+r()*.022,.03,.058),h:.215+r()*.07,d:.165+r()*.05}};
function bookGeo(i,{w,h,d}){const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,put=(f,[x,y,W,H])=>{for(let k=0;k<4;k++){const n=f*4+k;uv.setXY(n,x+uv.getX(n)*W,y+uv.getY(n)*H)}};const[s,t,W,H]=at0.uv[i],solid=[s+W*.4,t+H*.965,W*.06,H*.004];put(0,solid);put(1,solid);put(2,at0.page);put(3,at0.page);put(4,at0.uv[i]);put(5,at0.page);return g}
at0=spineAtlas(B);
const place=i=>{const s=spec(i),m=add(bookGeo(i,s),bookMat,0,0,0);m.userData={kind:'book',i,...s,out:0,h1:0,dim:0,nudge:0};books[i]=m;return m};
per.forEach((ids,k)=>{const x0=-CW/2+.04+(k%3)*BAY,y=ROW[k<3?1:0];let x=x0;const st=k!=3?ids.splice(-3):[];ids.forEach((i,n)=>{const m=place(i),{w,h,d}=m.userData,r=rng(i+5),lean=n==ids.length-1?-.13:n>ids.length-4&&r()>.6?-.03:0;if(lean<-.1)x+=.028;m.position.set(x+w/2,y+h/2,CD-.03-r()*.02-d/2);m.rotation.z=-lean;x+=w+.0012});let sy=y;x=Math.min(x,x0+BAY-.4);st.forEach(i=>{const m=place(i),{w,h,d}=m.userData,r=rng(i);m.rotation.z=Math.PI/2;m.position.set(x+.06+h/2+r()*.02,sy+w/2,CD-.04-d/2);sy+=w+.001})});
{const m=place(nowI),{w}=m.userData;m.rotation.set(0,.22,Math.PI/2,'YXZ');m.position.set(-1.42,TOP+w/2,.24)}
books.forEach(m=>{m.userData.p=m.position.clone();m.userData.q=m.quaternion.clone()});

// ---- sleeves
const sleeves=[],slG=box(SL,SL,.006,.001),edge=std({color:'#e3dccf'});
D.essays.forEach((e,i)=>{const row=i<5,x=(row?i:i-5)*.49+.02,y=(row?L2:L1)+.017,g=new THREE.Group(),m=new THREE.Mesh(slG,edge),f=new THREE.Mesh(new THREE.PlaneGeometry(SL,SL),std({roughness:.55}));m.castShadow=m.receiveShadow=f.receiveShadow=true;f.position.z=.0034;g.add(m,f);g.position.set(x,y+SL/2*.985,.062);g.rotation.x=-.17;scene.add(g);m.userData=f.userData={kind:'sleeve',i};g.userData={i,face:f,p:g.position.clone(),q:g.quaternion.clone(),tp:g.position.clone(),tq:g.quaternion.clone(),k:7,lift:0};sleeves.push(g)});

// ---- turntable, amplifier, speakers
const TX=.5,TT=new THREE.Group();TT.position.set(TX,TOP,.2);TT.scale.setScalar(1.18);scene.add(TT);add(box(.47,.065,.33,.008),walnut,0,.045,0,TT);add(box(.455,.012,.315),std({color:'#1b1816',roughness:.35,metalness:.3}),0,.082,0,TT);for(const x of[-.19,.19])for(const z of[-.12,.12])add(cyl(.022,.026,.018,20),std({color:'#111'}),x,.008,z,TT);
const alu=std({color:'#c9c6bf',metalness:.95,roughness:.28}),platter=new THREE.Group();platter.position.set(-.055,.09,0);TT.add(platter);add(cyl(.148,.15,.018,72),alu,0,.008,0,platter);add(cyl(.144,.144,.003,64),std({color:'#121110'}),0,.0185,0,platter);add(cyl(.003,.003,.02,10),alu,0,.026,0,platter);
const disc=new THREE.Group(),dm=std({roughness:.24,metalness:.12});add(cyl(.146,.146,.0022,96),std({color:'#0b0a0b',roughness:.3}),0,0,0,disc);{const f=new THREE.Mesh(new THREE.CircleGeometry(.146,96),dm);f.rotation.x=-Math.PI/2;f.position.y=.0013;f.receiveShadow=true;const b=f.clone();b.rotation.x=Math.PI/2;b.position.y=-.0013;disc.add(f,b)}disc.visible=false;disc.scale.setScalar(1.18);scene.add(disc);
const arm=new THREE.Group();arm.position.set(.155,.115,-.095);TT.add(arm);add(cyl(.021,.024,.04,28),alu,.155,.105,-.095,TT);add(cyl(.0042,.0042,.23,12),alu,0,.012,.095,arm).rotation.x=Math.PI/2;add(box(.014,.009,.032),std({color:'#1a1a1a'}),-.003,.007,.215,arm);add(cyl(.015,.015,.034,20),std({color:'#222',roughness:.4}),0,.012,-.045,arm).rotation.x=Math.PI/2;arm.rotation.y=.06;
const lid=new THREE.Group();lid.position.set(0,.09,-.155);TT.add(lid);const acr=new THREE.MeshPhysicalMaterial({color:'#dccfb8',transparent:true,opacity:.14,roughness:.06,side:2,depthWrite:false});for(const[w,h,d,x,y,z]of[[.45,.004,.31,0,.055,.155],[.004,.055,.31,-.224,.028,.155],[.004,.055,.31,.224,.028,.155],[.45,.055,.004,0,.028,.31]])add(new THREE.BoxGeometry(w,h,d),acr,x,y,z,lid,0);lid.rotation.x=-1.18;
const amp=new THREE.Group();amp.position.set(1.2,TOP,.19);scene.add(amp);add(box(.42,.13,.29,.006),walnut,0,.072,0,amp);add(box(.405,.112,.01),std({color:'#d6cfc0',metalness:.7,roughness:.35}),0,.072,.147,amp);const dial=std({color:'#111',emissive:'#ffb257',emissiveIntensity:.2,roughness:.3});add(box(.2,.034,.004),dial,-.07,.1,.153,amp);const knobs=[];for(let i=0;i<5;i++){const k=add(cyl(i==4?.026:.013,i==4?.027:.014,.022),alu,-.155+i*.066+(i==4?.055:0),i==4?.076:.045,.162,amp);k.rotation.x=Math.PI/2;const t=add(box(.003,.004,i==4?.02:.01),dial,0,.012,i==4?-.013:-.006,k,0);knobs.push(k)}
const cone=std({color:'#17130f',roughness:.55}),ring=std({color:'#070605',roughness:.35});const speaker=(x,ry)=>{const s=new THREE.Group();s.position.set(x,TOP,.19);s.rotation.y=ry;scene.add(s);add(box(.215,.37,.25,.006),walnut,0,.187,0,s);add(box(.197,.35,.006),dark,0,.187,.126,s);for(const[r,y]of[[.077,.125],[.038,.275]]){add(new THREE.TorusGeometry(r,.0085,14,54),ring,0,y,.131,s);const c=add(new THREE.ConeGeometry(r*.94,r*.42,54,1,true),cone,0,y,.128-r*.12,s);c.material.side=2;c.rotation.x=-Math.PI/2;add(new THREE.SphereGeometry(r*.32,24,16),ring,0,y,.112,s)}};speaker(-.43,.1);speaker(1.68,-.1);

// ---- lamps, candle, plants
const LAMP=2.1;{const l=new THREE.Group();l.position.set(LAMP,TOP,.2);scene.add(l);add(new THREE.LatheGeometry([[.001,0],[.06,0],[.062,.012],[.03,.03],[.045,.09],[.05,.12],[.03,.17],[.012,.19],[.012,.27]].map(p=>new THREE.Vector2(...p)),40),std({color:'#dfcfb4',roughness:.35}),0,0,0,l)}
const shade=std({color:'#f3e3c4',emissive:'#ffb866',emissiveIntensity:0,side:2,roughness:.9});{const g=new THREE.CylinderGeometry(.085,.16,.17,176,1,true),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+(i%2?.035:-.035);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k)}g.computeVertexNormals();add(g,shade,LAMP,TOP+.33,.2,scene,2)}
const lampL=new THREE.PointLight('#ffb060',0,6,1.7);lampL.position.set(LAMP,TOP+.34,.26);const lampUp=new THREE.SpotLight('#ffb468',0,5,1.05,.9,1.6);lampUp.position.set(LAMP,TOP+.3,.32);lampUp.target.position.set(LAMP-.1,3,-.05);lampUp.castShadow=true;lampUp.shadow.mapSize.set(1024,1024);lampUp.shadow.bias=-.002;lampUp.shadow.radius=6;scene.add(lampL,lampUp,lampUp.target);
const globeM=std({color:'#fff0d6',emissive:'#ffae5c',emissiveIntensity:0});add(new THREE.SphereGeometry(.068,40,30),globeM,1.92,L1+.1,.07).castShadow=false;add(cyl(.04,.043,.025),walnut,1.92,L1+.028,.07);const globeL=new THREE.PointLight('#ffa24f',0,2.6,1.7);globeL.position.set(1.92,L1+.12,.2);scene.add(globeL);
const CX=-1.02;add(cyl(.038,.036,.085,36),new THREE.MeshPhysicalMaterial({color:'#8a3d16',transparent:true,opacity:.5,roughness:.1}),CX,TOP+.043,.27,scene,0);add(cyl(.031,.031,.045),std({color:'#f4dcb8',emissive:'#ff8a3a',emissiveIntensity:.15}),CX,TOP+.025,.27,scene,0);const flame=add(new THREE.SphereGeometry(.0075,14,12),new THREE.MeshBasicMaterial({color:'#ffe3a0'}),CX,TOP+.062,.27,scene,0);const candle=new THREE.PointLight('#ff9a4a',0,2.8,1.5);candle.position.set(CX,TOP+.12,.33);scene.add(candle);
const leafG=(()=>{const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(-.55,.12,-.62,.62,0,1.15);s.bezierCurveTo(.62,.62,.55,.12,0,0);const g=new THREE.ShapeGeometry(s,9),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.abs(p.getX(i))*.32-(p.getY(i)**2)*.22);g.computeVertexNormals();return g})();
function plant(list,ghost){const im=new THREE.InstancedMesh(leafG,ghost?new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:2}):std({side:2,roughness:.5}),list.length),o=new THREE.Object3D(),c=new THREE.Color();list.forEach((l,i)=>{o.position.set(...l.p);o.rotation.set(...l.r);o.scale.setScalar(l.s);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(!ghost)im.setColorAt(i,c.setHSL(.26+l.k*.06,.5+l.k*.12,.1+l.k*.1))});im.castShadow=true;im.receiveShadow=!ghost;return im}
function vine(ax,ay,az,len,r,drift=0){const o=[];let x=ax,y=ay,z=az,dx=(r()-.5)*.012+drift;for(let s=0;s<len;s+=.034){y-=.034*(s<.06?.2:1);x+=dx+Math.sin(s*9+ax*7)*.006;z+=s<.08?.02:0;const e=o.length%2?1:-1;o.push({p:[x+e*.006,y,z],r:[-.25-r()*.5,(r()-.5)*1.1,Math.PI+e*(.7+r()*.6)],s:.048+r()*.034,k:r()})}return o}
{const r=rng(21),l=[],vx=2.4;for(let i=0;i<7;i++)l.push(...vine(vx-.13+i*.045,L2+.17+r()*.06,.06+r()*.05,.35+r()*.75,r,.002));for(let i=0;i<26;i++){const a=r()*6.28,h=r();l.push({p:[vx+Math.cos(a)*.05,L2+.13+h*.1,.08+Math.sin(a)*.03],r:[-.4+r()*.5,a,(r()-.5)*1.6],s:.06+r()*.035,k:r()})}for(let i=0;i<44;i++){const a=r()*6.28,q=.02+r()*.05;l.push({p:[-2.16+Math.cos(a)*q,TOP+.12+r()*.11,.2+Math.sin(a)*q],r:[(r()-.5)*.8,a,-Math.cos(a)*(.5+r()*.7)],s:.07+r()*.05,k:r()*.8})}scene.add(plant(l));add(cyl(.065,.05,.12,40),std({color:'#b9654a',roughness:.85}),vx,L2+.076,.075);add(cyl(.068,.055,.12,40),std({color:'#e6ddcf',roughness:.5}),-2.16,TOP+.06,.2)
 // a tall plant on the floor, for wide screens
 const t=[];for(let i=0;i<34;i++){const a=r()*6.28,h=.55+r()*1.15,q=.05+r()*.3;t.push({p:[-2.95+Math.cos(a)*q,h,.42+Math.sin(a)*q*.7],r:[-.5+r()*.6,a,-Math.cos(a)*(.7+r()*.6)],s:.2+r()*.14,k:r()*.7})}scene.add(plant(t));add(cyl(.17,.13,.34,40),std({color:'#cfc3b2',roughness:.8}),-2.95,.17,.42);for(let i=0;i<5;i++){const m=add(cyl(.009,.013,1.2,8),std({color:'#4b3a22'}),-2.95+(i-2)*.035,.85,.42);m.rotation.z=(i-2)*-.09}}
// a side window out of sight: only its light and shadow reach the room
const sun=new THREE.DirectionalLight('#ffd49a',0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-3.8,right:3.8,top:2.7,bottom:-2.7,near:.5,far:14});sun.shadow.bias=-.0006;sun.shadow.normalBias=.012;sun.shadow.radius=3.4;scene.add(sun,sun.target);
const win=new THREE.Group();scene.add(win);{const gm=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:2}),bar=(w,h,x,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),gm);m.position.set(x,y,0);m.castShadow=true;win.add(m)};bar(10,3,0,2.8);bar(10,3,0,-2.75);bar(3,3,-3.5,0);bar(3,3,3.7,0);for(const x of[-.7,.75])bar(.055,2.6,x,0);bar(5,.05,0,.12);const r=rng(5),l=[];for(let i=0;i<24;i++)l.push(...vine(-2.1+r()*3.4,1.6-r()*.5,.2+r()*.5,.4+r()*1.4,r,(r()-.5)*.01).map(o=>({...o,s:o.s*2.1})));win.add(plant(l,1))}
const ghost=win.children.at(-1),hemi=new THREE.HemisphereLight('#fff','#6b4526',1),fill=new THREE.DirectionalLight('#ffe7c8',.3),sky=new THREE.PointLight('#fff',0,4.5,1.4);fill.position.set(1,3,6);sky.position.set(WIN.x,WIN.y,.75);scene.add(hemi,fill,sky);
scene.traverse(o=>{if(o.isLight)o.layers.enable(1)});

// ---- hour of the day: 0 afternoon, .3 golden, .55 dusk, .85 and on lamplight
let T=.2;const c1=new THREE.Color(),mix=(o,s,t)=>{let i=0;while(i<s.length-2&&t>s[i+1][0])i++;const[a,x]=s[i],[b,y]=s[i+1];o.set(x).lerp(c1.set(y),clamp((t-a)/(b-a)))};
function light(){const t=T,open=1-view.dark*.94,day=1-smooth(.38,.6,t),on=smooth(.42,.66,t);
 mix(sun.color,[[0,'#ffe2b4'],[.25,'#ffb765'],[.5,'#ff6f30'],[1,'#ff5a2a']],t);sun.intensity=4.4*day*open;const el=lerp(.62,.05,smooth(0,.62,t)),az=lerp(-.72,-.5,t),dir=V3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),aim=V3(.3,1.45,0);sun.position.copy(aim).addScaledVector(dir,7);sun.target.position.copy(aim);win.position.copy(aim).addScaledVector(dir,3.6);win.lookAt(sun.position);
 mix(hemi.color,[[0,'#ffe6c4'],[.4,'#ffb880'],[.58,'#8f8cc0'],[.8,'#5a5688'],[1,'#4c4260']],t);mix(hemi.groundColor,[[0,'#8a6242'],[.6,'#4b3350'],[1,'#3a2015']],t);hemi.intensity=lerp(1,.8,smooth(.2,.8,t))*lerp(1,.5,view.dark);fill.intensity=(.36*day+.06)*open;scene.environmentIntensity=lerp(.3,.08,smooth(.3,.8,t))*lerp(1,.45,view.dark);
 const s=hour(t)[2];sky.color.setRGB(...s,THREE.SRGBColorSpace);sky.intensity=lerp(.9,.8,smooth(.3,.8,t))*open;
 lampL.intensity=1.5*on;lampUp.intensity=7*on;shade.emissiveIntensity=1.25*on;globeL.intensity=.6*on;globeM.emissiveIntensity=1.3*on;candle.userData.b=.95*on;nameM.emissiveIntensity=.3*on;flame.visible=on>.05;dial.emissiveIntensity=.15+1.4*on;knobs[4].rotation.y=-2.3+T*4.6;R.shadowMap.needsUpdate=true}

// ---- look: typeface, wall, trims; redraws everything that carries lettering
let look=null,portrait=false;const vt={};
function letters(){const L=LOOKS[look],two=portrait,{c,h}=lettering(two?['Clemente','Lacerda']:['Clemente Lacerda'],L.letter);const w=two?3.7:3.05,asp=h/2048;nameM.map?.dispose();const t=tex(c);t.repeat.set(1,h/c.height);t.offset.y=1-h/c.height;nameM.map=nameM.emissiveMap=t;nameM.emissive.set('#fff');nameM.needsUpdate=true;nameP.scale.set(w,w*asp,1);nameP.position.set((two?-2.1:-2.24)+w/2,(two?3.72:2.98)+w*asp/2-.02,.005)}
function setLook(k){if(look===k)return;look=k;const L=LOOKS[k];setFace(L.face,L.w);wallM.color.set(L.wall);if(L.slats){slatT??=tex(slats(),1,5.5,1);wallM.map=slatT;wallM.bumpMap=slatT;wallM.bumpScale=3}else{wallM.map=null;wallM.bumpMap=plasterT;wallM.bumpScale=1.5}wallM.needsUpdate=true;trimM.color.set(L.trim);ledgeM.color.set(k=='walnut'?'#241a13':L.trim);clothM.color.set(L.cloth);
 const a=spineAtlas(B);bookMat.map?.dispose();bookMat.map=tex(a.canvas);bookMat.needsUpdate=true;
 sleeves.forEach((s,i)=>{const m=s.userData.face.material;m.map?.dispose();m.map=tex(sleeve(D.essays[i]));m.needsUpdate=true});for(const i in vt){vt[i].dispose();delete vt[i]}if(S.playing!=null)dress(S.playing);letters();api.deep?.redress();if(coverOf!=null)wear(coverOf,true);wake(800)}

// ---- the crate, only there while you flick through it
const crate=new THREE.Group();{const m=std({map:tex(wood(512,256,'#c69a63','#6b4522',44,110)),roughness:.75}),w=.56,d=.86,h=.2,y=-.29;for(const k of[0,1]){add(box(w,h*.46,.016),m,0,y-.052+k*.104,.3,crate);for(const s of[-1,1])add(box(.016,h*.46,d),m,s*(w/2-.008),y-.052+k*.104,.3-d/2,crate)}for(const s of[-1,1])add(box(.03,h+.03,.02),m,s*(w/2-.03),y,.284,crate);add(box(w,.012,d),dark,0,y-.11,.3-d/2,crate);crate.traverse(o=>o.layers.set(1));crate.visible=false;crate.userData.k=0;scene.add(crate)}
// ---- state and camera
const S={view:'room',cur:nowI,rec:0,playing:null,crate:false,shelf:false,deep:false,top:false,blur:.15,match:null,hover:null,inset:{l:0,r:0,t:0,b:0}};
let W=1,H=1,A=1;const goal={p:V3(0,1.5,6),t:V3(0,1.5,0)},pose={p:V3(0,1.5,6),t:V3(0,1.5,0),vp:V3(0,0,0),vt:V3(0,0,0)},par={x:0,y:0,sx:0,sy:0},mouse=new THREE.Vector2(9,9);
// put a w by h piece of the room inside the free part of the stage
function frame(cx,cy,w,h,z=0,lift=0){const{l,r,t,b}=S.inset,aw=Math.max(80,W-l-r),ah=Math.max(80,H-t-b),s=Math.min(aw/w,ah/h),d=H/s/2/tan,ox=(l+aw/2-W/2)/s,oy=(t+ah/2-H/2)/s;goal.t.set(cx-ox,cy+oy,z);goal.p.set(cx-ox,cy+oy+lift,z+d)}
function aim(){const p=portrait;let s=S.view;
 if(s=='play'){if(S.top){const{l,r,t,b}=S.inset,aw=W-l-r,ah=H-t-b,w=.62,sc=Math.min(aw/w,ah/w),d=H/sc/2/tan,ox=(l+aw/2-W/2)/sc,oy=(t+ah/2-H/2)/sc,x=TX-.045;goal.t.set(x-ox,TOP+.13,.2-oy);goal.p.set(x-ox,TOP+.13+d,.2-oy+d*.002)}else frame(.26,1.12,1.1,.78,.15,.1)}
 else if(s=='records')S.crate?frame(CR.x,CR.y,p?.62:1.02,p?.8:.78,CR.z,.16):frame(1,1.9,p?2.5:2.46,p?1.1:1.3);
 else if(s=='books'){const u=books[S.cur].userData.p,x=clamp(u.x,-1.62,1.62);if(S.deep)frame(0,.6,2.4,1.1);else frame(x+(p?0:.3),u.y>.7?.62:.5,p?.8:1.7,p?.9:.95)}
 else if(s=='window')frame(WIN.x,WIN.y+.02,WIN.w+.5,WIN.h+.36);
 else p?frame(-.07,2.42,4.5,5.5):frame(.06,1.67,5.1,3.62)}
const CR=V3(.9,1.72,1.5);// where the crate stands, in front of the ledges
function size(w,h){W=w;H=h;A=w/h;const q=A<.95;if(q!=portrait){portrait=q;if(look)letters()}R.setPixelRatio(dpr);R.setSize(W,H,false);const pr=R.getPixelRatio();rt.setSize(Math.max(2,W*pr|0),Math.max(2,H*pr|0));cam.aspect=A;cam.updateProjectionMatrix();blit.asp.value=A;api.deep?.size(A);aim();wake(700)}
const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
// the room is drawn first, then softened as much as the picked-up thing needs
const blit={m:{value:rt.texture},b:{value:0},dim:{value:1},asp:{value:1},px:{value:900}},post=new THREE.Scene(),ocam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
post.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:blit,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;uniform sampler2D m;uniform float b,dim,asp,px;
void main(){vec3 lin=vec3(0.),raw=vec3(0.);float wl=0.,wr=0.;if(b<.002){vec4 c=texture2D(m,u);float a=clamp(c.a,0.,1.);lin=c.rgb;raw=c.rgb;wl=a;wr=1.-a;}else{float r=b*.05,lod=max(0.,log2(r*px*.32));for(int i=0;i<30;i++){float f=(float(i)+.5)/30.,th=float(i)*2.39996;vec2 q=u+vec2(cos(th)/asp,sin(th))*sqrt(f)*r;vec4 c=textureLod(m,q,lod);float a=clamp(c.a,0.,1.),w=1.+2.*b*dot(min(c.rgb,1.),vec3(.33));lin+=c.rgb*a*w;wl+=a*w;raw+=c.rgb*(1.-a)*w;wr+=(1.-a)*w;}lin/=max(wl,.001);raw/=max(wr,.001);float t=wl+wr;wl/=t;wr/=t;}
vec4 o=linearToOutputTexel(vec4(toneMapping(lin),1.));vec3 c=mix(raw,o.rgb,wl);vec2 v=u-.5;c*=dim*(1.-.28*dot(v,v));gl_FragColor=vec4(c,1.);}`})));

let awake=0,last=0,busy=false,slow=0;const wake=(ms=1200)=>{awake=Math.max(awake,performance.now()+ms);if(!busy&&!document.hidden){busy=true;last=performance.now();requestAnimationFrame(tick)}};document.addEventListener('visibilitychange',()=>wake(500));

// ---- playing a record
const jobs=new Set(),run=(ms,fn,delay=0)=>new Promise(res=>{if(calm.matches){fn(1);return res()}jobs.add({t0:performance.now()+delay,ms,fn,res});wake(ms+delay+400)}),wait=ms=>new Promise(r=>setTimeout(r,calm.matches?0:ms));
let token=0,spin=0,spinTo=0,armTo=.06,onDeck=false;const dress=i=>{vt[i]??=tex(vinyl(labelColor[D.essays[i].id],D.essays[i].title));dm.map=vt[i];dm.needsUpdate=true};
const REST=[V3(-.04,TOP+SL/2*.98,.1),E3(-.24,.06,0)];
function off(){platter.remove(disc);if(disc.parent!=scene){scene.add(disc);disc.scale.setScalar(1.18)}disc.visible=false;spinTo=0;armTo=.06;onDeck=false}
async function play(i){if(S.playing===i)return;const my=++token;off();S.playing=i;S.view='play';arrange();const s=sleeves[i],u=s.userData;dress(i);aim();
 const crate=S.crate&&u.out,from=crate?s.position.clone():u.p.clone().add(V3(0,.05,.36));u.tp.copy(from);u.tq.copy(E3(0,0,0));u.k=9;setLayer(s,0);wake(3000);await wait(crate?120:430);if(my!=token)return;
 disc.visible=true;const plat=TT.localToWorld(V3(-.055,.113,0)),a=from.clone().add(V3(0,0,-.006)),b=a.clone().add(V3(0,.34,0)),at=(p,rx)=>{disc.position.copy(p);disc.rotation.set(rx,0,0)};
 run(420,t=>at(a.clone().lerp(b,t),Math.PI/2));await wait(280);if(my!=token)return;u.tp.copy(REST[0]);u.tq.copy(REST[1]);u.k=4.2;await wait(160);if(my!=token)return;
 await run(950,t=>{const p=b.clone().lerp(plat,t);p.y+=Math.sin(t*Math.PI)*.16;p.z+=Math.sin(t*Math.PI)*.3;at(p,Math.PI/2*(1-smooth(.2,.95,t)))});if(my!=token)return;
 scene.remove(disc);platter.add(disc);disc.scale.setScalar(1);disc.position.set(0,.0215,0);disc.rotation.set(0,0,0);spinTo=3.49;armTo=-.36;onDeck=true;wake(1500);api.onneedle?.(i)}
function stop(){token++;S.playing=null;off();arrange()}
const setLayer=(o,n)=>o.traverse(x=>x.layers.set(n));
// where every sleeve should be: on its ledge, in the crate, or by the turntable
function arrange(){const cr=S.view=='records'&&S.crate;sleeves.forEach((s,i)=>{const u=s.userData;if(S.playing===i)return;u.out=cr;if(cr){const o=i-S.rec;if(o==0){u.tp.copy(CR);u.tq.copy(E3(-.03,0,0))}else if(o>0){u.tp.set(CR.x,CR.y+.055*o+.02,CR.z-.09*o-.03);u.tq.copy(E3(-.1,0,(i%3-1)*.012))}else{const n=-o;u.tp.set(CR.x,CR.y-.27+.012*n,CR.z+.2+.012*n);u.tq.copy(E3(.98+.045*n,0,(i%3-1)*.014))}u.k=8}else{u.tp.copy(u.p);u.tq.copy(u.q);u.k=6}});wake(1600)}

// ---- a book in the hand
const coverM=std({roughness:.55}),coverP=new THREE.Mesh(new THREE.PlaneGeometry(1,1),coverM);let coverOf=null;
function wear(i,force){if(coverOf===i&&!force)return;coverOf=i;const m=books[i],u=m.userData;coverM.map?.dispose();coverM.map=tex(cover(B[i]));coverM.needsUpdate=true;m.add(coverP);coverP.position.set(u.w/2+.0006,0,0);coverP.rotation.set(0,Math.PI/2,0);coverP.scale.set(u.d*.985,u.h*.99,1);coverP.layers.mask=m.layers.mask}

// ---- frame
const v=V3(0,0,0),fw=V3(0,0,0),q1=new THREE.Quaternion(),qo=new THREE.Quaternion();let shadowAt=0,moving=true,blur=0,dim=1,held=0;
const damp=(o,vel,g,k,dt)=>{for(const a of['x','y','z']){const w=k,x=o[a]-g[a],e=Math.exp(-w*dt),j=(vel[a]+w*x)*dt;vel[a]=(vel[a]-w*j)*e;o[a]=g[a]+(x+j)*e}};
function tick(n){const dt=Math.min(.05,(n-last)/1000),raw=n-last;last=n;const cm=calm.matches,k=x=>cm?1:1-Math.exp(-dt*x);
 for(const j of jobs){const t=clamp((n-j.t0)/j.ms);if(n>=j.t0){j.fn(travel(t));moving=true}if(t>=1){jobs.delete(j);j.res()}}
 aim();if(cm){pose.p.copy(goal.p);pose.t.copy(goal.t)}else{damp(pose.p,pose.vp,goal.p,5.2,dt);damp(pose.t,pose.vt,goal.t,5.2,dt)}
 par.sx+=((cm?0:par.x)-par.sx)*k(4);par.sy+=((cm?0:par.y)-par.sy)*k(4);const reach=pose.p.distanceTo(pose.t),still=S.view=='play'&&S.top?.2:1;cam.position.copy(pose.p);cam.position.x+=par.sx*reach*.016*still;cam.position.y+=par.sy*reach*.01*still;cam.lookAt(pose.t);cam.updateMatrixWorld();
 spin=lerp(spin,spinTo,k(2));platter.rotation.y-=cm?0:spin*dt;arm.rotation.y+=(armTo-arm.rotation.y)*k(2.2);
 // sleeves
 const crateOn=S.view=='records'&&S.crate;sleeves.forEach((s,i)=>{const u=s.userData,h=S.hover?.kind=='sleeve'&&S.hover.i==i&&!u.out?1:0;u.lift+=(h-u.lift)*k(11);v.copy(u.tp);v.y+=u.lift*.018;v.z+=u.lift*.05;const d=s.position.distanceTo(v);if(d>.0004||s.quaternion.angleTo(u.tq)>.002){moving=true;s.position.lerp(v,k(u.k));s.quaternion.slerp(u.tq,k(u.k))}const ly=u.out?1:s.position.z>.5&&S.playing!==i?1:0;if(u.ly!==ly){u.ly=ly;setLayer(s,ly)}});
 {const c=crate.userData;c.k+=((crateOn?1:0)-c.k)*k(6);crate.visible=c.k>.01;crate.position.set(CR.x,CR.y-(1-c.k)*1.1,CR.z)}
 // looking straight down: cut away the ledges and the lid
 {const dn=clamp((pose.p.y-pose.t.y)/Math.max(.01,reach)),c=smooth(.8,.97,dn);cam.near=lerp(.05,Math.max(.05,cam.position.y-TOP-.42),c);cam.updateProjectionMatrix();lid.visible=dn<.45}
 // books
 const inBooks=S.view=='books',shelf=inBooks&&!S.deep;fw.subVectors(goal.t,goal.p).normalize();held=0;books.forEach((m,i)=>{const u=m.userData,cur=shelf&&S.cur===i,o=cur&&S.held?1:0,h=(S.hover?.kind=='book'&&S.hover.i==i)||(cur&&!S.held)?1:0,g=S.match&&inBooks&&!S.match.has(i)?1:0;u.dim+=(g-u.dim)*k(8);u.h1+=(h-u.h1)*k(13);const was=u.out;u.out=cm?o:clamp(u.out+(o?dt/.95:-dt/.6));if(u.out>held)held=u.out;if(u.out==was&&u.h1<.001&&u.dim<.001&&!u.dirty)return;u.dirty=u.out>0||u.h1>.001||u.dim>.001;const a=smooth(0,.42,u.out),b=travel(clamp((u.out-.25)/.75));
  m.position.copy(u.p);m.position.z+=u.h1*.05+a*.24-u.dim*.1;m.quaternion.copy(u.q);if(b>0){const px=portrait?0:((S.inset.l+(W-S.inset.l-S.inset.r)*.3)/W*2-1),py=portrait?.36:.1,z=portrait?1.35:.92;v.copy(cam.position).addScaledVector(fw,z);v.x+=px*z*tan*A;v.y+=py*z*tan;m.position.lerp(v,b);qo.setFromEuler(new THREE.Euler(.04-par.sy*.12,-Math.PI/2+.3+par.sx*.22,0));m.quaternion.slerp(qo,b)}moving=true;const ly=u.out>0?1:0;if(u.ly!==ly){u.ly=ly;m.layers.set(ly);if(coverP.parent==m)coverP.layers.set(ly)}if(o)wear(i);else if(u.out==0&&coverP.parent==m&&coverOf==i&&!cur){m.remove(coverP);coverOf=null}});
 const deepOn=inBooks&&S.deep,wb=deepOn?.62:crateOn?.34:shelf?held*.4:0,wd=deepOn?.5:crateOn?.72:shelf?1-held*.34:1;blur+=(wb-blur)*k(5);dim+=(wd-dim)*k(5);if(blur<.003&&!wb)blur=0;blit.b.value=blur;blit.dim.value=dim;blit.px.value=rt.height;
 const f=candle.userData.b??0;candle.intensity=cm?f:f*(1+.16*Math.sin(n*.011)+.1*Math.sin(n*.027+2));flame.scale.y=2+(cm?0:.3*Math.sin(n*.017));
 if(!cm&&sun.intensity>.05){ghost.rotation.z=Math.sin(n*.0007)*.035;ghost.position.x=Math.sin(n*.00046)*.05}
 curtains.forEach((c,i)=>c.rotation.y=cm?0:Math.sin(n*.0006+i*2)*.05*(1+view.breeze));
 view.draw(n/1000,dt,cm?0:par.sx);if(view.dark!==light.d){light.d=view.dark;light()}
 if(n-shadowAt>(moving?30:sun.intensity>.05&&!cm?90:1e9)){R.shadowMap.needsUpdate=true;shadowAt=n}moving=false;
 cam.layers.set(0);R.setRenderTarget(rt);R.setClearColor('#120d0a',1);R.clear();R.render(scene,cam);R.setRenderTarget(null);R.clear();R.render(post,ocam);R.clearDepth();
 if(held>0||crate.visible||sleeves.some(s=>s.userData.ly)){cam.layers.set(1);const e=R.shadowMap.enabled;R.render(scene,cam);cam.layers.set(0)}
 if(api.deep)api.deep.draw(n,dt,deepOn,par,T);
 api.onframe?.();
 if(raw>34&&raw<400)slow++;else slow=Math.max(0,slow-.5);if(slow>45&&dpr>.6&&!Q.has('scale')){dpr*=.8;slow=0;size(W,H)}
 if((!cm||n<awake||jobs.size)&&!document.hidden)requestAnimationFrame(tick);else busy=false}
// ---- pointer
const ray=new THREE.Raycaster(),targets=[pane,...sleeves.flatMap(s=>s.children),...books];ray.layers.enable(1);
const pick=(x,y)=>{mouse.set(x/W*2-1,1-y/H*2);ray.setFromCamera(mouse,cam);const h=ray.intersectObjects(targets,false);const front=h.find(q=>q.object.layers.mask==2)||h[0];return front?front.object.userData:null};
// project a point in the room to stage pixels
const spot=(x,y,z=0)=>{v.set(x,y,z).project(cam);return[(v.x*.5+.5)*W,(.5-v.y*.5)*H]};
const api={R,S,B,view,sleeves,books,setLook,setT(t){T=t;view.hour(t);light();wake(900)},get T(){return T},size,wake,pick,spot,play,stop,arrange,par,THREE,tex,nowI,
 go(w){if(w!='play'&&S.playing!=null)stop();S.view=w;S.hover=null;arrange();aim();wake(2000)},snap(){aim();pose.p.copy(goal.p);pose.t.copy(goal.t);pose.vp.set(0,0,0);pose.vt.set(0,0,0);sleeves.forEach(s=>{s.position.copy(s.userData.tp);s.quaternion.copy(s.userData.tq)});wake(400)},
 progress(p){if(onDeck){armTo=lerp(-.36,-.62,p);wake(700)}},get portrait(){return portrait},get W(){return W},get H(){return H},get spinning(){return onDeck}};
view.hour(T);light();return api}
