/* Align on this device (added 2026-12-25 on the user's ask).
   - Install on a phone or laptop and open it without the internet.
   - Start your own empty board in place of the sample data.
   - Copy a task for your own coach chat, with names taken out.
   - Backup reminders, because the board lives only on this device.
   Nothing here sends data anywhere. Everything stays in this device's browser storage. */
(function () {
  'use strict';
  var OWN = 'HA_ownBoard', LAST_BACKUP = 'HA_lastBackup', SNOOZE = 'HA_backupSnooze', HIDE_SAMPLE = 'HA_hideSampleNote';
  var ls = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var $ = function (id) { return document.getElementById(id); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var say = function (s) { if (typeof toast === 'function') toast(s); };
  var isOwn = function () { return ls.get(OWN) === '1'; };
  var standalone = function () {
    if (window.ALIGN_DEVICE_PREVIEW === true) return true;
    return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  };
  /* In the Claude page preview there is nothing to install, so those parts stay off. */
  var PREVIEW = window.ALIGN_DEVICE_PREVIEW === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  /* ---------- offline support ---------- */
  if (!PREVIEW && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () {});
    });
  }

  /* ---------- install ---------- */
  var deferred = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; paint(); });
  window.addEventListener('appinstalled', function () { deferred = null; protect(); paint(); say('Align is on this device now'); });

  function install() {
    if (deferred) {
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; paint(); });
      return;
    }
    var text = isIOS
      ? 'Open this page in Safari, tap the Share button, then tap Add to Home Screen.'
      : 'Open your browser menu and tap Install app, or Add to Home screen.';
    if (typeof ask === 'function') ask({ title: 'Put Align on this device', text: text, ok: 'Got it' });
  }

  /* Ask the browser not to clear the board when the device runs low on space. */
  function protect() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then(paint, function () {});
  }

  /* ---------- your own board ---------- */
  async function startOwn() {
    if (typeof ask !== 'function') return;
    var name = await ask({
      title: 'Start your own board',
      text: 'The sample data is removed from this device and you start with an empty board. It is saved on this device only. What should the board call you?',
      input: '',
      ok: 'Start my board'
    });
    if (name === null || name === false) return;
    name = String(name).trim().slice(0, 60) || 'Me';
    var d = makeDemo(), x = {};
    Object.keys(d).forEach(function (k) { x[k] = Array.isArray(d[k]) ? [] : d[k]; });
    x.me = 'u1';
    x.departments = [{ id: 'd1', name: 'My team', color: '#2bb3b1' }];
    x.people = [{ id: 'u1', name: name, role: '', dept: 'd1', managerId: null, color: '#2bb3b1' }];
    x.projects = [{ id: 'p1', name: 'My work', color: '#2bb3b1' }];
    state = normalize(x);
    try { selectedTaskId = null; selectedContactId = null; } catch (e) {}
    ls.set(OWN, '1');
    ls.set('HA_ownSince', String(Date.now()));
    save();
    renderAll();
    protect();
    paint();
    say('Your board is ready');
  }

  /* ---------- backups ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest('#backupBtn')) { ls.set(LAST_BACKUP, String(Date.now())); setTimeout(paint, 50); }
  }, true);

  function backupDue() {
    if (!isOwn() || !state || !state.tasks) return false;
    var hasData = state.tasks.length || (state.loop || []).length || (state.objectives || []).length;
    if (!hasData) return false;
    var now = Date.now(), last = +ls.get(LAST_BACKUP) || 0, snooze = +ls.get(SNOOZE) || 0;
    if (snooze > now) return false;
    var since = last || (+ls.get('HA_ownSince') || now);
    return now - since > 7 * 864e5 || (!last && now - since > 2 * 864e5);
  }
  function lastBackupText() {
    var last = +ls.get(LAST_BACKUP);
    if (!last) return 'No backup yet';
    var days = Math.floor((Date.now() - last) / 864e5);
    return 'Last backup ' + (days <= 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago');
  }

  /* ---------- copy a task for your coach ---------- */
  var ROLE_WORDS = /^(head|manager|general|sales|operations|coordinator|account|executive|specialist|people|culture|lead|leader|director|team|officer|chief|senior|junior|assistant|the|and|of|for|my|work|l&d)$/i;
  function namesToHide() {
    var out = [];
    var add = function (s) { s = String(s || '').trim(); if (s.length >= 3) out.push(s); };
    (state.people || []).forEach(function (p) {
      add(p.name);
      String(p.name || '').split(/\s+/).forEach(function (w) { if (/^[A-Z\u0600-\u06FF]/.test(w) && w.length >= 3 && !ROLE_WORDS.test(w)) add(w); });
    });
    (state.contacts || []).forEach(function (c) { add(c.name); add(c.company); });
    (state.projects || []).forEach(function (p) { if (p.name !== 'My work') add(p.name); });
    return Array.from(new Set(out)).sort(function (a, b) { return b.length - a.length; });
  }
  function scrub(text, names) {
    var s = String(text || '');
    s = s.replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]');
    s = s.replace(/(\+?\d[\d\s().-]{6,}\d)/g, '[number]');
    names.forEach(function (n) {
      var re = new RegExp('(^|[^\\w\\u0600-\\u06FF])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\w\\u0600-\\u06FF])', 'gi');
      s = s.replace(re, '$1[name]');
    });
    return s;
  }
  function dueWords(t) {
    if (!t.due) return 'no date set';
    var d = new Date(t.due + 'T00:00:00'), today = new Date(); today.setHours(0, 0, 0, 0);
    var n = Math.round((d - today) / 864e5);
    if (n === 0) return 'today';
    if (n === 1) return 'tomorrow';
    if (n === -1) return '1 day overdue';
    return n > 0 ? 'in ' + n + ' days' : (-n) + ' days overdue';
  }
  function hours(h) { h = Math.round((+h || 0) * 100) / 100; return h + (h === 1 ? ' hour' : ' hours'); }
  function coachText(t) {
    var names = namesToHide(), L = [];
    var worked = typeof currentWorked === 'function' ? currentWorked(t) : t.worked;
    L.push('I would like help with a task from my Align board. Names, emails and phone numbers have been taken out.');
    L.push('');
    L.push('Task: ' + scrub(t.name, names));
    if (t.label) L.push('Type: ' + scrub(t.label, names));
    if (t.priority) L.push('Priority: ' + t.priority);
    var st = String(t.status || 'open').replace(/[-_]/g, ' ');
    L.push('Status: ' + (t.done ? 'done' : st === 'today' ? 'planned for today' : st));
    L.push('Due: ' + dueWords(t));
    L.push('Time so far: ' + hours(worked) + (t.estimate ? ' of ' + hours(t.estimate) + ' planned' : ''));
    if (t.description) L.push('Notes: ' + scrub(t.description, names));
    if ((t.subtasks || []).length) {
      L.push('Steps:');
      t.subtasks.forEach(function (s) { L.push('- ' + (s.done ? 'Done: ' : 'To do: ') + scrub(s.name, names)); });
    }
    L.push('');
    L.push('What is the best next step, and what might get in the way?');
    return L.join('\n');
  }

  function copyText(text, area) {
    var ok = function () { say('Copied. Paste it into your coach chat'); };
    var fallback = function () {
      try { area.focus(); area.select(); if (document.execCommand('copy')) return ok(); } catch (e) {}
      say('Select the text and copy it');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }

  function coachModal() {
    var m = $('coachModal');
    if (m) return m;
    m = document.createElement('div');
    m.className = 'modal';
    m.id = 'coachModal';
    m.style.zIndex = '60';
    m.innerHTML = '<h3>Copy for my coach</h3><div class="modalbody">'
      + '<p class="subtle" style="margin:0 0 10px">This is what gets copied. Names on your board, emails and phone numbers are taken out. Check it for any other name before you paste it. Nothing is sent from here.</p>'
      + '<textarea id="coachText" readonly style="width:100%;min-height:240px;font:inherit;font-size:13px;line-height:1.5"></textarea></div>'
      + '<div class="modalfooter"><button class="btn" id="coachClose">Close</button><button class="btn primary" id="coachCopy">Copy</button></div>';
    document.body.appendChild(m);
    var close = function () { m.classList.remove('show'); if (typeof closeOverlayIfIdle === 'function') closeOverlayIfIdle(); };
    $('coachClose').onclick = close;
    $('coachCopy').onclick = function () { copyText($('coachText').value, $('coachText')); };
    var ov = $('overlay');
    if (ov) ov.addEventListener('click', close);
    return m;
  }
  function openCoach(id) {
    var t = (state.tasks || []).find(function (x) { return String(x.id) === String(id); });
    if (!t) return;
    var m = coachModal();
    $('coachText').value = coachText(t);
    m.classList.add('show');
    var ov = $('overlay');
    if (ov) ov.classList.add('show');
  }
  window.alignCoachText = coachText;

  function addCoachButton() {
    var body = $('drawerBody');
    if (!body || $('coachBtn') || typeof selectedTaskId === 'undefined' || selectedTaskId == null) return;
    var done = $('markDone');
    if (!done || !done.parentNode) return;
    var b = document.createElement('button');
    b.className = 'btn';
    b.id = 'coachBtn';
    b.type = 'button';
    b.textContent = 'Copy for my coach';
    b.onclick = function () { openCoach(selectedTaskId); };
    done.parentNode.appendChild(b);
  }

  /* ---------- what shows on the page ---------- */
  function overviewNote() {
    var ov = $('view-overview');
    if (!ov) return;
    var n = $('deviceNote');
    var hero = ov.querySelector('.hero');
    var html = '';
    if (!isOwn() && ls.get(HIDE_SAMPLE) !== '1') {
      html = '<div><strong>This is sample data.</strong> <span class="subtle">Start your own board when you are ready. What you add is saved on this device only.</span></div>'
        + '<div class="device-acts"><button class="btn primary" data-dev="own">Start my own board</button>'
        + (standalone() ? '' : '<button class="btn" data-dev="install">Install on this device</button>')
        + '<button class="btn" data-dev="hide">Hide</button></div>';
    } else if (backupDue()) {
      html = '<div><strong>Your board is saved on this device only.</strong> <span class="subtle">Download a backup so you have a copy if this device is lost or cleared.</span></div>'
        + '<div class="device-acts"><button class="btn primary" data-dev="backup">Download backup</button><button class="btn" data-dev="later">Later</button></div>';
    }
    if (!html) { if (n) n.remove(); return; }
    if (!n) {
      n = document.createElement('div');
      n.id = 'deviceNote';
      n.className = 'panel device-note';
      if (hero && hero.nextSibling) hero.parentNode.insertBefore(n, hero.nextSibling);
      else ov.appendChild(n);
    }
    if (n.innerHTML !== html) n.innerHTML = html;
  }

  function settingsPanel() {
    var view = $('view-settings');
    if (!view) return;
    var p = $('devicePanel');
    if (!p) {
      p = document.createElement('div');
      p.id = 'devicePanel';
      p.className = 'panel';
      view.appendChild(p);
    }
        var html = '<div class="panelbody"><h3 style="margin-top:0">On this device</h3>'
      + '<p class="subtle">What you add is saved on this device only. It is not sent to Humantic, Claude or anyone else.</p>'
      + '<p class="subtle">' + E(lastBackupText()) + (persisted ? ' · Protected from automatic clearing' : '') + '</p>'
      + '<div class="device-acts">'
      + (standalone() ? '' : '<button class="btn primary" data-dev="install">Install on this device</button>')
      + (isOwn() ? '' : '<button class="btn" data-dev="own">Start my own board</button>')
      + '</div></div>';
    if (p.innerHTML !== html) p.innerHTML = html;
    /* With your own board, Reset demo would replace your work with sample data, so it is hidden. */
    var reset = $('resetBtn');
    if (reset) reset.style.display = isOwn() ? 'none' : '';
    var note = $('storageNote');
    if (note && note.textContent !== 'This device only') note.textContent = 'This device only';
  }

  var persisted = false;
  function draw() {
    try { overviewNote(); settingsPanel(); addCoachButton(); } catch (e) {}
  }
  /* Redraw, after checking whether the browser has agreed to keep the board's storage. */
  function paint() {
    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then(function (v) { persisted = v; draw(); }, draw);
    } else draw();
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-nav]')) setTimeout(paint, 0);
    var b = e.target.closest('[data-dev]');
    if (!b) return;
    var a = b.getAttribute('data-dev');
    if (a === 'own') startOwn();
    else if (a === 'install') install();
    else if (a === 'hide') { ls.set(HIDE_SAMPLE, '1'); draw(); }
    else if (a === 'backup') { var bb = $('backupBtn'); if (bb) bb.click(); }
    else if (a === 'later') { ls.set(SNOOZE, String(Date.now() + 3 * 864e5)); draw(); }
  });

  var css = document.createElement('style');
  css.textContent = '.device-note{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:14px 18px;margin:14px 0}'
    + '.device-acts{display:flex;gap:8px;flex-wrap:wrap}'
    + '@media (max-width:640px){.device-note{flex-direction:column;align-items:flex-start}}';
  document.head.appendChild(css);

  function start() {
    paint();
    var drawer = $('drawerBody');
    if (drawer) new MutationObserver(addCoachButton).observe(drawer, { childList: true });
    var ov = $('view-overview');
    if (ov) new MutationObserver(function () { if (!$('deviceNote') || !ov.contains($('deviceNote'))) draw(); }).observe(ov, { childList: true });
    var st = $('view-settings');
    if (st) new MutationObserver(function () { if (!$('devicePanel')) draw(); }).observe(st, { childList: true });
    setInterval(paint, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
