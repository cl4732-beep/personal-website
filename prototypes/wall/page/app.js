// The proof: one wolf cub, painted on the tiles of the real room. The room is the site's own.
import * as lib from '/home/user/personal-website/src/room/room.js';
import * as T from 'three';
import { createTiles } from './tiles.js';
import { createActor, LIFT } from '../actor.js';
import { createRig, track } from '../rig.js';
import { cub, CUES as C } from '../acts.js';
import { createShade, createFly, createFlecks, createBreath } from './bits.js';
import { createPack } from '../pack.js';
import { createLoft, M } from '../loft.js';
import bank from './snow.json';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion:reduce)'), stage = $('#stage');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (a, b, t) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
lib.LOOKS.azul = { face: 'Gloock', w: 400, wall: '#ffffff', trim: '#efe9dd', letter: '#1c4a9c', cloth: '#d5e0ef' };

const PRE = 11.2, STILL = 3.95; // seconds of painting before the eyes open; the drawing shown when nothing may move
let room, tiles, cam, A, pose, W = 1, H = 1, X0 = 2.84, now = -PRE, play = true, near = true, drawn = null, ghostAt = null, pack = null, loft = null, breath = [], shades = [], snow = null, bin = null, box = null;
const tall = () => W / H < 0.95;

// ---------------- the lens ----------------
const view = { x: 0.5, y: 0.5, z: 0, vx: 0, vy: 0, vz: 0 }; let settled = false;
const flat = (x, y) => { const [a, b] = room.spot(x, y), k = 2 ** -view.z; return [view.x + (a / W - 0.5) * k, view.y + (b / H - 0.5) * k]; };
function target() {
  if (!near) { // the whole room: a step back and to the right when the window is too narrow to hold the clearing
    if (tall()) return [0.5, 0.5, 0]; const [a] = flat(-2.72, 1), [b] = flat(X0 + 0.72, 1), k = Math.max(1, b - a), x = b - a > 1 ? (a + b) / 2 : 0.5 + Math.max(0, b - 1); return [x, 1 - k / 2, -Math.log2(k)];
  }
  const [x0, y0] = high ? flat(X0 - (tall() ? 0.16 : 0.42), 3.42) : flat(X0 - 0.74, 1.86), [x1, y1] = high ? flat(X0 + (tall() ? 1.10 : 0.80), 1.96) : flat(X0 + 0.74, -0.33), k = Math.min(1 / (x1 - x0), 1 / (y1 - y0)); return [(x0 + x1) / 2, (y0 + y1) / 2, Math.log2(k)];
}
function lens(dt) {
  if (!cam) return; focus(); const G = target(), v = view;
  if (!settled || calm.matches) { [v.x, v.y, v.z] = G; v.vx = v.vy = v.vz = 0; settled = true; }
  else { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) for (const [p, q, g, w] of [['x', 'vx', G[0], 2.6], ['y', 'vy', G[1], 2.6], ['z', 'vz', G[2], 2.3]]) { v[q] += ((g - v[p]) * w * w - 2 * w * v[q]) * h; v[p] += v[q] * h; } }
  const k = 2 ** -v.z, w = W * k, h = H * k; if (Math.abs(v.z) < 1e-4) { if (cam.view?.enabled) cam.clearViewOffset(); } else cam.setViewOffset(W, H, v.x * W - w / 2, v.y * H - h / 2, w, h);
}

