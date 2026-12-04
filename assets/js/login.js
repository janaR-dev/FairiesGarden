/* Login: pick a name, type a birthday, get a session in localStorage. */
(function () {
  'use strict';

  const USERS = window.FAIRY_USERS;
  const ORDER = window.FAIRY_USER_ORDER;
  const SESSION_KEY = 'fairyStudy.session';

  const $ = (s, r) => (r || document).querySelector(s);

  const grid = $('#nameGrid');
  const form = $('#loginForm');
  const passInput = $('#passInput');
  const passLabel = $('#passLabel');
  const passEye = $('#passEye');
  const errorEl = $('#loginError');
  const enterBtn = $('#enterBtn');
  const backLink = $('#backLink');

  let selected = null;

  /* ---------- verses ---------- */
  const VERSES = [
    ['\u0648\u0642\u0644 \u0631\u0628 \u0632\u062f\u0646\u064a \u0639\u0644\u0645\u0627', '“My Lord, increase me in knowledge.” — Ta-Ha 20:114'],
    ['\u0641\u0625\u0646 \u0645\u0639 \u0627\u0644\u0639\u0633\u0631 \u064a\u0633\u0631\u0627', '“So indeed, with hardship comes ease.” — Ash-Sharh 94:5'],
    ['\u0648\u0642\u0644 \u0627\u0639\u0645\u0644\u0648\u0627 \u0641\u0633\u064a\u0631\u0649 \u0627\u0644\u0644\u0647 \u0639\u0645\u0644\u0643\u0645', '“And say: work, for Allah will see your deeds.” — At-Tawbah 9:105']
  ];
  const verse = VERSES[Math.floor(Math.random() * VERSES.length)];
  $('#loginVerse').innerHTML = '<span class="v-ar" dir="rtl" lang="ar">' + verse[0] + '</span><br><span class="v-en">' + verse[1] + '</span>';

  /* ---------- build the name cards ---------- */
  ORDER.forEach(function (id) {
    const u = USERS[id];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'name-card';
    card.dataset.id = id;
    card.style.setProperty('--u', u.swatch);
    card.innerHTML =
      '<span class="orb" aria-hidden="true">' + u.emoji + '</span>' +
      '<span class="nc-name">' + u.name + '</span>' +
      '<span class="nc-tag">' + u.tag + '</span>';
    card.addEventListener('click', function () { choose(id); });
    grid.appendChild(card);
  });

  function choose(id) {
    selected = id;
    const u = USERS[id];
    Array.prototype.forEach.call(grid.children, function (c) {
      c.classList.toggle('sel', c.dataset.id === id);
    });
    document.documentElement.dataset.theme = u.theme;
    passInput.disabled = false;
    enterBtn.disabled = false;
    passInput.value = '';
    passLabel.textContent = 'Hello ' + u.nickname + ' ✧ type your birthday';
    errorEl.textContent = '';
    passInput.focus();
  }

  /* ---------- show / hide ---------- */
  passEye.addEventListener('click', function () {
    const showing = passInput.type === 'text';
    passInput.type = showing ? 'password' : 'text';
    passEye.classList.toggle('on', !showing);
    passEye.textContent = showing ? '✧' : '✦';
    passInput.focus();
  });

  /* ---------- submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!selected) return;

    const typed = passInput.value.trim();
    if (!typed) {
      fail('Your birthday, sweet fairy ✧');
      return;
    }
    if (!window.checkPassword(selected, typed)) {
      fail("That's not quite your birthday 🌸 try again");
      return;
    }

    localStorage.setItem(SESSION_KEY, JSON.stringify({ id: selected, since: Date.now() }));
    enterBtn.textContent = 'Welcome ✧';
    document.body.classList.add('leaving');
    setTimeout(function () { window.location.href = 'app.html'; }, 420);
  });

  function fail(message) {
    errorEl.textContent = message;
    passInput.value = '';
    passInput.focus();
    form.classList.remove('shake');
    void form.offsetWidth;
    form.classList.add('shake');
  }

  passInput.addEventListener('input', function () {
    errorEl.textContent = '';
    passInput.parentElement.classList.remove('shake');
  });

  /* ---------- session already there? ---------- */
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (session && USERS[session.id]) {
      backLink.classList.remove('hidden');
      backLink.textContent = '↩ back to ' + USERS[session.id].nickname + "'s garden";
    }
  } catch (err) { /* ignore */ }
})();
