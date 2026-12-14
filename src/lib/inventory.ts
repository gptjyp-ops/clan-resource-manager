import {parseNumber} from './ocr';
export const groups=['skill','egg','mount','potion'] as const;
export type Group=typeof groups[number];
export const titles:Record<Group,string>={skill:'스킬',egg:'알 / 펫',mount:'탈것',potion:'녹색 물약'};
export const photoKinds=['skill','egg','eggMerge','mount','mountMerge','potion'] as const;
export type PhotoKind=typeof photoKinds[number];
export const photoTitles:Record<PhotoKind,string>={skill:'스킬 화면',egg:'알 소환 화면',eggMerge:'알 합성 화면',mount:'탈것 소환 화면',mountMerge:'탈것 합성 화면',potion:'녹색 물약 화면'};
export type Item={amount:string;level:string;progress:string;target:string;selected:string;extra:string};
export type Inventory=Record<Group,Item>;
export type ChangedFields=Partial<Record<Group,(keyof Item)[]>>;
// Empty input is not a delete operation. A zero is an explicit value.
export function mergeInventory(previous:Inventory|undefined,incoming:Inventory,changed?:ChangedFields):Inventory{
 const result=previous?structuredClone(previous):emptyInventory();
 for(const g of groups){
  const keys=changed?.[g]??(changed?[]:Object.keys(incoming[g]).filter(k=>k!=='extra'||incoming[g].extra!=='0') as (keyof Item)[]);
  for(const key of keys)if(incoming[g][key]!=='')result[g][key]=incoming[g][key];
  if(keys.includes('level')&&incoming[g].level==='100'){result[g].progress='';result[g].target='';}
 }
 return validateInventory(result);
}
export const emptyItem=():Item=>({amount:'',level:'',progress:'',target:'',selected:'',extra:'0'});
export const emptyInventory=():Inventory=>({skill:emptyItem(),egg:emptyItem(),mount:emptyItem(),potion:emptyItem()});
export const totalMerge=(i:Item)=>i.selected===''&&(!i.extra||i.extra==='0')?null:Number(i.selected||0)+Number(i.extra||0);
export const quantity=(s:string)=>s===''?null:parseNumber(s);
export const approximate=(s:string)=>/[kmb만천억]/i.test(s);
export function validateInventory(value:unknown):Inventory{
 if(!value||typeof value!=='object')throw Error('재화 내용을 확인해주세요.');
 const result=emptyInventory();let hasData=false;
 for(const g of groups){const item=(value as any)[g];if(!item||typeof item!=='object')throw Error('재화 내용을 확인해주세요.');for(const key of Object.keys(result[g]) as (keyof Item)[]){const raw=item[key];if(typeof raw!=='string'||raw.length>24)throw Error('입력값을 확인해주세요.');const s=raw.trim();
 if(s&&(key==='amount'?quantity(s)===null:!/^\d+$/.test(s)||!Number.isSafeInteger(Number(s))||Number(s)>1e12))throw Error('수량은 0 이상의 숫자로 입력해주세요.');
 result[g][key]=s;if(s&&key!=='extra')hasData=true;}
 if(result[g].target!==''&&Number(result[g].target)>0&&result[g].progress!==''&&Number(result[g].progress)>Number(result[g].target))throw Error('진행 수량이 목표 수량보다 큽니다.');}
 if(!hasData)throw Error('재화를 하나 이상 입력해주세요.');return result;
}

export function firstMissingField(g:Group,item:Item){
 const required=g==='potion'?['amount'] as const:item.level==='100'?['amount','level'] as const:['amount','level','progress'] as const;
 return required.find(key=>!item[key].trim());
}
export function incompleteGroups(value:Inventory):Group[]{
 return groups.filter(g=>firstMissingField(g,value[g]));
}
