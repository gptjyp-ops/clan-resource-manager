import {CalendarDays,ChevronDown,Download} from 'lucide-react';
import PhotoPreview from './PhotoPreview';
import {getLanguage,t,useLanguage} from './lib/i18n';

const days=[
 {day:1,points:1,tasks:['장비 제작','스킬','던전']},
 {day:2,points:2,tasks:['대장간','탈것','기술 트리']},
 {day:3,points:2,tasks:['장비 제작','스킬','펫']},
 {day:4,points:2,tasks:['대장간','탈것','던전']},
 {day:5,points:2,tasks:['장비 제작','펫','기술 트리']},
 {day:6,points:4,tasks:['라이벌전','전면전']},
];
export default function WarSchedule({clanId}:{clanId?:string}){
 useLanguage();
 if(clanId==='02df2b6670884e209ab6bc4d'){
  const guide=import.meta.env.BASE_URL+'images/seapearl-clan-guide.webp';
  return <details className="war-schedule" open>
   <summary><CalendarDays size={21} aria-hidden="true"/><span><strong>SeaPearl[TLQKF] · {t('클랜 운영 안내')}</strong><small>{t('클랜전 운영 기준 · 이미지를 누르면 확대됩니다.')}</small></span><ChevronDown className="schedule-chevron" size={20} aria-hidden="true"/></summary>
   <div className="war-schedule-body"><PhotoPreview src={guide} alt={'SeaPearl[TLQKF] · '+t('클랜 운영 안내')}/><a className="schedule-download" href={guide} download="SeaPearl-TLQKF-clan-guide.webp"><Download size={16} aria-hidden="true"/>{t('안내 이미지 다운로드')}</a></div>
  </details>;
 }

 const potato=clanId==='ea36f0150d9e407d9f4329f2';
 const posterFile=potato?'potato-war-plans-v3.png':'clan-war-schedule.png';
 const src=import.meta.env.BASE_URL+'images/'+posterFile;
 const targets=[{points:5,days:[1,3,5],color:'#7debc1'},{points:7,days:[1,3,4,5],color:'#e0c3ff'},{points:3,days:[1,3,5],color:'#ffd78c'}];
 return <details className="war-schedule" open>
  <summary><CalendarDays size={21} aria-hidden="true"/><span><strong>{t('클랜전 일차별 일정')}</strong><small>{t('1~6일차 항목과 승점 확인')}</small></span><ChevronDown className="schedule-chevron" size={20} aria-hidden="true"/></summary>
  <div className="war-schedule-body">
   {potato&&<ul style={{display:'grid',gap:6}}><li style={{color:'#ffd78c'}}>{getLanguage()==='en'?'Rival battle win · 3 points: Win days 1 and 3 or days 1 and 5':'라이벌전 승리 시 3점 · 1·3일차 또는 1·5일차 승리'}</li><li style={{color:targets[0].color}}>{getLanguage()==='en'?'5-point plan: Win days 1, 3 and 5':'5점 목표 · 1·3·5일차 승리'}</li><li style={{color:targets[1].color}}>{getLanguage()==='en'?'7-point plan if we lose the rival battle: Win days 1, 3, 4 and 5':'라이벌전 패배 시 7점 목표 · 1·3·4·5일차 승리'}</li></ul>}
   <ol className="schedule-text" aria-label={t('일차별 항목과 승점')}>{days.map(({day,points,tasks})=><li key={day} style={potato&&targets[0].days.includes(day)?{background:'#124438',borderColor:'#62dcb0'}:potato&&targets[1].days.includes(day)?{background:'#352551',borderColor:'#cb9bff'}:undefined}>
    <div className="schedule-day-heading"><strong>{getLanguage()==='en'?'DAY '+day:day+t('일차')}</strong><span className="schedule-points">{t('승점')} {points}</span></div>
    {potato&&targets[1].days.includes(day)&&<div style={{display:'flex',flexWrap:'wrap',gap:8}}>{targets.filter(target=>target.days.includes(day)).map(target=><strong key={target.points} style={{color:target.color}}>{target.points===3?(getLanguage()==='en'?(day===1?'3pt: Required':'3pt: Day 3 or 5'):(day===1?'3점: 필수 승리':'3점: 3·5일차 중 택 1')):getLanguage()==='en'?`${target.points}-point win target`:`${target.points}점 승리 목표`}</strong>)}</div>}
    <ul className="schedule-tasks">{tasks.map(task=><li key={task}>{t(task)}</li>)}</ul>
   </li>)}</ol>
   <details className="schedule-poster"><summary>{t('전체 안내 이미지 보기 · 확대')}</summary><PhotoPreview src={src} alt={t('클랜전 일차별 일정')}/><a className="schedule-download" href={src} download={potato?posterFile:"POTATO-clan-war-schedule.png"}><Download size={16} aria-hidden="true"/>{t('안내 이미지 다운로드')}</a></details>
  </div>
 </details>;
}
