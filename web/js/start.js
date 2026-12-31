import { Spiel } from './spiel.js';
const L = document.getElementById('laden'), B = document.getElementById('balken'), T = document.getElementById('ladetext');
try {
  const s = window.spiel = new Spiel(document.getElementById('bild')); await s.laden(f => { B.style.width = Math.round(f * 100) + '%'; }); L.classList.add('fort'); setTimeout(() => L.remove(), 900); s.ui.titel(); if (!new URLSearchParams(location.search).has('pruef')) s.start();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { s.sichere(); s.ton.k && s.ton.k.suspend(); } else s.ton.k && s.ton.k.resume(); }); addEventListener('pagehide', () => s.sichere());
  if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => { s.sichere(); return {}; });
  for (const q of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(q, e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('.inhalt,.ed-liste,.ed-feld,textarea')) e.preventDefault(); }, { passive: false });
} catch (e) { console.error(e); T.textContent = /WebGL|context/i.test(String(e)) ? 'Dieser Browser liefert kein WebGL 2. In Safari unter iPadOS 15 oder neuer läuft das Spiel.' : 'Beim Laden ist ein Fehler aufgetreten: ' + (e && e.message || e) + ' Seite neu laden hilft oft.'; }
