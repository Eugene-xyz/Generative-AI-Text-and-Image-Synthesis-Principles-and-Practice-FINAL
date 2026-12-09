import test from 'node:test';
import assert from 'node:assert/strict';
import {freshBoard,placePlayer,teamCount,validateBoard,History} from '../public/modules/board-model.js';

test('libero replacement also works in a partial formation, in either direction and on either team',()=>{
 for(const team of ['blue','red']){
  const point={x:.5,y:team==='blue'?.7:.3};
  const original=placePlayer(freshBoard(),team+'-2',point);
  const replaced=placePlayer(original,team+'-6',point);
  assert.equal(replaced.positions[team+'-2'],null);
  assert.deepEqual(replaced.positions[team+'-6'],point);assert.equal(teamCount(replaced,team),1);
  const reverse=placePlayer(replaced,team+'-2',point);
  assert.deepEqual(reverse.positions,original.positions);
  const away=placePlayer(original,team+'-6',{x:.8,y:point.y});assert.equal(teamCount(away,team),2);
  const otherTeam=placePlayer(original,(team==='blue'?'red':'blue')+'-6',point);assert.equal(teamCount(otherTeam,team),1);
 }
});
test('invalid import containers and null strokes return clear validation errors',()=>{
 for(const positions of [[],42,'invalid',null])assert.throws(()=>validateBoard({...freshBoard(),positions}),/不是支援/);
 for(const mark of [null,[],12])assert.throws(()=>validateBoard({...freshBoard(),marks:[mark]}),/路徑格式/);
});
test('history retains forty steps and a new change after undo discards the redo branch',()=>{
 const history=new History();for(let i=0;i<50;i++)history.commit(placePlayer(history.present,'blue-0',{x:.2+i*.01,y:.7}));
 assert.equal(history.past.length,40);assert.equal(history.undo(),true);assert.equal(history.future.length,1);
 history.commit(placePlayer(history.present,'red-0',{x:.3,y:.3}));assert.equal(history.future.length,0);assert.equal(history.redo(),false);
});
