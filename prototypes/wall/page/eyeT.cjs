// eyeT.cjs how : paint the eye on a phone once the picture has stopped sliding. how = mouse | touch | key
const {chromium}=require('playwright');(async()=>{const how=process.argv[2];const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage({viewport:{width:390,height:844},hasTouch:how=='touch'});await p.goto('http://localhost:4501/page/out/?scale=.25');await p.waitForSelector('body.ready',{timeout:50000});
const at=()=>p.evaluate(()=>{const e=document.querySelector('#eye');return [+__lab.now.toFixed(2),+__lab.clock().toFixed(2),e.style.transform,e.hidden,getComputedStyle(e).visibility]});
await p.evaluate(()=>{__lab.seek(__lab.DR+1)});
let was=[1e4,1e4],n=0;while(n++<14){const m=(await at())[2].match(/-?[\d.]+/g).map(Number);if(n>3&&Math.hypot(m[0]-was[0],m[1]-was[1])<4)break;was=m;await p.waitForTimeout(500)}
console.log(how,'settled after',n,JSON.stringify(await at()));const r=await p.locator('#eye').boundingBox();
const top=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[r.x+24,r.y+24]);
if(how=='key'){await p.focus('#eye');await p.keyboard.press('Enter')}else if(how=='touch')await p.touchscreen.tap(r.x+24,r.y+24);else await p.mouse.click(r.x+24,r.y+24);
await p.waitForTimeout(900);console.log(how,'on top there:',top,'after',JSON.stringify(await at()));await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,200));process.exit(1)})
