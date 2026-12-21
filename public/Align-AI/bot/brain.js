/* a rotating 3D brain network inside the "Proven delivery" card, and the whitish spill on the Chaos banner */
(function(){
 const st=document.createElement('style');st.textContent=".pdc{position:relative}.pd-brain{position:absolute;top:18px;inset-inline-end:28px;width:280px;height:250px;pointer-events:none}@media(max-width:900px){.pd-brain{position:static;display:block;width:220px;height:190px;margin:0 auto 8px}}\n#chaos{position:relative}#chaos::before{content:\"\";position:absolute;top:0;left:var(--tx,80%);width:170px;height:102px;transform:translateX(-50%) scaleY(0);transform-origin:top;opacity:0;pointer-events:none;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 120'%3E%3Cpath fill='%23effffd' d='M20 0H178C186 14 160 16 158 30C156 46 172 52 170 66C168 80 150 80 149 66C148 50 140 38 122 40C104 42 110 70 108 92C106 116 82 116 82 92C82 70 84 40 66 36C52 34 56 52 44 54C32 54 36 32 30 22C24 14 12 10 20 0Z'/%3E%3Ccircle fill='%23effffd' cx='136' cy='100' r='7'/%3E%3Ccircle fill='%23effffd' cx='52' cy='78' r='5'/%3E%3C/svg%3E\") top/100% 100% no-repeat;transition:opacity .4s,transform .4s}\n#chaos.spill::before{opacity:.55;transform:translateX(-50%) scaleY(1);transition:opacity .6s 2.1s,transform 2.4s 2.1s cubic-bezier(.2,.7,.3,1)}\n";document.head.appendChild(st);
 let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const pts=[];
 /* two hemispheres with a groove between them, a little flatter underneath, then the stem */
 for(let n=0;n<40000&&pts.length<190;n++){let x=rnd()*2-1,y=rnd()*2-1,z=rnd()*2-1;const d=Math.hypot(x,y,z);if(d>1||d<.1)continue;const s=(.86+rnd()*.14)/d;x*=s;y*=s;z*=s;
  if(Math.abs(x)<.1&&y<.3)continue;if(y>.55)y=.55+(y-.55)*.35;const p=[x*.72,y*.72,z];if(pts.every(q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])>.14))pts.push(p)}
 for(let i=0;i<11;i++){const u=i/10;pts.push([(rnd()-.5)*.14,.42+u*.6,-.2+u*.1+(rnd()-.5)*.14])}
 const lines=[],seen=new Set();pts.forEach((p,i)=>pts.map((q,j)=>[Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]),j]).filter(a=>a[1]!==i).sort((a,b)=>a[0]-b[0]).slice(0,3).forEach(([,j])=>{const k=Math.min(i,j)+'-'+Math.max(i,j);if(!seen.has(k)){seen.add(k);lines.push([i,j])}}));
 const cols=['11,111,115','18,167,159','53,196,186','134,222,214'],still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const put=()=>{const c=document.querySelector('.pdc');if(c&&!c.querySelector('.pd-brain')){const v=document.createElement('canvas');v.className='pd-brain';v.setAttribute('aria-hidden','true');c.insertBefore(v,c.firstChild)}};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
 const draw=t=>{requestAnimationFrame(draw);const v=document.querySelector('.pd-brain');if(!v)return;const r=v.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight||!r.width)return;
  const k=Math.min(2,devicePixelRatio||1),W=Math.round(r.width*k),H=Math.round(r.height*k);if(v.width!==W||v.height!==H){v.width=W;v.height=H}
  const g=v.getContext('2d');g.clearRect(0,0,W,H);const a=still?1.2:t*.0006,ca=Math.cos(a),sa=Math.sin(a),R=Math.min(W/2.3,H/2.05);
  const q=pts.map(p=>{const x=p[0]*ca+p[2]*sa,z=p[2]*ca-p[0]*sa,f=3.2/(3.2-z);return [W/2+x*R*f,H*.44+p[1]*R*f,z,f]});
  g.lineWidth=k*.7;for(const [i,j] of lines){g.strokeStyle='rgba(18,167,159,'+(.12+.2*(q[i][2]+q[j][2]+2)/4).toFixed(2)+')';g.beginPath();g.moveTo(q[i][0],q[i][1]);g.lineTo(q[j][0],q[j][1]);g.stroke()}
  q.map((p,i)=>i).sort((i,j)=>q[i][2]-q[j][2]).forEach(i=>{const p=q[i];g.fillStyle='rgba('+cols[i%4]+','+(.35+.6*(p[2]+1)/2).toFixed(2)+')';g.beginPath();g.arc(p[0],p[1],k*(i%11===0?4.6:2+(i%3)*.6)*p[3]*.9,0,7);g.fill()})};
 requestAnimationFrame(draw);
})();
