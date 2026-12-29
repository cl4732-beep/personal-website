import * as T from 'three';import fs from 'fs';import { createRig } from './rig.js';import { cub } from './acts.js';
const meta=JSON.parse(fs.readFileSync('cub.json')),J=meta.joint.map(j=>new T.Vector3(...j)),ix=Object.fromEntries(meta.names.map((k,i)=>[k,i])),bones=meta.names.map(()=>({m:new T.Matrix4()}));
const u=()=>({open:{},gaze:{value:new T.Vector2()},wide:{},cross_:{}}),A={ix,J,bones,parent:meta.parent,eyes:[{u:u()},{u:u()}],upload(){}},pose=createRig(A);
// how far each paw ends up from where it was told to stand, in mm on the wall
const bad={};for(let i=0;i<=26*12;i++){const t=i/12,a=cub(t);pose(a.P);for(const [n,b,s] of [['FL','handL',-1],['FR','handR',1],['HL','footL',-1],['HR','footR',1]]){const f={...a.P}[n]||[0,0,0],p=J[ix[b]].clone().applyMatrix4(bones[ix[b]].m),e=Math.hypot(p.x-f[0],p.y-f[1],p.z-f[2]*s)*1250;if(e>4)(bad[n]??=[]).push(t.toFixed(1)+':'+e.toFixed(0))}}
for(const k in bad)console.log(k,bad[k].join(' '));
