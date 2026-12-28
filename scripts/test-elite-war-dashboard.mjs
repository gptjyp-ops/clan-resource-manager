import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import vm from 'node:vm';
const pathFor=p=>new URL('../'+p,import.meta.url);
const read=p=>fs.readFileSync(pathFor(p),'utf8');
const elite=read('src/EliteManualRegistration.tsx'), portal=read('src/ClanPortal.tsx'), app=read('src/App.tsx');
// The scoreboard is operated independently; neither member nor admin page embeds or links it.
for(const source of [elite,portal,app]){
 assert.doesNotMatch(source,/EliteWarDashboard|eliteWarClanId|jy7130\.synology\.me|클랜전 실시간 점수판/);
}
assert.equal(fs.existsSync(pathFor('src/EliteWarDashboard.tsx')),false);
assert.match(elite,/<MorningShift[^>]*\/>\s*<EliteOpponentInfo\/>/);
assert.match(elite,/ELITE KOR 재화 등록/);
assert.match(app,/if\(ready\)return activeClanId===eliteManualClanId\?<EliteManualRegistration\/>:<Home\/>/);
assert.match(app,/<ResourceOverlay title=\{clanName\}/);
// Opponent data expires at exactly the same cutoff as Elite manual resources.
const js=ts.transpileModule(read('src/lib/elite-opponent-week.ts'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {eliteResourceWeekStart,eliteOpponentWeekStart,currentEliteOpponents}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
const gas=vm.createContext({Date});
vm.runInContext(read('google/Code.gs').match(/function manualWeek_\(now\) \{[\s\S]*?\n\}/)[0],gas);
const previous={week:'2026-12-22',tag:'OLD'},current={week:'2026-12-29',tag:'NEW'},future={week:'2027-01-05',tag:'FUTURE'},invalid={week:'2026-12-32',tag:'BAD'};
const snapshots=[previous,current,future,invalid];
for(const time of ['2026-12-28T08:59:59.999+09:00','2026-12-28T09:00:00.000+09:00','2027-01-04T08:59:59.999+09:00','2027-01-04T09:00:00.000+09:00'])assert.equal(eliteResourceWeekStart(Date.parse(time)),gas.manualWeek_(Date.parse(time)));
assert.deepEqual(currentEliteOpponents(snapshots,Date.parse('2026-12-28T08:59:59.999+09:00')),[previous]);
assert.deepEqual(currentEliteOpponents(snapshots,Date.parse('2026-12-28T09:00:00.000+09:00')),[current]);
assert.deepEqual(currentEliteOpponents([previous],Date.parse('2026-12-28T09:00:00.000+09:00')),[]);
assert.deepEqual(currentEliteOpponents(snapshots,Date.parse('2027-01-04T09:00:00.000+09:00')),[future]);
assert.equal(eliteOpponentWeekStart('2026-12-32'),null);
assert.equal(eliteOpponentWeekStart('2026-02-30'),null);
assert.equal(eliteOpponentWeekStart('not-a-date'),null);
assert.equal(eliteOpponentWeekStart('2026-12-28'),eliteOpponentWeekStart('2026-12-29'));
const opponent=read('src/EliteOpponentInfo.tsx');
assert.match(opponent,/currentEliteOpponents\(opponents,weekStart\)/);
assert.match(opponent,/current\.length\?<OpponentPanel key=\{weekStart\}/);
assert.match(opponent,/setTimeout\(sync,Math\.max\(1,start\+ELITE_WEEK_MS-now\)\)/);
console.log('Elite opponent information: same Monday 09:00 KST cutoff, expired and future snapshots hidden, time rollover verified');
console.log('Standalone war scoreboard: removed from member and administrator pages; morning team, resource registration and resource overlay retained');
