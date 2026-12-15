'use strict';
const path=require('node:path');
const asset=file=>path.join(__dirname,'../assets',file);
const type=require('./type.cjs');
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');
const {spawn}=require('child_process'),{once}=require('events'),fs=require('fs');
const W=1536,H=1024,SW=1524,SH=1080,frames=4624;
const B='#10151a',R='#ed2026',Y='#ffdf1a',P='#fffcf6',U='#0b47dc';
const cvs=createCanvas(SW,SH),c=cvs.getContext('2d'),img={},src={},ink={},lines=type.lines;
const stamp=createCanvas(SW,SH),p=stamp.getContext('2d'),proof=createCanvas(SW,SH),z=proof.getContext('2d');
const output=z.createImageData(SW,SH);
const mx=SW/W,my=SH/H,dx=(SW-W*my)*.5;
let frame,gold,carbon,real,redAct,printMode,phase;const rub='#fa4841',smo=x=>x*x*(3-2*x);
const clamp=t=>Math.min(1,Math.max(0,t)), E=t=>1-(1-clamp(t))**3;
const t=(a,b)=>clamp((frame-a)/(b-a)),e=(a,b)=>E(t(a,b));
function between(a,b){return frame>=a&&frame<b}
const pi=Math.PI;
function color(fill,x=0,y=0,w=W,h=H){c.fillStyle=fill;c.fillRect(x,y,w,h)}
function layer(fun){c.save();fun();c.restore()}
function clipRect(x,y,w,h){c.beginPath();c.rect(x,y,w,h);c.clip()}
function poly(points,fill,edge,width=2){
  c.beginPath();c.moveTo(...points[0]);for(let j=1;j<points.length;j++)c.lineTo(...points[j]);if(fill)c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function crop(name,sx,sy,z=1,dx=W/2,dy=H/2){c.drawImage(img[name],dx-z*sx,dy-z*sy,z*W,z*H)}
function plate(name,z=1,px=768,py=512){crop(name,px,py,z,px,py)}

function stock(){color(redAct?rub:Y,-300,-200,W+600,H+400)}
function origin(fn){
 c.save();c.setTransform(1.5,0,0,1.5,0,0);fn();c.restore()
}
const {score,book}=type;
function sung(k){const a=score[k];return real<a.end?a.at.filter(f=>f<=real).length:0}
function on(n){
 if(n<2)return sung('a'+n);
 if(n<8)return sung(phase+(n-2));
 if(n<20)return sung('q'+(n-2));
 return sung('z'+(n-20));
}
const Lt=(a,b)=>clamp((real-a)/(b-a)),Le=(a,b)=>E(Lt(a,b)),Ls=(a,b)=>smo(Lt(a,b));
function temp(n,fn){let t=frame;frame=n;fn();frame=t}
function dip(n,k=1){const f=real-n;return f>=0&&f<k}
function oscillate(n,len=1,offset=0){return Math.sin((real-n)*2*pi/len+offset)}
// Timed force, one recovery and an exact rest. No shift of exposure, lyrics or audio.
function catch34(start,length=8){let u=Lt(start,start+length);return u*u*(3-2*u)*(1+1.8*(1-u)**2)}
function hit34(n,d=9){let u=Lt(n,n+d);return u===0||u===1?0:6.75*u*(1-u)**2}
function load34(n,d=11){let u=Lt(n,n+d);return u===0||u===1?0:16*u*u*(1-u)**2}
function draft34(v){
 const t=real-v*11;
 let peaks=real<460?[-6,157,164,235,304,390,413,450]:real<980?[473,542,606,667,757,813,848,926,975]:real<1287?[988,1026,1066,1076,1119,1151]:
 real<1794?[1385,1501,1551]:real<2416?[1847,1948,1988,2262,2326,2382]:real<2932?[2420,2517,2572,2624,2666,2705,2750,2798]:real<3446?[2985,3017,3345,3385,3420]:real<3960?[3451,3492,3507,3531,3767,3887,3928]:[3994,4030,4075,4129,4172,4205,4245,4399];
 let a=0;
 for(const n of peaks){let u=(t-n+5)/32;if(u>0&&u<1)a=Math.max(a,16*u*u*(1-u)**2)}
 const gust=.51*load34(1075,29)+.4*load34(1116,29)+.42*load34(1143,30)+.38*load34(2409,48)+.46*load34(2563,39)+.53*load34(3446,49)+.61*load34(3495,48)+.35*load34(4024,40)+.38*load34(4103,44);return .105+(.64+gust)*a
}
function matte(mode='amber'){printMode=mode;p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,SW,SH);p.setTransform(1.5,0,0,1.5,0,0)}
function vector(keys,px,py,w,h=w,opts={}){
  const ks=keys.split(' '),s=ks.map(k=>score[k].s).join('');
  const n=opts.full?s.length:ks.reduce((sum,k)=>sum+sung(k),0);
  if(!n)return;
  const vertical=opts.vert,info=book[(vertical?'v':'h')+s];if(!info)throw Error('missing shapes '+s);
  if(!info.sp)info.sp=new Path2D(info.path);
  const target=opts.project?p:c;
  const align=opts.align??.5;
  target.save();target.translate(px,py);
  if(opts.a)target.rotate(opts.a);
  target.scale(w/1000,h/1000);
  target.translate(vertical?-500:-info.advance.at(-1)*align,vertical?-info.advance.at(-1)*align:-500);
  if(n<s.length){
   target.beginPath();target.rect(-70,-70,vertical?1170:info.advance[n]+70,vertical?info.advance[n]+70:1170);target.clip();
  }
  target.fillStyle=opts.color??(opts.project?'#fff':B);target.fill(info.sp);target.restore();
}
function beam(keys,x,y,w,h){vector(keys,x,y,w,h,{project:true})}

function surface(im,x=0,y=0,w=im.width,h=im.height,W=w,H=h){
 const ca=createCanvas(W,H),ct=ca.getContext('2d');ct.imageSmoothingQuality='high';
 ct.drawImage(im,x,y,w,h,0,0,W,H);return ca;
}
function block(key,file,x,y,w,h,kind){
 if(type.blankBlock(ink,key,x,y,w,h))return;
 const from=src[file], srcblock=surface(from,x,y,w,h),ct=srcblock.getContext('2d');
 let da=ct.getImageData(0,0,w,h),t=da.data;
 for(let j=0;j<t.length;j+=4){
  let r=t[j],g=t[j+1],b=t[j+2],alpha=0;
  switch(kind){
   case 'letter':
    alpha=clamp((220-(r*.64+g*.36))/162);
    t[j]=Math.min(79,r*.77);t[j+1]=Math.min(83,g*.87);t[j+2]=Math.min(97,b*.67+15);break;
   case 'red':
    alpha=clamp((196-g)/108);if((j/4)%w>330&&(j/4)%w<689)alpha=0;
    if(g>100){t[j]=248;t[j+1]=44;t[j+2]=45}
    break;
   case 'roman':
    alpha=clamp((211-g)/139);t[j]=235;t[j+1]=43;t[j+2]=103;break;
   case 'white':
    alpha=clamp((r*.66+g*.34-100)/137);t[j]=255;t[j+1]=255;t[j+2]=255;break;
   case 'nib':
    alpha=clamp((235-(r*.62+g*.38))/180);
    t[j]=17;t[j+1]=23;t[j+2]=26;
    if(j/4%w>550&&Math.floor(j/4/w)>84)alpha=0;
    break;
  }
  t[j+3]=Math.round(alpha*255)
 }
 ct.putImageData(da,0,0);ink[key]={can:srcblock,x,y,w,h}
}
function carve(){
 block('title',3,0,0,1014,720,'red');
 block('roman',4,405,324,210,73,'roman');
 block(0,5,50,40,350,60,'letter');block(1,5,50,112,447,61,'letter');
 block(2,6,931,24,55,316,'letter');block(3,6,875,24,54,263,'letter');block(4,6,819,24,55,368,'letter');
 block(5,13,192,74,673,104,'nib');
 block(6,14,140,625,347,69,'letter');block(7,14,489,625,399,69,'letter');
 block(20,49,403,293,211,44,'white');block(21,49,402,338,212,43,'white');block(22,49,374,383,276,43,'white');
}
// Clip only in the quiet space between strikes of ink, leaving each row at its native spacing.
const reveal={
  0:[0,53,102,149,197,246,293],1:[0,54,99,150,197,245,294,341,389],
  2:[0,54,106,157,208,259],3:[0,54,105,157,208],4:[0,54,105,157,208,259,310],
  5:[0,59,96,162,203,274,310,359,418,465,530,569,610],
  6:[0,52,96,146,196,242,288],7:[0,52,101,149,198,245,293,341],
  20:[0,42,72,107,140,172],21:[0,42,75,108,140,174],22:[0,37,70,104,136,169,201,233]};
function letter(n,ox=0,oy=0,force=false){
 const {can,x,y,w,h}=ink[n];let sw=w,sh=h;
 if(typeof n==='number'&&!force){
  const k=on(n);if(!k)return;
  if(k<lines[n].s.length){
   if(n>=2&&n<=4)sh=reveal[n][k];else sw=reveal[n][k];
  }
 }
 c.drawImage(can,0,0,sw,sh,x+ox,y+oy,sw,sh)
}
function title(dy){origin(()=>letter('title',0,dy*720/H))}
function calibrate(){
 gold=Buffer.from(surface(src[1],0,0,1013,720,SW,SH).data());
 carbon=Buffer.from(surface(src.dark,0,0,1013,720,SW,SH).data());
}
function printFrame(){
 const a=cvs.data(),O=output.data,amber=printMode==="amber"?stamp.data():null;
 const letters=printMode==="letter"?stamp.data():null;
 const maskType=printMode==='cutout'?stamp.data():null;
 const isRed=redAct;
 const strength=real>=4475?.76:.56;
 const toneBurn=real>=2685&&real<2826?75:real>=3960&&real<4270?75:real>=2825&&real<2932?75:real>=2416&&real<2624?(72+17*Ls(2587,2602)):58;
 // The line being sung takes a second impression. The dry impression of older lines stays light.
 const fresh=real>=3960&&real<4270?1:real>=2624&&real<2825?.89:real>=2825&&real<2905?.18+.42*(1-Ls(2899,2905)):0;
 for(let i=0;i<a.length;i+=4){
  let red=a[i],g=a[i+1],b=a[i+2],gr=carbon[i]-34;
  if(red>153&&g>120&&g-b>48&&red-b>65){
    const m=clamp(Math.min((red-153)*.018,(g-120)*.017,(g-b-48)*.018,(red-b-65)*.018));
    const density=amber?amber[i+3]/255:0;
    const live=fresh*density*density*density;
    const speck=(real>=2416&&real<2624&&(m>0&&m<1))?.275*gr*(1-m):0;
    O[i]=red+(gold[i]-red-5.1*density-26.9*live)*m+speck;
    O[i+1]=g+(gold[i+1]-g-toneBurn*density-39.7*live)*m+speck;
    O[i+2]=b+(gold[i+2]-b-3.5*density)*m+speck;
    if(letters&&letters[i+3]){const k=m*letters[i+3]/255;O[i]=(1-k)*O[i]+k*(15+carbon[i]*.21);O[i+1]=(1-k)*O[i+1]+k*(17+carbon[i]*.24);O[i+2]=(1-k)*O[i+2]+k*(23+carbon[i]*.25)}
  }else if(red<112&&g<115&&b<136){
    const k=strength*clamp((121-Math.max(red,g,b))*.014);
    O[i]=red*(1-k)+carbon[i]*k;
    O[i+1]=g*(1-k)+carbon[i+1]*k;
    O[i+2]=b*(1-k)+carbon[i+2]*k;

  }else if(red>182&&g<128&&b<139){
    const q=isRed?.68:.29;
    O[i]=red+.24*gr;O[i+1]=g+q*gr;O[i+2]=b+q*gr
  }else{
    let factor=real>=2624&&real<=2638&&red>214&&b>180?.39:real>=2685&&real<2813&&i>=SW*4*1047&&red===246&&g===236&&b===230?.21:red>203&&g>203&&b>189?.12:(real>=2416&&real<2624&&red>=136&&red<196&&g>=93&&g<141&&b<64)?.48:.22;
    O[i]=red+gr*factor;O[i+1]=g+gr*factor;O[i+2]=b+gr*factor
  }
  if(maskType&&maskType[i+3]){
  const k=maskType[i+3]/255;
  const lum=.3*O[i]+.55*O[i+1]+.15*O[i+2];
  O[i]=O[i]*(1-k)+k*(lum<90?gold[i]:17+carbon[i]*.24);
  O[i+1]=O[i+1]*(1-k)+k*(lum<90?gold[i+1]:20+carbon[i]*.23);
  O[i+2]=O[i+2]*(1-k)+k*(lum<90?gold[i+2]:27+carbon[i]*.24);
  }
  O[i+3]=255;
 }
 z.putImageData(output,0,0)
 if(real>=4598){
   z.fillStyle='rgba(0,0,0,'+Ls(4598,4617)+')';z.fillRect(0,0,SW,SH)
 }
}
// The extra third of the alphabet is projected onto the yellow paper before the figure is printed.
const fits=[[8,112,144,190],[9,324,137,175],[10,598,118,171],[11,220,191,254],[12,499,191,254],[13,111,189,254],[14,361,189,254],[15,609,189,254],[16,351,183,267],[17,279,151,193],[18,334,151,193],[19,332,125,180]];
function lantern(){printMode="amber";
 p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,SW,SH);
 for(let [n,y,wide,tall] of fits){
  if(n===16&&real>=2826)continue;
  let l=lines[n],k=on(n);
  if(k===0)continue;
  let x=n===8?22:n===9?22:n===10?22:509-wide*l.s.length/2;
  p.save();p.setTransform(wide*.0015,0,0,tall*.0015,x*1.5,(y-tall/2)*1.5);
  // An underprint links the two kanji. The audible サ completes its own, full-density impression.
  if(n===17&&k===4){
     p.save();p.beginPath();p.rect(l.advance[4],-40,l.advance[5]-l.advance[4]+15,1090);p.clip();
     p.globalAlpha=.55+.13*Ls(2840,2848);p.fillStyle='#fff';p.fill(l.shape);p.restore()
  }
  p.beginPath();p.rect(-3,-40,l.advance[k]+3,1090);p.clip();p.fillStyle='#ffffff';p.fill(l.shape);p.restore()
 }
}
function fragment(x,y,a,s,kind=0,rededge=false){
 layer(()=>{c.translate(x,y);c.rotate(a);c.scale(s,s);
 if(kind===0){
  poly([[-31,22],[-12,-13],[35,-23],[17,9],[3,10],[-2,16]],P,B,2.6);
  if(rededge)poly([[-29,21],[2,13],[17,8],[34,-22],[15,6]],R)
 }else if(kind===1){
  poly([[-33,-8],[-7,-17],[1,-13],[31,-15],[12,8],[6,10],[-25,15]],B);
 }else{
  c.fillStyle=U;c.lineWidth=2.6;c.strokeStyle=B;c.beginPath();
  c.moveTo(-28,12);c.quadraticCurveTo(-1,-43,34,-14);c.bezierCurveTo(30,3,8,18,-28,12);c.fill();c.stroke();
  c.beginPath();c.moveTo(-28,12);c.quadraticCurveTo(-3,6,15,-12);c.stroke()
 }
 })
}
const r=(i)=>Math.abs(Math.sin(i*31.232+748.333)*59281.7138)%1;
function splinters(start,stop,x,y,dir,count=14,range=600,dark=false){
 if(!between(start,stop))return;
 const life=t(start,stop);
 for(let i=0;i<count;i++){
  const u=clamp((life-.24*r(5*i+1))*1.34);
  if(u<=0||u>=1)continue;
  const v=.83*u+.17*E(u),k=r(i+19),a=dir+(r(i+5)-.45)*2.4;
  const d=v*range*(.45+r(45+i));
  let px=x+Math.cos(a)*d,py=y+Math.sin(a)*d+240*u*u;
  let s=(.12+k**3*1.36)*Math.min(1,u*8,(1-u)*4);
  fragment(px,py,a+(k-.6)*u*8,s,dark?1:i%8===2?2:0,i%3===0)
 }
}
function threads(progress){
 layer(()=>{
  c.beginPath();c.moveTo(780,-20);c.lineTo(768,226);
  c.bezierCurveTo(786,420,270,315,421,604);c.bezierCurveTo(608,967,1454,414,1014,355);
  c.bezierCurveTo(612,301,678,952,1866,773);
  c.lineWidth=4;c.lineCap='round';c.setLineDash([Math.max(.01,progress*3100),4000]);c.strokeStyle=R;c.stroke()
 })
}
function flower(px,py,mag,ang=0,part='bud',sX=489,sY=248){
 layer(()=>{
 c.translate(px,py);c.rotate(ang);c.scale(mag,mag);c.translate(-sX,-sY);
 if(part==='bud')clipRect(0,0,1024,466);if(part==='top')clipRect(0,0,1024,595);if(part==='bottom')clipRect(0,547,1024,990);
 c.drawImage(img.rose,0,0)
 })
}
function originBeat(){
 stock();
 if(frame<2){threads(.067);flower(774,307,.42,.055);return}
 if(frame<15){
   threads(.066+.024*e(2,8));
   flower(774,321+13*e(2,7),.42,.055);
   return;
 }
 if(frame<21){
   threads(.23+.25*e(15,21));flower(770,398,.84,-.045);return
 }
 if(frame<28){
  flower(769,541,2.05+.24*e(21,25),.055,'all');
  return
 }
 if(frame<35){
  flower(779,501,2.68+.17*e(28,32),-.044,'all',492,658);
  return;
 }
 if(frame<41){
  flower(782,456,3.48,-.18,'all',501,1235);return;
 }
 if(frame<44){
  flower(741,518,3.79,.075,'all');return;
 }
 const fall=e(44,49);
 if(frame<52){
  title(104*(1-e(44,48))-14*(1-e(48,52)));
  flower(768,889+112*(1-fall)-15*(1-e(49,52)),.7,.031*(1-fall),'all',488,1227);
  return
 }
 if(between(121,136)){origin(()=>letter('roman'));return;}
 if(frame>=136){
   if(frame<143)flower(771,470,2.53-.42*e(136,143),-.06-.075*e(136,143),'all');
   else enter();
   return;
 }
 const tt=t(52,121);
 title(0);
 const a=Math.sin(tt*2*pi-.1)*.019;
 flower(768,889+5*Math.sin(tt*2*pi),.7,a,'all',488,1227);
 for(let i=0;i<4;i++){
   let phase=(tt*1.26+i*.37)%1;
   let x=731+Math.sin(phase*3+.4)*(i%2?-1:1)*(248+52*r(i));
   fragment(x,300+phase*840,phase*5+i*5,(.19+r(i)*.41)*Math.sin(phase*pi),2)
 }
}
function scaled(s,anchorX,anchorY,fn){
 layer(()=>{c.translate(anchorX,anchorY);c.scale(s,s);c.translate(-anchorX,-anchorY);fn()})
}
// Stage coordinates follow the 1016 by 720 area of ink, without the pillarbox.
function prop(id,ax,ay,k,x,y,angle=0){
 let cel=img[id],w=cel.width,h=cel.height;
 if(global.newLens!==0&&cameraLevels[id]){
   const tr=c.getTransform(),width=k*Math.hypot(tr.a,tr.b)*w;
   cel=img[id+cameraLevels[id].find(m=>m>=width*1.18)]||cel;
 }
 layer(()=>{c.translate(x,y);c.rotate(angle);c.scale(k,k);c.drawImage(cel,-ax,-ay,w,h)})
}


// The same physical blue bud moves from the hand to the open paper.
// Use its natural aspect throughout. Only scale and angle change.
const chairPose={x:280,y:563,shrink:.34,rot:-1.324};
function bareRose(g){
 g.save();g.translate(chairPose.x,chairPose.y);g.rotate(chairPose.rot);g.scale(chairPose.shrink,chairPose.shrink);g.translate(-489,-248);
 g.fillStyle='#11151a';
 g.fill(new Path2D('M490 544 L507 544 L504 663 Q506 696 544 657 Q524 680 505 731 L504 951 L505 978 Q506 992 532 969 L503 1016 L504 1190 L497 1290 L491 1143 L489 903 Q488 859 458 839 L490 852 L491 695Z'));
 g.drawImage(img.rose,0,0,1024,555,0,0,1024,555);
 g.restore()
}
function onChair(k,x,y){
 layer(()=>{
   c.translate(x,y);c.scale(k,k);c.translate(-chairPose.x,-chairPose.y);
   c.drawImage(global.newLens!==0&&k<.4?img.chair840:img.chair,0,0,1254,1254);bareRose(c)
 });
}


// Keep master rows on their original baseline. Use the gaps between impressions to expose them.
const printed={};
function strip(k,num,x,y,w,h,v=false,breaks=null,hand=false){
 const field=surface(src['o'+num],x,y,w,h),g=field.getContext('2d');
 if(!type.hasInk)type.words(g,k,w,h,v);
 const a=g.getImageData(0,0,w,h),d=a.data;
 const acc=new Float32Array(v?h:w);
 const ss=k.split(' ').map(kk=>score[kk].s).join('');
 for(let j=0;j<d.length;j+=4){
   let xy=j/4,row=Math.floor(xy/w),col=xy%w;
   let r=d[j],g=d[j+1],b=d[j+2];
   let alpha=hand?clamp((230-.55*r-.45*g)/172):clamp((199-r*.75-g*.25)/147);
   if(num===1152||num===1116||num===1186)alpha=clamp((184-r)/117);
   if(num===3350&&col>245&&row<70)alpha=0;
   d[j+3]=Math.round(255*alpha);acc[v?row:col]+=alpha*alpha;
   d[j]=hand?14:15+.36*Math.min(90,r);
   d[j+1]=hand?19:20+.38*Math.min(88,g);
   d[j+2]=hand?25:28+.39*Math.min(111,b);
 }
 g.putImageData(a,0,0);
 let cuts=breaks;
 if(!cuts){
   cuts=[0];let em=acc.length/ss.length;
   for(let i=1;i<ss.length;i++){
    let mid=em*i,lead=Math.round(mid),m=1e7;
    for(let x=lead-Math.round(.20*em);x<=lead+Math.round(.20*em);x++){
      let q=acc[x]+acc[x-1]+.029*(x-mid)**2;
      if(q<m){lead=x;m=q}
    }
    cuts.push(lead)
   }
 }
 if(cuts.length!==ss.length)throw Error(k+' '+ss+' '+cuts);
 printed[k]={field,w,h,cuts:[...cuts,acc.length],v}
}
function alphabet(){
 strip('a2',524,55,185,720,58);
 strip('a3',524,55,257,432,58);
 strip('a4',695,55,41,384,58);
 strip('a5',695,55,113,400,58,false,[0,48,96,144,192,248,308,352]);
 strip('a6',695,55,185,624,58);
 strip('a7',695,55,257,624,58);
 strip('a8',762,290,118,91,408,true,[0,68,157,236,282,354],true);
 strip('a9',762,185,118,99,418,true,[0,87,151,193,235,261,321,338,370],true);
 strip('a10 a11',851,148,630,720,58);
 strip('b0',1504,342,157,336,53);
 strip('b1',1504,246,209,528,53);
 strip('b2',1555,174,157,672,53);
 strip('b5',1746,318,99,384,51);
 strip('b6',1746,246,150,528,51);
 strip('b7',1746,196,514,624,52);
 strip('b8',1746,196,566,624,52);
 strip('b9',1899,317,228,384,58);
 strip('b10',1899,293,297,432,58);
 strip('b11',1899,245,366,528,58);
 strip('b12',1899,341,435,336,58);
 strip('p6 p7',1095,931,26,55,410,true);
 strip('p8',1095,875,26,54,210,true,[0,53,103,155]);
 strip('p9 p10',1095,819,26,55,466,true);
 strip('p11 p12',1116,268,333,480,54);
 strip('p13',1152,364,333,288,54);
 strip('p14',1186,388,333,240,54);
 strip('p15',1200,30,569,509,122,false,[0,115,201,277,391]);
 strip('p16',1220,870,24,120,615,true,[0,123,219,342,435,522]);
 strip('p17',1270,34,556,950,135,false,[0,129,243,365,488,604,731,846]);
 strip('u0',3350,54,94,277,550,true,[0,339],true);
}
function textline(k,x,y,mul=1,align=.5,tilt=0,full=false){
 let pkey=k.replace(/\b[rs](?=\d)/g,'p'),d=printed[pkey];
 if(!d)throw Error('missing cut '+k);
 let count=k.split(' ').reduce((a,k)=>a+sung(k),0);if(!count&&!full)return;
 let {field,v,cuts,w,h}=d;
 let sw=(v||full)?w:cuts[count],sh=(!v||full)?h:cuts[count];
 if(!sw||!sh)return;
 layer(()=>{
   c.translate(x,y);if(tilt)c.rotate(tilt);c.scale(mul,mul);
   if(k==='a9'&&count===6&&!full){
      // す descends to the left of the following る.
      c.translate(-w*.5,-h*align);
      poly([[0,0],[w,0],[w,288],[53,288],[53,321],[0,321]]);
      c.closePath();c.clip();c.drawImage(field,0,0);
    }else c.drawImage(field,0,0,sw,sh,-w*(v?.5:align),-h*(v?align:.5),sw,sh);
 })
}
function singlePlate(k,x,y,w,h,dx,dy,scale=1,ang=0){
 const ig=img[k];
 layer(()=>{c.translate(dx,dy);c.rotate(ang);c.scale(scale,scale);c.drawImage(ig,x,y,w,h,-w/2,-h/2,w,h)})
}
const tap=(n,f=2)=>Math.floor(n/f)*f;

// Ink ribbons follow a cubic centreline. Width, depth, delay and tip flutter are independent.
function ribbon(points,width,dy=0,phase=0,shade=hairInk,flash=0,offset=0,across=0,tension=1){
 const [x,y,ax,ay,bx,by,hx,hy]=points;
 const t=(real-phase)*.095, A=[],D=[];
 let prev;
 for(let i=0;i<=36;i++){
   const v=i/36,u=1-v,s=3*u*u*v,l=3*v*v*u,q=u**3,r=v**3;
   const tau=t-3.82*v*tension;
   const d=dy*v*draft34(v)*(.62*Math.sin(tau)+.33*Math.cos(tau*.62+1.6)+.24*v*Math.cos(tau*1.87));
   const px=x*q+ax*s+bx*l+hx*r+across*d,py=y*q+ay*s+by*l+hy*r+d;
   const vx=(ax-x)*u*u+2*(bx-ax)*v*u+(hx-bx)*v*v,vy=(ay-y)*u*u+2*(by-ay)*v*u+(hy-by)*v*v;
   const speed=Math.hypot(vx,vy)||1;
   const h=width*Math.min(1,(width<=8?.017:.43)+v*(width<=8?9.51:5.91))*(1-v**1.48)*(.97+.045*Math.cos(2.47*tau+1.5*v));
   A.push([px-vy/speed*h*(1+offset),py+vx/speed*h*(1+offset)]);
   D.push([px-vy/speed*h*(-1+offset),py+vx/speed*h*(-1+offset)])
 }
 poly(A.concat(D.slice().reverse()),shade);
 if(flash){
   let mix=(j,f)=>A[j].map((x,z)=>x+(D[j][z]-x)*f);
   poly(A.slice(3,33).map((_,i)=>mix(i+3,.46+.21*Math.sin(i*.105))).concat(A.slice(3,33).map((_,i)=>mix(i+3,.46+.21*Math.sin(i*.105)+flash*Math.sin(i*pi/29))).reverse()),aqua)
 }
}
function windPeg(id,ax,ay,k,x,y,a=0,under,over){
 layer(()=>{
  c.translate(x,y);c.rotate(a);c.scale(k,k);c.translate(-ax,-ay);
  if(under)under(id);
  prop(id,0,0,1,0,0);
  if(over)over(id);
 })
}
function overtureWind(id){
 ribbon([906,278,1195,102,1436,12,1874,213],87,133,150,hairInk,.29);
 ribbon([875,243,1038,-25,1597,257,1734,41],13,112,174);
 ribbon([873,378,1051,684,1596,281,1872,663],86,205,159,hairInk,.5);
 ribbon([887,472,961,798,1465,598,1872,893],33,157,163,hairInk,.22);
 ribbon([959,479,1137,868,1434,476,1761,755],3.9,177,155);
}
function frontTufts(id){
 ribbon([1000,399,1143,382,1433,584,1692,375],20,138,160,hairInk,.43);
 ribbon([1024,401,1155,449,1388,572,1673,425],2.5,119,156);
 ribbon([889,518,954,821,1357,542,1468,765],12,105,173,hairInk,.22);
}

const english=require('../timing/sample.json');
const raku='#f12827',blueInk='#0041ce',hairInk='#10151b',aqua='#00b7c5';
function printWord(row,x,y,width,cues=[],style={}){
 const {fill=B,a=0,align=0,anchor=0,target=c,kick=4,sub=0,yScale=1}=style;
 const d=type.latin(row);
 if(cues.length&&!cues.some(n=>real>=n))return;

 const k=width/d.w,h=d.h*k*yScale,[l,top]=d.bounds;
 const start=Math.min(...cues);
 const bump=cues.length&&kick?kick*(1-Le(start,start+4)):0;
 target.save();target.translate(x,y);target.rotate(a);target.translate(-align*width,-anchor*h+bump);
 target.scale(k,k*yScale);target.translate(-l,-top);
 if(cues.length&&!cues.every(n=>real>=n)){
   target.beginPath();
   for(let i=0;i<cues.length;i++)if(real>=cues[i]){
    let x=i===0?l-64:d.cuts[i+sub];
    target.rect(x,top-64,d.cuts[i+1+sub]-x,d.h+128)
   }
   target.clip();
 }
 target.fillStyle=fill;type.drawLatin(target,row,d);
 if(row==="I’LL NEVER"){
   const beat=cues.length?Object.values(english).find(u=>u.mark&&u.at[1]===start)?.mark:0;
   if(beat!==undefined&&real>=beat){
     const progress=beat?Le(beat,beat+5):1,sw=d.w+l-d.cuts[1],xx=d.cuts[1]+6+sw*progress;
     if(beat&&real>=1595&&real<1813){
       target.save();target.beginPath();
       target.rect(d.cuts[1],top-15,sw*progress,d.h+39);
       target.clip();target.fillStyle=raku;type.drawLatin(target,row,d);target.restore();
     }
     const bottom=top+d.h+61;
     target.beginPath();target.moveTo(d.cuts[1]+6,bottom+7);
     target.lineTo(xx,bottom-46);target.lineTo(xx-sw*.04*progress,bottom+8);target.lineTo(d.cuts[1]+6+sw*.083*progress,bottom+49);
     target.closePath();target.fillStyle=raku;target.fill();
   }
 }
 target.restore()
}
function flight(cues,f){
 const v=english['e'+cues+'a'],w=english['e'+cues+'b'];
 const start=v.at[0],end=w.end;
 return f(v.at,w.at,real<start,real>=v.end,real>=end,Lt(start,end))
}
// Swing tapers over the release rather than oscillating with a constant speed.
function offsetAt(n,wait=0){const k=real-n-wait;return k<0||k>=18?0:Math.sin(k*.355)*Math.exp(-k*.171)*(1-smo(clamp((k-11)/7)))}
function inkpath(d,stroke,w=2,fill=null){
 const path=typeof d==='string'?new Path2D(d):d;
 if(fill){c.fillStyle=fill;c.fill(path)}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(path)}
 return path
}
function inkCord(path,a,b,size=3,dye=raku,L=1820){
 if(b<=a)return;
 layer(()=>{c.lineCap='round';c.setLineDash([.0001,L*a+.0001,Math.max(.001,L*(b-a)),L*2]);inkpath(path,dye,size)})
}
function looseThread(px,py,len,ang,k,phase=0,dye=R){
 layer(()=>{
  c.translate(px,py);c.rotate(ang);c.scale(k,k);
  for(let j=0;j<2;j++){
   const f=(real+phase)*.092-j*1.412,h=Math.cos(f),v=Math.sin(f-.8),m=Math.sin(f-1.9),n=Math.cos(f-2.78);
   const x=len*(j?.938:1),b=j?52:-13;
   const off1=37+16*h+b,off2=2+24*m+b*.88,off3=55*n+b,tx=29*v-7*h;
   c.beginPath();c.moveTo(0,0);
   c.bezierCurveTo(.18*x,off1,.38*x,off2-tx,.56*x,off2);
   c.bezierCurveTo(.74*x,off2+tx,.87*x,off3-24,x,off3+3);
   c.bezierCurveTo(.87*x,off3-16,.74*x,off2+tx+8,.56*x,off2+8);
   c.bezierCurveTo(.38*x,off2-tx+9,.18*x,off1+9,0,5);
   c.closePath();c.fillStyle=dye;c.fill();c.strokeStyle=B;c.lineWidth=1.28;c.stroke();
  }
 })
}
function heldRose(k,x,y,ang,phase=0){
 layer(()=>{
  c.translate(x,y);c.rotate(ang);c.scale(k,k);c.translate(-488,-1227);
  // The red ends are on their own peg so their arc can lag the wrist.
  layer(()=>{
    clipShape('M0 0H1024V1146H551V1270L568 1308L671 1333H1024V1536H0Z');
    c.drawImage(img.rose,0,0)
  });
  looseThread(544,1232,306,-.043,1,phase)
 })
}
function clipShape(d){c.clip(new Path2D(d))}
function fallPetal(x,y,ang,k,f,paint='#063ee2'){
 if(k<.001)return;
 layer(()=>{
   c.translate(x,y);c.rotate(ang);c.scale(k,k);
   const u=Math.cos(f),h=7+23*Math.abs(u),q=21*Math.sin(f*.73);
   c.lineJoin='round';c.lineWidth=2.25;
   c.beginPath();c.moveTo(-51,-1);
   c.bezierCurveTo(-26,-h*1.36,-18,-h+q,9,q*.67-h*.58);
   c.bezierCurveTo(27,q*.39-h*.16,41,q*.12,56,0);
   c.bezierCurveTo(25,h*.94+q*.41,3,h*.96+q*.7,-29,.29*h);
   c.quadraticCurveTo(-42,-.5,-51,-1);
   c.closePath();c.fillStyle=u<-.29?(paint==='#063ee2'?'#0034bc':'#194fcf'):paint;c.fill();c.strokeStyle=B;c.stroke();
   c.beginPath();c.moveTo(-49,-1);c.bezierCurveTo(-23,-.57*h-4,3,q*.56+2,28,q*.25+1);
   c.lineWidth=1.49;c.stroke()
 })
}


























































































function titleHand(n){
 const dy=72*(1-Le(44,48))-14*(1-Le(48,53));
 title(dy);
 const u=Le(44,49);
 heldRose(.69+.02*u,769+3*offsetAt(45),876+144*(1-Le(44,51))+15*offsetAt(49),-.006+.066*offsetAt(45));
}
function firstVerse(n){
 const [a,b]=[english.e0a.at,english.e0b.at],v=Lt(63,165);
 const k=.71;


 origin(()=>{
  if(n<b[0]){
    printWord('STAND',35,708,696,[a[0]],{fill:raku,a:-pi/2});
    if(n<75){
       layer(()=>{clipRect(674,0,342,720);c.globalAlpha=1-.49*Le(63,68);letter('title',0,0)})
    }else{
       printWord('BY',997,64,317,[a[1]],{fill:raku,align:1});
       printWord('ME',997,359,317,[a[2]],{fill:raku,align:1});
    }
  }else{
    layer(()=>{clipRect(674,0,342,720);c.globalAlpha=.58-.177*Ls(133,163);letter('title',0,0)});
    printWord('BUT',29,85,414,[b[0]],{fill:raku});

  }
 });

  const cast=Ls(144,167),move=Ls(101,116),flick=Ls(101,114)-Ls(136,155);
  const elbow=.258*move+.147*cast;
  const wristX=758+702*Math.sin(elbow),wristY=887+702*(1-Math.cos(elbow));
  const fall=.149*move+.043*flick+.021*offsetAt(112)-.176*cast;
  heldRose(k,wristX,wristY+169*cast,fall,8);

 if(n>=105){
   // Peel away at the first BUT. The gust slows, then accelerates into the palm cut.
   const f=Lt(105,163),q=Ls(105,141),s=Ls(140,163);
   let px=663+211*q-10*s-48*Math.sin(4*pi*f),py=266+267*f+33*Math.sin(3*pi*f)-51*Math.sin(2*pi*f);
   const drift=Ls(153,163);
   px=px*(1-drift)+drift*(487-48*Lt(153,163));
   py+=361*Ls(143,154); py=py*(1-drift)+drift*856+39*Math.sin(pi*drift);
   let spin=-1.78+4.23*f+.37*Math.sin(4*pi*f)+.29*Math.sin(s*pi);
   fallPetal(px,py,spin,(1.43+.35*s+.25*Math.sin(pi*f)-.36*Ls(149,159))*Le(105,113),-2.59+6.53*f);
 }
 if(n>=b[0])origin(()=>{
    printWord('I’LL NEVER',31,326,489,b.slice(1,3),{});
    printWord('GO BACK',31,462,489,b.slice(3),{});
 });
 for(let j=0;j<5;j++){
    const f=Lt(54+16*j,128+j*14);
    if(f>0&&f<1)fallPetal(841-78*j-351*f+113*Math.cos(f*6-j),280+861*f+60*Math.sin(f*9+j),j+3.8*f,(.28+.11*(j%3))*Math.sin(f*pi),5*j+14*f)
 }
}
function breathVerse(n){
 const [a,b]=[english.e1a.at,english.e1b.at];const s=Le(162,172),g=offsetAt(219);
 origin(()=>{
  const close=n>=207;
    const scale=.64,x=698,y=732;

  layer(()=>{
       c.translate(34,65);
   if(!close){
      printWord('STAND',0,0,470,[a[0]],{fill:raku});
      printWord('BY ME',0,172,466,a.slice(1),{fill:raku})
   }else{
      printWord('BUT',0,0,361,[b[0]],{fill:raku});
      printWord('I’LL NEVER',0,212,397,b.slice(1,3));
      printWord('GO BACK',0,314,393,b.slice(3))
   }
  });
  const id=n>=214?'sigh':'blow';
    const [petalX,petalY]=breathCatch(id,x,y,scale);
  const travel=Lt(215,253),breath=Ls(216,251);
    const x0=petalX,y0=petalY;
  if(n<263){
    let f=Lt(163,204);
    const px=x0-194*(1-f)+4*Ls(162,166)*(1-Ls(167,180))-673*travel-175*Math.sin(pi*f)-27*Math.sin(2*pi*f),py=y0+7-99*(1-f)+162*(1-Ls(159,181))+44*Math.sin(f*pi)-153*Math.sin(travel*pi)+30*travel+19*Math.sin(travel*9);
    fallPetal(px,py,2.5-2.38*Ls(163,190)+.37*Math.sin(7*f)+5.1*travel,.94-.19*Ls(163,197)+.29*breath,3.94+5.92*f+travel*8);
  }
  for(let i=0;i<5;i++){
   let t=Lt(217+i*2,242+i*3);
   if(t>0&&t<1)fallPetal(x0+51-737*t,y0-62*Math.sin(t*pi)+i*46*t+22*Math.cos(t*6+i),t*5.53+i,(.2+i*.074)*Math.sin(t*pi),11*t+i)
  }
 })
}

// Opening cut, 30fps. Keep the mask intact here; the answering profile only loses it in verse two.
// The upper lash travels across the pupil before the reflection appears.
function look37(){
  const start=real<15?0:410,d=real-start;
  if(d>=19)return;
  const narrow=(start?1-Ls(411,416):.21*(1-Ls(0,6))+.88*load34(0,10));
  if(narrow>0.001){
      const l=12.1*narrow;
      inkpath('M612 511 Q638 481 688 466 L726 456 C708 '+(464+1.22*l)+' 650 '+(479+1.63*l)+' 612 511Z',null,0,'#111419');
      inkpath('M645 '+(487+l)+' L634 '+(497+l)+' L655 '+(481+l)+'Z M679 '+(472+l)+' L673 '+(478+l)+' L687 '+(470+l)+'Z',null,0,'#0d1016');
      inkpath('M457 539 Q488 520 518 535 L523.5 540 Q496 '+(525+.98*l)+' 457 539Z',null,0,'#0e0e14');
  }
  const flare=load34(start+5,12);
  if(flare>0){
    fleck(684+1.55*d/15,486-2*flare,5.36*flare,2.44*flare,'#fffcf5',-.81);
    fleck(679.8,492-2.1*flare,1.77*flare,1.62*flare,'#efffe8',-.6);
    fleck(492.3,541.1,2.83*flare,1.67*flare,'#fffcf1',-.45)
  }
}

function prelude37(n,plan){
 const hit=hit34(1,8),pulse=Le(2,6);
 if(n<15){
  if(plan===0){
    layer(()=>{
      const k=SW/W;
      c.setTransform(k,0,0,k,0,(SH-H*k)/2);
      printProfile();
      if(n<5) lowerEye(n<3);
      // Paper mask on its own cord. The free edge is always outside her gaze.
      const rot=-.082+.15*Ls(0,14),xx=149-360*Math.sin(rot),yy=-95+360*Math.cos(rot);
      inkpath('M149 -120 L'+xx+' '+(yy+9),'#df1c23',5.1);
      prop('paperMask',555,126,.342,xx,yy,rot-.09);
      // Let a single petal start the direction of the whole verse.
      fallPetal(-68+586*Lt(0,21),816-207*Ls(1,19)+69*hit,2.93+2.1*Lt(0,17),1.27,2.1+Lt(0,15)*5);
      ribbon([908,133,1069,68,1233,90,1595,-32+65*Ls(3,14)],14,47,-8,hairInk,.29);
    });
  }else{
    title(0);
    origin(()=>{
      const x=527,y=374;
      windPeg('turnWind',622,530,.741+.027*pulse,x,y,0,()=>{
         ribbon([905,248,1213,160,1313,73,1789,111],79,190,-14,hairInk,.34);
         ribbon([990,345,1170,188,1345,355,1758,469],14,96,-6,hairInk,.41);
         ribbon([889,470,1000,727,1325,660,1630,1005],49,141,0,hairInk,.28);
      },id=>{frontTufts(id);look37()});
      let u=Lt(0,15);
      fallPetal(143-234*u,230-121*Math.sin(pi*u*.72)-145*u,.69+3.19*u,1.04+.4*u,5*u+.35);
      fallPetal(906+142*u,662-184*u-.6*u*u*132,-2.78+2.34*u,.51+.37*u,8*u);
    });
  }
  return
 }
 if(n<22){
  cyanCut('overture');

    return;
 }
 if(n<28){
   const a=Le(22,26);
   flower(759,481,1.63+.51*a,.055+.133*a,'all');return
 }
 if(n<35){
    // Stem edge to fingertips. Still for the second snare.
    const a=Le(28,32);
    flower(762,462,2.04+.19*a,-.072+.018*a,'all',490,686);return;
 }
 if(n<41){
   const a=Le(35,39);
   heldRose(2.62,598+88*a,442+44*a,-.14+.075*a,2);
   return
 }
 const peak=hit34(41,9),pull=Le(41,47);
 title(15*(1-pull)-6*peak);
 heldRose(.71+.017*(1-pull),758,887+58*(1-pull)-12*peak,-.008*peak,8);
 // Petals displaced by the arrival of the two characters, carrying a common impulse.
 for(const [dx,dy,mag,t] of [[-325,344,.79,41],[338,297,.55,43],[-487,151,.41,45],[508,137,.37,47]]){
    if(n<=t)continue;
    const u=Lt(t,t+16);
    if(u<1)fallPetal(774+dx*(.54+1.54*E(u)),243-(dy*.48)*Math.sin(pi*u)+255*u*u,Math.sign(dx)*(2.22+4*u),mag*Math.sin(pi*u)**.71,6*u+mag*11)
 }
}

function intro(){
 stock();const n=real;
 if(n<63)return prelude37(n,1);
 if(n<163)return firstVerse(n);
 if(n<265)return breathVerse(n);
 if(n<369)return eyeVerse(n);
 if(n<460)return finalVerse(n)
}
function eyeVerse(n){
 const a=english.e2a.at,b=english.e2b.at;
 cyanCut('stand');
 origin(()=>{
    if(n<b[0])printWord('STAND BY ME',60,551,488,a,{fill:B});
    else{
       printWord('BUT',42,498,242,[b[0]],{fill:raku});
       printWord('I’LL NEVER',295,498,267,b.slice(1,3),{fill:B});
       printWord('GO BACK',295,563,267,b.slice(3),{fill:B});
    }
 });



















}
// The glance leads the neck. Preserve the tear trough, lash line and scleral contour.
function earlyGlance(){
 if(real<370)return;
 const t=Ls(371,378)-.16*Ls(378,385)+.23*Ls(392,400);
 layer(()=>{
   const cut='M624 453.7Q647 451.1 680.3 449.9C668 469.4 642.8 477 626.8 476.6Z';
   clipShape(cut);
   inkpath('M623 452Q661 445 682 450L643 486L621 480Z',null,0,'#fff9f5');
   inkpath('M621 452Q687 449 681 449Q654 455 612 462Z',null,0,'#e0d9d8');
   c.translate(634.6+13.32*t,460.2-.78*t);c.rotate(.067*t);
   c.scale(1+.36*t,1);
   const lens=inkpath('M-9 -14C-9 -1 -8 13 -4 18Q4 21 7 9Q10 1 8 -13Z','#111218',1.47,'#00bcce');
   c.clip(lens);inkpath('M-11 -13H9V-4Q0 -5 -11 -1Z',null,0,'#00667b');
   inkpath('M-4 -12Q-4 5 -2.7 5Q2 6 1 -10Z',null,0,'#051d24');
   inkpath('M-3 7L-2 12L-1 8Z',null,0,'#1d5e6e');
   inkpath('M5 -1L10 -1L10 4L5.8 4Z',null,0,'#fff7eb')
 })
}
// The head turns ahead of the outer clavicle. Keep the near cheek and
// the rose on their own peg. The far sleeve clears the tie in two stages.
function turnGaze(id){
 if(id==='pivot'&&real>=389){
   const s=Ls(388,396),tip=601-53*s;
   const shoulder='M675.5 845.7 C'+(639-26*s)+' 855 '+(tip-12)+' 885 '+tip+' '+(977+51*s);
   inkpath(shoulder+' L605 975 L640 917 L677 848Z',null,0,'#ffebe4');
   inkpath(shoulder,B,3.5);
   const q=Ls(389,395);
   const edge='M675.5 845.7 Q660.5 886 645.4 907 L621.6 943 Q608 966 579 1013';
   if(q>.01){
      const x=t=>675.5-t*(.48+.26*q)-.00061*t*t;
      let line='M675.5 845.7';
      for(let i=1;i<=12;i++){
         let t=i*13;
         line+=' Q'+(x(t-6)-5*q)+' '+(845+t-9)+' '+x(t)+' '+(845+t);
      }
      inkpath(line+' L601 1009 L624 944 L647 909 Q658 890 675.5 845.7Z',B,2.45,'#00bcd0');
      inkpath('M675.5 845.7 Q'+(x(51)+4*q)+' 897 '+(x(97)+8*q)+' 943 L'+(x(145)+9*q)+' 990 L600 997L647 909 Q660 886 675.5 845.7Z',null,0,B);
   }
   inkpath(edge,B,3.1);
 }
 if(id!=='earTurn')return;
 const w=Ls(400,411);
 layer(()=>{
   const span=64*w,x=468-span,y=849-13*w;
   const path='M604 848.2 C'+(564-span*.77)+' '+(856-18*w)+' '+(x+77)+' '+(835-6*w)+' '+(x+35)+' '+(876-8*w)+' Q'+(x-8)+' '+(919-16*w)+' '+(x+2)+' 1029';
   if(w>0){
     inkpath(path+' H490 L499 1008 L516 976 Q541 899 601 852Z',null,0,'#ffe9e1');
     inkpath(path,'#12171d',3.48);
     inkpath('M'+(498-span*.4)+' 974 Q'+(505-span*.41)+' 1004 '+(508-span*.34)+' 1024 L'+(504-span*.35)+' 1026Z',null,0,'#3d2420');
   }
 });
 // A short saccade. Both eyes look up towards the viewer before the chin follows.
 if(real<395)return;
 const seek=Ls(403,408)-.078*Ls(408,411);
 const look=(path,x,y,s,rot)=>{
   layer(()=>{
    clipShape(path);
    inkpath('M385 449 H680 V603 H385Z',null,0,'#fffbfa');
    inkpath('M494 448 H678 L663 494 L541 521 L430 553 L414 531Z',null,0,'#e7e0dd');
    c.translate(x,y);c.scale(s,s);c.rotate(rot);
    const iris=inkpath('M-21 -20C-29 2 -15 18 -2 18 C17 18 26 6 22 -23Z','#12131a',2.13,'#02bed5');
    c.clip(iris);
    inkpath('M-29 -21 H29V2Q2 -1 -21 11Z',null,0,'#007e92');
    inkpath('M-7 -12Q-8 6.78 -1 7.6Q7 8.1 5 -11Z',null,0,'#071820');
    inkpath('M-4.8 .3L-4 3.3 L-1.8 2.5 L-2.7 .3Z M5 13L8 9L10 13Z',null,0,'#fef4ec')
   })
 };
 look('M555 518 Q563 510.3 575 508.8L650.1 490.7 Q633.8 514.6 606 519 Q581 524 555 522Z',595+12.3*seek,505.3-1.74*seek,1.025,-.04);
 look('M436 536Q446 534 463.8 533Q469 538 469.7 545 Q450 554.2 441 542 Z',452+5.1*seek,537-1.4*seek,.71,-.28);
}
function finalVerse(n){
 const a=english.e3a.at,b=english.e3b.at;
 const t=catch34(385,8),f=catch34(413,8);
 origin(()=>{
  if(n<413){
    printWord('STAND',31,662,599,[a[0]],{fill:B,a:-pi/2});
    printWord('BY ME',250,662,599,a.slice(1),{fill:raku,a:-pi/2})
  }else{
    printWord('BUT',29,86,358,[b[0]],{fill:raku});
    printWord('I’LL NEVER',32,304,366,b.slice(1,3),{fill:B});
    printWord('GO BACK',32,406,366,b.slice(3),{fill:B})
  }
  // Her eye moves first. Use the rose, not the crop, as a fixed pivot between drawings.
  const nod=catch34(380,13),snap=catch34(403,13),settle=offsetAt(416);
    const sc=.657;
  const id=n<386?'listen':n<392?'pivot':n<395?'slant':n<398?'turning':n<411?'earTurn':'turnWind';
  const [xp,yp]=({listen:[901,473],pivot:[885,482],slant:[872,482],turning:[842,470],earTurn:[833,468],turnWind:[909,448]})[id];
    const [ax,ay]=({listen:[807,752],pivot:[796,751],slant:[772,760],turning:[737,759],earTurn:[739,760],turnWind:[791,738]})[id];
    const x=785-7*Ls(377,392)+23*Ls(395,414);
    const y=561-6*Ls(377,392)+2*Ls(408,414);
    const a1=-.023-.048*Ls(376,390)+.054*Ls(392,402)+.045*Ls(400,412)-.031*Ls(412,424);
    windPeg(id,ax,ay,sc,x,y,a1,()=>{



     const h=Ls(374,400);
     ribbon([xp+74,257,1195,387-242*h,1174+252*h,923-823*h,1836,1132-981*h],79,135,386,hairInk,.24);
     ribbon([xp+22,387,1111,582-121*h,1019+350*h,834-310*h,1626,921-250*h],25,141,379,hairInk,.19);
     ribbon([xp+49,326,1115,574,1596,967-686*h,1872,977-314*h],44+18*h,205,159,hairInk,.44)
    },()=>{
     const h=Ls(381,402);
     if(id==='listen')earlyGlance();else turnGaze(id);if(id==='turnWind')look37();
     ribbon([xp+114,303,1245,536-181*h,1194+222*h,751-136*h,1610,952-425*h],18,159,391,hairInk,.31);
     ribbon([xp+57,464,1067,584,1032+243*h,1143-620*h,1522,980-291*h],4,121,390);
     if(n<397)ribbon([645,136,373,174,560,580,386,645],3,37,382,hairInk,0,0,.75);
     else ribbon([889,518,954,821,1357,542,1468,765],12,105,173,hairInk,.22);
   });
  if(n>=414){
    const s=Ls(415,451);
    inkCord('M-52 516 C132 513 219 666 393 589 C555 515 477 448 437 545 C385 674 685 719 1101 470',0,s,3.9,raku,1368)
  }
  for(let j=0;j<4;j++){
    const h=Lt(359+19*j,408+j*20);
    if(h>0&&h<1)fallPetal(961-1086*h,[364,530,317,666][j]+137*Math.sin(h*5+j),1.7*h*pi+j,(.41+.24*j)*Math.sin(h*pi),8*h+j);
  }
 });
}

// The angle changes on the held vowel, but the hand only lets go after the cut.
function releaseEar(){
 if(real<878||real>896)return;
 const pull=Ls(882,894),free=Ls(878,885),fall=Ls(883,895);
 const turn=-.14*Ls(879,889)-.19*fall;
 layer(()=>{
   c.translate(688-9*free+96*pull+148*fall,524+31*free+67*pull+527*fall);
   c.rotate(turn);c.scale(1.67,1.67);c.translate(-930,-341);
   const skin='#ffede6',edge='#18161d';
   c.lineJoin='round';c.lineCap='round';
   // Back of the palm, the unbroken line of the outer finger and the thumb below.
   inkpath('M1008 641 L981 571 L955 525 C946 505 950 487 964 467 L982 442 Q986 438 983 434 L1007 425 L1018 409 L1017 376 L1025 364 L1011 343 Q999 335 994 319 Q995 314 1003 317 L1026 340 L1045 363 L1044 397 L1046 428 Q1045 436 1038 445 C1011 484 997 499 1011 525 Q1039 564 1075 603 L1107 652 L1040 721Z',edge,2,skin);
   inkpath('M955 486 Q963 449 985 426 L1001 423 Q988 434 987 442 Q970 461 955 486Z',edge,1.92,skin);
   inkpath('M997 319 C994 317 989 308 993 308 Q1001 312 1010 325 Q1008 333 997 319Z',edge,1.36,aqua);
   // Tendon releases run from the wrist to each fingertip. The nail and its finger use the same last joint.
   const flex=(u,a,b,col,w,fill=skin)=>{
      const after=b.match(/[\d.]+/g);let i=0;
      const d=a.replace(/[\d.]+/g,x=>String(Number(x)+(Number(after[i++])-Number(x))*u));
      if(i!==after.length)throw Error('finger pairs');
      inkpath(d,col,w,fill)
   };
   const index=Ls(882,889),mid=Ls(881,888),ring=Ls(879,887);
   const fan=(cx,cy,ang,fn)=>layer(()=>{c.translate(cx,cy);c.rotate(ang);c.translate(-cx,-cy);fn()});
   fan(1034,409,.088*Ls(878,886)-.052*Ls(886,892),()=>{
     flex(index,'M1044 409 L1032 372 Q1030 368 1024 367 L990 356 L961 359 Q949 362 953 369 L984 370 L1011 382 L1019 416',
      'M1044 409 L1020 368 Q1017 365 1013 362 L982 342 L963 329 Q953 324 951 333 L973 352 L1003 379 L1019 416',edge,1.95);
     inkpath('M1019 399 Q1035 395 1043 404 L1044 421 L1021 431Z',null,0,skin);
     flex(index,'M943 362 Q952 357 967 359 Q975 362 963 366 Q949 369 943 364Z','M941 316 Q949 316 966 332 Q969 340 956 333 Q943 324 941 318Z',edge,1.48,aqua);
   });
   fan(1025,421,.104*Ls(878,884)-.041*Ls(884,891),()=>{
     flex(mid,'M1032 421 L1000 386 Q998 384 994 384 L957 384 L933 394 Q929 402 940 403 L964 397 L989 399 L1007 425',
      'M1032 421 L994 383 Q991 381 987 379 L953 365 L932 355 Q923 357 930 364 L947 376 L980 396 L1007 425',edge,2);
     inkpath('M1002 409 L1033 423 L1033 431 L1000 427Z',null,0,skin);
     flex(mid,'M921 399 Q930 394 945 392 Q950 397 936 401 Q928 403 921 400Z','M913 349 Q921 348 940 359 Q941 366 927 359 Q918 355 913 351Z',edge,1.43,aqua);
   });
   fan(1015,438,.095*Ls(880,886),()=>{
     flex(ring,'M1019 426 L982 406 Q979 405 973 406 L952 410 Q941 417 932 433 Q934 441 956 422 L974 421 L993 436',
     'M1019 426 L979 401 Q975 400 971 399 L950 397 Q939 395 921 396 Q918 404 949 409 L967 414 L993 436',edge,1.93);
     flex(ring,'M925 435 Q930 428 941 421 Q944 426 933 434 Q927 437 925 435Z','M911 397 Q920 393 933 397 Q932 403 918 401 Q911 401 911 397Z',edge,1.38,aqua);
   });
   inkpath('M1027 417 Q1042 429 1030 442 Q1040 429 1027 417Z',null,0,'#473331');
   // Wrist ligature travels with the arm.
   inkpath('M968 552 C971 541 1002 533 1018 532 M971 559 Q995 534 1022 541 M1015 534 C1023 524 1029 539 1021 539 C1011 534 1020 529 1024 536 M971 556 Q986 591 968 651 M970 549 Q989 598 980 666','#e22229',4.4);
   inkpath('M990 638 Q1022 587 1078 583 L1136 744 L1018 752Z',edge,2,hairInk);
   inkpath('M997 642 Q1017 594 1080 593 L1076 582 Q1014 584 992 638Z',edge,1.2,aqua)
 });
}
// Each chart is keyed to the change in vowel, not the drum loop.
// Closed contacts, small openings, vowels and a separate held breath.
// Key exposures on vocal attacks. 0 lip contact, 1 release, 2 narrow,
// 3 mid-open, 4 open A, 5 rounded. Separate repeated vowels on consonants.
const singing30 = new Uint8Array(4624);
function voice30(cells){
 for(const cell of cells.split(/\s+/)){
   const [start,states]=cell.split(':');
   if(!states || !/^[0-5]+$/.test(states))throw Error('bad exposure '+cell);
   for(let i=0;i<states.length;i++) singing30[+start+i]=+states[i]
 }
}
function lyric30(k,shapes,last){
 const marks=score[k].at;
 const units=shapes.trim().split(' ');
 if(units.length!==marks.length)throw Error(k+' needs '+marks.length+' got '+units.length);
 for(let j=0;j<marks.length;j++){
    const a=marks[j],b=marks[j+1]??last,h=b-a,unit=units[j];
    if(!h)continue;
    for(let l=0;l<unit.length;l++){
      const t=a+Math.round(h*l/unit.length),e=a+Math.round(h*(l+1)/unit.length);
      const p=+unit[l],len=e-t;
      for(let i=t;i<e;i++){
        // Short syllables hold their drawing. Re-articulate the next vowel from a smaller opening.
        let v=p;
        if(p && len>=3 && i===e-1 && (p===4||p===5||len>=4||p===+units[j+1]?.[0]))v=p>=3?1:0;
        if(p && len>=5 && i>=t+3 && i<e-1)v=p===4?3:2;
        singing30[i]=v
      }
    }
 }
}
lyric30('a1','41 3 2 40 43 2 4 2 3',544);
lyric30('a2','50 5 2 2 0 2 5 4 20 4 4 2 3 2 3',617);
lyric30('a3','2 3 4 41 2 5 43 50 3',667);
lyric30('a4','42 4 5 14 0 4 5 3',703);
lyric30('a5','5 3 3 30 54 4 2 3',751);
lyric30('a6','502 5 4 0 4 2 5 4 2 5 50 51 3',824);
lyric30('a7','4 3 5 4 5 2 5 2 4 3 4 2 5',874);
voice30('489:4422110 500:044215 513:442105441 522:0432130 564:2200432 620:220231 646:442243223312 692:041 717:130322105 758:5510442121 770:544104421 802:5505211255522331 858:4413344412215551');
lyric30('a8','32 31 5555 5 2 4',928);
lyric30('a9','554 5 5 22 2 1 2 5 4',978);
lyric30('a10','40 40 2 5 2 40 40 5',1028);
lyric30('a11','240 3 2 2 4 4 4',1059);
voice30('896:5515513521445510 912:055211220 943:215512 1029:55044331 1045:1244133442110');
for(const k of ['p','q','r']){
 const shift=score[k+0].at[0]-1082;
 // Repeated chords share articulation, adjusted for the different edits.
 for(const [when,pattern] of [[1082,'443112211'],[1091,'441443155122310'],[1106,'55221223144310'],[1120,'055212214443221113344310'],[1145,'55155115521'],[1156,'221213221'],[1165,'221133144133144310']]){
   voice30((when+shift)+':'+pattern)
 }
}
lyric30('b0','2 5 4 44 2 4 432',1837);
lyric30('b1','55 4 2 40 40 3 2 5 5 0 5',1883);
lyric30('b2','50 2 2 2 4 2 5 4 4 2 4 2 3 5',1951);
lyric30('b3','30 2 3 2 2 5 5',1982);
lyric30('b4','1 2 2 4 2 2 3',2006);
lyric30('b9','31 30 5 24 0 4 52 5',2266);
lyric30('b10','20 42 4 4 4 3 5 2 4',2317);
lyric30('b11','42 40 5 2 3 2 3 2 42 5 5',2368);
lyric30('b12','5 0 3 2 2 4 4',2393);
voice30('2218:13312213321100 2284:44144114421133322101 2323:441221443100055122133112133122144122155125510 2368:5510033122112134411244431');
for(const k of ['q','s']){
 const off=k==='q'?0:1543;
 for(const [f,p] of [[2520,'55210044355155044221134413344122331555443321100'],[2573,'55321133551225441331'],[2595,'44134410013312221123311555210']])voice30((off+f)+':'+p)
}
lyric30('q9','3 43 2 2',2705);
lyric30('q10','21 2 3 2 5',2725);
lyric30('q11','41 4 3 4 2 5',2751);
lyric30('q12','34 2 5 4',2774);
lyric30('q13','12 5 2 2 5 3',2803);
lyric30('q14','40 2 45 2 3',2826);
voice30('2687:033144132211221121 2739:144122115521 2765:44443321100 2804:4410042214455211221331');
lyric30('s0','4 4 2 2 5 5 0 4',3999);
lyric30('s1','52 4 2 0 4',4024);
lyric30('s2','555 2 2 4 3 4 3 4',4062);
voice30('3971:02210211551 4025:55215515521 4063:5552110441551551044211334214412233133555443210');
lyric30('u0','44 4',4178);
lyric30('u1','5 20 2 2 0 4',4204);
lyric30('u2','32 4 4 0 4',4229);
lyric30('u3','20 5 2 3',4250);
lyric30('u4','3 4 3 4 5',4268);
voice30('4168:044124431 4187:221112222100144310 4233:22032155102113310');
const sungShape30=()=>singing30[real];
// Lower the contour of the lip with the vowel. The jaw still meets the printed cheek at both ends.
function bowLips30(){
 const v=sungShape30(),a=[0,3.2,6,10.4,14.6,11.2][v],w=[26,18,24,30,34,20][v];
 const outline='#16171c',skin='#ffebe4';
 // Keep the original ink edge against the changing hair, shoulder and paper.
 inkpath('M331 852 L331 860 L340 866 L350 870 L371 869 L373 854 Z',null,0,skin);
 if(!v){inkpath('M332 861 Q344 857 362 861 Q349 860 332 862Z',null,0,outline);return}
 const path='M332 861 Q340 '+(859-a*.39)+' '+(332+w)+' 860 Q344 '+(860+a*.77)+' 339 '+(861+a*.48)+' Q334 '+(861+a*.18)+' 332 861Z';
 const p=inkpath(path,outline,1.85,'#351e25');
 layer(()=>{c.clip(p);if(v>=2&&v!==5)inkpath('M335 859 L366 859 Q349 864 335 862Z',null,0,P);
 if(a>6)fleck(344,862+a*.61,w*.45,a*.28,'#bb6464',-.08)})
}

function mouthcel(x,y,w,h,ang,base,n,profile=0,lip=0,clear=true){
 layer(()=>{
  c.translate(x,y);c.rotate(ang);c.scale(w/100,h/36);
  if(clear){
    c.beginPath();c.ellipse(0,1.4,57.2,28.6,0,0,pi*2);c.fillStyle=base;c.fill();
  }
  const a=[0,.22,.4,.67,1,.76],v=a[n];
  if(!n){
    inkpath(profile?'M-45 5 Q-32 -6 33 -1 Q-17 0 -45 5Z':'M-43 -4 Q0 4 44 -6 Q15 4 -13 2Z',null,0,B);
    inkpath('M-15 9 Q4 13 16 7 Q8 16 -15 10Z',null,0,'#daaa9d');return
  }
  const hi=2.2+v*13,lo=1.8+v*19;
  const wd=[1,.64,.87,.74,.98,.52][n];
  c.scale(wd,1);
  const d=profile?
   'M-47 '+(-hi+1)+' C-12 '+(-hi*1.27)+' 31 '+(-hi*.29)+' 45 '+(lo*.23)+' Q6 '+(lo*1.03)+' -24 '+lo+' Q-42 '+(lo*.71)+' -47 '+(-hi+1)+'Z':
   'M-46 -5 Q-22 '+(-hi*.98)+' -6 '+(-hi)+' Q17 '+(-hi-1)+' 45 -5 Q34 '+(lo*.91)+' 10 '+lo+' Q-24 '+(lo*1.17)+' -46 -5Z';
  const clip=inkpath(d,B,2.1,'#28171b');
  layer(()=>{
   c.clip(clip);
   c.beginPath();c.ellipse(profile?22:5,lo*1.11,32,Math.max(2,lo*1.33),0,0,pi*2);
   c.fillStyle=lip?'#d75e60':'#ab5758';c.fill();
   if(n!==5)inkpath('M-32 '+(-hi*.85)+' Q3 '+(-hi-.79)+' 38 '+(-hi*.48)+' L32 '+(-hi*.22)+' Q-4 '+(-hi*.57)+' -25 '+(-hi*.45)+'Z',null,0,'#fffaf3')
  });
  c.strokeStyle=B;c.lineWidth=2;c.stroke(clip)
 })
}
function vowel(){return sungShape30()}
function behindWhisper(){
 ribbon([783,573,823,948,1186,796,1550,1371],45,148,886,hairInk,.39);
 ribbon([786,472,916,661,1296,672,1391,1262],14,105,847,hairInk,.16);
 ribbon([691,602,620,985,990,875,1175,1165],5,126,845);
 ribbon([795,433,1012,281,1169,742,1266,856],4,100,913)
}
function whisperFace(id){
 const v=vowel('whisper');
 if(id!=='intake'||v)mouthcel(208.25,609,42,19,.128,'#ffeadf',v,1);
 ribbon([671,661,709,877,1163,817,1261,1286],18,111,847,hairInk,.18);
 ribbon([525,639,566,746,536,840,659,904],5,40,874);
 ribbon([232,276,35,474,146,642,11,648],3.1,48,880,hairInk,0,0,.29);
 releaseEar();
}
function gustPlume(){
 ribbon([683,203,890,128,982,336,1829,73],75,209,971,hairInk,.23);
 ribbon([720,189,1068,578,1468,107,1727,545],28,191,1004,hairInk,.21);
 ribbon([646,445,849,741,1345,429,1824,939],68,200,1005,hairInk,.22)
}
function wakeFace(id){
 const tucked=id==='tuck',v=vowel('wake');
 if(!tucked||v)mouthcel(tucked?445:446,tucked?617:590,46,21,tucked?-.04:.109,'#ffe7db',v,0,.7);
 ribbon([722,369,820,609,1335,58,1872,431],19,127,977,hairInk,.32);
 ribbon([735,373,954,658,1335,168,1812,571],4,120,984);
 ribbon([575,568,691,454,835,606,866,728],7,47,962,hairInk,.33);
}

// The cheek, hair and earpiece sit behind the hand. Rotation pivots by the pressure point on the earpiece.
function leafing(id){
 const close=id==='breathe';
 id='reader';
 const n=real,pick=Ls(496,518)-Ls(524,545),settle=Ls(550,570)-Ls(578,605);
 const lift=(Ls(511,528)-Ls(531,550))*.8+(Ls(555,577)-Ls(584,605))*.94;
 const peak=offsetAt(528)*.43+offsetAt(575)*.7;
 const tilt=.117*Ls(840,850)-.043*pick-.068*settle+.017*peak;
 // Cavities are filled with the unprinted shadow of the collar. Leave the chair and its fine piping on the rear level.
 const divide='M-128 -100 H1867 V572 Q1572 477 1396 422 Q1220 408 1055 328 L1004 305 L986 310 L978 326 L970 402 Q928 481 851 494 L810 522 L773 549 L698 533 L622 447 L594 438 H-128 Z';
 const palm='M1051 435 L1023 482 L982 530 L924 460 L915 421 L912 399 L940 391 L924 370 L944 350 L982 348 L969 299 L985 286 L1011 299 L1051 365Z';
 layer(()=>{
    const cut=new Path2D(divide);cut.rect(-333,-300,2233,1700);c.clip(cut,'evenodd');c.drawImage(img[id],0,0);
 });
 inkpath('M639 326 L949 257 L1000 371 L979 440 L934 461 L907 441 L845 501 L805 531 L786 553 L698 537 L619 453Z',null,0,'#16161a');
 layer(()=>{
   clipShape('M811 518 Q873 450 914 414 L958 444 L936 509 L841 546 L810 543Z');c.drawImage(img.reader,0,0)
 });
 inkpath('M949 445Q972 429 982 419 L963 461L941 467Z',null,0,'#18191d');
 layer(()=>{
    c.translate(939-3*pick-6*settle,342+2*peak-4*lift);
    c.rotate(tilt);c.translate(-939,-342);
    clipShape(divide);
    c.drawImage(img[id],0,0);
    if(close)layer(()=>{
      clipShape('M625 350 L710 351 L772 352 L809 340 L860 361 L837 431 L803 468 L690 422 L663 411Z');c.drawImage(img.breathe,32,0)
    });
    mouthcel(738,478,30,14.5,.12,"#ffeae1",sungShape30(),1);
 });
 // Fingers articulate on the rose earpiece. The heel of the hand stays locked at the wrist.
 layer(()=>{
   c.translate(974,498);c.rotate((-.012*lift)+.008*pick);
   c.translate(-974,-498);clipShape(palm);
   c.drawImage(img[id],0,0)
 });
 ribbon([640,399,640,519,537,495,520,610],12,29,505,hairInk,.27,0,.265)
}
// The crease moves in the eight exposures between the two ink drawings.
function floatingCrease(id){
  const u=Ls(809,818),b=real<814;
  const k=b?5:0;
  layer(()=>{
    c.translate(k,0);c.lineCap='round';
    if(b){
       inkpath('M68.7 734 Q83 714 128 723 C234 762 302 845 386 1028 H263 Q149 868 94 776 Q85 747 70.5 738Z',null,0,'#f6eded');
       inkpath('M86 744 C141 702 274 926 392 1050 L310 1050 Q268 981 192 875Z',null,0,'#f7eeee');
    }else{
       inkpath('M296 772.7 Q315 771.1 346 777.5 L365 794.4 L362 804 L479 1041 H402 Q318 823 296 772.7Z',null,0,'#f9f1ef');
    }
    const a=71+244*u,z=736+39*u-16*Math.sin(pi*u),bx=321+118*u;
    const l1='M'+a+' '+z+' C'+(a+45-9*u)+' '+(z+6+73*u)+' '+(bx-101+69*u)+' '+(915+35*u)+' '+bx+' 1048';
    const l2='M68.8 735 Q'+(74+109*u)+' '+(730.8+.28*u)+' '+a+' '+z;
    if(!b)inkpath('M'+a+' '+z+' Q'+((359+a)/2)+' '+(z+10+7*(1-u))+' 368 795.4','#605355',1.81);

    c.globalAlpha=1;
    if(b){
       inkpath(l1+' L69 1050 L64 897 Q105 845 95 787 L78 749 L79 738 Z',null,0,'#eee5e5');
       layer(()=>{clipShape('M30 686 L58 700 L68 728 L81 747 L95 766 L105 823 L91 873 L55 936 L29 1017 H3 V760Z');c.drawImage(img[id],-k,0)})
    }
    inkpath(l1,'#615257',1.93);
    if(u<.92){c.globalAlpha=1-Ls(812,817);inkpath(l2,'#574c4f',1.68)}
  })
}
function lastWord(){
 const u=Ls(813,818);
 // Ink the profile ridge as the cheek turns away; let the jaw settle towards the next pose.
 const lx=657-9*u,ty=423+6*u;
 const x=720+4*u,y=510+9*u;
 const d='M652 410 L699 412 L735 439 L776 492 Q'+(x+7)+' '+(y+7)+' '+x+' '+y+' C'+(708-2*u)+' '+(500-4*u)+' '+(693-3*u)+' 481 673 '+(455+6*u)+' Q668 '+(447+4*u)+' '+lx+' '+ty+' Q655 421 652 410Z';
 layer(()=>{
   clipShape('M623 397L653 395L690 411L702 428L719 441L742 453L727 466L735 486L749 497L783 498L770 535L653 550Z');
   inkpath(d,null,0,'#ffebe5');
   inkpath('M653 411 Q655 421 '+lx+' '+ty+' Q668 '+(447+4*u)+' 673 '+(455+6*u)+' C'+(693-3*u)+' 481 '+(708-2*u)+' '+(500-4*u)+' '+x+' '+y+' Q'+(x+7)+' '+(y+7)+' 776 492','#1b191d',1.88);
   if(real<817)inkpath('M'+(670-u*17)+' 422 l7 6 -3 -4Z',null,0,'#523a3c')
 });
 mouthcel(704-1.7*u,454+8.5*u,33.5,12,.102,'#ffebe5',sungShape30(),1)
}
function pageCorner(){
  // Turning page is a sheet with a bending edge and a fold line, attached to the spine.
  const n=real;let v=load34(618,24)-.98*load34(726,18)+.46*load34(742,13)+.5*load34(796,15),t=hit34(623,16)-.75*hit34(707,14),g=offsetAt(623);
  const x1=94+42*v+12*t-28*g, y1=297+39*t-41*v-27*g;
  const x2=14+14*v+5*t, y2=442+9*t;
  const outer='M66.2 558 C37 500 '+(x2+2)+' '+(y2+34)+' '+x2+' '+y2+' C'+(x2-6)+' '+(y2-64)+' '+(x1-26)+' '+(y1+43)+' '+x1+' '+y1+
    ' C'+(x1-66)+' '+Math.min(484,y1+119)+' 109 524 176 557.8';
  inkpath(outer,null,0,'#fbf6f1');inkpath(outer,B,2.62);
  inkpath('M'+x2+' '+y2+' C'+(x2+11)+' '+(y2+37)+' 86 520 173 556.5',B,2.03);
}
function readEye(){mouthcel(771,457,35,15,-.087,"#ffe7dd",sungShape30())}
// The upper right leaf bows while the corner passing through her thumb and
// the cuff under the page stay registered. Only one paper silhouette is visible.
function readingSheet(t){
 const bright='#faf1eb',deep='#17161c';
 const skip=Math.sin(pi*t)+Ls(855,866)*.53*oscillate(826,34),k=t*184.3;
 const shape=(a,b,color,line=0,fill=null,u=t)=>{
  const re=/[0-9.]+/g,values=b.match(re);let j=0;
  let d=a.replace(re,m=>String(+m+(+values[j++]-m)*u));
  if(values.length!==j)throw Error('paper joints');
  inkpath(d,color,line,fill)
 };
 c.lineJoin='round';c.lineCap='round';
 // The backing under the upper corner follows the outside curve of the left arm.
 inkpath('M125.2 754 Q107 802 111.5 870 L112 964 L205 980 L224 966 L229 881 L191 881 L191 754Z',null,0,'#19171b');
 inkpath('M132.1 752.8 Q114.5 799 116 859',bright,3.68);
 layer(()=>{
   c.translate(1.4*t,k);
   clipShape('M32 723L64 709L100 753L93 841L74 840L30 810Z');
   c.drawImage(img.reader,0,0)
 });
 // Right leaf and the inner fold.
 shape('M306 786 C526 712 524 790 786 934 Q744 1021 743 1119 H270Z',
       'M290 966 C421 981 536 901 754 1004 Q741 1067 740 1119 H270Z',deep,1.49,bright);
 shape('M324 777 C532 733 565 819 786 934 L775 982 L292 899 Z',
       'M290 963 C377 1005 490 899 754 1004 L735 1111 L248 1107 Z',null,0,'#f8efe9');
 const x=26.4+12*t,y=636.9+212.4*t,X=149+8*t+7*skip,Y=552+218*t-14*skip;
 const C=120+1.35*t,D=679+212*t;
 const corner=`M${x} ${y} Q${158+12*t} ${607+217*t} ${X} ${Y} C${166+15*t} ${596+212*t} ${130+11*t} ${642+224*t} ${C} ${D} L${C-2} ${D+12} L${x+10} ${y+15}`;
 inkpath(corner,deep,2.03,'#f8eee9');
 const x2=329-39*t,y2=777+186*t;
 const tx=60+1.4*t,ty=719.4+k;
 inkpath(`M${x} ${y} Q${17+11*t} ${661+206*t} ${tx} ${ty} C${94+t} ${770+k} ${103+t} ${766+k} ${93+3*t} ${844+k} Q${55+4*t} ${911+k} -90 ${1127+k} H710 L${785-31*t} ${934+70*t} Q${579-78*t} ${836+108*t} ${x2} ${y2} C${206-4*t} ${675+233*t} ${101+28*t} ${691+215*t} ${x} ${y}Z`,null,0,bright);
 inkpath(`M${x} ${y} C${101+28*t} ${691+215*t} ${206-4*t} ${675+233*t} ${x2} ${y2}`,deep,1.95);
 inkpath(`M${x} ${y} Q${17+11*t} ${661+206*t} ${tx} ${ty} C${94+t} ${770+k} ${103+t} ${766+k} ${93+3*t} ${844+k} Q${55+4*t} ${911+k} -90 ${1127+k}`,deep,2.62);
 shape('M316 779 Q357 857 441 1056 M316 779 C514 854 656 867 781 936',
       'M289 963 Q348 1045 418 1162 M289 963 C470 1033 574 943 684 974','#49403e',1.7);
 // The leading finger overlaps the front leaf by the width of the painted nail.
 layer(()=>{
   c.translate(1.4*t,k);
   clipShape('M41 722L58 718L74 739L86 756L93 771L97 790L96 804L69 793L45 758Z');
   c.drawImage(img.reader,0,0)
 });
}
function glanceAcross(){
 // Small saccade towards the oncoming petal before the neck can follow.
 const a=Ls(832,838),b=Ls(846,862),wait=Ls(870,878);
 const q=Ls(833,843),dy=-7.2*q-1.8*Ls(842,851)+2.6*b+2*wait,wx=-4*a+1.4*b+1*wait;
 const draw=(x,y,w,h,col,rot=0)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,rot,0,pi*2);c.fill()};
 const sky='#fffaf2',dark='#12151a';
 // The lash is inked over a moving lid. The root of the red line stays on the lower lid.
 const white='M747 '+(378+dy)+' C773 '+(377+dy)+' 807 362 816 362 Q788 393 763 389 Q756 387 747 '+(378+dy)+'Z';
 layer(()=>{
   const base=inkpath(white,null,0,sky);c.clip(base);
   inkpath('M736 '+(381+dy)+' Q775 '+(386+dy)+' 816 364 L839 336 L737 331Z',null,0,'#e4dbdc');
   const x=768.9+wx,y=376.6+dy*.47;
   draw(x,y,12.9,13.8,dark,-.24);draw(x+.2,y-.4,11.1,12.5,'#00bccc',-.24);
   draw(x-.55,y-1,3.35,6.6,dark,-.3);
   draw(x+3.1,y+5.8,3.5,.61,'#84ebf2',-.4);
   draw(x-4.9,y-.44,.94,.82,'#e4fffc');
 });
 inkpath('M748 '+(373+dy)+' Q765 '+(375+dy)+' 825 355 L814 363 C798 370 792 '+(376+dy*.5)+' 765 '+(377+dy)+' L758 '+(379+dy)+' L750 '+(378+dy)+' L741 '+(383+dy)+' L746 '+(377+dy)+' L738 '+(379+dy)+' L745 '+(372+dy)+' L741 '+(369+dy)+'Z',null,0,dark);
 inkpath('M760 389 Q777 392 793 381 Q781 390 771 390Z M746 '+(370+dy)+'Q772 '+(370+dy)+' 799 358 Q765 '+(373+dy)+' 746 '+(370+dy)+'Z',null,0,'#382a33');
 const h=dy*.54,eye='M666 '+(388+h)+' Q676 '+(383+h)+' 693 '+(389+h)+' L694 396 Q680 407 671 395Z';
 layer(()=>{
   const ob=inkpath(eye,null,0,sky);c.clip(ob);
   draw(681.5+wx*.56,392.1+h*.62,8.4,9,dark,-.52);
   draw(681.7+wx*.56,391.9+h*.62,6.8,7.3,'#00bccb',-.52);
   draw(680.8+wx*.56,390.4+h*.62,2.36,5.4,dark,-.5);
 });
 inkpath('M654 '+(380+h)+' Q669 '+(381+h)+' 693 '+(386+h)+' L695 '+(389+h)+' L680 '+(388+h)+' Q669 '+(388+h)+' 660 '+(394+h)+' L663 '+(387+h)+'Z',null,0,dark);
}
// The head, headset and ribbon bases share an ear pivot. The wrist remains planted.
function chairActing(){
 const n=real,blue='#04bbce',black='#18181c';
 const turn=Ls(835,857),slow=Ls(855,870),wind=offsetAt(848);
 const ready=Ls(818,829);
 const pitch=.041*(1-Ls(817,824))-.019*Math.sin(Math.PI*ready)+.25*turn-.034*slow+.009*offsetAt(859)+.011*Ls(868,877);
 const take=Ls(833,863);
 const ax=932,ay=343,x=ax-4*turn+1.6*wind,y=ay+4*ready-8*turn+2*slow;
 const hinge=(f,a=pitch)=>layer(()=>{c.translate(x,y);c.rotate(a);c.translate(-ax,-ay);f()});
 // Preserve the upholstery under the loose hair and all the way down the free arm.
 layer(()=>{
   clipShape('M-150 449 H608 L671 497 L829 516 L888 441 L940 453 L1006 441 L1054 457 Q1288 473 1310 522 L1310 615 H1680 V1153 H227 L203 902 L179 877 L178 755 H60 L-150 686 Z');
   c.drawImage(img.aside,0,0)
 });
 inkpath('M1028 440 C1134 437 1238 453 1290 475 C1359 500 1397 548 1398 616 L1297 620 L1234 558 L1075 477 L1035 454Z',null,0,black);
 inkpath('M1040 446 C1139 445 1238 462 1290 483 C1353 508 1371 546 1365.35 617 Q1364.4 628 1362 640','#f9f0e8',3.88);
 inkpath('M624 433 L653 403 Q722 337 853 327 L983 373 L977 462 L929 484 L908 477 L873 532 L804 550 L767 537 L744 535 L671 508 L632 483 L609 463 Q628 453 624 433Z',null,0,black);
 inkpath('M600 449 Q629 411 635 357 Q670 403 721 459 Q687 462 668 521 L626 566 Q691 459 611 449Z',null,0,black);
 // A sweep of the far ponytail falls behind her shoulder.
 ribbon([656,353,661,537,477,462,431+5*wind,698],32,32,842,hairInk,.29,0,.42);
 ribbon([634,382,657,460,556,438,483+13*wind,572],6.7,33,829,hairInk,.41,0,.14);
 inkpath('M626 434 Q601 579 492 611 Q588 569 615 439Z',null,0,black);
 inkpath('M651 397 C659 458 710 547 741 583 C715 536 698 535 686 450Z',null,0,black);
 inkpath('M675 419 Q683 532 739 581 Q708 548 675 419Z',null,0,'#5195a3');
 const lx=808-63*turn;
 const neck='M'+lx+' 438 C'+(lx+11)+' 498 '+(803-28*turn)+' 520 807 574 L914 523 Q878 465 882 400 L827 392Z';
 inkpath(neck,B,2.1,'#ffebe5');
 layer(()=>{clipShape(neck);inkpath('M696 419 L887 380 Q842 470 718 513Z',null,0,'#f3dcd6')});
 layer(()=>{
   clipShape('M761 561 L781 547 L796 542 L805 568 L920 516 L978 572 L951 650 L752 628Z');
   c.drawImage(img.aside,0,0)
 });
 const high='M391 -178 H1856 V518 L1580 508 Q1388 434 1248 401 L1174 382 L1050 322 L1017 298 L991 299 L946 314 L934 392 L911 419 L902 418 Q887 445 872 478 L873 461 C857 481 813 512 777 526 Q756 541 750 517 L714 498 L680 462 L672 468 L656 441 L636 457 L595 439 L425 437 Z';
 // The far lock follows the ear with a delay; its root is concealed below the red frame.
 hinge(()=>{
   ribbon([942,220,1150,285,1351,66,1666,137],34,147,483,hairInk,.21);
   ribbon([923,122,1181,323,1524,252,1681,177],5,116,535);
   ribbon([946,210,1124,566,1433,209,1787,450],61,167,577,hairInk,.41);
   ribbon([893,311,1154,336,1308,504,1752,578],9,137,540,hairInk,.13);
   ribbon([663,128,444,189,515,448,414,453],5,61,498,hairInk,.19,0,.39);
   ribbon([647,341,651,525,514,460,464,663],9,29,486,hairInk,.19,0,.36);
 },pitch-.14*(turn-Ls(846,874)));
 hinge(()=>{
   layer(()=>{clipShape(high);c.drawImage(img.reader,0,0)});
   if(n<826)layer(()=>{
     clipShape('M625 350 L710 351 L772 352 L809 340 L860 361 L837 431 L803 468 L690 422 L663 411Z');c.drawImage(img.breathe,32,0)
   });
   if(n>=826)glanceAcross();
   inkpath('M783 476.8 L794 475.5 L798 492.1 L794 493.6 L790 494.56 L787.6 494.55 L782 490 Z',null,0,'#ffece6');
   inkpath('M787.87 475.4 L789.98 475.1 Q790.42 480.51 791.07 '+(483.37+6.8*(1-ready))+' C792.5 '+(487.95+6.8*(1-ready))+' 787.8 '+(487.34+6.8*(1-ready))+' 788.49 '+(484.2+6.8*(1-ready))+'Z',null,0,'#f2131a');
   mouthcel(738,478,30,14,.12,"#ffebe5",sungShape30(),1);
   ribbon([928,87,1157,424,1352,93,1772,206],21,112,493,hairInk,.24);
   ribbon([955,150,1252,502,1425,185,1744,498],13,143,569,hairInk,.19);
   ribbon([986,161,1239,502,1398,199,1727,484],2.7,119,571);
   inkpath('M584 384 Q590 461 643 485 Q610 465 612 406 L630 413 Q619 453 641 495 Q625 490 610 441 L598 405Z',null,0,black);
   inkpath('M652 387 Q673 480 718 510 Q678 492 652 387Z M669 449 C667 510 709 529 738 578 C696 513 687 535 669 449Z',null,0,black);
   inkpath('M868 403 Q892 469 813 506 Q857 492 875 456 C877 474 856 495 845 507 Q866 500 881 463 L878 485 Q902 454 891 395Z',null,0,black);
   inkpath('M882 421 Q872 478 849 493 Q876 473 882 421Z',null,0,'#0097ac');
   ribbon([884,409,884,475,873,461,856,532],4.3,15,862,hairInk,.14,0,.29);
   ribbon([673,374,677,463,673,533,759,578],4.7,45,834,hairInk,.38,0,.28);
   ribbon([688,481,692,527,748,536,754,593],2.8,23,802,hairInk,0,0,.4);
   inkpath('M753 519 Q757 533 774 525 Q813 510 850 484 C819 510 784 526 767 530 Q756 532 753 519Z',null,0,'#21171f');
   inkpath('M577 356 Q581 439 631 482 Q582 453 577 356Z M594 413 Q610 460 648 474 Q620 475 594 413Z',null,0,black);
 });
 // The index finger keeps contact with the headset as the palm rests on the cheek.
 layer(()=>{
   c.translate(983,529);c.rotate((x-ax)/215+.004*wind);c.translate(-983,-529);
   clipShape('M856 305 L894 272 L915 272 L927 275 L956 269 L990 281 L1014 315 L1051 354 L1050 435 Q1007 491 1016 532 L971 551 L941 506 L950 462 L957 439 L934 453 L906 420 L863 398 L850 342Z');
   c.drawImage(img.reader,0,0)
 });
 layer(()=>readingSheet(take))
}
function lounge(id,ax,ay,k,x,y){
 const rt=id==='lookUp',lift=rt?1:0;
 const delay=offsetAt(613)+offsetAt(810);
 const lag=oscillate(622,72);
 layer(()=>{
  c.translate(x,y);c.scale(k,k);c.translate(-ax,-ay);
  if(real>=818&&real<878){chairActing();return}
  ribbon([942,220,1150,285,1351,66,1666,137],34,147,483,hairInk,.21);
  ribbon([923,122,1181,323,1524,252,1681,177],5,116,535);
  ribbon([946,210,1124,566,1433,209,1787,450],61,167,577,hairInk,.41);
  ribbon([893,311,1154,336,1308,504,1752,578],9,137,540,hairInk,.13);
  ribbon([663,128,444,189,515,448,414,453],5,61,498,hairInk,.19,0,.39);
  layer(()=>{
   if(rt&&!paperTransfer())clipShape('M-180 557H221V-30H1892V1209H-185Z');
   if(paperTransfer())boundPage(id,ax);else if((id==='reader'||id==='breathe')&&real<606)leafing(id);else c.drawImage(img[id],0,0);
   if(real>=606&&real<614)mouthcel(id==='turn'?704:716,id==='turn'?454:447,34,14,id==='turn'?.102:-.04,'#ffebe5',sungShape30(),1);

   if(real>=810&&real<814)mouthcel(716,447,34,13.8,-.041,'#ffebe5',sungShape30(),1)
   if(real>=814&&real<818)lastWord();
   if(rt&&dip(731,3)){
     // Two separately pegged pieces of the blink cel. The collar and hand never move.
     layer(()=>{clipShape('M763 334 Q771 305 805 303 Q838 303 860 324 Q854 344 831 355 L823 374 L790 369Z');c.drawImage(img.readShut,30.5,-4)});
     layer(()=>{clipShape('M654 366 Q685 334 714 361 L729 378 L713 401 L684 402 L670 393 L664 381 Z');c.drawImage(img.readShut,25.5,-4)});
     inkpath('M645 335 Q660 386 693 421 Q659 389 645 335Z M616 293 Q647 363 670 379 Q625 352 616 293Z',null,0,'#11151b');
   }
  });
  if(rt&&!paperTransfer())pageCorner();
  ribbon([928,87,1157,424,1352,93,1772,206],21,112,493,hairInk,.24);
  ribbon([955,150,1252,502,1425,185,1744,498],13,143,569,hairInk,.19);
  ribbon([986,161,1239,502,1398,199,1727,484],2.7,119,571);
  if(rt){
    readEye();
    // A thin detached curl in front of her ear, lagging the larger locks.
    ribbon([837,200,900,261,897,416,802,423],3.1,17,572,hairInk,.18,0,.88);
  }
  if(real>=731&&real<757){
    const fly=Lt(730,756),v=fly*(1.46-.46*fly);
    fallPetal(210+794*v,638-254*Math.sin(Math.PI*.84*v)-396*v,1.52+4.11*fly,.72-.32*fly,5.8+8.9*fly)
  }




 })
}

function enter(){
  origin(()=>onChair(4.21-1.62*e(143,150),508,333+1.34*(frame-143)));
}
function read(){
 stock();
 origin(()=>{
   scaled(1.755,54,41,()=>{letter(0,-4,-11);letter(1,-4,-31)});
   if(frame<179){
    const fall=Ls(464,474),seat=Le(460,472),tip=offsetAt(460);
    if(real<474){
     layer(()=>{c.globalAlpha=1-.84*Ls(460,471);c.translate(32-513*fall,304+97*fall);
       printWord('I’LL NEVER',0,0,366,[],{fill:B,kick:0});
       printWord('GO BACK',0,102,366,[],{fill:B,kick:0});
     });
     inkCord('M-52 516 C132 513 219 666 393 589 C555 515 477 448 437 545 C385 674 685 719 1101 470',Ls(460,474),1,3.9,raku,1368)
    }
     onChair(.355,653,407);

    const u=t(147,177);fragment(612+125*u-57*Math.sin(u*4.8),167+178*u,Math.sin(u*5)*2+u*4,.65*Math.sin(u*pi),2)
   }else{
     let s=.472;
     lounge(dip(525,5)?'breathe':'reader',1536,1024,s,1028,752);
     if(frame>=202){
       for(let j=0;j<2;j++){
        const u=clamp((frame-203-j*9)/30);
        if(u>0&&u<1)fallPetal(-43+713*u-26*j*Math.sin(2*pi*u),403-57*Math.sin(pi*u)+37*Math.sin(u*7+j)+96*u-(j-1)*73*u,-.57+u*(4.14+j),(.268+.055*j)*Math.sin(pi*u)**.72,8.27*u+j*1.93)
       }
     }
   }
 });
}

function fold(){
 stock();const n=real;
 if(n<550){temp(150+(n-460),read);return}
  if(n>=738&&n<786){ origin(()=>overLeaf()); return }
  origin(()=>{
   if(n<668){
     textline('a2',42,72,1.234,0);textline('a3',42,154,1.234,0);
     const k=.578;
     const act=n<599?'reader':n<606?'breathe':n<610?'turn':n<614?'curl':'lookUp';
     const peg={reader:776,breathe:776,turn:744,curl:745,lookUp:778}[act];
     lounge(act,peg,1024,k,678,758);
     if(n<614){
       const f=Lt(554,612);
       if(f>0&&f<1)fallPetal(-39+813*f+72*Math.sin(2*pi*f),373+67*Math.sin(5*pi*f-.74)+73*f*f,-.36+f*7.14,.349*Math.sin(f*pi)**.67,9.21*f+.26);
     }else{
       for(let i=0;i<3;i++){
         const u=Lt(614+6*i,648+i*8);
         if(u>0&&u<1){
           // At the turned corner the updraft rolls one petal back on itself.
           const x=[-46+961*u,472-370*Math.sin(u*pi)+240*u*u,48+727*u][i];
           const y=[404-91*Math.sin(u*pi)+34*Math.sin(u*pi*3)-104*u,368+118*Math.sin(2*pi*u)-17*u,523-109*Math.sin(pi*u)+54*u+23*Math.sin(3*pi*u)][i];
           fallPetal(x,y,i+6.24*u+(i===1?2.57*u:0),(.279+.04*i)*Math.sin(pi*u)**.72,7.47*u+i*1.7)
         }
       }
     }
   }else if(n<757){

     // Two verbs, two exposures. Keep both rows on exactly the same plate over the cut.
     textline('a4',35,67,.971,0);textline('a5',35,131,.971,0);
     if(n<738) gripInsert();
     else {
       layer(()=>{c.translate(793,376); lounge('lookUp',761,365,.95,0,0)});
     }





   }else{
     const down=Ls(757,825);
     textline('a6',47,62,1.442,0);textline('a7',47,143,1.442,0);
     const act=n<810?'lookUp':n<814?'curl':n<818?'turn':'reader';
     const peg={reader:776,breathe:744,turn:744,curl:745,lookUp:778}[act];
     lounge(act,peg,1024,.548,665,762);
     if(n>=777){
       const u=Lt(777,853);
       if(u<1){
         const early=Lt(777,811),late=Lt(811,853);
         const x=745-434*(1-(1-early)**1.53)-59*late+660*late*late;
         const y=408+73*early+57*Math.sin(early*2*pi)-48*late+246*late*late-56*Math.sin(late*2*pi);
         fallPetal(x,y,6.8*early-.72-5.7*late,.366*Math.sin(pi*u)**.84,8.45*u+2*late)
       }
     }
   }
 })
}
function quiet(){
 stock();const n=real;
 origin(()=>{
   const a=.52;
   const breath=Ls(917,928)-Ls(929,941),end=Ls(971,982);
   const eye=n<880||dip(923,8)||n>=978?'intake':n<884||dip(921,2)||dip(931,2)||n>=976?'shut':'whisper';
    const x=550,y=450;
    windPeg(eye,375,907,.627,669,640,.022*breath-.024*end,behindWhisper,whisperFace);

   // Balloon on the left. Keep the two handwritten columns as actual ink.
   const mouthY=y-4;
   layer(()=>{
    c.translate(48,22);c.translate(405,406);let j=1-.143*(1-Le(878,883));c.scale(j,j);c.translate(-405,-406);
    c.beginPath();c.moveTo(43,73);c.bezierCurveTo(119,-12,154,60,235,37);
    c.bezierCurveTo(332,10,388,21,365,117);
    c.bezierCurveTo(336,235,424,220,375,293);
    c.bezierCurveTo(341,347,364,392,405,406);
    c.quadraticCurveTo(378,416,354,413);c.bezierCurveTo(317,424,395,485,357,534);
    c.bezierCurveTo(316,583,387,681,244,635);
    c.bezierCurveTo(172,611,130,706,60,640);
    c.bezierCurveTo(-5,572,65,528,18,441);c.bezierCurveTo(-22,369,59,340,15,275);
    c.bezierCurveTo(-10,230,73,194,44,127);c.quadraticCurveTo(30,94,43,73);c.closePath();
    c.fillStyle=P;c.fill();c.lineWidth=2.9;c.strokeStyle=B;c.stroke();
    textline('a8',240,348,1.159);textline('a9',139,353,1.159);
   })
 })
}
function stem(px,py,mag,angle,L=2640){
 layer(()=>{
  c.translate(px,py);c.rotate(angle);c.scale(mag,mag);c.translate(-489,-248);
  poly([[485,520],[504,524],[507,970],[503,1446],[506,L-100],[488,L],[491,L-930],[488,1130]],B);
  for(let j=0;j<5;j++){
    const y=647+362*j;
    if(y>L-76)break;
    let d=(j%2?-1:1);poly([[497,y],[497+52*d,y-22],[497+4*d,y+47]],B);
  }
  c.drawImage(img.rose,0,0,1024,556,0,0,1024,556);
 })
}
function gust(){
 stock(); const n=real;
 origin(()=>{
   const blow=Le(1027,1035),rise=Le(980,988);
   // Hero cut, angled by the lower edge of the type.
   if(n<1068){
   const k=.817;
    layer(()=>{
      let k1=printed['a10 a11'],j=sung('a10'),h=sung('a11');
      if(j>0){const w=k1.cuts[j];c.drawImage(k1.field,0,0,w,k1.h,39,38,1.314*w,1.314*k1.h)}
      if(h>0){const w=k1.cuts[8+h]-k1.cuts[8];c.drawImage(k1.field,k1.cuts[8],0,w,k1.h,39,133,1.314*w,1.314*k1.h)}
    });
    const braced=Ls(1021,1029)-Ls(1032,1041),react=offsetAt(1033);
    const id=dip(1027,6)?'tuck':'wake';
     const lean=-.011*rise-.048*braced+.024*react;
     windPeg(id,541,750,k,828,626,lean,gustPlume,wakeFace);


    if(n>=1025){
      let u=Le(1025,1032);
      stem(1216-958*u-21*Ls(1032,1068),640-121*u,.46,-1.433+.019*u,2790);
      for(let i=0;i<8;i++){
       let v=Lt(1029+Math.floor(i*.72),1060+i*4);
       if(v>0&&v<1)fragment(243-v*(143+157*r(i)),486-v*(211+265*r(i+7))+246*v*v,pi*(r(i+3)+1.14*v),(.24+r(i+2)*.73)*Math.sin(v*pi),2);
      }
    }
   }else if(n<1075)justBeforeBlack(n);
   else color(B,-100,-100,1800,1400);
 })
}
// Tight exposure for the seven frames before the first refrain.  Eyelid and pupil
// have their own drawing, with the corner and crease registered to the wider cel.
function justBeforeBlack(n){
 if(n>=1072){layer(()=>{c.scale(1016/1536,1016/1536);cyanCut('gust')});return}
 const far=true;
 layer(()=>{
  c.translate(far?550:504,far?356:364);
  const k=far?2.42:4.65;
  c.scale(k,k);c.translate(far?-537:-535,far?-447:-449);
  c.drawImage(img.wake,0,0);
  const lash='#111017',blot='#0b1019';
  const h=Ls(1067,1075);
  // replace the old aperture but keep individual lines of the fringe
  layer(()=>{
    c.filter='blur(3.1px)';
    inkpath('M438 454 C452 433 513 426 542 411 L557 423 Q557 445 533 455 L530 460 Q523 469 533 493 L534 504 L523 503 L513 476 Q513 466 490 472 Q454 477 438 462Z',null,0,'#ffe9df')
  });
  inkpath('M440 452 Q473 437 530 422 L550 417 L554 431 Q552 442 542 449 L530 462 Q526 469 531 493 L533 502 L524 501 L516 476 Q512 469 487 474 L457 469 L439 462Z',null,0,'#ffe9df');
  inkpath('M464 467 Q494 465 510 465 Q526 461 532 454 L541 447 L550 432 L552 422 L480 440Z',null,0,'#fff8f1');
  const eye='M446 464 C482 443 509 436 544 427 C539 446 523 461 505 463 Q486 465 458 467Z';
  layer(()=>{
   clipShape(eye);
   inkpath('M430 464Q527 413 561 425L545 430L541 444Q538 428 458 466Z',null,0,'#e9e3e3');
   let x=510.2-4.41*h,y=437.8;
   c.translate(x,y);c.rotate(-.1);
   function ring(x,y,w,h,tint){
     c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fillStyle=tint;c.fill();
   }
   ring(0,0,22.9,21.8,blot);ring(-.32,.41,20.9,20.2,'#00b7c9');
   layer(()=>{
     c.clip();inkpath('M-21 13Q-7 -3 -3 10Q7 15 17 6L19 -27H-26Z',null,0,'#008d9a')
   });
   layer(()=>{
   c.clip();inkpath('M-26 8 Q-6 5 22 -9 L24 -23 H-24Z',null,0,'#016c7b');
   inkpath('M-18 15 Q-1 12 18 10 Q6 15 -19 18Z',null,0,'#34ebef');
   inkpath('M-19 7 L-11 9 L-20 8Z M-16 11 L-6 10 L-22 13Z M8 6 L19 3 L19 4Z M8 8 L17 8 L19 9Z',null,0,'#142127');
   ring(.16,2.7,3.24,6.7,blot);inkpath('M6 3 L19 -3 L17 0Z',null,0,'#fff8ef');
   ring(-8,7.1,1.27,.8,'#fff6ed');
 });
   inkpath('M-14 12L-15 14L-10 17Z M11 12L16 8L15 13Z',null,0,'#62d5dd');
   inkpath('M-7 1L-2 .4L-2 2L-6 3Z',null,0,'#aee6e4');
  });
  inkpath('M465 468 C496 464 508 463 519 459 Q532 456 545 436 Q533 465 503 464.8 Q490 466.1 465 468Z',null,0,lash);
  inkpath('M504 465 C514 462 539 454 552 425 C548 443 534 451 530 457 C527 460 526.2 464 526.75 469 C527.51 483 529.3 491 530 505.4 Q531.5 536 530.92 560 Q530.23 544 528.89 523 Q528.44 510 527.3 504 Q526.1 494 524.15 479 C522.9 463 519 465.3 504 465Z',null,0,'#ee1f21');
  inkpath('M441 451 C460 432 516 423 544 412 Q539 412 501 425 Q454 436 441 451Z',null,0,'#47323d');
  inkpath('M435 464 Q450 457 455 449 C478 441 515 427 550 414 L557 415 L549 428.5 C528 433.3 462 452.5 441 466 L450 460Z',null,0,lash);
  inkpath('M452 452Q447 454 439 456L450.5 450.5L442 450L466 444Q457 445 451 445L477 440L463 438L480 440Z M516 427Q521 425 524 417L522 423Q532 421 539 415Q534 422 530 425Z',null,0,lash);
  inkpath('M455 453Q442 466 439 470L457 455Q452 463 452 465L469 455L464 461L480 450L478 454L491 446L490 450L500 442Z',null,0,'#19161e');
  inkpath('M505 464L495 468L501 464Z M495 465L487 468L491 465Z M484 466L475 469L479 465Z',null,0,'#2b2128');
  for(let [x,y,dx,dy] of [[510,462,-4,2],[529,452.7,10,2],[533,449,7,.9],[537.5,445,8,-2],[540.5,441.5,8,-1.7],[544,437.4,6,-.5],[548,430.8,7,.4]]){
     inkpath('M'+x+' '+(y-.68)+' Q'+(x+dx*.58)+' '+(y+dy*.2-1.12)+' '+(x+dx)+' '+(y+dy)+'Q'+(x+dx*.64)+' '+(y+dy*.18-.42)+' '+x+' '+(y+.38)+'Z',null,0,lash)
  }
  layer(()=>{
    clipShape('M496 523C524 522 554 506 566 480L571 481L568 493Q543 531 496 527Z');
    c.drawImage(img.wake,0,0)
  });
  // At this distance the eye and the original fringe need the same ink spread.
  const copy=surface(cvs);
  layer(()=>{
    c.resetTransform();
    c.filter=far?'blur(.78px)':'blur(2.14px)';
    c.drawImage(copy,0,0)
  });

 });
}


function upright(){printMode="letter";
 p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,SW,SH);
 const k=1.72,ox=23,oy=37;
 p.setTransform(k*1.5,0,0,k*1.5,(ox-819*k)*1.5,(oy-24*k)*1.5);
 for(let n=2;n<=4;n++){
  const {can,x,y,w,h}=ink[n];const i=on(n);if(!i)continue;
  const height=i<lines[n].s.length?reveal[n][i]:h;
  p.drawImage(can,0,0,w,height,x,y,w,height);
 }
}
// A loose left strand moves in counterpoint with the hand, which has its own wrist joint.
function chorus(){
 stock();upright();
 if(frame<316){
   const first=false,k=1.059;
   const x=211,y=1059-1024*k;


  layer(()=>{
    const hush=Ls(1123,1134),rest=Ls(1135,1142),ver=load34(1093,16);
    const down=real>=1127;
    c.translate(x,y);c.scale(k,k);
    c.translate(810,877);
    c.rotate(-.027*ver+.027*hush-.021*rest);
    c.translate(-810,-877);


    c.drawImage(real>=1130?img.weep:down?img.tear:img.still,0,0);
    if(!down)color(Y,113,603,187,133);
    if(!first){
      // Continue both contour strokes into the falling tail past the edge of the drawing.
      const j=real>=1127&&real<1130?4:0;
      inkpath('M2 '+(915+j)+' Q-25 952 -51 981 Q-27 964 2 '+(924+2*j)+'Z',null,0,hairInk);
      inkpath('M3 '+(956+j)+' Q-21 988 -67 1092 L18 1109 L11 976 Z',null,0,hairInk)
    }
    ribbon([549,594,526,831,41,675,-188,1052],37,128,1106,hairInk,.18);
    ribbon([531,616,459,788,102,662,-131,970],4,112,1108);
    ribbon([507,218,294,205,225,457,304,569],3.3,65,1084,hairInk,.12,0,-.46);
    ribbon([513,547,433,657,516,661,333,724],3,51,1072,hairInk,.18);
    ribbon([1224,401,1321,520,1443,191,1532,201],27,137,1076,hairInk,.25);
    if(down){
      const v=vowel('call');
      if(real>=1130&&v!==4)mouthcel(807,683,70,34,.06,'#ffebe1',v)
    }else mouthcel(811,671,56,26,.039,'#ffefe5',vowel('call'));
  });
  const u=Ls(1080,1141);

 }else{
  const n=real,t=Le(1141,1148),rv=offsetAt(1142),lift=Le(1141,1155);
    const k=1.115;
  layer(()=>{
      c.translate(350,548);c.scale(k,k);c.translate(0,-516);
    const falter=Ls(1151,1156)-Ls(1166,1175),tired=Ls(1158,1177);
    layer(()=>{
     c.translate(850,674+10*tired+6*falter);c.rotate(-.028*falter-.035*tired);c.translate(-850,-674);
     c.drawImage(img.unmask,0,0);
     if(real>=1154&&real<1163||n>=1176){
       layer(()=>{
         clipShape('M386 494 L425 493 L523 514 L526 411 L709 412 L729 459 L709 501 L669 551 L586 546 L523 537 L523 609 L450 610 L390 543Z');
         c.drawImage(img.closeMask,0,0);
         inkpath('M458 584Q482 577 492 569L496.8 578.5Q484 589.2 465 591.2Z M603 520Q651 510 673.5 494L669.4 507.7 Q649 521 606 525.7Z',null,0,'#10131b')
       });
     }
     mouthcel(591,704,46,19,-.084,'#ffefe7',vowel('call'));
    });
    // Preserve the original chin and the tips of the fringe next to her hand.
    const plane='M0 686 L322 686 L396 772 L412 886 L563 916 V1070 H-23 V685 Z';
    inkpath(plane,null,0,Y);
    layer(()=>{
      c.translate(285+16*rv+29*(1-lift)+23*falter,958+133*(1-lift)-12*rv-17*falter+116*Ls(1166,1181));
      c.rotate(-.053-.161*(1-lift)+.059*rv+.175*Ls(1164,1181));c.translate(-281,-955);
      clipShape(plane);c.drawImage(dip(1154,18)?img.squeeze:img.unmask,0,0)
    });
    ribbon([947,384,1120,617,1394,224,1879,218],45,188,1134,hairInk,.29);
    ribbon([912,558,1113,862,1410,529,1804,444],14,161,1155,hairInk,.37);
    ribbon([899,593,1037,754,1334,687,1469,486],4,134,1136);
    ribbon([513,259,217,248,210,411,129,420],3,49,1137,hairInk,.16,0,.79);
  })
 }
}

// The string, face, tail of the balloon and ink all share one moving anchor.
// The visible tip is evaluated in the space of the paper at every exposure.
function reply(full=false,inside=0){
 const seconds=(frame-354-(frame>=410?4:0))/30, a=-.213*Math.cos(seconds*5.04+.22)*Math.exp(-.435*seconds)+.006;
 const px=726-4*inside,py=-4,L=313+337*inside,s=.273*(1+.52*inside);
 const cos=Math.cos(a),sin=Math.sin(a),ax=px-L*sin,ay=py+L*cos;
 const angular=a-.034;
 const local=(x,y)=>[ax+Math.cos(angular)*x-Math.sin(angular)*y,ay+Math.sin(angular)*x+Math.cos(angular)*y];
 // Offset upper left. The writing is a single hand-lettered strip.
 const yaw=.075*a;
 const cx=354-(105+32*inside)*sin,cy=158+317*inside+(cos-1)*145;
 const reach=1+.52*inside,[targetX,targetY]=redAct?local(-7,176*reach):local(-6,145*reach);
 const fromX=cx+184,fromY=cy+62;
 const dist=Math.hypot(targetX-fromX,targetY-fromY),uz=(targetX-fromX)/dist,vz=(targetY-fromY)/dist;
 // Physical contact measurement in cel space. Leave a small breath of paper.
 const object=redAct?'shard':'paperMask';
 if(!reply[object]){const im=surface(img[object]);reply[object]={data:Buffer.from(im.data()),w:im.width,h:im.height}}
 const A=reply[object],mag=redAct?.405*reach:s;let edge=dist;
 for(let v=dist;v>0;v--){
    const rx=fromX+uz*v-ax,ry=fromY+vz*v-ay;
    const x0=Math.round((Math.cos(angular)*rx+Math.sin(angular)*ry)/mag+(redAct?356:555));
    const y0=Math.round((-Math.sin(angular)*rx+Math.cos(angular)*ry)/mag+(redAct?167:126));
    if(x0<0||x0>=A.w||y0<0||y0>=A.h||A.data[4*(x0+A.w*y0)+3]<96){edge=v;break}
 }
 const margin=24*reach,xTip=fromX+uz*(edge-margin),yTip=fromY+vz*(edge-margin);
 const tx=(xTip-cx)*Math.cos(yaw)+(yTip-cy)*Math.sin(yaw);
 const ty=(yTip-cy)*Math.cos(yaw)-(xTip-cx)*Math.sin(yaw);
 layer(()=>{
  c.translate(px,py);c.rotate(a);
  c.lineCap='round';const threadColor=redAct?B:'#ed1824';
  poly([[0,-270],[0,L+3]],null,threadColor,3.4+3.7*inside);
  if(redAct)prop('shard',356,167,.405*(1+.52*inside),0,L,-.034);
  else prop('paperMask',555,126,s,0,L,-.034);
  c.translate(0,L);c.scale(s/.263,s/.263);
  c.lineCap='round';poly([[0,-9],[0,0],[3,1],[0,-4]],null,threadColor,3.9);
  c.strokeStyle=threadColor;c.lineWidth=2.1;c.beginPath();c.moveTo(-1,-2);c.quadraticCurveTo(-14,8,-11,27);c.stroke()
 });
 layer(()=>{
   c.translate(cx,cy);c.rotate(yaw);
   c.beginPath();c.moveTo(-303,3);
   c.bezierCurveTo(-276,-86,-197,-55,-160,-64);
   c.bezierCurveTo(-97,-82,-49,-47,21,-68);
   c.bezierCurveTo(78,-85,114,-47,182,-70);
   c.bezierCurveTo(277,-101,339,-47,294,24);
   c.bezierCurveTo(279,47,251,52,230,52);
   c.bezierCurveTo(211,52,213,53,217,64);
   c.bezierCurveTo(217,78,tx-.46*(tx-179),ty-.46*(ty-61),tx,ty);
   c.bezierCurveTo(tx-.62*(tx-119),ty-.37*(ty-60),171,100,156,71);
   c.bezierCurveTo(149,54,132,58,100,61);
   c.bezierCurveTo(12,78,2,48,-70,58);
   c.bezierCurveTo(-174,77,-337,110,-303,3);
   c.closePath();c.fillStyle=P;c.strokeStyle=B;c.lineWidth=2.8;c.lineJoin='round';c.fill();c.stroke();
   c.scale(.822,.822);c.translate(-530,-126);letter(5,0,0,full)
 });
}
function duo(){stock();origin(()=>reply())}

function duo(){stock();origin(()=>reply())}


const frame5=new Path2D('M -180 -259 Q -177 -299 -133 -301 Q -38 -306 131 -295 Q 173 -291 177 -250 Q 184 37 177 261 Q 175 294 134 296 Q -29 303 -119 296 Q -176 294 -179 248 Z');
const glass5=new Path2D('M -154 -225 Q -154 -254 -132 -253 Q -45 -259 123 -250 Q 154 -251 153 -221 Q 157 22 152 205 Q 153 224 131 224 Q -8 229 -129 225 Q -150 225 -151 194 Z');
const scratch5=[
 [[-18,-38],[-57,-39],[-81,-56],[-95,-56],[-120,-70],[-164,-83]],
 [[-18,-38],[-21,-57],[-45,-89],[-46,-109],[-70,-136],[-82,-196],[-109,-268]],
 [[-18,-38],[2,-39],[25,-58],[42,-57],[89,-88],[116,-98],[180,-154]],
 [[-18,-38],[10,-25],[67,41],[81,47],[96,84],[114,103],[161,166]],
 [[-18,-38],[-21,12],[-31,36],[-25,78],[-40,119],[-37,138],[-73,250]],
 [[-18,-38],[-45,4],[-79,13],[-96,37],[-107,36],[-173,90]],
 [[67,41],[73,75],[69,93],[81,116]], [[-45,-89],[-31,-109],[-24,-136],[-11,-142]],[[42,-57],[65,-49],[79,-56],[113,-47]]
];
function phoneFace(){
 stock();
 origin(()=>{
  if(frame<=412){reply(true);return}
  // Original bottom baseline, scaled as one row.
  scaled(1.327,509,655,()=>{letter(6);letter(7)});
  const lens=t(412,420.4);
  let cut=1-smo(lens+.982*lens*(1-lens)**2),u=e(415,422),release=e(435,444);
  const camera=.962+(1/.302-.962)*cut;
  layer(()=>{
    const shudder=offsetAt(redAct?3623:1257)+1.38*offsetAt(redAct?3640:1274);
       const hit=hit34(redAct?3623:1257,7)+.66*hit34(redAct?3640:1274,6);
       c.translate(502+7.93*cut+6*u+152*Math.sin((1-cut)*pi)*cut**1.43,321-16*u+cut*483.635);
       c.scale(camera,camera);
       c.rotate(-.092*(1-cut)+.046*u);
       c.translate(36,99);c.rotate(.031*shudder-.022*hit);c.translate(-36,-99);


    c.lineJoin='round';c.lineCap='round';c.fillStyle=B;
    layer(()=>{c.translate(7,1);c.fill(frame5)});
    c.fillStyle=P;c.strokeStyle=B;c.lineWidth=5;
    c.fill(frame5);c.stroke(frame5);
    c.beginPath();c.ellipse(2,261,18.1,17.3,.24,0,pi*2);c.lineWidth=3.6;c.stroke();
    poly([[-33,-272],[-22,-276],[31,-275],[35,-272],[20,-270],[-29,-269]],B);
    layer(()=>{
      c.clip(glass5);c.fillStyle=redAct?rub:Y;c.fillRect(-187,-320,395,660);
      layer(()=>{c.translate(-154,-243);c.scale(.302,.302);reply(true,1-cut)});
      if(frame>=449){
       let flash=t(449,463);
       layer(()=>{c.globalAlpha=.18;const x=-320+540*flash;poly([[x,-310],[x+89,-310],[x+256,240],[x+172,240]],P)})
      }
      if(frame>=435)layer(()=>{c.translate(36,99);
       let k=e(435,443);c.lineJoin='round';c.lineCap='round';
       for(const [index,pts] of scratch5.entries()){
        let key=pts.map(([x,y])=>[pts[0][0]+(x-pts[0][0])*k,pts[0][1]+(y-pts[0][1])*k]);
        if(index>5&&k<.89)continue;
        poly(key,null,B,index<6?4.1:2.2);poly(key,null,P,index<6?1.85:1.1)
       }
       poly([[-32,-44],[-20,-61],[-14,-45],[5,-37],[-18,-21]],P,B,1.8)
      });
      if(frame>=451){
        let key=0;
        for(const pts of [[[53,-274],[84,-215],[123,-272]],[[-172,-156],[-120,-108],[-173,-63]],[[169,-57],[126,-9],[171,34]],[[-175,128],[-118,148],[-91,235],[-169,235]],[[88,246],[102,199],[168,145],[172,242]]]){
          let s=e(451+(key++%3),455+(key%3)*.5);
          if(s>.02)poly(pts.map(([x,y])=>[pts[0][0]+(x-pts[0][0])*s,pts[0][1]+(y-pts[0][1])*s]),P,B,2.9)
        }
      }
    });
    if(frame>=452)splinters(452,465,18,68,-1.8,17,458)
    c.lineWidth=4;c.strokeStyle=B;c.stroke(glass5);
  });
 });
}



function meetTheHouse(){
 const sweep=Le(3939,3947);
 layer(()=>{
   const x=1182*sweep-18;
   c.clip(new Path2D('M-20 54 Q403 71 628 26 L1057 45 L1070 463 Q884 448 719 494 L730 478 Q335 484 -61 520Z'));
   c.clip(new Path2D('M-55 -30 L'+x+' -30 l-75 275 51 -69 -128 451H-84Z'));
   c.translate(-43,-76);
   c.scale(.73,.73);crimsonCut();
 });








}
// Each column uses the typeface's native Japanese 'vert' substitutions.
const jpColumn=type.columns;
function linePass(k,x,y){
 const names=k.split(' ');
 const d=jpColumn[names.map(q=>score[q].s).join('')];
 const n=names.reduce((j,q)=>j+sung(q),0);
 if(n<1)return;
 if(printMode!=='cutout')matte('cutout');
 if(!d.form)d.form=new Path2D(d.path);
 p.save();p.translate(x,y);p.scale(.067,.071);
 p.translate(-500,0);
 p.beginPath();p.rect(-100,-32,1200,d.advance[n]+33);p.clip();
 p.fillStyle='#fff';p.fill(d.form);p.restore();
}
function fleck(x,y,rx,ry,pigment,angle=0){
 layer(()=>{c.translate(x,y);c.rotate(angle);c.beginPath();c.moveTo(-rx,0);
 c.bezierCurveTo(-rx*.42,-ry*1.27,rx*1.08,-ry*1.09,rx*.98,ry*.06);
 c.bezierCurveTo(rx*.61,ry*1.34,-rx*1.22,ry*.88,-rx,0);c.fillStyle=pigment;c.fill()})
}
function puff(x,y,t,s){
 if(t<=0||t>=1)return;
 layer(()=>{
  const m=s*Math.min(1,4*t,(1-t)*4);
  c.translate(x+20*t,y-95*t);c.scale(m,m);c.rotate(-.3+.47*t);
  c.beginPath();c.moveTo(-59,65);c.lineTo(-25,20);
  c.bezierCurveTo(-81,32,-75,-44,-18,-30);c.bezierCurveTo(-1,-86,42,-62,40,-28);
  c.bezierCurveTo(85,-13,58,45,25,27);c.bezierCurveTo(8,56,-6,44,-7,34);
  c.closePath();c.lineWidth=3.3;c.fillStyle=P;c.strokeStyle=B;c.fill();c.stroke()
 })
}
let throneSupport;
function chairFoot(a){
 if(!throneSupport){
   const width=img.throne.width,data=img.throne.data();throneSupport=[];
   for(let y=0;y<img.throne.height;y++){
     for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>128){throneSupport.push([x-293,y-870]);break}
     for(let x=width-1;x>=0;x--)if(data[(y*width+x)*4+3]>128){throneSupport.push([x-293,y-870]);break}
   }
 }
 let mx=-1e6,s=Math.sin(a),k=Math.cos(a);for(let [x,y] of throneSupport)mx=Math.max(mx,x*s+y*k);
 return mx
}
const rollLength=new Map();
// For the support function h(a), x of a rolling pivot obeys dx/da=h(a).
// Integrate in local drawing coordinates so the foot stays down right up to handoff.
function rolledChair(a){
 const key=a.toFixed(7);
 if(rollLength.has(key))return rollLength.get(key);
 const count=1+Math.floor(Math.abs(a)*55);
 let dx=0;for(let i=0;i<count;i++)dx+=chairFoot((i+.5)*a/count);
 dx*=a/count;rollLength.set(key,dx);return dx
}
function revolt(t0,k){
 stock();
 const hit=t0+43,n=real-hit,eject=Ls(hit-6,hit),pull=k==='r'?Ls(hit+5,hit+16):Ls(hit+3,hit+15);
 const roll=Lt(hit,hit+32),v=k==='r'?roll*(.72+.28*roll)-.063*Math.sin(pi*roll)**2:roll,Q=Math.max(0,n-38);

 origin(()=>{
   c.save();
   if(k==='r'){
     const anticipate=Ls(hit-10,hit-3),spring=offsetAt(hit),push=Ls(hit-4,hit+4)-Ls(hit+9,hit+28),hold=Ls(hit+31,hit+44);
     const zoom=1+.055*hit34(hit-2,12);
   c.translate(619+61*Ls(hit+19,hit+38),592);c.scale(zoom,zoom);c.translate(-581,-592);
   }
   const settling=offsetAt(t0),top=0,wait=1-Ls(hit-19,hit);
   // Solve the lowest point of the actual inked contour at the current rotation.
   // First the left front foot stays planted, then the armrest and finally the back.
   const land=Lt(hit+32,hit+38);
   const angle= -1.432*(.73*v-.21*v*v+.48*v*v*v)-.254*(.603*land+.397*land*land)+
         (Q>0?.061*Math.sin(Q*.485)*Math.exp(-Q*.188):0)
         +0;
   const kChair=k==='r'?.514:.48;
   const skid=k==='r'?32*(1-(1-Lt(hit+32,hit+56))**2):0;
   const cx=554+kChair*rolledChair(angle)+24*top-skid;
   const corridor=592;
   const cy=corridor-chairFoot(angle)*kChair;
   prop('throne',293,870,kChair,cx,cy,angle);
   if(n>=-6&&n<17){
     prop('kick',235,391,.364,1168-475*eject+553*pull+(k==='r'?16:0)-29*Ls(hit,hit+4),529-114*eject+129*pull-15*Ls(hit,hit+6),.08+.43*pull-.087*eject);
   }
   if(n>=32){
    for(let i=0;i<4;i++){
     const u=Lt(hit+32+i,hit+45+4*i),h=3+4*r(41+i);
     if(u<1&&u>0)fleck(302+u*(117+41*i),590-(46+i*19)*Math.sin(pi*u),h*(1-u),h*.82*(1-u),i===1?P:B,i+u);
    }
    puff(299,604,Lt(hit+32,hit+42),.392);
    for(let i=0;i<6;i++){
      const t=Lt(hit+38,hit+45+2*i);
      if(t>0&&t<1)fleck(98+t*(i%2?-1:1)*(19+76*r(i+37)),592-(17+33*r(i+74))*Math.sin(pi*t),(6+13*r(i))*(1-t),3.7*(1-t),i%2?P:B,(1-t)*(i%2?-1:1));
    }
   }
   if(n<4){
    const p=Lt(t0-6,hit+4);
    fallPetal(104+240*p+37*Math.cos(8*p),-65+793*p+26*Math.sin(p*12),p*4.3,.84,p*12)
   }
   if(n>=0){
     for(let j=0;j<8;j++){
       const u=Lt(hit,hit+9+4*r(j));
       if(u<1){
         const theta=-1.84+j*.27;
         const len=(58+139*r(j+5))*E(u),sz=30*(1-u);
         layer(()=>{c.translate(650+len*Math.cos(theta),337+len*Math.sin(theta));c.rotate(theta);poly([[-sz,0],[sz,-6],[sz+15*sz/30,1],[0,4]],B)})
       }
     }
     puff(636,341,Lt(hit,hit+13),.731);
     const path=Lt(hit+3,hit+48);
     if(path>0&&path<1)fallPetal(549-596*path,347-212*Math.sin(pi*path)+96*path,5*path,.74*Math.sin(pi*path),8*path);
   }
   c.restore();
   linePass(k+'6 '+k+'7',945,35);linePass(k+'8',866,35);linePass(k+'9 '+k+'10',785,35);
 });
}
const soulOuter=new Path2D('M-2 -70 C66 -164 161 -117 139 -22 C126 32 54 72 6 126 Q-1 131 -7 123 C-52 67 -129 26 -141 -39 C-154 -120 -58 -151 -2 -70 Z');
const soulInner=new Path2D('M-2 -47 C49 -118 126 -109 122 -43 C117 20 46 57 1 103 C-69 36 -140 0 -119 -66 C-101 -109 -42 -105 -2 -47Z');
const angles=[-.91,-.43,-.19,.46,1.11,1.73,2.05,2.39,3.16,3.87,4.34,4.87,5.315];
function heartAt(x,y,factor,frame0,endPop){
 let p=Lt(endPop-10,endPop),scale=factor*(1+.105*Math.pow(Math.max(0,oscillate(frame0,90/7,1)),3))*(1+.11*Ls(endPop-18,endPop-12));
 const magenta=redAct?'#f27ae4':'#f6489a',pink=redAct?'#ff94d1':'#ff85bb';
 const print=()=>{
   c.fillStyle=magenta;c.fill(soulOuter);c.fillStyle=pink;c.fill(soulInner);
   c.lineJoin='round';c.strokeStyle=magenta;c.lineWidth=5;
   layer(()=>{c.scale(.878,.873);c.stroke(soulInner)});
   // Dry-brush striations are fixed on the heart as it expands and shatters.
   layer(()=>{
     c.clip(soulOuter);c.globalAlpha=.12;
     for(let j=0;j<116;j++){
       let x0=r(j+68)*285-145,y0=r(j+120)*240-116;
       poly([[x0,y0],[x0-4-21*r(j),y0+12]],null,j%3?'#c94288':'#ffe9b2',1+4*r(j+23));
     }
   })
 }
 layer(()=>{
   c.translate(x,y);c.scale(scale,scale);c.rotate(-.043);
   if(p===0){print();return}
   for(let i=0;i<12;i++)layer(()=>{
     const a=angles[i],b=angles[i+1],m=(a+b)/2,len=(89+220*r(i+14))*p;
     c.translate(len*Math.cos(m),len*Math.sin(m)+43*p*p);c.rotate((r(i+20)-.5)*p*1.15);
     c.scale(1-p,1-p);poly([[0,0],[255*Math.cos(a),255*Math.sin(a)],[255*Math.cos(b),255*Math.sin(b)]]);c.closePath();c.clip();print()
   });
 });
}
function redSeed(x,y,rad,blink=1,stretch=1){
 layer(()=>{
   c.translate(x,y);c.rotate(-.18);c.scale(rad,rad*stretch);
   c.beginPath();c.moveTo(-1,.05);
   c.bezierCurveTo(-1.02,-.54,-.54,-1.03,.07,-1);c.bezierCurveTo(.61,-.96,1,-.56,.99,.02);
   c.bezierCurveTo(.93,.62,.56,1,-.04,1);c.bezierCurveTo(-.55,1.04,-1,.61,-1,.05);
   c.fillStyle='#fa1823';c.fill();
   if(blink>.02){
    c.beginPath();c.arc(0,0,1.023,-.06,pi*1.34);c.lineWidth=.118*blink;c.strokeStyle='#701629';c.stroke();
    c.beginPath();c.arc(-.31,-.47,.149*blink,0,2*pi);c.fillStyle=P;c.fill();
   }
 });
}
function heartbeat(x,y,start,end){
 const clocks=[0,26,51,77];
 for(let h=0;h<clocks.length;h++){
  const at=start+clocks[h],f=Lt(at,Math.min(at+26,end));
  if(f<=0||f>=1)continue;
  const sc=1.12+.57*E(f),w=1+6*(1-f);
  const pigment=redAct?(h%2?'#ffaad8':'#ffc1c1'):(h%2?'#fa8d61':'#ff9359');
  layer(()=>{
    c.translate(x,y);c.scale(sc,sc);
    c.setLineDash([134,12,232,40,196,32,153,22]);c.lineDashOffset=76*f;
    c.globalAlpha=.79*(1-f)**1.4;
    inkpath(soulOuter,pigment,w);
  });
  for(let i=0;i<7;i++){
   let s=clamp((f-.22*r(i+31))*1.25);if(s<=0||s>=1)continue;
   const a=i*.944+h*.34,rad=156+164*(1-(1-s)**2);
   const size=(.71+1.2*r(i+38))*Math.sin(pi*s);
   const px=x+rad*Math.cos(a),py=y+.81*rad*Math.sin(a)+91*s*s;
   fleck(px,py,2*size,7*size,pigment,a-pi*.5+.28*s)
  }
 }
}
function desire(k){
 const end=score[k+14].end;
 stock();origin(()=>{
   const beginning=score[k+11].at[0],s1=Lt(beginning-2,beginning+5);
   heartbeat(506,337,beginning,end);
   heartAt(506,341,1.14*(.77+.23*E(s1)),beginning,end);
   textline(k+'11 '+k+'12',508,401,1.76);
   textline(k+'13',508,401,1.76);
   textline(k+'14',508,401,1.76);
   if(k==='s'){
    // One last pulse survives the paper heart. The droplet crosses in front of the type as it falls.
    const q=Lt(end-10,end),beat=Math.max(0,oscillate(beginning,90/7,1))**3;
    const yy=322+153*q*q-24*Math.sin(pi*q);
    redSeed(506-7*q,yy,13.2+(5.0+4.3*beat)*(1-q),1,1+.32*Math.sin(pi*q));
   }

 })
}
// Separate the fingers on their ink contour, let the glass ride two knuckles lower.
function downGlass(id){
 const red=redAct?rub:Y;
 const source=img[id];


 // Expose only the cylinder here. Its outside edges, neck, lip and air bubbles are the same cel.
 layer(()=>{
    clipShape('M-55 110H745V574H365L323 538L281 526L177 503L87 455L-55 446Z');c.drawImage(source,0,0)
 });
 const contour='#171619',paper='#ffefe1';
 inkpath('M88 358L150 367L173 386L205 385L266 375L285 368L354 391L322 482L317 494L303 514L308 530L340 553L357 585H35L36 438Q54 432 64 407L81 378Z',null,0,red);
 // Baseline on the bottle and both ends of the paper band.
 inkpath('M30 438 C115 460 208 485 328 522',contour,4.77);
 inkpath('M48 427 L125 447 L98 445 L43 430 Z M56 414 L185 446 L156 441 L54 417 Z',null,0,contour);
 inkpath('M64 403 Q107 395 210 406 L209 409 Q102 396 64 403 Z M81 401 Q117 398 207 421 Q132 406 81 401Z',null,0,contour);
 inkpath('M235 310Q208 344 192 481L326 521C364 494 379 382 367 352Z',contour,4.17,paper);
}
// A change of pressure, not a slide. Index & middle hold the label while the
// little and ring fingers find the curve. Wrist turns last, with a tighter wrap.
function driftGrip(id,n){
 const source=img[id];
 const dark='#181b20',ivory='#ffebe4',varnish='#00becf';
 const at=(a,b)=>Ls(n+a,n+b);
 const palm=at(-13,-4),swing=at(-5,0);
 const angle=-.094*palm+.333*swing+.19*at(-3,-.3);
 const tx=53*palm-24*swing-5*at(-3,-.3),ty=-16+7*palm-3*swing;
 const handle=(x,y,ex,ey,t,bowX,bowY,from,to)=>{
   const ax=x+(ex-x)*t+bowX*4*t*(1-t)-tx-198,ay=y+(ey-y)*t+bowY*4*t*(1-t)-ty-479;
   const X=ax*Math.cos(angle)+ay*Math.sin(angle)+198,Y=-ax*Math.sin(angle)+ay*Math.cos(angle)+479;
   return [t,X-x,Y-y,from,to]
 };
 const pf=handle(207,389,234,384,at(-10,-3),-1,5,123,185);
 pf[1]-=8.7*(1-palm);
 const mf=handle(277,380,315,392,at(-11,-4),2,-5,182,239);
 const rf=handle(309,415,359,429,at(-13,-4),5,-7,212,270);
 const lf=handle(321,471,372,473,at(-15,-6),4,-3,277,305);
 const turn=([p,dx,dy,start,tip],a,b)=>{
   const re=/[0-9.]+/g,values=b.match(re);
   let j=0,gain=0;
   return a.replace(re,m=>{
      const n=j++,diff=+values[n]-m;
      const v=+m+diff*(.24*p+.178*swing);
      if(!(n%2))gain=smo(clamp((v-start)/(tip-start)));
      return String(v+(n%2?dy:dx)*gain)
   })
 };
 layer(()=>{
  c.translate(198+tx,479+ty);c.rotate(angle);
  c.translate(-198,-479);c.lineJoin='round';c.lineCap='round';
  // The hem continues beyond the original drawing when the forearm turns.
  const hem=id==='drink'?1.71:0,lead=id==='drink'?2.2:0;
  inkpath('M'+(36-lead)+' 1023L65 1013L'+(283.65+hem)+' 1014Q314 1118 399 1289L-205 1295Z',null,0,'#19191c');
  inkpath('M'+(41-lead)+' 1020L'+(60-lead)+' 1021L-136 1276L-155 1276Z',null,0,'#02acbb');
  inkpath('M'+(41.2-lead)+' 1019L-165 1278',dark,4);
  const line=turn(lf,
    'M276.5 567 C291 541 325 503 321 483 Q326 470 321 468 C314 462 303 475 293 486 L264 511 Q258 516 253 525 L228 569 L219 583 ',
    'M276.5 567 C291 540 320 511 320 498 Q320 487 317 482 C309 478 301 486 289 497 L264 515 Q255 520 249 535 L228 569 L219 583 ')+
   turn(rf,
    'L244 526 Q254 488 263 478 C274 469 305 453 307 433 Q312 421 309 417 C304 409 289 427 276 437 L243 457 Q231 463 220 478 L199 504 L193 513 ',
    'L242 520 Q250 484 263 478 C272 472 288 455 287 446 Q287 435 282 432 C278 427 264 438 254 444 L232 455 Q221 461 212 478 L199 504 L193 513 ')+
   turn(mf,
    'L195 498 Q212 454 226 444 C251 426 277 420 278 393 Q286 379 277 380 Q268 377 244 399 L212 414 Q201 418 196 424 L153 478 L145 508 ',
    'L195 498 Q210 457 224 445 C238 433 257 419 250 400 Q250 388 243 389 Q231 391 216 402 L200 420 Q194 423 191 430 L153 478 L145 508 ')+
   turn(pf,
    'L142 492 Q155 459 161 451 Q208 424 207 403 Q214 391 207 389 C196 385 178 403 162 414 Q145 420 136 431 L100 480 Q97 484 100 498 L110 553',
    'L142 492 Q153 465 157 456 Q190 441 185 419 Q185 408 180 405 C171 403 161 418 147 425 Q139 431 130 439 L100 480 Q97 484 100 498 L110 553');
  inkpath(line+' L118 587 L198 607 L246 599 L270 568Z',null,0,ivory);
  layer(()=>{
    clipShape('M-75 1110H344V566L259 566L240 578L222 604L206 588L199 530H75L-75 664Z');
    c.drawImage(source,0,0)
  });
  inkpath(line,dark,3.22);
  inkpath('M132 565 Q146 510 141 491 Q148 488 151 480 Q145 537 132 565Z M173 564 Q195 499 205 492 L197 509 Q183 547 173 564Z M216 581 L230 562 L223 582 L204 601Z',null,0,dark);
  const enamel=(t,start,end)=>inkpath(turn(t,start,end),dark,2.47,varnish);
  enamel(pf,'M207 389 C214 396 196 414 182 420 Q165 423 169 411 Q190 391 207 389Z',
    'M180 405 C188 414 177 429 166 433 Q151 437 153 424 Q168 406 180 405Z');
  enamel(mf,'M279 380 C291 391 260 416 253 415 Q236 417 242 404 Q265 380 279 380Z',
    'M245 389 C254 398 244 415 230 418 Q217 421 216 410 Q233 389 245 389Z');
  enamel(rf,'M308 416 C320 422 295 451 284 451 Q270 452 275 441 Q292 420 308 416Z',
    'M282 432 C293 441 277 458 268 460 Q256 461 259 450 Q272 433 282 432Z');
  enamel(lf,'M320 467 C329 473 312 499 301 500 Q291 501 296 488 Q309 469 320 467Z',
    'M317 482 C327 493 308 510 302 510 Q289 510 296 498 Q308 483 317 482Z');
  // The same loose double loop is visible when her hand turns over for the throw.
  const end=71-24*swing, wh=30*oscillate(n-6,31);
  for(const [path,outline,red]of [
    [`M178 797 C136 790 142 ${770+wh} 117 ${754+wh} Q${end+20} ${735+wh} ${end} ${747+wh}`,6.7,4.7],
    [`M177 799 C148 799 125 ${780+wh} 98 ${779+wh} Q${end-19} ${776+wh} ${end-43} ${798+wh}`,5.6,3.7]
  ]){
    inkpath(path,dark,outline+(redAct?2.2:0));inkpath(path,redAct?'#ff8971':'#f22229',red)
  }
  inkpath('M166 795Q166 786 178 789Q188 784 194 796L192 806L179 812Q168 811 166 804Z M169 805Q172 794 188 792 M178 811Q177 804 193 799',B,2.3,'#ec1c25');
 });
}
// A glance outward in the red refrain. The eye corners and falling streak stay on the head.
function sipSight(){
 const move=Ls(3896,3902),focus=Ls(3901,3905)-Ls(3905,3909),turn=Ls(3895,3898)-Ls(3898,3904);
 layer(()=>{
   const rim='#100f16',p=1.62*move;
   const contour='M803 357 Q816 349 826 349 C846 350 883 365 904 375 Q891 382 866 381 Q837 380 823 376 Q815 374 803 374Z';
   layer(()=>{
      clipShape(contour);
      color('#fffafa',799,340,112,45);
      inkpath('M807 351Q834 350 884 369Q897 373 899 376L914 380V331H798V358Z',null,0,'#d7d4d6');
      c.translate(18.3*move+1.4*focus,p*.16);
      inkpath('M820 347Q811 361 814 374L822 377Q831 379 845 351L837 345Z',rim,2.33,'#eb1124');
      inkpath('M820 348L842 351L839 357L818 354Z',null,0,'#bd0c19');
      inkpath('M826 347Q819 359 823 364 Q827 365 830 349Z',null,0,rim);
      inkpath('M834 357L843 358L840 361L833 359Z',null,0,'#fff8ef');
   });
   inkpath('M801 374Q803 372 815 373Q857 381 879 380Q897 379 904 374L906 376 Q877 388 815 375 Q805 374 801 374Z',null,0,rim);
   const h=4.9*turn-.99*move;
   inkpath('M795 353Q802 353 811 346Q832 '+(337+h)+' 909 373 L904 376 Q832 '+(340+h*1.72)+' 805 354L797 357L802 353Z',null,0,rim);
   if(h>0)inkpath('M803 352Q816 '+(339+h)+' 852 352 Q805 '+(337+h*2.65)+' 804 '+(353+h)+'Z',null,0,rim)
 })
}
function drinkGaze(){
  const study=Ls(4403,4412), arrest=Ls(4408,4413)-.38*Ls(4416,4419),letGo=Ls(4419,4424);
  const p=arrest*.79+letGo*.38;
  const h=17.33*p,tip=352+16*p;
  const charcoal='#171619',paper='#ffefe8';
  // The brow stays lifted. Her top lid follows the last red bead to the mouth of the bottle.
  layer(()=>{
    const top='M801 '+tip+' Q824 '+(335+h*1.71)+' 905 374';
    const base=' Q889 386 839 379 Q816 373 801 374Z';
    const socket=top+base;
    const shield='M789.1 349 L787.1 332 L810 324 L820 322 Q863 327 887 346 L897 359 L909 367 L915 375 Q904 381 872 384 Q856 382 829 378 L800 374 L790 370Z';
    clipShape(shield); inkpath(shield,null,0,paper);
    layer(()=>{
       c.clip(new Path2D(socket));
       color('#fffbf5',789,319,161,68);
       inkpath(top+'L902 382 Q835 '+(348+h)+' 801 '+(tip+8)+'Z',null,0,'#ded9d9');
       c.translate(19-16.5*study+1.8*letGo,1.5+10*study+1.4*letGo);
       inkpath('M821 334Q811 359 814 374L822 377Q831 379 850 336L837 330Z',charcoal,2.48,'#f31324');
       inkpath('M819 338L846 341L839 357L817 354Z',null,0,'#bd0c19');
       inkpath('M826 341Q819 359 823 364 Q827 365 833 341Z',null,0,charcoal);
       inkpath('M834 357L843 358L840 361L833 359Z',null,0,'#fff8ef');
    });
    const edge='M802 '+(tip-7)+' Q827 '+(318+31*p)+' 910 375';
    inkpath(edge+' Q918 379 926 381 Q909 378 899 376 Q825 '+(335+29*p)+' 796 '+(tip+2)+' Q802 '+(tip-.6)+' 802 '+(tip-7)+'Z',null,0,charcoal);
    inkpath('M817 '+(tip-3)+' Q801 '+(tip-4)+' 785 '+(tip-6)+' Q793 '+(tip-3)+' 806 '+(tip+.4)+'Z M810 '+(tip-4)+' Q796 '+(tip-1.7)+' 787 '+(tip+1)+' Q799 '+(tip-.3)+' 807 '+(tip+.4)+'Z',null,0,charcoal);
    inkpath('M812 '+(330+6*p)+' Q828 '+(322+14*p)+' 886 '+(350+6*p)+' Q832 '+(324+14*p)+' 812 '+(330+6*p)+'Z M826 315Q821 '+(321+7*p)+' 807 '+(335+6*p)+' Q821 '+(325+6*p)+' 826 315Z',null,0,'#35282a');
    const small=[[802,9,-12],[806,11,-15],[811,7,-6],[815,10,-11],[827,6,-6],[838,8,-7],[849,6,-4],[862,4,-1],[873,5,3],[882,4,6],[888,3,5]];
    for(let j=0;j<small.length;j++){
       let [x,height,w]=small[j],t=(-50+Math.sqrt(2500+4*58*(x-802)))/116;
       let y=(tip-7)*(1-t)**2+2*t*(1-t)*(318+31*p)+375*t*t+1;
       let inkWidth=j<2?4.7:2.39;
       inkpath('M'+(x-2.2)+' '+y+' Q'+(x+w*.47-2)+' '+(y-height*.38)+' '+(x+w)+' '+(y-height)+' Q'+(x+w*.32-1)+' '+(y-1.5)+' '+(x+inkWidth)+' '+(y+1)+'Z',null,0,charcoal);
    }
  });
  inkpath('M801 374Q803 372 815 373Q857 381 879 380Q897 379 904 374L906 376 Q877 388 815 375 Q805 374 801 374Z',null,0,charcoal)
}
function sodaTurn(k){
 stock();const a=score[k+15],b=score[k+16],d=score[k+17];
 origin(()=>{
  if(real<a.end){
     const dt=real-a.at[0],mag=.485;
     const {x,y,angle}=bottleFoot(dt,k,mag);
     layer(()=>{
       c.translate(x,y);c.rotate(angle);



    if(k==='s'){
     const sip=Ls(a.at[0]+2,a.end-6),xx=Math.sin(3*pi*sip)*(8-4*sip)+6*sip;
     const yy=-49+10*Math.sin(Math.min(dt,5)*pi/5)-202*sip-1.42*Math.max(0,dt-23);
     redSeed(xx,yy,12.8-3.38*sip,1,1+.18*Math.sin(pi*sip));
    }
    prop('soda',168,925,mag,0,0);
    for(let j=0;j<14;j++){
      const v=(dt*.039+r(j+1))%1;
      let x=(r(j+51)-.5)*64+5*Math.sin(5*v+j);
      if(v>.234&&v<.55)continue;
      if(v>.65)x*=.46;
      let y=-10-393*v;
      if(k==='s'&&(y>-82&&dt<9||y<-188&&y>-310&&dt>=15))continue;
      fleck(x,y,2+r(j)*4,3+r(j)*4,P);
    }
    for(let j=0;j<7;j++){
     const v=clamp((dt-j*2)/13.8),m=Math.sin(v*pi);
     if(m>.02)fleck((r(j+200)-.5)*(119*v+14),-401-104*v,7*m,11*m,P,v*(j%2?-1:1));
    }
   })
   textline(k+'15',34,630,1.043,0)
  }else if(real<b.end){
   const u=catch34(b.at[0],8);
   const last=k==='s',nod=last?(Ls(4403,4413)-.48*Ls(4419,4424)):0;
   const m=.688,ang=-.004-.027*nod;
   textline(k+'16',68,28,.862,0);
   layer(()=>{
    const id=k==='p'?'sip':'drink';
    const hinge=-.148+.229*Ls(b.at[0]-1,b.at[0]+14)-.053*Ls(b.at[0]+17,b.end)+.011*offsetAt(b.at[0]+10);
    const xx=590+6*Ls(b.end-8,b.end),yy=378+2.2*nod;
    c.translate(xx,yy);c.rotate(ang);c.scale(m,m);
    // Separate the glass neck below the two flyaways, then close both contours.
    const fore='M-60 207 H383 L494 388 L589 443 L625 456 L637 463 Q643 477 640 493 Q634 505 623 517 L609 532 L577 556 L344 597 V1300 H-90 Z';
    const back='M-118 -132 H1878 V1185 H348V601 L572 558 L621 539.2 L632 519 L644 496 L650 481 L643 465 L631 448 L593 437 L495 382 L384 204 L-118 204Z';
    layer(()=>{
      c.translate(-646,-492);
      layer(()=>{clipShape(back);c.drawImage(img[id],0,0);if(k==='r')sipSight();if(k==='s')drinkGaze()});
      inkpath('M642 454 Q639 462 642 469 L646 475 Q638 479 641 483 L645 487 Q641 494 634 501 Q630 509 625 530 L623.7 539.1 L633 539.1 L655 495 L661 482 L652 457Z',null,0,'#ffece3');
      inkpath('M642.1 449 C638.1 459 639.1 467 644.5 475.5 Q636.5 480 644 486.1 Q638 494 632.5 502.1 C628.7 511 626.2 529 623.3 540.3',B,3.04,null);
      if(real>=b.end-5)inkpath('M640.4 481.2 Q652 481 664 475.8 Q656.3 482.6 640.6 483.5Z',null,0,B);
      ribbon([1004,479,1104,800,1431,782,1589,1221],46,168,b.at[0],hairInk,.24);
      ribbon([1004,506,1135,835,1019,721,1247,831],10,88,b.at[0]+3,hairInk,.15,0,.35);
      ribbon([940,189,771,84,708,76,568,269],5,91,b.at[0]+4,hairInk,.18);
    });
    layer(()=>{
      const pull=Ls(b.end-7,b.end),flick=Ls(b.end-5,b.end+1);
      const release=Ls(b.end-7,b.end-2);
      c.translate(-38*release-22*pull-13.7*Math.sin(pi*release),91*pull+50*flick);c.rotate(hinge-.21*pull+.59*flick+.093*nod+.066*Ls(b.end-2,b.end));c.translate(-646,-492);
      layer(()=>{clipShape(fore);
      // Thumb closes behind the label, below the shoulder of the glass.
      const q=Ls(b.at[0]-1,b.end-4);
      for(let i=0;i<6;i++){
        const s=Lt(b.at[0]+i*2-4,b.end+i-3);
        const xb=403+198*s, yb=461+36*s+4*Math.sin(s*4+i);
        if(s>0&&s<1)fleck(xb,yb,(3+3*r(i+2))*Math.sin(pi*s),4*Math.sin(pi*s),P,i)
      }
      if(k==='s')redSeed(396+192*Ls(b.at[0]-1,b.end-11),480+4*Math.sin(q*pi*2)+13*Ls(b.at[0]-1,b.end-11),14.1-3.25*q,1);
      downGlass(id);
      });
      driftGrip(id,b.end);
      inkpath('M630.2 470 Q641.2 470 642.5 482 C645.2 500 627.7 534 616.2 531 Q611 530.1 611 528.3',B,3.88,null);
      inkpath('M632.5 472 C641 484 632 513 618 526 Q638.6 516.4 641.2 487.1 Q640 472 632.5 472Z',null,0,redAct?'#ec3026':'#f2dc5c');
    });
   })
  }else{
   // The last goodbye hangs for three frames in her wrist. The ink still lands on the syllable.
   const songClock=real;
   if(k==='s'){
      const hold=real-d.at[0];
      real-=4.96*(1-Math.exp(-hold/5.8))*(1-Ls(d.at[0]+9,d.end-1));
      real-=.65*Ls(d.at[0]+2,d.at[0]+6)*(1-Ls(d.at[0]+7,d.at[0]+13));
   }
   try {
   const ii=real-d.at[0],u=Lt(d.at[0],d.end);
   const dt=d.end-d.at[0];
   const ease=Le(d.at[0]+5,d.at[0]+16);
   // Cut on a turning forearm. The glass keeps its label under the index finger
   // and carries that clockwise rotation through release. After takeoff: constant
   // angular speed, foreshortening in depth and a vertical acceleration.
   const orbit=t=>{
     const q=t/dt,v=(t-5)/(dt-5),h=Math.max(0,5-t);
     const w=Math.min(1,t/5),j=Math.max(0,t-5);
     const x=t<5?276+162*w-62*w*(1-w)**2+2*w*w*(1-w):438+702*v+(k==='r'?9.9*(j-4.2*(1-Math.exp(-j/4.2))):0)+47*(1-Math.exp(-j/2.8))*(1-v);
     const y=t<5?241+h*(25.4-1.1*h):241-519*v+796*v*v-70*v*(1-v)**2-10*j*Math.exp(-j/5);
     const theta=3.214+.107*(t-5)-.015*h*h,scale=.298-.081*q;
     const edge=471*scale;
     return {x,y,theta,scale,lx:x+Math.sin(theta)*edge+1.3*Math.cos(theta),ly:y-Math.cos(theta)*edge+1.3*Math.sin(theta)}
   };
   const g=orbit(ii);
     const bend=Ls(d.at[0]+12,d.at[0]+30);
     const carry=Ls(d.at[0]+9,d.at[0]+24);
     const out=Ls(d.at[0]+22,d.end);
     const rear=k==='r',last=k==='s';
     const arc=load34(d.at[0]+12,32);
     const wristX=112+63*Ls(d.at[0]-1,d.at[0]+4)-74*ease-21*carry-(rear?178:last?195:222)*out;
     const wristY=302-79*Ls(d.at[0],d.at[0]+6)+61*ease+12*carry+(last?53:rear?51:68)*out-9*arc;
     const wristA=.095-.29*Ls(d.at[0],d.at[0]+6)+.239*ease+.071*offsetAt(d.at[0]+6)+.138*bend-.048*arc+(last?.10:.155)*out;


    if(k!=='r'||real<3942)layer(()=>{c.translate(wristX,wristY);c.rotate(wristA);c.scale(.276,.276);c.translate(-756,-406);lettingGo(ii,true)});
   prop('soda',166,552,g.scale,g.x,g.y,g.theta);
   if(k!=='r'||real<3942)leaveGlass(wristX,wristY,wristA,d.at[0]);
   if(k==='r'&&real>=3939)meetTheHouse();
   for(let j=0;j<7;j++){
     const ti=(k==='s'?9.25:6)+j*2,tm=Lt(d.at[0]+ti,d.at[0]+29+3*j);
     if(tm<=0||tm>=1)continue;
     const {lx,ly}=orbit(ti);
     let h=(k==='s'?.65:1)*(3.6+5*r(j+8));fleck(lx+(83+3*j)*tm,ly-(195+31*j)*tm+tm*tm*(214+123*r(j)),h*(1-tm),1.43*h*(1-tm),P,.53)
   }
   if(k==='s'){
      // The liquid is still gathering while the wrist turns. It clings to the lip
      // for a beat, then stretches and tears free from the trailing edge.
      const gather=smo(clamp(ii/3.53)), hang=smo(clamp((ii-3.38)/5.26));
      const take=8.85,phase=clamp((ii-take)/(dt-take-1));
      const end=orbit(take);
      const rim=ii<take?g:end;
      const depth=-(1-gather)*54*rim.scale;
      const xx=rim.lx+Math.sin(rim.theta)*depth-3.42*hang;
      const yy=rim.ly-Math.cos(rim.theta)*depth+5.4*gather+9.68*hang;
      const path=s=>[xx+(439.897-xx)*s*s+161*s*(1-s)**2,yy+(417.706-yy)*s*s-539*s*(1-s)];
      const [tx,ty]=path(phase);
      const snap=clamp((ii-take)/2.67);
      const rad=4.37+1.72*gather+3.86*hang+2.67*smo(clamp(phase*6))-1.54*smo(clamp((phase-.83)/.17));
      if(gather>.52&&snap<1)layer(()=>{
       const w=3.41*(1-snap)**2;
       const mx=tx+(g.lx-tx)*(.39+.49*snap),my=ty+(g.ly-ty)*(.39+.49*snap);
       const path='M'+(g.lx-w)+' '+(g.ly-2)+' Q'+(mx-w*.54)+' '+my+' '+(tx-.72*rad*(1-snap))+' '+ty+' L'+(tx+.72*rad*(1-snap))+' '+ty+' Q'+(mx+w*.54)+' '+my+' '+(g.lx+w)+' '+(g.ly-2)+' Z';
       c.globalAlpha=smo((gather-.52)/.48)*(1-snap*snap);
       inkpath(path,null,0,'#e51b21')
      });
      if(phase>0){
        const from=Math.max(0,phase-(.072+.037*phase)*smo(clamp(phase*11))*(1-smo(clamp((phase-.71)/.29)))),n=18;
        const strip=[];
        for(let m=0;m<=n;m++){
          const v=m/n;
          let [px,py]=path(from+(phase-from)*v);
          const bend=Math.sin(pi*v)*phase*.013;
          strip.push([px+10*bend,py+2*bend,Math.pow(v,1.72)*(4.88+6.7*v*v)]);
        }
        flowing(strip,'#e51f25',0)
      }
      redSeed(tx,ty,rad,1-smo(clamp((phase-.38)*2)),1+.24*hang*(1-snap)+.27*phase-.14*Math.sin(phase*2*pi));
   }
   } finally {real=songClock}
   textline(k+'17',507,584,1.005);
  }
 })
}
function restPaper(){
 stock();
 origin(()=>{
   let dt=real-1595;
   if(dt<55){
    let v=dt/55;
    // Ring where the bottle left the frame.
    for(let i=0;i<3;i++){
      const q=clamp((v-.092*i)*1.29);if(q<=0||q>=1)continue;
      layer(()=>{c.lineWidth=6*(1-q)+.5;c.strokeStyle=i===1?'#f07d42':P;c.beginPath();c.ellipse(1018,476,248*E(q),78*E(q),.11,0,2*pi);c.stroke()});
    }
   }
   if(dt<60){
     for(let j=0;j<7;j++){
       const v=Lt(1595+j,1621+j*5);
       if(v===0||v===1)continue;
       const sz=(5+7*r(j+19))*Math.min(1,v*4,(1-v)*3);
       fleck(1032-(184+200*r(j+14))*v,486-(549+380*r(j+4))*v+894*v*v,sz*.74,sz,P,1.19-v*2.87)
     }
   }
   returnDisc();

 });
}
function after(k){
 if(real<score[k+11].at[0]-1)revolt(score[k+6].at[0]-1,k);
 else if(real<score[k+15].at[0])desire(k);
 else sodaTurn(k)
}
function verseBreak(n){if(n<1595)after('p');else restPaper()}
// Three drawings for each digit: flexion, unfurl, full extension. The knuckles
// of the ring and little fingers relax before the two fingers bearing the load.
function lettingGo(t,rear=false){
 const pose=(u,A,B,C)=>{
   if(u<=0)return A;if(u>=1)return C;
   const [from,to,v]=u<.5?[A,B,u*2]:[B,C,u*2-1],re=/[0-9.]+/g;
   const q=to.match(re);let j=0;
   const d=from.replace(re,m=>String((1-v)*Number(m)+v*Number(q[j++])));
   if(j!==q.length)throw Error('digit controls');
   return d
 };
 let idx=smo(clamp((t-1.15)/4.06)),mid=smo(clamp((t-.84)/4.16)),ring=smo(clamp((t-.28)/4.18)),little=smo(clamp((t+.18)/3.72)),op=smo(clamp((t-1.63)/3.53));
 const relax=smo(clamp((t-5.06)/3.8))-.62*smo(clamp((t-8.86)/6.3))+.32*smo(clamp((t-15)/9));
 const d='#1b1c25',paper='#f6e6df';
 c.lineCap='round';c.lineJoin='round';
 idx-=.11*relax;mid-=.092*relax;ring-=.068*relax;little-=.133*relax;op-=.102*relax;
 const tuck=(t0,len)=>smo(clamp((t-t0)/len));
 little-=.50*tuck(13,15)+.12*tuck(33,12);
 ring-=.39*tuck(14.5,16)+.11*tuck(35,12);
 mid-=.29*tuck(17,17)+.12*tuck(36,12);
 idx-=.205*tuck(20,18)+.108*tuck(38,11);
 op-=.237*tuck(17,22);

 const nail=(u,S,E,O)=>{
   let [x,y,ang,l,w]=S.map((start,i)=>u<.5?start+(E[i]-start)*u*2:E[i]+(O[i]-E[i])*(2*u-1));
   layer(()=>{
    c.translate(x,y);c.rotate(ang);
    inkpath(`M0 0 C0 ${-w} ${l*.63} ${-w} ${l} 0 C${l+.7} ${.4*w} ${l*.58} ${.84*w} ${.25*l} ${.68*w} Q0 ${.57*w} 0 0Z`,d,3.4,'#00aebe')
   })
 };
 // Camera is on the back of her left hand. The thumb opposes the grip
 // behind the soda bottle and trails behind the index on release.
 if(rear){
   const thumb=pose(op,
    'M1030 379 Q1062 435 1099 479 Q1154 551 1224 568 Q1307 592 1393 537 Q1416 522 1400 497 Q1386 485 1343 494 L1223 490 L1160 410Z',
    'M1030 379 Q1065 432 1112 487 Q1164 551 1234 579 Q1322 616 1419 597 Q1446 588 1433 563 Q1412 548 1371 553 L1248 511 L1160 410Z',
    'M1030 379 Q1074 431 1109 480 Q1174 565 1208 614 Q1273 692 1340 701 Q1368 702 1365 674 Q1356 653 1321 632 L1260 528 L1160 410Z');
   inkpath(thumb,d,3.7,paper);
   nail(op,[1373,503,-.14,41,10],[1406,562,.14,44,11],[1326,658,.71,58,13]);
   return
 }
 const top=pose(little,
  'M1030 261 Q1106 272 1180 271 Q1214 270 1238 280 L1327 308 Q1342 313 1353 327 L1372 360 Q1381 375 1376 389 C1370 405 1344 383 1335 367 L1311 346 Q1240 352 1198 334 ',
  'M1030 261 Q1099 264 1179 261 Q1214 259 1245 266 L1343 286 Q1364 294 1375 305 L1417 345 Q1430 357 1428 372 C1418 385 1389 365 1373 356 L1341 333 Q1262 335 1198 334 ',
  'M1030 261 Q1099 258 1181 247 Q1214 243 1248 245 L1352 258 Q1370 259 1386 268 L1453 294 Q1477 303 1483 323 C1483 340 1449 330 1423 323 L1362 302 Q1262 315 1198 334 ');
 const fourth=pose(ring,
  'Q1313 346 1400 389 Q1419 400 1428 418 L1441 449 Q1447 468 1433 485 Q1421 498 1410 489 C1390 479 1395 451 1388 444 L1373 427 Q1284 423 1225 396 ',
  'Q1306 341 1416 377 Q1440 383 1454 399 L1503 451 Q1518 467 1520 485 Q1516 502 1503 498 C1477 493 1461 472 1448 461 L1410 430 Q1301 421 1225 396 ',
  'Q1304 329 1431 344 Q1454 348 1474 357 L1581 413 Q1600 424 1606 439 Q1609 453 1592 455 C1563 455 1543 441 1525 437 L1447 405 Q1322 399 1225 396 ');
 const third=pose(mid,
  'Q1338 412 1424 469 Q1451 487 1457 505 L1470 536 Q1474 551 1454 574 Q1437 594 1421 581 C1406 567 1414 546 1418 532 L1392 504 Q1300 490 1215 458 ',
  'Q1338 422 1442 453 Q1465 465 1476 480 L1530 550 Q1544 570 1548 598 Q1549 616 1535 614 C1507 609 1484 575 1471 562 L1431 519 Q1321 493 1215 458 ',
  'Q1341 408 1464 435 Q1490 437 1510 451 L1626 522 Q1646 537 1650 549 Q1650 564 1636 565 C1606 562 1571 538 1556 533 L1460 492 Q1308 488 1215 458 ');
 const first=pose(idx,
  'Q1293 488 1392 538 Q1414 551 1417 574 L1422 603 Q1421 630 1384 651 C1351 671 1337 650 1358 617 L1364 594 Q1251 566 1178 514 Q1108 458 1030 436.5',
  'Q1306 486 1416 541 Q1437 549 1451 568 L1497 630 Q1517 657 1515 683 C1501 695 1473 674 1452 652 L1401 607 Q1257 557 1178 514 Q1108 458 1030 436.5',
  'Q1311 487 1421 518 Q1447 524 1467 544 L1547 621 Q1574 647 1575 663 C1565 679 1534 661 1506 644 L1410 578 Q1256 556 1178 514 Q1108 458 1030 436.5');
 inkpath('M1030 261 L1163 285 L1201 331 L1227.8 394 L1217.7 458.3 L1110 467 L1030 436.5Z',null,0,paper);
 inkpath('M1215 458 '+first,d,3.9,paper);
 inkpath('M1225 396 '+third,d,3.9,paper);
 inkpath('M1198 334 '+fourth,d,3.9,paper);inkpath(top,d,3.9,paper);
 inkpath('M1088 305 Q1132 316 1198 331 L1214 338 Q1157 326 1088 305Z M1113 346 Q1169 370 1225 392 L1244 402 Q1159 369 1113 346Z M1095 390 Q1164 436 1216 455 L1230 463 Q1159 439 1095 390Z M1115 462 Q1166 502 1187 516 Q1160 505 1115 462Z',null,0,d);
 nail(little,[1358,362,1.01,43,11],[1396,349,.69,52,13],[1439,310,.42,58,13]);
 nail(ring,[1422,452,1.57,52,13],[1486,465,.81,60,14],[1560,425,.51,67,15]);
 nail(mid,[1445,543,2.02,59,15],[1511,566,.99,70,16],[1597,535,.6,74,17]);
 nail(idx,[1397,615,2.21,66,16],[1481,637,1,72,16],[1526,625,.76,76,17]);
}
function leaveGlass(x,y,a,n){
 const t=real-n,lag=t>0&&n>4400?1.23*Ls(n,n+5):0;
 const fall=Ls(n+1+lag,n+6+lag),wave=Ls(n+4+lag,n+10+lag),kick=offsetAt(n+7+lag);
 // A light string follows the wrist. The flared cuff, much heavier, catches up below it.
 const delay=-.215*fall+.32*wave-.15*Ls(n+10+lag,n+19+lag)+.04*kick-.078*Ls(n+15,n+29)+.058*Ls(n+29,n+43);
 layer(()=>{
  c.translate(x,y);c.rotate(a);c.scale(.276,.276);c.translate(-756,-406);
  inkpath('M556 372L694 334L737 458L603 535Z',null,0,'#ffefe6');
  inkpath('M575 366 L694 334 M614 528L736 460',B,4.23);
  layer(()=>{
    clipShape('M677 -40H1821V904H700V507L667 490L664 386Z');
    layer(()=>{clipRect(560,-12,472,1052);c.drawImage(img.pass,0,0)});
    lettingGo(t)
  });
  layer(()=>{
    c.translate(628,419);c.transform(1,delay,-.65*delay,1,0,0);c.translate(-628,-419);
    clipShape('M-54 457L326 369L544 334L582 336L602 356Q654 418 655.5 505L681 577L669 923H-40Z');
    // Extend the sleeve's cut edge along its tangent as the arm backs out.
    inkpath('M-48 454L17 445L17 793L-48 817Z',null,0,'#18171a');
    c.drawImage(img.pass,0,0);
  });
  layer(()=>{
    clipShape('M257 160H735V312L680 340L589 334L440 331L300 358Z');
    c.drawImage(img.pass,0,0);
  });
 })
}

// A lacquer-black ring turns around the (stationary) printed title visible through its paper window.
function orbitShape(r,a,b,line,col){
 c.beginPath();c.arc(0,0,r,a,b);c.lineWidth=line;c.strokeStyle=col;c.stroke()
}
function inkDisc(x,y,rad,angle,tilt=0,flow=0,flip=false){
 layer(()=>{
  const e=Math.cos(tilt),A=rad/324;
  c.translate(x,y);c.scale(A,A);
  const edge=Math.sin(tilt)*12;
  if(edge>.01){
    c.fillStyle=hairInk;
    c.beginPath();c.ellipse(0,edge,323.7,324*e,0,0,2*pi);c.fill();
    c.beginPath();c.rect(-323,0,646,edge);c.fill()
  }
  c.scale(1,e);
  c.fillStyle=Y;c.beginPath();c.arc(0,0,121,0,2*pi);c.fill();
  orbitShape(221,0,pi*2,206,B);
  orbitShape(320,0,pi*2,1.6,'#3c4352');
  layer(()=>{
   c.rotate(angle);
   const colors=['#424355','#293442','#4a4c56','#2c333e','#474c58'];
   for(let j=0;j<15;j++){
    const radius=135.5+j*12.14,q=r(8+j)+1;
    orbitShape(radius,q,q+5.25,1.31+r(j)*.63,colors[j%5]);
    if(j%3===1){
       orbitShape(radius,q+4.56,q+5.21,2,j%2?'#c0b5a7':'#0099af');
       orbitShape(radius,q-.21,q-.14,2.1,'#c8c8ba')
    }
   }
   for(let j=0;j<3;j++){
     const a=1.19+j*2*pi/3+.21*r(j),z=.23+.22*r(j);
     orbitShape(298-j*4,a,a+z,4.3,flip?R:aqua);
     orbitShape(277-j*6,a+.01,a+z-.157,2.71,P)
   }
   orbitShape(126,0,pi*2,7.4,flip?aqua:R);
   orbitShape(118.6,.96,2.17,2,P);
   for(let i=0;i<3;i++){
     const a=2.1*i+flow*.05,s=151+28*i;
     fallPetal(Math.cos(a)*s,Math.sin(a)*s,a+pi*.47,.448+.16*i,flow*.04+.48*i,i===2?'#3c83ff':'#2269f1')
   }
   // A broken reflection across the grooves.
   for(let j=0;j<11;j++){
     const q=1.91+j*.018;
     orbitShape(179+11*j,q,q+.13+.18*r(j),1.94+.63*r(6+j),'#65636c')
   }
  });
  if(tilt<1.47){
    c.drawImage(ink.roman.can,-67,-62,134,46.6);
    c.drawImage(ink.john.can,-95,-18,190,66.8);
  }
 })
}
function returnDisc(){
 const n=real;
 if(n<1706){
    const a=english.e4a.at,b=english.e4b.at,start=Le(1594,1608);
    // The record turns on its edge against a field of open paper.
    const pulse=hit34(1624,14)+hit34(1649,13);
    c.save();
    const u=pulse,t=0,end=Ls(1702.05,1706);
    const x=1130-372*start-282*end,y=417-49*start+13*end;
    const rad=87+219*start+109*end;





    const roll=-1.86+(n-1595)*pi/27;
    inkCord('M-74 572 C311 704 467 522 553 435 Q739 183 1037 382',0,Ls(1597,1640),4+1.14*pulse);
    inkDisc(x,y,rad,roll,.64*(1-start)+.052*offsetAt(1604),n-1595);
    for(let beat of [1625,1650,1675]){
      const v=Lt(beat,beat+19);
      if(v>0&&v<1)layer(()=>{
        c.translate(x,y);const radius=121+160*(1-(1-v)**2);
        orbitShape(radius,4.05-.16*v,5.51+.6*v,2.04*Math.sin(pi*v),'#747f82');
        orbitShape(radius,1.1-.16*v,1.81+.38*v,2.65*Math.sin(pi*v),'#048891')
      })
    }
    layer(()=>{
      c.translate(47-509*Ls(1702.2,1706),197+26*end);
      if(n<b[0]){
        printWord('STAND',0,0,362,[a[0]],{fill:B});
        printWord('BY ME',0,135,362,a.slice(1),{fill:raku})
      }else{
        printWord('BUT',0,-66,303,[b[0]],{fill:raku});
        printWord('I’LL NEVER',0,115,352,b.slice(1,3));
        printWord('GO BACK',0,211,352,b.slice(3))
      }
    });
    c.restore();
 }else{
    const a=english.e5a.at,b=english.e5b.at,begin=Le(1706,1717),u=Lt(1737,1794);
    const rad=258+180*(1-begin),angle=(n-1595)*pi/27-1.86;
    const tilt=.10+.098*(1-begin)+1.37*(.3*u+.7*u**2);
    const x=263+193*(1-begin)+20*Ls(1765,1794);
    const base=676.27, y=base-rad*(Math.cos(tilt)+Math.sin(tilt)*12/324)+123*(1-begin);
    inkDisc(x,y,rad,angle,tilt,n-1595);
    if(n<b[0]){
      printWord('STAND',602,205,376,[a[0]],{fill:raku});
      printWord('BY ME',602,341,376,a.slice(1))
    }else returnWords();
    const t=Lt(1736,1795);
    if(t>0){
      const px=492+143*Math.sin(pi*t)-268*t,py=392+255*t-244*Math.sin(pi*t);
      fallPetal(px,py,.64+4.52*t,(.93-.4*t)*Le(1736,1742),8.42*t)
    }
 }
}
function returnWords(){
 const b=english.e5b.at;
 const y=real<1794?0:202*Ls(1802,1814),x=384*Ls(1804,1814);
 if(real<1803)layer(()=>{
    c.globalAlpha=1-.88*Ls(1794,1803);
    printWord('BUT',587,127,299,[b[0]],{fill:raku});
 });
 if(real<1813)layer(()=>{
   c.globalAlpha=1-.82*Ls(1794,1813);
   c.translate(589+x,313+y);
   printWord('I’LL NEVER',0,0,384,b.slice(1,3));
   printWord('GO BACK',0,103,384,b.slice(3))
 });
}

// Just two seams pick out the sleeve lying across a black stocking.
// Fingertips come to rest along the shin and gather when she looks up.
function restingSleeve(id){
 const deep=id==='floorBreath',d=deep?-.5:0;
 layer(()=>{
   c.translate(0,d);
   inkpath('M291 692 Q318 614 345 562 Q359 539 407 535 Q366 544 353 563 C335 599 306 645 297 692Z',null,0,'#141821');
   inkpath('M296 687 Q327 579 354 551 Q374 535 409 536 C353 541 340 582 298 687Z',null,0,'#bebeba');
   inkpath('M243 813 Q264 767 299 686L290 717 Q271 769 243 813Z M147 897 C159 883 191 847 226 827 Q175 865 147 897Z',null,0,'#969995');
   inkpath('M215 853Q179 904 147.3 917 Q162 912 177 896L190 878Z M330 829 Q319 863 322 885L318 871Z',null,0,'#949692');
   inkpath('M178 582 Q206 515 237 485 Q211 506 178 582Z',null,0,'#d3cbbb');
   inkpath('M362 515 Q432 548 517 527 C467 541 419 544 362 515Z',null,0,'#100f15');
   inkpath('M383 524 Q436 538 488 531 Q441 542 383 524Z',null,0,'#b8b6af');
   inkpath('M196 612 Q250 467 319 450 Q273 462 245 506Q214 552 196 612Z',null,0,'#56565b');
   const pull=Ls(1837,1858)-Ls(1938,1959);
   const press=Ls(1875,1904)-Ls(1919,1944);
   const v=1.65*oscillate(1810,56);
   clipShape('M132 588L189 637Q238 674 296 693L400 897H96Z');c.translate(237,663);c.rotate(-.042*pull+.101*press+.008*v);c.scale(1.414,1.543);
   const edge='#15191f',skin='#fbeadf',nail='#05c2d2';
   const nailG=(x,y,a,s)=>layer(()=>{c.translate(x,y);c.rotate(a);c.scale(s,s);
     inkpath('M-4 0Q3 -6 5 0Q4 9 0 14 Q-4 11 -4 0Z',edge,1.1,nail)
   });
   c.lineJoin='round';
   inkpath('M-17 -22 Q-31 -8 -34 7 L-31 24L-18 24L4 29L14 11 L16 -7 L-17 -22Z',edge,2.64,skin);
   const arc=(x,y,angle,l,w=1,idx=0)=>{
     layer(()=>{
       c.translate(x,y);c.rotate(angle);c.scale(w,l);
       inkpath('M-10 3 Q-9 26 -6 41 L-9 62 Q-10 72 -5 72 Q2 69 3 59L8 36Q9 20 7 3',edge,2.47,skin);
       inkpath('M-5 36Q-1 33 4 36Q-1 35 -5 36Z',null,0,'#4d4449');
       nailG(-3,57,.245,.95)
     })
   };
   const tip=press*.11-.103*pull;
   arc(-24,12,.255+tip,.91,1);
   arc(-12,17,.213+tip*.86,1.02,1);
   arc(0,20,.105+tip*.94,.94,.98);
   arc(11,23,-.019+tip,.735,.94);
   inkpath('M-16 -14Q-9 -5 11 5L16 24L7 21L4 27L-8 23L-10 27L-27 14L-31 5Z',null,0,skin);
   inkpath('M-16 -18L18 3L18 27L-18 22L-33 14L-29 -1Z',null,0,skin);inkpath('M12 -8Q17 12 19 28M-17 -23Q-32 -7 -34.6 16',edge,2.16);
   inkpath('M-11 13L-7 18L-8 11Z M2 16L5 22L5 15Z',null,0,'#745650');
   inkpath('M-28 -10Q-15 -5 14 7M-29 -6Q-7 2 14 10','#de2324',2.5);
   c.translate(12,8);
   const wave=oscillate(1813,77);
   inkpath('M0 0Q6 2 1 7Q-5 8 -4 1Z',edge,1.4,'#e92927');
   inkpath('M1 4 Q'+(7+7*wave)+' 35 '+(26+4*v)+' '+(58-12*press)+'Q'+(5+7*wave)+' 42 -1 2Z M1 4 Q'+(24+8*wave)+' 28 20 '+(49+v)+' Q'+(22+5*wave)+' 28 0 5Z',null,0,'#e32627');
 })
}
function platterRipple(){
 if(real>=1852)return;
 let v=Lt(1794,1850);
 if(real<1806){
    let a=Lt(1794,1807);inkDisc(287+7*a,641+5*a,258-79*a,-1.86+(real-1595)*pi/27,1.47+.095*Le(1794,1800),real-1595);
 }
 for(let i=0;i<3;i++){
  let t=clamp((v-.144*i)*1.44);if(t>=1||t<=0)continue;
  layer(()=>{
   const rad=259+376*(1-(1-t)**2),alpha=(.72-.099*i)*(1-t);
   c.globalAlpha=alpha;c.beginPath();c.ellipse(291,642,rad,33+46*t,0,0,pi*2);
   c.setLineDash([467,39,207,9,83,139,371,19,247,107]);c.lineDashOffset=292*t;
   c.lineWidth=1.8+(1-t)*2;c.strokeStyle=i===0?B:i===1?R:'#9a662a';c.stroke();
  });
 }
}
function folding(){
 const n=real,lift=0,fall=catch34(1945,13),push=0;
 const k=.39-.071*fall, xx=292-41*fall;
 const stage=638;
 let id=n<1848?'knees':n<1855?'floorPause':n<1945?'floorBreath':n<1951?'floorPause':n<1959?'knees':'listenFloor';
 const rush=Ls(1890,1955)-Ls(1963,2009),blow=offsetAt(1956),sway=oscillate(1785,65);
 // Upper ponytail moves first, the tip on the floor responds a beat later.
 windPeg(id,533,991,k,xx,stage,0,()=>{
    ribbon([665,181,864,242,865,660,1109+56*rush,798-249*rush],26+14*rush,-154,1813,hairInk,.18,0,.66);
    ribbon([683,244,882,357,941,844,1249+98*rush,882-143*rush],38+18*rush,83,1819,hairInk,.27,0,.42);
    ribbon([847,614,972,855,1104,802,1442,915-137*rush],6,66,1824,hairInk,.21);
    ribbon([632,162,816,77,868,359,1006+16*sway,578-116*rush],6,143,1821,hairInk,0,0,.33);
 },()=>{
    ribbon([673,135,793,182,763,594,986+46*blow,757-128*rush],16,68,1814,hairInk,.35,0,.76);
    ribbon([687,198,879,541,808,808,1081+24*blow,900-48*rush],4,54,1819,hairInk,.18,0,.66);
    ribbon([852,801,947,1038,1183,863,1528,935],14,39,1831,hairInk,.38);
    // Her mouth disappears behind her sleeve during the deep bow.
    const restingLip=({knees:[455,357,17,9,.26],floorPause:[467,396,16,8,.09],listenFloor:[422,309,16,9,.18]})[id];
    if(restingLip)mouthcel(...restingLip,'#ffebe3',sungShape30(),1);
    restingSleeve(id);
    // The ring of the record throws a petal onto the black sleeve.
    if(n<1887){
     const t=Lt(1794,1848),coast=Ls(1848,1877),kick=Ls(1872,1894);
     let px=359-37*t-90*Math.sin(t*pi)+62*coast-33*kick;
     let py=995-568*t-307*Math.sin(t*pi)-12*(1-coast)-64*kick;
     let a=2.4+4.4*t-.147*coast-.79*kick;
     const at=1.22-.56*Ls(1794,1810)-.095*coast;
     fallPetal(px,py,a,at*(1-Ls(1879,1887)),4.29+5.04*t+.32*coast+kick*4);
    }
 });
}
function trailShadow(x){
 const intro=Ls(1887,1948),f=real;
 if(f<1887)return;
 const hh=15+23*intro;
 const root=351,tx=x,dx=tx-root;
 layer(()=>{
  c.translate(0,626);
  ribbon([root,-9,root+dx*.45,7,root+dx*.73,-3,tx+71,0],9+6*intro,4,1912,B);
  if(f>=1960)return;
  let tail=Ls(1931,1954)*(1-Ls(1955,1960));
  for(let j=0;j<5;j++){
    let t=Lt(1892+9*j,1954);
    if(t>0){
      let a=tx-50+23*oscillate(1890+j*5,45);
      let dy=7+7*Math.sin(j*5.1+f*.19);
      ribbon([root,0,root+dx*.68,-3,a,3,a+j*17,(-dy-j*4)*(1.44+3.72*tail)*t],2+3*j*t,13,1887+j*2,B)
    }
  }
 })
}

const dyes=['#e0228b','#917724','#983bd1','#ee292b','#824931','#818084','#197735'];
function cutFlame(x,y,k,dye,deflection,stretch){
 layer(()=>{
  c.translate(x,y);c.scale(k,k);
  c.beginPath();c.moveTo(-5,5);
  c.bezierCurveTo(-17,-14,10+deflection*.13,-21*stretch,13+deflection*.21,-41*stretch);
  c.quadraticCurveTo(17+deflection*.51,-76*stretch,49+deflection,-91*stretch);
  c.bezierCurveTo(32+deflection*.61,-75*stretch,37+deflection*.41,-52*stretch,22+deflection*.208,-35*stretch);
  c.bezierCurveTo(7+deflection*.24,-20*stretch,22,-4,7,4);c.quadraticCurveTo(-1,11,-5,5);c.closePath();
  c.fillStyle=dye;c.fill();c.strokeStyle=dye;c.lineWidth=.91;c.stroke();
  fleck(0,1,3.2,3.7,P,.2)
 })
}
function votive(x,y,k,i){
 const f=real-2004,dye=dyes[i];
 let lit=Le(2005+i*3,2012+i*3),extinct=Ls(2197+i,2204+i);
 const delay=f-i*3,lean=Ls(2087+3*i,2095+3*i)-Ls(2102+3*i,2115+3*i);
 const a=0;
 const h=.938+.178*Math.sin(delay*.22)+.112*Math.cos(.27*delay+i)-.33*lean+.091*offsetAt(2155+i*2);
 const wind=-29+12*Math.sin(.26*delay)+46*oscillate(2005+2*i,51)+89*extinct+62*lean;
 layer(()=>{
  c.translate(x,y);c.scale(k,k);c.lineJoin='round';
  const saucer=new Path2D('M-60 1 Q-30 -8 19 -7 Q44 -8 57 -3 L54 1 Q29 11 -12 9 Q-47 8 -60 1Z');
  c.fillStyle=P;c.fill(saucer);c.strokeStyle=B;c.lineWidth=2.5;c.stroke(saucer);
  poly([[-54,2],[-37,1],[-23,3],[21,4],[47,1],[58,-3]],null,B,1.25);
  layer(()=>{
   c.rotate(a);
   const sh=new Path2D('M-15 -1 L-22 -38 L-44 -99 L-31 -114 L-12 -119 L6 -112 L24 -40 L15 -1Z');
   c.fillStyle=P;c.fill(sh);c.strokeStyle=B;c.lineWidth=2.8;c.stroke(sh);
   poly([[-38,-95],[-26,-66],[-24,-57],[-17,-46]],null,'#776b5f',1.2);
   poly([[-24,-111],[-24,-120],[-21,-125]],null,B,2.3);
   const strength=lit*(1-extinct);
   if(strength>.009){
     cutFlame(-24,-117,Math.max(.12,strength),dye,wind,h);
     let jump=((f+23*i)%47)/47;
     if(jump<.61&&f>13){
        const s=jump/.61,point=Math.sin(pi*s)*strength;
        fleck(-24+(49+wind)*strength*.81+(9+13*Math.sin(s*5+i))*s,-117-82*h*strength-75*s,3.5*point,8.52*point,dye,s*2.47)
     }
     // A separate small inner flame stretches in the same wind, with some lag.
     layer(()=>{
       c.translate(-24,-116);c.scale(strength,strength);
       let v=wind*.056;
       inkpath('M-2 0 Q'+(-11+v)+' -12 '+(10+v)+' '+(-36*h)+' Q2 -19 6 -5 Q5 2 -2 0Z',null,0,'#fff0bd')
     })
   }
   const drop=(f*.012+i*.237)%1;
   if(strength>.08&&drop<.52){
    c.strokeStyle=dye;c.lineWidth=1.5;c.beginPath();c.moveTo(-23,-115);c.lineTo(-24,-115+drop*44);c.stroke();
    fleck(-24,-114+drop*44,2,4,dye,.14)
   }
   const u=Lt(2197+i,2213+i);
   if(u>0){
      fleck(-13+66*u,-123-47*u+11*Math.sin(i*2),4+6*u,7+u*4,dye,.89);
      let rise=Ls(2201+i,2212+i);
      if(rise>0)ribbon([-24,-119,-20,-121-46*rise,20,-117-63*rise,18+19*rise,-121-91*rise],3.4,13,2193+i,'#fff7cc',0,0,.622)
   }
  })
 })
}
function reflection(){
 // The pointed silhouette of two locks of hair turns into a theatre mask.
 const n=real,a=Ls(1889,1954),jet=Le(1954,1965),wave=3*offsetAt(1961);
 layer(()=>{
   if(n<1886)return;
   const tx=417+338*a;
   trailShadow(tx);
   if(n<1954)return;
   layer(()=>{
     c.translate(656,626);c.rotate(.035*offsetAt(1964));c.scale(.73+.27*jet,.045+.955*jet);c.translate(-677,-626);
     const contour=new Path2D('M 491 628 C699 604 839 502 760 344 Q699 238 559 350 C575 299 654 242 694 237 Q629 236 591 251 C632 187 715 198 768 228 Q743 142 798 85 Q777 137 821 156 C862 89 921 115 986 31 Q977 123 917 167 C949 156 978 136 996 126 Q996 185 916 246 Q931 227 980 217 Q932 274 911 343 C960 513 804 590 753 628 Z');
     c.fillStyle=B;c.fill(contour);
     c.strokeStyle=B;c.lineWidth=2.2;
     c.beginPath();c.moveTo(599,612);c.bezierCurveTo(905,555,703,270,981,168+wave);c.stroke();
     poly([[891,341],[947,273],[975,249],[924,306]],B);
     poly([[686,278],[642,271],[613,284],[649,275]],Y);
     poly([[846,152],[914,118],[862,153]],Y);
     poly([[729,578],[804,518],[855,410],[823,520]],Y);
     ribbon([812,277,927,165,889,191,971,43],33,68,1954,B,0,0,-.31);
     ribbon([785,245,870,170,938,217,994,132],27,49,1969,B);
     ribbon([809,270,738,218,625,249,555,318],22,58,1971,B);
     ribbon([808,313,869,408,921,401,960,344],8,72,1993,B);
     if(n>1955)layer(()=>{
       c.translate(812+1.8*wave-13*Ls(1967,1994),252+4*offsetAt(1963));
       let k=Le(1955,1962);
       c.scale(k/(.73+.27*jet),k/(.045+.955*jet));
       prop('paperMask',548,738,.115+.007*Ls(1967,1987),0,0,-.617+wave*.027+.14*Ls(1964,1981))
     });
   })
 })
}
function second(){
 stock();origin(()=>{
   if(real<2007){
     platterRipple();
     reflection();
     if(real<1813)returnWords();
     if(real<1954){
       textline('b0',508,91,1.555);textline('b1',508,183,1.555);
       textline('b2',508,149,1.385);
     }else{
       vector('b3',68,91,71,76,{align:0});
       vector('b4',68,177,71,76,{align:0});
     }
     folding();
   }else if(real<2211){
     for(let j=0;j<7;j++){
      const t=Le(2007+j*2,2014+j*2);
      votive(127+j*127,459+.51*Math.sin(pi*j/3)+9*(1-t),1.014-.084*(1-t),j);
    }
    // The same blue petal crosses the wicks and lifts out of the seventh little flame.
    if(real<2042){
      let t=Lt(2002,2038);
      if(t<1){
        const delay=Lt(2023,2038);
        let px=47+(real-2004)*42-167*delay,py=319-43*Math.sin(t*5*pi)-92*delay;
        fallPetal(px,py,.81+4.31*t,.52+.26*Math.sin(t*pi),8.1*t)
      }
    }
     textline('b5',508,88,1.416);textline('b6',508,165,1.416);
     textline('b7',508,556,1.416);textline('b8',508,633,1.416);
   }else{
     const u=Ls(2269,2316);
     const x=694;
     if(real<2394)['b9','b10','b11','b12'].forEach((s,i)=>textline(s,x,101+102*i,1.124));
     bowed();
   }
 })
}


// A second set of line drawings for the two long plaits. Each knot carries its
// centreline and width. The roots receive the downbeat before the free ends.
function flowing(points,ink,shine=.18,tone=aqua,rim=.01){
 const L=points.length-1,U=[],V=[];
 const spline=(k,a,b,d,e)=>b+.5*k*(d-a+k*(2*a-5*b+4*d-e+k*(3*b-3*d+e-a)));
 const at=(v,j)=>{
   let k=Math.min(L-1,Math.floor(v));
   return spline(v-k,points[Math.max(k-1,0)][j],points[k][j],points[k+1][j],points[Math.min(L,k+2)][j])
 };
 const m=L*9;
 for(let i=0;i<=m;i++){
   const v=i/9,x=at(v,0),y=at(v,1),w=at(v,2);
   let dx=at(Math.min(L,v+.037),0)-at(Math.max(0,v-.037),0);
   let dy=at(Math.min(L,v+.037),1)-at(Math.max(0,v-.037),1);
   let length=Math.hypot(dx,dy)||1;dx=dx/length*w;dy=dy/length*w;
   U.push([x-dy,y+dx]);V.push([x+dy,y-dx])
 }
 poly([...U,...V.slice().reverse()],ink);
 const inner=(i,f)=>[U[i][0]+(V[i][0]-U[i][0])*f,U[i][1]+(V[i][1]-U[i][1])*f];
 if(shine){
   let a=[],b=[],u=[],v=[];
   for(let i=0;i<=m;i++){
     let t=i/m,mid=.51+.263*Math.cos(7.3*t-.22),broad=shine*Math.max(.03,Math.sin(t*pi*.92+.09))*(.82+.29*Math.cos(t*12.41));
     broad*=smo(clamp((t-.07)*7));a.push(inner(i,mid-broad*.5));b.push(inner(i,mid+broad*.5));
     u.push(inner(i,.171+.08*Math.cos(8*t)));v.push(inner(i,.171+.08*Math.cos(8*t)+rim*Math.sin(pi*t)))
   }
   poly([...a,...b.reverse()],tone);
   if(rim)poly([...u,...v.reverse()],'#718791')
 }
}
const bowInk='#191820';
// Gather the near tail toward the elastic while the printed lines pass.
function bowSpread(){
 const draw=Ls(2441,2457)-Ls(2481,2495),tuck=Ls(2468,2481)-Ls(2519,2531);
 const fall=Ls(2525,2536)-Ls(2569,2583),lift=Ls(2550,2557)-Ls(2569,2583);
 return 1-.441*draw-.278*tuck*(1-draw)-.345*fall-.035*lift-.107*Ls(2586,2595);
} function wind34(...a){return oscillate(...a)*(.2+.62*load34(2222,56)+.67*load34(2300,57)+.43*load34(2388,42)+.43*load34(2510,35)+.43*load34(2568,43))}
function gustHair(){
 const n=real;
 // Pressure of the chorus, held back briefly at the turn of each phrase.
 const breeze=(d,g=0)=>{
   const f=n-d;
   const pulse=(a,b,c,e)=>smo(clamp((f-a)/(b-a)))-smo(clamp((f-c)/(e-c)));
   return .29*wind34(2415+d,84.15,g)+.184*wind34(2420+d,43.67,.5+g)+.78*pulse(2413,2424,2434,2454)
        -.439*pulse(2454,2469,2475,2491)+.494*pulse(2501,2512,2520,2542)-.42*pulse(2532,2546,2557,2567)
        +.73*pulse(2565,2576,2588,2609)+.59*pulse(2601,2618,2627,2647)
 };
 let a=breeze(0),b=breeze(3),d=breeze(7),f=breeze(11),g=breeze(16),h=breeze(21),k=breeze(27);
 let tail=wind34(2430,81);
 // Top arc, wavering point in the middle and tapered release.
 const right=[
  [551,357,53],[696+11*a,385-19*a,112],[914+62*b,480-75*b,92],
  [958+112*d,652-102*d,68],[875+145*f,791-122*f,62],
  [808+91*g,931-151*g,41],[925+88*g,1065-147*g,59],
  [995+98*h,1237-155*h,46],[1005+139*k,1365-156*k,26],[901+155*k+26*tail,1497-157*k,0]
 ];
 const left=[
  [271,468,44],[186-9*a,597,66],[132-17*b,731-12*b,64],[112-22*d,890-31*d,67],
  [133-38*f,1045-39*f,55],[209-36*g,1162-42*g,53],[244-46*h,1313-63*h,36],[172-86*k,1440-70*k+27*tail,0]
 ];
 // Each point travels through the pencil drawings in order. Delays differ on the two sides.
 const across=(pts,rest,curl,advance)=>{
   for(let i=0;i<pts.length;i++){
     const q=i/(pts.length-1);
     const lag=q*12+advance;
     const t=Ls(2297+lag,2329+lag);
     const u=Ls(2318+lag,2359+1.3*lag);
     pts[i]=pts[i].map((e,j)=>{
       let pt=rest[i][j]+t*(curl[i][j]-rest[i][j]);
       return pt+u*(e-pt)
     })
   }
 };
 if(n<2379){
   across(right,[[552,332,52],[653,318,89],[697,481,85],[730,660,70],[743,810,71],[755,982,72],[781,1111,79],[815,1327,82],[845,1519,80],[878,2021,0]],
     [[552,331,55],[663,315,87],[788,445,83],[889,588,75],[866,769,63],[791,882,56],[835,1049,66],[889,1219,62],[849,1446,54],[854,1766,0]],0);
   across(left,[[224,465,47],[220,640,68],[206,831,70],[202,1029,74],[212,1239,81],[215,1412,84],[222,1623,72],[244,1944,0]],
     [[238,479,44],[209,643,69],[155,807,62],[121,963,66],[152,1153,69],[231,1317,57],[240,1511,50],[174,1812,0]],2.1);
   const soft=1-Ls(2296,2350);
   for(let [side,v] of [right,left].entries()){
     for(let i=1;i<v.length;i++){
       const q=i/(v.length-1),xx=(side?1:-1)*q**1.38*(41*wind34(2217+13*q+14*side,83.4)+15*wind34(2218+12*q,71.78));
       v[i][0]+=xx*soft;
     }
   }
 }
 // On the high notes the ends overtake the middle of the lock. Distribute
 // the bend across several joints so the ink ribbon never kinks at one joint.
 if(n>=2330){
   const v=Ls(2330,2365);
   const slack=(i)=>Ls(2509+i*2.71,2527+i*2.77)-Ls(2558+i*2.17,2578+i*2.46);
   for(let i=3;i<right.length;i++){
     let p=(i-2)/7,drag=slack(i);
     // Inhale, shoulder lifted, then a longer downward arc as her gaze rises.
     const wave=.54*wind34(2342+i*4.1,66)+.46*wind34(2333+i*2.77,41,.95);
     right[i][0]+=p*v*(38*wave-71*drag+(i>7?12*(i-7):0));
     right[i][1]+=p*v*(17*wind34(2356+i*4.38,58)+129*drag);
   }
   right[5][0]+=41*v;
   right[5][2]+=7*v;
   right[4][0]+=19*v;
   right[6][0]+=5*v;
   for(let i=4;i<left.length;i++){
     const u=(i-3)/4;left[i][1]+=u*slack(i)*66;
     left[i][0]+=u*25*wind34(2340+3*i,50)*v
   }
   for(const [j,weights] of [[right,[0,0,.071,.168,.277,.356,.236,.19,.161,0]],[left,[0,0,0,.04,.08,.15,.19,0]]]){
     const knots=j.map(k=>k.slice());
     for(let i=2;i<j.length-1;i++){
       let [a,b,e]=knots.slice(i-1,i+2);
       const t=weights[i]*v;
       j[i][0]=b[0]+t*(a[0]+e[0]-2*b[0]);
       j[i][1]=b[1]+t*(a[1]+e[1]-2*b[1]);
       j[i][2]=b[2]+.26*t*(a[2]+e[2]-2*b[2]);
     }
   }
 }
 // The far side of the knot falls behind the flower, then unwinds behind
 // the shoulder. Its weight keeps the long ends in shot through the gust.
 const open=Ls(2298,2353);
 const back=[
   [540,364,44],[633+31*open,438-12*a,100],[680+71*open+24*b,589-41*b,118],
   [700+91*open+51*d,733-42*d,98],[738+12*open+66*f,890-64*f,86],
   [770+23*open+62*g,1060-63*g,94],[790+106*open+49*h,1222-55*h,101],
   [803+111*open+64*k,1380-56*k,83],[802+23*open+102*k,1551-53*k,61],
   [786+13*open+101*k+34*tail,1687-68*k,27],[806+95*open+97*k+77*tail,1791-96*k,0]
 ];
 // Split the lower edge into a short lifted point and a heavier undercurl.
 const outer=back.map(([x,y,w],i)=>{
   const u=i/10;
   return [x+w*[0,.18,.61,.87,1.13,1.29,1.41,1.47,1.03,-.1,0][i]+u*u*(67+61*wind34(2397+17*u,69)),
     y-u*(41+159*open+31*tail),[0,31,56,47,56,45,34,31,14,6,0][i]];
 });
 const liftFace=Ls(2506,2528), chinUp=Ls(2553,2572),showFace=liftFace+.31*chinUp;
 emberWind(left);left.forEach((k,i)=>{k[0]-=[0,56,77,54,26,10,0,0][i]*showFace;k[2]*=1-[0,.04,.04,.06,.03,0,0,0][i]*showFace});
 const longLeft=left.map(([x,y,w],i)=>{
   const u=i/7;
   return [x+w*(.32+.57*Math.sin(8*u-.48))-[0,17,29,19,0,0,0,0][i]*liftFace+u*u*(17+38*wind34(2409+17*u,84)),
     y+[0,0,9,16,53,119,223,385][i],[29,66,68,65,77,71,52,0][i]];
 });
 emberFringe(longLeft);flowing(longLeft,'#10151b',.246,'#00b7c5',0);
 // Keep more width through the shoulder and feather out the windward tip.
 right.forEach((p,i)=>p[2]*=[1,1.1,1.25,1.34,1.55,1.64,1.32,1.28,1.07,1][i]);
 left.forEach((p,i)=>p[2]*=[1,1.14,1.18,1.24,1.19,1.16,1.07,1][i]);
 flowing(left,bowInk,.29,'#00bfca',0);
 layer(()=>{
 c.translate(552,0);c.scale(bowSpread(),1);c.translate(-552,0);
 flowing(back,'#10151b',.25,'#00b3c3',0);
 flowing(outer,'#10151b',0);
 flowing(right,bowInk,.30,'#00c0cd',0);
 if(n<2341){
    inkpath('M540 288C549 230 568 187 631 188Q658 192 685 212Q721 255 733 336L618 348Z',null,0,bowInk);
    inkpath('M550 276 Q595 173 690 220 Q589 155 550 276Z',null,0,'#10151b')
 }
 const lock=right.map(([x,y,w],i)=>{
   const u=i/9;
   return [x+w*[0,.1,.48,.84,1.22,1.51,1.32,1.41,1.69,0][i]+u*(33+65*wind34(2407+21*u,67)),
     y-u*(94+40*tail),[0,25,44,46,55,46,33,19,8,0][i]];
 });
 flowing(lock,bowInk,.15,'#00b9c3',0);
 const leaf=right.slice(1,7).map(([x,y,w],i)=>[x+w*[0,.4,.88,1.79,2.47,2.7][i]+i*8*g,y-18*i,[0,23,36,24,11,0][i]]);
 flowing(leaf,bowInk,0);
 layer(()=>{c.globalAlpha=Ls(2303,2366);
   ribbon([641,310,863,278-51*a,1021+94*b,436,1121+97*d,788-143*f],19.2,87,2420,bowInk,.15,0,.31);
 });
 });
 const loose=left.map(([x,y,w],i)=>[x-w+27*Math.sin(i*1.18-1)+6*i*wind34(2398+5*i,81),y+15,[0,9,21,24,31,25,10,0][i]]);
 flowing(loose,bowInk,0);
 flowing(left.slice(2,7).map(([x,y,w],i)=>[x+w*[.81,.6,.53,.62,.21][i],y,[0,5,11,7,0][i]]),'#00b7c5',0);
 const fine=left.map(([x,y,w],i)=>[x+.91*w+31*Math.sin(i*1.61+1)+5*i*wind34(2405+5*i,73,.65),y-14,[0,6,8,12,22,13,5,0][i]]);
 flowing(fine,bowInk,0);
 const m=Ls(2303,2366);layer(()=>{c.globalAlpha=m;
 ribbon([167,549,81,651,181-49*f,879-33*d,59-69*h,972-99*h],3.1,57,2429,bowInk,0,0,.67);
 });
}
// Register the visible profile separately from the far elastic.
function finishBow(id){
 if(id==='listenUp'||id==='catchAir'||id==='airReply'){
   inkpath('M634 893Q672 882 699 919 Q674 895 634 896Z M695 917 C718 942 736 979 735 1032 C733 996 724 955 695 917Z',null,0,'#15191f');
 }
 if(id==='bowC'){
    layer(()=>{
     c.lineJoin='round';c.lineCap='round';
     inkpath('M705 940 Q726 958 745 992 Q768 1040 756 1106 L754.2 1107 Q764 1039 742 993 Q726 961 705 940Z',null,0,'#16181e');
    });
 }
}
function chinLine(id){
 // The underside of the jaw is cut separately from the collar on the third exposure.
 if(id==='bowC'){
    const gap=new Path2D('M377 916 Q402 927 470.5 867.5 Q483 868 501.7 889.7 L493 899.5 L482 901 Q478 898 476 904 Q463 904 458.5 917 Q446 916 439.5 926 Q401 936 370 929Z');
    gap.rect(-110,-100,1455,1788);c.clip(gap,'evenodd');
 }
 let low='M-20 748L200 751Q237 788 254 775Q265 790 274 798Q273 811 267 826Q267 834 301 841Q308 863 332 871L351 881L329 894L-30 904Z';
 if(id==='cryPress')low='M-29 778L222 776L258 775Q274 803 284 814L280 827Q284 832 291 836Q246 827 222 889L207 931L-26 934Z';
 if(id==='flap')low='M-26 744L208 737L251 769Q255 784 274 799L267 825Q271 837 305 842Q312 857 332 869L354 885L380 909Q314 888 264 926H-28Z';
 if(id==='cryRelease')low='M-28 778L218 777L256 776Q269 801 282 810L278 827Q279 838 307 842Q312 855 331 865L366 895L355 905C303 889 252 919 235 984H-38Z';
 if(id==='catchAir')low='M-17 743L210 735L238 743Q250 753 253 762Q248 772 239 777C235 786 256 797 260 803Q275 831 306 863L324 891L313 918H-20Z';
 if(id==='listenUp'&&real>=2520)low='M-20 548L111 557Q118 662 171 687Q146 649 165 639Q170 686 217 700L222 697Q231 707 234 717L237 735Q232 739 224 746Q223 756 243 772L264 812Q306 862 317 884L293 906L-21 901Z';else if(id==='listenUp')low='M-20 726L212 714L232 728Q226 741 222 746Q221 756 243 772Q264 812 306 862L317 884L293 906L-21 901Z';
 if(id==='airReply')low='M-25 521L129 525Q141 615 189 655Q176 639 163 597Q172 627 200 647L204 660Q205 666 209 673Q210 702 218 723Q223 739 243 778L256 810Q260 822 279 821L350 820L351 850L-21 862Z';
 const q=new Path2D(low);q.rect(-110,-100,1455,1788);c.clip(q,'evenodd');
}
// Keep the flower, silhouette, face and lapels on an unscaled, unbent drawing.
function colouredBow(scale,x,y,tilt){
 layer(()=>{
   c.translate(x,y);c.rotate(tilt);c.scale(scale,scale);c.translate(-498,-1536);
   gustHair();
   const press=dip(2456,16)||dip(2481,10),release=dip(2451,5)||dip(2472,9)||dip(2491,5);
   const take=dip(2390,26),early=dip(2511,9)||dip(2390,4)||dip(2412,4),flap=dip(2448,3)||dip(2496,4);
   const head=early?'catchAir':take?'listenUp':press?'cryPress':release?'cryRelease':flap?'flap':real<2520?'bowC':real<2570?'listenUp':'airReply';
   const look=head==='listenUp';
   const drawPerformance=()=>{   layer(()=>{
     if(early){
       clipShape('M-28 -20H748L682 215L678 227Q638 192 598 210L567 247L583 421Q594 458 657 481L655 491Q674 500 720 542Q687 536 663 514L674 572L727 607L800 668L737 732L582 767Q602 848 610 878 Q621 873 626 878 L635 893 Q673 890 695 917 C718 942 736 979 735 1032 Q735 1072 723 1117 L704 1233L690 1286L681 1348L690 1447L747 1546H353L339 1320L329 1215L309 1161L261 1076L241 953L321 898L250 846L192 830L-29 808Z');
     }else if(real>=2520||take){
       const front=look?'L326 1215L309 1161L269 1068L261 954L317 890L267 853L212 821L164 817L-28 817Z':
         'L331 1224L306 1160L270 1072L255 952L341 853L257 817L160 794L-29 804Z';
       clipShape('M-28 -20H748L682 215L678 227Q638 192 598 210L567 247L583 421Q594 458 657 481L655 491Q674 500 720 542Q687 536 663 514L674 572L727 607L800 668L737 732L582 767Q602 848 610 878 Q621 873 626 878 L635 893 Q673 890 695 917 C718 942 736 979 735 1032 Q735 1072 723 1117 L704 1233L690 1286L681 1348L690 1447L747 1546H353L339 1320'+front);
     }else if(flap){
       clipShape('M-12 -20H748L682 215L678 227Q638 192 598 210L567 247L583 421Q594 458 657 481L655 491Q674 500 720 542Q687 536 663 514L659 531L699 607L775 668L748 749L653 766L626 826L645 867L659 877Q727 886 728 978L734 1025L748 1107L703 1176L681 1231L667 1303L665 1361L670 1430L732 1551H348L347 1320Q330 1253 319 1191L304 1166L271 1102L219 1045L212 951L276 901L298 872L218 799L-28 797Z');
     }else if(press||release){
       clipShape('M-12 -20H748L682 215L678 227Q638 192 598 210L567 247L583 421Q594 458 657 481L655 491Q674 500 720 542Q687 536 663 514L659 531L699 607L775 668L748 749'+(press?'L625 749L617 766Q654 766 669 822Q698 868 710 972':'L630 762L614 811Q654 810 670 856Q697 897 705 976')+'L724 1010L730 1115L667 1210L654 1253L654 1310L672 1448L724 1552H319L330 1272Q299 1195 293 1164L272 1132L257 1104L215 1021L193 952L206 899L244 845L266 822L117 801L-22 799Z');
     }else clipShape('M-12 -20H748L682 215L678 227Q638 192 598 210L567 247L583 421Q594 458 657 481L655 491Q674 500 720 542Q687 536 663 514L659 531L699 607L775 668L748 749L640 799L640 861Q718 822 744 843Q711 836 665 896Q677 912 699 936 Q725 953 746 992 Q781 1064 726 1238L717 1280L704 1340L710 1445L788 1540H348L338 1331L338 1211L339 1188L326 1150L294 1053L287 963L310 896L276 886L214 858L230 799L-12 801Z');
     chinLine(head);
     prop(head,0,0,1,0,0);
     const v=sungShape30();
     if(take){
       const hold=real<2394?sungShape30():real<2399?0:real<2409?1:3;
       mouthcel(early?308:293,early?829:806,early?31:35,16,.091,'#ffe8e1',hold,1);
     }else if(early){
       if(v!==4)mouthcel(308,829,31,15,.103,'#ffe7dc',v,1);
     }else if(flap){
       if(v!==4){
         inkpath('M326 842Q362 837 388 855L380 875L350 876Z',null,0,'#ffe7dd');
         mouthcel(350,858,36,17,.16,'#ffe7dd',v,1,0,false);
       }
     }else if(press||release){
       inkpath('M293 1163 Q297 1210 331 1273 Q304 1211 293 1163Z',null,0,'#0c1115');
       if(v!==4){
          inkpath(press?'M336 850Q375 841 400 859L396 876L360 876Z':'M330 849Q365 841 384 860L382 877L354 877Z',null,0,'#ffe7dc');
          mouthcel(press?368:355,860,press?43:34,19,.19,'#ffe7dc',v,1,0,false);
       }
     }else if(real<2520)bowLips30();
     else if(v!==4)mouthcel(look?293:255,look?806:724,35,16,.072,'#ffe8e1',v,1);
   });};
   if(real>=2520)liftPerformance(drawPerformance,look);
   else drawPerformance();

































   layer(()=>{
     c.translate(press||release?-42:flap?-26:real>=2511||take?-14:0,press||release?-40:flap?-21:0);
     tieCloth(real,head)
   })
   finishBow(head);bowRoots();
 });
}
function bowRoots(){
   let wake=wind34(2426,69);
   let rise=34*wind34(2415,84.15)+9*wind34(2420,43.67,.5);
   const open=Ls(2300,2349);
   layer(()=>{c.translate(536,306);c.scale((.56+.44*open)*(.21+.79*bowSpread()),1);c.translate(-536,-306);
   const arch=rise*.41;
   if(real<2341){
     inkpath('M577 428Q596 505 697 541Q635 490 631 405Z',null,0,bowInk);
     inkpath('M568 470Q641 609 751 601Q659 585 599 441Z',null,0,bowInk)
   }
   inkpath('M536 306 Q574 395 677 467 Q583 470 550 395Z',null,0,bowInk);
   inkpath('M534 302 C546 192 630 188 692 237 Q752 '+(283-arch)+' 839 '+(302-rise)+' Q755 '+(313-rise)+' 712 328 L718 428 Q769 '+(478-arch)+' 825 '+(504-rise)+' C674 518 524 435 534 302Z',null,0,bowInk);
   inkpath('M549 280 Q592 207 685 246 T804 '+(267-rise)+' Q751 '+(297-arch)+' 665 242 Q585 216 549 280Z',null,0,'#7c828e');
   inkpath('M568 249 Q613 158 765 '+(283-arch)+' Q617 175 568 249Z',null,0,bowInk);
   flowing([[555,313,0],[595,295,7],[651,304,13],[749,337-12*wake,12],[834,379-39*wake,0]],aqua,0);
   flowing([[555,346,0],[598,402,4.8],[669,455,7.2],[752,481-7*wake,0]],aqua,0);
   flowing([[619,428,0],[663,480,11],[733,526-7*wake,6],[796,552-12*wake,0]],bowInk,0);
   ribbon([590,297,750,394,866,330,1033+88*wind34(2428,63),607],4.7,118,2421,bowInk,0,0,.39);
   });
   ribbon([217,402,89,465,69,699,172-36*wind34(2425,69),856],3.5,76,2428,bowInk,.14,0,.92);
}

// Seven individual seeds are thrown from the candle wicks onto the earpiece.
function candleDust(x,y){
 const n=real;
 for(let i=0;i<7;i++){
   const t=Lt(2211+i*2,2237+4*i);
   if(t>=1)continue;
   const u=t*t*(3-2*t),m=1-Ls(2232+4*i,2239+4*i);
   let x0=175+127*i,y0=274+28*i/7;
   const px=x0+(x-x0)*u+26*Math.sin(pi*t);
   const py=y0+(y-y0)*u+(88+i*37)*Math.sin(pi*t);
   const theta=Math.atan2((y-y0)*u*(1-u)*6+(88+i*37)*pi*Math.cos(pi*t),6*t*(1-t)*(x-x0));
   const size=m*(9+2.4*Math.sin(i+t*4));
   if(t>.05){
    layer(()=>{c.translate(px,py);c.rotate(theta);inkpath('M0 0 L'+(-28*m*t)+' -1 L'+(-96*m*t)+' 0 L0 5 Z',null,0,dyes[i])})
   }
   fleck(px,py,size*1.17,size*.78,dyes[i],theta);
 }
}
function rainHair(id,k){
 const b=real>=2299;
 const storm=+b*Ls(2303,2394),g=offsetAt(2415),l=wind34(2240,65);
 const a=Ls(2346,2422),apex=Ls(2405,2424);
 // Silhouette lines are launched from the tied hair. The slim third line has a slightly shorter wavelength.
 const torque=53+116*storm;
 let right=905+127*storm+91*l*storm;
 ribbon([612,282,895+62*storm,391,680+136*storm,1083,right,1510-547*a],34+18*storm,torque,2212,hairInk,.39,0,.83);
 ribbon([638,277,843+192*a,418,811+64*a,935,957+133*storm,1295-538*a],5.3,137+77*a,2222,hairInk,.11,0,.809);
 ribbon([269,427,145-98*a,617,233-122*a,1157,110-182*a,1711-416*a],26+14*storm,109,2218,hairInk,.24,0,1.18);
 ribbon([247,452,53,798,177-88*a,1221,41,1551-227*storm],3.8,108,2220,hairInk,.09,0,.99);
}
// A narrow piece of cloth. A wave travels down the tie, followed by a single reversal at the pointed end.
function tieCloth(n,id){
 const b=id==='bowB'||id==='curlStart';
 const a=[[491,1152,19],[483,1192,23],[472,1255,29],[463,1324,34],[461,1390,37],[461,1453,38],[462,1521,39],[462,1587,33],[463,1654,6],[464,1667,0]];
 const d=[[492,1152,19],[496,1191,21],[514,1253,23],[550,1304,23],[602,1342,24],[655,1369,22],[699,1404,15],[722,1441,8],[730,1475,2],[731,1494,0]];
 const e=[[495,1136,22],[510,1178,23],[540,1234,25],[587,1284,22],[647,1307,19],[702,1309,22],[758,1296,22],[807,1268,14],[837,1264,6],[861,1272,0]];
 // Lay in the black jacket under the moving cloth.
 if(b){
    inkpath('M469 1153 L519 1154 Q526 1266 614 1315 Q718 1357 718 1380L710 1423L702 1442 Q696 1421 657 1405Q463 1348 469 1153Z',null,0,'#211f23');
    inkpath('M603 1254Q583 1370 569 1536 Q593 1350 603 1254Z',null,0,'#302d32');
 }else{
    const press=id==='cryPress'||id==='cryRelease',high=n>=2511||dip(2394,22);
    const edge=id==='flap'?'L705 1252L694 1306L691 1354L691 1361':press?'L700 1264L696 1300L696 1350L697 1361':high?'L710 1261L704 1286L695 1348L695 1357':'L720 1267L717 1280L704 1340L702 1351';
    const ridge=id==='flap'?'Q579 1253 676 1258':press?'Q575 1256 668 1258':high?'Q578 1257 662 1269':'Q578 1255 662 1265';
    inkpath('M461 1136L530 1134'+ridge+edge+'Q526 1368 461 1136Z',null,0,'#201f23');
    inkpath('M598 1246 Q578 1360 559 1536 Q588 1330 598 1246Z',null,0,'#312d32');
 }
 const sink=[[495,1136,22],[501,1176,22],[518,1233,25],[549,1282,29],[588,1322,33],[631,1359,33],[670,1394,26],[694,1438,17],[693,1482,7],[681,1504,0]];
 const tab=a.map((P,i)=>{
    let q=i/9,u=Ls(2299+4*q,2310+6*q),v=i===0?+!b:Ls(2334+6*q,2346+8*q);
    let xx=P[0]+u*(d[i][0]-P[0])+v*(e[i][0]-d[i][0]);
    let yy=P[1]+u*(d[i][1]-P[1])+v*(e[i][1]-d[i][1]);
    let w=P[2]+u*(d[i][2]-P[2])+v*(e[i][2]-d[i][2]);
    const down=wind34(2318+q*15,60);
    const change=Ls(2302,2317)-Ls(2407,2418);
    xx+=change*q*(13*down+31*offsetAt(2311,q*5)-9*offsetAt(2347,q*5));
    yy+=change*q*(28*down+22*offsetAt(2312,q*7)-74*offsetAt(2344,q*6));
    if(n>=2388){
      const lag=q*11,load=Ls(2388+lag,2415+lag);
      const turn=(a,b,c,d)=>Ls(a+lag,b+lag)-Ls(c+lag,d+lag);
      const breath=.24+.21*wind34(2424+lag,48)+.114*wind34(2416+lag,88);
      const fall=load*(breath-.45*turn(2413,2423,2430,2441)+.48*turn(2440,2459,2463,2473)+
        .71*turn(2472,2487,2493,2506)-.54*turn(2501,2517,2520,2538)+.795*turn(2526,2542,2548,2560)
        -.51*turn(2561,2577,2586,2597)+.46*turn(2592,2608,2614,2630));
      const drag=fall<0?.64*fall:Math.min(1.005,fall*.94);
      xx+=(sink[i][0]-e[i][0])*drag-q*load*25;
      yy+=(sink[i][1]-e[i][1])*drag+load*23*q*wind34(2421+20*q,63);
      w+=(sink[i][2]-e[i][2])*drag;
      const lift=q*q*turn(2442,2457,2468,2489),down=q*q*turn(2521,2539,2545,2566);
      xx+=lift*32-22*down;
      yy-=lift*36-down*54;
    }
    return [xx,yy,w]
 });
 if(n>=2416){
   // As the tail loses tension, the curvature travels across the last third.
   const k=Ls(2416,2426);
   const arc=tab.map(v=>v.slice());
   for(let j=0;j<2;j++){
     const a=arc[4][j],b=arc[5][j],d=arc[7][j],e=arc[9][j];
     const p=b+(b-a)*1.48;
     const q=.82*d+.18*e;
     const end=e+(j?0:1)*17;
     for(let i=5;i<10;i++){
        const t=(i-5)/4,r=1-t;
        const target=r**3*b+3*r*r*t*p+3*r*t*t*q+t**3*end;
        tab[i][j]+=.88*k*(target-arc[i][j]);
     }
   }
 }
 flowing(tab.map(([x,y,w],i)=>[x,y,i===9?0:w+2.65]),'#11161a',0);
 flowing(tab,'#02c8d7',0);
 flowing(tab.slice(1,6).map(([x,y,w],i)=>[x-8+i*3,y+4,i===4?0:i===0?0:1.15]),'#0b141a',0);
 const t=+!b;
 layer(()=>{c.translate(490,1143-14*t);c.rotate(.049-.148*t);inkpath('M-35 -9H35V9H-35Z',B,2.9,'#f61d2e')})
}
// The collar roll leads the coat by six frames as the wind reverses.
function collarTurn(){
 if(real<2335||real>=2341)return;
 const lift=Ls(2335,2340.8);
 const cut=634+113*lift,peak=809+27*lift-9*Math.sin(Math.PI*lift);
 const fold='M554 901Q626 '+(789+24*lift)+' '+cut+' '+peak+'Q'+(cut-19)+' '+(peak-6)+' '+(591+23*lift)+' 935Z';
 layer(()=>{c.lineJoin='round';inkpath(fold,'#18171c',3.51,'#f0ecea')});
}
function bowed(z=1){
const n=real;
  const x=n<2416?178:191,y=735;
  const scale=n<2416?.374:.34*z;
  const tuck=Ls(2253,2265)-Ls(2299,2312),hesitate=load34(2316,26),charge=Ls(2379,2395);
  const tilt=-.011*tuck+.010*hesitate+.014*charge;
  const flatten=0;








 const id=n<2259?'bowGlance':n<2301?'waiting':n<2332?'bowB':n<2341?'curlStart':n<2361?'bowArc':n<2404?'bowC':n<2418?'bowArc':
            n<2423?'bowArc':n<2452?'bowC':n<2462?'bowArc':n<2479?'bowB':n<2505?'bowArc':n<2528?'bowC':n<2543?'bowArc':n<2558?'bowB':n<2570?'bowArc':n<2606?'bowC':'bowArc';
 if(n<2270)candleDust(x+49*scale,y-920*scale);
 const offx=0;
 if(n>=2418){
     const recoil=load34(2456,15)+.58*load34(2483,13);
     const stretch=load34(2504,22);
     const pivot=-.017*recoil+.012*stretch;
     return colouredBow(scale,x,y,pivot);















 }
 const invite=dip(2394,22);
 if(invite){
    {
      const incline=Ls(2394,2405)-Ls(2408,2416);
      const ang=.011+.036*incline-.019*Ls(2410,2416);
      // A small turn around the collar while the ember travels to her.
      const z=1.078,bx=647,by=406;
      shoulderLight(z,bx+z*248*ang,by-z*163*ang,ang);






    }
 }else layer(()=>{
    c.translate(x+offx,y+flatten);c.rotate(tilt);c.scale(scale,scale);c.translate(-498,-1536);
    {
      gustHair();
      collarTurn();
      layer(()=>{
        const top='M-12 -20H748L682 215L678 227Q638 192 598 210L567 247L583 421Q594 458 657 481L655 491Q674 500 720 542Q687 536 663 514L659 531L699 607L775 668';
        if(n<2301||id==='bowB'||id==='curlStart'){
          clipShape(top.slice(0,top.indexOf('L655 491'))+'Q655 494 625 528Q688 590 727 602Q694 601 641 553L643 594Q648 622 677 647Q663 645 643 628L632 658L643 735L670 771L719 869L761 917L784 953L799 1002L797 1073L781 1138L757 1205L744 1251L720 1374L710 1423L717 1498L719 1550H357L347 1206L293 1080L286 960L312 920L337 880L269 841L232 803L-13 756Z');
        }else clipShape(top+'L748 749L640 799L640 861Q718 822 744 843Q711 836 665 896'+(id==='bowC'?'Q677 912 699 936 Q725 953 746 992 Q781 1064 726 1238':'Q677 912 711 936 Q740 952 752 990 Q789 1061 726 1238')+'L717 1280L704 1340L692 1445L714 1540H348L338 1331L338 1211L339 1188L326 1150L294 1053L287 963L310 896L276 886L214 858L230 799L-12 801Z');
        chinLine(id);
        prop(id,0,0,1,0,0);if(real>=2351)watchThePetal()
      });
      if(n>=2301)tieCloth(n,id);
      finishBow(id);bowRoots();
    }
    bowLips30();
 });
 if(n<2416)wakeTheInk();










}
// The last petal that brushed the candles comes loose from her earpiece.
// It flickers on the slower upbeat, then the breath carries the ink behind her.
function wakeTheInk(){
 const n=real;
 if(n<2288||n>2433)return;
 if(n<2394){unpinThePetal();return}
 const h=oscillate(2388,27);







 if(n>=2394&&n<2416){
    const breath=Ls(2409,2416);
    const pX=176+24*Ls(2394,2405)-351*Ls(2411,2417)+9*h;
    const pY=622-112*Ls(2392,2406)+76*breath;
    emberOnPetal(pX,pY);
 }














 if(n>=2416){
   for(let j=0;j<7;j++){
     const q=clamp((n-2415.02-j*.205)/(13+j*.61));
     const spread=1-(1-q)**2,flight=4*q*(1-q);
     if(!flight)continue;
     const arc=-1.02+.281*j,run=251+465*spread*(.77+r(28+j)*.49);
     const X=196+Math.cos(arc)*run-134*(1-spread),Y=559+Math.sin(arc)*run*.62-64*flight;
     const d=4+6*flight;
     layer(()=>{
       c.translate(X,Y);c.rotate(arc*.75+.16*spread);
       const w=Math.min((X-104)*.79,214*flight);
       inkpath('M0 '+(-d)+ ' Q'+(-.28*w)+' 1 '+(-w)+' '+(11*flight)+' Q'+(-.28*w)+' 6 0 '+d+'Z',null,0,dyes[j]);
       fleck(0,0,18*flight,d,dyes[j],-.16);
       fleck(22+22*flight,-3,10*flight,d*.44,dyes[j],-.16)
     })
   }
 }
}
function shoulderLight(z,bx,by,phi){
 const n=real,early=n>=2412;
 const turn=Ls(2395,2405),sigh=Ls(2409,2416),wind=oscillate(2394,36);
 layer(()=>{
   c.translate(bx,by);c.rotate(phi);c.scale(z,z);c.translate(-339,-659);
   // The loose strands continue relative to the printed fringe.
   ribbon([285,844,183,883-51*turn,28-17*wind,719+74*turn,-111,1003],11,31,2394,bowInk,.14);
   ribbon([284,841,88,887-66*turn,62+33*sigh,706+68*turn,-121,962],3.8,37,2397,bowInk,.09);
   ribbon([612,334,830,245-127*turn,936,311+43*wind,1265,107],37,49,2391,bowInk,.24);
   prop(early?'catchAir':'listenUp',0,0,1,0,0);
   // One beat of intake before the drum. Leave the contour of her cheek intact.
   if(!early){
     const state=n<2399?0:n<2406?1:n<2410?2:3;
     layer(()=>{clipShape('M270 800 Q287 793 314 805L314 814Q291 819 276 814Z');c.drawImage(img.listenUp,301,757,59,31,265,791,59,31)});
     mouthcel(293,805,36,16,.091,'#ffe6df',state,1,0,false);
     // The light crosses the edge of the visible pupil.
     const x=327-4*turn,y=666-6*turn,k=Math.sin(pi*Lt(2395,2412));
     if(k>0)fleck(x,y,3.2*k,5.9*k,'#fffdf4',.34)
   }
   ribbon([152,476,38,519-108*turn,42+33*wind,724-86*turn,120+41*wind,736-118*turn],3.7,54,2395,bowInk,.13,0,.51);
 });
}
function emberOnPetal(x,y){
 const n=real,t=Lt(2394,2416),a=Ls(2407,2415),hot=Ls(2367,2379)-Ls(2409,2415);
 const swell=1+.172*oscillate(2393,12)-.081*oscillate(2392,7);
 const air=oscillate(2391,27),bend=(n<2394?-36:0)+26*air-148*a;
 layer(()=>{
   c.translate(x,y);c.rotate(-.075-.13*air-.43*a);
   // The petals and the cold flame share a sharp split on their trailing edge.
   fallPetal(0,3,.126*air+.72*a,1.28-.162*air+.045*a,5.27+.32*air+1.54*a);
   if(hot>0)layer(()=>{
      c.scale(hot*(1+.081*air),hot*swell);
      const tip=-190-23*air,dx=19+bend;
      const d='M-5 9C-72 -6 -26 -52 -37 -91 Q-19 -81 -18 -68 C-20 -128 '+(dx+33)+' -133 '+dx+' '+tip+' C'+(dx+72)+' -123 19 -120 21 -72 Q41 -89 39 -118 C72 -67 47 -15 20 1 Q7 10 -5 9Z';
      inkpath(d,'#17203d',2.3,'#0037d5');
      const glint='M-2 5C-31 -1 -27 -22 -24 -44 Q-16 -35 -12 -32 C6 -52 '+(9+bend*.28)+' -73 '+(5+bend*.22)+' -115 Q'+(45+bend*.39)+' -77 17 -37 Q28 -44 36 -60 Q36 -4 -2 5Z';
      inkpath(glint,null,0,'#00c8d6');
      inkpath('M-8 3 Q-18 -6 -7 -21 Q-1 -15 1 -33 Q18 -7 4 1Z',null,0,P);
      inkpath('M-35 -16Q-45 -34 -35 -55Q-38 -35 -35 -16Z',null,0,'#8bdbd7')
   });
   for(let i=0;i<3;i++){
     const u=((n-2394+54+7*i)%18)/18;
     const s=Math.sin(pi*u)*hot;
     const xx=i===0?(n<2394?29:65)+12*air: i===1?-60:26+bend*.72;
     if(s>0){
        fleck(xx+27*u,-99-i*21-124*u,(i===2?9:6)*s,(i===2?17:11)*s,i===1?'#08bacc':'#153ccf',.7+.48*air)
     }
   }
 })
}

// Print separations let each of the eight ink shapes perform on its own peg.
const pigment=[[103,120,142],[190,15,44],[36,99,42],[177,124,28],[255,253,248],[110,24,91],[231,26,182],[149,9,188]];
let paperKites=null;
function separateInk(){
 let ca=surface(img.prism),g=ca.getContext('2d'),w=ca.width,h=ca.height,d=g.getImageData(0,0,w,h).data;
 let ink=pigment.map(()=>[w,h,0,0]),id=new Uint8Array(w*h);id.fill(255);
 for(let i=0;i<d.length;i+=4)if(d[i+3]>3){
    let k0=-1,res=Infinity;
    for(let j=0;j<pigment.length;j++){
      const [r,u,b]=pigment[j];const dist=(r-d[i])**2+(u-d[i+1])**2+(b-d[i+2])**2;
      if(dist<res){res=dist;k0=j}
    }
    id[i/4]=k0;
    const px=i/4%w,py=Math.floor(i/(4*w));
    if(d[i+3]>49){let q=ink[k0];q[0]=Math.min(q[0],px);q[1]=Math.min(q[1],py);q[2]=Math.max(q[2],px);q[3]=Math.max(q[3],py)}
 }
 return ink.map(([left,top,right,down],ix)=>{
    const x0=Math.max(left-2,0),y0=Math.max(top-2,0),local=createCanvas(Math.min(right+3,w)-x0,Math.min(down+3,h)-y0),ctx=local.getContext('2d');
    let t=ctx.createImageData(local.width,local.height),u=t.data;
    for(let y=0;y<local.height;y++)for(let x=0;x<local.width;x++){
      const j=(y+y0)*w+x0+x;if(id[j]!==ix)continue;
      let p=4*(y*local.width+x);u[p]=d[4*j];u[p+1]=d[4*j+1];u[p+2]=d[4*j+2];u[p+3]=d[4*j+3]
    }
    if(ix===3)for(let i=0;i<u.length;i+=4)if(u[i+3]){u[i]=163;u[i+1]=106;u[i+2]=24}
    ctx.putImageData(t,0,0);let k=.82,pre=surface(local,0,0,local.width,local.height,Math.round(k*local.width),Math.round(k*local.height));
    return ()=>c.drawImage(pre,x0,y0,local.width,local.height);
 });
}
function kinematic(x,y,rot,func,mag=1,dx=0,dy=0){
 layer(()=>{
    c.translate(x+dx,y+dy);c.rotate(rot);c.scale(mag,mag);c.translate(-x,-y);func();
 })
}
function hinged(x,y,axis,phi,draw){
 // Orthogonal projection of a stiff paper wing opening about its spine.
 layer(()=>{
   c.translate(x,y);c.rotate(axis);c.scale(1,Math.cos(phi));c.rotate(-axis);c.translate(-x,-y);
   draw()
 })
}
function wingedPress(i){
 const f=real-2416,osc=(period,lag=0)=>oscillate(2416+lag,period),draw=paperKites[i];
  const drift=0,shock=.064*hit34(2422+i*1.54,10)+.039*hit34(2518,8);
 const release=Ls(2576+i*1.8,2621+i*1.8);
 const phase=.08*f-i*.6;
 if(i===0){
   kinematic(253,875,.29*shock,()=>{
     draw();
     for(let j=0;j<2;j++){
      let u=((f+23*j)%64)/64;
      if(u>.85)continue;
      const v=smo(u/.85);
      const px=263-175*Math.cos(v*pi),py=150-85*Math.sin(pi*v)-60*v;
      const qx=px-10+42*Math.sin(v*pi+.3),qy=308-55*v;
      let d='M258 155 Q'+(208+127*v)+' '+(101-28*Math.sin(v*pi))+' '+px+' '+py+' Q'+qx+' '+(py+(qy-py)*.5)+' '+qx+' '+qy+' Q'+(198+118*v)+' 286 275 312Z';
      layer(()=>{c.globalAlpha=Math.min(.96,5*v,4*(1-v));inkpath(d,'#717e94',3,j?'#c3be88':'#8c9aae')})
     }
   })
 }else if(i===1){
   kinematic(244,879,-.019+.36*shock+.018*release,()=>{
     draw();
     for(let h=0;h<3;h++){
       let t=((f+h*31+9)%105)/105,k=Math.sin(pi*t);
       let cx=430+h*38+(h-1.4)*83*t,cy=253-229*t-34*k;
       if(t>.02&&t<.99)fleck(cx,cy,16*k,6*k,'#bb1434',.46+6*t+h*.6)
     }
   },1+.04*release);
 }else if(i===2){
   kinematic(259,905,-.33*shock+.027*release,draw);
 }else if(i===3){
   kinematic(260,909,.26*shock-.082*release,()=>{
     const edge='M975 26 L1110 -14 L1169 130 L1157 198 L1180 235 L1101 266 L975 239Z';
     const theta=.69*(1+osc(33,4)),half=theta*.939;
     layer(()=>{let mask=new Path2D('M955 3 L1108 -35 L1177 132 L1153 186 Q1070 245 980 242Z');mask.rect(-4,-4,1546,1034);c.clip(mask,'evenodd');draw()});
     // Rear wing, separate from the silhouette of the breast.
     kinematic(1139,231,.23-.32*osc(33,9),()=>{
       inkpath('M1154 237 Q1084 208 1042 124 Q1056 129 1073 137 Q1048 112 1048 72 Q1068 101 1093 112 Q1068 73 1082 51 Q1100 97 1141 124 Q1174 157 1154 237Z',null,0,'#996b23')
     });
     hinged(1133,232,.13,half,()=>{layer(()=>{clipShape(edge);draw()})})
   },1+.068*release)
 }else if(i===4){
   const angle=.086*osc(41);
   // White vein stays on the stem when the butterfly leaves it.
   const tail='M-24 0 H597 V667 L491 760 H-24 Z';
   layer(()=>{clipShape(tail);draw()});
   const dx=Math.max(0,f-39)*.323+91*release+119*Ls(2575,2605),dy=-46*load34(2499,41)-51*release-247*Ls(2570,2601);
   const near='M445 259 H978 L744 555 L525 731 L497 658 L593 599 L575 561Z';
   const far='M997 364 L747 551 L608 685 L575 756 H1043Z';
   kinematic(738,562,angle,()=>{
     for(let j=0;j<2;j++){
       hinged(738,562,-.781,(.61+.06*j)*(1+osc(27,12+j*1.6)),()=>{
          layer(()=>{clipShape(j?far:near);draw()})
       })
     }
     fleck(734,559,56,7,'#fffdf6',-.88);
   },1+.045*osc(39),dx,dy)
 }else if(i===5){
   kinematic(251,934,-.015+.31*shock-.017*release,()=>{
    draw();
    for(let j=0;j<3;j++){
      const t=((f+13*j)%47)/47;
      const rad=Math.sin(t*pi);
      fleck(1356+(37+59*j)*t,289-176*t+67*t*t,15*rad,24*rad,'#7c1959',t*1.52)
    }
   });
 }else if(i===6){
   kinematic(257,939,.21*shock,draw);
 }else {
   kinematic(1307,803,-.8*shock-.081*release,draw,1,0,-54*release)
 }
}
function scatterColours(){
 if(!paperKites)paperKites=separateInk();
 layer(()=>{
    c.translate(-252,-934);
    for(let i of [0,3,2,1,5,6,7,4])layer(()=>{
      if(i===5||i===4||i===3||i===2)c.globalAlpha=1-[0,0,.11,.19,.19,.16][i]*Ls(2588,2607);
      // Light lets the last row and the tilting mask take the foreground.
      c.globalAlpha*=(1-Ls(2590,2615)*[.65,.7,.7,.66,.67,.43,.28,.48][i]);
      if(i===1){
         const u=Ls(2577,2609);
         const pull=Ls(2438,2458)-Ls(2484,2505)+Ls(2522,2538)-Ls(2557,2572)+Ls(2579,2594)-Ls(2608,2620);
         c.translate(244-(real<2520?29:14)*pull,887-(real<2520?105:real<2570?90:65)*pull);
         c.globalAlpha*=1-.201*pull;
         c.rotate(-.096*u);c.scale(1+.138*u,1+.138*u);c.translate(-244,-887);
      }
      if(i===2){
         const u=Ls(2580,2614);
         c.translate(259,905);c.rotate(.067*u);c.scale(1+.098*u,1+.098*u);c.translate(-259,-905)
      }
      wingedPress(i)
    });
 })
}

function projectPart(k,first,last,x,y,w,h){
 const info=book['h'+score[k].s];
 const pos=info.advance[first]*w*.001,dist=(info.advance[last]-info.advance[first])*w*.001;
 p.save();p.beginPath();p.rect(x-dist/2,y-h*.562,dist,h*1.124);p.clip();
 vector(k,x-pos-dist/2,y,w,h,{project:true,align:0});p.restore();
}
function bigPaper(k){
 matte();
 beam(k+'0',508,117,k==='q'?161:130,k==='q'?198:247);
 if(k==='q') beam(k+'1',649,355,143,186);
 else beam(k+'1',508,357,194,247);
 if(k==='q') beam(k+'2',683,586,90,121);
 else beam(k+'2',508,602,129,247);
 if(sung(k+'3')>0){
   projectPart(k+'3',0,4,567,106,221,204);
   projectPart(k+'3',4,9,698,354,125,163);
   projectPart(k+'3',9,13,706,576,154,181);
 }
 beam(k+'4',508,99,138,171);
 if(sung(k+'5')){
    projectPart(k+'5',0,4,769,350,111,147);
    projectPart(k+'5',4,8,769,566,111,147);
 }
}
function splashIn(x,y,s){
 // Velocities are assigned to the ink fronts, then to the spray that detaches.
 const f=real-2412;
 const step=f<29?tap(f,2):f;
 const q=clamp(step/19);
 if(q===0)return;
 layer(()=>{
   c.translate(x,y);c.scale(s,s);
   if(q<1){
    let front=[];
    for(let i=0;i<=89;i++){
      let a=-2.12+i*.032;
      let speed=.55+r(i+57)*.64+.22*Math.sin(i);
      const dist=1965*clamp(q*speed+.24*(q*q+.01))*(1+.23*q);
      front.push([dist*Math.cos(a),dist*Math.sin(a)])
    }
    poly([[0,0],...front]);c.closePath();c.clip();
   }
   scatterColours();
 });
 for(let j=0;j<50;j++){
   let a=-1.96+r(j+195)*2.13;
   let u=clamp((step-2-14*r(j+10))/(15+32*r(j+227)));
   let length=(260+775*r(j+14))*(1-(1-u)**2);
   let m=Math.min(1,u*7,(1-u)*4);
   if(!m)continue;
   fleck(x+Math.cos(a)*length,y+Math.sin(a)*length+56*u*u,(4+r(j+72)**2*39)*m,(2+r(j+391)**2*15)*m,dyes[j%7],a+u*.6)
 }
}
const liftPlate=createCanvas(SW,360);
const lifted=liftPlate.getContext('2d');
function overprint(){
 // A second pass over the printed motifs follows the sung line, then sinks back into the paper.
 p.save();p.globalCompositeOperation='source-in';p.fillStyle='#bd381e';p.fillRect(0,0,1016,720);p.restore();
 const u=real<2520?[2458,2482]:real<2570?[2536,2560]:[2595,2608];
 layer(()=>{
  // Pull a little colour out of the paper under the active line. Avoid a hard box around it.
  const cues=real<2520?[2419,2458,2482]:real<2570?[2520,2536,2557]:[2573,2595,2608];
  for(let j=0;j<3;j++){
    const centre=120+240*j;
    const wash=c.createLinearGradient(0,centre-206,0,centre+206);
    for(let k of [0,.15,.28,.48,.67,.85,1])wash.addColorStop(k,'rgba(255,223,26,'+(.63*Math.sin(Math.PI*k)**1.63)+')');
    c.globalAlpha=Ls(cues[j]-4,cues[j]+2)-(j<2?Ls(u[j]-(real>=2570&&j===0?1:4),u[j]+2):0);
    c.fillStyle=wash;c.fillRect(0,centre-206,1016,412);
    if(c.globalAlpha>0){
      // Roll a dry paper-colour impression just past the live row of type.
      // It knocks down the inks beneath the letterforms without bleaching the rest of the design.
      lifted.clearRect(0,0,SW,360);
      lifted.drawImage(stamp,0,j*360,SW,360,0,0,SW,360);
      lifted.globalCompositeOperation='source-in';
      lifted.fillStyle='#ffdd19';lifted.fillRect(0,0,SW,360);
      lifted.globalCompositeOperation='source-over';
      layer(()=>{
        c.filter='blur(13px)';c.globalAlpha*=.98;c.drawImage(liftPlate,0,j*240,1016,240);
        c.drawImage(liftPlate,0,j*240,1016,240);
        if(real<2490){c.filter='blur(19px)';c.globalAlpha*=.87;c.drawImage(liftPlate,0,j*240,1016,240)}
      })
    }
  }
  for(let j=0;j<3;j++){
   c.globalAlpha= .988-(j<2?.931*Ls(u[j]-(real>=2570&&j===0?2:3),u[j]+(real>=2570&&j===0?1:3)):0)-(j<2?.051*Ls(2609,2617):0);
   c.drawImage(stamp,0,j*360,SW,360,0,j*240,1016,240)
  }
  p.save();
  p.globalCompositeOperation='destination-out';
  for(let j=0;j<2;j++){
    p.globalAlpha=(.642+.311*Ls(2609,2617))*Ls(u[j]-1,u[j]+5);
    p.fillRect(0,j*240,1016,240);
  }
  p.restore();
 });
}
function rainbow(){
 stock();bigPaper('q');
 origin(()=>{
  const dt=real-2416,k=0,zm=1;
  let a=Le(2416,2430);
  if(real<2520){
    splashIn(191+6*k,615,.628*zm);
      wakeTheInk();overprint();bowed(1);
  }else if(real<2570){
     splashIn(199,625,.648);
     overprint();bowed(1.035);
   }else{
     splashIn(229,727,.779);
     overprint();bowed(1.13);





  }
  for(let i=0;i<15;i++){
    const v=Lt(2447+11*i,2513+11*i);
    const a=-1.83+1.88*r(i+9),len=255+v*(695+122*r(i+32)),m=Math.min(1,v*6,4*(1-v));
    if(m>0){
      let px=215+Math.cos(a)*len,py=589+Math.sin(a)*len+46*Math.sin(4*v);
      fleck(px,py,m*(4+8*r(i+23)),m*(3+4*r(i+24)),i%5?dyes[i%7]:P,a+v*.7)
    }
  }
  if(real>=2609)for(let j=0;j<7;j++){
    const f=Lt(2609+2*j,2626+2*j);
    if(f>0&&f<1){
      const v=E(f);
      layer(()=>{
       c.translate(229,500);c.rotate(-1.17+j*.187);
       let len=1330*v,mag=(31+j*5)*(j===3?.85:1);
       poly([[14,0],[len*.54,-mag*Math.sin(pi*v)],[len,-8],[len*.32,mag*Math.sin(pi*v)]],dyes[j])
      })
    }
  }
  if(real>=2603)passingWhite();
 })
}

// A single eye hole holds its screen position across the cut to the profile.
// The intact mask is carried by its red loop, first seen in the dialogue.
function passingWhite(){
 const face=Lt(2603,2623),arrive=Ls(2603,2623),tether=Ls(2604,2619);
 const rise=1-(1-face)**2.54;
 const fold=Ls(2615,2624),x=295+159*arrive+143*Math.sin(pi*face)+12*fold;
 const y=855-486*rise-27*Math.sin(pi*face);
 const r=-.38+.71*Math.sin(face*pi)-.097*arrive+.401*fold;
 const k=.08+.055*rise+.116*arrive-.011*fold;
 layer(()=>{
   c.translate(x,y);c.rotate(r);c.scale(k,k);
   // A loop of thread flicks out above the forehead.
   const dx=137+391*(1-tether),sway=210*Math.sin(6*face);
   inkpath('M'+(10-106*fold)+' '+(-505+23*fold)+'Q'+(dx-330-137*fold)+' -781 '+(dx+sway)+' -990 Q'+(dx+242)+' -1064 '+(dx+301)+' -1221','#c72321',10);
   rotatePorcelain(fold);c.translate(-106*fold,23*fold);
   inkpath('M12 -548 Q15 -535 12 -511 Q-14 -491 16 -459','#dd2425',9)
 });
}
function rivenPlate(){
 if(real>=2639)return;
 const q=Ls(2626,2632),n=real,fill='#fbf0e6',ink='#16191f';
 const border='M537 352 C445 409 423 493 467 581 C471 597 439 635 401 706 Q397 713 407 711 L485 690 Q497 689 503 702 L512 718 Q517 725 525 725 Q517 729 531 744 C570 787 569 840 595 843 Q657 819 687 700 Q714 580 658 465 Q605 364 549 351 Q543 349 537 352Z';
 // Two throws: the back flange carrying the mouth separates before the cheek.
 if(n<2632){
    // The long point belongs to the split jaw. At first the lips sit lower on the face.
    inkpath('M423 534 Q431 627 372 732 L477 722 L581 822 L615 811 L520 579Z',null,0,Y);
    inkpath(border,ink,3.43,fill);
    inkpath('M548 353 Q641 418 672 578 C691 730 638 807 596 841 Q668 798 682 665 C695 535 636 394 548 353Z',null,0,'#ece2d9');
    inkpath('M549 352 C660 427 749 713 594 843',ink,1.9,null);
    inkpath('M515 722 Q529 726 548 716 Q534 729 520 730Z',null,0,ink);
    c.beginPath();c.ellipse(528,374,4.7,5.1,0,0,2*pi);c.fillStyle=ink;c.fill();
    if(n<2632){
      const v=Lt(2624,2632),whip=Ls(2624,2629),slip=Ls(2624,2626),pull=Ls(2625,2632);
      const x=528-178*pull,y=373-231*pull;
      const c1=542-188*whip,c2=321-169*whip;
      inkpath('M'+(x+5+3*v)+' '+(y+24*(1-slip))+' Q'+(x-8-19*pull)+' '+(y+13-45*pull)+' '+x+' '+y+
         ' C'+c1+' '+c2+' '+(332-155*pull)+' '+(191-238*pull)+' '+(496-351*pull)+' '+(53-312*pull),'#da1f22',4.17-1.4*v);
    }
    c.beginPath();c.ellipse(505,550,19.3,34.1,-.38,0,2*pi);c.fillStyle=ink;c.fill();
    inkpath('M489 521Q471 546 499 577 M486 514Q476 515 476 534 M489 524 C474 552 505 602 524 582',ink,1.8);
    const flash=Ls(2625,2630);
    if(flash>0){
       c.beginPath();c.ellipse(505,557-7*flash,17.6*flash,31.4*flash,-.37,0,2*pi);c.fillStyle='#ed1d21';c.fill();
       const seam=Ls(2626,2631);
       layer(()=>{
          c.beginPath();c.arc(505,550,7+186*seam,0,2*pi);c.clip();
          // The same fissure and edge of the socket will stay in the next drawing.
          layer(()=>{
            clipShape('M470 505L512 442L528 415L553 399L561 395L565 398L530 470L540 506L546 553L549 590L567 619L578 636L537 641L517 656L496 659L480 619L463 569Z');
            c.drawImage(img.veil,0,0);
          });
          inkpath('M537 571L552 568L560 575L569 567L559 551L552 548L553 536L558 516L566 510L579 499L596 494L600 487L601 490L625 465L604 490L602 493L598 494L579 500L564 515L559 519L556 541L557 544L573 565L583 561L601 580L624 591L629 600L637 604L643 609L651 621L645 619L631 633L616 646L586 636L587 633L610 641L615 638L619 640L646 617L636 608L626 604L621 594L600 584L581 564L575 566L571 571L560 580L553 574Z',null,0,ink);
          inkpath('M616 644L634 632L644 622L651 619L660 610L682 600L657 616L653 622L643 626L617 650Z M574 497L591 481L593 475L607 469L591 479L591 482Z',null,0,ink);
          inkpath('M538 623L543 629L535 648L533 651L526 654L520 666L501 693L515 665L534 644Z M518 658L488 662L481 675L487 663Z M552 626L575 647L587 661L574 640Z',null,0,'#dd1b22');

       })
    }
 }else{
    const out=Lt(2631,2639);
    for(let [i,[x,y,shard]] of [
       [608,554,'M552 536L556 526L554 520L561 518L565 508L575 504L581 494L596 488L600 479L614 466L631 494L632 508L645 518L651 547L650 563L659 581L648 586L636 582L627 599L611 592L602 592L597 581L580 570L568 565L553 546Z'],
       [603,748,'M517 727L537 706L546 692L558 696L560 685L558 679L565 671L563 661L581 647L605 637L599 658L602 668L602 690L618 709L617 724L610 734L604 755L588 770L579 774L569 786L557 781L550 765L538 758L539 751L528 746Z'],
       [629,495,'M624 464L645 466L654 462L660 470L668 506L680 525L685 545L678 554L657 547L648 539L646 513L638 503L625 499L623 490L628 476Z']
     ].entries())layer(()=>{
       c.translate(x-[365,299,101][i]*out,y+[-208,125,-399][i]*out);c.rotate((i===1?1:-1)*2.9*out);c.scale(1-out*.91,1-out*.9);c.translate(-x,-y);
       inkpath(shard,ink,2.7,fill);if(!i)inkpath('M564 514L596 490L611 473L600 490L609 496L597 492L578 517Z M613 584L632 565L635 557L630 569L624 571Z',null,0,ink);else if(i===1)inkpath('M521 725L547 710L536 722L525 731Z M568 657L571 658L583 677L580 675Z',null,0,ink)
    });
 }
 if(n>=2629)for(let i=0;i<7;i++){
    const s=Lt(2629+(i%3),2636+i*.68);
    const a=i*.62+1.70;
    fleck(503+Math.cos(a)*(53+288*s),559+Math.sin(a)*(88+241*s),9+11*s,2.7+6*s,fill,a+11*s)
 }
}
// The three-quarter cel. One opening disappears behind the cheek. On the near
// side, the hole and the thread describe shorter arcs than the pointed nose.
function rotatePorcelain(amount){
 if(amount<.01){prop('paperMask',545,637,1,0,0);return}
 const f=amount,cut=clamp((amount-.29)/.71),p=smo(cut),fwd=Math.sin(.5*pi*f);
 const dark='#191a1f',pale='#fcf4ec';
 const blend=(a,b,t=f)=>a+(b-a)*t;
 // Ink contours for face, edge and profile. The outer rim is a rigid cel; the
 // point comes around the far contour later than the eye.
 function stroke(a,b,progress=f){
    const pat=/-?[0-9.]+/g,values=b.match(pat);let i=0;
    return a.replace(pat,m=>String(blend(+m,+values[i++],progress))+' ')
 }
 const shell=stroke(
  'M16 -551 C-256 -546 -402 -239 -380 70 Q-377 180 -323 324 Q-316 341 -312 354 L-302 379 Q-283 419 -270 445 L-236 500 Q-222 523 -214 537 Q-204 551 -191 569 C-128 659 -87 732 -29 745 Q185 620 349 109 Q443 -305 186 -498 Q118 -546 54 -549 Q36 -552 16 -551Z',
  'M-69 -543 C-306 -403 -362 -181 -250 49 Q-239 90 -418 373 Q-429 392 -405 384 L-204 331 Q-173 329 -157 362 L-134 404 Q-123 421 -100 418 Q-121 432 -86 468 C15 578 14 712 80 721 Q242 659 318 354 Q384 49 241 -250 Q107 -505 -37 -540 Q-54 -545 -69 -543Z',
  .20*f+.8*p);
 const path=inkpath(shell,dark,7.5,pale);
 const rim=stroke('M16 -550 C258 -533 442 -302 343 116 Q205 601 -28 744 Q204 533 315 101 C417 -275 263 -518 16 -550Z','M-40 -539 C196 -370 286 1 282 38 Q310 521 78 719 Q244 654 294 272 C334 -54 173 -421 -40 -539Z');
 inkpath(rim,null,0,'#e8dfd3');
 const edge=stroke('M16 -551 C301 -522 426 -205 322 114 Q164 613 -29 745','M-40 -539 C224 -385 338 -4 287 278 Q254 608 79 720');
 inkpath(edge,dark,3.6);
 layer(()=>{
  c.clip(path);
  function port(x,y,w,h,ang){c.beginPath();c.ellipse(x,y,w,h,ang,0,2*pi);c.fillStyle=dark;c.fill()}
  port(110-261*fwd,47-77*f,-.38*Math.sin(f*pi)+49,116-28*f,-.38*f);
  if(f<.572)port(-267-124*Math.sin(f*pi),24-51*f,55*(1-f/.581),130-10*f,-.013-.34*f);
  port(12-106*f,-505+23*f,11,12,-.34*f);
  const nose=stroke('M-170 250Q-131 307 -120 322 Q-114 326 -109 319 L-55 249 Q-104 319 -112 331 Q-118 333 -124 326Z','M-338 174Q-358 251 -432 363 Q-430 380 -407 372 L-342 279 Q-390 373 -427 388 Q-440 385 -431 362Z',fwd);
  if(f<.766)inkpath(nose,null,0,dark);
  const lips=stroke('M-147 435 Q-104 443 -48 440 Q-95 455 -147 435Z','M-120 414Q-90 423 -42 394Q-84 429 -120 431Z');
  layer(()=>{c.translate(-90*Math.sin(pi*f),0);inkpath(lips,null,0,dark)});
 })
}

// The lip against the silhouette stays pinned. Vowels release the lower jaw independently.
function profileWords33(v,soft=0){
 const o=[0,2,5,8.6,12.8,10.2][v];
 const far=[26,23,29.3,26.32,31.2,24.9][v];
 const h=.28*o;
 const k=532.24+far+4*soft,iy=727.46-.15*o-7.7*soft;
 const brush='#16171c',base='#fbf2ed';
 inkpath('M502.9 719.4 Q511.9 725.1 527.58 727.62 L528 751 Q550.5 756 562 763 L586 730 L566 712 L524 710Z',null,0,base);
 inkpath('M503.09 721 Q518.15 728.46 531.67 728.21 L538.67 '+(744.78+h)+' Q552.76 '+(749.6+h)+' 562.64 763 L528 768 L498 738Z',null,0,Y);
 inkpath('M502.97 719.9 Q517.59 727.06 531.67 728.94 Q536.64 '+(733.45+h)+' 540.27 '+(744.64+h)+' Q559.45 '+(752.45+h)+' 567 765',brush,2.75);
 const end=' '+k+' '+iy;
 if(!v){inkpath('M531 728.42 Q545 722.11 561 726.57 Q550 726.1 531 728.42Z',null,0,brush);return}
 const lip='M531.63 728 Q'+(541+soft*1.1)+' '+(724.37-o*.22)+' '+(545+soft*2.36)+' '+(724.59-o*.18)+' Q'+(k-6)+' '+(724.69-2.67*soft)+end+' Q'+(k-8)+' '+(727.09+o*.44-2*soft)+' '+(542+soft*3)+' '+(728.68+o*.7)+' L531.63 728Z';
 inkpath(lip,null,0,brush);
 if(v>1)layer(()=>{
    clipShape(lip);
    inkpath('M537 727.4 Q545 '+(725.11-o*.12)+' '+(k-6)+' '+(726.61-3.5*soft)+' Q548 '+(728.72+o*.13)+' 542 '+(727.89+o*.18)+'Z',null,0,'#fffdf9');
    if(o>5)inkpath('M548 '+(729.3+o*.57)+' Q556 729 561 730 L559 735 H545Z',null,0,'#b36462')
 });
}
// The lower eyelid catches the red glaze on impact; a small lift at the very end of the sung phrase.
let redShut;
function echo33(){
 if(real<=2812){
   if(!redShut){
      const ca=surface(img.droop,460,453,182,158),g=ca.getContext('2d');
      const buf=g.getImageData(0,0,182,158),d=buf.data;
      for(let y=553;y<574;y++)for(let x=532;x<=566;x++){
         const i=((y-453)*182+x-460)*4;
         if(d[i+2]>d[i]+11&&d[i+1]>d[i]+6){
            d[i]=Math.min(235,d[i+2]*1.2+3);d[i+1]=d[i+1]*.12;d[i+2]=d[i+2]*.16
         }
      }
      g.putImageData(buf,0,0);redShut=ca
   }
   layer(()=>{clipShape('M466 491 L530 465 L590 495 L632 517 L613 554 L566 593 L526 603 L463 548Z');c.drawImage(redShut,461.6,453)});
 }
 if(real>=2815){
   const u=Ls(2814,2824);
   const phoneme=sungShape30();
   profileWords33(phoneme,u)
 }
}
// Eye first, then the skull follows. The neck rests against a separate collar plane.
function tilt33(){
 const n=real,rise=Ls(2749,2765),breath=Ls(2764,2773),air=Ls(2776,2789);
 const dipAtLove=Ls(2728,2740)-Ls(2742,2754);
 const a=-.0248*dipAtLove+.064*rise-.012*breath+.009*air-.032*Ls(2793,2806);
 const y=3.6*dipAtLove-2.6*rise+4*breath-3.4*air+2.4*Ls(2796,2804);
 return {angle:a*.64,ty:y*.57,x:850,y:746}
}
function eye33(){
 const s=Ls(2745,2751),at=Ls(2769,2774);
 const follow=(1-Ls(2802,2809)),dy=follow*(s*3.4-1.2*at);
 const mx=follow*(-7.7*s+1.45*at),my=follow*(-6.18*s+1.36*at);
 const black='#10151c';
 // Retain the original lashes, lid margin and the short pen hatching below the tear duct.
 const sclera='M520 556.4 Q528 552.9 529 548 C543 '+(541-dy)+' 575 '+(520-dy*.57)+' 584 515 C579.14 538.7 557.8 561.2 546 569.7 L542.36 570.7 L527.5 566.18Z';
 layer(()=>{
   clipShape(sclera);
   inkpath(sclera,null,0,'#fff8f1');
   c.translate(mx,my);
   inkpath('M528.5 546 L547 533 Q564.2 551.1 556.22 570.32 Q553.12 574.62 546.1 570.2 Q536 565.61 528.5 546Z',black,1.4,black);
   inkpath('M530.9 547 Q539 541 547 538 L553.84 549 Q557.19 560.6 554.93 569.48 L548.29 568.09 Q536.55 563.08 530.9 547Z',null,0,'#03b5ce');
   inkpath('M535 543 Q538 537 541 544 Q548 557 546 558 Q542 559 535 543Z',null,0,black);
   inkpath('M552 549 Q555 545 559 549 L556 551 L553 552Z',null,0,'#fff9f2')
 });
 inkpath('M521.1 556.5 L524 549.2 L530 545.8 L534.1 '+(546.7-dy)+' L529 '+(549-dy)+' Q525 552 521.1 556.5Z',null,0,black);
 inkpath('M542.8 572.3 Q552.1 563 560.71 557 Q554.4 563.16 542.8 572.3Z',null,0,black)
}
// Transition from the floating shell to the red iris. All artwork remains in the profile's peg coordinates.
function printProfile(){
 const n=real,atm=Lt(2680,2813);
 const h33=tilt33();
 const pivot=(act)=>kinematic(h33.x,h33.y,h33.angle,act,1,0,h33.ty);
 pivot(()=>{
 continueProfile();
 prop('open',0,0,1,0,0);tearEdge();
 if(n>=2811)echo33();
 if(n>=2687&&n<2815)profileWords33(sungShape30());
 if(n<2811){
   layer(()=>{clipShape('M460 438H649V604H460Z');c.drawImage(img.break,0,0)});
   if(n>=2733&&n<2746)lowerEye(n>=2735&&n<2742)
   if(n>=2746&&n<2809)eye33();
 }
 if(n<2804){
   const keys=[2687,2691,2695,2698,2701,2705,2708,2712,2715,2717,2721,2724,2727,2733,2737,2740,2743,2747,2751,2756,2759,2764,2771,2779,2785,2788,2791,2794,2798,2803];
   const vals=[2,4,3,2,1,2,3,2,0,3,5,2,4,2,3,4,1,3,2,4,1,4,0,1,2,3,2,2,4,0];
   let j=keys.findLastIndex(v=>v<=n);
   if(j>=0){
     let v=n-keys[j]>4?Math.min(1,vals[j]):vals[j];
     profileWords33(v)
   }
 }
 const osc=oscillate(2670,68),shock=offsetAt(2803);
 // Three individually inked locks. The wave reaches the tips after the shoulder and the outer edges lead the highlights.
 layer(()=>{
   c.translate(862,0);
   const age=n-2685;
   const w=(t,a=0)=>n<15?Math.sin(t*.17+a):.12*Math.sin(t*.088+a)+.74*load34(2685+age-t,28)-.53*load34(2734+age-t,23)+.88*load34(2782+age-t,22);
   const rise=n<15?.63*Le(0,9):Ls(2685,2701);
   const high=i=>rise*(36*w(age-i,-.8)+11*shock),mid=i=>rise*(49*w(age-i,.1)+16*shock),low=i=>rise*(42*w(age-i,1.21)+9*shock);
   const lay=(d,fill)=>inkpath(d,null,0,fill);
   // Preserve the two narrow gaps that cut into the upper plume.
   const a=high(9),b=high(17),v=high(24);
   lay('M263 193 C421 210 500 95 707 98 V368 L656 357 L327 266 L289 236 Z',hairInk);
   lay('M272 208 C365 '+(240+a*.26)+' 457 '+(163+b*.79)+' 541 '+(176+v*.75)+' L566 '+(179+v*.81)+' C508 '+(225+b*.76)+' 399 '+(286+a*.3)+' 272 208Z',Y);
   lay('M500 '+(225+b*.7)+' Q528 '+(203+v*.69)+' 578 '+(194+v*.9)+' Q553 '+(192+v*.86)+' 568 '+(178+v*.82)+' Q645 '+(151+v)+' 719 '+(176+v)+' L726 328 Q579 '+(314+v*.74)+' 392 '+(285+b*.32)+' Q404 '+(268+b*.46)+' 458 '+(277+b*.64)+' Q493 '+(273+b*.67)+' 529 '+(243+v*.8)+' L489 '+(249+b*.74)+'Z',Y);
   lay('M597 '+(151+v*.86)+' Q659 '+(147+v)+' 729 '+(65+v)+' L730 '+(157+v)+' Q659 '+(175+v)+' 597 '+(151+v)+'Z',Y);
   // Leading crest, the moving cyan plane and a thin ink silhouette underneath.
   const h=mid(7),j=mid(16),k=mid(22),q=mid(26);
   lay('M207 272 Q338 280 460 335 L720 355 V616 Q513 580 363 482 L246 330 Z',hairInk);
   lay('M389 '+(288+b*.36)+' Q523 '+(381+j*.83)+' 704 '+(266+k)+' L708 '+(219+v)+' Q622 '+(240+v)+' 530 '+(233+v)+' L499 '+(272+b*.58)+' Q445 '+(289+b*.44)+' 389 '+(288+b*.36)+'Z',Y);
   lay('M449 '+(525+j*.37)+' C553 '+(543+k*.9)+' 637 '+(461+q)+' 721 '+(493+q)+' L719 '+(548+q)+' Q606 '+(539+k*.81)+' 547 '+(568+k*.53)+' Q477 '+(567+j*.55)+' 449 '+(525+j*.37)+'Z',Y);
   lay('M207 282 C327 '+(362+h*.33)+' 545 '+(479+k*.85)+' 725 '+(440+q)+' L725 '+(484+q)+' C649 '+(475+q)+' 600 '+(489+k*.9)+' 513 '+(497+j*.7)+' L528 '+(502+j*.72)+' Q413 '+(546+j*.43)+' 291 '+(404+h*.16)+' Q245 340 242 321Z','#00bdcf');
   lay('M931 460 L624 '+(438+q)+' L682 '+(448+q)+' L706 '+(419+q)+'Z',hairInk);
 });
 });
 const osc=oscillate(2670,68),shock=offsetAt(2803);
 // The shoulder and lower lock sit in front of the long lock.
 layer(()=>{
   clipShape('M664 1080 L668 917 L740 859 L756 806 L785 792 L810 776 L864 737 L947 678 L972 667 L1050 671 L1105 678 C1195 639 1319 591 1412 569 Q1490 548 1578 544 V1087Z');
   color(Y,575,997,664,103);continueProfile();prop('open',0,0,1,0,0)
 });
 layer(()=>{
   c.translate(862,0);
   const age=n-2685;
   const w=(t,a=0)=>.12*Math.sin(t*.088+a)+.74*load34(2685+age-t,28)-.53*load34(2734+age-t,23)+.88*load34(2782+age-t,22);
   const low=i=>(n<15?.66*Le(1,12):Ls(2685,2701))*(42*w(age-i,1.21)+9*shock);
   const lay=(d,fill)=>inkpath(d,null,0,fill);
   // Tail curling behind the bare shoulder.
   const e=low(6),f=low(15),g=low(22);
   lay('M279 865 C361 859 451 788 504 750 L746 629 V1022 H506 C428 1026 397 988 320 901Z',hairInk);
   lay('M491 '+(827+f*.7)+' Q591 '+(694+g)+' 722 '+(666+g)+' L724 '+(766+g)+' Q628 '+(744+g)+' 491 '+(827+f*.7)+'Z',Y);
   lay('M313 887 C468 '+(977+e*.41)+' 485 '+(735+f*.72)+' 720 '+(761+g)+' L724 '+(859+g)+' C530 '+(828+f*.8)+' 443 '+(1001+e*.5)+' 313 887Z','#00bdcf');
   lay('M273 872 C348 907 401 '+(1051+e*.33)+' 567 '+(956+f*.71)+' C625 '+(905+g)+' 669 '+(914+g)+' 711 '+(898+g)+' V1062 H320Z',Y);
 });
 pivot(()=>{
 ribbon([982,183,1117,214,1302,107,1620,30],3.25,66,2663,hairInk,0);
 ribbon([1076,260,1238,301,1470,125,1669,273],6,76,2690,hairInk);
 ribbon([968,439,1060,566,1211,631,1291+48*osc,571],4.3,64,2675,hairInk);
 });
 ribbon([1067,777,1258,542,1392,696,1717,538],5.3,70,2702);
 pivot(()=>{
 ribbon([893,584,899,647,1017,638,1100+18*shock,655+26*osc],2.5,42,2688,hairInk,0);
 ribbon([548,157,338,158,432,468,310+7*osc,505],3.8,37,2689,hairInk,0,0,.24);
 });
}
function lowerEye(shut){
 layer(()=>{
  clipShape('M466 491 L530 465 L590 495 L632 517 L613 554 L566 593 L526 603 L463 548Z');
  const cel=shut&&img.blinkMask||img.droop;
  c.drawImage(cel,shut?2.34:1.6,shut?-1.15:0)
 })
}
const shellOut='M29 853 L106 673 L76 598 L81 448 L193 376 L216 376 L219 431 L238 486 L260 503 L277 526 L307 570 L375 602 L389 675 L434 745 L444 794 L400 926 L330 1011 L280 988 L276 887 L213 816 L152 782 Z';
const spec = [[137,305,71,87],[222,278,39,49],[389,648,32,46],[177,827,42,53],[237,902,37,48],[451,782,68,91],[510,869,37,34],[422,888,88,106]];
// Isolate the one contiguous ceramic mask so the nearby floating flakes can be exposed independently.
let facePlate=null;
function ceramic(){
 if(facePlate)return facePlate;
 const src=surface(chipped(),0,0,473,1024),ctx=src.getContext('2d');
 const da=ctx.getImageData(0,0,473,1024),a=da.data;
 const marked=new Uint8Array(473*1024),stack=[625*473+160];
 while(stack.length){
    const j=stack.pop();
    if(j<0||j>=marked.length||marked[j]||a[4*j+3]<48)continue;
    marked[j]=1;
    for(let d of [-474,-473,-472,-1,1,472,473,474])stack.push(j+d);
 }
 for(let i=0;i<marked.length;i++)
   if(!marked[i]&&!marked[i-1]&&!marked[i+1]&&!marked[i+473]&&!marked[i-473])a[4*i+3]=0;
 ctx.putImageData(da,0,0);return facePlate=src;
}
// The lower plate moves independently, taking the teeth with it. The fracture reuses this pivot.
function jawSwing33(f){
 const slack=Ls(2729,2744),bounce=Ls(2744,2755),exit=Ls(2761,2778);
 const u=(slack*.89-.34*bounce+.45*exit);
 const twist=-.099*u-.021*slack*oscillate(2751,46);
 c.translate(408-19*u,799+29*u);c.rotate(twist);c.translate(-408,-799);
}
let releaseShell33;
function splitLower33(){
 const arc='M175 810 L205 772 L212 768 L237 750 Q263 731 280 726 L297 724 L302 729 L310 736 L316 740 L324 749 L331 757 L348 777 L364 797 L381 806 L396 801 L406 799 L411 779 L391 766 L382 755 L369 747 L372 725 L369 711 L398 682 L476 677 L472 1044 L206 1044 L208 929 L192 840Z';
 if(real<=2729){c.drawImage(ceramic(),0,0);return}
 if(!releaseShell33){
   releaseShell33=surface(ceramic());const pin=releaseShell33.getContext('2d');
   pin.globalCompositeOperation='source-atop';pin.strokeStyle=B;pin.lineJoin='round';pin.lineWidth=4.15;pin.stroke(new Path2D(arc))
 }
 layer(()=>{
   const path=new Path2D(arc);path.rect(0,0,480,1048);c.clip(path,'evenodd');
   c.drawImage(releaseShell33,0,0)
 });
 layer(()=>{jawSwing33();clipShape(arc);c.drawImage(releaseShell33,0,0)})
}
function shakeShell(){
 const n=real,air=catch34(2688,11),back=catch34(2726,10),climb=catch34(2752,13),tug=catch34(2786,7),hold=1-Ls(2794,2802);
 // The upper rim strains into the wind, the heavy jaw follows and briefly swings back.
 const k=hold*(-.13*air+.204*back-.17*climb+.096*tug+.022*offsetAt(2698));
 const tx=(-26*air+27*back-18*climb+15*tug)*hold,
       ty=(9*air-17*back+19*climb-15*tug+4*offsetAt(2764))*hold;
 layer(()=>{
   c.translate(167+tx,626+ty);c.rotate(k);c.translate(-167,-626);
   splitLower33();
 });
}
let freeInk;
function flakeInk(){
 if(freeInk)return freeInk;
 freeInk=surface(chipped());
 const g=freeInk.getContext('2d');g.globalCompositeOperation='destination-out';g.drawImage(ceramic(),0,0);g.globalCompositeOperation='source-over';return freeInk;
}
function looseShards(){
 const n=real,h=Ls(2801,2815),air=Ls(2685,2715)+.32*(1-Ls(2677,2685));
 for(let [i,[x,y,w,v]] of spec.entries()){
    const f=Lt(2680+i,2811),start=Ls(2681,2717);
    const twist=.109*(i+.63)*oscillate(2683+i*9,78+5*i)*air*.46+3*h*r(i);
    const dx=(.33+.7*r(43+i))*(i===2?14:36)*oscillate(2645+i*10,79+6*i)*air*.46+h*233*(i%2?-1:1),
          dy=(.8+r(52+i))*(i<2?21:i===7?11:28)*oscillate(2661+i*6,63)*air*.46+h*(i<2?-199:i===2?170:235);
    const grace=i===5?Ls(2716,2737)-Ls(2741,2760):0;
    const gust=i<2?(Ls(2700,2725)-Ls(2727,2747)):0;
    // Two edge chips break the eddy at different speeds. Each keeps its original silhouette.
    const blown=i===4?Lt(2722,2781):i===6?Lt(2742,2796):0;
    const run=blown*blown*(1.39-.39*blown);
    const vx=i===4?run*170-49*Math.sin(blown*pi):i===3?-117*Ls(2728,2806):run*1133,vy=i===4?run*300-22*Math.sin(blown*pi):i===3?65*Ls(2732,2795):14*Math.sin(8.3*blown)-223*run;
    kinematic(x+w*.5,y+v*.5,twist+run*(i===4?-2.96:5.24),()=>{
       c.drawImage(flakeInk(),x,y,w,v,x,y,w,v)
    },1+.046*Math.sin(10*f+3*i)*air,dx+(i?12:40)*gust+vx-13*grace,dy+(i?32:8)*gust+vy+9*grace);
 }
}
function veiled(){
 const n=real,b=catch34(2624,9),th=catch34(2667,9);
 const I=offsetAt(2624);
 const s=.903+.129*Le(2624,2638)+.084*th;
 layer(()=>{
   c.translate(895+50*b+6*I+30*th,515+29*b-14*th-6*I);
   c.scale(s,s);c.rotate(-.066+.058*b+.016*offsetAt(2635));c.translate(-691,-520);
   c.drawImage(img.veil,0,0);rivenPlate();
   ribbon([766,358,791,217,985,285,1323,58],26,94,2610,hairInk,.23);
   ribbon([735,307,885,131,1071,240,1169,30],12,70,2620,hairInk,.24);
   ribbon([861,415,935,457,1063,250,1278,316],26,119,2621,hairInk,.32);
   ribbon([842,522,891,495,998,533,1161,355],7,76,2610,hairInk,.04);
   ribbon([706,584,772,674,848,471,1036,507],8,78,2662,hairInk,.23);
 });
 if(frame>=495)splinters(496,537,1223,363,-.41,9,755,true)
}
// The plate is 3:2. Its whole width is visible. Complete the drawing outside the original top and bottom edges.
function continueProfile(){
 const l=(path,col)=>inkpath(path,null,0,col);
 l("M962 8 Q1110 -52 1222 -146 L1279 -146 L1173 -46 Q1110 -7 1087 8Z M1160 8 Q1184 -6 1275 -44 Q1220 -20 1165 8Z M1314 8 Q1331 -16 1336 -46 L1378 -138 L1493 -138 L1416 -46 Q1373 -18 1349 8Z M1436 8 Q1491 -25 1510 -46 L1567 -138 L1620 -138 V8Z",hairInk);
 l("M1012 8 Q1040 -11 1091 -27 Q1064 -16 1033 8Z",aqua);
 l("M714.5 1016 L680 1077 H1205 L1161 1016 L1108 1016 L1094 1020 L837 1020 L803 1016Z",hairInk);
 l("M720.7 1016 L691 1071 H749 L769 1016Z M834 1019 L828 1067 H834 L838 1019Z M1144 1016 L1176 1071 H1199 L1157 1016Z",aqua);
 l("M843 1018 Q840 1054 845 1071 H1124 Q1115 1036 1108 1018Z","#f6ece6");
}
function crackedShot(){
 layer(()=>{
    const k=SW/W;
    c.setTransform(k,0,0,k,0,(SH-H*k)/2);
    printProfile();
    if(frame<642)shakeShell();
    else{
      const n=frame;frame=n-199;fracture();frame=n;
      splinters(641,663,172,620,2.42,12,1128)
    }
    looseShards()
 })
}
// One printing plate for the moving shell. Use only ink that differs from the bare paper; the yellow reference field is always on the background level.
let shell;
function chipped(){
 if(shell)return shell;
 shell=surface(img.break);
 const ctx=shell.getContext('2d'),sheet=ctx.getImageData(0,0,1536,1024),d=sheet.data;
 for(let i=0;i<d.length;i+=4){
   const R=d[i],G=d[i+1],B=d[i+2],s=clamp((R-118)/90)*clamp((G-90)/88)*clamp((G-B-24)/71);
   d[i+3]=Math.round(d[i+3]*(1-s))
 }
 ctx.putImageData(sheet,0,0);return shell;
}

let endInk;
function tearEdge(){
 // Draw on the same paper grid as the original cel. Keep the slightly soft edge under the 2.8× insert lens.
 if(!endInk){
    const img0=surface(img.open,593,697,48,45),g=img0.getContext('2d');
    const a=g.getImageData(0,0,48,45),pix=a.data;
    for(let m=707;m<=734;m++){
       const v=(m-707)/27,b=608.67+11.56*v-.36*v*(1-v)+.059*Math.sin(10*v);
       for(let x=Math.floor(b)-5;x<=b+5;x++){
          const j=((m-697)*48+x-593)*4;
          const d=Math.abs(x-b);
          const t=smo(clamp((m-707)/4))*smo(clamp((735-m)/2));
          if(d>3.8||m>=731&&pix[j]<150)continue;
          const w=1.236-.29*v+.09*Math.sin(8*v),u=smo(clamp((w+.93-d)/1.77));
          const id=j-8*4;
          for(let k=0;k<3;k++){
              const raw=pix[id+k],target=[235,20,26][k];
              const v=raw+(target-raw)*u;
              pix[j+k]=pix[j+k]*(1-t)+t*v
          }
       }
    }
    g.putImageData(a,0,0);endInk=img0
 }
 c.drawImage(endInk,593,697)
}


// The eye socket, teeth, cheek and the seven flakes are ten separate islands of ink on the approved print.
let gravel;
function collectGravel(){
 const base=surface(img.chips),g=base.getContext('2d'),w=base.width,h=base.height;
 const d=g.getImageData(0,0,w,h).data,test=new Uint8Array(w*h),bits=[];
 for(let i=0;i<test.length;i++)if(d[4*i+3]>26)test[i]=1;
 for(let i=0;i<test.length;i++)if(test[i]===1){
   let todo=[i],x0=w,y0=h,x1=-1,y1=-1,points=[];test[i]=2;
   while(todo.length){
     const a=todo.pop(),x=a%w,y=Math.floor(a/w);points.push(a);
     x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
     for(let b of [a-1,a+1,a-w,a+w])if(test[b]===1){test[b]=2;todo.push(b)}
   }
   if(points.length<350)continue;
   // One contour contains the teeth and a nearly separate cheek.
   // The two touch in a narrow line where the dark outlines overlap.
   if(points.length>128000){
     const cheek=[],other=[];
     for(let j of points){
        const x=j%w,y=Math.floor(j/w);
        (x<Math.max(568,Math.min(706,635+(y-315)*.83))?cheek:other).push(j)
     }
     points=other;x0=617;
     const x=304,y=102,w0=417,h0=317;
     const cc=createCanvas(w0,h0),gc=cc.getContext('2d'),ink=gc.createImageData(w0,h0);
     for(let j of cheek){
       let o=((Math.floor(j/w)-y)*w0+j%w-x)*4;
       ink.data[o]=d[j*4];ink.data[o+1]=d[j*4+1];ink.data[o+2]=d[j*4+2];ink.data[o+3]=d[j*4+3];
     }
     gc.putImageData(ink,0,0);
     bits.push({size:cheek.length,px:x+w0*.5-.5,py:y+h0*.5-.5,bw:w0,bh:h0,tiny:surface(cc,0,0,w0,h0,Math.ceil(w0*.66),Math.ceil(h0*.66)),cheek:true});
   }
   let bw=x1-x0+5,bh=y1-y0+5;
   const cc=createCanvas(bw,bh),gc=cc.getContext('2d'),sheet=gc.createImageData(bw,bh),b=sheet.data;
   for(let j of points){
     let o=((Math.floor(j/w)-y0+2)*bw+j%w-x0+2)*4;
     b[o]=d[j*4];b[o+1]=d[j*4+1];b[o+2]=d[j*4+2];b[o+3]=d[4*j+3];
   }
   gc.putImageData(sheet,0,0);
   const tiny=surface(cc,0,0,bw,bh,Math.ceil(bw*.58),Math.ceil(bh*.58));
   bits.push({size:points.length,px:(x0+x1)*.5,py:(y0+y1)*.5,bw,bh,tiny});
 }
 return bits.sort((a,b)=>a.cheek?-1:b.cheek?1:b.size-a.size).sort((a,b)=>a.cheek?1:b.cheek?-1:0)
}
function debris(){
 if(!gravel)gravel=collectGravel();
 const n=real,air=Ls(2825,2844),breath=Ls(2841,2905),view=.239+.064*(1-air)+.013*(1-breath);
 // Vary release time, restitution and spin with mass, then land on the original marks.
 const flight=[11,43,22,26,41,17,54,28,73,89];
 for(let [i,{px,py,bw,bh,tiny}] of gravel.entries()){
   const duration=flight[i]||i*5+18,age=n-2825;
   const t=clamp(age/duration),u=age-duration;
   const dir=px<780?-1:1,spread=dir*(75+218*r(i+44));
   const height=(i===0?466:i===1?448:i===2?590:797+267*r(i));
   let x=spread*(1-t)**1.36+Math.sin(i+5*t)*Math.sin(t*pi)*(27+i*7);
   let y=-height*(1-t*t);
   let turn=(i%2===0?1:-1)*(1.17+i*.59)*(1-t);
   const light=i>2&&i!==9;
   if(u>0){
     const length=i===9?7.3:(light?13:9)+i*.533;
     const cycle=u/length,peak=Math.floor(cycle),b=cycle-peak;
     const energy=peak>3?0:Math.pow(i===9?.398:light?.373:.279,peak);
     const kick=energy*4*b*(1-b);
     y-=kick*(54+68*r(i))*(i===0?.53:i===9?.586:1);
     x+=kick*(i===9?22-5*peak:dir*(12+24*r(i+35)));
     turn+=kick*dir*(i===9?.49:.26+.071*i)
   }
   if(i===0){
      // The projecting left edge makes first contact. Spin reverses as the right edge finds the floor.
      if(u<=0){
        turn+=-.204*smo(t);
        x-=Math.pow(t,2)*46;y-=Math.pow(t,4)*12
      }else{
        const age=u/12.83,arc=Math.floor(age),q=age-arc;
        const strength=Math.pow(.305,arc);
        const hop=4*q*(1-q);
        const roll=1-0.695*q;
        const arcF=arc%2?-1:1;
        x=-46*strength*roll+6*hop*strength;
        y=-12*strength*roll-58*hop*strength;
        turn=arcF*strength*(-.204+.267*q+.214*Math.sin(pi*q));
      }
   }
   if(i===9&&u<=0){
     // One arc into frame, then a short, progressively weaker pair of impacts.
     const q=clamp((age-39)/50);
     x=-329*(1-q)+19*Math.sin(q*pi);
     y=-847*(1-q)*(1+.96*q);
     turn=4.06*(q-1)-.19*Math.sin(q*pi);
   }
   if(i===1&&u<=0){
     x=-288*(1-t)+32*Math.sin(pi*t);y=-936*(1-t)*(.98+.619*t);
     turn=3.52*(1-t)+.39*Math.sin(pi*t)
   }
   const xx=756+view*(px-887)+x,yy=622+view*(py-443.5)+y;
   if(yy+view*(bw+bh)<-3)continue;
   layer(()=>{
     c.translate(xx,yy);c.rotate(turn);let k=view+(i===1?.071*(1-t):i===9?.312*(1-Ls(2887,2911)):0);c.scale(k,k);
     c.drawImage(tiny,-bw*.5,-bh*.5,bw,bh)
   });
   if((i>3&&i!==9)||u<0||u>26)continue;
   for(let j=0;j<4;j++){
     let f=clamp((u-j*1.26)/(13+2*j)),sz=(3+4*r(i+j))*Math.sin(f*pi);
     if(!sz||f>=1)continue;
     let s=xx+(j%2?-1:1)*(17+139*r(i*3+j))*f;
     fleck(s,yy+bh*view*.41-(31+57*r(j+i))*Math.sin(pi*f),sz*1.3,sz*.64,j%2?'#fffdf7':'#9e7629',.72+5*f)
   }
 }
 for(let i=0;i<13;i++){
   const t0=2827+i*3.17,dur=29+i*2.71,p=Lt(t0,t0+dur);if(!p||p>=1)continue;
   const wave=54*oscillate(2838+4*i,71)*Math.sin(pi*p);
   const x=741+(i%2?-1:1)*(32+273*r(i))*Math.cos(p*.42*pi)+wave;
   const y=554-650*(1-p*p)+59*r(i)+96*p;
   const scale=(.167+.298*r(10+i))*Math.min(1,p*9,(1-p)*4);
   fragment(x,y,r(i)*pi+6.36*p,scale,0)
 }
}

// Each contour lives in the same local coordinate space as the print, y offset 240.
const headPieces=[
  [[[134,429],[86,348],[89,233],[161,162],[207,123],[207,192],[169,229],[156,257],[153,308],[142,341],[167,402]],-317,-398,-.32],
  [[[207,192],[231,250],[261,280],[233,321],[211,349],[211,369],[193,414],[167,402],[142,341],[153,308],[156,257],[169,229]],101,-672,.52],
  [[[211,349],[258,294],[272,284],[292,321],[347,364],[305,392],[263,378],[239,395],[191,416],[211,369]],-109,-339,.94],
  [[[134,429],[167,402],[183,415],[192,448],[215,480],[192,532],[112,563],[39,618],[129,459]],-462,166,-.61],
  [[[183,415],[239,395],[263,378],[305,392],[357,373],[382,418],[372,447],[382,467],[366,511],[408,543],[404,567],[363,554],[302,483],[258,493],[192,532],[215,480],[192,448]],-425,-179,-.34],
  [[[191,534],[262,498],[299,486],[352,546],[325,528],[229,568]],202,471,.77],
  [[[273,538],[326,526],[381,565],[316,651]],-79,632,1.07],
  [[[316,651],[381,565],[379,672],[319,724],[282,703]],-78,539,-.52],
  [[[374,494],[388,461],[422,453],[437,504],[441,609],[405,702],[321,767],[294,722],[322,724],[377,672],[381,566],[412,559],[391,531],[366,508]],171,582,-.83],
  [[[135,155],[156,82],[216,58],[186,112]],286,-330,1.51],
  [[[215,93],[237,45],[265,29],[259,73]],-482,-117,-2.03]
];
const slabs=[];
function edgeSlab(i,points){
 if(slabs[i])return slabs[i];
 const u0=Math.floor(Math.min(...points.map(p=>p[0]))-5),v0=Math.floor(Math.min(...points.map(p=>p[1]))-5);
 const u1=Math.ceil(Math.max(...points.map(p=>p[0]))+5),v1=Math.ceil(Math.max(...points.map(p=>p[1]))+5);
 const ca=createCanvas(u1-u0,v1-v0),g=ca.getContext('2d');
 g.translate(-u0,-v0);
 const trace=new Path2D();
 for(let [j,[x,y]] of points.entries()){
   if(j)trace.lineTo(x,y);else trace.moveTo(x,y);
 }
 trace.closePath();g.clip(trace);
 g.drawImage(chipped(),0,-240);
 g.globalCompositeOperation='source-atop';
 if(i<5){
    g.beginPath();g.ellipse(162,385,48,31,1.021,0,2*pi);g.fillStyle='#fff8f2';g.fill()
 }
 g.lineJoin='round';g.strokeStyle='#181920';g.lineWidth=3.7;g.stroke(trace);
 slabs[i]=()=>c.drawImage(ca,u0,v0);
 return slabs[i];
}
function fracture(){
 const p=.125*e(443,448)+.875*Math.pow(t(447,458),1.63),z=.135*e(442,449);
 layer(()=>{
  c.translate(0,240);
  for(const [i,[points,dx,dy,turn]] of headPieces.entries())layer(()=>{
    const [x,y]=points.reduce(([x,y],[u,v])=>[x+u/points.length,y+v/points.length],[0,0]);
    if(i>=5&&i<=8&&real>=2802){c.translate(0,-240);jawSwing33();c.translate(0,240)}
    c.translate(x+p*dx,y+p*dy);c.rotate(p*turn);c.scale(1+z*(i%3-1),1+z*(i%3-1));c.translate(-x,-y);
    edgeSlab(i,points)();
  });
  // The ring shears away on its own axis when the red glaze separates.
  if(real>=2803&&real<2813){
    if(!gravel)gravel=collectGravel();
    const {tiny,bw,bh}=gravel[1],u=Lt(2803,2813);
    layer(()=>{
      c.translate(164-32*u+34*Math.sin(u*pi),385+248*u*u-49*u);c.rotate(.99-2.77*u);
      let m=.249+.071*u;c.scale(m,m*(.66+.34*Ls(2803,2812)));
      c.drawImage(tiny,-bw*.5,-bh*.5,bw,bh)
    })
  }
  if(frame>=452)return;
  const q=smo(t(443,451.62));
  const {angle:a,ty}=tilt33();
  const ax=305*(1-Math.cos(a))+193*Math.sin(a),ay=193*(1-Math.cos(a))-305*Math.sin(a)+ty;
  const px=164+(381+ax)*q, py=385-(70-ay)*q-Math.sin(q*pi)*26;
  layer(()=>{
   if(real===2810)c.translate(ax,ay);
   if(real===2810)clipShape('M504 335 Q530 310 546 299 L570 290 L564 336 L508 367Z');
   c.translate(px-(real===2810?ax:0),py-(real===2810?ay:0));
   const flight=Math.sin(q*pi);
   const size=1+.17*flight-.53*q;
   if(real===2810){c.translate(3.7,-1.7);c.scale(.9,.87)}
   c.rotate(-.32+.305*q);
   if(flight>.25){
      const L=168*(flight-.25)/.75+41,H=19*size*flight;
      inkpath('M5 '+(-H)+' Q'+(-.51*L)+' '+(-H*.39)+' '+(-L)+' '+(6+13*q)+' Q'+(-.63*L)+' '+(H*.04)+' 0 '+H+' Z',null,0,'#ed1721');
      if(flight>.61)fleck(-L-23,15+18*q,8*flight,3.35*flight,'#d7151e',-.28)
   }
   c.rotate(-.21+.124*q);
   c.beginPath();c.ellipse(0,0,22*size,36*size,-.6*flight,0,pi*2);
   c.fillStyle='#ee1821';c.fill();
   c.lineWidth=Math.max(.9,2.6*size*(1-.7*flight));c.strokeStyle='#a1141a';c.stroke();
   if(q<.8)fleck(-8*size,-18*size,2.4*size,7*size,'#ffb9aa',.65*flight);
  });
 });
}


function projected(){
 stock();
 if(real>=2685&&real<2826){
   matte();
   const part=(key,first,to,y=82,w=88,h=124)=>{
     const e=book['h'+score[key].s].advance;
     p.save();p.translate(15,y);p.beginPath();p.rect(-3,-h*.53,3+(e[to]-e[first])*w*.001,h*1.1);p.clip();
     vector(key,-e[first]*w*.001,0,w,h,{project:true,align:0});p.restore()
   };
   if(real<2705)part('q9',0,4,71,73,107);
   else if(real<2727){part('q10',0,2,58,62,88);part('q10',2,5,146,62,88)}
   else if(real<2751){part('q11',0,3,65,82,109);part('q11',3,6,168,66.5,98)}
   else if(real<2779)part('q12',0,4,65,71.5,102);
   else if(real<2804){part('q13',0,4,65,72,100);part('q13',4,6,165,73,100)}
   else vector('q14',19,636,91,137,{project:true,align:0});
 }else if(real>=2826&&real<2834){
   lantern();
   p.save();p.setTransform(1.5,0,0,1.5,0,0);
   p.globalAlpha=1-Ls(2827,2834);vector('q14',19,636,91,137,{project:true,align:0,full:true});p.restore()
 }else lantern();
 if(frame<525)veiled();
 else if(frame<653)crackedShot();
 else if(frame<665){
   const v=2.405+.432*Le(2813,2825)+.032*offsetAt(2815),x=979-123*Ls(2813,2826)+11*offsetAt(2817);
   crop('open',545,553,v,x,413);
   layer(()=>{c.translate(x,413);c.scale(v,v);c.translate(-545,-553);tearEdge();echo33();
     const roll=Lt(2813,2822);
     const gleam=Math.sin(roll*pi);
     if(gleam>0)layer(()=>{
        c.translate(550+3*roll,552+4*roll);c.rotate(-.63);c.scale(gleam,gleam);
        inkpath('M-2.36 -1.98L.27 -2.8L1.42 -.94L.63 2.19L-.68 .72Z',null,0,'#fff9ed');
     })});
   const arc=Lt(2813,2825);
   if(arc<.88)layer(()=>{
      const fly=(q,px,py,theta,s)=>{const [u,v,w,h]=spec[q];c.save();c.translate(px,py);c.rotate(theta);c.scale(s,s);c.drawImage(flakeInk(),u,v,w,h,-.5*w,-.5*h,w,h);c.restore()};
      fly(4,388-819*arc,449+564*arc*arc,-.24-2.8*arc,1.99+.81*arc);
      fly(1,151-400*arc,78-207*arc,-.88+4.33*arc,1.21+.16*arc);
      fly(3,292-701*arc,648+312*arc,-.41+3.2*arc,1.04+.41*arc)
   })
 }else if(frame<772)debris();
}
// The red droplet arrives on 笑. A thread draws one last groove around the three lines.
function endcard(){
 color('#0e161e',-100,-100,1900,1500);
 const n=real;
 const s=Ls(4475,4559),wait=Ls(4556,4563),lift=Ls(4573,4596);
 origin(()=>{
  const anchorX=439.897,anchorY=417.706;
  const tension=Ls(4475,4490),t=Lt(4475,4554),gone=Ls(4558,4591);
  const theta=pi*.6,loop=324;
  // A moving taper with slight radial runout and a short, soft second impression.
  const point=v=>{
    let theta=pi*.59+v*2*pi*1.19;
    let rad=290+10.8*Math.cos(3*theta+.13)+7.7*Math.cos(5*theta+v*.24)-62*Ls(4561,4596);
    return [508+Math.cos(theta)*rad,334+Math.sin(theta)*rad*.91]
  };
  const [px,py]=point(0);
  const pull='M439.897 417.706 C449 497 548 503 522 565 Q495 622 '+px+' '+py;
  let a=Lt(4479,4499),b=Ls(4533,4554),spin=clamp((n-4499)/(4563-4499));
  inkCord(pull,b,a,3.34,'#e03030',293);
  const high=spin*.95+.05*smo(spin),low=.069*Ls(4535,4554)+.931*gone;
  if(low<high){
    layer(()=>{
      for(let j=0;j<2;j++){
       c.translate(508,334);c.rotate(.015*b+.192*gone);c.translate(-508,-334);
       c.beginPath();let i=0;
       for(let s=low;s<high;s+=.0021,i++){
        let [x,y]=point(s);
        x+=j*(3+5*Math.sin(23*s))*(x-508)/290;
        y+=j*(5+4*Math.cos(26*s))*(y-334)/290;
        if(i)c.lineTo(x,y);else c.moveTo(x,y)
       }
       c.lineWidth=j?1.18:3.39;c.strokeStyle=j?'#82323c':'#d53137';c.stroke();
       if(!j){
        c.save();c.translate(...point(high));c.rotate(.37+high*7.5);fleck(0,0,7,4.3,raku,-.12);c.restore()
       }
      }
    })
  }
  if(real<score.z2.at[2]){
    let tail=Lt(4475,4537);
    let sz=9.16+1.95*(1-tension)+1.59*Math.sin(tail*pi)+2.96*Math.max(0,oscillate(4475,12.857))**2;
    redSeed(anchorX,anchorY,sz,0,1+.23*(1-tension))
  }
  layer(()=>{
    let mag=1.487+.157*s-.106*wait;
    c.translate(anchorX,anchorY-27*wait-13*lift);
    c.scale(mag,mag);c.translate(-461,-405);
    for(let k=20;k<=22;k++)letter(k)
  });
  if(n>=4563){
    let all=Ls(4590,4600);
    const v=11*offsetAt(4573);
    layer(()=>{
      c.globalAlpha=1-all;
      printWord('GO BACK',510,452-8*lift+v,216+18*lift,english.e6b.at,{fill:'#ee4541',align:.5,kick:6});
    });
  }
 })
}


// The phone pivots at the knot of the red cord. Thumb and phone travel together.
const wristCut='M-35 692H221 L282 825V1109L270 1163 Q248 1184 184 1199H-35Z';
const holdCut='M-35 -20H1070V1599H-35V1194H184Q241 1180 271 1156 L282 1109V825L221 692H-35Z';
function palmPass(id,turn){
 const source=img[id];
 layer(()=>{clipShape(holdCut);c.drawImage(source,0,0,1024,1536)});
 layer(()=>{
   c.translate(228,1176);c.rotate(turn);c.translate(-228,-1176);clipShape(wristCut);
   c.drawImage(source,0,0,1024,1536)
 })
}
function phoneClose(){
 const n=real,s=Le(2983,2992),p=Le(2983,2994);
  const tilt=-.009,hoist=Ls(2983,3005);
 const id=dip(2993,4)?'hush':'glass';
 layer(()=>{
    c.translate(552,317);c.rotate(tilt);
    c.scale(1.073,1.073);c.translate(-421,-685);

   ribbon([673,191,1042,406,992,876,1455,1034],91,160,2980,hairInk,.27,0,.41);
   ribbon([586,208,807,244,1136,178,1255,829],8,153,2976,hairInk,.11);
   ribbon([694,426,849,868,1276,936,1369,752],39,161,2991,hairInk,.17);
   palmPass(id,.078+.085*hoist);
   ribbon([804,585,867,905,1271,959,1364,1141],12,127,2968,hairInk,.21);
   ribbon([216,327,47,583,241,619,156,698],3,36,2992,hairInk,0,0,.86);
   if(n>=2995){
    const t=Ls(2995,3010);
    layer(()=>{
     c.translate(228,1176);c.rotate(.078+.085*hoist);c.translate(-228,-1176);
     fleck(59.1,768.1,2.02+.71*t,4.01+2*t,R,-.303);
    })
   }
 });
}
// After the split the glaze stays with the singer. In the handset
// the light is only a reflection sweeping through an empty white socket.
function ghostPrint(x,y,k,angle,flare=0){
 layer(()=>{
   c.translate(x,y);c.rotate(angle);c.scale(k,k);c.translate(-356,-644);
   prop('shard',0,0,1,0,0);
   c.translate(359,650);
   c.beginPath();c.ellipse(0,0,76.4,76.25,0,0,2*pi);c.fillStyle='#fffaf1';c.fill();c.strokeStyle='#1a1718';c.lineWidth=3.2;c.stroke();
   c.clip();if(flare>0){
      c.translate(139*(1-flare),0);c.rotate(.27);
      c.beginPath();c.ellipse(0,0,76,107,0,0,2*pi);c.fillStyle=R;c.fill();
      color(P,-33,-44,46,5);
      color(P,-42,-32,21,4);
   }
 })
}
function phoneView(){
 const t=Lt(3009,3034),u=catch34(3009,11),launch=Ls(3023,3038);
 const px=528,py=349,k=.745,turn=.026;

 // A sweep of hair frames the reverse angle.
 ribbon([1193,-163,635,225,1201,599,845,881],73,113,3000,hairInk,.19);
 ribbon([1199,-201,495,139,1224,618,800,834],5,121,3012);
 ribbon([-207,-320,269,212,-117,466,74,896],34,92,3011,hairInk,.22,0,.47);
 layer(()=>{
   c.translate(px,py);c.rotate(turn);c.scale(k,k);c.translate(-512,-512);
   // Reverse field. Keep the right hand on the nearest rail. Only the physical housing turns.
   layer(()=>{c.translate(1024,0);c.scale(-1,1);prop('palmCam',0,0,1,0,0)});
   layer(()=>{
     c.translate(1024,0);c.scale(-1,1);
     clipShape('M301 380 V198 Q301 144 351 144 H671 Q720 144 720 201 V634 Q713 654 720 669 V734 Q709 755 720 772 V835 Q720 877 673 877H349 Q301 877 301 831 V528 C323 475 331 430 319 404 Q316 366 301 382 Z');
     c.translate(1024,0);c.scale(-1,1);
     color('#10141a',295,139,438,742);
     for(let i=0;i<3;i++){
       const d=Lt(3007+i*5,3032+i*4);
       if(d>0&&d<1){
         const radius=72+286*d;c.beginPath();c.arc(525,545,radius,-2.16,4.02);c.lineWidth=2.6+4*(1-d);c.strokeStyle='#533237';c.stroke()
       }
     }
     for(let j=0;j<6;j++){
       const rot=j*.977+t*(1.5+.49*r(j)),length=177+116*t+77*r(j+5);
       fragment(512+length*Math.cos(rot),513+1.13*length*Math.sin(rot),rot+t*4,.32+.47*r(j+3),0,true)
     }
     ghostPrint(529+9*u,554+16*Math.sin(t*pi),.438+.163*Le(3009,3028),-.43+.84*u,Ls(3013,3022))
   });
 });
 if(real>=3019){
  const f=Lt(3019,3034);
  const v=Lt(3023,3035);
  const x=547+344*smo(v)-9*Math.sin(pi*f),y=383-91*v-181*Math.sin(pi*v)**2;
  fallPetal(x,y,9.09*f-2.8,(.187+1.21*Ls(3019,3028)-.81*Ls(3028,3035))*Le(3019,3024),f*4.65);
 }
}
function petalTravel(n){
 const q=clamp((n-3035)/94);
 return 890-1001*q+53*Math.sin(2*pi*q)
}
function offScreen(){
 const u=Lt(3035,3129);
 fallPetal(petalTravel(real),292-118*Math.sin(pi*u)-56*Math.sin(4*pi*u),6.29+8.41*u,.59-.103*u+.07*Math.sin(8*u),4.65+11*u)
}

// Four upright portraits grow into two opposing rows of six. No proxy heads.
function edition(top){
  const n=real,duet=n>=3137,offset=top?1:0;
  const u=duet?Lt(3137,3343):Lt(2932,3137);
  const count=duet?6:4;
  const gap=1016/count;
  const beat=90/7;
  const start=duet?3137:2932;
  for(let i=-1;i<=count+5;i++){
    const k=i+offset*2;
    const x=gap*(i+.5)-(n-start)*(duet?8/3:4);
    if(x<-.58*gap||x>1016+gap*.58)continue;











    const blink=start+Math.round(beat*(1+(k*3+5)%7*.6));
    const solo=duet&&(i===5||i===4),late=solo?i===5?1:11:19;
    const listen=duet?Math.round(3174+beat*.5*(7-i)+offset*beat+late):Math.round(3040+28*(5-i));
    const stays=duet&&!top&&i===5;


    const settle=stays?3345:duet?Math.round(3319+beat*.5*(3-i)+offset*beat*.5):listen+Math.round(beat*3.32);
    const rise=Ls(listen-5,listen+4)*(1-Ls(settle-3,settle+4));
    const up=n>=listen&&n<settle;
    const release=duet?Ls(3247+(i%3)*5+offset*13,3257+(i%3)*5+offset*13)*(1-Ls(3287+offset*13,3304+offset*13)):0;
    const shut=dip(blink,4)||dip(listen-5,3)||dip(settle,3);
    let id=shut?'hush':dip(listen-2,4)||dip(settle-3,3)?'riser':up?'sky':'glass';
    // Each row sees the passing petal in its own local space. Follow it past zenith.
    const aim=stays&&n>=3313?497+122*Ls(3322,3334):duet?508:petalTravel(n);
    const gapToMark=aim-(x-16);
    const tHead=n-listen;
    if(up&&id==='sky'){
      const loft=duet?(gapToMark>=-146?3:5):3;
      const centre=duet?Math.abs(gapToMark)<114:Math.abs(gapToMark)<95;
      const toRight=gapToMark>(duet?81:58);
      if(tHead>=loft)id='highUp';
      if(tHead>=loft+2&&(centre||toRight))id='overHead';
      if(tHead>=loft+6&&toRight&&n<settle-7)id='follow';
      if(!duet&&tHead>=loft+4&&gapToMark< -176)id='sky';
      if(n>=settle-5)id='highUp';
    }
    const scale=gap*.000889;
    const wrist=-.055*rise-.044*release-.018*Number(solo)*rise;






    layer(()=>{
      c.translate(top?1016-x:x,top?0:720);
      c.scale(top?-1:1,top?-1:1);
      const w=duet?290:438;
      const sweep=duet?0:Math.max(0,1-Math.abs(n-(start+21+Math.round(beat*.75*i)))/13);
      const hue=Math.min(11,Math.round(11*(rise+sweep)));
      c.translate(0,duet?21:25);c.scale(scale,scale);
      c.translate(-512,-1536);palmPass(id+w+(hue<11?'q'+hue:''),wrist);

    })
  }
}
function parade(){
 const n=real;stock();
 origin(()=>{
   if(n<3343){


     if(n<3137){
       if(n>=2983&&n<3009)return phoneClose();
       if(n>=3009&&n<3035)return phoneView();
       edition(false);

       if(n>=3035&&n<3133)offScreen();

     }else{

       edition(false);edition(true);

       if(n>=3177){
         const life=Ls(3177,3210),death=Ls(3318,3343);
         const germ=.98+.26*catch34(3271,10)+.055*hit34(3319,6);
         const ray=Ls(3261,3285);
         if(n>=3261&&n<3325){
           for(let j=0;j<3;j++){
             const t=Lt(3261+12*j,3297+j*13);
             if(t<=0||t>=1)continue;
             layer(()=>{
               c.translate(506,361);c.rotate(.47*j+3.7*t);
               orbitShape(24+t*113,-.87,1.33,4.7*Math.sin(pi*t),j===1?R:P);
               orbitShape(24+t*113,2.44,4.38,2.2*Math.sin(pi*t),j===1?P:R)
             })
           }
         }
         for(let i=0;i<8;i++){
           const t=Lt(3179+i*12,3249+i*13);
           if(t>0&&t<1)fragment(i%2?1082-1200*t:1203*t-67,365-52*Math.sin(t*9+i),t*9,.28+r(i)*.23,0)
         }
         const p=Lt(3326,3343),m=Ls(3320,3326);
         let sx=508,sy=369;
         layer(()=>{
           c.translate(sx,sy);c.scale(germ,germ);c.rotate(-.16+.116*death);
           if(n<3326){
             ghostPrint(0,0,(.171+.046*m)*life,0,ray);
           }else{
             for(let h=0;h<5;h++){
               let a=h*1.26-.571,dr=Lt(3326,3338+h);
               if(dr<1)fragment((36+229*dr)*Math.cos(a),-26+124*dr**2+(56+203*dr)*Math.sin(a),a+dr*7.3,(1-dr)*(.41+.77*r(h+15)),0,h===3)
             }
           }
         });
         if(n>=3326){
          let tx=sx+(579-sx)*p+99*Math.sin(pi*p),ty=sy+(479-sy)*p*p-58*Math.sin(pi*p);
          let z=20-14*p**2;
          fleck(tx,ty,z,z*1.07,raku,2.342*p)
         }
       }
     }
     return;
   }
   if(n<3427)quietWind(n);
   else{
     // Run back down the same exposure chart during the reverse scratch.
     let k=n-3427;
     temp(3426-k*4.54,()=>{real=frame;quietWind(real)});
     real=n;
     for(let i=0;i<3;i++){
       const x=144+318*Ls(3428,3439)+49*i-11*Ls(3427+3*i,3435+3*i);
       poly([[x,60],[x+34,40],[x+34,80]],i>=3-Math.ceil((k+1)/3)?B:'#941e24')
     }
     if(k>8){
       const a=[275,420,595];
       for(let j=0;j<3;j++){
         let y=a[j]+31*r(j+Math.floor(k/2)),h=2+8*r(k+4*j);
         color(rub,0,y,1017,h);color(B,r(j+k)*934,y,50,h-1)
       }
     }
   }
 })
}
function quietWind(n){
 const u=Le(3343,3350),v=Ls(3383,3396),h=Le(3397,3407),breath=offsetAt(3397);
 const punch=Ls(3384,3404);
 const k=.302+.277*punch;
 const ox=550+39*punch;
 const oy=734+28*punch;
 const id=n<3352?'waiting':n<3384?'awaken':n<3390?'waiting':n<3397?'bowB':'draft';
 const bank=-.023*v;







 breathFigure(id,495,1536,k,ox,oy,bank,()=>{
   ribbon([603,371,827,549,686+248*v,960,984+61*v,1480-407*v],4.4,59+40*v,3351,hairInk,0,0,.862);
   ribbon([228,433,179-145*v,671,175-80*v,1224,46-109*v,1583-306*v],8.2,77+69*v,3351,hairInk,.11,0,1.18);
 },()=>{
  ribbon([248,463,91-98*v,678,135,814,107-54*v,1018],8.5,46+35*v,3350,hairInk,.24,0,.93);
  if(n<3354){
    let u=Ls(3343,3354),x=583+7*u,y=595+4*u;
    fleck(x,y,24*(1-u),24*(1-u),raku,-.28);
    if(u>0)orbitShapeLocal(x,y,22+92*u,10*(1-u));
    function orbitShapeLocal(x,y,d,l){layer(()=>{c.translate(x,y);orbitShape(d,pi*.21,pi*1.82,l,raku)})}
  }
  if(n>=3384)tiedWind(id);
  if(n>=3382){
    let take=Ls(3382,3411);
    ribbon([662,452,780,835,1073,817,972,1156],6.4*take,87,3373,hairInk,.15,0,.83)
  }
 });
}

// Wind reaches the light tie first. The locks answer a few frames later,
// the far black ribbon reaches its greatest height on the second intake.
function bowedUnderlayer(guide,left,at){
 const away=left?-1:1;
 // A hanging section stays behind the shorter curling tips at each cut.
 const length=guide.length-1;
 const base=left?[[194,643,37],[187,756,61],[176,905,83],[172,1097,75],[219,1311,80],[225,1514,68],[161,1693,33],[125,1835,0]]:
 [[600,379,49],[673,491,87],[711,633,99],[770,858,111],[836,1048,115],[880,1262,92],[836,1451,73],[798,1622,46],[870,1798,0]];
 const body=base.map(([x,y,w],i)=>{
    const u=i/(base.length-1),lag=u*16;
    const q=Math.min(length,Math.round(length*u*.87));
    const sway=.46*oscillate(at+lag,64,left?.41:-.34);
    return [x+.37*u*(guide[q][0]-x)+away*(84*u+36)*u*sway,
       y+u*31*.46*oscillate(at+lag,48),w];
 });
 flowing(body,'#10151b',.23,'#00b9c5',0);
 const lift=body.map(([x,y,w],i)=>{
   const u=i/(body.length-1);
   return [x+away*(w*(.63+u*.71)+u*(35+59*.46*oscillate(at+11*u,61))),
           y-139*u,w*(.4+.104*Math.sin(8*u))];
 });
 flowing(lift,bowInk,.19,'#00bbc8',0);
 const tip=guide.map(([x,y,w],i)=>{
   const u=i/length;
   return [x+away*(w*(.71+.57*Math.sin(7*u-1.1))+u*(39+60*.46*oscillate(at+11*u,58))),
      y-93*u,.32*w];
 });
 flowing(tip,bowInk,0);
 for(const p of guide)p[2]*=left?1.16:1.25;
}
function returningLock(left,n){
 const resting=left?
 [[223,652,46],[213,755,66],[205,864,67],[204,973,70],[204,1073,74],[207,1187,78],[211,1291,83],[214,1418,84],[211,1534,86],[217,1764,43],[219,1890,0]]:
 [[667,408,79],[687,506,93],[721,597,72],[724,704,76],[753,817,73],[772,920,77],[792,1042,79],[811,1159,87],[821,1295,88],[830,1422,88],[836,1540,84],[845,1701,65],[831,1865,23],[825,1910,0]];
 const lifted=left?
 [[223,652,46],[211,745,65],[200,828,64],[154,935,61],[138,1035,55],[148,1111,50],[184,1209,37],[201,1304,20],[172,1366,9],[122,1398,4],[74,1361,0]]:
 [[667,408,79],[693,506,94],[727,597,82],[781,702,83],[853,797,82],[922,914,74],[945,1017,60],[933,1116,40],[882,1178,32],[841,1224,22],[836,1270,16],[857,1316,11],[915,1331,6],[953,1302,0]];
 const L=resting.length-1,pulse=(d)=>Ls(3386+d,3398+d)-.44*Ls(3401+d,3416+d)+.285*Ls(3416+d,3429+d);
 const walk=resting.map(([x,y,w],i)=>{
  const u=i/L,d=(left?1.33:0)+u*6.41;
  const p=pulse(d),sway=.46*oscillate(3345+16*u,71,left?.46:-.36);
  const ar=.46*oscillate(3374+4*u,31,left?.68:1.21),curl=Ls(3385+d,3403+d);
  const glide=(left?-1:1)*(29*sway+15*ar+56*curl*ar);
  const rise=p+(1-p)*Math.max(0,sway)*.035;
  return [x+(lifted[i][0]-x)*rise+u**1.5*glide,y+(lifted[i][1]-y)*p+u**2*26*ar,w+(lifted[i][2]-w)*p]
 });
 if(!left)inkpath('M581 314Q650 178 745 342Q790 420 827 575L699 548Z',null,0,bowInk);
 bowedUnderlayer(walk,left,3346);
 flowing(walk,'#18191e',0);
 const gate=Ls(3387,3402);
 for(const side of [-1,1]){
    const wisp=walk.map(([x,y,w],i)=>{
      const u=i/L,sw=.46*oscillate(3369+i*2,64,side*.36);
      const d=1-(u<.74?0:smo((u-.74)/.26));
      return [x+side*(w*.94+d*(21*Math.cos(i*.88)-19+u*(26+26*sw))),y+d*(-62+u*(41+23*sw)),i===0||i===L?0:(2.35+1.51*Math.sin(i*.88))*d]
    });
    flowing(wisp,'#101418',0);
 }
 const arc=walk.map(([x,y,w],i)=>{
   let t=i/L,dis=left?.25*Math.cos(t*8.4+1):.48*Math.cos(t*7);
   return [x+w*dis,y,Math.max(.07,w*(left?.19:.207)*(.86+.36*Math.cos(t*11-1.5)))]
 });
 const second=walk.slice(1,left?7:9).map(([x,y,w],i)=>{
    const d=left?-1:1;
    return [x+d*w*(.62+.13*Math.cos(i*.92)),y,w*(left?[0,.05,.11,.085,.047,0]:[0,.057,.118,.156,.15,.094,.046,0])[i]];
 });
 flowing(second,'#00b1bf',0);
 if(left){
    arc[0]=[186,689,0];arc[1]=[196,762,2.23];arc[2][0]+=5;
    flowing(arc,'#00c1cf',0);
    return null
 }
 arc[0]=[683,383,16];arc[1]=[712,484,14.4];arc[2][0]=740;
 flowing(arc.slice(2).map(([x,y,w],j)=>[x-15-w,y,j===0?0:w*.08]),'#9095a7',0);
 return (behind=false)=>{
   if(!behind)inkpath('M556 300Q607 237 677 332 Q713 374 740 452 L716 593 L661 643 Q628 435 556 300Z',null,0,'#17181d');
   const end=arc.slice(2);
   end[0]=[734+16*gate,591,11];
   end[1][0]=741+(end[1][0]-741)*.76;
   const streak=[[541,295,0],[566,274,5],[608,287,7.5],[642,321,10.3],[674,379,13],[710+6*gate,492,13],...end];
   layer(()=>{if(!behind)clipRect(489,191,390,463);flowing(streak,'#05c0ce',0)});
   if(behind)return;
   inkpath('M573 322 Q622 354 644 544 Q613 358 573 322Z',null,0,'#818797');
   inkpath('M641 514 Q666 629 647 698 Q666 665 658 552Z',null,0,'#18191e')
 }
}
function breathFigure(id,ax,ay,k,x,y,a,under,over){
 layer(()=>{
   c.translate(x,y);c.rotate(a);c.scale(k,k);c.translate(-ax,-ay);
   returningLock(true,real);const crown=returningLock(false,real);crown(true);under();
   inkpath('M579 525Q636 527 661 594L691 665 Q666 643 646 677 L575 616Z',null,0,'#181920');
   layer(()=>{
     // Registered from the outline of her cheek down to the edge of her sleeve.
     const arm=id==='draft'?'Q636 709 673 777 Q703 780 710 806Q720 825 701 857 Q766 923 790 981 Q813 1045 780 1138L750 1217 L743 1243':'Q635 761 679 825 L716 883 L754 922 L791 1000 L798 1056 L777 1146 L750 1217 L743 1243';
     clipShape('M-36 -36 H1000 V415 L722 438 Q649 529 628 650 '+arm+' L721 1372 L715 1402 L710 1445 L712 1494 L728 1554 H343 L350 1201 L307 1070 L294 1014 L294 955 L305 930 Q316 902 352 887 L334 877 Q312 870 303 842 Q264 835 265 823L272 802 Q257 779 250 776 L204 760 L172 741 L110 718 H-36 Z');
     prop(id,0,0,1,0,0)
   });
   if(id==='draft')inkpath('M676 779 Q699 780 709 804 Q716 826 702 858 L700 855 Q714 826 705 805 Q700 785 676 779Z',null,0,'#171920');
   crown();
   inkpath('M148 614 Q138 713 183 784 Q143 747 134 706 Q134 741 143 777 Q125 748 123 675Z',null,0,'#181a1e');
   inkpath('M153 676 Q183 767 228 784 Q200 777 153 676Z',null,0,'#25282c');
   inkpath('M260 778 Q279 801 268 817 Q264 829 293 839 Q266 834 266 826 Q271 802 260 778Z',null,0,'#15171a');
   inkpath('M621 637 C648 698 668 776 722 818 Q688 764 657 640Z',null,0,'#19191f');
   over()
 });
}

function singUp(v){
 // A profile needs a new lip silhouette against red paper, too.
 const open=[.018,.236,.36,.69,1,.72][v];
 const d=3.1+open*16.2;
 layer(()=>{
   clipRect(173,450,85,56);
   inkpath('M180 450H202Q202 467 219 482 Q220 496 200 505 H180 Z',null,0,rub);
   inkpath('M203 430 Q202 454 203 455 C208 468 213 476 '+(213+open*3)+' 486 Q217 493 210 497 Q199 500 198 510 L191 526 H281 V428Z',B,2.54,'#fcebe6');
   c.translate(213.4,479.5);c.rotate(-.107);
   const d1='M0 '+(-d)+' Q'+(13+7*open)+' '+(-d*.91)+' '+(14+11*open)+' 9 Q10 '+(d*.94)+' 2 '+d+' Q5 3 0 '+(-d)+' Z';
   if(!v){
    inkpath('M0 -2 Q12 1 21 6 Q8 6 0 0Z',null,0,B);return
   }
   const path=inkpath(d1,B,2.1,'#361d22');
   layer(()=>{
     c.clip(path);
     inkpath('M7 '+(-d+1)+' Q23 '+(-d*.85)+' 22 '+(-d*.28)+' Q1 '+(-d*.53)+' 7 '+(-d+1)+'Z',null,0,'#fff9ef');
     c.beginPath();c.ellipse(15,d*1.25,11,d*.99,.31,0,2*pi);c.fillStyle='#d9807e';c.fill()
   });
   c.stroke(path)
 })
}
function redWind(id){
 if(id==='ruby'||id==='haze'){
   const turn=Ls(3474,3505),pulse=offsetAt(3486),lift=Ls(3492,3501);
   ribbon([314,223,224+40*lift,392,221,886-436*lift,74-65*turn+471*lift,1224-319*turn-88*lift],26,145,3420,hairInk,.24,0,.43);
   ribbon([311,280,180,340,178,1042-439*lift,15+505*lift,1191-271*turn-187*lift],4.7,105,3423,hairInk,.06,0,.68);
   ribbon([1026,486,1164,849,1393,767,1517,1176],23,181,3447,hairInk,.12,0,.64);
   ribbon([1048,431,1101,826,1243,604,1306,908],4,113,3430,hairInk,.19);
   ribbon([1017,244,1355,247,1294,1153,1726,972-330*turn],52,166,3410,hairInk,.29);
   ribbon([1114,402,1217,807,1594,725,1579,1310-214*turn],11,193,3411,hairInk,.11,0,.72)
 }else{
   ribbon([639,238,997,22,1348,271,1677,-57],68,138,3483,hairInk,.29);
   ribbon([615,379,971,736,1237,231,1681,599],44,218,3480,hairInk,.18);
   ribbon([659,418,692,871,1048,606,1862,1041],58,174,3477,hairInk,.31);
   ribbon([674,462,839,825,1271,484,1834,901],6.3,121,3486)
 }
}
function redFace(id){
 const v=vowel('fire'),front=id==='ruby'||id==='haze';
 if(front){
   const closed=id==='haze';
   mouthcel(closed?695:700,closed?733:734,67,36,-.012,closed?'#faece9':'#ffede8',v);
   ribbon([340,336,283,555,168+93*Ls(3493,3502),945-167*Ls(3494,3502),85+386*Ls(3493,3502),925-31*Ls(3492,3502)],9,99,3435,hairInk,.31,0,.95);
   ribbon([406,409,340,551,413,652,327,777],3.8,53,3453,hairInk,0,0,.84)
 }else{
   if(id==='redTurn')mouthcel(313,531,39,21,.371,'#fdece6',v,1);
   else if(id!=='arc'){singUp(v);tightenEye()}
   ribbon([683,305,983,452,1371,254,1653,555],13,175,3492,hairInk,.24);
   ribbon([826,332,1137,649,1313,258,1687,663],4,151,3490);
   ribbon([693,516,874,793,1263,648,1652,971],19,151,3499,hairInk,.39);
   ribbon([551,574,593,707,716,649,853,783],5,93,3480,hairInk,.12)
 }
}
// The jaw checks on 傷. The shoulders catch up a few frames later.
// Follow the outline of the neck between the two registration marks.
function withdrawal(k,x,y,angle){
 const press=Ls(3518,3526)-Ls(3527,3541);
 const dip=Ls(3521,3530)-Ls(3532,3547);
 const breathe=offsetAt(3529);
 const loosen=Ls(3535,3548);
 const phi=-.137*press+.042*breathe-.046*loosen;
   const tx=20.8*press+3.6*breathe+3*loosen,ty=5*press-6*breathe+3.6*loosen;
   const sx=1.12*dip,sy=-5.4*dip+2.3*offsetAt(3532)+1.84*Ls(3532,3547);


 const H=(X,Y)=>[tx+444+(X-444)*Math.cos(phi)-(Y-664)*Math.sin(phi),ty+664+(Y-664)*Math.cos(phi)+(X-444)*Math.sin(phi)];
 layer(()=>{
   c.translate(x,y);c.rotate(angle);c.scale(k,k);c.translate(-342,-407);
   redWind('rising');
   // Neck from the jaw opening to the stand collar.
   const L=H(324.7,644.5),RR=H(550.2,644.5);
   const lo=[351+sx,695.1+sy],hi=[546+sx,695.6+sy];
   const path=v=>v.join(' ');
   const left='M'+path(L)+' Q'+path([L[0]+13.7-7*press,(L[1]+lo[1])*.5])+' '+path(lo);
   const right='M'+path(RR)+' Q'+path([hi[0]-5.5,(RR[1]+hi[1])*.5])+' '+path(hi);
   const rc=[hi[0]-5.5,(RR[1]+hi[1])*.5];
   inkpath(left+' L'+path([lo[0],lo[1]+2.4])+' L'+path([hi[0],hi[1]+2.4])+' L'+path(hi)+' Q'+path(rc)+' '+path(RR)+' L'+path(H(550,642))+' L'+path(H(325,642))+'Z',null,0,'#fcece6');
   inkpath(left,'#17171b',3.83);inkpath(right,'#17171b',3.62);
   // Three tapered locks cast across the neck.
   const p1=H(421.5,644),p2=H(485.7,644),p3=H(545,644);
   const center=[394+sx,695+sy],end=[483+sx,695+sy];
   const sweep=(P,Q,width,tail,arc)=>{
     const l=P[1]-2.3,h=Q[1]+1.3;
     const M=(P[0]+Q[0])/2+arc;
     inkpath('M'+(P[0]-width)+' '+l+' Q'+(M-width*.53)+' '+(l*.55+h*.45)+' '+(Q[0]-tail)+' '+h+
             ' L'+(Q[0]+tail)+' '+h+' Q'+(M+width*.72)+' '+(l*.55+h*.45)+' '+(P[0]+width)+' '+l+' Z',null,0,'#211f24')
   };
   const away=[365+sx+9*press,Math.min(center[1]-3,p1[1]+32)];
   sweep(p1,away,6.1,0,1.6);
   sweep([p1[0]+5,p1[1]],center,5.2,1.93,-5.7);

   inkpath('M'+path(H(481.8,641))+' C'+path(H(479,664))+' '+path([479+sx,679+sy])+' '+path([end[0]-.2,end[1]+1])+' C'+path([483+sx,678+sy])+' '+path(H(484,666))+' '+path(H(489,641))+' Z',null,0,'#201f24');
   sweep(p3,hi,5.55,1.71,-4.5);
   inkpath('M'+path(H(555,636))+' Q'+path(H(563,669))+' '+path(H(588,697))+' Q'+path(H(567,662))+' '+path(H(568,636))+' Z',null,0,'#19202a');
   layer(()=>{
       c.translate(sx,sy);clipShape('M59 694H582L618 768L657 825L693 880L734 961L751 1031H59Z');
       c.drawImage(img.rising,0,0)
   });
   layer(()=>{
       c.translate(tx+444,ty+664);c.rotate(phi);c.translate(-444,-664);
       clipShape('M-20 -20H1613V1380H926L754 943L685 865L628 787L586 693L553 645H-20Z');
       c.drawImage(img.rising,0,0);redFace('rising');
   });

 })
}
// The lock that changes side on 泣いた. Three wind fronts reach the root,
// the inner fold, and finally the thin turquoise line near the tip.
function turnLock(id){
 const close=id==='haze'?1:0;
 const shoulder=Ls(3487,3501),sweep=Ls(3491,3503),tip=Ls(3494,3504);
 const px=124+10*close,rx=272+14*close;
 const m=shoulder*115,dy=sweep*89,x=sweep*363,h=tip*209,far=x*.85+h;
 const black='#161821',cyan='#00b9cb';
 const pen=(path,col=black)=>inkpath(path,null,0,col);
 layer(()=>{
   pen(`M${px} 546 L${162+7*close} 546 Q${149+m*.11} 591 ${140+m*.14} 586 Q${112+m*.16} 650 ${125+m*.46} ${739-dy*.36} Q${91+m*.17} ${694-dy*.4} ${px} 546Z`);
   const lock=`M${147+8*close} 548 H${rx} C${263+18*close} 659 ${267+m*.81} ${775-dy} ${210+x*.44} ${899-dy*1.35} Q${155+x*.81} ${1049-dy*2} ${112+far} ${1224-h*1.5} Q${81+x*.61} ${1063-h} ${155+x*.45} ${929-dy*.9} C${107+x*.53} ${985-dy*.95} ${90+x*.69} ${1037-h} ${89+far} ${1252-h*1.45} L${-32+far} ${1282-h*1.43} C${-15+x*.56} ${942-dy*.34} ${133+m*.89} ${855-dy} ${146+m*.52} ${698-dy*.15} Q${147+m*.12} 631 ${147+8*close} 548Z`;pen(lock);
   pen(`M${rx-4} 545 Q${260+m*.14} 651 ${314+m*.81} ${745-dy*.56} Q${362+x*.63} ${827-dy} ${327+x*.78} ${891-dy*1.42} C${349+x*.45} ${791-dy} ${244+m*.88} ${765-dy*.34} ${233+m*.06} 614Z`);
   pen(`M${163+8*close} 617 C${111+m*.28} 792 ${9+x*.2} ${869-dy*.24} ${-30+x*.57} ${1032-h*.53} C${-15+x*.19} ${864-dy*.38} ${95+m*.59} ${829-dy*.43} ${163+8*close} 617Z`);
   const r=close*13;
   pen(`M${223+r} 547 L${228+r} 547 Q${209+r+12*shoulder} 637 ${191+m*.54} ${712-dy*.21} Q${171+x*.21} ${814-dy*.71} ${124+x*.36} ${845-dy*.55} Q${180+m*.34} ${732-dy*.18} ${223+r} 547Z`,cyan);
   pen(`M${170+r} 548 L${180+r} 548 L${169+r+9*shoulder} 624Z`,cyan);
   clipShape(lock);pen(`M${102+x*.69} ${936-dy*.89} Q${93+x*.79} ${1012-dy*.92} ${14+x*1.23} ${1168-dy*1.63} Q${34+x*.81} ${1035-dy*.62} ${102+x*.69} ${936-dy*.89}Z`,cyan);
 });
 layer(()=>{
   layer(()=>{
    clipShape('M178 1183L177 1094L184 1036L193 1000L215 973L237 947L267 928L349 924L443 923H547V1190Z');
    prop('ruby',0,0,1,0,0)
   });
   clipShape('M-22 -22H1554V1310H390V902L447 787L395 721L314 611L'+(close?292:281)+' 550H92V785H-22Z');
   prop(id,0,0,1,0,0)
 });
}

function crimson(){
 const n=real,turn=Ls(3495,3501);
 if(n<3499){
    const id=n<3450||dip(3477,6)||n>=3498?'haze':'ruby';
    const lean=-.029*turn+.014*load34(3475,16);
    layer(()=>{
      c.translate(677-29*turn,608);c.rotate(lean);c.scale(.581,.581);c.translate(-704,-948);
      redWind(id);if(n<3485)prop(id,0,0,1,0,0);else turnLock(id);
      redFace(id)
    });
 }else if(n<3502){onTheVowel()}
 else if(n<3505){
    const s=Ls(3500,3507);
    crossedTurn('redTurn',448,838,.652+.035*s,613-62*s,615-7*s,.004+.034*s)
 }else if(n<3508){
    const s=Ls(3504,3509);
    crossedTurn('arc',430,775,.685+.017*s,569-8*s,585-14*s,.029+.019*s)
 }else{
    const f=Ls(3506,3512);
    withdrawal(.701,537-12*f,330-14*f,-.019+.018*f);
 }


















}
// The upper lid gathers in two strokes on the second mora, then relaxes before the reply.
function tightenEye(){
 const k=.96*(Ls(3518,3524)-Ls(3526,3534))+.16*(Ls(3536,3542)-Ls(3542,3548));
 if(k<=.006)return;
 layer(()=>{
    c.globalAlpha=.99*smo(clamp((k-.002)/.15));
    c.filter='blur(.48px)';
    const gel='#161519',ivory='#ffefe8';
    const h=342+k*31,p=336+37*k,out=357+9*k;
    const top='M326 '+(340+28*k)+' Q344 '+p+' 356 '+h+' C382 '+(h+1)+' 402 '+(344+23*k)+' 433 360.7';
    const eye=top+' L417 335 L399 323 Q377 306 349 309 L330 309 L321 326L321 349Z';
    layer(()=>{
       c.clip(new Path2D('M322 311L331 304L390 302L404 312L414 338L431 358L427 369 L364 374 L330 372L322 343Z'));
       inkpath(eye,null,0,ivory);
       if(k>.8)inkpath('M374 369L404 364L412 368L386 371Z',null,0,ivory);
    });
    inkpath('M350 306Q'+(346-4*k)+' '+(332+20*k)+' 333 '+(332+20*k)+' Q348 '+(326+16*k)+' 350 306Z',null,0,gel);
    inkpath('M339 '+(326+22*k)+' Q348 '+(305+30*k)+' 416 '+(344+9*k)+' Q356 '+(315+25*k)+' 339 '+(326+22*k)+'Z',null,0,'#493637');
    inkpath(top+'Q404 '+(330+33*k)+' 364 '+(333+34*k)+'Q341 '+(333+29*k)+' 326 '+(340+28*k)+'Z',null,0,gel);
    inkpath('M351 '+p+' Q333 '+(333+27*k)+' 323 '+(318+33*k)+' Q333 '+(337+33*k)+' 351 '+(p+2)+'Z M343 '+p+' Q333 '+(346+30*k)+' 321 '+(339+28*k)+' Q330 '+(349+32*k)+' 352 '+(p+3)+'Z M369 '+(p+3)+' Q354 '+(p-2)+' 352 '+(p-19)+' Q352 '+(p+3)+' 364 '+(p+6)+'Z',null,0,gel);
    // Lash roots ride the rim and pivot as the eyelid closes.
    const roots=[[339,18],[345,9],[353,13],[362,7],[373,11],[382,6],[392,11],[403,7],[411,9]];
    for(let j=0;j<roots.length;j++){
       const [x,h0]=roots[j];
       const u=clamp((x-356)/77),v=1-u;
       const y=x<356?340+28*k+.12*(x-329):v*v*v*h+3*v*v*u*(h+1)+3*v*u*u*(344+23*k)+u*u*u*360.7;
       const h1=h0*(1.06-.6*k),tipX=x-8+1.37*j-3*k,tipY=y-h1-4;
       inkpath('M'+(x+2.2)+' '+(y-2.2)+' Q'+(x-2.4)+' '+(y-7)+' '+tipX+' '+tipY+' Q'+(x-3.6)+' '+(y-6)+' '+(x-.8)+' '+(y-1)+'Z',null,0,gel)
    }
    inkpath('M339 '+(342+28*k)+' Q351 '+(p-1)+' 369 '+(h-2)+' Q395 '+(h+1)+' 430 361 Q369 '+(330+41*k)+' 339 '+(342+28*k)+'Z',null,0,gel)
 });
}

function redText(){
  const k=1.725;
  layer(()=>{
   c.translate(25,37);c.scale(k,k);c.translate(-819,-24);
   for(let n=2;n<=4;n++)letter(n)
  });
}
function rewind(){
 if(real<3549){
  origin(()=>{
   redText();
   crimson();

   for(let i=0;i<6;i++){
    const t=Lt(3451+i*14,3484+i*15);
    if(t>0&&t<1){
      const phi=2*pi*t+1.57*i;
      const slip=Ls(3493,3509),turn=Ls(3495,3508); fragment((1-slip)*(337+103*t)+slip*(327+21*Math.sin(phi))+26*Math.sin(phi)+-48*load34(3495+i*2,20),-22+797*t,i+6.37*t+1.69*turn,.24+r(i+36)*.40,0,true)
    }
   }
  })
 }else if(real<3598)temp(354+(real-3546),duo);
 else if(real<3653)temp(410+(real-3598),phoneFace);
 else after('r')
}

// The red bar is a pin. Two distinct little gusts, one in the crowd and one in the reprise.
function tiedWind(id,concert=false){
 const straight=[[498,1143,20],[491,1191,23],[481,1253,29],[469,1324,34],[463,1390,37],[461,1453,38],[462,1521,39],[462,1587,33],[463,1654,6],[464,1667,0]];
 const out=[[498,1143,20],[504,1190,23],[531,1246,27],[570,1288,28],[628,1313,26],[681,1328,28],[727,1329,25],[761,1326,17],[787,1331,9],[811,1346,0]];
 const curving=[[498,1143,20],[501,1196,21],[519,1254,26],[551,1302,31],[602,1341,34],[655,1372,32],[705,1394,28],[749,1431,20],[773,1470,11],[782,1508,0]];
 const liftFromRest=id==='waiting'||id==='bowB';
 const folded=id==='bend',x0=folded?-10:0,ay=folded?1151:1140;
 if(id==='waiting'){
    inkpath('M466 1140L514 1146 Q500 1222 505 1325 L508 1536H420 Q419 1385 439 1256L454 1175Z',null,0,'#211e23');
 }else if(id==='bowB'){
    inkpath('M467 1141 H518Q531 1244 584 1291Q616 1321 681 1343L715 1371 L707 1512Q692 1402 621 1395 Q522 1356 492 1276L472 1204Z',null,0,'#211e23');
    inkpath('M614 1248Q595 1316 560 1534 Q582 1316 614 1248Z',null,0,'#141319')
 }else if(folded){
    inkpath('M460 1152 L519 1152 L514 1214 L507 1324 L515 1545 H414 L418 1310 Q424 1220 460 1152Z',null,0,'#211f23')
 }else{
    inkpath('M470 1146 L523 1147 Q545 1240 597 1291 Q692 1331 703 1361L714 1402L710 1449 Q669 1405 625 1407Q474 1342 470 1146Z',null,0,'#211f23');
    inkpath('M612 1230Q575 1398 568 1534 Q588 1355 612 1230Z',null,0,'#333137');
 }
 const points=straight.map(([x,y,w],i)=>{
    const p=i/9,lag=p*7,swivel=(a,b)=>Ls(a+lag,b+lag);
    const swing=liftFromRest?.977*Ls(3383+2.9*p,3390+2.9*p):concert?.025+.972*(swivel(3970,3984)-swivel(3984,3994)):.977+.085*swivel(3401,3410)-.513*swivel(3411,3422);
    const rise=liftFromRest?.73*Ls(3387+3*p,3394+3*p)-.76*swivel(3391,3397):concert?.27*(swivel(3974,3985)-swivel(3987,3996)):.73-.76*swivel(3391,3397)+.952*swivel(3398,3408)-.922*swivel(3413,3425);
    const dx=curving[i][0]*swing+(out[i][0]-curving[i][0])*rise;
    const dy=curving[i][1]*swing+(out[i][1]-curving[i][1])*rise;
    const p1=.56*oscillate((concert?3970:3395)+lag,28);
    return [x0*(1-p)+x*(1-swing)+dx+19*p*p1,ay-1143+y*(1-swing)+dy+17*p*p1,w*(1-swing)+curving[i][2]*swing+(out[i][2]-curving[i][2])*rise]
 });
 flowing(points.map(([x,y,w],i)=>[x,y,i===9?0:w+2.55]),'#14161a',0);
 flowing(points,'#03c4d3',0);
 flowing(points.slice(0,5).map(([x,y,w],i)=>[x-9+i*3,y+3,i===4||i===0?0:1.4]),'#17222a',0);
 layer(()=>{c.translate(498+x0,ay);c.rotate(folded?.021:.001);inkpath('M-39 -10H39V10H-39Z',B,2.6,'#f21c2b')});
}
// A hanging lock, an outward loop and its return. Curvature progresses from the root toward the tips.
function bowedLocks(left){
 const rest=left?[[197,647,42],[212,758,51],[211,865,62],[208,962,67],[202,1090,70],[199,1250,72],[204,1415,68],[215,1543,54],[207,1695,36],[188,1824,0]]:
 [[554,333,50],[650,370,83],[695,502,87],[716,633,79],[750,774,71],[792,928,68],[823,1083,72],[842,1268,65],[847,1420,61],[849,1539,52],[839,1681,38],[793,1824,0]];
 const crest=left?[[197,647,42],[206,759,56],[176,851,63],[133,931,66],[97,1042,63],[122,1140,51],[177,1240,35],[194,1324,21],[143,1398,10],[67,1378,0]]:
 [[554,333,50],[656,363,89],[717,492,88],[744,627,85],[833,751,76],[940,843,73],[994,947,65],[965,1060,58],[905,1137,44],[844,1190,30],[833,1259,15],[898,1307,0]];
 const release=left?[[197,647,42],[216,728,46],[222,833,55],[156,948,57],[98,1031,62],[72,1130,50],[97,1252,53],[133,1347,54],[153,1497,39],[133,1741,0]]:
 [[554,333,50],[650,365,89],[725,497,87],[773,630,79],[842,764,70],[889,862,77],[919,977,68],[929,1080,67],[924,1200,60],[913,1311,61],[886,1506,48],[816,1766,0]];
 const L=rest.length-1;
 const fly=rest.map(([x,y,w],i)=>{
    const p=i/L,g=p*p,lag=p*7+(left?1.62:0);
    const up=Ls(3968+lag,3980+lag);
    const drop=Ls(3982+lag,3994+lag*.86);
    const off=.56*oscillate(3966+lag,47,left?.12:.63);
    const away=.56*oscillate(3965+lag,32,left?.45:-.37);
    return [x+(crest[i][0]-x)*up+(release[i][0]-crest[i][0])*drop+34*off*g,
        y+(crest[i][1]-y)*up+(release[i][1]-crest[i][1])*drop+19*away*p,
        w+(crest[i][2]-w)*up+(release[i][2]-crest[i][2])*drop]
 });
 const ink='#18191f';
 if(!left)inkpath('M527 292C574 184 699 193 748 458L602 516Q568 426 527 292Z',null,0,ink);
 bowedUnderlayer(fly,left,3962);
 flowing(fly,ink,.279,'#00c1cf',.012);
 for(let s of [-1,1]){
    const wisps=fly.map(([x,y,w],i)=>{
       let p=i/L;
       let dist=w+11+35*Math.sin(i*1.11+real*.077+s+Math.sin(real*.08)*p)+p*16*.56*oscillate(3976+i,50);
       return [x+s*dist,y-39+39*p+13*.56*oscillate(3988+i*2,30),i===L?0:i<2?1.2:3.9+.86*Math.cos(i*2.59)]
    });
    flowing(wisps,ink,0)
 }
}
function bowedConcert(id,k,x,y,lean){
 const closed=id==='bend',point=closed?493:466,w=offsetAt(3961);
 layer(()=>{
    c.translate(x+(closed?2:0),y);c.rotate(lean);c.scale(k,k);c.translate(-point,-1536);
    bowedLocks(true);bowedLocks(false);
    layer(()=>{
       const edge=closed?
        'M25 0H902V230L719 231L694 280L656 276L591 258L599 346L646 544L655 655L634 701L627 717L645 765L659 801L660 813L690 855L748 857L779 877L821 943L817 1130L805 1590H217L247 923L260 893L204 817L157 761L22 710Z':
        'M25 0H906V214L653 234L595 260L579 441L653 539L655 636L636 707L670 764L669 802L732 872L777 916L818 979L791 1268L738 1597H268L290 1040L289 936L292 842L264 835L255 826L262 802L200 786L133 769L49 753Z';
       clipShape(edge);c.drawImage(img[id],0,0)
    });
    layer(()=>{
       c.translate(544,252);c.rotate(.032*.56*oscillate(3974,42));
       inkpath('M-13 63 C-2 -41 87 -72 146 14 Q201 92 200 190Q176 121 151 133 Q64 104 3 47Z',null,0,'#191a20');
       inkpath('M-4 54C18 -16 123 -11 179 206C106 69 59 7 -4 54Z',null,0,'#05c4d1');
       inkpath('M10 28Q62 -47 158 94Q117 -6 45 2Z',null,0,'#24262c');
    });
    if(closed){
       inkpath('M598 701 Q643 737 650 820 Q660 762 608 700 Z',null,0,'#1c1c20');
       inkpath('M596 699 Q643 739 650 811 Q651 750 606 699 Z',null,0,'#00afb9');
       inkpath('M604 713 Q643 725 683 816 Q672 757 644 736 Q637 724 604 713Z',null,0,'#191a1e');
    }
    if(!closed){
       inkpath('M269 801 Q263 812 261 819 C257 826 271 836 296 839.5L301 842.1L291 838Q260 831 262 820Z',null,0,'#1c1b25');
       inkpath('M211 732Q206 810 246 832Q218 804 214 771Z',null,0,'#171821')
    }
    tiedWind(id,true);
    concertMouth(id)
 })
}

// Stage exposure chart. Primary jaw contacts, two tied hair roots and independent tips.
const stagePoints={
 awaken:[342,856,31,12,.009,'#ffe6db'],waiting:[342,856,31,12,.009,'#ffe6db'],draft:[342,856,31,12,.009,'#ffe6db'],bend:[338,845,40,15,.167,'#ffeadf'],
 unfold:[693,439,41,19,-.023,'#ffebe5'],stageTurn:[691,472,38,17,.067,'#ffebe4'],exhale:[775,411,46,22,.008,'#ffede5'],
 soften:[775,406,46,22,0,'#ffebe4'],resolve:[777,405,49,24,0,'#ffebe5'],lift:[775,381,56,33,0,'#ffebe6'],stageCall:[775,479,61,37,0,'#ffeae2'],
 ask:[745,442,38,18,-.094,'#ffeae5']
};
function concertMouth(id){
 const v=vowel('show');
 if(id==='stageCall'||id==='lift'){
  if(v===4)return;
  const h=stagePoints[id],ad=id==='lift'?.91:1;
  layer(()=>{
    c.translate(h[0],h[1]);c.scale(ad,ad);c.beginPath();c.ellipse(0,1,39,26,0,0,pi*2);c.fillStyle=h[5];c.fill();
    if(!v){inkpath('M-17 0Q1 3 17 0Q4 4 -17 0Z',null,0,B);return}
    c.scale([0,.64,.87,.91,1,.61][v],[0,.235,.512,.78,1,.85][v]);
    let lip=inkpath('M-28 8Q-19 -17 -6 -18 Q12 -20 18 -10 Q27 1 29 8 C25 21 -25 22 -28 8Z',B,2.8,'#3e1b22');
    c.clip(lip);inkpath('M-30 8 Q-1 -5 30 8 V24 H-30Z',null,0,'#bd5b5c');
    inkpath('M-21 -10 Q4 -12 20 -10 L15 -21H-17Z',null,0,P);c.stroke(lip)
  });return
 }
 if((id==='awaken'||id==='waiting'||id==='draft')&&v===0)return;
 const args=stagePoints[id].slice();if(['awaken','waiting','draft','bend'].includes(id))args[3]+=3;
 mouthcel(...args,v,Number(['awaken','waiting','draft','bend'].includes(id)),.29);
}
function bowIntro(id,k,x,y,lean){
 const point=id==='bend'?493:466,s=Ls(3960,4001),m=Ls(3990,4001);
 windPeg(id,point,1536,k,x+6*offsetAt(3961),y,lean,()=>{
   ribbon([622,319,877+168*m,522,776,1140,1012+201*s,1614-291*m],39,106,3960,hairInk,.3,0,1.05);
   ribbon([241,377,3-42*m,726,271-130*m,1216,71-235*s,1697-319*m],26,116,3973,hairInk,.19,0,.81);
   ribbon([612,352,889,482,917,969,958+231*s,1440-181*m],6,107,3953,hairInk,0,0,1.6)
 },concertMouth)
}
// The head leads the left tail by a few frames. The wave leaves the elastic,
// lifts the two intervening loops and only then reaches the two fine tips.
function stageDrift(points,rest,dt=0){
 for(let i=0;i<points.length;i++){
   const w=i/(points.length-1),lag=w*6+dt;
   const outer=rest[0][0]>768, delay=dt+(outer?.95:0);
   const rush=Ls(4026+delay+w*4,4035+delay+w*5);
   const fall=Ls(4043+delay+w*6,4061+delay+w*7);
   const hit=rush*(1-fall);
   const trail=w*w*(.67+.33*w);
   const follow=load34(4003+delay+5*w,21)*(outer?.31:.43);
   const breath=load34(4082+delay+w*7,26)*(outer?.19:.06)
               +load34(4112+delay+w*8,24)*(outer?.075:.235);
   const recoil=load34(4058+delay+7*w,22);
   const amt=.058+(1-.058)*hit+follow+breath-.103*recoil;
   const slack=1-hit;
   const dir=outer?1:-1;
   const drag=w*w*(32*load34(4069+lag,26)-37*load34(4095+lag,27)+46*load34(4137+lag,23));
   const start=points[i];
   const down=rest[i];
   const x=down[0]+(start[0]-down[0])*amt+dir*drag+(outer?1:-1)*slack*trail*12;
   const y=down[1]+(start[1]-down[1])*amt + slack*trail*(7*recoil-5*follow);
   points[i]=[x,y,down[2]+(start[2]-down[2])*Math.max(amt,0)];




   // First the head turns. The ends of each falling lock carry on down
   // to the shoulder before the outward push travels along the strands.
   if(real<4014){
     const right=rest[0][0]>768,second=dt>1&&dt<1.86||dt>3;
     const stagger=right?0:1.93;const release=Ls(4000.1+stagger+w*3.6+dt*.38,4005.3+.82*stagger+w*6.4+dt*.6);
     const hang=(1-release)*Math.min(1,w*4.95);
     const left=[[537,259,59],[483,316,68],[468,453,61],[402,579,63],[334,690,61],[345,857,55],[385,1020,40],[381,1151,22],[361,1260,0]];
     const rear=[[556,254,54],[479,353,41],[427,485,52],[356,597,47],[326,727,48],[358,913,41],[435,1015,29],[429,1173,19],[373,1270,0]];
     const fore=[[956,284,66],[1028,343,76],[1050,458,65],[1121,581,63],[1152,663,54],[1162,767,53],[1140,875,38],[1117,968,34],[1074,1068,23],[1003,1156,14],[995,1267,0]];
     const aft=[[952,295,54],[1010,412,61],[1076,531,53],[1141,602,62],[1195,726,54],[1173,826,47],[1105,924,41],[1102,1021,26],[1137,1133,26],[1185,1212,12],[1261,1302,0]];
     const clipped=(right?(second?aft:fore):second?rear:left)[i];
     for(let j=0;j<3;j++)points[i][j]+=(clipped[j]-points[i][j])*hang;
   }
 }
}
function fanTail(){
 const from=4035.6;
 const settle=Ls(4046,4056);
 function gate(i){
    const gust=Ls(from-.78+i*.49,from+3.1+i*.58);
    return gust-Ls(4043.3+i*.27,4051.8+i*.29)
 }
 const start=[[559,282,48],[474,272,78],[349,370,76],[258,410,68],[163,442,56],[69,522,43],[29,601,30],[45,695,11],[149,744,0]];
 const arc= [[559,282,48],[476,262,73],[344,328,61],[261,280,52],[175,205,49],[79,212,44],[6,255,33],[-46,334,15],[-79,441,0]];
 const low= [[548,310,25],[460,371,44],[351,441,41],[256,409,38],[154,361,36],[67,396,40],[13,458,28],[19,521,13],[53,579,0]];
 const under=[[548,310,25],[465,402,44],[391,474,55],[283,487,52],[176,507,47],[95,562,39],[66,628,25],[86,707,9],[154,752,0]];
 const lift=(points,first,d)=>points.map(([x,y,w],i)=>{
   let t=gate(i+d),l=.56*oscillate(4035+i,24,1.28+d),v=(i/8)**1.21;
   return [x*t+first[i][0]*(1-t)+v*(46*l-4*settle),y*t+first[i][1]*(1-t)+v*(51*.56*oscillate(4036+i*2,23,d*.22)*(1-.69*settle)+13*settle),
    w*t+first[i][2]*(1-t)]
 });
 const A=lift(arc,start,0),D=lift(low,under,1.62);
 stageDrift(A,[[539,260,60],[434,266,94],[341,414,87],[272,578,69],[166,716,61],[118,820,45],[164,943,42],[249,1012,32],[293,1227,0]],.34);
 stageDrift(D,[[557,254,36],[446,374,44],[385,507,45],[307,650,49],[236,714,67],[208,862,56],[250,946,33],[345,1062,18],[306,1169,0]],1.82);
 flowing(A,'#161821',.31,'#04c5d3',0);
 flowing(D,'#161821',.43,'#04c5d3',0);
 for(const [j,F] of [A,D].entries()){
   let u=F.map(([x,y,w],i)=>[x-(j?1:-1)*(w*.28+3)*Math.sin(i*.8),y+(j?1:-1)*(w+6+31*Math.sin(i*1.24+j)+5*i*.56*oscillate(4042+i,25)),i===8?0:i<2?6:3+2*Math.cos(i*1.84)]);
   if(!j){
     u[0]=[555,263,1.2];u[1]=[470,169,6.4];u[2]=[375,318,3.5];
   }
   flowing(u,'#161821',0)
 }
 ribbon([572,184,431,111,378,252,313,319],6,24,4027,hairInk,.17);
 ribbon([573,315,414,503,390,523,267-43*gate(6),406+91*(1-gate(6))],4,68,4019,hairInk,.1)
}
// The right locks swing through a lower loop than the left. The two locks
// crest before the answering ones. Release follows the clavicle drop.
function fanResponse(){
 const hang=[[988,266,53],[1079,284,72],[1155,440,53],[1234,495,52],[1377,467,57],[1468,518,65],[1478,611,53],[1432,695,37],[1328,749,21],[1240,700,10],[1267,649,0]];
 const swept=[[988,277,54],[1077,285,75],[1159,335,60],[1234,385,54],[1329,356,58],[1413,270,51],[1504,239,44],[1578,242,30],[1643,288,20],[1668,349,9],[1644,426,0]];
 const low=[[989,296,28],[1070,348,51],[1130,455,39],[1210,533,38],[1299,573,37],[1390,543,47],[1438,571,36],[1445,638,34],[1413,704,21],[1341,750,11],[1247,733,0]];
 const wave=[[989,293,30],[1066,357,32],[1145,441,32],[1225,477,45],[1315,451,47],[1429,349,46],[1521,266,38],[1596,281,22],[1641,322,15],[1667,393,7],[1627,460,0]];
 const write=(start,to,d)=>start.map(([x,y,w],i)=>{
    const q=i/10;
    const ease=Ls(4032.6+d+i*.42,4035.8+d+i*.53)-Ls(4048.4+d*.27+i*.22,4055.1+d*.65+i*.26);
    return [x+(to[i][0]-x)*ease+q*(12+15*ease)*.56*oscillate(4035+i,30,d),
            y+(to[i][1]-y)*ease+q*(23+36*ease)*.56*oscillate(4038+i,25,d*.59),
            w+(to[i][2]-w)*ease]
 });
 const near=write(hang,swept,0),below=write(low,wave,1.3);
 stageDrift(near,[[955,282,71],[1037,333,89],[1089,460,83],[1204,528,77],[1304,572,73],[1366,659,74],[1376,757,69],[1336,871,58],[1238,980,43],[1168,1127,24],[1189,1299,0]],1.88);
 stageDrift(below,[[951,300,49],[993,387,44],[1054,495,61],[1146,576,57],[1259,615,58],[1328,718,54],[1325,810,45],[1289,892,39],[1207,1000,29],[1120,1123,13],[1121,1272,0]],3.22);
 // Keep the distal sections long, even when the wind reverses the
 // tangent. Turning in Cartesian space used to collapse the loop.
 const whip=(main,top)=>{
   const snap=Ls(4030,4034)-Ls(4055,4061);
   if(snap<=0)return;
   const wait=top?0:1.22;
   const a=top?[85,118,151]:[31,85,119,147,186];
   const b=top?[-23,-4,31]:[-42,7,34,68,123];
   const lr=top?[97,99,112]:[61,72,81,89,94];
   const ll=top?[98,77,76]:[120,79,64,70,81];
   const at=main.map(p=>p.slice());
   for(let j=0;j<a.length;j++){
     const i=j+6,delay=wait+j*.62;
     const arch=Ls(4034.2+delay,4040.48+delay)-Ls(4048.2+delay,4056.4+delay);
     const theta=(a[j]+arch*(b[j]-a[j])+3.6*.56*oscillate(4038+delay,19))*pi/180;
     const len=lr[j]+arch*(ll[j]-lr[j]);
     at[i][0]=at[i-1][0]+len*Math.cos(theta);
     at[i][1]=at[i-1][1]+len*Math.sin(theta);
     main[i][0]+=(at[i][0]-main[i][0])*snap;
     main[i][1]+=(at[i][1]-main[i][1])*snap;
   }
 };
 whip(near,true);whip(below,false);
 // When she throws her chin up, the knot travels back underneath
 // the near edge of the barrette, while the lengths lift a beat later.
 const setRoot=Ls(4030,4036)-Ls(4052,4059);
 near[0][0]-=31*setRoot; near[0][1]+=3*setRoot;
 below[0][0]-=29*setRoot; below[0][1]+=3*setRoot;
 // Propagate the angle of the returning wave rather than closing a chord
 // through the centre of a loop. A lock keeps its length as it turns.
 const smoothTail=(main)=>{
   const a=main[8],b=main[7],d=main[9],e=main[10];
   const lead=Math.atan2(a[1]-b[1],a[0]-b[0]);
   const coil=Ls(4011,4019)*smo(clamp((lead-.8)/1.81));
   const fall=smo(clamp((a[1]-670)/257));
   const phase=.56*oscillate(4043,36,.24);
   const curl9=lead+.51+coil*(.378-.78*fall+.092*phase);
   const curl10=curl9+.74+coil*(.173-.98*fall+.14*.56*oscillate(4045,38));
   const r9=73+coil*(20+6*phase)+9*fall;
   const r10=75+coil*(11+4*.56*oscillate(4047,38))+14*fall;
   const t=Ls(4007,4016);
   d[0]+=t*(a[0]+r9*Math.cos(curl9)-d[0]);d[1]+=t*(a[1]+r9*Math.sin(curl9)-d[1]);
   e[0]+=t*(d[0]+r10*Math.cos(curl10)-e[0]);e[1]+=t*(d[1]+r10*Math.sin(curl10)-e[1]);
 };
 const curve=Ls(4021,4032)-Ls(4056,4072);
 const original=near.map(p=>p.slice()); smoothTail(near);
 for(let j=9;j<=10;j++)for(let i=0;i<2;i++)near[j][i]=original[j][i]+curve*(near[j][i]-original[j][i]);
 flowing(below,'#161821',.38,'#00c7d4',0);
 flowing(near,'#161821',.32,'#00c7d4',0);
 for(let [i,set] of [near,below].entries()){
    const dir=i?1:-1;
    let line=set.map(([x,y,w],j)=>[x+(j/10)*(64*.56*oscillate(4037+j,22,i)),y+dir*(w+24+28*Math.sin(.93*j))*(1-.38*(j/10)),j===0||j===10?0:4+1.8*Math.cos(2.23*j)]);
    flowing(line,'#14181f',0);
 }
 ribbon([1018,255,1107,62,1190,358,1220,456],5,88,4037,hairInk,.17)
}
function fringe(id,left,arm){
 let peak=id==='stageCall',tilt=id==='stageTurn',side=id==='ask',curl=id==='lift';
 let x=left?(tilt?411:483):side?1038:tilt?1057:1071;
 let y=left?(tilt?172:206):side?194:223;
 if(peak){y=271;x=left?459:1059}
 const dir=left?1:-1;
 let arc=dir*(peak?.121:tilt?.061:side?.067:.078);
 const w=.56*oscillate(4001,57.24,left?0:-.89)+.246*.56*oscillate(4013,31.42,left?.9:0);
 const snap=.65*offsetAt(4032)+.34*offsetAt(4077)+.42*offsetAt(4121);
 let angle=arc*(.29+.56*w+.75*arm+snap);
 if(tilt)angle=dir*(.007+.025*w+.021*arm);
 let path;
 if(left){
  path=tilt?'M-58 -35 H478L445 120L421 202L395 392L391 719L356 1048H-58Z':
       peak?'M-46 -26 H651L568 211L520 306L455 392L377 552V618H-55Z':
       'M-55 -22H607L560 134L521 197L495 249L410 393L301 561L384 714L316 1058H-55Z';
 }else{
  path=side?'M934 -24H1597V1047H1208L1105 757L1088 590L1008 349L994 234L998 200Z':
       peak?'M901 -26H1597V675H1213L1107 469L993 387L999 313L967 209Z':
       'M934 -24H1599V1077H1211L1165 815L1141 607L1009 352L991 234L998 200Z';
 }
 layer(()=>{
   c.translate(x,y);c.rotate(angle);c.translate(-x,-y);clipShape(path);c.drawImage(img[id],0,0)
 })
}

























function choralCel(id,k,x,ty,a=0,arm=0){
 const t=real;
 const peak=id==='stageCall',turn=id==='stageTurn'||id==='unfold',ask=id==='ask',curl=id==='lift',tilt=turn||ask;
 const rig=stageRig(id,k,x,ty,a);
 layer(()=>{
   rig.head();
   const air=true;





   const high=air?Ls(4024,4038)-Ls(4048,4064):peak?1:curl?.67:0;
   const amp=.72*Ls(4033,4037)-.72*Ls(4052,4059);
   const gust=Ls(4029,4039)-Ls(4046,4062);
   const startWind=Ls(4001,4012)*(.31+.69*gust);
   {
     layer(()=>{c.translate(502,220);c.scale(.23+.77*startWind,1.21-.21*startWind);c.translate(-502,-220);
     ribbon([peak?559:484,peak?307:205,327,333-216*high,54,355-46*high,-201,781-653*high],peak?6:19,116,3988,hairInk,.19);
     ribbon([peak?547:481,peak?312:248,281,128,151,410,-119,438-251*high],5.4,169,3995,hairInk,.18);
     ribbon([peak?521:471,peak?312:239,185,451-164*high,219,769-324*high,-53,863-405*high],peak?2:9,126,3978,hairInk,.31)
     })
   }
   if(!air)ribbon([1023,263,1216,502-302*high,1388,594-314*high,1774,438-228*high],peak?6:19,109,4014,hairInk,.25);
   if(!air)ribbon([1010,249,1211,365-98*high,1451,282,1711,573-168*high],5,128,4022,hairInk,.079);
   ribbon([963,212,1093+95*startWind,622+63*startWind-310*high,1133+493*startWind,958-541*startWind,1094+522*startWind,1219-275*startWind-563*high],peak?4:13,113,4010,hairInk,.22);
   const yAir=peak?-5:-86+3*Ls(4053,4057);
   if(air)layer(()=>{
      c.translate(0,yAir);
      fanTail()
   });
   else if(!ask)fringe(id,true,arm);
   else{
    const side=Ls(4094,4104)-Ls(4109,4118)+Ls(4137,4149)-Ls(4154,4162);
    layer(()=>{c.translate(12,5);c.rotate(.002*side);fringe('resolve',true,arm-.44*side)});

    ribbon([591,187,445,36,237,222,24,499],13,178,4090,hairInk,.18);
    ribbon([603,189,364,86,467,362,187,540],6.4,113,4108,hairInk,.11)
   }
   const delayed=dip(4095,4)||dip(4138,4)?'resolve':dip(4114,4)?'ask':id;
   if(air)layer(()=>{c.translate(0,yAir);fanResponse()});
   else if(!turn)fringe(delayed,false,arm);
   layer(()=>{
    // Overlap at each elastic is deliberately inside the black root.
    const l=ask?'M332 1089L405 701L370 509L435 324L486 210L568 -25':'M333 1089L405 705L374 544L433 388L493 247L510 202L603 -24';
    const left=turn?(air?'M338 1089L399 728L470 542L512 361L501 254L484 226L572 -24':'M346 1089L382 732L384 366L401 191L420 128L457 -24'):
     peak?'M325 1089L374 556L457 386L514 318L590 112L613 -24':l;
    const end=ask?'L937 -27L1015 205L998 255Q1052 294 1048 327L1032 376L1017 444L987 499L978 594L1017 624L1049 646Q1051 654 1054 661L1063 675Q1085 720 1081 760L1102 845L1186 1034Z':
     peak?'H898L943 110L1021 316L1001 354Q1087 405 1064 491L1203 611V1089Z':
     turn?(air?'H930L975 70L977 88C1041 95 1071 153 1087 192Q1059 160 998 149L989 247L996 329L994 413Q960 472 992 517L1030 555L1127 620L1134 754L1197 1076Z':'H1599V1090Z'):'H939L1025 206L1005 255Q1052 294 1048 327L1036 376L1094 473L1153 589L1174 790L1230 1089Z';
    clipShape(left+end);
    if(id==='resolve'||id==='exhale'){
       // Cut along the actual shoulder seam so the original upturned
       // hair curl does not float above the new mobile twin-tails.
       const trim=new Path2D('M180 342L438 330L439 411L446 489L440 530L440 558L567 567L585 584L582 611L503 619L444 678H180Z');
       trim.rect(-30,-60,1654,1210);c.clip(trim,'evenodd')
    }
    rig.face();
   });
   if(peak){
     // Finish the fine lock that leaves the flower below the long tail.
     const arc=17*oscillate(4030,39);
     inkpath('M1058.8 479.8 L1062.2 476.6 Q1101 510 1151 '+(516+arc)+' Q1108 518 1058.8 479.8Z',null,0,'#19191b')
   }
   if(turn&&air){
     // A solid lock at the elastic ties the three-quarter drawing to the first moving curve.
     const sway=oscillate(4017,40)*10;
     inkpath('M907 128 C962 64 1061 112 1086 178 Q1076 169 1067 167 Q1087 189 1089 222 Q1079 199 1031 175 C1065 202 1044 257 1059 291 C1018 244 983 126 907 128 Z',null,0,'#161820');
     layer(()=>{c.translate(902,136);c.rotate(.0032*sway);
       inkpath('M0 0C27 -37 85 -40 146 57Q84 -14 37 -7Q8 -6 0 0Z',null,0,'#07bdc9')
     });
     inkpath('M913 139C985 80 1009 238 1070 282C1010 262 997 126 913 139Z',null,0,'#04c2d1');
   }
   if(!ask||real>=4095){
     layer(()=>{c.translate(502,220);c.scale(.23+.77*startWind,1.21-.21*startWind);c.translate(-502,-220);
     ribbon([peak?496:501,peak?263:223,318,358-103*high,301,516,51,485-194*high],peak?5:8,76,4011,hairInk,.31);
     ribbon([peak?497:503,peak?309:279,421,521-125*high,523,551,326,679-175*high],3.1,98,4017,hairInk,.06,0,.3);
     });
   }
   if(!air)ribbon([1037,331,1151,605-341*high,1454,354,1652,692-254*high],11,91,4023,hairInk,.38);
   ribbon([964,233,1125+54*startWind,696-236*amp,1166+172*startWind,930-571*startWind,1180+412*startWind,1230-419*startWind-241*amp],3.8,129,4019,hairInk,.1);
   if(id==='resolve' && ((real>=4067&&real<=4080)||(real>=4091&&real<4097)||(real>=4133&&real<4138))){
     // Her glance moves ahead of her chin. The lashes stay on the original key.
     const glance=real<4081?-10.95*(1-Ls(4070,4078)):real<4112?-8.27*Ls(4090,4094):6.92*Ls(4132,4135);
     for(let [socket,X,Y] of [
      ['M645.4 301.6 Q662 290 679 287 Q695 284 710 288.2 Q720 290 727 294 L721 302.9 Q707 304.2 691.1 306.2 Q660 311 645.4 301.6Z',690.4,295.1],
      ['M819 293 Q838 282 861 285 Q885 288 901.4 299 Q891 308.5 863 305.6 Q844 304 825 302.1Z',853.7,294.2]
     ])layer(()=>{
       clipShape(socket);
       c.fillStyle='#fff9f6';c.fillRect(X-51,Y-16,104,35);
       c.translate(X+glance,Y+(real<4081?4.33*(1-Ls(4070,4078)):0));
       c.beginPath();c.ellipse(0,0,18.85,17.39,0,0,2*pi);
       const iris=c.createLinearGradient(0,-11,0,12);iris.addColorStop(0,'#a80c14');iris.addColorStop(.41,'#f01b26');iris.addColorStop(1,'#f62127');
       c.fillStyle=iris;c.fill();c.strokeStyle='#211820';c.lineWidth=1.96;c.stroke();
       c.fillStyle='#18151c';c.beginPath();c.ellipse(0,0,3.3,4.2,0,0,2*pi);c.fill();
       for(const i of [-1,1]){c.fillStyle='#fff8ef';c.beginPath();c.ellipse(18.8*i,2,2.02,1.28,0,0,2*pi);c.fill()}
     })
   }
    if(id==='ask'&&real<4010)turningLids();
    concertMouth(id);
 });
 rig.chest();
}

function finalLips(id){
 const v=vowel('show');
 if([4235,4242,4249,4250].includes(real)){
    layer(()=>{
      c.translate(531,677);c.rotate(-.109);
      fleck(0,0,33,14.7,'#ffefeb');
      inkpath('M-24 -1 Q-17 -4 -9 -1 Q-5 .4 6 -1 Q18 -3 24 -4 Q17 .1 1 1.4 Q-8 3.5 -15 .4Z',null,0,'#392127')
    });return
 };
 let x=540,y=717,ang=-.138;
 if(id==='glance'){x=531;y=677;ang=-.109}
 if(id==='smile'){x=510;y=673;ang=-.197}
 if(id==='wink'){x=543;y=722}
 if(id==='dropGaze'){x=515;y=715;ang=-.147}
 if(id==='smile'&&real>=4259){
    const a=.17*Ls(4259,4263)+.83*Ls(4265,4269),p=1-a;
    layer(()=>{
      c.translate(x,y);c.rotate(ang);c.beginPath();c.ellipse(0,0,34.7,15,0,0,pi*2);c.fillStyle='#ffefeb';c.fill();
      const w=real<4264?28:15+12*a;
      const y1=3.1*a-5.27*p,y2=-1.4-2.3*p;
      const g='M-'+w+' 0 Q-7 '+y1+' '+w+' '+y2+' Q4 '+(a*6.8+([0,5,8,13,20,17][v])*p)+' -'+w+' 0Z';
      const opening=inkpath(g,B,2,'#4a1d23');
      c.clip(opening);
      if(p>.13)inkpath('M-24 11 Q1 -3 19 11V20H-24Z',null,0,'#c55c63');
      c.strokeStyle=B;c.lineWidth=1.65;c.stroke(opening)
    });return
 }
 if(!v)return;
 const e=[1,.72,.94,.81,.96,.72][v],h=[1,.32,.51,.79,1,.78][v];
 layer(()=>{
   c.translate(x,y);c.rotate(ang);c.beginPath();c.ellipse(.4,.1,32.6,13.9,0,0,2*pi);c.fillStyle='#ffefeb';c.fill();
   c.scale(e,h);
   const lip=inkpath('M-27 -2 C-9 -11 -5 -8 28 -5 Q12 13 -4 12 Q-22 10 -27 -2Z',B,1.96,'#33161a');
   c.clip(lip);c.beginPath();c.ellipse(9,12,20,10,-.067,0,2*pi);c.fillStyle='#b6585b';c.fill();
   if(v!==5)inkpath('M-22 -9H24 Q17 -1 -4 -2 Q-18 -1 -22 -9Z',null,0,P);
   c.strokeStyle=B;c.lineWidth=1.7;c.stroke(lip)
 })
}
function partingShot(){
 const n=real;
 const id=dip(4182,3)||dip(4229,3)?'wink':n>=4201&&n<4229?'dropGaze':n<4234?'word':n<4258?'glance':'smile';
 const attention=Ls(4193,4206)-Ls(4224,4234);
 const tilt=-.011*load34(4178,13)-.047*attention-.022*offsetAt(4203)+.027*Ls(4227,4238)+.021*offsetAt(4233)-.019*Ls(4251,4263);
 exitPortrait(id,tilt,()=>{








  ribbon([742,248,921,4,1390,478,1620,87],72,199,4175,hairInk,.31);
  ribbon([802,463,1073,788,1119,389,1486,666],42,132,4179,hairInk,.27);
  ribbon([723,555,844,754,1220,726,1612,527],28,225,4185,hairInk,.14);
  ribbon([453,218,301,181,122,429,86,569],5.1,85,4169,hairInk,.18,0,.27)
 },()=>{

    ribbon([819,383,1157,634,1394,275,1733,591],15,185,4182,hairInk,.3);
    ribbon([754,529,871,789,1059,565,1342,741],15,94,4193,hairInk,.23);
    ribbon([738,557,823,769,1082,723,1217,621],4,126,4169);
    ribbon([374,274,106,468,447,642,317,806],4,73,4169,hairInk,.12,0,.67);
    ribbon([753,618,670,759,806,762,941,736],6,62,4180,hairInk,.35);
 })
}

const handStencils=[
 'M-27 89 Q-27 56 -45 28 L-66 3 Q-73 -11 -80 -21 Q-84 -33 -74 -31 C-63 -28 -56 -12 -50 -13 Q-44 -14 -52 -35 L-78 -102 Q-79 -119 -66 -113 Q-56 -106 -38 -66 L-27 -43 Q-23 -41 -26 -52 L-40 -131 Q-41 -147 -31 -144 Q-21 -147 -15 -118 L-4 -57 Q1 -54 0 -67 L-2 -144 Q1 -156 11 -151 Q17 -149 18 -125 L22 -60 Q27 -53 28 -70 L38 -119 Q48 -131 55 -119 L51 -56 Q54 -5 46 25 L38 58 L35 92 Z',
 'M-23 91 L-33 49 L-58 4 Q-69 -9 -66 -41 Q-64 -74 -44 -78 Q-34 -81 -28 -75 Q-22 -83 -13 -80 L-5 -77 L-12 -151 Q-12 -171 -2 -170 Q10 -172 12 -148 L24 -59 L32 -48 L37 -31 Q34 -17 43 -28 Q56 -66 72 -57 Q76 -51 70 -43 L52 9 L31 47 L31 91Z',
 'M-24 91 L-38 48 L-64 21 L-79 -12 Q-89 -33 -74 -59 L-63 -64 Q-63 -74 -48 -78 L-31 -71 Q-28 -82 -21 -81 L-6 -76 L13 -134 Q23 -155 34 -141 Q38 -133 20 -66 L39 -51 L80 -85 Q93 -94 95 -83 L60 -29 Q48 6 32 34 L28 51 L30 91Z'
];
const printHands=new Map();
function reachBrush(kind,front){
 const id=kind*10+(front?1:0);
 if(printHands.has(id))return printHands.get(id);
 const cc=createCanvas(290,870),gc=cc.getContext('2d');
 gc.translate(144,227);gc.scale(1.07,1.07);
 gc.filter=front?'blur(1.21px)':'none';gc.fillStyle=front?'#25272f':'#161c25';
 gc.fill(new Path2D('M-26 60 Q-29 198 -56 423 L-63 697 L67 697 L54 436 Q28 129 28 60Z'));
 if(kind===3){
   gc.fill(new Path2D('M-23 106 L-55 44 Q-79 29 -66 -45 L-40 -86 L33 -66 L70 -55 Q75 -53 68 -28 L46 24 L32 105Z'));
   gc.save();gc.rotate(.12);gc.beginPath();gc.roundRect(-57,-162,109,187,12);gc.fill();
   gc.beginPath();gc.roundRect(-45,-139,86,133,5);gc.fillStyle='#f6eddc';gc.fill();gc.fillStyle='#f5e2d3';gc.beginPath();gc.roundRect(-12,-151,23,2.4,1.1);gc.fill();
   gc.fillStyle=R;gc.beginPath();gc.arc(-3,-76,12,0,pi*2);gc.fill();gc.strokeStyle='#2b2232';gc.lineWidth=1.4;gc.stroke();gc.restore()
 }else gc.fill(new Path2D(handStencils[kind]));
 printHands.set(id,cc);return cc;
}
function hands(t0,row,special=false){
 const u=(real-t0)/30;
 const front=row===1;
 const pos=front?[-50,121,317,472,606,741,893,1030]:[18,169,288,380,529,683,849,937,1063];
 const kinds=front?[1,0,3,1,0,1,0,2]:[0,1,0,2,2,1,3,1,0];
 for(let j=0;j<pos.length;j++){
   if(special!==(!front&&kinds[j]===3))continue;
   const m=pos[j],outer=Math.abs(m-508)/508;
   const k=front?1.28:.72;
   const beat34=(real-t0+4*j+2*row)%(360/7),tap34=beat34<16?Math.sin(pi*beat34/16)**2:0;
   const angle=(m<508?1:-1)*(.11+.17*r(j+3))+(kinds[j]===3?.003:.026)*tap34*(j%2?1:-1);
   // The outer hands sink as the singer lifts her head. On the rests the
   // phones come up a little sooner, keeping the recording lamp in the clear.
   const upstage=.32*(Ls(4029,4044)-.55*Ls(4052,4067));
   const gap=front?115:135;
   const y=(front?809-249*outer**2:746-287*outer**1.6)+(kinds[j]===3?(front?-25:22+16*upstage):Math.min(1,outer*1.17)*(32+gap*upstage));
   const reply=load34(3984+5*outer+row,19)+.87*load34(4071+6*outer+row,22)+1.09*load34(4114+4*outer+row,19);
   const record=kinds[j]===3,raise=Ls(4001+row*3,4018+row*5)-Ls(4064+row,4077+row)+.57*Ls(4135+row*4,4148+row*4);
   const shift=front?Ls(3961,3973):Ls(3966,3981);
   const nod=load34(4035+(front?2:6),20);
   const rise=record?(front?-.13*shift+.12*nod:-.19*raise-.12*reply):-.38*tap34-(.25+outer*.55)*reply+.23*outer*load34(4026,37);
   const pivot=angle+(record?(front?-.025*shift+.012*nod:.036*raise):0);
   const reach=record?(front?-17-2*shift:5*raise):(j%2?1:-1)*5*tap34;
   const x=m+(special?-22:front&&j===6?59:0);
   layer(()=>{
       const sink=front&&j===6?51*(1-Ls(4007,4026)):0;
       const start=record?0:23*(1-Ls(3959+j%3*3,3967+j%3*3));
       const clear=front&&(j===3||j===4)?60:0;
       c.translate(x+reach,y+sink+36*rise+start+clear);c.translate(0,94*k);c.rotate(pivot);c.translate(0,-94*k);c.scale((j%2?-1:1)*k,k);



    c.drawImage(reachBrush(kinds[j],front||special),-144,-227)
   })
 }
}
const bright=['#fff9e8','#e3298d','#b8a42e','#0f8b9b','#f12426','#9293a2','#a33aca',B];
function paradeRibbon(row){
 const close=row===2,mid=row===1;
 const count=close?6:mid?13:23;
 for(let j=0;j<count;j++){
   const i=j+41*row+105,L=close?1230:1090;
   const t=(real-3960-7*Ls(4021,4036)+12*Ls(4037,4058))/(56+r(i+42)*90)+r(i+33);
   const u=t%1,s=Math.floor(t);
   const x=r(i+180*s+23)*1175-80;
   const phi=i+.34*t;
   const y=u*L-231;
   const vx=47*Math.sin(phi+t*5.7)+78*u;
   const amp=close?96:45;
   let px=x+vx;
   if(row>0){const side=x<508?-1:1;px=508+side*(250+.62*Math.abs(x-508))+vx*.45;}
   if(!close&&j%3!==1){
     const h=(4+9*r(i+9))*(mid?1.27:1);
     fleck(px,y,h*(.4+Math.abs(Math.sin(9*u+i))*.68),h*.28,bright[(i+s)%8],phi+u*7);
   }else{
     const ink=bright[i%8===7?4:i%8];
     const len=46+206*r(i+17),thick=(close?7:3)+5*r(i+51);
     layer(()=>{
      c.translate(px,y);c.rotate(-.23+.43*Math.cos(3*u+phi));
      if(close)c.filter='blur(1.7px)';
      const a=amp*Math.sin(2*pi*u+phi),b=amp*.47*Math.cos(2*pi*u+phi);
      c.fillStyle=ink;c.beginPath();c.moveTo(0,-len);
      c.bezierCurveTo(a,-len*.66,-b,-len*.39,0,0);c.lineTo(thick,2);
      c.bezierCurveTo(-b+thick*1.65,-len*.39,a-thick*.2,-len*.66,thick,-len+6);
      c.closePath();c.fill();
     })
   }
 }
}
function audienceType(n){
 matte();
 // The current line is struck into fresh paper. Prior impressions sink behind the performer.
 const tone=(v,f)=>{p.save();p.globalAlpha=v;f();p.restore()};
 const put=(k,y,w,h)=>beam(k,508,y,w,h);
 if(n<4063){
  if(n<4001)put('s0',104,121,164);
  else{
    tone(.44,()=>put('s0',601,130,253));
    if(n<4025)put('s1',102,187,190);
    else{
      const set=Le(4025,4032);
      tone(.77-.36*set,()=>put('s1',305+set*49,187,190));
      put('s2',104,124,167);
    }
  }
 }else if(n<4114){
   const i=n<4079?0:n<4100?1:2;
   if(i>0)tone(.41,()=>projectPart('s3',0,4,508,371,219,241));
   if(i>1)tone(.41,()=>projectPart('s3',4,9,508,621,188,222));
   if(i===0)projectPart('s3',0,4,508,105,195,185);
   else if(i===1)projectPart('s3',4,9,508,105,181,186);
   else projectPart('s3',9,13,508,105,195,185);
 }else{
   if(n<4138)put('s4',104,138,174);
   else{
     tone(.48,()=>put('s4',408,144,258));
     put('s5',103,121,160)
   }
 }
}
function theatre(){
  const n=real;
  audienceType(n);
  origin(()=>{
    paradeRibbon(0);hands(3960,0);
    const front=choralCel;
    if(n<3995){
    const brace=Ls(3986,3994);
    bowedConcert('draft',.376,499,738,-.004+.006*brace)
   }
   else if(n<3998)bowedConcert('bend',.38,505,738,.004);
   else if(n<4002)turnIn();
   else{
    // The shirt is registered over the knot. The rush of air is in the tails, not in the lens.
    const tilt=-.028*(1-Ls(4002,4011))+.008*load34(4014,12)
       -.035*load34(4056,16)+.009*Ls(4066,4074)
       -.047*(Ls(4093,4101)-Ls(4110,4118))
       -.029*Ls(4151,4161);
    let id=n<4005?'stageTurn':n<4007?'unfold':n<4009?'ask':
           n<4019?'exhale':n<4029?'resolve':n<4036?'lift':n<4053?'stageCall':
           n<4057?'lift':n<4060?'soften':n<4065?'exhale':n<4067?'soften':
           n<4097?'resolve':n<4113?'ask':n<4115?'soften':n<4120?'exhale':n<4123?'soften':
           n<4138?'resolve':n<4156?'ask':n<4161?'unfold':'stageTurn';
    front(id,.573,507,532,tilt,0);
   }
























    paradeRibbon(1);hands(3960,0,true);hands(3960,1);paradeRibbon(2)
  })
}
const cry=new Path2D('M-77 102 Q33 125 208 -13 L230 -14 Q229 185 403 154 Q275 344 461 453 Q365 463 368 690 Q289 591 155 737 Q99 603 -60 626 Z');
function callout(offset){
 layer(()=>{
   c.translate(offset,0);
   c.fillStyle=P;c.fill(cry);c.strokeStyle=B;c.lineWidth=3;c.stroke(cry);
   const plate=1.007+.113*Ls(4175.6,4178);
   textline('u0',188,367,plate);
   if(real>=4176){c.globalAlpha=.71*Ls(4175,4179);textline('u0',188.57,367.95,plate)}

 })
}
function word(){
 matte();
 if(real>=4178)projectPart('u1',0,3,214,206,120,184);
 projectPart('u1',3,6,224,436,120,184);
 const last=(k,y)=>vector(k,21,y,77.1,114,{project:true,align:0});


 last('u2',181);last('u3',164);last('u4',327);
 origin(()=>{
  const shift=Ls(4186,4191), lift=Ls(4175.6,4178);
    if(real>=4199)lastShard();
    partingShot();
  if(real<4192)layer(()=>{
     c.translate(162-49*lift-329*shift,646+18*lift);
     c.scale(1-.493*lift,1-.493*lift);c.translate(-162,-646);
     callout(-36*(1-Ls(4169,4172)))
  });
    if(real>=4205)for(let j=0;j<3;j++){
      const v=Lt(4205+j*7,4250+j*8);
      if(v>0&&v<1)fragment(577-504*v+21*j,499-261*v+605*v*v-34*j,5.34*v-j,(.14+.37*r(j+68))*Ls(4205+j*7,4210+j*7),0,true)
    }







 })
}
function curtain(){
 if(real<4169){
   theatre();
   if(real>=4167)origin(()=>callout(-82+46*Ls(4167,4169)))
 }
 else if(real<4270)word();
 else if(real<4370)desire('s');
 else sodaTurn('s')
}

// The same petal leaves the rose, flutters in the five frames of dark, and tumbles into the first line.
function passage37(n){
 if(n>=1059 && n<1141){
  const peel=Lt(1059,1080),u=Lt(1080,1141);
  const arc=peel*peel*(3-2*peel),q=.65*u+.35*smo(u);
  const x=347+76*arc-111*Math.sin(pi*peel)-518*q+36*Math.sin(1.86*pi*q);
  const y=698-13*arc-142*Math.sin(pi*peel)+289*q-48*Math.sin(q*pi*3);
  const spin=-2.41+3.095*peel+4.03*q,flip=6.14*peel-5.905+7.34*q;
  fallPetal(x,y,spin,(.55+1.32*arc-.42*q)*Le(1059,1065),flip,n>=1075&&n<1080?'#1851fc':'#063ee2');
 }
 if(n>=1080 && n<1117){
   for(let i=0;i<3;i++){
      const u=Lt(1080+2*i,1107+4*i);
      fallPetal(800-996*u+96*i,1078-263*Math.sin(pi*u*.89)-i*17+112*u,1.71+u*(2.92+i),[.47,.26,.32][i],9*u+2*i)
   }
 }
 if(n>=4521 && n<4601){
   const u=Lt(4521,4571),v=Lt(4571,4586),t=Ls(4583,4601);
   const x=846-168*smo(u)-51*Math.sin(2*pi*u)+61*load34(4552,24)+17*Math.sin(pi*v)-72*t;
   const y=-44+493*(u*.67+.33*smo(u))+8*v+344*t+10*Math.sin(3*pi*u);
   origin(()=>fallPetal(x,y,-3.37+2.97*u-.19*v+1.86*t,.71-.09*u+.17*t,6.64*u+1.24*v+5.67*t,'#2356f5'))
 }
}

function render(n){
 real=frame=n;phase=n>=3960?'s':n>=3446?'r':n>=2416?'q':'p';redAct=n>=3427&&n<3960;
 printMode=null;
 c.save();c.setTransform(my,0,0,my,dx,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';stock();
 if(n<460)intro();
 else if(n<878)fold();
 else if(n<980)quiet();
 else if(n<1080)gust();
 else if(n<1183)temp(258+(n-1080)*.96,chorus);
 else if(n<1232)temp(354+(n-1180),duo);
 else if(n<1287)temp(410+(n-1232),phoneFace);
 else if(n<1794)verseBreak(n);
 else if(n<2416)second();
 else if(n<2624)rainbow();
 else if(n<2932)temp(n-2160,projected);
 else if(n<3446)parade();
 else if(n<3960)rewind();
 else if(n<4475)curtain();
 else if(n<4614)temp(n-3698,endcard);
 else color('#080b0d',-250,-300,2300,1800);
 passage37(n);c.restore();printFrame();return proof;
}

async function movie(start,end,target,profile='main',thr='4'){
 start=+start;end=+end;
 if(!(start>=0&&end>start&&end<=frames))throw Error('range');
 const wide=profile==='wide';
 const opts=['-y','-nostdin','-hide_banner','-v','warning','-f','rawvideo','-pixel_format','rgba','-video_size',SW+'x'+SH,'-framerate','30','-i','pipe:0','-map','0:v:0','-filter_threads','2','-vf',(wide?'pad=1920:1080:198:0:black,':'')+'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','slow','-tune','grain','-crf','13','-threads',thr,'-g','60','-bf','3','-video_track_timescale','30000','-an',target];
 const ff=spawn('ffmpeg',opts,{stdio:['pipe','inherit','inherit'],windowsHide:true}),ended=once(ff,'close');
 const tm=Date.now();let max=0;
 for(let n=start;n<end;n++){
   try{render(n)}catch(e){ff.stdin.end();throw e}
   if(!ff.stdin.write(Buffer.from(proof.data())))await once(ff.stdin,'drain');
   if((n-start)%16===15&&global.gc)global.gc();
   const mem=Math.round(process.memoryUsage().rss/1048576);
   if(mem>max)max=mem;
   if((n-start)%120===119)console.log('at',n,'/',end-1,Date.now()-tm,mem+' MiB');
 }
 ff.stdin.end();
 const [code]=await ended;
 if(code)throw Error('ffmpeg '+code);
 console.log('finished',start,end,'ms',Date.now()-tm,'maxRSS(MiB)',max)
}

const cameraLevels={bend:[592],chair:[840],paperMask:[264,568],kick:[1250],pass:[928],soda:[172,310],knees:[862,1172],floorPause:[862,1172],floorBreath:[862,1172],listenFloor:[862],bowB:[680,806],bowC:[680,806],bowArc:[680,806],bowGlance:[680,806],waiting:[686,809],awaken:[558,640],shard:[212,268,470]};function newsprint(im){
 // A second, two-ink exposure in the projector. Facial paper and pupils always read.
 const ca=surface(im),g=ca.getContext('2d'),cap=g.getImageData(0,0,ca.width,ca.height),d=cap.data;
 for(let i=0;i<d.length;i+=4){
   let r=d[i],g=d[i+1],b=d[i+2],mean=.317*r+.524*g+.159*b;
   let hue=Math.max(r,g,b)-Math.min(r,g,b);
   let paper=clamp((mean-174)/55),accent=clamp((r-Math.max(g,b)-40)/100);
   let tint=clamp((hue-14)/105);
   let value=(mean-10)*(1-.46*tint)+5+7*paper;
   let chroma=.08+.2*accent+.16*paper;
   d[i]=value*(1-chroma)+r*chroma+4;d[i+1]=value*(1-chroma)+g*chroma+4;d[i+2]=value*(1-chroma)+b*chroma+11-13*paper
 }
 g.putImageData(cap,0,0);return ca;
}
// Mip levels are built once for the rostrum camera, never from earlier frames.
async function smallStage(){
 const sharp=require('sharp');
 const dims={...cameraLevels,glass:[290,438],hush:[290,438],riser:[290,438],sky:[290,438],highUp:[290,438],overHead:[290,438],follow:[290,438],shard:[150,...cameraLevels.shard]};
 await Promise.all(Object.entries(dims).filter(([key])=>img[key]).flatMap(([id,widths])=>widths.map(async w=>{
  let src=(!cells[id]||registeredPortraits.has(id))?img[id].toBuffer('image/png'):asset(cells[id]+'.png');
  const b=await sharp(src).resize({width:w,kernel:'lanczos3'}).png().toBuffer();
  img[id+w]=await loadImage(b);
  if(['hush','glass','sky','riser','highUp','overHead','follow'].includes(id)){
    const print=newsprint(img[id+w]);
    const col=surface(img[id+w]);
    const a=print.getContext('2d').getImageData(0,0,print.width,print.height).data;
    const b=col.getContext('2d').getImageData(0,0,col.width,col.height).data;
    for(let step=0;step<11;step++){
      const key=id+w+'q'+step;
      const canvas=createCanvas(w,col.height),g=canvas.getContext('2d'),frame=g.createImageData(w,col.height),mix=.13+.87*step/11;
      const v=frame.data;
      for(let j=0;j<a.length;j+=4){
        for(let h=0;h<3;h++)v[j+h]=a[j+h]*(1-mix)+b[j+h]*mix;
        v[j+3]=b[j+3];
      }
      g.putImageData(frame,0,0);img[key]=canvas;
    }
  }
 })))
}
const cells=require('../assets/index.json');
function uses(key,n){
 if(n===null)return true;
 const set=n<460?'open break blinkMask droop blow sigh turnWind listen earTurn pivot focus':n<1287?'reader still unmask lookUp whisper intake wake breathe turn curl readShut shut weep tuck tear closeMask aside squeeze paperMask':n<2211?'sip knees pass drink listenFloor floorPause floorBreath uncurl palmCam':n<2624?'paperMask prism waiting listen bowB bowC bowGlance bowArc listenUp airReply cryPress cryRelease curlStart catchAir flap draft awaken':n<2932?'break open veil chips paperMask droop blinkMask':n<3343?'glass sky hush riser highUp overHead follow palmCam':n<3960?'sip drink pass uncurl unfold ruby rising waiting awaken bowB redTurn draft haze paperMask':'waiting word resolve awaken exhale pass stageTurn stageCall bend ask bowB wink draft lift glance soften smile dropGaze unfold sip drink uncurl';
 return ('rose chair cast kick paperMask '+set).split(' ').includes(key)
}
async function setup(n=null){
 const wants30=key=>uses(key,n);
 if(wants30('turnWind')){img.turning=await loadImage(asset('detail/turning.png'));img.slant=await loadImage(asset('detail/slant.png'))}
 if(wants30('turnWind')||wants30('lookUp'))img.ivoryEye=await loadImage(asset('detail/iris-teal.png'));
 if(wants30('ruby')){
    img.crimsonEye=await loadImage(asset('detail/iris-ruby.png'));
    img.arc=await loadImage(asset('detail/arc.png'));
 }
 if(wants30('lookUp'))img.newReverse=await loadImage(asset('detail/over-key.png')); await Promise.all(Object.entries(cells).filter(([key])=>wants30(key)).map(async ([k,n])=>img[k]=await loadImage(asset(n+'.png'))));
 if(wants30('stageTurn'))img.breathIn=await loadImage(asset('detail/breathIn.png'));
 await type.paper(src);
 img.shard=surface(img.cast,945,0,591,1024);
 img.throne=surface(img.cast,0,0,595,1024);
 img.soda=surface(img.cast,602,0,336,1024);
 registerPortraits();await smallStage();calibrate();carve();alphabet();
 block('john','o1382',412,324,199,70,'letter');

}
// Reverse shot. The cuff, thenar pad and tip are three different joints.
// The back of the paper covers the fingers. The same edge disappears behind the thumb.
// The shapes are authored pen paths. Every exposure starts from the same anchored sleeve.
function gripInsert(){
 layer(()=>{
  c.scale(1016/1536,1016/1536);c.translate(0,26);
  c.lineJoin='round';c.lineCap='round';
  const n=real, black='#161820',skin='#ffede6',coal='#14181c',cream='#fdf5f0',teal='#02bdc9';
  const pen=(d,w=3.5,col=black)=>inkpath(d,col,w);
  const slab=(d,col=black)=>inkpath(d,null,0,col);
  const edged=(d,col,w=4.35)=>inkpath(d,black,w,col);
  // Pressure reaches the distal joint by 684. A second squeeze winds the spring in the page.
  const ready=Ls(667,677),pin=Ls(677,686),settle=Ls(687,699),cut=Ls(718,732),whip=Ls(733,739);
  const releasePad=Ls(727,733);
  const pressure=pin-.19*settle+.37*cut-.34*releasePad-.5*whip;
  const heel=Ls(675,686)-.23*Ls(687,697)+.4*Ls(717,733)-.33*whip;
  const kn=-19*(1-ready)+9*pin-9*settle+32*cut-41*whip;
  const tremor=hit34(683,9),wince=hit34(731,9),drag=load34(673,24);
  const ax=1132+25*(1-heel)-11*cut,ay=524-12*(1-heel)+9*cut-4*wince;
  const jointX=1063+32*(1-pressure)-8*cut+9*releasePad,jointY=435-24*(1-pressure)+6*cut-3*tremor-10*releasePad;
  const a=-.168*(1-ready)-.158*(1-pressure)+.054*cut+.045*tremor+.108*releasePad-.282*whip;
  const cos=Math.cos(a),sin=Math.sin(a);
  const ph=(x,y)=>[jointX+(x-1063)*cos-(y-435)*sin,jointY+(y-435)*cos+(x-1063)*sin];
  const xy=(x,y)=>ph(x,y).join(' ');
  const [mx,my]=ph(970,449),[tx,ty]=ph(920,351);
  // Four fingers curl round the verso in succession, index first. The bent joint is visible in profile.
  const j=Ls(677,684)-.16*settle+.32*cut-.57*whip;
  const m=Ls(679,688)-.16*settle+.3*cut-.33*whip;
  const r=Ls(682,691)-.11*settle+.18*cut-.21*whip;
  const x1=1164+26*(1-j), y1=320-31*(1-j);
  const x2=1282+20*(1-m), y2=439-24*(1-m);
  const x3=1296+14*(1-r), y3=532-21*(1-r);
  const back=`M1084 487 L${x1-61} ${y1+16}
   Q${x1-31} ${y1+5} ${x1} ${y1+3}
   Q${x1+20} ${y1-2} ${x1+32} ${y1+17}
   Q${(x1+x2)*.5} ${y1+69} ${x2-9} ${y2-9}
   Q${x2+9} ${y2+4} ${x2} ${y2+41}
   Q${x3+6} ${y3-20} ${x3} ${y3}
   C${x3-19} ${y3+58} 1248 711 1273 761 Q1296 791 1340 827
   L1187 954 Q1158 885 1100 833 C1080 814 1065 718 1050 654 L1104 520Z`;
  edged(back,skin,4.7);
  slab(`M${x2} ${y2+31} Q1265 533 1256 618 Q1262 540 ${x2-6} ${y2+29}Z`);
  slab(`M${x1+4} ${y1+21} Q${x1-49} ${y1+89} ${x1+4} ${y1+121} Q${x1+12} ${y1+100} ${x1+38} ${y1+93}
    Q${x1+8} ${y1+110} ${x1+1} ${y1+131} Q${ax+21} ${ay-24} ${ax+13} ${ay-16}
    Q1192 482 1210 448 Q1194 483 ${ax} ${ay+3} L1088 465 L1133 362 Z`,black);
  slab(`M${x1-17} ${y1+108} Q${x1-8} ${y1+110} ${x1+1} ${y1+128} Q${ax+21} ${ay-55} ${ax+12} ${ay-29} Q${ax-1} ${ay-36} ${x1-17} ${y1+108}Z`,skin);
  slab('M1230 711 Q1255 740 1274 762 L1267 757Z',black);
  // A flex wave rolls from the grip to the free corner and back, with a short dead hold.
  const wave=load34(666,20),flick=load34(682,21),still=Ls(697,709),recoil=hit34(733,10);
  const tipX=1143+87*wave-84*flick+20*still+20*cut-195*whip;
  const tipY=33+77*(1-ready)+55*wave-38*flick+8*still-46*cut-117*whip;
  const handEdge=`M${ax-1} ${ay-3} Q${ax+15} ${ay-183} ${x1-3} ${y1+2}`;
  const curve=`M-45 ${642+kn+41*drag}
    C271 ${547+kn+52*drag} 431 ${565-30*ready+16*cut} 707 ${449-55*wave+20*tremor-47*recoil}
    C985 ${315-36*wave+23*flick+8*pressure-44*recoil} ${tipX+62-58*wave+82*flick} ${tipY+172-56*wave+66*cut} ${tipX} ${tipY}
    C${tipX+53+83*flick} ${tipY+57} ${1224-32*flick-30*whip} ${183+28*drag} ${x1-3} ${y1+2}
    Q${ax+15} ${ay-183} ${ax-1} ${ay-3}
    L1069 710 Q1084 806 1154 1103 H-45Z`;
  edged(curve,cream,4.02);
  layer(()=>{
   clipShape(curve);
   const xx=1052+31*(1-pressure),yy=474+13*(1-pressure);
   const y=964+kn-93*drag+47*flick-86*whip;
   const curl=Ls(677,686)-.29*Ls(690,701)+.21*cut-.43*Ls(728,735), height=load34(681,27);
   slab(`M${mx} ${my} L${mx+178} ${my-183} Q1090 372 ${ax-2} ${ay-4} L1081 717 Z`,'#f5eae4');
   const crack=`M-51 ${y} C227 ${810+kn} ${652+37*height} ${770+kn-51*drag} ${mx} ${my}`;
   slab(crack+` Q631 ${768+kn+24*curl} 410 ${804+36*curl+kn} Z`,'#f9eee9');
   pen(crack,2.9,'#726568');
   const edge=`M${xx-38} ${yy+10} C1007 ${634+kn} 1003 ${701+kn} ${1106+9*recoil} 991`;
   slab(edge+` Q993 ${673+kn} ${xx-38} ${yy+10}Z`,'#f2e7e1');pen(edge,2.22,'#64585c');
   const crease=(x,y,u,w,slant=0,shade=black)=>{
      const x0=mx+14,y0=my-2,bx=x0+(x-x0)*u,by=y0+(y-y0)*u,ang=Math.atan2(by-y0,bx-x0);
      const vx=Math.sin(ang)*w*u,vy=-Math.cos(ang)*w*u;
      slab(`M${x0-vx} ${y0-vy} Q${(x0+bx)/2} ${(y0+by)/2+slant} ${bx} ${by} Q${(x0+bx)/2+vx} ${(y0+by)/2+slant+vy} ${x0+vx} ${y0+vy}Z`,shade);
   };
   crease(709,464+21*(1-cut),.12+.87*curl,3.55,11);
   crease(720,578+kn,.33+.63*curl,3.41,8);
   crease(1147,283-.23*kn,.38+.54*curl,4.09,5);
   crease(1060,312,.09+.85*curl,3.47,-7);
   crease(631,395,.59*cut,2.1,7,'#463d42');
   // The contact shadow tapers into the pinched plane.
   slab(`M${xy(916,355)} Q${xy(900,392)} ${xy(969,475)} L1057 570 L1114 535Z`,'#ebdbd5');

  });
  // A petal races into the grip. Its base stops before its tip, then opens on release.
  const u=Lt(667,682),turn=Lt(667,686),latch=Ls(679,685),fly=Lt(731,738);
  const d=1-u, v=fly*fly, release=Ls(732,738);
  let [cx,cy]=ph(965,443);
  cx-=12*releasePad;cy+=14*releasePad;
  const px=cx-187*d-895*d*d-33*(1-latch)-145*release-214*v;
  const py=cy+44*d-18*Math.sin(u*2*pi)+126*d*d-55*release-136*v;
  const tail=load34(679,16)+.22*load34(695,17)+.33*cut;
  layer(()=>{
   c.translate(px,py);c.rotate(.13+1.26*Math.sin(1.84*pi*turn-.8)*(1-turn)+3.26*(1-turn)**1.7-.37*tail+2.72*release);
   c.scale(1+.28*d-.15*fly,.93+.14*tail-.53*load34(669,12)-.62*load34(731,7));
   const dy=-13+31*tail;
   edged(`M0 0 C-35 -6 -48 ${-56+dy} -114 ${-9+dy} Q-106 ${-3+dy} -97 ${7+dy} C-95 ${13+dy} -55 ${36+dy} 0 0Z`,'#0746df',2.71);
   slab(`M0 -2 Q-49 ${-1+dy} -108 ${-9+dy} Q-44 ${-6+dy} 0 -5Z`,black);
   slab(`M-21 -6 Q-45 ${13+dy} -74 ${14+dy} Q-41 ${5+dy} -21 -6Z`,'#0033a9');
  });
  // Thumb and thenar pad, wrapped behind the sleeve. No red thread on this wrist.
  const palm=`M${ax} ${ay}
   Q${ax-23} ${ay-17} ${jointX} ${jointY}
   Q${xy(1025,415)} ${xy(975,370)}
   L${xy(919,351)}
   C${xy(929,399)} ${xy(946,450)} ${xy(1007,496)}
   C${xy(1051,549)} 1042 603 1049 661
   C1056 733 1075 810 1102 835
   Q1143 871 1179 937 L1327 820 Q1289 783 1270 756`;
  slab(palm+' L1239 662 L1218 541Z',skin);
  pen(palm,4.54);
  slab(`M${ax-44} ${ay-48} Q${ax-29} ${ay-13} ${ax+50} ${ay+45} Q${ax+26} ${ay+23} ${ax+10} ${ay+12} Q${ax+33} ${ay+20} ${ax+45} ${ay+20} Q${ax+5} ${ay+17} ${ax-44} ${ay-48}Z`);
  slab(`M${jointX-1} ${jointY-3} Q${xy(1030,442)} ${xy(1024,462)} Q${xy(1034,445)} ${jointX-1} ${jointY-3}Z`,'#33232a');
  slab(`M${xy(1007,496)} L${xy(1011,485)} Q${xy(1010,503)} ${xy(1025,526)} Q${xy(1017,512)} ${xy(1007,496)}Z`);
  slab('M1052 679 Q1063 738 1142 830 Q1091 771 1074 751 L1076 775 Z',black);
  // The teal thumbnail remains rigid relative to the distal phalanx.
  layer(()=>{
   c.translate(jointX,jointY);c.rotate(a);c.translate(-1063,-435);
   edged('M916 349 C917 327 994 374 1009 406 Q991 409 981 424 C966 443 913 365 916 349Z',teal,3.86);
   slab('M922 355Q943 399 977 425Q953 412 922 355Z','#0397ae')
  });
  // Pegged cuff and the inner edge of her detached sleeve.
  edged('M1123 1093 Q1151 929 1240 849 Q1310 782 1372 817 Q1421 865 1587 1002 L1608 1090 Z',coal,4.76);
  edged('M1134 1067 Q1162 860 1290 812 Q1351 790 1399 848 Q1312 801 1241 886 Q1181 952 1154 1074Z',teal,3.57);
 });
}

// Unify the finger, the fold and the page tip across the changing poses.
// All vertices are in the plane of the chair. A turn in the paper is therefore
// independent of the head and the held drawing of the singer.
function paperTransfer(){return (real>=600&&real<=616)||(real>=805&&real<818)}
function boundPage(id,peg){
 const phase=3*(real<700?Ls(601,616):1-Ls(805,818));
 const p=phase/3;
 function v(a,b,c0,d,u=phase){
   const ar=[a,b,c0,d];
   u=Math.max(0,Math.min(3,u));
   const j=Math.min(2,Math.floor(u)),t=u-j;
   const m1=(ar[j+1]-ar[Math.max(0,j-1)])*.5,m2=(ar[Math.min(3,j+2)]-ar[j])*.5;
   return ar[j]+m1*t+(3*(ar[j+1]-ar[j])-2*m1-m2)*t*t+(-2*(ar[j+1]-ar[j])+m1+m2)*t*t*t;
 }
 const ink='#17171c',cream='#fbf4ef',shadow='#f5ece7',edge='#625454';
 const shift=peg-776;
 const stroke=(d,w=2.38,col=ink)=>inkpath(d,col,w);
 const flat=(d,col)=>inkpath(d,null,0,col);
 layer(()=>{
   c.translate(shift,0);
   // Left upholstery and the backrest behind the page.
   const rim='M108 830 Q142 618 375 618 Q405 448 573 452 L670 680 L877 976 L732 1114 H149Z';
   flat(rim,ink);stroke('M119 820 Q146 625 378 624',3.5,'#f8eeeb');

   const bias=({breathe:0,turn:-1,curl:-2,lookUp:-5})[id]||0;
   layer(()=>{
     c.translate(bias,0);
     stroke('M534 736 L482 832 M607 754 Q591 803 586 857',3.42,'#f7ede8');
     inkpath('M691 785 L754 797 Q733 865 698 972 L603 969Z',ink,4.12,'#00bacc');
   });
   // Only the cels above the arm. Crop behind the top edge of the moving sheet.
   layer(()=>{
     clipShape('M355 -50 H1813 V1100 H749 L794 942 Q632 798 487 753 L412 696 L376 662 L380 612 L398 560 L407 424 L355 337Z');
     c.translate(-shift,0);
     if(id==='breathe')leafing(id);else c.drawImage(img[id],0,0);
   });
   // Restore the white piping along the chair where the lifted corner was.
   flat('M323 752 L342 629 L380 617 Q393 534 423 507 Q375 642 415 723 L466 782Z',ink);
   stroke('M357 813 Q357 550 432 498',3.25,'#fcf4f1');
   if(id==='curl'||id==='lookUp')flat('M419 688 Q414 728 448 759 Q427 730 429 684Z','#00bace');
   // The index finger behind the leaf. The tip comes forwards after the fold settles.
   const pad=v(717,716,707,697);
   inkpath('M45 747 Q44 730 58 721 Q64 '+pad+' 91 '+pad+' L110 725 L105 847 L93 846 Q76 822 71 806 Q56 796 60 770Z',ink,3.52,'#ffede5');
   // Spine and right leaf on her lap. The corner is pegged against the right arm.
   const spineX=v(320,342,440,461),spineY=v(779,777,782,808);
   const pageEnd=786+v(0,-2,1,3);
   const endY=v(934,934,923,921);
   let rest='M'+(spineX-18)+' '+(spineY+8)+' C'+v(501,534,587,593)+' '+v(718,725,822,824)+' '+v(563,564,636,689)+' '+v(772,766,823,861)+' '+pageEnd+' '+endY;
   const end=' Q761 991 741 1050 H-67 ';
   inkpath(rest+end+'Z',ink,1.72,shadow);
   // The turning edge consists of three continuous curves: the pinched base,
   // the outside edge and its return. Their rate of rotation is different.
   let peakX=v(149,173,176,93),peakY=v(552,448,325,297);
   let nx=v(25,61,85,12),ny=v(637,628,476,441);
   const pinchX=v(61,63,69,69),pinchY=v(719,725,731,732),contact=pinchX+' '+pinchY;
   let outside='M'+contact+' C'+v(50,43,142,123)+' '+v(695,683,558,613)+' '+v(15,53,79,19)+' '+v(670,648,556,492)+' '+nx+' '+ny;
   let crest=' C'+v(51,49,83,6)+' '+v(628,557,407,380)+' '+v(154,185,130,58)+' '+v(617,540,360,346)+' '+peakX+' '+peakY;
   let turnX=v(119,142,145,174),turnY=v(681,672,519,557);
   let foldBack=' C'+v(166,199,114,27)+' '+v(597,534,406,416)+' '+v(130,129,105,109)+' '+v(642,628,467,521)+' '+turnX+' '+turnY;
   let top=' C'+v(185,223,207,343)+' '+v(700,701,592,633)+' '+v(229,266,312,353)+' '+v(713,716,712,746)+' '+spineX+' '+spineY;
   let fold=' C'+v(511,540,537,519)+' '+v(853,854,839,854)+' '+v(653,679,681,649)+' '+v(865,909,906,949)+' '+pageEnd+' '+endY;
   const bound=' L-41 1050 Q34 937 94 844 C110 781 80 745 '+contact+' Z';
   let leaf=outside+crest+foldBack+top;
   flat(leaf+fold+end+bound,cream);stroke(leaf,2.6);
   // The broad folded panel turns across the spine and the interior line curls
   // through its contact with the thumbnail, with a stagger in the free corner.
   let startX=v(316,327,145,69),startY=v(779,771,738,732);
   let bendX=v(407,418,302,318),bendY=v(968,965,998,1004);
   let foldStart=startX+' '+startY;
   const inner='M'+foldStart+' C'+v(353,365,211,149)+' '+v(852,844,773,741)+' '+bendX+' '+bendY+' '+v(443,454,380,417)+' 1063';
   const weight='M'+contact+' Q'+v(109,146,99,71)+' '+v(701,701,714,732)+' '+foldStart;
   const towardTip='M'+nx+' '+ny+' Q'+v(51,65,83,21)+' '+v(659,656,553,475)+' '+turnX+' '+turnY;
   const cross='M'+foldStart+' C'+v(510,544,274,178)+' '+v(853,852,767,631)+' '+v(661,668,412,521)+' '+v(869,918,862,948)+' '+pageEnd+' '+endY;
   if(phase>.96){
      layer(()=>{
        clipShape(leaf+fold+end+bound);
        c.globalAlpha=.84*smo(clamp((phase-.96)/.95));
        stroke(weight,1.63,edge);
      });
   }
   stroke(towardTip,2.0,edge);stroke(inner,1.82,edge);stroke(cross,1.87,edge);
   stroke('M-41 1050 Q34 937 94 844 C110 781 80 745 '+contact,2.64);
   stroke('M'+pageEnd+' '+endY+' Q761 991 741 1050',3.6);
   // The single visible nail and the crease of the knuckle are attached.
   inkpath('M60 719 Q44 726 45 744 Q50 758 73 776 Q92 787 96 790 Q86 759 69 742 Q68 734 60 719Z',null,0,'#ffece7');
   stroke('M60 719 Q44 726 45 744 Q50 758 73 776 Q93 787 96 793',3.55);
   stroke('M59 720 Q63 729 74 741 Q91 761 96 793',2.8);
   flat('M71 739 Q66 734 58 735 Q66 736 72 743Z',ink);
   inkpath('M72 759 Q81 753 94 777 Q95 782 94 783 C85 782 70 770 72 759Z',ink,2.6,'#04bed0');
 });
}

// The eye is drawn inside its own aperture. The iris can follow the petal without
// pulling the lower lashes, the tear, the cheek or the headphone with it.
function paperGlance(){
 const look=1-Ls(740,748)+.44*Ls(760,766)-.44*Ls(767,773)+.86*Ls(779,785);
 const drop=1-Ls(738,746)+.17*Ls(748,754)+.88*Ls(775,784);
 const shut=1-Ls(736,742)+.09*load34(746,18)+.28*Ls(776,786);
 const gazeX=-11.5*look+1.4*Ls(743,751);
 function lid(ch,x,y,top,bottom,cut,width){
  const low=bottom,shape=(u)=>top.map((n,i)=>n+(low[i]-n)*u);
  const stroke=(a,reverse=false)=>reverse?'C'+a[4]+' '+a[5]+' '+a[2]+' '+a[3]+' '+a[0]+' '+a[1]:'C'+a.slice(2).join(' ');
  const from=a=>'M'+a[0]+' '+a[1],to=a=>'L'+a[6]+' '+a[7];
  const arch=shape(shut),limit=from(arch)+stroke(arch)+to(low)+stroke(low,true)+'Z';
  const irisX=x+gazeX,irisY=y+7.3*drop;
  layer(()=>{
   clipShape(cut);
   inkpath(cut,null,0,'#ffe7e1');
   layer(()=>{
    clipShape(limit);
    color('#fff9f5',x-130,y-95,220,194);
    const ink=c.createLinearGradient(0,irisY-8,0,irisY+22);
    ink.addColorStop(0,'#008399');ink.addColorStop(.43,'#00bccc');ink.addColorStop(1,'#00e4e4');
    c.beginPath();c.ellipse(irisX,irisY,26,26,0,0,2*pi);c.fillStyle=ink;c.fill();
    c.strokeStyle='#11191a';c.lineWidth=1.97;c.stroke();
    c.beginPath();c.ellipse(irisX+.17,irisY+.52,7.2,8.7,-.21,0,2*pi);c.fillStyle='#11151c';c.fill();
    c.beginPath();c.ellipse(irisX+6.8,irisY-.3,3.6,1.4,-.24,0,2*pi);c.fillStyle='#f1fffc';c.fill();
    const under=arch.map((v,i)=>i%2?v+9.56:v);
    inkpath(from(arch)+stroke(arch)+to(under)+stroke(under,true)+'Z',null,0,'rgba(26,19,23,.23)');
   })
  });
  const thick=arch.map((z,i)=>i%2?z-[2.09,width,width,1.51][(i-1)/2]:z+([ch?-6:-11,-1,0,ch?8:5][i/2]));
  inkpath(from(arch)+stroke(arch)+to(thick)+stroke(thick,true)+'Z',null,0,'#161519');
  const dark=arch.map((z,i)=>i%2?z+(.72+1.56*shut):z);
  inkpath(from(arch)+stroke(arch)+to(dark)+stroke(dark,true)+'Z',null,0,'#141419');
 }
 lid(false,814,546,[750,546,777,537,821,532,850,549],[750,546,778,589,820,574,850,561],'M750 545 C780 534 824 533 852 548 L851 563 Q838 566 827 571 Q808 577 790 575 Q764 573 750 545Z',8.1);
 lid(true,1026,490,[969,521,993,496,1048,476,1077,474],[969,527,1004,522,1059,527,1077,474],'M969 521 Q987 504 999 499 Q1048 475 1077 474 Q1066 514 1037 517 Q1014 522 969 527Z',8.7);
}
function reverseType(k,x,y,mul){
 const d=printed[k],n=sung(k);if(!n)return;
 const w=d.cuts[n],h=d.h;
 p.drawImage(d.field,0,0,w,h,x,y-h*mul*.5,w*mul,h*mul)
}
function overLeaf(){
 const n=real,air=load34(736,28),wake=load34(758,32),release=Ls(737,750),knock=hit34(751,14);
 layer(()=>{
  c.scale(1016/1536,1016/1536);
  c.translate(139,-1);
  const ink='#131721',up=Ls(776,788);
  // Extend the foreground left lock beyond the cel. Its tip flexes after the edge lifts.
  const dy=74*air+28*wake;
  inkpath(`M-193 ${745-dy} C-141 ${831-dy} -46 ${745-0.05*dy} 2 699 L15 736 Q-4 756 -28 785 L24 750 L29 856 H-193Z`,null,0,ink);
  inkpath(`M-183 ${758-dy} Q-102 ${742-dy} 43 779 Q-87 ${755-dy} -161 ${835-dy}Z`,null,0,'#06c1d5');
  inkpath(`M-196 ${687-dy} Q-81 695 1 646`,ink,3.8);
  c.drawImage(img.newReverse,0,0);
  // Locks with roots on the black silhouette. Only the loose ends react.
  ribbon([635,370,489,586,235,430-175*air,52-161*air,603-114*air],12,137,721,hairInk,.23,0,.3);
  ribbon([613,405,443,464,242,399-144*air,113-155*air,565-131*air],2.75,129,728,hairInk,.03,0,.19);
  ribbon([568,521,385,648,253,594-74*air,-172,720-135*air],22,108,741,hairInk,.38,0,.29);
  ribbon([515,584,319,622,197,529-102*air,-169,667-227*air],4,71,710,hairInk,.05);
  ribbon([628,468,664,764,386,819,166,774-49*air],25,100,748,hairInk,.14);
  ribbon([848,217,900,331,989,431,1107,427],5,22,740,hairInk,.33);
  ribbon([699,493,724,672,883,640,836-22*air,718],3.6,67,749,hairInk,.21,0,.62);
  paperGlance();
  mouthcel(955,695,51,21,-.061,'#ffe8e1',sungShape30());
  // Page on a separate level in front of the camera. The loaded corner and fold return late.
  const x=-95-90*release,y=434+229*release+79*up;
  const curl=683+155*release+26*knock+91*up;
  const base=548+331*release+85*up-20*knock+10*wake;
  const high=452+285*release+72*up;
  const edge=`M-182 ${y} C196 ${high-43*air+19*wake} 741 ${base+16+55*air} 966 ${base}
    Q1253 ${base-13} 1513 ${curl-71} V1140 H-182 Z`;
  inkpath(edge,ink,4,'#fff7f1');
  const cornerY=y-156*(1-release)-69*air+51*up;
  const fold=`M-179 ${cornerY} C-78 ${cornerY+97} 161 ${base-82} ${317+67*air} ${base+112} Q226 ${base+134} 73 1123 H-179Z`;
  inkpath(fold,ink,3.18,'#faf1ea');
  inkpath(`M-158 ${cornerY+60} C-23 ${cornerY+126} 105 ${base+39} 208 ${base+86} Q2 ${base+4} -158 ${cornerY+68}Z`,null,0,'#ccbab8');
  // Continue the same loosened petal across the reverse cut, below the words.
  if(n<762){
   const v=Lt(737,761),u=v*(1.41-.41*v);
   fallPetal(594-855*u,323+63*Math.sin(pi*v*.85)+124*v,-.31+6.85*v,1.21+.58*v,4.15+7.58*v,'#0845df')
  }
 });
 matte('letter');
 if(n<757){reverseType('a4',35,67,.971);reverseType('a5',35,131,.971)}
 else reverseType('a6',47,62,1.442);
}

// One palm and forearm across both eye exposures. The top of the wrist is the hinge.
// The point above the thumb pad is returned to the released blue petal in the same parent coordinate system.
function breathCatch(id,x,y,k){
 const swing=.077*Ls(163,190)-.125*Ls(191,206)+.132*Ls(209,223)-.121*Ls(225,253)-.021*offsetAt(204);
 const look=Ls(206,217),hinge=-.018*load34(165,39)+.028*look-.025*Ls(218,242);
 const px=420,py=881;
 layer(()=>{
   c.translate(x,y);c.scale(k,k);c.translate(-638,-1024);
   layer(()=>{
      c.translate(819,823);c.rotate(hinge);c.translate(-819,-823);
      overtureWind();
      c.translate(id==='sigh'?14:0,0);
      clipShape('M-260 -200H2100V676H1039L979 656L822 802L786 775L737 780L577 772L524 784L421 745L288 685L130 596H-310Z');
      prop(id,0,0,1,0,0);frontTufts();
   });
   layer(()=>{
     clipShape('M539 764L666 770L743 778L783 760L819 785L953 673L980 648L1071 689L1261 687L1913 665V1342H539Z');
     prop('blow',0,0,1,0,0)
   });
   // Fold the fingers up together at the carpal joint. The knotted thread stays with the forearm.
   layer(()=>{
     c.translate(px,py);c.rotate(swing);c.translate(-px,-py);
     clipShape('M-40 602H366L494 750L490 855L467 884L347 886L162 845L-40 810Z');
     prop('blow',0,0,1,0,0)
   });
   layer(()=>{
     clipShape('M359 875L474 874L549 895L546 1120H357Z');
     prop('blow',0,0,1,0,0)
   });
 });
 const mx=268-px,my=719-py;
 return [x+(px-638+mx*Math.cos(swing)-my*Math.sin(swing))*k,
         y+(py-1024+mx*Math.sin(swing)+my*Math.cos(swing))*k];
}

// Sample the opaque bottom profile in local coordinates. At angle a the centre
// of curvature advances by integral h(a) da. Keep the lowest ink at its rest height.
let heelPoints;
function bottleFoot(dt,verse,mag){
 if(!heelPoints){
  const pix=img.soda.data(),w=img.soda.width,h=img.soda.height;
  heelPoints=[];
  for(let x=0;x<w;x++)for(let y=h-1;y>h*.8;y--){
   if(pix[(y*w+x)*4+3]>132){heelPoints.push([x+.5-168,y+.5-925]);break}
  }
  if(heelPoints.length<50)throw Error('Bottle bottom is not opaque');
 }
 function height(a){
  const s=Math.sin(a),c=Math.cos(a);let v=-1e6;
  for(const p of heelPoints)v=Math.max(v,p[0]*s+p[1]*c);
  return v
 }
 const t=Math.max(0,dt),s=verse==='r'?-1:1;
 // Successive impacts at the opposite shoulder of the curved bottom bleed energy.
 const amps=[0,.135,-.094,.057,-.03,.012,0],times=[0,3.25,9.6,15.5,20.7,25,28];
 let j=1;while(j<6&&times[j]<t)j++;
 const u=clamp((t-times[j-1])/(times[j]-times[j-1]));
 const v=j===1?Math.sin(u*pi*.5):.5-.5*Math.cos(pi*u);
 const angle=s*(amps[j]+(amps[j-1]-amps[j])*(1-v))*(verse==='s'?.9:1);
 let x=499;for(let i=0;i<16;i++)x+=mag*angle*height((i+.5)*angle/16)/16;
 const y=520+mag*(height(0)-height(angle));
 return {x,y,angle}
}

// One collar, two keys. Cover the cut with the existing contour of the white lapel.
function liftPerformance(draw,look){
 const read=Ls(2530,2545)-Ls(2555,2567);
 const inhale=Ls(2561,2573)-Ls(2581,2594);
 const answer=Ls(2592,2606)-Ls(2607,2619);
 const a=.058*read+.044*inhale-.062*answer+.017*offsetAt(2543)-.012*offsetAt(2605);
 const x=524,y=901;
 const under='M-200 -120H1460V752H713L612 872L599 896L534 933L478 987L460 928L351 927L199 923H-200Z';
 const collar='M120 1660V924H447L460 917L462 914L472 928L476 969Q499 936 608 877L632 872L693 876L864 917V1660Z';
 layer(()=>{c.translate(x,y);c.rotate(a);c.translate(-x,-y);clipShape(under);draw()});
 poly([[526,903],[603,875],[610,878],[533,932]],'#fee9de');
 layer(()=>{clipShape(collar);draw()});
}

// The collar describes a shorter arc than the cheek. The near scapula turns
// before the tie has caught up. These are drawings in the coordinates of each cel.
// A single freehand control net follows both actions, without bending the raster.
function crossedTurn(id,ax,ay,k,x,y,a){
 if(real===3502||real===3507)return windPeg(id,ax,ay,k,x,y,a,redWind,redFace);
 layer(()=>{
   c.translate(x,y);c.rotate(a);c.scale(k,k);c.translate(-ax,-ay);
   const A=id==='redTurn', n=real;
   const stage=Lt(3502,3507),u=Ls(3502,3507)*.64+.36*stage;
   const lag=.79*Ls(3502.85,3507.6)+.21*stage;
   const ink='#14151b',skin='#ffece7',coat='#201f24',base='#00bcd3',cotton='#fff8f7';
   c.lineJoin='round';c.lineCap='round';
   redWind(id);
   // Preserve the upper half of the current neck, its hair, and the two falling tails.
   layer(()=>{
     const contour=A?'M-500 -30 H2033 V1200 H1126 V898 Q925 899 792 800 Q751 792 681 780 Q646 758 624 689 H376 V753 H-500Z'
       :'M-500 -30 H2033 V1200 H1056 V921 Q876 900 708 781 Q620 752 579 672 H340 V788 H-500Z';
     clipShape(contour);prop(id,0,0,1,0,0)
   });
   const m=(a,b,f=u)=>a+(b-a)*f;
   function d(a,b,f=u){
      const ns=b.match(/-?\d+(?:\.\d+)?/g).map(Number);let k=0;
      const out=a.replace(/-?\d+(?:\.\d+)?/g,s=>m(+s,ns[k++],f).toFixed(2));
      if(ns.length!==k)throw Error('turn rig');
      return out;
   }
   const fill=(z,p,w=4.22)=>inkpath(z,w?ink:null,w,p);
   // Shoulder and upper arm, one continuous keyed silhouette at the cropped hem.
   const outline=d('M145 1146 C145 998 134 849 220 829 C264 818 312 834 367 792 L419 753 L589 736 Q634 791 659 804 C717 833 767 799 814 845 Q877 898 868 1142Z',
     'M208 1146 C206 996 177 885 277 852 C309 842 312 845 344 815 L403 754 L554 711 Q569 735 581 746 C612 785 669 770 704 875 Q738 971 746 1142Z');
   fill(outline,skin);
   const leftCut=A?[409,685.3]:[365.9,669], rightCut=A?[571,685]:[537.5,670];
   const neck='M'+leftCut.join(' ')+' '+d('Q418 733 420 758 L448 793 L580 723 Q575 708 ','Q387 734 402 773 L396 780 L540 699 Q539 686 ')+rightCut.join(' ');
   const redrawNeck=()=>{inkpath(neck+'Z',null,0,skin);inkpath(neck,ink,3.9)};
   // A single fine forelock wraps around the neck, dying away into the turn.

   const far=d('M361 794 C319 811 279 912 246 1026 L213 1140','M344 828 C298 866 265 959 218 1026 L191 1140');
   const near=d('M657 801 C618 850 642 974 678 1036 L708 1141','M648 796 C505 748 438 941 510 1034 L547 1141');
   const suit=far+' L'+d('693 1143 L678 1036 C642 974 618 850 657 801 Q610 753 592 741 L409 751Z','549 1143 L510 1034 C438 941 505 748 648 796 Q572 747 571 737 L397 768Z');
   fill(suit,coat,4.22);
   fill(d('M397 738 L427 730 L450 783 L411 763Z','M370 748 L396 743 L394 787 L372 764Z'),coat,0);
   redrawNeck();
   inkpath(A?'M488 682 Q462 723 465 751 Q468 717 498 682Z':'M478 668 Q452 708 448 749 Q455 700 491 668Z',null,0,coat);
   const trim=(path,coor,factor)=>{
     inkpath(path,ink,13.2);
     for(let i=0;i<11;i++){
       const a=.036+.086*i,b=1-a,p=b*b*b,h=3*b*b*a,g=3*a*a*b,t=a**3;
       const [jx,jy]=[0,1].map(j=>p*coor[j]+h*coor[2+j]+g*coor[4+j]+t*coor[6+j]);
       if(factor===1){
          const vx=b*b*(coor[2]-coor[0])+2*b*a*(coor[4]-coor[2])+a*a*(coor[6]-coor[4]);
          const vy=b*b*(coor[3]-coor[1])+2*b*a*(coor[5]-coor[3])+a*a*(coor[7]-coor[5]);
          const sz=Math.hypot(vx,vy),nx=vy/sz,ny=-vx/sz;
          fleck(jx+nx*5.1,jy+ny*5.1,9.2,.145*sz,ink,Math.atan2(ny,nx));
          fleck(jx+nx*2.4,jy+ny*2.4,8.65,.136*sz,base,Math.atan2(ny,nx));
       }else{
          fleck(jx+factor*4,jy,9.5,13.1,ink,.20);
          fleck(jx+factor*1.3,jy,8.4,11.35,base,.20)
       }
     }
     inkpath(path,base,7.53);
   };
   trim(near,near.match(/\d+(?:\.\d+)?/g).map(Number),1);
   trim(far,far.match(/\d+(?:\.\d+)?/g).map(Number),-1);
   inkpath(d('M223 948 Q232 1001 253 1030 L239 1028Z M701 946 Q684 997 682 1052 L692 1062Z','M219 1009 Q212 1021 209 1045 L208 1040Z M516 951 Q523 999 536 1039 L544 1031Z'),null,0,ink);
   // Throw of the tie is delayed by one drawing. The knot follows the collar.
   fill(d('M428 850 L465 851 L499 1114 L344 1114Z','M358 851 L384 866 L304 1114 L223 1114Z',lag),base);
   fill(d('M414 813 Q446 785 494 819 L472 902 Q435 895 417 899Z','M355 822 Q374 805 405 816 L384 889 Q368 873 345 879Z',.7*u+.3*lag),base);
   inkpath(d('M434 896 L441 897 L427 953Z','M357 880 L364 884 L336 923Z',lag),null,0,ink);
   fill(d('M407 891 Q443 875 483 890 L481 907 Q432 895 405 905Z','M293 950 Q339 946 367 957 L361 968 Q328 957 287 963Z',lag),'#fa172a',3.6);
   // A folded collar switches which plane faces the lens.
   fill(d('M417 720 C378 735 399 741 368 792 L375 888 L435 780 L455 797 L445 772 L420 759 Q391 728 417 733Z',
    'M390 727 C355 750 373 736 339 814 L324 869 L374 784 L383 808 L392 771 L399 765 Q355 747 391 744Z'),cotton,3.78);
   fill(d('M580 702 Q597 704 596 713 Q607 755 620 774 Q579 825 536 890 L472 781 L456 799 L463 772 Q535 743 579 718Z',
    'M540 685 Q564 684 570 692 Q578 725 598 751 Q492 756 426 883 L391 787 L384 806 L388 774 Q474 727 542 696Z'),cotton,4);
   // Small fold in the knot and a strand crossing the join behind the arm.

   ribbon([631,563,745,942-80*u,1042,781,1563,981],30,43,3511,hairInk,.17);
   redFace(id)
 })
}

// The far tail curls away from the flame, leaving a wedge of the paper visible.
function emberWind(points){
 if(real<2332||real>=2394)return;
 points.forEach(([x,y,w],i)=>{
   const pause=Ls(2333+i*2.6,2354+2.6*i);
   const breath=load34(2359+i*1.9,20);
   points[i][0]-=pause*[0,20,73,116,121,46,0,0][i]+breath*[0,8,10,18,35,49,31,0][i];
   points[i][1]+=pause*[0,-7,-14,-11,13,34,21,0][i];
   points[i][2]*=1-.08*pause;
 })
}
function emberFringe(points){
 if(real<2332||real>=2394)return;
 points.forEach((p,i)=>{p[0]-=Ls(2334+2.6*i,2355+2.6*i)*[0,15,52,31,5,3,15,0][i]});
}
// The outer lid stays fixed to the wine-coloured lash line. The gaze follows the
// angle of the petal and picks up one shard of light as the cobalt turns to cyan.
function watchThePetal(turn){
 const born=Ls(2352,2362),u=born*.51+.49*Ls(2368,2378);
 if(u<.012)return;
 const glint=Ls(2367,2376),lift=Ls(2380,2393);
 layer(()=>{
   if(turn){c.translate(-18,-27);c.translate(367,751);c.rotate(.052);c.translate(-367,-751)}
   const B='#16141a';
   // red lower makeup and the warm margin where the lid recedes
   const socket='M320 750 Q360 '+(749-61*u)+' 414 702 Q380 747 339 751 Q325 753 320 750Z';
   layer(()=>{
     const line=inkpath(socket,null,0,'#fff9f5');c.clip(line);
     c.fillStyle='#ffe6de';c.fillRect(311,665,109,56);
     c.translate(360-9*glint-4*lift,730+6*(1-glint));
     const pup=c.createLinearGradient(0,-21,0,20);
     pup.addColorStop(0,'#133344');pup.addColorStop(.4,'#007987');pup.addColorStop(.9,'#18d4e0');pup.addColorStop(1,'#d3ffed');
     c.beginPath();c.ellipse(0,0,19,23,-.06,0,pi*2);c.fillStyle=pup;c.fill();c.lineWidth=2.3;c.strokeStyle=B;c.stroke();
     fleck(-3,-3,7.5,14,B,-.08);
     fleck(-8,2,4.3,5+glint,'#f9ffeb',.11);
     if(glint>0){
       inkpath('M-12 17Q-16 9 -12 7Q-7 10 -8 -3Q-1 11 -3 12L1 9Q0 17 -12 17Z',null,0,'#004fe0');
       fleck(-8,15,3,5,P,.24)
     }
   });
   inkpath('M320 750 Q353 '+(747-62*u)+' 408 704 L423 690 L415 702 L422 698 L410 711 Q357 '+(750-57*u)+' 320 754 L314 758 L319 751 L310 751 Z',null,0,B);
   inkpath('M319 '+(736-26*u)+' Q352 '+(738-48*u)+' 394 '+(709-11*u),B,1.36);
   inkpath('M348 751 Q377 743 407 710 Q394 730 380 739 L376 746 Q365 742 348 751Z',null,0,'#e71a25');
   inkpath('M380 728 L418 696 L410 709 Q396 722 380 728Z',null,0,B);
   for(const f of [.12,.24,.45,.68,.77,.88]){
     const q=1-f,x=320+90*f,y=749*q*q+2*f*q*(747-60*u)+f*f*704;
     inkpath('M'+x+' '+y+'l-5 -10 9 9Z',null,0,B);
   }
   if(u>.08){
     const v=(u-.08)/.92;
     const d='M235 763Q249 '+(777-v*28)+' 267 759 Q247 777 235 763Z';
     layer(()=>{let path=inkpath(d,null,0,P);c.clip(path);fleck(248,762,8,11,'#00a7c0',-.21);fleck(247,759,4,7,B,0)});
     inkpath('M232 758Q249 '+(775-v*30)+' 265 756L268 761Q247 '+(781-v*30)+' 230 764L225 759L232 763Z',null,0,B)
   }
 });
}
function unpinThePetal(){
 const n=real;
 // The seven colours leave her earpiece on 剥がれ落ちた, fall, and go quiet.
 for(let i=0;i<7;i++){
   const a=2290+3*i,dt=Lt(a,a+35+2.2*(i%3));
   if(!dt||dt>=1)continue;
   const y=399-(39+10*i)*dt+(244+11*i)*dt*dt;
   const x=203+(150+35*i)*dt+34*Math.sin(pi*dt)*Math.cos(i*.82);
   const dx=150+35*i+34*pi*Math.cos(pi*dt)*Math.cos(i*.82),dy=2*(244+11*i)*dt-39-10*i;
   const angle=Math.atan2(dy,dx);
   const k=Math.min(1,dt*6.6)*Math.min(1,(1-dt)*4.8);
   layer(()=>{
     c.translate(x,y);c.rotate(angle);c.scale(k,k);
     const end=14+29*dt,roll=6+2.5*Math.cos(dt*6+i);
     inkpath('M-6 '+(-roll)+' Q-17 -1 '+(-end)+' '+(-.09*end)+' Q-15 2 -5 '+roll+' C12 8 18 -8 -6 '+(-roll)+'Z',null,0,dyes[i]);
     fleck(-end-7,0,2.7,1.7,dyes[i],-.1)
   })
 }
 if(n<2338)return;
 const u=Lt(2338,2368),a=Lt(2338,2348),d=Lt(2348,2368),v=Ls(2363,2385),b=Ls(2385,2394);
 const arc=(t,A,B,C,D)=>A*(1-t)**3+3*B*t*(1-t)**2+3*C*t*t*(1-t)+D*t**3;
 const x=(n<2348?arc(a,210,222,262,258):arc(d,258,250,75,72))-1.6*v-.9*b;
 const y=(n<2348?arc(a,407,398,409,446):arc(d,446,520,575,559))-14*v-11*b;
 const catchLight=Ls(2367,2379),w=Ls(2361,2368);
 if(n<2368){
   const peel=.22+.78*Ls(2338,2343);
   const air=oscillate(2391,27);
   fallPetal(x,y,(1-w)*(.9-.94*u+1.03*Math.sin(u*1.8*pi))-(.075+.004*air)*w,
       peel*((.249+.17*u)*(1-w)+.329*(1.28-.162*air)*w),.8+4.47*Ls(2341,2367)+.32*air*w);
 }else{
   const size=.329+.016*catchLight;
   layer(()=>{c.translate(x,y);c.scale(size,size);emberOnPetal(0,0)})
 }
}

// Register each drawing on the same collar. A glance never moves the coat or the grip.
const registeredPortraits=new Set();
function registerPortraits(){
 if(!img.glass)return;
 if(img.hush){
  const a=surface(img.glass),g=a.getContext('2d');
  g.save();g.clip(new Path2D('M359 560 Q402 560 465 538 L477 547 Q450 601 421 602 L383 598 L353 589 Z'));
  g.drawImage(img.hush,14,14);g.restore();
  img.hush=a;registeredPortraits.add('hush')
 }
 for(const [id,[dx,arm]] of Object.entries({riser:[24,16],sky:[44,24],highUp:[44,24],overHead:[57,29],follow:[54,27]})){
  if(!img[id])continue;
  const a=createCanvas(1024,1536),g=a.getContext('2d');
  const seam='L667 1400 Q685 1250 715 1160 Q824 965 755 861 L724 751 Q665 738 524 844 L310 844 L253 661 H0';
  g.save();g.clip(new Path2D('M0 0 H1024 V1536 H642 '+seam+'Z'));
  for(const [a,b,x1,x2] of [[0,713,dx,dx],[713,883,dx,arm],[883,1536,arm,arm]]){
   g.save(); g.translate(x1,a);g.transform(1,0,(x2-x1)/(b-a),1,0,0);
   g.drawImage(img[id],0,a,1024,b-a,0,0,1024,b-a);g.restore();
  }
  g.restore();
  g.translate(1,-1);g.clip(new Path2D('M-2 1540 H642 '+seam+' H-2Z'));
  g.drawImage(img.glass,-1,1,1024,1536);
  img[id]=a;registeredPortraits.add(id)
 }
}

function turningLids(){
  layer(()=>{
    c.translate(576,256);c.scale(.4,.4);
    inkpath('M87 232 Q82 217 96 203 Q125 182 180 178 Q219 169 256 198 L301 227 L334 243 L319 285 L183 301 L117 284Z',null,0,'#ffebe6');
    inkpath('M69 231 Q87 245 93 237 L84 231 Q95 237 107 235 Q184 264 273 229 L295 221 Q201 283 105 253 L87 259 L97 249Z',null,0,'#16161d');
    inkpath('M117 245L108 264L126 250L121 268L137 250L145 272L157 254L153 269L170 255L181 271L185 252Z M241 244L259 254L249 239Z',null,0,'#16161d');
    inkpath('M446 169 Q474 116 527 112 Q630 93 681 114 L729 133 Q685 184 631 197 L574 193 L512 212Z',null,0,'#ffebe5');
    inkpath('M568 181 Q602 177 631 168 L606 219 L598 217 Q601 197 568 181Z',null,0,'#eb1724');
    inkpath('M465 175 Q569 189 674 142 Q700 129 713 133 L705 143 L737 129 L713 149 L723 147 Q584 221 465 175 M668 163L692 168L670 158 L698 158L672 151Z',null,0,'#19171d');
    for(let i=0;i<5;i++)inkpath('M'+(589+19*i)+' '+(183-i*4)+'l'+(4+i*3)+' 11l-6 -13z',null,0,'#19171e')
  })
}
// A score for a singer planted behind a field of raised hands.
// Source measurements are in ink coordinates. Camera position follows the knot, not the eyes.
function stageRig(id,k,x,y,a){
 const n=real,peak=id==='stageCall',ask=id==='ask',turn=id==='stageTurn'||id==='unfold';
 const [l,r,neck,ox,oy]=({
    stageCall:[715,838,604,-1,-76],stageTurn:[725,845,542,-8,-16],
    unfold:[715,831,537,2,-9],ask:[720,849,536,-9,-10]
 })[id] || [715,836,525,0,0];
 const stretch=Ls(4024,4038)-Ls(4048,4062);
 const lift=3*(Ls(4005,4012)-Ls(4019,4026))+8*stretch;
 const side=-2*load34(4059,16)-1.8*load34(4001,12)-2*Ls(4149,4161);
 const nod=-4.4*load34(4058,15);
 const jump=load34(4093,8)+load34(4110,8)+load34(4134,8);
 const bend=load34(4002,11)+load34(4152,10);
 const yaw= (n<4097?-.019:n<4113?.016:n<4138?-.016:.017)*jump+(turn?.022:-.021)*bend;
 const ax=ox+side,ay=oy-lift-nod,ang=a+yaw;
 const base=()=>{c.translate(x,y);c.scale(k,k);c.translate(-776,-586)};
 const map=(h,v)=>[776+ax+(h-776)*Math.cos(ang)-(v+oy-526)*Math.sin(ang),
                       526+ay-oy+(h-776)*Math.sin(ang)+(v+oy-526)*Math.cos(ang)];
 const head=()=>{base();c.translate(776+ax,526+ay-oy);c.rotate(ang);c.translate(-776,oy-526)};
 const face=()=>{
    const high=peak?70:0;
    clipShape('M-40 -150 H1620 V'+(553+high)+'H934L886 '+(547+high)+'L'+(r+4)+' '+neck+' H'+(l-4)+' L657 '+(541+high)+' L616 '+(564+high)+' H-40Z');
    c.drawImage(img[id],0,0);
 };
 const chest=()=>layer(()=>{
    base();
    // Bridge the exposed portion of the throat from the jaw to the short white collar.
    const L=map(l,neck-1.7),R=map(r,neck-1.7);
    const endL=[715,550],endR=[836,550];
    poly([L,R,endR,endL],'#ffece5');
    for(let [top,bt] of [[L,endL],[R,endR]])poly([top,bt],null,'#191823',3.1);
    layer(()=>{
      clipShape('M353 1100 L394 975 L437 815 L437 665 L497 613 L603 611 L655 596 L678 567 L694 531 L714 536 L716 540 Q777 559 836 540 L837 535 L864 531 L871 576 L891 592 L916 606 L975 618 L1047 623 L1094 684 L1092 833 L1169 1100Z');
      c.drawImage(img.resolve,0,0);
      concertTie();
    });
 });
 return {head,face,chest}
}

// A fifth pose between the bowed singer and the broad forward-facing shoulders.
// Key the knot, opening her shoulders into the near arm. The hair keeps the old direction.
function turnIn(){
 const u=Lt(3997,4002);
 layer(()=>{
   c.translate(511+3*u,531-4*u);c.rotate(.003-.007*u);c.scale(.406,.406);c.translate(-486,-965);
   const ink='#16171e',aqua='#02c5d3';
   const rear=[[590,296,54],[700,325,100],[762,445,94],[809,602,90],[898+37*u,759,78],[939+49*u,913,80],[965+41*u,1050,79],[949+31*u,1212,73],[932+16*u,1396,61],[944,1628,43],[999,1760,0]];
   const left=[[215,484,42],[193,613,64],[156,765,67],[119-48*u,906,62],[66-41*u,1059,63],[106-24*u,1210,61],[155-24*u,1378,49],[135-12*u,1530,41],[55,1709,0]];
   flowing(left,ink,.264,aqua,.03);
   flowing(rear,ink,.311,aqua,.01);
   ribbon([694,336,978,582,980+108*u,979,914+129*u,1532],26,37,3981,ink,.0,.2,.61);
   ribbon([250,544,124,847,-133*u,912,94-86*u,1355],12,24,3989,ink,.14,.05,.42);
   ribbon([285,610,107,825,101,1133,224-54*u,1347],5,32,3984,ink);
   ribbon([210,320,70,370,73,533,127,709],16,19,3980,ink,.21);
   ribbon([164,364,45,426,2,512,-18-32*u,642],3.5,17,3985,ink);
   inkpath('M162 347 Q72 438 80 582 Q81 482 153 442Z',null,0,ink);
   ribbon([703,256,897,287,969,514,993+57*u,860],3.4,25,3982,ink);
   layer(()=>{
     clipShape('M5 21 H996 V263 L769 255 L691 277 L655 316 L679 486 L694 654 L642 758 L642 865 L663 908 L724 883 L798 898 L851 970 L855 1075 L819 1178 V1570 H164 V1168 L149 1039 L184 931 L239 890 L331 911 L289 825 L229 791 L193 772 L159 684 L115 514 L91 477 L33 442 L18 416Z');
     c.drawImage(img.breathIn,0,0)
   });
   inkpath('M636 255C805 166 822 377 893 583 Q858 533 826 527 Q776 584 819 706 C762 609 755 533 694 467 C663 402 636 287 583 331Q600 285 636 255Z',null,0,ink);
   inkpath('M632 254Q758 176 859 465Q753 223 632 254Z',null,0,ink);
   inkpath('M591 316 C709 216 762 392 775 489 C733 399 682 257 591 316 Z M740 423 Q764 486 830 565 Q803 553 790 534 L844 624 Q787 574 740 423Z',null,0,aqua);
   inkpath('M171 355 Q70 452 113 600 Q95 504 163 429Z M159 404 Q38 505 71 683 Q63 546 159 404Z',null,0,ink);
   ribbon([120,450,8,575,39,794,98-172*u,1015],6.2,36,3981,ink,.12);
   ribbon([154,442,129,484,82,504,128,623],11,12,3989,ink,.34);
   ribbon([144,500,127,755,246-29*u,760,329,881],4.5,22,3983,ink);
   inkpath('M210 700 Q195 792 288 847 Q226 816 210 700 M199 714 Q221 829 230 847 Q197 824 199 714Z M644 642 Q650 799 588 853 Q632 798 644 642Z M583 675Q628 739 627 837 Q614 731 583 675Z',null,0,ink);
   mouthcel(379,795,44,19,.061,'#ffebe2',vowel('show'),1,.29);
 })
}

// A sewn-in tie bar is the pivot. The pressure front arrives down the length
// after the note, the release travels in the same order. The collar never moves.
function concertTie(){
 const p=(d)=>-23*load34(4000+4*d,19)+10*load34(4014+3*d,16)+56*(Ls(4028+6*d,4039+6*d)-Ls(4048+6*d,4062+7*d))
     -24*load34(4058+6*d,19)+15*load34(4078+4*d,23)-18*load34(4098+6*d,23)+23*load34(4116+5*d,27)-16*load34(4144+5*d,23);
 inkpath('M750 686 Q774 680 803 686 C828 771 825 858 838 994 H711 Q719 773 750 686Z',null,0,'#1b1b20');
 const pts=[[683,755,800],[691,752,803],[708,747,807],[727,742,810],[754,737,814],[780,733,816],[808,730,818],[846,727,821],[885,724,823],[924,722,824],[970,719,826]];
 const shape=pts.map(([y,a,b])=>{const d=(y-683)/255;return [y,a+p(d)*d**1.48,b+p(d)*d**1.48]});
 let left=shape.map(([y,l])=>[l,y]),right=shape.map(([y,,r])=>[r,y]).reverse();
 poly([...left,...right],'#00c1d6','#10121a',2.64);
 const fold=p(.12)*.052;
 inkpath('M772 683 H780 Q776 687 '+(775+fold)+' 720 Q775 692 772 683Z',null,0,'#10141f');
}

// Register each scan to the flower and collar. The foreground collar occludes the moving throat.
function exitPortrait(id,tilt,back,front){
 const [dx,dy]={word:[0,0],dropGaze:[27,0],glance:[0,0],smile:[22,-1],wink:[0,-1]}[id];
 const seam='M405 1154 L447 898 L597 850 L647 846 L688 815 L703 836 L779 795 L896 731 L898 721 L936 712 L973 765 L1012 761 L1043 829 L1080 931 L1126 1043 L1140 1154Z';
 layer(()=>{
   c.translate(805,626);c.scale(.778,.778);c.translate(-673,-852);
   layer(()=>{
     c.translate(781,781);c.rotate(tilt);c.translate(-781,-781);
     back();
     layer(()=>{
       // Only a small, hidden overlap under the shirt is required.
       clipShape('M-670 -300H2300V1350H1129L1043 839L955 714L904 700L906 729L873 752L740 837L685 856L630 861L572 864L388 1001H-670Z');
       c.translate(dx,dy);prop(id,0,0,1,0,0);
       finalLips(id);
     });
   });
   poly([[856,730],[896,724],[898,741],[867,755]],'#fff0e9');
   layer(()=>{clipShape(seam);prop('word',0,0,1,0,0)});
   layer(()=>{c.translate(781,781);c.rotate(tilt);c.translate(-781,-781);front()})
 })
}
function lastShard(){
 const t=Lt(4199,4269),start=Ls(4199,4210);
 const x=694-156*start-569*t+49*t*t;
 const y=424-45*start-143*t+646*t*t;
 const roll=-.21-1.86*t+.114*Math.sin(7*t);
 ghostPrint(x,y,.239-.034*t,roll)
}

// Eyelids, eyeball, environment reflections, and locks have separate exposures.
// Rows: x, top of the brush stroke, lash root, lower waterline.
// Between the corners the lid glides around the curvature of the globe. The
// lash tips rotate forward near closure and are never part of the pupil.
const cyanContours=[
 [447,548,575,576],[475,528,566,595],[500,516,555,596],
 [535,501,541,592],[575,487,526,587],[608,475,514,584],
 [650,461,503,579],[708,444,485,574],[749,432,476,571],
 [783,422,469,567],[827,411,457,562],[863,402,449,557],
 [899,393,440,551],[952,381,430,539],[991,373,423,526],
 [1037,362,414,510],[1075,353,406,490],[1104,347,400,471],
 [1135,342,395,445],[1158,338,390,416],[1184,331,382,382]
];
const rubyContours=[
 [338,375,433,433],[360,373,431,458],[387,370,427,495],
 [425,366,420,526],[468,361,413,556],[506,358,410,578],
 [539,356,406,592],[582,354,403,605],[634,353,400,616],
 [690,354,399,621],[745,358,400,621],[802,366,406,617],
 [849,372,413,614],[898,380,425,607],[945,389,436,598],
 [971,406,442,595],[1017,422,456,589],[1048,435,471,586],
 [1088,459,489,583],[1133,486,513,581],[1167,509,535,581],
 [1204,543,557,579],[1239,575,583,583]
];
function lineOnLid(anchors,x,j){
 let i=1;while(i<anchors.length-1&&anchors[i][0]<x)i++;
 const a=anchors[i-1],b=anchors[i],last=anchors[Math.max(i-2,0)];
 const next=anchors[Math.min(i+1,anchors.length-1)],w=b[0]-a[0];
 const t=clamp((x-a[0])/w);
 const m0=w*(b[j]-last[j])/(b[0]-last[0]),m1=w*(next[j]-a[j])/(next[0]-a[0]);
 return a[j]+t*(m0+t*(3*(b[j]-a[j])-m0*2-m1+t*(2*(a[j]-b[j])+m0+m1)));
}
function lashRig(isRed,shut){
 const table=isRed?rubyContours:cyanContours,xa=table[0][0],xb=table.at(-1)[0];
 const f=(x,i)=>lineOnLid(table,x,i);
 const top=x=>f(x,1),lash=x=>f(x,2),rim=x=>f(x,3);
 const tip=x=>Math.max(0,Math.sin(pi*(x-xa)/(xb-xa)));
 const arc=x=>shut+.045*Math.sin(pi*shut)*((x-xa)*2/(xb-xa)-1);
 const travel=x=>(rim(x)-lash(x))*arc(x);
 const y=x=>lash(x)+travel(x)+3.03*shut*tip(x);
 const edge=x=>top(x)+travel(x)+(lash(x)-top(x))*.35*shut*tip(x);
 function band(a,b,x0=xa,x1=xb){
  let out=[],d=Math.ceil((x1-x0)/3.2);
  for(let i=0;i<=d;i++){const x=x0+(x1-x0)*i/d;out.push([x,a(x)])}
  for(let i=d;i>=0;i--){const x=x0+(x1-x0)*i/d;out.push([x,b(x)])}
  return out;
 }
 function shade(shape,xx,yy,w,h,im){
   layer(()=>{
    c.beginPath();c.moveTo(...shape[0]);for(let j=1;j<shape.length;j++)c.lineTo(...shape[j]);
    c.closePath();c.clip();
    c.drawImage(im,xx,yy,w,h,xa-2,267,xb-xa+5,418);
   })
 }
 function inside(fn){
   layer(()=>{
    let shape=band(x=>lash(x)-2.68,x=>rim(x)+.44,469,1182);
    c.beginPath();c.moveTo(...shape[0]);for(let j=1;j<shape.length;j++)c.lineTo(...shape[j]);
    c.closePath();c.clip();fn();
   })
 }
 function eyelash(){
  const pigment='#101419',im=isRed?img.crimsonEye:img.ivoryEye;
  if(shut>.0004){
    // Paint only the skin exposed by the new eyelid. The cheek and lower lashes
    // remain the original drawing, including the tiny breaks in the ink.
    const fill=band(x=>top(x)-3.5*tip(x)-.8,x=>edge(x)+5*tip(x));
    if(!isRed)shade(fill,131,797,765,207,im);
    else{
      const shadow=c.createLinearGradient(588,389,606,627);
      shadow.addColorStop(0,'#d5c1cb');shadow.addColorStop(1,'#e9d8dd');
      poly(fill,shadow);
    }
  }

  if(isRed){if(shut>.001)poly(band(edge,y),'#10121a')}
  else shade(band(edge,y),147,6,170,102,im);
  if(!isRed&&shut>.95)poly(band(x=>y(x)-4,x=>rim(x)+4.38*tip(x)+1,469,1183),'#15171c');
  // Dry, staggered edges on the upper and lower side of the ink ribbon.
  let seq=isRed?[
   [403,-50,8,6],[431,-30,7,5],[518,-49,-16,3],
   [613,-47,23,5],[838,54,16,4],[899,38,12,3],[992,34,15,5],
   [1054,63,28,2],[1082,64,37,4],[1117,35,23,2]
  ]:[
   [539,-61,40,5],[568,-61,43,7],[604,-43,26,5],[633,-47,31,3],
   [688,-34,20,5],[720,-43,17,5],[766,44,-1,4],[804,-75,19,4],
   [849,-73,25,3],[952,-45,10,3],[1036,88,-2,6],
   [1067,58,-3,7],[1099,92,-16,3],[1107,76,-8,4],[1150,75,-18,8]
  ];
  for(let [x,dx,dy,r] of seq){
   const trim=1-.875*smo(clamp((shut-.54)/.38)); dx*=trim;dy*=trim;r*=trim;
   let h=y(x)-3;
   const a=x+dx*(1-.40*shut);
   const b=h+dy+(shut*(Math.abs(dx)*.52+8));
   inkpath('M'+(x-1.15*r)+' '+(h-r*.72)+' Q'+(x+.13*dx)+' '+(h+dy*.23+2)+' '+a+' '+b+' Q'+(x+dx*.33)+' '+(h+dy*.12+shut*r)+' '+(x+1.18*r)+' '+(h+r*.83)+'Z',null,0,pigment)
  }
  if(isRed){
    // The forelocks overlap the lid in every exposure, with tapered, uncropped tips.
    inkpath('M284 291 Q313 359 367 414 Q310 392 266 353Z M319 338 Q367 368 447 403 Q388 372 332 345Z M381 318 Q415 350 522 389 Q427 348 381 318Z M521 309 Q568 337 643 376 Q608 348 542 298Z M665 319 Q712 355 769 384 Q708 347 680 326Z',null,0,pigment);
    inkpath('M398 353 Q606 317 901 389 Q694 332 571 335Z',null,0,pigment);
  }
  if(!isRed){
    // A hair crossing the inner corner stays in front of the blinking lid.
    let d=load34(269,30)*19+load34(301,41)*47+load34(329,52)*23;
    inkpath('M497 460 Q577 536 '+(744+d)+' '+(622-.6*d)+' Q630 584 501 474Z',null,0,pigment);
    inkpath('M492 464 Q549 502 644 566 Q557 504 489 470Z',null,0,pigment);
    inkpath('M433 521 Q471 596 548 622 Q475 610 427 553Z',null,0,pigment);
    // Continue the long forelock into the crease at the outer canthus.
    inkpath('M884 335 Q981 374 1053 388 Q959 376 883 354Z',null,0,pigment);
  }
 }
 return {inside,eyelash,upper:y}
}

// The flower sits on the front of the cornea. Its parallax is smaller than
// that of the pupil. A petal is carried from under the lash into the next cut.
function seaIris(x,y,flowerSize,budAngle,open,tighten,refraction){
 const blue='#00d3de',black='#0c171c';
 layer(()=>{
  const white=c.createLinearGradient(469,0,1183,0);
  for(const [pos,dye] of [[0,'#ffaba0'],[.049,'#ffdecf'],[.11,'#fff3e7'],[.31,'#fff7ec'],[.76,'#fff8ee'],[1,'#fae9e2']])white.addColorStop(pos,dye);
  color(white,421,321,823,336);
  c.translate(x,y);
  c.beginPath();c.ellipse(0,-73,178,186,.158,0,pi*2);
  c.fillStyle=black;c.fill();
  c.beginPath();c.ellipse(.2,-72,166,176,.155,0,pi*2);c.clip();
  const jewel=c.createLinearGradient(-1,-22,16,90);
  jewel.addColorStop(0,'#00707f');jewel.addColorStop(.39,'#008f9e');
  jewel.addColorStop(.62,'#01a5b8');jewel.addColorStop(1,'#00d5e0');
  color(jewel,-199,-227,398,359);
  inkpath('M-226 -156 L209 -166 L188 -9 Q120 -23 57 25 Q25 76 -56 61 Q-122 41 -194 114Z',null,0,'#007787');
  inkpath('M-194 -22 Q-137 -9 -61 -29 Q-129 -8 -174 33L-183 62 Q-113 7 -76 14 Q-144 49 -160 91 L-201 88Z',null,0,'#00a4ba');
  inkpath('M-111 76 Q-52 52 -71 30 Q-16 84 66 11 L89 -56 Q37 49 -14 40 Q-62 38 -84 -43Z',null,0,'#006777');
  // Engraved lines in three groups. Ink breaks off below the limbus.
  for(let j=0;j<32;j++){
   let angle=-.19+j*.1139+.011*r(220+j);
   const u=Math.cos(angle),v=Math.sin(angle);
   let d=j<7||j>24?59:89;
   let a=d+53*r(72+j),w=(j===4||j===6||j===27?6:1.83)*(.52+r(417+j));
   if(j===12||j===16||j===18||j===10)continue;
   layer(()=>{
     c.translate(0,-31);c.rotate(angle);c.scale(1,.76);
     inkpath('M196 '+(-w)+' Q'+((a+191)*.5)+' -5 '+a+' '+(-2+w)+' Q'+(.4*a+118)+' -3 195 '+(w+1.25)+'Z',null,0,j%7===0?blue:'#0d323e')
   });
  }
  for(let j=0;j<9;j++){
   let a=.37+j*.286;
   let left=[77*Math.cos(a),63*Math.sin(a)-2];
   poly([left,[left[0]-1.1,left[1]-2],[left[0]*1.19-3,left[1]*1.18]],'#142639');
  }
  inkpath('M-127 93 C-70 58 43 70 111 49 Q40 81 -101 101Z',null,0,'#3bf0f6');
  inkpath('M-111 82 Q-87 72 -20 72 Q-67 79 -115 87Z M-156 37 L-109 13 L-136 34Z',null,0,'#acfdf4');
  inkpath('M-142 100 Q-77 92 81 69 L67 105 H-103Z',null,0,'#02c7dc');
  const gl=c.createLinearGradient(2,-52,8,29);
  gl.addColorStop(0,'rgba(3,17,26,.57)');gl.addColorStop(1,'rgba(7,50,61,0)');
  color(gl,-192,-155,396,217);
  fleck(-.9,-6,20.6-6*tighten,52.45-12.5*tighten,black,.018);
  if(flowerSize>.001){
    layer(()=>{
      c.globalAlpha=clamp(.35+flowerSize*1.88);
      flower(-refraction*.36-6,8,flowerSize,budAngle,'bud')
    });
  }
  layer(()=>{
    c.translate(-.26*refraction-2,2.4-8*open);
    inkpath('M59 9 Q77 -14 127 -41 L155 -50 L139 -22 Q104 -7 59 9Z',null,0,'#fff9e8');
    if(tighten>.1)fleck(-94,52,8.22*tighten,3.4*tighten,'#fff9ef',-.45)
  });
 });
}
function cyanCut(mode){
 const flash=mode==='overture',hit=mode==='gust';
 const n=real,windup=load34(268,33),wind=load34(301,53),vane=load34(325,50);
 const raise=Ls(264,272),breathe=Ls(287,299),close=Ls(298,303)-Ls(304,312);
 const shut=flash?.26*(1-Le(15,19)):hit?.148*Ls(1071,1075):.285*(1-raise)+.058*breathe+.943*close-.058*Ls(305,312)+.093*Ls(332,350);
 const glance=flash?-26*(1-Le(15,20)):hit?-47-17*Ls(1071,1075):
      3.2-21*(1-raise)+21*Ls(277,282)-6.2*Ls(282,288)
     -28*Ls(300,307)+21*Ls(312,317)-7*Ls(317,319)
     -59*Ls(329,334)-18*Ls(336,341)+6.5*Ls(342,346)
     +47*Ls(349,353)-5.7*Ls(353,357)-12*Ls(357,367);
 const dilate=flash?0:hit?1:Ls(300,313)-.6*Ls(333,363);
 const y=flash?460:hit?462:457-.169*glance-6*Ls(279,289)+8*Ls(305,310)+5*Ls(319,328)-8*Ls(340,348);
 const bud=flash?.175+.383*Ls(15,21):hit?0:(.368-.044*raise)*(1-Ls(284,304));
 const a=flash?-.16+.23*Ls(15,21):-.175+.587*Ls(265,298);
 layer(()=>{
   if(flash||hit){
     const k=flash?1.266:1.447;
     c.translate(flash?741:819,hit?491:500);c.scale(k,k);c.translate( -876,-457);
   }else{
     c.translate(765,466);c.scale(1.073,1.073);c.translate(-860,-470);
   }
   c.drawImage(img.ivoryEye,0,0);
   // Underlay and two separately pegged locks below the corner of the eye.
   if(!hit&&!flash){
     layer(()=>{
       c.drawImage(img.ivoryEye,184,767,617,142,176,626,617,142);
       const lift=11*windup+19*wind-4*vane+4.7*load34(350,33), q=lift*.84;
       const ink='#10171d';
       inkpath('M455 625 C503 659 548 '+(671-lift)+' '+(768+lift)+' '+(663-lift*1.14)+' C605 '+(658-lift*.96)+' 550 658 514 625Z',null,0,ink);
       inkpath('M228 625 Q278 658 '+(428+q)+' '+(678-q)+' Q318 '+(655-.95*q)+' 266 625Z M189 625 Q234 652 '+(354+q)+' '+(665-q)+' Q246 '+(649-q*.63)+' 212 625Z',null,0,ink)
     });
   }
   const rig=lashRig(false,shut);
   rig.inside(()=>seaIris(898+glance,y,bud,a,1-shut,dilate,glance));
   rig.eyelash();
   // A loose lock crosses the upper crease rather than the pupil.
   const d=flash?-31*Le(15,21):hit?105*Ls(1071,1076):44*windup+143*wind-32*vane;
   ribbon([335,39,486,204,751,315-d*.35,1095+d*.83,379-d*.55],12.8,28,282,hairInk,.0);
   ribbon([400,20,562,195,912,332-d*.51,1259+d*.31,239-d*.16],5.5,28,293,hairInk,0);
   ribbon([326,297,391,498,536+d*.44,626-36*Ls(297,308),874+d*.40,682-d*.37-48*Ls(297,308)],7,65,286,hairInk,.17);
   ribbon([1458,189,1493,483,1401,796-d*.51,1308+d*.4,869-d*.57],21,92,315,hairInk,.28,0,.49);
   ribbon([1465,312,1476,571,1323,753-d*.6,1164+d*.33,839-d*.64],5,71,318,hairInk,0);
   if(!flash&&!hit){
     const blink=Ls(291,302);
     if(n>286&&n<304)layer(()=>{
       const a=rig.upper;
       c.beginPath();c.moveTo(640,a(640));for(let j=642;j<=1100;j+=2)c.lineTo(j,a(j)+1.6);
       c.lineTo(1092,470);c.quadraticCurveTo(980,588,640,570);c.closePath();c.clip();
       const k=Math.sin(pi*Lt(286,304));
       c.globalAlpha=(1-close)*.85;
       if(k>0)fallPetal(854+128*blink,465+29*blink,-1.12+blink*3.53,.74*k,3.9*blink,'#0937cd')
     });
     if(n>=306&&n<356){
       const u=Lt(306,356),p=u*(.917+.083*u);
       const x=953+307*Math.sin(u*pi)-1297*p*p;
       const by=449+290*Math.sin(u*pi)-210*u*u-63*u;
       fallPetal(x,by,.46+6.36*p,(.45+1.78*p)*Ls(306,313),9*p+.71,'#063ee2')
     }
   }
 });
}

// What fills the aperture at the end of the rewind is the next scene. Light
// and occlusion arrive at different speeds across the three rows of seats.
function crimsonCut(){
 const up=Ls(3939,3946);
 const blink=.684*(1-up);
 const shadow=load34(3940,22);
 c.drawImage(img.crimsonEye,0,0);
 const rig=lashRig(true,blink);
 const n=real,house=Ls(3943,3959);
 layer(()=>{
   clipShape('M539 413 Q719 377 957 439 C933 549 853 625 747 624 C635 622 560 545 539 413Z');
   // Constriction on the reflected light, a sharp change of focus.
   let d=1-Ls(3943,3953);
   fleck(756.6,475,37.2+20*d,40.8+26*d,'#10141a',-.026);
   for(let j=0;j<5;j++){
     let rise=Ls(3942+[5,-1,1,0,6][j],3958-[0,7,5,6,1][j]);
     if(!rise)continue;
     layer(()=>{
       const ss=[.83,1.05,.65,1.13,.65][j];
       c.translate([593,683,770,849,911][j],637-([104,124,94,154,110][j])*rise+8*(1-house));
       c.scale(ss,ss);c.rotate([-.26,-.18,.17,.114,.34][j]-.21*(1-rise));
       // The silhouette includes the thumb cupping the illuminated screen.
       inkpath('M-32 45 L-26 18 Q-23 10 -18 22 L-16 31 L14 23 Q24 11 24 28 L21 62 L34 153 H-21 L-12 76Z',null,0,'#0b131a');
       c.beginPath();c.roundRect(-17,-26,34,60,4);c.fillStyle='#101219';c.fill();
       c.beginPath();c.roundRect(-14,-20,27.6,47.5,2.12);c.fillStyle='#fff4e4';c.fill();
       fleck(-.7,4.8,5,5.2,'#f2252a');
     })
   }
   if(n>3947)layer(()=>{
    let k=Ls(3947,3957);
    c.translate(749,687-k*86);
    for(let i=0;i<13;i++){
      const x=-164+27*i,y=(-17+34*r(391+i));
      fleck(x,y,17+6*r(i+2),21,'#0c1219');
      fleck(x,y+31,30,34,'#0c1219')
    }
   });
 });
 rig.eyelash();
 const w=load34(3937,33),q=Ls(3943,3960);
 ribbon([204,21,227,164,331+69*w,314,558+78*w,351-w*113],17.2,35,3945,hairInk,.27);
 ribbon([1431,96,1467,412,1129,679-54*q,938-134*q,774-68*q],26,107,3958,hairInk,.15);
 ribbon([1421,317,1320,587,1125,723,812-53*q,832-69*q],4.5,82,3950,hairInk);
}

function onTheVowel(){
 let v=Ls(3498,3503);
 const k=.896;
 layer(()=>{
  c.translate(662-49*v,578);c.rotate(-.019+.046*v);c.scale(k,k);c.translate(-776,-598);
  const ink='#111419',travel=153*v;
  ribbon([541,74,454,58,394,139,360+41*v,234-32*v],5.02,9,3481,hairInk,0);
  ribbon([535,118,407,82,390,230,394+38*v,303],36,29,3492,hairInk,.16);
  ribbon([573,145,418,174,460,400,470+travel,593-74*v],43,26,3483,hairInk,.21);
  ribbon([936,158,1146,82,1290,720-220*v,1761,702-326*v],105,128,3482,hairInk,.19);
  ribbon([965,161,1163,334,1270,631,1822,791-173*v],48,140,3497,hairInk,.34);
  // Wind wraps the far tail behind the shoulder on the way to the profile.
  ribbon([561,114,426,206,402,477-120*v,433+travel,736-227*v],44,51,3487,hairInk,.17);
  ribbon([524,119,380,371,623+travel,414,473+travel,543-112*v],54,59,3484,hairInk,.32);
  ribbon([567,97,359,212,385,530-215*v,439+travel,630-114*v],4.9,63,3491,hairInk,.17);
  layer(()=>{
    clipShape('M534 -29 H1810 V1241 H427 V613 L489 570 Q391 361 484 156 Q509 85 534 -29Z');
    prop('unfold',0,0,1,0,0)
  });
  // Closed eyes during the accent.
  inkpath('M584 346 Q613 329 649 332 L650 365 Q629 375 593 369 L585 357 Z',null,0,'#ffece4');
  inkpath('M711 329 Q752 303 793 315 L809 331 Q796 345 771 358 L738 347Z',null,0,'#ffebe6');
  inkpath('M710 338 Q743 348 805 314 L820 308 L806 324 L822 319 Q800 343 751 348 Q734 349 710 338Z M575 351 Q627 361 656 346 Q623 372 580 360 L567 351 L580 355Z M768 340 Q809 328 822 300 Q814 329 776 342Z M794 334 L806 339 L798 330Z M586 357 L580 368 L592 360Z',null,0,ink);
  inkpath('M743 345 Q763 348 766 374 L769 372 Q766 350 780 343Z',null,0,'#f01521');
  mouthcel(692,439,42,21,-.023,'#ffebe5',vowel('fire'),1);
  ribbon([923,176,1113,122,1272,593-250*v,1761,492-346*v],14,110,3492,hairInk,.23);
  ribbon([537,336,498,404,538,520,634,530],4,51,3487,hairInk,.13);
 });
}


module.exports={setup,render,movie,frames,SW,SH};