// ---------------- the living layer ----------------
const none = new T.Scene(); let hallSeen = false, sheet, ghost, eye, SR, high = false, hall, eye2, HR, shade, fly, flecks, spot, under, eyesAt = [0, 0];
function sheets() {
  sheet?.dispose(); ghost?.dispose(); SR = { x: X0 - 0.92, y: 0.06, w: 1.72, h: 1.86 };
  const most = room.R.capabilities.maxTextureSize, ppm = Math.min(clamp((H * room.R.getPixelRatio()) / 1.45, 420, 1250) , (most - 2) / SR.w), o = { type: T.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter };
  sheet = new T.WebGLRenderTarget(Math.round(SR.w * ppm), Math.round(SR.h * ppm), o); ghost = new T.WebGLRenderTarget(Math.round(SR.w * 320), Math.round(SR.h * 320), { ...o, samples: 0 });
  // the painter stands in front of the clearing and does not move, so the picture never slides about
  const E = new T.Vector3(X0 - 0.6, 1.15, 5.2), n = 0.5, f = 14, s = n / E.z; eye = new T.PerspectiveCamera(); eye.position.copy(E); eye.updateMatrixWorld(); eye.projectionMatrix.makePerspective((SR.x - E.x) * s, (SR.x + SR.w - E.x) * s, (SR.y + SR.h - E.y) * s, (SR.y - E.y) * s, n, f); eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  hall?.dispose(); hallSeen = false; HR = { x: X0 - 0.62, y: 1.86, w: 1.80, h: 1.76 }; const pp = Math.min(ppm, 850, (most - 2) / HR.w); hall = new T.WebGLRenderTarget(Math.round(HR.w * pp), Math.round(HR.h * pp), o); { const n = 1.5, f = 140, s = n / E.z; eye2 = new T.PerspectiveCamera(); eye2.position.copy(E); eye2.updateMatrixWorld(); eye2.projectionMatrix.makePerspective((HR.x - E.x) * s, (HR.x + HR.w - E.x) * s, (HR.y + HR.h - E.y) * s, (HR.y - E.y) * s, n, f); eye2.projectionMatrixInverse.copy(eye2.projectionMatrix).invert(); tiles.U.loft.value = hall.texture; tiles.U.lrect.value.set(HR.x, HR.y, HR.w, HR.h); }
  const U = tiles.U; U.actor.value = sheet.texture; U.ghost.value = ghost.texture; U.arect.value.set(SR.x, SR.y, SR.w, SR.h); drawn = null; ghostAt = null;
}
function wipe(rt) { const R = room.R, c = R.getClearColor(new T.Color()), a = R.getClearAlpha(); R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.setClearColor(c, a); }
const pointer = { on: false, x: 0, y: 0, sx: 0, sy: 0 };
/** Where it has to turn its head to look at you, in degrees. */
function you(t) {
  const p = pointer; if (t < C.floor) return [22 + p.sx, 3 + p.sy]; const a = (-Math.atan2(X0 - 0.1 - cam.position.x, cam.position.z - 0.46) * 180) / Math.PI; return [27 + a + p.sx, 3 + p.sy];
}
const lift = (t) => 0.07 * (1 - ss(C.pop, C.floor - 0.1, t));
function stand(t) { // t < 0: still being painted
  const a = cub(Math.max(t, 0), you(t)), made = t < 0 ? clamp((t + PRE - 4.9) / 3.6) * 1.3 : 9, up = lift(t);
  if (t < 0) { a.P.open = 1; a.P.gx = a.P.gy = 0; }
  pose(a.P); for (const g of [A.group, A.body]) { g.position.set(X0 + a.x, a.y + up, a.z); g.rotation.y = (a.yaw * Math.PI) / 180; g.scale.setScalar(1.25); g.updateMatrixWorld(true); }
  A.uni.glass.value.set(X0 + a.hole[0], a.hole[1] + up, a.hole[2], t > C.bow ? a.glass : 0); A.uni.made.value = made;
  for (const g of [A.group, A.body]) g.children.slice(-2).forEach((m) => (m.visible = made > 1)); A.eyes[0].u.alive.value = clamp((t + 1.75) / 0.25); A.eyes[1].u.alive.value = clamp((t + 1.05) / 0.25); return a;
}
function skinOfWall(t, a) {
  const U = tiles.U, h = U.hole.value, up = lift(t); let r = 0;
  if (t > C.paw && t < C.pop) h.set(X0 + a.hole[0], a.hole[1] + up, (r = a.hole[2]), 0);
  else if (t >= C.pop && t < C.floor + 0.7) { const k = t - C.floor; r = k < -0.1 ? 0.235 + 0.06 * ss(C.pop, C.pop + 0.3, t) : 0.295 * Math.max(0, 1 - ss(-0.1, 0.34, k)); h.set(X0 - 0.1, 0.62 - 0.12 * ss(C.pop, C.floor, t), r, 0); } else h.set(0, 0, 0, 0);
  const K = [[C.bonk, X0 - 0.1, 0.56, 0.55], [C.floor + 0.2, X0 - 0.1, 0.5, 0.5], [C.paw, X0 - 0.01, 0.62, 0.16]].find(([b]) => t >= b && t < b + 1.1); U.knock.value.set(...(K ? [K[1], K[2], 1.5 * (t - K[0]), K[3] * Math.exp(-3.4 * (t - K[0])) * (1 - ss(0.8, 1.1, t - K[0]))] : [0, 0, 0, 0]));
  const b = t - C.bonk, puff = b > 0 && b < 2.6 ? 0.62 * ss(0, 0.3, b) * (1 - ss(0.7, 2.6, b)) : 0, br = t > C.up + 0.4 && t < C.head ? 0.30 * Math.max(0, Math.sin(((t - C.up - 0.4) * 2 * Math.PI) / 1.5)) ** 1.5 * (1 - ss(C.head - 0.2, C.head, t)) : 0;
  if (puff) U.fog.value.set(X0 - 0.1, 0.50, 0.10 + 0.05 * ss(0, 0.5, b), puff); else U.fog.value.set(X0 - 0.09, 0.715, 0.075, br);
  U.gone.value = ss(C.floor - 0.35, C.floor + 0.1, t) * 0.96;
}
const nose = new T.Vector3();
function paintSheet(rt, a, t, only, home = true) {
  const R = room.R, auto = R.autoClear; R.autoClear = false; wipe(rt); A.uni.clip.value = t > C.bonk && !only ? -1 : 0;
  if (!only) {
    shade.uni.at.value.set(X0 + a.x, 0.07, a.z, 0); shade.uni.k.value = home ? (t < 0 ? ss(-PRE + 7.2, -PRE + 8.8, t) : 1) * (1 - clamp(a.y * 5)) * (t > C.up ? 1 - ss(C.up, C.up + 0.5, t) : 1) : 0; if (home) R.render(under, eye);
    pack.all.forEach((m, i) => { const u = shades[i].uni; u.at.value.set(X0 + m.at[0], 0.07 + m.g, m.at[1], 0); u.size.value.set(m.adult ? 1.9 : 0.95, m.adult ? 1.5 : 0.9); u.k.value = m.shade * (m.id == 'father' ? 1.1 : 0.9); R.render(shades[i].scene, eye); });
    for (const m of pack.all) if (m.A.group.visible) R.render(m.A.group, eye);
    if (t > -4) breath.forEach((b, i) => { const m = pack.by[['father', 'mother'][i]]; b.set(t + 4 - i * 1.3 + 40, pack.nose(m.id, nose), Math.cos(((m.yaw + 0) * Math.PI) / 180) > 0 ? 1 : -1, m.beat, i ? 0.85 : 1.25); if (b.m.visible) R.render(b.m, eye); });
  }
  if (home) R.render(A.group, eye); if (!only) { if (fly.wall.visible) R.render(fly.wall, eye); if (flecks.wall.visible) R.render(flecks.wall, eye); }
  R.setRenderTarget(null); R.autoClear = auto;
}
function paintHall() { if (hallSeen && room.spot(X0 + 0.5, HR.y + 0.1)[1] < 0) return; hallSeen = true; const R = room.R, auto = R.autoClear; R.autoClear = false; wipe(hall); if (loft.B.group.visible) { loft.A.group.visible = false; R.render(loft.group, eye2); loft.A.group.visible = true; loft.B.group.visible = false; R.render(loft.group, eye2); loft.B.group.visible = true; } else R.render(none, eye2); R.setRenderTarget(null); R.autoClear = auto; }
/** One drawing. */
function draw(t) {
  if (t >= C.pop && ghostAt == null) { const g = stand(C.sit + 1.02); paintSheet(ghost, g, C.sit + 1.02, true, true); ghostAt = 1; } else if (t < C.pop) ghostAt = null;
  const a = stand(t); fly.set(t, X0); flecks.uni.t.value = t; flecks.set(t, X0, (q) => { const s = cub(q); return [s.x, s.y + lift(q), s.z]; }); skinOfWall(t, a); loft.set(t, t - HER, X0, [clamp(pointer.sx / 36, -1, 1), clamp(pointer.sy / 16, -1, 1)], t < 0 ? clamp((t + PRE - 0.7) / 3.4) * 1.3 : 9, clamp((t + 0.75) / 0.25)); paintHall(); pack.set(t, X0, (q) => cub(Math.max(q, 0)), [clamp(pointer.sx / 36, -1, 1), clamp(pointer.sy / 16, -1, 1)]);
  const out = t > C.paw; A.body.visible = out; const wasOut = spot.visible; spot.visible = t > C.pop; if (out) { const f = ss(C.pop + 0.2, C.floor + 0.05, t); spot.position.set(X0 + a.x + 0.02, 0.004, a.z - 0.02); spot.material.opacity = 0.62 * f * (1 - clamp(a.y * 3)); }
  paintSheet(sheet, a, t, false, t < C.floor + 0.3);
  if (out || wasOut || fly.room.visible) room.R.shadowMap.needsUpdate = true; api.count++; api.last = a;
}

