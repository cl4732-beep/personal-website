// cloth.mjs <drape|corner|peg> : lets a shirt fall and writes where it comes to rest
import fs from 'fs';
const how=process.argv[2]||'drape',G=.0135;
// half outline of a football shirt laid flat, centre line at x=0, collar at y=0, hem at -.72
const half=[[.075,0],[.215,-.045],[.40,-.235],[.315,-.315],[.262,-.262],[.268,-.45],[.275,-.72]];
const poly=[...half.map(p=>p),[0,-.728],...half.map(([x,y])=>[-x,y]).reverse(),[-.04,-.018],[0,-.024],[.04,-.018]];
const inside=(x,y)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[a,b]=poly[i],[d,e]=poly[j];if(b>y!=e>y&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const near=(x,y)=>{let B=1e9,q;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const[a,b]=poly[i],[d,e]=poly[j],t=Math.min(1,Math.max(0,((x-a)*(d-a)+(y-b)*(e-b))/((d-a)**2+(e-b)**2))),X=a+t*(d-a),Y=b+t*(e-b),D=Math.hypot(x-X,y-Y);if(D<B)B=D,q=[X,Y]}return[B,...q]};
const id=new Map(),uv=[];const nx=Math.ceil(.42/G),ny=Math.ceil(.74/G);
for(let j=0;j<=ny;j++)for(let i=-nx;i<=nx;i++){let x=i*G,y=-j*G;const[d,X,Y]=near(x,y),ins=inside(x,y);if(ins||d<G*.55){if(!ins||d<G*.45){x=X;y=Y}id.set(i+','+j,uv.length);uv.push([x,y])}}
const g=(i,j)=>id.get(i+','+j),tri=[];
for(let j=0;j<=ny;j++)for(let i=-nx;i<=nx;i++){const a=g(i,j),b=g(i+1,j),c=g(i,j+1),d=g(i+1,j+1);const n=[a,b,c,d].filter(v=>v!=null).length;const T=(p,q,r)=>{const A=(uv[q][0]-uv[p][0])*(uv[r][1]-uv[p][1])-(uv[r][0]-uv[p][0])*(uv[q][1]-uv[p][1]);const mx=(uv[p][0]+uv[q][0]+uv[r][0])/3,my=(uv[p][1]+uv[q][1]+uv[r][1])/3;if(Math.abs(A)>1e-6&&inside(mx,my))tri.push(A>0?[p,q,r]:[p,r,q])};if(n==4){if((i+j)&1){T(a,c,b);T(b,c,d)}else{T(a,c,d);T(a,d,b)}}else if(n==3)T(...[a,b,c,d].filter(v=>v!=null))}
const N=uv.length,E=new Map(),link=(a,b,s)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!E.has(k))E.set(k,[a,b,Math.hypot(uv[a][0]-uv[b][0],uv[a][1]-uv[b][1]),s])};
for(const t of tri){link(t[0],t[1],1);link(t[1],t[2],1);link(t[2],t[0],1)}
for(const[k,a]of id){const[i,j]=k.split(',').map(Number);for(const[di,dj]of[[2,0],[0,2],[2,2],[2,-2]]){const b=g(i+di,j+dj),m=g(i+di/2,j+dj/2);if(b!=null&&m!=null)link(a,b,.05)}}
const C=[...E.values()];
// colour the constraints so the order never pulls one way
C.sort(()=>Math.random()-.5);
const P=new Float64Array(N*3),Q=new Float64Array(N*3),fix=new Uint8Array(N);
const TOP=.86,FR=.385,RT=2.355,th=.007;
let r=()=>Math.random();
const lay=(cx,cz,rot,h)=>uv.forEach(([x,y],i)=>{const X=x*Math.cos(rot)-y*Math.sin(rot),Y=x*Math.sin(rot)+y*Math.cos(rot);P[i*3]=cx+X;P[i*3+1]=h+Math.sin(x*23+y*7)*.004+r()*.002;P[i*3+2]=cz-Y});
if(how=='drape')lay(2.02,.212,.07,TOP+.02);
if(how=='corner')lay(2.16,.17,.62,TOP+.02);
const HX=2.75,HY=1.2;
if(how=='peg'){// on a hanger: the shoulders follow the wood
 uv.forEach(([x,y],i)=>{P[i*3]=HX+x*.96;P[i*3+1]=HY+y;P[i*3+2]=.045+.018*Math.sin(x*31+1)*Math.min(1,-y*4)+r()*.002});
 uv.forEach(([x,y],i)=>{const a=Math.abs(x),e=a<.075?-.02:-(a-.075)*.32;if(a<.2&&a>.03&&y>e-.012){fix[i]=1;P[i*3]=HX+x*.96;P[i*3+1]=HY+y;P[i*3+2]=.05}})}
