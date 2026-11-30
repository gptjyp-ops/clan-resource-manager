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
 const posterFile=potato?'potato-war-plans-v4.png':'clan-war-schedule.png';
 const src=import.meta.env.BASE_URL+'images/'+posterFile;
 const targets=[{"label":"1·3일차 조합","en":"Days 1 + 3","summary":"1·3일차 승리 + 라이벌전 승리","english":"Win days 1 and 3 + win the rival battle","days":[1,3,6],"color":"#7debc1","fill":"#124438","ink":"#12362d"},{"label":"1·5일차 조합","en":"Days 1 + 5","summary":"1·5일차 승리 + 라이벌전 승리","english":"Win days 1 and 5 + win the rival battle","days":[1,5,6],"color":"#ffd78c","fill":"#4a3518","ink":"#403010"},{"label":"7점 목표","en":"7-point target","summary":"라이벌전 패배 시 7점 · 1·3·4·5일차 승리","english":"Rival battle loss: Win days 1, 3, 4 and 5 for 7 points","days":[1,3,4,5],"color":"#e0c3ff","fill":"#352551","ink":"#352551"}];
 return <details className="war-schedule" open>
  <summary><CalendarDays size={21} aria-hidden="true"/><span><strong>{t('클랜전 일차별 일정')}</strong><small>{t('1~6일차 항목과 승점 확인')}</small></span><ChevronDown className="schedule-chevron" size={20} aria-hidden="true"/></summary>
  <div className="war-schedule-body">
   {potato&&<ul style={{display:'grid',gap:6}}>{targets.map(target=><li key={target.label} style={{color:target.color}}>{getLanguage()==='en'?target.english:target.summary}</li>)}</ul>}
   <ol className="schedule-text" aria-label={t('일차별 항목과 승점')}>{days.map(({day,points,tasks})=>{
    const dayTargets=potato?targets.filter(target=>target.days.includes(day)):[];
    const firstTarget=dayTargets[0];
    return <li key={day} style={firstTarget?{background:firstTarget.fill,borderColor:firstTarget.color}:undefined}>
    <div className="schedule-day-heading"><strong>{getLanguage()==='en'?'DAY '+day:day+t('일차')}</strong><span className="schedule-points">{t('승점')} {points}</span></div>
    {firstTarget&&<div style={{display:'flex',flexWrap:'wrap',gap:8}}>{dayTargets.map(target=><strong key={target.label} style={{background:target.color,color:target.ink,borderRadius:12,padding:'2px 8px'}}>{getLanguage()==='en'?target.en:target.label}</strong>)}</div>}
    <ul className="schedule-tasks">{tasks.map(task=><li key={task}>{t(task)}</li>)}</ul>
   </li>;
   })}</ol>
   <details className="schedule-poster"><summary>{t('전체 안내 이미지 보기 · 확대')}</summary><PhotoPreview src={src} alt={t('클랜전 일차별 일정')}/><a className="schedule-download" href={src} download={potato?posterFile:"POTATO-clan-war-schedule.png"}><Download size={16} aria-hidden="true"/>{t('안내 이미지 다운로드')}</a></details>
  </div>
 </details>;
}