// ---------------- the page ----------------
const slow = (q) => 0.5 - Math.sin(Math.asin(1 - 2 * q) / 3);
function when(S, len, t, u) { const n = S.n, r = rng(5), sc = new Float32Array(n), id = [...Array(n).keys()]; for (let i = 0; i < n; i++) { const x = S.p(i, 0), y = S.p(i, 1); sc[i] = Math.hypot(x - 1.3, (y - 0.95) * 1.2) / 1.7 + [0, 0.14, 0.3, 0.44, 0.7][S.l(i)] + (r() - 0.5) * 0.12; u[i] = clamp(len[i] / (0.6 + S.r(i) * 34), 0.08, 0.5); } id.sort((a, b) => sc[a] - sc[b]).forEach((i, j) => (t[i] = 5.0 * slow(j / n))); }
function hang(done) { const s = 0.80; snow = tiles.painting('snow', X0 - 1.0, 2.30, s, when); snow.wait0 = 0.35; tiles.hang([snow]); tiles.U.load.value = 1.0; tiles.start(done); }
const HER = 47; const CH = [['paint', -PRE, 'Painted'], ['look', 0, 'Wakes up'], ['shake', 6.75, 'Shakes'], ['run', 9.9, 'Runs'], ['glass', 16.9, 'The glass'], ['out', 20.7, 'Comes out'], ['life', 27.4, 'On the floor'], ['macaw', HER - 0.9, 'The macaw'], ['leaves', HER + M.away - 0.2, 'Leaves'], ['back', HER + M.back - 0.3, 'Returns']], END = 73;
function jump(t, go = play) { now = t; drawn = null; play = go; if (t <= -PRE + 0.01) { tiles.hang([]); hang(false); } else if (snow.on || !snow.now) tiles.finish(); strip(); room.wake(1e6); }
function strip() {
  $('#go').textContent = play ? 'Pause' : 'Play'; $('#time').max = END; const i = CH.findLastIndex((c) => now >= c[1] - 0.01); $$('#parts button').forEach((b, j) => b.setAttribute('aria-current', j == i));
  if (document.activeElement != $('#time') || play) $('#time').value = Math.min(now, END); $('#time').setAttribute('aria-valuetext', `${CH[Math.max(i, 0)][2]}, ${Math.max(0, now + PRE).toFixed(0)} seconds`);
}
$('#parts').innerHTML = CH.map(([k, , n], i) => `<button data-c="${i}">${n}</button>`).join('');
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !tiles) return; if (b.dataset.c) jump(CH[b.dataset.c][1], true); else if (b.id == 'go') { play = !play; if (play && now >= END + 200) jump(0, true); strip(); } else if (b.id == 'again') jump(-PRE, true); });
$('#time').addEventListener('input', (e) => jump(+e.target.value, false));
/** Where to look. Left alone, it rests on the whole room, leans in as the eyes are painted, and steps back once the cub has settled. */
const LEAN = [-5.4, 71.6]; let mode = 'auto';
function focus() { high = now > HER - 1.6 && now < 71.6; const n = tall() || mode == 'near' || (mode == 'auto' && now > LEAN[0] && now < LEAN[1]); if (n != near) { near = n; stage.classList.toggle('room', !near); } }
$('#views').addEventListener('change', (e) => { mode = e.target.value; focus(); room.wake(1e6); });
const names = (v) => (v < 18 ? 'Afternoon' : v < 45 ? 'Golden hour' : v < 62 ? 'Dusk' : 'Lamplight'), hour = (v) => { room.setT(v / 100); $('#light output').textContent = names(v); stage.classList.toggle('night', v > 50); room.wake(3000); };
$('#hour').addEventListener('input', (e) => hour(+e.target.value));
stage.addEventListener('pointermove', (e) => { if (!room) return; const r = stage.getBoundingClientRect(); pointer.on = true; pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; });
stage.addEventListener('pointerleave', () => (pointer.on = false));
function follow(dt) { let gx = 0, gy = 0; if (pointer.on) { const [a, b] = room.spot(X0 - 0.1, 0.55), [c] = room.spot(X0 + 0.9, 0.55), m = c - a; gx = clamp(((pointer.x - a) / m) * 34, -36, 30); gy = clamp(((b - pointer.y) / m) * 24, -15, 17); } const k = 1 - Math.exp(-dt * 7); pointer.sx += (gx - pointer.sx) * k; pointer.sy += (gy - pointer.sy) * k; }
function hello() { const p = tall(), h = $('#hello'); if (near) return; const [a, b] = room.spot(p ? -2.08 : 0.98, 3.3), [c] = room.spot(p ? 2.02 : 2.5, 3.3), w = Math.max(150, c - a); h.style.width = w + 'px'; h.style.fontSize = Math.max(12, Math.min(17, W / 80, p ? 17 : w / 19)) + 'px'; h.style.transform = `translate(${p ? 20 : a}px,${Math.max(10, p ? room.spot(0, 3.34)[1] : b - 58)}px)`; }
function fit() {
  const a = stage.clientWidth, b = stage.clientHeight; if (!room || !a || !b || (a == W && b == H && tiles)) return; W = a; H = b; if (cam?.view?.enabled) cam.clearViewOffset(); view.x = view.y = 0.5; view.z = 0; room.S.inset = { l: 0, r: 0, t: 0, b: 0 }; room.size(W, H); room.snap(); settled = false;
  if (tiles) sheets();
}
const api = (window.__lab = { count: 0, shot(t) { now = t; play = false; drawn = null; settled = false; if (t > -3) tiles.finish(); return new Promise((r) => { api.fresh = 1; api.want = r; }); }, get now() { return now; }, C, view, seek(t) { now = t; play = false; drawn = null; }, set hold(v) { play = !v; }, get X0() { return X0; }, stand, draw, pointer, LIFT, get pack() { return pack; }, get loft() { return loft; }, get hall() { return hall; }, HER, get near() { return near; } });

