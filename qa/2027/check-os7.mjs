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
  for(const theme of ['theme4']){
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
 writeFileSync(path.join(qa,'os7-results.json'),JSON.stringify(results,null,2)+'\n');
 console.log(JSON.stringify(results,null,2));
} finally {clearTimeout(timeout);browser.kill();}
