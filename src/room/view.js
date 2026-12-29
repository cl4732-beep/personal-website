// What is outside the window: five painted places, each re-lit for any hour, with a tunnel between them.
import * as THREE from 'three';
export const PLACES = ['rio', 'saopaulo', 'singapore', 'newyork', 'paris'];
// light each painting was made in, how much of it is lamplit, and where city lights may appear at night
const NATIVE = {
  rio: [[1, 0.98, 0.93], 0, 0.2, 0.42],
  saopaulo: [[0.96, 0.92, 0.96], 0, 0.2, 0.62],
  singapore: [[0.95, 0.86, 0.8], 0, 0.24, 0.56],
  newyork: [[0.66, 0.52, 0.7], 1, 0, 0],
  paris: [[0.5, 0.5, 0.76], 1, 0, 0],
};
const V = (a) => new THREE.Vector3(...a),
  hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const STOPS = [
  // hour, light on things, sky top, middle, low
  [0, [1.04, 1, 0.94], '#5fa9d6', '#b4dbe4', '#f6e3c4'],
  [0.3, [1.08, 0.86, 0.64], '#6f94bd', '#f1c796', '#fa9f63'],
  [0.55, [0.66, 0.54, 0.74], '#2a3975', '#a3668f', '#f28d62'],
  [0.82, [0.4, 0.42, 0.6], '#0c1433', '#1f2d60', '#4b4c86'],
  [1, [0.34, 0.37, 0.54], '#080e26', '#152148', '#363a6c'],
].map(([t, l, ...s]) => [t, l, ...s.map(hex)]);
export function hour(t) {
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i++;
  const a = STOPS[i],
    b = STOPS[i + 1],
    k = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return [1, 2, 3, 4].map((j) => a[j].map((v, n) => v + (b[j][n] - v) * k));
}
const frag = `varying vec2 u;uniform sampler2D a,b,c,d;uniform float t,gust,w,k,asp,tun,side,v,lit,night,on;uniform vec2 band;uniform vec3 il0,il1,s0,s1,s2;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float X(float W,float x){float vw=asp*900./W;return k*(1.-vw)+x*vw;}
vec4 L(sampler2D s,float W,vec2 p,float bl){float x=X(W,p.x);
 // only the way from one city to another is blurred; standing still, one look is the same as five
 if(bl<=0.)return texture2D(s,vec2(x,p.y));vec4 q=vec4(0.);for(int i=0;i<5;i++){vec4 e=texture2D(s,vec2(x+(float(i)-2.)*bl,p.y));e.rgb*=e.a;q+=e;}q/=5.;return vec4(q.rgb/max(q.a,.001),q.a);}
vec3 relight(vec3 c,float lamps){vec3 up=il1/il0,r=c*up;float far=smoothstep(1.25,2.2,max(up.r,max(up.g,up.b))),m=max(r.r,max(r.g,r.b)),over=max(0.,m-.58);r=mix(r,mix(r*(.58+.34*(1.-exp(-over/.34)))/max(m,.58),vec3(dot(r,vec3(.35,.5,.15)))*(.58+.34*(1.-exp(-over/.34)))/max(m,.58),min(.55,.18+over*.35)),far*step(.58,m));r=mix(r,mix(vec3(dot(r,vec3(.3,.55,.15))),r,.86),far);float g=lit*lamps*smoothstep(.86,.96,c.r)*smoothstep(.58,.72,c.g)*smoothstep(.16,.32,c.r-c.b);return mix(r,mix(vec3(.62,.68,.74)*il1,c*1.05,night),g);}
vec3 city(vec3 c,vec2 p,float W){if(lit>.5)return c;vec2 q=vec2(X(W,p.x)*W/15.,p.y*900./19.),i=floor(q),f=fract(q)-.5;float m=step(.74,h(i))*smoothstep(.34,.16,max(abs(f.x)*1.2,abs(f.y)))*smoothstep(band.x,band.x+.03,p.y)*smoothstep(band.y,band.y-.08,p.y);return mix(c,mix(vec3(1.,.72,.38),vec3(1.,.9,.62),h(i+7.)),m*night*.92);}
void main(){vec2 p=u;float g=.5+.5*sin(t*.9)*sin(t*.37+1.);float am=.12+w*(.6+.3*g);
 vec2 sp=vec2(X(1300.,p.x),p.y);vec3 s=texture2D(a,sp).rgb,m0=textureLod(a,sp,6.5).rgb;float y=clamp((1.-p.y)/.72,0.,1.);
 vec3 sky=y<.55?mix(s0,s1,y/.55):mix(s1,s2,(y-.55)/.45);vec3 det=s-m0;vec3 o=sky+det*mix(1.05,.62,night);
 vec2 sc=vec2(sp.x*1300.,p.y*900.)/9.,si=floor(sc),sf=fract(sc)-.5;o+=night*step(.984,h(si))*smoothstep(.3,.05,length(sf))*smoothstep(.5,.8,p.y)*vec3(1.,.95,.8)*(.6+.4*sin(t*2.+h(si)*40.));
 vec4 f=L(b,1700.,p,0.);o=mix(o,city(relight(f.rgb,1.),p,1700.),f.a);
 float wt=smoothstep(.31,.0,p.y);vec4 m=L(c,2400.,p+vec2((n(vec2(p.x*24.+k*60.,p.y*90.-t*1.6))-.5)*.011*wt*(.5+am),0.),0.);o=mix(o,city(relight(m.rgb,1.),p,2400.),m.a);
 float hg=smoothstep(.12,.62,p.y);float wv=n(vec2(p.x*3.+k*14.-gust,p.y*2.4))-.5,fl=n(vec2(p.x*26.+k*110.,p.y*26.+t*3.))-.5;
 vec4 r=L(d,3400.,p+vec2(wv*.055+fl*.007,fl*.004)*hg*am,v*.004);o=mix(o,relight(r.rgb,.6),r.a);
 // tunnel: brick courses sliding past, a lamp every so often
 vec2 bq=vec2(p.x*7.*asp+side*60.,p.y*26.);bq.x+=mod(floor(bq.y),2.)*.5;vec2 bf=fract(bq);float br=smoothstep(0.,.06,bf.x)*smoothstep(0.,.12,bf.y);
 vec3 tc=mix(vec3(.035,.035,.055),vec3(.115,.09,.095)*(.7+.6*h(floor(bq))),br);float lx=fract(side*5.+p.x*asp*.55)-.5;tc+=vec3(1.,.72,.38)*(exp(-(lx*lx*60.+pow(p.y-.72,2.)*30.))*.75+exp(-(lx*lx*900.+pow(p.y-.72,2.)*500.))*1.2);
 float x0=1.-tun*2.2,x1=2.2-tun*2.2;o=mix(o,tc,step(x0,p.x)*step(p.x,x1)*step(.001,tun)*step(tun,.999));
 float e=smoothstep(.0,.35,p.x+p.y*.6-.45)*smoothstep(.62,.36,p.x+p.y*.6-.45);o+=e*.03;
 gl_FragColor=vec4(clamp(o,0.,1.)*on+s1*.5*(1.-on),1.);}`;
