const D=window.SITE,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
const P=['rio','saopaulo','singapore','newyork','paris'],N={rio:'Rio de Janeiro',saopaulo:'São Paulo',singapore:'Singapore',newyork:'New York',paris:'Paris'};
// every essay is a trip through one place
const TRIP={'legibility-at-scale':3,'does-the-right-tail-require-a-different-lens':2,'holding-two-ideas-in-tension':1,'drawing-and-the-art-of-letting-go':0,'everyone-needs-a-johnny':3,'questions':2,'costco-and-framing':3,'ramp-developing-the-ess-business-model':1,'paris':4};
const E=D.essays,B=D.books,now=B.find(b=>b.now),fmt=d=>new Date(d+'T12:00').toLocaleDateString('en',{month:'long',day:'numeric',year:'numeric'});
$('#bio').textContent=D.bio.join(' ');$('#now').textContent=`Reading ${now.t} by ${now.a}.`;
$('#es').innerHTML=E.map((e,i)=>`<li><button data-e="${i}"><b>${esc(e.title)}</b><span>${esc(e.desc)}</span></button></li>`).join('');
$('#pv').innerHTML=D.prev.map(([n,d,u])=>`<li><a href="${u}">${n}<span>${d}</span></a></li>`).join('');$('#ps').innerHTML=D.places.map(([n,d])=>`<li><div>${n}<span>${d}</span></div></li>`).join('');$('#ct').innerHTML=D.links.map(([n,u])=>`<li><a href="${u}">${n}<span>${esc(u.replace(/mailto:|https:\/\/(www\.)?/g,''))}</span></a></li>`).join('');
const story=b=>D.stories.find(s=>b.t.toLowerCase().startsWith(s.title.toLowerCase())||s.title.toLowerCase().startsWith(b.t.toLowerCase()));
const years=[...new Set(B.map(b=>b.y).filter(Boolean))];let yr='';
const books=()=>{let last;$('#bk').innerHTML=B.map((b,i)=>{if(yr&&String(b.y||'')!==yr)return'';const y=b.now?'Now':b.y||'Date not noted';const h=y!==last?`<h3>${last=y}</h3>`:'';const s=story(b);return`${h?`</ol>${h}`:''}`.replace('</ol>','')+`<li class="${s?'s':''}" ${s?`data-k="${s.k}"`:''}><button class="r" aria-expanded="false" data-b="${i}"><i>${esc(b.t)}</i><span>${esc(b.a)}</span></button><div class="m"><div><p>${esc(b.b)}</p>${b.d?`<p>Finished ${fmt(b.d)}.</p>`:''}<a href="${b.g}" target="_blank" rel="noopener">${b.g.includes('search')?'Find on Goodreads':'Goodreads'}</a></div></div></li>`}).join('')};
$('#yr').innerHTML=['',...years].map(y=>`<button data-y="${y}" aria-pressed="${!y}">${y||'All 122'}</button>`).join('');$('#yr').onclick=e=>{const b=e.target.closest('button');if(!b)return;yr=b.dataset.y;$$('#yr button').forEach(x=>x.setAttribute('aria-pressed',x==b));books();map()};books();
$('#bk').onclick=e=>{const r=e.target.closest('.r');if(!r)return;const li=r.parentElement,o=!li.classList.contains('o');$$('#bk .o').forEach(x=>{x.classList.remove('o');$('.r',x).setAttribute('aria-expanded',false)});li.classList.toggle('o',o);r.setAttribute('aria-expanded',o);tale(o?li.dataset.k:null);setTimeout(map,480)};
const tale=k=>{const t=$('#tale');t.classList.toggle('on',!!k);if(k)t.style.backgroundImage=`url(story/${k}.webp)`};
$('#bk').addEventListener('pointerover',e=>{if(e.pointerType!='mouse')return;const l=e.target.closest('li');tale(l?.dataset.k||$('#bk .o')?.dataset.k)});$('#bk').addEventListener('pointerleave',()=>tale($('#bk .o')?.dataset.k));
// ---- the journey: scroll position to a place and a distance along it
let anchors=[],pos=0,to=0,trip=-1,homeY=0;
function map(){const y=id=>$(id).offsetTop,H=innerHeight,max=document.documentElement.scrollHeight-H;const w=y('#writing'),b=y('#books'),c=y('#contact'),m=(w+b)/2,bm=b+(c-b)*.52;anchors=[0,w-H*.45,m+H*.1,b-H*.35+(bm-b)*.35,Math.min(c-H*.5,max-10),max].map((v,i,a)=>v);for(let i=1;i<6;i++)anchors[i]=Math.max(anchors[i],anchors[i-1]+40);kick()}
function target(){if(trip>=0){const r=document.documentElement;return trip+.04+.92*cl(scrollY/Math.max(1,r.scrollHeight-innerHeight))}const y=scrollY;let i=0;while(i<4&&y>=anchors[i+1])i++;return cl(i+cl((y-anchors[i])/(anchors[i+1]-anchors[i])),0,4.98)}
const label=()=>{const i=Math.min(4,Math.floor(pos)),t=pos-i;$('#pl').textContent=N[P[i]];$('#wh').textContent=trip>=0?(t<.25?'Setting off':t<.7?'Under way':t<.93?'Nearly there':'Arrived'):['Morning','Midday','Late afternoon','Dusk','Night'][i]};
// ---- the window
let draw=()=>false,run=false,last=0;const kick=()=>{to=target();if(!run&&!document.hidden){run=true;last=performance.now();requestAnimationFrame(frame)}};
let wind=.0,wto=0,gust=0;const glass=$('.glass');glass.addEventListener('pointerenter',()=>{wto=1;kick()});glass.addEventListener('pointerleave',()=>wto=0);glass.addEventListener('pointerdown',()=>{wto=1;setTimeout(()=>wto=0,900);kick()});
let vel=0,lab='';function frame(n){const dt=Math.min(.05,(n-last)/1000);last=n;to=target();const o=pos;pos+=(to-pos)*(calm?1:1-Math.exp(-dt*3.4));vel+=(Math.abs(pos-o)/Math.max(dt,.001)-vel)*Math.min(1,dt*4);wind+=((wto?1:0)-wind)*(1-Math.exp(-dt*(wto?5:1.9)));const l=label();const live=draw(n/1000,dt);if((live||Math.abs(to-pos)>.0005)&&!document.hidden)requestAnimationFrame(frame);else run=false}
addEventListener('scroll',kick,{passive:true});document.addEventListener('visibilitychange',kick);
(async()=>{const T=await import('three');const cv=$('#v');let R;try{R=new T.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'})}catch{cv.remove();$('#still').hidden=false;return}
 R.outputColorSpace=T.LinearSRGBColorSpace;const sc=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);const ld=new T.TextureLoader(),blank=new T.DataTexture(new Uint8Array([20,24,38,255]),1,1);blank.needsUpdate=true;const tx={};
 const get=p=>tx[p]??=(()=>{const o={t:[blank,blank,blank,blank],n:0};['sky','far','mid','near'].forEach((l,i)=>ld.load(`art/${p}-${l}.webp`,t=>{t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;R.initTexture(t);o.t[i]=t;o.n++;kick()}));return o})();
 const U={a:{value:blank},b:{value:blank},c:{value:blank},d:{value:blank},t:{value:0},w:{value:0},k:{value:0},asp:{value:1},tun:{value:0},bob:{value:0},tint:{value:new T.Vector3(1,1,1)},on:{value:0},v:{value:0},side:{value:0}};
 sc.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 u;uniform sampler2D a,b,c,d;uniform float t,w,k,asp,tun,bob,on,v,side;uniform vec3 tint;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 vec4 L(sampler2D s,float W,vec2 p,float bl){float vw=asp*900./W;float x=k*(1.-vw)+p.x*vw;vec4 q=vec4(0.);for(int i=0;i<5;i++){vec4 e=texture2D(s,vec2(x+(float(i)-2.)*bl,p.y));e.rgb*=e.a;q+=e;}return q/5.;}
 void main(){vec2 p=u;float g=.5+.5*sin(t*.9)*sin(t*.37+1.);float am=.12+w*(1.+.6*g);
  vec2 q=p;q.x+=k*.0;vec4 o=L(a,1300.,p+vec2(sin(p.y*7.+t*.3)*.0015,0.),0.);
  vec4 f=L(b,1700.,p+vec2(0.,bob*.0012),0.);o=mix(o,vec4(f.rgb/max(f.a,.001),1.),f.a);
  float wt=smoothstep(.31,.0,p.y);vec4 m=L(c,2400.,p+vec2((n(vec2(p.x*24.+k*60.,p.y*90.-t*1.6))-.5)*.011*wt*(.5+am),bob*.0022),0.);o=mix(o,vec4(m.rgb/max(m.a,.001),1.),m.a);
  float hgt=smoothstep(.12,.62,p.y);float wv=n(vec2(p.x*3.+k*14.-t*(1.1+w*1.6),p.y*2.4))-.5;float fl=n(vec2(p.x*26.+k*110.,p.y*26.+t*3.))-.5;vec2 sw=vec2(wv*.055+fl*.011,fl*.006)*hgt*am;
  vec4 r=L(d,3400.,p+sw+vec2(0.,bob*.005),v*.0022);o=mix(o,vec4(r.rgb/max(r.a,.001),1.),r.a);
  vec3 col=o.rgb*tint;
  // the tunnel between two places: brick courses sliding past, lamps every so often
  float e=side*3.+p.x;float edge=smoothstep(0.,.03,tun-(1.-p.x)*.0);vec2 bq=vec2(p.x*7.*asp+k*0.+side*60.,p.y*26.);bq.x+=mod(floor(bq.y),2.)*.5;vec2 bf=fract(bq);float br=smoothstep(.0,.06,bf.x)*smoothstep(0.,.12,bf.y);vec3 tc=mix(vec3(.035,.035,.055),vec3(.115,.09,.095)*(.7+.6*h(floor(bq))),br);float lx=fract(side*5.+p.x*asp*.55)-.5;tc+=vec3(1.,.72,.38)*(exp(-(lx*lx*60.+pow(p.y-.72,2.)*30.))*.75+exp(-(lx*lx*900.+pow(p.y-.72,2.)*500.))*1.2);
  float x0=1.-tun*2.2,x1=2.2-tun*2.2+0.;float in_=step(x0,p.x)*step(p.x,x1);float rim=(1.-smoothstep(0.,.05,abs(p.x-x0)))+(1.-smoothstep(0.,.05,abs(p.x-x1)));col=mix(col,tc,in_);col*=1.-.55*rim*step(.001,tun)*step(tun,.999);
  float gl=smoothstep(.0,.35,p.x+p.y*.6-.45)*smoothstep(.62,.36,p.x+p.y*.6-.45);col+=gl*.035;gl_FragColor=vec4(col*on+vec3(.09,.1,.15)*(1.-on),1.);}`})));
 const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,1.75));R.setSize(w,h,false);U.asp.value=w/h;map()};
 let on=0,shown=null;draw=(t,dt)=>{const TW=.05;let i=Math.min(4,Math.floor(pos)),f=pos-i;let tun=0,pl=i;if(trip<0){if(f>1-TW&&i<4)tun=(f-(1-TW))/(2*TW);else if(f<TW&&i>0)tun=.5+f/(2*TW)}
  const p=P[pl],s=get(p);if(P[i+1]&&f>.35)get(P[i+1]);if(P[i-1]&&f<.4&&trip<0)get(P[i-1]);['a','b','c','d'].forEach((n,j)=>U[n].value=s.t[j]);on+=((s.n==4?1:0)-on)*(calm?1:Math.min(1,dt*5));U.on.value=on;U.k.value=.03+.94*f;U.tun.value=calm?0:tun;U.side.value=pos*2;U.t.value=calm?2:t;U.w.value=calm?0:cl(wind+vel*.5,0,1.2);U.v.value=calm?0:cl(vel*1.4-.08,0,1.6);U.bob.value=calm?0:Math.sin(t*9)*cl(vel*3)*1.2;
  if(trip>=0){const k=f;U.tint.value.set(1+.05*sm(.3,.7,k)-.2*sm(.7,1,k),1-.03*sm(.3,.7,k)-.2*sm(.7,1,k),1-.12*sm(.3,.7,k)-.02*sm(.7,1,k))}else U.tint.value.set(1,1,1);R.render(sc,cam);return!calm};
 new ResizeObserver(size).observe(cv);size();window.__ready2=1})();
// ---- reading
function open(i,push=1){const e=E[i],r=$('#read');if(trip<0)homeY=scrollY;$('#home').hidden=true;r.hidden=false;$('h1',r).textContent=e.title;$('.lead',r).textContent=e.desc;$('.meta',r).textContent=`${e.when}, ${e.min} min`;$('.text',r).innerHTML=e.html;$('#nx').textContent='Next: '+E[(i+1)%9].title;trip=TRIP[e.id];cur=i;scrollTo(0,0);r.classList.remove('in');void r.offsetWidth;r.classList.add('in');pos=trip+.04;tale(null);r.focus({preventScroll:true});if(push)history.pushState({e:i},'','#'+e.id);kick()}
let cur=0;function close(push=1){$('#read').hidden=true;$('#home').hidden=false;trip=-1;map();scrollTo(0,homeY);pos=target();$(`[data-e="${cur}"]`).focus({preventScroll:true});if(push)history.pushState({},'',location.pathname+location.search);kick()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-e]');if(b)open(+b.dataset.e);const t=e.target.closest('.text a[href^="#"]');if(t){const i=E.findIndex(x=>'#'+x.id==t.getAttribute('href'));if(i>=0){e.preventDefault();open(i)}}});$('#x').onclick=()=>close();$('#nx').onclick=()=>open((cur+1)%9);addEventListener('keydown',e=>{if(e.key=='Escape'&&trip>=0)close()});
addEventListener('popstate',()=>{const i=E.findIndex(e=>'#'+e.id==location.hash);if(i>=0)open(i,0);else if(trip>=0)close(0)});
map();addEventListener('resize',map);document.fonts.ready.then(map);{const i=E.findIndex(e=>'#'+e.id==location.hash);if(i>=0)open(i,0)}
document.documentElement.dataset.ready=1;window.__x={open,close,at:v=>{const i=Math.floor(v);scrollTo(0,anchors[i]+(anchors[i+1]-anchors[i])*(v-i))}};
