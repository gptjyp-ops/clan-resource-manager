import {useEffect,useRef,useState} from 'react';
import {CalendarDays,ChevronDown,Download} from 'lucide-react';
import PhotoPreview from './PhotoPreview';
import {getLanguage,t,useLanguage} from './lib/i18n';
import {clanAction} from './lib/api';

const days=[
 {day:1,points:1,tasks:['장비 제작','스킬','던전']},
 {day:2,points:2,tasks:['대장간','탈것','기술 트리']},
 {day:3,points:2,tasks:['장비 제작','스킬','펫']},
 {day:4,points:2,tasks:['대장간','탈것','던전']},
 {day:5,points:2,tasks:['장비 제작','펫','기술 트리']},
 {day:6,points:4,tasks:['라이벌전','전면전']},
];
export default function WarSchedule({clanId,canCopyPlans=false}:{clanId?:string;canCopyPlans?:boolean}){
 useLanguage();
 const [copyFeedback,setCopyFeedback]=useState('');
 const [copiedMessage,setCopiedMessage]=useState('');
 const copyAttempt=useRef(0);
 useEffect(()=>{if(!copiedMessage)return;const timer=window.setTimeout(()=>{setCopiedMessage('');setCopyFeedback('');},3000);return()=>window.clearTimeout(timer);},[copiedMessage]);
 const [manualCopy,setManualCopy]=useState('');
 const [authorizedClan,setAuthorizedClan]=useState('');
 const [pendingNotice,setPendingNotice]=useState('');
 const [adminPassword,setAdminPassword]=useState('');
 const [authBusy,setAuthBusy]=useState(false);
 const [authError,setAuthError]=useState('');
 const allowed=canCopyPlans||(!!clanId&&authorizedClan===clanId);
 function selectPlan(message:string){
  if(allowed){void copyPlan(message);return;}
  setPendingNotice(message);setAuthError('');setCopyFeedback('');setManualCopy('');
 }
 async function authorizeCopy(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(authBusy||!clanId||!adminPassword)return;
  setAuthBusy(true);setAuthError('');
  try{
   const reply=await clanAction('adminLogin',{clanId,password:adminPassword});
   if(reply.clan?.id!==clanId||!reply.adminToken)throw Error('클랜장 인증에 실패했습니다.');
   setAuthorizedClan(clanId);
   setCopyFeedback('클랜장 인증 완료. 선택한 작전의 복사 버튼을 눌러주세요.');
  }catch{setAuthError('클랜장 인증에 실패했습니다. 비밀번호 또는 연결 상태를 확인해주세요.');}
  finally{setAdminPassword('');setAuthBusy(false);}
 }

 async function copyPlan(message:string){
  const attempt=++copyAttempt.current;
  setCopyFeedback('');
  setManualCopy('');
  setCopiedMessage('');
  const success=()=>{if(attempt!==copyAttempt.current)return;setCopiedMessage(message);setCopyFeedback(getLanguage()==='en'?'Copied. Paste into KakaoTalk.':'복사 완료! 카카오톡에 붙여넣으세요.');};
  try{
   if(!navigator.clipboard?.writeText)throw Error('Clipboard API unavailable');
   await navigator.clipboard.writeText(message);
   success();
   return;
  }catch{
   // Fallback for webviews where Clipboard API is unavailable or denied.
   const field=document.createElement('textarea');
   field.value=message;
   field.readOnly=true;
   field.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px;pointer-events:none;';
   const previous=document.activeElement;
   document.body.appendChild(field);
   let copied=false;
   try{
    field.focus();
    field.select();
    field.setSelectionRange(0,message.length);
    copied=document.execCommand('copy');
   }catch{ /* Keep the visible manual-copy fallback. */ }
   finally{field.remove();if(previous instanceof HTMLElement)previous.focus();}
   if(copied)success();else if(attempt===copyAttempt.current){setManualCopy(message);setCopyFeedback(getLanguage()==='en'?'Copy failed. Please retry.':'자동 복사에 실패했습니다. 다시 복사해주세요.');}
  }
 }
 if(clanId==='02df2b6670884e209ab6bc4d'){
  const guide=import.meta.env.BASE_URL+'images/seapearl-clan-guide.webp';
  return <details className="war-schedule" open>
   <summary><CalendarDays size={21} aria-hidden="true"/><span><strong>SeaPearl[TLQKF] · {t('클랜 운영 안내')}</strong><small>{t('클랜전 운영 기준 · 이미지를 누르면 확대됩니다.')}</small></span><ChevronDown className="schedule-chevron" size={20} aria-hidden="true"/></summary>
   <div className="war-schedule-body"><PhotoPreview src={guide} alt={'SeaPearl[TLQKF] · '+t('클랜 운영 안내')}/><a className="schedule-download" href={guide} download="SeaPearl-TLQKF-clan-guide.webp"><Download size={16} aria-hidden="true"/>{t('안내 이미지 다운로드')}</a></div>
  </details>;
 }

 const potato=clanId==='ea36f0150d9e407d9f4329f2';
 const posterFile=potato?'potato-war-plans-v5.png':'clan-war-schedule.png';
 const src=import.meta.env.BASE_URL+'images/'+posterFile;
 const targets=[{"label":"작전 1 · 갓 튀긴 감튀","en":"Plan 1 · Fresh Fry Rush","summary":"초반 집중 · 1·3일차 승리 + 라이벌전 승리","english":"Early Push · Win days 1 and 3 + win the rival battle","days":[1,3,6],"color":"#7debc1","notice":"1일차에 선빵, 3일차에 한 방!\n라이벌전까지 잡으면 작전 성공.\n기억할 건 딱 셋. 1일차, 3일차, 라이벌전!"},{"label":"작전 2 · 더블 해시브라운","en":"Plan 2 · Double Hash Browns","summary":"분산 공략 · 1·5일차 승리 + 라이벌전 승리","english":"Split Push · Win days 1 and 5 + win the rival battle","days":[1,5,6],"color":"#ffd78c","notice":"1일차에 바삭, 5일차에 한 번 더!\n라이벌전까지 잡으면 작전 성공.\n첫날과 끝날을 잡자. 1일차, 5일차, 라이벌전!"},{"label":"작전 3 · 쿼드 감자버거","en":"Plan 3 · Quad Potato Burger","summary":"4승 공략 · 1·3·4·5일차 승리","english":"Four Wins · Win days 1, 3, 4 and 5","days":[1,3,4,5],"color":"#e0c3ff","notice":"승리 네 장을 쌓아 쿼드 버거 완성!\n1일차에 하나, 3·4·5일차에 세 장 연속.\n딱 네 번 이기자. 1·3·4·5일차!"}];
 return <details className="war-schedule" open>
  <summary><CalendarDays size={21} aria-hidden="true"/><span><strong>{t('클랜전 일차별 일정')}</strong><small>{t('1~6일차 항목과 승점 확인')}</small></span><ChevronDown className="schedule-chevron" size={20} aria-hidden="true"/></summary>
  <div className="war-schedule-body">
   {potato&&<>
    <ul style={{display:'grid',gap:6}}>{targets.map(target=>{
     const name=getLanguage()==='en'?target.en:target.label;
     const summary=getLanguage()==='en'?target.english:target.summary;
     const message=`${getLanguage()==='en'?'Plan name':'작전명'} : ${name.split(' · ')[1]}\n${getLanguage()==='en'?summary:target.notice}`;
     const copied=allowed&&copiedMessage===message;
     return <li key={target.label}>
      <button type="button" onClick={()=>selectPlan(message)}
       title={allowed?'작전 공지 복사':'클랜장 인증 후 복사'} style={{background:'transparent',border:0,padding:0,minHeight:44,color:target.color,textAlign:'left',width:'100%',cursor:'pointer'}}>
       <strong>{name}</strong> <small role="status" style={{color:copied?'#86efac':'inherit',fontSize:12,fontWeight:copied?700:400,opacity:copied?1:.85,background:copied?'#14532d':'transparent',borderRadius:4,padding:copied?'3px 6px':0}}>{copied?(getLanguage()==='en'?'✓ Copied':'✓ 복사 완료'):allowed?(getLanguage()==='en'?'Copy':'복사'):(getLanguage()==='en'?'Admin only':'클랜장 전용')}</small><br/>{summary}
      </button>
     </li>;
    })}</ul>
    {pendingNotice&&!allowed&&<form onSubmit={authorizeCopy} style={{display:'grid',gap:8,padding:12,border:'1px solid currentColor',borderRadius:8}}>
     <strong>작전 공지 복사 · 클랜장 인증</strong>
     <label>클랜장 비밀번호<input type="password" autoComplete="current-password" required value={adminPassword} disabled={authBusy} onChange={event=>setAdminPassword(event.currentTarget.value)}/></label>
     <button type="submit" disabled={authBusy||!adminPassword}>{authBusy?'인증 중…':'클랜장 인증'}</button>
     <button type="button" disabled={authBusy} onClick={()=>{setPendingNotice('');setAdminPassword('');setAuthError('');}}>취소</button>
     {authError&&<p role="alert">{authError}</p>}
    </form>}
    {pendingNotice&&allowed&&<button type="button" onClick={()=>{void copyPlan(pendingNotice);setPendingNotice('');}}>선택한 작전 공지 복사</button>}
    {copyFeedback&&<p role="status">{copyFeedback}</p>}
    {manualCopy&&<label>
     {getLanguage()==='en'?'Select and copy this message.':'아래 문구를 선택해 복사하세요.'}
     <button type="button" onClick={()=>void copyPlan(manualCopy)}>다시 복사</button>
     <textarea readOnly value={manualCopy} rows={4} autoFocus onFocus={event=>event.currentTarget.select()}/>
    </label>}
   </>}
   <ol className="schedule-text" aria-label={t('일차별 항목과 승점')}>{days.map(({day,points,tasks})=>{
    const dayTargets=potato?targets.filter(target=>target.days.includes(day)):[];
    return <li key={day}>
    <div className="schedule-day-heading"><strong>{getLanguage()==='en'?'DAY '+day:day+t('일차')}</strong><span className="schedule-points">{t('승점')} {points}</span></div>
    {dayTargets.length>0&&<div
     role="img"
     aria-label={dayTargets.map(target=>getLanguage()==='en'?target.en:target.label).join(', ')}
     style={{display:'grid',gridTemplateColumns:'repeat(3, minmax(0, 56px))',gap:8,margin:'8px 0 12px'}}
    >
     {targets.map((target,index)=>target.days.includes(day)&&<span
      key={target.label}
      aria-hidden="true"
      style={{gridColumn:index+1,gridRow:1,height:5,borderRadius:3,backgroundColor:target.color}}
     />)}
    </div>}
    <ul className="schedule-tasks">{tasks.map(task=><li key={task}>{t(task)}</li>)}</ul>
   </li>;
   })}</ol>
   <details className="schedule-poster"><summary>{t('전체 안내 이미지 보기 · 확대')}</summary><PhotoPreview src={src} alt={t('클랜전 일차별 일정')}/><a className="schedule-download" href={src} download={potato?posterFile:"POTATO-clan-war-schedule.png"}><Download size={16} aria-hidden="true"/>{t('안내 이미지 다운로드')}</a></details>
  </div>
 </details>;
}
