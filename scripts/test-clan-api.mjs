import assert from 'node:assert/strict';
import vm from 'node:vm';
import crypto from 'node:crypto';
import {build} from 'esbuild';
const code=(await build({entryPoints:['src/lib/api.ts'],bundle:true,write:false,format:'iife',globalName:'ClanAPI',define:{'import.meta.env.BASE_URL':'"/clan-resource-manager/"','import.meta.env.VITE_GOOGLE_SCRIPT_URL':'"https://script.google.com/macros/s/test/exec"','import.meta.env.VITE_API_BASE_URL':'""'}})).outputFiles[0].text;
function setup(hash,stored,serverSelection=true,preserveExisting=true,entryPassword=false,adminTicket=false,delayReady=false,search=''){const storage=new Map(Object.entries(stored)),handlers={},sent=[];let frame,source,ready;
 const location={hash,search,origin:'https://gptjyp-ops.github.io',href:''};
 source={postMessage(message,origin){sent.push(message);const payload=message.payload;const result=payload.operation==='capabilities'?{ok:true,multiClan:true,preserveExisting,serverSelection,entryPassword,ticketClanEntry:true,servers:serverSelection?['12','99','not-a-server']:[]}:payload.operation==='ticketClanEnter'?{ok:true,entryAccessKey:'ticket-entry-token',adminTicket,clan:{id:payload.clanId}}:payload.operation==='enterClan'?{ok:true,entryAccessKey:'server-entry-token'}:{ok:true,records:[],clan:{id:payload.clanId,name:'Test',server:'12'},photos:{}};handlers.message({origin,source,data:{type:'clan-response',channel:message.channel,id:message.id,result}});}};
 const context={console,URLSearchParams,atob,btoa,crypto:{randomUUID:()=>crypto.randomUUID()},location,sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},setTimeout,clearTimeout,window:{addEventListener:(k,f)=>handlers[k]=f,removeEventListener:k=>delete handlers[k]},document:{createElement:()=>frame={remove(){}},body:{appendChild(){const channel=new URL(frame.src).searchParams.get('channel');ready=()=>handlers.message({origin:'https://script.googleusercontent.com',source,data:{type:'clan-ready',channel}});if(!delayReady)ready();}}}};
 vm.createContext(context);vm.runInContext(code,context);return {api:context.ClanAPI,storage,sent,location,ready:()=>ready()};}
