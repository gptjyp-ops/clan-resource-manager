import {useState} from 'react';

type Member={nickname:string;role:string;power:string;league:string};
type Opponent={week:string;name:string;tag:string;server:number;serverRank:number;globalRank:number;tier:string;power:string;tech:string;members:string;online:number;join:string;weakest:string;growth:string;rankingSnapshot:string;detailSnapshot:string;source:string;rankingSource:string;summary:string;roster:Member[]};

// Weekly opponent snapshots. Keep earlier entries when adding new records.
// This source contains public game information, not resource submissions or orders.
const opponents:Opponent[]=[
  {
    "week": "2026-12-22",
    "name": "yomp'd",
    "tag": "YOMP",
    "server": 19,
    "serverRank": 3,
    "globalRank": 99,
    "tier": "S++",
    "power": "22.2Q",
    "tech": "59.5%",
    "members": "50/50",
    "online": 38,
    "join": "가입 신청 승인",
    "weakest": "3.78B",
    "growth": "+19.1Q",
    "rankingSnapshot": "2026-12-21 18:00 UTC · 21.8Q · 48/50명",
    "detailSnapshot": "2026-12-22 00:00 UTC · 기술 53.8%",
    "source": "https://forgemaster.pro/ko/live/clan.html#k=0f71bf55f3fd31d9",
    "rankingSource": "https://forgemaster.pro/ko/live/clan-rankings.html",
    "summary": "1Q 이상 7명 · 합계 19.67Q · 전체 전투력의 약 88.6%",
    "roster": [
      {
        "nickname": "ScaryEagle",
        "role": "R1",
        "power": "6.07Q",
        "league": "다이아몬드 III"
      },
      {
        "nickname": "ODBABY",
        "role": "R1",
        "power": "4.37Q",
        "league": "다이아몬드 III"
      },
      {
        "nickname": "MelonX666",
        "role": "R5",
        "power": "3.7Q",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "TreGonzalez24",
        "role": "지휘관",
        "power": "1.63Q",
        "league": "다이아몬드 III"
      },
      {
        "nickname": "Jumbled",
        "role": "R1",
        "power": "1.52Q",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "yomp",
        "role": "R5",
        "power": "1.33Q",
        "league": "다이아몬드 III"
      },
      {
        "nickname": "iklebit",
        "role": "R2",
        "power": "1.05Q",
        "league": "다이아몬드 III"
      },
      {
        "nickname": "Tidex",
        "role": "R2",
        "power": "560T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Ragerx22",
        "role": "R2",
        "power": "349T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "B0aty",
        "role": "R2",
        "power": "290T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Autumnity",
        "role": "R2",
        "power": "236T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Jackiecigarette",
        "role": "R3",
        "power": "200T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Vanquish",
        "role": "R3",
        "power": "137T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Hipthegreat",
        "role": "R3",
        "power": "133T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "pickpickpick",
        "role": "R3",
        "power": "124T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "SwampAsss",
        "role": "R5",
        "power": "106T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Dixonus",
        "role": "R3",
        "power": "56.5T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "LordGreenZeal",
        "role": "R3",
        "power": "53.1T",
        "league": "플래티넘"
      },
      {
        "nickname": "Simpin",
        "role": "R3",
        "power": "43T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "PharmTaYeule",
        "role": "R4",
        "power": "41.2T",
        "league": "플래티넘"
      },
      {
        "nickname": "GoatUsopp66",
        "role": "R4",
        "power": "37.7T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Jjlj",
        "role": "R4",
        "power": "29T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "repawnTj",
        "role": "R4",
        "power": "21.6T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "FastFreddie",
        "role": "대장",
        "power": "17.6T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "SphincterInspec",
        "role": "R4",
        "power": "13.4T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "KingLegend",
        "role": "R4",
        "power": "8.27T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Wxzian",
        "role": "R4",
        "power": "6.65T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "KayleighMac",
        "role": "R4",
        "power": "5.54T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "ToasterofWisdom",
        "role": "R4",
        "power": "5.42T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "pHaZeND",
        "role": "R4",
        "power": "5.27T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Certifiedslider",
        "role": "R4",
        "power": "4.9T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "UncYomp",
        "role": "R4",
        "power": "4.71T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "C2",
        "role": "R4",
        "power": "4.32T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Potat26",
        "role": "R4",
        "power": "3.94T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "iPrice",
        "role": "R5",
        "power": "3.87T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Noobmageddon",
        "role": "R4",
        "power": "3.75T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Slimymaks",
        "role": "R4",
        "power": "3.68T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "SpyIce",
        "role": "R4",
        "power": "3.62T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Eggpizza",
        "role": "R4",
        "power": "3.53T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Spik3",
        "role": "R5",
        "power": "3.37T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Mrrabbit1917",
        "role": "R4",
        "power": "3.18T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "PoeTaeToey",
        "role": "R4",
        "power": "2.62T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "EgoHonker",
        "role": "R4",
        "power": "2.39T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "hellsvil",
        "role": "R5",
        "power": "1.9T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "LunarKnoll8008",
        "role": "R4",
        "power": "1.8T",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "MalachyRC",
        "role": "R4",
        "power": "1.58T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "OP1UMORTY",
        "role": "R5",
        "power": "1.36T",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "chickensgocluck",
        "role": "R4",
        "power": "753B",
        "league": "다이아몬드 II"
      },
      {
        "nickname": "Occamschainsaw",
        "role": "리더",
        "power": "341B",
        "league": "다이아몬드 I"
      },
      {
        "nickname": "Thehorse",
        "role": "R4",
        "power": "3.78B",
        "league": "플래티넘"
      }
    ]
  }
];
function announcement(r:Opponent){
 return ['📢 엘리트 클랜전 상대 정보','',r.name+' ['+r.tag+']','- 소속 서버: '+r.server+'서버','- 서버 전투력 순위: '+r.serverRank+'위','- 전체 서버 전투력 순위: '+r.globalRank+'위','- 클랜 등급: '+r.tier,'- 총 전투력: '+r.power,'- 클랜 기술: '+r.tech,'- 클랜원: '+r.members+'명','- 금일 접속 인원: '+r.online+'명','','🔥 전투력 상위 '+Math.min(5,r.roster.length)+'명',...r.roster.slice(0,5).map((m,i)=>(i+1)+'. '+m.nickname+' — '+m.power),'','📊 상대 클랜 특징','- '+r.summary,'- 최근 4주간 전투력 '+r.growth,'','※ '+r.week+' 게임 화면 및 ForgeMaster.Pro 공개 집계 기준.'].join('\n');
}

