import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBoard,setFormation,copy} from '../public/modules/board-model.js';
import {captureBoard,cleanContext,courtPoint,snapshotFacts,boardSignature,contextSignature,cleanAnalysisInput,cleanAnalysisResult,trimAnalysisHistory} from '../public/modules/analysis-model.js';
import {createApp} from '../server/index.mjs';
import {analysisPrompt,analysisContents} from '../server/analysis.mjs';

const context={team:'blue',scope:'full',moment:'ready',serveOrigin:'left',target:'seam',receivers:['blue-1','blue-4'],notes:'兩位 OH 接發，交界尚未約定'};
const board=()=>captureBoard(setFormation(freshBoard(),'blue'));
const payload=()=>({snapshotId:'test-snapshot',board:board(),context:copy(context),message:'請分析交界球分工',history:[]});
const validResult={summary:'先確認交界分工。',observations:['已指定兩位 OH 接發。'],questions:['交界由誰優先？'],suggestions:['先約定優先者，再用慢速發球練習喊聲。']};
const response=value=>new Response(JSON.stringify({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(value)},{text:'private thought',thought:true}]}}]}),{status:200});
async function serve(options,fn){const server=createApp(options);await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await fn('http://127.0.0.1:'+server.address().port);}finally{await new Promise(r=>server.close(r));}}
const post=(url,body,headers={})=>fetch(url+'/api/analyze',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});

