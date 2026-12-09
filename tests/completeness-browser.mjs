// Acceptance checks for controls and boundaries outside the main smoke suites.
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {freshBoard} from '../public/modules/board-model.js';
import {DEFENSE_TOPICS,ROLE_INFO} from '../public/data/content.js';
const pw=process.env.VB_PLAYWRIGHT?await import(pathToFileURL(process.env.VB_PLAYWRIGHT).href):await import('playwright');
const browser=await pw.chromium.launch({headless:true,...(process.env.VB_BROWSER?{executablePath:process.env.VB_BROWSER}:{})});
const page=await browser.newPage({viewport:{width:1440,height:1080}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.VB_BASE||'http://127.0.0.1:3000';
const out=path.resolve(import.meta.dirname,'../test-results/completeness');await mkdir(out,{recursive:true});
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('volleyboard.board.v1')));
const point=async(x,y)=>{await page.locator('#court').scrollIntoViewIfNeeded();const r=await page.locator('#court').boundingBox();return{x:r.x+r.width*x,y:r.y+r.height*y};};
const place=async(id,x,y)=>{await page.locator('[data-tray="'+id+'"]').click();const p=await point(x,y);await page.mouse.click(p.x,p.y);};
const drag=async(id,x,y)=>{const p=await point(x,y),r=await page.locator('[data-tray="'+id+'"]').boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.down();await page.mouse.move(p.x,p.y,{steps:10});await page.mouse.up();};
const stroke=async()=>{const a=await point(.2,.6),b=await point(.7,.68);await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:8});await page.mouse.up();};
const importFile=async value=>page.locator('#file-input').setInputFiles({name:'case.json',mimeType:'application/json',buffer:Buffer.isBuffer(value)?value:Buffer.from(typeof value==='string'?value:JSON.stringify(value))});
try {
 await page.goto(base);await page.locator('[data-tray="blue-0"]').waitFor();
 await place('blue-0',.3,.7);assert.ok((await stored()).positions['blue-0']);
 const oldX=(await stored()).positions['blue-0'].x;await page.locator('#court [data-player="blue-0"]').focus();await page.keyboard.press('Shift+ArrowRight');assert.ok(Math.abs((await stored()).positions['blue-0'].x-oldX-.025)<.0001);
 await page.locator('#return-player').click();assert.equal((await stored()).positions['blue-0'],null);
 await place('blue-2',.5,.7);await drag('blue-6',.5,.7);assert.equal((await stored()).positions['blue-2'],null);assert.ok((await stored()).positions['blue-6']);assert.equal(await page.locator('#court [data-player^="blue"]').count(),1);
 await drag('blue-2',.5,.7);assert.equal((await stored()).positions['blue-6'],null);assert.ok((await stored()).positions['blue-2']);
 await place('ball',.5,.5);assert.ok((await stored()).ball);
 console.log('PASS: click-to-place, Shift movement, return control, ball placement, partial libero swaps.');

 await page.locator('#tool-pen').click();let count=0;
 for(const color of ['#008e95','#2675df','#f48a3b','#cf4c64'])for(const width of [2,4,7]){
  await page.locator('[data-color="'+color+'"]').click();await page.locator('[data-width="'+width+'"]').click();await stroke();const state=await stored();assert.equal(state.marks.length,++count);assert.equal(state.marks.at(-1).color,color);assert.equal(state.marks.at(-1).width,width);
 }
 await page.locator('#tool-trash').click();assert.equal((await stored()).marks.length,0);await page.locator('#tool-undo').click();assert.equal((await stored()).marks.length,12);await page.locator('#redo').click();assert.equal((await stored()).marks.length,0);
 await page.locator('#tool-arrow').click();await stroke();assert.equal((await stored()).marks[0].kind,'arrow');
 await page.keyboard.press('Control+z');assert.equal((await stored()).marks.length,0);await page.keyboard.press('Control+Shift+z');assert.equal((await stored()).marks.length,1);
 const priorReset=await stored();await page.locator('#reset-board').click();await page.locator('#confirm-cancel').click();assert.deepEqual(await stored(),priorReset);
 await page.locator('#reset-board').click();await page.locator('#confirm-yes').click();assert.deepEqual(await stored(),freshBoard());await page.locator('#tool-undo').click();assert.deepEqual(await stored(),priorReset);
 console.log('PASS: all 12 colour/width combinations, clear paths, keyboard undo/redo, reset cancel/restore.');

 const priorImport=await stored();
 for(const [value,expected] of [['{bad',/有效的 JSON/],[{...freshBoard(),positions:[]},/不是支援/],[{...freshBoard(),marks:[null]},/路徑格式/],[Buffer.alloc(2*1024*1024+1,32),/小於 2 MB/]]){
  await importFile(value);assert.match(await page.locator('#toast').innerText(),expected);assert.deepEqual(await stored(),priorImport);assert.equal(await page.locator('#confirm-dialog').getAttribute('open'),null);
 }
 await importFile(freshBoard());await page.locator('#confirm-cancel').click();assert.deepEqual(await stored(),priorImport);
 await importFile(freshBoard());await page.locator('#confirm-yes').click();assert.deepEqual(await stored(),freshBoard());await page.locator('#tool-undo').click();assert.deepEqual(await stored(),priorImport);
 const pngEvent=page.waitForEvent('download');await page.locator('#export-image').click();const png=await readFile(await(await pngEvent).path());assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(png.readUInt32BE(16),800);assert.equal(png.readUInt32BE(20),1520);await writeFile(path.join(out,'exported-board.png'),png);
 console.log('PASS: corrupt/oversized JSON rejected without board loss, cancel import, undo import, real 800x1520 PNG.');

 await page.locator('#zone-toggle').check();
 for(const topic of DEFENSE_TOPICS){
  await page.locator('[data-defense="'+topic.id+'"]').click();assert.equal(await page.locator('#chat-topic').inputValue(),topic.id);assert.equal(await page.locator('#zones-layer rect').count(),topic.zones.length);
  await page.locator('#chat-suggestions button').first().click();assert.match(await page.locator('#chat-messages').innerText(),/非即時 AI/);await page.locator('#close-chat').click();
 }
 for(const role of ROLE_INFO){await page.locator('[data-role="'+role.id+'"]').click();assert.equal(await page.locator('#chat-topic').inputValue(),role.id);await page.locator('#chat-input').fill('給我一個練習例子');await page.locator('#chat-input').press('Enter');assert.match(await page.locator('#chat-messages').innerText(),/非即時 AI/);await page.locator('#clear-chat').click();assert.equal(await page.locator('#chat-messages .user').count(),0);await page.locator('#close-chat').click();}
 await page.locator('#open-general-chat').click();await page.locator('[data-chat-kind="position"]').click();assert.equal(await page.locator('#chat-topic').inputValue(),'L');await page.locator('[data-chat-kind="defense"]').click();assert.equal(await page.locator('#chat-topic').inputValue(),'receive');await page.locator('#close-chat').click();await page.locator('#zone-toggle').uncheck();assert.equal(await page.locator('#zones-layer rect').count(),0);
 for(const button of ['help-open','sources-open']){await page.locator('#'+button).click();assert.equal(await page.locator('#info-dialog').isVisible(),true);assert.ok((await page.locator('#info-content').innerText()).length>100);await page.keyboard.press('Escape');assert.equal(await page.locator('#info-dialog').isVisible(),false);}
 console.log('PASS: all six defense overlays, five role lessons, suggestions, Enter, clear chat, tabs, help and source dialogs.');

 for(const width of [320,375,390,768,1024,1440]){
  await page.setViewportSize({width,height:900});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'homepage width '+width);
  await page.locator('[data-tactic="a"]').click();await page.locator('#tactic-prev').click();assert.equal(await page.locator('#tactic-select').inputValue(),'tool');await page.locator('#tactic-next').click();assert.equal(await page.locator('#tactic-select').inputValue(),'a');await page.locator('#tactic-next').click();assert.equal(await page.locator('#tactic-select').inputValue(),'b');
  assert.ok(await page.locator('#tactic-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'tactic width '+width);await page.keyboard.press('Escape');
  await page.locator('#analysis-open').click();await page.locator('#analysis-start').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'analysis width '+width);await page.locator('#analysis-close').click();
 }
 await page.clock.install();await page.locator('[data-tactic="a"]').click();await page.locator('#tactic-speed').selectOption('1.5');await page.locator('#tactic-play').click();const before=Number(await page.locator('#tactic-picture').getAttribute('data-time'));await page.clock.runFor(1000);await page.locator('#tactic-pause').click();const after=Number(await page.locator('#tactic-picture').getAttribute('data-time'));assert.ok(after-before>1.4&&after-before<1.7);await page.keyboard.press('Escape');
 console.log('PASS: 320/375/390/768/1024/1440px layouts, tactic previous/next wrap, 1.5x playback.');
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
