import {PLAYERS,shortName} from './board-model.js';
export const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function icon(name,size=20){
 const p={move:'M8 3 5 6l3 3M5 6h14m-3-3 3 3-3 3M3 16l3 3 3-3m-3 3V5m10 16 3-3-3-3',pen:'m4 16 12-12 4 4-12 12-5 1zM13 7l4 4',arrow:'M4 19 19 4M7 4h12v12',eraser:'m4 14 9-10a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-8 9H9zM9 9l8 8M12 20h8',undo:'M8 4 3 9l5 5M3 9h10a7 7 0 0 1 7 7',redo:'m16 4 5 5-5 5M21 9H11a7 7 0 0 0-7 7',trash:'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M9 10v7m6-7v7',reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',upload:'M12 16V4m-5 5 5-5 5 5M4 17v4h16v-4',save:'M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8',close:'m5 5 14 14M19 5 5 19',chat:'M4 4h16v12H9l-5 5zM8 8h8m-8 4h5',book:'M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v15',help:'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 4v.1',send:'m3 3 18 9-18 9 4-9zM7 12h14',check:'m4 12 5 5L20 6',rotate:'M19 9a7 7 0 1 0 0 7M19 3v6h-6',settings:'M4 7h16M4 17h16M8 4v6m8 4v6',ball:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M5 7c6 0 9 5 9 13M8 4c0 6 5 9 12 9M3 14c5 0 9-4 12-10'};
 return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(p[name]||p.help)+'"/></svg>';
}
export function volleyball(x,y,r=14){
 return '<g transform="translate('+x+' '+y+')"><circle r="'+r+'" fill="#ffcc52" stroke="#173944" stroke-width="1.4"/><path d="M '+(-r*.75)+' '+(-r*.66)+' Q '+(r*.5)+' '+(-r*.5)+' '+(r*.64)+' '+(r*.77)+' M '+(-r*.16)+' '+(-r*.98)+' Q '+(-r*.65)+' '+(r*.25)+' '+(r*.88)+' '+(r*.44)+' M '+(-r*.96)+' '+(r*.2)+' Q 0 '+(r*.8)+' '+(r*.5)+' '+(-r*.86)+'" fill="none" stroke="#126fa6" stroke-width="'+(r*.3)+'"/></g>';
}
export function courtBase(){
 return '<title>可拖曳的完整排球戰術板</title><desc>直式球場，上方紅隊，下方藍隊；球網在中央。點選待放球員再點球場，或直接拖曳。</desc><defs><filter id="tokenShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dy="2" stdDeviation="2" flood-opacity=".13"/></filter></defs>'+
 '<rect width="400" height="760" rx="20" fill="#dff1ef"/>'+
 '<rect x="50" y="80" width="300" height="600" fill="#edb791"/><rect x="50" y="280" width="300" height="200" fill="#efc6a7"/>'+
 '<rect x="50" y="80" width="300" height="600" fill="none" stroke="white" stroke-width="3"/>'+
 '<path d="M50 280H350M50 480H350" stroke="white" stroke-width="3"/>'+
 '<g fill="#476c73" font-family="system-ui,sans-serif" text-anchor="middle" font-size="12"><text x="200" y="53">紅隊半場</text><text x="200" y="716">藍隊半場</text><text x="200" y="32" font-size="11">9 m</text><text x="23" y="385" transform="rotate(-90 23 385)" font-size="11">18 m</text></g>'+
 '<g stroke="#16343c" stroke-width="3"><path d="M43 380H357"/><path d="M43 372v16M357 372v16" stroke-width="4"/></g>'+
 '<g fill="#a66e4a" font-family="system-ui,sans-serif" text-anchor="end" font-size="10"><text x="344" y="272">三公尺線</text><text x="344" y="497">三公尺線</text></g>'+
 '<g id="zones-layer"></g><g id="lesson-layer" pointer-events="none"></g><g id="marks-layer"></g><g id="players-layer"></g><g id="draft-layer" pointer-events="none"></g>';
}
export function playerMarkup(p,point,selected=false,ghost=false){
 if(!point)return '';
 const c=p.team==='blue'?'#2675df':'#ed6971',x=point.x*400,y=point.y*760;
 return '<g transform="translate('+x+' '+y+')" data-player="'+p.id+'" role="button" tabindex="0" aria-label="'+esc(p.label)+'；方向鍵移動，Delete 移回待放區" style="cursor:grab"'+(ghost?' opacity=".6"':'')+'>'+
 (selected?'<circle r="22" fill="none" stroke="#008e95" stroke-width="2" stroke-dasharray="4 3"/>':'')+
 '<circle r="17" fill="'+c+'" stroke="white" stroke-width="2" filter="url(#tokenShadow)"/>'+
 '<text y="1" fill="white" font-family="system-ui,sans-serif" font-weight="750" font-size="'+(p.role.length===1?15:shortName(p).length===3?11:12)+'" text-anchor="middle" dominant-baseline="central" pointer-events="none">'+shortName(p)+'</text></g>';
}
export function markMarkup(m){
 const pts=m.points;if(!pts.length)return '';
 const points=pts.map(p=>[p.x*400,p.y*760]);
 let out='<path d="M '+points.map(p=>p.join(' ')).join(' L ')+'" fill="none" stroke="'+m.color+'" stroke-width="'+m.width+'" stroke-linecap="round" stroke-linejoin="round"/>';
 if(m.kind==='arrow'&&points.length>1){
  const [a,b]=[points[points.length-2],points.at(-1)],ang=Math.atan2(b[1]-a[1],b[0]-a[0]),len=10+m.width;
  const q=[b,[b[0]-len*Math.cos(ang)+len*.45*Math.sin(ang),b[1]-len*Math.sin(ang)-len*.45*Math.cos(ang)],[b[0]-len*Math.cos(ang)-len*.45*Math.sin(ang),b[1]-len*Math.sin(ang)+len*.45*Math.cos(ang)]];
  out+='<polygon points="'+q.map(p=>p.join(',')).join(' ')+'" fill="'+m.color+'"/>';
 }return out;
}
export function drawBoard(svg,state,selected,zones=[],draft=null,ghost=null){
 svg.querySelector('#zones-layer').innerHTML=zones.map((z,i)=>'<g><rect x="'+z.x*400+'" y="'+z.y*760+'" width="'+z.w*400+'" height="'+z.h*760+'" rx="6" fill="'+['#178b90','#388cce','#a079ba'][i%3]+'" fill-opacity=".24" stroke="white" stroke-dasharray="4 4"/><text x="'+(z.x+z.w/2)*400+'" y="'+(z.y+z.h/2)*760+'" text-anchor="middle" fill="#16343c" font-family="system-ui,sans-serif" font-size="10">'+esc(z.t)+'</text></g>').join('');
 svg.querySelector('#marks-layer').innerHTML=state.marks.map(markMarkup).join('');
 svg.querySelector('#players-layer').innerHTML=PLAYERS.map(p=>playerMarkup(p,state.positions[p.id],selected===p.id)).join('')+
 (state.ball?'<g data-player="ball" role="button" tabindex="0" aria-label="排球；方向鍵移動，Delete 移回待放區" transform="translate('+state.ball.x*400+' '+state.ball.y*760+')" style="cursor:grab">'+(selected==='ball'?'<circle r="21" fill="none" stroke="#008e95" stroke-width="2" stroke-dasharray="4 3"/>':'')+volleyball(0,0)+'</g>':'');
 svg.querySelector('#draft-layer').innerHTML=(draft?markMarkup(draft):'')+(ghost?ghost.id==='ball'?'<g opacity=".6">'+volleyball(ghost.x*400,ghost.y*760)+'</g>':playerMarkup(PLAYERS.find(p=>p.id===ghost.id),ghost,false,true):'');
}
export async function boardPng(svg){
 const clone=svg.cloneNode(true);clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('width','800');clone.setAttribute('height','1520');
 clone.querySelector('#draft-layer').innerHTML='';
 clone.querySelectorAll('.marker-ring').forEach(ring=>ring.remove());
 if(clone.dataset.receiving)clone.querySelector(clone.dataset.receiving==='blue'?'text[y="53"]':'text[y="716"]')?.remove();
 const blob=new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'});
 const url=URL.createObjectURL(blob);try{
  const image=new Image();image.src=url;await image.decode();const c=document.createElement('canvas');c.width=800;c.height=1520;c.getContext('2d').drawImage(image,0,0);return await new Promise(resolve=>c.toBlob(resolve,'image/png'));
 }finally{URL.revokeObjectURL(url);}
}
export {tacticSvg} from './tactic-diagrams.js';
