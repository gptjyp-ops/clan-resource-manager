import {parseTicket,ticketText,rememberTicket,type MemberTicket} from './member-ticket';
import type {ScanReport} from './scan-diagnostics';
import type {Inventory,PhotoKind,ChangedFields} from './inventory';
import {googleScriptUrl} from './google-config';
export const apiUrl=(path:string)=>(import.meta.env.VITE_API_BASE_URL||'').replace(/\/$/,'')+path;
export const googleEnabled=!!googleScriptUrl;
const fragment=location.hash.slice(1);
const route=new URLSearchParams(fragment);
// Keep new invites in the query so sharing apps can omit the fragment.
const compactInvite=route.get('i')||fragment||location.search.slice(1);
if(compactInvite&&/^(?:[A-Za-z0-9_-]{22}|[A-Za-z0-9_-]{38})$/.test(compactInvite)){
 const binary=atob(compactInvite.replace(/-/g,'+').replace(/_/g,'/'));
 const hex=Array.from(binary,byte=>byte.charCodeAt(0).toString(16).padStart(2,'0')).join('');
 route.set('clan',hex.length===32?'legacy':hex.slice(0,24));
 route.set('invite',hex.slice(-32));
}
export function directInviteLink(clanId:string,code:string){
 const base=location.origin+import.meta.env.BASE_URL;
 if(/^(?:legacy|[a-f0-9]{24})$/.test(clanId)&&/^[a-f0-9]{32}$/.test(code)){
  const hex=(clanId==='legacy'?'':clanId)+code;
  const binary=hex.replace(/../g,pair=>String.fromCharCode(parseInt(pair,16)));
  return base+'?'+btoa(binary).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');
 }
 throw Error('90자 초대 링크를 발급하지 못했습니다. 관리 페이지를 새로 열고 다시 시도해주세요.');
}
export const activeClanId=route.get('clan')||'legacy';
const keySlot=activeClanId==='legacy'?'clanAccessKey':'clanAccessKey:'+activeClanId;
let accessKey=sessionStorage.getItem(keySlot)||'';
export const potatoClanId='ea36f0150d9e407d9f4329f2';
export const directInvite=route.has('clan')?route.get('invite'):null;
export async function redeemDirectInvite(code:string){
 const reply=await rpc('list',{operation:'redeemDirectInvite',inviteCode:code});
 if(!reply.entryAccessKey)throw Error('초대 링크로 입장하지 못했습니다.');
 sessionStorage.setItem(keySlot,reply.entryAccessKey);
 accessKey=reply.entryAccessKey;
}
export const invitedKey=route.get('code')||'';
export let activeClanName='우리 클랜';
export const savedAccessKey=()=>accessKey;
export async function unlockGoogle(key:string){const capability=await rpc('list',{operation:'capabilities'});const candidate=key.trim();const reply=capability.entryPassword?await rpc('list',{operation:'enterClan',entryPassword:candidate,accessKey:candidate}):undefined;accessKey=reply?.entryAccessKey||candidate;await rpc('list');sessionStorage.setItem(keySlot,accessKey);}
export async function unlockNamedClan(name:string,password:string,slug?:string){
 const reply=await rpc('list',{operation:'enterNamedClan',name,slug,entryPassword:password.trim()});
 const id=reply.clan?.id;
 if(!id||!/^(legacy|[a-f0-9]{24})$/.test(id)||!reply.entryAccessKey)throw Error('클랜 입장 정보를 확인하지 못했습니다.');
 sessionStorage.setItem(id==='legacy'?'clanAccessKey':'clanAccessKey:'+id,reply.entryAccessKey);
 location.hash=new URLSearchParams({clan:id}).toString();
}
export function leaveClan(){accessKey='';sessionStorage.removeItem(keySlot);location.href=import.meta.env.BASE_URL;}
const googleUrl=googleScriptUrl;
export type ClanInfo={id:string;name:string;server?:string;inviteKey?:string;entryPasswordRequired?:boolean;slug?:string};
export let serverSelectionSupported=false;
export let memberPasswordResetSupported=false;
export let memberRemovalSupported=false;
export let adminTicketSupported=false;
export let entryPasswordSupported=false;
export let serverOptions:string[]=[];
export type PotatoMember={nickname:string;accounts:string[]};
export type MorningSchedule={week:string;today:string;dates:string[];nicknames:string[];entries:{nickname:string;days:string[]}[]};
type Reply={ascLists?:Record<"skill"|"egg"|"mount"|"legacy",string[]>;potatoAscended?:string[];morning?:MorningSchedule;potatoNicknameOnly?:boolean;record?:MemberRecord;addedNicknames?:string[];potatoRoster?:PotatoMember[]|null;token?:string;inviteCode?:string;manualAscension?:boolean;manualExtendedSummon?:boolean;manualMergeCounts?:boolean;manualRecords?:{nickname:string;amounts:Partial<Record<'skill'|'egg'|'eggMerge'|'mount'|'mountMerge'|'potion'|'skillLevel'|'eggLevel'|'mountLevel'|'skillWaiting'|'eggWaiting'|'mountWaiting'|'skillHeroic'|'eggHeroic'|'mountHeroic',string>>;submittedAt:string;rosterVersion?:string}[];emailRecovery?:boolean;emailSent?:boolean;emailWarning?:string;adminTicket?:boolean;adminTicketLogin?:boolean;adminTicketNickname?:string;memberRemoval?:boolean;memberRecords?:{nickname:string;updated_at:string}[];ticketClanEntry?:boolean;passwordUpdated?:boolean;ticketPasswordSave?:boolean;photoRemoval?:boolean;operatorRecovery?:boolean;expiresAt?:number;entryPassword?:boolean;entryAccessKey?:string;memberSelfRecovery?:boolean;recoveryCode?:string;members?:string[];memberPasswordReset?:boolean;clan?:ClanInfo;adminToken?:string;multiClan?:boolean;diagnosticPhotos?:boolean;diagnosticReports?:boolean;preserveExisting?:boolean;details?:Inventory;serverSelection?:boolean;servers?:string[];ok:boolean;error?:string;records?:any[];photos?:Partial<Record<PhotoKind,string>>;base64?:string;type?:string};
let bridgePromise:Promise<{source:Window;origin:string;channel:string}>|undefined;
let bridgeReady=false;
let bridgeCleanup:(()=>void)|undefined;
const pending=new Map<string,{resolve:(r:Reply)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
function bridge(){
 if(bridgePromise)return bridgePromise;
 bridgePromise=new Promise((resolve,reject)=>{
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(googleUrl)){reject(Error('구글 저장 연결이 아직 설정되지 않았습니다.'));return;}
  const channel=crypto.randomUUID(),frame=document.createElement('iframe');frame.hidden=true;frame.title='구글 저장 연결';frame.src=googleUrl+'?channel='+channel;
  let source:Window|null=null,origin='';
  const timer=setTimeout(()=>{window.removeEventListener('message',listen);frame.remove();bridgePromise=undefined;reject(Error('구글 저장 연결을 열지 못했습니다. 웹 앱 배포 권한과 주소를 확인해주세요.'));},30000);
  function listen(event:MessageEvent){
   const m=event.data;if(!m||m.channel!==channel||!/^https:\/\/(?:[a-z0-9-]+\.)*googleusercontent\.com$/.test(event.origin))return;
   if(!source&&m.type==='clan-ready'&&event.source){source=event.source as Window;origin=event.origin;clearTimeout(timer);bridgeReady=true;resolve({source,origin,channel});return;}
   if(event.source!==source||event.origin!==origin||m.type!=='clan-response')return;
   const request=pending.get(m.id);if(!request)return;clearTimeout(request.timer);pending.delete(m.id);if(!m.result?.ok)request.reject(Error(m.result?.error||'저장 요청 실패'));else request.resolve(m.result);
  }
  window.addEventListener('message',listen);document.body.appendChild(frame);
  bridgeCleanup=()=>{clearTimeout(timer);window.removeEventListener('message',listen);frame.remove();};
 });return bridgePromise;
}
async function rpc(method:string,payload:Record<string,unknown>={}):Promise<Reply>{
 // Reconnection can replace a ready frame during the await. Only post once,
 // and only to a frame whose response listener is still installed.
 let current=bridge(),b=await current;
 while(current!==bridgePromise){current=bridge();b=await current;}
 return new Promise((resolve,reject)=>{const id=crypto.randomUUID();const timer=setTimeout(()=>{pending.delete(id);reject(Error('응답이 늦어지고 있습니다. 현황을 새로고침하여 저장 여부를 확인해주세요.'));},120000);pending.set(id,{resolve,reject,timer});b.source.postMessage({type:'clan-request',channel:b.channel,id,method,payload:{accessKey,clanId:activeClanId,...payload}},b.origin);});}
