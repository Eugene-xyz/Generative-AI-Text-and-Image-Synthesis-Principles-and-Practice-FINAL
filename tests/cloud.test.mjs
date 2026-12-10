import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createAiGuard,clientAddress} from '../server/ai-guard.mjs';
import {createApp} from '../server/index.mjs';
import {checkApiStatus} from '../public/modules/api-connection.js';
import {freshBoard,setFormation} from '../public/modules/board-model.js';
import {captureBoard} from '../public/modules/analysis-model.js';

const req=(forwarded='198.51.100.9')=>({headers:{'x-forwarded-for':forwarded},socket:{remoteAddress:'127.0.0.1'}});
const question={kind:'position',topicId:'L',message:'如何分工？',history:[]};
const analysis={snapshotId:'cloud-test',board:captureBoard(setFormation(freshBoard(),'blue')),context:{team:'blue',scope:'full',moment:'ready',serveOrigin:'unknown',target:'unknown',receivers:[],notes:''},message:'請分析站位',history:[]};
const post=(url,route,body)=>fetch(url+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const response=()=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:'測試回覆'}]}}]}));
async function serve(options,fn){const server=createApp({...options,env:{}});await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await fn('http://127.0.0.1:'+server.address().port);}finally{await new Promise(r=>{server.close(r);server.closeAllConnections();});}}

