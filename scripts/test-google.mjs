import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
const properties=new Map(),data=[],files=new Map();let released=0,createFailure=false;
const sheet={getLastRow:()=>data.length,appendRow:r=>data.push([...r]),setName(){},setFrozenRows(){},getRange(row,col,count,width){return {getValues:()=>data.slice(row-1,row-1+count).map(r=>r.slice(col-1,col-1+width)),setValues(values){values.forEach((r,i)=>r.forEach((v,j)=>data[row-1+i][col-1+j]=v));}};}};
const folder={getId:()=> 'folder',createFile(blob){if(createFailure)throw Error('storage failed');const id=crypto.randomUUID(),f={getId:()=>id,setTrashed:()=>{f.trashed=true;},getBlob:()=>({getBytes:()=>blob.bytes,getContentType:()=>blob.type}),getParents:()=>{let used=false;return {hasNext:()=>!used,next:()=>{used=true;return folder;}};}};files.set(id,f);return f;}};
const context={console:{log(){},error(){}},Utilities:{getUuid:()=>crypto.randomUUID(),computeHmacSha256Signature:(value,key)=>[...crypto.createHmac('sha256',key).update(value).digest()],base64Decode:s=>[...Buffer.from(s,'base64')],base64Encode:b=>Buffer.from(b).toString('base64'),newBlob:(bytes,type,name)=>({bytes,type,name})},PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties.get(k)||null,setProperty:(k,v)=>properties.set(k,v)})},LockService:{getScriptLock:()=>({waitLock(){},tryLock:()=>true,releaseLock(){released++;}})},SpreadsheetApp:{create:()=>({getId:()=> 'sheet',getSheets:()=>[sheet]}),openById:()=>({getSheetByName:()=>sheet}),flush(){}},DriveApp:{createFolder:()=>folder,getFolderById:()=>folder,getFileById:id=>{if(!files.has(id))throw Error('missing file');return files.get(id);}}};
vm.createContext(context);vm.runInContext(fs.readFileSync('google/Code.gs','utf8'),context);context.setup_();const key=properties.get('CLAN_KEY');
const invoke=(method,payload={})=>JSON.parse(JSON.stringify(context.clanRpc(method,{...payload,accessKey:key})));
const inventory=Object.fromEntries(['skill','egg','mount','potion'].map(g=>[g,{amount:'',level:'',progress:'',target:'',selected:'',extra:'0'}]));inventory.skill.amount='35.8k';inventory.egg.selected='57';inventory.egg.extra='3';inventory.potion.amount='835';
assert.equal(context.clanRpc('list',{accessKey:'wrong'}).ok,false);
assert.equal(invoke('list').records.length,0);
const jpeg=Buffer.from([255,216,255,224,0,0,0,0,0,0,0,0]).toString('base64');
const payload={nickname:'=SUM(A1:A2)',password:'safe-password',inventory,photos:[{kind:'skill',base64:jpeg}]};
let saved=invoke('save',payload);assert.equal(saved.ok,true);const first=saved.photos.skill;
assert.equal(data[1][0],'"=SUM(A1:A2)"'); // prevents spreadsheet formula evaluation
const rows=invoke('list').records;assert.equal(rows.length,1);assert.equal(rows[0].nickname,payload.nickname);assert.equal(rows[0].details.skill.amount,'35.8k');assert.equal(rows[0].details.egg.extra,'3');assert.equal('password_hash' in rows[0],false);assert.equal(JSON.stringify(rows).includes(data[1][1]),false);
assert.equal(invoke('photo',{id:first}).base64,jpeg);assert.equal(invoke('photo',{id:'not-a-clan-photo'}).ok,false);
assert.equal(invoke('save',{...payload,password:'incorrect'}).ok,false);assert.equal(data[1][6],1);assert.equal(files.size,1);
saved=invoke('save',{...payload,photos:[]});assert.equal(saved.photos.skill,first);assert.equal(data[1][6],0);
saved=invoke('save',payload);assert.equal(saved.ok,true);assert.notEqual(saved.photos.skill,first);assert.equal(files.get(first).trashed,true);
const latest=saved.photos.skill;createFailure=true;assert.equal(invoke('save',payload).ok,false);assert.equal(invoke('list').records[0].photos.skill,latest);assert.equal(files.get(latest).trashed,undefined);createFailure=false;
assert.equal(invoke('save',{...payload,photos:[{kind:'skill',base64:Buffer.alloc(12).toString('base64')}]}).ok,false);
assert.equal(invoke('save',{...payload,inventory:{...inventory,skill:{...inventory.skill,amount:'-1'}}}).ok,false);
for(let i=0;i<5;i++)assert.equal(invoke('save',{...payload,password:'incorrect'}).ok,false);assert.ok(Number(data[1][7])>Date.now());assert.equal(invoke('save',payload).ok,false);assert.ok(released>0);
// Four resource types and their evidence are persisted together by one save.
const allInventory=Object.fromEntries(['skill','egg','mount','potion'].map((g,i)=>[g,{amount:String(i+10),level:g==='potion'?'':'32',progress:g==='potion'?'':'0',target:g==='potion'?'':'110',selected:'',extra:'0'}]));
const allSaved=invoke('save',{nickname:'all-resources',password:'safe-password',inventory:allInventory,photos:['skill','egg','mount','potion'].map(kind=>({kind,base64:jpeg}))});
assert.equal(allSaved.ok,true);assert.equal(Object.keys(allSaved.photos).length,4);
const allRow=invoke('list').records.find(r=>r.nickname==='all-resources');assert.deepEqual(allRow.details,allInventory);assert.deepEqual(allRow.photos,allSaved.photos);
// Bridge rejects foreign origins/channels and routes only allowed methods.
const listeners={},sent=[],calls=[];const top={postMessage:(m,o)=>sent.push({m,o})};const runner={withSuccessHandler(f){this.success=f;return this;},withFailureHandler(f){this.failure=f;return this;},clanRpc(method,payload){calls.push({method,payload});this.success({ok:true});}};
// A new submission with just one resource must not erase previous resources.
const partial=Object.fromEntries(['skill','egg','mount','potion'].map(g=>[g,{amount:'',level:'',progress:'',target:'',selected:'',extra:'0'}]));partial.potion.amount='0';
const before=invoke('list').records.find(r=>r.nickname==='all-resources');
const updated=invoke('save',{nickname:'all-resources',password:'safe-password',inventory:partial,photos:[],changedFields:{potion:['amount']}});assert.equal(updated.ok,true);assert.equal(updated.details.potion.amount,'0');
for(const g of ['skill','egg','mount'])assert.deepEqual(updated.details[g],before.details[g]);assert.deepEqual(updated.photos,before.photos);
partial.egg.selected='388';const merge=invoke('save',{nickname:'all-resources',password:'safe-password',inventory:partial,photos:[],changedFields:{egg:['selected']}});assert.equal(merge.ok,true);assert.equal(merge.details.egg.selected,'388');assert.equal(merge.details.egg.amount,before.details.egg.amount);assert.equal(merge.details.potion.amount,'0');
const bad=invoke('save',{nickname:'all-resources',password:'safe-password',inventory:partial,photos:[],changedFields:{egg:['unknown']}});assert.equal(bad.ok,false);assert.deepEqual(invoke('list').records.find(r=>r.nickname==='all-resources').details,merge.details);
const script=fs.readFileSync('google/Bridge.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1].replace('<?= JSON.stringify(channel) ?>',JSON.stringify('test-channel')).replace('<?= JSON.stringify(origin) ?>',JSON.stringify('https://gptjyp-ops.github.io'));
const b={document:{body:{dataset:{channel:'test-channel',origin:'https://gptjyp-ops.github.io'}}},window:{top,addEventListener:(k,f)=>listeners[k]=f},google:{script:{run:runner}}};vm.runInNewContext(script,b);assert.equal(sent[0].m.type,'clan-ready');
const message={type:'clan-request',channel:'test-channel',id:'1',method:'list',payload:{accessKey:key}};
listeners.message({origin:'https://evil.example',source:top,data:message});listeners.message({origin:'https://gptjyp-ops.github.io',source:{},data:message});assert.equal(calls.length,0);
listeners.message({origin:'https://gptjyp-ops.github.io',source:top,data:message});assert.equal(calls.length,1);assert.equal(sent[1].m.type,'clan-response');
console.log('Google backend and bridge checks passed. Live Google deployment still requires account authorization.');

const reportRows=[['received_at','occurred_at','error_code','screen','os','browser','version','report_id']];
const reportSheet={
 getLastRow:()=>reportRows.length,
 getRange:(row,col,count,width)=>({getValues:()=>reportRows.slice(row-1,row-1+count).map(r=>r.slice(col-1,col-1+width))}),
 appendRow:row=>reportRows.push(row),
};
const reportCache=new Map();
context.CacheService={getScriptCache:()=>({get:key=>reportCache.get(key),put:(key,value)=>reportCache.set(key,value)})};
context.SpreadsheetApp.openById=()=>({getSheetByName:()=>reportSheet});
const report={id:crypto.randomUUID(),code:'CRM-GEN-001',occurredAt:new Date().toISOString()};
assert.equal(context.receiveClientError_(report),'saved');
reportCache.clear();
assert.equal(context.receiveClientError_(report),'duplicate');
assert.equal(reportRows.length,2);
assert.equal(JSON.parse(properties.get('CRM_CLIENT_DAILY')).count,1);
assert.equal(context.receiveClientError_({...report,id:crypto.randomUUID()}),'saved');

// Elite keeps its roster across the Monday 09:00 KST rollover.
const eliteId='f768d7c5332948cbb1f7ec5f';
const nextMonday=Date.parse('2026-12-07T00:00:00Z');
const previousMonday=nextMonday-7*24*60*60*1000;
const submittedAt='2026-12-06T12:00:00.000Z';
const eliteRows=[
 [previousMonday,'"Previous"', '{"skill":"12.5k"}',submittedAt,''],
 [nextMonday,'"Current"', '{"skill":"3k"}','2026-12-07T00:01:00.000Z',''],
];
const eliteSheet={
 getLastRow:()=>eliteRows.length+1,
 getRange:()=>({getValues:()=>eliteRows.map(row=>[...row])}),
 getRangeList:cells=>({setValue:value=>cells.forEach(cell=>{eliteRows[Number(cell.slice(1))-2][1]=value;})}),
};
let eliteArchive=null;
context.SpreadsheetApp.openById=()=>({getSheetByName:name=>name.startsWith('removed_')?eliteArchive:eliteSheet});
context.Date=class extends Date { static now(){return nextMonday;} };
assert.equal(context.manualWeek_(nextMonday-1),previousMonday);
assert.equal(context.manualWeek_(nextMonday),nextMonday);
const listElite=()=>JSON.parse(JSON.stringify(context.manualRegistration_('manualList',{},eliteId))).manualRecords;
assert.deepEqual(listElite()[0],{nickname:'Previous',amounts:{},submittedAt:'',rosterVersion:submittedAt});
assert.equal(listElite()[1].amounts.skill,'3k');
const renameElite={nickname:'Previous',newNickname:'Renamed',rosterVersion:submittedAt};
assert.throws(()=>context.clanOperation_({operation:'manualRename',clanId:eliteId,...renameElite}));
assert.throws(()=>context.manualRegistration_('manualRename',{...renameElite,newNickname:'CURRENT'},eliteId),/이미 등록된/);
assert.throws(()=>context.manualRegistration_('manualRename',{...renameElite,rosterVersion:'old'},eliteId),/변경되었습니다/);
context.manualRegistration_('manualRename',renameElite,eliteId);
assert.equal(listElite()[0].nickname,'Renamed');
assert.equal(eliteRows[0][2],'{"skill":"12.5k"}');

const removedAt='2026-12-07T00:02:00.000Z';
eliteArchive={getLastRow:()=>3,getRange:()=>({getValues:()=>['RENAMED','Current'].map(name=>[JSON.stringify(name),null,null,null,null,null,null,null,removedAt])})};
assert.deepEqual(listElite(),[]);
eliteRows.push([nextMonday,'"Current"','{"skill":"8k"}','2026-12-07T00:03:00.000Z','']);
assert.equal(listElite().length,1);
assert.equal(listElite()[0].amounts.skill,'8k');

// Elite's official members appear before their first manual registration.
const eliteMembers={getLastRow:()=>3,getRange:()=>({getValues:()=>[['"pty"'],['"current"']]})};
const linkedElite=JSON.parse(JSON.stringify(context.manualRegistration_('manualList',{},eliteId,eliteMembers))).manualRecords;
assert.deepEqual(linkedElite.map(row=>row.nickname),['Current','pty']);
assert.deepEqual(linkedElite[1],{nickname:'pty',amounts:{},submittedAt:''});
const removeElite={operation:'manualRemove',clanId:eliteId,nickname:'Current',confirmNickname:'Current',rosterVersion:eliteRows.at(-1)[3]};
assert.throws(()=>context.clanOperation_(removeElite));
assert.throws(()=>context.manualRegistration_('manualRemove',removeElite,eliteId,eliteMembers),/클랜원 목록/);
eliteSheet.getRangeList=cells=>({setValue:value=>cells.forEach(cell=>{eliteRows[Number(cell.slice(1))-2][4]=value;})});
context.manualRegistration_('manualRemove',removeElite,eliteId);
assert.deepEqual(listElite(),[]);

await import('./test-avatar-announcement.mjs');
