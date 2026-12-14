import {PLAYERS,shortName} from './board-model.js';
import {TEAM_NAMES} from './analysis-model.js';
import {miniCourt} from './court-mini.js';

const $=id=>document.getElementById(id);
const byId=new Map(PLAYERS.map(p=>[p.id,p]));
const roleAliases={主攻手:'OH',主攻:'OH',攔中球員:'MB',攔中手:'MB',攔中:'MB',舉球員:'S',舉球手:'S',自由球員:'L',自由人:'L',接應球員:'OP',接應手:'OP',舉球對角:'OP'};
const rolePattern=/(?<![a-zA-Z0-9_])(?:OH|MB|OP|S|L|主攻手?|攔中(?:球員|手)?|舉球員|舉球手|自由球員|自由人|接應球員|接應手|舉球對角)(?:[ \t　]*[-－]?[ \t　]*[0-9０-９]+)?(?![a-zA-Z0-9_])/gu;
const sideNames={藍隊:'blue',藍方:'blue',紅隊:'red',紅方:'red'};

// Interpret only names actually present in this snapshot. A bare OH/MB with two
// possible players remains plain text unless the author explicitly says "both".
export function playerMentions(text,snapshot){
  const own=snapshot.context.team,other=own==='red'?'blue':'red';
  const available=PLAYERS.filter(p=>snapshot.board.positions[p.id]);
  const hits=[];
  let previousEnd=0,side=own;
  for(const m of text.matchAll(rolePattern)){
    const between=text.slice(previousEnd,m.index);
    const explicit=between.match(/(藍隊|紅隊|藍方|紅方|對方|對面|對手|敵方|我方|我隊|本隊)(?:的)?[\s：:（(「【*]*(?:發球員|接球員|球員|兩名|兩位|兩個|兩人|雙)?[\s（(「【*]*$/u);
    if(explicit){
      const label=explicit[1];
      side=sideNames[label]||(['對方','對面','對手','敵方'].includes(label)?other:own);
    }else if(!/^[\s、和與及或跟同\/／&＋+*，,]*$/u.test(between))side=own;
    previousEnd=m.index+m[0].length;
    const compact=m[0].normalize('NFKC').replace(/[\s-]/g,'');
    const digits=compact.match(/\d+$/)?.[0]||'',name=compact.slice(0,compact.length-digits.length);
    const role=roleAliases[name]||name;
    if(!digits&&/^[ \t　]*[-－]?[ \t　]*[0-9０-９]/.test(text.slice(previousEnd)))continue;
    const players=available.filter(p=>p.team===side&&p.role===role&&(!digits||shortName(p)===role+digits));
    const plural=/(?:兩位|兩名|兩個|雙)[\s*]*$/.test(between);
    if(plural?players.length!==2:players.length!==1)continue;
    hits.push({start:m.index,end:previousEnd,ids:players.map(p=>p.id)});
    // OH1／2 and MB 1、2 are common shorthand. Require a separator and a real partner.
    if(digits&&(role==='OH'||role==='MB')){
      const pair=text.slice(previousEnd).match(/^[ \t]*[、/／][ \t]*([12１２])(?![0-9０-９a-zA-Z公米秒分次])/u);
      if(pair){
        const partner=available.find(p=>p.team===side&&shortName(p)===role+pair[1].normalize('NFKC'));
        if(partner&&partner.id!==players[0].id){
          previousEnd+=pair[0].length;
          hits.push({start:previousEnd-1,end:previousEnd,ids:[partner.id]});
        }
      }
    }
  }
  return hits;
}

function markButton(text,ids,kind='mention'){
  const b=document.createElement('button');
  b.type='button';b.className='player-link '+kind;
  b.dataset.players=ids.slice().sort().join(' ');
  b.dataset.side=byId.get(ids[0]).team;
  b.textContent=text;
  b.title='標示 '+ids.map(id=>byId.get(id).label).join('、');
  b.setAttribute('aria-label',text+'，'+b.title);b.setAttribute('aria-pressed','false');
  return b;
}

export class PlayerMarkers{
  constructor(){
    this.pinned='';this.preview='';this.stale=false;
    const session=$('analysis-session');
    $('locator-clear').onclick=()=>this.clear();
    const button=e=>e.target.closest('button[data-players]');
    session.addEventListener('click',e=>{
      const b=button(e);if(!b)return;
      this.preview='';this.pinned=this.pinned===b.dataset.players?'':b.dataset.players;
      this.paint();
    });
    session.addEventListener('pointerover',e=>{
      const b=button(e);if(!b||e.pointerType!=='mouse'||!matchMedia('(hover:hover)').matches)return;
      this.preview=b.dataset.players;this.paint();
    });
    session.addEventListener('pointerout',e=>{
      if(button(e)&&this.preview){this.preview='';this.paint();}
    });
    session.addEventListener('focusin',e=>{
      const b=button(e);if(b&&b.matches(':focus-visible')){this.preview=b.dataset.players;this.paint();}
    });
    session.addEventListener('focusout',e=>{
      if(button(e)&&this.preview){this.preview='';this.paint();}
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!document.querySelector('dialog[open]'))this.clear();
    });
  }
  reset(snapshot){
    this.snapshot=snapshot;this.stale=false;
    $('analysis-locator').hidden=true;
    $('locator-roster').replaceChildren();$('locator-map').replaceChildren();
    if(snapshot){
      const players=PLAYERS.filter(p=>p.team===snapshot.context.team&&snapshot.board.positions[p.id]);
      for(const p of players)$('locator-roster').append(markButton(shortName(p),[p.id],'roster-player'));
      const receivers=snapshot.context.receivers;
      if(receivers.length>1)$('locator-roster').append(markButton('接發組',receivers,'roster-group'));
    }
    this.clear();
  }
  decorate(reply){
    for(const node of reply.querySelectorAll('.analysis-summary,li')){
      const text=node.textContent,hits=playerMentions(text,this.snapshot);
      if(!hits.length)continue;
      // Never treat a model response as HTML or use it as a selector.
      const fragment=document.createDocumentFragment(),ids=new Set();
      let at=0;
      for(const hit of hits){
        fragment.append(text.slice(at,hit.start),markButton(text.slice(hit.start,hit.end),hit.ids));
        hit.ids.forEach(id=>ids.add(id));at=hit.end;
      }
      fragment.append(text.slice(at));
      if(ids.size>1)fragment.append(' ',markButton('一起標示',[...ids],'mark-group'));
      node.replaceChildren(fragment);
    }
    $('analysis-locator').hidden=false;this.clear();
  }
  clear(){this.preview=this.pinned='';this.paint();}
  setStale(stale){
    if(this.stale!==stale){this.stale=stale;this.clear();}
  }
  paint(){
    this.paintCourt();
    if(!this.snapshot||$('analysis-locator').hidden)return;
    const team=this.snapshot.context.team,selected=this.preview||this.pinned;
    const ids=selected?selected.split(' '):[];
    const names=ids.map(id=>byId.get(id).label).join('、');
    $('analysis-session').querySelectorAll('[data-players]').forEach(b=>{
      b.setAttribute('aria-pressed',String(b.dataset.players===this.pinned));
      b.classList.toggle('is-preview',b.dataset.players===selected);
    });
    $('analysis-locator').classList.toggle('snapshot-only',this.stale);
    $('locator-mode').textContent=this.stale?'僅標示原快照':TEAM_NAMES[team]+' · 球員定位';
    $('locator-description').textContent=names||'點球員代號或「一起標示」對照站位。';
    $('locator-clear').disabled=!selected;
    $('locator-map').innerHTML=miniCourt(this.snapshot.board,team,{label:(this.stale?'原快照':'接發站位')+(names?'，標示'+names:''),focus:ids,full:ids.some(id=>byId.get(id).team!==team)});
    for(const g of $('analysis-preview').querySelectorAll('[data-snapshot-player]')){
      g.classList.toggle('mini-highlight',ids.includes(g.dataset.snapshotPlayer));
    }
  }
  paintCourt(){
    const active=!this.stale&&!$('analysis-panel').hidden&&(this.preview||this.pinned);
    const ids=active?active.split(' '):[];
    const layer=$('players-layer');layer.classList.toggle('marking',!!ids.length);
    for(const g of layer.querySelectorAll('g[data-player]')){
      const on=ids.includes(g.dataset.player);
      g.classList.toggle('player-highlight',on);
      if(on&&!g.querySelector('.marker-ring')){
        const ring=document.createElementNS('http://www.w3.org/2000/svg','circle');
        ring.setAttribute('r','21');ring.setAttribute('class','marker-ring');
        ring.setAttribute('fill','none');ring.setAttribute('pointer-events','none');
        g.prepend(ring);
      }else if(!on)g.querySelector('.marker-ring')?.remove();
    }
  }
}
