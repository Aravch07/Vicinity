const fs=require('fs');
const read=n=>fs.readFileSync('dist/'+n,'utf8');
const assets=Object.fromEntries(['hero.png','slide2.png','slide3.png','collection.png'].map(n=>[n,'data:image/png;base64,'+fs.readFileSync('dist/'+n).toString('base64')]));
let html=read('index.html').replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,name)=>'<style>'+read(name).replace(/url\((\w+.png)\)/g,(_,f)=>'var(--'+f.split('.')[0]+')')+'</style>')
.replace('<body>',()=>'<body><script>window.embedded='+JSON.stringify(assets)+';for(const [key,src] of Object.entries(embedded)){const bytes=Uint8Array.from(atob(src.split(",")[1]),c=>c.charCodeAt(0));embedded[key]=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));document.documentElement.style.setProperty("--"+key.split(".")[0],"url("+embedded[key]+")")}</script>')
.replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>'+read(f)+'</script>')
.replace('href="login.html"',`href="#account" onclick="event.preventDefault();show('My account','<p>Sign-in is disabled in this offline preview. The full project includes sign-in and registration pages.</p>')"`);
for(const s of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(s[1]);
fs.writeFileSync('../Vicinity-3D.html',html);
