const loft=$('studio');
loft.innerHTML='<div class="plinth">'+scene()+'</div><div class="notes"><small>Explore in 3D</small><h2 id="scent"></h2><div id="swatches"></div><dl id="pyramid"></dl><button class="cta" id="buy"></button></div>';
const inlineScene=studio(loft,0,true);
$('swatches').innerHTML=products.map(([name,,,tone],i)=>'<button title="'+name+'" aria-label="'+name+'" style="--color:'+tone+'" onclick="selectScent('+i+')"></button>').join('');
function selectScent(i){
 if(i!==current)slide(i-current);
 else choose(i)
}
function choose(i){
 $('top').dataset.scent=String(i);
 const [name,notes,price,tone]=products[i];
 $('scent').textContent=name;
 $('pyramid').innerHTML=notes.split(' · ').map((n,j)=>'<div><dt>'+['Top','Heart','Base'][j]+'</dt><dd>'+n+'</dd></div>').join('');
 $('buy').textContent='Add to bag · '+money(price);$('buy').onclick=()=>change(i,1);
 [...$('swatches').children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 loft.style.setProperty('--liquid',tone);inlineScene.change(i)
}
choose(0);
function updateHeader(){
 const scrolled=String(window.scrollY>36);
 if($('top').dataset.scrolled!==scrolled)$('top').dataset.scrolled=scrolled
}
window.addEventListener('scroll',updateHeader,{passive:true});
updateHeader();
let start;
const home=$('home');
home.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
home.addEventListener('touchend',e=>{
 if(!start)return;const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
 if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.7)slide(dx<0?1:-1);start=null
},{passive:true});
document.addEventListener('keydown',e=>{
 if(modal.open||home.getBoundingClientRect().bottom<innerHeight*.55||e.altKey||e.metaKey||e.ctrlKey||loft.contains(e.target))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();slide(e.key==='ArrowRight'?1:-1)}
});
if(motion){
 const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(!e.isIntersecting)return;
 e.target.animate([{opacity:0,transform:'perspective(1000px) translateY(36px) rotateX(8deg)'},{opacity:1,transform:'none'}],{duration:740,easing:'cubic-bezier(.22,1,.36,1)',delay:80*(+e.target.dataset.order),fill:'backwards'});
 reveal.unobserve(e.target)
 }),{threshold:.12});
 document.querySelectorAll('.card,.notes,#story p').forEach((el,i)=>{el.dataset.order=i%3;reveal.observe(el)});
}
const sources=['hero.png','slide2.png','slide3.png'];
function imageFor(i){return window.embedded?.[sources[i]]||sources[i]}
window.addEventListener('load',()=>{if(!navigator.connection?.saveData)for(const i of [1,2]){const img=new Image();img.src=imageFor(i)}});
function transitionSlide(d){
 const old=$('photo').cloneNode();old.removeAttribute('id');old.className='outgoing';
 if(motion){home.prepend(old);old.animate([{opacity:1},{opacity:0}],{duration:650,easing:'ease-in-out'}).finished.then(()=>old.remove())}
 $('photo').style.backgroundImage='url('+imageFor(current)+')';
 $('heroNotes').textContent=products[current][1];
 if(motion)$('photo').animate([{transform:'scale(1.045) translateX('+d*1.2+'%)'},{transform:'scale(1)'}],{duration:850,easing:'ease-out'});
 choose(current)
}
if(motion && typeof requestAnimationFrame==='function'){
 const cards=[...document.querySelectorAll('.card')],hero=document.querySelector('article'),photo=$('photo');
 const clamp=n=>Math.min(1,Math.max(0,n));
 let pending=false;
 function paint(){
  pending=false;
  const h=innerHeight,travel=clamp(scrollY/home.offsetHeight);
  $('progress').style.transform='scaleX('+clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-h))+')';
  photo.style.scale=1+travel*.24;photo.style.translate='0 '+travel*19+'%';
  hero.style.rotate='y '+(-26*travel)+'deg';hero.style.translate='0 '+(-travel*80)+'px';
  hero.style.opacity=1-clamp(travel*1.6);
  cards.forEach((card,i)=>{
   const r=card.getBoundingClientRect(),t=clamp((h-r.top)/(h+r.height));
   const a=(t-.5)*2;
   card.style.rotate='y '+((i-1)*a*26)+'deg';
   card.style.translate='0 '+(a*a*(i===1?66:24))+'px';
   card.style.scale=1-.075*a*a;
  });
  const b=loft.getBoundingClientRect(),p=clamp((h-b.top)/(h+b.height));
  loft.style.setProperty('--drift',((p-.5)*160)+'px');
  loft.style.setProperty('--turn',(p*50-25)+'deg');
  $('story').style.backgroundPosition='center '+(clamp((h-$('story').getBoundingClientRect().top)/h)*100)+'%';
 }
 function queue(){if(!pending){pending=true;requestAnimationFrame(paint)}}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);queue()
}
