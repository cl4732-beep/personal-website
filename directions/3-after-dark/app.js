import * as T from 'three';import {make} from './objects.js';
const D=window.SITE,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)};
// ---- page
const E=D.essays,now=D.books.find(b=>b.now);
const B=D.books.filter(b=>!b.now).slice().reverse();B.sort((a,b)=>(a.d||'0').localeCompare(b.d||'0'));B.push(now); // oldest first, the current one last
$('#film').innerHTML=`<section id="top"><div class="cap"><h1>Clemente Lacerda</h1><p>${D.bio.join(' ')}</p></div></section>`+
E.map((e,i)=>`<section id="${e.id}"><div class="cap"><p class="k">${e.theme}, ${e.min} min</p><h2>${esc(e.title)}</h2><p>${esc(e.desc)}</p><button class="cta" data-e="${i}">Read<i></i></button></div></section>`).join('')+
`<section id="books"><div class="top" aria-live="polite"><h2></h2><p class="a"></p><p class="b"></p></div><input id="scrub" type="range" min="0" max="${B.length-1}" value="${B.length-1}" aria-label="Book"><div id="years"></div><div class="bot"><button data-s="" aria-pressed="true">All 122</button>${Object.entries(D.subjects).map(([k,n])=>`<button data-s="${k}" aria-pressed="false">${n}</button>`).join('')}<button id="bl">List them</button></div></section>`+
`<section id="contact"><div class="g"><div><h2>Contact</h2><ul>${D.links.map(([n,u])=>`<li><a href="${u}">${n}<span>${esc(u.replace(/mailto:|https:\/\/(www\.)?/g,''))}</span></a></li>`).join('')}</ul></div><div><h2>Previously</h2><ul>${D.prev.map(([n,d,u])=>`<li><a href="${u}">${n}<span>${d}</span></a></li>`).join('')}</ul></div><div><h2>Places</h2><ul>${D.places.map(([n,d])=>`<li><div>${n}<span>${d}</span></div></li>`).join('')}</ul></div></div></section>`;
$('#menu ol').innerHTML=E.map((e,i)=>`<li><button data-e="${i}">${esc(e.title)}</button></li>`).join('');
const rail=document.createElement('div');rail.id='rail';rail.innerHTML=[['top','Opening'],...E.map(e=>[e.id,e.title]),['books','Books'],['contact','Contact']].map(([i,n])=>`<a href="#${i}" aria-label="${esc(n)}" title="${esc(n)}"></a>`).join('');document.body.append(rail);
const secs=$$('section');
// ---- light
const canvas=$('#c');let R;try{R=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch{}
const names=['rio',...E.map(e=>e.id)],obj={},scene=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.1,40);cam.position.z=9;
const key=new T.DirectionalLight('#fff0dc',3.4);key.position.set(-3.5,4,4.5);const rim=new T.DirectionalLight('#8fb0ff',3.2);rim.position.set(4.5,1.2,-3);const low=new T.DirectionalLight('#ffb38a',.5);low.position.set(2,-3,3);const front=new T.DirectionalLight('#fff4e6',.55);front.position.set(1.5,1.5,8);scene.add(front);scene.add(key,rim,low,new T.AmbientLight('#fff',.05));
let rt;const post=new T.Scene(),pc=new T.OrthographicCamera(-1,1,1,-1,0,1);
// how soon each book followed the one before it: one line per book
const amp=B.map((b,i)=>{const p=B[i-1];if(!b.d||!p?.d)return .24;const g=(new Date(b.d)-new Date(p.d))/864e5;return .16+.84/(1+Math.max(0,g)/6)});
const bt=new T.DataTexture(new Float32Array(B.length*4),B.length,1,T.RGBAFormat,T.FloatType);bt.minFilter=bt.magFilter=T.NearestFilter;
let subj='';const paint=()=>{B.forEach((b,i)=>{bt.image.data.set([amp[i],!subj||b.s==subj?1:.13,0,1],i*4)});bt.needsUpdate=true};paint();
const U={t:{value:null},bk:{value:bt},res:{value:new T.Vector2()},pitch:{value:6},time:{value:0},form:{value:0},mid:{value:.5},gain:{value:1},books:{value:0},sel:{value:0},dim:{value:1},read:{value:0},prog:{value:0},seed:{value:0},n:{value:B.length},pad:{value:60}};
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
precision highp float;varying vec2 u;uniform sampler2D t,bk;uniform vec2 res;uniform float pitch,time,form,mid,gain,books,sel,dim,read,prog,seed,n,pad;
float h(float x){return fract(sin(x*127.13+seed*3.7)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float wave(float c){float x=c/(res.x/pitch);float a=abs(sin(c*.31+time*2.1)*sin(c*.083-time*1.3)+.5*sin(c*.71+time*3.7)*sin(c*.021+time))*.62+h(c+floor(time*14.))*.3;float env=smoothstep(0.,.12,x)*smoothstep(1.,.88,x);return a*env*(.35+.65*abs(sin(x*9.+seed)));}
void main(){vec2 px=u*res;vec3 o=vec3(0.);float b=floor(px.x/pitch);
 if(books<.995&&dim>.002){for(float k=-2.;k<=2.;k++){float c=b+k,cx=(c+.5)*pitch;float f=clamp(form*1.7-h(c)*.7,0.,1.);f=f*f*(3.-2.*f);float sq=mix(.014,1.,f);float v=mid+(u.y-mid)/sq;vec3 s=vec3(0.);if(v>0.&&v<1.)s=texture2D(t,vec2(cx/res.x,v)).rgb;
   float l=clamp(dot(s,vec3(.35,.45,.2)),0.,1.4);float off=l*pitch*1.15*f;float w=pitch*(.07+.33*min(l,1.));float line=1.-smoothstep(w-.35,w+.75,abs(px.x-cx-off));
   float br=step(h2(vec2(c,floor(px.y/3.)+floor(time*9.)*.0)),l*2.6+.02);vec3 q=s*(1.15+.6*l)*line*br*(.25+.75*f);
   float a=wave(c)*.105*gain*(1.-f)-.004*f;float d=abs(u.y-mid);float wl=(1.-smoothstep(a*.6,a+.002,d))*(1.-f)*(1.-smoothstep(.45,1.3,abs(px.x-cx)));float lit=mix(1.,cx/res.x<prog?1.:.32,read);q+=vec3(.95,.93,.9)*wl*lit*(.35+.65*h2(vec2(c,floor(px.y/2.))));o=max(o,q*dim);}}
 if(books>.005){float W=res.x-pad*2.,p=W/n,i=floor((px.x-pad)/p);for(float k=-1.;k<=1.;k++){float j=i+k;if(j<0.||j>=n)continue;vec4 e=texture2D(bk,vec2((j+.5)/n,.5));float cx=pad+(j+.5)*p,near=exp(-pow((j-sel)/2.6,2.)),is=1.-step(.5,abs(j-sel));float d=abs(u.y-.33);float a=(e.r*.115+near*.045+is*.05)*books*(.93+.07*sin(time*2.+j*.8));float w=max(.55,p*.13)+is*p*.16;float ln=(1.-smoothstep(w-.4,w+.6,abs(px.x-cx)))*(1.-smoothstep(a-.004,a,d));vec3 q=mix(vec3(.62,.64,.7),vec3(1.,.97,.92),clamp(near+is,0.,1.))*ln*(e.g*.62+is*.5+near*.2*e.g);o=max(o,q*smoothstep(0.,1.,books*2.-h(j)));}}
 gl_FragColor=vec4(o,1.);}`})));
let W,H,dpr=Math.min(devicePixelRatio||1,2);
function size(){W=innerWidth;H=innerHeight;if(R){R.setPixelRatio(dpr);R.setSize(W,H,false);R.outputColorSpace=T.LinearSRGBColorSpace;R.toneMapping=T.NoToneMapping;const pitch=W<700?4.2:Math.max(5.2,W/250);U.pitch.value=pitch*dpr;U.res.value.set(W*dpr,H*dpr);U.pad.value=(W<700?18:W*.06)*dpr;rt?.dispose();rt=new T.WebGLRenderTarget(Math.round(W/pitch*2),Math.round(H/2.2),{type:T.HalfFloatType});U.t.value=rt.texture;cam.aspect=W/H;cam.updateProjectionMatrix()}
 const p=W<700?18:W*.06,step=(W-2*p)/B.length;$('#scrub').style.cssText=`left:${p}px;width:${W-2*p}px`;let html='',last;B.forEach((b,i)=>{const y=b.y||(b.now?'Now':'');if(y&&y!=last&&!(W<500&&y=='Now')){html+=`<span style="left:${p+(i+.5)*step+(y=='Now'?-8:14)}px">${y}</span>`;last=y}});$('#years').innerHTML=html;kick()}
// ---- state
let cur=0,tgt=0,form=0,reading=-1,preview=-1,mx=0,my=0,ox=0,oy=0,t0=performance.now(),run=false,last=0,selv=B.length-1,sel=B.length-1,rd=0,boot=0,pdim=1;
const pos=()=>{const y=scrollY;for(let i=0;i<secs.length;i++){const a=secs[i].offsetTop,b=i+1<secs.length?secs[i+1].offsetTop:document.documentElement.scrollHeight;if(y<b)return i+clamp((y-a)/(b-a))}return secs.length-1};
function showBook(i){sel=clamp(i,0,B.length-1);const b=B[sel];$('#books h2').textContent=b.t;$('#books .a').textContent=b.a+(b.now?', reading now':b.d?', '+new Date(b.d+'T12:00').toLocaleDateString('en',{month:'long',year:'numeric'}):', date not noted');$('#books .b').textContent=b.b;$('#scrub').value=sel;$('#scrub').setAttribute('aria-valuetext',`${b.t}, ${b.a}`);kick()}
const snap=i=>{if(!subj)return i;let best=i,d=1e9;B.forEach((b,j)=>{if(b.s==subj&&Math.abs(j-i)<d){d=Math.abs(j-i);best=j}});return best};
const scr=$('#scrub');scr.oninput=()=>showBook(snap(+scr.value));scr.addEventListener('pointermove',e=>{if(e.pointerType=='mouse'&&!e.buttons){const r=scr.getBoundingClientRect();showBook(snap(Math.floor((e.clientX-r.left)/r.width*B.length)))}});scr.addEventListener('pointerdown',e=>{const r=scr.getBoundingClientRect();const f=x=>showBook(snap(Math.floor((x.clientX-r.left)/r.width*B.length)));f(e);const mv=x=>f(x),up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)};addEventListener('pointermove',mv);addEventListener('pointerup',up)});
scr.addEventListener('keydown',e=>{if(!subj||!/Arrow/.test(e.key))return;e.preventDefault();const d=/Right|Up/.test(e.key)?1:-1;let j=sel+d;while(B[j]&&B[j].s!=subj)j+=d;if(B[j])showBook(j)});
$('#books .bot').onclick=e=>{const b=e.target.closest('[data-s]');if(b){subj=b.dataset.s;$$('#books [data-s]').forEach(x=>x.setAttribute('aria-pressed',x==b));paint();showBook(snap(sel))}};
const lock=v=>document.body.classList.toggle('lock',v);
const listb=()=>{const q=$('#bq').value.toLowerCase().trim();$('#blist ol').innerHTML=B.map((b,i)=>[b,i]).reverse().filter(([b])=>!q||[b.t,b.a,D.subjects[b.s],b.y].join(' ').toLowerCase().includes(q)).map(([b,i])=>`<li><button data-b="${i}">${esc(b.t)}<span>${esc(b.a)}</span><span>${b.now?'Now':b.y||''}</span></button></li>`).join('')||'<li><p>No book matches.</p></li>'};
$('#bl').onclick=()=>{$('#blist').hidden=false;lock(true);listb();$('#bq').focus()};$('#bq').oninput=listb;const closeB=()=>{$('#blist').hidden=true;lock(false);$('#bl').focus()};$('#bx').onclick=closeB;$('#blist ol').onclick=e=>{const b=e.target.closest('[data-b]');if(b){closeB();showBook(+b.dataset.b)}};
const menu=v=>{$('#menu').hidden=!v;$('#all').setAttribute('aria-expanded',v);document.body.classList.toggle('menu',v);lock(v);preview=v?preview:-1;if(v)$('#menu button').focus();kick()};
$('#all').onclick=()=>menu($('#menu').hidden);$('#mx').onclick=()=>menu(false);for(const ev of['pointerover','focusin'])$('#menu').addEventListener(ev,e=>{const b=e.target.closest('[data-e]');if(b){preview=+b.dataset.e;kick()}});
function open(i){const e=E[i],r=$('#read');reading=i;$('h1',r).textContent=e.title;$('.lead',r).textContent=e.desc;$('.meta',r).textContent=`${e.theme}, ${e.when}, ${e.min} min`;$('.text',r).innerHTML=e.html;$('#rn').textContent='Next: '+E[(i+1)%9].title;r.hidden=false;r.scrollTop=0;r.classList.remove('in-a');void r.offsetWidth;r.classList.add('in-a');document.body.classList.add('reading');lock(true);U.prog.value=0;if(!$('.mask'))r.insertAdjacentHTML('afterbegin','<div class="mask" style="display:none"></div>');history.replaceState(null,'','#'+e.id);r.focus({preventScroll:true});kick()}
function close(){if(reading<0)return;const i=reading;reading=-1;$('#read').hidden=true;document.body.classList.remove('reading');lock(false);document.getElementById(E[i].id).scrollIntoView({behavior:'instant'});$(`#film [data-e="${i}"]`).focus({preventScroll:true});kick()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b){const i=+b.dataset.e;if(!$('#menu').hidden){menu(false);document.getElementById(E[i].id).scrollIntoView({behavior:'instant'})}open(i)}const a=e.target.closest('.text a[href^="#"]');if(a){const i=E.findIndex(x=>'#'+x.id==a.getAttribute('href'));if(i>=0){e.preventDefault();open(i)}}});
$('#rx').onclick=close;$('#rn').onclick=()=>open((reading+1)%9);addEventListener('keydown',e=>{if(e.key=='Escape'){if(reading>=0)close();else if(!$('#menu').hidden)menu(false);else if(!$('#blist').hidden)closeB()}});
$('#read').addEventListener('scroll',e=>{const r=e.target;U.prog.value=r.scrollTop/Math.max(1,r.scrollHeight-r.clientHeight);kick()},{passive:true});
addEventListener('scroll',()=>kick(),{passive:true});addEventListener('pointermove',e=>{mx=e.clientX/W*2-1;my=e.clientY/H*2-1});addEventListener('resize',size);document.addEventListener('visibilitychange',()=>kick());
function kick(){if(!run&&!document.hidden){run=true;last=performance.now();requestAnimationFrame(frame)}}
let shown=-1,slow=0;
function frame(n){const dt=Math.min(.05,(n-last)/1000),raw=n-last;last=n;const k=x=>calm?1:1-Math.exp(-dt*x),time=calm?3:(n-t0)/1000;
 tgt=pos();const i=Math.round(tgt),f=Math.abs(tgt-i);secs.forEach((s,j)=>{const d=Math.abs(tgt-j);if(d<1.1)s.style.setProperty('--o',(1-sm(.12,.42,d)).toFixed(3))});$$('#rail a').forEach((a,j)=>a.classList.toggle('on',j==i));
 if(R){let id=clamp(i,0,9);if(preview>=0)id=preview+1;if(reading>=0)id=reading+1;
  const bk=sm(9.5,9.9,tgt)*(1-sm(10.1,10.6,tgt))*(reading<0&&preview<0?1:0);U.books.value+=(bk-U.books.value)*k(6);boot=calm?1:sm(1.1,2.9,time);
  let want=(1-sm(.1,.46,f))*boot;if(i>=10&&preview<0&&reading<0)want=0;if(reading>=0)want=0;if(shown!=id&&form>.04)want=0;else if(shown!=id){shown=id;U.seed.value=id;form=Math.min(form,.04)}
  form+=(want-form)*k(shown==id&&want>form?3.4:7.5);U.form.value=form;
  rd+=((reading>=0?1:0)-rd)*k(4.5);U.mid.value=.5+(.5-52/H)*rd;U.gain.value=1-.42*rd+(boot<1?.5*(1-boot):0);U.read.value=rd;pdim+=((i==11&&reading<0&&preview<0?.0:1)-pdim)*k(5);U.dim.value=pdim;
  if(form>.01||want){const nm=names[shown],o=obj[nm]??=(()=>{const x=make[nm]();scene.add(x);return x})();for(const q in obj)obj[q].visible=q==nm;const u=o.userData;ox+=(mx-ox)*k(3);oy+=(my-oy)*k(3);u.parts?.(time);o.rotation.y=(u.spin?time*u.spin*2:Math.sin(time*.35)*(u.sway??.1))+ox*.35+(tgt-i)*1.2;o.rotation.x=(u.tilt??0)+oy*.12;const sc=(u.size??1)*(nm=='rio'?1:.76)*Math.min(1,W/H*(nm=='rio'?1:1.18));o.scale.setScalar(sc*(nm=='rio'&&W<H?1.7:W<H?1.28:1));o.position.y=nm=='rio'?(W<H?.5:.5):W<H?.72:.86;o.position.x=preview>=0&&W>900?1.7:0;R.setRenderTarget(rt);R.setClearColor(0,1);R.render(scene,cam);R.setRenderTarget(null)}
  selv+=(sel-selv)*k(16);U.sel.value=Math.abs(selv-sel)<.02?sel:selv;U.time.value=time;R.render(post,pc);
  if(raw>30&&raw<300)slow++;else slow=Math.max(0,slow-.5);if(slow>50&&dpr>1){dpr=Math.max(1,dpr*.75);slow=0;size()}}
 if(!calm&&!document.hidden&&(i<11||reading>=0||preview>=0||pdim>.01))requestAnimationFrame(frame);else run=false}
await document.fonts.load('700 40px Archivo').catch(()=>{});size();showBook(B.length-1);
const hs=location.hash.slice(1);if(hs&&document.getElementById(hs)){document.getElementById(hs).scrollIntoView({behavior:'instant'})}
document.documentElement.dataset.ready=1;window.__x={open,close,showBook,menu,go:i=>secs[i].scrollIntoView({behavior:'instant'}),U};
