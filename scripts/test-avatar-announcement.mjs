import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';

let now=Date.parse('2026-12-22T00:00:00Z');
class FakeDate extends Date{static now(){return now}constructor(...args){super(...(args.length?args:[now]))}}
const rows=[['week','candidates_json','votes_json'],['W:2026-12-20','[1,2,3,4,5,6]','{"a":1,"b":2}']];
const sheet={getLastRow:()=>rows.length,getRange:(row,col,count=1,width=1)=>({getDisplayValues:()=>rows.slice(row-1,row-1+count).map(r=>Array.from({length:width},(_,i)=>String(r[col+i-1]??''))),setValue:v=>{rows[row-1][col-1]=v}}),appendRow:r=>rows.push(r)};
const context={Date:FakeDate,console,Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()]},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},SpreadsheetApp:{flush(){}}};
vm.createContext(context);vm.runInContext(fs.readFileSync('google/Code.gs','utf8'),context);
// Isolate vote sheet and authentication; check finalize invokes the existing admin guard.
context.avatarVoteSheet_=()=>sheet;context.avatarVoteRequireAdmin_=p=>{if(p.adminToken!=='valid')throw Error('관리자 로그인 필요');};
const request=(action,p={})=>JSON.parse(JSON.stringify(context.avatarVoteRpc_({action,voter:'00000000-0000-4000-8000-000000000001',...p})));
let state=request('status');assert.equal(state.isOpen,false);assert.deepEqual(state.winners,[1,2]);assert.equal(state.finalWinner,null);
assert.throws(()=>request('finalize',{week:'2026-12-20',id:1}),/관리자 로그인/);
assert.throws(()=>request('finalize',{week:'2026-12-20',id:3,adminToken:'valid'}),/공동 1위/);
state=request('finalize',{week:'2026-12-20',id:2,adminToken:'valid'});
assert.equal(rows[1][3],2);assert.equal(state.finalWinner,2);assert.equal(state.winnerVotes,1);assert.equal(request('status').finalWinner,2);
assert.throws(()=>request('finalize',{week:'2026-12-20',id:1,adminToken:'valid'}),/이미 아바타/);
now=Date.parse('2026-12-27T00:00:00Z');state=request('status');assert.equal(state.isOpen,true);assert.equal(state.finalWinner,null);assert.equal(state.history[0].finalWinner,2);assert.equal(state.history[0].winnerVotes,1);
assert.throws(()=>request('finalize',{week:state.week,id:state.options[0].id,adminToken:'valid'}),/최근에 마감/);
assert.equal(context.avatarVoteResult_({finalWinner:null},context.avatarVoteTally_([3,4],{a:3,b:3,c:4})).finalWinner,3);
assert.equal(context.avatarVoteResult_({finalWinner:null},context.avatarVoteTally_([3,4],{})).finalWinner,null);
// Front-end notices remain compatible with legacy status responses.
const source=fs.readFileSync('public/avatar-vote/index.html','utf8');
const snippet=source.slice(source.indexOf('function avatarResult('),source.indexOf('async function copyAnnouncement'));
const front={Date,Intl,location:{origin:'https://test.example',pathname:'/avatar-vote/'},names:['기본','원시인']};
vm.createContext(front);vm.runInContext(snippet,front);
let result=front.avatarResult({week:'2026-12-20',winners:[2],total:3,options:[{id:2,votes:2}]});
assert.equal(result.id,2);assert.equal(result.votes,2);
const msg=front.announcementMessage(result);assert.ok(msg.includes('원시인'));assert.ok(msg.includes('2표 / 총 3표'));assert.ok(msg.includes('12. 22.'));
assert.equal(front.avatarResult({week:'2026-12-20',winners:[1,2],total:2}).id,null);
assert.equal(front.latestClosedResult({isOpen:true,history:[{week:'2026-12-20',winners:[1,2],finalWinner:2,winnerVotes:1,total:2}]}).id,2);
console.log('avatar announcement: admin guard, winner persistence, weekly history, notice formatting passed');
