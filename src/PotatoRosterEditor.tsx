import {useEffect,useState} from 'react';
import {clanAction} from './lib/api';

const types={skill:'스킬',egg:'알',mount:'탈것',legacy:'미분류'};
type Kind=keyof typeof types;
const kinds:Kind[]=['skill','egg','mount'];
export default function PotatoRosterEditor({clanId,adminToken}:{clanId:string;adminToken:string}){
 const [roster,setRoster]=useState<string[]>([]);
 const [done,setDone]=useState<Record<Kind,string[]>>({skill:[],egg:[],mount:[],legacy:[]});
 const [query,setQuery]=useState('');
 const [status,setStatus]=useState('');
 const [text,setText]=useState('');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');
 const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let live=true;clanAction('adminPotatoOpenRoster',{clanId,adminToken}).then(r=>{if(live){setRoster((r.potatoRoster??[]).map(m=>m.nickname));if(r.ascLists)setDone(r.ascLists);setText((r.potatoRoster??[]).map(m=>m.nickname).join('\n'));setLoaded(true);}}).catch(e=>{if(live)setError(e instanceof Error?e.message:'명단을 불러오지 못했습니다.');});return()=>{live=false;};},[clanId,adminToken]);

 async function read(files:File[]){
  if(busy||!files.length)return;
  if(files.length>7||files.some(file=>file.size>10*1024*1024)){
   setError('사진은 한 번에 7장까지, 한 장당 10MB 이하로 올려주세요.');
   return;
  }
  setBusy(true);setError('');setNotice('사진에서 닉네임을 읽고 있습니다…');
  try{
   const {readRosterPhotos}=await import('./lib/roster-photo');
   const names=await readRosterPhotos(files);
   if(names.length)setText(previous=>[...new Set([...previous.split('\n').map(name=>name.trim()).filter(Boolean),...names])].join('\n'));
   setNotice(names.length?'사진과 닉네임 철자를 비교한 뒤 현재 클랜원 전체 명단을 저장해주세요.':'읽은 닉네임이 없습니다. 사진을 다시 선택하거나 직접 입력할 수 있습니다.');
  }catch{setNotice('');setError('사진에서 닉네임을 읽지 못했습니다. 사진을 다시 선택하거나 직접 입력해주세요.');}
  finally{setBusy(false);}
 }

 async function save(){
  const nicknames=text.split('\n').map(name=>name.trim()).filter(Boolean);
  if(busy||!loaded||!nicknames.length)return;
  setBusy(true);setError('');setNotice('');
  try{
   const reply=await clanAction('replacePotatoOpenRoster',{clanId,adminToken,nicknames});
   const members=reply.potatoRoster??[];
   setNotice(`현재 클랜원 명단 ${members.length}명을 저장했습니다. 이전 재화 기록은 유지됩니다.`);
   setRoster(members.map(m=>m.nickname));if(reply.ascLists)setDone(reply.ascLists);setStatus('');
   setText(members.map(m=>m.nickname).join('\n'));
  }catch(e){setError(e instanceof Error?e.message:'닉네임을 추가하지 못했습니다.');}
  finally{setBusy(false);}
 }

 async function mark(nickname:string,category:Kind,completed:boolean){
  if(busy)return;
  setBusy(true);setStatus(nickname+' 저장 중…');
  try{
   const result=await clanAction(category==='legacy'?'setPotatoAscended':'markPotatoType',{clanId,adminToken,nickname,category,completed});
   if(!result.ascLists)throw Error('저장 결과를 확인하지 못했습니다.');
   setDone(result.ascLists);
   setStatus(nickname+" "+types[category]+(completed?' 승천 완료로 저장했습니다.':' 승천 완료 표시를 해제했습니다.'));
  }catch(e){setStatus(e instanceof Error?e.message:'저장하지 못했습니다. 다시 시도해주세요.');}
  finally{setBusy(false);}
 }
 const visible=roster.filter(n=>n.toLowerCase().includes(query.trim().toLowerCase()));
 return <>
 <details>
  <summary>승천 완료 체크 {loaded&&('· '+kinds.map(k=>types[k]+' '+done[k].length+'명').join(' / '))}</summary>
  <p className="helper">한 명에게 여러 항목을 체크할 수 있어요. 항목별로 자동 저장되며 승천 대기와 재화 기록은 유지됩니다.</p>
  {!loaded?<p>{error||'명단 불러오는 중…'}</p>:<>
   {done.legacy.length>0&&<p>기존 체크 {done.legacy.length}명은 미분류입니다. 해당 항목을 체크한 뒤 미분류를 해제해주세요.</p>}
   <input type="search" aria-label="승천 확인 닉네임 검색" placeholder="닉네임 검색" value={query} onChange={e=>setQuery(e.target.value)}/>
   <p role="status">{status||('전체 '+roster.length+'명')}</p>
   <div style={{maxHeight:'55vh',overflowY:'auto'}}>
    {!visible.length&&<p>검색 결과가 없습니다.</p>}
    {visible.map(n=><div key={n} style={{padding:'8px 2px',borderBottom:'1px solid #8885'}}>
     <strong style={{overflowWrap:'anywhere'}}>{n}</strong>
     <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
      {(done.legacy.includes(n)?kinds.concat('legacy'):kinds).map(k=>{
       const checked=done[k].includes(n);
       return <label key={k} style={{display:'flex',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,minHeight:44,margin:0,borderRadius:8,background:checked?'#22b97b26':'#8881',gridColumn:k==='legacy'?'1 / -1':undefined}}>
        <input type="checkbox" aria-label={n+' '+types[k]} style={{width:20,height:20,margin:0,accentColor:'#078052'}} checked={checked} disabled={busy} onChange={e=>void mark(n,k,e.target.checked)}/>
        {types[k]}
       </label>;
      })}
     </div>
    </div>)}
   </div>
  </>}
 </details>
 <details>
  <summary>현재 클랜원 명단 관리 ({text.split('\n').filter(Boolean).length}명)</summary>
  <p className="helper">포지마스터 감자 클랜의 회원 목록 캡처를 선택하세요. 현재 명단을 수정하거나 사진에서 닉네임을 추가할 수 있습니다. 명단에서 빼더라도 기존 저장 기록은 삭제되지 않습니다.</p>
  <label className="field-label">회원 목록 사진<input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={busy||!loaded} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void read(files);}}/></label>
  <label className="field-label">현재 클랜원 닉네임 (한 줄에 한 명)<textarea rows={12} value={text} disabled={busy||!loaded} onChange={e=>setText(e.target.value)}/></label>
  <button className="capture-paste" type="button" disabled={busy||!loaded||!text.trim()} onClick={()=>void save()}>현재 명단 저장</button>
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{error}</p>}
 </details></>;
}
