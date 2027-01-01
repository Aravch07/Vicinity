const http=require('http'), fs=require('fs');
http.createServer((req,res)=>{
let name=req.url.split('?')[0].slice(1)||'index.html';
if(!/^[\w-]+\.(html|css|js|png|mp4)$/.test(name)||!fs.existsSync('dist/'+name)){res.writeHead(404);res.end();return}
res.setHeader('Content-Type',({js:'text/javascript',html:'text/html',css:'text/css',png:'image/png',mp4:'video/mp4'})[name.split('.')[1]]);
fs.createReadStream('dist/'+name).pipe(res)
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'));