else uv.forEach((_,i)=>{if(Math.hypot(P[i*3]-2.1,P[i*3+2]-.2)<.066){fix[i]=1;P[i*3+1]=TOP+.008}});
Q.set(P);
const boxes=[[-9,RT,-9,TOP,-9,FR],[1.57,1.79,TOP,1.3,-1,.3]];// cabinet, speaker
const dt=1/60/10,frames=how=='peg'?420:430;
for(let f=0;f<frames;f++){const damp=f<frames*.6?.9985:.99;
 for(let s=0;s<10;s++){
  for(let i=0;i<N;i++){if(fix[i])continue;for(let a=0;a<3;a++){const k=i*3+a,v=(P[k]-Q[k])*damp;Q[k]=P[k];P[k]+=v+(a==1?-9.8*dt*dt:0)}}
  for(let it=0;it<8;it++)for(const[a,b,L,k]of C){const x=P[b*3]-P[a*3],y=P[b*3+1]-P[a*3+1],z=P[b*3+2]-P[a*3+2],d=Math.hypot(x,y,z)||1e-9,wa=fix[a]?0:1,wb=fix[b]?0:1,w=wa+wb;if(!w)continue;let e=(d-L)/d*k/w;P[a*3]+=x*e*wa;P[a*3+1]+=y*e*wa;P[a*3+2]+=z*e*wa;P[b*3]-=x*e*wb;P[b*3+1]-=y*e*wb;P[b*3+2]-=z*e*wb}
  for(let i=0;i<N;i++){const k=i*3;if(fix[i])continue;
   if(P[k+2]<th){P[k+2]=th;Q[k]+= (P[k]-Q[k])*.3;Q[k+1]+=(P[k+1]-Q[k+1])*.3}
   if(P[k+1]<th)P[k+1]=th;
   for(const[x0,x1,y0,y1,z0,z1]of boxes){const x=P[k],y=P[k+1],z=P[k+2];if(x>x0-th&&x<x1+th&&y>y0-th&&y<y1+th&&z>z0-th&&z<z1+th){const o=[x-x0+th,x1+th-x,y-y0+th,y1+th-y,z-z0+th,z1+th-z];let m=0;for(let q=1;q<6;q++)if(o[q]<o[m])m=q;const a=m>>1,sg=m&1?1:-1;P[k+a]+=sg*o[m];
     // cotton on wood: it grips
     for(let b=0;b<3;b++)if(b!=a)Q[k+b]+=(P[k+b]-Q[k+b])*(y1==TOP?.55:.2)}}}}
}
let mn=[9,9,9],mx=[-9,-9,-9],mv=0;for(let i=0;i<N;i++)for(let a=0;a<3;a++){mn[a]=Math.min(mn[a],P[i*3+a]);mx[a]=Math.max(mx[a],P[i*3+a]);mv=Math.max(mv,Math.abs(P[i*3+a]-Q[i*3+a])/dt)}
let st=0;for(const[a,b,L,k]of C)if(k==1)st=Math.max(st,Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2])/L);
console.log(how,N,'points',tri.length,'faces; box',mn.map(v=>v.toFixed(2)),mx.map(v=>v.toFixed(2)),'fastest',mv.toFixed(3),'m/s; most stretched',st.toFixed(3));
fs.writeFileSync('shirt-'+how+'.json',JSON.stringify({p:[...P].map(v=>Math.round(v*1e4)),uv:uv.flat().map(v=>Math.round(v*1e4)),t:tri.flat()}));
