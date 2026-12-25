import EliteOpponentInfo from './EliteOpponentInfo';
import EliteWarDashboard from './EliteWarDashboard';
import MorningShift from './MorningShift';
import {EliteTechGuide} from './TechTreeGuide';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {clanAction} from './lib/api';
import {quantity} from './lib/inventory';
import {eliteSummonMax,eliteSummonWaiting} from './lib/elite-summon';

export const eliteManualClanId='f768d7c5332948cbb1f7ec5f';
// ELITE KOR [KRE], server 27. Public roster observed 2026-12-22 (49/50).
// https://forgemaster.pro/ko/live/clan.html#k=85cb837a8b952483
const eliteRosterNames=["FireFighter119","ViridHeart22617","Burgundy","Ergosphere","vigra100mg","JADENG","Suineg","Bottomsup","ddajjiman","MOTEL","DG4221","oPOLICEo","ExNight","PinkSBPricess","TollHouse","godisdie","ZonTom","ZAKU7896","kirr","YoUzErG","FuryHeaven","NDD","winmin","CreStar","qkr13579","LeeT1000","rlaehrwk","nuynim","cokufafa527","Nugaba","lottegiantss","YoonSeongJin","Fivetaewon","Bbanggu","leesamsam123","chelsea","Mitsuri","duckgoo","Snooopy","pty","attorneyatlaw","IMGOD786","dubucutter","IYOOI","luna1004","treestar","GOSSAJANG88","Europa","pirateking9"] as const;
const nicknameKey=(value:string)=>value.trim().normalize('NFKC').toLowerCase();
const eliteRosterKeys=new Set<string>(eliteRosterNames.map(nicknameKey));
const eliteSelectNames=[...eliteRosterNames].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}));
const fields=[['skill','스킬'],['egg','알 개수'],['eggMerge','알 합성'],['mount','탈것 개수'],['mountMerge','탈것 합성수'],['potion','녹색 물약']] as const;
const resourcePages=[
 {label:'스킬',days:'1·3일차',fields:[fields[0]]},
 {label:'알',days:'3·5일차',fields:fields.slice(1,3)},
 {label:'탈것',days:'2·4일차',fields:fields.slice(3,5)},
 {label:'녹색 물약',days:'오더에 따라',fields:[fields[5]]},
];
const resourceDays=new Map(resourcePages.flatMap(({days,fields})=>fields.map(([key])=>[key,days] as const)));
const summonGroups=['skill','egg','mount'] as const;
type SummonGroup=typeof summonGroups[number];
type AscensionField=`${SummonGroup}${'Level'|'Waiting'|'Heroic'}`;
const initialLevels=()=>({skill:'',egg:'',mount:''});
const initialHeroic=()=>({skill:false,egg:false,mount:false});
const summonNames={skill:'스킬',egg:'알',mount:'탈것'};
const usesK=(key:string)=>key==='skill'||key==='egg'||key==='mount';
function displayAmount(key:string,value:string|undefined){
 if(value===undefined)return '미입력';
 if(key.endsWith('Merge'))return value;
 const count=quantity(value);
 if(count===null)return value;
 return usesK(key)?`${count/1000}K`:count.toLocaleString('ko-KR');
}
const rowWaiting=(row:Registration,group:SummonGroup)=>{
 const level=row.amounts[`${group}Level`];
 return level?eliteSummonWaiting(level,row.amounts[`${group}Heroic`]==='yes'):row.amounts[`${group}Waiting`]==='yes';
};
const isWaiting=(row:Registration)=>summonGroups.some(group=>rowWaiting(row,group));
type Registration={nickname:string;amounts:Partial<Record<typeof fields[number][0]|AscensionField,string>>;submittedAt:string;rosterVersion?:string};

function RegistrationGem({amounts}:{amounts:Registration['amounts']}){
 if(!fields.every(([key])=>amounts[key]?.trim()))return null;
 return <details className="elite-registration-gem">
  <summary aria-label="등록 보석">✦</summary>
  <small>이번 주 재화 등록을 마쳤어요</small>
 </details>;
}

