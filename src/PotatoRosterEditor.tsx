import {useState} from 'react';
import {clanAction} from './lib/api';

export default function PotatoRosterEditor({clanId,adminToken}:{clanId:string;adminToken:string}){
 const [text,setText]=useState('');
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('');
 const [error,setError]=useState('');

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
   setNotice(names.length?'사진과 닉네임 철자를 비교한 뒤 추가할 이름만 남겨주세요.':'읽은 닉네임이 없습니다. 사진을 다시 선택하거나 직접 입력할 수 있습니다.');
  }catch{setNotice('');setError('사진에서 닉네임을 읽지 못했습니다. 사진을 다시 선택하거나 직접 입력해주세요.');}
  finally{setBusy(false);}
 }

 async function save(){
  const nicknames=text.split('\n').map(name=>name.trim()).filter(Boolean);
  if(busy||!nicknames.length)return;
  setBusy(true);setError('');setNotice('');
  try{
   const reply=await clanAction('addPotatoRosterMembers',{clanId,adminToken,nicknames});
   const count=reply.addedNicknames?.length??0;
   setNotice(count?`닉네임 ${count}개를 선택 목록에 추가했습니다.`:'이미 명단에 있는 닉네임입니다.');
   setText('');
  }catch(e){setError(e instanceof Error?e.message:'닉네임을 추가하지 못했습니다.');}
  finally{setBusy(false);}
 }

 return <details>
  <summary>사진으로 닉네임 추가</summary>
  <p className="helper">포지마스터 감자 클랜의 회원 목록 캡처를 선택하세요. 사진 인식 결과는 추가하기 전에 수정할 수 있습니다.</p>
  <label className="field-label">회원 목록 사진<input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={busy} onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';void read(files);}}/></label>
  <label className="field-label">추가할 닉네임 (한 줄에 한 명)<textarea rows={6} value={text} disabled={busy} onChange={e=>setText(e.target.value)}/></label>
  <button className="capture-paste" type="button" disabled={busy||!text.trim()} onClick={()=>void save()}>확인한 닉네임 추가</button>
  {notice&&<p role="status">{notice}</p>}
  {error&&<p role="alert">{error}</p>}
 </details>;
}