export async function checkSaveConnection(){
 if(!googleEnabled){const response=await fetch(apiUrl('/api/records'),{cache:'no-store'});if(!response.ok)throw Error('저장 연결을 확인하지 못했습니다. 잠시 후 다시 시도해주세요.');return;}
 if(pending.size)throw Error('다른 연결 요청이 진행 중입니다. 잠시 후 다시 확인해주세요.');
 if(bridgeReady){
  bridgeCleanup?.();bridgePromise=undefined;bridgeReady=false;
 }
 const capability=await rpc('list',{operation:'capabilities'});if(!capability.preserveExisting)throw Error('기존 재화 보호를 위해 저장을 중단했습니다. 운영자가 구글 스크립트를 업데이트해야 합니다.');
 await rpc('list');
}
export async function getRecords(){if(googleUrl){const reply=await rpc('list');if(reply.clan)activeClanName=(reply.clan.server?'서버 '+reply.clan.server+' · ':'')+reply.clan.name;return reply.records||[];}const r=await fetch(apiUrl('/api/records'),{cache:'no-store'});const d:any=await r.json();if(!r.ok)throw Error(d.error);return d.records;}
async function encodedPhoto(file:File,kind:PhotoKind){
 const image=await createImageBitmap(file);try{
  const scale=Math.min(1,1600/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.88,.75,.6,.45]){const url=canvas.toDataURL('image/jpeg',quality),base64=url.split(',')[1];if(base64.length<=1398100)return {kind,base64};}
  throw Error('사진을 저장 크기로 줄이지 못했습니다. 더 작은 사진을 선택해주세요.');
 }finally{image.close();}
}
export async function saveInventory(nickname:string,password:string,inventory:Inventory,files:Partial<Record<PhotoKind,File>>,changedFields?:ChangedFields,newPassword?:string,removedPhotos:PhotoKind[]=[],recoveryEmail?:string,nicknameOnly=false){
 if(googleUrl){const capability=await rpc('list',{operation:'capabilities'});if(nicknameOnly&&(!capability.potatoNicknameOnly||activeClanId!==potatoClanId))throw Error('감자 닉네임 등록 기능을 업데이트 중입니다. 잠시 후 다시 시도해주세요.');if(recoveryEmail&&!capability.emailRecovery)throw Error('이메일 복구 기능을 업데이트 중입니다. 잠시 후 다시 시도해주세요.');if(removedPhotos.length&&!capability.photoRemoval)throw Error('사진 삭제 기능을 업데이트 중입니다. 잠시 후 다시 저장해주세요.');if(newPassword&&!capability.ticketPasswordSave)throw Error('비밀번호 전환 기능을 업데이트 중입니다. 잠시 후 다시 저장해주세요.');if(!capability.preserveExisting)throw Error('기존 재화 보호를 위해 저장을 중단했습니다. 운영자가 구글 스크립트를 업데이트해야 합니다.');const photos=[];for(const [kind,file] of Object.entries(files))if(file)photos.push(await encodedPhoto(file,kind as PhotoKind));return rpc('save',{nickname,password,inventory,photos,changedFields,...(nicknameOnly?{potatoNicknameOnly:true}:{}),...(recoveryEmail?{recoveryEmail}:{}),...(newPassword?{newPassword}:{}),...(removedPhotos.length?{removedPhotos}:{})});}
 if(nicknameOnly)throw Error('감자 닉네임 등록에는 구글 저장 연결이 필요합니다.');
 if(removedPhotos.length)throw Error('사진 삭제는 구글 저장 연결에서 사용할 수 있습니다.');
 const form=new FormData();form.set('nickname',nickname);form.set('password',password);form.set('inventory',JSON.stringify(inventory));if(changedFields)form.set('changedFields',JSON.stringify(changedFields));for(const [kind,file] of Object.entries(files))if(file)form.set('photo_'+kind,file);const r=await fetch(apiUrl('/api/records'),{method:'POST',body:form});const d:any=await r.json();if(!r.ok)throw Error(d.error);return d as Reply;
}
export async function supportsClans(){try{const reply=await rpc('list',{operation:'capabilities'});serverSelectionSupported=!!reply.serverSelection;memberPasswordResetSupported=!!reply.memberPasswordReset;memberRemovalSupported=!!reply.memberRemoval;adminTicketSupported=!!reply.adminTicketLogin;entryPasswordSupported=!!reply.entryPassword;serverOptions=(reply.servers||[]).filter(s=>/^\d{1,6}$/.test(s));return !!reply.multiClan;}catch(e){if(e instanceof Error&&e.message.includes('클랜 입장 코드가 맞지 않습니다'))return false;throw e;}}
export async function clanAction(operation:string,payload:Record<string,unknown>={}){return rpc('list',{operation,...payload});}
export function invitationLink(clan:ClanInfo){return location.origin+import.meta.env.BASE_URL+'#'+new URLSearchParams(clan.slug?{join:clan.slug}:clan.entryPasswordRequired?{clan:clan.id}:{clan:clan.id,code:clan.inviteKey||''}).toString();}
const photoCache=new Map<string,Promise<string>>();
export function photoUrl(id:string):Promise<string>{if(!googleUrl)return Promise.resolve(apiUrl('/api/photos/'+id));let p=photoCache.get(id);if(!p){p=rpc('photo',{id}).then(d=>{if(!/^image\/(jpeg|png|webp)$/.test(d.type||'')||!d.base64)throw Error('사진을 읽지 못했습니다.');return 'data:'+d.type+';base64,'+d.base64;}).catch(e=>{photoCache.delete(id);throw e;});photoCache.set(id,p);}return p;}

