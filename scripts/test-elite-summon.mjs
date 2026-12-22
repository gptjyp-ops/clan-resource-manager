import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {eliteSummonMax,eliteSummonWaiting} from '../src/lib/elite-summon.ts';

for(const [heroic,max] of [[false,100],[true,150]]){
 assert.equal(eliteSummonMax(heroic),max);
 for(const level of ['', '0', '99', '100', '101', '149', '150', '151']){
  assert.equal(eliteSummonWaiting(level,heroic),Number(level)===max);
 }
}

const sheets=new Map();
const book={getSheetByName:name=>sheets.get(name)||null,insertSheet(name){
 const rows=[];
 const sheet={rows,getLastRow:()=>rows.length,appendRow:row=>rows.push(row),getRange:(row,col,count,width)=>({getValues:()=>rows.slice(row-1,row-1+count).map(r=>r.slice(col-1,col-1+width))})};
 sheets.set(name,sheet);return sheet;
}};
const context=vm.createContext({
 SpreadsheetApp:{openById:()=>book,flush(){}},
 PropertiesService:{getScriptProperties:()=>({getProperty:()=> 'test-book'})}
});
vm.runInContext(fs.readFileSync('google/Code.gs','utf8'),context);
const clan='f768d7c5332948cbb1f7ec5f';
const call=(op,p={})=>JSON.parse(JSON.stringify(context.manualRegistration_(op,p,clan,null)));
const base={skill:'0k',egg:'0k',mount:'0k',potion:'0',eggMerge:'0',mountMerge:'0'};
const submit=(nickname,amounts)=>call('manualSubmit',{nickname,amounts:{...base,...amounts}});
assert.equal(call('manualList').manualExtendedSummon,true);
for(const kind of ['skill','egg','mount']){
 const level=kind+'Level',heroic=kind+'Heroic',waiting=kind+'Waiting';
 for(const [checked,value,expected] of [['no','99','no'],['no','100','yes'],['yes','100','no'],['yes','101','no'],['yes','149','no'],['yes','150','yes']]){
  const nickname=kind+checked+value;
  assert.equal(submit(nickname,{[heroic]:checked,[level]:value,[waiting]:expected==='yes'?'no':'yes'}).ok,true);
  const row=call('manualList').manualRecords.find(r=>r.nickname===nickname);
  assert.equal(row.amounts[level],value);assert.equal(row.amounts[heroic],checked);assert.equal(row.amounts[waiting],expected);
 }
 for(const [checked,value] of [['no','101'],['no','150'],['yes','151'],['yes','0'],['yes','-1'],['yes','1.5']]){
  assert.throws(()=>submit(kind+'invalid'+value,{[heroic]:checked,[level]:value}),/소환 레벨/);
 }
 assert.throws(()=>submit(kind+'badflag',{[heroic]:'true',[level]:'100'}),/영웅 이상/);
}
assert.equal(submit('mixed',{skillHeroic:'no',skillLevel:'100',eggHeroic:'yes',eggLevel:'100',mountHeroic:'yes',mountLevel:'150'}).ok,true);
const mixed=call('manualList').manualRecords.find(r=>r.nickname==='mixed').amounts;
assert.equal(mixed.skillWaiting,'yes');assert.equal(mixed.eggWaiting,'no');assert.equal(mixed.mountWaiting,'yes');
assert.equal(submit('legacy',{eggLevel:'100',eggWaiting:'yes'}).ok,true);
const legacy=call('manualList').manualRecords.find(r=>r.nickname==='legacy').amounts;
assert.equal(legacy.eggWaiting,'yes');assert.equal(legacy.eggHeroic,undefined);
assert.equal(submit('legacy-blank',{eggWaiting:'yes'}).ok,true);
assert.equal(call('manualList').manualRecords.find(r=>r.nickname==='legacy-blank').amounts.eggWaiting,'yes');
assert.equal(submit('shortcut',{eggHeroic:'yes',eggLevel:'',eggWaiting:'yes'}).ok,true);
assert.equal(call('manualList').manualRecords.find(r=>r.nickname==='shortcut').amounts.eggLevel,'150');
assert.throws(()=>context.manualRegistration_('manualList',{},'other-clan',null),/수기 등록/);
console.log('Elite extended summon: independent caps, waiting status, legacy input, persistence, validation and clan isolation passed.');

// Render the actual registration screen with an isolated mock before release.
await import('./test-elite-resource-ui.mjs');
