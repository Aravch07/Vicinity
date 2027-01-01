const form=document.querySelector('form'),msg=document.querySelector('#message'),submit=form.querySelector('button'),signup=location.pathname.endsWith('signup.html');
const offline=location.protocol!=='https:'||location.hostname.endsWith('.github.io');
async function request(body){
 const response=await fetch('./api/auth',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Account service unavailable.');
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Account service unavailable.');
 return data
}
function display({email,providers,nonce,owner}){
 if(email){
 const next=sessionStorage.orderReturn;
 if(['#orders','#track','#checkout'].includes(next)){
 sessionStorage.removeItem('orderReturn');location.replace('orders.html'+next);return
 }
 document.querySelector('h1').textContent='My account';
 for(const [href,label] of [['orders.html','My orders'],['orders.html#track','Track order']]){
 const link=document.createElement('a');link.href=href;link.textContent=label;link.className='row';form.before(link)
 }
 if(owner){const a=document.createElement('a');a.href='owner.html';a.textContent='View owner dashboard';a.className='cta';form.before(a)}
 msg.textContent=email;form.querySelector('fieldset').hidden=true;submit.textContent='Sign out';form.dataset.action='logout';
 document.querySelector('#switch').hidden=true
 }else{
 msg.textContent='';form.querySelector('fieldset').disabled=false;form.dataset.action=signup?'signup':'login';
 if(providers)showProviders(providers,nonce)
 }
 submit.disabled=false
}
form.onsubmit=async e=>{
 e.preventDefault();submit.disabled=true;
 const action=form.dataset.action;
 try{
 const result=await request(action==='logout'?{action}:{action,email:form.email.value,password:form.password.value});
 form.reset();location.replace(result.email?'account.html':'login.html')
 }catch(error){msg.textContent=error.message;submit.disabled=false}
};
if(offline)msg.textContent='Account access is disabled in this static preview.';
else request().then(display).catch(e=>msg.textContent=e.message);