export async function sendScanReport(report:ScanReport){
 if(!googleEnabled||!savedAccessKey())throw Error('클랜에 입장한 뒤 오류를 전송할 수 있습니다.');
 const capability=await rpc('list',{operation:'capabilities'});
 if(!capability.diagnosticReports)throw Error('오류 자동 전송은 구글 스크립트 업데이트 후 사용할 수 있습니다.');
 const evidence=report.issues.some(i=>i.code.startsWith('IMG-'))?undefined:report.photo;
 if(evidence&&!capability.diagnosticPhotos)throw Error('오류 사진 자동 저장은 구글 스크립트 업데이트 후 사용할 수 있습니다.');
 const photo=evidence?await encodedPhoto(evidence,report.kind):undefined;
 return rpc('report',{id:report.id,photo,report:{version:report.version,kind:report.kind,mode:report.mode,image:report.image,issues:report.issues.map(({code,field})=>({code,field})),attempts:report.attempts.map(({field,source,text})=>({field,source,text:text.replace(/[^0-9.,/kKmMbB\s]/g,'').slice(0,80)}))}});
}

export async function memberLogin(nickname:string,password:string){
 if(!googleEnabled)throw Error('구글 저장 연결이 필요합니다.');
 const capability=await rpc('list',{operation:'capabilities'});
 if(!(capability as Reply & {memberLogin?:boolean}).memberLogin)throw Error('내 재화 로그인은 구글 스크립트 업데이트 후 사용할 수 있습니다.');
 return (await rpc('list',{operation:'memberLogin',nickname,password}) as Reply & {record:{nickname:string;details:Inventory;photos:Partial<Record<PhotoKind,string>>;updated_at:string}}).record;
}

