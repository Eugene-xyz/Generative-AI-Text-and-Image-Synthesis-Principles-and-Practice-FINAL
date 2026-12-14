import {PLAYERS,freshBoard,shortName} from '../modules/board-model.js';
import {SERVE_ORIGINS,TARGETS} from '../modules/analysis-model.js';

// These are authored exercises, not measured match positions. Every point is [x, depth]
// in metres, facing the net from the receiving side. Depth is negative across the net.
const base={S:[6.05,1.25],MB1:[3.85,1.05],OP:[8,1.8],OH1:[1.55,5.6],L:[4.5,6.15],OH2:[7.45,5.6]};
const three=['OH1','L','OH2'];
export const LESSONS=[
  {
    id:'seam',level:'入門',title:'兩人中間的球，誰接？',skill:'交界球與喊聲',
    origin:'left',target:'seam',landing:[3.05,5.8],receivers:['OH1','OH2','L'],
    start:{OH1:[1.15,5.8],OH2:[4.95,5.8],L:[7.75,6.1]},
    reference:{OH1:[2.05,5.3],OH2:[4.65,6.05],L:[7.55,5.65]},
    situation:'球朝 OH1 和 OH2 中間飛來，兩人都在等對方先喊。L 在右側接發。',
    tasks:['拖動兩位主攻，讓其中一人更方便處理交界球。','決定誰先喊「我來」，另一人往哪裡讓位。'],
    hint:'如果兩人都能接，先約定誰優先。再想想球比預期更短時，誰能先向前移動。',
    answer:['本例讓 OH1 稍往中間、往前站，約定由 OH1 優先喊「我來」。OH2 留出接球路線，準備接應偏後的球。','L 顧右側，和 OH2 再約定第二條交界。若 OH2 更早看清球路，也可以交換優先順序。'],
    question:'比較 OH1、OH2 的位置與接球分工，給我一組交界球喊聲及補位練習。',
    sources:['receiveCalls','receiveSeams']
  },
  {
    id:'short',level:'入門',title:'短球落在前面',skill:'辨識深淺與補位',
    origin:'right',target:'short',landing:[2.15,2.55],receivers:three,
    start:{OH1:[1.45,6.75],L:[4.45,6.65],OH2:[7.45,6.5]},
    reference:{OH1:[1.8,3.85],L:[4.05,5.95],OH2:[7.35,5.8]},
    situation:'上一球壓到底線，這一球卻往我方左前、三公尺線內落下。',
    tasks:['把最適合接短球的人往前移，和隊友錯開深度。','留一人照顧左後方，再想像對手下一球改發深球。'],
    hint:'短球需要及早辨識。有人喊「短」提醒時，接球者仍要喊「我來」確認接手。',
    answer:['這次讓 OH1 前移，主動喊聲接左前短球。L 稍偏左並保持深度，OH2 留在右側。','若隊伍改約定由 MB1 協助很短的球，要先說清楚交接範圍，也要考慮 MB1 接完球後的進攻準備。'],
    question:'請說明 OH1 和 L 如何協調左前短球與身後深球，再安排一個短深交替練習。',
    sources:['receiveSystems','receiveSeams','receiveCalls']
  },
  {
    id:'three',level:'基礎',title:'三人怎麼分接發區？',skill:'兩條交界與邊線',
    origin:'middle',target:'deep',landing:[7.8,8.05],receivers:three,
    start:{OH1:[1.9,5.65],L:[3.4,5.6],OH2:[5.65,5.7]},
    reference:{OH1:[1.45,5.45],L:[4.65,6.05],OH2:[7.25,6.75]},
    situation:'OH1、L 和 OH2 的接發陣形整體偏左，對手把球發向我方右後方。',
    tasks:['重新安排三位接發者，兼顧兩條邊線和中間。','分別說出左、中及中、右交界的優先接球者。'],
    hint:'先找兩位相鄰接球者之間的空間。再檢查右側有人移動後，誰能支援他原本的區域。',
    answer:['這次由 OH2 往右後方準備，L 回到中間，OH1 留意左側和較短的球。三人的間距可依移動能力調整。','例如約定左側交界由 L 優先，右側交界由 OH2 優先。每球仍要喊聲，並確認一傳要送往哪裡。'],
    question:'請分別討論 OH1 與 L、L 與 OH2 的交界責任，並指出右後深球要怎麼支援。',
    sources:['receiveSystems','receiveSeams','receiveTransition']
  },
  {
    id:'support',level:'基礎',title:'幫隊友縮小接球範圍',skill:'按接球能力分工',
    origin:'left',target:'seam',landing:[5.9,5.25],receivers:three,
    start:{OH1:[1.1,5.9],L:[3.3,6.1],OH2:[7.75,5.5]},
    reference:{OH1:[2.05,5.6],L:[5.1,6.25],OH2:[7.65,5.15]},
    situation:'這次練習假設 OH2 正面接球穩定，但往左移動時容易失去平衡。來球瞄準 L 和 OH2 之間。',
    tasks:['縮小 OH2 要往左追的範圍，保留他能穩定處理的球。','檢查 L 移動後，OH1 如何支援中間。'],
    hint:'移動一人會改變相鄰的交界。重新安排優先權時，別忘了最外側的邊線球。',
    answer:['本例讓 L 往右靠近交界，優先處理 OH2 左邊的球。OH2 仍負責正面與右側，避免兩人同時伸手。','OH1 略往中間靠，與 L 說好左側分界。若 OH1 因此很難兼顧左邊線，就縮小調整幅度。'],
    question:'在不放棄左右邊線的前提下，OH1、L、OH2 可以怎麼協調，減少 OH2 向左追球的負擔？',
    sources:['receiveSystems','receiveScouting','receiveCalls']
  },
  {
    id:'setter',level:'進階',title:'留一條路給舉球員',skill:'一傳目標與進攻銜接',
    origin:'right',target:'seam',landing:[6.05,5.85],receivers:three,
    start:{S:[6.65,4.45],L:[4.4,5.85],OH2:[7.55,5.85]},
    reference:{S:[6.15,1.55],L:[4.8,5.75],OH2:[7.35,5.2]},
    situation:'S 從右側往網前移動，球正飛向 L 與 OH2 的交界。隊上希望由 S 處理第二球。',
    tasks:['移動 S 到預期舉球區，想像途中如何避開接球者。','約定交界球由誰接，以及 S 被迫接第一球時誰處理第二球。'],
    hint:'先確定一傳目標，再看 S 的移動路線。可以用畫筆試畫，分析時把你的想法寫進分工補充。',
    answer:['本例讓 S 往網前偏右的舉球區移動，L 優先喊交界球，OH2 留出空間並準備接應。實際一傳偏離時，S 要跟著球調整。','若 S 接了第一球，先約定由另一位隊友接手第二球，例如由 OP 喊聲補舉。這裡的舉球區是練習目標，沒有固定座標要求。'],
    question:'依目前位置討論 S、L、OH2 的交接，並說明 S 被迫接第一球時的第二球備案。不要假設你看到了我畫的路線。',
    sources:['receiveSystems','receiveTransition','receiveCalls','rules']
  },
  {
    id:'targeted',level:'進階',title:'對手連續追發同一人',skill:'讀取傾向與調整風險',
    origin:'middle',target:'deep',landing:[1.1,8.05],receivers:three,
    start:{OH1:[1.55,4.5],L:[4.8,5.45],OH2:[7.45,5.7]},
    reference:{OH1:[1.55,6.75],L:[3.85,5.15],OH2:[7.05,5.85]},
    situation:'對方連續三球都發向 OH1 身後的左後區。這球也往那裡飛，下一球仍可能變短或換邊。',
    tasks:['優先處理眼前的左後深球，保留一人支援短球。','設想下一球改發右側，檢查你的配置是否仍能調整。'],
    hint:'分開想這一球和下一球。記下發球者的落點與深淺，別因為連續幾球相同就全隊往同一邊擠。',
    answer:['這球讓 OH1 調深，L 向左靠一些、保留向前的空間，OH2 繼續顧右側。先喊出深球和接球者。','下一輪交替練左後、左前與右側。記錄誰喊聲、誰接球及一傳是否讓 S 能接續，再調整起始深度。'],
    question:'請給 OH1、L、OH2 一個對付連續追發的調整方案，再說明下一球改短或換邊時的取捨。',
    sources:['receiveScouting','receiveSeams','receiveSystems']
  }
];

