const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const elements={};
function element(){return {style:{setProperty(){}},focus(){},showModal(){this.open=true},append(){this.children++},children:0,value:''}}
const ctx={transitionSlide(){},document:{getElementById:id=>elements[id]??=element(),createElement:element},localStorage:{},matchMedia:()=>({matches:true}),window:{}};
vm.runInNewContext(fs.readFileSync('dist/shop.js','utf8'),ctx);
ctx.slide(1);assert.match(elements.title.innerHTML,/Bois/);ctx.product(1);ctx.change(1,2);assert.match(elements.modal.innerHTML,/10,980/);ctx.change(1,-2);assert.equal(elements.count.textContent,0);
ctx.searchShop();elements.query.value='jasmine';elements.query.oninput();assert.match(elements.results.innerHTML,/Fleur/);
for(const n of ['hero','slide2','slide3','collection']){
 const b=fs.readFileSync('dist/'+n+'.png');assert.equal(b.toString('ascii',1,4),'PNG');assert.equal(b.toString('ascii',b.length-8,b.length-4),'IEND')
}
console.log('Store, controls and assets passed');
const auth=require('./api/auth.js');
delete process.env.DATABASE_URL;delete process.env.VICINITY_EMAIL_ENABLED;
let user,token;
global.fetch=async(url,opts)=>{
 assert.equal(url,'https://api.mock.neon.tech/sql');
 let {query:q,params:p}=JSON.parse(opts.body),rows=[];
 if(q.includes('RETURNING hits'))rows=[{hits:1}];
 else if(q.includes('WITH u AS')){user={id:1,email:p[0],salt:p[1],digest:p[2]};token=p[3];rows=[{user_id:1}]}
 else if(q.includes('SELECT id'))rows=[user];
 else if(q.includes('JOIN'))rows=token===p[0]?[{email:user.email}]:[];
 else if(q.includes('DELETE'))token=null;
 else if(q.includes('INSERT INTO vicinity.sessions'))token=p[1];
 return {ok:true,json:async()=>({rows})}
};
async function call(action,cookie){
 const req={method:action?'POST':'GET',headers:{cookie,host:'example.test',origin:'https://example.test','content-type':'application/json'},body:{action,email:'demo@example.test',password:'temporary fixture only'}};
 const res={setHeader(k,v){this[k]=v},status(n){this.code=n;return this},json(d){this.data=d}};
 await auth(req,res);return res
}
(async()=>{
 assert.equal((await call()).code,503);
 process.env.DATABASE_URL='postgresql://ep-test.mock.neon.tech/db';
 assert.equal((await call('signup')).data.email,user.email);
 assert.notEqual(user.digest,'temporary fixture only');
 let cookie=(await call('login'))['Set-Cookie'];assert.match(cookie,/HttpOnly/);
 assert.equal((await call(null,cookie)).data.email,user.email);
 await call('logout',cookie);assert.equal((await call(null,cookie)).data.email,null);
 console.log('Mock auth passed')
})();
