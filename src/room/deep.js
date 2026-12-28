// Books in depth: the current one is sharp, the rest sit nearer or further. Amount of softness is adjustable.
import { cover } from './art.js';
import { clamp, smooth } from './room.js';
export function createDeep(room, D) {
  const T = room.THREE,
    B = D.books,
    R = room.R,
    sc = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 0.1, 200),
    GAP = 1.15,
    items = [],
    geo = new T.PlaneGeometry(1, 1.5);
  const mat = (t) =>
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: {
        t: { value: t },
        c: { value: 0 },
        a: { value: 1 },
        l: { value: 1 },
      },
      vertexShader:
        'varying vec2 u;uniform float c;void main(){float g=1.+c*.62;u=(uv-.5)*g+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*g,1.);}',
      fragmentShader: `varying vec2 u;uniform sampler2D t;uniform float c,a,l;void main(){if(c<.012){vec2 e=smoothstep(vec2(-.002),vec2(.002),u)*smoothstep(vec2(1.002),vec2(.998),u);float w=e.x*e.y*a;if(w<.003)discard;gl_FragColor=vec4(texture2D(t,clamp(u,0.,1.)).rgb*l,w);return;}vec3 s=vec3(0.);float n=0.,al=0.;vec2 sz=vec2(1.,.6667)*c*.3;for(int i=0;i<24;i++){float f=float(i)+.5,r=sqrt(f/24.),th=f*2.39996;vec2 q=u+vec2(cos(th),sin(th))*r*sz;vec2 e=smoothstep(vec2(-.004),vec2(.004),q)*smoothstep(vec2(1.004),vec2(.996),q);float w=e.x*e.y;vec3 k=texture2D(t,clamp(q,0.,1.),c*3.2).rgb;k=k*k;float b=1.+3.*c*dot(k,vec3(.33));s+=k*w*b;n+=w*b;al+=w;}al/=24.;if(al<.003)discard;gl_FragColor=vec4(sqrt(s/max(n,.001))*l,al*a);}`,
    });
  const h = (i, k) => {
    const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return x - Math.floor(x);
  };
  B.forEach((b, i) => {
    const m = new T.Mesh(geo, null),
      a = i * 2.39996 + h(i, 1) * 0.5,
      r = 1.75 + h(i, 2) * 1.3;
    m.position.set(
      Math.cos(a) * r * 1.5,
      Math.sin(a) * r * 0.8 + 0.1,
      -i * GAP,
    );
    m.rotation.set(
      (h(i, 3) - 0.5) * 0.22,
      (h(i, 4) - 0.5) * 0.5,
      (h(i, 5) - 0.5) * 0.2,
    );
    m.visible = false;
    m.userData = {
      i,
      p: m.position.clone(),
      r: m.rotation.clone(),
      dim: 0,
      size: new T.Vector3(1, 1, 1),
      tall: 1.5,
    };
    sc.add(m);
    items.push(m);
  });
  const shrink = (b, w) => {
    const c = cover(b);
    if (w >= 640) return c;
    const s = document.createElement('canvas');
    s.width = w;
    s.height = w * 1.5;
    const g = s.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(c, 0, 0, w, w * 1.5);
    return s;
  };
  const make = (i, w = 288) => {
    const t = new T.CanvasTexture(shrink(B[i], w));
    t.anisotropy = 4;
    t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  };
  const ensure = (i) => {
    const m = items[i];
    if (m.material?.uniforms) return false;
    m.material = mat(make(i));
    return true;
  };
  let sharp = -1,
    sharpT = null,
    foc = room.S.cur,
    vis = 0,
    any = false,
    was = false,
    since = 0,
    warm = 0,
    free = { x: 0, y: 0 },
    ready = null,
    jump = null;
  const swoop = (t) => 1 - Math.pow(1 - Math.pow(clamp(t), 1.6), 3.2);
  const at = new T.Vector3();
  const api = {
    foc: () => foc,
    size(A) {
      cam.aspect = A;
      cam.updateProjectionMatrix();
    },
    redress() {
      items.forEach((m) => {
        if (m.material?.uniforms) {
          m.material.uniforms.t.value.dispose();
          m.material.dispose();
          m.material = null;
        }
      });
      sharp = -1;
      sharpT?.dispose();
      sharpT = null;
    },
    pick(x, y) {
      if (vis < 0.5) return null;
      const r = new T.Raycaster();
      r.setFromCamera(
        new T.Vector2((x / room.W) * 2 - 1, 1 - (y / room.H) * 2),
        cam,
      );
      const k = r.intersectObjects(
        items.filter((m) => m.visible && m.position.z < cam.position.z - 2.2),
        false,
      );
      k.sort((a, b) => b.object.renderOrder - a.object.renderOrder);
      return k[0] ? { kind: 'book', i: k[0].object.userData.i } : null;
    },
    draw(n, dt, on, par, hour) {
      const S = room.S;
      vis +=
        ((on ? 1 : 0) - vis) *
        (room.calm?.matches ? 1 : 1 - Math.exp(-dt * (on ? 3.4 : 7)));
      if (vis < 0.006) {
        any = false;
        was = false;
        // while nothing moves, print the covers that will be needed first
        if (n - warm > 90 && !room.flying && !on) {
          warm = n;
          for (let i = S.cur; i < Math.min(B.length, S.cur + 17); i++)
            if (ensure(i)) {
              if (!ready) ready = R.compileAsync(sc, cam).catch(() => {});
              break;
            }
        }
        return;
      }
      any = true;
      if (on !== was) {
        was = on;
        since = n;
      }
      const cm = room.calm?.matches,
        want = S.cur;
      // One or two books away: an easy step. Further: run towards it, and in the
      // middle of the run, where everything is a blur, skip the ones in between.
      if (jump && jump.to !== want) jump = null;
      if (!jump && !cm && Math.abs(want - foc) > 3)
        jump = { to: want, from: foc, t0: n };
      let rush = 0;
      if (jump) {
        const u = clamp((n - jump.t0) / 1050),
          e = swoop(u),
          dir = Math.sign(jump.to - jump.from),
          len = Math.abs(jump.to - jump.from),
          run = Math.min(9, len);
        foc =
          e * run < run / 2
            ? jump.from + dir * e * run
            : jump.to - dir * (1 - e) * run;
        rush = clamp((swoop(Math.min(1, u + 0.02)) - e) * run * 1.35);
        if (u >= 1) {
          foc = want;
          jump = null;
        }
      } else {
        foc += (want - foc) * (cm ? 1 : 1 - Math.exp(-dt * 6));
        if (Math.abs(want - foc) < 0.002) foc = want;
      }
      const c = Math.round(clamp(foc, 0, B.length - 1)),
        ph = room.portrait,
        I = S.inset;
      let made = 0;
      for (const q of [
        want,
        ...Array.from({ length: 19 }, (_, j) => c + j - 3),
      ]) {
        if (q >= 0 && q < B.length && made < 2 && ensure(q)) made++;
      }
      if (!made) for (let i = 0; i < B.length; i++) if (ensure(i)) break;
      if (foc === want && sharp !== want) {
        const o = items[sharp]?.material?.uniforms;
        if (o && o.t.value === sharpT) o.t.value = items[sharp].userData.t;
        sharpT?.dispose();
        sharpT = make(want, 640);
        sharp = want;
      }
      // when the list opens, the books make room for it instead of jumping aside
      const fx = (I.r - I.l) / 2,
        fy = ((I.b - I.t) / 2) * 0.35,
        fk = cm || vis < 0.1 ? 1 : 1 - Math.exp(-dt * 7);
      free.x += (fx - free.x) * fk;
      free.y += (fy - free.y) * fk;
      const pull = (1 - vis) * 4;
      cam.position.set(par.sx * 0.45, par.sy * 0.28, -foc * GAP + 4.6 + pull);
      cam.lookAt(par.sx * 0.1, par.sy * 0.05, -foc * GAP - 3);
      cam.setViewOffset(room.W, room.H, free.x, free.y, room.W, room.H);
      cam.updateMatrixWorld();
      const lum = 1 - 0.16 * smooth(0.4, 0.9, hour);
      items.forEach((m, i) => {
        const d = i - foc;
        m.visible = d > -3 && d < 17 && !!m.material?.uniforms;
        if (!m.visible) return;
        const u = m.userData,
          x = m.material.uniforms,
          on1 = Math.max(0, 1 - Math.abs(d)),
          e = on1 * on1 * (3 - 2 * on1);
        const tx = ph ? 0 : 0.62,
          ty = ph ? 0.62 : 0.12;
        m.position.set(
          u.p.x + (tx - u.p.x) * e,
          u.p.y + (ty - u.p.y) * e,
          u.p.z + e * (ph ? -1.4 : 0.35),
        );
        m.rotation.set(
          u.r.x * (1 - e),
          u.r.y * (1 - e) + (cm ? 0 : par.sx * 0.22 * e),
          u.r.z * (1 - e),
        );
        if (!cm) m.position.y += Math.sin(n * 0.0005 + i * 2) * 0.04 * (1 - e);
        // off the real shelf, one by one, turning until the cover faces us
        const p = cm
            ? on
              ? 1
              : 0
            : on
              ? clamp((n - since - 160 - Math.max(0, d) * 48) / 950)
              : Math.min(u.fly ?? 1, 1 - clamp((n - since) / 420)),
          fl = 1 - Math.pow(1 - Math.pow(p, 1.5), 3.2);
        u.fly = on ? p : Math.min(u.fly ?? 1, p);
        if (fl < 1) {
          const b = room.books[i].userData,
            [ax, ay] = room.spot(b.p.x, b.p.y - b.h / 2, b.p.z),
            [bx, by] = room.spot(b.p.x, b.p.y + b.h / 2, b.p.z);
          at.set((ax + bx) / room.W - 1, 1 - (ay + by) / room.H, 0.5)
            .unproject(cam)
            .sub(cam.position);
          at.multiplyScalar((m.position.z - cam.position.z) / at.z).add(
            cam.position,
          );
          const unit =
            room.H /
            (2 *
              Math.tan((cam.fov * Math.PI) / 360) *
              (cam.position.z - m.position.z));
          const small = Math.abs(ay - by) / unit / u.tall;
          m.position.lerp(at, 1 - fl);
          m.position.y += Math.sin(Math.PI * fl) * 0.35;
          m.scale.copy(u.size).multiplyScalar(small + (1 - small) * fl);
          m.rotation.y += (1 - fl) * -1.45;
          m.rotation.z += Math.sin(Math.PI * fl) * 0.12 * (i % 2 ? 1 : -1);
        } else m.scale.copy(u.size);
        const g = S.match && !S.match.has(i) ? 1 : 0;
        u.dim += (g - u.dim) * 0.12;
        const f = 0.12 + S.blur * 1.5;
        x.c.value =
          e > 0.98 && rush < 0.05
            ? 0
            : Math.min(
                1,
                rush * 0.55 +
                  Math.abs(d) * (d < 0 ? 0.42 : 0.075) * f +
                  (1 - vis) * 0.3,
              ) *
                (1 - e) +
              rush * 0.4 * e;
        x.a.value =
          (d < 0 ? clamp(1 + d / 2.6) : clamp((17 - d) / 6)) *
          (on ? smooth(0, 0.12, p) : smooth(0, 0.35, p)) *
          (1 - u.dim * 0.8);
        x.l.value = (e > 0.5 ? 1 : 0.93) * lum;
        if (x.t.value !== sharpT) u.t = x.t.value;
        if (i === sharp && sharpT) x.t.value = sharpT;
        m.renderOrder = -i + (e > 0.5 ? 300 : 0);
      });
      R.render(sc, cam);
    },
    items,
  };
  return api;
}
