function showProviders(config,nonce){
 const wrap=document.createElement('section');
 wrap.className='providers';form.before(wrap);
 function script(url,ready){
  const s=document.createElement('script');s.src=url;s.async=true;
  s.onload=ready;s.onerror=()=>msg.textContent='An external login service could not load. Email sign-in is still available.';
  document.head.append(s)
 }
 async function sign(body){
  try{const result=await request(body);if(result.email)location.replace('account.html');return result}
  catch(e){msg.textContent=e.message}
 }
 function slot(){
  const node=document.createElement('div');wrap.append(node);return node
 }
 if(config.google){
  const target=slot();
  script('https://accounts.google.com/gsi/client',()=>{
   google.accounts.id.initialize({client_id:config.google,nonce,auto_select:false,callback:r=>sign({action:'google',credential:r.credential})});
   google.accounts.id.renderButton(target,{theme:'outline',size:'large',text:'continue_with',width:Math.min(400,form.clientWidth)})
  })
 }
 if(config.apple){
  const target=slot();target.id='appleid-signin';target.dataset.type='continue';target.dataset.color='black';target.style.height='42px';
  const state=crypto.randomUUID();
  document.addEventListener('AppleIDSignInOnSuccess',e=>{
   const a=e.detail.authorization;if(a.state===state)sign({action:'apple',credential:a.id_token})
  });
  script('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js',()=>{
   AppleID.auth.init({clientId:config.apple,scope:'email',redirectURI:location.origin+'/login.html',state,nonce,usePopup:true})
  })
 }
 if(config.phone){
  const pane=slot();
  pane.innerHTML='<button type="button" class="phone">Continue with phone</button><form hidden method="post"><label>Mobile number with country code<input type="tel" autocomplete="tel" required placeholder="+91…" maxlength="16"></label><label hidden>Verification code<input inputmode="numeric" autocomplete="one-time-code" maxlength="10"></label><button class="phone">Send code</button><button type="button" hidden>Change number</button></form>';
  const [open,go,reset]=pane.querySelectorAll('button'),f=pane.querySelector('form'),[tel,pin]=f.querySelectorAll('input');
  open.onclick=()=>{open.hidden=true;f.hidden=false;tel.focus()};
  reset.onclick=()=>{pin.value='';pin.required=false;pin.parentElement.hidden=reset.hidden=true;tel.readOnly=false;go.textContent='Send code';msg.textContent='';tel.focus()};
  f.onsubmit=async e=>{
   e.preventDefault();go.disabled=reset.disabled=true;
   const phone=tel.value.replace(/[ ()-]/g,'');
   const r=await sign(tel.readOnly?{action:'verify',phone,code:pin.value}:{action:'send',phone});
   go.disabled=reset.disabled=false;
   if(r?.sent){tel.readOnly=true;pin.parentElement.hidden=reset.hidden=false;pin.required=true;go.textContent='Verify code';msg.textContent='Enter the code sent to your mobile.';pin.focus()}
  }
 }
 if(wrap.children.length){const divider=document.createElement('p');divider.textContent='or use your email';wrap.append(divider)}
}