(async () => {
  try {
    const [data, b1, b2, meta, b3, meta3, b4, meta4, b5, meta5] = await Promise.all([fetch('room.json').then((r) => r.json()), fetch('snow.bin').then((r) => r.arrayBuffer()), fetch('cub.bin').then((r) => r.arrayBuffer()), fetch('cub.json').then((r) => r.json()), fetch('wolf.bin').then((r) => r.arrayBuffer()), fetch('wolf.json').then((r) => r.json()), fetch('macaw.bin').then((r) => r.arrayBuffer()), fetch('macaw.json').then((r) => r.json()), fetch('limb.bin').then((r) => r.arrayBuffer()), fetch('limb.json').then((r) => r.json()), ...['60px Gloock', '500 40px Oswald', '40px "Libre Caslon Text"', 'italic 40px "Libre Caslon Text"', '600 40px "Archivo Narrow"', '500 40px Figtree', '700 40px Figtree', '800 40px Figtree'].map((f) => document.fonts.load(f).catch(() => {}))]);
    data.books.forEach((b) => { b.now = b.group == 'Reading now'; b.y = +b.d.slice(0, 4) || 0; });
    room = lib.createRoom($('#room'), data, calm); room.S.shelf = false; room.S.deep = false; room.setLook('azul'); room.setT(0.14);
    const render = room.R.render.bind(room.R); room.R.render = (s, c) => { if (!cam && c.isPerspectiveCamera && s == room.sleeves[0].parent) cam = c; render(s, c); };
    fit(); await room.prepare(); const scene = room.sleeves[0].parent; bin = b1;
    tiles = createTiles(room, bank, bin, { x: X0 - 1.06, y: 0.0, w: 2.0, h: 2.35, ppm: 1000 });
    A = createActor(b2, meta); pose = createRig(A); A.uni.ink.value = 1.42; shade = createShade(); fly = createFly(); flecks = createFlecks(); under = new T.Scene(); under.add(shade.m); pack = createPack({ cub: [b2, meta], wolf: [b3, meta3] }); loft = createLoft({ macaw: [b4, meta4], limb: [b5, meta5] }); pack.bird = () => loft.seen; breath = [createBreath(), createBreath()]; shades = pack.all.map(() => { const s = createShade(), scene = new T.Scene(); scene.add(s.m); return { ...s, scene }; });
    // a body in the room also takes the light away from the floor just under it
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#999'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    spot = new T.Mesh(new T.PlaneGeometry(0.46, 0.62), new T.MeshBasicMaterial({ color: 0, alphaMap: new T.CanvasTexture(cv), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor })); spot.rotation.x = -Math.PI / 2; spot.visible = false;
    A.body.visible = false; fly.room.visible = flecks.room.visible = false; scene.add(A.body, fly.room, flecks.room, spot); await room.R.compileAsync?.(scene, cam ?? eye ?? new T.PerspectiveCamera()).catch(() => {});
    sheets(); mode = $('#views input:checked').value; focus(); stage.classList.toggle('room', !near); hang(calm.matches); if (calm.matches) { play = false; now = STILL; }
    new ResizeObserver(fit).observe(stage); hour(+$('#hour').value); let was = performance.now(), said = 0; Object.assign(api, { room, tiles, A, fly, get sheet() { return sheet; } });
    let tick = [], lastF = 0; room.onframe = () => {
      { const n = performance.now(); if (lastF) tick.push(n - lastF); lastF = n; if (tick.length >= 90) { const m = [...tick].sort((a, b) => a - b)[45]; $('#fps').textContent = Math.round(1000 / m) + ' frames a second'; tick = []; } }
      if (api.want && api.fresh-- <= 0) { api.want($('#room').toDataURL('image/jpeg', 0.93)); api.want = null; }
      const n = performance.now(), dt = Math.min(0.1, (n - was) / 1000); was = n; if (window.__hold) { lens(1); } else { if (play) now += dt; if (play || snow.on) tiles.frame(play ? dt : 0); lens(dt); } follow(dt);
      const q = Math.floor(now * 12 + 1e-6) / 12; if (q !== drawn || (!play && pointer.on && n - said > 83)) { drawn = q; draw(q); said = n; strip(); } hello(); room.wake(2000);
    };
    room.snap(); room.wake(1e6); strip(); document.body.classList.add('ready');
  } catch (e) { console.error(e); $('#load').textContent = 'This page needs 3D graphics (WebGL), and this browser could not start them.'; }
})();
