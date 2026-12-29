// The test page: the site's own room with the new pieces in it, and a strip to choose versions.
import * as lib from '/home/user/personal-website/src/room/room.js';
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  calm = matchMedia('(prefers-reduced-motion:reduce)'),
  stage = $('#stage'),
  KEY = 'room-pieces-1';
const TABS = [
  { id: 'shirt', name: 'The shirt', show: 'Look closer', v: [
    ['drape', 'Over the edge', 'Laid under the lamp, with the 9 hanging down the front of the cabinet over the empty end of the books. This is the closest to what you described, and my pick.'],
    ['corner', 'Over the corner', 'Thrown across the right corner, so half falls down the front and half down the side. More casual, but the 9 folds.'],
    ['peg', 'On a hanger', 'Hung on the wall to the right of the cabinet. The name and number read clearly, but it looks more like a display and phones crop it.'],
    ['', 'Without it', 'The room as it is today.'] ] },
  { id: 'prizes', name: 'Trophy and medals', show: 'Pick up the trophy', v: [
    ['ledge', 'End of the essay shelf', 'The trophy takes the free place at the end of the lower shelf, with both medals on brass hooks above it. My pick. Your tenth essay will need that place, so the pieces would move then.'],
    ['top', 'Cabinet and curtain rod', 'The trophy stands on the cabinet by the speaker. The medals are slung over the end of the curtain rod, as you might leave them after a race.'],
    ['shelf', 'A shelf of their own', 'A small walnut shelf on the right wall, with the medals hanging under it. The camera steps back a little to fit it in. Phones crop it.'],
    ['', 'Without them', 'The room as it is today.'] ] },
  { id: 'strava', name: 'Strava', show: 'Pick it up', v: [
    ['gold', 'Gold records', 'Musicians get a gold record; you get one for each year in the top 1%. Intensity: twelve tracks, one a month, as wide as that month\'s hours. Consistency: a mark on the rim for every active day, a gap for every day off.'],
    ['pegs', 'One in a hundred', 'Four walnut blocks, one a year. Each has a hundred pegs, and one is brass: that is the top 1%. (For 2025 it would be one in 250.) It stands on the cabinet under the window.'],
    ['poster', 'The poster', 'A screen print with twelve ridges, one for each month of 2026. July, your biggest month, is the tallest. It is the easiest to read and the least unusual.'],
    ['', 'Without it', 'The room as it is today.'] ] },
  { id: 'motion', name: 'Motion', many: true, v: [
    ['air', 'A breeze', 'Sweep the pointer across the room. Curtains, leaves, shirt and medals move as you pass, and settle by themselves. Do it slowly and it barely stirs.', 'Show me'],
    ['pick', 'Pick things up', 'Click the trophy, a medal or the Strava piece. It comes to your hand, turns to face you and catches the light. Drag to spin it.', 'Show me'],
    ['dust', 'Dust in the sun', 'Fine dust that only shows where sunlight crosses the room, and curls away from the pointer. It disappears after dark.', 'Show me'],
    ['ball', 'A goal', 'Click the shirt and a football bounces through the room, knocking the medals as it passes. Nothing on the page says so: it is there to be found.', 'Show me'] ] },
];
const FACTS = {
  trophy: ['El Cruce, first place', 'Men 30 to 34. Three days of trail running around Bariloche, Argentina, from 9 to 11 December 2026.', '88 km and 3,900 m of climbing, by my watch.'],
  cruce: ['El Cruce, finisher', 'The 24th edition, December 2026. The sky in the medal is cut away, so the room shows through.', ''],
  rio: ['Maratona do Rio, 42K', 'Rio de Janeiro, 22 June 2025.', '3:05, by my watch.'],
  gold: ['Four gold records', 'Top 1% on Strava in hours logged and in days active, four years running. In 2025 it was the top 0.4% in both.', 'Each track is a month, as wide as its hours. Each mark on the rim is an active day.'],
  pegs: ['One in a hundred', 'Top 1% on Strava in hours logged and in days active, four years running.', '2,424 hours over 1,349 days, from 2023 to 2026.'],
  poster: ['684 hours', 'Every ridge is a month of 2026. July is the tallest, at 69 hours.', 'Top 1% on Strava in hours logged and in days active, four years running.'],
};
const start = { shirt: 'drape', prizes: 'ledge', strava: 'gold', air: 1, pick: 1, dust: 1, ball: 1, notes: {}, hour: 24 };
let st = { ...start }, tab = 'shirt', last = 'air', room, W = 1, H = 1;
try { st = { ...start, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {} send(); };
// The choices are also kept with the page, so they can be read without copying them.
let box = null, wait = 0, busy = false, again = false;
const me = (() => { try { return localStorage.getItem(KEY + '-id') || (localStorage.setItem(KEY + '-id', 'v' + Math.random().toString(36).slice(2, 10)), localStorage.getItem(KEY + '-id')); } catch { return 'v0'; } })();
const told = (t) => { const s = $('#kept'); if (s) s.textContent = t; };
function send() { clearTimeout(wait); wait = setTimeout(put, 700); }
async function put() {
  if (!box) return;
  if (busy) { again = true; return; }
  busy = true;
  try { const { hour, ...rest } = st; await box.doc('choices/' + me).set({ ...rest, at: new Date().toISOString() }); told('Saved with the page. Claude can read these.'); }
  catch { told('Not saved with the page. Please copy your choices instead.'); }
  busy = false;
  if (again) { again = false; put(); }
}
const T = () => TABS.find((t) => t.id == tab);

$('#tabs').innerHTML = TABS.map((t) => `<button role="tab" id="t-${t.id}" data-t="${t.id}">${t.name}</button>`).join('');
function strip() {
  const t = T();
  $$('#tabs button').forEach((b) => { const on = b.dataset.t == tab; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  const v = $('#vers');
  v.setAttribute('role', t.many ? 'group' : 'radiogroup');
  v.setAttribute('aria-label', t.name);
  v.innerHTML = t.v.map(([id, n]) => { const on = t.many ? !!st[id] : st[t.id] == id; return `<button role="${t.many ? 'checkbox' : 'radio'}" class="${t.many ? 'tick' : ''}" aria-checked="${on}" data-v="${id}">${n}</button>`; }).join('');
  const cur = t.v.find((x) => x[0] == (t.many ? last : st[t.id]));
  $('#say').innerHTML = (t.many ? `<b>${cur[1]}.</b> ` : '') + cur[2];
  $('#show').textContent = t.many ? 'Show me: ' + cur[1].toLowerCase() : t.show;
  $('#show').hidden = !t.many && !st[t.id];
}
const apply = () => room?.keep.set({ shirt: st.shirt || null, prizes: st.prizes || null, strava: st.strava || null, air: st.air, pick: st.pick, dust: st.dust, ball: st.ball });

function look(v) { room.S.view = v; room.go?.(v); stage.classList.toggle('busy', v != 'room'); }
function hold(id) {
  if (!room.keep.targets.some((h) => h.userData.id == id)) return;
  if (room.S.view != 'room') look('room');
  room.keep.hold(id);
  const [a, b, c] = FACTS[id];
  $('#card h2').textContent = a; $('#card .a').textContent = b; $('#card .b').textContent = c;
  $('#card').hidden = false; stage.classList.add('busy', 'hand');
}
function back() {
  room.keep.drop(); $('#card').hidden = true; stage.classList.remove('busy', 'hand');
  if (room.S.view != 'room') look('room');
}
let demo = 0;
function show() {
  const t = T();
  clearInterval(demo);
  back();
  if (tab == 'shirt') { look('shirt'); $('#show').textContent = 'Step back'; return; }
  if (tab == 'prizes') return hold('trophy');
  if (tab == 'strava') return hold(st.strava);
  if (!st[last]) { st[last] = 1; save(); apply(); strip(); }
  if (last == 'pick') return hold(st.prizes ? 'rio' : st.strava || 'trophy');
  if (last == 'ball') return room.keep.goal();
  // sweep an invisible hand across the room
  let n = 0;
  demo = setInterval(() => { n++; const u = n / 26; if (u > 2) return clearInterval(demo); const x = u < 1 ? -2.4 + u * 5 : 2.6 - (u - 1) * 5; room.keep.brush(x, 1.7 + Math.sin(u * 3) * 0.4, 5); }, 32);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.t) { tab = b.dataset.t; back(); strip(); }
  else if (b.dataset.v != null) {
    const t = T(), v = b.dataset.v;
    if (t.many) { last = v; st[v] = st[v] ? 0 : 1; } else st[t.id] = v;
    back(); save(); apply(); strip();
    $(`#vers [data-v="${v}"]`).focus();
  } else if (b.id == 'show') { if (room.S.view == 'shirt') { back(); strip(); } else show(); }
  else if (b.id == 'putback') back();
  else if (b.id == 'phone') { const on = $('#well').classList.toggle('phone'); b.setAttribute('aria-pressed', on); fit(); room.snap(); }
  else if (b.id == 'mine') panel(true);
  else if (b.id == 'shut') panel(false);
  else if (b.id == 'copy') copy();
});
$('#tabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const i = (TABS.findIndex((t) => t.id == tab) + d + TABS.length) % TABS.length; tab = TABS[i].id; back(); strip(); $('#t-' + tab).focus(); });
addEventListener('keydown', (e) => { if (e.key == 'Escape') { panel(false); back(); strip(); } });

const line = (t) => (t.many ? t.v.filter((x) => st[x[0]]).map((x) => x[1]).join(', ') || 'None' : t.v.find((x) => x[0] == st[t.id])[1]);
function panel(on) {
  $('#panel').hidden = !on;
  if (!on) return;
  $('#list').innerHTML = TABS.map((t) => `<label for="n-${t.id}">${t.name}<span>${line(t)}</span></label><textarea id="n-${t.id}" data-n="${t.id}" placeholder="Anything to change?"></textarea>`).join('');
  $$('[data-n]').forEach((x) => { x.value = st.notes[x.dataset.n] || ''; x.oninput = () => { st.notes[x.dataset.n] = x.value; save(); }; });
  told(box ? 'Changes are saved with the page. Claude can read these.' : 'Copy these and paste them in our chat.');
  $('#done').textContent = ''; $('#out').hidden = true; $('#n-shirt').focus();
}
async function copy() {
  const s = TABS.map((t) => `${t.name}: ${line(t)}${st.notes[t.id] ? '\n  Note: ' + st.notes[t.id] : ''}`).join('\n');
  try { await navigator.clipboard.writeText(s); $('#done').textContent = 'Copied. Paste it in our chat.'; }
  catch { const o = $('#out'); o.hidden = false; o.value = s; o.select(); $('#done').textContent = 'Select this text and copy it.'; }
}

// ---- the stage
function fit() {
  W = stage.clientWidth; H = stage.clientHeight;
  if (!room || !W || !H) return;
  stage.classList.toggle('narrow', W / H < 0.95);
  room.S.inset = { l: 0, r: 0, t: 0, b: 0 };
  room.size(W, H);
}
function hang() {
  const p = W / H < 0.95, h = $('#hello'), put = (el, x, y) => (el.style.transform = `translate(${x}px,${y}px)`);
  const [a, b] = room.spot(p ? -2.08 : 0.98, 3.3), [c] = room.spot(p ? 2.02 : 2.4, 3.3);
  const px = Math.max(12, Math.min(17, W / 80));
  h.style.width = Math.max(150, c - a) + 'px'; h.style.fontSize = px + 'px';
  put(h, p ? 20 : a, Math.max(10, p ? room.spot(0, 3.34)[1] : b - 58));
  const at = [[1.16, !p && W < 1150 ? 2.5 : 2.66, 0.1], [0, 0.55, 0.4], [-1.42, 1.32, 0.2]];
  $$('.sign').forEach((s, i) => { const [x, y] = room.spot(...at[i]); const w = s.offsetWidth; put(s, Math.max(6, Math.min(W - w - 6, x - w / 2)), y - 20); });
}
let down = null, was = null;
const xy = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
stage.addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,#light')) return;
  const [x, y] = xy(e); down = { x, y, moved: 0 }; was = { x, y, t: e.timeStamp };
  if (room?.keep.held) { room.keep.grip(true); stage.setPointerCapture(e.pointerId); }
});
stage.addEventListener('pointermove', (e) => {
  if (!room) return;
  const [x, y] = xy(e), dt = Math.max(8, e.timeStamp - (was?.t ?? 0)), dx = x - (was?.x ?? x), dy = y - (was?.y ?? y);
  if (down) down.moved += Math.abs(dx) + Math.abs(dy);
  if (room.keep.held) { if (down) room.keep.turn(dx, dy); }
  else {
    // where the pointer is on the wall, and how fast it crosses it
    const [x0, y0] = room.spot(0, 0), [x1] = room.spot(1, 0), [, y1] = room.spot(0, 1);
    room.keep.brush((x - x0) / (x1 - x0), (y0 - y) / (y0 - y1), Math.hypot(dx, dy) / (x1 - x0) / (dt / 1000));
    const h = e.pointerType == 'mouse' ? room.pick(x, y) : null, k = h?.kind == 'keep' ? h : null;
    room.S.hover = k; stage.classList.toggle('hit', !!k);
  }
  room.look?.(x, y);
  room.par && ((room.par.x = (x / W) * 2 - 1), (room.par.y = 1 - (y / H) * 2));
  was = { x, y, t: e.timeStamp };
});
stage.addEventListener('pointerup', (e) => {
  room?.keep.grip(false);
  const d = down; down = null;
  if (!room || !d || d.moved > 8) return;
  const [x, y] = xy(e);
  if (room.keep.held) return back();
  const h = room.pick(x, y);
  if (h?.kind != 'keep') { if (room.S.view == 'shirt') { back(); strip(); } return; }
  if (h.id == 'shirt') { if (st.ball) room.keep.goal(); else if (room.S.view == 'room') { look('shirt'); } return; }
  if (st.pick) hold(h.id);
});
const names = (v) => (v < 18 ? 'Afternoon' : v < 45 ? 'Golden hour' : v < 62 ? 'Dusk' : 'Lamplight');
$('#hour').value = st.hour;
$('#hour').addEventListener('input', (e) => { st.hour = +e.target.value; save(); room?.setT(st.hour / 100); $('#light output').textContent = names(st.hour); });
$('#light output').textContent = names(st.hour);