const a=setup('#clan=aaaaaaaaaaaaaaaaaaaaaaaa&code=invite-a',{clanAccessKey:'legacy-secret','clanAccessKey:bbbbbbbbbbbbbbbbbbbbbbbb':'b-secret'});
assert.equal(a.api.savedAccessKey(),'');assert.equal(a.api.invitedKey,'invite-a');
await a.api.unlockGoogle('invite-a');await a.api.saveInventory('member','password',{},{},{potion:['amount']});assert.deepEqual(JSON.parse(JSON.stringify(a.sent.find(m=>m.method==='save').payload.changedFields)),{potion:['amount']});await a.api.getRecords();
assert.equal(a.storage.get('clanAccessKey:aaaaaaaaaaaaaaaaaaaaaaaa'),'invite-a');assert.equal(a.storage.get('clanAccessKey'),'legacy-secret');
assert.ok(a.sent.every(m=>m.payload.clanId==='aaaaaaaaaaaaaaaaaaaaaaaa'));assert.ok(a.sent.filter(m=>m.payload.operation!=='capabilities').every(m=>m.payload.accessKey==='invite-a'));
assert.match(a.api.invitationLink({id:'abc',entryPasswordRequired:true,inviteKey:'must-not-leak'}),/#clan=abc$/);
assert.equal(await a.api.supportsClans(),true);
assert.equal(a.api.serverSelectionSupported,true);assert.deepEqual(Array.from(a.api.serverOptions),['12','99']);assert.equal(a.api.activeClanName,'서버 12 · Test');
assert.match(a.api.invitationLink({id:'abc',inviteKey:'x&y'}),/#clan=abc&code=x%26y$/);
a.api.leaveClan();assert.equal(a.storage.has('clanAccessKey:aaaaaaaaaaaaaaaaaaaaaaaa'),false);assert.equal(a.storage.get('clanAccessKey'),'legacy-secret');
const legacy=setup('',{clanAccessKey:'legacy-secret'});assert.equal(legacy.api.savedAccessKey(),'legacy-secret');await legacy.api.getRecords();assert.equal(legacy.sent[0].payload.clanId,'legacy');
const oldBackend=setup('',{},false);assert.equal(await oldBackend.api.supportsClans(),true);assert.equal(oldBackend.api.serverSelectionSupported,false);
const unsafe=setup('',{clanAccessKey:'legacy-secret'},true,false);await assert.rejects(()=>unsafe.api.saveInventory('member','password',{},{}),/기존 재화 보호/);assert.equal(unsafe.sent.some(m=>m.method==='save'),false);
await legacy.api.checkSaveConnection();assert.equal(legacy.sent.filter(m=>m.method==='save').length,0);assert.ok(legacy.sent.some(m=>m.payload.operation==='capabilities'));
await assert.rejects(()=>unsafe.api.checkSaveConnection(),/기존 재화 보호/);
console.log('Frontend clan ID, invitation parsing, credential scope, save payload and legacy compatibility passed.');

const protectedClan=setup('#clan=aaaaaaaaaaaaaaaaaaaaaaaa',{},true,true,true);
await protectedClan.api.unlockGoogle('private-password');
assert.equal(protectedClan.storage.get('clanAccessKey:aaaaaaaaaaaaaaaaaaaaaaaa'),'server-entry-token');
assert.equal(JSON.stringify([...protectedClan.storage.values()]).includes('private-password'),false);
assert.equal(protectedClan.sent.find(m=>m.payload.operation==='enterClan').payload.entryPassword,'private-password');
assert.equal(protectedClan.sent.at(-1).payload.accessKey,'server-entry-token');
console.log('Password entry stores only the server-issued credential, not the password.');

const fromGate=setup('',{}),personal={v:1,clanId:'b'.repeat(24),nickname:'Member',token:'a'.repeat(64)};
await fromGate.api.enterClanTicket(personal);
assert.equal(fromGate.storage.get('clanAccessKey:'+personal.clanId),'ticket-entry-token');
assert.equal(fromGate.location.hash,'#clan='+personal.clanId);
assert.equal(fromGate.location.hash.includes(personal.token),false);
assert.equal(fromGate.sent.find(m=>m.payload.operation==='ticketClanEnter').payload.accessKey,'');
assert.equal(fromGate.storage.has('clanAccessKey'),false);
console.log('Ticket-only entry switches clan, scopes storage and keeps credentials out of URLs.');

const ownerGate=setup('',{},true,true,false,true);
await ownerGate.api.enterClanTicket(personal);
assert.equal(ownerGate.location.hash,'#clan='+personal.clanId);
assert.equal(ownerGate.location.hash.includes(personal.token),false);
console.log('Administrator-bound QRs enter member resources; management remains an explicit choice and tokens stay out of URLs.');

const connecting=setup('',{},true,true,false,false,true);
const loading=connecting.api.getRecords();
const checking=connecting.api.checkSaveConnection();
connecting.ready();
await Promise.race([
 Promise.all([loading,checking]),
 new Promise((_,reject)=>{setTimeout(()=>reject(Error('Concurrent check left the original connection unresolved')),100);}),
]);
assert.equal(connecting.sent.length,3);

for(const clan of ['a'.repeat(24),'legacy']){
 const code='b'.repeat(32);
 const url=legacy.api.directInviteLink(clan,code);
 assert.equal(url.length,clan==='legacy'?74:90);
 const shared=new URL(url);
 assert.equal(shared.hash,'');
 assert.ok(shared.search);
 const token=shared.search.slice(1);
 for(const [hash,search] of [['',shared.search],['#'+token,''],['#i='+token,''],['#clan='+clan+'&invite='+code,'']]){
  const receiver=setup(hash,{},true,true,false,false,false,search);
  assert.equal(receiver.api.activeClanId,clan);
  assert.equal(receiver.api.directInvite,code);
 }
}

assert.throws(()=>legacy.api.directInviteLink('a'.repeat(24),'b'.repeat(64)),/90자/);

// A ready bridge may be replaced before an awaiting RPC posts its message.
const reconnecting=setup('',{});
await reconnecting.api.getRecords();
await Promise.race([
 Promise.all([reconnecting.api.getRecords(),reconnecting.api.checkSaveConnection()]),
 new Promise((_,reject)=>setTimeout(()=>reject(Error('Ready bridge replaced during record lookup')),250))
]);
console.log('Concurrent record lookup survives reconnection of a ready bridge.');
