// The Rio drawing as a place: every layer is projected from the original viewpoint to its true distance.
export function mountRio(canvas, urls, meta, opt) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: true,
  });
  if (!gl) return null;
  const F = 1900,
    HZ = 480,
    CX = 887;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)),
    mix = (a, b, t) => a + (b - a) * t;
  const ground = (v) => F / Math.max(v - HZ, 33);
  const world = (u, v, z) => [((u - CX) / F) * z, 1 - ((v - HZ) / F) * z, z];
  const line = (pts, x) => {
    for (let i = 1; i < pts.length; i++)
      if (x <= pts[i][0]) {
        const [a, b] = [pts[i - 1], pts[i]];
        return mix(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0]), 0, 1));
      }
    return pts[pts.length - 1][1];
  };
  const shoreBase = (u) =>
    line(
      [
        [776, 663],
        [1000, 672],
        [1200, 680],
        [1350, 688],
        [1450, 694],
        [1774, 720],
      ],
      u,
    );
  const urcaBase = (u) =>
    line(
      [
        [268, 562],
        [500, 564],
        [960, 572],
        [1500, 580],
      ],
      u,
    );
  const cableZ = (u) => mix(29, 15, clamp((u - 940) / 620, 0, 1));
  const cableV = (u) =>
    line(
      [
        [938, 62],
        [975, 92],
        [1060, 146],
        [1159, 194],
        [1230, 224],
        [1305, 250],
        [1400, 275],
        [1480, 290],
        [1560, 299],
      ],
      u,
    );
  const depth = {
    far: (u, v) => 56 + (512 - v) * 0.05,
    water: (u, v) => ground(v),
    sugarloaf: (u, v) => 29 + 5 * ((u - 850) / 230) ** 2,
    cable: (u) => cableZ(u),
    urca: (u, v) => {
      const b = urcaBase(u);
      return v > b
        ? ground(b)
        : ground(b) *
            (1 + 0.26 * (Math.max(0, (u < 940 ? b - 95 : b - 40) - v) / 240));
    },
    shore: (u, v) => {
      const b = shoreBase(u);
      return v > b
        ? ground(v)
        : ground(b) * (1 + 0.6 * Math.pow(Math.max(0, b - 92 - v) / 158, 1.15));
    },
    fern: () => 5.4,
    branch: (u) => 5 + (u - 60) * 0.0014,
  };
  const boats = [
    [205, 528, 52, 1],
    [311, 585, 80, -1],
    [458, 566, 32, 1],
    [507, 612, 122, 1],
    [649, 592, 68, -1],
    [753, 580, 46, 1],
    [833, 676, 82, -1],
    [1147, 693, 82, 1],
  ];
  const sh = (t, s) => {
    const o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(o));
    return o;
  };
  const program = (v, f) => {
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
    gl.bindAttribLocation(p, 0, 'pos');
    gl.bindAttribLocation(p, 1, 'uv');
    gl.linkProgram(p);
    const u = {};
    for (
      let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      i < n;
      i++
    ) {
      const a = gl.getActiveUniform(p, i).name;
      u[a] = gl.getUniformLocation(p, a);
    }
    return { p, u };
  };
  const VS = `#version 300 es
in vec3 pos; in vec2 uv; uniform vec3 cam, move; uniform vec4 rot; uniform vec2 scale; uniform float shift, sway, roll, t; uniform vec2 pivot;
out vec2 q; out vec3 wp; out float dist;
void main(){
  vec3 p=pos;
  if(roll!=0.){ vec2 d=p.xy-pivot; p.xy=pivot+vec2(d.x*cos(roll)-d.y*sin(roll),d.x*sin(roll)+d.y*cos(roll)); }
  p+=move;
  if(sway>0.){ float k=uv.x; p.x+=sin(t*.9+k*5.)*sway*k; p.y+=sin(t*1.25+k*7.+uv.y*3.)*sway*k*1.4; }
  wp=p; q=uv; p-=cam;
  p=vec3(p.x*rot.x-p.z*rot.y,p.y,p.x*rot.y+p.z*rot.x);
  p=vec3(p.x,p.y*rot.z-p.z*rot.w,p.y*rot.w+p.z*rot.z);
  dist=p.z; gl_Position=vec4(p.x*scale.x,p.y*scale.y+shift*p.z,p.z*.9-.02,p.z);
}`;
  const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// torn brush edge, so the picture never meets a frame
