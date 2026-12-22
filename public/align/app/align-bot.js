/* Align · the bot as the main character, and line icons in place of the glossy 3D set.
   The bot is the same see-through teal robot as on the Align-AI page (humanticdigital.sa/Align-AI),
   loaded from this site only. He sits in the Overview hero, and on other pages he waits in the side bar.
   If the device can't draw 3D, the page simply shows without him. */
(function () {
  /* ---- line icons (no icon boxes, no gradients) ---- */
  function useLineIcons() {
    try {
      if (typeof HA_IC === 'object') { HA_IC.clock = HA_IC.clock || '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'; HA_IC.flag = HA_IC.flag || '<path d="M4 22V4"/><path d="M4 4h12l-2 4 2 4H4"/>'; }
      if (typeof _haIcLine === 'function') window.haIc = haIc = _haIcLine;
      document.querySelectorAll('i[data-ic]').forEach(function (el) { el.innerHTML = ''; });
      if (typeof haFillIcons === 'function') haFillIcons();
      if (typeof renderAll === 'function') renderAll();
      var pn = ['reset', 'target', 'hourglass', 'alert', 'gauge', 'sparkles'];
      document.querySelectorAll('.pillar .ic').forEach(function (el, i) { if (pn[i]) el.innerHTML = haIc(pn[i]); });
      document.querySelectorAll('.navitem[data-nav="ops"] span').forEach(function (el) { el.innerHTML = haIc('settings'); });
    } catch (e) {}
    var top = { menuBtn: 'menu', quickAdd: 'plus', exportBtn: 'download', importBtn: 'upload' };
    Object.keys(top).forEach(function (id) { var b = document.getElementById(id); if (b && typeof haIc === 'function') b.innerHTML = haIc(top[id]); });
    var bell = document.querySelector('.topbar .iconbtn[data-nav="notifications"]');
    if (bell && typeof haIc === 'function') { var badge = bell.querySelector('.badge'); bell.innerHTML = haIc('bell'); if (badge) bell.appendChild(badge); }
    var s = document.querySelector('.top-search span'); if (s && typeof haIc === 'function' && haIc('search')) s.innerHTML = haIc('search');
  }
  useLineIcons();

  /* ---- the bot ---- */
  var hero = document.querySelector('#view-overview .hero');
  var side = document.getElementById('sidebar');
  if (!hero || !side) return;
  var stage = document.createElement('div'); stage.className = 'align-bot'; stage.setAttribute('aria-hidden', 'true');
  hero.appendChild(stage);
  var dock = document.createElement('div'); dock.className = 'bot-dock'; dock.setAttribute('aria-hidden', 'true');
  dock.innerHTML = '<span class="bot-dock-label">Align</span>';
  var prof = document.getElementById('profileBox');
  if (prof && prof.nextSibling) side.insertBefore(dock, prof.nextSibling); else side.prepend(dock);

  var gone = false;
  function place() {
    if (gone) return;
    var onOverview = document.getElementById('view-overview').classList.contains('active');
    var wide = matchMedia('(min-width: 761px)').matches;
    var home = onOverview || !wide ? hero : dock;
    if (stage.parentNode !== home) home.appendChild(stage);
    dock.classList.toggle('on', !onOverview && wide && stage.classList.contains('on'));
  }
  new MutationObserver(place).observe(document.getElementById('view-overview'), { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', place);

  function canDraw3D() {
    try { var c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
  }
  var ME = (document.currentScript && document.currentScript.src) || location.href;
  var BASE = new URL('../../Align-AI/bot/', ME).href;   /* works on the site and on a preview copy */
  var FILES = ['three.min.js', 'fflate.min.js', 'FBXLoader.js', 'xbot-model.js', 'ybot-moves.js', 'ybot-moves2.js', 'ybot-moves3.js', 'ybot-moves5.js', 'ybot.js'];
  function load(i) {
    if (i >= FILES.length) return Promise.resolve();
    return new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = BASE + FILES[i]; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    }).then(function () { return load(i + 1); });
  }
  function start() {
    if (!canDraw3D()) { gone = true; stage.remove(); dock.remove(); return; }
    load(0).then(function () {
      if (!window.YBot) throw new Error('no bot');
      return window.YBot.mount(stage, { sit: true, items: false });
    }).then(function () { stage.classList.add('on'); place(); })
      .catch(function () { gone = true; stage.remove(); dock.remove(); });
  }
  if (document.readyState === 'complete') setTimeout(start, 300); else addEventListener('load', function () { setTimeout(start, 300); });
})();
