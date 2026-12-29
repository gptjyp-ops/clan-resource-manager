import {useEffect,useState} from 'react';
import {currentEliteOpponents,eliteResourceWeekStart,ELITE_WEEK_MS} from './lib/elite-opponent-week';

type Member={nickname:string;role:string;power:string;league:string};
type Opponent={week:string;name:string;tag:string;server:number;serverRank:number;globalRank:number;tier:string;power:string;tech:string;members:string;online:number;join:string;weakest:string;growth:string;rankingSnapshot:string;detailSnapshot:string;source:string;rankingSource:string;summary:string;activityLabel?:string;growthWeeks?:number;snapshotPower?:string;snapshotTech?:string;notice?:string;roster:Member[]};

// Store only the current matchup; replace the list when the new opponent is confirmed.
// Expired snapshots never appear, even if a weekly source cleanup is delayed.
const opponents:Opponent[]=[{"week":"2026-12-29","name":"ON TOP","tag":"OT","server":49,"serverRank":1,"globalRank":245,"tier":"S++","power":"3.56Q","tech":"1.81%","members":"50/50","online":50,"activityLabel":"주간 활동","join":"승인제","weakest":"672M","growth":"+5.44Q","growthWeeks":5,"rankingSnapshot":"2026-12-28 15:00 KST","detailSnapshot":"2026-12-29 00:00 KST","snapshotPower":"7.09Q","snapshotTech":"47.5%","source":"https://forgemaster.pro/ko/live/clan.html#k=f100be148f330b57","rankingSource":"https://forgemaster.pro/ko/live/clan-rankings.html#w=49","summary":"게임 화면 기준 Clickxr 3.46Q로 클랜 전력의 약 97.2%를 차지합니다. 공개 집계 순위와 명단은 다른 시점의 수치입니다.","notice":"📢 엘리트 클랜 금주 클랜전 상대 분석\n\n🛡️ ON TOP [OT]\n\n■ 클랜 기본 정보\n- 소속 서버: 49서버\n- 서버 순위: 1위\n- 전체 순위: 245위\n- 클랜 등급: S++\n- 총전력: 3.56Q\n- 클랜 기술: 1.81%\n- 클랜원: 50/50명\n\n⚔️ 주요 전력\n- Clickxr: 3.46Q\n- IAMMINVICTUS: 44.5T\n- Tricia: 3.05T\n\n📊 상대 클랜 특징\n- 49서버 전투력 1위 클랜\n- Clickxr 한 명이 전체 전력의 약 97.2% 차지\n- 특정 상위 유저에게 전력이 집중된 클랜\n\n※ 12월 29일 게임 화면 기준이며, 순위는 12월 28일 집계 기준입니다.","roster":[{"nickname":"Clickxr","role":"지휘관","power":"6.89Q","league":"다이아몬드 III"},{"nickname":"ILR","role":"R4","power":"91.2T","league":"다이아몬드 II"},{"nickname":"IAMMINVICTUS","role":"R1","power":"89T","league":"다이아몬드 II"},{"nickname":"An0nym0us","role":"R4","power":"10.3T","league":"다이아몬드 II"},{"nickname":"Tricia","role":"R1","power":"6.07T","league":"다이아몬드 I"},{"nickname":"HarryHole","role":"R2","power":"787B","league":"다이아몬드 I"},{"nickname":"EvilPNelly","role":"R4","power":"473B","league":"다이아몬드 I"},{"nickname":"Vvsraul","role":"R4","power":"329B","league":"다이아몬드 I"},{"nickname":"NameChange","role":"R4","power":"274B","league":"다이아몬드 I"},{"nickname":"Critrush","role":"R4","power":"225B","league":"다이아몬드 I"},{"nickname":"CleetusWeedus","role":"R4","power":"202B","league":"다이아몬드 I"},{"nickname":"DeePee14","role":"R4","power":"196B","league":"플래티넘"},{"nickname":"Tac0killer","role":"R4","power":"179B","league":"다이아몬드 I"},{"nickname":"DodgyXDingo","role":"R1","power":"160B","league":"다이아몬드 I"},{"nickname":"RareAir","role":"R4","power":"133B","league":"다이아몬드 I"},{"nickname":"Dangout","role":"리더","power":"117B","league":"다이아몬드 I"},{"nickname":"DemotionalAmage","role":"R4","power":"75.4B","league":"플래티넘"},{"nickname":"Goldentallywack","role":"R4","power":"60.2B","league":"플래티넘"},{"nickname":"rkive","role":"R4","power":"54.9B","league":"다이아몬드 I"},{"nickname":"Saggybob69","role":"R4","power":"53.1B","league":"다이아몬드 I"},{"nickname":"Budter","role":"R4","power":"52.6B","league":"다이아몬드 I"},{"nickname":"xSharpHydrax","role":"R4","power":"48.3B","league":"플래티넘"},{"nickname":"Strangeman","role":"R4","power":"47.9B","league":"다이아몬드 I"},{"nickname":"HaywoodJablomi","role":"R4","power":"45.7B","league":"다이아몬드 I"},{"nickname":"WassaBoB","role":"R4","power":"41.1B","league":"다이아몬드 I"},{"nickname":"NinjaOfDeath","role":"R4","power":"39.7B","league":"플래티넘"},{"nickname":"Dukesup","role":"R4","power":"34.4B","league":"다이아몬드 I"},{"nickname":"HeHateMe","role":"R4","power":"29.1B","league":"다이아몬드 I"},{"nickname":"YourdadLikeMens","role":"R4","power":"28.6B","league":"플래티넘"},{"nickname":"Hydraturtle","role":"R4","power":"20.2B","league":"다이아몬드 I"},{"nickname":"Frab","role":"R4","power":"20B","league":"플래티넘"},{"nickname":"xPotato","role":"R4","power":"19.2B","league":"플래티넘"},{"nickname":"Chcck","role":"R4","power":"18.4B","league":"다이아몬드 I"},{"nickname":"UncutWand01","role":"대장","power":"16.4B","league":"플래티넘"},{"nickname":"Hanns02","role":"R4","power":"15.2B","league":"플래티넘"},{"nickname":"Zombifique","role":"R4","power":"14.2B","league":"다이아몬드 I"},{"nickname":"Daka8602","role":"R4","power":"10.8B","league":"언랭크"},{"nickname":"PriorRune","role":"R4","power":"8.32B","league":"다이아몬드 I"},{"nickname":"CamdenCrixis","role":"R4","power":"7.78B","league":"다이아몬드 I"},{"nickname":"Citrus290","role":"R4","power":"7.49B","league":"플래티넘"},{"nickname":"Demo7470","role":"R4","power":"7.05B","league":"플래티넘"},{"nickname":"xNihil","role":"R4","power":"4.91B","league":"플래티넘"},{"nickname":"PeakLeader","role":"R4","power":"3.67B","league":"골드"},{"nickname":"Koaki","role":"R4","power":"2.88B","league":"플래티넘"},{"nickname":"zLazyGuyz","role":"R4","power":"2.49B","league":"플래티넘"},{"nickname":"Bubblenugget","role":"R4","power":"2.03B","league":"플래티넘"},{"nickname":"TTDTE","role":"R4","power":"1.81B","league":"다이아몬드 I"},{"nickname":"SaIty","role":"R4","power":"1.54B","league":"플래티넘"},{"nickname":"xKLFN","role":"R4","power":"929M","league":"플래티넘"},{"nickname":"Kazgotfurred","role":"R4","power":"672M","league":"플래티넘"}]}];
function announcement(r:Opponent){
 if(r.notice)return r.notice;
 return ['📢 엘리트 클랜전 상대 정보','',r.name+' ['+r.tag+']','- 소속 서버: '+r.server+'서버','- 서버 전투력 순위: '+r.serverRank+'위','- 전체 서버 전투력 순위: '+r.globalRank+'위','- 클랜 등급: '+r.tier,'- 총 전투력: '+r.power,'- 클랜 기술: '+r.tech,'- 클랜원: '+r.members+'명','- '+(r.activityLabel||'당일 접속')+': '+r.online+'명','','🔥 전투력 상위 '+Math.min(5,r.roster.length)+'명',...r.roster.slice(0,5).map((m,i)=>(i+1)+'. '+m.nickname+' — '+m.power),'','📊 상대 클랜 특징','- '+r.summary,'- 최근 '+(r.growthWeeks||4)+'주간 전투력 '+r.growth,'','※ '+r.week+' 기준.'].join('\n');
}