(async () => {
  strip();
  let had = false; try { had = !!localStorage.getItem(KEY); } catch {}
  window.claude?.use?.('db').then((d) => { box = d; if (d && had) put(); }).catch(() => {});
  try {
    await Promise.all(['60px Gloock', '500 40px Oswald', '40px "Libre Caslon Text"', 'italic 40px "Libre Caslon Text"', '600 40px "Archivo Narrow"', '500 40px Figtree', '700 40px Figtree', '800 40px Figtree'].map((f) => document.fonts.load(f).catch(() => {})));
    const data = await fetch('room.json').then((r) => r.json());
    data.books.forEach((b) => { b.now = b.group == 'Reading now'; b.y = +b.d.slice(0, 4) || 0; });
    data.keep = 'keep/';
    room = lib.createRoom($('#room'), data, calm);
    window.__lab = { room, st, hold, back, look, fit };
    room.calm = calm; room.S.shelf = false; room.S.deep = false;
    room.setLook('teal'); room.setT(st.hour / 100);
    await apply();
    fit();
    new ResizeObserver(fit).observe(stage);
    await room.prepare();
    room.onframe = hang;
    room.snap(); hang();
    document.body.classList.add('ready');
    const hot = window.claude?.hot, was = (d) => { if (d?.tab) { tab = d.tab; strip(); } if (d?.open) panel(true); };
    hot?.snapshot?.(() => ({ tab, open: !$('#panel').hidden }));
    hot?.ready ? hot.ready(was) : was(hot?.data);
  } catch (e) { console.error(e); $('#load').textContent = 'This page needs 3D graphics (WebGL), and this browser could not start them.'; }
})();
