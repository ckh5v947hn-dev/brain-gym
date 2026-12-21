'use strict';
/* Small helpers with no screen code, so the math can be tested on its own. */

const R = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmtTime = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const tidy = v => +(+v).toFixed(6);
const isDec = (v, dp) => Math.abs(v * 10 ** dp - Math.round(v * 10 ** dp)) < 1e-7;
/* Keep trying until the result passes the check. */
const tryGen = (fn, ok, n = 400) => { let r; for (let i = 0; i < n; i++) { r = fn(); if (!ok || ok(r)) return r; } return r; };
const sameNum = (str, a) => str !== '' && str !== '.' && Math.abs(parseFloat(str) - a) < 1e-6;
const plain = html => String(html).replace(/<[^>]+>/g, '');
/* true on phones and tablets (finger, no mouse); tx() picks the right wording */
const TOUCH = typeof window !== 'undefined' && typeof matchMedia === 'function'
  && (('ontouchstart' in window) || navigator.maxTouchPoints > 0) && matchMedia('(pointer: coarse)').matches;
const tx = (mouse, touch) => TOUCH ? touch : mouse;
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
