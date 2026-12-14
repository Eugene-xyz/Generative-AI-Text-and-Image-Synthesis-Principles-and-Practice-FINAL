import {PLAYERS,shortName,COLORS,History,freshBoard,placePlayer,teamCount,setFormation,rotateTeam,validateBoard,distanceToStroke,copy,clamp} from './modules/board-model.js';
import {icon,esc,volleyball,courtBase,drawBoard,boardPng} from './modules/graphics.js';
import {TACTICS,CATEGORIES,ROLE_INFO,DEFENSE_TOPICS,SOURCES,NAMING_NOTE} from './data/content.js';
import {Coach} from './modules/coach.js';
import {TacticPlayer} from './modules/tactic-player.js';
import {CourtAnalysis} from './modules/court-analysis.js';
import {ServePractice} from './modules/serve-practice.js';
const $=id=>document.getElementById(id),storageKey='volleyboard.board.v1';
const tacticPlayer=new TacticPlayer();
let initial=freshBoard();try{const saved=localStorage.getItem(storageKey);if(saved)initial=validateBoard(JSON.parse(saved));}catch{}
let history=new History(initial),practice=null;
let courtAnalysis=null;
let selected=null,pending=null,tool='move',color=COLORS[0],width=4,gesture=null,draft=null,ghost=null,defenseId='receive',tacticIndex=0,ignoreClickUntil=0;
const toolList=[['move','移動'],['pen','畫筆'],['arrow','箭頭'],['eraser','橡皮擦'],['undo','復原'],['trash','清除路徑']];
const svg=$('court');svg.innerHTML=courtBase();
let toastTimer;function toast(message){$('toast').textContent=message;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4200);}
function persist(){if(practice?.lesson){practice.persist();return;}try{localStorage.setItem(storageKey,JSON.stringify(history.present));$('save-status').textContent='已自動儲存在此瀏覽器';}catch{$('save-status').textContent='瀏覽器儲存不可用，請使用儲存戰術';}}
function repaint(){drawBoard(svg,history.present,selected,$('zone-toggle').checked?(DEFENSE_TOPICS.find(t=>t.id===defenseId)?.zones||[]):[],draft,ghost);courtAnalysis?.markers.paintCourt();}
function render(){
 $('team-trays').innerHTML=['blue','red'].map(team=>{
  const players=PLAYERS.filter(p=>p.team===team);
  const button=p=>'<button type="button" class="token'+(history.present.positions[p.id]?' on-court':'')+(selected===p.id?' selected':'')+'" data-tray="'+p.id+'" aria-label="選取'+esc(p.label)+'" aria-pressed="'+(selected===p.id)+'" title="'+esc(p.label)+(history.present.positions[p.id]?'（場上）':'')+'"><span class="token-name">'+shortName(p)+'</span></button>';
  return '<div class="team-card '+team+'" data-team-tray="'+team+'"><div class="team-header"><span class="team-name">'+(team==='blue'?'藍隊':'紅隊')+'</span><span class="team-count">場上 '+teamCount(history.present,team)+' / 6</span></div><div class="team-tokens">'+players.slice(0,6).map(button).join('')+'</div><div class="libero-row">'+button(players[6])+'<span>自由球員替換</span></div></div>';
 }).join('');
 $('ball-tray').classList.toggle('on-court',!!history.present.ball);$('ball-tray').classList.toggle('selected',selected==='ball');
 $('return-player').disabled=!selected;
 $('tool-undo').disabled=!history.past.length;$('redo').disabled=!history.future.length;
 $('board-badge').textContent=PLAYERS.some(p=>history.present.positions[p.id])||history.present.ball?'自由配置':'空白球場';
 $('zone-note').hidden=!$('zone-toggle').checked;
 repaint();courtAnalysis?.boardChanged();
}
function commit(next){history.commit(next);render();persist();}
function perform(action){try{commit(action(history.present));}catch(e){toast(e.message);repaint();}}
function setTool(id){tool=id;pending=null;$('active-tool-name').textContent=toolList.find(t=>t[0]===id)[1];$('court-wrap').dataset.tool=id;document.querySelectorAll('button[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===id));$('court-hint').textContent=id==='move'?'拖曳調整位置；選取球員後，也能使用方向鍵微調。':id==='eraser'?'點選或劃過線條，即可刪除整條路徑。':'在球場上按住拖曳，畫出'+(id==='pen'?'球路或防守範圍。':'移動方向。');}
$('tool-grid').innerHTML=toolList.map(([id,name])=>'<button id="tool-'+id+'" class="tool-btn'+(id==='move'?' active':'')+'" data-tool="'+id+'" aria-label="'+name+'" title="'+name+'">'+icon(id)+name+'</button>').join('');
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
$('ball-tray').querySelector('svg').innerHTML=volleyball(0,0,15);
$('color-options').innerHTML=COLORS.map((c,i)=>'<button class="swatch'+(!i?' active':'')+'" style="background:'+c+'" data-color="'+c+'" aria-label="'+['青綠色','藍色','橘色','玫瑰色'][i]+'畫筆" aria-pressed="'+(!i)+'"></button>').join('');
$('width-options').innerHTML=[2,4,7].map(w=>'<button class="width-btn'+(w===width?' active':'')+'" data-width="'+w+'" aria-label="'+({2:'細',4:'中',7:'粗'}[w])+'線" aria-pressed="'+(w===width)+'"><span style="height:'+w+'px"></span></button>').join('');
$('defense-menu').innerHTML=DEFENSE_TOPICS.map(t=>'<button class="lesson-button" data-defense="'+t.id+'">'+t.name+'</button>').join('');
$('tactics-menu').innerHTML=CATEGORIES.map(c=>'<div class="tactic-group"><h3>'+c+'</h3><div class="tactic-buttons">'+TACTICS.filter(t=>t.category===c).map(t=>'<button class="lesson-button" data-tactic="'+t.id+'">'+t.name+'</button>').join('')+'</div></div>').join('');
$('role-menu').innerHTML=ROLE_INFO.map(r=>'<button class="role-button" data-role="'+r.id+'"><strong>'+r.id+'</strong><span>'+({S:'舉球員',OH:'主攻手',OP:'接應',MB:'攔中',L:'自由球員'}[r.id])+'</span></button>').join('');
$('tactic-select').innerHTML=TACTICS.map(t=>'<option value="'+t.id+'">'+t.name+'</option>').join('');
const coach=new Coach({toast,onTopic:(kind,id)=>{if(kind==='defense'){defenseId=id;document.querySelectorAll('[data-defense]').forEach(b=>b.classList.toggle('selected',b.dataset.defense===id));repaint();}}});
courtAnalysis=new CourtAnalysis({getBoard:()=>history.present,toast});
practice=new ServePractice({
 analysis:courtAnalysis,toast,confirmAction,getHistory:()=>history,commit:next=>{selected=null;pending=null;setTool('move');commit(next);},
 swap:next=>{cancelGesture();history=next;selected=null;setTool('move');render();persist();}
});
$('close-chat').addEventListener('click',()=>{$('chat-panel').hidden=true;$('teaching-menu').hidden=false;});
$('open-general-chat').addEventListener('click',()=>coach.open('defense',defenseId));
$('zone-toggle').addEventListener('change',()=>render());
function selectToken(id){selected=id;pending=id;setTool('move');pending=id;render();$('court-hint').textContent='已選取 '+(id==='ball'?'排球':PLAYERS.find(p=>p.id===id).label)+'：點選球場放置，或直接拖曳。';}
function position(e){const r=svg.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
function inside(p){return p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;}
function setPosition(id,p){if(id==='ball'){const next=copy(history.present);next.ball=p?{x:clamp(p.x),y:clamp(p.y)}:null;commit(next);}else perform(s=>placePlayer(s,id,p));}
function eraseAt(p){const mark=[...history.present.marks].reverse().find(m=>distanceToStroke(p,m)<12+m.width);if(mark){const next=copy(history.present);next.marks=next.marks.filter(m=>m.id!==mark.id);history.present=next;repaint();}}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.target.closest('dialog'))return;
 const tray=e.target.closest('[data-tray]'),inCourt=svg.contains(e.target);
 if(tray||(inCourt&&tool==='move'&&e.target.closest('[data-player]'))){
  const id=tray?.dataset.tray||e.target.closest('[data-player]').dataset.player;
  selected=id;pending=null;gesture={kind:'drag',id,startX:e.clientX,startY:e.clientY,moved:false};
  e.target.setPointerCapture?.(e.pointerId);e.preventDefault();repaint();return;
 }
 if(!inCourt)return;
 const p=position(e);e.preventDefault();svg.setPointerCapture(e.pointerId);
 if(tool==='move'){if(pending){const id=pending;setPosition(id,p);pending=null;svg.querySelector('[data-player="'+id+'"]')?.focus({preventScroll:true});}else{selected=null;render();}return;}
 if(tool==='eraser'){gesture={kind:'erase',before:copy(history.present)};eraseAt(p);return;}
 if(history.present.marks.length>=200){toast('已達 200 條路徑，請先清除部分線條。');return;}
 gesture={kind:'draw'};draft={id:'mark-'+Date.now(),kind:tool,color,width,points:[{x:clamp(p.x,0,1),y:clamp(p.y,0,1)}]};repaint();
});
window.addEventListener('pointermove',e=>{
 if(!gesture)return;const p=position(e);
 if(gesture.kind==='drag'){
  if(Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)>4)gesture.moved=true;
  if(gesture.moved){ghost=inside(p)?{id:gesture.id,...p}:null;repaint();}
 }else if(gesture.kind==='erase'){if(inside(p))eraseAt(p);}
 else if(draft){const q={x:clamp(p.x,0,1),y:clamp(p.y,0,1)};if(draft.kind==='arrow')draft.points=[draft.points[0],q];else if(draft.points.length<1500&&Math.hypot((q.x-draft.points.at(-1).x)*400,(q.y-draft.points.at(-1).y)*760)>1)draft.points.push(q);repaint();}
});
window.addEventListener('pointerup',e=>{
 if(!gesture)return;const g=gesture;gesture=null;ghost=null;ignoreClickUntil=performance.now()+180;
 if(g.kind==='drag'){if(g.moved){const p=position(e);setPosition(g.id,inside(p)?p:null);pending=null;}else selectToken(g.id);}
 else if(g.kind==='draw'&&draft){
  if(draft.points.length===1)draft.points.push({...draft.points[0]});
  const next=copy(history.present);next.marks.push(draft);draft=null;commit(next);
 }else if(g.kind==='erase'){const after=copy(history.present);history.present=g.before;commit(after);}repaint();
 if(g.kind==='drag')svg.querySelector('[data-player="'+g.id+'"]')?.focus({preventScroll:true});
});
function cancelGesture(){if(gesture?.kind==='erase')history.present=gesture.before;gesture=null;draft=null;ghost=null;repaint();}
window.addEventListener('pointercancel',cancelGesture);window.addEventListener('blur',cancelGesture);
svg.addEventListener('keydown',e=>{
 const target=e.target.closest('[data-player]');if(target)selected=target.dataset.player;
 if(!selected)return;
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();setPosition(selected,null);selected=null;pending=null;render();}
 const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
 if(dirs[e.key]){e.preventDefault();const current=selected==='ball'?history.present.ball:history.present.positions[selected];if(!current)return;const step=e.shiftKey?.025:.006,[dx,dy]=dirs[e.key];setPosition(selected,{x:current.x+dx*step,y:current.y+dy*step});svg.querySelector('[data-player="'+selected+'"]')?.focus();}
});
document.addEventListener('click',e=>{
 const tray=e.target.closest('[data-tray]');if(tray&&performance.now()>ignoreClickUntil){selectToken(tray.dataset.tray);return;}
 const t=e.target.closest('button[data-tool]');if(t){const id=t.dataset.tool;if(id==='undo'){history.undo();render();persist();}else if(id==='trash'){const next=copy(history.present);next.marks=[];commit(next);}else setTool(id);}
 const c=e.target.closest('[data-color]');if(c){color=c.dataset.color;document.querySelectorAll('[data-color]').forEach(b=>{b.classList.toggle('active',b===c);b.setAttribute('aria-pressed',b===c);});}
 const w=e.target.closest('[data-width]');if(w){width=Number(w.dataset.width);document.querySelectorAll('[data-width]').forEach(b=>{b.classList.toggle('active',b===w);b.setAttribute('aria-pressed',b===w);});}
 const defense=e.target.closest('[data-defense]');if(defense)coach.open('defense',defense.dataset.defense);
 const role=e.target.closest('[data-role]');if(role)coach.open('position',role.dataset.role);
 const tactic=e.target.closest('[data-tactic]');if(tactic)openTactic(tactic.dataset.tactic);
 const close=e.target.closest('[data-close]');if(close)$(close.dataset.close).close();
});
$('redo').addEventListener('click',()=>{history.redo();render();persist();});
$('return-player').addEventListener('click',()=>{if(selected){setPosition(selected,null);selected=null;pending=null;render();}});
function confirmAction(title,description,action){
 $('confirm-title').textContent=title;$('confirm-description').textContent=description;$('confirm-dialog').showModal();
 $('confirm-yes').onclick=()=>{$('confirm-dialog').close();action();};
}
$('confirm-cancel').addEventListener('click',()=>$('confirm-dialog').close());
$('reset-board').addEventListener('click',()=>practice.lesson?practice.reset():confirmAction('重新開始一個戰術？','球員與排球將回到待放區，並清除路徑。仍可用「復原」回到目前配置。',()=>{selected=null;pending=null;commit(freshBoard());$('zone-toggle').checked=false;render();}));
$('formation').addEventListener('click',()=>{const team=$('practice-team').value;const run=()=>{perform(s=>setFormation(s,team));toast('已載入六人輪轉範例；這不是唯一的接發或防守站位。');};if(teamCount(history.present,team))confirmAction('載入六人輪轉範例？','將替換所選隊伍目前的配置，另一隊與線條會保留。',run);else run();});
$('rotate').addEventListener('click',()=>{perform(s=>rotateTeam(s,$('practice-team').value));});
document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select')||document.querySelector('dialog[open]'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?history.redo():history.undo();render();persist();}if(e.key==='Escape'){pending=null;selected=null;render();}});
function download(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
$('save-file').addEventListener('click',()=>{download(new Blob([JSON.stringify({app:'VolleyBoard',savedAt:new Date().toISOString(),board:history.present},null,2)],{type:'application/json'}),'VolleyBoard-戰術.json');toast('戰術檔已下載，可用「載入戰術」還原。');});
$('load-file').addEventListener('click',()=>$('file-input').click());
$('file-input').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>2*1024*1024)throw Error('請使用小於 2 MB 的戰術檔。');const payload=JSON.parse(await file.text());const next=validateBoard(payload.board||payload);confirmAction('載入這份戰術？',practice.lesson?'將離開練習並載入到自由球場。可用復原找回原本的自由配置。':'目前配置會被替換；載入後仍可使用復原。',()=>{practice.leave({silent:true});selected=null;pending=null;commit(next);toast('戰術已載入。');});}catch(error){toast(error instanceof SyntaxError?'檔案不是有效的 JSON 戰術檔。':error.message);}});
$('export-image').addEventListener('click',async()=>{try{const b=await boardPng(svg);if(!b)throw Error();download(b,'VolleyBoard-球場.png');toast('球場圖片已匯出。');}catch{toast('圖片匯出失敗，請稍後再試。');}});
function openTactic(id){
 tacticIndex=TACTICS.findIndex(t=>t.id===id);if(tacticIndex<0)return;const t=TACTICS[tacticIndex];
 $('tactic-title').textContent=t.name+'｜'+t.subtitle.split('・')[0];$('tactic-subtitle').textContent='從我方後排看向前排 · '+t.subtitle;
 $('tactic-category').textContent=t.category+' / TACTIC LIBRARY';
 const attack=t.diagramType==='attack',combo=t.diagramType==='combination';
 $('diagram-kind').textContent=attack?'攻擊球路':combo?'實攻者的舉球路徑':'舉球路徑';
 $('tactic-focus').textContent=t.visualFocus;
 $('tactic-sequence').innerHTML=t.timing.map((step,i)=>'<li><span>'+['進場準備','配合時機','完成動作'][i]+'</span><p>'+esc(step)+'</p></li>').join('');
 $('tactic-detail-title').textContent=t.name+'教學要點';
 const headings=attack?['如何處理這顆球','觀察與動作','規則與隊友配合']:combo?['舉球員如何選擇','攻擊手如何配合','節奏與分工']:['舉球員怎麼舉','攻擊手怎麼跑','兩人如何配合'];
 if(['a','b','c','d'].includes(t.id))headings[1]='攔中怎麼跑';
 $('tactic-points').innerHTML=t.points.map((p,i)=>'<div class="teaching-point"><span class="point-number">'+(i+1)+'</span><div><h4>'+headings[i]+'</h4><p>'+esc(p)+'</p></div></div>').join('');
 $('tactic-note').textContent=t.note||NAMING_NOTE;
 $('tactic-sources').innerHTML=t.sources.map(k=>'<a href="'+SOURCES[k].url+'" target="_blank" rel="noopener noreferrer">'+esc(SOURCES[k].label)+'</a>').join('');
 $('tactic-select').value=id;if(!$('tactic-dialog').open)$('tactic-dialog').showModal();tacticPlayer.load(t);
}
$('tactic-prev').addEventListener('click',()=>openTactic(TACTICS[(tacticIndex+TACTICS.length-1)%TACTICS.length].id));
$('tactic-next').addEventListener('click',()=>openTactic(TACTICS[(tacticIndex+1)%TACTICS.length].id));
$('tactic-select').addEventListener('change',e=>openTactic(e.target.value));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}));
function info(mode){
 $('info-title').textContent=mode==='sources'?'教材來源與使用說明':'開始使用 VolleyBoard';
 $('info-content').innerHTML=mode==='sources'?'<p>本專案採用自行繪製的 SVG 圖示與球路，以下教材用於查核與整理文字。名稱、球路高度與配合節奏可因隊伍而不同。</p><ul>'+Object.values(SOURCES).map(s=>'<li><a href="'+s.url+'" target="_blank" rel="noopener noreferrer">'+esc(s.label)+'</a></li>').join('')+'</ul><div class="info-card"><h3>這是一塊教學戰術板</h3><p>球員站位由你自行配置；責任區域是範例，不會自動判斷站位或犯規。一般教學聊天室依文字描述回答；「AI 分析目前球場」會在你按下分析時讀取球員、排球位置及指定情境，並針對固定快照提供接發建議。畫筆、箭頭與區域範例不會送入分析。Gemini 可能回答錯誤，規則與教材請以原始來源及實際賽事規定核對。</p></div>':
 '<p>先排出你想討論的情境，再用圖解與教學問答理解它。</p><ol><li><strong>放置球員：</strong>從待放區拖進球場，或點球員再點球場。每隊最多 6 人；將 L 拖到同隊球員上可替換。</li><li><strong>調整位置：</strong>拖曳場上球員，或選取後用方向鍵微調；Shift 加方向鍵可較大幅移動。Delete 可移回待放區。</li><li><strong>畫出路徑：</strong>選畫筆或箭頭後拖曳。橡皮擦會刪除整條路徑；Ctrl／⌘ + Z 復原，Shift + Ctrl／⌘ + Z 重做。</li><li><strong>查看戰術：</strong>點選 A 快等按鈕。每次只看一種球路，右側閱讀舉球、跑位與配合要點。</li><li><strong>學習防守：</strong>選防守主題或位置後，開啟聊天室。勾選顯示區域，可在球場查看責任範圍範例。</li><li><strong>教學情境：</strong>選擇接發隊伍和題目。虛線顯示題目路徑，黃圈是預期落點，畫筆可另外標記。每一題的站位只暫存於此分頁，「回自由配置」可取回原戰術板。</li><li><strong>球員標示：</strong>在分析回覆中點選球員代號，或按「一起標示」查看多人。再次點選或按 Esc 清除。若站位已變更，標示只會出現在原快照。</li><li><strong>分析目前球場：</strong>開啟接發站位分析，選擇我方隊伍、完整或局部示範，勾選接發人員並補充情境，再擷取球場。可以針對同一份快照追問；移動球員後請重新分析。</li><li><strong>留下配置：</strong>自動儲存於此瀏覽器，也能下載 JSON 戰術檔或 PNG 球場圖片。</li></ol><div class="info-card"><h3>即時 AI 與教材模式</h3><p>在本機 .env 設定 Gemini 金鑰並重新啟動服務，即可取得即時回覆。尚未設定時仍可使用教材模式，畫面會明確標示。不要把 API 金鑰放進 GitHub 或網頁程式。</p></div>';
 $('info-dialog').showModal();
}
$('help-open').addEventListener('click',()=>info('help'));$('sources-open').addEventListener('click',()=>info('sources'));
render();if(PLAYERS.some(p=>initial.positions[p.id])||initial.marks.length||initial.ball)$('save-status').textContent='已還原上次的戰術';
practice.restore();

