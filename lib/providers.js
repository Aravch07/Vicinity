const {createPublicKey,verify,createHash}=require('node:crypto');
const cache=new Map();
function settings(env=process.env){
 return {
 google:env.GOOGLE_CLIENT_ID||null,
 apple:env.APPLE_SERVICE_ID||null,
 phone:!!(env.VICINITY_SMS_ENABLED==='true'&&env.TWILIO_ACCOUNT_SID&&env.TWILIO_AUTH_TOKEN&&env.TWILIO_VERIFY_SERVICE_SID)
 }
}
async function identity(provider,jwt,nonce,config=settings(),fetcher=fetch){
 if(!['google','apple'].includes(provider)||!config[provider]||!nonce||typeof jwt!=='string'||jwt.length>12000)return null;
 try{
 const [header,payload,sig,extra]=jwt.split('.');
 if(extra!==undefined||!sig)return null;
 const decode=s=>JSON.parse(Buffer.from(s,'base64url').toString());
 const h=decode(header),claims=decode(payload);
 const google=provider==='google',issuers=google?['https://accounts.google.com','accounts.google.com']:['https://appleid.apple.com'];
 const now=Date.now()/1000;
 if(h.alg!=='RS256'||!h.kid||!issuers.includes(claims.iss)||claims.aud!==config[provider]||claims.nonce!==nonce||
 !Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||claims.iat<now-660||
 typeof claims.sub!=='string'||!claims.sub||claims.sub.length>255||!['true',true].includes(claims.email_verified)||typeof claims.email!=='string'||!claims.email.includes('@'))return null;
 let jwks=cache.get(provider);
 if(!jwks||jwks.until<now){
 const r=await fetcher(google?'https://www.googleapis.com/oauth2/v3/certs':'https://appleid.apple.com/auth/keys',{redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!r.ok)return null;
 jwks={keys:(await r.json()).keys,until:now+900};cache.set(provider,jwks)
 }
 const key=jwks.keys.find(k=>k.kid===h.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256'));
 if(!key||!verify('RSA-SHA256',Buffer.from(header+'.'+payload),createPublicKey({key,format:'jwk'}),Buffer.from(sig,'base64url')))return null;
 return {subject:claims.sub,display:claims.email}
 }catch{return null}
}
async function sms(phone,code,env=process.env,fetcher=fetch){
 if(!settings(env).phone||typeof phone!=='string'||!/^\+[1-9]\d{7,14}$/.test(phone))return false;
 const check=code!==undefined;
 if(check&&(typeof code!=='string'||!/^\d{4,10}$/.test(code)))return false;
 const r=await fetcher('https://verify.twilio.com/v2/Services/'+encodeURIComponent(env.TWILIO_VERIFY_SERVICE_SID)+(check?'/VerificationCheck':'/Verifications'),{
 method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),
 headers:{Authorization:'Basic '+Buffer.from(env.TWILIO_ACCOUNT_SID+':'+env.TWILIO_AUTH_TOKEN).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},
 body:new URLSearchParams(check?{To:phone,Code:code}:{To:phone,Channel:'sms'})});
 if(!r.ok)return false;
 const data=await r.json();
 return data.to===phone&&data.status===(check?'approved':'pending')
}
module.exports={settings,identity,sms};