export default function EliteManualRegistration(){
 const resourceList=useRef<HTMLDivElement>(null);
 const [resourcePage,setResourcePage]=useState(0);
 const [levels,setLevels]=useState(initialLevels);
 const [heroic,setHeroic]=useState(initialHeroic);
 const [extendedAvailable,setExtendedAvailable]=useState(false);
 const activeResourcePage=useRef(0);
 const [search,setSearch]=useState('');
 const [sortBy,setSortBy]=useState('waiting');
 const [sortDirection,setSortDirection]=useState<'ascending'|'descending'>('descending');
 const [rows,setRows]=useState<Registration[]>([]);
 const [nickname,setNickname]=useState('');
 const [password,setPassword]=useState('');
 const [adminToken,setAdminToken]=useState('');
 const [available,setAvailable]=useState(false);
 const [busy,setBusy]=useState(true);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [pending,setPending]=useState<Registration|null>(null);
 const [editing,setEditing]=useState<Registration|null>(null);
 const [newNickname,setNewNickname]=useState('');

 function selectResourcePage(index:number){
  const page=resourcePages[index];
  if(!page)return;
  activeResourcePage.current=index;
  setResourcePage(index);
  setSortBy(page.fields[0][0]);
  setSortDirection('descending');
 }

 const query=search.trim().normalize('NFKC').toLowerCase();
 const recordsByName=new Map(rows.map(row=>[nicknameKey(row.nickname),row]));
 // Preserve saved records, including historical names outside the current public roster.
 // Names with no saved record appear as unregistered without creating or deleting server rows.
 const currentRows:Registration[]=eliteRosterNames.map(name=>recordsByName.get(nicknameKey(name))??{nickname:name,amounts:{},submittedAt:''});
 const displayRows=[...currentRows,...rows.filter(row=>!eliteRosterKeys.has(nicknameKey(row.nickname)))];
 const registeredCount=currentRows.filter(row=>Boolean(row.submittedAt)).length;
 const selectedRow=nickname?recordsByName.get(nicknameKey(nickname)):undefined;
 const matchingRows=displayRows.filter(row=>nicknameKey(row.nickname).includes(query));
 function rankRows(key:string,direction:typeof sortDirection){
  const sortAmount=(row:Registration)=>{
   const value=row.amounts[key as typeof fields[number][0]];
   return value?.trim()?quantity(value):null;
  };
  return [...matchingRows].sort((a,b)=>{
   if(key==='unregistered')return Number(Boolean(a.submittedAt))-Number(Boolean(b.submittedAt));
   if(key==='waiting')return Number(isWaiting(b))-Number(isWaiting(a));
   const first=sortAmount(a),second=sortAmount(b);
   if(first===null||second===null)return Number(first===null)-Number(second===null);
   return direction==='ascending'?first-second:second-first;
  });
 }

 async function refresh(){
  const result=await clanAction('manualList');
  if(!result.manualAscension||!result.manualMergeCounts||!result.manualRecords)throw Error('수기 등록을 업데이트 중입니다. 잠시 후 새로고침해주세요.');
  setRows(result.manualRecords);
  setExtendedAvailable(result.manualExtendedSummon===true);
  setAvailable(true);
 }
 async function run(action:()=>Promise<void>){
  setBusy(true);setError('');setNotice('');
  try{await action();}catch(e){setError(e instanceof Error?e.message:'요청에 실패했습니다.');}
  finally{setBusy(false);}
 }
 useEffect(()=>{void run(refresh);},[]);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form);
  await run(async()=>{
   if(!nickname||!eliteRosterKeys.has(nicknameKey(nickname)))throw Error('현재 엘리트 클랜 명단에서 본인 닉네임을 선택해주세요.');
   if(selectedRow?.submittedAt)throw Error('이 닉네임은 이번 주에 이미 등록됐습니다.');
   if(!extendedAvailable&&summonGroups.some(group=>heroic[group]))throw Error('150레벨 등록 기능은 서버 업데이트 후 이용해주세요.');
   await clanAction('manualSubmit',{nickname,amounts:{
    ...Object.fromEntries(fields.map(([key])=>[key,usesK(key)?String(data.get(key)).trim().replace(/k$/i,'')+'k':data.get(key)])),
    ...Object.fromEntries(summonGroups.flatMap(key=>[
     [key+'Level',levels[key]],
     [key+'Waiting',eliteSummonWaiting(levels[key],heroic[key])?'yes':'no'],
     ...(extendedAvailable?[[key+'Heroic',heroic[key]?'yes':'no']]:[])
    ]))
   }});
   form.reset();setLevels(initialLevels());setHeroic(initialHeroic());setNickname('');setNotice('이번 주 재화를 등록했습니다.');
   await refresh();
  });
 }
 async function login(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  await run(async()=>{
   const result=await clanAction('adminLogin',{password}) as {adminToken?:string};
   if(!result.adminToken)throw Error('클랜장 로그인에 실패했습니다.');
   setPassword('');setAdminToken(result.adminToken);
  });
 }
 async function cancel(row:Registration){
  await run(async()=>{
   await clanAction('manualCancel',{adminToken,nickname:row.nickname,submittedAt:row.submittedAt});
   setPending(null);setNotice(row.nickname+'님의 이번 주 등록을 취소했습니다.');
   await refresh();
  });
 }
 async function rename(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!editing)return;
  await run(async()=>{
   await clanAction('manualRename',{adminToken,nickname:editing.nickname,newNickname,rosterVersion:editing.rosterVersion});
   setEditing(null);
   setNotice('닉네임을 수정했습니다.');
   await refresh();
  });
 }
 async function remove(row:Registration){
  await run(async()=>{
   const result=await clanAction('adminMembers',{adminToken});
   if(!result.memberRecords)throw Error('클랜원 목록을 확인하지 못했습니다.');
   const member=result.memberRecords.find(item=>item.nickname.toLowerCase()===row.nickname.toLowerCase());
   if(!window.confirm(row.nickname+' 님을 클랜원 목록과 등록 현황에서 삭제할까요?'))return;
   if(member){
    await clanAction('removeMember',{adminToken,nickname:member.nickname,confirmNickname:member.nickname,expectedUpdatedAt:member.updated_at});
   }else{
    await clanAction('manualRemove',{adminToken,nickname:row.nickname,confirmNickname:row.nickname,rosterVersion:row.rosterVersion});
   }
   await refresh();
   setNotice(row.nickname+' 님을 명단에서 삭제했습니다.');
  });
 }
 return <main className="elite-manual"><div className="workspace">
  <MorningShift action={clanAction} adminToken={adminToken}/>
  <EliteWarDashboard/>
  <EliteOpponentInfo/>
  <section className="panel registration">
   <h1>ELITE KOR 재화 등록</h1>
   <p>닉네임당 주 1회 등록 · 매주 월요일 오전 9시 초기화</p>
   <form className="elite-register-form" onSubmit={submit}>
    {available&&!extendedAvailable&&<p role="status">150레벨 등록 기능은 서버 업데이트 후 활성화됩니다.</p>}
    <p className="helper">현재 엘리트 클랜원 {eliteRosterNames.length}명 · 이번 주 등록 {registeredCount}명 · 미등록 {eliteRosterNames.length-registeredCount}명</p>
    <label className="number-field"><span>본인 게임 닉네임 선택</span>
     <select required value={nickname} disabled={busy||!available} onChange={e=>setNickname(e.target.value)} style={{width:'100%',minHeight:44,padding:'8px 12px',border:'1px solid #95684b',borderRadius:8,background:'#fffdf8',color:'#33241d'}}>
      <option value="">본인 닉네임을 선택해주세요</option>
      {eliteSelectNames.map(name=><option key={name} value={name} disabled={Boolean(recordsByName.get(nicknameKey(name))?.submittedAt)}>{name}{recordsByName.get(nicknameKey(name))?.submittedAt?' · 이번 주 등록 완료':''}</option>)}
     </select>
    </label>
    <small className="helper">명단 확인: 2026-12-22 · 27서버 ELITE KOR [KRE]</small>
    <div className="elite-input-cards">
    {resourcePages.map(({label,fields:row})=>
     <section key={row[0][0]} className="elite-input-card" data-kind={row[0][0]} aria-labelledby={'elite-input-'+row[0][0]}>
     <h2 id={'elite-input-'+row[0][0]} className="elite-input-title">{label}</h2>
     <div className="elite-input-body">
     <div className="elite-input-quantities" data-pair={row.length===2}>
      {row.map(([key,label])=><label key={key} className="number-field" style={{minWidth:0}}>
       <span>{label}{usesK(key)&&' (K)'}</span>
       <input name={key} required maxLength={24} inputMode={!usesK(key)?"numeric":"decimal"} pattern={!usesK(key)?"[0-9]+":"[0-9]+([.][0-9]{1,3})?[kK]?"} placeholder={!usesK(key)?"없으면 0":"예: 12.5"} style={{width:'100%',minWidth:0}}/>
      </label>)}
     </div>
     {summonGroups.map(group=>group===row[0][0]&&<div key={group} className="elite-input-summon">
      <label className="elite-input-check elite-input-heroic"><input type="checkbox" name={group+'Heroic'} checked={heroic[group]} disabled={!extendedAvailable} style={{width:'auto'}} aria-label={summonNames[group]+' 영웅 이상'} onChange={e=>{
       const checked=e.target.checked;
       setHeroic(previous=>({...previous,[group]:checked}));
       if(!checked)setLevels(previous=>Number(previous[group])>100?{...previous,[group]:''}:previous);
      }}/> 영웅 이상 (최대 150레벨)</label>
      <label className="number-field" style={{minWidth:0}}>
       <span>{summonNames[group]} 소환 레벨 (1~{eliteSummonMax(heroic[group])})</span>
       <input name={group+'Level'} type="number" min={1} max={eliteSummonMax(heroic[group])} step={1} inputMode="numeric" placeholder="선택 입력" value={levels[group]} onChange={e=>{const value=e.target.value;setLevels(previous=>({...previous,[group]:value}));}} style={{width:'100%',minWidth:0}}/>
      </label>
      <label className="elite-input-check elite-input-waiting"><input type="checkbox" name={group+'Waiting'} checked={eliteSummonWaiting(levels[group],heroic[group])} onChange={e=>{const checked=e.target.checked;setLevels(previous=>({...previous,[group]:checked?String(eliteSummonMax(heroic[group])):''}));}} style={{width:'auto'}} aria-label={summonNames[group]+' 승천대기'}/> 승천대기 ({eliteSummonMax(heroic[group])})</label>
     </div>)}
     </div>
     </section>
    )}
    </div>
    <button className="submit" disabled={busy||!available||!nickname||Boolean(selectedRow?.submittedAt)}>이번 주 재화 등록</button>
   </form>
   {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  </section>
  <section className="panel elite-weekly-results">
   <style>{`
    /* Plain rectangular, color-coded resource groups; no circular badges or icons. */
    .elite-manual .elite-input-cards { display: grid; grid-template-columns: minmax(0,1fr); gap: 18px; margin: 20px 0 6px; }
    .elite-manual .registration .elite-input-card { min-width: 0; background: var(--input-tint); border: 2px solid var(--input-accent); border-radius: 0; overflow: hidden; }
    .elite-manual .elite-input-card[data-kind="skill"] { --input-accent:#673ab7; --input-tint:#f5f0ff; --input-ink:#39216f; }
    .elite-manual .elite-input-card[data-kind="egg"] { --input-accent:#a4620d; --input-tint:#fff6e7; --input-ink:#704209; }
    .elite-manual .elite-input-card[data-kind="mount"] { --input-accent:#2465a0; --input-tint:#eaf4ff; --input-ink:#19466f; }
    .elite-manual .elite-input-card[data-kind="potion"] { --input-accent:#247747; --input-tint:#edf9f0; --input-ink:#175232; }
    .elite-manual .registration .elite-input-title { margin: 0; padding: 10px 14px; background: var(--input-accent); color: #fff; font-size: 18px; line-height: 1.35; font-weight: 800; }
    .elite-manual .registration .elite-input-body { padding: 14px; display: grid; gap: 12px; color: var(--input-ink); }
    .elite-manual .elite-input-quantities { display: grid; grid-template-columns: minmax(0,1fr); gap: 12px; }
    .elite-manual .elite-input-quantities[data-pair="true"] { grid-template-columns: repeat(2,minmax(0,1fr)); }
    .elite-manual .elite-input-summon { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px 12px; align-items: end; border-top: 1px solid var(--input-accent); padding-top: 12px; }
    .elite-manual .registration .elite-input-card .number-field { min-width: 0; margin: 0; }
    .elite-manual .registration .elite-input-card .number-field > span { color: var(--input-ink); font-size: 14px; font-weight: 700; line-height: 1.4; margin-bottom: 6px; overflow-wrap: anywhere; }
    .elite-manual .registration .elite-input-card input:not([type="checkbox"]) { background: #fff; color: #162434; border: 1px solid var(--input-accent); min-height: 44px; padding: 9px 10px; font-size: 16px; }
    .elite-manual .registration .elite-input-card .elite-input-check { display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 44px; color: var(--input-ink); font-size: 14px; line-height: 1.4; font-weight: 700; }
    .elite-manual .registration .elite-input-card .elite-input-check input[type="checkbox"] { flex: 0 0 22px; width: 22px; height: 22px; margin: 0; padding: 0; accent-color: var(--input-accent); }
    .elite-manual .elite-input-heroic { grid-column: 1 / -1; }
    .elite-manual .elite-input-waiting { align-self: end; }
    @media (max-width: 420px) {
     .elite-manual .registration .elite-register-form { margin-inline: 0; padding-inline: 12px; }
     .elite-manual .registration .elite-input-body { padding: 12px; }
     .elite-manual .elite-input-quantities, .elite-manual .elite-input-summon { gap: 10px; }
     .elite-manual .elite-input-summon { grid-template-columns: minmax(0,1fr); }
     .elite-manual .registration .elite-input-card .elite-input-check { min-height: 40px; }
    }
    .elite-registration-gem { display: inline-block; margin-inline-start: 4px; }
    .elite-registration-gem summary { display: inline-flex; justify-content: center; min-width: 24px; color: #6d28a8; cursor: pointer; list-style: none; }
    .elite-registration-gem summary::-webkit-details-marker { display: none; }
    .elite-registration-gem small { display: block; font-weight: normal; }
    .elite-weekly-results { padding: 16px; }
   .elite-manual { background: radial-gradient(ellipse at 25% 0, #e7a75d40, transparent 48%); }
   .elite-manual .panel { background: #fff8ed; color: #33241d; border-color: #a87850; }
   .elite-manual .number-field span { color: #654633; }
   .elite-snow { z-index: 0; opacity: .55; }
   .elite-manual { position: relative; z-index: 1; }
    @media (min-width: 721px) {
     .elite-manual .workspace { max-width: 1280px; }
     .elite-weekly-results { padding: clamp(20px, 3vw, 36px); }
     .elite-results-tools { display: flex; flex-wrap: wrap; align-items: end; gap: 16px; margin-block: 16px 22px; }
     .elite-results-tools .number-field { flex: 1 1 180px; margin: 0; }
     .elite-results-tools :is(input, select, button) { min-height: 44px; border: 1px solid #95684b; border-radius: 8px; background: #fffdf8; color: #33241d; padding: 8px 12px; }
     .elite-results-tools select { width: 100%; }
     .elite-weekly-results .elite-resource-navigation, .elite-resource-page:not(.elite-resource-overview) { display: none; }
     .elite-weekly-results .elite-resource-list { display: block; overflow: visible; }
     .elite-resource-list .elite-resource-overview th:first-child { width: 19%; }
     .elite-resource-list .elite-resource-page tbody :is(th, td) { padding: 14px 16px; }
     .elite-resource-list .elite-resource-page td strong { font-size: 1.35rem; }
     .elite-resource-page tbody tr:hover { background: #f8dfbd; }
    }
    @media (max-width: 720px) {
     .elite-resource-overview { display: none; }
     .elite-results-tools { display: grid; gap: 8px; margin-block: 12px; }
     .elite-results-tools :is(input, select, button) { min-height: 44px; border: 1px solid #95684b; border-radius: 8px; background: #fffdf8; color: #33241d; }
     .elite-results-tools select { width: 100%; padding-inline: 10px; }
     .elite-resource-page .elite-member-name { display: grid; grid-template-columns: max-content minmax(0, 1fr); align-items: start; gap: 7px; text-align: start; }
     .elite-resource-page .elite-member-order { display: inline-grid; place-items: center; min-width: 28px; min-height: 28px; padding-inline: 4px; border-radius: 7px; background: #173650; color: #fff; font-size: 1rem; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; }
    }
     .elite-member-order { display: none; }
     .elite-resource-day { display: block; margin-bottom: 2px; color: #69452f; font-size: .8rem; font-weight: 700; }
     .elite-resource-page th[aria-sort] { background: #e9c38f; }
     .elite-resource-page td[data-sorted="true"] { background: #dfaa5e30; }
     .elite-resource-navigation { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 4px; }
     .elite-resource-navigation button, .elite-resource-page th button.elite-sort-header { min-height: 44px; padding: 4px; border: 1px solid #95684b; border-radius: 6px; background: #fff8ed; color: #33241d; }
     .elite-resource-navigation button[aria-pressed="true"] { background: #54372a; color: #fff8ed; }
     .elite-resource-page th button.elite-sort-header { width: 100%; font: inherit; }
     .elite-resource-list { display: grid; grid-auto-flow: column; grid-auto-columns: 100%; overflow-x: auto; scroll-snap-type: x mandatory; margin: 12px 0; }
     .elite-resource-page { min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; }
     .elite-resource-page table { width: 100%; table-layout: fixed; }
     .elite-resource-page th, .elite-resource-page td { padding: 6px 4px; overflow-wrap: anywhere; vertical-align: top; }
     .elite-resource-page th:first-child { width: 39%; }
     .elite-resource-page td small, .elite-resource-page th button { display: block; }
     .elite-resource-page { color: #33241d; }
     .elite-resource-page thead th { background: #f2d9b8; font-weight: 800; }
     .elite-resource-page tbody tr { background: #fff; }
     .elite-resource-page tbody tr:nth-child(even) { background: #f8ebda; }
     .elite-resource-page tbody th, .elite-resource-page tbody td { padding-block: 10px; border-bottom: 1px solid #dfc9b4; }
     .elite-resource-page td strong { font-size: 1.15rem; font-weight: 800; font-variant-numeric: tabular-nums; }
     .elite-resource-page td small { font-size: .85rem; color: #634634; }
     .elite-resource-page .elite-waiting { width: fit-content; padding: 1px 4px; border-radius: 4px; background: #ffe4a1; color: #5b3700; font-weight: 800; }
   `}</style>
   <h2>이번 주 등록 현황</h2>
   <EliteTechGuide/>
   <div className="elite-results-tools">
   {displayRows.length>0&&<label className="number-field"><span>닉네임 검색</span><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="닉네임 일부 입력"/></label>}
   {displayRows.length>0&&<label className="number-field"><span>등록 재화 정렬</span>
    <select value={sortBy} onChange={e=>setSortBy(e.target.value)}>
     <option value="waiting">승천대기 우선</option>
     <option value="unregistered">미등록 우선</option>
     {fields.map(([key,label])=><option key={key} value={key}>{label}</option>)}
    </select>
   </label>}
   <button type="button" disabled={busy} onClick={()=>void run(refresh)}>새로고침</button>
   </div>
   {displayRows.length===0?<p>표시할 등록 내역이 없습니다.</p>:matchingRows.length===0?<p role="status">일치하는 닉네임이 없습니다.</p>:<>
   <div className="elite-resource-navigation" role="group" aria-label="재화 화면 선택">
    {resourcePages.map(({label},index)=><button key={label} type="button" aria-pressed={index===resourcePage} onClick={()=>{
     selectResourcePage(index);
     const list=resourceList.current;
     list?.scrollTo({left:index*list.clientWidth,behavior:'instant'});
    }}>{label}</button>)}
   </div>
   <div ref={resourceList} className="elite-resource-list" tabIndex={0} role="region" aria-label="재화별 현황 · 좌우로 이동" onScroll={e=>{
    const list=e.currentTarget;
    if(!list.clientWidth)return;
    const index=Math.round(list.scrollLeft/list.clientWidth);
    if(index!==activeResourcePage.current)selectResourcePage(index);
   }}>
    {[...resourcePages,{label:"전체 재화",fields}].map(({label,fields:line})=>{
     const pageSortBy=sortBy==='unregistered'||sortBy==='waiting'||line===fields||line.some(([key])=>key===sortBy)?sortBy:line[0][0];
     const pageDirection=pageSortBy===sortBy?sortDirection:'descending';
     const rankedRows=rankRows(pageSortBy,pageDirection);
     return <section className={line===fields?"elite-resource-page elite-resource-overview":"elite-resource-page"} key={label} aria-label={label}>
      <table>
       <thead><tr><th>닉네임</th>{line.map(([key,name])=><th key={key} aria-sort={pageSortBy===key?pageDirection:undefined}>
        <button className="elite-sort-header" type="button" onClick={()=>{
         setSortDirection(pageSortBy===key&&pageDirection==='descending'?'ascending':'descending');
         setSortBy(key);
        }}><span className="elite-resource-day">{resourceDays.get(key)}</span>{name} {pageSortBy===key?(pageDirection==='descending'?'↓':'↑'):'↕'}</button>
       </th>)}</tr></thead>
       <tbody>{rankedRows.map((row,index)=><tr key={row.nickname}>
        <th scope="row"><span className="elite-member-name"><span className="elite-member-order">{index+1}</span><span>{row.nickname}<RegistrationGem amounts={row.amounts}/></span></span>
         {!eliteRosterKeys.has(nicknameKey(row.nickname))&&<small className="elite-waiting">현재 명단 외 · 기존 기록</small>}
         {!row.submittedAt&&<small className="elite-waiting">미등록</small>}
         {adminToken&&row.rosterVersion&&<button type="button" disabled={busy} onClick={()=>{setPending(null);setEditing(row);setNewNickname(row.nickname);}}>닉네임 수정</button>}
         {adminToken&&row.submittedAt&&<button type="button" disabled={busy} onClick={()=>{setEditing(null);setPending(row);}}>등록 취소</button>}
        </th>
        {line.map(([key])=><td key={key} data-sorted={pageSortBy===key}>
         <strong>{displayAmount(key,row.amounts[key])}</strong>
         {summonGroups.map(group=>group===key&&<div key={group}>
          {row.amounts[`${group}Heroic`]==='yes'&&<small>영웅 이상</small>}
          {row.amounts[`${group}Level`]&&<small>Lv. {row.amounts[`${group}Level`]} / {eliteSummonMax(row.amounts[`${group}Heroic`]==='yes')}</small>}
          {rowWaiting(row,group)&&<small className="elite-waiting">승천대기</small>}
         </div>)}
        </td>)}
       </tr>)}</tbody>
      </table>
     </section>;
    })}
   </div>
   </>}
   {editing&&<form onSubmit={rename}>
    <label>{editing.nickname} 님의 새 닉네임 <input required maxLength={24} value={newNickname} onChange={e=>setNewNickname(e.target.value)}/></label>
    <button disabled={busy}>닉네임 저장</button>
    <button type="button" disabled={busy} onClick={()=>setEditing(null)}>닫기</button>
   </form>}
   {pending&&<div role="group" aria-label="등록 취소 확인"><p>{pending.nickname}님의 이번 주 등록을 취소할까요?</p>
    <button type="button" disabled={busy} onClick={()=>void cancel(pending)}>등록 취소 확인</button>
    <button type="button" disabled={busy} onClick={()=>setPending(null)}>닫기</button>
   </div>}
   <details><summary>클랜장 관리</summary>
    {adminToken?<><button type="button" disabled={busy} onClick={()=>{setAdminToken('');setPending(null);setEditing(null);}}>클랜장 관리 닫기</button>
     <ul>{rows.map(row=><li key={row.nickname}>{row.nickname} <button type="button" disabled={busy} onClick={()=>void remove(row)}>클랜원 삭제</button></li>)}</ul></>:
    <form onSubmit={login}><label>클랜장 비밀번호 <input type="password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
    <button disabled={busy}>클랜장 로그인</button></form>}
   </details>
  </section>
 </div></main>;
}
