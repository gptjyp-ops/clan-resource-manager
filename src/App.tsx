import ClanBot from './ClanBot';
import {ResourceOverlay} from './LiveOverlay';
import {EliteBanner,ELITE_CLAN_ID} from './EliteTheme';
import {registeredThisWeek,registrationWeekStart,registrationDisplay} from './lib/weekly-registration';
import TechTreeGuide from './TechTreeGuide';
import ResourceCalculators from './ResourceCalculators';
import MemberTicketCard,{TicketImport} from './MemberTicket';
import {rememberTicket,savedTicket,forgetTicket,type MemberTicket} from './lib/member-ticket';
import WarSchedule from './WarSchedule';
import {flushErrorReports} from './lib/error-outbox';
import OperatorRecovery from './OperatorRecovery';
import EmailRecovery from './EmailRecovery';
import MemberSelfRecovery, {type RecoveryReceipt} from './MemberSelfRecovery';
import PhotoPreview from './PhotoPreview';
import AccessCodeInput from './AccessCodeInput';
import ConnectionHelp,{isConnectionError} from './ConnectionHelp';
import ResourceSummary from './ResourceSummary';
import {sortResources,nextResourceSort,sortGroups,sortLabels,type ResourceSort} from './lib/roster-sort';
import {draftRecord,putDraft,listDrafts,removeDraft,draftId,type Draft} from './lib/drafts';
import {t,tr,useLanguage,getLanguage} from './lib/i18n';
import ClanPortal from './ClanPortal';
import EliteManualRegistration,{eliteManualClanId} from './EliteManualRegistration';
import {ScanDiagnosticsPanel,isManualMergeCountReport} from './ScanDiagnostics';
import {ScanFailure,newScanReport,updateScanReports,type ScanReports} from './lib/scan-diagnostics';
import OcrCheck from './OcrCheck';
import {ascensionStatus} from '@/lib/summon-status';
import {getRecords,memberLogin,enterClanTicket,enterMemberTicket,issueMemberTicket,saveInventory,photoUrl,googleEnabled,unlockGoogle,unlockNamedClan,leaveClan,activeClanName,activeClanId,checkSaveConnection,savedAccessKey,invitedKey,directInvite,redeemDirectInvite,clanAction} from './lib/api';
import {useEffect,useState,useRef} from 'react';
import {imageFromTransfer,normalizePhoto,maximumPhotoBytes,readScreenshot} from '@/lib/photo-input';
import {Camera,Package,ShieldCheck,RefreshCw,Upload,Check,Plus,Eye,Crown} from 'lucide-react';
import {Table,TableBody,TableCell,TableHead,TableHeader,TableRow} from '@/components/ui/table';
import {Tabs,TabsList,TabsTrigger,TabsContent} from '@/components/ui/tabs';
import {Sheet,SheetContent,SheetHeader,SheetTitle,SheetDescription} from '@/components/ui/sheet';
import {Progress} from '@/components/ui/progress';
import {groups,titles,photoTitles,emptyInventory,totalMerge,quantity,approximate,validateInventory,firstMissingField,incompleteGroups,photoKinds,type Group,type Item,type Inventory,type PhotoKind,type ChangedFields} from '@/lib/inventory';
import {scanScreen,groupFor,regions} from '@/lib/screen-ocr';
type Row={nickname:string;details:Inventory;photos:Partial<Record<PhotoKind,string>>;updated_at:string};
const fmt=(n:number|null)=>n===null?t("미입력"):n.toLocaleString(getLanguage()==='en'?'en-US':'ko-KR');
const amountText=(s:string)=>quantity(s)===null?t("미입력"):(approximate(s)?t("약 "):'')+fmt(quantity(s));
function ResourceAmount({group,item}:{group:Group;item:Item}){
 const waiting=group!=='potion'&&ascensionStatus(item.level)==='승천대기';
 return <span className="resource-amount">{amountText(item.amount)}{waiting&&<span className="ascension-crown" role="img" aria-label={t("승천대기")} title={`${t("승천대기")} · ${t("승천 추천 재화량: 60k(60,000개) 이상")}`}><Crown size={16} aria-hidden="true"/></span>}</span>;
}
function PhotoUpload({needsCount,kind,file,existing,busy,onUpload,onRemove}:{needsCount?:boolean;onRemove:(kind:PhotoKind)=>void;kind:PhotoKind;file?:File;existing?:string;busy:boolean;onUpload:(file:File,kind:PhotoKind,fresh?:boolean,skipRecognition?:boolean)=>void}){
 const [url,setUrl]=useState(''),[pasteError,setPasteError]=useState(''),[reading,setReading]=useState(false);useEffect(()=>{if(!file){let active=true;setUrl('');if(existing)photoUrl(existing).then(u=>{if(active)setUrl(u);}).catch(console.error);return()=>{active=false;};}const u=URL.createObjectURL(file);setUrl(u);return()=>URL.revokeObjectURL(u);},[file,existing]);
 return <div className="photo-slot" data-photo-kind={kind} tabIndex={0} aria-label={t(photoTitles[kind])+t(" · 캡처 붙여넣기")} onPointerDown={e=>{if(!(e.target as HTMLElement).closest("button,input"))e.currentTarget.focus();}} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect=busy?'none':'copy';}} onDrop={e=>{e.preventDefault();if(busy)return;const image=imageFromTransfer(e.dataTransfer);if(image){setPasteError('');onUpload(image,kind);}else setPasteError(t("JPG, PNG, WEBP 캡처 파일을 놓아주세요."));}}>
 {url?<div className="upload has-photo"><PhotoPreview src={url} alt={t(photoTitles[kind])}/><label className="replace" htmlFor={'photo-'+kind}><Camera size={16}/> {t(photoTitles[kind])} {t(" 바꾸기")}</label></div>:<label className="upload" htmlFor={'photo-'+kind}><Upload size={24}/><strong>{t(photoTitles[kind])} {t(" 올리기")}</strong><span>{t("캡처 파일 선택 · 끌어놓기 · Ctrl+V")}</span><small>{t("JPG · PNG · WEBP / 최대 10MB")}</small></label>}<input className="sr-only" id={'photo-'+kind} type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f){setPasteError('');onUpload(f,kind);}e.target.value='';}}/>
 {needsCount&&<div role="status"><button type="button" className="capture-paste" onClick={()=>{const input=document.getElementById(kind+'-selected');input?.focus();input?.scrollIntoView({block:'center'});}}>{t("합성 수량이 비어 있어요. 여기를 눌러 사진의 ‘선택됨’ 숫자를 입력해주세요.")}</button></div>}
 <button type="button" className="capture-paste" disabled={busy||reading} onClick={async()=>{setPasteError('');setReading(true);try{onUpload(await readScreenshot(),kind);}catch(e){setPasteError(e instanceof Error?e.message:t("캡처를 붙여넣지 못했습니다."));}finally{setReading(false);}}}><Camera size={16}/>{reading?t("캡처 확인 중…"):t("복사한 캡처 붙여넣기")}</button>{file&&<button type="button" className="capture-paste" disabled={busy||reading} onClick={()=>onUpload(file,kind,true)}><RefreshCw size={16}/> {t(" 이 사진 다시 인식")}</button>}<label className="capture-paste" htmlFor={'manual-photo-'+kind}>{t('인식 없이 사진 올리기')}</label><input className="sr-only" id={'manual-photo-'+kind} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{const f=e.target.files?.[0];if(f)onUpload(f,kind,false,true);e.target.value='';}}/><button type="button" className="capture-paste" disabled={busy||(!file&&!existing)} onClick={()=>onRemove(kind)}>{t("사진 삭제")}</button><p className="helper">{t("이 사진 칸을 선택하고 Ctrl+V로 붙여넣어도 자동 인식돼요.")}</p>{pasteError&&<p className="helper" role="alert">{t(pasteError)}</p>}</div>;
}
function Evidence({id,kind}:{id:string;kind:PhotoKind}){const [url,setUrl]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false);return <div><button type="button" className="quiet" disabled={loading} onClick={async()=>{if(url){setUrl('');return;}setLoading(true);setError('');try{setUrl(await photoUrl(id));}catch(e){setError(e instanceof Error?e.message:t("사진 조회 실패"));}finally{setLoading(false);}}}><Eye size={15}/>{t(photoTitles[kind])} {loading?t("불러오는 중…"):url?t("닫기"):t("보기")}</button>{error&&<p role="alert">{t(error)}</p>}{url&&<PhotoPreview src={url} alt={t(photoTitles[kind])}/>}</div>;}
function NumberField({label,value,onChange,unit='',id,hint}:{label:string;value:string;onChange:(s:string)=>void;unit?:string;id?:string;hint?:string}){return <label className="number-field"><span>{label}{unit&&<small>{unit}</small>}</span><input id={id} aria-describedby={hint&&id?id+"-hint":undefined} inputMode="numeric" type="number" min="0" max="1000000000000" step="1" placeholder={t("미입력")} value={value} onChange={e=>onChange(e.target.value)}/>{hint&&<small id={id+"-hint"} className="helper">{hint}</small>}</label>;}
function Editor({group,item,patch,files,photos,busy,onUpload,onRemove,manual=false}:{manual?:boolean;onRemove:(kind:PhotoKind)=>void;group:Group;item:Item;patch:(key:keyof Item,value:string)=>void;files:Partial<Record<PhotoKind,File>>;photos:Partial<Record<PhotoKind,string>>;busy:boolean;onUpload:(f:File,k:PhotoKind,fresh?:boolean,skipRecognition?:boolean)=>void}){
 const kind=group as PhotoKind;const mergeKind=(group+'Merge') as PhotoKind;
 const usesManualK=manual&&group!=='potion';
 const storedCount=usesManualK&&item.amount?quantity(item.amount):null;
 const inputAmount=usesManualK
  ? /k$/i.test(item.amount)?item.amount.slice(0,-1):storedCount===null?item.amount:String(storedCount/1000)
  : item.amount;
 return <>{!manual&&<PhotoUpload kind={kind} file={files[kind]} existing={photos[kind]} busy={busy} onUpload={onUpload} onRemove={onRemove}/>}<label className="field-label">{group==='potion'?t("녹색 물약 수량"):usesManualK?t("보유 소환 재화 (K)"):t("보유 소환 재화")}<input id={group+"-amount"} inputMode="decimal" placeholder={usesManualK?'35.8':t("예: 35.8k 또는 35800")} value={inputAmount} onChange={e=>{
  const value=e.target.value;
  const numeric=value.trim().replace(/k$/i,'').trim();
  patch('amount',usesManualK?(numeric?numeric+'k':''):value);
 }}/></label><p className="helper">{item.amount&&quantity(item.amount)!==null?tr`${amountText(item.amount)}개${approximate(item.amount)&&!usesManualK?t(" · 사진의 축약 표시를 그대로 저장합니다."):''}`:manual?t("재화 수량을 직접 입력하세요."):t("사진에서 읽은 값은 등록 전에 확인해주세요.")}</p>
 {group!=='potion'&&<><div className="level-fields"><NumberField id={group+"-level"} label={t("소환 레벨")} value={item.level} onChange={s=>patch('level',s)}/>{item.level!=='100'&&<><NumberField id={group+"-progress"} label={t("현재 단계")} value={item.progress} onChange={s=>patch('progress',s)}/></>}</div><p className="helper">{t("승천 상태: ")}{t(ascensionStatus(item.level))}</p>{item.level==='100'&&<p className="helper">{t("승천 추천 재화량: 60k(60,000개) 이상")}</p>}</>}
 {(group==='egg'||group==='mount')&&<section className="merge-section"><h3>{t("합성 수량")}</h3>{!manual&&<PhotoUpload needsCount={!!files[mergeKind]&&!item.selected} kind={mergeKind} file={files[mergeKind]} existing={photos[mergeKind]} busy={busy} onUpload={onUpload} onRemove={onRemove}/>}<div className="merge-fields"><NumberField id={mergeKind+"-selected"} hint={files[mergeKind]&&item.selected===''?t("사진에 표시된 ‘선택됨’ 숫자를 이 칸에 입력해주세요."):undefined} label={manual?t("선택 수량"):t("사진 선택 수량")} value={item.selected} onChange={s=>patch('selected',s)}/><NumberField label={t("추가 수량 (+α)")} value={item.extra} onChange={s=>patch('extra',s)}/></div><p className="helper">{manual?t("선택 수량에 포함되지 않은 수량만 추가하세요."):t("사진의 ‘선택됨’ 숫자에 포함되지 않은 수량만 추가하세요.")}</p><div className="merge-total"><span>{t("합성 합계")}</span><strong>{fmt(totalMerge(item))}<small>{t("개")}</small></strong></div></section>}
 </>;
}
function Home(){
 const potatoRegistration=activeClanId==='ea36f0150d9e407d9f4329f2';
 const [potatoRoster,setPotatoRoster]=useState<import('./lib/api').PotatoMember[]|null>(null);
 const [rosterName,setRosterName]=useState('');
 const [rosterLoadFailed,setRosterLoadFailed]=useState(false);
 const [rosterRequest,setRosterRequest]=useState(0);
 const [passwordEnrollment,setPasswordEnrollment]=useState(false);
 const rosterMember=potatoRoster?.find(member=>member.nickname===rosterName);
 const canEnroll=!!rosterMember&&!rosterMember.accounts.length;
 function markRosterRegistered(name:string){
  setPotatoRoster(previous=>previous?.map(member=>member.nickname===name&&!member.accounts.length?{...member,accounts:[name]}:member)??null);
  setPasswordEnrollment(false);
 }
 async function enrollWithQr(){
  if(!canEnroll||busy||saving||loggingIn)return;
  setLoggingIn(true);setLoginError('');
  try{
   if(Object.keys(files).length||removedPhotos.length||Object.values(changedFields.current).some(keys=>keys.length))await keepDraft();
   const reply=await clanAction('enrollPotatoMemberTicket',{nickname:rosterName});
   if(!reply.token)throw Error('개인 QR을 받지 못했습니다.');
   const next:MemberTicket={v:1,clanId:activeClanId,nickname:rosterName,token:reply.token};
   rememberTicket(next);
   markRosterRegistered(rosterName);
   const row=reply.record??await enterMemberTicket(next);
   if(row.nickname!==next.nickname)throw Error(t('티켓 로그인 실패'));
   if(await edit(row,false))acceptTicket(next,true);
  }catch(e){setLoginError(e instanceof Error?e.message:'개인 QR을 발급하지 못했습니다.');}
  finally{setLoggingIn(false);}
 }

 useEffect(()=>{
  if(!potatoRegistration||!googleEnabled)return;
  let active=true;
  void clanAction('potatoOpenRoster').then(reply=>{
   if(!active)return;
   const roster=reply.potatoRoster;
   if(roster?.length)setPotatoRoster(roster);
   else setRosterLoadFailed(true);
  }).catch(()=>{if(active)setRosterLoadFailed(true);});
  return ()=>{active=false;};
 },[potatoRegistration,rosterRequest]);
 const [manualRegistration,setManualRegistration]=useState(false);
 const manual=potatoRegistration&&manualRegistration;
 const [ticket,setTicket]=useState<MemberTicket|null>(null);
 const [checkingTicket,setCheckingTicket]=useState(()=>!potatoRegistration&&googleEnabled&&!!savedTicket(activeClanId));
 const [ticketIssued,setTicketIssued]=useState(false);
 // Only a server-verified clan administrator ticket enables copying on the roster.
 const [copyPlanTicket,setCopyPlanTicket]=useState<MemberTicket|null>(null);
 useEffect(()=>{
  setCopyPlanTicket(null);
  if(!potatoRegistration||!googleEnabled||!ticket||ticket.clanId!==activeClanId||sessionStorage.getItem('clanAdminQrLoggedOut:'+ticket.clanId))return;
  let live=true;
  void clanAction('adminTicketLogin',{clanId:ticket.clanId,nickname:ticket.nickname,token:ticket.token}).then(reply=>{
   if(live&&reply.clan?.id===ticket.clanId&&reply.adminToken)setCopyPlanTicket(ticket);
  }).catch(()=>{ /* Regular member tickets cannot copy operation notices. */ });
  return()=>{live=false;};
 },[potatoRegistration,ticket]);
 const canCopyPlans=!!ticket&&copyPlanTicket===ticket;
 function acceptTicket(next:MemberTicket,issued=false){rememberTicket(next);setTicket(next);setTicketIssued(issued);rememberMember();}
 async function importTicket(next:MemberTicket){const row=await enterMemberTicket(next);if(await edit(row))acceptTicket(next);}
 async function rotateTicket(){if(!ticket)return;const r=await issueMemberTicket(ticket.nickname,ticket.token);acceptTicket({...ticket,token:r.token},true);if(r.recoveryCode)setRecoveryReceipt({nickname:ticket.nickname,code:r.recoveryCode});}
 async function logoutTicket(){try{if(Object.keys(files).length||removedPhotos.length||Object.values(changedFields.current).some(keys=>keys.length))await keepDraft();}catch{setError(t('임시 보관에 실패했습니다. 저장 공간을 확인하고 화면을 닫지 마세요.'));return;}forgetTicket(activeClanId);setTicket(null);setPassword('');setLoginPassword('');setRecoveryEmail('');setInputGuide('');setNickname('');setInventory(emptyInventory());setPhotos({});setFiles({});setRemovedPhotos([]);changedFields.current={};setShowMemberLogin(true);setNotice(t('이 기기에서 로그아웃했습니다. 저장한 QR 티켓으로 다시 들어올 수 있습니다.'));}
 useEffect(()=>{const previous=savedTicket(activeClanId);if(potatoRegistration||!googleEnabled||!previous){setCheckingTicket(false);return;}let live=true;enterMemberTicket(previous).then(async row=>{if(live){if(await edit(row))acceptTicket(previous);}}).catch(e=>{if(live)setError(e instanceof Error?t(e.message):t('티켓 로그인 실패'));}).finally(()=>{if(live)setCheckingTicket(false);});return()=>{live=false;};},[]);

 const memberEntryKey='clanMemberRegistered:'+activeClanId;
 const [showMemberLogin,setShowMemberLogin]=useState(()=>{try{return potatoRegistration||localStorage.getItem(memberEntryKey)==='1';}catch{return false;}});
 function rememberMember(){try{localStorage.setItem(memberEntryKey,'1');}catch{}setShowMemberLogin(true);}

 const [recoveryReceipt,setRecoveryReceipt]=useState<RecoveryReceipt>();
 const [recoveryEmail,setRecoveryEmail]=useState(''),[emailNotice,setEmailNotice]=useState('');
 const [clanName,setClanName]=useState(activeClanName);
 const [diagnostics,setDiagnostics]=useState<ScanReports>({});
 const [latestScanKind,setLatestScanKind]=useState<PhotoKind>();
 const [allRecords,setRecords]=useState<Row[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [saveComplete,setSaveComplete]=useState('');
 useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),8000);return()=>clearTimeout(timer);},[notice]);
 const [resourceSort,setResourceSort]=useState<ResourceSort>(null);
 const [registrationNow,setRegistrationNow]=useState(()=>Date.now());
 useEffect(()=>{const update=()=>setRegistrationNow(Date.now());const timer=setInterval(update,30000);window.addEventListener('focus',update);document.addEventListener('visibilitychange',update);return()=>{clearInterval(timer);window.removeEventListener('focus',update);document.removeEventListener('visibilitychange',update);};},[]);
 const weekNow=Math.max(registrationNow,Date.now());
 const weekOffset=potatoRegistration?15*60*60*1000:0;
 const rankingNow=weekNow-weekOffset;
 const weekStart=registrationWeekStart(rankingNow)+weekOffset;
 function registrationRow(row:Row){
  const saved=Date.parse(row.updated_at);
  return weekOffset&&Number.isFinite(saved)?{...row,updated_at:new Date(saved-weekOffset).toISOString()}:row;
 }
 const activeRecords=potatoRegistration?(potatoRoster??[]).flatMap(member=>{const row=allRecords.find(r=>r.nickname===(member.accounts[0]||member.nickname));return row?[{...row,nickname:member.nickname}]:[];}):allRecords;
 const records=sortResources(activeRecords,resourceSort,weekNow);
 const weeklyRecords=records.filter(r=>registeredThisWeek(registrationRow(r),rankingNow));
 const rosterRecords=potatoRegistration?weeklyRecords:records;
 const registrationCounts=records.reduce((counts,row)=>{
  const display=registrationDisplay(registrationRow(row),rankingNow);
  if(display.status==='complete')counts.complete++;
  else if(display.label==='합성 미입력')counts.merge++;
  else counts.resource++;
  return counts;
 },{merge:0,resource:0,complete:0});

 const weekDate=new Date(weekStart).toLocaleDateString(getLanguage()==='en'?'en-US':'ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric'});
 const [loginName,setLoginName]=useState(''),[loginPassword,setLoginPassword]=useState(''),[loggingIn,setLoggingIn]=useState(false),[loginError,setLoginError]=useState('');
 const [nickname,setNickname]=useState(''),[password,setPassword]=useState(''),[inventory,setInventory]=useState(emptyInventory);
 const startingWithPassword=canEnroll&&passwordEnrollment&&nickname===rosterName;
 useEffect(()=>{setRecoveryEmail('');setEmailNotice('');},[nickname]);
 const [files,setFiles]=useState<Partial<Record<PhotoKind,File>>>({}),[photos,setPhotos]=useState<Partial<Record<PhotoKind,string>>>({});
 const [removedPhotos,setRemovedPhotos]=useState<PhotoKind[]>([]);
 const changedFields=useRef<ChangedFields>({});
 const [saveMode,setSaveMode]=useState<'all'|'partial'>('all');
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[saving,setSaving]=useState(false),[tab,setTab]=useState<Group>('skill'),[detail,setDetail]=useState<Row|null>(null),[dashboardView,setDashboardView]=useState<'mine'|'clan'>('mine');
 const [drafts,setDrafts]=useState<Draft[]>([]),[draftStatus,setDraftStatus]=useState(''),[connectionStatus,setConnectionStatus]=useState(''),[checkingConnection,setCheckingConnection]=useState(false);
 const draftTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),draftEpoch=useRef(0);
 function draftSnapshot(){return draftRecord(activeClanId,{nickname,inventory,changedFields:changedFields.current,files,photos,saveMode,removedPhotos});}
 async function keepDraft(){clearTimeout(draftTimer.current);const snapshot=draftSnapshot();await putDraft(snapshot);setDraftStatus(t("이 기기에 임시 보관했습니다. 서버 등록은 아직 완료되지 않았습니다."));setDrafts(await listDrafts(activeClanId));return snapshot.id;}
 useEffect(()=>{let live=true;listDrafts(activeClanId).then(values=>{if(live)setDrafts(values);}).catch(()=>{if(live)setDraftStatus(t("임시 보관을 사용할 수 없습니다. 이 화면을 닫기 전에 서버에 저장해주세요."));});return()=>{live=false;};},[]);
 useEffect(()=>{
  clearTimeout(draftTimer.current);const epoch=++draftEpoch.current;
  if(saving||(!Object.values(changedFields.current).some(keys=>keys.length)&&!Object.keys(files).length&&!removedPhotos.length))return;
  const snapshot=draftSnapshot();setDraftStatus(t("입력 내용을 이 기기에 임시 보관 중…"));
  draftTimer.current=setTimeout(()=>{putDraft(snapshot).then(async()=>{const values=await listDrafts(activeClanId);if(draftEpoch.current===epoch){setDrafts(values);setDraftStatus(t("이 기기에 임시 보관했습니다. 서버 등록은 아직 완료되지 않았습니다."));}}).catch(()=>{if(draftEpoch.current===epoch)setDraftStatus(t("임시 보관에 실패했습니다. 저장 공간을 확인하고 화면을 닫지 마세요."));});},500);
  return()=>clearTimeout(draftTimer.current);
 },[nickname,inventory,files,photos,removedPhotos,saveMode,busy,saving]);
 async function restoreDraft(draft:Draft){if(busy||saving||loggingIn)return;if(potatoRegistration&&draft.nickname!==rosterName){setDraftStatus('선택한 닉네임의 임시 보관본만 불러올 수 있습니다.');return;}if(ticket&&draft.nickname.trim().normalize('NFKC')!==ticket.nickname){setDraftStatus(t('현재 QR과 같은 닉네임의 임시 보관본만 불러올 수 있습니다.'));return;}setInputGuide('');try{if(Object.keys(files).length||removedPhotos.length||Object.values(changedFields.current).some(keys=>keys.length)){await keepDraft();draft=(await listDrafts(activeClanId)).find(d=>d.id===draft.id)||draft;}clearTimeout(draftTimer.current);++draftEpoch.current;setDiagnostics({});setLatestScanKind(undefined);setNickname(draft.nickname);setInventory(structuredClone(draft.inventory));changedFields.current=structuredClone(draft.changedFields);setFiles(draft.files);setPhotos(draft.photos);setRemovedPhotos(draft.removedPhotos||[]);setSaveMode(draft.saveMode);setPassword('');setError('');setConnectionStatus('');setNotice(potatoRegistration||ticket?t('임시 보관 내용을 불러왔습니다. 확인 후 저장해주세요.'):t("임시 보관 내용을 불러왔습니다. 비밀번호를 다시 입력하고 서버에 저장해주세요."));}catch{setError(t("현재 입력을 임시 보관하지 못해 불러오기를 중단했습니다."));}}
 async function reconnect(){setCheckingConnection(true);setConnectionStatus(t("저장 연결 확인 중…"));try{await checkSaveConnection();setConnectionStatus(ticket?t('연결을 확인했습니다. 재화를 입력한 뒤 저장해주세요.'):t("저장 연결이 준비됐습니다. 비밀번호를 입력하고 저장 버튼을 눌러주세요."));}catch(e){setConnectionStatus(e instanceof Error?t(e.message):t("저장 연결을 확인하지 못했습니다. 잠시 후 다시 시도해주세요."));}finally{setCheckingConnection(false);}}
 async function refresh(){setLoading(true);try{const rows=await getRecords();setClanName(activeClanName);setRecords(rows.map((r:Row)=>({...r,details:{...emptyInventory(),...r.details}})));setError('');}catch(e){setError(e instanceof Error?e.message:t("현황을 불러오지 못했습니다."));}finally{setLoading(false);}}
 useEffect(()=>{refresh();const retry=()=>void flushErrorReports().catch(()=>{});retry();const timer=setInterval(retry,60000);window.addEventListener('online',retry);return()=>{clearInterval(timer);window.removeEventListener('online',retry);};},[]);
 useEffect(()=>{const context=(document as any).modelContext;if(!context?.registerTool)return;const lifecycle=new AbortController();Promise.resolve(context.registerTool({name:'read_clan_resources',description:t("클랜원이 등록한 재화·소환 레벨·합성 수량을 읽습니다."),inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true,untrustedContentHint:true},async execute(){return {records:await getRecords()};}},{signal:lifecycle.signal})).catch(console.error);return()=>lifecycle.abort();},[]);
 function selectResource(group:Group){setInputGuide('');setTab(group);requestAnimationFrame(()=>document.getElementById('resource-editor')?.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}));}
 function patch(g:Group,key:keyof Item,value:string){setInputGuide('');changedFields.current[g]=Array.from(new Set([...(changedFields.current[g]||[]),key]));setInventory(v=>({...v,[g]:{...v[g],[key]:value}}));}
 const uploading=useRef(false),scanController=useRef<AbortController|null>(null);
 useEffect(()=>()=>{scanController.current?.abort();},[]);
 function cancelScan(){scanController.current?.abort();scanController.current=null;uploading.current=false;setBusy(false);setProgress(0);setNotice(t('사진 인식을 취소했습니다. 다른 사진을 선택할 수 있습니다.'));}
 function removePhoto(kind:PhotoKind){if(saving)return;cancelScan();setFiles(previous=>{const next={...previous};delete next[kind];return next;});setPhotos(previous=>{const next={...previous};delete next[kind];return next;});setRemovedPhotos(previous=>Array.from(new Set([...previous,kind])));setDiagnostics(previous=>{const next={...previous};delete next[kind];return next;});setError('');setNotice(t('사진을 삭제 목록에 넣었습니다. 수량은 유지되며 비밀번호를 입력하고 저장하면 서버 사진도 삭제됩니다.'));}

 async function upload(file:File,kind:PhotoKind,fresh=false,skipRecognition=false){
 if(uploading.current||saving)return;
 setError('');setNotice('');setLatestScanKind(kind);const normalized=normalizePhoto(file);if(!normalized||file.size>maximumPhotoBytes){const report=newScanReport(file,kind,fresh);report.issues=[{code:'IMG-02',message:'사진은 JPG, PNG, WEBP로 10MB 이하로 올려주세요.'}];setDiagnostics(previous=>updateScanReports(previous,report));setError(t("IMG-02 · 사진은 JPG, PNG, WEBP로 10MB 이하로 올려주세요."));return;}file=normalized;if(skipRecognition){setFiles(previous=>({...previous,[kind]:file}));setRemovedPhotos(previous=>previous.filter(k=>k!==kind));setDiagnostics(previous=>{const next={...previous};delete next[kind];return next;});setNotice(t('사진만 교체했습니다. 수량을 직접 확인하고 비밀번호를 입력해 저장해주세요.'));return;}uploading.current=true;const controller=new AbortController();scanController.current=controller;
 setBusy(true);setProgress(0);const g=groupFor(kind);
 try{const result=await scanScreen(file,kind,n=>{if(scanController.current===controller)setProgress(n);},fresh,controller.signal);if(controller.signal.aborted||scanController.current!==controller)return;setDiagnostics(previous=>updateScanReports(previous,result.diagnostics));if(result.diagnostics.issues.some(i=>i.code==='OCR-06')){setError(result.diagnostics.issues.map(i=>`${i.code} · ${t(photoTitles[kind])}: ${t(i.message)}`).join(' / '));return;}setFiles(v=>({...v,[kind]:file}));setRemovedPhotos(previous=>previous.filter(k=>k!==kind));changedFields.current[g]=Array.from(new Set([...(changedFields.current[g]||[]),...Object.keys(result.item) as (keyof Item)[]]));setInventory(v=>{const next={...v[g]};for(const r of regions[kind])if(r.field==='ratio'){next.progress='';next.target='';}else next[r.field]='';return {...v,[g]:{...next,...result.item}};});if(isManualMergeCountReport(result.diagnostics)){setNotice(t("합성 수량을 읽지 못했어요. 사진의 ‘선택됨’ 숫자를 ‘사진 선택 수량’ 칸에 입력해주세요."));return;}if(result.diagnostics.issues.length)setError(result.diagnostics.issues.map(i=>`${i.code} · ${t(photoTitles[kind])}: ${t(i.message)}`).join(' / '));else setNotice(tr`${t(photoTitles[kind])}를 읽었습니다. 수량과 레벨을 사진과 비교해주세요.`);}catch(e){if(controller.signal.aborted||scanController.current!==controller)return;const report=e instanceof ScanFailure?e.report:newScanReport(file,kind,fresh);if(!(e instanceof ScanFailure))report.issues=[{code:'OCR-05',message:'사진 인식 처리 중 오류가 발생했습니다.'}];setDiagnostics(previous=>updateScanReports(previous,report));setError(e instanceof ScanFailure?e.message:t("OCR-05 · 사진 인식 처리 중 오류가 발생했습니다."));}finally{if(scanController.current===controller){scanController.current=null;uploading.current=false;setBusy(false);}}
 }
 const [inputGuide,setInputGuide]=useState('');
 function guideInput(group:Group,id:string,message:string){
  setTab(group);
  setInputGuide(t(titles[group])+' · '+message);
  requestAnimationFrame(()=>{
   const input=document.getElementById(id);
   input?.focus({preventScroll:true});
   input?.scrollIntoView({block:'center'});
  });
 }
 async function save(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  if(busy||saving||loggingIn||uploading.current)return;
  if(potatoRegistration&&(!rosterName||nickname!==rosterName||!potatoRoster?.some(m=>m.nickname===rosterName))){setError('현재 명단에서 닉네임을 선택해주세요.');return;}
  setError('');setNotice('');setSaveComplete('');setInputGuide('');
  for(const g of groups){
   const field=saveMode==='all'&&firstMissingField(g,inventory[g]);
   if(field){
    const label=field==='amount'?t("보유 수량"):field==='level'?t("소환 레벨"):t("현재 단계");
    return guideInput(g,g+'-'+field,label+' · '+t("빈칸에 숫자를 입력해주세요."));
   }
   if((g==='egg'||g==='mount')&&files[g+'Merge' as PhotoKind]&&!inventory[g].selected.trim())
    return guideInput(g,g+'Merge-selected',t("사진에 표시된 ‘선택됨’ 숫자를 이 칸에 입력해주세요."));
  }
  try{validateInventory(inventory);}catch(e){
   const msg=e instanceof Error?e.message:t("입력값을 확인해주세요.");
   if(msg==='재화를 하나 이상 입력해주세요.')return guideInput(tab,tab+'-amount',t("재화를 하나 이상 입력해주세요."));
   setInputGuide(t(msg));document.getElementById('resource-editor')?.scrollIntoView({block:'start'});return;
  }
  setSaving(true);let keptDraft:string|undefined;try{try{keptDraft=await keepDraft();}catch{setDraftStatus(t("임시 보관에 실패했습니다. 저장 공간을 확인하고 화면을 닫지 마세요."));}let credential=password;
 const own=googleEnabled&&ticket?.nickname===nickname.trim().normalize('NFKC')?ticket:null;
 if(own)credential=own.token;
 const d=await saveInventory(nickname,credential,inventory,files,changedFields.current,own&&password?password:undefined,removedPhotos,recoveryEmail.trim()||undefined,potatoRegistration);if(potatoRegistration)setRosterRequest(v=>v+1);if(startingWithPassword)markRosterRegistered(nickname);setEmailNotice(d.emailWarning|| (d.emailSent?t('인증 메일을 보냈습니다. 메일의 인증 버튼을 눌러야 복구 이메일 등록이 완료됩니다.'):''));setRecoveryEmail('');setRemovedPhotos([]);if(d.passwordUpdated){forgetTicket(activeClanId);setTicket(null);setTicketIssued(false);}rememberMember();if(d.recoveryCode)setRecoveryReceipt({nickname:nickname.trim().normalize('NFKC'),code:d.recoveryCode});clearTimeout(draftTimer.current);++draftEpoch.current;changedFields.current={};if(keptDraft)try{await removeDraft(keptDraft);setDrafts(await listDrafts(activeClanId));setDraftStatus(t("서버 등록 완료 · 해당 임시 보관본을 정리했습니다."));}catch{setDraftStatus(t("서버 등록은 완료됐지만 임시 보관본 정리를 확인하지 못했습니다."));}if(d.details)setInventory(d.details);if(d.photos){setPhotos(d.photos);setFiles({});}await refresh();setNotice(tr`${nickname}님의 ${saveMode==='all'?t("스킬·알·탈것·물약 전체 재화"):t("입력한 재화")}를 저장했습니다.`);setPassword('');setSaveComplete(nickname.trim());setDashboardView('clan');requestAnimationFrame(()=>document.getElementById('save-complete')?.focus());}catch(e){setError('SAVE-01 · '+(e instanceof Error?e.message:t("저장 실패")));}finally{setSaving(false);}}
 async function issueTicketFromPassword(){if(busy||saving||loggingIn)return;if(!loginName.trim()||loginPassword.length<6){setLoginError(t('닉네임과 수정 비밀번호를 먼저 입력해주세요.'));return;}setLoggingIn(true);setLoginError('');setError('');try{if(Object.keys(files).length||removedPhotos.length||Object.values(changedFields.current).some(keys=>keys.length))await keepDraft();const r=await issueMemberTicket(loginName,loginPassword,true);acceptTicket({v:1,clanId:activeClanId,nickname:r.record.nickname,token:r.token},true);if(r.recoveryCode)setRecoveryReceipt({nickname:r.record.nickname,code:r.recoveryCode});setLoginPassword('');setPassword('');await edit(r.record,false);setNotice(t('QR 티켓을 발급했습니다. 티켓 이미지를 꼭 저장해주세요.'));}catch(e){setLoginError(e instanceof Error?t(e.message):t('티켓 발급 실패'));}finally{setLoggingIn(false);}}
 async function loginMine(e:React.FormEvent){e.preventDefault();if(busy||saving||loggingIn)return;setLoggingIn(true);setLoginError('');setError('');try{const row=await memberLogin(loginName,loginPassword);await edit(row);forgetTicket(activeClanId);setTicket(null);setTicketIssued(false);rememberMember();setLoginPassword('');setNotice(t('저장된 내 재화를 불러왔습니다.'));}catch(e){setLoginError(e instanceof Error?t(e.message):t('로그인 실패'));}finally{setLoggingIn(false);}}
 async function edit(row:Row,scrollToForm=true){if(busy||saving)return;try{if(Object.keys(files).length||removedPhotos.length||Object.values(changedFields.current).some(keys=>keys.length))await keepDraft();}catch{setError(t("현재 입력을 임시 보관하지 못해 불러오기를 중단했습니다."));return;}clearTimeout(draftTimer.current);++draftEpoch.current;changedFields.current={};setDraftStatus('');setConnectionStatus('');setSaveMode('partial');setDiagnostics({});setLatestScanKind(undefined);setNickname(row.nickname);setInputGuide('');setRecoveryEmail('');setInventory(structuredClone(row.details));setPhotos(row.photos);setRemovedPhotos([]);setFiles({});setPassword('');setDetail(null);setDashboardView('mine');setNotice(t(potatoRegistration?'선택한 닉네임의 재화를 불러왔습니다. 변경 후 바로 저장하세요.':googleEnabled&&savedTicket(activeClanId)?.nickname===row.nickname?'QR 티켓으로 내 재화를 불러왔습니다. 변경 후 저장해주세요.':'수정 비밀번호를 입력한 뒤 변경한 내용을 등록해주세요.'));if(scrollToForm)requestAnimationFrame(()=>document.getElementById('registration')?.scrollIntoView({behavior:'smooth'}));return true;}
 async function selectPotato(name:string){
  if(!name||!potatoRoster?.some(m=>m.nickname===name)||busy||saving||loggingIn)return;
  setLoggingIn(true);setLoginError('');
  try{
   const reply=await clanAction('potatoOpenRecord',{nickname:name});
   const record=reply.record;
   const row:Row=record?{...record,nickname:name,details:{...emptyInventory(),...record.details}}:{nickname:name,details:emptyInventory(),photos:{},updated_at:''};
   if(await edit(row,false)){setRosterName(name);setSaveComplete('');setNotice(record?'기존 재화를 불러왔습니다.':'재화를 바로 등록할 수 있습니다.');}
  }catch(e){setLoginError(e instanceof Error?e.message:'재화 정보를 불러오지 못했습니다.');}
  finally{setLoggingIn(false);}
 }
 const missing=incompleteGroups(inventory);
 const totals=groups.map(g=>records.reduce((sum,r)=>sum+(quantity(r.details[g].amount)||0),0));
 return <main onPaste={e=>{if(detail||manual||(potatoRegistration&&(!rosterName||loggingIn)))return;const image=imageFromTransfer(e.clipboardData);if(!image)return;e.preventDefault();const slot=(e.target as HTMLElement).closest('[data-photo-kind]'),kind=slot?.getAttribute('data-photo-kind');void upload(image,photoKinds.includes(kind as PhotoKind)?kind as PhotoKind:tab);}}><header className="topbar"><a className="brand" href={import.meta.env.BASE_URL}><span className="brand-icon"><Package size={23}/></span><span>{activeClanId===ELITE_CLAN_ID?"ELITE 재화관리 ":t("클랜 재화관리 ")}<small>{t("포지마스터")}</small></span></a><span className="clan-badge"><ShieldCheck size={15}/> {clanName.replace(/^우리 클랜$/,t("우리 클랜")).replace(/^서버 /,t("서버 "))} {googleEnabled&&<button className="quiet" onClick={leaveClan}>{t("나가기")}</button>}</span></header><div className="workspace"><EliteBanner/>
 <section className="page-heading"><div><p className="eyebrow">CLAN INVENTORY</p><h1>{t("함께 모으는 재화 현황")}</h1><p>{t("사진을 올리고 확인한 수량을 공유하세요.")}</p></div><button className="quiet" onClick={refresh} disabled={loading}><RefreshCw size={16} className={loading?'spin':''}/>{t("현황 새로고침")}</button></section>
 {activeClanId==='ea36f0150d9e407d9f4329f2'&&Date.now()<Date.parse('2026-10-25T09:00:00+09:00')&&<aside role="note" style={{margin:'0 0 20px',padding:'18px 20px',border:'1px solid #b59150',borderRadius:12,background:'#302b21',color:'#f5dfb5',lineHeight:1.8}}><strong>{t('10월 19일 재화 초기화 안내')}</strong><p style={{margin:'6px 0 0'}}>{t('한국 시간 10월 19일 등록·수정한 기록은 유지했습니다. 이전 기록의 보유 수량·합성 수량과 사진은 초기화했으니 이번 주 재화를 다시 등록해주세요.')}</p><small>{t('닉네임·로그인 정보·소환 레벨·단계는 유지됩니다. 이번 초기화는 일회성 처리입니다.')}</small></aside>}
 {saveComplete&&<section id="save-complete" className="save-complete" role="status" tabIndex={-1}><Check size={28} aria-hidden="true"/><div><h2>{t('재화 등록이 완료됐습니다.')}</h2><p>{saveComplete} · {t('저장된 내용을 클랜 현황에서 확인하세요.')}</p></div><button type="button" className="quiet" onClick={()=>{setSaveComplete('');setDashboardView('mine');requestAnimationFrame(()=>document.getElementById('registration')?.scrollIntoView({behavior:'smooth'}));}}>{t('내 재화 다시 수정')}</button></section>}
 <nav className="dashboard-tabs" aria-label={t("재화 화면 선택")}><button type="button" className={dashboardView==='mine'?'active':''} aria-pressed={dashboardView==='mine'} onClick={()=>setDashboardView('mine')}>{t("내 재화")}</button><button type="button" className={dashboardView==='clan'?'active':''} aria-pressed={dashboardView==='clan'} onClick={()=>setDashboardView('clan')}>{t("클랜 현황")}</button></nav>
 {<ResourceOverlay title={clanName} values={groups.map((g,i)=>({label:t(titles[g]),value:records.some(r=>quantity(r.details[g].amount)!==null)?(g==='potion'?totals[i].toLocaleString('ko-KR'):(totals[i]/1000).toLocaleString('ko-KR',{maximumFractionDigits:3})+'K'):(getLanguage()==='en'?'Not registered':'미등록')}))} registration={getLanguage()==='en'?weeklyRecords.length+' registered this week':weeklyRecords.length+'명 이번 주 등록'} loading={loading} error={error} onRefresh={()=>{if(!loading&&!saving&&!busy)void refresh();}} showSchedule={activeClanId!=='02df2b6670884e209ab6bc4d'}/>}
 {(dashboardView==='clan'||(!potatoRegistration&&showMemberLogin))&&<WarSchedule clanId={activeClanId} canCopyPlans={canCopyPlans}/>}
 {potatoRegistration&&dashboardView==='clan'&&<TechTreeGuide/>}
 {!potatoRegistration&&dashboardView==='mine'&&ticket&&<><MemberTicketCard newlyIssued={ticketIssued} ticket={ticket} clanName={clanName} disabled={busy||saving||loggingIn} onForget={()=>void logoutTicket()} onRotate={rotateTicket}/><ResourceSummary inventory={inventory}/></>}
 {!potatoRegistration&&dashboardView==='mine'&&!checkingTicket&&!ticket&&!showMemberLogin&&<button type="button" className="capture-paste" onClick={()=>setShowMemberLogin(true)}>{t('기존 회원 로그인 · QR 티켓 발급')}</button>}
 {!potatoRegistration&&dashboardView==='mine'&&!checkingTicket&&!ticket&&<details className="ticket-import"><summary>{t('예전에 발급한 QR 티켓으로 본인 확인')}</summary><TicketImport onImport={importTicket} disabled={busy||saving||loggingIn}/></details>}
 {!potatoRegistration&&dashboardView==='mine'&&checkingTicket&&<p role="status">{t('개인 QR 확인 중…')}</p>}
 {!potatoRegistration&&dashboardView==='mine'&&!checkingTicket&&showMemberLogin&&!ticket&&<><section className="panel member-login"><h2>{potatoRegistration?'내 닉네임 선택':t('내 재화 불러오기')}</h2>{potatoRegistration&&googleEnabled&&!potatoRoster&&(rosterLoadFailed?<div role="status"><p>클랜원 명단을 불러오지 못했습니다.</p><button type="button" className="capture-paste" onClick={()=>{setRosterLoadFailed(false);setRosterRequest(previous=>previous+1);}}>명단 다시 불러오기</button></div>:<p role="status">클랜원 명단을 불러오는 중입니다.</p>)}<p className="helper">{t('수정 비밀번호로 로그인하거나, 같은 닉네임·비밀번호로 QR 티켓을 발급할 수 있습니다.')}</p><form onSubmit={potatoRoster?e=>{e.preventDefault();void issueTicketFromPassword();}:loginMine}>{potatoRoster?<><label>게임 닉네임<select required value={rosterName} onChange={e=>{const name=e.target.value;setRosterName(name);setPasswordEnrollment(false);setLoginError('');setLoginName(potatoRoster.find(member=>member.nickname===name)?.accounts[0]||'');}}><option value="">닉네임 선택</option>{potatoRoster.map(member=><option key={member.nickname}>{member.nickname}</option>)}</select></label>{(()=>{const accounts=potatoRoster.find(member=>member.nickname===rosterName)?.accounts??[];return accounts.length>1?<label>기존 등록 이름<select value={loginName} onChange={e=>setLoginName(e.target.value)}>{accounts.map(name=><option key={name}>{name}</option>)}</select></label>:rosterName&&!accounts.length?<div className="save-mode">
 <button type="button" disabled={loggingIn||busy||saving} onClick={()=>void enrollWithQr()}>개인 QR 발급 · 자동 로그인</button>
 <button type="button" disabled={loggingIn||busy||saving} onClick={()=>{setNickname(rosterName);setPassword('');setPasswordEnrollment(true);requestAnimationFrame(()=>document.getElementById('registration')?.scrollIntoView({block:'start'}));}}>비밀번호로 등록</button>
 </div>:null;})()}</>:<label>{t('게임 닉네임')}<input required maxLength={24} autoComplete="username" value={loginName} onChange={e=>setLoginName(e.target.value)}/></label>}{!canEnroll&&<><label>{t('본인 수정 비밀번호')}<input required type="password" minLength={6} maxLength={100} autoComplete="current-password" value={loginPassword} onChange={e=>setLoginPassword(e.target.value)}/></label><button type="submit" disabled={busy||saving||loggingIn||(!!potatoRoster&&!loginName)}>{loggingIn?t('불러오는 중…'):potatoRoster?'로그인 · 개인 QR 발급':t('로그인 · 내 재화 보기')}</button><p className="helper">{t('QR 발급 후에도 기존 비밀번호로 로그인할 수 있습니다. 티켓 이미지를 꼭 저장해주세요.')}</p><button type="button" className="capture-paste" disabled={busy||saving||loggingIn} onClick={()=>void issueTicketFromPassword()}>{loggingIn?t('처리 중…'):t('QR 티켓 새로 발급')}</button></>}</form>{loginError&&<p className="message error" role="alert">{loginError}</p>}<EmailRecovery disabled={busy||saving||loggingIn}/><MemberSelfRecovery disabled={busy||saving||loggingIn} receipt={recoveryReceipt} onReceipt={setRecoveryReceipt}/></section><ResourceSummary inventory={inventory}/></>}
 {potatoRegistration&&dashboardView==='mine'&&<section className="panel member-login"><h2>내 닉네임 선택</h2><p className="helper">클랜원 목록에서 본인 닉네임을 선택하면 비밀번호·QR 없이 재화를 등록할 수 있습니다.</p>{potatoRoster?<label className="field-label">게임 닉네임 ({potatoRoster.length}명)<select value={rosterName} disabled={busy||saving||loggingIn} onChange={e=>void selectPotato(e.target.value)}><option value="" disabled>닉네임 선택</option>{potatoRoster.map(member=><option key={member.nickname} value={member.nickname}>{member.nickname}</option>)}</select></label>:rosterLoadFailed?<button type="button" className="capture-paste" onClick={()=>{setRosterLoadFailed(false);setRosterRequest(v=>v+1);}}>명단을 불러오지 못했습니다 · 다시 시도</button>:<p role="status">클랜원 명단을 불러오는 중입니다.</p>}{loggingIn&&<p role="status">기존 재화 확인 중…</p>}{loginError&&<p role="alert" className="message error">{loginError}</p>}{rosterName&&!loggingIn&&<ResourceSummary inventory={inventory}/>}</section>}
 {potatoRegistration&&dashboardView==='mine'&&showMemberLogin&&<><WarSchedule clanId={activeClanId} canCopyPlans={canCopyPlans}/><TechTreeGuide/></>}
 {dashboardView==='clan'&&<><ResourceSummary totals={totals} counts={groups.map(g=>weeklyRecords.filter(r=>r.details[g].amount!=='').length)} weekly={true} estimated={groups.map(g=>records.some(r=>approximate(r.details[g].amount)))} mergeTotals={(['egg','mount'] as const).map(g=>records.reduce((sum,r)=>sum+(totalMerge(r.details[g])??0),0))} mergeCounts={(['egg','mount'] as const).map(g=>weeklyRecords.filter(r=>totalMerge(r.details[g])!==null).length)}/>
 <div className="merge-summary"><span>{t('이번 주 등록 ')}<strong aria-live="polite">{weeklyRecords.length}{t('명')}</strong></span><span>{t('이번 주 미등록 ')}<strong>{(potatoRegistration?(potatoRoster?.length??0):records.length)-weeklyRecords.length}{t('명')}</strong></span></div><p className="helper">{weekDate} {potatoRegistration?'00:00':'09:00'} ~ · {potatoRegistration?t('한국 시간 일요일에서 월요일로 넘어가는 자정 기준 · 재화를 하나라도 저장한 회원을 집계합니다. 부분 등록·수정도 포함됩니다.'):t('한국 시간 매주 일요일 오전 9시 기준 · 재화를 하나라도 저장한 회원을 집계합니다. 부분 등록·수정도 포함됩니다.')}{' '}{t(potatoRegistration?'미등록 인원은 현재 클랜원 명단 기준입니다.':'미등록 인원은 기존 등록 명단 기준입니다.')}</p></>}
 {dashboardView==='clan'&&<ResourceCalculators key={activeClanId+':clan'} clanId={activeClanId} scope="clan" skill={records.some(r=>quantity(r.details.skill.amount)!==null)?totals[0]:null} mount={records.some(r=>quantity(r.details.mount.amount)!==null)?totals[2]:null} eggMerge={records.some(r=>totalMerge(r.details.egg)!==null)?records.reduce((sum,r)=>sum+(totalMerge(r.details.egg)??0),0):null} mountMerge={records.some(r=>totalMerge(r.details.mount)!==null)?records.reduce((sum,r)=>sum+(totalMerge(r.details.mount)??0),0):null}/>}
 <div className="columns single-view">{dashboardView==='mine'&&!checkingTicket&&(potatoRegistration?!!rosterName&&nickname===rosterName&&!loggingIn:(!potatoRoster||ticket||startingWithPassword))&&<section className="panel registration" id="registration"><div className="panel-heading"><div><span className="eyebrow">MY RESOURCES</span><h2>{t("내 재화 등록")}</h2></div>{showMemberLogin?<span className="step-badge">{t(manual?"수기 입력 · 확인 · 등록":"사진 · 확인 · 등록")}</span>:<button type="button" className="quiet" style={{fontSize:14}} onClick={()=>setShowMemberLogin(true)}>{t("기존 회원 로그인")}</button>}</div>{!showMemberLogin&&<p className="helper" style={{padding:'0 24px'}}>{t(potatoRegistration?"닉네임을 입력하고 사진 또는 수기로 재화를 등록하세요. 별도 회원가입은 필요하지 않습니다.":"처음이라면 아래에서 닉네임과 사진을 입력하고 재화를 등록하세요. 별도 회원가입은 필요하지 않습니다.")}</p>}<form onSubmit={save}><label className="field-label" htmlFor="nickname">{t("게임 닉네임")}</label><input id="nickname" disabled={busy||saving||potatoRegistration||!!ticket||startingWithPassword} required maxLength={24} placeholder={t("게임에서 사용하는 닉네임")} value={nickname} onChange={e=>setNickname(e.target.value)}/>
 <section aria-label={t("임시 보관과 저장 연결")} className="draft-status"><p className="helper">{t("입력값과 사진은 이 기기·브라우저에 임시 보관됩니다. 비밀번호는 보관하지 않습니다. 브라우저 데이터를 지우거나 비공개 모드로 사용하면 복구되지 않을 수 있습니다.")}</p>{draftStatus&&<p role="status">{draftStatus}</p>}{drafts.some(d=>!potatoRegistration||d.nickname===rosterName)&&<details><summary>{t("임시 보관 불러오기")}</summary>{drafts.filter(d=>!potatoRegistration||d.nickname===rosterName).map(draft=><p key={draft.id}><button type="button" className="capture-paste" disabled={busy||saving} onClick={()=>void restoreDraft(draft)}>{draft.nickname||t("닉네임 미입력")} · {new Date(draft.updatedAt).toLocaleString(getLanguage()==='en'?'en-US':'ko-KR')} · {t("불러오기")}</button></p>)}</details>}<button type="button" className="capture-paste" disabled={busy||saving||checkingConnection} onClick={()=>void reconnect()}>{checkingConnection?t("연결 확인 중…"):t("저장 연결 다시 확인")}</button>{connectionStatus&&<p role="status">{connectionStatus}</p>}</section>
 {potatoRegistration&&<div className="save-mode" role="group" aria-label={t("등록 방식")}>
 <button type="button" className={!manual?'active':''} aria-pressed={!manual} disabled={busy||saving} onClick={()=>setManualRegistration(false)}>{t("사진으로 등록")}</button>
 <button type="button" className={manual?'active':''} aria-pressed={manual} disabled={busy||saving} onClick={()=>setManualRegistration(true)}>{t("수기로 등록")}</button>
 </div>}
 {manual&&Object.keys(files).length>0&&<p className="helper">{t("사진 모드에서 추가한 사진도 함께 저장됩니다. 사진을 빼려면 사진 등록으로 돌아가 제거하세요.")}</p>}
 <div className="save-mode" role="group" aria-label={t("저장 방식")}><button type="button" className={saveMode==='all'?'active':''} disabled={busy||saving} onClick={()=>setSaveMode('all')}>{t("전체 모아서 저장")}</button><button type="button" className={saveMode==='partial'?'active':''} disabled={busy||saving} onClick={()=>setSaveMode('partial')}>{t("일부 항목 저장")}</button></div><p className="helper">{saveMode==='all'?(manual?t("스킬 → 알 → 탈것 → 물약 순서로 수량을 입력하세요."):t("스킬 → 알 → 탈것 → 물약 순서로 사진을 올리세요. 탭을 바꿔도 입력한 내용은 유지됩니다.")):t("변경한 항목만 저장합니다. 빈칸과 수정하지 않은 재화·사진은 기존 기록을 유지합니다.")}</p>
 <fieldset id="resource-editor" style={{scrollMarginTop:20}} disabled={busy||saving} className="editor-fieldset"><Tabs value={tab} onValueChange={v=>selectResource(v as Group)}><TabsList className="resource-tabs">{groups.map(g=><TabsTrigger key={g} value={g}>{g==='potion'?t("물약"):g==='egg'?t("알"):t(titles[g])}</TabsTrigger>)}</TabsList>{inputGuide&&<p role="alert" data-inventory-validation="true" style={{color:"#ffda75",padding:12}}>{inputGuide}</p>}{groups.map(g=><TabsContent key={g} value={g}><Editor manual={manual} group={g} item={inventory[g]} patch={(k,s)=>patch(g,k,s)} files={files} photos={photos} busy={busy||saving} onUpload={upload} onRemove={removePhoto}/></TabsContent>)}</Tabs></fieldset>
 <ScanDiagnosticsPanel reports={diagnostics} latest={latestScanKind}/>
 {busy&&<div className="scan-status" role="status"><span>{t("사진에서 숫자를 읽고 있습니다… ")}{progress}%</span><Progress value={progress}/><button type="button" className="capture-paste" onClick={cancelScan}>{t("인식 취소 · 다른 사진 선택")}</button></div>}
 {saveMode==='all'&&<button type="button" className="next-resource" disabled={busy||saving} onClick={()=>{const next=groups[groups.indexOf(tab)+1];if(next)selectResource(next);else document.getElementById('save-review')?.scrollIntoView({behavior:'smooth',block:'center'});}}>{groups[groups.indexOf(tab)+1]?(manual?tr`다음: ${t(titles[groups[groups.indexOf(tab)+1]])} 입력하기`:tr`다음: ${t(titles[groups[groups.indexOf(tab)+1]])} 사진 올리기`):t("전체 내역 확인하기")}</button>}
 <section className="save-review" id="save-review" aria-label={t("전체 저장 내역")}><h3>{t("한 번에 저장할 내역 ")}<small>{4-missing.length}{t("/4 항목 완료")}</small></h3>{groups.map(g=><button key={g} type="button" disabled={busy||saving} className={missing.includes(g)?'incomplete':''} onClick={()=>selectResource(g)}><span><strong>{t(titles[g])}</strong><small>{g==='potion'?t("수량만 저장"):tr`${inventory[g].level||t("미입력")}레벨 · ${inventory[g].level==='100'?t("최대"):(inventory[g].progress||t("미입력"))+' '+t("단계")}`}{(g==='egg'||g==='mount')&&tr` · 합성 ${fmt(totalMerge(inventory[g]))}`}</small></span><span>{inventory[g].amount||t("미입력")}<small>{missing.includes(g)?t("확인 필요"):t("입력 완료")}</small></span></button>)}</section>
 {potatoRegistration?<p className="helper" role="status">비밀번호 없이 선택한 닉네임으로 저장합니다.</p>:ticket?<><p className="helper" role="status">{t('QR 로그인 중 · 비밀번호 없이 저장할 수 있습니다.')}</p><details><summary>{t('비밀번호 방식으로 전환 (선택)')}</summary><label className="field-label" htmlFor="password">{t('새 수정 비밀번호')}</label><input id="password" onInvalid={e=>{const section=e.currentTarget.closest('details');if(section)section.open=true;}} disabled={busy||saving} type="password" minLength={6} maxLength={100} autoComplete="new-password"  value={password} onChange={e=>setPassword(e.target.value)}/><p className="helper">{t('비워두면 QR 로그인을 유지합니다. 비밀번호를 입력하고 저장하면 비밀번호 방식으로 전환되며 기존 QR은 무효화됩니다.')}</p></details></>:<><label className="field-label" htmlFor="password">{startingWithPassword?"새 개인 비밀번호 (6자 이상)":t("본인 수정 비밀번호")}</label><input id="password" disabled={busy||saving} type="password" minLength={6} maxLength={100} required autoComplete="off" placeholder={t("6자 이상 · 다음 수정 때도 사용")} value={password} onChange={e=>setPassword(e.target.value)}/><p className="helper">{t("신규 회원은 최초 저장에 사용할 비밀번호를 정해주세요. 저장 후 ‘기존 회원 로그인 · QR 티켓 발급’에서 개인 QR을 발급받으세요. 기존 회원은 등록한 비밀번호를 입력해주세요.")}</p></>}
 
 {!potatoRegistration&&googleEnabled&&<label className="field-label">{t('복구 이메일')}<input type="email" autoComplete="email" maxLength={254} required={!ticket&&!records.some(r=>r.nickname===nickname.trim().normalize('NFKC'))} disabled={busy||saving} value={recoveryEmail} onChange={e=>setRecoveryEmail(e.target.value)}/><span className="helper">{ticket?t('QR 로그인 시 복구 이메일은 선택입니다. 재화 수량을 입력한 뒤 저장해주세요.'):t('신규 회원은 복구 이메일을 입력해주세요. 기존 회원은 비워두면 유지됩니다. 메일 인증 후 사용할 수 있습니다.')}</span></label>}
 {saveMode==='all'&&missing.length>0&&<p className="helper" role="status">{t("전체 저장 전 입력할 재화")} · {missing.map(g=>t(titles[g])).join(', ')}. {t("일부만 입력했다면 ‘일부 항목 저장’을 선택하세요.")}</p>}
 <button className="submit" type="submit" disabled={busy||saving}>{saving?t("저장 중…"):<><Check size={18}/>{saveMode==='all'?t("4종 재화 한 번에 저장"):t("입력한 재화 저장")}</>}</button><p className="helper center">{saveMode==='all'?t("네 종류의 재화와 올린 사진·합성 수량을 한 번에 저장합니다."):t("빈칸은 삭제하지 않습니다. 0을 입력하면 해당 수량만 0으로 수정됩니다.")}</p></form></section>}
 {dashboardView==='clan'&&<section className="panel roster"><div className="panel-heading"><div><span className="eyebrow">CLAN OVERVIEW</span><div className="roster-title-line"><h2>{t("클랜원 재화 ")}<span className="count">{weeklyRecords.length}{t('명 이번 주 등록')}</span></h2><div className="registration-counts" aria-live="polite"><span className="missing-merge">{t('합성 미입력')} <strong>{registrationCounts.merge}{t('명')}</strong></span><span className="missing-resource" title={t('이번 주 미등록과 재화 일부 미입력 포함')}>{t('재화 미입력')} <strong>{registrationCounts.resource}{t('명')}</strong></span><span className="input-complete">{t('입력 완료')} <strong>{registrationCounts.complete}{t('명')}</strong></span></div></div></div><span className="meta" aria-live="polite">{resourceSort?`${t(sortLabels[resourceSort.group])} · ${t(resourceSort.direction==='desc'?"내림차순":"오름차순")}`:t("등록 · 승천 우선순")}</span></div>
 <div className="resource-sort" role="group" aria-label={t("재화 정렬")}><button type="button" className={!resourceSort?'active':''} aria-pressed={!resourceSort} onClick={()=>setResourceSort(null)}>{t("등록 · 승천 우선순")}</button>{sortGroups.map(g=><button key={g} type="button" className={resourceSort?.group===g?'active':''} aria-pressed={resourceSort?.group===g} onClick={()=>setResourceSort(current=>nextResourceSort(current,g))}>{t(sortLabels[g])} {resourceSort?.group===g?(resourceSort.direction==='desc'?`↓ ${t("내림차순")}`:`↑ ${t("오름차순")}`):'↕'}</button>)}</div><p className="sort-help">{potatoRegistration?t("이번 주 재화를 등록한 회원만 표시합니다."):t("기본 순서는 이번 주 등록 회원 중 승천대기 항목이 많은 순이며, 미등록 회원은 아래에 표시합니다.")} {t("버튼을 다시 누르면 정렬 방향이 바뀝니다. 미등록·합성 미등록은 내림차순에서 미입력이 많은 순, 오름차순에서 적은 순입니다. 재화 수량 미입력은 마지막에 표시합니다.")}</p>
 <p className="helper registration-legend" style={{display:'flex',gap:16,flexWrap:'wrap'}}>{!potatoRegistration&&<span style={{color:'#ff7b85'}}>{t('미등록')}</span>}<span style={{color:'#f6d65b'}}>{t('합성·재화 일부 미입력')}</span><span style={{color:'#55dfc5'}}>{t('전체 입력 완료')}</span></p>
 {loading&&rosterRecords.length===0?<div className="empty">{t("현황을 불러오고 있습니다.")}</div>:rosterRecords.length===0?<div className="empty"><span className="empty-icon"><Package size={35}/></span><h3>{potatoRegistration?t("이번 주 재화 등록이 없습니다."):t("첫 재화를 등록해주세요")}</h3><p>{t("클랜원이 올린 최신 수량이")}<br/>{t("이곳에 모이고 합계에 반영됩니다.")}</p></div>:<Table className="resource-roster-table" data-mobile-sort={resourceSort&&resourceSort.group!=='registration'&&resourceSort.group!=='mergeRegistration'?resourceSort.group.replace(/Merge$/,''):undefined}><TableHeader><TableRow><TableHead>{t("닉네임 / 등록일")}</TableHead><TableHead className="number" data-resource="skill">{t("스킬")}</TableHead><TableHead className="number" data-resource="egg">{t("알 재화 / 합성")}</TableHead><TableHead className="number" data-resource="mount">{t("탈것 재화 / 합성")}</TableHead><TableHead className="number" data-resource="potion">{t("물약")}</TableHead></TableRow></TableHeader><TableBody>{rosterRecords.map(row=><TableRow key={row.nickname} data-registration-status={registrationDisplay(registrationRow(row),rankingNow).status}><TableCell><button className="nickname" style={{color:registrationDisplay(registrationRow(row),rankingNow).color}} onClick={()=>setDetail(row)}>{row.nickname}</button><span className="date" style={{color:registrationDisplay(registrationRow(row),rankingNow).color}}>{t(registrationDisplay(registrationRow(row),rankingNow).label)}</span><span className="date">{new Date(row.updated_at).toLocaleString(getLanguage()==='en'?'en-US':'ko-KR',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</span></TableCell>{groups.map(g=><TableCell key={g} className="number" data-resource={g}><ResourceAmount group={g} item={row.details[g]}/>{(g==='egg'||g==='mount')&&<span className="date">{t("합성 ")}{fmt(totalMerge(row.details[g]))}</span>}</TableCell>)}</TableRow>)}</TableBody></Table>}
 <div className="roster-note"><ShieldCheck size={18}/><p>{t("닉네임을 누르면 소환 레벨·진행도·합성 내역과 사진을 볼 수 있어요.")}<br/>{t("k로 표시된 수량과 그 합계는 ‘약’으로 표시합니다.")}</p></div></section>}</div>
 {!potatoRegistration&&dashboardView==='mine'&&<EmailRecovery disabled={busy||saving} nickname={nickname} credential={ticket?.nickname===nickname?ticket.token:''}/>}
 {emailNotice&&<p role="status">{t(emailNotice)}</p>}
 {dashboardView==='mine'&&<ResourceCalculators key={activeClanId+':mine'} clanId={activeClanId} scope="mine" mountMerge={totalMerge(inventory.mount)} eggMerge={totalMerge(inventory.egg)} skill={quantity(inventory.skill.amount)} mount={quantity(inventory.mount.amount)}/>}
 {dashboardView==='mine'&&!showMemberLogin&&<><WarSchedule clanId={activeClanId} canCopyPlans={canCopyPlans}/>{activeClanId==='ea36f0150d9e407d9f4329f2'&&<TechTreeGuide/>}</>}
 {error&&<ConnectionHelp error={error} screen="재화 현황 및 등록" busy={checkingConnection} onRetry={isConnectionError(error)?()=>void reconnect():undefined}/>}{notice&&<div className="message success" role="status"><span>{t(notice)}</span><button type="button" className="notice-close" aria-label={t('안내 닫기')} onClick={()=>setNotice('')}>×</button></div>}
 <ClanBot/>
 <footer>FORGE MASTER <span>{t("클랜 재화 현황 · ")}<a href={import.meta.env.BASE_URL+'#manage='+activeClanId}>{t("클랜장 관리")}</a></span></footer></div>
 <Sheet open={!!detail} onOpenChange={open=>{if(!open)setDetail(null);}}><SheetContent className="detail-sheet overflow-y-auto"><SheetHeader><SheetTitle>{detail?.nickname}{t("님의 재화")}</SheetTitle><SheetDescription>{t("개인별 최신 등록 현황")}</SheetDescription></SheetHeader>{detail&&<div className="detail-body">{groups.map(g=><section className="detail-group" key={g}><h3>{t(titles[g])}</h3><dl><div><dt>{t("보유 재화")}</dt><dd>{amountText(detail.details[g].amount)}{detail.details[g].amount&&<small>{t("원래 표시: ")}{detail.details[g].amount}</small>}</dd></div>{g!=='potion'&&<><div><dt>{t("소환 레벨")}</dt><dd>{detail.details[g].level||t("미입력")}</dd></div><div><dt>{t("승천 상태")}</dt><dd>{t(ascensionStatus(detail.details[g].level))}{detail.details[g].level==='100'&&<small>{t("승천 추천 재화량: 60k(60,000개) 이상")}</small>}</dd></div><div><dt>{t("현재 단계")}</dt><dd>{detail.details[g].level==='100'?t("최대"):detail.details[g].progress||t("미입력")}</dd></div></>}{(g==='egg'||g==='mount')&&<div><dt>{t("합성 수량")}</dt><dd>{fmt(totalMerge(detail.details[g]))}<small>{t("사진 ")}{detail.details[g].selected||t("미입력")} {t(" + 추가 ")}{detail.details[g].extra||'0'}</small></dd></div>}</dl></section>)}<div className="evidence-links">{photoKinds.filter(k=>detail.photos[k]).map(k=><Evidence key={detail.nickname+':'+k+':'+detail.photos[k]} id={detail.photos[k]!} kind={k}/>)}</div><button className="submit" disabled={busy||saving} onClick={()=>void (potatoRegistration?selectPotato(detail.nickname):edit(detail))}>{t("내 재화 수정하기")}</button></div>}</SheetContent></Sheet>
 </main>;
}

export default function App(){useLanguage();useEffect(()=>{const navigate=()=>location.reload();window.addEventListener('hashchange',navigate);return()=>window.removeEventListener('hashchange',navigate);},[]);const [ready,setReady]=useState(!googleEnabled),[key,setKey]=useState(()=>invitedKey||savedAccessKey()),[checking,setChecking]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(directInvite!==null||ready||!googleEnabled||!location.hash||new URLSearchParams(location.hash.slice(1)).has('join')||activeClanId===eliteManualClanId||(activeClanId==='ea36f0150d9e407d9f4329f2'&&(!!invitedKey||!!savedAccessKey()))||new URLSearchParams(location.hash.slice(1)).has('manage')||location.hash==='#clans')return;const stored=savedTicket(activeClanId);if(!stored)return;let live=true;setChecking(true);(savedAccessKey()?getRecords():enterClanTicket(stored)).then(()=>{if(live)setReady(true);}).catch(e=>{if(live)setError(e instanceof Error?e.message:t('티켓 로그인 실패'));}).finally(()=>{if(live)setChecking(false);});return()=>{live=false;};},[ready]);
 useEffect(()=>{
  if(!googleEnabled||directInvite===null)return;
  let live=true;
  setChecking(true);
  redeemDirectInvite(directInvite).then(()=>{
   if(!live)return;
   setReady(true);
  })
   .catch(e=>{if(live)setError(e instanceof Error?e.message:t('초대 링크로 입장하지 못했습니다.'));})
   .finally(()=>{if(live)setChecking(false);});
  return()=>{live=false;};
 },[]);
 useEffect(()=>{
  if(!googleEnabled||directInvite!==null||activeClanId!=='ea36f0150d9e407d9f4329f2'||!invitedKey)return;
  let live=true;setChecking(true);unlockGoogle(invitedKey).then(()=>{if(live)setReady(true);}).catch(e=>{if(live)setError(e instanceof Error?e.message:'초대 링크를 확인해주세요.');}).finally(()=>{if(live)setChecking(false);});return()=>{live=false;};
 },[]);
 const [clanName,setClanName]=useState('');const joinSlug=new URLSearchParams(location.hash.slice(1)).get('join');const commonEntry=!location.hash||joinSlug!==null;
 useEffect(()=>{
  if(directInvite!==null||commonEntry||ready||!new URLSearchParams(location.hash.slice(1)).has('clan')||!savedAccessKey()||(activeClanId!=='ea36f0150d9e407d9f4329f2'&&savedTicket(activeClanId)))return;
  let live=true;
  getRecords().then(()=>{if(live)setReady(true);}).catch(()=>{});
  return()=>{live=false;};
 },[commonEntry,ready]);
 async function enter(e?:React.FormEvent){e?.preventDefault();setChecking(true);setError('');try{if(commonEntry){await unlockNamedClan(clanName,key,joinSlug??undefined);return;}await unlockGoogle(key);setReady(true);}catch(e){setError(e instanceof Error?e.message:t("연결 실패"));}finally{setChecking(false);}}if(location.hash==='#operator-recovery')return <OperatorRecovery/>;if(location.hash==='#ocr-check')return <OcrCheck/>;if(location.hash==='#clans'||new URLSearchParams(location.hash.slice(1)).has('manage'))return <ClanPortal/>;if(ready)return activeClanId===eliteManualClanId?<EliteManualRegistration/>:<Home/>;if(googleEnabled&&directInvite!==null)return <main><div className="workspace" style={{maxWidth:500,paddingTop:64}}><section className="panel registration">
 <h1>{t("클랜 재화관리")}</h1>
 {error?<><ConnectionHelp error={error} screen="초대 링크 및 기존 코드 입장" busy={checking}/><button type="button" className="submit" disabled={checking} onClick={()=>location.reload()}>{t("다시 시도")}</button></>:<p role="status">{t("연결 확인 중…")}</p>}
 </section></div></main>;if(commonEntry)return <main><div className="workspace" style={{maxWidth:500,paddingTop:48}}><section className="panel registration">
 <h1>클랜 재화관리</h1>
 <section aria-label={t("개인 QR로 로그인")} style={{margin:24}}>
  <p className="helper">{t("저장한 개인 QR 티켓 이미지를 선택해 로그인하세요.")}</p>
  <TicketImport disabled={checking} onImport={async ticket=>{
   setChecking(true);setError('');
   try{await enterClanTicket(ticket);}finally{setChecking(false);}
  }}/>
 </section>
 <details style={{margin:24}} open={joinSlug!==null?true:undefined}>
  <summary>{t("처음 등록하거나 클랜 비밀번호로 입장하기")}</summary>
  <p className="helper">{t("신규 회원은 클랜장에게 받은 초대 링크로 입장하세요. 재화를 처음 저장한 뒤 개인 QR 티켓을 발급받아 저장하고, 다음부터는 QR로 로그인하세요.")}</p>
 <form onSubmit={enter}>
  {joinSlug?<p>클랜 입장 링크 · {joinSlug}</p>:<label className="number-field"><span>클랜 이름</span><input value={clanName} onChange={e=>setClanName(e.target.value)} required maxLength={100} autoComplete="off" disabled={checking}/></label>}
  <label className="field-label" htmlFor="clan-key">클랜 입장 비밀번호</label>
  <AccessCodeInput value={key} onChange={setKey} disabled={checking}/>
  <button className="submit" disabled={checking||(!joinSlug&&!clanName.trim())||!key.trim()}>{checking?'입장 확인 중…':'클랜 입장'}</button>
  {error&&<ConnectionHelp error={error} screen="클랜 이름으로 입장" busy={checking} onRetry={()=>void enter()}/>}
 </form>
 </details>
 {!joinSlug&&<section aria-label={t("신규 클랜 등록")} style={{margin:24,padding:16,border:'1px solid currentColor',borderRadius:12}}>
  <h2 style={{margin:0,fontSize:'1.05rem'}}>{t("처음 이용하는 클랜인가요?")}</h2>
  <p style={{margin:'4px 0 12px'}}>{t("클랜장이 먼저 클랜을 등록하고 초대 링크와 개인 QR 발급 방법을 클랜원에게 안내하세요.")}</p>
  <a className="submit" style={{display:'flex',alignItems:'center',justifyContent:'center',borderRadius:8,textDecoration:'none',minHeight:44}} href={import.meta.env.BASE_URL+'#clans'}>{t("신규 클랜 등록")}</a>
 </section>}
 <p><a href={import.meta.env.BASE_URL+'#clans'}>클랜장 관리</a></p>
 </section></div></main>;
 return <main><div className="workspace" style={{maxWidth:500,paddingTop:64}}><section className="panel registration"><EliteBanner compact/><div className="panel-heading"><h1>{t("클랜 재화관리")}</h1></div><p>{invitedKey?t("초대 링크의 입장 코드가 입력되었습니다. 아래 버튼을 눌러 클랜에 들어가세요."):t("클랜장이 알려준 입장 비밀번호 또는 기존 입장 코드를 입력해주세요.")}</p>{activeClanId!==eliteManualClanId&&<div style={{marginBlock:24}}><TicketImport disabled={checking} onImport={async ticket=>{setChecking(true);setError('');try{await enterClanTicket(ticket);}finally{setChecking(false);}}}/><p>{t("저장한 개인 티켓 사진으로 클랜 입장과 내 재화 로그인을 한 번에 할 수 있습니다.")}</p></div>}<form onSubmit={enter}><label className="field-label" htmlFor="clan-key">{t("입장 비밀번호 / 기존 입장 코드")}</label><AccessCodeInput value={key} onChange={setKey} disabled={checking}/><button className="submit" disabled={checking}>{checking?t("연결 확인 중…"):t("클랜 현황 열기")}</button>{error&&<ConnectionHelp error={error} screen="초대 링크 및 기존 코드 입장" busy={checking} onRetry={()=>void enter()}/>}</form><p><a href={import.meta.env.BASE_URL+'#clans'}>{t("새 클랜 만들기 · 클랜장 관리")}</a></p></section></div></main>;}

