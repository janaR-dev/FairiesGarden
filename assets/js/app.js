/* =========================================================
   Fairy Study Garden — dashboard logic
   Everything lives in localStorage, one little garden per friend.
   ========================================================= */
(function () {
  'use strict';

  const USERS = window.FAIRY_USERS || {};
  const SESSION_KEY = 'fairyStudy.session';

  /* ---------- who is here? ---------- */
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { session = null; }
  if (!session || !USERS[session.id]) { window.location.replace('index.html'); return; }

  const user = USERS[session.id];
  document.documentElement.dataset.theme = user.theme;
  document.title = user.nickname + "'s Study Garden ✧";

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (str) => String(str == null ? '' : str).replace(/[&<>"']/g, (c) => MAP[c]);
  const pad = (n) => String(n).padStart(2, '0');
  const uid = () => 'i' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const isoOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const localDT = (d) => isoOf(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());

  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const DAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const TYPES = ['lecture', 'study', 'exam', 'event', 'personal'];
  const URGENCY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };
  const URGENCY_LABEL = { low: 'low', medium: 'medium', high: 'high', critical: 'critical' };

  /* ---------- storage ---------- */
  const DATA_KEY = 'fairyStudy.data.v1.' + user.id;
  const blankDB = () => ({ events: [], tasks: [], materials: [] });

  let DB = blankDB();
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) || {};
      DB = blankDB();
      DB.events = Array.isArray(parsed.events) ? parsed.events : [];
      DB.tasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
      DB.materials = Array.isArray(parsed.materials) ? parsed.materials : [];
    }
  } catch (e) { DB = blankDB(); }

  function save() {
    try { localStorage.setItem(DATA_KEY, JSON.stringify(DB)); }
    catch (e) { toast('Your garden is full — remove something 💔'); }
  }

  /* ---------- verses ---------- */
  const VERSES = [
    { ar: 'وَقُل رَّبِّ زِدْنِي عِلْمًا', en: '“And say: My Lord, increase me in knowledge.”', ref: 'Ta-Ha 20:114' },
    { ar: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', en: '“Indeed, with hardship comes ease.”', ref: 'Ash-Sharh 94:6' },
    { ar: 'وَقُلِ اعْمَلُوا فَسَيَرَى اللَّهُ عَمَلَكُمْ', en: '“And say: work, for Allah will see your deeds.”', ref: 'At-Tawbah 9:105' },
    { ar: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', en: '“Allah does not burden a soul beyond what it can bear.”', ref: 'Al-Baqarah 2:286' },
    { ar: 'وَاسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ', en: '“And seek help through patience and prayer.”', ref: 'Al-Baqarah 2:45' },
    { ar: 'إِنَّ اللَّهَ لَا يُغَيِّرُ مَا بِقَوْمٍ حَتَّىٰ يُغَيِّرُوا مَا بِأَنفُسِهِمْ', en: '“Allah will not change a people until they change what is within themselves.”', ref: 'Ar-Ra\'d 13:11' },
    { ar: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', en: '“Surely in the remembrance of Allah do hearts find rest.”', ref: 'Ar-Ra\'d 13:28' },
    { ar: 'وَمَن جَاهَدَ فَإِنَّمَا يُجَاهِدُ لِنَفْسِهِ', en: '“Whoever strives, strives only for his own soul.”', ref: 'Al-Ankabut 29:6' },
    { ar: 'إِنَّ مَعِيَ رَبِّي سَيَهْدِينِ', en: '“Indeed, my Lord is with me; He will guide me.”', ref: 'Ash-Shu\'ara 26:62' }
  ];

  let verseIndex = Math.floor(Math.random() * VERSES.length);

  function renderVerse() {
    const v = VERSES[verseIndex % VERSES.length];
    $('#quoteArabic').textContent = v.ar;
    $('#quoteText').textContent = v.en;
    $('#quoteRef').textContent = v.ref;
  }

  /* ---------- clock ---------- */
  function tickClock() {
    const now = new Date();
    const h24 = now.getHours();
    const h = h24 % 12 === 0 ? 12 : h24 % 12;
    $('#clockTime').textContent = h + ':' + pad(now.getMinutes());
    $('#clockSec').textContent = (h24 < 12 ? 'AM' : 'PM') + ' · ' + pad(now.getSeconds());
    $('#clockDate').textContent = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function greet() {
    const h = new Date().getHours();
    if (h < 5) return 'still awake, little star?';
    if (h < 12) return 'good morning, fairy';
    if (h < 17) return 'good afternoon, fairy';
    if (h < 21) return 'good evening, fairy';
    return 'good night, sleepy fairy';
  }

  /* ---------- time helpers ---------- */
  function parseDeadline(value) {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }

  function isOverdue(task) {
    if (!taskDone(task)) {
      const d = parseDeadline(taskWhen(task));
      if (d && d.getTime() < Date.now()) return true;
    }
    return false;
  }

  function relTime(value, done) {
    const d = parseDeadline(value);
    if (!d) return 'no deadline yet';
    const diff = d.getTime() - Date.now();
    const abs = Math.abs(diff);
    const mins = Math.round(abs / 60000);
    let amount;
    if (mins < 1) amount = 'now';
    else if (mins < 60) amount = mins + ' min';
    else if (mins < 1440) amount = Math.round(mins / 60) + ' h';
    else if (mins < 43200) amount = Math.round(mins / 1440) + ' d';
    else amount = Math.round(mins / 43200) + ' mo';
    if (done) return 'bloomed';
    return diff >= 0 ? 'in ' + amount : amount + ' ago';
  }

  function fmtWhen(value) {
    const d = parseDeadline(value);
    if (!d) return 'no deadline';
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) +
      ' · ' + d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
  }

  function timeRange(ev) {
    if (!ev.start && !ev.end) return 'all day';
    if (!ev.end) return ev.start;
    return (ev.start || '') + '–' + ev.end;
  }

  /* ---------- repeating things ---------- */
  function eventRepeat(ev) {
    if (ev.repeat === 'daily' || ev.repeat === 'weekly' || ev.repeat === 'once') return ev.repeat;
    return ev.weekly ? 'weekly' : 'once';
  }

  /* the last day an event is on — falls back to its start for single-day ones */
  function eventLastDate(ev) {
    if (!ev.date) return '';
    return ev.endDate && ev.endDate > ev.date ? ev.endDate : ev.date;
  }

  function shortDay(iso) {
    const d = parseDeadline(iso + 'T00:00');
    if (!d) return '';
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function eventRepeatLabel(ev) {
    const repeat = eventRepeat(ev);
    if (repeat === 'weekly') return ' · weekly';
    if (repeat === 'daily') return ' · daily';
    const last = eventLastDate(ev);
    return last && last !== ev.date ? ' · until ' + shortDay(last) : ' · once';
  }

  function isDailyTask(t) {
    return t.repeat === 'daily';
  }

  /* a daily task is only "done" on the day it was ticked off */
  function taskDone(t) {
    if (!isDailyTask(t)) return !!t.done;
    return !!t.doneOn && t.doneOn === isoOf(new Date());
  }

  /* when a repeating task lands on one particular day (null = not that day) */
  function taskSlotOn(t, dayIso) {
    if (!t.deadline) return null;
    if (!isDailyTask(t)) return t.deadline.slice(0, 10) === dayIso ? t.deadline : null;
    if (t.deadline.slice(0, 10) > dayIso) return null;
    return dayIso + 'T' + (t.deadline.slice(11, 16) || '23:59');
  }

  /* the deadline that matters right now: today's copy for daily tasks */
  function taskWhen(t) {
    if (!t.deadline) return '';
    return taskSlotOn(t, isoOf(new Date())) || t.deadline;
  }

  function normalizeUrl(raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
    return 'https://' + value.replace(/^\/+/, '');
  }

  function linkLabel(link, fallback) {
    if (link.label) return link.label;
    try { return new URL(link.url).hostname.replace(/^www\./, ''); }
    catch (e) { return fallback || 'link'; }
  }

  /* ---------- toast ---------- */
  function toast(message) {
    const wrap = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 420);
    }, 2600);
  }

  function sparkleBurst() {
    const wrap = $('#dust');
    if (!wrap) return;
    for (let i = 0; i < 10; i++) {
      const s = document.createElement('span');
      s.className = 'burst';
      s.style.left = (45 + Math.random() * 10) + 'vw';
      s.style.top = (45 + Math.random() * 25) + 'vh';
      s.style.setProperty('--dx', (Math.random() * 180 - 90).toFixed(0) + 'px');
      s.style.setProperty('--dy', (-40 - Math.random() * 140).toFixed(0) + 'px');
      s.style.animationDelay = (Math.random() * 0.15).toFixed(2) + 's';
      wrap.appendChild(s);
      setTimeout(function () { s.remove(); }, 1500);
    }
  }

  /* =========================================================
     CALENDAR
     ========================================================= */
  let weekOffset = 0;

  function mondayOf(offset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    const idx = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - idx + offset * 7);
    return d;
  }

  function eventChip(ev) {
    return '<div class="cal-item t-' + esc(ev.type || 'event') + '" data-act="edit-event" data-id="' + ev.id + '" title="' + esc(ev.title) + '">' +
      '<span class="ci-top">' +
        '<span class="ci-title">' + esc(ev.title) + '</span>' +
        '<span class="ci-actions"><button class="ci-btn" data-act="del-event" data-id="' + ev.id + '" title="remove">✕</button></span>' +
      '</span>' +
      '<span class="ci-meta">' + esc(timeRange(ev)) + eventRepeatLabel(ev) + '</span>' +
    '</div>';
  }

  function taskChip(t, when) {
    const time = when && when.indexOf('T') > -1 ? when.slice(11, 16) : '';
    return '<div class="cal-item t-task u-' + esc(t.urgency || 'medium') + (taskDone(t) ? ' is-done' : '') + '" data-act="edit-task" data-id="' + t.id + '" title="' + esc(t.title) + '">' +
      '<span class="ci-top"><span class="ci-title">✧ ' + esc(t.title) + '</span></span>' +
      '<span class="ci-meta">' + (time ? esc(time) + ' · ' : '') + 'task' + (isDailyTask(t) ? ' · daily' : '') + '</span>' +
    '</div>';
  }

  function renderCalendar() {
    const start = mondayOf(weekOffset);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    const monthA = start.toLocaleDateString('en-GB', { month: 'short' });
    const monthB = end.toLocaleDateString('en-GB', { month: 'short' });
    $('#weekLabel').textContent = start.getDate() + ' ' + monthA + ' – ' + end.getDate() + ' ' + monthB + ' ' + end.getFullYear() +
      (weekOffset === 0 ? ' · this week' : '');

    const todayIso = isoOf(new Date());
    let html = '';

    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      const dayIso = isoOf(day);

      const events = DB.events
        .filter(function (ev) {
          const repeat = eventRepeat(ev);
          if (repeat === 'daily') return true;
          if (repeat === 'weekly') return Number(ev.day) === i;
          return !!ev.date && ev.date <= dayIso && dayIso <= eventLastDate(ev);
        })
        .sort(function (a, b) { return String(a.start || '').localeCompare(String(b.start || '')); });

      const tasks = DB.tasks
        .map(function (t) { return { task: t, when: taskSlotOn(t, dayIso) }; })
        .filter(function (slot) { return !!slot.when; })
        .sort(function (a, b) { return String(a.when).localeCompare(String(b.when)); });

      html += '<div class="cal-col' + (dayIso === todayIso ? ' is-today' : '') + '">' +
        '<div class="cal-head">' +
          '<span class="cal-day">' + DAYS[i] + '</span>' +
          '<span class="cal-num">' + day.getDate() + '</span>' +
        '</div>' +
        '<div class="cal-body">' +
          events.map(eventChip).join('') +
          tasks.map(function (slot) { return taskChip(slot.task, slot.when); }).join('') +
          (events.length + tasks.length === 0 ? '<div class="cal-empty">✦</div>' : '') +
        '</div>' +
        '<button class="cal-add" data-act="add-event" data-day="' + i + '" title="add to ' + DAYS_LONG[i] + '">＋</button>' +
      '</div>';
    }

    $('#calGrid').innerHTML = html;
    renderSeedBox();
    renderStats();
  }

  function renderSeedBox() {
    const existing = document.getElementById('seedBox');
    if (DB.events.length || DB.tasks.length || DB.materials.length) {
      if (existing) existing.remove();
      return;
    }
    const box = existing || document.createElement('div');
    box.id = 'seedBox';
    box.className = 'seed-box';
    box.innerHTML = '<div class="empty">' +
      '<span class="glyph">🌱</span>' +
      '<strong>Your week is a blank page, ' + esc(user.nickname) + '.</strong>' +
      '<p>Add your lectures and tasks — or let me plant a sample week so you can see how everything blooms.</p>' +
      '<button class="btn primary" data-act="seed">✧ plant a sample week</button>' +
      '</div>';
    if (!existing) $('#calGrid').before(box);
  }

  /* =========================================================
     TASKS
     ========================================================= */
  let taskFilter = 'todo';
  let taskSort = 'urgency';

  function visibleTasks() {
    let list = DB.tasks.slice();
    if (taskFilter === 'todo') list = list.filter(function (t) { return !taskDone(t); });
    if (taskFilter === 'done') list = list.filter(function (t) { return taskDone(t); });

    if (taskSort === 'urgency') {
      list.sort(function (a, b) {
        const rank = (URGENCY_RANK[a.urgency] || 9) - (URGENCY_RANK[b.urgency] || 9);
        if (rank !== 0) return rank;
        const da = parseDeadline(a.deadline);
        const db = parseDeadline(b.deadline);
        if (da && db) return da - db;
        if (da) return -1;
        if (db) return 1;
        return 0;
      });
    } else if (taskSort === 'deadline') {
      list.sort(function (a, b) {
        const da = parseDeadline(a.deadline);
        const db = parseDeadline(b.deadline);
        if (da && db) return da - db;
        if (da) return -1;
        if (db) return 1;
        return 0;
      });
    } else if (taskSort === 'newest') {
      list.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
    } else {
      list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title)); });
    }
    return list;
  }

  function linksHtml(links) {
    if (!links || !links.length) return '';
    return '<div class="link-chips">' + links.map(function (l) {
      return '<a class="link-chip" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">🔗<span>' + esc(linkLabel(l)) + '</span></a>';
    }).join('') + '</div>';
  }

  function renderTasks() {
    const list = $('#taskList');
    const items = visibleTasks();

    if (!items.length) {
      list.innerHTML = '<div class="empty" style="grid-column:1/-1">' +
        '<span class="glyph">' + (taskFilter === 'done' ? '🌸' : '🍃') + '</span>' +
        '<strong>' + (taskFilter === 'done' ? 'Nothing has bloomed yet.' : 'No tasks waiting.') + '</strong>' +
        '<p>' + (taskFilter === 'done'
          ? 'Tick a task off and it will appear here, all proud of itself.'
          : 'Add a task with a deadline and urgency, and your week starts to breathe.') + '</p>' +
        '<button class="btn primary" data-act="new-task">＋ add task</button>' +
      '</div>';
      renderStats();
      return;
    }

    list.innerHTML = items.map(function (t) {
      const done = taskDone(t);
      const overdue = isOverdue(t);
      const when = taskWhen(t);
      return '<article class="task-card u-' + esc(t.urgency || 'medium') + (done ? ' done' : '') + '" data-id="' + t.id + '">' +
        '<button class="check" data-act="toggle" data-id="' + t.id + '" aria-label="mark done">' + (done ? '✓' : '') + '</button>' +
        '<div class="task-main">' +
          '<header>' +
            '<h3>' + esc(t.title) + '</h3>' +
            '<span class="u-pill">' + esc(URGENCY_LABEL[t.urgency] || 'medium') + '</span>' +
          '</header>' +
          '<p class="meta"><span class="dot" style="background:var(--u)"></span>' +
            esc(fmtWhen(when)) + ' · ' + esc(relTime(when, done)) +
            (isDailyTask(t) ? ' · <span class="repeat-tag">every day</span>' : '') +
            (overdue ? ' <span class="overdue-tag">overdue</span>' : '') +
          '</p>' +
          (t.note ? '<p class="notes">' + esc(t.note) + '</p>' : '') +
          linksHtml(t.links) +
        '</div>' +
        '<div class="task-actions">' +
          '<button class="icon-btn" data-act="edit-task" data-id="' + t.id + '" title="edit">✎</button>' +
          '<button class="icon-btn" data-act="del-task" data-id="' + t.id + '" title="remove">✕</button>' +
        '</div>' +
      '</article>';
    }).join('');

    renderStats();
  }

  function renderStats() {
    const total = DB.tasks.length;
    const done = DB.tasks.filter(taskDone).length;
    const todo = total - done;
    const todayIso = isoOf(new Date());
    const dueToday = DB.tasks.filter(function (t) {
      return !taskDone(t) && !!taskSlotOn(t, todayIso);
    }).length;
    const overdue = DB.tasks.filter(isOverdue).length;
    const pct = total ? Math.round((done / total) * 100) : 0;

    $('#statTodo').textContent = todo;
    $('#statToday').textContent = dueToday;
    const od = $('#statOverdue');
    od.textContent = overdue;
    od.classList.toggle('overdue', overdue > 0);
    $('#statDone').textContent = done;

    $('#ring').style.setProperty('--p', pct);
    $('#ringPct').textContent = pct + '%';
  }

  /* =========================================================
     MATERIALS
     ========================================================= */
  function renderMaterials() {
    const groups = { event: [], task: [], shelf: [] };

    DB.events.forEach(function (ev) {
      (ev.links || []).forEach(function (l) {
        groups.event.push({ link: l, source: ev.title, kind: 'event', parentId: ev.id });
      });
    });
    DB.tasks.forEach(function (t) {
      (t.links || []).forEach(function (l) {
        groups.task.push({ link: l, source: t.title, kind: 'task', parentId: t.id });
      });
    });
    DB.materials.forEach(function (m) {
      groups.shelf.push({ link: m, source: m.note || 'added by you', kind: 'material', parentId: m.id });
    });

    const sections = [
      ['event', 'from your week'],
      ['task', 'from your tasks'],
      ['shelf', 'your own shelf']
    ];

    let html = '';
    sections.forEach(function (pair) {
      const kind = pair[0];
      const title = pair[1];
      const items = groups[kind];
      if (!items.length) return;
      html += '<div class="mat-group"><h3>' + title + '</h3><div class="mat-grid">' +
        items.map(function (item) {
          return '<div class="mat-card">' +
            '<span class="mat-icon">🔗</span>' +
            '<span class="mat-body">' +
              '<a href="' + esc(item.link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(linkLabel(item.link)) + '</a>' +
              '<small>' + esc(item.source) + '</small>' +
            '</span>' +
            (kind === 'material'
              ? '<button class="icon-btn" data-act="edit-material" data-id="' + item.parentId + '" title="edit">✎</button>'
              : '') +
            '<button class="icon-btn" data-act="unlink" data-kind="' + kind + '" data-parent="' + item.parentId + '" data-url="' + esc(item.link.url) + '" title="remove">✕</button>' +
          '</div>';
        }).join('') +
      '</div></div>';
    });

    const host = $('#materialGroups');
    if (!html) {
      host.innerHTML = '<div class="empty">' +
        '<span class="glyph">📚</span>' +
        '<strong>The shelf is empty.</strong>' +
        '<p>Attach links to a lecture or a task, or keep your own little collection here.</p>' +
        '<button class="btn primary" data-act="new-material">＋ add link</button>' +
      '</div>';
      return;
    }
    host.innerHTML = html;
  }

  /* =========================================================
     MODALS — open/close plumbing
     ========================================================= */
  const MODALS = ['#eventModal', '#taskModal', '#materialModal'];

  function openModal(sel) {
    $(sel).classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModals() {
    MODALS.forEach(function (sel) { $(sel).classList.remove('open'); });
    if (!$('#confirmModal').classList.contains('open')) document.body.style.overflow = '';
  }

  /* ---------- themed confirm dialog ---------- */
  let confirmResolve = null;

  function askConfirm(options) {
    const o = options || {};
    $('#confirmTitle').textContent = o.title || 'Remove this?';
    $('#confirmMessage').textContent = o.message || 'This cannot be undone.';
    $('#confirmGlyph').textContent = o.glyph || '✕';
    $('#confirmOk').textContent = o.okLabel || 'remove';
    $('#confirmCancel').textContent = o.cancelLabel || 'keep it';
    $('#confirmModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('#confirmCancel').focus(); }, 60);
    return new Promise(function (resolve) { confirmResolve = resolve; });
  }

  function settleConfirm(answer) {
    $('#confirmModal').classList.remove('open');
    const sheetStillOpen = MODALS.some(function (sel) { return $(sel).classList.contains('open'); });
    if (!sheetStillOpen) document.body.style.overflow = '';
    const resolve = confirmResolve;
    confirmResolve = null;
    if (resolve) resolve(answer);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('#confirmOk')) { settleConfirm(true); return; }
    if (e.target.closest('#confirmCancel')) { settleConfirm(false); return; }
    if (e.target.closest('[data-close]')) { closeModals(); return; }
    if (e.target.classList.contains('modal')) {
      if (e.target.id === 'confirmModal') settleConfirm(false);
      else closeModals();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if ($('#confirmModal').classList.contains('open')) { settleConfirm(false); return; }
    closeModals();
  });

  /* ---------- link rows ---------- */
  function addLinkRow(container, link) {
    const data = link || {};
    const row = document.createElement('div');
    row.className = 'link-row';
    row.innerHTML =
      '<input class="input link-label" placeholder="label (slides, video…)" maxlength="60" value="' + esc(data.label || '') + '">' +
      '<input class="input link-url" placeholder="https://…" maxlength="500" value="' + esc(data.url || '') + '">' +
      '<button type="button" class="icon-btn" title="remove link">✕</button>';
    row.querySelector('button').addEventListener('click', function () { row.remove(); });
    container.appendChild(row);
  }

  function renderLinkRows(container, links) {
    container.innerHTML = '';
    (links || []).forEach(function (l) { addLinkRow(container, l); });
  }

  function readLinks(container) {
    return $$('.link-row', container).map(function (row) {
      const label = row.querySelector('.link-label').value.trim();
      const url = normalizeUrl(row.querySelector('.link-url').value);
      return { label: label, url: url };
    }).filter(function (l) { return l.url; });
  }

  function setPillGroup(container, attr, value) {
    $$('.pill', container).forEach(function (p) {
      p.classList.toggle('active', p.dataset[attr] === value);
    });
  }

  function pillValue(container, attr, fallback) {
    const active = $('.pill.active', container);
    return active ? active.dataset[attr] : fallback;
  }

  /* =========================================================
     EVENT MODAL
     ========================================================= */
  let editingEventId = null;

  function syncRepeatUI() {
    const repeat = pillValue($('#evRepeat'), 'repeat', 'weekly');
    $('#evDayWrap').classList.toggle('hidden', repeat !== 'weekly');
    $('#evDateWrap').classList.toggle('hidden', repeat !== 'once');
    $('#evRepeatHint').classList.toggle('hidden', repeat !== 'daily');
  }

  function syncEventTimes() {
    const repeat = pillValue($('#evRepeat'), 'repeat', 'weekly');
    const startDate = repeat === 'once' ? ($('#evDate').value || isoOf(new Date())) : '';
    const endDate = repeat === 'once' ? ($('#evEndDate').value || startDate) : '';
    const start = $('#evStart').value;
    const end = $('#evEnd').value;
    const startKey = start ? startDate + 'T' + start : '';
    const endKey = end ? endDate + 'T' + end : '';
    const wrong = !!startKey && !!endKey && endKey < startKey;
    $('#evTimeWarn').classList.toggle('hidden', !wrong);
    return !wrong;
  }

  function openEventModal(ev, presetDay) {
    editingEventId = ev ? ev.id : null;
    $('#eventModalTitle').textContent = ev ? 'Edit event ✧' : 'New event ✧';
    $('#evTitle').value = ev ? ev.title : '';
    setPillGroup($('#evTypes'), 'type', ev ? (ev.type || 'lecture') : 'lecture');
    setPillGroup($('#evRepeat'), 'repeat', ev ? eventRepeat(ev) : 'weekly');

    const todayIdx = (new Date().getDay() + 6) % 7;
    const day = ev && ev.day != null ? ev.day : (presetDay != null ? presetDay : todayIdx);
    $('#evDay').value = String(day);
    $('#evDate').value = ev && ev.date ? ev.date : isoOf(new Date());
    $('#evEndDate').value = ev && ev.endDate ? ev.endDate : (ev && ev.date ? ev.date : isoOf(new Date()));
    $('#evStart').value = ev && ev.start ? ev.start : '09:00';
    $('#evEnd').value = ev && ev.end ? ev.end : '10:30';
    $('#evNote').value = ev ? (ev.note || '') : '';
    renderLinkRows($('#evLinks'), ev ? ev.links : []);
    $('#evDelete').style.display = ev ? '' : 'none';
    syncRepeatUI();
    syncEventTimes();
    openModal('#eventModal');
    setTimeout(function () { $('#evTitle').focus(); }, 60);
  }

  $('#evAddLink').addEventListener('click', function () { addLinkRow($('#evLinks'), {}); });
  $('#evStart').addEventListener('input', syncEventTimes);
  $('#evEnd').addEventListener('input', syncEventTimes);
  $('#evDate').addEventListener('input', syncEventTimes);
  $('#evEndDate').addEventListener('input', syncEventTimes);
  $('#evRepeat').addEventListener('click', function (e) {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    setPillGroup($('#evRepeat'), 'repeat', pill.dataset.repeat);
    syncRepeatUI();
    syncEventTimes();
  });
  $('#evTypes').addEventListener('click', function (e) {
    const pill = e.target.closest('.pill');
    if (pill) setPillGroup($('#evTypes'), 'type', pill.dataset.type);
  });

  $('#evSave').addEventListener('click', function () {
    const title = $('#evTitle').value.trim();
    if (!title) { $('#evTitle').focus(); toast('Give your event a name first ✧'); return; }
    if (!syncEventTimes()) {
      toast('The end can’t come before the start ✧');
      $('#evEnd').focus();
      return;
    }

    const repeat = pillValue($('#evRepeat'), 'repeat', 'weekly');
    const payload = {
      title: title,
      type: pillValue($('#evTypes'), 'type', 'lecture'),
      repeat: repeat,
      weekly: repeat === 'weekly',
      day: repeat === 'weekly' ? Number($('#evDay').value) : null,
      date: repeat === 'once' ? ($('#evDate').value || isoOf(new Date())) : null,
      endDate: repeat === 'once' ? ($('#evEndDate').value || $('#evDate').value || isoOf(new Date())) : null,
      start: $('#evStart').value,
      end: $('#evEnd').value,
      note: $('#evNote').value.trim(),
      links: readLinks($('#evLinks'))
    };

    if (editingEventId) {
      const ev = DB.events.find(function (x) { return x.id === editingEventId; });
      if (ev) Object.assign(ev, payload);
      toast('Event updated ✧');
    } else {
      payload.id = uid();
      DB.events.push(payload);
      toast('Event planted ✧');
    }

    save();
    closeModals();
    renderAll();
  });

  $('#evDelete').addEventListener('click', async function () {
    if (!editingEventId) return;
    const goAhead = await askConfirm({
      title: 'Remove this event?',
      message: 'It will drift out of your week — its notes and links go with it.',
      okLabel: 'remove event'
    });
    if (!goAhead) return;
    DB.events = DB.events.filter(function (x) { return x.id !== editingEventId; });
    save();
    closeModals();
    renderAll();
    toast('Event removed');
  });

  /* =========================================================
     TASK MODAL
     ========================================================= */
  let editingTaskId = null;

  function openTaskModal(task) {
    editingTaskId = task ? task.id : null;
    $('#taskModalTitle').textContent = task ? 'Edit task ✧' : 'New task ✧';
    $('#ttTitle').value = task ? task.title : '';
    setPillGroup($('#ttUrgency'), 'urgency', task ? (task.urgency || 'medium') : 'medium');
    setPillGroup($('#ttRepeat'), 'repeat', task && isDailyTask(task) ? 'daily' : 'once');
    syncTaskRepeatUI();

    if (task && task.deadline) {
      $('#ttDeadline').value = task.deadline;
    } else {
      const later = new Date();
      later.setHours(18, 0, 0, 0);
      if (later.getTime() < Date.now()) later.setDate(later.getDate() + 1);
      $('#ttDeadline').value = localDT(later);
    }

    $('#ttNote').value = task ? (task.note || '') : '';
    renderLinkRows($('#ttLinks'), task ? task.links : []);
    $('#ttDelete').style.display = task ? '' : 'none';
    openModal('#taskModal');
    setTimeout(function () { $('#ttTitle').focus(); }, 60);
  }

  $('#ttAddLink').addEventListener('click', function () { addLinkRow($('#ttLinks'), {}); });
  $('#ttUrgency').addEventListener('click', function (e) {
    const pill = e.target.closest('.pill');
    if (pill) setPillGroup($('#ttUrgency'), 'urgency', pill.dataset.urgency);
  });

  function syncTaskRepeatUI() {
    const daily = pillValue($('#ttRepeat'), 'repeat', 'once') === 'daily';
    $('#ttRepeatHint').classList.toggle('hidden', !daily);
  }

  $('#ttRepeat').addEventListener('click', function (e) {
    const pill = e.target.closest('.pill');
    if (!pill) return;
    setPillGroup($('#ttRepeat'), 'repeat', pill.dataset.repeat);
    syncTaskRepeatUI();
  });

  $('#ttSave').addEventListener('click', function () {
    const title = $('#ttTitle').value.trim();
    if (!title) { $('#ttTitle').focus(); toast('Give your task a name first ✧'); return; }

    const payload = {
      title: title,
      urgency: pillValue($('#ttUrgency'), 'urgency', 'medium'),
      repeat: pillValue($('#ttRepeat'), 'repeat', 'once'),
      deadline: $('#ttDeadline').value || '',
      note: $('#ttNote').value.trim(),
      links: readLinks($('#ttLinks'))
    };

    if (editingTaskId) {
      const t = DB.tasks.find(function (x) { return x.id === editingTaskId; });
      if (t) Object.assign(t, payload);
      toast('Task updated ✧');
    } else {
      payload.id = uid();
      payload.done = false;
      payload.doneOn = '';
      payload.createdAt = Date.now();
      DB.tasks.push(payload);
      toast('Task planted ✧');
    }

    save();
    closeModals();
    renderAll();
  });

  $('#ttDelete').addEventListener('click', async function () {
    if (!editingTaskId) return;
    const goAhead = await askConfirm({
      title: 'Remove this task?',
      message: 'This little seed will be pulled from your garden for good.',
      okLabel: 'remove task'
    });
    if (!goAhead) return;
    DB.tasks = DB.tasks.filter(function (x) { return x.id !== editingTaskId; });
    save();
    closeModals();
    renderAll();
    toast('Task removed');
  });

  /* =========================================================
     MATERIAL MODAL
     ========================================================= */
  let editingMaterialId = null;

  function openMaterialModal(material) {
    editingMaterialId = material ? material.id : null;
    $('#materialModalTitle').textContent = material ? 'Edit link ✧' : 'New link ✧';
    $('#mmLabel').value = material ? material.label : '';
    $('#mmUrl').value = material ? material.url : '';
    $('#mmNote').value = material ? (material.note || '') : '';
    $('#mmDelete').style.display = material ? '' : 'none';
    openModal('#materialModal');
    setTimeout(function () { $('#mmLabel').focus(); }, 60);
  }

  $('#mmSave').addEventListener('click', function () {
    const url = normalizeUrl($('#mmUrl').value);
    if (!url) { $('#mmUrl').focus(); toast('A link needs an address ✧'); return; }
    const payload = {
      label: $('#mmLabel').value.trim() || 'untitled link',
      url: url,
      note: $('#mmNote').value.trim()
    };
    if (editingMaterialId) {
      const m = DB.materials.find(function (x) { return x.id === editingMaterialId; });
      if (m) Object.assign(m, payload);
      toast('Link updated ✧');
    } else {
      payload.id = uid();
      DB.materials.push(payload);
      toast('Link added to your shelf ✧');
    }
    save();
    closeModals();
    renderAll();
  });

  $('#mmDelete').addEventListener('click', async function () {
    if (!editingMaterialId) return;
    const goAhead = await askConfirm({
      title: 'Remove this link?',
      message: 'It will be taken off your material shelf.',
      okLabel: 'remove link'
    });
    if (!goAhead) return;
    DB.materials = DB.materials.filter(function (x) { return x.id !== editingMaterialId; });
    save();
    closeModals();
    renderAll();
    toast('Link removed');
  });

  /* =========================================================
     CLICK DELEGATION
     ========================================================= */
  document.addEventListener('click', async function (e) {
    const trigger = e.target.closest('[data-act]');
    if (!trigger) return;
    const act = trigger.dataset.act;
    const id = trigger.dataset.id;

    if (act === 'seed') { seedSample(); return; }
    if (act === 'new-task') { openTaskModal(null); return; }
    if (act === 'new-material') { openMaterialModal(null); return; }

    if (act === 'add-event') {
      e.preventDefault();
      const hasDay = trigger.dataset.day != null;
      openEventModal(null, hasDay ? Number(trigger.dataset.day) : null);
      return;
    }

    if (act === 'edit-event') {
      const ev = DB.events.find(function (x) { return x.id === id; });
      if (ev) openEventModal(ev);
      return;
    }

    if (act === 'del-event') {
      e.stopPropagation();
      const goAhead = await askConfirm({
        title: 'Remove this event?',
        message: 'It will drift out of your week — its notes and links go with it.',
        okLabel: 'remove event'
      });
      if (!goAhead) return;
      DB.events = DB.events.filter(function (x) { return x.id !== id; });
      save();
      renderAll();
      toast('Event removed');
      return;
    }

    if (act === 'edit-task') {
      const t = DB.tasks.find(function (x) { return x.id === id; });
      if (t) openTaskModal(t);
      return;
    }

    if (act === 'del-task') {
      const goAhead = await askConfirm({
        title: 'Remove this task?',
        message: 'This little seed will be pulled from your garden for good.',
        okLabel: 'remove task'
      });
      if (!goAhead) return;
      DB.tasks = DB.tasks.filter(function (x) { return x.id !== id; });
      save();
      renderAll();
      toast('Task removed');
      return;
    }

    if (act === 'toggle') {
      const t = DB.tasks.find(function (x) { return x.id === id; });
      if (!t) return;
      const wasDone = taskDone(t);
      if (isDailyTask(t)) {
        t.done = !wasDone;
        t.doneOn = wasDone ? '' : isoOf(new Date());
      } else {
        t.done = !wasDone;
      }
      save();
      renderAll();
      if (!wasDone) { sparkleBurst(); toast('One more flower bloomed ✿'); }
      else toast('Back on the list ✧');
      return;
    }

    if (act === 'edit-material') {
      const m = DB.materials.find(function (x) { return x.id === id; });
      if (m) openMaterialModal(m);
      return;
    }

    if (act === 'unlink') {
      const kind = trigger.dataset.kind;
      const parentId = trigger.dataset.parent;
      const url = trigger.dataset.url;

      if (kind === 'event') {
        const ev = DB.events.find(function (x) { return x.id === parentId; });
        if (ev) ev.links = (ev.links || []).filter(function (l) { return l.url !== url; });
      } else if (kind === 'task') {
        const t = DB.tasks.find(function (x) { return x.id === parentId; });
        if (t) t.links = (t.links || []).filter(function (l) { return l.url !== url; });
      } else {
        DB.materials = DB.materials.filter(function (m) { return m.id !== parentId; });
      }

      save();
      renderAll();
      toast('Link unlinked ✧');
    }
  });

  /* =========================================================
     SAMPLE WEEK
     ========================================================= */
  function seedSample() {
    const dayAt = function (offset, h, m) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      d.setHours(h, m || 0, 0, 0);
      return localDT(d);
    };

    DB.events.push(
      { id: uid(), title: 'Organic chemistry', type: 'lecture', weekly: true, day: 0, start: '09:00', end: '10:30', note: 'Dr. Salma · hall B', links: [] },
      { id: uid(), title: 'Calculus II', type: 'lecture', weekly: true, day: 1, start: '11:00', end: '12:30', note: '', links: [] },
      { id: uid(), title: 'Literature seminar', type: 'study', weekly: true, day: 2, start: '14:00', end: '15:00', note: 'bring the analysis sheet', links: [] },
      { id: uid(), title: 'Biology lab', type: 'lecture', weekly: true, day: 3, start: '10:00', end: '12:00', note: 'lab coat needed', links: [] },
      { id: uid(), title: 'Study circle with the girls', type: 'study', weekly: true, day: 4, start: '16:00', end: '18:00', note: 'library, third floor', links: [] }
    );

    DB.tasks.push(
      { id: uid(), title: 'Revise chapter 4 — genetics', urgency: 'high', deadline: dayAt(1, 18), note: 'pages 112–140', links: [], done: false, createdAt: Date.now() },
      { id: uid(), title: 'Print the lab report', urgency: 'medium', deadline: dayAt(2, 9), note: '', links: [], done: false, createdAt: Date.now() },
      { id: uid(), title: 'Past paper — calculus 2023', urgency: 'critical', deadline: dayAt(3, 20), note: 'timed, no notes', links: [], done: false, createdAt: Date.now() }
    );

    save();
    renderAll();
    toast('A sample week is planted — edit or remove anything ✧');
  }

  /* =========================================================
     BOOT
     ========================================================= */
  function renderAll() {
    renderCalendar();
    renderTasks();
    renderMaterials();
  }

  function boot() {
    $('#userName').textContent = user.nickname;
    $('#brandOrb').textContent = user.emoji;
    $('#greeting').textContent = greet();

    renderVerse();
    tickClock();
    setInterval(tickClock, 1000);

    renderAll();

    /* tabs */
    $$('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        $$('.tab').forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        ['calendar', 'tasks', 'materials'].forEach(function (name) {
          $('#tab-' + name).classList.toggle('hidden', name !== tab.dataset.tab);
        });
      });
    });

    /* week nav */
    $('#prevWeek').addEventListener('click', function () { weekOffset -= 1; renderCalendar(); });
    $('#nextWeek').addEventListener('click', function () { weekOffset += 1; renderCalendar(); });
    $('#thisWeek').addEventListener('click', function () { weekOffset = 0; renderCalendar(); });

    /* verse */
    $('#newVerseBtn').addEventListener('click', function () {
      verseIndex += 1;
      renderVerse();
    });

    /* buttons */
    $('#addEventBtn').addEventListener('click', function () { openEventModal(null, null); });
    $('#addTaskBtn').addEventListener('click', function () { openTaskModal(null); });
    $('#addMaterialBtn').addEventListener('click', function () { openMaterialModal(null); });

    /* task filters + sort */
    $$('[data-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        taskFilter = chip.dataset.filter;
        $$('[data-filter]').forEach(function (c) { c.classList.toggle('active', c === chip); });
        renderTasks();
      });
    });

    $('#taskSort').addEventListener('change', function (e) {
      taskSort = e.target.value;
      renderTasks();
    });

    /* logout */
    $('#logoutBtn').addEventListener('click', function () {
      localStorage.removeItem(SESSION_KEY);
      window.location.href = 'index.html';
    });
  }

  boot();
})();
