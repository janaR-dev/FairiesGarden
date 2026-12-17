/* Butterflies — pure decoration for the light themes, shared by both pages. */
(function () {
  'use strict';

  const layer = document.getElementById('butterflies');
  if (!layer) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = reduced ? 0 : 8;

  const palettes = [
    ['#ff8fbe', '#ffd6e8'],
    ['#c08cff', '#ead9ff'],
    ['#ffb36b', '#ffe3c2'],
    ['#7fc0ff', '#d6ebff'],
    ['#ff9ad1', '#ffe0f0']
  ];

  for (let i = 0; i < count; i++) {
    const b = document.createElement('span');
    b.className = 'butterfly';
    const c = palettes[i % palettes.length];

    const dur = 26 + Math.random() * 22;
    b.style.setProperty('--bf1', c[0]);
    b.style.setProperty('--bf2', c[1]);
    b.style.setProperty('--sz', (16 + Math.random() * 14).toFixed(1) + 'px');
    b.style.setProperty('--y', (6 + Math.random() * 78).toFixed(1) + 'vh');
    b.style.setProperty('--bob', (4 + Math.random() * 6).toFixed(1) + 'vh');
    b.style.setProperty('--tilt', (Math.random() * 20 - 10).toFixed(1) + 'deg');
    b.style.setProperty('--op', (0.55 + Math.random() * 0.35).toFixed(2));
    b.style.animationDuration = dur.toFixed(1) + 's';
    b.style.animationDelay = (-Math.random() * dur).toFixed(1) + 's';

    if (Math.random() < 0.5) b.classList.add('flip');

    b.innerHTML = '<span class="bf-wing l"></span><span class="bf-wing r"></span><span class="bf-body"></span>';
    layer.appendChild(b);
  }
})();
