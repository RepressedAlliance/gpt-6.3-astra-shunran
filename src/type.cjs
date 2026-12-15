'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createCanvas, Path2D, loadImage, GlobalFonts, SvgExportFlag } = require('@napi-rs/canvas');
const score = require('../timing/voice.json');
const metrics = require('../timing/latin.json');
const local = path.join(__dirname, '../local');
const hasInk = fs.existsSync(path.join(local,'ink/ready'));
const copy = path.join(local, 'lyrics.json');
const phrases = fs.existsSync(copy) ? JSON.parse(fs.readFileSync(copy,'utf8')) : {};
const file = path.join(local,'type.otf');
if (fs.existsSync(file)) GlobalFonts.registerFromPath(file,'Shunran');
const families = new Set(GlobalFonts.families.map(f => f.family));
const jp = ['Shunran','Noto Sans CJK JP','Noto Sans JP','Yu Gothic','Hiragino Sans','Microsoft YaHei','SimHei'].find(f=>families.has(f));
const face = jp ? 'bold 900px "'+jp+'"' : 'bold 900px sans-serif';
for (const [name,line] of Object.entries(score)) {
  line.s = phrases[name] ?? ' '.repeat(line.at.length);
  if (typeof line.s !== 'string' || line.s.length !== line.at.length)
    throw Error(name+' needs '+line.at.length+' UTF-16 units');
}
function outline(text, vertical) {
  const advance = Array.from({length:text.length+1}, (_,i)=>i*1000);
  if (!text.trim()) return {advance,path:'M0 0'};
  const w=vertical?1000:advance.at(-1), h=vertical?advance.at(-1):1000;
  const page=createCanvas(w,h,SvgExportFlag.ConvertTextToPaths), g=page.getContext('2d');
  g.font=face;g.textAlign='center';g.textBaseline='middle';
  if (vertical) Array.from(text).forEach((ch,i)=>g.fillText(ch,500,i*1000+500));
  else g.fillText(text,w/2,500,w);
  const d=Array.from(page.getContent().toString().matchAll(/<path d="([^"]+)"/g), m=>m[1]).join(' ');
  return {advance,path:d||'M0 0'};
}
const book=new Proxy({}, {get(obj,key){return obj[key]??=outline(key.slice(1),key[0]==='v')}});
const columns=new Proxy({}, {get(obj,key){return obj[key]??=outline(key,true)}});
const lines=['a0','a1','p0','p1','p2','p3','p4','p5',...Array.from({length:12},(_,i)=>'q'+(i+6)),'z0','z1','z2'].map(k=>{
  const {s}=score[k],d=book['h'+s];return {s,advance:d.advance,shape:new Path2D(d.path)};
});
function drawLatin(g,row,d) {
  const [x,y]=d.bounds;
  g.save();g.font='900 1500px '+(families.has('Impact')?'Impact':'sans-serif');
  const m=g.measureText(row);
  g.translate(x,y);g.scale(d.w/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight||m.width),d.h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||1500));
  g.fillText(row,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
  g.restore();
}
function words(g,keys,w,h,vertical=false) {
  const text=keys.split(' ').map(k=>score[k].s).join('');
  g.fillStyle='#ffdf1a';g.fillRect(0,0,w,h);
  g.save();g.fillStyle='#10151a';g.scale(w/(vertical?1000:text.length*1000),h/(vertical?text.length*1000:1000));
  g.fill(new Path2D(book[(vertical?'v':'h')+text].path));g.restore();
}
function blankBlock(ink,key,x,y,w,h) {
  if (hasInk) return false;
  const can=createCanvas(w,h),g=can.getContext('2d');
  if (typeof key==='number') {
    const {s,shape}=lines[key];
    g.fillStyle=key>=20?'white':'#10151a';
    const vert=key>=2&&key<=4;
    g.scale(w/(vert?1000:s.length*1000),h/(vert?s.length*1000:1000));
    g.fill(vert?new Path2D(columns[s].path):shape);
  } else if (key==='title') {
    g.fillStyle='#eb1f26';g.font=face;g.textBaseline='middle';
    if(jp){g.fillText('春',-4,h/2,330);g.fillText('嵐',w-330,h/2,330)}
    else {g.font='900 130px sans-serif';g.fillText('SHUN',0,h/2,320);g.fillText('RAN',w-310,h/2,300)}
  } else {
    g.fillStyle=key==='roman'?'#ed2b67':'#10151a';g.font='bold 54px sans-serif';g.fillText(key==='roman'?'Shun-ran':'john',0,54,w);
  }
  ink[key]={can,x,y,w,h};return true;
}
const plates=require('./plates.json');
async function paper(src) {
  if(hasInk){
    await Promise.all(Object.keys(plates).map(async key=>src[key]=await loadImage(path.join(local,'ink',key+'.png'))));
    return;
  }
  // Two repeatable paper stocks for the standalone edition.
  let seed=7439;
  function grain(r,g,b){
    const a=createCanvas(1016,720),ctx=a.getContext('2d'),im=ctx.createImageData(1016,720);
    for(let i=0;i<im.data.length;i+=4){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const v=((seed>>>24)-128)*.1;
      im.data.set([r+v,g+v,b+v,255],i);
    }
    ctx.putImageData(im,0,0);return a;
  }
  src[1]=grain(252,224,66);src.dark=grain(32,36,42);
  for(const key of Object.keys(plates))src[key]??=src[1];
}
module.exports={score,book,columns,lines,drawLatin,latin:key=>metrics[key],paper,blankBlock,words,hasInk};
