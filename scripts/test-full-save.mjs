import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const moduleUrl=source=>'data:text/javascript;base64,'+Buffer.from(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText).toString('base64');
const ocrUrl=moduleUrl(fs.readFileSync('src/lib/ocr.ts','utf8'));
const source=fs.readFileSync('src/lib/inventory.ts','utf8').replace("'./ocr'",JSON.stringify(ocrUrl));
const {firstMissingField,incompleteGroups,emptyInventory,validateInventory,mergeInventory}=await import(moduleUrl(source));
const inventory=emptyInventory();assert.equal(incompleteGroups(inventory).length,4);
for(const group of ['skill','egg','mount'])Object.assign(inventory[group],{amount:'0',level:'32',progress:'0'});
inventory.potion.amount='0';assert.deepEqual(incompleteGroups(inventory),[]);assert.equal(validateInventory(inventory).egg.progress,'0');
inventory.egg.progress='';assert.deepEqual(incompleteGroups(inventory),['egg']);
inventory.egg.level='100';assert.deepEqual(incompleteGroups(inventory),[]);
inventory.mount.level='';assert.deepEqual(incompleteGroups(inventory),['mount']);
console.log('Full save validates all four groups, preserves zero and allows maximum level');
const previous=emptyInventory();Object.assign(previous.skill,{amount:'60k',level:'100'});Object.assign(previous.egg,{amount:'123',level:'49',progress:'22',target:'23',selected:'57',extra:'9'});previous.mount.amount='16k';previous.potion.amount='943';
const incoming=emptyInventory();incoming.potion.amount='0';
let merged=mergeInventory(previous,incoming,{potion:['amount']});assert.deepEqual(merged.skill,previous.skill);assert.deepEqual(merged.egg,previous.egg);assert.deepEqual(merged.mount,previous.mount);assert.equal(merged.potion.amount,'0');
incoming.egg.selected='388';merged=mergeInventory(previous,incoming,{egg:['selected'],potion:['amount']});assert.equal(merged.egg.selected,'388');assert.equal(merged.egg.extra,'9');assert.equal(merged.egg.amount,'123');
incoming.egg.extra='0';merged=mergeInventory(previous,incoming,{egg:['extra']});assert.equal(merged.egg.extra,'0');assert.equal(merged.egg.selected,'57');
incoming.egg.level='100';merged=mergeInventory(previous,incoming,{egg:['level']});assert.equal(merged.egg.progress,'');assert.equal(merged.egg.target,'');
assert.equal(mergeInventory(previous,incoming).egg.extra,'9');assert.equal(previous.egg.level,'49');
console.log('Partial updates preserve unrelated resources, zero, merge extras and maximum transitions.');

const fields=emptyInventory();
assert.throws(()=>validateInventory(fields),/재화를 하나 이상/);
for(const g of ['skill','egg','mount','potion']){
 const item=fields[g];
 assert.equal(firstMissingField(g,item),'amount');
 item.amount='0';
 if(g!=='potion'){
  assert.equal(firstMissingField(g,item),'level');
  item.level='99';
  assert.equal(firstMissingField(g,item),'progress');
  item.level='100';
 }
 assert.equal(firstMissingField(g,item),undefined);
}
assert.deepEqual(incompleteGroups(fields),[]);
console.log('Missing resource guidance follows field order and accepts zero and max level.');
