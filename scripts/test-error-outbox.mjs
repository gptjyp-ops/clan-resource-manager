import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';import ts from 'typescript';import crypto from 'node:crypto';
const rows=new Map(),sent=[];let fail=true;
const indexedDB={open(){const req={};queueMicrotask(()=>{req.result={createObjectStore(){},close(){},transaction(){const tx={};tx.objectStore=()=>({put(value){return run(()=>rows.set(value.id,structuredClone(value)));},getAll(){return run(()=>[...rows.values()]);},delete(id){return run(()=>rows.delete(id));}});function run(fn){const request={};queueMicrotask(()=>{request.result=fn();tx.oncomplete();});return request;}return tx;}};req.onupgradeneeded();req.onsuccess();});return req;}};
const api={activeClanId:'a',googleEnabled:true,savedAccessKey:()=> 'key',sendScanReport:async report=>{if(fail)throw Error('offline');sent.push(report);}};
const exports={};const source=ts.transpileModule(fs.readFileSync('src/lib/error-outbox.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
vm.runInNewContext(source,{exports,require:()=>api,indexedDB,crypto,console});
const first={id:crypto.randomUUID(),kind:'potion',photo:new Blob(['evidence']),issues:[{code:'OCR-02'}]};
await exports.saveErrorReport(first);await assert.rejects(exports.flushErrorReports(),/offline/);assert.equal(rows.size,1);assert.equal(rows.get(first.id).report.photo.size,8);
api.activeClanId='b';await exports.saveErrorReport({...first,id:crypto.randomUUID(),kind:'egg'});
fail=false;api.activeClanId='a';await exports.flushErrorReports();assert.equal(sent.length,1);assert.equal(sent[0].kind,'potion');assert.equal(rows.size,1);
await exports.flushErrorReports();assert.equal(sent.length,1);api.activeClanId='b';await exports.flushErrorReports();assert.equal(sent.length,2);assert.equal(rows.size,0);
console.log('Error outbox: evidence survives failed transfers, retries remove only acknowledged reports, and clans stay isolated.');

// A second client report must survive while the first request is in flight.
const clientSource=fs.readFileSync('src/lib/client-error-report.ts','utf8').replaceAll('import.meta.env','env');
const clientCode=ts.transpileModule(clientSource,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
for(const succeeds of [true,false]){
 const client={},requests=[];
 let stored='[]',release;
 const gate=new Promise(resolve=>{release=resolve;});
 vm.runInNewContext(clientCode,{
  exports:client,require:()=>({}),env:{VITE_ERROR_REPORT_URL:'https://script.google.com/macros/s/test/exec'},
  crypto,navigator:{onLine:true,userAgent:'Android KAKAOTALK'},
  localStorage:{getItem:()=>stored,setItem:(_,value)=>{stored=value;}},
  fetch:async(_,options)=>{requests.push(JSON.parse(options.body));await gate;if(!succeeds)throw Error('offline');}
 });
 const a=client.reportClientError('CRM-CON-002','test');
 const b=client.reportClientError('CRM-GEN-001','test');
 const duplicate=client.reportClientError('CRM-GEN-001','test');
 release();await Promise.all([a,b,duplicate]);
 assert.deepEqual(requests.map(r=>r.code),['CRM-CON-002','CRM-GEN-001']);
 const queue=JSON.parse(stored);
 assert.deepEqual(queue.map(x=>x.report.id),requests.map(x=>x.id));
 assert.ok(queue.every(x=>x.attempts===(succeeds?1:0)&&x.nextAttempt>0));
}
console.log('Concurrent client reports survive delayed success and failure without duplicates.');
