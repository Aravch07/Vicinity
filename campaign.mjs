import fs from 'node:fs/promises';
const {HF_API_KEY_ID:key,HF_API_KEY_SECRET:secret,HF_REQUEST_ID:id}=process.env;
if(id){
 if(!key||!secret||!/^[\w-]+$/.test(id)) throw Error('Check campaign settings');
 const r=await fetch('https://api.higgsfield.ai/requests/'+id+'/status',{headers:{Authorization:'Key '+key+':'+secret},redirect:'error'});
 if(!r.ok)throw Error('Campaign status unavailable');
 const job=await r.json();
 if(job.status!=='completed'||!job.video?.url?.startsWith('https://'))throw Error('Expected completed Higgsfield video');
 const video=await fetch(job.video.url,{redirect:'error'});
 if(!video.ok)throw Error('Campaign download failed');
 const bytes=Buffer.from(await video.arrayBuffer());
 if(bytes.toString('ascii',4,8)!=='ftyp'||bytes.length>24000000)throw Error('Expected MP4 under 24 MB');
 await fs.writeFile('dist/campaign.mp4',bytes);
 await fs.writeFile('dist/media.js','window.campaign=true;');
}else await fs.writeFile('dist/media.js','window.campaign=false;');
