const assert=require('node:assert/strict');
const {handle,verified,enabled,total}=require('./lib/orders');
const user={id:7},res={status(code){this.code=code;return this},json(b){return b}};
const calls=[];
async function sql(q,...params){
 calls.push({q,params});
 if(q.startsWith('SELECT number'))return params[0]==='7'?{number:'VC-TEST',link_id:'plink_123',amount:499000,status:'Pending payment'}:undefined;
 if(q.includes('json_agg'))return {orders:[]}
}
async function test(){
 process.env.RAZORPAY_KEY_ID='rzp_live_mock';process.env.RAZORPAY_KEY_SECRET='mock';
 assert.equal(enabled(),false);
 const get={method:'GET',query:{orders:'mine'}};
 await handle(sql,null,null,get,res);assert.equal(res.code,401);
 await handle(sql,user,null,{method:'GET',query:{orders:'store'}},res);assert.equal(res.code,403);
 assert.equal(calls.length,0);
 await handle(sql,user,null,get,res);assert.match(calls.at(-1).q,/WHERE user_id=\$1/);
 await handle(sql,null,{id:8},get,res);assert.match(calls.at(-1).q,/WHERE identity_id=\$1/);
 assert.equal(total([1,1,1]),1517000);assert.equal(total([-1,0,2]),0);
 const checkout={method:'POST',body:{action:'checkout',items:[1,0,0],amount:1,delivery:{name:'Test',street:'Sample',city:'Test',state:'Test',pin:'110001',phone:'0000000000'}}};
 await handle(sql,user,null,checkout,res);assert.equal(res.code,503);
 process.env.RAZORPAY_KEY_ID='rzp_test_mock';
 const link={id:'plink_123',reference_id:'VC-TEST',amount:499000,amount_paid:499000,currency:'INR',status:'paid'};
 global.fetch=async(url,opts)=>{
 assert.ok(url.startsWith('https://api.razorpay.com/v1/payment_links'));
 if(opts.body){
 const b=JSON.parse(opts.body);assert.equal(b.amount,499000);assert.deepEqual(b.notify,{sms:false,email:false});assert.equal(b.customer,undefined);
 return {ok:true,json:async()=>({id:link.id,short_url:'https://rzp.io/i/demo'})}
 }
 return {ok:true,json:async()=>link}
 };
 assert.match((await handle(sql,user,null,checkout,res)).number,/^VC-/);
 const confirm={method:'POST',body:{action:'confirm',number:'VC-TEST'}};
 await handle(sql,{id:8},null,confirm,res);assert.equal(res.code,404);
 for(const change of [{amount_paid:1},{amount:1},{currency:'USD'},{status:'created'},{id:'other'},{reference_id:'other'}])assert.equal(verified({...link,...change},{number:link.reference_id,link_id:link.id,amount:link.amount}),false);
 assert.equal((await handle(sql,user,null,confirm,res)).status,'Paid');
 assert.match(calls.at(-1).q,/UPDATE/);
 console.log('Order access, totals, test-only checkout and payment verification passed')
}
test()
