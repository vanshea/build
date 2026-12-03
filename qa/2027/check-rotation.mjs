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
 for(const width of [375,1440]){
 await visit('/',width);
 const state=()=>evaluate('({text:document.querySelector(".support-message.is-current").textContent,height:document.querySelector(".support-messages").getBoundingClientRect().height,overflow:document.documentElement.scrollWidth>innerWidth})');
 const a=await state(); await delay(8400); const b=await state(); await delay(8200); const c=await state();
 if(a.text===b.text||b.text===c.text||a.height!==b.height||b.height!==c.height||a.overflow)throw Error('Rotation or layout failed');
 await evaluate('document.querySelector("[data-rotation-toggle]").click()'); const paused=await state();await delay(8300);if((await state()).text!==paused.text)throw Error('Pause failed');
 await evaluate('document.querySelector("[data-rotation-next]").click()');if((await state()).text===paused.text)throw Error('Next failed');
 results.push({width,rotation:true,stableHeight:a.height,pause:true,next:true,issues});
 }
 await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]},s);
 await visit('/',375);const first=await evaluate('document.querySelector(".support-message.is-current").textContent');await delay(8300);
 if(await evaluate('document.querySelector(".support-message.is-current").textContent')!==first)throw Error('Reduced motion autoplay');
 results.push({reducedMotion:true});
 console.log(JSON.stringify(results));
 writeFileSync(path.join(qa,'rotation-results.json'),JSON.stringify(results,null,2));
}finally{clearTimeout(timeout);browser.kill();}
