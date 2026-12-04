/* Floating fairy dust — pure decoration, shared by both pages. */
(function () {
  'use strict';

  const layer = document.getElementById('dust');
  if (!layer) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = reduced ? 0 : 30;

  for (let i = 0; i < count; i++) {
    const mote = document.createElement('span');
    mote.className = 'mote';
    mote.style.left = (Math.random() * 100).toFixed(2) + '%';
    mote.style.animationDelay = (Math.random() * 20).toFixed(2) + 's';
    mote.style.animationDuration = (16 + Math.random() * 18).toFixed(1) + 's';
    mote.style.setProperty('--sz', (2 + Math.random() * 5).toFixed(1) + 'px');
    mote.style.setProperty('--op', (0.25 + Math.random() * 0.5).toFixed(2));
    layer.appendChild(mote);
  }
})();