export function pointFor(team,[x,d]){
  const dir=team==='blue'?1:-1;
  return {x:(200+dir*(x-4.5)*300/9)/400,y:(380+dir*d*300/9)/760};
}
export function servePath(lesson,team){
  const x={left:1.1,middle:4.5,right:7.9}[lesson.origin], start=[x,-9.95];
  const end=lesson.landing;
  return {from:pointFor(team,start),to:pointFor(team,end),
    ball:pointFor(team,[x+(end[0]-x)*7.95/(end[1]+9.95),-2])};
}
export function lessonBoard(lesson,team,reference=false){
  const board=freshBoard(),positions={...base,...lesson.start,...(reference?lesson.reference:{})};
  const route=servePath(lesson,team);
  for(const p of PLAYERS){
    if(p.team===team&&positions[shortName(p)])board.positions[p.id]=pointFor(team,positions[shortName(p)]);
    if(p.team!==team&&p.role==='OP')board.positions[p.id]=route.from;
  }
  board.ball=route.ball;
  return board;
}
export function lessonDraft(lesson,team){
  const receivers=PLAYERS.filter(p=>p.team===team&&lesson.receivers.includes(shortName(p))).map(p=>p.id);
  const [x,depth]=lesson.landing;
  const notes='接發練習「'+lesson.title+'」。'+lesson.situation+' 面向球網，題目預期落點約在距我方左邊線 '+x+' 公尺、距網 '+depth+' 公尺處。這是練習假設，並非排球圖示的即時位置。以上是起始情境，請依最新座標與勾選分工分析。未提供輪轉順序。';
  const question=lesson.question+' 請用快照中的球員代號（如 OH1、OH2、L）指出相關隊員。';
  return {context:{team,scope:'full',moment:'flight',serveOrigin:lesson.origin,target:lesson.target,receivers,notes},question};
}
export const serveDescription=lesson=>SERVE_ORIGINS[lesson.origin].split('我方視角').at(-1)+'發球 · '+TARGETS[lesson.target];
