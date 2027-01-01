'use strict';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(event){
 let title,lines;
 if(event.kind==='welcome'){
  title='Welcome to Vicinity';
  lines=['Your Vicinity account is ready. You can now sign in with this email address.','If you didn’t create this account, please reply to let us know.'];
 }else if(event.kind==='order'){
  if(!/^[A-Za-z0-9-]{1,48}$/.test(event.number)||!event.items?.length||event.status!=='confirmed')throw Error('Expected a confirmed order');
  title='Order '+event.number+' confirmed';
  const money=n=>'₹'+(n/100).toLocaleString('en-IN',{minimumFractionDigits:2});
  let total=0;
  lines=event.items.map(({name,qty,paise})=>{
   if(!name||!Number.isSafeInteger(qty)||qty<1||!Number.isSafeInteger(paise)||paise<0)throw Error('Invalid line');
   total+=qty*paise;return qty+' × '+name+' — '+money(qty*paise)
  });
  if(!Number.isSafeInteger(total)||total!==event.totalPaise)throw Error('Order totals differ');
  lines.unshift('Thank you for your order.');lines.push('Total paid · '+money(total));
 }else throw Error('Unknown event');
 return {subject:title,text:['VICINITY',title,...lines].join('\n\n'),html:'<div style="background:#faf6ef;padding:36px;color:#390813;font:16px/1.6 Arial"><div style="letter-spacing:5px">VICINITY</div><h1 style="font:32px Georgia">'+escape(title)+'</h1>'+lines.map(s=>'<p>'+escape(s)+'</p>').join('')+'</div>'}
}
async function notify(event,env=process.env,transport=global.fetch){
 const {VICINITY_EMAIL_ENABLED:on,RESEND_VERIFIED_DOMAIN:domain,RESEND_FROM:from,RESEND_API_KEY:key}=env;
 if(on!=='true'||!key?.trim()||!domain||!from||!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(domain)||/(^|\.)vercel\.app$/i.test(domain)||!/^[-a-z0-9._+]+@[^@\s]+$/i.test(from)||from.split('@')[1]!==domain)return {disabled:true};
 if(!/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(event.email)||!event.id||!/^[-\w]{1,100}$/.test(event.id))throw Error('Invalid event');
 const body={from:'Vicinity <'+from+'>',to:[event.email],...render(event)};
 const r=await transport('https://api.resend.com/emails',{method:'POST',redirect:'error',signal:AbortSignal.timeout(4000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json','Idempotency-Key':'vicinity/'+event.kind+'/'+event.id},body:JSON.stringify(body)});
 if(!r.ok)throw Error('Email delivery unavailable');
 return {accepted:true}
}
module.exports={render,notify};
