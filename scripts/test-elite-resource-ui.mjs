// Real browser regression for the Elite registration component. No production API calls.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {spawn,spawnSync} from 'node:child_process';
import {build} from 'vite';
import react from '@vitejs/plugin-react';

const opponentFixture={"week":"2026-12-22","name":"QA opponent","tag":"QA","server":27,"serverRank":1,"globalRank":1,"tier":"S","power":"1T","tech":"0%","members":"1/50","online":1,"join":"테스트","weakest":"1T","growth":"0","rankingSnapshot":"test","detailSnapshot":"test","source":"https://example.invalid","rankingSource":"https://example.invalid","summary":"테스트 데이터","roster":[{"nickname":"QA player","role":"R1","power":"1T","league":"테스트"}]};
const expectedRoster=JSON.parse(fs.readFileSync('src/EliteManualRegistration.tsx','utf8').match(/const eliteRosterNames=(\[[^\n]+?\]) as const;/)[1]);
assert.ok(expectedRoster.length>0&&new Set(expectedRoster.map(n=>n.toLowerCase())).size===expectedRoster.length,'duplicate or empty roster');
const chrome=process.env.CHROME_BIN||['google-chrome','google-chrome-stable','chromium','chromium-browser'].find(bin=>spawnSync(bin,['--version'],{encoding:'utf8'}).status===0);
if(!chrome){
 if(process.env.CI)throw Error('Chrome is required for the Elite browser check in CI');
 console.log('Elite browser check skipped: local Chrome is unavailable.'); 
}else{
const temp=fs.mkdtempSync(path.join(process.cwd(),'.elite-ui-qa-'));
let server;
try{
 const entry=path.join(temp,'index.html');
 fs.writeFileSync(entry,'<!doctype html><html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body data-clan-theme="elite"><div id="root"></div><script type="module" src="./harness.jsx"></script></body></html>');
 fs.writeFileSync(path.join(temp,'harness.jsx'),`
import React from 'react';
import {createRoot} from 'react-dom/client';
import '../src/elite.css';
import '../src/style.css';
import EliteManualRegistration from '../src/EliteManualRegistration';
let fakeNow=Date.parse('2026-12-28T08:59:59.999+09:00');
Date.now=()=>fakeNow;
createRoot(document.getElementById('root')).render(<EliteManualRegistration/>);
const check=(condition,message)=>{if(!condition)throw Error(message);};
const until=async(fn)=>{for(let i=0;i<120;i++){const r=fn();if(r)return r;await new Promise(resolve=>setTimeout(resolve,30));}throw Error('UI did not reach expected state');};
const field=(name)=>document.querySelector('input[name="'+name+'"]');
(async()=>{
 try{
  const select=await until(()=>{const el=document.querySelector('.elite-register-form select');return el&&!el.disabled?el:null});
  await until(()=>document.querySelector('.eo-record')?.textContent.includes('QA opponent'));
  fakeNow=Date.parse('2026-12-28T09:00:00.000+09:00');
  window.dispatchEvent(new Event('focus'));
  await until(()=>!document.querySelector('.elite-opponents'));
  const expectedRoster=${JSON.stringify(expectedRoster)};
  check(JSON.stringify([...select.options].filter(opt=>opt.value).map(opt=>opt.value).sort())===JSON.stringify([...expectedRoster].sort()),'nickname options do not match verified roster');
  const cards=[...document.querySelectorAll('.elite-input-card')];
  const titles=cards.map(card=>card.querySelector('h2').textContent.trim());
  check(JSON.stringify(titles)===JSON.stringify(['스킬','알','탈것','녹색 물약']),'wrong or decorated section headings');
  check(new Set(cards.map(card=>getComputedStyle(card.querySelector('h2')).backgroundColor)).size===4,'header colors are indistinguishable');
  check(cards.every(card=>getComputedStyle(card).borderRadius==='0px'),'resource groups are not rectangular');
  const form=document.querySelector('.elite-register-form');
  const submit=form.querySelector('button[type="submit"],button.submit');
  check(submit.disabled,'submission must require member selection');
  for(let i=0;i<cards.length;i++){
   const card=cards[i],rect=card.getBoundingClientRect();
   check(rect.width>150&&rect.left>=0&&rect.right<=innerWidth+1,'section outside viewport at '+innerWidth);
   if(i)check(rect.top>=cards[i-1].getBoundingClientRect().bottom+12,'sections overlap');
   for(const control of card.querySelectorAll('input,.number-field,.elite-input-check')){
    const r=control.getBoundingClientRect();
    check(r.right<=rect.right+1&&r.left>=rect.left-1,'input overflows its resource group');
   }
  }
  const option=[...select.options].find(opt=>opt.value===expectedRoster[expectedRoster.length-1]&&!opt.disabled);
  const nickname=option.value;
  select.value=nickname;select.dispatchEvent(new Event('change',{bubbles:true}));
  await until(()=>!submit.disabled);
  for(const [name,value] of Object.entries({skill:'12.5',egg:'7',eggMerge:'2',mount:'4',mountMerge:'1',potion:'400'}))field(name).value=value;
  field('skillHeroic').click();await until(()=>field('skillLevel').max==='150');
  check(field('eggLevel').max==='100'&&field('mountLevel').max==='100','summon settings cross resource boundaries');
  field('skillWaiting').click();await until(()=>field('skillLevel').value==='150');
  field('eggWaiting').click();await until(()=>field('eggLevel').value==='100');
  check(field('mountLevel').value==='','mount level changed unexpectedly');
  check(form.checkValidity(),'test form unexpectedly invalid');
  form.requestSubmit();
  await until(()=>window.__eliteTestSubmissions.length===1);
  const saved=window.__eliteTestSubmissions[0];
  check(saved.nickname===nickname,'wrong nickname');
  for(const [name,value] of Object.entries({skill:'12.5k',egg:'7k',eggMerge:'2',mount:'4k',mountMerge:'1',potion:'400',skillLevel:'150',eggLevel:'100',skillWaiting:'yes',eggWaiting:'yes',mountWaiting:'no'}))check(saved.amounts[name]===value,'incorrect save value: '+name);
  await until(()=>[...select.options].some(opt=>opt.value===nickname&&opt.disabled));
  const morning=document.querySelector('[data-morning-team]');
  check(morning&&!morning.open,'morning team menu missing or not collapsed');
  morning.querySelector('summary').click();
  const morningSelect=await until(()=>{const el=morning.querySelector('select');return el&&!el.disabled?el:null;});
  check(JSON.stringify([...morningSelect.options].filter(opt=>opt.value).map(opt=>opt.value).sort())===JSON.stringify([...expectedRoster].sort()),'morning nickname options do not match verified roster');
  check(morning.querySelectorAll('section[aria-label]').length===5,'morning team must have five days');
  morningSelect.value=nickname;morningSelect.dispatchEvent(new Event('change',{bubbles:true}));
  const shifts=[...morning.querySelectorAll('input[type=checkbox]')];
  await until(()=>!shifts[0].disabled);
  shifts[0].click();shifts[3].click();
  const morningSubmit=morning.querySelector('button[type=submit]');
  await until(()=>!morningSubmit.disabled);
  morning.querySelector('form').requestSubmit();
  await until(()=>window.__morningTestSubmissions.length===1);
  await until(()=>morning.textContent.includes('오전조 지원이 저장'));
  check(window.__morningTestSubmissions[0].days.join(',')==='2026-12-22,2026-12-25','wrong morning dates');
  check(morning.querySelectorAll('section[aria-label]')[0].textContent.includes('1명'),'morning count was not updated');
  for(const el of morning.querySelectorAll('section[aria-label],select,fieldset')){const rect=el.getBoundingClientRect();check(rect.left>=0&&rect.right<=innerWidth+1,'morning menu overflow '+innerWidth);}
  parent.postMessage({eliteQA:true,width:innerWidth,result:'PASS'},'*');
 }catch(error){parent.postMessage({eliteQA:true,width:innerWidth,result:String(error)},'*');}
})();
`);
 const outDir=path.join(temp,'dist');
 const mockApi=`let records=[];window.__eliteTestSubmissions=[];window.__morningTestSubmissions=[];
 let schedule={week:'2026-12-22',today:'2026-12-22',dates:['2026-12-22','2026-12-23','2026-12-24','2026-12-25','2026-12-26'],nicknames:${JSON.stringify(expectedRoster)},entries:[]};
 export async function clanAction(op,payload={}){
 if(op==='morningList')return {morning:schedule};
 if(op==='morningApply'){window.__morningTestSubmissions.push(payload);schedule={...schedule,entries:[{nickname:payload.nickname,days:payload.days}]};return {morning:schedule};}
 if(op==='manualList')return {manualAscension:true,manualMergeCounts:true,manualExtendedSummon:true,manualRecords:records};
 if(op==='manualSubmit'){window.__eliteTestSubmissions.push(payload);records=[...records,{nickname:payload.nickname,amounts:payload.amounts,submittedAt:'2026-12-22T00:00:00.000Z'}];return {ok:true};}
 throw Error('unexpected mock operation '+op);
 }`;
 await build({configFile:false,root:temp,base:'./',plugins:[{name:'elite-qa-isolated-api',enforce:'pre',transform(code,id){if(id.endsWith('/EliteOpponentInfo.tsx')){const replaced=code.replace(/const opponents:Opponent\[\]=\[[\s\S]*?\];/,'const opponents:Opponent[]='+JSON.stringify([opponentFixture])+';');if(replaced===code)throw Error('opponent fixture injection failed');return replaced;}},resolveId(id,importer){if(id==='./lib/api'&&importer?.endsWith('/EliteManualRegistration.tsx'))return (String.fromCharCode(0)+'elite-qa-api');},load(id){if(id===(String.fromCharCode(0)+'elite-qa-api'))return mockApi;}},react()],build:{outDir,emptyOutDir:true,rollupOptions:{input:entry},minify:false,assetsInlineLimit:0}});
 const widths=[320,390,430,1280];
 const driver='<!doctype html><html><body><pre id="qa-result">PENDING</pre><script>const results={}; addEventListener("message",event=>{if(!event.data?.eliteQA)return;results[event.data.width]=event.data.result;if(Object.keys(results).length==='+widths.length+')document.querySelector("#qa-result").textContent=JSON.stringify(results);});<\/script>'+widths.map(w=>'<iframe src="/index.html" width="'+w+'" height="900" style="display:block;border:0"></iframe>').join('')+'</body></html>';
 server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(driver);return;}
  const file=path.join(outDir,pathname);
  if(!file.startsWith(outDir+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  const ext=path.extname(file);
  res.setHeader('Content-Type',ext==='.html'?'text/html; charset=utf-8':ext==='.js'?'text/javascript; charset=utf-8':ext==='.css'?'text/css; charset=utf-8':'application/octet-stream');
  fs.createReadStream(file).pipe(res);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const result=await new Promise((resolve,reject)=>{
  let stdout='',stderr='';
  const child=spawn(chrome,['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--disable-background-networking','--window-size=1440,900','--user-data-dir='+path.join(temp,'chrome'),'--virtual-time-budget=20000','--dump-dom',url]);
  const timeout=setTimeout(()=>{child.kill('SIGKILL');reject(Error('Elite browser check timed out'));},60000);
  child.stdout.on('data',data=>stdout+=data);child.stderr.on('data',data=>stderr+=data);child.on('error',error=>{clearTimeout(timeout);reject(error);});
  child.on('close',code=>{clearTimeout(timeout);if(code!==0)reject(Error('Chrome failed: '+stderr.slice(-1800)));else resolve(stdout);});
 });
 const match=result.match(/<pre id="qa-result">([^<]*)<\/pre>/);
 assert.ok(match&&match[1]!=='PENDING','browser did not report all results: '+result.slice(0,1500));
 const results=JSON.parse(match[1]);
 for(const width of widths)assert.equal(results[width],'PASS','Elite UI at '+width+'px: '+results[width]);
 console.log('Elite actual component browser checks passed at 320, 390, 430 and 1280 pixels: layout, colors, independent summon caps, nickname selection, mocked submission, duplicate blocking and opponent panel expiry at weekly reset.');
}finally{
 if(server)await new Promise(resolve=>server.close(resolve));
 fs.rmSync(temp,{recursive:true,force:true});
}
}