export async function memberRecovery(operation:'issueMemberRecovery'|'recoverMemberPassword',payload:Record<string,string>){
 if(!googleEnabled)throw Error('구글 저장 연결이 필요합니다.');
 const capability=await rpc('list',{operation:'capabilities'});
 if(!capability.memberSelfRecovery)throw Error('직접 비밀번호 재설정은 구글 스크립트 업데이트 후 사용할 수 있습니다.');
 return rpc('list',{operation,...payload});
}

export async function issueOperatorRecoveryCode(password:string){
 const capability=await rpc('list',{operation:'capabilities'});
 if(!capability.operatorRecovery)throw Error('운영자 복구 코드는 구글 스크립트 업데이트 후 사용할 수 있습니다.');
 return rpc('list',{operation:'issueOperatorRecoveryCode',password});
}

export type MemberRecord={nickname:string;details:Inventory;photos:Partial<Record<PhotoKind,string>>;updated_at:string};
export async function enterMemberTicket(ticket:MemberTicket):Promise<MemberRecord>{
 if(ticket.clanId!==activeClanId)throw Error('먼저 티켓에 해당하는 클랜에 입장해주세요.');
 const r=await rpc('list',{operation:'ticketEnter',nickname:ticket.nickname,token:ticket.token}) as Reply & {record:MemberRecord};
 rememberTicket(ticket);return r.record;
}
export async function issueMemberTicket(nickname:string,password:string,preservePassword=false){
 const capability=await rpc('list',{operation:'capabilities'}) as Reply & {memberTickets?:boolean};
 if(!capability.memberTickets)throw Error('개인 티켓 기능을 업데이트 중입니다. 잠시 후 다시 시도해주세요.');
 return rpc('list',{operation:'issueMemberTicket',nickname,password,preservePassword}) as Promise<Reply & {token:string;record:MemberRecord}>;
}

