'use strict';
const fs=require('node:fs'),{spawnSync}=require('node:child_process'),path=require('node:path');
const plates=require('../src/plates.json');
const dir=path.resolve(__dirname,'../local/ink');
const file=path.resolve(process.argv[2]||'local/reference.mp4');
if(!fs.existsSync(file))throw Error('Supply a local 1280x720, 24000/1001 fps reference video.');
fs.mkdirSync(dir,{recursive:true});
const entries=Object.entries(plates).sort((a,b)=>a[1]-b[1]);
const filter=entries.map(([,n])=>'eq(n\\,'+n+')').join('+');
const ff=spawnSync('ffmpeg',['-v','error','-nostdin','-i',file,'-vf','select='+filter+',crop=1016:720:132:0','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],{maxBuffer:80*1024*1024});
if(ff.error)throw ff.error;
const bytes=1016*720*3;
if(ff.status||ff.stdout.length!==entries.length*bytes)throw Error('Check input length and geometry. '+ff.stderr);
const sharp=require('sharp');
async function save(){
  for(const [i,[key]] of entries.entries()){
    const data=ff.stdout.subarray(i*bytes,(i+1)*bytes);
    await sharp(data,{raw:{width:1016,height:720,channels:3}}).png().toFile(path.join(dir,key+'.png'));
  }
  fs.writeFileSync(path.join(dir,'ready'),'local');
}
save().catch(e=>{console.error(e);process.exitCode=1});
