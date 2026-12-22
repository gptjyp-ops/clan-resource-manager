import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundled=await build({entryPoints:['src/lib/scan-diagnostics.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const {missingIssues,newScanReport,reportText,ScanFailure,updateScanReports,visibleScanReports}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].text).toString('base64'));
assert.deepEqual(missingIssues('egg',{amount:'4.96k',level:'66',progress:'0',target:'23'},{}),[]);
assert.deepEqual(missingIssues('potion',{amount:'69'},{}),[]);
assert.deepEqual(missingIssues('skill',{amount:'0',level:'100'},{}),[]);
assert.deepEqual(missingIssues('eggMerge',{selected:'0'},{}),[]);
assert.equal(missingIssues('egg',{amount:'4.96k',level:'66'},{ratio:{}})[0].code,'OCR-03');
assert.equal(missingIssues('potion',{},{} )[0].code,'OCR-02');
const report=newScanReport({name:'private-name.png',size:123,type:'image/png'},'potion',true);
report.issues=[{code:'IMG-01',message:'사진 파일을 열지 못했습니다.'}];
assert.match(new ScanFailure(report).message,/IMG-01/);
assert.doesNotMatch(reportText(report),/private-name/);
assert.equal(report.mode,'호환');
console.log('Scan diagnostics: zero, maximum, partial failure, and private filename checks passed.');

// A later successful merge scan must not hide an earlier summon error.
const failure=kind=>({...newScanReport({size:123,type:'image/png'},kind,false),issues:[{code:'OCR-02',field:kind.endsWith('Merge')?'selected':'amount',message:'test'}]});
const success=kind=>newScanReport({size:123,type:'image/png'},kind,false);
let reports=updateScanReports({},failure('egg'));
const eggFailure=reports.egg;
reports=updateScanReports(reports,success('eggMerge'));
assert.deepEqual(visibleScanReports(reports,'eggMerge').map(r=>r.kind),['egg']);
assert.equal(reports.egg,eggFailure,'unrelated scans preserve the same report object and delivery state');
reports=updateScanReports(reports,failure('mountMerge'));
reports=updateScanReports(reports,success('potion'));
assert.deepEqual(visibleScanReports(reports,'potion').map(r=>r.kind),['egg','mountMerge']);
reports=updateScanReports(reports,success('egg'));
assert.deepEqual(visibleScanReports(reports,'egg').map(r=>r.kind),['mountMerge']);
reports=updateScanReports(reports,success('mountMerge'));
assert.deepEqual(visibleScanReports(reports,'mountMerge').map(r=>r.kind),['mountMerge']);
assert.equal(visibleScanReports(reports,'mountMerge')[0].issues.length,0);
reports=updateScanReports(reports,failure('eggMerge'));
reports=updateScanReports(reports,failure('egg'));
assert.deepEqual(visibleScanReports(reports,'egg').map(r=>r.kind),['egg','eggMerge']);
assert.deepEqual(visibleScanReports({},undefined),[]);
console.log('Independent summon/merge failures survive successful scans and clear only on matching success.');

// Wrong or unsupported screens explain exactly which screenshot is required.
const wrongMount=missingIssues('mount',{}, {amount:{}});
assert.equal(wrongMount.length,1);assert.equal(wrongMount[0].code,'OCR-06');
assert.match(wrongMount[0].message,/탈것 소환 화면/);assert.match(wrongMount[0].message,/기부/);
const wrongSkill=missingIssues('skill',{},{});assert.equal(wrongSkill[0].code,'OCR-06');assert.match(wrongSkill[0].message,/클랜전 점수표/);
assert.match(missingIssues('egg',{}, {})[0].message,/알 \/ 펫 소환 화면/);
assert.equal(missingIssues('mount',{}, {level:{},ratio:{}})[0].code,'OCR-02','Located but unreadable status remains a number-reading error');
assert.equal(missingIssues('mount',{amount:'10k',level:'100'},{}).length,0);
assert.equal(missingIssues('mount',{amount:'10k',level:'93',progress:'0',target:'20'},{}).length,0);
console.log('Wrong screen guidance, ordinary OCR failures, zero progress and maximum level passed.');

// App forwards the scan code before the localized slot name and guidance.
const helpBundle=await build({entryPoints:['src/ConnectionHelp.tsx'],bundle:true,write:false,platform:'browser',format:'esm',define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'}});
const {diagnoseError}=await import('data:text/javascript;base64,'+Buffer.from(helpBundle.outputFiles[0].text).toString('base64'));
for(const message of ['OCR-06 · 스킬: 스킬 칸에 다른 종류의 사진이 감지되었습니다.','OCR-06 · Mount: Wrong screen','OCR-06 · 알 합성: 합성 칸에 일반 소환 화면을 올렸습니다.']){
 const diagnosis=diagnoseError(message);
 assert.equal(diagnosis.code,'CRM-PHOTO-006');
 assert.equal(diagnosis.retry,false);
}
assert.equal(diagnoseError('OCR-060 · test').code,'CRM-GEN-001');
assert.equal(diagnoseError('사진을 읽지 못했습니다.').code,'CRM-PHOTO-001');
assert.equal(diagnoseError('Failed to fetch').code,'CRM-CON-004');

// A local validation alert has a known origin, even when translated.
const {readFileSync}=await import('node:fs');
const app=readFileSync('src/App.tsx','utf8');
const guide=app.match(/inputGuide&&<p ([^>]+)>\{inputGuide\}/)?.[1]||'';
const {default:ts}=await import('typescript');
const {runInNewContext}=await import('node:vm');
const monitor=ts.transpileModule(readFileSync('src/GlobalErrorMonitor.tsx','utf8'),{
 compilerOptions:{jsx:ts.JsxEmit.ReactJSX,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}
}).outputText;
const receivedCodes=[],hooks={};
const alertNode=(textContent,validation=false)=>({
 textContent,dataset:{},closest:()=>null,classList:{add(){}},
 hasAttribute:name=>validation&&guide.includes(name)
});
const nodes=[alertNode('스킬 · 보유 수량 · 빈칸에 숫자를 입력해주세요.',true),
 alertNode('Please enter at least one resource.',true),alertNode('Unknown failure'),alertNode('Failed to fetch')];
const mock={exports:hooks,require:id=>id==='react'?{Component:class{},useEffect:fn=>fn()}:{
 diagnoseError,reportClientError:async code=>{receivedCodes.push(code);}
},location:{hash:'#clan=fake'},URLSearchParams,document:{getElementById:()=>({querySelectorAll:()=>nodes})},
 MutationObserver:class{observe(){}},queueMicrotask};
runInNewContext(monitor,mock);
hooks.GlobalErrorMonitor();
assert.deepEqual(receivedCodes,['CRM-SAVE-004','CRM-SAVE-004','CRM-GEN-001','CRM-CON-004']);
