// Signed distance glass model with a nested liquid chamber and a studio reflection rig.
function crystal(stage){
 const canvas=document.createElement('canvas'),g=canvas.getContext?.('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,preserveDrawingBuffer:true});
 if(!g)return null;
 const program=g.createProgram();
 function shader(type,source){
  const sh=g.createShader(type);g.shaderSource(sh,source);g.compileShader(sh);
  if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
  g.attachShader(program,sh);g.deleteShader(sh)
 }
 shader(g.VERTEX_SHADER,'attribute vec2 xy;void main(){gl_Position=vec4(xy,0.,1.);}');
 shader(g.FRAGMENT_SHADER,`
 precision highp float;
 uniform vec2 size,angle;
 uniform float zoom,lift;
 uniform vec3 dye;
 uniform sampler2D label;
 mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float box(vec3 p,vec3 b,float r){
 vec3 d=abs(p)-b+r;
 return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
 float tube(vec3 p,float r,float h,float edge){
 vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+edge;
 return min(max(d.x,d.y),0.)+length(max(d,0.))-edge;}
 float body(vec3 p){
 p.y+=.38;
 p.xz*=1.+.026*smoothstep(.64,.9,abs(p.y));
 float facet=(abs(p.x)+abs(p.z)-1.245)*.707;
 return max(facet,box(p,vec3(.93,.89,.425),.085));}
 float lid(vec3 p){
 vec3 l=p-vec3(0.,1.001+lift,0.);
 return max(tube(l,.469,.305,.018),-tube(l+vec3(0.,.126,0.),.286,.255,.018));
 }
 float field(vec3 p){
 float pump=min(tube(p-vec3(0.,.752,0.),.082,.065,.01),tube(p-vec3(0.,.908,0.),.151,.119,.012));
 float collar=tube(p-vec3(0.,.605,0.),.269,.101,.012);
 return min(min(body(p),lid(p)),min(collar,pump));}
 float chamber(vec3 p){return box(p+vec3(0.,.329,0.),vec3(.831,.751,.342),.152);}
 vec3 env(vec3 n){
 float a=atan(n.x,n.z);
 float white=.065+.12*max(0.,n.y)+.25*smoothstep(.6,.99,n.y);
 white+=1.45*exp(-45.*abs(a+.97))+.73*exp(-8.*abs(a+1.25))+.95*exp(-60.*abs(a-1.64));
 white+=.34*exp(-4.*abs(a-1.4))+.86*exp(-25.*abs(n.y-.69))+.56*exp(-50.*abs(n.y+.79));
 white+=1.2*smoothstep(.88,.995,abs(n.x))*(.6+.4*n.y);
 
 float panel=1.-smoothstep(.13,.18,abs(a+.78));
 float strip=1.-smoothstep(.015,.036,abs(a-1.15));
 white+=panel*(.25+.38*n.y)+strip*.7;
 return vec3(white)*vec3(1.,.971,.918)+vec3(.34,.13,.055)*smoothstep(.65,1.,-n.y);
 }
 void main(){
 vec2 uv=(gl_FragCoord.xy-.5*size)/min(size.x,size.y);
 vec3 ro=vec3(0.,0.,5.6),rd=normalize(vec3(uv*3.28/zoom,-5.6));
 mat2 x=rotate2(angle.x),y=rotate2(angle.y);
 ro.yz=x*ro.yz;rd.yz=x*rd.yz;ro.xz=y*ro.xz;rd.xz=y*rd.xz;
 ro.y+=lift*.46;float t=3.25;vec3 p;float d=1.;
 for(int i=0;i<58;i++){p=ro+t*rd;d=field(p);if(d<.0008||t>8.4)break;t+=d;}
 if(d>.0015||t>8.4)discard;
 vec2 e=vec2(.001,0.);
 vec3 n=normalize(vec3(field(p+e.xyy)-field(p-e.xyy),field(p+e.yxy)-field(p-e.yxy),field(p+e.yyx)-field(p-e.yyx)));
 vec3 refl=reflect(rd,n);refl.xz=rotate2(-angle.y)*refl.xz;refl.yz=rotate2(-angle.x)*refl.yz;
 vec3 light=env(refl);
 float f=pow(1.-clamp(dot(-rd,n),0.,1.),4.);
 vec3 col;
 if(p.y>.511){
 vec3 foil=vec3(1.,.76,.38)*(.84+.44*light+.13*sin(18.*p.x));
 if(lid(p)<.002){
  float h=p.y-lift;
  col=(vec3(.022,.019,.024)+light*.59)*(.63+.37*smoothstep(.70,1.3,h));
  col+=vec3(.16,.14,.12)*pow(max(n.y,0.),6.);
  if(h<.723)col*=.35;
  if(abs(h-.726)<.006||abs(h-1.27)<.003)col=foil;
  if(n.y<-.85&&abs(length(p.xz)-.362)<.038)col=foil*.68;
  vec2 mark=p.xz/.76;
  if(n.y>.94&&h>1.28&&max(abs(mark.x),abs(mark.y))<.49){
   float ink=texture2D(label,vec2(.25,.75)+mark*.5).a;
   col=mix(col,foil,ink);
  }
 }else{
  col=vec3(1.,.725,.34)*(.25+light*1.16)*(.78+.2*cos(50.*p.y));
  col+=vec3(1.,.76,.46)*.5*exp(-125.*abs(p.y-.572));
  if(p.y>.71){
   col=foil*(.43+.7*light);
   if(p.z>.1){
    float hole=length(vec2(p.x,p.y-.917));
    if(hole<.048)col=foil*.48;
    if(hole<.028)col=vec3(.045);
   }
  }
 }
 if(abs(p.y-.551)<.008||abs(p.y-.68)<.009)col*=.38;
 }else{
 vec3 ray=refract(rd,n,.66);
 vec3 q=p+ray*.006;
 float stem=1.;float path=0.;float nearest=1.;
 for(int i=0;i<25;i++){
 float wall=-body(q);if(wall<.0004)break;
 
 float meniscus=.331+.021*exp(-35.*abs(chamber(q)));
 float inner=max(chamber(q),q.y-meniscus);
 
 
 nearest=min(nearest,inner);
 float stepLen=min(wall,clamp(abs(inner),.023,.19));
 path+=stepLen*(1.-smoothstep(-.012,.012,inner));q+=ray*stepLen;
 }

 vec3 exitN=normalize(vec3(body(q+e.xyy)-body(q-e.xyy),body(q+e.yxy)-body(q-e.yxy),body(q+e.yyx)-body(q-e.yyx)));
 vec3 outRay=refract(ray,-exitN,1.51);
 float tir=1.-step(.1,length(outRay));
 vec3 bounce=reflect(ray,exitN);
 vec3 through=mix(outRay,bounce,tir);
 through.xz=rotate2(-angle.y)*through.xz;
 through.yz=rotate2(-angle.x)*through.yz;
 float back=.86+.16*q.x+.08*cos(6.*q.y+q.x*3.);
 vec3 room=vec3(1.,.923,.815)*back*(1.-.78*tir)+env(through)*.24;
 float depth=clamp((.34-p.y)/1.45,0.,1.);
 vec3 juice=pow(dye,vec3(path*(1.68+depth*.48)+.025))*room;
 float bevel=1.-smoothstep(.0,.093,abs(nearest));
 juice*=1.-.67*bevel;
 float line=exp(-150.*abs(nearest));
 float foot=exp(-86.*abs(q.y+1.122))+.62*exp(-135.*abs(p.y+1.184));
 float edge=exp(-95.*abs(abs(p.x)-.855));
 float rim=exp(-95.*abs(abs(q.x)-.795));
 vec3 gold=vec3(1.,.83,.61);
 juice+=gold*(.50*line+.32*foot+.45*edge+.35*rim);
 juice+=dye*exp(-20.*abs(p.y+1.01))*.62;
 
 vec2 v=ray.xz;
 float k=clamp(dot(vec2(.058*pow(.51-p.y,2.),0.)-p.xz,v)/max(.001,dot(v,v)),0.,length(q-p));
 vec3 mid=p+ray*k;
 stem=length(mid.xz-vec2(.058*pow(.51-mid.y,2.),0.))+max(0.,-1.045-mid.y);
 juice+=dye*pow(max(0.,.5+.5*cos(3.4*q.x+q.y*1.7+angle.y)),3.)*.26*min(path,1.);
 juice*=1.-.1*(1.-smoothstep(.009,.019,stem));
 juice+=gold*.068*exp(-220.*abs(stem-.018));
 col=mix(juice,light,.055+.90*f)+light*(.105+.28*(1.-abs(n.z)));
 col+=gold*.12*pow(abs(n.y),4.);
 if(abs(p.z)>.41){
 vec2 ink=vec2(.5+p.x/1.86,.5-(p.y+.38)/1.78);
 if(p.z<0.)ink.x=2.-ink.x;
 float alpha=texture2D(label,ink*.5).a;
 vec3 foil=vec3(1.,.88,.65)*(.95+.16*sin(6.*p.x+angle.y*2.));
 if(p.z<0.){
  float gleam=pow(.5+.5*cos(p.x*6.+p.y*2.+angle.y*4.),6.);
  foil=dye.g>.3?vec3(.185,.078,.026)+gleam*vec3(.16,.075,.02):vec3(1.,.83,.56)+gleam*.23;
 }
 col=mix(col,foil,alpha);
 }
 }
 gl_FragColor=vec4(col,1.);
 }`);
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
 const a=g.getAttribLocation(program,'xy');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
 g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 const u=name=>g.getUniformLocation(program,name),angle=u('angle'),zoom=u('zoom'),size=u('size');
 const stamp=document.createElement('canvas');stamp.width=stamp.height=2048;
 const ctx=stamp.getContext('2d');let prev=-1;
 canvas.className='ray';canvas.setAttribute('aria-hidden','true');stage.append(canvas);
 canvas.onwebglcontextlost=()=>{canvas.hidden=true;stage.querySelector('.model').hidden=false};
 return {draw(i,pitch,yaw,z,lift){
 if(prev!==i){
 prev=i;ctx.clearRect(0,0,2048,2048);ctx.fillStyle='white';ctx.textAlign='center';
 ctx.font='117px Georgia';ctx.fillText('V I C I N I T Y',512,456,800);ctx.font='italic 68px Georgia';ctx.fillText(products[i][0],512,577);
 ctx.font='27px Georgia';ctx.fillText('E A U   D E   P A R F U M',512,817);
 // Shared foil artwork for the crown and rear glass.
 function crest(x,y,r){
  ctx.save();ctx.translate(x,y);ctx.scale(r,r);ctx.strokeStyle='white';
  for(const radius of [.91,.99]){
   ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.lineWidth=.024;ctx.stroke()
  }
  ctx.scale(.01,.01);ctx.font='163px Georgia';ctx.fillText('V',0,57);
  ctx.restore()
 }
 crest(512,1536,407);
 ctx.save();ctx.translate(1024,0);rearLabel(ctx,i);ctx.restore();
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,stamp);
 g.uniform3fv(u('dye'),[[.67,.045,.094],[.91,.47,.112],[.99,.825,.51]][i])
 }
 const w=Math.min(810,Math.round(Math.min(stage.clientWidth,stage.clientHeight)*Math.min(2.,devicePixelRatio+.35)));
 if(!w)return;
 if(canvas.width!==w){canvas.width=canvas.height=w;g.viewport(0,0,w,w);g.uniform2f(size,w,w)}
 g.uniform1f(u('lift'),lift);g.uniform2f(angle,pitch*Math.PI/180,yaw*Math.PI/180);g.uniform1f(zoom,z);
 g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3)
 },dispose(){canvas.onwebglcontextlost=null;g.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove()}}
}

// Fine lettering directly on the glass.
function rearLabel(c,index){
 c.save();c.fillStyle='white';c.textAlign='center';
 c.font='50px Georgia';c.fillText('N\u00b0  0'+(index+1),512,366);
 c.fillRect(443,417,138,5);
 c.font='italic 85px Georgia';c.fillText(products[index][0],512,534,660);
 c.font='38px Georgia';c.fillText('5 0   M L',512,748);
 c.restore()
}
