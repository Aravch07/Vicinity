const {randomBytes}=require('node:crypto');
const {owner}=require('./stats');
const ddl=`CREATE TABLE IF NOT EXISTS vicinity.orders(
 number text PRIMARY KEY, user_id bigint REFERENCES vicinity.users(id), identity_id bigint REFERENCES vicinity.identities(id),
 items jsonb NOT NULL, amount integer NOT NULL, delivery jsonb NOT NULL,
 status text NOT NULL DEFAULT 'Pending payment', link_id text UNIQUE, payment_url text, carrier text, tracking text,
 created timestamptz NOT NULL DEFAULT now(), CHECK(num_nonnulls(user_id,identity_id)=1))`;
const enabled=()=>/^rzp_test_[a-zA-Z0-9]+$/.test(process.env.RAZORPAY_KEY_ID||'')&&!!process.env.RAZORPAY_KEY_SECRET;
async function razor(path,body){
 if(!enabled())throw Error('Test payments unavailable');
 const auth=Buffer.from(process.env.RAZORPAY_KEY_ID+':'+process.env.RAZORPAY_KEY_SECRET).toString('base64');
 const result=await fetch('https://api.razorpay.com/v1/payment_links'+path,{method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(9000),headers:{Authorization:'Basic '+auth,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!result.ok)throw Error('Razorpay unavailable');
 return result.json()
}
function total(items){
 if(!Array.isArray(items)||items.length!==3||!items.every(n=>Number.isInteger(n)&&n>=0&&n<=10))return 0;
 return items.reduce((a,n,i)=>a+n*[499000,549000,469000][i],0)
}
function verified(link,row){
 return link.id===row.link_id&&link.reference_id===row.number&&link.status==='paid'&&link.currency==='INR'&&link.amount===row.amount&&link.amount_paid===row.amount
}
async function handle(sql,user,other,req,res){
 const fail=(n,error)=>res.status(n).json({error});
 if(!user&&!other)return fail(401,'Sign in to access orders.');
 const admin=owner(other),body=req.body||{},scope=req.query?.orders;
 if((scope==='store'||body.action==='ship')&&!admin)return fail(403,'Owner access required.');
 const account=user?'user_id':'identity_id',id=String((user||other).id);
 await sql(ddl);
 if(req.method==='GET'){
 const store=scope==='store';
 const result=await sql(`SELECT coalesce(json_agg(o),'[]'::json) AS orders FROM
 (SELECT number,items,amount,status,created,carrier,tracking${store?',delivery':''} FROM vicinity.orders
 ${store?'':'WHERE '+account+'=$1'} ORDER BY created DESC) o`,...(store?[]:[id]));
 return res.json({...result,enabled:enabled()})
 }
 if(body.action==='ship'){
 const {number,carrier,tracking,status}=body;
 if(!['Shipped','Delivered'].includes(status)||typeof carrier!=='string'||!carrier.trim()||carrier.length>60||typeof tracking!=='string'||!/^[a-zA-Z0-9-]{3,60}$/.test(tracking))return fail(400,'Enter a carrier and tracking number.');
 const result=await sql('UPDATE vicinity.orders SET status=$1,carrier=$2,tracking=$3 WHERE number=$4 AND status=$5 RETURNING number',status,carrier.trim(),tracking,number,status==='Shipped'?'Paid':'Shipped');
 return result?res.json(result):fail(409,'Check the order status.')
 }
 if(!enabled())return fail(503,'Razorpay test mode is not connected yet.');
 if(body.action==='confirm'){
 const row=await sql('SELECT number,link_id,amount,status FROM vicinity.orders WHERE '+account+'=$1 AND number=$2',id,body.number);
 if(!row?.link_id)return fail(404,'Order not found.');
 if(row.status==='Pending payment'){
 const link=await razor('/'+encodeURIComponent(row.link_id));
 if(verified(link,row)){
 await sql("UPDATE vicinity.orders SET status='Paid' WHERE number=$1 AND status='Pending payment'",row.number);
 return res.json({status:'Paid'})
 }
 if(['cancelled','expired'].includes(link.status)){
 await sql("UPDATE vicinity.orders SET status='Expired' WHERE number=$1 AND status='Pending payment'",row.number);
 return res.json({status:'Expired'})
 }
 }
 return res.json({status:row.status})
 }
 const amount=total(body.items),delivery={};
 for(const k of ['name','street','city','state','pin','phone']){
 const v=body.delivery?.[k];
 if(typeof v!=='string'||!v.trim()||v.length>160)return fail(400,'Check your delivery details.');
 delivery[k]=v.trim()
 }
 if(!amount||!/^\d{6}$/.test(delivery.pin)||!/^\d{10}$/.test(delivery.phone))return fail(400,'Check the bag, PIN and phone.');
 const number='VC-'+randomBytes(8).toString('hex').toUpperCase();
 const link=await razor('',{amount,currency:'INR',reference_id:number,accept_partial:false,description:'Vicinity test order '+number,notify:{email:false,sms:false},reminder_enable:false,callback_url:'https://vicinity-gamma.vercel.app/orders.html',callback_method:'get'});
 if(!/^plink_[a-zA-Z0-9]+$/.test(link.id)||!/^https:\/\/(rzp\.io|rzp\.com|(?:[a-z0-9-]+\.)?razorpay\.com)\//.test(link.short_url))return fail(502,'Payment link unavailable.');
 await sql('INSERT INTO vicinity.orders(number,'+account+',items,amount,delivery,link_id,payment_url) VALUES($1,$2,$3,$4,$5,$6,$7)',number,id,JSON.stringify(body.items),amount,JSON.stringify(delivery),link.id,link.short_url);
 return res.json({number,url:link.short_url})
}
module.exports={handle,ddl,enabled,total,verified};