test('proxy address is opt-in, uses trusted right edge, rejects malformed input',()=>{
 assert.equal(clientAddress(req('192.0.2.123, 198.51.100.9')), '127.0.0.1');
 assert.equal(clientAddress(req('192.0.2.123, 198.51.100.9'),1),'198.51.100.9');
 assert.equal(clientAddress(req('bad'),1),'127.0.0.1');
 assert.equal(clientAddress(req(''),1),'127.0.0.1');
 const guard=createAiGuard({env:{},rateLimit:1,trustedHops:1});
 assert.equal(guard.checkClient(req()),undefined);
 assert.equal(guard.checkClient(req('192.0.2.1, 198.51.100.9')).code,'CLIENT_LIMIT');
 assert.equal(guard.checkClient(req('198.51.100.10')),undefined);
});
test('global limits count attempted AI calls across clients and reset at window boundaries',()=>{
 let time=Date.parse('2026-12-10T12:00:00Z');const guard=createAiGuard({env:{},now:()=>time,globalLimit:1,dailyLimit:2});
 guard.reserve().release();assert.equal(guard.reserve().code,'SITE_LIMIT');
 time+=60001;guard.reserve().release();assert.equal(guard.reserve().code,'DAILY_LIMIT');
 time=Date.parse('2026-12-11T00:00:01Z');assert.equal(typeof guard.reserve().release,'function');
 assert.throws(()=>createAiGuard({env:{},dailyLimit:-1}));
 assert.throws(()=>createAiGuard({env:{},trustedHops:99}));
});
test('concurrent reservations are atomic and release exactly once',()=>{
 const guard=createAiGuard({env:{},maxConcurrent:1});
 const first=guard.reserve();assert.equal(guard.reserve().code,'AI_BUSY');
 first.release();first.release();const second=guard.reserve();assert.equal(guard.reserve().code,'AI_BUSY');second.release();
});
test('kill switch blocks both AI routes while status and teaching assets remain available',async()=>{
 let calls=0;
 await serve({apiKey:'not-a-real-key',aiEnabled:false,fetchImpl:async()=>{calls++;return response();}},async url=>{
  const status=await(await fetch(url+'/api/status')).json();assert.equal(status.configured,true);assert.equal(status.enabled,false);assert.equal(status.mode,'lessons');
  for(const [route,body]of [['/api/chat',question],['/api/analyze',analysis]]){
   const r=await post(url,route,body);assert.equal(r.status,503);assert.equal((await r.json()).code,'AI_PAUSED');
  }
  assert.equal((await fetch(url+'/modules/tactic-player.js')).status,200);assert.equal(calls,0);
 });
});
test('chat and analysis share the allowance; rejected input does not consume AI allowance',async()=>{
 let calls=0;
 await serve({apiKey:'not-a-real-key',dailyLimit:1,fetchImpl:async()=>{calls++;return response();}},async url=>{
  assert.equal((await post(url,'/api/chat',{...question,message:''})).status,400);
  assert.equal((await post(url,'/api/chat',question)).status,200);
  const blocked=await post(url,'/api/analyze',analysis);assert.equal(blocked.status,429);assert.equal((await blocked.json()).code,'DAILY_LIMIT');
  assert.ok(Number(blocked.headers.get('Retry-After'))>0);assert.equal(calls,1);
 });
});
test('failed upstream requests release concurrency without refunding attempted quota',async()=>{
 let calls=0;
 await serve({apiKey:'not-a-real-key',dailyLimit:2,maxConcurrent:1,fetchImpl:async()=>{calls++;throw new Error('private diagnostic');}},async url=>{
  for(let i=0;i<2;i++){const r=await post(url,'/api/chat',question);assert.equal(r.status,504);assert.ok(!(await r.text()).includes('private diagnostic'));}
  assert.equal((await post(url,'/api/chat',question)).status,429);assert.equal(calls,2);
 });
});
test('cloud status retries warming HTML and gateway failures, never sends a POST or key',async()=>{
 const seen=[],progress=[];
 const result=await checkApiStatus('https://api.example',{retryDelayMs:1,maxWaitMs:500,fetchImpl:async(url,options)=>{
  seen.push({url,options});
  if(seen.length===1)return new Response('warming',{status:503});
  if(seen.length===2)return new Response('<html>starting</html>');
  return Response.json({configured:true,enabled:true});
 },onProgress:message=>progress.push(message)});
 assert.equal(result.configured,true);assert.equal(seen.length,3);assert.match(progress.at(-1),/啟動/);
 assert.ok(seen.every(r=>r.url==='https://api.example/api/status'&&!r.options.method&&!r.options.headers));
});
test('local status fails promptly, permanent cloud errors stop, and pending cloud checks can cancel',async()=>{
 let local=0,missing=0;
 await assert.rejects(checkApiStatus('',{fetchImpl:async()=>{local++;throw new TypeError('offline');}}));assert.equal(local,1);
 await assert.rejects(checkApiStatus('https://api.example',{fetchImpl:async()=>{missing++;return new Response('',{status:404});}}));assert.equal(missing,1);
 const controller=new AbortController();let cancelled=0;
 const pending=checkApiStatus('https://api.example',{signal:controller.signal,retryDelayMs:10000,fetchImpl:async()=>{cancelled++;return new Response('',{status:503});}});
 setTimeout(()=>controller.abort(),10);await assert.rejects(pending,{name:'AbortError'});assert.equal(cancelled,1);
});
test('cloud status has a finite retry deadline',async()=>{
 let attempts=0;await assert.rejects(checkApiStatus('https://api.example',{maxWaitMs:30,retryDelayMs:5,fetchImpl:async()=>{attempts++;throw new TypeError('offline');}}));
 assert.ok(attempts>=1&&attempts<20);
});
test('Pages configuration never redirects localhost or the Render frontend to a different API',async()=>{
 const code=await readFile(new URL('../public/config.js',import.meta.url),'utf8');
 for(const hostname of ['localhost','127.0.0.1','[::1]','volleyboard.onrender.com']){
  const context={window:{},location:{hostname}};vm.runInNewContext(code,context);assert.equal(context.window.VOLLEYBOARD_API_BASE,'');
 }
 const context={window:{},location:{hostname:'eugene-xyz.github.io'}};vm.runInNewContext(code,context);
 assert.ok(context.window.VOLLEYBOARD_API_BASE===''||/^https:\/\/[^/]+\.onrender\.com$/.test(context.window.VOLLEYBOARD_API_BASE));
});
