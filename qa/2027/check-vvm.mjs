import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const qa=path.dirname(fileURLToPath(import.meta.url));
const cfg={origin:'http://127.0.0.1:8771'};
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
 for(const width of [390,1440]){
 await visit('/',width);
 await evaluate('document.querySelector("[data-vvm]").scrollIntoView({block:"start"})');await delay(300);
 for(const theme of ['theme5','theme1','theme3','theme4']){
 await evaluate('document.querySelector(\'input[value="'+theme+'"]\').click();document.querySelector(\'[data-vvm-goto="3"]\').click()');await delay(2800);
 const metrics=await evaluate('(()=>{const r=document.querySelector("[data-vvm]");const b=r.getBoundingClientRect();return {step:r.dataset.step,overflow:document.documentElement.scrollWidth>innerWidth,rect:{x:b.x,y:b.y+scrollY,width:b.width,height:b.height},chip:getComputedStyle(document.querySelector(".vvm-chip")).fill,chipText:getComputedStyle(document.querySelector(".vvm-word text")).fill}})()');
 const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{...metrics.rect,scale:1}},s);writeFileSync(path.join(qa,'vvm-'+theme+'-'+width+'.png'),Buffer.from(shot.data,'base64'));
 results.push({width,theme,...metrics,issues:[...issues]});
 if(metrics.overflow)throw Error('Horizontal overflow');
 }
 }
 await visit('/',1440);await evaluate('document.querySelector("[data-vvm]").scrollIntoView({block:"start"})');await delay(500);
 const states=[];for(const ms of [0,6600,6600,7600]){await delay(ms);states.push(await evaluate('document.querySelector("[data-vvm]").dataset.step'))}
 await evaluate('document.querySelector("[data-vvm-pause]").click()');const step=await evaluate('document.querySelector("[data-vvm]").dataset.step');await delay(9200);
 const paused=await evaluate('document.querySelector("[data-vvm]").dataset.step')===step;
 await evaluate('document.querySelector(\'[data-vvm-goto="2"]\').click()');const jumped=await evaluate('document.querySelector("[data-vvm]").dataset.step')==='2';
 results.push({states,paused,jumped});
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]},s);await visit('/',390);
 results.push({reduced:await evaluate('({classes:document.querySelector("[data-vvm]").className,pauseHidden:document.querySelector("[data-vvm-pause]").hidden})')});
 writeFileSync(path.join(qa,'vvm-results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{clearTimeout(timeout);browser.kill();}
