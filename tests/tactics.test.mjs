import test from 'node:test';
import assert from 'node:assert/strict';
import {TACTICS,SOURCES} from '../public/data/content.js';
import {tacticScene,tacticSvg,handPoint,project,GEOMETRY} from '../public/modules/tactic-diagrams.js';
const actual=s=>s.actors.find(a=>a.id===s.actualId);
const area=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const cross=(a,b,c,d)=>area(a,b,c)*area(a,b,d)<0&&area(c,d,a)*area(c,d,b)<0;
const routesCross=(a,b)=>a.some((p,i)=>i&&b.some((q,j)=>j&&cross(a[i-1],p,b[j-1],q)));

test('all 20 lessons have sources, timing, one ball flight, and only our players',()=>{
 assert.equal(TACTICS.length,20);
 for(const t of TACTICS){
  const scene=tacticScene(t.id),svg=tacticSvg(t);
  assert.equal(t.points.length,3);assert.equal(t.timing.length,3);assert.ok(t.visualFocus);
  for(const key of t.sources)assert.ok(SOURCES[key]?.url,'Missing source '+key);
  assert.equal((svg.match(/class="tactic-trajectory"/g)||[]).length,1);
  assert.equal((svg.match(/class="tactic-ball"/g)||[]).length,1);
  assert.equal((svg.match(/class="tactic-actor"/g)||[]).length,scene.actors.length);
  assert.equal((svg.match(/data-team="ours"/g)||[]).length,scene.actors.length);
  assert.ok(!svg.includes('NaN'));
  const labels=[...svg.matchAll(/<text[^>]*>(.*?)<\/text>/g)].map(m=>m[1]).join(' ');
  assert.ok(!/175|243/.test(labels),'No printed body or net dimensions');
  for(const p of scene.flight){const [x,y]=project(p);assert.ok(x>=0&&x<=960&&y>=80&&y<650,'Flight visible: '+t.id);}
 }
});
test('every set joins the setter hand to the actual hitter hand above the net',()=>{
 for(const t of TACTICS.filter(t=>t.diagramType!=='attack')){
  const s=tacticScene(t.id);
  assert.deepEqual(s.start,handPoint(s.actors.find(a=>a.role==='S')));
  assert.deepEqual(s.end,handPoint(actual(s)));
  assert.ok(s.end[2]>GEOMETRY.netHeight);
  assert.ok(s.flight.every(p=>p[1]>0),'A set stays on our side');
 }
});
test('A/B/C/D use close/far points in front/behind the same setter',()=>{
 const get=id=>actual(tacticScene(id)).at[0];
 assert.ok(get('b')<get('a'));assert.ok(get('a')<1);
 assert.ok(get('c')>1);assert.ok(get('d')>get('c'));
 assert.equal(actual(tacticScene('d')).pose,'hit');
 assert.equal(actual(tacticScene('slide')).pose,'slide');
 assert.ok(actual(tacticScene('slide')).route.length>2);
 assert.notDeepEqual(actual(tacticScene('slide')).takeoff,actual(tacticScene('slide')).at);
});
test('cross plays really cross, while tandem separates successive approaches',()=>{
 for(const id of ['front-cross','back-cross']){
  const s=tacticScene(id),a=actual(s),d=s.actors.find(a=>a.decoy);
  assert.ok(routesCross(a.route,d.route),'Crossing routes in '+id);
 }
 const back=tacticScene('back-cross');assert.equal(actual(back).role,'OP');assert.ok(back.end[0]<1);
 const tandem=tacticScene('delay'),a=actual(tandem),d=tandem.actors.find(a=>a.decoy);
 assert.ok(a.takeoff[1]>d.takeoff[1]);assert.equal(routesCross(a.route,d.route),false);
 assert.equal(tacticScene('sync').actors.filter(a=>a.role!=='S').length,3);
});
test('back row feet start behind the attack line and Pipe/Bic share the same route',()=>{
 for(const id of ['back-a','pipe','bic','back-d']){
  const a=actual(tacticScene(id));assert.ok(a.takeoff[1]>3.1);assert.ok(a.at[1]<a.takeoff[1]);
 }
 const pipe=tacticScene('pipe'),bic=tacticScene('bic');
 assert.deepEqual(actual(pipe).route,actual(bic).route);assert.deepEqual(pipe.end,bic.end);assert.ok(pipe.lift>bic.lift);
});
test('attacks cross above the net and tooling exits only after a contact point',()=>{
 for(const id of ['dump','tip-attack','roll','tool']){
  const s=tacticScene(id);assert.deepEqual(s.start,handPoint(actual(s)));assert.ok(s.end[1]<0);
  for(let i=1;i<s.flight.length;i++){
   const [a,b]=[s.flight[i-1],s.flight[i]];
   if(a[1]>=0&&b[1]<=0){const t=a[1]/(a[1]-b[1]);assert.ok(a[2]+t*(b[2]-a[2])>2.43,'Clears net: '+id);}
  }
 }
 const tool=tacticScene('tool');assert.ok(tool.touch);assert.equal(tool.touch[1],0);assert.ok(tool.end[0]>4.5);
 assert.equal(tool.actors.length,1);assert.equal(tool.actors[0].role,'OP');
});
test('body and net heights use the requested common world scale',()=>{
 for(const depth of [0,.65,2.5]){
  const ground=project([0,depth,0])[1];
  const person=ground-project([0,depth,GEOMETRY.personHeight])[1];
  const net=ground-project([0,depth,GEOMETRY.netHeight])[1];
  assert.ok(Math.abs(person/net-175/243)<.0001);
 }
});
