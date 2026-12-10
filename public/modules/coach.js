import {ROLE_INFO,DEFENSE_TOPICS,TACTICS,SOURCES,findTopic} from '../data/content.js';
import {esc} from './graphics.js';
import {checkApiStatus} from './api-connection.js';
export function lessonReply(kind,id,question){
 const topic=findTopic(kind,id)||DEFENSE_TOPICS[0],q=question.trim();
 if(/交界|中間.*(沒|誰)|兩.*之間|三人接發/.test(q))return {text:'三人接發可以先這樣練：\n\n1. 先約定每一組相鄰接球者，交界球由誰優先；不要假設一定是自由球員全包。\n2. 依發球方向與球的飛行調整，優先者提早喊「我來」，旁邊的人補位。\n3. 用慢速發球反覆練交界，再逐漸增加變化。\n\n你們左、中、右分別由哪些位置的球員接發？這個資訊可以幫你們釐清分工。',sources:['defense','roles']};
 if(/自由.*(前區|前排|舉球)|前區.*(舉球|高手)/.test(q))return {text:'自由球員可以在前區處理球，但要分清楚觸球方式。\n\n依 FIVB 規則，若 L 在前區用高手手指傳球，隊友不能把這顆來球在整顆高於網頂時完成攻擊；不是「自由球員在前區不能舉球」。自由球員本身也不能完成整顆高於網頂的攻擊。\n\n練習時先說明球員所在區域、傳球方式與攻擊觸球高度。',sources:['rules']};
 if(/後排.*(起跳|攻擊|犯規)|三公尺|三米/.test(q))return {text:'後排攻擊要分開看「起跳」和「觸球」：\n\n• 當後排球員要完成整顆高於網頂的攻擊，起跳腳不能碰到或越過三公尺線。\n• 擊球後可以落在前區；不能只用落地點判斷。\n• 前後排身分取決於輪轉，不會因為跑到別區就改變。\n\n你想討論的是起跳踩線，還是球員目前站的位置？',sources:['rules']};
 const t=TACTICS.find(t=>q.toLowerCase().includes(t.name.replace(/\s/g,'').toLowerCase())||(['a','b','c','d'].includes(t.id)&&q.toLowerCase().includes(t.id+'快')));
 if(t)return {text:t.name+'｜'+t.subtitle+'\n\n'+t.points.map((p,i)=>(i+1)+'. '+p).join('\n\n')+'\n\n'+t.note+'\n\n可在攻擊戰術選單開啟對應球路圖。',sources:t.sources};
 const practice=/例子|怎麼練|練習/.test(q);
 return {text:topic.name+'｜'+topic.lead+'\n\n'+topic.tips.map((p,i)=>(i+1)+'. '+p).join('\n\n')+(practice?'\n\n練習方式：先在戰術板排出雙方站位，用畫筆標出你負責的範圍，再請隊友改變來球方向，檢查分工是否仍清楚。':'\n\n可以補充：你的位置、前後排身分、接發人數，以及對方從哪裡攻擊。')+'\n\n目前為教材模式，以上是預先整理的教學內容；切換 Gemini 模式後可取得針對問題的即時回覆。',sources:topic.sources};
}
const sourceMarkup=ids=>[...new Set(ids||[])].map(id=>SOURCES[id]?'<a href="'+SOURCES[id].url+'" target="_blank" rel="noopener noreferrer">'+esc(SOURCES[id].label)+'</a>':'').join('');
export class Coach {
 constructor({onTopic,toast}){
  this.kind='defense';this.id='receive';this.messages=[];this.onTopic=onTopic;this.toast=toast;this.ready=false;this.busy=false;this.sequence=0;
  this.base=String(window.VOLLEYBOARD_API_BASE||'').replace(/\/$/,'');
  this.el=id=>document.getElementById(id);
  this.el('chat-form').addEventListener('submit',e=>{e.preventDefault();this.send();});
  this.el('chat-input').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();this.send();}});
  this.el('chat-topic').addEventListener('change',e=>this.change(this.kind,e.target.value));
  document.querySelectorAll('[data-chat-kind]').forEach(b=>b.addEventListener('click',()=>this.change(b.dataset.chatKind,b.dataset.chatKind==='position'?'L':'receive')));
  this.el('clear-chat').addEventListener('click',()=>this.change(this.kind,this.id));
  this.el('offline-chat').addEventListener('change',()=>this.updateStatus());
  this.el('chat-reconnect').addEventListener('click',()=>this.checkStatus());
  this.el('chat-suggestions').addEventListener('click',e=>{const b=e.target.closest('button');if(b){this.el('chat-input').value=b.dataset.question;this.send();}});
  this.checkStatus();this.change(this.kind,this.id);
 }
 async checkStatus(){
  if(this.checking||this.busy)return;
  this.checking=true;this.ready=false;this.el('chat-reconnect').disabled=true;
  this.el('offline-chat').checked=true;this.el('offline-chat').disabled=true;
  try{
   const data=await checkApiStatus(this.base,{onProgress:message=>{this.connectionMessage=message;this.updateStatus();}});
   this.ready=data.configured===true&&data.enabled!==false;this.model=data.model||'';
   this.connectionMessage=data.enabled===false?'網站管理者已暫停 AI':data.configured!==true?'尚未設定 AI 服務':'';
  }catch{this.ready=false;this.connectionMessage='AI 暫時未連線，可按「重新檢查連線」';}
  this.checking=false;this.el('chat-reconnect').disabled=false;
  this.el('offline-chat').checked=!this.ready;this.el('offline-chat').disabled=!this.ready;this.updateStatus();
 }
 updateStatus(){this.el('chat-status').textContent=this.ready&&!this.el('offline-chat').checked?'Gemini 模式 · 可連續追問':'教材模式 · '+(this.connectionMessage||'預先整理內容');}
 change(kind,id){
  this.controller?.abort();this.sequence++;this.busy=false;this.el('chat-send').disabled=false;this.kind=kind;this.id=id;this.messages=[];
  const options=kind==='position'?ROLE_INFO:DEFENSE_TOPICS;
  this.el('chat-topic').innerHTML=options.map(o=>'<option value="'+o.id+'">'+esc(o.name+(kind==='position'?' '+o.id:''))+'</option>').join('');
  this.el('chat-topic').value=id;
  document.querySelectorAll('[data-chat-kind]').forEach(b=>b.classList.toggle('active',b.dataset.chatKind===kind));
  const topic=findTopic(kind,id)||options[0];
  this.el('chat-messages').innerHTML='';
  this.append('assistant',topic.lead+'\n\n'+topic.tips.join('\n')+'\n\n你想先了解哪一種情境？','主題教材');
  this.el('chat-sources').innerHTML=sourceMarkup(topic.sources);
  this.el('chat-suggestions').innerHTML=[topic.question,'給我一個練習例子'].map(q=>'<button type="button" data-question="'+esc(q)+'">'+esc(q)+'</button>').join('');
  this.onTopic?.(kind,id);
 }
 open(kind,id){this.change(kind,id);if(!this.ready&&!this.checking)this.checkStatus();this.el('teaching-menu').hidden=true;this.el('chat-panel').hidden=false;if(matchMedia('(max-width:1000px)').matches)this.el('chat-panel').scrollIntoView({behavior:'smooth',block:'start'});}
 append(role,text,label,error=false){
  const row=document.createElement('div');row.className='chat-message '+(role==='user'?'user':'assistant')+(error?' error':'');
  const avatar=document.createElement('span');avatar.className='message-avatar';avatar.textContent=role==='user'?'你':label?.includes('教材')?'書':'AI';
  const body=document.createElement('div');body.className='message-body';
  if(label){const small=document.createElement('small');small.textContent=label;body.append(small);}
  body.append(document.createTextNode(text));row.append(avatar,body);this.el('chat-messages').append(row);this.scroll();return row;
 }
 scroll(){const area=this.el('chat-messages');area.scrollTop=area.scrollHeight;}
 async send(){
  const question=this.el('chat-input').value.trim();if(!question||this.busy)return;
  this.el('chat-input').value='';this.append('user',question);
  if(!this.ready||this.el('offline-chat').checked){const answer=lessonReply(this.kind,this.id,question);this.append('assistant',answer.text,'教材模式 · 非即時 AI');this.el('chat-sources').innerHTML=sourceMarkup(answer.sources);return;}
  const seq=this.sequence;this.busy=true;this.el('chat-send').disabled=true;
  const pending=this.append('assistant','正在整理你的問題…','Gemini');pending.classList.add('loading');
  const controller=new AbortController();this.controller=controller;const timeout=setTimeout(()=>controller.abort(),40000);
  try{
   const response=await fetch(this.base+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:this.kind,topicId:this.id,message:question,history:this.messages.slice(-12)}),signal:controller.signal});
   const data=await response.json().catch(()=>({error:'伺服器回覆格式不正確，請稍後重試。'}));
   if(!response.ok)throw Error(data.error||'暫時無法取得回覆。');
   if(seq!==this.sequence)return;
   pending.remove();this.messages.push({role:'user',text:question},{role:'assistant',text:data.reply});this.messages=this.messages.slice(-12);
   this.append('assistant',data.reply,'Gemini · 即時回覆');this.el('chat-sources').innerHTML=sourceMarkup(data.sources);
  }catch(error){
   if(seq!==this.sequence)return;
   pending.remove();this.append('assistant',error.name==='AbortError'?'回覆等候逾時，請稍後重試，或切換教材模式繼續學習。':error.message,'連線提示',true);
   if(!this.el('chat-input').value)this.el('chat-input').value=question;
  }finally{clearTimeout(timeout);if(seq===this.sequence){this.busy=false;this.el('chat-send').disabled=false;this.scroll();}}
 }
}

