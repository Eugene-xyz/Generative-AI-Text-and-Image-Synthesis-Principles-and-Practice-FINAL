// Court coordinates: x across the net, depth toward our back row, z above the floor.
// Positions are illustrative. Names and timing conventions are documented in content.js.
const INK='#1d282e',GRAY='#8b959b';
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const round=n=>Math.round(n*100)/100;
export const GEOMETRY={netHeight:2.43,personHeight:1.75,attackLine:3};
export function project([x,depth,z=0]){
 const scale=1+depth*.028;
 return [round(480+x*84*scale),round(470+depth*26-z*94*scale)];
}
const point=p=>project(p).join(' ');
const line=pts=>'M '+pts.map(point).join(' L ');
const setter=()=>({id:'setter',role:'S',at:[1,.65],jump:.22,pose:'set',label:'S 舉球員'});
function hitter(role,x,depth=1,options={}){
 return {id:'attacker',role,at:[x,depth],jump:.75,pose:'hit',takeoff:[x,depth],route:[[x,4],[x,depth]],label:role+' 實攻',...options};
}
const decoy=(role,x,depth,options={})=>hitter(role,x,depth,{id:'decoy-'+role.toLowerCase(),decoy:true,label:role+' 牽制',...options});
export function handPoint(actor){
 return [actor.at[0]+(actor.pose==='set'?-.15:.22),actor.at[1],2.28+actor.jump];
}
export function arcPoints(start,end,lift=.25,steps=40){
 return Array.from({length:steps+1},(_,i)=>{
  const t=i/steps;
  return start.map((v,j)=>v+(end[j]-v)*t+(j===2?4*lift*t*(1-t):0));
 });
}
export function tacticScene(id){
 const s=setter();let actual,others=[],lift=.25,focus='',callout='',attack=false,landing=null,touch=null;
 switch(id){
  case 'a': actual=hitter('MB',-.35,.9,{route:[[-1.7,3.8],[-.8,2],[-.35,.9]]});focus='身前近點';callout='短傳至 MB 的擊球手';lift=.16;break;
  case 'b': actual=hitter('MB',-2.3,.9,{route:[[-.6,3.8],[-1.7,2],[-2.3,.9]]});focus='身前拉開';callout='攻擊點比 A 快更遠';lift=.22;break;
  case 'c': actual=hitter('MB',2.05,.9,{route:[[-.4,4],[1.4,2.1],[2.05,.9]]});focus='身後近點';callout='背舉至近點，雙腳起跳';lift=.16;break;
  case 'd': actual=hitter('MB',3.25,.9,{route:[[.1,4],[2.35,2.2],[3.25,.9]]});focus='身後拉開';callout='較遠背快，雙腳起跳';lift=.25;break;
  case 'left': actual=hitter('OH',-3.65,1.1,{route:[[-4.65,4.8],[-4.25,2.5],[-3.65,1.1]]});focus='左側高球';callout='較高弧度，留出調整時間';lift=1.3;break;
  case 'right': actual=hitter('OP',3.65,1.1,{route:[[4.65,4.8],[4.25,2.5],[3.65,1.1]]});focus='右側高球';callout='右側拉開，保持離網空間';lift=1.3;break;
  case 'shoot': actual=hitter('OH',-3.65,1.1,{route:[[-4.65,4.8],[-4.25,2.5],[-3.65,1.1]]});focus='左側平拉開';callout='與左側高球同攻擊區，節奏更快';lift=.39;break;
  case 'slide': actual=hitter('MB',3.5,1.1,{pose:'slide',takeoff:[3.05,1.2],route:[[-1.6,3.9],[.2,2.5],[1.8,1.6],[3.05,1.2]],label:'MB 單腳背飛'});focus='橫向跑動＋單腳起跳';callout='從 S 後方跑向右側，抬膝起跳';lift=.42;break;
  case 'back-a': actual=hitter('OH',-3.1,2.5,{takeoff:[-3.25,3.4],route:[[-3.7,5.3],[-3.4,4.1],[-3.25,3.4]],label:'OH 左後排'});focus='左後排攻擊';callout='腳在線後起跳，空中可前移';lift=1;break;
  case 'pipe': case 'bic':
   actual=hitter('OH',-.9,2.5,{takeoff:[-1,3.4],route:[[-1.3,5.3],[-1.1,4.2],[-1,3.4]],label:'OH 中路後排'});
   others=[decoy('MB',.05,.85,{route:[[-.1,3.5],[.05,.85]]})];
   focus=id==='pipe'?'中路後排｜較慢節奏示例':'中路後排｜較快節奏示例';
   callout='同一條後排跑道；差別在配合節奏';lift=id==='pipe'?1:.35;break;
  case 'back-d': actual=hitter('OP',3.05,2.5,{takeoff:[3.2,3.4],route:[[3.65,5.3],[3.4,4.2],[3.2,3.4]],label:'OP 右後排'});focus='右後排攻擊';callout='與前排 D 快的起跳區不同';lift=.85;break;
  case 'front-cross':
   actual=hitter('MB',-2.6,1.1,{route:[[-.5,4],[-1.5,2.5],[-2.6,1.1]],label:'② MB 外拉實攻'});
   others=[decoy('OH',-.4,.85,{route:[[-3.8,4],[-2.1,2.6],[-.4,.85]],label:'① OH 內切牽制'})];
   focus='左側交叉｜OH 內切、MB 外拉';callout='跑線交錯，球給外拉的 MB';lift=.78;break;
  case 'back-cross':
   actual=hitter('OP',-1.9,1.25,{route:[[3.7,4],[1.3,3],[-.8,2.1],[-1.9,1.25]],label:'② OP 繞後實攻'});
   others=[decoy('MB',-.35,.85,{route:[[-1.9,4],[-1.15,2.3],[-.35,.85]],label:'① MB 近快牽制'})];
   focus='右側交叉｜OP 繞過 MB 的後方';callout='本例最後在 S 身前擊球，並非背舉';lift=.75;break;
  case 'delay':
   actual=hitter('OH',-1.45,1.7,{route:[[-1.7,5.1],[-1.5,3.5],[-1.45,1.7]],label:'② OH 稍後實攻'});
   others=[decoy('MB',-.65,.85,{route:[[-.9,3.8],[-.65,.85]],label:'① MB 先跳牽制'})];
   focus='雙人時間差｜先快攻牽制、後實攻';callout='先後時間不同；路線不必交叉';lift=.9;break;
  case 'sync':
   actual=hitter('OH',-3.65,1.1,{route:[[-4.65,4.7],[-4.1,2.4],[-3.65,1.1]],label:'OH 本球實攻'});
   others=[decoy('MB',-.35,.85,{route:[[-1.4,3.9],[-.35,.85]]}),decoy('OP',3.5,1.1,{route:[[4.5,4.7],[3.5,1.1]]})];
   focus='多點進攻威脅｜此球選左側';callout='各自配合傳球時機，並非同時起跳';lift=.39;break;
  case 'dump':
   actual={...s,pose:'dump',label:'前排 S 二次攻擊',jump:.5};attack=true;landing=[-.6,-2.8,0];focus='前排舉球員直接打第二球';callout='單手將球送過網，沒有第三下扣球';lift=.45;break;
  case 'tip-attack':
   actual=hitter('OH',-3.3,.85,{pose:'tip',route:[[-4.5,4.4],[-3.3,.85]],label:'OH 指尖吊球'});attack=true;landing=[-2.2,-1.8,0];focus='指尖短觸｜網後短球';callout='落在對方短區，不能持球或拋球';lift=.75;break;
  case 'roll':
   actual=hitter('OH',-3.3,.85,{pose:'roll',route:[[-4.5,4.4],[-3.3,.85]],label:'OH 手掌輕打'});attack=true;landing=[.7,-5,0];focus='手掌與手腕帶旋轉｜深區範例';callout='完整助跑；用手掌與手腕控制速度';lift=1.7;break;
  case 'tool':
   actual=hitter('OP',2.75,.85,{route:[[4.55,4.4],[2.75,.85]],label:'OP 打手出界'});attack=true;touch=[3.95,0,2.85];landing=[5.4,-1.8,0];focus='先觸手，再折向邊線外';callout='× 只標接觸點；省略對方攔網手';lift=0;break;
  default: throw new Error('Unknown tactic: '+id);
 }
 const actors=attack?[actual]:[s,...others,actual];
 const start=handPoint(attack?actual:s),end=attack?landing:handPoint(actual);
 const flight=touch?[start,touch,landing]:arcPoints(start,end,lift);
 return {id,actors,actualId:actual.id,attack,start,end,flight,touch,focus,callout,
  backrow:['back-a','pipe','bic','back-d'].includes(id),lift};
}
function svgText(x,y,text,attrs=''){
 return '<text x="'+x+'" y="'+y+'" '+attrs+'>'+safe(text)+'</text>';
}
export function actorSvg(a){
 const [cx,cy]=project([...a.at,a.jump]),scale=94*(1+a.at[1]*.028),color=a.decoy?GRAY:INK;
 const local=(x,z)=>(round(cx+x*scale))+' '+round(cy-z*scale);
 const path=pts=>'M '+pts.map(([x,z])=>local(x,z)).join(' L ');
 const running=a.motion==='run',resting=['ready','landed'].includes(a.motion),stride=a.stride||0;
 const legs=running?
  [[[-.07,.85],[-.12+stride*.12,.48],[-.1+stride*.25,.05+Math.max(0,-stride)*.14]],[[.07,.85],[.13-stride*.12,.46],[.1-stride*.25,.05+Math.max(0,stride)*.14]]]:a.pose==='slide'&&!resting?
  [[[-.07,.85],[-.14,.45],[-.28,.06]],[[.07,.85],[.35,1.08],[.47,.75]]]:
  [[[-.07,.85],[-.17,.43],[-.13,.04]],[[.07,.85],[.2,.43],[.18,.04]]];
 const arms=running?
  [[[-.1,1.34],[-.24,1.08],[-.2+stride*.17,1.35]],[[.1,1.34],[.24,1.08],[.2-stride*.17,1.35]]]:resting?
  [[[-.1,1.34],[-.23,1.05],[-.27,.85]],[[.1,1.34],[.23,1.05],[.27,.85]]]:a.pose==='set'?
  [[[-.07,1.34],[-.36,1.68],[-.2,2.2]],[[.07,1.34],[-.16,1.72],[-.08,2.2]]]:
  [[[-.1,1.34],[-.35,1.65],[-.12,1.84]],[[.1,1.34],[.35,1.88],[.22,2.28]]];
 const head=project([a.at[0],a.at[1],a.jump+1.62]);
 let out='<g class="tactic-actor" data-role="'+a.role+'" data-actor="'+a.id+'" data-decoy="'+!!a.decoy+'" data-team="ours" data-motion="'+(a.motion||'overview')+'" data-x="'+round(a.at[0])+'" data-depth="'+round(a.at[1])+'" data-jump="'+round(a.jump)+'" fill="'+color+'" stroke="'+color+'">';
 out+='<circle cx="'+head[0]+'" cy="'+head[1]+'" r="'+round(scale*.13)+'" stroke="none"/>';
 if(a.pose==='set'||a.pose==='dump')out+='<path d="M '+local(-.09,1.65)+' L '+local(-.23,1.58)+' L '+local(-.09,1.55)+'Z" stroke="none"/>';
 const limbs=[[[0,1.46],[0,.85]],...legs,...arms];
 out+=limbs.map(pts=>'<path d="'+path(pts)+'" fill="none" stroke-width="'+round(scale*.085)+'" stroke-linecap="round" stroke-linejoin="round"/>').join('');
 const badge=project([a.at[0],a.at[1],a.jump+1.15]);
 out+='<rect x="'+round(badge[0]-20)+'" y="'+round(badge[1]-13)+'" width="40" height="26" rx="6" stroke="white" stroke-width="2"/>';
 out+=svgText(badge[0],badge[1]+6,a.role,'fill="white" stroke="none" text-anchor="middle" font-size="18" font-weight="700"');
 if(['tip','dump'].includes(a.pose)&&!resting&&!running){
  const [hx,hy]=project(handPoint(a));
  out+='<path d="M'+(hx-5)+' '+(hy+2)+'l-1-10m4 10 1-13m2 14 5-11" fill="none" stroke-width="2.5" stroke-linecap="round"/>';
 }
 if(a.pose==='roll'&&!resting&&!running){
  const [hx,hy]=project(handPoint(a));
  out+='<path d="M'+(hx-8)+' '+(hy+10)+'q-5-10 0-16q9-3 17 4" fill="none" stroke-width="5" stroke-linecap="round"/>';
 }
 return out+'</g>';
}
function approachSvg(a,marker){
 if(!a.route)return '';
 const color=a.decoy?GRAY:'#65747c',p=project([...a.takeoff,0]),pose=a.pose==='slide';
 const first=project([...a.route[0],0]);
 let out='<g class="tactic-approach" data-actor="'+a.id+'" fill="none" stroke="'+color+'">';
 out+='<path d="'+line(a.route.map(p=>[...p,0]))+'" stroke-width="3" stroke-dasharray="8 7" marker-end="url(#'+marker+')"/>';
 out+='<circle cx="'+first[0]+'" cy="'+first[1]+'" r="5" fill="white" stroke-width="2"/>';
 out+='<ellipse class="takeoff-mark" cx="'+p[0]+'" cy="'+p[1]+'" rx="'+(pose?8:15)+'" ry="6" stroke-width="2"/>';
 if(a.takeoff[1]>=3){
  const air=project([...a.at,a.jump]);
  out+='<path class="air-movement" d="M'+p.join(' ')+' L'+air.join(' ')+'" stroke-width="1.5" stroke-dasharray="3 5"/>';
 }
 out+='</g>';
 out+=svgText(Math.max(95,Math.min(865,first[0])),first[1]+28,a.label,'fill="'+color+'" text-anchor="middle" font-size="22" font-weight="650"');
 return out;
}
function ballSvg(p){
 const [x,y]=project(p);
 return '<g class="tactic-ball" transform="translate('+x+' '+y+')" fill="white" stroke="'+INK+'" stroke-width="2"><circle r="10"/><path d="M-8-5Q4-7 7 7M0-10Q-5 4 8 5M-10 2Q0 8 6-8" fill="none"/></g>';
}
function courtSvg(scene){
 let svg='<path d="'+line([[-4.5,-6],[-4.5,6],[4.5,6],[4.5,-6],[-4.5,-6]])+'" fill="#fafbfb" stroke="#d7dfe2" stroke-width="2"/>';
 svg+='<path d="'+line([[-4.5,0],[4.5,0]])+'" stroke="#ccd6d9" stroke-width="2"/>';
 svg+='<path d="'+line([[-4.5,3],[4.5,3]])+'" stroke="#b7c3c8" stroke-width="2" stroke-dasharray="10 7"/>';
 svg+=svgText(48,540,'三公尺線','fill="#6b7d85" font-size="17"');
 const netTop=GEOMETRY.netHeight,netBottom=netTop-1;
 svg+='<g class="tactic-net" fill="none" stroke="#a5b1b6">';
 for(let x=-4.5;x<4.51;x+=.18)svg+='<path d="'+line([[x,0,netTop],[x,0,netBottom]])+'" stroke-width=".7"/>';
 for(let z=netBottom;z<netTop;z+=.125)svg+='<path d="'+line([[-4.5,0,z],[4.5,0,z]])+'" stroke-width=".7"/>';
 svg+='<path d="'+line([[-4.5,0,netTop],[4.5,0,netTop]])+'" stroke-width="5"/>';
 svg+='<path d="'+line([[-4.5,0,netBottom],[4.5,0,netBottom]])+'" stroke-width="2"/>';
 for(const x of [-4.65,4.65])svg+='<path d="'+line([[x,0,0],[x,0,2.58]])+'" stroke-width="7" stroke-linecap="round"/>';
 svg+='</g>';
 if(scene.backrow)svg+=svgText(870,572,'線後起跳','fill="#536970" font-size="18" text-anchor="end" font-weight="700"');
 if(scene.attack){
  const end=project(scene.end);
  svg+='<ellipse cx="'+end[0]+'" cy="'+end[1]+'" rx="16" ry="6" fill="#dae2e5" stroke="#a7b8bf"/>';
  svg+=svgText(end[0]+(scene.touch?-8:0),end[1]+28,scene.touch?'界外落點':'對方場內落點','fill="#536970" font-size="18" text-anchor="'+(scene.touch?'end':'middle')+'"');
 }
 return svg;
}
export function tacticSvg(t){
 const scene=tacticScene(t.id),prefix='vb-'+t.id,arrow=prefix+'-ball',run=prefix+'-run';
 const trajectory=line(scene.flight);
 let svg='<svg class="tactic-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 700" role="img" aria-label="'+safe(t.name+'：'+scene.focus)+'"><title>'+safe(t.name+'｜'+scene.focus)+'</title><desc>'+safe(t.visualFocus||scene.callout)+'。黑色實線是唯一球路，地面虛線是助跑，灰色人物是我方牽制者。人物與球路疊示不同時刻，請依教學順序閱讀。</desc>';
 svg+='<defs><marker id="'+arrow+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10Z" fill="'+INK+'"/></marker><marker id="'+run+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="3.5" markerHeight="3.5" orient="auto"><path d="M0 0L10 5L0 10" fill="none" stroke="#74828a" stroke-width="2"/></marker></defs>';
 svg+='<rect width="960" height="700" fill="white"/><g font-family="system-ui,sans-serif">';
 svg+=svgText(30,34,'我方後排視角','fill="#6c7c83" font-size="18"');
 svg+=svgText(930,34,scene.attack?'只畫攻擊球路':'S 面向左方｜左＝身前，右＝身後','fill="#6c7c83" text-anchor="end" font-size="18"');
 svg+=svgText(30,70,scene.callout,'fill="'+INK+'" font-size="21" font-weight="650"');
 svg+=courtSvg(scene);
 svg+=scene.actors.map(a=>approachSvg(a,run)).join('');
 svg+='<g class="tactic-actors">'+scene.actors.toSorted((a,b)=>a.at[1]-b.at[1]).map(actorSvg).join('')+'</g>';
 // A single marked path avoids implying that a setter can send two balls at once.
 svg+='<path class="tactic-trajectory" d="'+trajectory+'" fill="none" stroke="'+INK+'" stroke-width="3.7" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#'+arrow+')"/>';
 svg+=ballSvg(scene.start);
 svg+='<g class="tactic-contact-note">';
 if(['tip-attack','roll'].includes(t.id)){
  const [hx,hy]=project(scene.start);
  svg+='<path d="M'+(hx+12)+' '+(hy+12)+'l55 20h22" fill="none" stroke="#80939b" stroke-width="1.5"/>';
  svg+=svgText(hx+95,hy+39,t.id==='roll'?'手掌＋手腕帶轉':'指尖短觸','fill="#526a74" font-size="22"');
 }
 if(scene.touch){
  const [tx,ty]=project(scene.touch);
  svg+='<g class="block-contact" stroke="'+INK+'" stroke-width="2.5"><path d="M'+(tx-7)+' '+(ty-7)+'l14 14m-14 0 14-14"/></g>';
  svg+=svgText(tx-12,ty-19,'觸手折射點','fill="'+INK+'" text-anchor="end" font-size="18"');
 }
 svg+='</g>';
 svg+='<path d="M30 654H930" stroke="#e0e6e8"/>';
 svg+='<path d="M35 677H85" stroke="'+INK+'" stroke-width="3.5"/>'+svgText(99,683,'球路','fill="#546970" font-size="18"');
 svg+='<path d="M235 677H285" stroke="#65747c" stroke-dasharray="8 6" stroke-width="3"/>'+svgText(298,683,'助跑路線','fill="#546970" font-size="18"');
 svg+='<circle cx="494" cy="677" r="7" fill="'+GRAY+'"/>'+svgText(514,683,'我方牽制者','fill="#546970" font-size="18"');
 svg+='<ellipse cx="753" cy="677" rx="12" ry="5" fill="none" stroke="#65747c" stroke-width="2"/>'+svgText(777,683,'起跳位置','fill="#546970" font-size="18"');
 return (svg+'</g></svg>').replaceAll('font-size="18"','font-size="22"').replaceAll('font-size="17"','font-size="20"').replaceAll('font-size="21"','font-size="24"');
}
