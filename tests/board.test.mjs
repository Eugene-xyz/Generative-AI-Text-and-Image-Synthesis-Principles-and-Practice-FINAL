import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBoard,placePlayer,teamCount,setFormation,rotateTeam,validateBoard,History,distanceToStroke} from '../public/modules/board-model.js';
import {TACTICS,ROLE_INFO,DEFENSE_TOPICS} from '../public/data/content.js';
import {tacticSvg} from '../public/modules/graphics.js';
test('empty board and two independent six-player limits',()=>{
 let s=setFormation(freshBoard(),'blue');assert.equal(teamCount(s,'blue'),6);assert.equal(teamCount(s,'red'),0);
 assert.throws(()=>placePlayer(s,'blue-6',{x:.9,y:.9}),/最多/);
 s=placePlayer(s,'red-6',{x:.9,y:.1});assert.equal(teamCount(s,'red'),1);
});
test('libero replaces a teammate without adding a seventh player; normal player can replace libero',()=>{
 const original=setFormation(freshBoard(),'blue'),pos=original.positions['blue-5'];
 const swapped=placePlayer(original,'blue-6',pos);
 assert.equal(swapped.positions['blue-5'],null);assert.equal(teamCount(swapped,'blue'),6);
 assert.deepEqual(placePlayer(swapped,'blue-5',pos).positions,original.positions);
});
test('moving and returning players do not mutate old state; clamp stays inside board',()=>{
 const a=freshBoard(),b=placePlayer(a,'blue-0',{x:-4,y:9});
 assert.equal(a.positions['blue-0'],null);assert.deepEqual(b.positions['blue-0'],{x:.035,y:.965});
 assert.equal(teamCount(placePlayer(b,'blue-0',null),'blue'),0);
});
test('six rotations return to the original formation on either half',()=>{
 for(const team of ['blue','red']){const a=setFormation(freshBoard(),team);let b=a;for(let i=0;i<6;i++)b=rotateTeam(b,team);assert.deepEqual(b,a);}
 assert.throws(()=>rotateTeam(freshBoard(),'blue'),/6 人/);
});
test('undo and redo restore players and drawings atomically',()=>{
 const h=new History();h.commit(placePlayer(h.present,'blue-0',{x:.3,y:.6}));
 const next=structuredClone(h.present);next.marks.push({id:'m',kind:'pen',color:'#008e95',width:4,points:[{x:.1,y:.1},{x:.5,y:.5}]});h.commit(next);
 h.undo();assert.equal(h.present.marks.length,0);assert.ok(h.present.positions['blue-0']);h.undo();assert.equal(teamCount(h.present,'blue'),0);
 h.redo();h.redo();assert.equal(h.present.marks.length,1);
});
test('imports reject malformed coordinates, scripts, excess teams and unsafe stroke attributes',()=>{
 const a=freshBoard();a.positions['blue-0']={x:NaN,y:.3};assert.throws(()=>validateBoard(a),/座標/);
 const b=setFormation(freshBoard(),'blue');b.positions['blue-6']={x:.1,y:.1};assert.throws(()=>validateBoard(b),/6 人/);
 const c=freshBoard();c.marks=[{kind:'pen',color:'"><script>',width:4,points:[{x:.1,y:.2},{x:.2,y:.2}]}];assert.throws(()=>validateBoard(c),/路徑/);
 const d=freshBoard();d.positions.unknown={x:.4,y:.4};assert.equal(validateBoard(d).positions.unknown,undefined);
});
test('valid drawing round-trip; eraser measures segments, not just vertices',()=>{
 const s=freshBoard();s.marks=[{id:'a',kind:'arrow',color:'#008e95',width:4,points:[{x:.1,y:.2},{x:.9,y:.2}]}];
 const clean=validateBoard(JSON.parse(JSON.stringify(s)));assert.equal(clean.marks[0].kind,'arrow');assert.equal(distanceToStroke({x:.5,y:.2},clean.marks[0]),0);
});
test('all twenty tactics contain one actual ball trajectory, complete teaching points and sources',()=>{
 assert.equal(TACTICS.length,20);assert.equal(new Set(TACTICS.map(t=>t.id)).size,20);
 for(const t of TACTICS){const svg=tacticSvg(t);assert.equal((svg.match(/class="tactic-trajectory"/g)||[]).length,1);assert.equal(t.points.length,3);assert.ok(t.sources.length);assert.ok(svg.includes('<title>'));}
 assert.equal(ROLE_INFO.length,5);assert.equal(DEFENSE_TOPICS.length,6);
});

