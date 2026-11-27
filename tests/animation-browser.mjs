import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {TACTICS} from '../public/data/content.js';
import {makeTimeline} from '../public/modules/tactic-motion.js';
const pw=process.env.VB_PLAYWRIGHT?await import(pathToFileURL(process.env.VB_PLAYWRIGHT).href):await import('playwright');
const browser=await pw.chromium.launch({headless:true,...(process.env.VB_BROWSER?{executablePath:process.env.VB_BROWSER}:{})});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const out=path.resolve(import.meta.dirname,'../test-results/animations');await mkdir(out,{recursive:true});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base=process.env.VB_BASE||'http://127.0.0.1:3000';
const picture=page.locator('#tactic-picture');
const time=async()=>Number(await picture.getAttribute('data-time'));
const state=()=>picture.getAttribute('data-playback');
const seek=async(seconds,id)=>{
 const duration=makeTimeline(id).duration;
 await page.locator('#tactic-progress').evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));},Math.round(seconds/duration*1000));
};
const actor=async(id='attacker')=>page.locator('.tactic-actor[data-actor="'+id+'"]').evaluate(el=>({...el.dataset}));
try{
 await page.clock.install({time:new Date('2026-11-23T00:00:00Z')});
 await page.goto(base);await page.waitForSelector('[data-tactic="slide"]');
 await page.clock.pauseAt(new Date('2026-11-23T01:00:00Z'));
 await page.addStyleTag({content:'*,*::before,*::after{transition:none!important;scroll-behavior:auto!important}'});
 await page.locator('[data-tactic="slide"]').click();
 assert.equal(await state(),'paused');assert.equal(await time(),0);
 assert.equal(await page.locator('.tactic-ball').evaluate(el=>getComputedStyle(el).visibility),'hidden');
 const start=await actor();await page.locator('#tactic-play').click();await page.clock.runFor(1200);
 assert.equal(await state(),'playing');assert.ok(await time()>1.15);
 assert.notEqual((await actor()).x,start.x);
 await page.locator('#tactic-pause').click();const frozen=await picture.innerHTML(),paused=await time();
 await page.clock.runFor(1000);assert.equal(await time(),paused);assert.equal(await picture.innerHTML(),frozen);
 await page.locator('#tactic-play').click();await page.clock.runFor(400);assert.ok(await time()>paused+.35);
 await page.locator('#tactic-speed').selectOption('0.5');await page.locator('#tactic-replay').click();assert.equal(await time(),0);
 await page.clock.runFor(1000);assert.ok(Math.abs(await time()-.5)<.04);
 await page.locator('#tactic-pause').click();await page.locator('#tactic-speed').selectOption('1');
 await seek(3.6,'slide');assert.equal(await state(),'paused');assert.ok(Number((await actor()).jump)>.1);
 await page.screenshot({path:path.join(out,'01-slide-jump.png')});
 await page.locator('#tactic-progress').focus();const beforeKey=await time();await page.keyboard.press('ArrowRight');assert.ok(await time()>beforeKey);
 await page.locator('#tactic-overview').click();assert.equal(await state(),'overview');const overviewTime=await time();
 await page.clock.runFor(500);assert.equal(await time(),overviewTime);
 assert.equal(await page.locator('.tactic-ball').evaluate(el=>getComputedStyle(el).visibility),'visible');
 await page.locator('#tactic-play').click();await page.clock.runFor(200);assert.equal(await state(),'playing');assert.ok(await time()>overviewTime);
 await page.locator('#tactic-select').selectOption('back-cross');assert.equal(await state(),'paused');assert.equal(await time(),0);
 await page.clock.runFor(600);assert.equal(await time(),0);
 await seek(2.1,'back-cross');await page.screenshot({path:path.join(out,'02-cross-approach.png')});
 await page.locator('#tactic-select').selectOption('delay');const delay=makeTimeline('delay');
 await seek(delay.tracks['decoy-mb'].peak,'delay');
 assert.ok(Number((await actor('decoy-mb')).jump)>.5);assert.equal(Number((await actor()).jump),0);
 await page.screenshot({path:path.join(out,'03-delay-first.png')});
 await seek(delay.hit,'delay');assert.ok(Number((await actor()).jump)>.5);assert.equal(Number((await actor('decoy-mb')).jump),0);
 await page.screenshot({path:path.join(out,'04-delay-second.png')});
 for(const t of TACTICS){
  await page.locator('#tactic-select').selectOption(t.id);
  const timeline=makeTimeline(t.id);
  for(const fraction of [0,.3,.6,1]){
   await seek(timeline.duration*fraction,t.id);
   assert.equal(await page.locator('.tactic-trajectory').count(),1);
   assert.equal(await page.locator('.tactic-ball').count(),1);
   assert.equal(await page.locator('.tactic-actor').count(),timeline.scene.actors.length);
   assert.equal(await page.locator('.tactic-sequence li.current').count(),1);
  }
  assert.equal(await state(),'ended');assert.equal(await page.locator('#tactic-pause').isDisabled(),true);
 }
 await page.locator('#tactic-select').selectOption('front-cross');await page.locator('#tactic-play').click();
 await page.clock.runFor(9000);assert.equal(await state(),'ended');assert.equal(await page.locator('#tactic-progress').inputValue(),'1000');
 await page.locator('#tactic-replay').click();await page.clock.runFor(500);assert.ok(await time()<.55);
 await page.keyboard.press('Escape');const closed=await time();await page.clock.runFor(1000);assert.equal(await time(),closed);
 await page.locator('[data-tactic="slide"]').click();assert.equal(await time(),0);
 await page.locator('#tactic-play').click();await page.clock.runFor(500);
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 const hiddenTime=await time();await page.clock.runFor(1000);assert.equal(await time(),hiddenTime);
 await page.evaluate(()=>{delete document.hidden;});
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:'reduce'});
 await page.locator('#tactic-select').selectOption('slide');await page.clock.runFor(1000);assert.equal(await time(),0);
 await page.locator('#tactic-play').click();await page.clock.runFor(1000);await page.locator('#tactic-pause').click();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 assert.ok(await page.locator('#tactic-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await page.screenshot({path:path.join(out,'05-mobile.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS: real playback, exact pause/resume, replay, slow speed, seek/keyboard, overview, 20 timelines, close/switch/hidden cleanup, reduced-motion default, mobile controls.');
}finally{await browser.close();}

