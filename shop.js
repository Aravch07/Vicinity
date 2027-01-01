const $=id=>document.getElementById(id), modal=$('modal'), motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const products=[
 ['Rouge Velours','Black cherry · Damask rose · Vanilla',4990,'#84051c'],
 ['Bois Ambré','Cardamom · Cedarwood · Amber',5490,'#a8520e'],
 ['Fleur Blanche','Bergamot · Jasmine · White musk',4690,'#c1985b']
];
let current=0,cart=[0,0,0];
try{let a=JSON.parse(localStorage.vicinity);if(Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&n>=0))cart=a}catch{}
const money=n=>'₹'+n.toLocaleString('en-IN'), shot=i=>'<span class="shot" style="--x:'+i*50+'%"></span>';
$('grid').innerHTML=products.map(([name,notes,price],i)=>`<button class="card" onclick="product(${i})">${shot(i)}<h3>${name}</h3><p>${notes}</p>${money(price)}</button>`).join('');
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
 let [name,notes,price]=products[i];
 show(name,`${shot(i)}<button class="view" onclick="viewer(${i})"><svg><use href="#cube"/></svg>View in 3D</button><small>Eau de parfum · 50 ml</small><p>${notes}</p><button class="cta" onclick="change(${i},1)">Add to bag · ${money(price)}</button>`)
}
function searchShop(){
 show('Find a fragrance','<input id="query" aria-label="Search by scent or note" placeholder="Try rose, cedarwood or musk"><div id="results"></div>');
 let q=$('query');q.focus();
 const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 q.oninput=()=>{$('results').innerHTML=products.map(([name,notes],i)=>clean(name+' '+notes).includes(clean(q.value))?`<button class="row" onclick="product(${i})">${shot(i)}${name} →</button>`:'').join('')||'<p>No matching fragrances. Try a different note.</p>'};q.oninput()
}
function countItems(){$('count').textContent=cart.reduce((a,b)=>a+b,0)}countItems();
function change(i,d){cart[i]=Math.max(0,cart[i]+d);try{localStorage.vicinity=JSON.stringify(cart)}catch{}countItems();bag()}
function bag(){
 let total=0;
 let rows=cart.map((n,i)=>{if(!n)return '';let [name,,price]=products[i];total+=price*n;return `<div class="row">${shot(i)}<div>${name}<p>${money(price*n)}</p></div><button aria-label="Decrease ${name}" onclick="change(${i},-1)">−</button>${n}<button aria-label="Increase ${name}" onclick="change(${i},1)">+</button></div>`}).join('');
 show('Shopping bag',(rows?rows+'<p>Subtotal &nbsp; '+money(total)+'</p><p>Preview store · Checkout is unavailable.</p>':'<p>Your bag is empty.</p>')+'<button class="cta" onclick="modal.close();location.hash=\'collection\'">Explore collection</button>')
}

function viewer(i){
 show(products[i][0],scene()+'<p style="text-align:center">Drag to rotate · 360°</p><button class="cta" onclick="product('+i+')">Fragrance details</button>');
 detailScene=studio(modal,i);modal.querySelector('.stage').focus()
}
