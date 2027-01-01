const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto');
const derive=require('node:util').promisify(scrypt);
const hash=t=>createHash('sha256').update(t).digest('hex');
const random=()=>randomBytes(32).toString('hex');
async function sql(query,...params){
 const url=process.env.DATABASE_URL;
 const host=new URL(url).hostname;
 if(!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(host))throw Error('Unsupported Neon endpoint');
 const r=await fetch('https://'+host.replace(/^[^.]+/,'api')+'/sql',{
 method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
 headers:{'Content-Type':'application/json','Neon-Connection-String':url,'Neon-Array-Mode':'false'},
 body:JSON.stringify({query,params})});
 if(!r.ok)throw Error('Database unavailable');
 return (await r.json()).rows[0]
}
async function limited(key,max=12){
 const row=await sql(`INSERT INTO vicinity.limits AS l VALUES($1,1,now()+interval '10 minutes')
 ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN l.expires<now() THEN 1 ELSE l.hits+1 END,
 expires=CASE WHEN l.expires<now() THEN EXCLUDED.expires ELSE l.expires END RETURNING hits`,hash(key));
 return Number(row.hits)>max
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 const fail=(code,error)=>res.status(code).json({error});
 const cookie=(token,age)=>res.setHeader('Set-Cookie','__Host-vicinity='+token+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age);
 try{
 if(!process.env.DATABASE_URL)return fail(503,'Accounts are not connected yet.');
 const token=(req.headers.cookie||'').match(/(?:^|;\s*)__Host-vicinity=([a-f0-9]{64})(?:;|$)/)?.[1];
 const orderPost=req.method==='POST'&&['checkout','confirm','ship'].includes(req.body?.action);
 if(orderPost&&(req.headers.origin!=='https://'+req.headers.host||req.headers['content-type']?.split(';')[0]!=='application/json'))return fail(403,'Request rejected.');
 if(req.method==='GET'||orderPost){
 const user=token?await sql('SELECT email,u.id FROM vicinity.users u JOIN vicinity.sessions s ON s.user_id=u.id WHERE token_hash=$1 AND expires>now()',hash(token)):await sql('SELECT 1 FROM vicinity.users LIMIT 0');
 const other=token&&!user?await sql('SELECT label,provider,i.id FROM vicinity.identities i JOIN vicinity.identity_sessions s ON s.identity_id=i.id WHERE token_hash=$1 AND expires>now()',hash(token)):null;
 const stats=require('../lib/stats');
 if(orderPost||req.query?.orders){
 if(orderPost&&token&&(user||other)&&await limited('orders:'+hash(token),20))return fail(429,'Please wait before retrying.');
 try{return await require('../lib/orders').handle(sql,user,other,req,res)}
 catch{return fail(503,'Order service unavailable. Check your orders before retrying.')}
 }
 if(req.query?.stats==='1')return await stats.read(sql,other,res);
 if(user||other)return res.json({email:user?.email||other.label,provider:other?.provider||'password',...(stats.owner(other)?{owner:true}:{})});
 const nonce=random();
 res.setHeader('Set-Cookie','__Host-challenge='+nonce+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=600');
 return res.json({email:null,nonce,providers:require('../lib/providers').settings()})
 }
 if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||req.headers['content-type']?.split(';')[0]!=='application/json')return fail(403,'Request rejected.');
 const {action,email:input,password}=req.body||{};
 if(action==='metric')return await require('../lib/stats').record(sql,req.body,res);
 if(action==='logout'){
 if(token)await sql('WITH gone AS (DELETE FROM vicinity.identity_sessions WHERE token_hash=$1) DELETE FROM vicinity.sessions WHERE token_hash=$1',hash(token));
 cookie('',0);return res.json({email:null})
 }
 if(['google','apple','send','verify'].includes(action)){
 const {identity,sms,settings}=require('../lib/providers');
 const {phone,code,credential}=req.body;
 const nonce=(req.headers.cookie||'').match(/(?:^|;\s*)__Host-challenge=([a-f0-9]{64})(?:;|$)/)?.[1];
 const isPhone=action==='send'||action==='verify',provider=isPhone?'phone':action;
 if(!settings()[provider]||!nonce)return fail(403,'Sign-in unavailable. Refresh this page.');
 const ip=req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress;
 if(await limited('provider:'+ip))return fail(429,'Please wait ten minutes.');
 let verified;
 if(isPhone){
 if(typeof phone!=='string'||!/^\+[1-9]\d{7,14}$/.test(phone))return fail(400,'Use the international phone number format.');
 if(await limited(action+phone,action==='send'?3:6))return fail(429,'Try again in ten minutes.');
 if(action==='send'){
 if(await limited('sms-total',25)||!await sms(phone))return fail(429,'Cannot send a code right now.');
 return res.json({sent:true})
 }
 if(typeof code==='string'&&await sms(phone,code))verified={subject:phone,display:phone};
 }else verified=await identity(provider,credential,nonce);
 if(!verified)return fail(401,'Could not verify your sign-in. Please try again.');
 const next=random();
 const created=await sql(`WITH member AS (INSERT INTO vicinity.identities(provider,subject,label) VALUES($1,$2,$3)
 ON CONFLICT(provider,subject) DO UPDATE SET label=excluded.label RETURNING id)
 INSERT INTO vicinity.identity_sessions(token_hash,identity_id,proof) SELECT $4,id,$5 FROM member ON CONFLICT DO NOTHING RETURNING identity_id`,
 provider,verified.subject,verified.display,hash(next),hash(nonce));
 if(!created)return fail(409,'Refresh to sign in again.');
 cookie(next,604800);return res.json({email:verified.display})
 }
 const email=typeof input==='string'?input.trim().toLowerCase():'';
 if(!['login','signup'].includes(action)||email.length>254||!/^\S+@[^@\s]+\.\S+$/.test(email)||typeof password!=='string'||password.length<12||password.length>128)return fail(400,'Use a valid email and 12–128 character password.');
 if(await limited('ip:'+(req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress))||await limited('email:'+email))return fail(429,'Try again in ten minutes.');
 const row=action==='login'?await sql('SELECT id,salt,digest FROM vicinity.users WHERE email=$1',email):null;
 const salt=row?.salt||random();
 const digest=await derive(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024});
 const next=random();
 if(action==='signup'){
 const created=await sql(`WITH u AS (INSERT INTO vicinity.users(email,salt,digest) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id)
 INSERT INTO vicinity.sessions(user_id,token_hash) SELECT id,$4 FROM u RETURNING user_id`,email,salt,digest.toString('hex'),hash(next));
 if(!created)return fail(400,'Unable to register. Try signing in.')
 await require('../lib/mail').notify({kind:'welcome',email,id:String(created.user_id)}).catch(()=>console.warn('Welcome delivery unavailable'));
 }else{
 if(!row||!timingSafeEqual(digest,Buffer.from(row.digest,'hex')))return fail(401,'Check your email and password.');
 await sql('INSERT INTO vicinity.sessions(user_id,token_hash) VALUES($1,$2)',String(row.id),hash(next))
 }
 cookie(next,604800);return res.json({email})
 }catch{return fail(503,'Accounts are temporarily unavailable.')}
}
