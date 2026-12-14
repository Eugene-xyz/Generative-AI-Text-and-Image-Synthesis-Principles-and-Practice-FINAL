import {PLAYERS,shortName} from './board-model.js';
import {esc} from './graphics.js';

// Match the orientation of the main board, including the red team's reversed view.
// If a player has left the expected half, keep the full court in view.
export function miniCourt(board,team,{label,focus=[],target=null,full=false}={}){
  const own=PLAYERS.filter(p=>p.team===team&&board.positions[p.id]);
  const misplaced=own.some(p=>{
    const {x,y}=board.positions[p.id];
    return x*400<40||x*400>360||(team==='blue'?(y*760<376||y*760>693):(y*760<67||y*760>384));
  });
  full=full||misplaced;
  const players=full?PLAYERS.filter(p=>board.positions[p.id]):own;
  const view=full?'-12 -12 424 784':team==='blue'?'16 353 368 365':'16 42 368 365';
  const marker=target?'<circle cx="'+target.x*400+'" cy="'+target.y*760+'" r="14" fill="#fff8de" stroke="#995410" stroke-width="4" stroke-dasharray="7 3"/>':'';
  const tokens=players.map(p=>{
    const pos=board.positions[p.id],on=focus.includes(p.id);
    return '<g data-mini-player="'+p.id+'" transform="translate('+pos.x*400+' '+pos.y*760+')" opacity="'+(focus.length&&!on?'.4':'1')+'">'+
      (on?'<circle r="25" stroke="#78500d" stroke-width="2" fill="#ffce38"/>':'')+
      '<circle r="19" stroke="white" stroke-width="2" fill="'+(p.team==='blue'?'#2267c7':'#c94755')+'"/>'+
      '<text text-anchor="middle" y="5" font-size="'+(shortName(p).length===3?14:17)+'" font-weight="700" fill="#fff">'+shortName(p)+'</text></g>';
  }).join('');
  return '<svg role="img" aria-label="'+esc(label)+'" viewBox="'+view+'"><rect width="300" height="600" x="50" y="80" fill="#efbb98" stroke="#fff" stroke-width="4"/><path d="M50 280H350 M50 480H350" stroke="#fff" stroke-width="3"/><path d="M44 380H356" stroke="#1a4149" stroke-width="6"/>'+marker+tokens+'</svg>';
}
