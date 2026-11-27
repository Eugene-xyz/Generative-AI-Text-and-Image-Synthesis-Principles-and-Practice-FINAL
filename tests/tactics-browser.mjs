import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {TACTICS} from '../public/data/content.js';
import {tacticSvg,tacticScene} from '../public/modules/tactic-diagrams.js';
const pw=process.env.VB_PLAYWRIGHT?await import(pathToFileURL(process.env.VB_PLAYWRIGHT).href):await import('playwright');
const browser=await pw.chromium.launch({headless:true,...(process.env.VB_BROWSER?{executablePath:process.env.VB_BROWSER}:{})});
const root=path.resolve(import.meta.dirname,'..'),out=path.join(root,'test-results/tactics');
await mkdir(out,{recursive:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto(process.env.VB_BASE||'http://127.0.0.1:3000');
 await page.locator('[data-tactic="a"]').click();
 for(const t of TACTICS){
  await page.locator('#tactic-select').selectOption(t.id);
  await page.locator('#tactic-overview').click();
  assert.equal(await page.locator('.tactic-trajectory').count(),1);
  assert.equal(await page.locator('.tactic-sequence li').count(),3);
  assert.equal(await page.locator('.tactic-actor').count(),tacticScene(t.id).actors.length);
  assert.equal(await page.locator('#tactic-focus').innerText(),t.visualFocus);
  const labels=await page.locator('#tactic-picture svg').evaluate(svg=>[...svg.querySelectorAll('text')].map(n=>{const b=n.getBBox();return{text:n.textContent,box:{x:b.x,y:b.y,width:b.width,height:b.height}};}));
  for(const label of labels)assert.ok(label.box.x>=0&&label.box.x+label.box.width<=960&&label.box.y>=0&&label.box.y+label.box.height<=700,'Unclipped label '+t.id+': '+label.text);
  if(['a','slide','front-cross','back-cross','delay','tool','pipe'].includes(t.id)){
   const screenshot=path.join(out,t.id+'-page.png');await page.screenshot({path:screenshot});
  }
 }
 const art=await browser.newPage({viewport:{width:960,height:700},deviceScaleFactor:1.5});
 for(const t of TACTICS){
  await art.setContent('<html lang="zh-Hant"><style>body{margin:0}svg{display:block;width:960px;height:700px}</style>'+tacticSvg(t)+'</html>');
  await art.screenshot({path:path.join(out,t.id+'.png')});
 }
 await art.close();
 const gallery=await browser.newPage({viewport:{width:1920,height:1700}});
 const ids=['a','b','c','d','slide','front-cross','back-cross','delay','pipe','bic','sync','tool'];
 await gallery.setContent('<!doctype html><html lang="zh-Hant"><style>body{margin:0;display:grid;grid-template-columns:repeat(4,1fr);align-content:start;background:#e4ebed;font:20px system-ui;gap:10px;padding:10px}section{background:white;border-radius:8px;overflow:hidden}h2{font-size:18px;margin:10px 16px}svg{display:block;width:100%;height:auto}</style>'+ids.map(id=>{const t=TACTICS.find(t=>t.id===id);return '<section><h2>'+t.name+'</h2>'+tacticSvg(t)+'</section>';}).join('')+'</html>');
 await gallery.screenshot({path:path.join(out,'comparison.png'),fullPage:true});await gallery.close();
 await page.setViewportSize({width:390,height:844});
 await page.locator('#tactic-select').selectOption('back-cross');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.ok(await page.locator('#tactic-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await page.screenshot({path:path.join(out,'mobile.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS: 20 diagrams, matching actors, single flight, timing, unclipped labels, mobile layout; PNGs exported.');
}finally{await browser.close();}

