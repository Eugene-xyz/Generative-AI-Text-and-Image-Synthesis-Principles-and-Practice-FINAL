import {tacticScene} from './tactic-diagrams.js';

// These are deliberately slowed teaching timelines, not match timing measurements.
const clamp=(n,min=0,max=1)=>Math.min(max,Math.max(min,n));
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const smooth=t=>t*t*(3-2*t);
const motion=(runStart,takeoff,peak,land)=>({runStart,takeoff,peak,land});
export function alongRoute(points,fraction){
 const lengths=points.slice(1).map((p,i)=>Math.hypot(...p.map((v,j)=>v-points[i][j])));
 const total=lengths.reduce((a,b)=>a+b,0);
 if(!total)return [...points[0]];
 let remaining=clamp(fraction)*total;
 for(let i=0;i<lengths.length;i++){
  if(remaining<=lengths[i]||i===lengths.length-1)return lerp(points[i],points[i+1],lengths[i]?remaining/lengths[i]:0);
  remaining-=lengths[i];
 }
 return [...points.at(-1)];
}
export function makeTimeline(id){
 const scene=tacticScene(id),actual=scene.actors.find(a=>a.id===scene.actualId);
 const tracks={};let release=2.8,hit=3.35,takeoff=2.6,runStart=.3,flightEnd;
 if(['a','c'].includes(id)){hit=3.35;takeoff=2.55;}
 if(['b','d'].includes(id)){hit=3.5;takeoff=2.65;}
 if(['left','right'].includes(id)){hit=4.7;takeoff=3.95;runStart=1.25;}
 if(id==='shoot'||id==='sync'){hit=3.8;takeoff=3.05;runStart=.55;}
 if(id==='slide'){hit=3.9;takeoff=3.2;runStart=.2;}
 if(['back-a','pipe','back-d'].includes(id)){hit=4.4;takeoff=3.6;runStart=.85;}
 if(id==='bic'){hit=3.85;takeoff=3.05;runStart=.25;}
 if(id==='front-cross'){hit=4.45;takeoff=3.65;runStart=1.35;}
 if(id==='back-cross'){hit=4.45;takeoff=3.65;runStart=.85;}
 if(id==='delay'){hit=4.65;takeoff=3.85;runStart=1.15;}
 if(scene.attack){hit=2.9;release=hit;takeoff=2.1;runStart=.25;flightEnd=hit+(id==='tool'?1.4:id==='roll'?1.9:1.4);}
 if(id==='dump'){hit=2.2;release=hit;takeoff=1.6;flightEnd=3.6;}
 tracks[actual.id]=motion(runStart,takeoff,hit,hit+.8);
 if(!scene.attack)tracks.setter=motion(0,release-.45,release,release+.55);
 for(const a of scene.actors.filter(a=>a.decoy)){
  tracks[a.id]=a.role==='OP'?motion(.55,3.05,3.8,4.6):motion(.15,2.35,2.8,3.55);
 }
 flightEnd??=hit;
 const duration=Math.max(flightEnd,...Object.values(tracks).map(t=>t.land))+.65;
 const role=actual.role;
 const phases=[{at:0,index:0,text:scene.attack?(id==='dump'?'前排 S 準備第二次觸球':role+' 助跑準備進攻'):'攻擊手開始助跑；球將在 S 出手時出現'}];
 const firstDecoy=scene.actors.find(a=>a.decoy);
 if(firstDecoy)phases.push({at:tracks[firstDecoy.id].takeoff,index:0,text:firstDecoy.role+' 先起跳牽制；'+role+' 持續自己的助跑'});
 if(scene.attack){
  phases.push({at:takeoff,index:1,text:role+' 起跳，準備'+(id==='dump'?'直接處理第二球':'擊球')});
  phases.push({at:hit,index:2,text:id==='dump'?'S 直接把第二球送過網':id==='tip-attack'?'OH 指尖短觸，球開始越網':id==='roll'?'OH 用手掌與手腕輕打':role+' 擊球，準備碰觸外側攔網手'});
  if(scene.touch)phases.push({at:release+(flightEnd-release)*.25,index:2,text:'球碰觸 ×，接著折射到邊線外'});
  phases.push({at:flightEnd,index:2,text:scene.touch?'球在界外落地；打手出界示例完成':'球在對方場內落地；示例完成'});
 }else{
  phases.push({at:release,index:1,text:'S 出手，球舉向 '+role+'；'+(takeoff<release?role+' 已起跳':role+' 接續完成助跑')});
  phases.push({at:takeoff,index:1,text:id==='slide'?'MB 單腳起跳、抬膝，向右前方移動':scene.backrow?role+' 從三公尺線後起跳':id==='delay'?'OH 稍後起跳，與 MB 的先跳形成時間差':role+' 完成助跑並起跳'});
  phases.push({at:hit,index:2,text:role+' 在球路終點擊球；後續扣球方向省略'});
  phases.push({at:tracks[actual.id].land,index:2,text:role+' 落地，隊友接續保護；配合完成'});
 }
 phases.sort((a,b)=>a.at-b.at);
 return {scene,tracks,duration,release,hit,flightEnd,phases};
}
function actorAt(actor,track,time){
 const route=actor.route||[actor.at,actor.at],start=route[0];
 let at=[...start],jump=0,state='ready',stride=0;
 if(time>=track.runStart&&time<track.takeoff){
  const p=clamp((time-track.runStart)/(track.takeoff-track.runStart));
  // A gentle acceleration lets the approach remain continuous through each route point.
  at=alongRoute(route,p*p*.35+p*.65);state=actor.route?'run':'set-ready';stride=Math.sin(p*Math.PI*10);
 }else if(time>=track.takeoff&&time<track.land){
  const rising=time<=track.peak;
  const progress=clamp(rising?(time-track.takeoff)/(track.peak-track.takeoff):(time-track.peak)/(track.land-track.peak));
  jump=actor.jump*(rising?Math.sin(progress*Math.PI/2):Math.cos(progress*Math.PI/2));
  const foot=actor.takeoff||actor.at;
  const land=actor.at.map((v,i)=>v+(v-foot[i])*.35);
  at=rising?lerp(foot,actor.at,smooth(progress)):lerp(actor.at,land,progress);
  state=rising?'rising':'falling';
 }else if(time>=track.land){
  const foot=actor.takeoff||actor.at;
  at=actor.at.map((v,i)=>v+(v-foot[i])*.35);state='landed';
 }
 return {...actor,at,jump:Math.max(0,jump),motion:state,stride};
}
function flightAt(scene,progress){
 const t=clamp(progress);
 if(scene.touch)return t<=.25?lerp(scene.start,scene.touch,t/.25):lerp(scene.touch,scene.end,(t-.25)/.75);
 return scene.start.map((v,i)=>v+(scene.end[i]-v)*t+(i===2?4*scene.lift*t*(1-t):0));
}
export function sampleTimeline(timeline,time){
 const {scene,tracks,duration,release,hit,flightEnd,phases}=timeline;
 const t=clamp(Number.isFinite(time)?time:0,0,duration),progress=clamp((t-release)/(flightEnd-release));
 const actors=scene.actors.map(a=>actorAt(a,tracks[a.id],t));
 const trace=[];
 if(t>=release){
  const fractions=Array.from({length:41},(_,i)=>i/40).filter(p=>p<progress);
  if(scene.touch&&progress>.25)fractions.push(.25);
  fractions.push(progress);
  for(const p of [...new Set(fractions)].sort((a,b)=>a-b))trace.push(flightAt(scene,p));
 }
 const phase=phases.findLast(p=>p.at<=t)||phases[0];
 return {time:t,duration,actors,trace,phase,progress,
  ball:flightAt(scene,progress),ballVisible:t>=release&&(scene.attack||t<=hit+.15),
  contactVisible:scene.attack?t>=release:t>=hit,
  complete:t>=duration};
}
