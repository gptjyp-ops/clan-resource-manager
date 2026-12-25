import {useState} from 'react';

export const eliteWarClanId='f768d7c5332948cbb1f7ec5f';
const scoreboard='https://jy7130.synology.me:8444/';
const embeddingAllowed=import.meta.env.VITE_ELITE_WAR_EMBED==='true';

export default function EliteWarDashboard(){
 const [showBoard,setShowBoard]=useState(embeddingAllowed);
 return <section className="panel registration" aria-label="엘리트 클랜전 실시간 점수판" style={{marginBlock:'16px',overflow:'hidden'}}>
  <div className="panel-heading"><h2 style={{margin:0}}>클랜전 실시간 점수판</h2></div>
  <div style={{display:'grid',gap:12,padding:16}}>
   <p style={{margin:0}}>아군·상대 점수, 점수 격차, 상대 온라인 인원 및 접속 추이를 확인합니다.</p>
   {embeddingAllowed?<>
    <button type="button" className="capture-paste" onClick={()=>setShowBoard(v=>!v)} aria-expanded={showBoard}>{showBoard?'점수판 접기':'관리 화면에서 점수판 보기'}</button>
    {showBoard&&<iframe title="엘리트 클랜전 실시간 점수판" src={scoreboard} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin" loading="lazy" style={{width:'100%',height:'min(780px,80vh)',minHeight:420,border:0,display:'block'}}/>}
    <p style={{margin:0,fontSize:13}}>화면이 표시되지 않으면 아래 버튼으로 직접 열어주세요.</p>
   </>:<p role="status" style={{margin:0,fontSize:13}}>외부 점수판 서버의 삽입 허용 전까지 새 탭에서 실시간 현황을 확인할 수 있습니다.</p>}
   <a href={scoreboard} target="_blank" rel="noopener noreferrer" className="capture-paste" style={{display:'block',textAlign:'center',textDecoration:'none',padding:'12px'}}>실시간 점수판 열기 ↗</a>
  </div>
 </section>;
}
