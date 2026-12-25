import {useState,type CSSProperties,type FormEvent} from 'react';
import type {MorningSchedule} from './lib/api';
type Action=(op:string,payload?:Record<string,unknown>)=>Promise<{morning?:MorningSchedule}>;
const dayNames=['화','수','목','금','토'];
const style:CSSProperties={border:'1px solid #a9b3c2',borderRadius:10,padding:12,minWidth:0,background:'#fffdf8',color:'#30251f'};
const displayDate=(day:string)=>day.slice(5).replace('-','/');
function deviceKey(week:string,nickname:string){
 const slot='eliteMorningEdit:'+week+':'+nickname;
 let value=localStorage.getItem(slot);
 if(!value){value=crypto.randomUUID().replace(/-/g,'')+crypto.randomUUID().replace(/-/g,'');localStorage.setItem(slot,value);}
 return value;
}
export default function MorningShift({action,adminToken}:{action:Action;adminToken:string}){
 const [data,setData]=useState<MorningSchedule>();
 const [nickname,setNickname]=useState('');
 const [days,setDays]=useState<string[]>([]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 function accept(next:MorningSchedule,name:string){
  setData(next);
  setDays(next.entries.find(entry=>entry.nickname===name)?.days.filter(day=>day>=next.today)||[]);
 }
 async function refresh(){
  if(busy)return;
  setBusy(true);setError('');setNotice('');
  try{const reply=await action('morningList');if(!reply.morning)throw Error('오전조 저장 서버를 업데이트 중입니다. 잠시 후 다시 확인해주세요.');accept(reply.morning,nickname);}
  catch(e){setError(e instanceof Error?e.message:'지원 현황을 불러오지 못했습니다.');}
  finally{setBusy(false);}
 }
 async function submit(e:FormEvent){
  e.preventDefault();if(!data||!nickname||busy)return;
  setBusy(true);setError('');setNotice('');
  try{
   const editKey=deviceKey(data.week,nickname);
   const reply=await action('morningApply',{week:data.week,nickname,days,editKey});
   if(!reply.morning)throw Error('신청 저장 여부를 확인하지 못했습니다.');
   accept(reply.morning,nickname);setNotice(days.length?'오전조 지원이 저장됐습니다.':'남은 날짜의 오전조 지원을 취소했습니다.');
  }catch(e){setError(e instanceof Error?e.message:'지원 저장에 실패했습니다.');}
  finally{setBusy(false);}
 }
 async function cancelAdmin(){
  if(!data||!nickname||!adminToken||busy)return;
  if(!window.confirm(nickname+' 님의 남은 오전조 지원을 취소할까요?'))return;
  setBusy(true);setError('');setNotice('');
  try{
   const reply=await action('morningAdminCancel',{week:data.week,nickname,adminToken});
   if(!reply.morning)throw Error('취소 결과를 확인하지 못했습니다.');
   accept(reply.morning,nickname);setNotice('클랜장 권한으로 남은 지원을 취소했습니다.');
  }catch(e){setError(e instanceof Error?e.message:'지원 취소에 실패했습니다.');}
  finally{setBusy(false);}
 }
 const selected=data?.entries.find(entry=>entry.nickname===nickname);
 const activeSaved=selected?.days.filter(day=>day>=data!.today)||[];
 const changed=days.length!==activeSaved.length||days.some(day=>!activeSaved.includes(day));
 return <details data-morning-team className="panel registration" style={{marginBlock:16}} onToggle={e=>{if(e.currentTarget.open&&!data&&!busy&&!error)void refresh();}}>
  <summary style={{padding:'14px 16px',cursor:'pointer',fontWeight:800,fontSize:18}}>오전조 지원 · 화~토요일</summary>
  <div style={{display:'grid',gap:14,padding:'0 16px 16px'}}>
   <p className="helper" style={{margin:0}}>가능한 날만 골라 지원해주세요. 여러 요일을 선택할 수 있습니다. 일반조 재화 등록에는 영향을 주지 않습니다.</p>
   {data&&<>
    <div style={{display:'flex',flexWrap:'wrap',justifyContent:'space-between',gap:8,alignItems:'center'}}>
     <strong>{displayDate(data.dates[0])} ~ {displayDate(data.dates[4])} 지원 현황</strong>
     <button type="button" className="capture-paste" disabled={busy} onClick={()=>void refresh()}>현황 새로고침</button>
    </div>
    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(88px,1fr))',gap:8}}>
     {data.dates.map((date,index)=>{
      const people=data.entries.filter(entry=>entry.days.includes(date)).map(entry=>entry.nickname);
      return <section key={date} style={style} aria-label={dayNames[index]+'요일 지원 명단'}>
       <div style={{fontWeight:750}}>{dayNames[index]}요일 <small>{displayDate(date)}</small></div>
       <div style={{fontSize:22,fontWeight:800,color:'#824b20'}}>{people.length}명</div>
       {date<data.today&&<small>지난 날짜</small>}
       {people.length?<ul style={{paddingLeft:0,listStyle:'none',margin:'8px 0 0',display:'grid',gap:4,fontSize:13,overflowWrap:'anywhere'}}>{people.map(name=><li key={name}>{name}</li>)}</ul>:<small>신청자 없음</small>}
      </section>;
     })}
    </div>
    <form onSubmit={submit} style={{display:'grid',gap:12,padding:0,margin:0}}>
     <label className="number-field"><span>본인 게임 닉네임</span><select required value={nickname} disabled={busy} onChange={e=>{const name=e.target.value;setNickname(name);setError('');setNotice('');setDays(data.entries.find(entry=>entry.nickname===name)?.days.filter(day=>day>=data.today)||[]);}} style={{width:'100%',minHeight:44,padding:8}}>
      <option value="">닉네임 선택</option>{[...data.nicknames].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})).map(name=><option key={name} value={name}>{name}</option>)}
     </select></label>
     <fieldset style={{margin:0,padding:0,border:0,minWidth:0}} disabled={!nickname||busy}>
      <legend style={{fontWeight:700,marginBottom:8}}>지원 가능한 요일</legend>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(84px,1fr))',gap:8}}>
       {data.dates.map((date,index)=>{const past=date<data.today;const checked=past?!!selected?.days.includes(date):days.includes(date);return <label key={date} style={{...style,display:'flex',alignItems:'center',justifyContent:'center',gap:6,padding:'10px 5px',opacity:past ? .55 : 1,background:checked?'#e5f1d9':'#fffdf8',cursor:past?'default':'pointer'}}>
        <input type="checkbox" checked={checked} disabled={past||!nickname||busy} onChange={e=>setDays(old=>e.target.checked?[...old,date]:old.filter(d=>d!==date))} style={{width:18,height:18,flexShrink:0,margin:0}}/>{dayNames[index]}요일
       </label>;})}
      </div>
     </fieldset>
     <p className="helper" style={{margin:0}}>최초 지원한 기기에서 날짜를 바꾸거나 전체 해제 후 저장하면 취소할 수 있습니다.</p>
     <button type="submit" className="submit" disabled={!nickname||busy||!changed}>{busy?'저장 중…':days.length?'오전조 지원 저장':'남은 지원 취소'}</button>
     {!!adminToken&&!!activeSaved.length&&<button type="button" className="capture-paste" disabled={busy} onClick={()=>void cancelAdmin()}>클랜장 · 선택 회원 지원 취소</button>}
    </form>
   </>}
   {busy&&!data&&<p role="status">지원 현황 불러오는 중…</p>}
   {!data&&!busy&&<button type="button" className="capture-paste" onClick={()=>void refresh()}>지원 현황 불러오기</button>}
   {error&&<p role="alert" className="message error">{error}</p>}
   {notice&&<p role="status" style={{color:'inherit'}}>{notice}</p>}
  </div>
 </details>;
}
