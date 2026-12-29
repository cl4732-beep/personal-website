import * as T from 'three';
import { createActor, PAINT, LIFT } from './actor.js';
import * as rig from './rig.js';
import { cub } from './acts.js';
import { createBird, PERCH } from './bird.js';
window.go = async () => {
  const [buf, meta] = await Promise.all([fetch('cub.bin').then((r) => r.arrayBuffer()), fetch('cub.json').then((r) => r.json())]);
  const cv = document.querySelector('canvas'), R = new T.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }); R.autoClear = false;
  const A = createActor(buf, meta), scene = new T.Scene(); scene.add(A.group);
  const q = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), comp = new T.ShaderMaterial({ uniforms: { t: { value: null }, lift: LIFT }, depthTest: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D t;${PAINT}void main(){vec4 c=texture2D(t,u);vec3 o=vec3(.93,.945,.95)*paintOf(c.rgb*2.3);gl_FragColor=vec4(pow(o,vec3(1./2.2)),1.);}` }); q.add(new T.Mesh(new T.PlaneGeometry(2, 2), comp));
  const pose = rig.createRig(A); window.A = A; const [wb, wm] = await Promise.all([fetch('wolf.bin').then((r) => r.arrayBuffer()), fetch('wolf.json').then((r) => r.json())]);
  const amber = { iris: [0, 2.1, 0.22], deep: [0.15, 1.5, 0.75] }, who = { cub: [A, pose], father: createActor(wb, wm, { coat: 0, ...amber }), mother: createActor(wb, wm, { coat: 1, ...amber }), black: createActor(buf, meta, { tone: [0.55, 0.66] }), grey: createActor(buf, meta, { tone: [1.12, 0.05] }) };
  for (const k in who) if (k != 'cub') { const B = who[k]; who[k] = [B, rig.createRig(B)]; scene.add(B.group); B.group.visible = false; }
  { const [mb, mm] = await Promise.all([fetch('macaw.bin').then((r) => r.arrayBuffer()), fetch('macaw.json').then((r) => r.json())]), B = createActor(mb, mm), po = createBird(B, mm); who.macaw = [B, po]; B.uni.glass.value.set(0, 0, 0, 0); scene.add(B.group); }
  { const [mb, mm] = await Promise.all([fetch('toucan.bin').then((r) => r.arrayBuffer()), fetch('toucan.json').then((r) => r.json())]), B = createActor(mb, mm, { wine: 0.80 }), po = createBird(B, mm); who.toucan = [B, po]; B.uni.glass.value.set(0, 0, 0, 0); scene.add(B.group); }
  { const [mb, mm] = await Promise.all([fetch('bough.bin').then((r) => r.arrayBuffer()), fetch('bough.json').then((r) => r.json())]), B = createActor(mb, mm); B.group.children.slice(-2).forEach((e) => (e.visible = false)); B.uni.glass.value.set(0, 0, 0, 0); who.bough = [B, () => B.upload()]; scene.add(B.group); }
  /** cells: [{pose, yaw, pitch, dist, at:[x,y,z]}] */
  window.draw = (cells, cols, cw, ch, hue) => {
    const rows = Math.ceil(cells.length / cols); R.setPixelRatio(1); R.setSize(cols * cw, rows * ch, false); cv.style.width = cols * cw + 'px';
    const rt = new T.WebGLRenderTarget(cw * (window.ss||1), ch * (window.ss||1), { type: T.HalfFloatType, samples: 4 }); comp.uniforms.t.value = rt.texture;
    const t0 = performance.now(); cells.forEach((c, i) => {
      for (const k in who) who[k][0].group.visible = k == (c.who || 'cub'); if (c.who && c.who != 'cub') { const [B, po] = who[c.who]; B.uni.glass.value.set(0, 0, 0, 0); if (c.who == 'macaw' || c.who == 'toucan') po({ ...PERCH, ...c.pose }); else po(typeof c.pose == 'string' ? rig[c.pose] : { ...rig[c.from || 'STAND'], ...c.pose }); }
      if (c.act != null) { const a = cub(c.act); pose(a.P); A.group.position.set(a.x, a.y, a.z); A.group.rotation.y = (a.yaw * Math.PI) / 180; A.group.scale.setScalar(1.25); A.uni.glass.value.set(...a.hole, a.glass); } else { A.group.position.set(0, 0, 0); A.group.rotation.y = 0; A.group.scale.setScalar(1); A.uni.glass.value.set(0, 0, 0, 0);
      pose(typeof c.pose == 'string' ? rig[c.pose] : { ...rig[c.from || 'REST'], ...c.pose }); } const cam = new T.PerspectiveCamera(20, cw / ch, 0.05, 20), a = c.at || [-0.01, 0.27, 0], d = c.dist || 1.9, y = c.yaw || 0, p = c.pitch ?? 0.06; cam.position.set(a[0] + d * Math.sin(y) * Math.cos(p), a[1] + d * Math.sin(p), a[2] + d * Math.cos(y) * Math.cos(p)); cam.lookAt(...a); if (c.act != null) { const f = c.at || [-0.05, 0.36, 0]; cam.fov = c.fov || 11; cam.updateProjectionMatrix(); cam.position.set(-0.6, 1.15, 5.2); cam.lookAt(...f); }
      R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(scene, cam); R.setRenderTarget(null); R.setViewport((i % cols) * cw, (rows - 1 - Math.floor(i / cols)) * ch, cw, ch); R.render(q, oc);
    }); R.getContext().readPixels(0,0,1,1,6408,5121,new Uint8Array(4)); window.ms = (performance.now() - t0) / cells.length; rt.dispose();
  };
  document.body.className = 'ready';
};
go();
