const assert=require('node:assert/strict');
const {generateKeyPairSync,sign}=require('node:crypto');
const {settings,identity,sms}=require('./lib/providers');
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const jwk={...publicKey.export({format:'jwk'}),kid:'test'};
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const time=Math.floor(Date.now()/1000);
const claims={sub:'profile',email:'tester@example.invalid',email_verified:true,nonce:'abc',iat:time,exp:time+600};
function jwt(extra){
 const body=encode({kid:'test',alg:'RS256'})+'.'+encode({...claims,...extra});
 return body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url')
}
(async()=>{
 for(const [provider,iss] of [['google','https://accounts.google.com'],['apple','https://appleid.apple.com']]){
 const check=token=>identity(provider,token,'abc',{[provider]:'example'},async()=>({ok:true,json:async()=>({keys:[jwk]})}));
 const ok={iss,aud:'example'};
 assert.equal((await check(jwt(ok))).subject,'profile');
 for(const bad of [{aud:'other'},{iss:'other'},{nonce:'xyz'},{email_verified:false},{exp:time-60}])assert.equal(await check(jwt({...ok,...bad})),null);
 assert.equal(await check(jwt(ok)+'bad'),null)
 }
 let called=0;const phone='+12025550123',send=async(url,opts)=>{called++;return {ok:true,json:async()=>({status:opts.body.has('Code')?'approved':'pending',to:phone})}};
 const env={TWILIO_ACCOUNT_SID:'fake',TWILIO_AUTH_TOKEN:'mock',TWILIO_VERIFY_SERVICE_SID:'fake'};
 assert.equal(settings(env).phone,false);assert.equal(await sms(phone,undefined,env,send),false);assert.equal(called,0);
 env.VICINITY_SMS_ENABLED='true';
 assert.equal(await sms(phone,undefined,env,send),true);assert.equal(await sms(phone,'123456',env,send),true);
 assert.equal(await sms(phone,'',env,send),false);assert.equal(called,2);
 console.log('Provider signature, audience, issuer, nonce, expiry, verified email and simulated SMS checks passed')
})();
