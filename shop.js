const $=id=>document.getElementById(id), modal=$('modal'), motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const products=[
 ['Rouge Velours','Black cherry · Damask rose · Vanilla',2250,'#84051c'],
 ['Bois Ambré','Cardamom · Cedarwood · Oud & Amber',2500,'#a8520e'],
 ['Fleur Blanche','Bergamot · Jasmine · White musk',2000,'#c1985b']
];
let current=0,cart=[0,0,0];
try{let a=JSON.parse(localStorage.vicinity);if(Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&n>=0))cart=a}catch{}
const money=n=>'₹'+n.toLocaleString('en-IN'), shot=i=>'<span class="shot" style="--x:'+i*50+'%"></span>';
const families=['All perfumes','Fruity','Woody','Floral'];
let saved=new Set();
try{saved=new Set(JSON.parse(localStorage.vicinitySaved).filter(i=>Number.isInteger(i)&&products[i]))}catch{}
function syncSaved(){
 $('savedCount').hidden=!saved.size;
 $('savedCount').textContent=saved.size;
 products.forEach(([name],i)=>{
  const heart=$('save'+i);
  if(heart)heart.setAttribute?.('aria-pressed',String(saved.has(i)))
 })
}
function metric(event,item=-1){
 if(window.location?.hostname!=='vicinity-gamma.vercel.app')return;
 fetch('./api/auth',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'metric',event,item})}).catch(()=>{})
}
metric('visit');
function saveItem(i,refresh=false){
 if(saved.has(i))saved.delete(i);else {saved.add(i);metric('save',i)}
 try{localStorage.vicinitySaved=JSON.stringify([...saved])}catch{}
 syncSaved();if(refresh)wishlist()
}
function wishlist(){
 const rows=[...saved].map(i=>'<div class="row"><button onclick="product('+i+')">'+shot(i)+products[i][0]+'</button><button aria-label="Remove '+products[i][0]+'" onclick="saveItem('+i+',true)">&times;</button></div>').join('');
 show('My wishlist',rows||'<p>Tap the heart on a perfume to save it here.</p><button class="cta" onclick="modal.close();filterShop(0);location.hash=\'collection\'">Browse perfumes</button>')
}
$('grid').innerHTML=products.map(([name,notes,price],i)=>
 '<div class="card" id="card'+i+'"><button class="details" onclick="product('+i+')">'+shot(i)+'<h3>'+name+'</h3><p>'+notes+'</p><small>Eau de parfum &middot; 100 ml</small></button>'+
 '<button class="save" id="save'+i+'" aria-label="Save '+name+'" onclick="saveItem('+i+')"><svg><use href="#heart"/></svg></button>'+
 '<button class="cta quick" onclick="change('+i+',1)">Add to bag <span>'+money(price)+'</span></button></div>').join('');
