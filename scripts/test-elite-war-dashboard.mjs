import assert from 'node:assert/strict';
import fs from 'node:fs';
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
console.log('Standalone war scoreboard: removed from member and administrator pages; morning team, resource registration and resource overlay retained');
