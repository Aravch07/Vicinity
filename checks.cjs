const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {render,notify}=require('./lib/mail');
async function mailTests(){
 const welcome={kind:'welcome',id:'test',email:'buyer@example.test'};
 const order={...welcome,kind:'order',status:'confirmed',number:'V-10',items:[{name:'<Rose>',qty:2,paise:499000}],totalPaise:998000};
 assert.match(render(order).html,/&lt;Rose&gt;/);assert.match(render(order).text,/9,980.00/);
 assert.throws(()=>render({...order,totalPaise:10}));assert.throws(()=>render({...order,status:'pending'}));
 assert.match(render(welcome).html,/Welcome/);
 const settings={VICINITY_EMAIL_ENABLED:'true',RESEND_FROM:'mail@example.test',RESEND_VERIFIED_DOMAIN:'example.test',RESEND_API_KEY:'mock'};
 let calls=0;
 const stub=async(url,opts)=>{calls++;assert.equal(url,'https://api.resend.com/emails');assert.match(opts.headers['Idempotency-Key'],/^vicinity\//);assert.deepEqual(JSON.parse(opts.body).to,[welcome.email]);return {ok:true}};
 for(const k of Object.keys(settings))assert.equal((await notify(welcome,{...settings,[k]:''},stub)).disabled,true);
 for(const domain of ['vercel.app','vicinity.vercel.app'])assert.equal((await notify(order,{...settings,RESEND_VERIFIED_DOMAIN:domain,RESEND_FROM:'hello@'+domain},stub)).disabled,true);
 assert.equal(calls,0);await notify(order,settings,stub);await notify(welcome,settings,stub);assert.equal(calls,2);
 console.log('Email safeguards, templates and mock requests passed')
}
function uiTests(reduced){
 const nodes=new Map();
 function get(id){
  if(!nodes.has(id))nodes.set(id,{id,style:{setProperty(k,v){this[k]=v}},dataset:{},children:[],setAttribute(k,v){this[k]=v},removeAttribute(){},addEventListener(k,v){this[k]=v},removeEventListener(){},querySelector:get,querySelectorAll:()=>[],getElementById:get,showModal(){this.open=true},append(n){this.children.push(n)},replaceChildren(){this.children=[]},focus(){},cloneNode(){return get('old')},remove(){},animate(){return{finished:Promise.resolve()}},prepend(){},setPointerCapture(){},createElement(){return get(Symbol())}});
  return nodes.get(id)
 }
 const ctx={window:get('window'),localStorage:{},document:get('document'),matchMedia:()=>({matches:reduced}),cancelAnimationFrame(){},IntersectionObserver:class{observe(){} disconnect(){}}};
 for(const f of ['studio','shop','experience'])vm.runInNewContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
 assert.equal(get('.model').children.length,126);
 ctx.choose(1);assert.equal(get('scent').textContent,'Bois Ambré');assert.match(get('pyramid').innerHTML,/Cedarwood/);
 get('buy').onclick();assert.match(get('modal').innerHTML,/5,490/);
 ctx.slide(-1);assert.equal(get('pos').textContent,'03');assert.match(get('photo').style.backgroundImage,/slide3/);
 get('home').touchstart({touches:[{clientX:250,clientY:60}]});get('home').touchend({changedTouches:[{clientX:80,clientY:62}]});assert.equal(get('pos').textContent,'01');
 ctx.viewer(2);const stage=get('.stage'),m=get('.model');
 stage.onkeydown({key:'ArrowRight',preventDefault(){}});assert.match(m.style.transform,/rotateY\(-3deg/);
 stage.onpointerdown({button:0,pointerId:1,clientX:0,clientY:0,timeStamp:1});
 stage.onpointermove({pointerId:1,clientX:50,clientY:0,timeStamp:15});assert.match(m.style.transform,/rotateY\(31deg/);
 stage.onlostpointercapture({pointerId:1,timeStamp:20});get('.zoom').onclick();assert.match(m.style.transform,/1.23/);get('.reset').onclick();assert.match(m.style.transform,/rotateY\(0deg/);
 get('modal').onclose();console.log('3D, swipe and shopping with reduced motion =',reduced,'passed')
}
uiTests(true);uiTests(false);mailTests();
