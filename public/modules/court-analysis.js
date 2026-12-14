import {PLAYERS,copy} from './board-model.js';
import {esc} from './graphics.js';
import {checkApiStatus} from './api-connection.js';
import {PlayerMarkers} from './player-markers.js';
import {SOURCES} from '../data/content.js';
import {TEAM_NAMES,MOMENTS,SERVE_ORIGINS,TARGETS,DEFAULT_QUESTION,captureBoard,cleanContext,boardSignature,contextSignature,courtPoint,snapshotFacts,snapshotWarnings,cleanAnalysisResult,resultText,trimAnalysisHistory} from './analysis-model.js';

const $=id=>document.getElementById(id);
export class CourtAnalysis {
  constructor({getBoard,toast}) {
    this.getBoard=getBoard;this.toast=toast;this.snapshot=null;this.messages=[];this.receivers=[];
    this.markers=new PlayerMarkers();
    this.sequence=0;this.statusSequence=0;this.ready=false;this.busy=false;this.checking=false;
    this.base=String(window.VOLLEYBOARD_API_BASE||'').replace(/\/$/,'');
    $('analysis-open').addEventListener('click',()=>this.open());
    $('analysis-close').addEventListener('click',()=>this.close());
    $('analysis-reconnect').addEventListener('click',()=>this.checkStatus());
    $('analysis-form').addEventListener('submit',e=>{e.preventDefault();this.start();});
    $('analysis-form').addEventListener('input',()=>this.syncSession());
    $('analysis-form').addEventListener('change',e=>{
      if(e.target.id==='analysis-team'){this.receivers=[];this.renderReceivers();}
      if(e.target.matches('[data-receiver]'))this.receivers=[...$('analysis-receivers').querySelectorAll('input:checked')].map(el=>el.value);
      this.syncSession();
    });
    $('analysis-cancel').addEventListener('click',()=>this.cancel());
    $('analysis-clear').addEventListener('click',()=>this.clear());
    $('analysis-export').addEventListener('click',()=>this.export());
    $('analysis-follow-form').addEventListener('submit',e=>{e.preventDefault();this.follow();});
    $('analysis-follow-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();this.follow();}});
    $('analysis-follow-suggestions').addEventListener('click',e=>{const b=e.target.closest('[data-analysis-question]');if(b&&!b.disabled){$('analysis-follow-input').value=b.dataset.analysisQuestion;$('analysis-follow-input').focus();}});
    this.renderReceivers();this.controls();
  }
  open() {
    $('analysis-panel').hidden=false;$('analysis-entry').hidden=true;$('chat-panel').hidden=true;$('teaching-menu').hidden=true;
    if(!this.opened){$('analysis-team').value=$('practice-team').value;this.opened=true;this.renderReceivers();}
    if(!this.ready&&!this.checking)this.checkStatus();
    this.syncSession();$('analysis-panel').scrollTop=0;$('analysis-title').focus({preventScroll:true});
    if(matchMedia('(max-width:1000px)').matches)$('analysis-panel').scrollIntoView({block:'start',behavior:'auto'});
  }
  close() {
    this.markers.clear();
    if(this.busy)this.cancel();
    this.statusSequence++;this.statusController?.abort();this.checking=false;this.controls();
    $('analysis-panel').hidden=true;$('analysis-entry').hidden=false;$('teaching-menu').hidden=false;
    $($('lesson-task').hidden?'analysis-open':'lesson-analyze').focus({preventScroll:true});
  }
  draft() {
    return {context:this.rawContext(),question:$('analysis-question').value,opened:!!this.opened};
  }
  setDraft({context,question,opened=true}) {
    this.opened=opened;
    for(const [field,value] of Object.entries({team:context.team,scope:context.scope,moment:context.moment,origin:context.serveOrigin,target:context.target,notes:context.notes,question})){
      $('analysis-'+field).value=value;
    }
    this.receivers=[...context.receivers];this.available=null;
    this.renderReceivers();$('analysis-options').open=true;this.syncSession();this.error();
  }
  rawContext() {
    return {team:$('analysis-team').value,scope:$('analysis-scope').value,moment:$('analysis-moment').value,serveOrigin:$('analysis-origin').value,target:$('analysis-target').value,receivers:[...this.receivers],notes:$('analysis-notes').value};
  }
  renderReceivers() {
    const team=$('analysis-team').value,board=this.getBoard(),players=PLAYERS.filter(p=>p.team===team&&board.positions[p.id]);
    this.receivers=this.receivers.filter(id=>players.some(p=>p.id===id));
    const available=players.map(p=>p.id).join(',');
    if(this.available!==available){
      this.available=available;
      $('analysis-receivers').innerHTML=players.length?players.map(p=>'<label><input type="checkbox" data-receiver value="'+p.id+'"'+(this.receivers.includes(p.id)?' checked':'')+'><span>'+esc(p.label.replace(TEAM_NAMES[team]+' ',''))+'</span></label>').join(''):'<p class="small muted">請先在球場放入'+TEAM_NAMES[team]+'球員。</p>';
    }
    $('analysis-orientation').textContent='左右以'+TEAM_NAMES[team]+'面向球網為準'+(team==='red'?'；紅隊的左側是畫面右側。':'；藍隊的左側是畫面左側。');
  }
  boardChanged() { this.renderReceivers();this.syncSession(); }
  syncSession() {
    if(!this.snapshot)return;
    const changedBoard=boardSignature(this.getBoard())!==boardSignature(this.snapshot.board);
    const changedContext=contextSignature(this.rawContext())!==contextSignature(this.snapshot.context);
    const notice=$('analysis-stale');notice.hidden=!changedBoard&&!changedContext;
    this.markers.setStale(changedBoard||changedContext);
    const message=(changedBoard?'球場已更新。':'')+(changedContext?'分析設定已變更。':'')+' 下方結果與追問仍針對原快照；按「重新擷取並分析」才會使用新配置，並開始新的對話。';
    if(notice.textContent!==message)notice.textContent=message;
  }
  async checkStatus() {
    if(this.checking||this.busy)return;
    const seq=++this.statusSequence;this.statusController=new AbortController();this.checking=true;this.ready=false;this.controls();
    $('analysis-status').textContent='正在確認後端設定…';
    try {
      const data=await checkApiStatus(this.base,{signal:this.statusController.signal,onProgress:message=>{if(seq===this.statusSequence)$('analysis-status').textContent=message;}});if(seq!==this.statusSequence)return;
      if(!data.features?.courtAnalysis)this.connectionMessage='目前後端尚未支援球場分析，請更新後端後重新啟動。';
      else if(data.enabled===false)this.connectionMessage='網站管理者暫時關閉了 AI，仍可使用球場、戰術動畫與教材。';
      else if(data.configured!==true)this.connectionMessage=this.base?'公開版尚未完成 AI 設定，請聯絡網站管理者；你不需要輸入金鑰。':'尚未設定 Gemini 金鑰。請填入本機 .env，重新啟動服務後檢查連線。';
      else {this.ready=true;this.connectionMessage='Gemini 已設定 · 可送出分析';}
    } catch {if(seq===this.statusSequence)this.connectionMessage=this.base?'AI 服務尚未回應，請稍後按「重新檢查連線」；球場與原有教材仍可使用。':'此頁尚未連上可用的 AI 後端。請使用本機啟動器，或確認部署的後端網址與服務狀態。';}
    finally {
      if(seq===this.statusSequence){this.checking=false;$('analysis-status').textContent=this.connectionMessage;$('analysis-setup').open=!this.ready;this.controls();}
    }
  }
  controls() {
    $('analysis-fields').disabled=this.busy;
    $('analysis-start').disabled=this.busy||this.checking;
    $('analysis-start').textContent=this.snapshot?'重新擷取並分析':'擷取球場並分析';
    $('analysis-reconnect').disabled=this.busy||this.checking;
    $('analysis-cancel').hidden=!this.busy;
    $('analysis-pending').hidden=!this.busy;
    $('analysis-messages').setAttribute('aria-busy',String(this.busy));
    const follow=this.ready&&this.messages.length>0&&!this.busy&&!this.checking;
    $('analysis-follow-input').disabled=!follow;$('analysis-follow-send').disabled=!follow;
    $('analysis-follow-suggestions').querySelectorAll('button').forEach(b=>b.disabled=!follow);
    $('analysis-export').disabled=!this.snapshot||!this.messages.length||this.busy;
  }
  error(message='') { $('analysis-error').textContent=message;$('analysis-error').hidden=!message; }
  async start() {
    if(this.busy||this.checking)return;
    let board,context;const question=$('analysis-question').value.trim()||DEFAULT_QUESTION;
    try{board=captureBoard(this.getBoard());context=cleanContext(this.rawContext(),board);if(question.length>1500)throw Error('問題需為 1～1500 字。');}
    catch(e){$('analysis-options').open=true;this.error(e.message);return;}
    this.abort();this.messages=[];
    this.snapshot={id:'vb-'+Date.now()+'-'+this.sequence,capturedAt:new Date().toISOString(),board:copy(board),context:copy(context)};
    $('analysis-messages').replaceChildren();$('analysis-sources').replaceChildren();$('analysis-follow-input').value='';$('analysis-session').hidden=false;
    this.renderSnapshot();this.markers.reset(this.snapshot);this.syncSession();this.controls();this.error();
    if(!this.ready){$('analysis-snapshot').open=true;this.error('已擷取球場，但尚未送出 AI 分析。'+(this.connectionMessage||'請先檢查連線。'));return;}
    await this.request(question);
  }
  async follow() {
    if(this.busy||this.checking||!this.snapshot||!this.messages.length||!this.ready)return;
    const message=$('analysis-follow-input').value.trim();if(!message)return;
    if(message.length>1500){this.error('問題需為 1～1500 字。');return;}
    await this.request(message,true);
  }
  async request(message,follow=false) {
    const snapshot=this.snapshot,seq=++this.sequence;
    this.controller=new AbortController();this.busy=true;this.error();this.controls();
    try {
      const response=await fetch(this.base+'/api/analyze',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({snapshotId:snapshot.id,board:snapshot.board,context:snapshot.context,message,history:trimAnalysisHistory(this.messages)}),
        signal:AbortSignal.any([this.controller.signal,AbortSignal.timeout(40000)])
      });
      let data;try{data=await response.json();}catch{throw Error('後端沒有提供有效的分析回覆，請確認後端版本與網址。');}
      if(!response.ok)throw Error(typeof data.error==='string'?data.error:'分析失敗，請稍後再試。');
      if(data.snapshotId!==snapshot.id||data.mode!=='gemini')throw Error('回覆與目前的快照不符，請重新分析。');
      const result=cleanAnalysisResult(data.analysis);
      if(seq!==this.sequence)return;
      this.messages.push({role:'user',text:message},{role:'assistant',text:resultText(result)});
      // Keep exactly the bounded history that will be supplied on the next turn.
      this.messages=trimAnalysisHistory(this.messages);
      this.appendReply(message,result);
      if(!follow)$('analysis-options').open=false;
      if(follow)$('analysis-follow-input').value='';
      $('analysis-sources').innerHTML='<span>參考教材（非即時搜尋）</span>'+['defense','roles','rules'].map(id=>'<a href="'+SOURCES[id].url+'" target="_blank" rel="noopener noreferrer">'+esc(SOURCES[id].label)+'</a>').join('');
    } catch(error) {
      if(seq===this.sequence)this.error(error.name==='TimeoutError'?'等待分析逾時，請稍後重試；問題已保留。':error.name==='AbortError'?'已取消等待。':error instanceof TypeError?'無法連線到分析服務，請確認服務已啟動與網路連線。':error.message);
    } finally {if(seq===this.sequence){this.busy=false;this.controller=null;this.controls();this.syncSession();}}
  }
  appendReply(question,result) {
    const user=document.createElement('div');user.className='analysis-user';user.textContent=question;
    const reply=document.createElement('article');reply.className='analysis-result';
    reply.innerHTML='<span class="badge">Gemini · 接發教學建議</span><p class="analysis-summary">'+esc(result.summary)+'</p>'+[['目前配置的觀察',result.observations],['需要確認的資訊',result.questions],['調整與練習建議',result.suggestions]].map(([title,items])=>'<section><h3>'+title+'</h3>'+(items.length?'<ol>'+items.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'<p>無其他追問；仍以已知情境為限。</p>')+'</section>').join('');
    $('analysis-messages').append(user,reply);
    this.markers.decorate(reply);
    $('analysis-messages').scrollTop=$('analysis-messages').scrollHeight;
    this.transcript??=[];this.transcript.push({question,result:copy(result)});
  }
  renderSnapshot() {
    this.transcript=[];
    const {board,context,capturedAt}=this.snapshot,team=context.team;
    $('analysis-snapshot-title').textContent=TEAM_NAMES[team]+'接發快照 · '+new Date(capturedAt).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
    const people=PLAYERS.filter(p=>board.positions[p.id]);
    const tokens=people.map(p=>{const pos=board.positions[p.id],label=p.label.replace(TEAM_NAMES[p.team]+' ','');return '<g data-snapshot-player="'+p.id+'" transform="translate('+pos.x*400+' '+pos.y*760+')"><circle r="20" fill="'+(p.team==='blue'?'#2675df':'#db5660')+'"/><text text-anchor="middle" y="5" font-size="13" fill="white">'+esc(label)+'</text></g>';}).join('');
    const ball=board.ball?'<circle cx="'+board.ball.x*400+'" cy="'+board.ball.y*760+'" r="11" fill="#ffcc52" stroke="#17323d" stroke-width="2"/>':'';
    const rows=people.filter(p=>p.team===team).map(p=>'<li><strong>'+esc(p.label.replace(TEAM_NAMES[team]+' ',''))+'</strong> '+esc(courtPoint(board.positions[p.id],team).area)+(context.receivers.includes(p.id)?' <span class="badge">接發</span>':'')+'</li>').join('');
    $('analysis-preview').innerHTML='<div class="analysis-preview-grid"><svg viewBox="0 0 400 760" role="img" aria-label="分析使用的固定球場快照"><rect width="400" height="760" rx="18" fill="#dff1ef"/><rect x="50" y="80" width="300" height="600" fill="#edb791" stroke="white" stroke-width="4"/><path d="M50 280H350M50 480H350" stroke="white" stroke-width="3"/><path d="M43 380H357" stroke="#17323d" stroke-width="4"/><g text-anchor="middle" fill="#476c73" font-size="17"><text x="200" y="48">紅隊半場</text><text x="200" y="722">藍隊半場</text></g>'+tokens+ball+'</svg><ul>'+rows+'</ul></div>';
    const receivers=context.receivers.map(id=>PLAYERS.find(p=>p.id===id).label.replace(TEAM_NAMES[team]+' ','')).join('、')||'未指定';
    $('analysis-snapshot-context').textContent=[context.scope==='full'?'完整六人站位':'局部示範',MOMENTS[context.moment],'接發人員：'+receivers,'發球位置：'+SERVE_ORIGINS[context.serveOrigin],'預期來球：'+TARGETS[context.target],context.notes?'補充：'+context.notes:''].filter(Boolean).join('\n');
    $('analysis-warnings').innerHTML=snapshotWarnings(board,context).map(s=>'<li>'+esc(s)+'</li>').join('');
  }
  abort() {this.sequence++;this.controller?.abort();this.controller=null;this.busy=false;}
  cancel() {this.abort();this.controls();this.error('已取消等待，球場與已完成的分析保留。取消等待不保證已送達 Gemini 的請求停止計費。');}
  clear() {
    this.abort();this.snapshot=null;this.messages=[];this.transcript=[];
    this.markers.reset(null);
    $('analysis-session').hidden=true;$('analysis-messages').replaceChildren();$('analysis-follow-input').value='';$('analysis-options').open=true;
    this.error();this.controls();this.toast('已清除分析，球場配置保留。');
  }
  export() {
    if(!this.snapshot||!this.transcript?.length)return;
    const lines=['VolleyBoard｜接發站位 AI 分析','擷取時間：'+new Date(this.snapshot.capturedAt).toLocaleString('zh-TW'),$('analysis-snapshot-context').textContent,'注意：以下文字針對擷取當時的快照，不一定是現在的球場。建議不是犯規判定。'];
    this.transcript.forEach((turn,i)=>lines.push('第 '+(i+1)+' 次提問\n'+turn.question,resultText(turn.result)));
    lines.push('參考教材（非即時搜尋）\n'+['defense','roles','rules'].map(id=>SOURCES[id].label+' '+SOURCES[id].url).join('\n'),'快照資料（示意座標）\n'+JSON.stringify(snapshotFacts(this.snapshot.board,this.snapshot.context),null,2));
    const url=URL.createObjectURL(new Blob(['\ufeff'+lines.join('\n\n')],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='VolleyBoard-接發分析.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);this.toast('分析紀錄已下載。');
  }
}
