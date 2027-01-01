const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {render,notify}=require('./lib/mail');
async function mailTests(){
 const welcome={kind:'welcome',id:'test',email:'buyer@example.test'};
 const order={...welcome,kind:'order',status:'confirmed',number:'V-10',items:[{name:'<Rose>',qty:2,paise:225000}],totalPaise:450000};
 assert.match(render(order).html,/&lt;Rose&gt;/);assert.match(render(order).text,/4,500.00/);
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
 let cleared=0,sprayed=0;
 const make=get('document').createElement;
 get('document').createElement=tag=>{
  const node=make();
  if(tag==='canvas'){
   node.getContext=()=>({setTransform(){},clearRect(){},beginPath(){},arc(){sprayed++},fill(){},fillRect(){},createRadialGradient(){return {addColorStop(){}}}});
   node.remove=()=>cleared++;
  }
  return node
 };
 ctx.devicePixelRatio=1;
 get('.stage').clientWidth=365;get('.stage').clientHeight=400;
 for(const f of ['studio','shop','experience'])vm.runInNewContext(fs.readFileSync('dist/'+f+'.js','utf8'),ctx);
 assert.equal(get('.model').children.length,184);
 ctx.choose(1);assert.equal(get('scent').textContent,'Bois Ambré');assert.match(get('pyramid').innerHTML,/Cedarwood/);
 get('buy').onclick();assert.match(get('modal').innerHTML,/2,500/);
 ctx.slide(-1);assert.equal(get('pos').textContent,'03');assert.match(get('photo').style.backgroundImage,/slide3/);
 get('home').touchstart({touches:[{clientX:250,clientY:60}]});get('home').touchend({changedTouches:[{clientX:80,clientY:62}]});assert.equal(get('pos').textContent,'01');
 ctx.viewer(2);const stage=get('.stage'),m=get('.model');
 stage.onkeydown({key:'ArrowRight',preventDefault(){}});assert.match(m.style.transform,/rotateY\(-3deg/);
 stage.onpointerdown({button:0,pointerId:1,clientX:0,clientY:0,timeStamp:1});
 stage.onpointermove({pointerId:1,clientX:50,clientY:0,timeStamp:15});assert.match(m.style.transform,/rotateY\(31deg/);
 stage.onlostpointercapture({pointerId:1,timeStamp:20});get('.zoom').onclick();assert.match(m.style.transform,/1.23/);get('.reset').onclick();assert.match(m.style.transform,/rotateY\(0deg/);
 if(!reduced){
 let step;
 ctx.requestAnimationFrame=fn=>{step=fn;return 1};
 get('.magnet').onclick();step(0);step(310);
 assert.equal(m.style['--lift'],'-39.5px');step(620);
 assert.equal(m.style['--lift'],'-79px');
 assert.equal(sprayed,0);step(820);assert.ok(sprayed>0);assert.equal(m.style['--press'],'6.3px');
 const before=cleared;step(1920);assert.equal(cleared,before+1);assert.equal(m.style['--press'],'0px');
 get('.magnet').onclick();step(2000);step(2340);step(2370);
 assert.ok(parseFloat(m.style['--lift'])<0);step(2490);
 assert.equal(m.style['--lift'],'0px');
 const first=sprayed;get('.magnet').onclick();step(2600);step(3220);step(3420);
 assert.ok(sprayed>first);get('.reset').onclick();assert.equal(m.style['--press'],'0px')
 }
 if(reduced){
 get('.magnet').onclick();assert.equal(m.style['--lift'],'-79px');
 get('.turn').onclick();assert.match(m.style.transform,/rotateY\(180deg/);
 get('.magnet').onclick();assert.equal(m.style['--lift'],'0px')
 }
 get('modal').onclose();console.log('3D, swipe and shopping with reduced motion =',reduced,'passed')
}
uiTests(true);uiTests(false);mailTests();

function shoppingTests(){
 const nodes={},ctx={localStorage:{},window:{},matchMedia:()=>({matches:true}),
 document:{getElementById:id=>nodes[id]??={setAttribute(k,v){this[k]=v},showModal(){this.open=true}}}};
 vm.runInNewContext(fs.readFileSync('dist/shop.js','utf8'),ctx);
 const markup=()=>nodes.modal.innerHTML;
 for(let n=0;n<4;n++){
  ctx.filterShop(n);
  for(let i=0;i<3;i++)assert.equal(nodes['card'+i].hidden,!!n&&n!==i+1)
 }
 ctx.menuShop();assert.match(markup(),/Scent finder/);
 ctx.byNote();assert.match(markup(),/Jasmine/);
 for(let i=0;i<3;i++){
  ctx.saveItem(i);ctx.wishlist();assert.match(markup(),new RegExp('product\\('+i));
  assert.deepEqual(JSON.parse(ctx.localStorage.vicinitySaved),[i]);
  ctx.saveItem(i,true);assert.match(markup(),/Tap the heart/);
  ctx.change(i,1);
 }
 assert.match(markup(),/6,750/);
 for(let a=0;a<3;a++)for(let b=0;b<3;b++)for(let c=0;c<3;c++){
  ctx.finder([a,b,c]);assert.ok(markup().includes('product('+(a===b?a:c)+')'))
 }
 console.log('Filters, wishlist, bag and all 27 quiz combinations passed')
}
shoppingTests();
async function statsTests(){
 const stats=require('./lib/stats'),res={status(n){this.code=n;return this},json(v){return v}};
 process.env.VICINITY_OWNER_EMAIL='owner@example.test';
 let calls=0;
 const sql=async()=>{calls++;return {sessions:2}};
 for(const identity of [null,{provider:'password',label:'owner@example.test'},{provider:'google',label:'other@example.test'}]){
  await stats.read(sql,identity,res);assert.equal(res.code,403)
 }
 await stats.record(sql,{event:'add',item:100},res);assert.equal(res.code,400);assert.equal(calls,0);
 assert.equal((await stats.read(sql,{provider:'google',label:'owner@example.test'},res)).sessions,2);
 assert.ok((await stats.record(sql,{event:'view',item:2},res)).ok);
 new Function(fs.readFileSync('dist/owner.html','utf8').split('<script>')[1].split('</script>')[0]);
 console.log('Owner gate, stats validation and dashboard syntax passed')
}
statsTests()
