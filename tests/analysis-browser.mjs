// Optional Playwright acceptance tests. All AI responses below are mocked.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const pw=process.env.VB_PLAYWRIGHT?await import(pathToFileURL(process.env.VB_PLAYWRIGHT).href):await import('playwright');
const browser=await pw.chromium.launch({headless:true,...(process.env.VB_BROWSER?{executablePath:process.env.VB_BROWSER}:{})});
const out=path.resolve(import.meta.dirname,'../test-results/analysis');await mkdir(out,{recursive:true});
const page=await browser.newPage({viewport:{width:1440,height:1080}}),errors=[],requests=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.VB_BASE||'http://127.0.0.1:3000';
const result={summary:'以下是模擬回覆，用於驗證功能。',observations:['快照已指定兩位 OH 接發。'],questions:['接球者交界由誰優先？'],suggestions:['約定優先者，並以慢速發球練習喊聲。']};
let mode='ok',release;
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('volleyboard.board.v1')));
const movePlayer=async()=>{await page.locator('#court [data-player="blue-0"]').focus();await page.keyboard.press('ArrowRight');};
const drag=async(selector,x,y)=>{await page.locator(selector).scrollIntoViewIfNeeded();const a=await page.locator(selector).boundingBox(),b=await page.locator('#court').boundingBox();await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width*x,b.y+b.height*y,{steps:10});await page.mouse.up();};
try {
 await page.route('**/api/status',route=>route.fulfill({json:{configured:true,model:'test-model',features:{courtAnalysis:true}}}));
 await page.route('**/api/analyze',async route=>{
  const input=route.request().postDataJSON();requests.push(input);const requestMode=mode;
  if(requestMode==='hold')await new Promise(r=>{release=r;});
  if(requestMode==='quota')return route.fulfill({status:429,json:{error:'測試配額已達上限'}});
  if(requestMode==='network')return route.abort();
  return route.fulfill({json:{snapshotId:input.snapshotId,mode:'gemini',analysis:requestMode==='invalid'?{summary:'missing fields'}:{...result,observations:[...result.observations,'<img src=x onerror=alert(1)> 只應顯示文字']},sources:['defense']}}).catch(()=>{});
 });
 await page.goto(base);await page.locator('#analysis-open').click();await page.getByText('Gemini 已設定 · 可送出分析',{exact:true}).waitFor();
 await page.locator('#analysis-start').click();assert.match(await page.locator('#analysis-error').innerText(),/至少一位/);assert.equal(requests.length,0);
 await page.locator('#formation').click();await page.locator('[data-receiver][value="blue-1"]').check();await page.locator('[data-receiver][value="blue-4"]').check();
 await page.locator('#analysis-moment').selectOption('ready');await page.locator('#analysis-origin').selectOption('left');
 await page.locator('#analysis-question').fill('我的接發站位如何？ <svg onload=alert(1)>');const before=await stored();
 await page.locator('#analysis-start').click();await page.locator('.analysis-result').waitFor();
 assert.deepEqual(await stored(),before);assert.equal(requests.length,1);assert.equal(requests[0].board.marks,undefined);assert.equal(requests[0].context.receivers.length,2);
 assert.equal(await page.locator('#analysis-messages img,#analysis-messages svg').count(),0);assert.equal(await page.locator('.analysis-result h3').count(),3);
 await movePlayer();assert.equal(await page.locator('#analysis-stale').isVisible(),true);assert.equal(requests.length,1);
 await page.locator('#tool-undo').click();assert.equal(await page.locator('#analysis-stale').isVisible(),false);
 await page.locator('#analysis-options>summary').click();await page.locator('#analysis-notes').fill('補充變更');assert.equal(await page.locator('#analysis-stale').isVisible(),true);await page.locator('#analysis-notes').fill('');assert.equal(await page.locator('#analysis-stale').isVisible(),false);
 await movePlayer();await page.locator('#analysis-follow-input').fill('交界由左邊 OH 優先，可以怎麼練？');await page.locator('#analysis-follow-send').click();await page.waitForFunction(()=>document.querySelectorAll('.analysis-result').length===2);
 assert.equal(requests[1].history.length,2);assert.deepEqual(requests[1].board,requests[0].board);assert.equal(requests[1].snapshotId,requests[0].snapshotId);
 const downloadPromise=page.waitForEvent('download');await page.locator('#analysis-export').click();const download=await downloadPromise;const report=await readFile(await download.path(),'utf8');assert.match(report,/快照資料/);assert.match(report,/第 2 次提問/);
 await page.locator('#analysis-start').click();await page.waitForFunction(()=>document.querySelectorAll('.analysis-result').length===1&&!document.querySelector('#analysis-start').disabled);
 assert.equal(requests[2].history.length,0);assert.notEqual(requests[2].snapshotId,requests[1].snapshotId);assert.notDeepEqual(requests[2].board,requests[1].board);assert.equal(await page.locator('#analysis-stale').isVisible(),false);
 assert.ok(await page.locator('#analysis-panel').evaluate(el=>el.getBoundingClientRect().height<=innerHeight-130));await page.locator('#analysis-snapshot').evaluate(el=>el.open=true);await page.screenshot({path:path.join(out,'01-analysis-desktop.png'),fullPage:true});
 mode='quota';await page.locator('#analysis-follow-input').fill('保留這個失敗的問題');await page.locator('#analysis-follow-send').click();await page.getByText('測試配額已達上限',{exact:true}).waitFor();assert.equal(await page.locator('#analysis-follow-input').inputValue(),'保留這個失敗的問題');assert.equal(await page.locator('.analysis-result').count(),1);
 mode='hold';await page.locator('#analysis-follow-send').click();await page.waitForFunction(()=>!document.querySelector('#analysis-cancel').hidden);assert.equal(await page.locator('#analysis-team').isDisabled(),true);await page.locator('#analysis-cancel').click();release();await page.waitForTimeout(80);assert.equal(await page.locator('.analysis-result').count(),1);assert.match(await page.locator('#analysis-error').innerText(),/取消/);
 mode='network';await page.locator('#analysis-follow-send').click();await page.getByText('無法連線到分析服務，請確認服務已啟動與網路連線。',{exact:true}).waitFor();assert.equal(await page.locator('#analysis-follow-send').isEnabled(),true);
 mode='invalid';await page.locator('#analysis-follow-send').click();await page.getByText('分析回覆格式不完整。',{exact:true}).waitFor();assert.equal(await page.locator('.analysis-result').count(),1);
 mode='ok';await page.locator('#analysis-options>summary').click();await page.locator('#analysis-team').selectOption('red');await page.locator('#analysis-start').click();assert.match(await page.locator('#analysis-error').innerText(),/至少一位/);
 await page.locator('#practice-team').selectOption('red');await page.locator('#formation').click();await page.locator('[data-receiver][value="red-1"]').check();await page.locator('#analysis-start').click();await page.waitForFunction(()=>document.querySelectorAll('.analysis-result').length===1&&!document.querySelector('#analysis-start').disabled);assert.equal(requests.at(-1).context.team,'red');assert.match(await page.locator('#analysis-orientation').textContent(),/左側是畫面右側/);
 // Removing a designated receiver updates choices and invalidates the snapshot.
 await page.locator('#court [data-player="red-1"]').focus();await page.keyboard.press('Delete');assert.equal(await page.locator('[data-receiver][value="red-1"]').count(),0);assert.equal(await page.locator('#analysis-stale').isVisible(),true);
 await page.locator('#analysis-start').click();assert.match(await page.locator('#analysis-error').innerText(),/6 人/);
 await page.locator('#analysis-scope').selectOption('partial');await page.locator('#analysis-start').click();await page.waitForFunction(()=>document.querySelectorAll('.analysis-result').length===1&&!document.querySelector('#analysis-start').disabled);assert.equal(requests.at(-1).context.scope,'partial');assert.deepEqual(requests.at(-1).context.receivers,[]);
 // Ball movement invalidates the snapshot; no automatic model call is made.
 const count=requests.length;await drag('#ball-tray',.5,.35);assert.equal(await page.locator('#analysis-stale').isVisible(),true);assert.equal(requests.length,count);
 const keepBoard=await stored();await page.locator('#analysis-clear').click();assert.equal(await page.locator('#analysis-session').isVisible(),false);assert.deepEqual(await stored(),keepBoard);
 await page.locator('#analysis-close').click();assert.equal(await page.locator('[data-tactic]').count(),20);await page.locator('[data-tactic="slide"]').click();await page.locator('#tactic-play').click();assert.equal(await page.locator('#tactic-picture').getAttribute('data-playback'),'playing');await page.locator('[data-close="tactic-dialog"]').last().click();
 await page.locator('[data-role="L"]').click();assert.equal(await page.locator('#chat-panel').isVisible(),true);await page.locator('#analysis-open').click();assert.equal(await page.locator('#chat-panel').isVisible(),false);
 await page.setViewportSize({width:390,height:844});await page.locator('#analysis-start').click();await page.locator('.analysis-result').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(out,'02-analysis-mobile.png'),fullPage:true});
 await page.reload();await page.locator('#analysis-open').click();assert.equal(await page.locator('#analysis-session').isVisible(),false);
 // Missing key and static hosting remain honest and never send an analysis call.
 for(const staticSite of [false,true]){
  const offline=await browser.newPage({viewport:{width:390,height:844}});let posted=0;
  await offline.route('**/api/status',route=>route.fulfill(staticSite?{status:404,body:'not found'}:{json:{configured:false,features:{courtAnalysis:true}}}));
  await offline.route('**/api/analyze',route=>{posted++;return route.abort();});
  await offline.goto(base);await offline.locator('#formation').click();await offline.locator('#analysis-open').click();await offline.waitForFunction(()=>!document.querySelector('#analysis-start').disabled);await offline.locator('#analysis-start').click();
  assert.match(await offline.locator('#analysis-error').innerText(),/尚未送出 AI 分析/);assert.equal(await offline.locator('.analysis-result').count(),0);assert.equal(posted,0);assert.equal(await offline.locator('#analysis-snapshot').getAttribute('open'),'');
  assert.ok(await offline.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await offline.close();
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: court analysis validates teams/scope/receivers, frozen snapshots, follow-ups, changes/undo, history reset, red orientation, export, cancellation, safe rendering, quota/network/schema errors, missing key/static mode, mobile and existing chat/animation.');
} finally {await browser.close();}
