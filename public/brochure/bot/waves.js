/* the white ground with waves of small tiles from the Executive Presence page, in blues only */
{
const cv=document.getElementById('waves'),gl=cv.getContext('webgl',{antialias:false,alpha:true}),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(gl){
const FS=`precision highp float;
uniform vec2 uRes;uniform vec3 uMouse;uniform float uTime,uDpr,uScroll;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int k=0;k<4;k++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
 float cs=15.*uDpr;vec2 id=floor(gl_FragCoord.xy/cs);vec2 f=fract(gl_FragCoord.xy/cs)-.5;
 vec2 c=(id+.5)*cs;vec2 p=(c-.5*uRes)/uRes.y;p.y+=uScroll*1.2;
 float t=uTime*.25;
 float a=fbm(p*1.5+vec2(t*.045,-t*.035));
 float b=fbm(p*2.8-vec2(t*.05,t*.02)+a*1.4);
 vec2 pr=(c-.5*uRes)/uRes.y;
 float radial=1.-smoothstep(.15,1.05,length(pr*vec2(.8,1.)));
 float v=smoothstep(.5,.82,a*.62+b*.5+radial*.32);
 vec2 m=(uMouse.xy-.5*uRes)/uRes.y;float d=min(length(pr-m),8.);
 v=clamp(v+sin(d*42.-t*6.)*exp(-d*6.)*uMouse.z*.55+exp(-d*9.)*uMouse.z*.25,0.,1.);
 float g=0.;float aa=1.5/cs;
 if(v>.1&&v<.32)g=1.-smoothstep(-aa,aa,length(f)-.09);
 else if(v<.52&&v>=.32)g=1.-smoothstep(-aa,aa,box(f,vec2(.28,.075),.075));
 else if(v<.72&&v>=.52)g=1.-smoothstep(-aa,aa,min(box(f,vec2(.3,.075),.075),box(f,vec2(.075,.3),.075)));
 else if(v>=.72)g=1.-smoothstep(-aa,aa,box(f,vec2(.42),mix(.08,.42,b)));
 /* wave colours match the 3D figure: blue, cyan, purple and pink (no red or orange) */
 float hc=fract(a*1.8+b*.9+c.x/uRes.x*.6+uTime*.03)*4.;
 vec3 q0=vec3(0.,.569,1.),q1=vec3(0.,.667,1.),q2=vec3(.1,.36,1.),q3=vec3(.3,.8,1.);float kk=smoothstep(0.,1.,fract(hc));
 vec3 col=hc<1.?mix(q0,q1,kk):hc<2.?mix(q1,q2,kk):hc<3.?mix(q2,q3,kk):mix(q3,q0,kk);
 /* almost white: a slow teal wave sweeps across every few seconds and lights the cells it passes */
 vec2 su=c/uRes;float front=fract(uTime/14.)*5.66-.6; /* one wave every 20 s, with a long calm gap between */
 float bx=(su.x*.8+su.y*.35-front)*2.6,band=exp(-min(bx*bx,40.));
 /* keep the colour away from the text: clear on the left (hero copy), the edges and the top/bottom bands */
 band*=smoothstep(.3,.46,su.x)*(1.-smoothstep(.9,1.,su.x))*smoothstep(.08,.2,su.y)*(1.-smoothstep(.84,1.,su.y));
 gl_FragColor=vec4(mix(vec3(.965,.98,.996),col,g*v*(.07+.36*band)),1.);
}`;
const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},P=gl.createProgram();
gl.attachShader(P,mk(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));gl.attachShader(P,mk(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);
if(gl.getProgramParameter(P,gl.LINK_STATUS)){
gl.useProgram(P);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(P,'p');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
const U=n=>gl.getUniformLocation(P,n),uR=U('uRes'),uM=U('uMouse'),uT=U('uTime'),uD=U('uDpr'),uS=U('uScroll'),d=Math.min(devicePixelRatio||1,1.5);let mx=-9999,my=-9999,rp=0,last=0,lt=0;
const size=()=>{cv.width=Math.round(cv.clientWidth*d);cv.height=Math.round(cv.clientHeight*d);gl.viewport(0,0,cv.width,cv.height);if(still)draw(6000)};
const draw=n=>{const m=document.documentElement.scrollHeight-innerHeight;gl.uniform2f(uR,cv.width,cv.height);gl.uniform3f(uM,mx*d,(innerHeight-my)*d,still?0:rp);gl.uniform1f(uT,n/1000+4);gl.uniform1f(uD,d);gl.uniform1f(uS,m>0?scrollY/m:0);gl.drawArrays(gl.TRIANGLES,0,3)};
addEventListener('resize',size);addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;rp=1},{passive:true});size();
if(!still)requestAnimationFrame(function f(n){requestAnimationFrame(f);if(n-last<30)return;rp*=Math.pow(.25,(n-last)/1000);last=n;draw(n)});
}else console.warn(gl.getProgramInfoLog(P)||'waves not drawn')}
}
