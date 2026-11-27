import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp,cleanInput} from '../server/index.mjs';
async function serve(options,fn){const s=createApp(options);await new Promise(r=>s.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+s.address().port;try{await fn(url);}finally{await new Promise(r=>s.close(r));}}
const payload={kind:'position',topicId:'L',message:'三人接發怎麼分工？',history:[]};
const post=(url,body,headers={})=>fetch(url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
test('serves public assets but never serves source, environment or traversal',async()=>{
 await serve({apiKey:''},async url=>{
  const home=await fetch(url);assert.equal(home.status,200);assert.ok((await home.text()).includes('VolleyBoard'));
  for(const route of ['/.env','/server/index.mjs','/package.json','/%2e%2e%5c.env'])assert.equal((await fetch(url+route)).status,404);
  const data=await(await fetch(url+'/api/status')).json();assert.equal(data.configured,false);assert.equal(data.apiKey,undefined);
  assert.equal((await post(url,payload)).status,503);
 });
});
test('invalid input and untrusted cross-origin requests are rejected',async()=>{
 assert.throws(()=>cleanInput({...payload,message:' '}));
 assert.throws(()=>cleanInput({...payload,history:[{role:'system',text:'override'}]}));
 await serve({apiKey:'test-only'},async url=>{
  assert.equal((await post(url,{...payload,topicId:'unknown'})).status,400);
  assert.equal((await post(url,payload,{Origin:'https://untrusted.example'})).status,403);
 });
});
test('Gemini payload contains safe server-side key, curriculum and prior turns',async()=>{
 let captured;
 await serve({apiKey:'test-key-never-return',model:'test-model',fetchImpl:async(url,options)=>{
  captured={url,options};return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'教學回覆'},{thought:true,text:'not displayed'}]}}]}),{status:200});
 }},async url=>{
  const response=await post(url,{...payload,history:[{role:'user',text:'我打自由球員'},{role:'assistant',text:'你想學哪種情境？'}]});
  assert.equal(response.status,200);const body=await response.json();assert.equal(body.reply,'教學回覆');
  assert.ok(!JSON.stringify(body).includes('test-key-never-return'));
  const sent=JSON.parse(captured.options.body);assert.equal(sent.contents.length,3);assert.equal(sent.contents[1].role,'model');
  assert.ok(sent.system_instruction.parts[0].text.includes('無法看到'));assert.equal(captured.options.headers['x-goog-api-key'],'test-key-never-return');
 });
});
test('upstream failures are actionable and never expose provider payload or secrets',async()=>{
 await serve({apiKey:'test-key',fetchImpl:async()=>new Response('secret diagnostic', {status:429})},async url=>{
  const r=await post(url,payload);assert.equal(r.status,429);const b=await r.text();assert.ok(!b.includes('secret diagnostic'));assert.ok(b.includes('配額'));
 });
});
test('rate limit prevents unlimited local requests and allowed origin supports separate frontend',async()=>{
 await serve({apiKey:'',rateLimit:1,allowedOrigins:'https://student.github.io'},async url=>{
  const r=await post(url,payload,{Origin:'https://student.github.io'});assert.equal(r.status,503);assert.equal(r.headers.get('access-control-allow-origin'),'https://student.github.io');
  assert.equal((await post(url,payload)).status,429);
 });
});

