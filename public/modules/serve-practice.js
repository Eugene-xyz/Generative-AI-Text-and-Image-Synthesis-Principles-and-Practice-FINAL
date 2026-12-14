import {LESSONS,lessonBoard,lessonDraft,servePath,serveDescription} from '../data/serve-lessons.js';
import {SOURCES} from '../data/content.js';
import {TEAM_NAMES} from './analysis-model.js';
import {History,PLAYERS,copy,validateBoard} from './board-model.js';
import {esc} from './graphics.js';
import {miniCourt} from './court-mini.js';

const $=id=>document.getElementById(id);
const activeKey='volleyboard.practice.v1';
const storageKey=(lesson,team)=>activeKey+'.'+lesson.id+'.'+team;
const narrow=()=>matchMedia('(max-width:1000px)').matches;
const two=n=>String(n).padStart(2,'0');
const sources=keys=>keys.map(k=>'<a href="'+SOURCES[k].url+'" target="_blank" rel="noopener noreferrer">'+esc(SOURCES[k].label)+'</a>').join('');

// This layer is independent of editable paths. Its target stays fixed while the
// learner drags the ball, draws, erases or compares different arrangements.
function serveGuide(lesson,team){
  const {from,to}=servePath(lesson,team);
  const x=from.x*400,y=from.y*760,u=to.x*400,v=to.y*760;
  const angle=Math.atan2(v-y,u-x)*180/Math.PI;
  return '<g><title>虛線為題目來球方向，黃圈為預期落點</title>'+
    '<path d="M'+x+' '+y+' L'+u+' '+v+'" stroke="#74431b" stroke-width="2.8" stroke-dasharray="7 6" fill="none"/>'+
    '<g transform="translate('+u+' '+v+') rotate('+angle+')"><path d="M-34 -6L-20 0L-34 6" fill="none" stroke="#74431b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'+
    '<circle r="14" stroke="#965715" stroke-width="2" fill="#ffde76" fill-opacity=".78"/><circle r="5" fill="#975511"/></g></g>';
}
function readProgress(lesson,team){
  try{
    const data=JSON.parse(sessionStorage.getItem(storageKey(lesson,team)));
    if(data)return validateBoard(data);
  }catch{}
  return lessonBoard(lesson,team);
}