float torn(vec2 s,float asp){ vec2 e=min(s,1.-s)*vec2(asp,1.); float a=n2(vec2(s.x*asp*7.,s.y*52.))*.055+n2(vec2(s.x*asp*30.,s.y*160.))*.02; float b=n2(vec2(s.x*asp*3.5,s.y*64.))*.075+n2(vec2(s.x*asp*14.,s.y*150.))*.02; return smoothstep(0.,.05,e.x-a)*smoothstep(0.,.03,e.y-b); }`;
  const tex = program(
    VS,
    `#version 300 es
precision highp float; in vec2 q; in vec3 wp; in float dist; out vec4 o; uniform sampler2D img; uniform float t, isWater, asp, lamp; uniform vec2 res;
${NOISE}
void main(){
  vec2 p=q; float glint=0.;
  if(isWater>.5){
    vec2 w=wp.xz; float far=clamp(w.y/40.,0.,1.);
    float a=sin(w.y*7.-t*1.3+sin(w.x*2.1+t*.4)*1.2)+.6*sin(w.y*15.+w.x*3.-t*2.1)+.35*sin(w.x*9.-t*1.1+w.y*4.);
    p.x+=a*.0011*(1.-far*.75); p.y+=a*.0011*(1.-far*.8);
    float s=n2(vec2(w.x*2.6+t*.12,w.y*15.-t*.55))*n2(vec2(w.x*7.-t*.2,w.y*38.+t*.3));
    glint=smoothstep(.42,.62,s);
  }
  vec4 c=texture(img,p); float a=c.a;
  if(isWater>.5){ c*=1.-glint*.42; a=c.a; }
  float near=smoothstep(.55,1.7,dist+(n2(gl_FragCoord.xy*.02)-.5)*.5);
  o=c*near*torn(gl_FragCoord.xy/res,asp);
}`,
  );
  const ink = program(
    VS,
    `#version 300 es
