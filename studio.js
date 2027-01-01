// The same perspective scene drives the page and the product viewer.
function studio(root,index,inline=false){
 const stage=root.querySelector('.stage'),model=root.querySelector('.model');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let pitch=-8,yaw=-18,velocity=0,last=0,frame=0,drag=null,visible=false,rotating=!inline&&!reduced.matches,active=true;
 let press=0;
 const mist=document.createElement('canvas'),ctx=mist.getContext?.('2d');
 mist.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
 mist.setAttribute('aria-hidden','true');
 const droplets=Array.from({length:720},(_,i)=>{
  const angle=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*.29;
  return {x:r*Math.cos(angle),y:r*Math.sin(angle),start:Math.random()*.25,
   speed:1.2+Math.random()*1.32,life:.48+Math.random()*.52,haze:i%7===0}
 });
 function spray(seconds){
  if(!ctx)return;
  const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(devicePixelRatio,2);
  if(!w||!h)return;
  if(mist.width!==Math.round(w*dpr)||mist.height!==Math.round(h*dpr)){
   mist.width=Math.round(w*dpr);mist.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
  const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  const fit=scale/(1+lift*.41),unit=fit*(glass?Math.min(w,h)/3.28:100);
  const behind=ca<0;
  if(behind&&glass&&mist.nextSibling!==stage.querySelector('.ray'))stage.insertBefore(mist,stage.querySelector('.ray'));
  else if(!behind&&stage.lastChild!==mist)stage.append(mist);
  if(!glass)mist.style.zIndex=behind?'-1':'1';
  for(const drop of droplets){
   const t=seconds-drop.start;
   if(t<=0||t>=drop.life)continue;
   const progress=t/drop.life,dist=drop.speed*(1-Math.exp(-4.9*t));
   const x=dist*drop.x,z=.152+dist;
   const y=.917-.063+dist*(drop.y+.064)-.32*t*t-(glass?lift*.46:0);
   // Match the camera transform used by the glass shader.
   const depth=ca*z-sa*x,k=unit*5.6/(5.6-(cb*depth-sb*y));
   const px=w*.5+k*(ca*x+sa*z),py=h*.5-k*(cb*y+sb*depth)+(glass?0:lift*46*fit);
   const fade=(1-progress)**1.65;
   if(drop.haze){
    const radius=k*(.04+.14*dist);
    const cloud=ctx.createRadialGradient(px,py,0,px,py,radius);
    cloud.addColorStop(0,'rgba(255,255,255,.14)');cloud.addColorStop(.64,'rgba(165,145,135,.013)');cloud.addColorStop(1,'rgba(165,145,135,0)');
    ctx.globalAlpha=fade;ctx.fillStyle=cloud;ctx.fillRect(px-radius,py-radius,radius*2,radius*2)
   }else{
    ctx.globalAlpha=fade*.86;
    ctx.fillStyle=drop.x>.025?'#a37958':'#fff';
    ctx.beginPath();ctx.arc(px,py,Math.max(.43,k*(.004+.006*progress)),0,Math.PI*2);ctx.fill()
   }
  }
 }
 function burst(t){
  if(!active||!open)return;
  const p=Math.min(t/85,1)*Math.max(0,Math.min(1,(380-t)/130));
  if(press!==.063*p){
   press=.063*p;model.style.setProperty('--press',press*100+'px');render()
  }
  if(t>=1300){mist.remove();return}
  if(t>0)spray(Math.max(0,t-40)/1000);
  capFrame=requestAnimationFrame(now=>burst(now-burstStart))
 }
 let burstStart=0;
 let scale=1,front,open=false,lift=0,capFrame=0;
 const cap=root.querySelector('.magnet'),turn=root.querySelector('.turn');
 function showLift(value){
  lift=value;
  model.style.setProperty('--lift',(-value*100)+'px');
  render()
 }
 function moveCap(next,instant=false){
  open=next;cancelAnimationFrame(capFrame);mist.remove();
  press=0;model.style.setProperty('--press','0px');
  cap.textContent=open?'Snap on':'Lift cap';
  cap.setAttribute('aria-pressed',String(open));
  const from=lift,to=open?.79:0;
  if(instant||reduced.matches||from===to)return showLift(to);
  let start;
  function move(t){
   if(!active)return;
   start??=t;
   const elapsed=t-start;
   // Ease past the magnetic hold, then accelerate into contact on return.
   if(open){
    const p=Math.min(1,elapsed/620);
    showLift(from+(to-from)*p*p*(3-2*p));
    if(p===1){
     burstStart=t;
     if(ctx){stage.append(mist);burst(0)}
     return
    }
   }else if(elapsed<340){
    const p=elapsed/340;
    showLift(from*(1-.26*p-.74*p*p*p))
   }else{
    const dt=elapsed-340;
    if(dt>=150)return showLift(0);
    showLift(from*.038*Math.exp(-dt/56)*Math.abs(Math.sin(dt*.0419)))
   }
   capFrame=requestAnimationFrame(move)
  }
  capFrame=requestAnimationFrame(move)
 }
 cap.onclick=()=>{setPlay(false);touched=true;moveCap(!open)};
 turn.onclick=()=>{setPlay(false);touched=true;yaw=Math.round(yaw/180)*180+180;pitch=-8;render()};
 let glass;
 try{if(typeof crystal==='function')glass=crystal(stage)}catch(err){console.warn('Using CSS bottle',err)}
 if(glass)model.hidden=true;
 function plane(cls,width,height,transform,html='',css=''){
  const el=document.createElement('div');
  el.className=cls;el.style.cssText='width:'+width+'px;height:'+height+'px;transform:'+transform+' translate(-50%,-50%);transform-origin:0 0;'+css;
  el.innerHTML=html;model.append(el);return el
 }
 function body(){
  model.style.setProperty('--tone',products[index][3]);
  for(let j=0;j<4;j++){
   const side=j%2;
   const f=plane('glass',side?66:166,180,'translateY(40px) rotateY('+90*j+'deg) translateZ('+(side?91:41)+'px)',j===0?'<strong>VICINITY</strong><em>'+products[index][0]+'</em><small>EAU DE PARFUM</small>':j===2?'<span style="margin-top:50px;font:9px Georgia;letter-spacing:1px">'+products[index][0].toUpperCase()+'</span><small style="margin-top:7px;font-size:5px">100 ml</small>':'');
   if(!j)front=f;
   if(j===2&&!glass&&typeof rearLabel==='function'){
    const art=document.createElement('canvas');art.width=art.height=1024;
    const ctx=art.getContext('2d');rearLabel(ctx,index);
    ctx.globalCompositeOperation='source-atop';
    ctx.fillStyle=index===0?'#ffdfa0':'#391907';ctx.fillRect(0,0,1024,1024);
    art.style.cssText='width:166px;height:180px';f.replaceChildren(art)
   }
   const a=(j*90+45)*Math.PI/180;
   plane('glass bevel',12,180,'translate3d('+Math.sign(Math.sin(a))*87+'px,40px,'+Math.sign(Math.cos(a))*37+'px) rotateY('+(45+90*j)+'deg)')
  }
  for(const k of [-1,1])plane('glass end',182,82,'translateY('+(40-90*k)+'px) rotateX('+(90*k)+'deg)');
  function cylinder(y,r,h,gold){
   for(let j=0;j<56;j++){
    let angle=j*360/56;
    const light=Math.round(8+62*Math.cos(j*Math.PI/14+.7)**24+21*Math.sin(j*Math.PI/28)**10);
    const shade=gold?'rgb('+(165+light)+' '+(110+light)+' '+(42+light)+')':'rgb('+light+' '+light+' '+(light+2)+')';
    plane(gold?'cap':'cap lid',r*.113+.65,h,'translateY('+y+'px) rotateY('+angle+'deg) translateZ('+r+'px)','','background:linear-gradient(#fff3,transparent 5% 94%,#0009),'+shade)
   }
   for(const k of [-1,1])plane(gold?'cap':'cap lid',r*2,r*2,'translateY('+(y-k*h/2)+'px) rotateX('+(90*k)+'deg)',!gold&&k===1?'<b class="seal">V</b>':'','border-radius:50%;background:'+(gold?'#cb9c5c':'linear-gradient(135deg,#666,#111 46%,#222)'))
  }
  cylinder(-61,26,23,true);cylinder(-102,43,60,false);
  const offset=model.children.length;
  cylinder(-87,14,32,true);
  for(let j=offset;j<model.children.length;j++)model.children[j].style.translate='0 var(--press,0px)'
 }
 function render(){
  const fit=scale/(1+lift*.41);
  if(glass)glass.draw(index,pitch,yaw,fit,lift,press);
  turn.textContent=Math.cos(yaw*Math.PI/180)<0?'Show front':'Show back';
  model.style.translate='0 '+(lift*46*fit)+'px';
  model.style.transform='scale('+fit+') rotateX('+pitch+'deg) rotateY('+yaw+'deg)';
  front.style.setProperty('--shine',(50+80*Math.sin(yaw*Math.PI/180))+'%')
 }
 function wake(){if(!frame&&visible&&active&&!document.hidden)frame=requestAnimationFrame(tick)}
 function tick(t){
  frame=0;if(!visible||!active||document.hidden)return;
  const dt=last?Math.min(40,t-last):16;last=t;
  if(!drag){
   if(rotating&&!reduced.matches)yaw+=dt*.016;
   else if(Math.abs(velocity)>.004){yaw+=velocity*dt;velocity*=Math.pow(.935,dt/16)}
   else return;
  }
  render();if(!drag)wake()
 }
 const play=root.querySelector('.play');
 function setPlay(value){
  rotating=value;velocity=0;last=0;
  play.textContent=rotating?'Pause':'Spin';play.setAttribute('aria-pressed',String(rotating));if(rotating)wake()
 }
 function reset(){setPlay(false);pitch=-8;yaw=0;scale=1;moveCap(false,true)}
 root.querySelector('.reset').onclick=reset;
 play.onclick=()=>{if(reduced.matches){yaw+=45;render()}else setPlay(!rotating)};
 root.querySelector('.zoom').onclick=()=>{scale=scale===1?1.23:1;render()};
 stage.onpointerdown=e=>{if(drag||e.button!==0)return;setPlay(false);stage.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}};
 stage.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=(e.clientX-drag.x)*.68;
  yaw+=dx;pitch=Math.max(-65,Math.min(65,pitch-(e.clientY-drag.y)*.45));
  velocity=reduced.matches?0:Math.max(-.48,Math.min(.48,dx/Math.max(e.timeStamp-drag.t,8)));
  drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;render()
 };
 stage.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId){if(e.timeStamp-drag.t>80)velocity=0;drag=null;wake()}};
 stage.onkeydown=e=>{
  if(e.key==='Home')return reset();
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();setPlay(false);yaw+=e.key==='ArrowLeft'?-15:e.key==='ArrowRight'?15:0;
  pitch=Math.max(-65,Math.min(65,pitch+(e.key==='ArrowUp'?-10:e.key==='ArrowDown'?10:0)));render()
 };
 function onScroll(){
  if(!inline||!visible||drag||rotating||reduced.matches||touched)return;
  const rect=stage.getBoundingClientRect(),p=(rect.top+rect.height/2-innerHeight/2)/innerHeight;
  yaw=245*p;pitch=-6+16*p;render()
 }
 let touched=false;
 root.addEventListener('pointerdown',()=>touched=true,{once:true});
 stage.addEventListener('keydown',()=>touched=true,{once:true});
 const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;onScroll();wake()});
 observer.observe(stage);
 if(inline)window.addEventListener('scroll',onScroll,{passive:true});
 document.addEventListener('visibilitychange',wake);
 body();render();setPlay(rotating);
 return {change(i){index=i;model.replaceChildren();body();reset();if(!reduced.matches)model.animate([{opacity:.25,transform:'rotateY(-65deg)'},{opacity:1,transform:model.style.transform}],{duration:550,easing:'ease-out'})},
 destroy(){mist.remove();glass?.dispose();active=false;cancelAnimationFrame(capFrame);observer.disconnect();cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',wake);window.removeEventListener('scroll',onScroll)}}
}
function scene(){
 return '<div class="stage" tabindex="0" aria-label="Drag bottle or use arrow keys. Home resets the view."><div class="model" aria-hidden="true"></div></div><div class="tools"><button class="magnet" title="Lift to spray perfume" aria-pressed="false">Lift cap</button><button class="turn">Show back</button><button class="play">Spin</button><button class="reset">Reset</button><button class="zoom">Zoom</button></div>'
}
