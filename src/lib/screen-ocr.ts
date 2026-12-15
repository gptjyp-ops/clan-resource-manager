import {createOcrWorker} from './ocr-worker';
import {newScanReport,missingIssues,ScanFailure} from './scan-diagnostics';
import {parseNumber} from './ocr';
import type {PhotoKind,Group,Item} from './inventory';
import {confirmedMergeDigit,mergeDialog,locateRegions,ratioCandidates,digitBands,amountDecimal,cleanAmountPixels,isSummonPhotoInMergeSlot,isForeignPhotoInSkillSlot,isForeignPhotoInMountSlot,isMountPhotoInEggSlot} from './screen-layout';
import {maximumStatus} from './summon-status';
export type Region={field:'amount'|'level'|'ratio'|'selected';rect:[number,number,number,number];mode:'white'|'black'|'yellow'|'mixed'|'raw'};
export const regions:Record<PhotoKind,Region[]>={
 skill:[{field:'amount',rect:[.125,.090,.099,.017],mode:'white'},{field:'level',rect:[.738,.728,.085,.018],mode:'black'},{field:'ratio',rect:[.725,.744,.11,.030],mode:'yellow'}],
 egg:[{field:'amount',rect:[.092,.084,.148,.024],mode:'white'},{field:'level',rect:[.738,.542,.085,.018],mode:'black'},{field:'ratio',rect:[.738,.563,.087,.013],mode:'mixed'}],
 mount:[{field:'amount',rect:[.464,.259,.129,.022],mode:'white'},{field:'level',rect:[.747,.699,.085,.018],mode:'black'},{field:'ratio',rect:[.741,.716,.10,.032],mode:'white'}],
 eggMerge:[{field:'selected',rect:[.105,.303,.055,.022],mode:'black'}],
 mountMerge:[{field:'selected',rect:[.105,.303,.034,.022],mode:'black'}],
 potion:[{field:'amount',rect:[.149,.133,.080,.021],mode:'yellow'}]
};
export function parseRead(field:Region['field'],text:string):Partial<Item>{let t=text.replace(/\s/g,'');if(field==='amount'&&/^\d+,\d{1,2}[kKmMbB]$/.test(t))t=t.replace(',','.');if(field==='ratio'){const m=t.match(/^(\d+)\/(\d+)$/);return m&&Number(m[2])>0&&Number(m[1])<=Number(m[2])?{progress:m[1],target:m[2]}:{};}
 if(field==='amount'){return parseNumber(t)!==null?{amount:t}:{};}
 return /^\d+$/.test(t)?{[field]:t}:{};
}
export const groupFor=(kind:PhotoKind):Group=>kind.startsWith('egg')?'egg':kind.startsWith('mount')?'mount':kind as Group;
export async function scanScreen(file:File,kind:PhotoKind,onProgress:(n:number)=>void,fresh=false,signal?:AbortSignal){
 const diagnostics=newScanReport(file,kind,fresh);let bitmap:ImageBitmap;try{bitmap=await createImageBitmap(file);}catch{diagnostics.issues=[{code:'IMG-01',message:'사진 파일을 열지 못했습니다.'}];throw new ScanFailure(diagnostics);}diagnostics.image.width=bitmap.width;diagnostics.image.height=bitmap.height;let phase:'load'|'read'='load';let worker:any,koreanWorker:any;const item:Partial<Item>={};const original:string[]=[];let mergeTextCount:string|undefined;
 const abort=()=>{void worker?.terminate().catch(()=>{});void koreanWorker?.terminate().catch(()=>{});};signal?.addEventListener('abort',abort,{once:true});
 try{
 signal?.throwIfAborted();
 const overview=document.createElement('canvas');overview.width=400;overview.height=Math.round(bitmap.height*400/bitmap.width);const overviewContext=overview.getContext('2d')!;overviewContext.drawImage(bitmap,0,0,overview.width,overview.height);
 const overviewPixels=overviewContext.getImageData(0,0,overview.width,overview.height);
 if(isForeignPhotoInSkillSlot(overviewPixels,kind)){diagnostics.issues=[{code:'OCR-06',message:'스킬 칸에 다른 종류의 사진이 감지되었습니다. 초록색 스킬 소환 재화와 소환 레벨이 함께 보이는 스킬 화면을 올려주세요.'}];onProgress(100);return {item,original,diagnostics};}
 if(isMountPhotoInEggSlot(overviewPixels,kind)){diagnostics.issues=[{code:'OCR-06',message:'알 칸에 탈것 소환 사진이 감지되었습니다. 화면 왼쪽 위에 알 재화가 보이는 펫 소환 사진을 올려주세요.'}];onProgress(100);return {item,original,diagnostics};}
 if(isForeignPhotoInMountSlot(overviewPixels,kind)){diagnostics.issues=[{code:'OCR-06',message:'탈것 칸에 다른 종류의 소환 사진이 감지되었습니다. 화면 가운데 열쇠 재화가 보이는 탈것 소환 사진을 올려주세요.'}];onProgress(100);return {item,original,diagnostics};}
 if(isSummonPhotoInMergeSlot(overviewPixels,kind)){
  diagnostics.issues=[{code:'OCR-06',field:'selected',message:'합성 칸에 일반 소환 화면을 올렸습니다. ‘선택됨’ 숫자가 보이는 합성 화면을 올려주세요.'}];
  onProgress(100);return {item,original,diagnostics};
 }
 const merge=mergeDialog(overviewPixels);
 const merging=kind==='eggMerge'||kind==='mountMerge';
 if(merge&&!merging){
  diagnostics.issues=[{code:'OCR-06',message:'합성 사진입니다. 알 합성 또는 탈것 합성 칸에 올려주세요.'}];onProgress(100);return {item,original,diagnostics};
 }
 const {createWorker,PSM}=await import('tesseract.js');const options={workerPath:import.meta.env.BASE_URL+'ocr/worker.min.js',corePath:import.meta.env.BASE_URL+(fresh?'ocr/tesseract-core-lstm.wasm.js':'ocr'),fallbackCorePath:import.meta.env.BASE_URL+'ocr/tesseract-core-lstm.wasm.js',cacheMethod:fresh?'none' as const:undefined,langPath:import.meta.env.BASE_URL+'ocr/lang',workerBlobURL:false};worker=await createOcrWorker(createWorker,'eng',options,signal);signal?.throwIfAborted();
 phase='read';
 if(merge&&merging){
  // Read the prompt as Korean before considering an empty inventory to be zero.
  const b=merge.panel,w=overview.width;
  const prompt=document.createElement('canvas');prompt.width=600;prompt.height=100;
  prompt.getContext('2d')!.drawImage(bitmap,(b.x+.02*w)/overview.width*bitmap.width,(b.y+b.height-.11*w)/overview.height*bitmap.height,.48*w/overview.width*bitmap.width,.085*w/overview.height*bitmap.height,0,0,600,100);
  koreanWorker=await createOcrWorker(createWorker,'kor',options,signal);
  await koreanWorker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE});
  const text=(await koreanWorker.recognize(prompt)).data.text.trim();original.push(text);diagnostics.attempts.push({field:'selected',source:'adaptive',text});
  await koreanWorker.terminate();koreanWorker=undefined;
  const labelled=text.replace(/\s/g,'').match(/^(\d+)선택됨/);if(labelled)mergeTextCount=labelled[1];
  if(/합칠/.test(text)&&/선택/.test(text)){
   if(merge.empty){item.selected='0';onProgress(100);return {item,original,diagnostics};}
   diagnostics.issues=[{code:'OCR-07',field:'selected',message:'합성 재료가 있지만 선택되지 않았습니다. 재료를 선택해 ‘선택됨’ 수량이 나온 사진을 올려주세요.'}];onProgress(100);return {item,original,diagnostics};
  }
 }

 let ratioConflict=false;
 const adaptive:Partial<Record<Region['field'],Region>>={};for(const r of locateRegions(overviewPixels,kind))adaptive[r.field]=r;
 for(let k=0;k<regions[kind].length;k++){
 const fallback=regions[kind][k],candidates=fallback.field==='selected'?(adaptive.selected?[adaptive.selected]:[]):adaptive[fallback.field]?(fallback.field==='amount'?[adaptive.amount!]:[...ratioCandidates(adaptive[fallback.field]!),fallback]):[fallback];
 for(const r of candidates){const canvas=document.createElement('canvas');const [x,y,w,h]=r.rect;const scale=Math.min(750/(bitmap.width*w),160/(bitmap.height*h));const cw=Math.round(bitmap.width*w*scale),ch=Math.round(bitmap.height*h*scale);canvas.width=cw;canvas.height=ch;const ctx=canvas.getContext('2d')!;ctx.drawImage(bitmap,bitmap.width*x,bitmap.height*y,bitmap.width*w,bitmap.height*h,0,0,cw,ch);
 const data=ctx.getImageData(0,0,canvas.width,canvas.height);for(let i=0;i<data.data.length;i+=4){if(r.mode==='raw')continue;const red=data.data[i],g=data.data[i+1],b=data.data[i+2];const ink=r.mode==='white'?Math.min(red,g,b)>180&&Math.max(red,g,b)-Math.min(red,g,b)<55:r.mode==='black'?Math.max(red,g,b)<100:r.mode==='mixed'?((Math.min(red,g,b)>180&&Math.max(red,g,b)-Math.min(red,g,b)<55)||(red>150&&g>150&&b<140)):red>150&&g>150&&b<140;const value=ink?0:255;data.data[i]=value;data.data[i+1]=value;data.data[i+2]=value;}if(r.field==='amount'&&r.mode!=='raw')data.data.set(cleanAmountPixels(data).data);ctx.putImageData(data,0,0);const padded=document.createElement('canvas');padded.width=canvas.width+40;padded.height=canvas.height+40;const paddedContext=padded.getContext('2d')!;paddedContext.fillStyle='white';paddedContext.fillRect(0,0,padded.width,padded.height);paddedContext.drawImage(canvas,20,20);
 await worker.setParameters({tessedit_char_whitelist:r.field==='ratio'?'0123456789/':r.field==='amount'?'0123456789.,kKmMbB':'0123456789',tessedit_pageseg_mode:PSM.SINGLE_LINE});const result=await worker.recognize(padded);original.push(result.data.text.trim());diagnostics.attempts.push({field:r.field,source:r===fallback?'fallback':'adaptive',text:result.data.text.trim()});let parsed=parseRead(r.field,result.data.text);
 // A compressed single-line read can confuse adjacent 1s with M, or miss
 // a lone zero. Retry the same pixels in independent segmentation modes;
 // the decimal, digit-count and compact-unit checks below still apply.
 if(r.field==='amount'&&!parsed.amount){
  for(const mode of [PSM.SINGLE_WORD,PSM.SPARSE_TEXT]){
   await worker.setParameters({tessedit_pageseg_mode:mode});
   const retry=(await worker.recognize(padded)).data.text.trim();original.push(retry);diagnostics.attempts.push({field:'amount',source:r===fallback?'fallback':'adaptive',text:retry});
   parsed=parseRead('amount',retry);if(parsed.amount)break;
  }
 }
 if(r.field==='amount'&&parsed.amount){
  let checked=amountDecimal(data,parsed.amount);
  // Retry a missing compact unit as its own glyph. Include digits in the
  // whitelist so an ordinary final digit cannot be forced into a k/m/b.
  const bands=digitBands(data),digits=parsed.amount.replace(/[.,]/g,'');
  if(checked===null&&/^\d+(?:[.,]\d+)?$/.test(parsed.amount)&&bands.length===digits.length+1){
   const band=bands[bands.length-1],single=document.createElement('canvas');single.width=band.width+80;single.height=band.height+80;const sc=single.getContext('2d')!;sc.fillStyle='white';sc.fillRect(0,0,single.width,single.height);sc.drawImage(canvas,band.x,band.y,band.width,band.height,40,40,band.width,band.height);
   await worker.setParameters({tessedit_char_whitelist:'0123456789kKmMbB',tessedit_pageseg_mode:PSM.SINGLE_CHAR});const unit=(await worker.recognize(single)).data.text.trim();original.push(unit);diagnostics.attempts.push({field:'amount',source:r===fallback?'fallback':'adaptive',text:unit});
   if(/^[kKmMbB]$/.test(unit))checked=amountDecimal(data,parsed.amount+unit);
  }
  // Whole-string OCR can collapse repeated digits. Recover only from independently
  // recognized glyphs, and retain the pixel-based decimal/unit validation.
  const compactAmount=/^\d+[kKmMbB]$/.test(parsed.amount);
  const partialPotionCount=kind==='potion'&&/^\d+$/.test(parsed.amount)&&bands.length>digits.length;
  if(checked===null&&(compactAmount||partialPotionCount)&&bands.length>=3&&bands.length<=10){
   let rebuilt='';await worker.setParameters({tessedit_char_whitelist:'0123456789kKmMbB',tessedit_pageseg_mode:PSM.SINGLE_CHAR});
   for(let n=0;n<bands.length;n++){
    const band=bands[n],single=document.createElement('canvas');single.width=band.width+80;single.height=band.height+80;const sc=single.getContext('2d')!;sc.fillStyle='white';sc.fillRect(0,0,single.width,single.height);sc.drawImage(canvas,band.x,band.y,band.width,band.height,40,40,band.width,band.height);
    const glyph=(await worker.recognize(single)).data.text.trim();diagnostics.attempts.push({field:'amount',source:'adaptive',text:glyph});
    if(!(n===bands.length-1&&compactAmount?/^[kKmMbB]$/:/^\d$/).test(glyph)){rebuilt='';break;}rebuilt+=glyph;
   }
   if(rebuilt)checked=amountDecimal(data,rebuilt);
  }
  if(checked===null){parsed={};diagnostics.issues.push({code:'OCR-04',field:'amount',message:'수량의 숫자 자리수·소수점·단위(k 등)가 사진과 일치하지 않습니다. 사진을 확대해 확인하고 다시 인식해 주세요.'});}
  else {if(checked!==parsed.amount)diagnostics.attempts.push({field:'amount',source:r===fallback?'fallback':'adaptive',text:checked});parsed={amount:checked};}
 }
 // A small 7 can become a valid 2 in single-line OCR. Require an
 // independent segmentation check. A conflicting valid fraction must not
 // be replaced by a later crop that happens to repeat the first misread.
 if(r.field==='ratio'&&parsed.progress!==undefined&&parsed.target!==undefined){
  await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});
  const verify=(await worker.recognize(padded)).data.text.trim();original.push(verify);diagnostics.attempts.push({field:'ratio',source:r===fallback?'fallback':'adaptive',text:verify});
  const checked=parseRead('ratio',verify);
  if(checked.progress!==undefined&&checked.target!==undefined&&(checked.progress!==parsed.progress||checked.target!==parsed.target)){ratioConflict=true;parsed={};}
 }
 if(r.field==='selected'){
  const bands=digitBands(data);
  // Exclude a suffix only after independently recognizing the actual Korean label.
  if(mergeTextCount&&bands.length>mergeTextCount.length){
   const end=bands[mergeTextCount.length].x,label=document.createElement('canvas');label.width=canvas.width-end+40;label.height=canvas.height+40;const lc=label.getContext('2d')!;lc.fillStyle='white';lc.fillRect(0,0,label.width,label.height);lc.drawImage(canvas,end,0,canvas.width-end,canvas.height,20,20,canvas.width-end,canvas.height);
   koreanWorker=await createOcrWorker(createWorker,'kor',options,signal);await koreanWorker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE});const suffix=(await koreanWorker.recognize(label)).data.text.replace(/\s/g,'');await koreanWorker.terminate();koreanWorker=undefined;
   if(suffix==='선택됨')bands.splice(mergeTextCount.length);
  }
  if(!bands.length||bands.length>8){parsed={};}
  else if(parsed.selected?.length!==bands.length){
   for(const mode of [PSM.SINGLE_WORD,PSM.SPARSE_TEXT]){
    await worker.setParameters({tessedit_pageseg_mode:mode});
    const retry=(await worker.recognize(padded)).data.text.trim();original.push(retry);diagnostics.attempts.push({field:'selected',source:'adaptive',text:retry});
    if(/^\d+$/.test(retry)&&retry.length===bands.length){parsed={selected:retry};break;}
   }
   let digits='';await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_CHAR});
   for(const band of parsed.selected?.length===bands.length?[]:bands){const single=document.createElement('canvas');single.width=band.width+80;single.height=canvas.height;const singleContext=single.getContext('2d')!;singleContext.fillStyle='white';singleContext.fillRect(0,0,single.width,single.height);singleContext.drawImage(canvas,band.x,0,band.width,canvas.height,40,0,band.width,canvas.height);const read=await worker.recognize(single);const text=read.data.text.trim();original.push(text);diagnostics.attempts.push({field:r.field,source:'adaptive',text});if(!/^\d$/.test(text)){digits='';break;}digits+=text;}
   if(parsed.selected?.length!==bands.length)parsed=digits.length===bands.length?{selected:digits}:{};
   if(!parsed.selected&&bands.length===1&&mergeTextCount?.length===1){
    // Retain antialiasing in small digits whose holes close during thresholding.
    const raw=document.createElement('canvas');
    raw.width=Math.round(64*cw/ch)+40;raw.height=104;
    const c=raw.getContext('2d')!;c.fillStyle='white';c.fillRect(0,0,raw.width,raw.height);
    c.drawImage(bitmap,bitmap.width*x,bitmap.height*y,bitmap.width*w,bitmap.height*h,20,20,raw.width-40,64);
    const retry=(await worker.recognize(raw)).data.text.trim();
    original.push(retry);diagnostics.attempts.push({field:'selected',source:'adaptive',text:retry});
    const confirmed=confirmedMergeDigit(mergeTextCount,retry,bands.length);
    if(confirmed)parsed={selected:confirmed};
   }
   if(!parsed.selected)diagnostics.issues.push({code:'OCR-04',field:'selected',message:'합성 수량의 숫자 자리수와 인식 결과가 일치하지 않습니다. 사진을 확대해 확인하고 다시 인식해 주세요.'});
  }
 }
 if(Object.keys(parsed).length){Object.assign(item,parsed);break;}}
 onProgress(Math.round((k+1)/regions[kind].length*100));}
 if((kind==='skill'||kind==='egg'||kind==='mount')&&(!item.progress||!item.target)){
  onProgress(95);
  const level=adaptive.level||regions[kind].find(r=>r.field==='level')!,ratio=adaptive.ratio||regions[kind].find(r=>r.field==='ratio')!;
  // The Max label sits closer to the icon than an ordinary Lv. label.
  // Include its top edge in small screenshots instead of clipping the glyphs.
  const x=Math.min(level.rect[0],ratio.rect[0]),y=Math.max(0,Math.min(level.rect[1],ratio.rect[1])-.013*bitmap.width/bitmap.height),right=Math.max(level.rect[0]+level.rect[2],ratio.rect[0]+ratio.rect[2]),bottom=adaptive.ratio&&!(adaptive.ratio as any).alternativeRect?level.rect[1]+level.rect[3]:Math.max(level.rect[1]+level.rect[3],ratio.rect[1]+ratio.rect[3]);
  const canvas=document.createElement('canvas'),scale=Math.min(750/(bitmap.width*(right-x)),240/(bitmap.height*(bottom-y)));canvas.width=Math.round(bitmap.width*(right-x)*scale);canvas.height=Math.round(bitmap.height*(bottom-y)*scale);
  canvas.getContext('2d')!.drawImage(bitmap,bitmap.width*x,bitmap.height*y,bitmap.width*(right-x),bitmap.height*(bottom-y),0,0,canvas.width,canvas.height);
  // Preserve antialiased strokes: thresholding tiny Korean labels can erase them.
  const rawStatus=document.createElement('canvas');rawStatus.width=canvas.width+80;rawStatus.height=canvas.height+80;const rawContext=rawStatus.getContext('2d')!;rawContext.fillStyle='white';rawContext.fillRect(0,0,rawStatus.width,rawStatus.height);rawContext.drawImage(canvas,40,40);
  const statusPixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height);
  for(let i=0;i<statusPixels.data.length;i+=4){const ink=Math.max(statusPixels.data[i],statusPixels.data[i+1],statusPixels.data[i+2])<120;statusPixels.data[i]=statusPixels.data[i+1]=statusPixels.data[i+2]=ink?0:255;}canvas.getContext('2d')!.putImageData(statusPixels,0,0);
  const statusPad=document.createElement('canvas');statusPad.width=canvas.width+80;statusPad.height=canvas.height+80;const sp=statusPad.getContext('2d')!;sp.fillStyle='white';sp.fillRect(0,0,statusPad.width,statusPad.height);sp.drawImage(canvas,40,40);
  await worker.setParameters({tessedit_char_whitelist:'',tessedit_pageseg_mode:PSM.SPARSE_TEXT});const englishStatus=await worker.recognize(statusPad);original.push(englishStatus.data.text.trim());diagnostics.attempts.push({field:'ratio',source:adaptive.ratio?'adaptive':'fallback',text:englishStatus.data.text.trim()});const maximum=maximumStatus(englishStatus.data.text);
  if(maximum.level){Object.assign(item,maximum);}else{
  await worker.terminate();worker=undefined;phase='load';koreanWorker=await createOcrWorker(createWorker,'kor',options,signal);signal?.throwIfAborted();phase='read';await koreanWorker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT});const status=await koreanWorker.recognize(statusPad);original.push(status.data.text.trim());diagnostics.attempts.push({field:'ratio',source:adaptive.ratio?'adaptive':'fallback',text:status.data.text.trim()});Object.assign(item,maximumStatus(status.data.text));
  if(!maximumStatus(status.data.text).level){await koreanWorker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE});const raw=await koreanWorker.recognize(rawStatus);original.push(raw.data.text.trim());diagnostics.attempts.push({field:'ratio',source:adaptive.ratio?'adaptive':'fallback',text:raw.data.text.trim()});Object.assign(item,maximumStatus(raw.data.text));}
  }

 }
 if(kind==='skill'&&(item.target==='20'||item.target==='23')){diagnostics.issues=[{code:'OCR-06',message:'스킬 칸에 다른 종류의 사진이 감지되었습니다. 초록색 스킬 소환 재화와 소환 레벨이 함께 보이는 스킬 화면을 올려주세요.'}];onProgress(100);return {item:{},original,diagnostics};}
 if(mergeTextCount!==undefined&&item.selected!==undefined&&Number(mergeTextCount)!==Number(item.selected)){delete item.selected;diagnostics.issues.push({code:'OCR-04',field:'selected',message:'합성 수량 인식 결과가 서로 다릅니다. 사진을 확대해 숫자를 확인한 뒤 다시 인식해 주세요.'});}
 if(ratioConflict){delete item.progress;delete item.target;diagnostics.issues.push({code:'OCR-04',field:'ratio',message:'진행 수량 인식 결과가 서로 다릅니다. 원본 사진으로 다시 인식하거나 숫자를 확인해 주세요.'});}
 diagnostics.issues.push(...missingIssues(kind,item,adaptive).filter(issue=>!diagnostics.issues.some(existing=>existing.field===issue.field)));onProgress(100);return {item,original,diagnostics};
 }catch{signal?.throwIfAborted();diagnostics.issues.push({code:phase==='load'?'OCR-01':'OCR-05',message:phase==='load'?'사진 인식 기능을 불러오지 못했습니다.':'사진 인식 처리 중 실행 오류가 발생했습니다.'});throw new ScanFailure(diagnostics);}finally{signal?.removeEventListener('abort',abort);bitmap.close();await worker?.terminate().catch(()=>{});await koreanWorker?.terminate().catch(()=>{});}
}