precision highp float; in vec2 q; in vec3 wp; in float dist; out vec4 o; uniform float asp; uniform vec2 res; ${NOISE}
void main(){ float a=.85*smoothstep(1.,.55,abs(q.y))*smoothstep(.4,1.2,dist)*torn(gl_FragCoord.xy/res,asp); o=vec4(vec3(.094,.231,.545)*a,a); }`,
  );
  const mesh = (box, nx, ny, z) => {
    const [x0, y0, x1, y1] = box,
      d = [],
      ix = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = mix(x0, x1, i / nx),
          v = mix(y0, y1, j / ny);
        d.push(...world(u, v, z(u, v)), i / nx, j / ny);
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i,
          b = a + nx + 1;
        ix.push(a, a + 1, b, a + 1, b + 1, b);
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(ix), gl.STATIC_DRAW);
    return { vao, n: ix.length };
  };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const texture = async (url) => {
    const im = await createImageBitmap(await (await fetch(url)).blob(), {
      premultiplyAlpha: 'premultiply',
    });
    const o = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, o);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso)
      gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    im.close();
    return o;
  };
  const birdMesh = (() => {
    // one wing, hinged at the body
    const d = [],
      ix = [],
      N = 8;
    for (let i = 0; i <= N; i++) {
      const s = i / N,
        w = 0.05 * (1 - s) ** 0.7 + 0.004;
      d.push(s, 0, -w, s, -1, s, 0, w, s, 1);
    }
    for (let i = 0; i < N; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    return { d, ix, N };
  })();
  const birdBuf = gl.createBuffer(),
    birdVao = gl.createVertexArray();
  const stops = {
    bay: { f: () => [0, 1, 14], d: 14, a: 0, e: 0 },
    boats: {
      f: () => {
        const b = boatPos(3);
        return [b[0] + 0.25, 0.78, b[2]];
      },
      d: 4.3,
      a: -0.12,
      e: 0.03,
      at: () => {
        const b = boatPos(3);
        return [b[0], 0.62, b[2]];
      },
    },
    shore: {
      f: () => world(1190, 600, 11),
      d: 5.4,
      a: 0.2,
      e: 0.045,
      at: () => world(1180, 560, 11.4),
    },
    urca: {
      f: () => world(690, 505, 22),
      d: 8.5,
      a: 0.1,
      e: 0.05,
      at: () => world(640, 468, 22),
    },
    sugarloaf: {
      f: () => world(868, 185, 30),
      d: 14.5,
      a: -0.16,
      e: -0.1,
      at: () => world(880, 170, 30),
    },
    cable: {
      f: () => {
        const c = carPos(0);
        return [c[0] - 0.1, c[1] + 0.35, c[2]];
      },
      d: 6.2,
      a: 0.1,
      e: -0.05,
      at: () => {
        const c = carPos(1);
        return [c[0], c[1] - 0.7, c[2]];
      },
    },
  };
  let time = 0,
    still = !!opt.still,
    L = [],
    raf = 0,
    last = 0,
    seen = true,
    dead = false,
    stop = 'bay';
  const drift = (i) => {
    const b = boats[i],
      z = ground(b[1] + b[2]);
    return (
      Math.sin(time * (0.05 + (i % 3) * 0.012) + (i === 3 ? 0 : 0)) *
      b[3] *
      z *
      0.045
    );
  };
  function boatPos(i) {
    const b = boats[i],
      z = ground(b[1] + b[2]),
      w = world(b[0], b[1] + b[2], z);
    return [w[0] + drift(i), 0, z];
  }
  const carU = (i) =>
    i
      ? 1305 + 150 * Math.sin(time * 0.055)
      : 1159 - 150 * Math.sin(time * 0.055);
  function carPos(i) {
    const u = carU(i);
    return world(u, cableV(u), cableZ(u));
  }
  const cur = { f: [0, 1, 14], d: 14, a: 0, e: 0 },
    vel = { f: [0, 0, 0], d: 0, a: 0, e: 0 },
    look = { a: 0, e: 0, z: 1 };
  const goal = () => {
    const s = stops[stop];
    return { f: s.f(), d: s.d * look.z, a: s.a + look.a, e: s.e + look.e };
  };
  const spring = (x, v, to, w, dt) => {
    const n = 1 + w * dt,
      q = 1 / (n * n),
      nv = (v + (to - x) * w * w * dt) * q;
    return [x + nv * dt, nv];
  };
  function camera() {
    const { f, d, a, e } = cur;
    const ce = Math.cos(e);
    const pos = [
      f[0] - Math.sin(a) * ce * d,
      Math.max(0.16, f[1] + Math.sin(e) * d),
      f[2] - Math.cos(a) * ce * d,
    ];
    return { pos, rot: [Math.cos(a), Math.sin(a), Math.cos(-e), Math.sin(-e)] };
  }
  const size = () => {
    const r = Math.min(2, opt.dpr || devicePixelRatio || 1),
      w = Math.min(2400, Math.round(canvas.clientWidth * r)),
      h = Math.round((w * canvas.clientHeight) / canvas.clientWidth);
    if (w && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
    }
  };
  const scale = () => {
    const asp = canvas.width / canvas.height,
      fit = asp >= 2 ? 1 : mix(1, 2 / asp, 0.55);
    const sx = (F / 887) * fit;
    return [sx, sx * asp, (-36.5 / 443.5) * (asp >= 2 ? 1 : 0.5)];
  };
  function project(p, c, s) {
    let x = p[0] - c.pos[0],
      y = p[1] - c.pos[1],
      z = p[2] - c.pos[2];
    const [ca, sa, ce, se] = c.rot;
    [x, z] = [x * ca - z * sa, x * sa + z * ca];
    [y, z] = [y * ce - z * se, y * se + z * ce];
    return z < 0.4
      ? null
      : {
          x: ((x * s[0]) / z + 1) / 2,
          y: (1 - ((y * s[1]) / z + s[2])) / 2,
          z,
        };
  }
  function paint() {
    size();
    const c = camera(),
      s = scale(),
      asp = canvas.width / canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const use = (P) => {
      gl.useProgram(P.p);
      gl.uniform3fv(P.u.cam, c.pos);
      gl.uniform4fv(P.u.rot, c.rot);
      gl.uniform2f(P.u.scale, s[0], s[1]);
      gl.uniform1f(P.u.shift, s[2]);
      gl.uniform1f(P.u.asp, asp);
      gl.uniform2f(P.u.res, canvas.width, canvas.height);
      gl.uniform1f(P.u.t, time);
    };
    use(tex);
    for (const l of L) {
      if (l.birds) {
        drawBirds(use);
        use(tex);
        continue;
      }
      const m = l.move ? l.move() : null;
      gl.uniform3fv(tex.u.move, m ? m.p : [0, 0, 0]);
      gl.uniform1f(tex.u.roll, m ? m.r : 0);
      if (m) gl.uniform2fv(tex.u.pivot, m.v);
      gl.uniform1f(tex.u.sway, l.sway || 0);
      gl.uniform1f(tex.u.isWater, l.water ? 1 : 0);
      gl.bindTexture(gl.TEXTURE_2D, l.tex);
      gl.bindVertexArray(l.mesh.vao);
      gl.drawElements(gl.TRIANGLES, l.mesh.n, gl.UNSIGNED_INT, 0);
    }
    if (opt.onFrame) {
      const r = {};
      for (const k in stops)
        if (stops[k].at) r[k] = project(stops[k].at(), c, s);
      opt.onFrame(r, stop);
    }
  }
  function drawBirds(use) {
    use(ink);
    gl.uniform3f(ink.u.move, 0, 0, 0);
    gl.uniform1f(ink.u.roll, 0);
    gl.uniform1f(ink.u.sway, 0);
    const d = [],
      ix = [];
    const flock = [
      [0, 5.4, 25, 3.4, 0.16, 0.34],
      [2.1, 5.9, 25, 3.9, 0.14, 0.3],
      [2.5, 5.7, 25, 4.1, 0.14, 0.28],
      [4, 1.9, 9, 2.6, 0.2, 0.12],
      [4.35, 2.05, 9, 2.8, 0.2, 0.11],
      [1, 1.5, 7, 2, 0.23, 0.1],
    ];
    flock.forEach(([ph, y, z, r, sp, sz], k) => {
      const a = ph + time * sp,
        x = Math.cos(a) * r - (k > 2 ? 1.2 : 0.4),
        zz = z + Math.sin(a) * r * 0.5,
        yy = y + Math.sin(time * 0.6 + k) * 0.12 * r * 0.4;
      const glide = 0.5 + 0.5 * Math.sin(time * 0.7 + k * 2),
        flap = 0.35 + Math.sin(time * 6.2 + k * 1.7) * 0.55 * glide,
        bank = Math.cos(a) * 0.25;
      for (const side of [-1, 1]) {
        const b = d.length / 5;
        for (let i = 0; i < birdMesh.d.length; i += 5) {
          const s0 = birdMesh.d[i],
            w = birdMesh.d[i + 2];
          const yw =
            Math.sin(s0 * 2.4) * flap * 0.55 -
            s0 * s0 * 0.12 +
            side * s0 * bank;
          d.push(
            x + side * s0 * sz * 0.95,
            yy + (yw + w * 1.1) * sz,
            zz,
            birdMesh.d[i + 3],
            birdMesh.d[i + 4],
          );
        }
        birdMesh.ix.forEach((n) => ix.push(n + b));
      }
    });
    gl.bindVertexArray(birdVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, birdBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    if (!birdVao.ib) birdVao.ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, birdVao.ib);
    gl.bufferData(
      gl.ELEMENT_ARRAY_BUFFER,
      new Uint16Array(ix),
      gl.DYNAMIC_DRAW,
    );
    gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0);
  }
  function step(dt, jump) {
    const g = goal(),
      w = opt.instant || jump ? 1e3 : 2.5;
    let e = 0;
    const one = (k, to, i) => {
      const x = i === undefined ? cur[k] : cur[k][i],
        v = i === undefined ? vel[k] : vel[k][i];
      const [nx, nv] = w > 100 ? [to, 0] : spring(x, v, to, w, dt);
      if (i === undefined) {
        cur[k] = nx;
        vel[k] = nv;
      } else {
        cur[k][i] = nx;
        vel[k][i] = nv;
      }
      e += Math.abs(to - nx) + Math.abs(nv);
    };
    one('d', g.d);
    one('a', g.a);
    one('e', g.e);
    g.f.forEach((v, i) => one('f', v, i));
    return e;
  }
  let paused = false;
  const kick = () => {
    if (!raf && !dead && !paused && L.length) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  function tick(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!still) time += dt;
    let e = 0;
    const n = Math.max(1, Math.ceil(dt / 0.012));
    for (let i = 0; i < n; i++) e = step(dt / n);
    paint();
    if (seen && !dead && !paused && (!still || e > 0.002))
      raf = requestAnimationFrame(tick);
  }
  const io = new IntersectionObserver((x) => {
    seen = x[x.length - 1].isIntersecting;
    if (seen) kick();
  });
  io.observe(canvas);
  const ro = new ResizeObserver(kick);
  ro.observe(canvas);
  const api = {
    pause(on) {
      paused = on;
      kick();
    },
    ready: (async () => {
      const names = Object.keys(meta),
        T = Object.fromEntries(
          await Promise.all(
            names.map(async (n) => [n, await texture(urls[n])]),
          ),
        );
      if (dead) return;
      const add = (n, nx, ny, z, x) =>
        L.push({ tex: T[n], mesh: mesh(meta[n], nx, ny, z), ...x });
      add('far', 4, 4, depth.far);
      add('water', 24, 90, depth.water, { water: 1 });
      add('sugarloaf', 24, 6, depth.sugarloaf);
      L.push({ birds: 1 });
      add('cable', 40, 2, depth.cable);
      [0, 1].forEach((i) => {
        const u0 = i ? 1305 : 1159,
          z0 = cableZ(u0),
          a0 = world(u0, cableV(u0), z0);
        add('car' + i, 1, 1, () => z0, {
          move: () => {
            const p = carPos(i);
            return {
              p: p.map((v, k) => v - a0[k]),
              r: Math.sin(time * 0.9 + i) * 0.035,
              v: [a0[0], a0[1]],
            };
          },
        });
      });
      add('urca', 40, 24, depth.urca);
      add('shore', 48, 36, depth.shore);
      boats
        .map((b, i) => [ground(b[1] + b[2]), i])
        .sort((a, b) => b[0] - a[0])
        .forEach(([z, i]) => {
          const w = world(boats[i][0], boats[i][1] + boats[i][2], z);
          add('boat' + i, 1, 1, () => z, {
            move: () => ({
              p: [drift(i), Math.sin(time * 1.1 + i * 2) * 0.004 * z * 0.3, 0],
              r: Math.sin(time * 0.8 + i * 1.7) * 0.022,
              v: [w[0], 0],
            }),
          });
        });
      add('fern', 12, 6, depth.fern, { sway: 0.008 });
      add('branch', 14, 6, depth.branch, { sway: 0.012 });
      step(0, true);
      paint();
      kick();
    })(),
    go(n) {
      stop = n;
      look.a = look.e = 0;
      look.z = 1;
      kick();
    },
    get stop() {
      return stop;
    },
    look(dx, dy) {
      const k = stop === 'bay' ? 1 : 1.6,
        lim = { bay: [0.13, 0.13], boats: [0.1, 0.34], cable: [0.3, 0.22] }[
          stop
        ] || [0.4, 0.4];
      look.a = clamp(look.a - dx * k, -lim[0], lim[1]);
      look.e = clamp(look.e + dy * k, -0.12, stop === 'bay' ? 0.16 : 0.3);
      kick();
    },
    zoom(k) {
      look.z = clamp(look.z * k, 0.5, stop === 'bay' ? 1.06 : 1.5);
      kick();
    },
    still(v) {
      still = v;
      kick();
    },
    instant(v) {
      opt.instant = v;
    },
    set(n, t, o) {
      stop = n;
      time = t || 0;
      Object.assign(look, { a: 0, e: 0, z: 1 }, o);
      step(0, true);
      paint();
    },
    destroy() {
      dead = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      const x = gl.getExtension('WEBGL_lose_context');
      if (x) x.loseContext();
    },
  };
  return api;
}