export class ServePractice {
  constructor({analysis,swap,commit,getHistory,toast,confirmAction}){
    Object.assign(this,{analysis,swap,commit,getHistory,toast,confirmAction});
    this.sessions=new Map();
    $('lesson-open').querySelector('.lesson-count').textContent=LESSONS.length;
    for(const id of ['lesson-open','lesson-switch'])$(id).onclick=()=>this.picker();
    $('lesson-list').onclick=e=>{
      const button=e.target.closest('[data-lesson]');
      if(!button)return;
      $('lesson-picker').close();
      this.enter(LESSONS.find(l=>l.id===button.dataset.lesson),$('lesson-team').value);
    };
    $('lesson-exit').onclick=()=>this.leave();
    $('lesson-reset').onclick=()=>this.reset();
    $('lesson-answer').onclick=()=>this.compare();
    $('lesson-apply').onclick=()=>{
      const next=copy(this.getHistory().present),example=lessonBoard(this.lesson,this.team,true);
      for(const p of PLAYERS)if(p.team===this.team)next.positions[p.id]=example.positions[p.id];
      $('lesson-solution').close();this.commit(next);
      this.toast('已套用我方參考站位，可按復原。');this.gotoBoard();
    };
    $('lesson-analyze').onclick=()=>this.analysis.open();
    $('analysis-return-lesson').onclick=()=>{this.analysis.close();this.gotoTask();};
    $('lesson-board').onclick=()=>this.gotoBoard();
    $('lesson-jump').onclick=()=>{
      if(this.analysis.busy){this.toast('請先等候分析完成或取消等待。');return;}
      if(!$('analysis-panel').hidden){this.analysis.close();}
      this.gotoTask();
    };
  }
  gotoBoard(){
    if(narrow())$('lesson-strip').scrollIntoView({block:'start'});
    $('court').focus({preventScroll:true});
  }
  gotoTask(){
    $('lesson-title').focus({preventScroll:true});
    $('lesson-task').scrollIntoView({block:'nearest'});
  }
  restore(){
    try{
      const saved=JSON.parse(sessionStorage.getItem(activeKey));
      const lesson=LESSONS.find(l=>l.id===saved?.id);
      if(lesson&&['blue','red'].includes(saved.team))this.enter(lesson,saved.team,true);
    }catch{}
  }
  persist(){
    try{
      sessionStorage.setItem(storageKey(this.lesson,this.team),JSON.stringify(this.getHistory().present));
      sessionStorage.setItem(activeKey,JSON.stringify({id:this.lesson.id,team:this.team}));
      $('save-status').textContent='練習暫存於此分頁';
    }catch{$('save-status').textContent='練習暫存失敗，請下載戰術';}
  }
  picker(){
    if(this.analysis.busy){this.toast('請先等候分析完成或取消等待，再切換情境。');return;}
    $('lesson-team').value=this.team||$('practice-team').value;
    $('lesson-list').innerHTML=LESSONS.map((l,i)=>
      '<button type="button" data-lesson="'+l.id+'"><span class="level-row"><span>'+two(i+1)+'</span><small>'+l.level+'</small></span>'+
      '<strong>'+esc(l.title)+'</strong><span>'+esc(l.skill)+'</span></button>').join('');
    $('lesson-picker').showModal();
  }
  enter(lesson,team,restoring=false){
    if(this.analysis.busy)return;
    if(!this.lesson){
      this.original={history:this.getHistory(),draft:this.analysis.draft(),team:$('practice-team').value,zones:$('zone-toggle').checked};
    }else this.sessions.get(storageKey(this.lesson,this.team)).draft=this.analysis.draft();
    if(!$('analysis-panel').hidden)this.analysis.close();
    $('chat-panel').hidden=true;$('teaching-menu').hidden=false;
    this.lesson=lesson;this.team=team;
    const key=storageKey(lesson,team);
    if(!this.sessions.has(key))this.sessions.set(key,{history:new History(readProgress(lesson,team)),draft:lessonDraft(lesson,team)});
    const state=this.sessions.get(key);
    $('practice-team').value=team;$('zone-toggle').checked=false;
    this.display();
    this.swap(state.history);this.analysis.setDraft(state.draft);
    if(!restoring)this.gotoTask();
  }
  leave({silent=false}={}){
    if(!this.lesson)return;
    if(this.analysis.busy&&!silent){this.toast('請先等候分析完成或取消等待。');return;}
    this.sessions.get(storageKey(this.lesson,this.team)).draft=this.analysis.draft();
    if(!$('analysis-panel').hidden)this.analysis.close();
    this.lesson=null;this.team=null;
    try{sessionStorage.removeItem(activeKey);}catch{}
    const {history,draft,team,zones}=this.original;
    $('practice-team').value=team;$('zone-toggle').checked=zones;
    this.display();this.swap(history);this.analysis.setDraft(draft);
    if(!silent){this.toast('已回到練習前的自由配置。');$('lesson-open').focus({preventScroll:true});}
  }
  display(){
    const l=this.lesson;
    document.querySelector('.workspace').classList.toggle('practicing',!!l);
    for(const id of ['lesson-task','lesson-strip','analysis-lesson'])$(id).hidden=!l;
    $('lesson-layer').innerHTML=l?serveGuide(l,this.team):'';
    $('court').dataset.receiving=l?this.team:'';
    $('court-heading').textContent=l?'接發球練習':'我的戰術板';
    if(!l)return;
    const number=two(LESSONS.indexOf(l)+1);
    $('lesson-progress').textContent='情境 '+number+' / '+two(LESSONS.length)+' · '+l.level;
    $('lesson-title').textContent=l.title;
    $('lesson-jump').textContent=TEAM_NAMES[this.team]+' · '+number+' '+l.title;
    $('analysis-lesson-name').textContent='練習 '+number+' · '+l.title;
    $('lesson-context').textContent=TEAM_NAMES[this.team]+'接發 · '+serveDescription(l)+'（面向球網）';
    $('lesson-situation').textContent=l.situation;
    $('lesson-steps').innerHTML=l.tasks.map(t=>'<li>'+esc(t)+'</li>').join('');
    $('lesson-hint').open=false;$('lesson-hint').querySelector('p').textContent=l.hint;
  }
  reset(){
    if(this.analysis.busy){this.toast('請先等候分析完成或取消等待。');return;}
    this.confirmAction('重設這一題？','還原這題的球員、排球與問題設定，清除練習筆跡。球場配置可復原。',()=>{
      this.commit(lessonBoard(this.lesson,this.team));this.analysis.setDraft(lessonDraft(this.lesson,this.team));
      $('lesson-hint').open=false;this.gotoBoard();
    });
  }
  compare(){
    const l=this.lesson,team=this.team;
    const views=[['你的站位',this.getHistory().present],['參考站位',lessonBoard(l,team,true)]];
    $('solution-title').textContent=l.title;
    $('solution-views').innerHTML=views.map(([label,board])=>'<figure><figcaption>'+label+'</figcaption>'+
      miniCourt(board,team,{label,target:servePath(l,team).to})+'</figure>').join('');
    $('solution-orientation').textContent=TEAM_NAMES[team]+'視角，'+(team==='red'?'面向下方，畫面右側是我方左側':'面向上方，畫面左側是我方左側')+'。虛線圈是預期落點。套用時只替換我方六人，保留另一隊、排球與筆跡。';
    $('solution-notes').innerHTML=l.answer.map(a=>'<li>'+esc(a)+'</li>').join('');
    $('solution-sources').innerHTML=sources(l.sources);
    $('lesson-solution').showModal();$('lesson-solution').scrollTop=0;
  }
}
