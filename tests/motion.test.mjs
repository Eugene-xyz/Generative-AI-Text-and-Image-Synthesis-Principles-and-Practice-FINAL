import test from 'node:test';
import assert from 'node:assert/strict';
import {TACTICS} from '../public/data/content.js';
import {handPoint} from '../public/modules/tactic-diagrams.js';
import {makeTimeline,sampleTimeline,alongRoute} from '../public/modules/tactic-motion.js';
const close=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-8);
const actual=(frame,timeline)=>frame.actors.find(a=>a.id===timeline.scene.actualId);

test('all 20 timelines begin on the floor, finish landed, and can be sampled in either direction',()=>{
 for(const t of TACTICS){
  const timeline=makeTimeline(t.id),before=JSON.stringify(timeline);
  const start=sampleTimeline(timeline,0),end=sampleTimeline(timeline,timeline.duration);
  assert.ok(start.actors.every(a=>a.jump===0));assert.equal(start.ballVisible,false);
  assert.ok(end.actors.every(a=>a.jump===0&&a.motion==='landed'));assert.equal(end.complete,true);
  assert.equal(new Set(start.actors.map(a=>a.id)).size,start.actors.length);
  const middle=sampleTimeline(timeline,timeline.duration*.55);
  sampleTimeline(timeline,timeline.duration*.9);
  assert.deepEqual(sampleTimeline(timeline,timeline.duration*.55),middle);
  assert.equal(JSON.stringify(timeline),before);
 }
});
test('the moving ball meets the actual hands at set release and attack contact',()=>{
 for(const t of TACTICS){
  const timeline=makeTimeline(t.id),release=sampleTimeline(timeline,timeline.release),hit=sampleTimeline(timeline,timeline.hit);
  const sender=release.actors.find(a=>a.id===(timeline.scene.attack?timeline.scene.actualId:'setter'));
  assert.ok(close(release.ball,handPoint(sender)),t.id+' release hand');
  assert.ok(close(hit.ball,handPoint(actual(hit,timeline))),t.id+' hitter hand');
  assert.equal(hit.ballVisible,true);
  assert.ok(actual(hit,timeline).jump>0);
 }
});
test('crossing players pass the crossing area at different times without colliding',()=>{
 for(const id of ['front-cross','back-cross']){
  const timeline=makeTimeline(id);let nearest=Infinity;
  for(let t=0;t<timeline.duration;t+=.01){
   const frame=sampleTimeline(timeline,t),a=actual(frame,timeline),b=frame.actors.find(a=>a.decoy);
   nearest=Math.min(nearest,Math.hypot(a.at[0]-b.at[0],a.at[1]-b.at[1]));
  }
  assert.ok(nearest>.55,id+' nearest horizontal separation: '+nearest);
 }
});
test('tandem visibly separates the first decoy jump from the later real attack',()=>{
 const timeline=makeTimeline('delay'),decoy=timeline.scene.actors.find(a=>a.decoy),d=timeline.tracks[decoy.id],a=timeline.tracks.attacker;
 assert.ok(a.takeoff>d.peak);
 const first=sampleTimeline(timeline,d.peak);
 assert.ok(first.actors.find(a=>a.id===decoy.id).jump>.5);assert.equal(actual(first,timeline).jump,0);
 const second=sampleTimeline(timeline,a.peak);
 assert.ok(actual(second,timeline).jump>.5);assert.equal(second.actors.find(a=>a.id===decoy.id).jump,0);
});
test('slide moves sideways in the air, while back row attacks take off behind the line',()=>{
 const slide=makeTimeline('slide'),track=slide.tracks.attacker;
 const launch=actual(sampleTimeline(slide,track.takeoff),slide),hit=actual(sampleTimeline(slide,track.peak),slide);
 assert.equal(hit.pose,'slide');assert.ok(hit.at[0]>launch.at[0]);assert.ok(hit.jump>launch.jump);
 for(const id of ['back-a','pipe','bic','back-d']){
  const timeline=makeTimeline(id),track=timeline.tracks.attacker;
  const launch=actual(sampleTimeline(timeline,track.takeoff),timeline),hit=actual(sampleTimeline(timeline,track.peak),timeline);
  assert.ok(launch.at[1]>3.1,id);assert.equal(launch.jump,0);assert.ok(hit.at[1]<launch.at[1]);
 }
});
test('quick/long and Pipe/Bic examples have different flight and approach timing',()=>{
 const quick=makeTimeline('a'),high=makeTimeline('left'),flat=makeTimeline('shoot');
 assert.ok(quick.tracks.attacker.takeoff<quick.release);
 assert.ok(high.hit-high.release>flat.hit-flat.release);
 const pipe=makeTimeline('pipe'),bic=makeTimeline('bic');
 assert.deepEqual(pipe.scene.actors.find(a=>a.id==='attacker').route,bic.scene.actors.find(a=>a.id==='attacker').route);
 assert.ok(bic.hit<pipe.hit);assert.ok(bic.tracks.attacker.takeoff<pipe.tracks.attacker.takeoff);
});
test('tooling reaches its contact marker before the out-of-bounds landing',()=>{
 const timeline=makeTimeline('tool'),contact=timeline.release+(timeline.flightEnd-timeline.release)*.25;
 const frame=sampleTimeline(timeline,contact),end=sampleTimeline(timeline,timeline.flightEnd);
 assert.ok(close(frame.ball,timeline.scene.touch));assert.ok(close(frame.trace.at(-1),timeline.scene.touch));
 assert.ok(end.ball[0]>4.5);assert.equal(end.ball[2],0);
 const after=sampleTimeline(timeline,contact+.001);
 assert.ok(Math.hypot(...after.ball.map((v,i)=>v-frame.ball[i]))<.01);
 assert.ok(after.trace.some(p=>close(p,timeline.scene.touch)));
});
test('sampling clamps bounds and produces continuous, finite player positions',()=>{
 assert.deepEqual(alongRoute([[0,0],[0,0]],.5),[0,0]);
 for(const t of TACTICS){
  const timeline=makeTimeline(t.id);
  assert.equal(sampleTimeline(timeline,-1).time,0);assert.equal(sampleTimeline(timeline,NaN).time,0);
  assert.equal(sampleTimeline(timeline,1000).time,timeline.duration);
  let prior=sampleTimeline(timeline,0);
  for(let time=.02;time<timeline.duration;time+=.02){
   const frame=sampleTimeline(timeline,time);
   for(const a of frame.actors){
    const p=prior.actors.find(p=>p.id===a.id);
    assert.ok([...a.at,a.jump].every(Number.isFinite));
    assert.ok(Math.hypot(a.at[0]-p.at[0],a.at[1]-p.at[1],a.jump-p.jump)<.15,t.id+' teleport: '+a.id);
   }
   prior=frame;
  }
 }
});