syncSaved();
$('filters').innerHTML=families.map((f,i)=>'<button id="filter'+i+'" onclick="filterShop('+i+')">'+f+'</button>').join('');
function filterShop(n){
 families.forEach((_,i)=>$('filter'+i).setAttribute?.('aria-pressed',String(n===i)));
 products.forEach((_,i)=>$('card'+i).hidden=!!n&&n!==i+1);
 $('grid').className=n?'single':''
}
filterShop(0);
function menuShop(){
 show('Vicinity','<a class="row" href="#collection" onclick="filterShop(0);modal.close()">Shop all</a><button class="row" onclick="byNote()">Shop by note</button><button class="row" onclick="finder()">Scent finder</button><a class="row" href="#studio" onclick="modal.close()">3D Studio</a><a class="row" href="#story" onclick="modal.close()">Our story</a><a class="row" href="https://vicinity-gamma.vercel.app/orders.html">My orders</a><a class="row" href="https://vicinity-gamma.vercel.app/orders.html#track">Track order</a>')
}
function byNote(){
 show('Shop by note',products.map(([,notes],i)=>'<button class="row" onclick="product('+i+')">'+shot(i)+'<span>'+notes+'</span> &rarr;</button>').join(''))
}
const quiz=[
 ['What mood draws you in?','Bold and romantic','Warm and grounded','Light and airy'],
 ['Pick an opening note','Black cherry','Cardamom','Bergamot'],
 ['What should linger?','Soft vanilla','Oud and amber','Clean white musk']
];
function finder(answers=[]){
 if(answers.length===quiz.length){
  const pick=answers.find(i=>answers.filter(n=>n===i).length>1)??answers[2];
  metric('match',pick);show('Your scent match',shot(pick)+'<h3>'+products[pick][0]+'</h3><p>'+products[pick][1]+'</p><button class="cta" onclick="product('+pick+')">Discover fragrance</button><button class="row" onclick="finder()">Retake quiz</button>');return
 }
 const [title,...choices]=quiz[answers.length];
 show(title,'<small>Question '+(answers.length+1)+' of 3</small>'+choices.map((c,i)=>'<button class="row" onclick="finder('+JSON.stringify([...answers,i])+')">'+c+' &rarr;</button>').join(''))
}
if(window.campaign)$('film').innerHTML='<video controls muted playsinline src="campaign.mp4"></video>';
function slide(d){
 current=(current+3+d)%3;
 transitionSlide(d);
 $('home').style.backgroundColor=['#2d0309','#311506','#312a27'][current];
 $('title').innerHTML=products[current][0].replace(' ','<br><i>')+'</i>';
 $('pos').textContent='0'+(current+1);$('bar').style.width=(current+1)*100/3+'%';
 if(motion)$('title').animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],450)
}
if(motion)$('home').onpointermove=e=>{if(e.pointerType==='mouse')$('photo').style.transform='translate('+(.5-e.clientX/innerWidth)*2+'%,'+(.5-e.clientY/innerHeight)*2+'%)'};
let detailScene;
modal.onclose=()=>detailScene?.destroy();
function show(title,html){
 detailScene?.destroy();detailScene=null;
 modal.innerHTML='<button class="close" aria-label="Close" onclick="modal.close()">×</button><h2 id="heading">'+title+'</h2>'+html;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal){let b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
function product(i){
 metric('view',i);
 let [name,notes,price]=products[i];
 show(name,`${shot(i)}<button class="view" onclick="viewer(${i})"><svg><use href="#cube"/></svg>View in 3D</button><small>Eau de parfum · 100 ml</small><p>${notes}</p><button class="cta" onclick="change(${i},1)">Add to bag · ${money(price)}</button>`)
}
function searchShop(){
 show('Find a fragrance','<input id="query" aria-label="Search by scent or note" placeholder="Try rose, oud or musk"><div id="results"></div>');
 let q=$('query');q.focus();
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 q.oninput=()=>{$('results').innerHTML=products.map(([name,notes],i)=>clean(name+' '+notes).includes(clean(q.value))?`<button class="row" onclick="product(${i})">${shot(i)}${name} →</button>`:'').join('')||'<p>No matching fragrances. Try a different note.</p>'};q.oninput()
}
function countItems(){$('count').textContent=cart.reduce((a,b)=>a+b,0)}countItems();
function change(i,d){if(d>0)metric('add',i);cart[i]=Math.min(10,Math.max(0,cart[i]+d));try{localStorage.vicinity=JSON.stringify(cart)}catch{}countItems();bag()}
function checkoutUrl(){
 return window.location?.hostname.endsWith('.github.io')?'https://vicinity-gamma.vercel.app/orders.html?bag='+cart.join(',')+'#checkout':'orders.html#checkout'
}
function bag(){
 let total=0;
 let rows=cart.map((n,i)=>{if(!n)return '';let [name,,price]=products[i];total+=price*n;return `<div class="row">${shot(i)}<div>${name} &middot; 100 ml<p>${money(price*n)}</p></div><button aria-label="Decrease ${name}" onclick="change(${i},-1)">−</button>${n}<button aria-label="Increase ${name}" onclick="change(${i},1)">+</button></div>`}).join('');
 show('Shopping bag',(rows?rows+'<p>Subtotal &nbsp; '+money(total)+'</p><a class="cta" href="'+checkoutUrl()+'">Checkout</a>':'<p>Your bag is empty.</p>')+'<button class="cta" onclick="modal.close();filterShop(0);location.hash=\'collection\'">Explore collection</button>')
}

function viewer(i){
 metric('spin',i);
 show(products[i][0],scene()+'<p style="text-align:center">Drag to rotate · 360°</p><button class="cta" onclick="product('+i+')">Fragrance details</button>');
 detailScene=studio(modal,i);modal.querySelector('.stage').focus()
}
