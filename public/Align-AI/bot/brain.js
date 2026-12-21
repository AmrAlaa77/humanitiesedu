/* the whitish spill on the Chaos banner, and the floating trophy on "Proven delivery" */
(()=>{const st=document.createElement('style');st.textContent="#chaos{position:relative}#chaos::before{content:\"\";position:absolute;top:0;left:var(--tx,80%);width:170px;height:102px;transform:translateX(-50%) scaleY(0);transform-origin:top;opacity:0;pointer-events:none;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 120'%3E%3Cpath fill='%23effffd' d='M20 0H178C186 14 160 16 158 30C156 46 172 52 170 66C168 80 150 80 149 66C148 50 140 38 122 40C104 42 110 70 108 92C106 116 82 116 82 92C82 70 84 40 66 36C52 34 56 52 44 54C32 54 36 32 30 22C24 14 12 10 20 0Z'/%3E%3Ccircle fill='%23effffd' cx='136' cy='100' r='7'/%3E%3Ccircle fill='%23effffd' cx='52' cy='78' r='5'/%3E%3C/svg%3E\") top/100% 100% no-repeat;transition:opacity .4s,transform .4s}\n#chaos.spill::before{opacity:.55;transform:translateX(-50%) scaleY(1);transition:opacity .6s 2.1s,transform 2.4s 2.1s cubic-bezier(.2,.7,.3,1)}\n";document.head.appendChild(st);})();
(function(){
 const st=document.createElement('style');st.textContent=".pdc{position:relative}.pd-cup{position:absolute;top:30px;inset-inline-end:64px;width:160px;pointer-events:none;animation:pdfloat 3.6s ease-in-out infinite;filter:drop-shadow(0 12px 14px rgba(11,125,120,.25))}@keyframes pdfloat{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-14px) rotate(4deg)}}@media(max-width:760px){.pd-cup{position:static;display:block;width:108px;margin:0 auto 10px}}@media(prefers-reduced-motion:reduce){.pd-cup{animation:none}}";document.head.appendChild(st);
 const svg='<svg class="pd-cup" viewBox="0 0 200 210" aria-hidden="true"><defs><linearGradient id="pdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ff0ea" stop-opacity=".92"/><stop offset="1" stop-color="#139c95" stop-opacity=".85"/></linearGradient></defs><g fill="url(#pdg)" stroke="#0b7d78" stroke-width="3" stroke-linejoin="round"><path d="M58 40C20 34 22 100 72 108l4-14C46 88 40 52 60 55z"/><path d="M142 40c38-6 36 60-14 68l-4-14c30-6 36-42 16-39z"/><path d="M55 26h90v40c0 36-20 60-45 60S55 102 55 66z"/><path d="M91 124h18l4 34H87z"/><path d="M70 158h60l8 20H62z"/><rect x="52" y="178" width="96" height="18" rx="5"/></g><path d="M100 48l8 17 18 2-13 12 4 18-17-9-17 9 4-18-13-12 18-2z" fill="#fff" opacity=".95"/><path d="M68 36v32c0 18 6 30 14 38" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/></svg>';
 const put=()=>{const c=document.querySelector('.pdc');if(c&&!c.querySelector('.pd-cup'))c.insertAdjacentHTML('afterbegin',svg)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();
/* hero: the clutter line under Align-AI, and a 5-second hold on opening */
(function(){
 const st=document.createElement('style');st.textContent=".hero .clutter{position:relative;z-index:3;max-width:min(400px,36vw);margin-top:18px;font:600 clamp(1.3rem,2.1vw,1.9rem)/1.45 var(--disp);color:var(--teal-d);text-align:start}@media(max-width:760px){.hero .clutter{max-width:100%;font-size:1.2rem}}";document.head.appendChild(st);
 const put=()=>{const h=document.querySelector('.hero h1');if(!h||h.parentNode.querySelector('.clutter'))return;const p=document.createElement('p');p.className='clutter';p.textContent=document.documentElement.lang==='ar'?'كل هالمهام اللي تدور في راسك؟ مجرد ما تشوفها تحس بالضغط. خلنا نرتبها، والعلم عنده الطريقة.':'All those tasks swirling in your head? Just watching them can feel overwhelming. Let’s sort it out: science has a way.';h.after(p)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
 /* the visitor sees the whole load of clutter first: the page holds still for 5 seconds on opening */
 if(!location.hash&&scrollY<10){const keys=[' ','ArrowDown','PageDown','End'],stop=e=>{if(e.type!=='keydown'||keys.includes(e.key))e.preventDefault()},top=()=>{if(scrollY>0)scrollTo({top:0,behavior:'instant'})},ev=['wheel','touchmove','keydown'];
  ev.forEach(n=>addEventListener(n,stop,{passive:false,capture:true}));addEventListener('scroll',top);
  setTimeout(()=>{ev.forEach(n=>removeEventListener(n,stop,{capture:true}));removeEventListener('scroll',top)},5000)}
})();
/* the funding line under Eligibility and funding */
(function(){
 const put=()=>{const h=[...document.querySelectorAll('main section h2')].find(x=>/Eligibility|الأهلية|التأهل|الاستحقاق|التمويل/.test(x.textContent));if(!h||h.parentNode.querySelector('.fundline'))return;const p=document.createElement('p');p.className='fundline';p.style.cssText='margin:6px 0 18px;font:600 1.25rem/1.5 var(--disp);color:var(--teal-d)';
  p.textContent=document.documentElement.lang==='ar'?'تأكد إن مقعدك مشمول. تمويل الشهادات ساري حتى ٢٧ ديسمبر.':'Check your seat is covered. Certificate funding is valid until 27 December.';h.after(p)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();
/* a catchy line under every section title */
(function(){
 const L=[['When pressure rises, old habits win.','لما يزيد الضغط، تغلب العادات القديمة.'],
  ['A system you use on Monday, not notes you file away.','نظام تستخدمه من يوم الأحد، مو ملاحظات تنحفظ في الدرج.'],
  ['Tested where the stakes are high.','مجرّب في أماكن ما تحتمل الغلط.'],
  ['One live view, so nothing waits unseen.','شاشة وحدة لحظية، وما يبقى شي ينتظر بدون ما أحد يشوفه.'],
  ['If it matters, it has an owner.','إذا كان مهم، له مسؤول.'],
  ['From noise to done, one loop at a time.','من الزحمة إلى الإنجاز، حلقة ورا حلقة.'],
  ['What is really holding you back?','وش اللي يعطّلك فعلًا؟'],
  ['Don’t just hear it. Practise it.','لا تكتفي تسمعها، طبّقها.'],
  ['Every module leaves you with something real.','كل وحدة تطلع منها بشي ملموس.']];
 const put=()=>{const hs=[...document.querySelectorAll('main section h2')];if(hs.length<10)return;const ar=document.documentElement.lang==='ar';
  L.forEach((t,i)=>{const h=hs[i];if(h.parentNode.querySelector(':scope > .hookline'))return;const p=document.createElement('p');p.className='hookline';const cs=getComputedStyle(h);
   p.style.cssText='margin:4px 0 16px;font:600 1.25rem/1.5 var(--disp);font-style:italic;color:'+(h.closest('.ahx')?'#a8f3ee':'var(--teal-d)')+';text-align:'+cs.textAlign;p.textContent=t[ar?1:0];h.after(p)})};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();
