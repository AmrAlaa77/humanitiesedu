/* the Humantic figure (same model, material and moves as the Executive Presence page), always framed head to waist */
(()=>{
const stage=document.getElementById('bot'),canvas=stage.querySelector('canvas'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=x=>Math.min(1,Math.max(0,x)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)},lerp=(a,b,t)=>a+(b-a)*t,key=(k,p)=>{for(let i=1;i<k.length;i++)if(p<=k[i][0]){const t=(p-k[i-1][0])/(k[i][0]-k[i-1][0]);return lerp(k[i-1][1],k[i][1],t*t*(3-2*t))}return k[k.length-1][1]};
const PAL=`vec3 pal(float t){t=mod(t,5.);float k=smoothstep(0.,1.,fract(t));
 vec3 c0=vec3(0.,.569,1.),c1=vec3(0.,.667,1.),c2=vec3(.502,0.,1.),c3=vec3(1.,0.,.6),c4=vec3(1.,0.,0.);
 if(t<1.)return mix(c0,c1,k);if(t<2.)return mix(c1,c2,k);if(t<3.)return mix(c2,c3,k);if(t<4.)return mix(c3,c4,k);return mix(c4,c0,k);}`;


const add=src=>new Promise((ok,no)=>{const c=document.createElement('script');c.src=src;c.onload=ok;c.onerror=no;document.head.append(c)});
const fail=e=>{console.warn('3D figure not shown',e);document.documentElement.classList.remove('has-bot')};
async function start(){
 await add('bot/three.min.js');
 await add('bot/fflate.min.js');await add('bot/FBXLoader.js');await Promise.all([add('bot/humantic-model.js'),add('bot/humantic-turn.js')]);
 const T=THREE,dpr=Math.min(devicePixelRatio||1,2);
 const R=new T.WebGLRenderer({canvas,alpha:true,antialias:true});R.setPixelRatio(dpr);R.setClearColor(0,0);
 const S=new T.Scene(),C=new T.PerspectiveCamera(20,1,.05,100);
 S.add(new T.HemisphereLight(0xe6eeff,0x1a2a50,.7));
 const k1=new T.DirectionalLight(0xffffff,1.3);k1.position.set(3,4,5);S.add(k1);const k2=new T.DirectionalLight(0x3a78ff,1.4);k2.position.set(-4,-1,-3);S.add(k2);
 const holoU={uWobble:{value:1},uTime:{value:0},uReveal:{value:0},uOpacity:{value:1},uRes:{value:new T.Vector2(1,1)},uDpr:{value:dpr},uHeart:{value:new T.Vector3(0,99,0)},uBeat:{value:0},uSee:{value:0}};
  const mat=new T.MeshPhysicalMaterial({color:0x010103,roughness:.3,metalness:.9,clearcoat:1,clearcoatRoughness:.12,transparent:true,opacity:.95});
  mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,holoU);
    sh.vertexShader='uniform float uTime,uWobble;\nvarying vec3 vP;varying vec3 vW;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xyz;').replace('#include <begin_vertex>',`#include <begin_vertex>
 float w=sin(position.x*2.6+uTime*.9)*sin(position.y*3.1+uTime*.7)*sin(position.z*2.3+uTime*1.1);
 transformed+=normal*(w*.17+sin(position.y*6.-uTime*1.6+position.x*1.5)*.035)*uWobble;
 vP=transformed;`);
    sh.fragmentShader='uniform float uTime,uReveal,uOpacity,uDpr;uniform vec2 uRes;uniform vec3 uHeart;uniform float uBeat,uSee;varying vec3 vP;varying vec3 vW;\n'+PAL+'\n'+sh.fragmentShader.replace('#include <dithering_fragment>',`{
 vec3 vd=normalize(vViewPosition);vec3 nv=normalize(normal);
 float fr=clamp(1.-max(dot(nv,vd),0.),0.,1.);float fp=fr*fr;
 float t=uTime;vec3 lp=vW*.18;
 /* Clarix-style colour: blue/cyan waves, warm pink-red waves, purple at the rim */
 float cw=((sin(lp.x*2.-t)+cos(lp.y*1.5+t*.8)+sin(lp.z*2.5+t*.5))/3.)*.5+.5;
 float pk=sin(lp.y*2.-lp.x+t*1.2)*.5+.5;
 vec3 cBlue=vec3(0.,.569,1.),cCyan=vec3(0.,.667,1.),cPur=vec3(.08,.3,1.),cPink=vec3(.16,.36,1.),cRed=vec3(0.,.4,1.);
 vec3 mc=mix(cBlue,cCyan,cw);
 mc=mix(mc,mix(cPink,cPur,.35),smoothstep(.55,1.,pk)*.45);
 mc=mix(mc,cPur,fr*.6);
 vec3 glow=cCyan*fp*1.5;
 float cy=lp.y+sin(lp.x*2.5+t*.5)*.4+cos(lp.z*2.)*.4;
 float ln=fract((cy-t*.2)*1.2);
 float li=smoothstep(.2,.6,ln)*smoothstep(1.,.6,ln);
 vec3 em=mc*.6+glow+vec3(.2,.8,1.)*li*(.3+fr);
 /* 8px ASCII cells: bright areas fill solid and glossy, darker areas open into a fine grid;
    cold colours give square cells, warm colours round them */
 vec2 cf=fract(gl_FragCoord.xy/8.)-.5;
 float L=dot(em,vec3(.2126,.7152,.0722));
 float hs=clamp(L*1.2,.05,.45),rr=mix(0.,hs,pk);
 vec2 q=abs(cf)-vec2(hs-rr);float sd=length(max(q,0.))-rr;
 float cell=smoothstep(1.5/8.,0.,sd);
 if(cell<.1)discard;
 float edge=smoothstep(1.,.85,fr);
 float hl=pow(max(dot(nv,normalize(vec3(.35,.55,1.))),0.),48.)+pow(max(dot(nv,normalize(vec3(-.5,.3,.8))),0.),90.)*.6;
 vec3 col=gl_FragColor.rgb+em*1.2+vec3(.95,1.,1.)*hl*.8;
 float rd=length((gl_FragCoord.xy-.5*uRes)/uRes.y),rv=uReveal*1.3;
 if(rd>rv)discard;
 col+=cPink*smoothstep(rv-.08,rv,rd)*(1.-step(.999,uReveal));
 /* clear glass over the heart */
 float hd=distance(vW,uHeart);
 float glass=smoothstep(.05,.19+.015*uBeat,hd);col=mix(col,vec3(.36,.86,1.),(1.-glass)*.55*uSee);
 gl_FragColor=vec4(col,gl_FragColor.a*cell*edge*uOpacity*mix(1.,mix(.55,1.,glass),uSee));
}
#include <dithering_fragment>`);
  };
  
 const parse=b64=>{const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new T.FBXLoader().parse(u.buffer,'')};
 const fbx=parse(window.HUMANTIC_FBX);window.HUMANTIC_FBX=null;mat.skinning=true;holoU.uWobble.value=0;
 fbx.traverse(o=>{if(o.isMesh){o.material=mat;o.frustumCulled=false}});
 const box=new T.Box3().setFromObject(fbx),hgt=box.max.y-box.min.y||1,k=2.9/hgt;
 fbx.scale.setScalar(k);fbx.position.set(-(box.min.x+box.max.x)/2*k,-(box.min.y+hgt/2)*k,-(box.min.z+box.max.z)/2*k);
 const PIV=.62,holder=new T.Group();holder.rotation.order='ZXY';holder.position.y=PIV;holder.add(fbx);fbx.position.y-=PIV;S.add(holder); /* turns about the chest, like the brain turned about its centre */
 const inPlace=c=>{c.tracks.forEach(tr=>{if(/Hips\.position$/.test(tr.name)){const v=tr.values,x=v[0],z=v[2];for(let i=0;i<v.length;i+=3){v[i]=x;v[i+2]=z}}});return c};
 const mixer=new T.AnimationMixer(fbx);let sing=null,turn=null;
 if(fbx.animations[0]){sing=mixer.clipAction(inPlace(fbx.animations[0]));sing.play()}
 try{const tf=parse(window.HUMANTIC_TURN_FBX);window.HUMANTIC_TURN_FBX=null;turn=mixer.clipAction(inPlace(tf.animations[0]));turn.setLoop(T.LoopPingPong,Infinity);turn.timeScale=1/15;turn.play()}catch(_){}
 /* the pulse from the logo, beating in his chest where a heart would be: soft at the top of the page, stronger on the way down */
 const B={};fbx.traverse(o=>{if(o.isBone){const n=o.name.replace(/^mixamorig:?/,'');if(!B[n])B[n]=o}});
 const prop=new T.Group(),beat=new T.Group();let beatMat=null;prop.add(beat);S.add(prop);
 {/* the exact curve of the logo: long tapering sides, a tall round peak, a dip, a smaller peak */
  const U=.00066,cv=new T.CatmullRomCurve3([[35,304],[95,309],[160,313],[196,288],[238,178],[276,274],[314,366],[346,300],[375,238],[404,287],[440,303],[505,295],[565,288]].map(a=>new T.Vector3((a[0]-300)*U,(305-a[1])*U,0)),false,'centripetal'),N=260,Q=16,g=new T.TubeGeometry(cv,N,.0122,Q,false),a=g.attributes.position,c=new T.Vector3(),q=new T.Vector3();
  const m=beatMat=new T.MeshPhysicalMaterial({color:0x07548c,roughness:.25,metalness:.1,clearcoat:1,emissive:0x07548c,emissiveIntensity:.35,transparent:true,depthTest:false}),th=u=>lerp(.38,1,ss(0,.24,u))*lerp(.38,1,ss(0,.24,1-u));
  for(let n=0;n<=N;n++){cv.getPointAt(n/N,c);for(let w=0;w<=Q;w++){const x=n*(Q+1)+w;q.fromBufferAttribute(a,x).sub(c).multiplyScalar(th(n/N)).add(c);a.setXYZ(x,q.x,q.y,q.z)}}g.computeVertexNormals();{const l=new T.Mesh(g,m);l.renderOrder=5;beat.add(l)}
  [0,1].forEach(e=>{const b=new T.Mesh(new T.SphereGeometry(.0122*.38,12,8),m);b.position.copy(cv.getPointAt(e));b.renderOrder=4;beat.add(b)})}
 const qa=new T.Quaternion(),qb=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),vd=new T.Vector3(),ax=new T.Vector3(),sd=new T.Vector3(),wt=new T.Vector3(),hx=new T.Vector3(),hn=new T.Vector3();
 const turnBone=b=>{b.getWorldQuaternion(qb);qa.multiply(qb);b.parent.getWorldQuaternion(qb);b.quaternion.copy(qb.invert()).multiply(qa);b.updateWorldMatrix(false,true)};
 const aim=(b,c,d)=>{b.getWorldPosition(va);c.getWorldPosition(vb);qa.setFromUnitVectors(vb.sub(va).normalize(),d);turnBone(b)};
 const can=['Right','Left'].every(h=>['Arm','ForeArm','Hand','HandMiddle1'].every(n=>B[h+n]))&&B.Neck&&B.Spine2;if(!can)prop.visible=false;
 /* the arms are posed from the figure's own neutral pose, so nothing is ever twisted: the elbow only bends, the forearm turns
    the palm up, and the wrist stays almost straight */
 const rest={};fbx.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.bones.forEach((b,n)=>{const k=b.name.replace(/^mixamorig:?/,'');if(!rest[k])rest[k]=new T.Matrix4().copy(o.skeleton.boneInverses[n]).invert()})});
 const nq={},m4=new T.Matrix4(),v3=new T.Vector3(),s3=new T.Vector3();Object.keys(rest).forEach(k=>{if(!/^((Right|Left)(Arm|ForeArm|Hand|Shoulder)|Spine\d?|Neck|Head$)/.test(k)||!B[k])return;const p=B[k].parent.name.replace(/^mixamorig:?/,'');if(!rest[p])return;const q=new T.Quaternion();m4.copy(rest[p]).invert().multiply(rest[k]).decompose(v3,q,s3);nq[k]=q});
 /* where a human heart sits, found on the figure itself in its neutral pose: his left, a hand below the collarbone, on the skin */
 const heart=new T.Vector3(),hFront=new T.Vector3(0,0,1),hUp=new T.Vector3(0,1,0);
 if(can){const at=n=>new T.Vector3().setFromMatrixPosition(rest[n]),L=at('LeftArm'),Rr=at('RightArm'),w=L.distanceTo(Rr);heart.copy(L).lerp(Rr,.34).addScaledVector(at('Neck').sub(at('Spine2')),-.4);
  let z=-1e9;fbx.traverse(o=>{if(!o.isSkinnedMesh)return;const p=o.geometry.attributes.position;for(let n=0;n<p.count;n++){va.fromBufferAttribute(p,n).applyMatrix4(o.bindMatrix);if(Math.abs(va.x-heart.x)<w*.14&&Math.abs(va.y-heart.y)<w*.14&&va.z>z)z=va.z}});
  if(z>-1e8)heart.z=z-w*.05;m4.copy(rest.Spine2).invert();heart.applyMatrix4(m4);hFront.transformDirection(m4);hUp.transformDirection(m4)}
 const neutral=h=>{for(const k in nq)if(k.startsWith(h)&&!/Shoulder/.test(k))B[k].quaternion.copy(nq[k]);B[h+'Arm'].updateWorldMatrix(true,true)};
 const curl=(h,g0,g1)=>['Index','Middle','Ring','Pinky'].forEach((f,m)=>{for(let q=1;q<4;q++){const b=B[h+'Hand'+f+q],c=B[h+'Hand'+f+(q+1)];if(b&&c){const g=g0+q*g1+m*.035;aim(b,c,wt.copy(hx).multiplyScalar(Math.cos(g)).addScaledVector(hn,Math.sin(g)))}}});
 const hang=(h,x,t)=>{const s=reduce?0:Math.sin(t)*.02;neutral(h);/* standing at ease: arms down, elbows a little bent */
  aim(B[h+'Arm'],B[h+'ForeArm'],wt.set(.2*x,-.97,.02+s).normalize().applyQuaternion(holder.quaternion));aim(B[h+'ForeArm'],B[h+'Hand'],wt.set(.06*x,-.93,.34+s).normalize().applyQuaternion(holder.quaternion));
  hx.set(.03*x,-.95,.3).normalize().applyQuaternion(holder.quaternion);hn.set(-x,0,0).applyQuaternion(holder.quaternion);aim(B[h+'Hand'],B[h+'HandMiddle1'],hx);curl(h,.06,.14)};
 /* on the Majlis page he stands inside the page, one palm open, with a small majlis resting above it */
 const nest=document.getElementById('mj-hold'),home=stage.parentNode,after=stage.nextSibling,maj=new T.Group(),mjSeat=[],mjLogo=new T.Group();let H=false;maj.visible=false;S.add(maj);
 {const M=(c,o)=>new T.MeshPhysicalMaterial(Object.assign({color:c,roughness:.42,metalness:0,clearcoat:.6,clearcoatRoughness:.3},o)),
   soft=(w,h,d,r)=>{const q=new T.Shape(),x=w/2-r,y=d/2-r;q.absarc(x,y,r,0,Math.PI/2);q.absarc(-x,y,r,Math.PI/2,Math.PI);q.absarc(-x,-y,r,Math.PI,Math.PI*1.5);q.absarc(x,-y,r,Math.PI*1.5,Math.PI*2);const g=new T.ExtrudeGeometry(q,{depth:h-.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:3,curveSegments:8});g.rotateX(-Math.PI/2);g.translate(0,.006,0);return g},
   put=(g,m,p,x,y,z,ry)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry||0;p.add(o);return o};
  const seatM=M(0xdff1fb,{emissive:0x9fd6f0,emissiveIntensity:.16}),backM=M(0xb9e0f3,{emissive:0x5fb8e0,emissiveIntensity:.16}),mine=M(0x21a9e1,{emissive:0x0a86bd,emissiveIntensity:.55}),deep=M(0x0a6c98,{emissive:0x07548c,emissiveIntensity:.3}),wood=M(0xffffff,{emissive:0xcfeaf6,emissiveIntensity:.18});
  put(new T.CylinderGeometry(.5,.5,.018,72),M(0xf4fbff,{emissive:0xbfe3f4,emissiveIntensity:.14}),maj,0,-.012,0);{const e=put(new T.TorusGeometry(.5,.0065,10,96),deep,maj,0,0,0);e.rotation.x=Math.PI/2}
  /* seats in a horseshoe, open towards you */
  const base=soft(.128,.06,.125,.026),back=soft(.128,.115,.034,.014),N=13;
  for(let n=0;n<N;n++){const a=(-.70+1.40*n/(N-1))*Math.PI,g=new T.Group(),my=n===9;g.position.set(Math.sin(a)*.405,.004,-Math.cos(a)*.405);g.rotation.y=-a;put(base,my?mine:seatM,g,0,0,0);put(back,my?mine:backM,g,0,.03,-.056);maj.add(g);mjSeat.push(g);g.userData.my=my}
  put(new T.CylinderGeometry(.215,.215,.02,64),wood,maj,0,.075,0);put(new T.CylinderGeometry(.05,.075,.075,32),deep,maj,0,.035,0);{const e=put(new T.TorusGeometry(.215,.005,10,72),deep,maj,0,.085,0);e.rotation.x=Math.PI/2}
