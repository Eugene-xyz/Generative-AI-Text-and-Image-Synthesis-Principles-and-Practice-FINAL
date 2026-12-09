import {PLAYERS, copy} from './board-model.js';

// Coordinates on the 400 × 760 board include its margins. The painted court is
// x=50..350, y=80..680, with the net at y=380; 300 SVG units = 9 metres.
export const TEAM_NAMES = {blue:'藍隊', red:'紅隊'};
export const MOMENTS = {unknown:'時點未指定', ready:'發球前準備', flight:'發球後、接球前'};
export const SERVE_ORIGINS = {unknown:'發球方向未指定', left:'對面、我方視角左側', middle:'對面、我方視角中間', right:'對面、我方視角右側'};
export const TARGETS = {unknown:'落點未指定', short:'短球', deep:'深球', seam:'接球者交界'};
export const DEFAULT_QUESTION = '請分析目前的接發配置、需要確認的分工，以及可以如何調整和練習。';

function point(value) {
  if(value === null) return null;
  if(!value || !Number.isFinite(value.x) || !Number.isFinite(value.y) || value.x<0 || value.x>1 || value.y<0 || value.y>1) throw Error('球員或排球座標無效，請重新擷取球場。');
  return {x:value.x, y:value.y};
}
export function captureBoard(board) {
  if(!board?.positions || typeof board.positions!=='object' || Array.isArray(board.positions)) throw Error('缺少球場資料。');
  if(Object.keys(board.positions).some(id=>!PLAYERS.some(p=>p.id===id))) throw Error('球場包含未知球員。');
  const positions=Object.fromEntries(PLAYERS.map(p=>[p.id,point(board.positions[p.id])]));
  for(const team of ['blue','red']) if(PLAYERS.filter(p=>p.team===team&&positions[p.id]).length>6) throw Error('每隊場上最多 6 人。');
  return {version:1, positions, ball:point(board.ball)};
}
export function cleanContext(value, board) {
  if(!value || !Object.hasOwn(TEAM_NAMES,value.team)) throw Error('請選擇接發隊伍。');
  if(!['full','partial'].includes(value.scope)) throw Error('請選擇完整站位或局部示範。');
  if(!Object.hasOwn(MOMENTS,value.moment) || !Object.hasOwn(SERVE_ORIGINS,value.serveOrigin) || !Object.hasOwn(TARGETS,value.target)) throw Error('接發情境格式不正確。');
  const own=PLAYERS.filter(p=>p.team===value.team&&board.positions[p.id]);
  if(!own.length) throw Error('請先放入至少一位接發隊伍的球員。');
  if(value.scope==='full'&&own.length!==6) throw Error('完整站位需要我方 6 人；也可以切換為「局部示範」。');
  if(!Array.isArray(value.receivers) || value.receivers.length>6 || new Set(value.receivers).size!==value.receivers.length || value.receivers.some(id=>!own.some(p=>p.id===id))) throw Error('接發人員必須是目前場上的我方球員。');
  if(typeof value.notes!=='string'||value.notes.length>800) throw Error('情境補充請控制在 800 字內。');
  return {team:value.team, scope:value.scope, moment:value.moment, serveOrigin:value.serveOrigin, target:value.target, receivers:[...value.receivers].sort(), notes:value.notes.trim()};
}
export function boardSignature(board) { return JSON.stringify(captureBoard(board)); }
export function contextSignature(context) { return JSON.stringify({...context,receivers:[...context.receivers].sort(),notes:context.notes.trim()}); }
export function courtPoint(p, team) {
  if(!p) return null;
  const x=(team==='blue'?p.x*400-50:350-p.x*400)*.03;
  const depth=(team==='blue'?p.y*760-380:380-p.y*760)*.03;
  const inBounds=x>=0&&x<=9&&Math.abs(depth)<=9;
  const half=Math.abs(depth)<.001?'網線':depth>0?'我方半場':'對方半場';
  const horizontal=x<0?'左側界外':x>9?'右側界外':x<3?'左側':x<6?'中間':'右側';
  return {xMetres:Math.round(x*100)/100, depthMetres:Math.round(depth*100)/100, inBounds, half, horizontal, area:inBounds?half+'・'+horizontal+(Math.abs(depth)<=3?'・近網區':'・離網超過 3 公尺'):'球場界外・'+half+'方向'};
}
export function snapshotFacts(board, context) {
  return {
    phase:'serve-receive', ownTeam:TEAM_NAMES[context.team], scope:context.scope==='full'?'完整六人站位':'局部示範；未擺出的球員未知，不能當作漏位',
    moment:MOMENTS[context.moment], serveOrigin:SERVE_ORIGINS[context.serveOrigin], expectedTarget:TARGETS[context.target], notes:context.notes,
    coordinates:'以我方面向球網為準：x 從我方左邊線 0 到右邊線 9 公尺；depth 從球網 0 向我方底線為正 9、向對方底線為負 9。數值是圖示中心的示意座標，不是腳的位置；近網或遠網不代表輪轉前後排身分。',
    players:PLAYERS.filter(p=>board.positions[p.id]).map(p=>({id:p.id,label:p.label,role:p.role,team:TEAM_NAMES[p.team],isOwn:p.team===context.team,receiveAssigned:context.receivers.length?(context.receivers.includes(p.id)?'使用者指定接發':'未列入指定接發者'):'接發分工未知',...courtPoint(board.positions[p.id],context.team)})),
    ball:board.ball?{...courtPoint(board.ball,context.team),meaning:'僅知道平面位置；高度、速度、飛行方向與發球者未知'}:null,
    limitations:['沒有輪轉身分、腳的位置、觸球時刻與動作資訊，不能判定站位或其他犯規。','畫筆、箭頭和防守範圍範例未送入分析，也沒有收到截圖或影片。','未擺出的對手與未指定的分工一律未知，不推定發球者、攔網安排或球路。']
  };
}
export function snapshotWarnings(board, context) {
  const warnings=[];
  const misplaced=PLAYERS.filter(p=>p.team===context.team&&board.positions[p.id]).filter(p=>{const q=courtPoint(board.positions[p.id],context.team);return !q.inBounds||q.half!=='我方半場';});
  if(misplaced.length) warnings.push(misplaced.map(p=>p.label).join('、')+' 的圖示中心不在我方半場內；請確認是否為刻意安排。這不是犯規判定。');
  if(!context.receivers.length) warnings.push('尚未指定接發人員，AI 會先確認分工，不會自行假定由 L 或 OH 接球。');
  if(context.scope==='partial') warnings.push('局部示範只討論已放置的人員；未擺出的隊友不會被當作防守漏洞。');
  return warnings;
}
export function cleanAnalysisInput(body) {
  if(!body || typeof body.snapshotId!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(body.snapshotId)) throw Error('分析快照識別無效，請重新擷取。');
  const board=captureBoard(body.board),context=cleanContext(body.context,board);
  if(typeof body.message!=='string'||!body.message.trim()||body.message.length>1500) throw Error('問題需為 1～1500 字。');
  const history=body.history??[];
  if(!Array.isArray(history)||history.length>6||history.length%2) throw Error('分析對話紀錄不完整，請重新分析。');
  let total=0;
  const clean=history.map((m,i)=>{
    if(!m||m.role!==(i%2?'assistant':'user')||typeof m.text!=='string'||!m.text.trim()||m.text.length>5000) throw Error('分析對話紀錄格式不正確。');
    total+=m.text.length;return {role:m.role,text:m.text};
  });
  if(total>12000) throw Error('分析對話過長，請重新分析。');
  return {snapshotId:body.snapshotId,board,context,message:body.message.trim(),history:clean};
}
export const ANALYSIS_SCHEMA={type:'object',properties:{summary:{type:'string'},observations:{type:'array',items:{type:'string'},minItems:1,maxItems:4},questions:{type:'array',items:{type:'string'},maxItems:2},suggestions:{type:'array',items:{type:'string'},minItems:1,maxItems:3}},required:['summary','observations','questions','suggestions']};
export function cleanAnalysisResult(result) {
  const text=(s,max)=>{if(typeof s!=='string'||!s.trim()||s.length>max)throw Error('分析回覆格式不完整。');return s.trim();};
  const list=(name,min,max)=>{
    if(!Array.isArray(result?.[name])||result[name].length<min||result[name].length>max) throw Error('分析回覆格式不完整。');
    return result[name].map(s=>text(s,450));
  };
  return {summary:text(result?.summary,300),observations:list('observations',1,4),questions:list('questions',0,2),suggestions:list('suggestions',1,3)};
}
export function resultText(result) {
  return result.summary+'\n\n'+[['目前配置的觀察',result.observations],['需要確認的資訊',result.questions],['調整與練習建議',result.suggestions]].map(([name,items])=>name+'\n'+(items.length?items.map((s,i)=>(i+1)+'. '+s).join('\n'):'無其他追問；仍以已知情境為限。')).join('\n\n');
}
export function trimAnalysisHistory(history) {
  const next=copy(history);
  while(next.length>6||next.reduce((n,m)=>n+m.text.length,0)>12000)next.splice(0,2);
  return next;
}
