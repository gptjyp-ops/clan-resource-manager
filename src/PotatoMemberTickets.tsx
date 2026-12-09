import {useState} from 'react';
import {clanAction,type PotatoMember} from './lib/api';
import {ticketText} from './lib/member-ticket';

export default function PotatoMemberTickets({clanId,adminToken}:{clanId:string;adminToken:string}){
 const [members,setMembers]=useState<PotatoMember[]>([]);
 const [nickname,setNickname]=useState('');
 const [image,setImage]=useState('');
 const [owner,setOwner]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);

 async function load(){
  setError('');setBusy(true);
  try{
   const reply=await clanAction('adminPotatoMemberRoster',{clanId,adminToken});
   setMembers((reply.potatoRoster??[]).filter(member=>!member.accounts.length));
   setNickname('');
  }catch(e){setError(e instanceof Error?e.message:'명단을 불러오지 못했습니다.');}
  finally{setBusy(false);}
 }

 async function issue(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy||!nickname)return;
  setBusy(true);setError('');setImage('');
  try{
   const {default:QRCode}=await import('qrcode');
   const reply=await clanAction('issuePotatoMemberTicket',{clanId,adminToken,nickname});
   if(!reply.token)throw Error('개인 QR을 받지 못했습니다.');
   setImage(await QRCode.toDataURL(ticketText({v:1,clanId,nickname,token:reply.token}),{width:380,margin:4}));
   setOwner(nickname);setNickname('');
   setMembers(previous=>previous.filter(member=>member.nickname!==nickname));
  }catch(e){setError(e instanceof Error?e.message:'개인 QR을 발급하지 못했습니다.');}
  finally{setBusy(false);}
 }

 return <details>
  <summary>신규 클랜원 개인 QR 발급</summary>
  <p className="helper">본인 확인을 마친 클랜원의 닉네임을 선택하세요. 발급한 QR은 해당 클랜원에게만 전달해주세요.</p>
  <button type="button" className="capture-paste" disabled={busy} onClick={()=>void load()}>신규 회원 명단 불러오기</button>
  {members.length>0&&<form onSubmit={issue}>
   <label>게임 닉네임<select value={nickname} required onChange={e=>setNickname(e.target.value)}><option value="">닉네임 선택</option>{members.map(member=><option key={member.nickname}>{member.nickname}</option>)}</select></label>
   <button type="submit" disabled={busy||!nickname}>개인 QR 발급</button>
  </form>}
  {image&&<div><strong>{owner}</strong><img src={image} alt="클랜원 개인 QR" width={220} height={220}/><a href={image} download="potato-member-qr.png">QR 이미지 저장</a></div>}
  {error&&<p role="alert">{error}</p>}
 </details>;
}