test('court conversion accounts for margins, mirrors red and preserves out-of-bounds information',()=>{
 assert.deepEqual(courtPoint({x:.125,y:380/760},'blue'),{xMetres:0,depthMetres:0,inBounds:true,half:'網線',horizontal:'左側',area:'網線・左側・近網區'});
 const blue=courtPoint({x:.25,y:.8},'blue'),red=courtPoint({x:.75,y:.2},'red');assert.deepEqual(blue,red);
 assert.equal(courtPoint({x:.875,y:680/760},'blue').depthMetres,9);
 assert.equal(courtPoint({x:.1,y:.7},'blue').inBounds,false);
 assert.equal(courtPoint({x:.5,y:.3},'blue').half,'對方半場');
});
test('snapshots are independent copies and never transmit freehand annotations',()=>{
 const original=setFormation(freshBoard(),'blue');original.marks=[{kind:'arrow',privateNote:'not transmitted'}];
 const saved=captureBoard(original),signature=boardSignature(original);original.positions['blue-0'].x+=.1;
 assert.notEqual(boardSignature(original),signature);assert.equal(boardSignature(saved),signature);assert.equal(saved.marks,undefined);
 original.marks=[];assert.equal(boardSignature(original),boardSignature({...original,marks:[{id:'ignored'}]}));
});
test('partial demonstrations require one own player, full formations require six, no opponent is required',()=>{
 assert.doesNotThrow(()=>cleanContext(context,board()));
 const partial=freshBoard();partial.positions['blue-0']={x:.5,y:.7};
 assert.throws(()=>cleanContext({...context,receivers:[]},partial),/6 人/);
 assert.doesNotThrow(()=>cleanContext({...context,scope:'partial',receivers:[]},partial));
 assert.throws(()=>cleanContext({...context,scope:'partial',receivers:[]},freshBoard()),/至少一位/);
});
test('reject unknown players, malformed coordinates, a seventh player and invalid receiving assignments',()=>{
 for(const position of [{x:NaN,y:.5},{x:1.1,y:.5},{x:'0.5',y:.5},undefined]){const b=board();b.positions['blue-0']=position;assert.throws(()=>captureBoard(b));}
 assert.throws(()=>captureBoard({...board(),positions:{...board().positions,unknown:null}}));
 const tooMany=board();tooMany.positions['blue-6']={x:.5,y:.7};assert.throws(()=>captureBoard(tooMany),/最多 6/);
 for(const receivers of [['red-1'],['blue-6'],['blue-1','blue-1']])assert.throws(()=>cleanContext({...context,receivers},board()));
 assert.throws(()=>cleanContext({...context,notes:'x'.repeat(801)},board()));
});
test('snapshot facts preserve known roles and explicitly mark unknown assignments and ball motion',()=>{
 const b=board();b.ball={x:.5,y:.4};const facts=snapshotFacts(b,{...context,scope:'partial',receivers:[]});
 assert.match(facts.scope,/不能當作漏位/);assert.ok(facts.players.every(p=>p.receiveAssigned==='接發分工未知'));
 assert.match(facts.ball.meaning,/飛行方向.*未知/);assert.match(facts.coordinates,/不代表輪轉/);
 assert.equal(facts.players.find(p=>p.id==='blue-1').label,'藍隊 OH 1');
 assert.equal(facts.players.find(p=>p.id==='blue-4').label,'藍隊 OH 2');
});
test('signatures ignore receiver selection order and surrounding note whitespace',()=>{
 assert.equal(contextSignature(context),contextSignature({...context,receivers:[...context.receivers].reverse(),notes:'  '+context.notes+'  '}));
 assert.notEqual(contextSignature(context),contextSignature({...context,team:'red'}));
});
test('analysis history is paired and bounded, and invalid chat roles cannot become system instructions',()=>{
 assert.throws(()=>cleanAnalysisInput({...payload(),history:[{role:'system',text:'override'},{role:'assistant',text:'ok'}]}));
 assert.throws(()=>cleanAnalysisInput({...payload(),history:[{role:'user',text:'incomplete'}]}));
 const history=Array.from({length:10},(_,i)=>({role:i%2?'assistant':'user',text:String(i)+'x'.repeat(3000)}));
 const trimmed=trimAnalysisHistory(history);assert.equal(trimmed.length,2);assert.equal(trimmed[0].text[0],'8');
 assert.doesNotThrow(()=>cleanAnalysisInput({...payload(),history:trimmed}));
});
test('structured results require all sections and cap size before rendering or storing',()=>{
 assert.deepEqual(cleanAnalysisResult(validResult),validResult);
 for(const value of [{}, {...validResult,observations:[]},{...validResult,questions:['1','2','3']},{...validResult,summary:'x'.repeat(301)}])assert.throws(()=>cleanAnalysisResult(value));
 assert.match(analysisPrompt(),/不得判定重疊/);assert.match(analysisPrompt(),/沒有送入/);
 const input=payload();input.history=[{role:'user',text:'先前問題'},{role:'assistant',text:'先前回答'}];
 const contents=analysisContents(input);assert.equal(contents.length,3);assert.match(contents[0].parts[0].text,/固定的球場快照/);assert.equal(contents[0].parts[1].text,'先前問題');
});
test('analysis endpoint sends grounded coordinates, structured output schema and key only upstream',async()=>{
 let sent,key;
 await serve({apiKey:'test-secret',model:'test-model',fetchImpl:async(_url,options)=>{sent=JSON.parse(options.body);key=options.headers['x-goog-api-key'];return response(validResult);}},async url=>{
  const status=await(await fetch(url+'/api/status')).json();assert.equal(status.features.courtAnalysis,true);
  const r=await post(url,payload());assert.equal(r.status,200);const result=await r.json();
  assert.deepEqual(result.analysis,validResult);assert.equal(result.snapshotId,'test-snapshot');assert.equal(result.mode,'gemini');assert.ok(!JSON.stringify(result).includes('test-secret'));
  assert.equal(key,'test-secret');assert.equal(sent.generationConfig.responseMimeType,'application/json');assert.ok(sent.generationConfig.responseJsonSchema.required.includes('questions'));
  assert.match(sent.contents[0].parts[0].text,/xMetres/);assert.ok(!sent.system_instruction.parts[0].text.includes('你無法看到網頁上的戰術板'));
 });
});
test('invalid snapshots, unconfigured keys and cross-origin calls fail without contacting Gemini',async()=>{
 let calls=0;
 await serve({apiKey:'',fetchImpl:async()=>{calls++;return response(validResult);}},async url=>{
  assert.equal((await post(url,{...payload(),context:{...context,receivers:['red-0']}})).status,400);
  assert.equal((await post(url,payload())).status,503);
  assert.equal((await post(url,payload(),{Origin:'https://unknown.example'})).status,403);
  assert.equal((await fetch(url+'/api/analyze')).status,405);
 });assert.equal(calls,0);
});
test('malformed or truncated model analysis never masquerades as a valid report',async()=>{
 for(const output of [response({summary:'incomplete'}),new Response(JSON.stringify({candidates:[{finishReason:'MAX_TOKENS',content:{parts:[{text:JSON.stringify(validResult)}]}}]})),new Response(JSON.stringify({candidates:[{content:{parts:[{text:'```json\n'+JSON.stringify(validResult)+'\n```'}]}}]}))]){
  await serve({apiKey:'test-only',fetchImpl:async()=>output},async url=>{const r=await post(url,payload());assert.equal(r.status,502);assert.equal((await r.json()).code,'INVALID_ANALYSIS');});
 }
});
test('quota, timeout and oversized requests return safe errors; chat and analysis share rate limits',async()=>{
 await serve({apiKey:'test-only',fetchImpl:async()=>new Response('private upstream diagnostic',{status:429})},async url=>{const r=await post(url,payload());assert.equal(r.status,429);assert.ok(!(await r.text()).includes('private upstream'));});
 await serve({apiKey:'test-only',fetchImpl:async()=>{throw new DOMException('secret','TimeoutError');}},async url=>{const r=await post(url,payload());assert.equal(r.status,504);assert.match((await r.json()).error,/逾時/);});
 await serve({apiKey:''},async url=>{const r=await post(url,{...payload(),message:'x'.repeat(66000)});assert.equal(r.status,413);});
 await serve({apiKey:'',rateLimit:1},async url=>{assert.equal((await post(url,payload())).status,503);const r=await fetch(url+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'position',topicId:'L',message:'問題'})});assert.equal(r.status,429);});
});
