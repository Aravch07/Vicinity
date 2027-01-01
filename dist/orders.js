const el=id=>document.getElementById(id),content=el('content'),msg=el('message');
const params=new URLSearchParams(location.search),admin=params.get('scope')==='store';
const transfer=params.get('bag');
if(transfer&&location.hash==='#checkout'&&/^(10|[0-9]),(10|[0-9]),(10|[0-9])$/.test(transfer)){
 const incoming=transfer.split(',').map(Number);
 if(incoming.some(Boolean)&&(!localStorage.vicinity||localStorage.vicinity==='[0,0,0]'||localStorage.vicinity===JSON.stringify(incoming)||confirm('Replace your existing bag with the perfumes from GitHub Pages?')))localStorage.vicinity=JSON.stringify(incoming);
 history.replaceState(null,'','orders.html#checkout')
}
let callback=params.get('razorpay_payment_link_reference_id');
if(callback)history.replaceState(null,'','orders.html');
const names=['Rouge Velours','Bois Ambr\u00e9','Fleur Blanche'],prices=[2250,2500,2000];
const money=n=>'\u20b9'+n.toLocaleString('en-IN');
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function items(cart,historical=false){
 return cart.map((n,i)=>n?'<div class="row"><span class="shot" style="--x:'+50*i+'%"></span>'+names[i]+(historical?'':' &middot; 100 ml')+' &times; '+n+(historical?'':'<b>'+money(n*prices[i])+'</b>')+'</div>':'').join('')
}
async function api(body){
 const r=await fetch('api/auth?orders='+(admin?'store':'mine'),body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 const data=await r.json();
 if(r.status===401&&!body)return null;
 if(!r.ok)throw Error(data.error||'Please try again.');
 return data
}
const login='<p>Sign in with the account used for this purchase.</p><a class="cta" href="login.html">Sign in</a>';
function checkout(data){
 let cart=[];
 try{cart=JSON.parse(localStorage.vicinity)}catch{}
 if(!Array.isArray(cart)||cart.length!==3||!cart.every(n=>Number.isInteger(n)&&n>=0&&n<=10)||!cart.some(Boolean)){
 content.innerHTML='<p>Your bag is empty.</p><a class="cta" href="./#collection">Browse perfumes</a>';return
 }
 const total=cart.reduce((sum,n,i)=>sum+n*prices[i],0);
 content.innerHTML='<section><small>Order summary</small>'+items(cart)+'<h2>Total '+money(total)+'</h2></section><section><small>Razorpay &middot; Test checkout</small><p>No real charges or deliveries. Use sample details only.</p>'+
 (!data?login:!data.enabled?'<p>Razorpay is awaiting connection. Your bag is saved on this device.</p>':
 '<form id="shipping" autocomplete="off">'+[['name','Full name'],['street','Street address'],['city','City'],['state','State'],['pin','PIN code',6],['phone','Mobile number',10]].map(([key,label,n])=>'<label>'+label+'<input name="'+key+'" required maxlength="'+(n||160)+'" '+(n?'inputmode="numeric" pattern="[0-9]{'+n+'}"':'')+'></label>').join('')+'<button class="cta">Continue to Razorpay &middot; '+money(total)+'</button></form>')+'</section>';
 const form=el('shipping');
 if(form)form.onsubmit=async e=>{
 e.preventDefault();const button=form.querySelector('button');button.disabled=true;
 try{
 const result=await api({action:'checkout',items:cart,delivery:Object.fromEntries(new FormData(form))});
 sessionStorage.pendingOrder=result.number;
 location.assign(result.url)
 }catch(err){button.disabled=false;msg.textContent=err.message;msg.scrollIntoView()}
 }
}
function order(o){
 const steps=['Pending payment','Paid','Shipped','Delivered'];
 const status=steps.indexOf(o.status);
 const delivery=admin&&o.delivery?'<p>'+['name','street','city','state','pin','phone'].map(k=>esc(o.delivery[k])).join(' &middot; ')+'</p>':'';
 return '<section><div class="split"><small>'+esc(o.number)+'</small>'+new Date(o.created).toLocaleDateString('en-IN')+'</div><h2>'+esc(o.status)+' &middot; '+money(o.amount/100)+'</h2>'+items(o.items,true)+
 (status<0?'':'<ol class="steps">'+steps.map((s,i)=>'<li class="'+(i<=status?'done':'')+'">'+s+'</li>').join('')+'</ol>')+
 (o.tracking?'<p>'+esc(o.carrier)+' &middot; '+esc(o.tracking)+'</p>':'')+delivery+
 (!admin&&status===0?'<button class="cta" data-check="'+esc(o.number)+'">Check payment status</button>':'')+
 (admin&&[1,2].includes(status)?'<form data-ship="'+esc(o.number)+'"><label>Carrier<input name="carrier" required maxlength="60" value="'+esc(o.carrier||'')+'"></label><label>Tracking number<input name="tracking" pattern="[a-zA-Z0-9\\-]{3,60}" required value="'+esc(o.tracking||'')+'"></label><button class="cta" value="'+steps[status+1]+'">Mark '+steps[status+1]+'</button></form>':'')+'</section>'
}
async function confirmPayment(number){
 const result=await api({action:'confirm',number});
 if(result.status==='Paid'&&sessionStorage.pendingOrder===number){
 const data=await api(),o=data?.orders.find(x=>x.number===number);
 if(o&&JSON.stringify(o.items)===localStorage.vicinity)localStorage.removeItem('vicinity');
 sessionStorage.removeItem('pendingOrder')
 }
 return result.status
}
let revision=0;
async function render(){
 const version=++revision,view=location.hash.slice(1)||'orders';
 el('heading').textContent=view==='track'?'Track order':view==='checkout'?'Checkout':admin?'Store orders':'My orders';
 document.querySelectorAll('.tabs a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+view));
 content.replaceChildren();msg.textContent='Loading...';
 try{
 let data=await api();
 if(data&&callback){
 const n=callback;callback=null;
 if(data.orders.some(o=>o.number===n)){await confirmPayment(n);data=await api()}
 }
 if(version!==revision)return;
 msg.textContent='';
 if(view==='checkout'&&!admin)return checkout(data);
 if(!data){content.innerHTML=login;return}
 msg.textContent='Test orders only. Delivery updates are entered by the store.';
 if(view==='track'){
 content.innerHTML='<section><form id="lookup"><label>Order number<input required maxlength="40" placeholder="VC-..." name="reference"></label><button class="cta">Track order</button></form></section><div id="match" aria-live="polite"></div>';
 el('lookup').onsubmit=e=>{e.preventDefault();const n=e.target.reference.value.trim().toUpperCase(),o=data.orders.find(x=>x.number===n);el('match').innerHTML=o?order(o):'<p>No matching order in this account.</p>'};
 }else content.innerHTML=data.orders.map(order).join('')||'<section><h2>No orders yet</h2><p>Orders will appear here after checkout.</p><a class="cta" href="./#collection">Explore collection</a></section>'
 }catch(e){msg.textContent=e.message}
}
content.addEventListener('click',async e=>{
 if(e.target.getAttribute('href')==='login.html')sessionStorage.orderReturn=location.hash||'#orders';
 const n=e.target.dataset.check;if(!n)return;
 e.target.disabled=true;
 try{const status=await confirmPayment(n);await render();msg.textContent='Payment status - '+status}
 catch(err){msg.textContent=err.message;e.target.disabled=false}
});
content.addEventListener('submit',async e=>{
 const form=e.target;if(!form.dataset.ship)return;
 e.preventDefault();
 try{await api({action:'ship',number:form.dataset.ship,status:form.querySelector('button').value,...Object.fromEntries(new FormData(form))});await render()}
 catch(err){msg.textContent=err.message}
});
addEventListener('pageshow',render);addEventListener('hashchange',render);
addEventListener('pagehide',()=>{revision++;content.replaceChildren()});
