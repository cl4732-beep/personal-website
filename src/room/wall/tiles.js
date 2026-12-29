// A wall of glazed tiles that is painted while you watch.
// Every mark is one bent stroke with its own width, its own four amounts of pigment and its own moment. The graphics
// card lays only the part each brush has reached since the last frame. Glaze adds up, so the light colours go down first.
/** What the painting covers, and how finely: pixels in a metre. */
const AREA = { x: 1.78, y: 0, w: 2, h: 2.35, ppm: 1000 };
export function createTiles(room, RECT = AREA) {
  let bank, bin; // the strokes arrive later than the tiles
  const T = room.THREE,
    R = room.R,
    scene = room.sleeves[0].parent,
    wall = scene.children.find((m) => m.geometry?.parameters?.width == 13),
    most = R.capabilities.maxTextureSize,
    sharp = Math.min(3, R.getPixelRatio()),
    ppm = RECT.ppm
      ? Math.min(RECT.ppm, most / Math.max(RECT.w, RECT.h))
      : Math.min(
          384,
          most / Math.max(RECT.w, RECT.h),
          Math.max(230, sharp * 215),
        ); // pixels per metre: what the screen can show from across the room
  const rt = (w, h, mip = true) =>
    new T.WebGLRenderTarget(Math.round(w), Math.round(h), {
      type: T.HalfFloatType,
      depthBuffer: false,
      minFilter: mip ? T.LinearMipmapLinearFilter : T.LinearFilter,
      generateMipmaps: mip,
      anisotropy: mip ? 4 : 1,
    });
  const ink = rt(RECT.w * ppm, RECT.h * ppm),
    wet = rt(RECT.w * 90, RECT.h * 90, false);
  let close = null; // a second, much sharper sheet, for the painting someone has walked up to
  const v4 = (r) => new T.Vector4(r.x, r.y, r.w, r.h);
  const U = {
    ink: { value: ink.texture },
    wet: { value: wet.texture },
    rect: { value: v4(RECT) },
    sheet: { value: ink.texture },
    nrect: { value: new T.Vector4(0, 0, 1, 1) },
    nk: { value: 0 },
    hue: { value: 1 },
    lift: { value: 0.85 },
    load: { value: 1.42 },
    grain: { value: 0.0026 },
    // the living layer: whoever is moving in the wall, redrawn twelve times a second
    actor: { value: null },
    guest: { value: null },
    grect: { value: new T.Vector4(0, 0, 1, 1) },
    gpart: { value: new T.Vector3(1, 1, 0) },
    loft: { value: null },
    lrect: { value: new T.Vector4(0, 0, 1, 1) },
    prect: { value: new T.Vector4(0, 0, 1, 1) },
    atlas: { value: new T.Vector4(1, 1, 0, 9) },
    arect: { value: new T.Vector4(0, 0, 1, 1) },
    ghost: { value: null },
    gone: { value: 0 },
    veil: { value: 0 },
    edge: { value: 1 },
    hole: { value: new T.Vector4(0, 0, 0, 0) },
    fog: { value: new T.Vector4(0, 0, 0.1, 0) },
    knock: { value: new T.Vector4(0, 0, 0, 0) },
    keys: { value: null },
    kat: { value: new T.Vector4(0, 0, 1, 1) },
    him: { value: null },
    hrect: { value: new T.Vector4(0, 0, 1, 1) },
    hisk: { value: 0 },
  };
  const M = new T.MeshStandardMaterial({ color: '#fff', roughness: 0.16 });
  M.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vW;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xy;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vW;uniform sampler2D ink,wet,sheet;uniform vec4 rect,nrect;uniform float nk,hue,grain,load,gone,lift,veil,edge;uniform sampler2D actor,ghost;uniform vec4 arect,hole,fog,knock,lrect,prect,atlas;uniform sampler2D loft,keys,him,guest;uniform vec4 grect;uniform vec3 gpart;uniform vec4 kat,hrect;uniform float hisk;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float inside(vec2 q){vec2 a=abs(q-.5);return smoothstep(.5,.485,max(a.x,a.y));}
vec4 paintAt(vec2 p){vec2 q=(p-rect.xy)/rect.zw,n=(p-nrect.xy)/nrect.zw;vec4 c=texture2D(ink,q)*inside(q);float k=nk*inside(n);if(k>0.)c=mix(c,texture2D(sheet,n),k);
 vec2 a=(p-arect.xy)/arect.zw;float g=inside(a);if(gone>0.){float s=texture2D(ghost,a).a*g,e=textureLod(ghost,a,2.3).a*g;c*=1.-smoothstep(.1,.5,s)*gone;c.r+=gone*edge*.62*smoothstep(.12,.5,e)*(1.-smoothstep(.5,.88,e));}
 return c;}
// the skin of the wall: where something pushes through, the tiles stretch away from it like wet clay
vec2 skinned(vec2 p,out vec2 lean,out float open){lean=vec2(0.);open=0.;if(hole.z>0.){vec2 v=(p-hole.xy)*vec2(1.,.85);float th=atan(v.y,v.x),d=length(v)*(1.+.055*sin(th*3.+hole.z*9.)+.035*sin(th*5.-hole.z*17.+1.))+1e-5,o=max(d-hole.z,0.),f=exp(-o/(.045+hole.z*.35));vec2 n=v/length(v+1e-6);open=1.-smoothstep(hole.z-.012,hole.z+.002,d);lean+=n*f*.95*(1.-open);p-=n*min(hole.z*f,d)*.92;}
 if(knock.w>0.){vec2 v=p-knock.xy;float d=length(v)+1e-5,r=knock.z,q=(d-r)/.07;lean+=v/d*sin(q*2.2)*exp(-q*q)*knock.w;}return p;}
float body(vec2 p){return dot(paintAt(p),vec4(.8,.5,.6,.6));}
float gGrout,gWet,gFog;vec2 gTilt;`,
      )
      .replace(
        '#include <map_fragment>',
        `
const float size=.15;vec2 lean;float opened;vec2 sW=skinned(vW,lean,opened);vec4 key=vec4(0.);if(hisk>0.){vec2 k0=(floor(vW/size)-kat.xy+.5)/kat.zw;if(k0.x>0.&&k0.y>0.&&k0.x<1.&&k0.y<1.)key=texture2D(keys,k0);sW-=key.xy*.005;}vec2 id=floor(sW/size),f=sW/size-id,e=min(f,1.-f)*size,rs=vec2(h1(id),h1(id+7.3));
float ed=min(e.x,e.y),px=max(fwidth(vW.x),1e-5),line=.0017;
gGrout=(1.-smoothstep(line-px*.6,line+px*.6,ed))*(1.-opened);
// each tile was painted on the bench and set by hand: under a millimetre off, here and there
vec2 q=sW+(rs-.5)*.0016;vec4 c=paintAt(q);{vec2 a=(vW-arect.xy)/arect.zw;float g=inside(a);vec4 A=texture2D(actor,a)*g;if(gone>0.){vec2 b=(q-arect.xy)/arect.zw;A*=1.-smoothstep(.1,.5,texture2D(ghost,b).a*inside(b))*gone*veil;}float halo=textureLod(actor,a,3.2).a*g;c*=1.-smoothstep(.02,.5,halo)*.8;c=c*(1.-A.a)+vec4(A.r,A.g,0.,A.b)*2.45/load;c.r+=opened*.10;}for(int lay=0;lay<2;lay++){bool pq=lay==0;vec4 qr=pq?prect:lrect;vec2 a=(vW-qr.xy)/qr.zw;float g=inside(a)*(pq?1.-smoothstep(atlas.w-.10,atlas.w-.015,vW.x+.07*vn(vW*vec2(7.,120.))):smoothstep(1.,.90,a.x+.05*vn(vW*vec2(9.,60.))));a=pq?vec2(a.x*atlas.z,atlas.y+a.y*(1.-atlas.y)):vec2(a.x,a.y*atlas.x);vec4 A=texture2D(loft,a)*g;float halo=textureLod(loft,a,3.2).a*g;c*=1.-smoothstep(.02,.5,halo)*(pq?.7:.5);c=c*(1.-A.a)+vec4(A.r,A.g,0.,A.b)*2.45/load;}if(gpart.z>0.){vec2 a=(vW-grect.xy)/grect.zw;float g=inside(a);a*=gpart.xy;vec4 A=texture2D(guest,a)*g;float halo=textureLod(guest,a,3.2).a*g;c*=1.-smoothstep(.02,.5,halo)*.8;c=c*(1.-A.a)+vec4(A.r,A.g,0.,A.b)*2.45/load;}if(hisk>0.){vec2 a=(vW-hrect.xy)/hrect.zw;c*=1.-.94*hisk*texture2D(him,a).r*inside(a);}vec2 wq=(q-rect.xy)/rect.zw;gWet=texture2D(wet,wq).r*inside(wq);
vec2 bev=smoothstep(vec2(.0085),vec2(.001),e)*sign(f-.5);
gTilt=lean+key.xy*.55+bev*(.8+key.z*1.6)*(1.-opened)+(rs-.5)*.034+(vec2(vn(vW*34.),vn(vW*34.+9.))-.5)*.02;
// up close the paint has a body: each stroke is a low ridge that catches the light
float up=smoothstep(.0034,.0011,px);if(up>0.){q=vW;float d=max(px,grain),b0=body(q);gTilt-=clamp(vec2(body(q+vec2(d,0.))-b0,body(q+vec2(0.,d))-b0)*.42,-.3,.3)*up;}
vec3 glaze=vec3(1.15,1.24,1.37)*(1.-.05*rs.x)*(1.-.04*vn(vW*7.))*(1.+dot(key.xy,vec2(-.09,.14)))*(1.-.30*max(key.z,0.)*smoothstep(.016,.0,min(f.y,1.-f.x)*size));
c*=load*(1.+.10*gWet);vec4 one=vec4(c.r+c.g*.16+c.b*.42+c.a*.52,0.,0.,0.);c=mix(one,c,hue);c.ra*=1.-.16*lift;c.ra/=1.+.16*lift*c.ra; // lift: thinner, clearer paint, most of all where it is thick
vec3 paint=exp(-(c.r*mix(vec3(4.2,2.35,.62),vec3(4.3,2.12,.42),lift)+c.g*vec3(.06,.62,3.3)+c.b*vec3(2.7,.42,1.55)+c.a*vec3(.75,2.7,1.)));
float fg=0.;if(fog.w>0.){float d=length((vW-fog.xy)*vec2(1.,1.15))/fog.z;fg=fog.w*(1.-smoothstep(.35,1.,d+(vn(vW*90.)-.5)*.35));}gFog=fg;
diffuseColor.rgb=mix(mix(glaze*paint,vec3(.70,.715,.73),gGrout*.8),vec3(1.02,1.06,1.10),fg*.72);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        'float roughnessFactor=mix(mix(mix(.17,.07,gWet),.95,gGrout),.75,gFog);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gTilt*(1.-gGrout),0.,0.)).xyz);',
      );
  };
  wall.material = M;
  wall.scale.set(1.3, 1.6, 1);
  wall.updateMatrixWorld(); // the bare wall runs past every edge of the picture

  // ---- the brush
  const SEG = 9,
    pos = [],
    idx = [];
  for (let i = 0; i <= SEG; i++) {
    pos.push(i / SEG, 1.12, 0, i / SEG, -1.12, 0);
    if (i) {
      const o = i * 2 - 2;
      idx.push(o, o + 1, o + 2, o + 2, o + 1, o + 3);
    }
  }
  const POS = new T.Float32BufferAttribute(pos, 3),
    IDX = new T.Uint16BufferAttribute(idx, 1);
  const vs = `attribute vec4 a,b,c,d;attribute vec2 e;uniform float t0,t1;varying vec4 A;varying vec4 B;varying vec4 C;
void main(){float r=d.x,L=d.y;
if(d.z>=t1||d.z+d.w<t0){gl_Position=vec4(3.,3.,3.,1.);return;}
float x=position.x*(L+2.*r)-r,t=clamp(x/L,0.,1.),s=1.-t;
vec2 p=s*s*s*a.xy+3.*s*s*t*a.zw+3.*s*t*t*b.xy+t*t*t*b.zw,g=3.*s*s*(a.zw-a.xy)+6.*s*t*(b.xy-a.zw)+3.*t*t*(b.zw-b.xy);
g=normalize(g+vec2(1e-7,0.));p+=g*(x-t*L)+vec2(-g.y,g.x)*r*position.y;
A=vec4(x,L,position.y,r);B=vec4(d.zw,e);C=c;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,0.,1.);}`,
    fs = (
      out,
    ) => `precision highp float;varying vec4 A;varying vec4 B;varying vec4 C;uniform float t0,t1;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){
float r=A.w,u=clamp((A.x+r)/(A.y+2.*r),0.,1.),v=A.z;
// a hand sets off gently and lifts away: the brush is quickest in the middle of the stroke
float g=clamp((A.x+r+r*.7*v*v)/(A.y+2.*r),0.,1.),tf=B.x+B.y*(g<.5?sqrt(g*.5):1.-sqrt((1.-g)*.5));if(tf<t0||tf>=t1)discard;
float x=A.x<0.?A.x:max(0.,A.x-A.y),line=B.w;
float w=mix(1.-.55*pow(abs(2.*u-.86),2.4),1.-.35*pow(abs(2.*u-1.),3.),line);
float n=vn(vec2(A.x/r*.8+B.z*31.,v*3.+B.z*17.)),hair=vn(vec2(A.x/r*.16+B.z*9.,v*6.5+B.z*53.)),fine=vn(vec2(A.x/r*.3+B.z*5.,v*15.+B.z*11.));
float d=length(vec2(x/r,v))/w+(n-.5)*.16,aa=max(fwidth(d),.02),m=1.-smoothstep(1.-aa*.75,1.+aa*.75,d);
float dry=smoothstep(.6,1.,u)*(1.-line);
float dens=(.72+.34*hair+.14*fine+.20*smoothstep(.5,.92,d))*mix(1.,smoothstep(.22,.62,hair*.6+fine*.4),dry*.7)*m;
if(dens<.004)discard;
${out}}`;
  const uni = { t0: { value: -1 }, t1: { value: 0 } },
    add = {
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      side: 2,
      uniforms: uni,
      vertexShader: vs,
    },
    brush = new T.ShaderMaterial({
      ...add,
      fragmentShader: fs('gl_FragColor=C*dens;'),
    }),
    damp = new T.ShaderMaterial({
      ...add,
      blendEquation: T.MaxEquation,
      fragmentShader: fs('gl_FragColor=vec4(m);'),
    }),
    fade = new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: T.CustomBlending,
      blendSrc: T.ZeroFactor,
      blendDst: T.SrcAlphaFactor,
      uniforms: { k: { value: 1 } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}',
      fragmentShader: 'uniform float k;void main(){gl_FragColor=vec4(k);}',
    });
  const stage = new T.Scene(),
    quad = new T.Scene(),
    camOf = (r) =>
      new T.OrthographicCamera(r.x, r.x + r.w, r.y + r.h, r.y, -1, 1),
    cam = camOf(RECT);
  quad.add(new T.Mesh(new T.PlaneGeometry(1, 1), fade));
  quad.children[0].frustumCulled = false;

  /** All strokes of one painting, read once: columns, in metres from its top left corner. */
  const books = {};
  function read(k) {
    if (books[k]) return books[k];
    const { o, n, w, h } = bank[k],
      c = new Int16Array(bin, o, n * 8),
      r = new Uint16Array(bin, o + n * 16, n),
      d = new Uint8Array(bin, o + n * 18, n * 4),
      l = new Uint8Array(bin, o + n * 22, n);
    return (books[k] = {
      n,
      w,
      h,
      p: (i, j) => c[j * n + i] / 8000,
      r: (i) => r[i] / 2e6,
      d: (i, j) => (d[j * n + i] / 255) * 1.6,
      l: (i) => l[i],
    });
  }
  const CH = 256;
  /** One painting on the wall. `when(i, S)` gives each stroke [start, how long]. */
  function painting(k, x, y, s, when) {
    const S = read(k),
      n = S.n,
      t = new Float32Array(n),
      u = new Float32Array(n),
      len = new Float32Array(n),
      order = Array.from({ length: n }, (_, i) => i);
    for (let i = 0; i < n; i++) {
      let q = 0,
        a = S.p(i, 0),
        b = S.p(i, 1);
      for (let j = 1; j <= 6; j++) {
        const e = j / 6,
          f = 1 - e,
          B = [f * f * f, 3 * f * f * e, 3 * f * e * e, e * e * e],
          X = B.reduce((z, w, g) => z + w * S.p(i, g * 2), 0),
          Y = B.reduce((z, w, g) => z + w * S.p(i, g * 2 + 1), 0);
        q += Math.hypot(X - a, Y - b);
        a = X;
        b = Y;
      }
      len[i] = Math.max(q, 1e-4) * s;
    }
    when(S, len, t, u);
    order.sort((a, b) => t[a] - t[b]);
    const parts = [];
    let end = 0;
    for (let g = 0; g < n; g += CH) {
      const m = Math.min(CH, n - g),
        V = new Float32Array(m * 18);
      let from = 1e9,
        to = 0;
      for (let q = 0; q < m; q++) {
        const i = order[g + q],
          l = S.l(i);
        V.set(
          [
            x + S.p(i, 0) * s,
            y - S.p(i, 1) * s,
            x + S.p(i, 2) * s,
            y - S.p(i, 3) * s,
            x + S.p(i, 4) * s,
            y - S.p(i, 5) * s,
            x + S.p(i, 6) * s,
            y - S.p(i, 7) * s,
            S.d(i, 0),
            S.d(i, 1),
            S.d(i, 2),
            S.d(i, 3),
            S.r(i) * s,
            len[i],
            t[i],
            u[i],
            (i * 0.61803) % 1,
            l > 3 ? 1 : 0,
          ],
          q * 18,
        );
        from = Math.min(from, t[i]);
        to = Math.max(to, t[i] + u[i]);
      }
      const G = new T.InstancedBufferGeometry(),
        B = new T.InstancedInterleavedBuffer(V, 18),
        at = (c, o) => new T.InterleavedBufferAttribute(B, c, o);
      G.instanceCount = m;
      G.setIndex(IDX);
      G.setAttribute('position', POS);
      G.setAttribute('a', at(4, 0));
      G.setAttribute('b', at(4, 4));
      G.setAttribute('c', at(4, 8));
      G.setAttribute('d', at(4, 12));
      G.setAttribute('e', at(2, 16));
      const o = new T.Mesh(G, brush);
      o.frustumCulled = false;
      parts.push({ o, from, to });
      end = Math.max(end, to);
    }
    return {
      k,
      x,
      y,
      w: S.w * s,
      h: S.h * s,
      s,
      parts,
      end,
      now: 0,
      wait: 0,
      rate: 1,
      on: false,
    };
  }
  const hits = (P, r) =>
    P.x < r.x + r.w && P.x + P.w > r.x && P.y > r.y && P.y - P.h < r.y + r.h;
  function lay(P, a, b, to = [ink, close?.rt], fresh = true) {
    const L = P.parts.filter((q) => q.from < b && q.to >= a);
    if (!L.length) return;
    uni.t0.value = a;
    uni.t1.value = b;
    for (const q of L) stage.add(q.o);
    for (const g of to)
      if (g && (g == ink || hits(P, close.r))) {
        for (const q of L) q.o.material = brush;
        R.setRenderTarget(g);
        R.render(stage, g == ink ? cam : close.cam);
      }
    if (fresh && b - a < 0.3) {
      for (const q of L) q.o.material = damp;
      R.setRenderTarget(wet);
      R.render(stage, cam);
    }
    for (const q of L) stage.remove(q.o);
  }
  function wipe(g, r, box) {
    const c = R.getClearColor(new T.Color()),
      a = R.getClearAlpha();
    R.setClearColor(0, 0);
    if (box) {
      const X = (v) => ((v - r.x) / r.w) * g.width,
        Y = (v) => ((v - r.y) / r.h) * g.height,
        p = 0.012;
      g.scissorTest = true;
      g.scissor.set(
        X(box.x - p),
        Y(box.y - box.h - p),
        X(box.x + box.w + p) - X(box.x - p),
        Y(box.y + p) - Y(box.y - box.h - p),
      );
    }
    R.setRenderTarget(g);
    R.clear();
    g.scissorTest = false;
    g.scissor.set(0, 0, g.width, g.height);
    R.setClearColor(c, a);
  }
  let all = [],
    fill = null;
  const auto = R.autoClear;
  const api = {
    load(k, b) {
      bank = k;
      bin = b;
    },
    painting,
    U,
    RECT,
    wall,
    read,
    get all() {
      return all;
    },
    hang(L) {
      for (const P of all) for (const q of P.parts) q.o.geometry.dispose();
      all = L;
      api.leave(true);
    },
    /** Blank tiles; every painting starts after its own wait. */
    start(done) {
      wipe(ink, RECT);
      wipe(wet, RECT);
      if (close) wipe(close.rt, close.r);
      fill = null;
      for (const P of all) {
        P.now = 0;
        P.on = !done;
        P.rate = 1;
        if (done) {
          R.autoClear = false;
          lay(P, -1, P.end + 1, undefined, false);
          R.autoClear = auto;
          P.now = P.end + 1;
        }
      }
      R.setRenderTarget(null);
    },
    /** One painting again, from bare tile. */
    again(P, rate = 1, wait = 0.5) {
      wipe(ink, RECT, P);
      if (close) wipe(close.rt, close.r, P);
      P.now = -wait * rate;
      P.was = 0;
      P.wait = 0;
      P.rate = rate;
      P.on = true;
      R.setRenderTarget(null);
    },
    finish(P) {
      for (const q of P ? [P] : all)
        if (q.on) {
          R.autoClear = false;
          lay(q, q.now < 0 ? -1 : q.now, q.end + 1, undefined, false);
          R.autoClear = auto;
          q.now = q.end + 1;
          q.on = false;
        }
      R.setRenderTarget(null);
    },
    /** Put a sharp sheet over one part of the wall and copy what is painted there on to it, a little each frame. */
    approach(r, w, h) {
      if (close && (close.rt.width != w || close.rt.height != h)) {
        close.rt.dispose();
        close = null;
      }
      close = { rt: close?.rt ?? rt(w, h), r, cam: camOf(r) };
      wipe(close.rt, r);
      U.sheet.value = close.rt.texture;
      U.nrect.value.copy(v4(r));
      U.nk.value = 0;
      U.grain.value = Math.max(r.w / w, 0.0009) * 1.3;
      fill = {
        jobs: all
          .filter((P) => hits(P, r) && P.now > 0)
          .flatMap((P) =>
            P.parts
              .filter((q) => q.from < P.now)
              .map((q) => ({ P, q, to: P.now })),
          ),
        k: 0,
      };
      R.setRenderTarget(null);
    },
    leave(now) {
      if (!close) return;
      fill = null;
      if (now) {
        U.nk.value = 0;
        close.rt.dispose();
        close = null;
        U.sheet.value = ink.texture;
      } else api.away = true;
    },
    frame(dt) {
      dt = Math.min(dt, 0.05);
      R.autoClear = false;
      fade.uniforms.k.value = Math.exp(-dt / 0.7);
      R.setRenderTarget(wet);
      R.render(quad, cam);
      if (fill) {
        for (const { P, q, to } of fill.jobs.splice(0, 14)) {
          uni.t0.value = -1;
          uni.t1.value = to;
          q.o.material = brush;
          stage.add(q.o);
          R.setRenderTarget(close.rt);
          R.render(stage, close.cam);
          stage.remove(q.o);
        }
        if (!fill.jobs.length) {
          U.nk.value = Math.min(1, U.nk.value + dt / 0.35);
          if (U.nk.value == 1) fill = null;
        }
      } else if (api.away) {
        U.nk.value = Math.max(0, U.nk.value - dt / 0.3);
        if (!U.nk.value) {
          api.away = false;
          api.leave(true);
        }
      }
      for (const P of all)
        if (P.on) {
          if (P.wait0 > 0 && P.now == 0) {
            P.wait = (P.wait ?? 0) + dt;
            if (P.wait < P.wait0) continue;
          }
          const a = P.now;
          P.now += dt * P.rate;
          if (P.now > 0) lay(P, a <= 0 ? -1 : a, P.now);
          if (P.now > P.end) P.on = false;
        }
      R.autoClear = auto;
      R.setRenderTarget(null);
    },
    gone() {
      api.hang([]);
      ink.dispose();
      wet.dispose();
      M.dispose();
    },
    get busy() {
      return all.some((P) => P.on);
    },
    get close() {
      return close;
    },
    get filling() {
      return !!fill;
    },
  };
  return api;
}
