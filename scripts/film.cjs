'use strict';
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
process.chdir(root);
const [action='frame',from,to]=process.argv.slice(2);
const cuts=[0,460,1287,2211,2624,2932,3343,3960,4624];
function run(tool,args){
  const r=spawnSync(tool,args,{stdio:'inherit'});
  if(r.error) throw r.error;
  if(r.status!==0) throw Error(tool+' exited '+r.status);
}
function number(n,min=0,max=4623){
  if(!Number.isInteger(+n)||+n<min||+n>max)throw Error('Expected frame '+min+'…'+max);
  return +n;
}
async function main(){
  fs.mkdirSync('out',{recursive:true});
  if(action==='frame'||action==='test'||action==='segment'){
    const r=require('../src/render.cjs');
    if(action==='segment'){
      const a=number(from), b=number(to,a+1,4624);
      await r.setup(a);
      return r.movie(a,b,'out/part-'+a+'.mp4','main','8');
    }
    const samples=action==='test'?[0,16,59,68,142,244,389,460,533,640,686,773,810,930,981,1117,1201,1256,1304,1520,1608,1755,1920,2200,2374,2546,2624,2692,2736,2779,2828,2916,2932,2994,3019,3066,3137,3240,3343,3408,3499,3610,3750,3890,3960,4021,4115,4218,4369,4485,4623]:[number(from??2779)];
    await r.setup(samples.length===1?samples[0]:null);
    for(const n of samples){
      const c=r.render(n);
      if(c.width!==1524||c.height!==1080)throw Error('Invalid frame '+n);
      if(action==='frame')fs.writeFileSync('out/'+n+'.png',c.toBuffer('image/png'));
    }
    console.log(action==='test'?samples.length+' frames checked':'out/'+samples[0]+'.png');
    return;
  }
  if(!['clip','film'].includes(action))throw Error('Use frame, clip, film or test');
  const start=action==='film'?0:number(from??2932);
  const end=action==='film'?4624:number(to??3343,start+1,4624);
  const marks=[start,...cuts.filter(n=>n>start&&n<end),end],list=[];
  for(let i=0;i<marks.length-1;i++){
    const a=marks[i],b=marks[i+1];
    run(process.execPath,['--expose-gc',__filename,'segment',String(a),String(b)]);
    list.push('file part-'+a+'.mp4','duration '+((b-a)/30).toFixed(9));
  }
  fs.writeFileSync('out/parts.txt',list.join('\n')+'\n');
  const audio=fs.existsSync('local/song.wav')?['-ss',String(start/30),'-t',String((end-start)/30),'-i','local/song.wav','-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','256k']:[];
  run('ffmpeg',['-y','-v','error','-f','concat','-i','out/parts.txt',...audio,'-c:v','copy','-video_track_timescale','30000','-movflags','+faststart','out/'+action+'.mp4']);
  console.log('out/'+action+'.mp4');
}
main().catch(err=>{console.error(err);process.exitCode=1});
