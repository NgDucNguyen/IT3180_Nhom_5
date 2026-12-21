import {spawn,spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import net from 'node:net';
import http from 'node:http';
import {createRequire} from 'node:module';
import {randomUUID,randomBytes} from 'node:crypto';
const repo=process.cwd().replaceAll('\\','/');
const out=(process.env.TV7_UI_AUDIT_DIR ?? fs.mkdtempSync(path.join(os.tmpdir(),'tv7-ui-network-'))).replaceAll('\\','/');
const dbHelper=fileURLToPath(new URL('./isolate-db.py',import.meta.url));
const sourceCommit=spawnSync('git',['rev-parse','HEAD'],{cwd:repo,encoding:'utf8',windowsHide:true}).stdout.trim();
fs.mkdirSync(out,{recursive:true});
const prepared=spawnSync('python',[dbHelper,'prepare'],{env:{...process.env,TV7_UI_AUDIT_DIR:out,TV7_UI_REPO:repo},encoding:'utf8',windowsHide:true});
assertPrepared(prepared);
function assertPrepared(result){if(result.status!==0)throw new Error(result.stderr||result.stdout||'Cannot prepare isolated database');}
console.log('UI evidence output:',out);
const require=createRequire(repo+'/package.json');
const {PrismaClient}=require('@prisma/client');const {hash}=require('bcryptjs');
const prisma=new PrismaClient({datasources:{db:{url:`file:${out}/isolated-ui.db`}}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const assert=(value,message)=>{if(!value)throw new Error(message);};
const port=()=>new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
class CDP {
  constructor(socket){this.socket=socket;this.id=0;this.pending=new Map();this.listeners=new Map();
    socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const cb=this.pending.get(m.id);if(!cb)return;this.pending.delete(m.id);clearTimeout(cb.timer);m.error?cb.reject(new Error(JSON.stringify(m.error))):cb.resolve(m.result);}else for(const f of this.listeners.get(m.method)??[])Promise.resolve(f(m.params,m.sessionId)).catch(err=>console.error('EVENT',String(err)));});}
  static async connect(url){const ws=new WebSocket(url);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true});});return new CDP(ws);}
  on(method,fn){if(!this.listeners.has(method))this.listeners.set(method,[]);this.listeners.get(method).push(fn);}
  send(method,params={},sessionId){const id=++this.id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(id);reject(new Error('CDP timeout '+method));},30000);this.pending.set(id,{resolve,reject,timer});this.socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));});}
  async eval(session,expression){const r=await this.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true},session);if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description??JSON.stringify(r.exceptionDetails));return r.result?.value;}
  async until(session,expression,timeout=25000){const end=Date.now()+timeout;while(Date.now()<end){try{if(await this.eval(session,`Boolean(${expression})`))return;}catch{}await sleep(120);}throw new Error('UI wait failed: '+expression+'\n'+await this.eval(session,'document.body.innerText'));}
}
let server,chrome,browser,proxy,fault=false,paused=[],mode='normal',slow=false,releaseSlow;
const results=[],network=[];let session,offerId,initialTime;
const record=(id,theme,checks)=>{results.push({id,theme,status:'Pass',checks});console.log('PASS',id,theme);};
async function screenshot(name){await browser.eval(session,'document.activeElement?.blur()');const p=await browser.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false},session);fs.writeFileSync(`${out}/${name}.png`,Buffer.from(p.data,'base64'));fs.writeFileSync(`${out}/${name}.txt`,await browser.eval(session,'document.body.innerText'));}
async function click(text,scope='document'){const point=await browser.eval(session,`(()=>{const b=[...${scope}.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(text)});if(!b||b.disabled)return null;b.scrollIntoView({block:'center',behavior:'instant'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);assert(point,'Cannot click '+text);await browser.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point},session);await browser.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point},session);}
async function fill(selector,value){await browser.eval(session,`(()=>{const e=document.querySelector(${JSON.stringify(selector)});const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);}
function dbFault(operation){const r=spawnSync('python',[dbHelper,operation],{env:{...process.env,TV7_UI_AUDIT_DIR:out,TV7_UI_REPO:repo},encoding:'utf8',windowsHide:true});assert(r.status===0,r.stderr||'Database test operation failed');fault=operation==='fault';}
async function state(){const row=await prisma.exchangeOffer.findUniqueOrThrow({where:{id:offerId}});const [listings,tx,notifications]=await Promise.all([
  prisma.listing.findMany({where:{id:{in:[row.targetListingId,row.offeredListingId]}},select:{id:true,status:true}}),
  prisma.transaction.count({where:{exchangeOfferId:offerId}}),prisma.notification.count({where:{userId:row.receiverId}}),
]);return {cash:row.cashTopUp,message:row.message,status:row.status,createdAt:row.createdAt.toISOString(),listings,transactions:tx,notifications};}
try{
  const serverPort=await port(),proxyPort=await port(),chromePort=await port();
  const direct=`http://127.0.0.1:${serverPort}`,base=`http://127.0.0.1:${proxyPort}`;
  const log=fs.openSync(`${out}/server.log`,'a');
  server=spawn(process.execPath,[`${repo}/node_modules/next/dist/bin/next`,'start','--hostname','127.0.0.1','--port',String(serverPort)],{cwd:repo,env:{...process.env,DATABASE_URL:`file:${out}/isolated-ui.db`,JWT_SECRET:randomBytes(40).toString('hex'),NEXT_TELEMETRY_DISABLED:'1'},windowsHide:true,stdio:['ignore',log,log]});
  let ready=false;for(let i=0;i<80;i++){try{if((await fetch(direct+'/login')).ok){ready=true;break;}}catch{}await sleep(200);}assert(ready,'Next production server unavailable');
  const suffix=randomUUID(),password='Tv7-Ui-Test-123456!',passwordHash=await hash(password,10);
  const users=[];for(const name of ['Người gửi TV7','Người nhận TV7'])users.push(await prisma.user.create({data:{email:`tv7-ui-${users.length}-${suffix}@example.test`,fullName:name,passwordHash,role:'USER',status:'ACTIVE'}}));
  const category=await prisma.category.create({data:{name:'Thiết bị kiểm thử TV7',slug:`tv7-ui-${suffix}`}});
  const x=await prisma.listing.create({data:{sellerId:users[1].id,categoryId:category.id,title:'Laptop X - kiểm thử mạng',description:'Thiết bị thử nghiệm cô lập',price:5000000,condition:'GOOD',status:'ACTIVE',allowExchange:true,specsJson:'{"ram":"16 GB"}'}});
  const y=await prisma.listing.create({data:{sellerId:users[0].id,categoryId:category.id,title:'Máy Y - kiểm thử mạng',description:'Thiết bị thử nghiệm cô lập',price:4000000,condition:'GOOD',status:'ACTIVE',specsJson:'{"ram":"8 GB"}'}});
  const offer=await prisma.exchangeOffer.create({data:{proposerId:users[0].id,receiverId:users[1].id,targetListingId:x.id,offeredListingId:y.id,cashTopUp:100000,message:'Thỏa thuận gốc'}});offerId=offer.id;initialTime=offer.createdAt.toISOString();
  proxy=http.createServer((req,res)=>{const upstream=http.request(direct+req.url,{method:req.method,headers:{...req.headers,'accept-encoding':'identity'}},response=>{
    const headers={...response.headers};delete headers['content-length'];delete headers['transfer-encoding'];res.writeHead(response.statusCode,headers);
    if(slow && req.url.split('?')[0]==='/exchanges' && String(response.headers['content-type']).includes('text/html')){
      const chunks=[];response.on('data',b=>chunks.push(b));response.on('end',()=>{const html=Buffer.concat(chunks).toString('utf8');const at=html.indexOf('<div hidden id="S:');
        fs.writeFileSync(`${out}/stream-metadata.json`,JSON.stringify({hasLoading:html.includes('Đang tải đề nghị trao đổi'),splitAt:at,htmlLength:html.length}));
        if(at<0){res.end(html);return;}res.write(html.slice(0,at));releaseSlow=()=>res.end(html.slice(at));
      });
    }else response.pipe(res);
  });upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});req.pipe(upstream);});
  await new Promise(resolve=>proxy.listen(proxyPort,'127.0.0.1',resolve));
  const login=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:users[0].email,password})});assert(login.ok,'Real login failed '+login.status);
  const cookie=login.headers.getSetCookie().find(c=>c.startsWith('electroswap_session='));assert(cookie,'Login cookie missing');
  chrome=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-default-apps','--disable-background-networking','--disable-gpu',`--remote-debugging-port=${chromePort}`,`--user-data-dir=${out}/chrome-${suffix}`,'about:blank'],{windowsHide:true,stdio:'ignore'});
  let version;for(let i=0;i<60;i++){try{version=await(await fetch(`http://127.0.0.1:${chromePort}/json/version`)).json();break;}catch{}await sleep(150);}assert(version?.webSocketDebuggerUrl,'Chrome did not start');browser=await CDP.connect(version.webSocketDebuggerUrl);
  const target=await browser.send('Target.createTarget',{url:'about:blank'});session=(await browser.send('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId;
  for(const method of ['Page.enable','Runtime.enable','Network.enable'])await browser.send(method,{},session);
  await browser.send('Network.setCookie',{name:'electroswap_session',value:cookie.split(';')[0].split('=').slice(1).join('='),url:base,httpOnly:true,sameSite:'Lax'},session);
  await browser.send('Emulation.setDeviceMetricsOverride',{width:1440,height:1050,deviceScaleFactor:1,mobile:false},session);
  browser.on('Network.requestWillBeSent',p=>{const url=new URL(p.request.url);if(url.pathname.startsWith('/api/exchange-offers'))network.push({at:Date.now(),method:p.request.method,path:url.pathname});});
  browser.on('Fetch.requestPaused',async(p,s)=>{if(s!==session)return;if(p.request.method==='PATCH'&&new URL(p.request.url).pathname===`/api/exchange-offers/${offerId}`){paused.push(p.requestId);if(mode==='fail')await browser.send('Fetch.failRequest',{requestId:p.requestId,errorReason:'InternetDisconnected'},session);else if(mode==='normal')await browser.send('Fetch.continueRequest',{requestId:p.requestId},session);}else await browser.send('Fetch.continueRequest',{requestId:p.requestId},session);});
  const themeCounts=[];
  for(const theme of ['light','dark']){
    const themeScript=await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('elade_theme',${JSON.stringify(theme)});document.documentElement.classList.toggle('dark',${theme==='dark'});`},session);
    await browser.send('Page.navigate',{url:base+'/exchanges'},session);await browser.until(session,"document.body.innerText.includes('Chỉnh sửa đề nghị')&&document.readyState==='complete'");await sleep(800);
    await browser.eval(session,`document.documentElement.classList.toggle('dark',${theme==='dark'});document.documentElement.dataset.theme=${JSON.stringify(theme)}`);
    await click('Chỉnh sửa đề nghị');await browser.until(session,"document.querySelector('#edit-exchange-cash')");
    const cash=theme==='light'?'250001':'250002',message=`Thỏa thuận giữ lại khi mạng lỗi - ${theme}`;
    await fill('#edit-exchange-cash',cash);await fill('#edit-exchange-message',message);
    const before=await state();mode='hold';paused=[];
    await browser.send('Fetch.enable',{patterns:[{urlPattern:'*/api/exchange-offers/*',requestStage:'Request'}]},session);
    const start=Date.now();await click('Lưu thay đổi');
    await browser.until(session,"document.querySelector('[role=dialog] [role=alert]')?.textContent.includes('Chưa nhận được kết quả lưu')",23000);
    const elapsed=Date.now()-start;assert(elapsed>=14500&&elapsed<23000,'Unexpected timeout '+elapsed);assert(paused.length===1,'Expected exactly one PATCH attempt');
    const form=await browser.eval(session,"({cash:document.querySelector('#edit-exchange-cash').value,message:document.querySelector('#edit-exchange-message').value,busy:document.querySelector('form[aria-busy]').getAttribute('aria-busy'),enabled:[...document.querySelectorAll('[role=dialog] button')].some(b=>b.textContent==='Lưu thay đổi'&&!b.disabled)})");
    assert(form.cash===cash&&form.message===message&&form.busy==='false'&&form.enabled,'Form not preserved/unlocked');
    assert(JSON.stringify(await state())===JSON.stringify(before),'Timed-out request modified database');
    await screenshot(`tc-21-timeout-${theme}`);
    for(const requestId of paused){try{await browser.send('Fetch.failRequest',{requestId,errorReason:'Aborted'},session);}catch{}}
    mode='fail';paused=[];await click('Lưu thay đổi');
    await browser.until(session,"document.querySelector('[role=dialog] [role=alert]')&&!document.querySelector('form[aria-busy=true]')");
    assert(paused.length===1,'Expected one failed PATCH');assert(JSON.stringify(await state())===JSON.stringify(before),'Network failure modified database');
    await screenshot(`tc-21-offline-${theme}`);
    mode='normal';await browser.send('Fetch.disable',{},session);await click('Lưu thay đổi');
    await browser.until(session,"!document.querySelector('#edit-exchange-cash')&&document.body.innerText.includes('Đã chỉnh sửa đề nghị')");
    const recovered=await state();assert(recovered.cash===Number(cash)&&recovered.message===message&&recovered.createdAt===initialTime&&recovered.notifications===before.notifications+1,'Recovery did not save once/retain deadline');
    await screenshot(`tc-21-recovered-${theme}`);
    record('TC-21.4.4-1',theme,{elapsedMs:elapsed,timeoutRequestCount:1,networkFailureRequestCount:1,formPreserved:true,buttonsReenabled:true,noWriteDuringFailure:true,recoverySavedOnce:true,createdAtUnchanged:true});
    const readStart=network.length;const beforeRead=await state();
    slow=true;releaseSlow=undefined;await browser.send('Page.navigate',{url:base+'/exchanges?ui-proof=loading-'+theme},session);
    await browser.until(session,"document.querySelector('[aria-label=\"Đang tải đề nghị trao đổi\"][aria-busy=true]')",12000);
    await screenshot(`tc-22-loading-${theme}`);assert(releaseSlow,'Server stream was not paused');releaseSlow();slow=false;
    await browser.until(session,"document.body.innerText.includes('Chỉnh sửa đề nghị')&&!document.querySelector('main[aria-busy=true]')");await sleep(500);
    dbFault('fault');await browser.send('Page.navigate',{url:base+'/exchanges?ui-proof=error-'+theme},session);
    await browser.until(session,"document.body.innerText.includes('Chưa tải được đề nghị trao đổi')");await sleep(600);
    assert(await browser.eval(session,"[...document.querySelectorAll('button')].some(b=>b.textContent==='Thử tải lại'&&!b.disabled)"),'Error retry button missing');
    await screenshot(`tc-22-error-${theme}`);
    dbFault('restore');await click('Thử tải lại');
    await browser.until(session,"document.body.innerText.includes('Chỉnh sửa đề nghị')&&!document.body.innerText.includes('Chưa tải được đề nghị trao đổi')");
    await screenshot(`tc-22-recovered-${theme}`);
    const afterRead=await state();assert(JSON.stringify(afterRead)===JSON.stringify(beforeRead),'Read failure/retry changed business state');
    const writes=network.slice(readStart).filter(e=>e.method!=='GET');assert(writes.length===0,'Read retry generated a write request');
    record('TC-22.3.4-1',theme,{realLoadingFallback:true,serverQueryFaultInIsolatedDatabase:true,errorBoundaryVisible:true,retryRecovered:true,noAutomaticWrite:true,databaseUnchanged:true});
    themeCounts.push({theme,state:afterRead});await browser.send('Page.removeScriptToEvaluateOnNewDocument',{identifier:themeScript.identifier},session);
  }
  assert(results.length===4,'Expected two cases in two themes');
  fs.writeFileSync(`${out}/result.json`,JSON.stringify({passed:true,sourceCommit,runAt:new Date().toISOString(),browser:version.Browser,node:process.version,results,themeCounts,network},null,2));
  console.log('ALL FOUR CASE/THEME RUNS PASSED');
}catch(error){console.error(error.stack??error);if(browser&&session){try{await screenshot('failure');}catch{}}
  fs.writeFileSync(`${out}/result.json`,JSON.stringify({passed:false,results,error:String(error),network},null,2));process.exitCode=1;
}finally{
  if(fault){try{dbFault('restore');}catch{}}
  if(releaseSlow){try{releaseSlow();}catch{}}
  if(browser){try{await browser.send('Browser.close');}catch{}}
  for(const child of [chrome,server])if(child?.pid)spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});
  proxy?.closeAllConnections();proxy?.close();await prisma.$disconnect();
}
