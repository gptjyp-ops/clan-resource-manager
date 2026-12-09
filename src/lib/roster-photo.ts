import {createOcrWorker} from './ocr-worker';

function rosterNameRows({width,height,data}:ImageData){
 const top=Math.round(height*.298),bottom=Math.round(height*.79);
 const rows:number[]=[];
 let start=-1;
 for(let y=top;y<=bottom;y++){
  const index=(y*width+Math.round(width*.81))*4;
  const r=data[index],g=data[index+1],b=data[index+2];
  const gray=r>=212&&r<=240&&Math.max(r,g,b)-Math.min(r,g,b)<5;
  const blue=r<65&&g>110&&b>185;
  if(y<bottom&&(gray||blue)){if(start<0)start=y;}
  else if(start>=0){if(y-start>=width*.075)rows.push(start);start=-1;}
 }
 return rows;
}

function prepareNameLine(canvas:HTMLCanvasElement){
 const context=canvas.getContext('2d')!;
 const {width,height}=canvas;
 const pixels=context.getImageData(0,0,width,height);
 const columns:number[]=[];
 // The white centers of the nickname glyphs stand out on both card colors.
 for(let x=0;x<width;x++){
  let inkCount=0;
  for(let y=0;y<height;y++){
   const index=(y*width+x)*4;
   const ink=Math.min(pixels.data[index],pixels.data[index+1],pixels.data[index+2])>=246;
   if(ink)inkCount++;
   pixels.data.fill(ink?0:255,index,index+3);
  }
  if(inkCount>=5)columns.push(x);
 }
 if(!columns.length)return null;
 context.putImageData(pixels,0,0);
 const left=Math.max(0,columns[0]-4);
 // A wider gap usually separates the name from the rank or gender icon.
 const right=(columns.find((x,i)=>x>20&&columns[i+1]-x>32)??columns[columns.length-1])+1;
 const widthToRead=right-left;
 const padded=document.createElement('canvas');
 padded.width=widthToRead+40;padded.height=height+40;
 const ctx=padded.getContext('2d')!;
 ctx.fillStyle='white';ctx.fillRect(0,0,padded.width,padded.height);
 ctx.drawImage(canvas,left,0,widthToRead,height,20,20,widthToRead,height);
 return padded;
}

export async function readRosterPhotos(files:File[]){
 const {createWorker,PSM}=await import('tesseract.js');
 const base=import.meta.env.BASE_URL+'ocr/';
 const worker=await createOcrWorker(createWorker,'eng+kor',{
  workerPath:base+'worker.min.js',corePath:base,
  fallbackCorePath:base+'tesseract-core-lstm.wasm.js',langPath:base+'lang',workerBlobURL:false
 });
 try{
  await worker.setParameters({tessedit_pageseg_mode:PSM.SINGLE_LINE});
  const names:string[]=[];
  for(const file of files){
   const bitmap=await createImageBitmap(file);
   try{
    const overview=document.createElement('canvas');
    overview.width=480;overview.height=Math.round(bitmap.height*480/bitmap.width);
    const context=overview.getContext('2d',{willReadFrequently:true})!;
    context.drawImage(bitmap,0,0,overview.width,overview.height);
    for(const y of rosterNameRows(context.getImageData(0,0,overview.width,overview.height))){
     const crop=document.createElement('canvas');
     crop.width=888;crop.height=100;
     const ctx=crop.getContext('2d')!;
     ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height);
     // The nickname is the top line to the right of the avatar.
     ctx.drawImage(overview,84,y,222,25,0,0,888,100);
     const lineImage=prepareNameLine(crop);
     if(!lineImage)continue;
     const {data:{text}}=await worker.recognize(lineImage);
     for(const line of text.trim().split(/\r?\n/)){
      const candidate=line.trim().replace(/\s+[♂♀].*$/u,'').trim();
      if(candidate&&candidate.length<=40)names.push(candidate);
     }
    }
   }finally{bitmap.close();}
  }
  return [...new Set(names)];
 }finally{await worker.terminate();}
}
