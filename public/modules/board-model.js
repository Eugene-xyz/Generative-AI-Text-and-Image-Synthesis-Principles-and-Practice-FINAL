export const ROLES=['S','OH','MB','OP','OH','MB','L'];
export const PLAYERS=['blue','red'].flatMap(team=>ROLES.map((role,i)=>({id:team+'-'+i,team,role,label:(team==='blue'?'藍隊':'紅隊')+' '+role+(role==='OH'||role==='MB'?' '+(i<3?'1':'2'):''),libero:role==='L'})));
export const COLORS=['#008e95','#2675df','#f48a3b','#cf4c64'];
// Same identifier as the roster and the frozen AI snapshot, without the team prefix.
export const shortName=p=>p.label.split(' ').slice(1).join('');
export const clamp=(n,a=0.035,b=.965)=>Math.min(b,Math.max(a,n));
export const freshBoard=()=>({version:1,positions:Object.fromEntries(PLAYERS.map(p=>[p.id,null])),ball:null,marks:[]});
export const copy=x=>structuredClone(x);
export function teamCount(state,team){return PLAYERS.filter(p=>p.team===team&&state.positions[p.id]).length;}
export function placePlayer(state,id,point){
 const p=PLAYERS.find(p=>p.id===id); if(!p)throw Error('找不到球員。');
 const next=copy(state);
 if(point===null){next.positions[id]=null;return next;}
 const pos={x:clamp(point.x),y:clamp(point.y)};
 if(!next.positions[id]){
  const target=PLAYERS.find(q=>q.id!==id&&q.team===p.team&&next.positions[q.id]&&(p.libero||q.libero)&&Math.hypot((next.positions[q.id].x-pos.x)*400,(next.positions[q.id].y-pos.y)*760)<35);
  if(target)next.positions[target.id]=null;
  else if(teamCount(next,p.team)>=6)throw Error('每隊場上最多 6 人。先移回一位球員，或將 L 拖到要替換的同隊球員上。');
 }
 next.positions[id]=pos;return next;
}
const slots=[{x:.75,y:.84},{x:.75,y:.565},{x:.5,y:.565},{x:.25,y:.565},{x:.25,y:.84},{x:.5,y:.84}];
export const teamSlots=team=>slots.map(p=>team==='blue'?p:{x:1-p.x,y:1-p.y});
export function setFormation(state,team){
 const next=copy(state),points=teamSlots(team);
 PLAYERS.filter(p=>p.team===team).forEach((p,i)=>next.positions[p.id]=i===6?null:{...points[i]});
 return next;
}
export function rotateTeam(state,team){
 const members=PLAYERS.filter(p=>p.team===team&&state.positions[p.id]);
 if(members.length!==6)throw Error('輪轉練習需要該隊先放滿 6 人。');
 const targets=teamSlots(team);let best=[],score=Infinity;
 function match(i,used,order,cost){
  if(cost>=score)return;
  if(i===6){score=cost;best=order.slice();return;}
  targets.forEach((p,j)=>{if(!used.has(j)){used.add(j);order.push(j);const q=state.positions[members[i].id];match(i+1,used,order,cost+(p.x-q.x)**2+(p.y-q.y)**2);order.pop();used.delete(j);}});
 }
 match(0,new Set(),[],0);
 const next=copy(state);members.forEach((p,i)=>next.positions[p.id]={...targets[(best[i]+5)%6]});return next;
}
export function validateBoard(input){
 if(!input||input.version!==1||!input.positions||typeof input.positions!=='object'||Array.isArray(input.positions)||!Array.isArray(input.marks))throw Error('不是支援的 VolleyBoard 戰術檔。');
 const clean=freshBoard();
 const point=(p,min=.035,max=.965)=>{if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<0||p.x>1||p.y<0||p.y>1)throw Error('座標格式不正確。');return{x:clamp(p.x,min,max),y:clamp(p.y,min,max)};};
 PLAYERS.forEach(p=>{if(input.positions[p.id]!=null)clean.positions[p.id]=point(input.positions[p.id]);});
 if(teamCount(clean,'blue')>6||teamCount(clean,'red')>6)throw Error('戰術檔每隊不能超過 6 人。');
 if(input.ball!=null)clean.ball=point(input.ball);
 if(input.marks.length>200)throw Error('路徑數量過多。');
 clean.marks=input.marks.map((m,i)=>{
  if(!m||typeof m!=='object'||Array.isArray(m)||!['pen','arrow'].includes(m.kind)||!COLORS.includes(m.color)||![2,4,7].includes(m.width)||!Array.isArray(m.points)||m.points.length<2||m.points.length>1500)throw Error('路徑格式不正確。');
  return{id:'import-'+i,kind:m.kind,color:m.color,width:m.width,points:m.points.map(p=>point(p,0,1))};
 });return clean;
}
export class History {
 constructor(value=freshBoard()){this.present=copy(value);this.past=[];this.future=[];}
 commit(value){if(JSON.stringify(value)===JSON.stringify(this.present))return false;this.past.push(copy(this.present));if(this.past.length>40)this.past.shift();this.present=copy(value);this.future=[];return true;}
 undo(){if(!this.past.length)return false;this.future.push(this.present);this.present=this.past.pop();return true;}
 redo(){if(!this.future.length)return false;this.past.push(this.present);this.present=this.future.pop();return true;}
}
export function distanceToStroke(point,mark){
 const p={x:point.x*400,y:point.y*760};let best=Infinity;
 for(let i=1;i<mark.points.length;i++){
  const a={x:mark.points[i-1].x*400,y:mark.points[i-1].y*760},b={x:mark.points[i].x*400,y:mark.points[i].y*760};
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
  best=Math.min(best,Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy));
 }return best;
}

