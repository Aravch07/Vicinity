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
 uniform float zoom;
 uniform vec3 dye;
 uniform sampler2D label;
 mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float box(vec3 p,vec3 b,float r){
 vec3 d=abs(p)-b+r;
 return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.)-r;}
 float tube(vec3 p,float r,float h,float edge){
 vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+edge;
 return min(max(d.x,d.y),0.)+length(max(d,0.))-edge;}
 float body(vec3 p){return box(p+vec3(0.,.38,0.),vec3(.93,.89,.425),.112);}
 float field(vec3 p){
 return min(body(p),min(tube(p-vec3(0.,.61,0.),.269,.123,.012),tube(p-vec3(0.,1.001,0.),.461,.305,.034)));}
 float chamber(vec3 p){return box(p+vec3(0.,.329,0.),vec3(.844,.764,.346),.16);}
 vec3 env(vec3 n){
 float a=atan(n.x,n.z);
 float white=.065+.12*max(0.,n.y)+.25*smoothstep(.6,.99,n.y);
 white+=1.45*exp(-45.*abs(a+.97))+.73*exp(-8.*abs(a+1.25))+.95*exp(-60.*abs(a-1.64));
 white+=.34*exp(-4.*abs(a-1.4))+.86*exp(-25.*abs(n.y-.69))+.56*exp(-50.*abs(n.y+.79));
 white+=1.2*smoothstep(.88,.995,abs(n.x))*(.6+.4*n.y);
 return vec3(white)*vec3(1.,.971,.918);
 }
 void main(){
 vec2 uv=(gl_FragCoord.xy-.5*size)/min(size.x,size.y);
 vec3 ro=vec3(0.,0.,5.6),rd=normalize(vec3(uv*3.28/zoom,-5.6));
 mat2 x=rotate2(angle.x),y=rotate2(angle.y);
 ro.yz=x*ro.yz;rd.yz=x*rd.yz;ro.xz=y*ro.xz;rd.xz=y*rd.xz;
 float t=4.;vec3 p;float d=1.;
 for(int i=0;i<58;i++){p=ro+t*rd;d=field(p);if(d<.0008||t>7.3)break;t+=d;}
 if(d>.0015||t>7.3)discard;
 vec2 e=vec2(.001,0.);
 vec3 n=normalize(vec3(field(p+e.xyy)-field(p-e.xyy),field(p+e.yxy)-field(p-e.yxy),field(p+e.yyx)-field(p-e.yyx)));
 vec3 refl=reflect(rd,n);refl.xz=rotate2(-angle.y)*refl.xz;refl.yz=rotate2(-angle.x)*refl.yz;
 vec3 light=env(refl);
 float f=pow(1.-clamp(dot(-rd,n),0.,1.),4.);
 vec3 col;
 if(p.y>.511){
 col=p.y>.698?vec3(.022,.019,.024)+light*.59:vec3(1.,.725,.34)*(.25+light*1.16);
 if(p.y>.698&&p.y<.731)col*=.43;
 if(abs(p.y-.551)<.008||abs(p.y-.68)<.009)col*=.38;
 }else{
 vec3 ray=refract(rd,n,.66);
 vec3 q=p+ray*.006;
 float path=0.;float nearest=1.;
 for(int i=0;i<25;i++){
 float wall=-body(q);if(wall<.0004)break;
 float inner=max(chamber(q),q.y-.366);
 nearest=min(nearest,inner);
 float stepLen=min(wall,clamp(abs(inner),.023,.19));
 path+=stepLen*(1.-smoothstep(-.012,.012,inner));q+=ray*stepLen;
 }
 float back=.56+.39*smoothstep(-.84,.84,q.x)+.12*cos(6.*q.y+q.x*3.);
 vec3 juice=pow(dye,vec3(path*1.7+.06))*back;
 float bevel=1.-smoothstep(.0,.105,abs(nearest));
 juice*=1.-.58*bevel;
 juice+=vec3(1.,.82,.58)*(.54*exp(-110.*abs(nearest))+.3*exp(-80.*abs(q.y+1.14)));
 col=mix(juice,light,.09+.88*f)+light*(.13+.35*(1.-abs(n.z)));
 col+=vec3(.85,.75,.6)*.15*pow(abs(n.y),4.);
 if(p.z>.41){
 vec2 ink=vec2(.5+p.x/1.86,.5-(p.y+.38)/1.78);
 col=mix(col,vec3(1.,.92,.76),texture2D(label,ink).a);
 }
 }
 gl_FragColor=vec4(col,1.);
 }`);
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
 g.useProgram(program);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
 const a=g.getAttribLocation(program,'xy');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
 g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 const u=name=>g.getUniformLocation(program,name),angle=u('angle'),zoom=u('zoom'),size=u('size');
 const stamp=document.createElement('canvas');stamp.width=stamp.height=1024;
 const ctx=stamp.getContext('2d');let prev=-1;
 canvas.className='ray';canvas.setAttribute('aria-hidden','true');stage.append(canvas);
 canvas.onwebglcontextlost=()=>{canvas.hidden=true;stage.querySelector('.model').hidden=false};
 return {draw(i,pitch,yaw,z){
 if(prev!==i){
 prev=i;ctx.clearRect(0,0,1024,1024);ctx.fillStyle='white';ctx.textAlign='center';
 ctx.font='117px Georgia';ctx.fillText('V I C I N I T Y',512,456,800);ctx.font='italic 68px Georgia';ctx.fillText(products[i][0],512,577);
 ctx.font='27px Georgia';ctx.fillText('E A U   D E   P A R F U M',512,817);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,stamp);
 g.uniform3fv(u('dye'),[[.67,.045,.094],[.91,.47,.112],[.99,.825,.51]][i])
 }
 const w=Math.min(680,Math.round(Math.min(stage.clientWidth,stage.clientHeight)*Math.min(1.55,devicePixelRatio)));
 if(!w)return;
 if(canvas.width!==w){canvas.width=canvas.height=w;g.viewport(0,0,w,w);g.uniform2f(size,w,w)}
 g.uniform2f(angle,-pitch*Math.PI/180,yaw*Math.PI/180);g.uniform1f(zoom,z);
 g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,3)
 },dispose(){canvas.onwebglcontextlost=null;g.getExtension('WEBGL_lose_context')?.loseContext();canvas.remove()}}
}
