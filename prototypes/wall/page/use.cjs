// use.cjs w h [reduce] : the page as a person uses it
const {chromium}=require('playwright');(async()=>{const[w,h,rm]=process.argv.slice(2);const tag=w+(rm||'');const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:+w,height:+h},reducedMotion:rm?'reduce':'no-preference'});const out=[];p.on('pageerror',e=>out.push('ERR '+e.message));p.on('console',m=>/error|warn/i.test(m.type())&&!/Canvas2D|GPU stall|KHR_par|program not valid|swiftshader|404/i.test(m.text())&&out.push(m.text().slice(0,200)));p.on('response',r=>r.status()>=400&&out.push(r.status()+' '+r.url()));
await p.goto('http://localhost:4501/page/out/?scale=.5');await p.waitForSelector('body.ready',{timeout:50000});
out.push('scroll x '+await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));
out.push('small '+await p.evaluate(()=>[...document.querySelectorAll('button,input,a')].filter(e=>{const r=(e.closest('label')||e).getBoundingClientRect();return r.width&&(r.height<24||r.width<24)}).map(e=>e.textContent||e.id).join('|')));
const n0=await p.evaluate(()=>__lab.now);await p.waitForTimeout(3500);const n1=await p.evaluate(()=>__lab.now);out.push('plays '+(n1-n0).toFixed(2));
await p.focus('#go');await p.keyboard.press('Enter');const a=await p.evaluate(()=>__lab.now);await p.waitForTimeout(700);out.push('toggled by key, moved '+(await p.evaluate(()=>__lab.now)-a).toFixed(2)+' '+await p.textContent('#go'));
await p.click('[data-c="4"]');await p.waitForTimeout(900);out.push('jump '+(await p.evaluate(()=>__lab.now)).toFixed(1)+' '+await p.textContent('#parts [aria-current=true]'));
await p.focus('#time');await p.keyboard.press('ArrowRight');out.push('slider '+await p.getAttribute('#time','aria-valuetext')+' '+await p.textContent('#go'));
await p.click('#again');await p.waitForTimeout(900);out.push('again '+(await p.evaluate(()=>__lab.now)).toFixed(1)+' errors so far '+out.filter(x=>/ERR/.test(x)).length);
await p.evaluate(()=>{__lab.tiles.finish();__lab.seek(4)});await p.waitForTimeout(1500);await p.screenshot({path:'../shots/use'+tag+'.png'});
console.log(tag+'\n '+out.join('\n '));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)})