/* the logo itself, the same curve as on his chest, standing over the table and always square to you */
  {/* a Saudi dallah and its cups, on the table */
   const air=(c,e,lo,hi)=>{const m=M(c,{metalness:.1,roughness:.12,clearcoat:1,emissive:e,emissiveIntensity:.5,transparent:true});m.onBeforeCompile=h=>{h.fragmentShader=h.fragmentShader.replace('#include <dithering_fragment>','{float f=1.-abs(dot(normalize(normal),normalize(vViewPosition)));gl_FragColor.a*=mix('+lo+','+hi+',f*f);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.0,.42,.78),f*f*.55);}\n#include <dithering_fragment>')};return m},gold=air(0x4fb9ea,0x1583c8,'.72','1.'),V2=(x,y)=>new T.Vector2(x,y),turnd=(pts,m,seg)=>{const c=new T.SplineCurve(pts.map(a=>V2(a[0],a[1])));return new T.Mesh(new T.LatheGeometry(c.getPoints(60),seg||48),m)},pot=new T.Group();
   pot.add(turnd([[.001,0],[.05,0],[.053,.007],[.04,.02],[.052,.038],[.067,.066],[.062,.094],[.040,.122],[.0275,.146],[.032,.168],[.0405,.186]],gold));
   pot.add(turnd([[.043,.186],[.041,.192],[.034,.204],[.020,.222],[.009,.232],[.006,.240],[.0115,.249],[.009,.258],[.003,.268],[.0008,.284]],gold));
   const taper=(p,r0,r1,flat)=>{const c=new T.CatmullRomCurve3(p.map(a=>new T.Vector3(a[0],a[1],0)),false,'centripetal'),N=60,Q=14,g=new T.TubeGeometry(c,N,1,Q,false),a=g.attributes.position,o=new T.Vector3(),q=new T.Vector3();for(let n=0;n<=N;n++){c.getPointAt(n/N,o);const rr=r0+(r1-r0)*n/N;for(let w=0;w<=Q;w++){const x=n*(Q+1)+w;q.fromBufferAttribute(a,x).sub(o).multiplyScalar(rr);q.z*=flat;a.setXYZ(x,o.x+q.x,o.y+q.y,o.z+q.z)}}g.computeVertexNormals();return new T.Mesh(g,gold)};
   pot.add(taper([[.030,.112],[.056,.135],[.080,.170],[.108,.196],[.134,.200]],.021,.0025,.62));
   pot.add(taper([[-.034,.178],[-.066,.186],[-.092,.160],[-.090,.112],[-.060,.072]],.0085,.0065,1));
   pot.position.set(-.012,.086,-.03);pot.rotation.y=.18;pot.scale.setScalar(1.12);maj.add(pot);
   const cupM=air(0x8fd8f6,0x2f9fd8,'.70','1.');cupM.side=T.DoubleSide;
   /* as in Align-AI: the pot hangs in the air over the table, its cups drift round it */
   const cups=[0,1,2].map(n=>{const g=new T.Group(),c=turnd([[.001,.002],[.011,.002],[.013,.006],[.021,.018],[.0255,.034]],cupM,28);c.position.y=-.018;g.add(c);const e=new T.Mesh(new T.TorusGeometry(.0255,.0019,8,32),gold);e.rotation.x=Math.PI/2;e.position.y=.016;g.add(e);g.scale.setScalar(1.3);maj.add(g);return g});
   maj.userData.air=t=>{pot.position.set(-.012+Math.sin(t*.31)*.008,.165+Math.sin(t*.85)*.016,-.02+Math.cos(t*.27)*.008);pot.rotation.set(Math.sin(t*.52)*.07,.18+Math.sin(t*.38)*.42,Math.sin(t*.63+1)*.09);
    cups.forEach((g,n)=>{const a=n*2.094+.5+t*.24;g.position.set(Math.sin(a)*.205,.205+n*.035+Math.sin(t*.9+n*2.1)*.02,Math.cos(a)*.150);g.rotation.set(.18+Math.sin(t*.6+n)*.26,t*.35+n,Math.sin(t*.5+n*1.7)*.3)})};maj.userData.air(0)}
  mjLogo.scale.setScalar(1.0);mjLogo.position.set(0,.012,.345);const lm=M(0x0a6c98,{emissive:0x07548c,emissiveIntensity:.3,depthTest:false,transparent:true});beat.children.forEach(c=>{const l=new T.Mesh(c.geometry,lm);l.renderOrder=9;l.position.copy(c.position);mjLogo.add(l)});maj.add(mjLogo)}
 /* on this page his body never turns away: hips, spine and head are set square to you, with only a breath and a small look down */
 const hipQ=new T.Quaternion(),tq=new T.Quaternion(),te=new T.Euler();if(rest.Hips)rest.Hips.decompose(v3,hipQ,s3);
 const square=t=>{const s=reduce?0:Math.sin(t*.8);fbx.getWorldQuaternion(qa).multiply(hipQ);B.Hips.parent.getWorldQuaternion(qb);B.Hips.quaternion.copy(qb.invert()).multiply(qa);
  ['Spine','Spine1','Spine2','Neck','Head','LeftShoulder','RightShoulder'].forEach(k=>{if(nq[k])B[k].quaternion.copy(nq[k])});
  B.Spine1.quaternion.multiply(tq.setFromEuler(te.set(.012*s,0,0)));B.Neck.quaternion.multiply(tq.setFromEuler(te.set(.10,0,0)));B.Head.quaternion.multiply(tq.setFromEuler(te.set(.12+.01*s,-.10+(reduce?0:Math.sin(t*.35)*.05),0)))};
 const palmN=(h,o)=>{B[h+'HandIndex1'].getWorldPosition(va);B[h+'HandPinky1'].getWorldPosition(vb);vc.copy(va).sub(vb);B[h+'HandMiddle1'].getWorldPosition(va);B[h+'Hand'].getWorldPosition(vb);vd.copy(va).sub(vb).normalize();o.crossVectors(vc,vd).normalize();if(h==='Left')o.negate();return o},pn=new T.Vector3(),up=new T.Vector3(),tw=new T.Vector3();
 const roll=(b,h,axis,to,k)=>{palmN(h,pn);tw.copy(to).addScaledVector(axis,-to.dot(axis)).normalize();pn.addScaledVector(axis,-pn.dot(axis)).normalize();let a=Math.acos(Math.max(-1,Math.min(1,pn.dot(tw))));if(vc.crossVectors(pn,tw).dot(axis)<0)a=-a;qa.setFromAxisAngle(axis,a*k);turnBone(b)};
 const offer=(h,x,t)=>{const s=reduce?0:Math.sin(t)*.014,Q=holder.quaternion;neutral(h);
  aim(B[h+'Arm'],B[h+'ForeArm'],wt.set(.34*x,-.92,.20).normalize().applyQuaternion(Q));
  hx.set(-.52*x,.04+s,.85).normalize().applyQuaternion(Q);aim(B[h+'ForeArm'],B[h+'Hand'],wt.set(-.40*x,.10+s,.91).normalize().applyQuaternion(Q));const ax1=wt.clone();
  up.set(0,.95,.30).normalize();roll(B[h+'ForeArm'],h,ax1,up,.85);aim(B[h+'Hand'],B[h+'HandMiddle1'],hx);roll(B[h+'Hand'],h,hx.clone(),up,1);
  palmN(h,hn);curl(h,.04,.1);
  B[h+'Hand'].getWorldPosition(va);B[h+'HandMiddle1'].getWorldPosition(vb);(h==='Right'?pR:pL).copy(va).lerp(vb,.8)},pR=new T.Vector3(),pL=new T.Vector3();
 const cradle=t=>{maj.position.copy(pR).lerp(pL,.5);maj.position.z+=.02;maj.position.y+=.20+(reduce?0:Math.sin(t*.72)*.008)};
 const calm={Spine:.6,Spine1:.6,Spine2:.6,Neck:.45,Head:.3,LeftShoulder:.7,RightShoulder:.7},hq=new T.Euler();
 const hold=t=>{if(!can)return;/* the original animation moves his body; only the arms are kept down at his sides */
  if(H)square(t);B.Hips.updateWorldMatrix(true,true);if(H){offer('Right',-1,t*.8);offer('Left',1,t*.8);cradle(t)}else{hang('Right',-1,t*.8);hang('Left',1,t*.8+.7)}
  if(H){maj.userData.air(reduce?0:t);maj.scale.setScalar(.74);maj.rotation.set(.32,(reduce?.1:Math.sin(t*.35)*.22),0);mjLogo.quaternion.copy(maj.quaternion).invert();mjSeat.forEach(g=>{g.position.y=.004+(g.userData.my&&!reduce?.03+Math.sin(t*1.6)*.014:g.userData.my?.03:0)})}
  /* the heart is fixed to his ribs: it turns and leans with him, and fades when he turns that side away */
  B.Spine2.updateWorldMatrix(true,false);prop.position.copy(heart).applyMatrix4(B.Spine2.matrixWorld);
  va.copy(hFront).transformDirection(B.Spine2.matrixWorld);vb.copy(hUp).transformDirection(B.Spine2.matrixWorld);vb.addScaledVector(va,-vb.dot(va)).normalize();vc.crossVectors(vb,va);
  prop.quaternion.setFromRotationMatrix(m4.makeBasis(vc,vb,va));
  const see=H?0:ss(.5,.78,vd.copy(C.position).sub(prop.position).normalize().dot(va));beatMat.opacity=see;prop.visible=see>.01;holoU.uSee.value=see;holoU.uHeart.value.copy(prop.position)};
 let hips=null,head=null;fbx.traverse(o=>{if(!hips&&/Hips$/.test(o.name))hips=o;if(!head&&/Head$/.test(o.name))head=o});const v=new T.Vector3();let dip=null;
 let wide=true,cp=0,px=0,end=0,endT=0;const bye=document.getElementById('hello'),card=bye&&bye.querySelector('.mc'),said=bye&&bye.querySelector('.ht');let chest=null;const LOW=.14;let HIGH=1.72; /* waist to just above the head: nothing below the waist is ever in view */
 function size(){const w=stage.offsetWidth,h=stage.offsetHeight;if(!w||!h)return;R.setSize(w,h,false);C.aspect=w/h;HIGH=LOW+Math.max(1.3,1.12/C.aspect);wide=w>=1000;holoU.uRes.value.set(w*dpr,h*dpr);
  const span=HIGH-LOW,d=span/2/Math.tan(T.MathUtils.degToRad(10));C.position.set(0,(LOW+HIGH)/2,d);C.lookAt(0,(LOW+HIGH)/2,0);C.updateProjectionMatrix()}
 addEventListener('resize',size);size();
 let lk=0,side=1;/* side to side, tied to the sections and not to the length of the page: right beside the headline, left behind the initiatives, right for the road, left again after the big words, middle at the close *//* where he stands and how he is turned depend on the scroll position alone, so every place on the page looks the same going down and going up */
 const TAU=Math.PI*2;let KX=null,KR=null,kAt=-1e9,kM=0,kW=0;const keys=(a,m)=>{const n=performance.now();if(KX&&n-kAt<300&&Math.abs(m-kM)<4&&kW===innerWidth)return;kAt=n;kM=m;kW=innerWidth;
  const v=innerHeight,box=id=>{const q=document.getElementById(id);if(!q||q.offsetParent===null)return null;const r=q.getBoundingClientRect();return{t:r.top+scrollY,h:r.height}},I=box('initiatives'),Rd=box('road'),Hu=box('human'),h0=wide?.17:0,rt=wide?.25:0,X=[],Y=[];
  const put=(L,y,val)=>{const f=clamp(y/m);if(!L.length||f>L[L.length-1][0]+.0005)L.push([f,val])};
  if(!I||!Rd||!Hu||m<=0){ZN=[[0,0]];KX=[[0,h0],[.32,-a],[.64,a],[1,0]];KR=[[0,-.2],[1,TAU+.05]];return}
  const hp=p=>Hu.t-.72*v+p*(Hu.h-.28*v),rs=Rd.t;
  put(X,0,h0);put(X,I.t-.45*v,-a);put(X,Math.max(I.t-.4*v,rs-1.05*v),-a);put(X,rs-.4*v,rt);put(X,hp(.44),rt);put(X,hp(.62),-rt);put(X,hp(1),-rt);put(X,(hp(1)+m)/2,wide?.12:0);put(X,m-1,0);X.push([1.001,0]);
  put(Y,0,.2);put(Y,rs-.4*v,TAU-.26);put(Y,hp(.44),TAU-.26);put(Y,hp(.62),TAU+.26);put(Y,hp(1),TAU+.26);put(Y,m-1,TAU+.04);Y.push([1.001,TAU+.04]);KX=X;KR=Y;
  /* the same gesture at the same pace, but every place starts it from its own fixed moment, whichever way you arrive */
  ZN=[[0,0],[(I.t-.95*v)*.22/m,9.6],[(I.t-.75*v)/m,3],[(rs-.75*v)/m,.2],[hp(.02)/m,11.4],[hp(.53)/m,3],[(hp(1)+.1*v)/m,9.6],[(m-.55*v)/m,18.9]]};
 let ZN=[[0,0]],zone=0,acts=null,on=0;const gesture=(c,dt)=>{if(!sing)return;if(!acts){const b=mixer.clipAction(sing.getClip().clone());b.play();b.setEffectiveWeight(0);acts=[sing,b];sing.setEffectiveWeight(1);turn&&turn.setEffectiveWeight(0)}
  let z=0;for(let i=0;i<ZN.length;i++)if(c>=ZN[i][0]+(i===zone?-.004:i===zone+1?.004:0))z=i;
  if(z!==zone){zone=z;on^=1;acts[on].time=(ZN[z]||ZN[0])[1]}
  acts.forEach((a,i)=>{const w=a.getEffectiveWeight();a.enabled=true;a.setEffectiveWeight(Math.max(0,Math.min(1,w+(i===on?1:-1)*dt/.55)))});window.__ZN=zone};const PV=new T.Vector3(); /* lk: people on the left are linked to him, so he stays on the right and faces them */
 let mx=0,my=0,tx=0,ty=0,rev=reduce?1:0,last=performance.now(),snap=false;
 addEventListener('pointermove',e=>{tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1},{passive:true});
 stage.classList.add('on');
 (function frame(now){const real=Math.max(0,(now||last)-last)/1000,dt=Math.min(.05,real);last=now||last;
  {const on=!!(nest&&can&&nest.offsetParent);if(on!==H){H=on;maj.visible=on;stage.classList.toggle('held',on);if(on)nest.append(stage);else home.insertBefore(stage,after);size();snap=false;dip=null;cp=0;rev=reduce?1:0}}
  mx+=(tx-mx)*.06;my+=(ty-my)*.06;const m=document.documentElement.scrollHeight-innerHeight,p=H?0:m>0?clamp(scrollY/m):0;
  rev=Math.min(1,rev+dt/1.6);holoU.uReveal.value=1-Math.pow(1-rev,3);holoU.uTime.value=reduce?4:now/1000;holoU.uOpacity.value=1;
  /* the scroll path of the 3D brain on humanticdigital.sa/experience: over to the left at a third of the page, across to the
     right at two thirds, then settling in the middle, with one slow turn along the way and a slight nod. He starts on the
     right, beside the headline, and ends facing you. Same easing constants as the original. */
  const q=snap&&!reduce,sm=q?1-Math.exp(-4.5*real):1,kx=q?1-Math.exp(-3.2*real):1,t=now/1000;snap=true;cp=lerp(cp,p,sm);
  const a=wide?.245:.13,X=(HIGH-LOW)*C.aspect,ro=holder.rotation;
  keys(a,m);px=lerp(px,(reduce?(wide?.17:0):key(KX,cp))*X,kx);if(H)px=X*(wide?.07:.02);holder.position.x=px;window.__BX=px/X;
  ro.y=reduce?.1:key(KR,cp)+Math.sin(t*.3)*.08+mx*.1;window.__RY=ro.y;ro.x=reduce?0:Math.sin(t*.15)*.06+cp*.06+my*.03;ro.z=0;if(H){ro.y=(reduce?0:Math.sin(t*.3)*.04+mx*.05)-.02;ro.x=0}
  if(!reduce)gesture(cp,real);else if(turn)turn.setEffectiveWeight(0);
  if(!reduce||!frame.done){mixer.update(reduce?.6:H?dt*.4:dt);frame.done=1}
  {const q=bye&&bye.offsetParent!==null?bye.getBoundingClientRect():null;endT=q&&q.height?ss(.12,.8,(innerHeight-q.top)/Math.min(q.height,innerHeight)):0;end=reduce?endT:lerp(end,endT,1-Math.exp(-3.4*real))}
  holder.updateMatrixWorld(true);hold(t);
  {const f=(t*(.85+.25*cp))%1,b=Math.exp(-Math.pow((f-.18)/.07,2))+.45*Math.exp(-Math.pow((f-.42)/.08,2)),g=ss(.02,.3,cp);beat.scale.y=reduce?1:lerp(.8,.9,g)+b*lerp(.22,.4,g);holoU.uBeat.value=reduce?0:b;prop.scale.setScalar(.6*(reduce?1:1+b*lerp(.03,.07,g)))}
  /* keep the lower edge on the waist even when he bends */
  holder.updateMatrixWorld(true);const e=reduce?1:1-Math.exp(-4*real);
  if(hips){hips.getWorldPosition(v);dip=dip===null?v.y:lerp(dip,v.y,e);const span=HIGH-LOW;window.__SPAN=span;window.__K=.686*span-.5;
   /* at the closing section the top edge of the card meets his chest, just under the pulse, whatever the screen */
   let sp=span,top=HIGH;if(H){sp=Math.max(1.38,(wide?1.12:1.1)/C.aspect);top=LOW+sp}if(end>.001&&card){const S0=stage.getBoundingClientRect(),h=S0.height||1,fc=Math.min(.86,Math.max(.4,(card.getBoundingClientRect().top-S0.top)/h)),fh=wide?.1:Math.min(fc-.3,Math.max(.1,(said.getBoundingClientRect().bottom-S0.top)/h+.015));
    chest=chest===null?prop.position.y:lerp(chest,prop.position.y,reduce?1:1-Math.exp(-1.6*real));const cy0=chest-.085,z=Math.min(span*1.25,Math.max(.95,(1.47-cy0)/(fc-fh)));sp=lerp(span,z,end);top=lerp(HIGH,cy0+fc*z,end)}
   const cy=top+(wide||H?0:low()*(1-ss(0,.1,cp))*(1-end))-sp/2+(dip-.06)*(1-end);C.position.y=cy;C.position.z=sp/2/Math.tan(T.MathUtils.degToRad(10));C.lookAt(0,cy,0)}
  if(window.HUMAN_LINK){C.updateMatrixWorld();prop.getWorldPosition(PV).project(C);const q=stage.getBoundingClientRect();window.BOT_CHEST=[q.left+(PV.x+1)/2*q.width,q.top+(1-PV.y)/2*q.height]}
  if(!document.documentElement.classList.contains('solo'))R.render(S,C);requestAnimationFrame(frame)})(last);
}
/* on phones he starts just under the hero button, however long the text above it is */
let lowAt=0,lowV=.5;const low=()=>{if(performance.now()-lowAt>400){lowAt=performance.now();const c=document.querySelector('.hero h1'),st=document.getElementById('bot');if(c&&c.offsetParent&&st){const r=st.getBoundingClientRect(),f=(c.getBoundingClientRect().bottom+scrollY-r.top)/(r.height||1);lowV=Math.max(-.46,Math.min(1,(f+.03-1)*window.__SPAN+1.165))/* the top of his head sits just under the headline, on any phone */}}return lowV};
const go=()=>start().catch(fail);document.readyState==='complete'?go():addEventListener('load',go);

})();