export default function EliteOpponentInfo(){
 const [copyStatus,setCopyStatus]=useState('');
 const [fallback,setFallback]=useState('');
 async function copy(r:Opponent){
  const notice=announcement(r);
  setFallback('');
  try{await navigator.clipboard.writeText(notice);setCopyStatus('공지문을 복사했습니다.');}
  catch{setFallback(notice);setCopyStatus('복사할 공지문을 선택하여 직접 복사해주세요.');}
 }
 return <section className="panel elite-opponents" aria-labelledby="elite-opponents-title">
  <style>{`
    .elite-opponents{padding:16px;display:grid;gap:12px}
    .elite-opponents h2{margin:0;font-size:1.18rem;color:#33241d}
    .elite-opponents .eo-record{border:1px solid #c6a27f;border-radius:12px;padding:12px;background:#fffdf8}
    .elite-opponents .eo-date{font-size:.82rem;color:#6e5949;margin:0}
    .elite-opponents .eo-name{font-weight:800;font-size:1.12rem;margin:2px 0 8px;overflow-wrap:anywhere}
    .elite-opponents .eo-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:0 0 12px}
    .elite-opponents .eo-stats div{background:#f7ead9;border-radius:8px;padding:7px 9px;min-width:0}
    .elite-opponents .eo-stats dt{color:#6e5949;font-size:.75rem}
    .elite-opponents .eo-stats dd{margin:2px 0 0;font-size:1rem;font-weight:800;color:#33241d;overflow-wrap:anywhere}
    .elite-opponents .eo-button{border:1px solid #a87850;background:#f1dfc0;color:#33241d;border-radius:8px;padding:10px 12px;min-height:44px;font-weight:700;cursor:pointer}
    .elite-opponents .eo-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    .elite-opponents .eo-details{margin-top:12px}
    .elite-opponents .eo-details summary{cursor:pointer;font-weight:750;padding:10px 0;color:#624521}
    .elite-opponents .eo-note{font-size:.82rem;color:#6e5949;line-height:1.6;margin:8px 0}
    .elite-opponents .eo-table{overflow:auto;max-height:440px;border:1px solid #dac2a7;border-radius:8px}
    .elite-opponents .eo-table table{border-collapse:collapse;width:100%;font-size:.82rem;text-align:left;white-space:nowrap}
    .elite-opponents .eo-table th,.elite-opponents .eo-table td{padding:8px;border-bottom:1px solid #e6d5c0;color:#33241d}
    .elite-opponents .eo-table thead th{position:sticky;top:0;background:#ead1a9;z-index:1}
    .elite-opponents textarea{width:100%;min-height:150px;background:white;color:#33241d;border:1px solid #95684b;border-radius:8px;padding:8px}
    .elite-opponents a{color:#67451e;text-decoration:underline;text-underline-offset:2px}
    @media(min-width:720px){.elite-opponents .eo-stats{grid-template-columns:repeat(4,minmax(0,1fr))}}
  `}</style>
  <h2 id="elite-opponents-title">⚔️ 엘리트 클랜전 상대 정보</h2>
  {opponents.map((r,i)=><article className="eo-record" key={r.week+':'+r.tag} aria-label={r.week+' 상대 클랜 '+r.tag}>
   <p className="eo-date">{r.week} {i===0?'· 이번 주':''}</p>
   <h3 className="eo-name">{r.name} [{r.tag}]</h3>
   <dl className="eo-stats">{[['서버 순위',r.server+'서버 '+r.serverRank+'위'],['전체 순위',r.globalRank+'위'],['전투력',r.power],['클랜 기술',r.tech],['등급',r.tier],['클랜원',r.members+'명'],['당일 접속',r.online+'명'],['4주 전력 변화',r.growth]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
   <div className="eo-actions"><button type="button" className="eo-button" onClick={()=>void copy(r)}>공지문 복사</button><a href={r.source} target="_blank" rel="noopener noreferrer">원본 정보</a><a href={r.rankingSource} target="_blank" rel="noopener noreferrer">랭킹</a></div>
   <details className="eo-details"><summary>상대 클랜 상세 · {r.roster.length}명 명단</summary>
    <p>{r.summary}</p><p className="eo-note">가입 설정: {r.join} · 최저 전투력: {r.weakest}</p>
    <p className="eo-note">전투력·기술·인원은 게임 화면 기준입니다. 랭킹 집계: {r.rankingSnapshot}. 원본 상세 집계: {r.detailSnapshot}. 집계 시점에 따라 수치가 다를 수 있습니다.</p>
    <div className="eo-table" tabIndex={0} role="region" aria-label="상대 클랜원 전투력 표"><table><thead><tr><th scope="col">순번</th><th scope="col">닉네임</th><th scope="col">직책</th><th scope="col">전투력</th><th scope="col">리그</th></tr></thead><tbody>{r.roster.map((m,j)=><tr key={m.nickname}><td>{j+1}</td><th scope="row">{m.nickname}</th><td>{m.role}</td><td>{m.power}</td><td>{m.league}</td></tr>)}</tbody></table></div>
   </details>
  </article>)}
  {copyStatus&&<p role="status" className="eo-note">{copyStatus}</p>}
  {fallback&&<textarea aria-label="복사용 공지문" readOnly value={fallback} onFocus={e=>e.currentTarget.select()}/>}
 </section>;
}