export default function EliteOpponentInfo(){
 const [weekStart,setWeekStart]=useState(eliteResourceWeekStart);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  function sync(){
   clearTimeout(timer);
   const now=Date.now(),start=eliteResourceWeekStart(now);
   setWeekStart(start);
   timer=setTimeout(sync,Math.max(1,start+ELITE_WEEK_MS-now));
  }
  sync();
  window.addEventListener('focus',sync);
  document.addEventListener('visibilitychange',sync);
  return ()=>{clearTimeout(timer);window.removeEventListener('focus',sync);document.removeEventListener('visibilitychange',sync);};
 },[]);
 const current=currentEliteOpponents(opponents,weekStart);
 // Remount the panel at rollover so any copied text or expanded details expire too.
 return current.length?<OpponentPanel key={weekStart} opponents={current}/>:null;
}

function OpponentPanel({opponents}:{opponents:Opponent[]}){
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
  {opponents.map(r=><article className="eo-record" key={r.week+':'+r.tag} aria-label={r.week+' 상대 클랜 '+r.tag}>
   <p className="eo-date">{r.week} · 이번 주</p>
   <h3 className="eo-name">{r.name} [{r.tag}]</h3>
   <dl className="eo-stats">{[['서버 순위',r.server+'서버 '+r.serverRank+'위'],['전체 순위',r.globalRank+'위'],['전투력',r.power],['클랜 기술',r.tech],['등급',r.tier],['클랜원',r.members+'명'],[r.activityLabel||'당일 접속',r.online+'명'],[(r.growthWeeks||4)+'주 전력 변화',r.growth]].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
   <div className="eo-actions"><button type="button" className="eo-button" onClick={()=>void copy(r)}>공지문 복사</button><a href={r.source} target="_blank" rel="noopener noreferrer">원본 정보</a><a href={r.rankingSource} target="_blank" rel="noopener noreferrer">랭킹</a></div>
   <details className="eo-details"><summary>상대 클랜 상세 · {r.roster.length}명 명단</summary>
    <p>{r.summary}</p><p className="eo-note">가입 설정: {r.join} · 집계 최저 전투력: {r.weakest}</p>
    <p className="eo-note">전투력·기술·인원은 게임 화면 기준입니다. 랭킹 집계: {r.rankingSnapshot}. 상세 명단 집계: {r.detailSnapshot}. {r.snapshotPower&&r.snapshotTech?`상세 집계 당시 전력 ${r.snapshotPower}, 기술 ${r.snapshotTech}로 게임 화면과 차이가 있습니다. 명단 전투력과 주간 활동, 전력 변화는 상세 집계 기준입니다.`:'집계 시점에 따라 수치가 다를 수 있습니다.'}</p>
    <div className="eo-table" tabIndex={0} role="region" aria-label="상대 클랜원 전투력 표"><table><thead><tr><th scope="col">순번</th><th scope="col">닉네임</th><th scope="col">직책</th><th scope="col">전투력</th><th scope="col">리그</th></tr></thead><tbody>{r.roster.map((m,j)=><tr key={m.nickname}><td>{j+1}</td><th scope="row">{m.nickname}</th><td>{m.role}</td><td>{m.power}</td><td>{m.league}</td></tr>)}</tbody></table></div>
   </details>
  </article>)}
  {copyStatus&&<p role="status" className="eo-note">{copyStatus}</p>}
  {fallback&&<textarea aria-label="복사용 공지문" readOnly value={fallback} onFocus={e=>e.currentTarget.select()}/>}
 </section>;
}
