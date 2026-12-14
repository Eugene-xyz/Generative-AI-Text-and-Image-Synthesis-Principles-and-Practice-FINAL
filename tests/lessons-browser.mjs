// Isolated browser exercise, including a deliberately fictional Gemini response.
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {LESSONS} from '../public/data/serve-lessons.js';
const pw=process.env.VB_PLAYWRIGHT?await import(pathToFileURL(process.env.VB_PLAYWRIGHT).href):await import('playwright');
const browser=await pw.chromium.launch({headless:true,...(process.env.VB_BROWSER?{executablePath:process.env.VB_BROWSER}:{})});
const base=process.env.VB_BASE||'http://127.0.0.1:3000';
const out=path.resolve(import.meta.dirname,'../test-results/lessons');
await mkdir(out,{recursive:true});
const errors=[],requests=[];
let quota=false;
const attach=async page=>{
  page.setDefaultTimeout(6500);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/api/status',r=>r.fulfill({json:{configured:true,enabled:true,features:{courtAnalysis:true}}}));
  await page.route('**/api/analyze',r=>{
    const input=r.request().postDataJSON();requests.push(input);
    if(quota)return r.fulfill({status:429,json:{error:'免費配額已用完，請使用教材。'}});
    return r.fulfill({json:{snapshotId:input.snapshotId,mode:'gemini',analysis:{
      summary:'測試回覆：OH 1 與 OH2 要先說好誰接交界球。',
      observations:['L 在場上。','我方 OP 與對方 OP 分處兩邊。','MB2 不在場上，<img src=x> 只顯示文字。'],
      questions:['若 OH1 先喊聲，OH2 要去哪裡？'],suggestions:['讓 OH1 喊「我來」，OH2 留出空間。']
    }}});
  });
  await page.goto(base);
  await page.locator('#lesson-open').waitFor();
};
const choose=async(page,id,team)=>{
  await page.locator('#lesson-open').click();
  assert.equal(await page.locator('[data-lesson]').count(),6);
  await page.selectOption('#lesson-team',team);
  await page.locator('[data-lesson="'+id+'"]').click();
  await page.locator('#lesson-task').waitFor();
};
const marked=page=>page.locator('#players-layer .player-highlight').evaluateAll(nodes=>nodes.map(n=>n.dataset.player).sort());
const freeBoard=page=>page.evaluate(()=>localStorage.getItem('volleyboard.board.v1'));
const position=(page,id)=>page.locator('#court [data-player="'+id+'"]').getAttribute('transform');
const fits=async page=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&[...document.querySelectorAll('dialog[open],#analysis-panel,#analysis-locator,#lesson-task')].every(e=>e.scrollWidth<=e.clientWidth+1)), 'No horizontal overflow at '+page.viewportSize().width);
try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await attach(page);
  await page.locator('#formation').click();
  const original=await freeBoard(page);
  await page.locator('#analysis-open').click();await page.fill('#analysis-notes','自由配置備註要保留');await page.click('#analysis-close');
  await page.click('#lesson-open');
  await page.screenshot({path:path.join(out,'picker.png')});
  await page.keyboard.press('Escape');assert.equal(await freeBoard(page),original);
  for(const team of ['blue','red'])for(const [i,l] of LESSONS.entries()){
    await choose(page,l.id,team);
    assert.equal(await page.locator('#lesson-title').innerText(),l.title);
    assert.equal(await page.locator('#court [data-player^="'+team+'-"]').count(),6);
    assert.equal(await page.locator('#lesson-layer path').count(),2);
    assert.equal(await page.locator('#court [data-player="ball"]').count(),1);
    await page.click('#lesson-hint summary');
    assert.ok(await page.locator('#lesson-hint p').isVisible());
    if(!i&&team==='blue')await page.screenshot({path:path.join(out,'task.png'),fullPage:true});
    await page.click('#lesson-answer');assert.equal(await page.locator('#solution-views svg').count(),2);
    assert.ok(await page.locator('#solution-sources a').count()>=2);
    if(!i&&team==='red')await page.screenshot({path:path.join(out,'comparison-red.png')});
    await page.click('#lesson-apply');await page.click('#tool-undo');
    await page.click('#lesson-analyze');
    assert.equal(await page.inputValue('#analysis-team'),team);
    assert.equal(await page.inputValue('#analysis-origin'),l.origin);
    assert.equal(await page.inputValue('#analysis-target'),l.target);
    assert.equal(await page.inputValue('#analysis-moment'),'flight');
    assert.equal(await page.locator('[data-receiver]:checked').count(),3);
    assert.ok((await page.inputValue('#analysis-notes')).includes(l.title));
    await page.click('#analysis-return-lesson');
  }
  assert.equal(requests.length,0);assert.equal(await freeBoard(page),original);
  await choose(page,'seam','blue');
  await page.locator('[data-player="red-3"]').press('Shift+ArrowRight');
  const other=await position(page,'red-3');
  await page.click('#lesson-answer');await page.click('#lesson-apply');assert.equal(await position(page,'red-3'),other);
  await page.click('#tool-undo');
  const old=await position(page,'blue-1');
  await page.locator('[data-player="blue-1"]').press('Shift+ArrowRight');
  const moved=await position(page,'blue-1');assert.notEqual(moved,old);
  await page.click('#lesson-reset');await page.click('#confirm-yes');assert.equal(await position(page,'blue-1'),old);
  await page.click('#tool-undo');assert.equal(await position(page,'blue-1'),moved);
  await page.click('#lesson-analyze');await page.click('#analysis-start');
  await page.locator('.analysis-result').waitFor();
  assert.equal(requests.length,1);assert.ok(requests[0].message.includes('OH1'));assert.equal(requests[0].board.marks,undefined);
  assert.match(requests[0].context.notes,/預期落點.*3\.05.*5\.8/);
  const first=page.locator('.analysis-summary .mention').first();
  await first.hover();assert.deepEqual(await marked(page),['blue-1']);
  await first.click();await page.mouse.move(1,1);assert.deepEqual(await marked(page),['blue-1']);
  await first.click();assert.deepEqual(await marked(page),[]);
  await page.locator('.analysis-summary .mark-group').click();await page.mouse.move(1,1);
  assert.deepEqual(await marked(page),['blue-1','blue-4']);
  await page.screenshot({path:path.join(out,'linked.png')});
  assert.equal(await page.locator('.analysis-result img').count(),0);
  assert.equal(await page.locator('.analysis-result .mention').filter({hasText:'MB2'}).count(),0);
  await page.locator('[data-players="red-3"]').click();assert.deepEqual(await marked(page),['red-3']);
  await page.keyboard.press('Escape');assert.deepEqual(await marked(page),[]);
  await page.locator('#locator-roster .roster-group').press('Enter');assert.deepEqual(await marked(page),['blue-1','blue-4','blue-6']);
  await page.locator('[data-player="blue-1"]').press('ArrowLeft');assert.ok(await page.locator('#analysis-stale').isVisible());
  await first.click();assert.deepEqual(await marked(page),[]);
  assert.ok(await page.locator('#analysis-locator.snapshot-only').isVisible());
  assert.equal(await page.locator('#locator-map [data-mini-player="blue-1"]').getAttribute('opacity'),'1');
  await page.click('#tool-undo');assert.ok(await page.locator('#analysis-stale').isHidden());
  await page.fill('#analysis-follow-input','再說明一次。');await page.click('#analysis-follow-send');
  await page.locator('.analysis-result').nth(1).waitFor();
  await page.locator('.analysis-summary .mention').last().click();assert.deepEqual(await marked(page),['blue-4']);
  assert.equal(requests.length,2);assert.equal(requests[1].snapshotId,requests[0].snapshotId);
  const download=page.waitForEvent('download');await page.click('#analysis-export');
  const report=await readFile(await (await download).path(),'utf8');
  assert.match(report,/OH 1 與 OH2/);assert.doesNotMatch(report,/一起標示/);
  await page.click('#analysis-close');assert.deepEqual(await marked(page),[]);
  await page.reload();await page.locator('#lesson-title').waitFor();assert.equal(await position(page,'blue-1'),moved);
  await page.click('#lesson-exit');assert.equal(await freeBoard(page),original);assert.ok(await page.locator('#lesson-task').isHidden());
  await page.click('#analysis-open');await page.fill('#analysis-notes','保留原球場與自由備註');await page.click('#analysis-close');
  await choose(page,'short','red');await page.click('#lesson-exit');
  assert.equal(await page.inputValue('#analysis-notes'),'保留原球場與自由備註');
  assert.equal(await freeBoard(page),original);
  for(const width of [320,390,768,1024]){
    const mobile=await browser.newPage({viewport:{width,height:880},hasTouch:true});
    await attach(mobile);await fits(mobile);
    await mobile.tap('#lesson-open');await fits(mobile);await mobile.selectOption('#lesson-team','red');
    await mobile.tap('[data-lesson="short"]');await fits(mobile);
    await mobile.tap('#lesson-answer');await fits(mobile);await mobile.tap('[data-close="lesson-solution"].btn');
    await mobile.tap('#lesson-analyze');await mobile.tap('#analysis-start');
    await mobile.locator('.analysis-result').waitFor();
    await mobile.locator('.analysis-summary .mention').first().tap();assert.deepEqual(await marked(mobile),['red-1']);
    await mobile.tap('.analysis-summary .mark-group');assert.deepEqual(await marked(mobile),['red-1','red-4']);
    await fits(mobile);
    if(width===390)await mobile.screenshot({path:path.join(out,'mobile.png')});
    await mobile.tap('#locator-clear');assert.deepEqual(await marked(mobile),[]);
    await mobile.tap('#analysis-close');await mobile.tap('#lesson-exit');await fits(mobile);
    await mobile.close();
  }
  quota=true;const count=requests.length;
  await choose(page,'targeted','red');await page.click('#lesson-analyze');await page.click('#analysis-start');
  await page.locator('#analysis-error').filter({hasText:'配額'}).waitFor();
  await page.click('#analysis-return-lesson');await page.click('#lesson-hint summary');await page.click('#lesson-answer');
  assert.ok(await page.locator('#solution-notes').isVisible());assert.equal(requests.length,count+1);
  assert.deepEqual(errors,[]);
  console.log('PASS: all 12 team/exercise combinations, comparisons, undo and recovery, scoped player links and groups, keyboard/touch, stale snapshots, follow-up, export, quota fallback and widths 320–1440.');
}finally{await browser.close();}
