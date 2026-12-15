import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source=ts.transpileModule(fs.readFileSync('src/lib/screen-layout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {confirmedMergeDigit,mergeDialog,findLandmarks,locateRegions,ratioCandidates,digitBands,amountDecimal,cleanAmountPixels,isSummonPhotoInMergeSlot,isForeignPhotoInSkillSlot,isForeignPhotoInMountSlot}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
// Three narrow neighbouring 1s must remain three glyphs even when the OCR
// engine returns a syntactically valid single 1. Ignore isolated speckles.
const numeric={width:90,height:50,data:new Uint8ClampedArray(90*50*4).fill(255)};
for(const left of [10,30,50])for(let y=10;y<40;y++)for(let x=left;x<left+8;x++)numeric.data.set([0,0,0,255],(y*90+x)*4);
numeric.data.set([0,0,0,255],(4*90+80)*4);
assert.equal(digitBands(numeric).length,3);
assert.equal(digitBands({width:20,height:20,data:new Uint8ClampedArray(1600).fill(255)}).length,0);
function image(barY,infoY){
 const p={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
 const paint=(x,y,color)=>{const i=(y*400+x)*4;p.data.set([...color,255],i);};
 for(let y=barY;y<barY+17;y++)for(let x=30;x<94;x++)paint(x,y,[100,100,100]);
 for(let y=infoY-10;y<=infoY+10;y++)for(let x=302;x<=322;x++)if((x-312)**2+(y-infoY)**2<=100)paint(x,y,[0,0,0]);
 // A notification ring below the real icon must not become the anchor.
 for(let y=750;y<=770;y++)for(let x=302;x<=322;x++){const d=(x-312)**2+(y-760)**2;if(d<=100&&d>=75)paint(x,y,[0,0,0]);}
 return p;
}
const a=image(78,620),b=image(62,660),old=findLandmarks(a,'skill'),next=findLandmarks(b,'skill');
assert.equal(next.amount.y-old.amount.y,-16);
assert.equal(next.info.y-old.info.y,40);
const oldRegions=locateRegions(a,'skill'),newRegions=locateRegions(b,'skill');
for(const field of ['level','ratio'])assert.ok(Math.abs((newRegions.find(r=>r.field===field).rect[1]-oldRegions.find(r=>r.field===field).rect[1])*870-40)<1e-8);
assert.deepEqual(findLandmarks({width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)},'skill'),{amount:undefined,info:undefined});
assert.deepEqual(locateRegions(a,'eggMerge'),[]);

// A notification badge touches the top-right edge of the filled info button.
// Keep the info anchor at its original position; a badge alone is not an icon.
for(const kind of ['skill','egg','mount']){
 const p=image(62,490);
 const paint=(x,y,c)=>p.data.set([...c,255],(y*p.width+x)*4);
 for(let y=474;y<=488;y++)for(let x=315;x<=329;x++){
  const d=(x-322)**2+(y-481)**2;
  if(d<=49)paint(x,y,d>36?[0,0,0]:d>25?[255,255,255]:[235,65,85]);
 }
 const info=findLandmarks(p,kind).info;
 assert.ok(info&&Math.abs(info.x-302)<=1&&Math.abs(info.y-480)<=1);
 assert.ok(Math.abs(info.width-21)<=2&&Math.abs(info.height-21)<=2);
}
const badgeOnly={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
for(let y=474;y<=488;y++)for(let x=315;x<=329;x++){
 const d=(x-322)**2+(y-481)**2;
 if(d<=49)badgeOnly.data.set(d>36?[0,0,0,255]:d>25?[255,255,255,255]:[235,65,85,255],(y*400+x)*4);
}
assert.equal(findLandmarks(badgeOnly,'egg').info,undefined);

// Downscaled filled icons can have only ~58% dark pixels because of the
// white information glyph and antialiasing. A notification ring is sparser.
const small=image(62,660);
let erased=0;
for(let y=651;y<=665;y++)for(let x=307;x<=317;x++){
 const i=(y*400+x)*4;
 if(erased<60&&small.data[i]===0){small.data.set([255,255,255,255],i);erased++;}
}
assert.ok(findLandmarks(small,'skill').info.y>=650&&findLandmarks(small,'skill').info.y<=653);
function mergeImage(offset){
 const p={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
 const fill=(x,y,w,h,color)=>{for(let dy=y;dy<y+h;dy++)for(let dx=x;dx<x+w;dx++)p.data.set([...color,255],(dy*400+dx)*4);};
 fill(30,130+offset,340,180,[215,215,215]);
 fill(44,278+offset,6,10,[0,0,0]);fill(52,278+offset,6,10,[0,0,0]);
 // The separate Korean label after the number must be outside the crop.
 fill(66,278+offset,10,10,[0,0,0]);
 return p;
}
for(const kind of ['eggMerge','mountMerge']){
 const first=findLandmarks(mergeImage(0),kind).selected,shifted=findLandmarks(mergeImage(11),kind).selected;
 assert.equal(first.width,14);assert.equal(shifted.y-first.y,11);
 assert.equal(locateRegions(mergeImage(11),kind)[0].field,'selected');
}
const statusSource=ts.transpileModule(fs.readFileSync('src/lib/summon-status.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {maximumStatus}=await import('data:text/javascript;base64,'+Buffer.from(statusSource).toString('base64'));
assert.deepEqual(maximumStatus('최대'),{level:'100',progress:'',target:''});
assert.deepEqual(maximumStatus('Lv. 100\n최 대'),{level:'100',progress:'',target:''});
for(const label of ['Maxed','MAXED','Max','M a x e d'])assert.deepEqual(maximumStatus(label),{level:'100',progress:'',target:''});
for(const text of ['41/110','100','최대 5MB','최대치','Maxed 5MB','Maximum damage'])assert.deepEqual(maximumStatus(text),{});
console.log('Screen landmarks and maximum summon level checks passed');

const narrow={field:'ratio',mode:'mixed',rect:[.69,.81,.116,.013]};
const alternatives=ratioCandidates(narrow);
assert.equal(alternatives[0],narrow);
assert.equal(alternatives[1].mode,'raw');
assert.ok(alternatives[1].rect[1]<narrow.rect[1]);
assert.ok(alternatives[1].rect[3]>narrow.rect[3]);
for(const r of ratioCandidates({...narrow,rect:[0,0,1,1]}))for(const n of r.rect)assert.ok(n>=0&&n<=1);

// A cropped screenshot can put the potion count right at the top.
// A longer yellow technology title below it must not be read as the count.
const potion={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
function yellowGlyph(x,y,width=8,height=12){for(let row=y;row<y+height;row++)for(let col=x;col<x+width;col++)potion.data.set([240,220,20,255],(row*400+col)*4);}
for(const x of [120,130,140])yellowGlyph(x,3);
for(const x of [100,114,128,142])yellowGlyph(x,150,12,14);
assert.deepEqual(findLandmarks(potion,'potion').amount,{x:120,y:3,width:28,height:12});

const whitePotion={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
for(const y0 of [20,65])for(let y=y0;y<y0+14;y++)for(let x=22;x<82;x++)whitePotion.data.set([100,100,100,255],(y*400+x)*4);
assert.equal(findLandmarks(whitePotion,'potion').amount.y,65);
assert.equal(locateRegions(whitePotion,'potion')[0].mode,'white');

// The clan technology page has the green vial in row one; the overview
// has a red potion in row one and the green vial in row two.
for(const vialY of [78,120]){
 const p={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
 const fill=(x,y,width,height,color)=>{for(let row=y;row<y+height;row++)for(let col=x;col<x+width;col++)p.data.set([...color,255],(row*400+col)*4);};
 for(const y of [78,120])fill(32,y,60,14,[100,100,100]);
 // Red potion and every other resource have green square '+' controls too.
 for(const y of [78,120])fill(25,y+12,8,8,[20,210,35]);
 // A diagonally tilted tube has a near-square green bounding box.
 fill(14,vialY+3,14,15,[20,210,35]);
 // Another yellow numeric-looking label must not override the matched vial.
 fill(50,160,8,12,[240,220,20]);
 assert.equal(findLandmarks(p,'potion').amount.y,vialY);
 assert.equal(locateRegions(p,'potion')[0].mode,'mixed');
}

// Small baseline decimal must survive a dropped OCR dot: 114k -> 1.14k.
const dec={width:140,height:50,data:new Uint8ClampedArray(140*50*4).fill(255)};
for(const left of [10,45,70,100])for(let y=10;y<40;y++)for(let x=left;x<left+8;x++)dec.data.set([0,0,0,255],(y*140+x)*4);
for(let y=35;y<40;y++)for(let x=30;x<35;x++)dec.data.set([0,0,0,255],(y*140+x)*4);
assert.equal(amountDecimal(dec,'114k'),'1.14k');
assert.equal(amountDecimal(dec,'1.14k'),'1.14k');
assert.equal(amountDecimal(dec,'11.4k'),null);
assert.equal(amountDecimal(dec,'14k'),null);
assert.equal(amountDecimal(numeric,'114k'),null);
assert.equal(amountDecimal(dec,'114'),null);
assert.equal(amountDecimal(dec,'1.14'),null);
assert.equal(amountDecimal(numeric,'114'),'114');
assert.equal(amountDecimal(numeric,'1140'),null);

// Even when thresholding drops the dot, the remaining unit glyph must prevent
// accepting three digits while four glyphs remain in the amount region.
const noDot={...dec,data:new Uint8ClampedArray(dec.data)};
for(let y=35;y<40;y++)for(let x=30;x<35;x++)noDot.data.set([255,255,255,255],(y*140+x)*4);
assert.equal(amountDecimal(noDot,'114'),null);
assert.equal(amountDecimal(noDot,'114k'),'114k');
assert.equal(amountDecimal(noDot,'1140'),'1140');

// White page outside a rounded resource bar becomes a connected black frame
// after thresholding. It must not join all four glyph columns into one band.
const framed={...dec,data:new Uint8ClampedArray(dec.data)};
for(let x=0;x<framed.width;x++)framed.data.set([0,0,0,255],((framed.height-1)*framed.width+x)*4);
for(let y=0;y<framed.height;y++)framed.data.set([0,0,0,255],(y*framed.width+framed.width-1)*4);
const frameBefore=new Uint8ClampedArray(framed.data),cleaned=cleanAmountPixels(framed);
assert.equal(digitBands(framed).length,1);
assert.equal(amountDecimal(cleaned,'1.14k'),'1.14k');
assert.equal(amountDecimal(cleaned,'1.14'),null);
assert.equal(amountDecimal(cleaned,'114'),null);
assert.equal(amountDecimal(cleanAmountPixels(numeric),'114'),'114');
assert.deepEqual(framed.data,frameBefore);
// 4k needs two glyphs; accepting the one-digit OCR result would lose 1000x.
const compact={width:90,height:50,data:new Uint8ClampedArray(90*50*4).fill(255)};
for(const left of [10,40])for(let y=10;y<40;y++)for(let x=left;x<left+10;x++)compact.data.set([0,0,0,255],(y*90+x)*4);
assert.equal(amountDecimal(cleanAmountPixels(compact),'4k'),'4k');
assert.equal(amountDecimal(cleanAmountPixels(compact),'4'),null);
const clippedUnit={...compact,data:new Uint8ClampedArray(compact.data)};
for(let y=10;y<40;y++)for(let x=80;x<90;x++)clippedUnit.data.set([0,0,0,255],(y*90+x)*4);
assert.equal(digitBands(cleanAmountPixels(clippedUnit)).length,3);
// A distant slice of the egg icon at the left edge is decoration, while a
// clipped first digit adjacent to the rest of the number must remain.
const iconSlice={...numeric,data:new Uint8ClampedArray(numeric.data)};
for(let y=10;y<40;y++)for(let x=0;x<3;x++)iconSlice.data.set([0,0,0,255],(y*90+x)*4);
assert.equal(digitBands(cleanAmountPixels(iconSlice)).length,4);
const distant={width:200,height:50,data:new Uint8ClampedArray(200*50*4).fill(255)};
for(const left of [0,100,130,160])for(let y=10;y<40;y++)for(let x=left;x<left+8;x++)distant.data.set([0,0,0,255],(y*200+x)*4);
assert.equal(amountDecimal(cleanAmountPixels(distant),'822'),'822');
console.log('Resource bar frame and missing unit regression checks passed');

// A 543px PC screenshot downscales its vial body to exactly 12px high.
const pcPotion={width:400,height:723,data:new Uint8ClampedArray(400*723*4).fill(255)};
function pcPaint(x,y,w,h,color){for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)pcPotion.data.set([...color,255],(row*400+col)*4);}
pcPaint(18,14,59,16,[100,100,100]);pcPaint(9,20,12,12,[20,220,20]);
assert.equal(findLandmarks(pcPotion,'potion').amount.y,14);assert.equal(locateRegions(pcPotion,'potion')[0].mode,'mixed');
// A small green plus near a first-row red potion is not a vial.
pcPaint(9,20,12,12,[255,255,255]);pcPaint(13,23,7,7,[20,220,20]);
assert.equal(findLandmarks(pcPotion,'potion').amount,undefined);
console.log('Small PC vial and English Maxed regressions passed');
// A tiny speckle must not protect a clipped vial fragment far left of 651.
const noisyIcon={width:500,height:160,data:new Uint8ClampedArray(500*160*4).fill(255)};
function ink(x,y,w,h){for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)noisyIcon.data.set([0,0,0,255],(row*500+col)*4);}
ink(0,0,30,51);ink(38,36,2,2);for(const x of [304,364,415])ink(x,35,30,66);
assert.equal(amountDecimal(cleanAmountPixels(noisyIcon),'651'),'651');

// Separate rounded-bar corners must not combine into a spurious tall glyph.
const corners={...numeric,data:new Uint8ClampedArray(numeric.data)};
for(let y=0;y<8;y++)for(let x=84;x<90;x++)corners.data.set([0,0,0,255],(y*90+x)*4);
for(let y=43;y<50;y++)for(let x=84;x<90;x++)corners.data.set([0,0,0,255],(y*90+x)*4);
assert.equal(amountDecimal(cleanAmountPixels(corners),'114'),'114');
assert.equal(amountDecimal(cleanAmountPixels(corners),'14'),null);
const wider=image(62,660);
for(let y=650;y<=670;y++)for(let x=302;x<=322;x++)wider.data.set([255,255,255,255],(y*400+x)*4);
for(let y=650;y<=670;y++)for(let x=272;x<=292;x++)if((x-282)**2+(y-660)**2<=100)wider.data.set([0,0,0,255],(y*400+x)*4);
assert.equal(findLandmarks(wider,'skill').info.x,272);
assert.ok(locateRegions(wider,'skill').some(r=>r.field==='level'));
assert.equal(isSummonPhotoInMergeSlot(a,'eggMerge'),true);
assert.equal(isSummonPhotoInMergeSlot(mergeImage(0),'eggMerge'),false);
assert.equal(isSummonPhotoInMergeSlot(a,'skill'),false);
const mountInEggMerge=image(62,670);
for(let y=62;y<79;y++)for(let x=30;x<94;x++)mountInEggMerge.data.set([255,255,255,255],(y*400+x)*4);
for(let y=312;y<330;y++)for(let x=171;x<236;x++)mountInEggMerge.data.set([100,100,100,255],(y*400+x)*4);
assert.equal(findLandmarks(mountInEggMerge,'egg').amount,undefined);
assert.equal(isSummonPhotoInMergeSlot(mountInEggMerge,'eggMerge'),true);

console.log('Rounded corners, wide-screen information anchors and wrong merge-screen detection passed.');

assert.equal(isForeignPhotoInSkillSlot(a,'skill'),false);
assert.equal(isForeignPhotoInSkillSlot(mergeImage(0),'skill'),true);
assert.equal(isForeignPhotoInSkillSlot(mergeImage(0),'eggMerge'),false);
const foreignMount=image(200,660);
for(let y=200;y<217;y++)for(let x=30;x<94;x++)foreignMount.data.set([255,255,255,255],(y*400+x)*4);
for(let y=220;y<237;y++)for(let x=165;x<225;x++)foreignMount.data.set([100,100,100,255],(y*400+x)*4);
assert.equal(isForeignPhotoInSkillSlot(foreignMount,'skill'),true);

// Merge zero requires a positively identified dialog and an empty list.
// Gray header + experience bar + white body, with/without an inventory tile.
function mergeFixture(withTile){
 const p={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(0)};
 const fill=(x,y,w,h,c)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)p.data.set([...c,255],(j*400+i)*4);};
 fill(25,80,350,700,[255,255,255]);fill(32,90,336,180,[215,215,215]);fill(50,185,300,20,[50,75,100]);
 if(withTile)fill(50,350,42,50,[180,110,220]);
 return p;
}
assert.equal(mergeDialog(mergeFixture(false)).empty,true);
assert.equal(mergeDialog(mergeFixture(true)).empty,false);
assert.equal(mergeDialog(image(78,620)),undefined);
console.log('Merge dialog rejects ordinary screens and distinguishes zero from unselected materials.');

// Small desktop captures: a six-pixel leading 6 must not disappear while
// neighbouring 7 and 2 remain seven pixels tall.
const compactMerge=mergeImage(0);
for(let y=270;y<300;y++)for(let x=40;x<80;x++)compactMerge.data.set([215,215,215,255],(y*400+x)*4);
for(const [x,y,w,h] of [[44,279,5,6],[51,278,5,7],[58,278,5,7],[70,278,10,7]])
 for(let dy=y;dy<y+h;dy++)for(let dx=x;dx<x+w;dx++)compactMerge.data.set([0,0,0,255],(dy*400+dx)*4);
for(const kind of ['eggMerge','mountMerge'])assert.deepEqual(findLandmarks(compactMerge,kind).selected,{x:44,y:278,width:19,height:7});

// Gray anti-aliased bridges must preserve a broken leading digit, while
// the following text label stays outside the numeric crop.
const fadedMerge=mergeImage(0);
for(let y=270;y<300;y++)for(let x=40;x<90;x++)fadedMerge.data.set([215,215,215,255],(y*400+x)*4);
for(const [x,y,w,h,color] of [[44,279,5,7,130],[44,280,2,4,0],[47,282,2,4,0],[51,279,4,7,0],[57,279,5,7,0],[65,278,8,8,0]])
 for(let dy=y;dy<y+h;dy++)for(let dx=x;dx<x+w;dx++)fadedMerge.data.set([color,color,color,255],(dy*400+dx)*4);
for(const kind of ['eggMerge','mountMerge'])assert.deepEqual(findLandmarks(fadedMerge,kind).selected,{x:44,y:279,width:18,height:7});
// Adjacent dark digits can be joined by gray resize pixels. Split the wide
// component without discarding faint narrow leading digits covered above.
const joinedMerge=mergeImage(0);
for(let y=270;y<300;y++)for(let x=40;x<95;x++)joinedMerge.data.set([215,215,215,255],(y*400+x)*4);
for(const [x,w] of [[44,4],[50,8],[59,9],[69,8],[83,9]])for(let y=279;y<289;y++)for(let dx=x;dx<x+w;dx++)joinedMerge.data.set([0,0,0,255],(y*400+dx)*4);
for(const x of [58,68])joinedMerge.data.set([130,130,130,255],(283*400+x)*4);
for(const kind of ['eggMerge','mountMerge'])assert.deepEqual(findLandmarks(joinedMerge,kind).selected,{x:44,y:279,width:33,height:10});
console.log('Joined numeric components split without losing faint leading digits.');

// Compact skill header: dark top resource bar must beat the gray stat banner.
const compactSkill={width:400,height:720,data:new Uint8ClampedArray(400*720*4).fill(255)};
function compactFill(x,y,w,h,color){for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)compactSkill.data.set([color,color,color,255],(row*400+col)*4);}
compactFill(22,16,54,14,35);compactFill(68,45,40,15,115);
for(const x of [43,51,59,67])compactFill(x,19,4,8,255);
assert.equal(findLandmarks(compactSkill,'skill').amount.y,16);
assert.equal(findLandmarks(compactSkill,'skill').amount.x,22);
console.log('Compact dark skill resource header detected above stat banner.');

// Positive left header + info rejects foreign summon photos in mount only.
assert.equal(isForeignPhotoInMountSlot(a,'mount'),true);
assert.equal(isForeignPhotoInMountSlot(a,'egg'),false);
assert.equal(isForeignPhotoInMountSlot(foreignMount,'mount'),false);
const uncertainMount={width:400,height:870,data:new Uint8ClampedArray(400*870*4).fill(255)};
assert.equal(isForeignPhotoInMountSlot(uncertainMount,'mount'),false);
assert.equal(isForeignPhotoInMountSlot(mergeImage(0),'mount'),false);
console.log('Foreign mount summon photo requires positive left header and info.');

// Touching trailing digits must not be dropped because their combined component
// is wider than one glyph, even when the darker threshold cannot split them.
for(const kind of ['eggMerge','mountMerge']){
 const p=mergeImage(0);
 for(let y=278;y<288;y++)for(let x=66;x<76;x++)p.data.set([215,215,215,255],(y*400+x)*4);
 for(let y=278;y<288;y++)for(let x=52;x<70;x++)p.data.set([0,0,0,255],(y*400+x)*4);
 const selected=findLandmarks(p,kind).selected;
 assert.deepEqual(selected,{x:44,y:278,width:26,height:10});
}

// Tablet pet artwork below the real info button has a dense square bounding
// box, but lacks the solid circular ring. Do not choose it by bottom-most Y.
for(const height of [632,870,1000])for(const kind of ['egg','skill','mount']){
 const anchor=Math.round(height*.55),base=image(40,anchor),p={width:400,height,data:new Uint8ClampedArray(400*height*4).fill(255)};
 p.data.set(base.data.slice(0,Math.min(base.height,height)*400*4));
 for(let y=anchor+105;y<anchor+129;y++)for(let x=295;x<320;x++)if(x<299||x>=316||y>=anchor+121)p.data.set([0,0,0,255],(y*400+x)*4);
 assert.equal(findLandmarks(p,kind).info.y,anchor-10);
}
console.log('Tablet artwork cannot replace a circular information anchor across aspect ratios.');

// Tablet header width can equal the phone minimum; relax only wide captures.
for(const height of [500,870]){
 const p={width:400,height,data:new Uint8ClampedArray(400*height*4).fill(255)};
 const top=Math.ceil(height*.025)+2;
 for(let y=top;y<top+12;y++)for(let x=19;x<55;x++)p.data.set([100,100,100,255],(y*400+x)*4);
 assert.equal(!!findLandmarks(p,'egg').amount,height===500);
}

// A short mount dialog places its centered amount above the old 17% cutoff.
for(const [height,top] of [[592,62],[870,220]]){
 const p={width:400,height,data:new Uint8ClampedArray(400*height*4).fill(255)};
 for(let y=top;y<top+16;y++)for(let x=176;x<236;x++)p.data.set([100,100,100,255],(y*400+x)*4);
 for(const left of [191,201,211])for(let y=top+3;y<top+13;y++)for(let x=left;x<left+5;x++)p.data.set([255,255,255,255],(y*400+x)*4);
 const before=Array.from(p.data);
 assert.deepEqual(findLandmarks(p,'mount').amount,{x:176,y:top,width:60,height:16});
 assert.deepEqual(Array.from(p.data),before,'Landmark detection must not alter OCR image pixels');
}
console.log('Short mount modal and ordinary phone headers retain their full numeric resource bar.');

// Compact tablet bars have white digits next to yellow stars. Prioritize the
// full bar's white-only crop before raw/mixed retries that can turn 9 into 3.
const completeBar={field:'ratio',rect:[.65,.78,.11,.016],mode:'mixed',alternativeRect:[.64,.78,.13,.025]};
const completeCandidates=ratioCandidates(completeBar);
assert.deepEqual(completeCandidates[1].rect,completeBar.alternativeRect);
assert.equal(completeCandidates[1].mode,'white');
assert.equal(completeCandidates[2].mode,'raw');

// Pet summon has a pink secondary currency at the right and a higher info icon.
// Neither the icon position nor the second bar alone identifies a pet photo.
const petHeader=image(52,498);
assert.equal(isForeignPhotoInSkillSlot(petHeader,'skill'),false);
function rightCurrency(p,pink){
 for(let y=52;y<69;y++)for(let x=320;x<381;x++)p.data.set([104,104,104,255],(y*400+x)*4);
 if(pink)for(let y=49;y<=71;y++)for(let x=296;x<=318;x++){
  const d=Math.abs(x-307)+Math.abs(y-60);
  if(d>=7&&d<=11)p.data.set([255,105,156,255],(y*400+x)*4);
 }
}
rightCurrency(petHeader,false);
assert.equal(isForeignPhotoInSkillSlot(petHeader,'skill'),false);
rightCurrency(petHeader,true);
assert.equal(isForeignPhotoInSkillSlot(petHeader,'skill'),true);
assert.equal(isForeignPhotoInSkillSlot(petHeader,'egg'),false);
const skillHeader=image(52,658);
rightCurrency(skillHeader,true);
assert.equal(isForeignPhotoInSkillSlot(skillHeader,'skill'),false);

assert.equal(confirmedMergeDigit('8','8',1),'8');
for(const args of [['8','3',1],['8','8',2],['18','8',1],[undefined,'8',1],['8','',1],['8','8',0]])assert.equal(confirmedMergeDigit(...args),undefined);