export function createView(R, asp, calm, loaded = () => {}) {
  const blank = new THREE.DataTexture(
    new Uint8Array([90, 110, 130, 255]),
    1,
    1,
  );
  blank.needsUpdate = true;
  const val = (v) => ({ value: v });
  const U = {
    a: val(blank),
    b: val(blank),
    c: val(blank),
    d: val(blank),
    t: val(0),
    gust: val(0),
    w: val(0),
    k: val(0.3),
    asp: val(asp),
    tun: val(0),
    side: val(0),
    v: val(0),
    lit: val(0),
    night: val(0),
    on: val(0),
    band: val(new THREE.Vector2()),
    il0: val(V([1, 1, 1])),
    il1: val(V([1, 1, 1])),
    s0: val(V([0, 0, 0])),
    s1: val(V([0, 0, 0])),
    s2: val(V([0, 0, 0])),
  };
  const sc = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  sc.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: U,
        depthTest: false,
        toneMapped: false,
        vertexShader:
          'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: frag,
      }),
    ),
  );
  const rt = new THREE.WebGLRenderTarget(1100, Math.round(1100 / asp), {
    depthBuffer: false,
  });
  rt.texture.generateMipmaps = true;
  rt.texture.minFilter = THREE.LinearMipmapLinearFilter;
  const ld = new THREE.TextureLoader(),
    tx = {};
  const get = (p) =>
    (tx[p] ??= (() => {
      const o = { t: [blank, blank, blank, blank], n: 0 };
      ['sky', 'far', 'mid', 'near'].forEach((l, i) =>
        ld.load(
          `/room/${p}-${l}.webp`,
          (t) => {
            t.generateMipmaps = true;
            t.minFilter = THREE.LinearMipmapLinearFilter;
            t.anisotropy = 4;
            R.initTexture(t);
            o.t[i] = t;
            o.n++;
            loaded();
          },
          undefined,
          () => o.n++,
        ),
      );
      return o;
    })());
  let at = 0,
    next = null,
    trip = 0,
    k = 0.3,
    dir = 1,
    wind = 0,
    spd = 0,
    T = 0.2;
  const api = {
    rt,
    U,
    place: 0,
    dark: 0,
    wind: 0,
    breeze: 0,
    to(i) {
      if (i === (next ?? at)) return;
      get(PLACES[i]);
      api.place = i;
      if (calm()) {
        at = i;
        k = 0.3;
        return;
      }
      next = i;
      if (!trip) trip = 0.0001;
    },
    jump(i) {
      at = i;
      next = null;
      trip = 0;
      api.place = i;
      get(PLACES[i]);
    },
    hour(t) {
      T = t;
      const [l, a, b, c] = hour(t);
      U.il1.value.set(...l);
      U.s0.value.set(...a);
      U.s1.value.set(...b);
      U.s2.value.set(...c);
      U.night.value = Math.min(1, Math.max(0, (t - 0.45) / 0.3));
    },
    busy: () => trip > 0,
    /** The painting of this stop is loaded. */
    ready: () => get(PLACES[next ?? at]).n >= 4,
    /** Show the painting at once, without its fade-in. */
    show: () => (U.on.value = 1),
    // look: pointer parallax from -1 to 1. `paint`: false lets the time pass without painting
    draw(n, dt, look = 0, paint = true) {
      const ss = (a, b, v) => {
        v = Math.min(1, Math.max(0, (v - a) / (b - a)));
        return v * v * (3 - 2 * v);
      };
      if (trip > 0) {
        const wait = trip > 1.05 && next != null && get(PLACES[next]).n < 4;
        if (!wait) trip += dt;
        const p = trip; // 0-1.0 gather speed, 1.0-1.9 tunnel, then arrive
        if (p < 1.45) {
          spd = ss(0, 1.1, p) * 0.62;
        } else spd = 0.62 * (1 - ss(1.5, 3.1, p));
        if (p >= 1.45 && next != null) {
          at = next;
          next = null;
          k = 0.04;
        }
        U.tun.value =
          ss(0.85, 2.05, p) <= 0 ? 0 : Math.min(0.999, (p - 0.85) / 1.2);
        if (p >= 2.05) U.tun.value = 0;
        api.dark = ss(0.85, 1.2, p) * (1 - ss(1.7, 2.1, p));
        if (p > 3.1) {
          trip = 0;
          spd = 0;
          dir = 1;
        }
      } else {
        spd += (0.0045 * dir - spd) * Math.min(1, dt * 2);
        if (k > 0.9) dir = -1;
        if (k < 0.12) dir = 1;
        api.dark = 0;
      }
      if (!calm()) k = Math.min(0.97, Math.max(0.03, k + spd * dt));
      wind += (api.wind - wind) * (1 - Math.exp(-dt * (api.wind ? 2.6 : 1.4)));
      U.side.value += (0.15 + spd) * dt * 1.4;
      const p = PLACES[at],
        s = get(p),
        N = NATIVE[p];
      ['a', 'b', 'c', 'd'].forEach((q, j) => (U[q].value = s.t[j]));
      U.il0.value.set(...N[0]);
      U.lit.value = N[1];
      U.band.value.set(N[2], N[3]);
      U.on.value +=
        ((s.n >= 4 ? 1 : 0) - U.on.value) * (calm() ? 1 : Math.min(1, dt * 4));
      U.k.value = Math.min(0.98, Math.max(0.02, k + look * 0.012));
      U.t.value = calm() ? 2 : n;
      U.w.value = calm() ? 0 : Math.min(1.2, wind + Math.abs(spd) * 1.6);
      api.breeze = U.w.value;
      /* added up frame by frame, so a change of wind never makes the leaves jump */ U.gust.value =
        (U.gust.value + (calm() ? 0 : dt * (1.1 + U.w.value * 1.6))) % 4096;
      U.v.value = calm()
        ? 0
        : Math.min(1, Math.max(0, Math.abs(spd) * 1.5 - 0.03));
      if (!paint) return;
      R.setRenderTarget(rt);
      R.render(sc, cam);
      R.setRenderTarget(null);
    },
  };
  get(PLACES[0]);
  return api;
}
