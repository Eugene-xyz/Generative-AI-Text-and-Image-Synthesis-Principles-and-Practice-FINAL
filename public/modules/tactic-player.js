import {tacticSvg,actorSvg,project} from './tactic-diagrams.js';
import {makeTimeline,sampleTimeline} from './tactic-motion.js';

export class TacticPlayer{
 constructor(doc=document){
  this.doc=doc;this.win=doc.defaultView;this.time=0;this.speed=1;this.playing=false;this.overview=false;this.raf=null;
  const get=id=>doc.getElementById(id);
  this.picture=get('tactic-picture');this.dialog=get('tactic-dialog');this.seek=get('tactic-progress');
  this.playButton=get('tactic-play');this.pauseButton=get('tactic-pause');this.replayButton=get('tactic-replay');
  this.overviewButton=get('tactic-overview');this.speedSelect=get('tactic-speed');
  this.status=get('tactic-playback-status');this.phase=get('tactic-phase');this.percent=get('tactic-percent');
  this.sequence=get('tactic-sequence');this.caption=get('tactic-caption');
  this.playButton.addEventListener('click',()=>this.play());
  this.pauseButton.addEventListener('click',()=>this.pause());
  this.replayButton.addEventListener('click',()=>{this.seekTo(0);this.play();});
  this.overviewButton.addEventListener('click',()=>this.toggleOverview());
  this.seek.addEventListener('input',()=>this.seekTo(Number(this.seek.value)/1000*this.timeline.duration));
  this.speedSelect.addEventListener('change',()=>{this.speed=Number(this.speedSelect.value);});
  this.dialog.addEventListener('close',()=>this.pause());
  this.doc.addEventListener('visibilitychange',()=>{if(this.doc.hidden)this.pause();});
  this.win.addEventListener('pagehide',()=>this.pause());
  this.tick=now=>{
   this.raf=null;if(!this.playing)return;
   this.time=Math.min(this.timeline.duration,this.time+(now-this.lastFrame)/1000*this.speed);
   this.lastFrame=now;
   if(this.time>=this.timeline.duration)this.playing=false;
   this.render();
   if(this.playing)this.raf=this.win.requestAnimationFrame(this.tick);
  };
 }
 load(tactic){
  this.pause();this.tactic=tactic;this.timeline=makeTimeline(tactic.id);this.time=0;this.overview=false;
  this.mount();this.render();
 }
 mount(){
  this.picture.innerHTML=tacticSvg(this.tactic);
  this.svg=this.picture.querySelector('svg');this.actors=this.svg.querySelector('.tactic-actors');
  this.ball=this.svg.querySelector('.tactic-ball');this.path=this.svg.querySelector('.tactic-trajectory');
  this.note=this.svg.querySelector('.tactic-contact-note');
  if(!this.overview)this.svg.querySelector('desc').textContent='可控制的排球戰術動畫。地面虛線是助跑，灰色人物是我方牽制者；排球從出手或擊球時開始顯示。可用播放、暫停、重播及進度滑桿觀察。';
 }
 play(){
  if(!this.timeline||this.playing||!this.dialog.open)return;
  if(this.overview){this.overview=false;this.mount();}
  if(this.time>=this.timeline.duration)this.time=0;
  this.playing=true;this.lastFrame=this.win.performance.now();this.render();
  this.raf=this.win.requestAnimationFrame(this.tick);
 }
 pause(){
  if(this.raf!==null){this.win.cancelAnimationFrame(this.raf);this.raf=null;}
  this.playing=false;if(this.timeline)this.render();
 }
 seekTo(time){
  if(!this.timeline)return;
  this.pause();if(this.overview){this.overview=false;this.mount();}
  this.time=Math.max(0,Math.min(this.timeline.duration,Number.isFinite(time)?time:0));this.render();
 }
 toggleOverview(){
  if(!this.timeline)return;
  this.pause();this.overview=!this.overview;this.mount();this.render();
 }
 render(){
  const frame=sampleTimeline(this.timeline,this.time),percent=Math.round(frame.time/frame.duration*100);
  this.picture.dataset.playback=this.overview?'overview':this.playing?'playing':frame.complete?'ended':'paused';
  this.picture.dataset.time=frame.time.toFixed(3);
  this.picture.dataset.duration=frame.duration.toFixed(3);
  this.playButton.disabled=this.playing;this.pauseButton.disabled=!this.playing;
  this.overviewButton.setAttribute('aria-pressed',String(this.overview));
  this.overviewButton.textContent=this.overview?'返回動畫':'靜態總覽';
  this.seek.value=String(Math.round(frame.time/frame.duration*1000));
  this.seek.setAttribute('aria-valuetext',percent+'%，'+frame.phase.text);
  this.percent.textContent=percent+'%';
  const state=this.overview?'靜態總覽':this.playing?'播放中':frame.complete?'播放完成':frame.time===0?'按播放開始':'已暫停';
  if(this.status.textContent!==state)this.status.textContent=state;
  const phase=this.overview?'完整跑位與球路總覽；人物可能代表不同時刻。':frame.phase.text;
  if(this.phase.textContent!==phase)this.phase.textContent=phase;
  this.caption.textContent=this.overview?'靜態圖疊示不同時刻；切回動畫可看先後順序。':'放慢的教學示意，非比賽實際秒數。球從出手／擊球時開始顯示。';
  [...this.sequence.children].forEach((item,i)=>{
   const current=!this.overview&&i===frame.phase.index;
   item.classList.toggle('current',current);
   if(current)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current');
  });
  if(this.overview)return;
  const actors=frame.actors.toSorted((a,b)=>a.at[1]-b.at[1]);
  const shadows=actors.map(a=>{const [x,y]=project([...a.at,0]);return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(17-a.jump*5)+'" ry="5" fill="#233e47" opacity=".12"/>';}).join('');
  this.actors.innerHTML=shadows+actors.map(actorSvg).join('').replaceAll('font-size="18"','font-size="22"');
  this.ball.setAttribute('transform','translate('+project(frame.ball).join(' ')+')');
  this.ball.style.visibility=frame.ballVisible?'visible':'hidden';
  this.path.setAttribute('d',frame.trace.length?'M '+frame.trace.map(p=>project(p).join(' ')).join(' L '):'M0 0');
  this.path.style.visibility=frame.trace.length>1?'visible':'hidden';
  this.path.removeAttribute('marker-end');
  this.note.style.visibility=frame.contactVisible?'visible':'hidden';
 }
}
