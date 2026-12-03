import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const qa=path.dirname(fileURLToPath(import.meta.url));
const cfg=JSON.parse(readFileSync(path.join(qa,'runtime/connection.json'),'utf8'));
const browser=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+mkdtempSync(path.join(tmpdir(),'vsc2027-chrome-'))],{stdio:['ignore','ignore','ignore','pipe','pipe']});
let sequence=0,buffer='',pending=new Map(),handlers=new Map();
browser.stdio[4].on('data',chunk=>{
 buffer+=chunk;
 while(buffer.includes('\0')){
  const end=buffer.indexOf('\0'),message=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);
  if(message.id){pending.get(message.id)?.(message);pending.delete(message.id);}
  else handlers.get(message.sessionId)?.(message);
 }
});
function call(method,params={},sessionId){
 return new Promise((resolve,reject)=>{
  const id=++sequence;pending.set(id,m=>m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result));
  browser.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
 });
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const results=[];
const timeout=setTimeout(()=>{browser.kill();process.exit(1)},180000);
try {
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});
 const {sessionId:s}=await call('Target.attachToTarget',{targetId,flatten:true});
 let issues=[],loaded=false;
 handlers.set(s,({method,params:p})=>{
  if(method==='Fetch.requestPaused')void call('Fetch.continueRequest',{requestId:p.requestId},s);
  if(method==='Fetch.authRequired')void call('Fetch.continueWithAuth',{requestId:p.requestId,authChallengeResponse:p.authChallenge.origin===cfg.origin?{response:'ProvideCredentials',username:cfg.username,password:cfg.password}:{response:'Default'}},s);
  if(method==='Page.loadEventFired')loaded=true;
  if(method==='Runtime.exceptionThrown')issues.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text);
  if(method==='Network.responseReceived'&&p.response.status>=400)issues.push(p.response.status+' '+p.response.url);
 });
 for(const name of ['Network','Page','Runtime'])await call(name+'.enable',{},s);
 await call('Fetch.enable',{handleAuthRequests:true},s);
 async function evaluate(expression){return (await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},s)).result.value;}
 async function visit(route,width){
  loaded=false;issues=[];
  await call('Emulation.setDeviceMetricsOverride',{width,height:980,deviceScaleFactor:1,mobile:false},s);
  await call('Page.navigate',{url:cfg.origin+route},s);
  for(let i=0;i<100&&!loaded;i++)await delay(100);
  await evaluate('document.fonts.ready.then(()=>true)');await delay(250);
 }
 for(const width of [375,1440]){
  await visit('/home-values.html',width);
  for(const theme of ['theme1','theme3','theme4','theme5']){
   await evaluate('document.querySelector(\'input[value="'+theme+'"]\').click()');await delay(150);
   const metrics=await evaluate('({theme:document.documentElement.dataset.theme,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelector("h1").innerText,bodyFont:getComputedStyle(document.body).fontFamily,images:[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src),themeChecked:document.querySelector("input[name=color-theme]:checked")?.value})');
   if(metrics.scrollWidth>width)throw Error('Overflow '+JSON.stringify(metrics));
   if(metrics.theme!==theme||metrics.themeChecked!==theme)throw Error('Theme failed');
   await evaluate('scrollTo(0,0)');
   const {cssContentSize}=await call('Page.getLayoutMetrics',{},s);
   const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:cssContentSize.height,scale:1}},s);
   writeFileSync(path.join(qa,'values-'+theme+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
   results.push({route:'/home-values.html',...metrics,issues:[...issues]});
  }
 }
 await visit('/home-values.html',375);
 const menu=await evaluate('document.querySelector(".menu-toggle").click();document.querySelector(".menu-toggle").getAttribute("aria-expanded")');
 if(menu!=='true')throw Error('Mobile menu did not open');
 await evaluate('document.querySelector(".menu-toggle").click()');
 for(const route of ['/home-original.html','/work/','/work/case-studies/','/work/case-studies/mt-bank-commercial-banking-transformation/','/work/portfolio/v1-gallery/','/experience.html','/aidesign/']){
  await visit(route,1440);
  await evaluate('(async()=>{for(let y=0;y<document.body.scrollHeight;y+=900){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)})()');await delay(300);
  const state=await evaluate('({title:document.title,brokenImages:[...document.images].filter(i=>i.getAttribute("src")&&i.complete&&!i.naturalWidth).map(i=>i.src)})');
  results.push({route,...state,issues:[...issues]});
 }
 for(const width of [375,1440]){
  await visit('/compare.html',width);
  for(const frameWidth of [375,1440]){
   await evaluate('document.querySelector(\'input[value="'+frameWidth+'"]\').click()');await delay(120);
   const state=await evaluate('({outer:innerWidth,scrollWidth:document.documentElement.scrollWidth,frames:[...document.querySelectorAll("iframe")].map(f=>f.contentWindow.innerWidth),stacked:document.getElementById("stack").getAttribute("aria-pressed")})');
   if(state.scrollWidth>width||state.frames.some(w=>w!==frameWidth))throw Error('Compare failed '+JSON.stringify(state));
   results.push({route:'/compare.html',...state});
  }
  await evaluate('document.getElementById("stack").click()');await delay(100);
  const shot=await call('Page.captureScreenshot',{format:'png'},s);
  writeFileSync(path.join(qa,'compare-'+width+'.png'),Buffer.from(shot.data,'base64'));
 }
 writeFileSync(path.join(qa,'browser-results.json'),JSON.stringify(results,null,2)+'\n');
 console.log(JSON.stringify(results.map(({route,theme,width,issues,brokenImages})=>({route,theme,width,issues,brokenImages})),null,2));
} finally {clearTimeout(timeout);browser.kill();}
