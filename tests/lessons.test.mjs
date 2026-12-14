import test from 'node:test';
import assert from 'node:assert/strict';
import {LESSONS,lessonBoard,lessonDraft,servePath} from '../public/data/serve-lessons.js';
import {PLAYERS,setFormation,freshBoard,validateBoard,teamCount} from '../public/modules/board-model.js';
import {cleanAnalysisInput,courtPoint,captureBoard,boardSignature} from '../public/modules/analysis-model.js';
import {playerMentions} from '../public/modules/player-markers.js';
import {SOURCES} from '../public/data/content.js';

test('six authored exercises and both sample solutions are playable through the existing API on either side',()=>{
  assert.equal(LESSONS.length,6);
  assert.equal(new Set(LESSONS.map(l=>l.id)).size,6);
  for(const lesson of LESSONS){
    assert.ok(lesson.sources.length>=2&&lesson.sources.every(s=>SOURCES[s].url.startsWith('https://')));
    assert.ok(lesson.tasks.length>=2&&lesson.hint&&lesson.answer.length>=2);
    for(const team of ['blue','red']){
      const {question,context}=lessonDraft(lesson,team);
      assert.equal(context.moment,'flight');
      assert.equal(context.receivers.length,3);
      assert.notEqual(boardSignature(lessonBoard(lesson,team)),boardSignature(lessonBoard(lesson,team,true)));
      for(const ref of [false,true]){
        const board=lessonBoard(lesson,team,ref);
        assert.deepEqual(validateBoard(board),board);
        assert.equal(teamCount(board,team),6);
        assert.equal(teamCount(board,team==='blue'?'red':'blue'),1);
        const input=cleanAnalysisInput({snapshotId:'exercise',board:captureBoard(board),context,message:question});
        assert.equal(input.context.team,team);
        const points=[];
        for(const p of PLAYERS.filter(p=>p.team===team&&board.positions[p.id])){
          const pos=board.positions[p.id],pt=courtPoint(pos,team);
          assert.ok(pt.inBounds&&pt.half==='我方半場');
          for(const q of points)assert.ok(Math.hypot((pos.x-q.x)*400,(pos.y-q.y)*760)>36,lesson.id+' has overlapping players');
          points.push(pos);
        }
      }
    }
  }
});

test('server is behind opposite end line, ball is on serve route, red and blue read the same landing and depth',()=>{
  for(const lesson of LESSONS){
    const blue=servePath(lesson,'blue'),red=servePath(lesson,'red');
    for(const key of ['from','ball','to'])assert.deepEqual(courtPoint(red[key],'red'),courtPoint(blue[key],'blue'));
    const {from,ball,to}=blue;
    assert.ok(courtPoint(from,'blue').depthMetres< -9);
    assert.equal(courtPoint(ball,'blue').half,'對方半場');
    assert.ok(Math.abs((ball.x-from.x)*(to.y-from.y)-(ball.y-from.y)*(to.x-from.x))<1e-8);
    const landing=courtPoint(to,'blue');assert.ok(landing.inBounds&&landing.half==='我方半場');
    if(lesson.target==='short')assert.ok(landing.depthMetres<3);
    if(lesson.target==='deep')assert.ok(landing.depthMetres>6);
    if(lesson.target==='seam'){
      const xs=lessonDraft(lesson,'blue').context.receivers.map(id=>courtPoint(lessonBoard(lesson,'blue').positions[id],'blue').xMetres);
      assert.ok(xs.some(x=>x<landing.xMetres)&&xs.some(x=>x>landing.xMetres));
    }
  }
});

const both=setFormation(setFormation(freshBoard(),'blue'),'red');
const parse=(text,team='blue',board=both)=>playerMentions(text,{board,context:{team}}).map(m=>[text.slice(m.start,m.end),...m.ids]);
test('names respect explicit teams, the receiving side, aliases and identical roles',()=>{
  assert.deepEqual(parse('OH 1、OH2，與 MB１ 和 MB-2。S、OP。','red'),
    [['OH 1','red-1'],['OH2','red-4'],['MB１','red-2'],['MB-2','red-5'],['S','red-0'],['OP','red-3']]);
  assert.deepEqual(parse('紅隊 OH1、OH2 和藍隊 OH1。對方 S 接手，我方 OP 補位。'),
    [['OH1','red-1'],['OH2','red-4'],['OH1','blue-1'],['S','red-0'],['OP','blue-3']]);
  assert.deepEqual(parse('藍隊發球員（OP）發球，我方 OP 準備接應。','red'),[['OP','blue-3'],['OP','red-3']]);
  assert.deepEqual(parse('兩位主攻先約定。舉球員到位，OH1／2 各自喊聲。'),
    [['主攻','blue-1','blue-4'],['舉球員','blue-0'],['OH1','blue-1'],['2','blue-4']]);
  const board=lessonBoard(LESSONS[0],'red');
  assert.deepEqual(parse('L 與自由球員，MB 和對方 OP。','red',board),[['L','red-6'],['自由球員','red-6'],['MB','red-2'],['OP','blue-3']]);
});
test('no invented tokens for absent players, ambiguous roles, unknown numbers or ordinary English',()=>{
  assert.deepEqual(parse('OH、MB、L、OH3、MB 9、S1、USA、STOP、SLOT、OH12、XOH2、OH1X。'),[]);
  assert.deepEqual(parse('對方 OH1 和 OH2。藍隊 MB2，兩位攔中。','blue',lessonBoard(LESSONS[1],'blue')),[]);
  assert.deepEqual(parse('OH1、OH2', 'red',freshBoard()),[]);
});
