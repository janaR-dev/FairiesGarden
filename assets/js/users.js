/* ============================================================
   Fairy Study Garden — the four friends
   Shared by the login page and the dashboard.
   ============================================================ */
(function () {
  'use strict';

  window.FAIRY_USERS = {
    rodina: {
      id: 'rodina',
      name: 'Rodina',
      nickname: 'Rody',
      password: '852007',
      birthday: '8 May 2007',
      theme: 'rodina',
      emoji: '\uD83C\uDF37',          /* tulip */
      tag: 'rose petal pink',
      swatch: '#ff7fb2'
    },
    hager: {
      id: 'hager',
      name: 'Hager',
      nickname: 'Hager',
      password: '252007',
      birthday: '2 May 2007',
      theme: 'hager',
      emoji: '\uD83E\uDEBB',          /* hyacinth */
      tag: 'pinkish purple',
      swatch: '#b87af0'
    },
    basmala: {
      id: 'basmala',
      name: 'Basmala',
      nickname: 'Basmala',
      password: '972007',
      birthday: '9 July 2007',
      theme: 'basmala',
      emoji: '\uD83C\uDF19',          /* crescent moon */
      tag: 'midnight blue',
      swatch: '#5b8cff'
    },
    jana: {
      id: 'jana',
      name: 'Jana',
      nickname: 'Jana',
      password: '652006',
      birthday: '6 May 2006',
      theme: 'jana',
      emoji: '\u2728',                /* sparkles */
      tag: 'blue & violet',
      swatch: '#8f6cff'
    }
  };

  window.FAIRY_USER_ORDER = ['rodina', 'hager', 'basmala', 'jana'];

  /* The birthday is written as day + month + year (e.g. 8 / 5 / 2007 -> 852007).
     We accept the compact form, zero-padded forms and slashed forms so nobody
     gets locked out by a leading zero. */
  function variants(pw) {
    const digits = String(pw || '').replace(/\D/g, '');
    if (digits.length !== 6) return [digits];
    const d = digits[0];
    const m = digits[1];
    const y = digits.slice(2);
    return [
      d + m + y,
      '0' + d + m + y,
      d + '0' + m + y,
      '0' + d + '0' + m + y
    ];
  }

  window.birthdayVariants = variants;

  window.checkPassword = function (userId, input) {
    const user = window.FAIRY_USERS[userId];
    if (!user) return false;
    const typed = String(input || '').replace(/\D/g, '');
    if (!typed) return false;
    return variants(user.password).indexOf(typed) !== -1;
  };
})();