// Validate membership before granting entry; never put the credential in a URL.
export async function enterClanTicket(input:MemberTicket):Promise<void>{
 const ticket=parseTicket(ticketText(input));
 const capability=await rpc('list',{operation:'capabilities'});
 if(!capability.ticketClanEntry)throw Error('티켓 클랜 입장 기능을 업데이트 중입니다. 잠시 후 다시 시도해주세요.');
 const result=await rpc('list',{operation:'ticketClanEnter',clanId:ticket.clanId,accessKey:'',nickname:ticket.nickname,token:ticket.token});
 if(result.clan?.id!==ticket.clanId||!result.entryAccessKey)throw Error('티켓의 클랜 입장 정보를 확인하지 못했습니다.');
 rememberTicket(ticket);
 sessionStorage.setItem(ticket.clanId==='legacy'?'clanAccessKey':'clanAccessKey:'+ticket.clanId,result.entryAccessKey);
 if(result.adminTicket)sessionStorage.removeItem('clanAdminQrLoggedOut:'+ticket.clanId);
 const target='#clan='+encodeURIComponent(ticket.clanId);
 if(location.hash===target)location.reload();else location.hash=target;
}


export async function emailRecovery(operation:'registerRecoveryEmail'|'requestEmailReset',payload:Record<string,string>){
 const capability=await rpc('list',{operation:'capabilities'});
 if(!capability.emailRecovery)throw Error('이메일 복구 기능을 업데이트 중입니다. 잠시 후 다시 시도해주세요.');
 return rpc('list',{operation,...payload});
}
