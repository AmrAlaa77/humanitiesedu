/* the whitish spill on the Chaos banner, and the floating trophy on "Proven delivery" */
(()=>{const st=document.createElement('style');st.textContent="#chaos{position:relative}#chaos::before{content:\"\";position:absolute;top:0;left:var(--tx,80%);width:170px;height:102px;transform:translateX(-50%) scaleY(0);transform-origin:top;opacity:0;pointer-events:none;background:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 120' preserveAspectRatio='none'%3E%3Cpath fill='%23effffd' d='M20 0H178C186 14 160 16 158 30C156 46 172 52 170 66C168 80 150 80 149 66C148 50 140 38 122 40C104 42 110 70 108 92C106 116 82 116 82 92C82 70 84 40 66 36C52 34 56 52 44 54C32 54 36 32 30 22C24 14 12 10 20 0Z'/%3E%3Ccircle fill='%23effffd' cx='136' cy='100' r='7'/%3E%3Ccircle fill='%23effffd' cx='52' cy='78' r='5'/%3E%3C/svg%3E\") top/100% 100% no-repeat;transition:opacity .4s,transform .4s}\n#chaos.spill::before{opacity:.55;transform:translateX(-50%) scaleY(1);transition:opacity .6s 2.1s,transform 2.4s 2.1s cubic-bezier(.2,.7,.3,1)}\n";document.head.appendChild(st);})();
(function(){
 const st=document.createElement('style');st.textContent=".pdc{position:relative}.pd-cup{position:absolute;top:30px;inset-inline-end:64px;width:160px;pointer-events:none;animation:pdfloat 3.6s ease-in-out infinite;filter:drop-shadow(0 0 10px rgba(110,240,232,.55))}@keyframes pdfloat{0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-14px) rotate(4deg)}}@media(max-width:760px){.pd-cup{position:static;display:block;width:108px;margin:0 auto 10px}}@media(prefers-reduced-motion:reduce){.pd-cup{animation:none}}";document.head.appendChild(st);
 const svg='<svg class="pd-cup" viewBox="0 0 200 210" aria-hidden="true"><defs><linearGradient id="pdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8ffcf7" stop-opacity=".72"/><stop offset=".55" stop-color="#4fdcd4" stop-opacity=".5"/><stop offset="1" stop-color="#22b8b0" stop-opacity=".62"/></linearGradient><pattern id="pdd" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.25" fill="#fff" fill-opacity=".75"/></pattern><path id="pdh" d="M58 40C20 34 22 100 72 108l4-14C46 88 40 52 60 55zM142 40c38-6 36 60-14 68l-4-14c30-6 36-42 16-39z"/><path id="pdb" d="M55 26h90v40c0 36-20 60-45 60S55 102 55 66zM91 124h18l4 34H87zM70 158h60l8 20H62zM52 178h96v18H52z"/></defs><g fill="url(#pdg)" stroke="#7ff7f2" stroke-width="2" stroke-opacity=".8" stroke-linejoin="round"><use href="#pdh"/><use href="#pdb"/></g><g fill="url(#pdd)"><use href="#pdh"/><use href="#pdb"/></g><path d="M100 48l8 17 18 2-13 12 4 18-17-9-17 9 4-18-13-12 18-2z" fill="#fff" opacity=".75"/><path d="M68 36v32c0 18 6 30 14 38" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/></svg>';
 const put=()=>{const c=document.querySelector('.pdc');if(c&&!c.querySelector('.pd-cup'))c.insertAdjacentHTML('afterbegin',svg)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();
/* hero: the clutter line under Align-AI, and a 5-second hold on opening */
(function(){
 const st=document.createElement('style');st.textContent=".hero .clutter{position:relative;z-index:3;max-width:min(400px,36vw);margin-top:18px;font:600 clamp(1.3rem,2.1vw,1.9rem)/1.45 var(--disp);color:var(--teal-d);text-align:start}@media(max-width:760px){.hero .clutter{max-width:100%;font-size:1.2rem}}";document.head.appendChild(st);
 const put=()=>{const h=document.querySelector('.hero h1');if(!h||h.parentNode.querySelector('.clutter'))return;const p=document.createElement('p');p.className='clutter';p.textContent=document.documentElement.lang==='ar'?'كل هالمهام اللي تدور في راسك؟ مجرد ما تشوفها هنا تحس بالضغط. خلنا نرتبها، والعلم عنده الطريقة.':'All those tasks swirling in your head? Just watching them here can feel overwhelming. Let’s sort it out: science has a way.';h.after(p)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
 /* the visitor sees the whole load of clutter first: the page holds still for 5 seconds on opening */
 if(!location.hash&&scrollY<10){const keys=[' ','ArrowDown','PageDown','End'],stop=e=>{if(e.type!=='keydown'||keys.includes(e.key))e.preventDefault()},top=()=>{if(scrollY>0)scrollTo({top:0,behavior:'instant'})},ev=['wheel','touchmove','keydown'];
  ev.forEach(n=>addEventListener(n,stop,{passive:false,capture:true}));addEventListener('scroll',top);
  setTimeout(()=>{ev.forEach(n=>removeEventListener(n,stop,{capture:true}));removeEventListener('scroll',top)},5000)}
})();
/* the funding line under Eligibility and funding */
(function(){
 const put=()=>{const h=[...document.querySelectorAll('main section h2')].find(x=>/Eligibility|الأهلية|التأهل|الاستحقاق|التمويل/.test(x.textContent));if(!h||h.parentNode.querySelector('.fundline'))return;const p=document.createElement('p');p.className='fundline';p.style.cssText='margin:6px 0 18px;font:600 1.25rem/1.5 var(--disp);color:var(--teal-d)';
  p.textContent=document.documentElement.lang==='ar'?'احجز مقعدك. تمويل الشهادة ساري حتى ٢٧ ديسمبر. سجّل الحين وادفع بعدين.':'Check your seat is covered. Certificate funding is valid until 27 December. Register now, pay later.';h.after(p)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();
/* a catchy line under every section title */
(function(){
 const L=[['When pressure rises, old habits win.','لما يزيد الضغط، تغلب العادات القديمة.'],
  ['A system you use on Monday, not notes you file away.','نظام تستخدمه من يوم الأحد، مو ملاحظات تنحفظ في الدرج.'],
  ['Tested where the stakes are high.','مجرّب في مؤسسات ما تحتمل الغلط.'],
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
/* the two overview paragraphs: one left, one right, each under a title with a + */
(function(){
 const st=document.createElement('style');st.textContent=".smart{margin-top:18px;border-top:1px solid var(--line);padding-top:12px}.smart summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:12px;font:600 1.3rem/1.4 var(--disp);color:var(--teal-d)}.smart summary::-webkit-details-marker{display:none}.smart summary::after{content:'+';font:400 1.8rem/1 var(--body);color:var(--teal)}.smart[open] summary::after{content:'\\2212'}.smart p{margin-top:10px}";document.head.appendChild(st);
 const put=()=>{const split=[...document.querySelectorAll('.split')].find(s=>s.querySelector('.copy')&&/C-suite|مجالس إدارة/.test(s.textContent));if(!split||split.querySelector('.smart'))return;
  const right=split.querySelector(':scope > .copy'),left=right&&right.previousElementSibling,ps=[...right.querySelectorAll(':scope > p')],i=ps.findIndex(p=>/C-suite|مجالس إدارة/.test(p.textContent));if(!left||i<0||!ps[i+1])return;
  const ar=document.documentElement.lang==='ar',make=(t,p)=>{const d=document.createElement('details');d.className='smart';const s=document.createElement('summary');s.textContent=t;d.append(s,p);return d};
  /* left: the "Professionals leave workshops" paragraph follows "This is not another..." ; right: the tutors line with its +, straight under the best-practices paragraph, then the root causes */
  const tp=ps[i],full=tp.textContent,cut=full.indexOf(ar?'،':',');
  const head=full.slice(0,cut);tp.textContent=full.slice(cut+1).trim();
  const n=left.lastElementChild;if(n&&n.tagName==='P'){const nt=n.textContent,j=nt.indexOf('.');if(j>0&&j<nt.length-2){n.textContent=nt.slice(j+1).trim();left.append(make(nt.slice(0,j),n))}}
  if(ps[i-1]&&i>0){const w=ps[i-1],wt=w.textContent,c=wt.indexOf(ar?'،':'.');w.textContent=wt.slice(c+1).trim();left.append(make(wt.slice(0,c),w))}
  ps[0].after(make(head,tp));
  const rp=ps[i+1],rt=rp.textContent,k=ar?'،':',',c2=rt.indexOf(k,rt.indexOf(k)+1),line=rt.slice(0,c2);rp.textContent=rt.slice(c2+1).trim();
  right.append(make(line,rp))};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();

/* "You leave with": each card shows two lines, + opens the rest */
(()=>{const st=document.createElement('style');st.textContent=".leave li .cl{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin:0}.leave li.open .cl{display:block}.leave li .more{border:0;background:none;padding:2px 0 0;font:400 1.7rem/1 var(--disp);color:var(--teal-d);cursor:pointer}";document.head.append(st);
 const fit=()=>document.querySelectorAll('.leave li').forEach(li=>{let p=li.querySelector('.cl'),m=li.querySelector('.more');
  if(!p){const b=li.querySelector('b');if(!b)return;p=document.createElement('p');p.className='cl';while(b.nextSibling)p.append(b.nextSibling);
   m=document.createElement('button');m.type='button';m.className='more';m.textContent='+';m.setAttribute('aria-expanded','false');
   m.onclick=()=>{const o=li.classList.toggle('open');m.textContent=o?'−':'+';m.setAttribute('aria-expanded',o)};li.append(p,m)}
  if(!li.classList.contains('open'))m.hidden=p.scrollHeight<=p.clientHeight+2});
 fit();addEventListener('resize',fit);if(document.fonts)document.fonts.ready.then(fit);new MutationObserver(()=>requestAnimationFrame(fit)).observe(document.body,{childList:true,subtree:true});
})();

/* Arabic view: names and board labels that were still in English */
(()=>{const T={"King Salman Hospital":"مستشفى الملك سلمان","King Abdulaziz Medical City":"مدينة الملك عبدالعزيز الطبية","King Saud bin Abdulaziz University for Health Sciences (KSAU-HS)":"جامعة الملك سعود بن عبدالعزيز للعلوم الصحية","Ministry of National Guard Health Affairs":"الشؤون الصحية بوزارة الحرس الوطني","Jamjoom Health":"مجموعة جمجوم الصحية","Saudi Aramco":"أرامكو السعودية","Umm Al Qura Construction & Development":"شركة أم القرى للتنمية والإعمار","Maaden":"معادن","Microsoft":"مايكروسوفت","Royal Commission for AlUla (RCU)":"الهيئة الملكية لمحافظة العلا","Abdul Latif Jameel":"عبداللطيف جميل",
 "Search tasks, people, threads":"ابحث في المهام والأشخاص والمحادثات","Overview & Align AI":"نظرة عامة و Align AI","Team Board":"لوحة الفريق","Follow-Through":"المتابعة","Waiting For":"بانتظار الرد","Objectives":"الأهداف","Productivity Index":"مؤشر الإنتاجية"};
 const run=()=>{const ar=document.documentElement.lang==='ar',w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(ar){const k=n.textContent.trim();if(Object.prototype.hasOwnProperty.call(T,k)){n._en=n.textContent;n.textContent=n.textContent.replace(k,()=>T[k])}}else if(n._en){n.textContent=n._en;n._en=null}}};
 let q=false;const later=()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;run()})};
 run();new MutationObserver(later).observe(document.body,{childList:true,subtree:true});new MutationObserver(later).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();

/* tagline under the Align-AI title */
(()=>{const st=document.createElement('style');st.textContent=".hero .tagline{font-size:clamp(1.5rem,2.6vw,2.1rem);font-weight:600;line-height:1.35;color:var(--teal-d);margin:6px 0 14px}html[lang=ar] .hero .tagline{font-size:clamp(1.9rem,3.4vw,2.8rem);font-weight:700}";document.head.append(st);
 const put=()=>{const h=document.querySelector('.hero h1');if(!h)return;const t=document.documentElement.lang==='ar'?'تواصل. نظّم. قُد. بذكاء.':'Organise. Connect. Lead. With Intelligence.';let p=h.parentNode.querySelector('.tagline');
  if(!p){p=document.createElement('p');p.className='tagline';h.after(p)}if(p.textContent!==t)p.textContent=t};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});new MutationObserver(put).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();

/* two columns mirror each other: a paragraph then two + rows, the rows on the same lines */
(()=>{const st=document.createElement('style');st.textContent="@media (min-width:861px){.split .smart summary{min-height:2.8em}}";document.head.append(st);
 const fit=()=>{const s=[...document.querySelectorAll('.split')].find(x=>x.querySelector('.smart'));if(!s)return;const c=[...s.children].filter(k=>k.querySelector('.smart'));if(c.length!==2)return;
  const a=c[0].querySelector('.smart'),b=c[1].querySelector('.smart');a.style.marginTop=b.style.marginTop='';const h=[a,b].map(x=>x.querySelector('summary'));h.forEach(x=>x.style.minHeight='');if(innerWidth<861)return;const m=Math.max(...h.map(x=>x.offsetHeight));h.forEach(x=>x.style.minHeight=m+'px');
  const d=a.getBoundingClientRect().top-b.getBoundingClientRect().top,low=d>0?b:a;if(Math.abs(d)>1)low.style.marginTop=(parseFloat(getComputedStyle(low).marginTop)+Math.abs(d))+'px'};
 let q=false;const later=()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;fit()})};
 later();addEventListener('resize',later);if(document.fonts)document.fonts.ready.then(later);new MutationObserver(later).observe(document.body,{childList:true,subtree:true});new MutationObserver(later).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});setTimeout(later,1500);
})();

/* the Align-AI title carries the same passing light as the pulse in the logo */
(()=>{const st=document.createElement('style');st.textContent="@keyframes aipulse{0%{background-position:250% 0,0 0}75%,100%{background-position:-150% 0,0 0}}.hero h1{background:linear-gradient(100deg,transparent 34%,#8fdcd6 44%,#f0ffff 50%,#8fdcd6 56%,transparent 66%) -150% 0/250% 100% no-repeat,linear-gradient(90deg,#12a79f,#4bbcb4) 0 0/100% 100% no-repeat;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;padding-bottom:.14em;margin-bottom:-.14em;width:fit-content;background-position:250% 0,0 0;animation:aipulse 10s ease-in-out infinite;direction:ltr}@media (prefers-reduced-motion:reduce){.hero h1{animation:none}}";document.head.append(st)})();

/* the line under the title is in the same teal as Align-AI */
(()=>{const st=document.createElement("style");st.textContent="html body .hero .tagline{color:#12a79f}";document.head.append(st)})();

/* the stain keeps creeping down the card, past where the falling tea stops, while the cup pours */
(()=>{const st=document.createElement("style");st.textContent="html body #chaos::before{height:220px}html body #chaos.spill::before{transition:opacity .6s 2.1s,transform 4.8s 2.1s cubic-bezier(.25,.6,.35,1)}";document.head.append(st)})();

/* "Why Align-AI?" title above the first tap-to-open row of the overview */
(function(){
 const st=document.createElement('style');st.textContent=".why-ttl{margin-top:26px;font:600 clamp(1.45rem,2.4vw,1.8rem)/1.3 var(--disp);color:var(--teal-d)}.why-ttl+.smart{margin-top:10px}";document.head.appendChild(st);
 const put=()=>{const d=document.querySelector('#overview .split .smart');if(!d)return;const ar=document.documentElement.lang==='ar',txt=ar?'ليش Align-AI؟':'Why Align-AI?';const p=d.previousElementSibling;if(p&&p.classList.contains('why-ttl')){if(p.textContent!==txt)p.textContent=txt;return}const h=document.createElement('h3');h.className='why-ttl';h.textContent=txt;d.before(h)};
 put();new MutationObserver(put).observe(document.body,{childList:true,subtree:true});
})();
