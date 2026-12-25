import {useEffect,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {getLanguage} from './lib/i18n';
const lang=(ko:string,en:string)=>getLanguage()==='en'?en:ko;

type PipApi={requestWindow:(options:{width:number;height:number})=>Promise<Window>};
const pipApi=()=> (window as Window & {documentPictureInPicture?:PipApi}).documentPictureInPicture;
const shell:CSSProperties={background:'#18232f',color:'#f3f7fc',border:'1px solid #4d657e',borderRadius:12,boxShadow:'0 10px 34px #0007',fontFamily:'system-ui,sans-serif',fontSize:14,lineHeight:1.45,boxSizing:'border-box',overflow:'auto'};
const action:CSSProperties={background:'#29415a',color:'#fff',border:'1px solid #6885a2',padding:'7px 12px',borderRadius:7,cursor:'pointer',fontSize:13,minHeight:36};
export default function LiveOverlay({title,children,height=320,onOpenChange,onRefresh}:{title:string;children:ReactNode;height?:number;onOpenChange?:(open:boolean)=>void;onRefresh?:()=>void}){
 const [mode,setMode]=useState<'closed'|'page'|'pip'>('closed');
 const [host,setHost]=useState<HTMLElement|null>(null);
 const pip=useRef<Window|null>(null);
 const opening=useRef(false);
 const alive=useRef(true);
 const callback=useRef(onOpenChange);
 const refresh=useRef(onRefresh);
 callback.current=onOpenChange;
 refresh.current=onRefresh;
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;pip.current?.close();pip.current=null;};},[]);
 useEffect(()=>{callback.current?.(mode!=='closed');},[mode]);
 useEffect(()=>{if(mode==='closed'||!refresh.current)return;refresh.current();const id=window.setInterval(()=>refresh.current?.(),60000);return()=>window.clearInterval(id);},[mode]);
 function close(){const w=pip.current;pip.current=null;w?.close();setHost(null);setMode('closed');}
 async function open(){
  if(mode!=='closed'||opening.current)return;
  const api=pipApi();
  if(!api){setMode('page');return;}
  opening.current=true;
  try{
   const w=await api.requestWindow({width:400,height});
   if(!alive.current){w.close();return;}
   pip.current=w;
   w.document.title=title;
   w.document.body.style.cssText='margin:0;background:#18232f;';
   const node=w.document.createElement('div');
   w.document.body.appendChild(node);
   w.addEventListener('pagehide',()=>{if(alive.current&&pip.current===w){pip.current=null;setHost(null);setMode('closed');}},{once:true});
   setHost(node);setMode('pip');
  }catch{if(alive.current)setMode('page');}finally{opening.current=false;}
 }
 const panel=mode==='closed'?null:<aside aria-label={title} style={{...shell,...(mode==='page'?{position:'fixed',zIndex:1000,right:12,bottom:12,width:'min(400px,calc(100vw - 24px))',maxHeight:'min(72vh,650px)'}:{minHeight:'100vh',borderRadius:0,border:0})}}>
  <header style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,padding:'12px 14px',borderBottom:'1px solid #4d657e',position:'sticky',top:0,background:'#18232f',zIndex:1}}><strong>{title}</strong><button type="button" style={action} onClick={close} aria-label={lang("오버레이 닫기","Close overlay")}>{lang("닫기 ×","Close ×")}</button></header>
  <div style={{padding:12}}>{children}</div>
 </aside>;
 return <>
  <button type="button" className="capture-paste" onClick={()=>mode==='closed'?void open():close()} aria-expanded={mode!=='closed'}>{mode==='closed'?lang('실시간 오버레이 열기 ↗','Open live overlay ↗'):lang('실시간 오버레이 닫기','Close live overlay')}</button>
  {mode==='page'&&<p role="status" style={{fontSize:12}}>{lang('이 브라우저에서는 사이트 안에 작은 창으로 표시합니다.','This browser displays the overlay inside the site.')}</p>}
  {mode==='pip'&&host?createPortal(panel,host):mode==='page'?createPortal(panel,document.body):null}
 </>;
}

const dayTasks=['휴식·다음 클랜전 준비','장비 제작 · 스킬 · 던전','대장간 · 탈것 · 기술 트리','장비 제작 · 스킬 · 펫','대장간 · 탈것 · 던전','장비 제작 · 펫 · 기술 트리','라이벌전 · 전면전'];
const dayTasksEn=['Rest and prepare','Equipment · Skills · Dungeon','Forge · Mounts · Tech tree','Equipment · Skills · Pets','Forge · Mounts · Dungeon','Equipment · Pets · Tech tree','Rival battle · All-out war'];
export function warDay(now:number){
 // KST 09:00 equals UTC 00:00. Tuesday starts day one.
 return (new Date(now).getUTCDay()+6)%7;
}
type ResourceValue={label:string;value:string};
export function ResourceOverlay({title,values,registration,loading,error,onRefresh,showSchedule=true}:{title:string;values:ResourceValue[];registration:string;loading:boolean;error:string;onRefresh:()=>void;showSchedule?:boolean}){
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{const id=window.setInterval(()=>setNow(Date.now()),30000);return()=>window.clearInterval(id);},[]);
 const day=warDay(now);
 return <LiveOverlay title={title+lang(' · 재화 현황',' · Resources')} onRefresh={onRefresh}>
  {showSchedule&&<div style={{padding:'8px 0 12px',borderBottom:'1px solid #4d657e'}}><strong>{day?lang(day+'일차 기본 일정','Day '+day+' schedule'):lang('클랜전 준비일','War preparation')}</strong><div style={{marginTop:4,color:'#d1dfef'}}>{lang(dayTasks[day],dayTasksEn[day])}</div><small>{lang('실제 클랜장 오더는 별도 확인','Check actual clan orders separately')}</small></div>}
  <p style={{margin:'12px 0 8px',color:'#d1dfef'}}>{lang('등록된 클랜 재화 합계','Registered clan resources')} · {registration}</p>
  <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>{values.map(({label,value})=><div key={label} style={{background:'#233549',borderRadius:8,padding:10}}><div style={{fontSize:12,color:'#d1dfef'}}>{label}</div><strong style={{fontSize:19,overflowWrap:'anywhere'}}>{value}</strong></div>)}</div>
  <div style={{marginTop:12,display:'flex',alignItems:'center',gap:8,justifyContent:'space-between'}}><small role="status">{loading?lang('불러오는 중…','Loading…'):error?lang('오류 · 기존 자료 확인','Error · check previous data'):lang('60초마다 갱신 · 게임 직접 연동 아님','Refreshes every 60s · not game-linked')}</small><button type="button" style={action} disabled={loading} onClick={onRefresh}>{lang('새로고침','Refresh')}</button></div>
 </LiveOverlay>;
}
