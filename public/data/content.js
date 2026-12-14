import {TACTICS} from './tactics.js';
export {TACTICS};
export const SOURCES = {
  receiveSystems:{label:'FIVB｜接發陣形與進攻銜接（頁 10–12）',url:'https://www.fivb.com/wp-content/uploads/2024/03/FIVB_DEV_Top_Volley_Manual_eng.pdf#page=10'},
  receiveCalls:{label:'USA Volleyball｜接發喊聲與溝通',url:'https://usavolleyball.org/resource/silence-is-not-always-golden/'},
  receiveSeams:{label:'USA Volleyball｜預判與交界球責任',url:'https://usavolleyball.org/resource/5-/'},
  receiveScouting:{label:'USA Volleyball｜觀察發球與接球傾向',url:'https://usavolleyball.org/resource/opponent-analysis-and-scouting-reports/'},
  receiveTransition:{label:'USA Volleyball｜一傳目標與組織進攻',url:'https://usavolleyball.org/resource/you-win-with-serve-reception-not-passing/'},
  combinations:{label:'FIVB｜組合進攻教練手冊（頁 56）',url:'https://www.fivb.com/wp-content/uploads/2024/03/Coaches_Manual_Level_II_EN.pdf'},
  cross:{label:'Montana Juniors｜X Play',url:'https://www.montanajuniorsvbc.com/volleyball-terms.html'},
  crossChinese:{label:'大學排球教材｜交叉戰術範例',url:'https://tjxy.cxtc.edu.cn/__local/E/35/41/828B4ABCE5654CC757424F3D68C_6B76D3BF_5B0E55.pdf'},
  tandem:{label:'AOC｜Tandem 術語',url:'https://aoc.setupwp.io/basic-volleyball-rules-and-terminology/'},
  slide:{label:'Jim Stone／AOC｜背飛移動區域',url:'https://aoc.setupwp.io/optimizing-the-slide/'},
  roll:{label:'Volleyball Canada｜Roll shot',url:'https://volleyball.ca/uploads/Development/Coach/Skills/One_page_desc./ADV_DEV/EN/Hitting_-_The_Roll_Shot_for_e_module.pdf'},
  quick:{label:'廣島雷霆｜排球進攻入門',url:'https://www.hiroshima-thunders.com/game/guide/02/index.html'},
  attack:{label:'Waikato 排球協會｜攻擊教學',url:'https://www.volleyballwaikato.org.nz/attacking'},
  names:{label:'Gold Medal Squared｜戰術名稱與節奏',url:'https://www.goldmedalsquared.com/post/volleyball-attack-names'},
  defense:{label:'USA Volleyball｜團隊防守',url:'https://usavolleyball.org/resource/defense/'},
  read:{label:'USA Volleyball｜閱讀攻擊手',url:'https://usavolleyball.org/resource/so-you-want-to-be-a-great-defender-learn-to-read-the-hitt/'},
  tooling:{label:'USA Volleyball｜打手出界',url:'https://usavolleyball.org/resource/tips-for-tooling-the-block/'},
  roles:{label:'姬路 Victorina｜位置介紹',url:'https://www.victorina-vc.jp/enjoy-volleyball/positioning/'},
  rules:{label:'FIVB｜2025–2028 排球規則',url:'https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf'}
};
export const ROLE_INFO = [
 {id:'S',name:'舉球員',english:'Setter',lead:'把一傳變成隊友能進攻的球。',tips:['先觀察一傳，提早移動到球下方，穩定出手。','依攻擊手位置、節奏與對方攔網選擇傳球目標。','舉球後回到防守或攻擊保護位置，也要和隊友溝通。'],question:'當一傳離網時，舉球員應該怎麼處理？',sources:['roles','attack']},
 {id:'OH',name:'主攻手',english:'Outside hitter',lead:'連接接發、防守與兩翼進攻。',tips:['接發時先確認責任範圍及與隊友之間的球。','完成接發後，及時退開取得助跑空間。','閱讀對方攔網，選擇長攻、變線或變化攻擊。'],question:'接完一傳後，主攻手要怎麼準備進攻？',sources:['roles','attack']},
 {id:'OP',name:'舉球對角／接應',english:'Opposite',lead:'在舉球員的對角輪轉，支援右側進攻與攔網。',tips:['依輪轉及隊伍安排準備前排或後排進攻。','前排時常需面對對方左側主攻，與攔中配合攔網。','仍有防守與保護責任；接發分工依隊伍配置決定。'],question:'接應在前排與後排的任務有什麼不同？',sources:['roles','defense']},
 {id:'MB',name:'攔中／快攻手',english:'Middle blocker',lead:'用快攻牽制攔網，並協助封住對方的攻擊。',tips:['觀察一傳與舉球員，提早準備快攻助跑。','攔網時閱讀對方舉球，再向兩翼移動配合。','完成攔網後快速轉換，重新成為可舉球的攻擊點。'],question:'攔中要如何抓 A 快的助跑與起跳時間？',sources:['roles','attack']},
 {id:'L',name:'自由球員',english:'Libero',lead:'透過接發、後排防守與溝通，穩住球隊第一下。',tips:['依球隊接發配置與發球方向調整，先約定交界球分工。','可替換後排球員；不可攔網或企圖攔網。FIVB 規則下不可發球。','不得完成整顆高於網頂的攻擊；前區高手手指傳球會限制隊友的網上攻擊。'],question:'三人接發時，兩個人中間的球該由誰接？',sources:['roles','rules','defense']}
];
export const DEFENSE_TOPICS=[
 {id:'receive',name:'接發站位',lead:'先把責任範圍說清楚，再隨球調整。',tips:['先確認兩人或三人接發，以及誰優先處理交界球。','觀察發球者與球的飛行，再移動，不把站位當作固定座標。','以穩定一傳為目標，提早喊聲；接完後接續進攻準備。'],question:'三人接發，中間的球常沒有人接，怎麼分工？',sources:['defense','roles'],zones:[{x:.125,y:.66,w:.25,h:.235,t:'左側接發'},{x:.375,y:.66,w:.25,h:.235,t:'中間接發'},{x:.625,y:.66,w:.25,h:.235,t:'右側接發'}]},
 {id:'line',name:'邊線防守',lead:'先確認攔網封哪裡，再補上看得到球的區域。',tips:['和前排約定封直線或斜線，後排依約定補位。','站在能看見攻擊手與球的位置，避免完全躲進攔網影子。','防守區域會跟著對方攻擊點改變，兼顧短球與深球。'],question:'對方從四號位攻擊，後排邊線要怎麼守？',sources:['defense','read'],zones:[{x:.125,y:.68,w:.22,h:.215,t:'邊線深球'},{x:.125,y:.52,w:.22,h:.15,t:'短球保護'}]},
 {id:'cross',name:'斜線防守',lead:'用攔網與後排分工，一起縮小對方的攻擊空間。',tips:['先確認攻擊者位置與攔網手勢，判斷斜線可能落點。','看攻擊者肩膀、助跑與出手方向，隨球調整。','約定中間縫隙由誰優先，避免兩人互相等待。'],question:'攔網封直線時，斜線區域要怎麼分工？',sources:['defense','read'],zones:[{x:.37,y:.67,w:.25,h:.225,t:'中間縫隙'},{x:.63,y:.62,w:.245,h:.275,t:'斜線深球'}]},
 {id:'tip',name:'吊球保護',lead:'閱讀攻擊手減速與手型，提早辨認短球。',tips:['保持重心可移動，避免只準備接強攻。','先分清誰負責攔網後方的短球，誰保護深區。','看到減速或輕觸球時，及時向前移動並喊聲。'],question:'對方常把球吊在攔網後面，我該怎麼準備？',sources:['read','defense'],zones:[{x:.25,y:.52,w:.5,h:.145,t:'網後短球範例'}]},
 {id:'block',name:'攔網配合',lead:'攔網與後排防守是一組共同的分工。',tips:['邊攔先確認位置，攔中再靠攏，減少手臂之間的縫隙。','用簡單喊聲確認封鎖方向，後排補上剩餘區域。','觸球後快速準備下一個動作；依實際球路持續調整。'],question:'雙人攔網留下縫隙時，後排怎麼補位？',sources:['defense','read'],zones:[{x:.2,y:.51,w:.3,h:.1,t:'攔網範例'},{x:.44,y:.68,w:.27,h:.215,t:'縫隙防守'}]},
 {id:'cover',name:'攻擊保護',lead:'我方攻擊時，也要準備接回被攔下的球。',tips:['依攻擊位置建立近、遠兩層保護，避免所有人都看球。','近距離保護者降低重心，其他人負責較遠的反彈球。','攻擊後立即回到防守或轉換位置，接續下一球。'],question:'主攻手準備扣球時，其他人應該站在哪裡？',sources:['defense','attack'],zones:[{x:.15,y:.52,w:.3,h:.15,t:'近層保護'},{x:.25,y:.7,w:.5,h:.19,t:'遠層保護'}]}
];
export const CATEGORIES=[...new Set(TACTICS.map(t=>t.category))];
export const NAMING_NOTE='名稱、距離與節奏可依球隊約定；圖解用於理解，不代表唯一標準。';
export function findTopic(kind,id){return kind==='position'?ROLE_INFO.find(r=>r.id===id):DEFENSE_TOPICS.find(r=>r.id===id);}

