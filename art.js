/* Bauble Burst - art: palette, scenes and sprites. Everything is vector-drawn once into
   offscreen canvases (re-rendered only on resize / theme change), so frames stay cheap. */
(() => {
'use strict';
const BB = window.BB = window.BB || {};
const R = 22, D = 44, COLS = 11, ROWH = R * Math.sqrt(3), W = COLS * D, TOP = 34;
let H = 800; // the board's height grows on tall screens (see layout in game.js)
Object.assign(BB, { R, D, COLS, ROWH, W, H, TOP, LX: W / 2, LY: H - 112 });
BB.setH = h => { H = h; Object.assign(BB, { H, LY: H - 112 }); };
const TAU = Math.PI * 2;

// ---------- helpers ----------
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const circ = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, TAU); };
const ell = (x, cx, cy, rx, ry, rot = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, TAU); };
const rng = seed => { let s = Math.abs(Math.floor(seed)) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
function rrect(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
function star(x, cx, cy, n, r1, r2, rot = -Math.PI / 2) { x.beginPath(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); }
const hexN = h => parseInt(h.slice(1), 16);
const rgba = (h, a) => { const n = hexN(h); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const shade = (h, p) => { const n = hexN(h), f = v => p < 0 ? v * (1 + p / 100) : v + (255 - v) * p / 100; return `rgb(${f(n >> 16) | 0},${f(n >> 8 & 255) | 0},${f(n & 255) | 0})`; };
BB.util = { cv, circ, ell, rng, rrect, star, rgba, shade, TAU };

// ---------- palette (each colour also has its own motif, so colour-blind players can tell them apart) ----------
BB.COLORS = [
  { name: 'Cranberry', base: '#e8173f', light: '#ff9aae', dark: '#5e0016', m: 'band', hex: '#ff4464' },
  { name: 'Gold', base: '#f7b500', light: '#fff3b0', dark: '#7a4300', m: 'swirl', hex: '#ffc83a' },
  { name: 'Pine', base: '#17ad5c', light: '#a6f5c6', dark: '#033d1c', m: 'zig', hex: '#3ddc84' },
  { name: 'Sapphire', base: '#2a7ff2', light: '#a8d6ff', dark: '#06276b', m: 'stars', hex: '#4fa0ff' },
  { name: 'Plum', base: '#9a45f0', light: '#e0bdff', dark: '#33086b', m: 'dots', hex: '#bb7dff' },
  { name: 'Frost', base: '#d3e6f5', light: '#ffffff', dark: '#4f6c88', m: 'flake', hex: '#e8f4ff' },
];
BB.LIGHTS = ['#ff4d5e', '#ffd166', '#5cc8ff', '#7dff9a', '#ff9cf0'];

// ---------- settings: one per advent door, cycling ----------
BB.THEMES = [
  { name: 'Midnight Pines', seed: 11, sky: ['#050d28', '#10285a', '#2b5798'], far: '#1c3a70', mid: '#132a52', near: '#e3ecfb', pine: '#0b1a36', tree: ['#2b8a57', '#0d3f2b'], snowTree: 1, moon: 1, stars: 1, dim: 'rgba(4,10,32,.28)', accent: '#8fd3ff', accent2: '#ffd166', panel: 'rgba(8,18,46,.78)' },
  { name: 'Northern Lights', seed: 23, sky: ['#020a14', '#072433', '#0f4046'], far: '#0c2c39', mid: '#08202a', near: '#d9f3ef', pine: '#04141a', tree: ['#23805e', '#083524'], snowTree: 1, aurora: ['#3dffb4', '#8a6bff'], stars: 1, dim: 'rgba(2,12,20,.26)', accent: '#5cffc4', accent2: '#c79bff', panel: 'rgba(3,24,32,.78)' },
  { name: 'Village Eve', seed: 37, sky: ['#1a0f33', '#4b2457', '#c4627a'], far: '#3c2249', mid: '#2a1838', near: '#f6e8f0', pine: '#1a0f26', tree: ['#2f8a4c', '#0f3d1e'], cabins: 1, stars: 1, snowTree: 1, dim: 'rgba(20,8,30,.28)', accent: '#ffb27a', accent2: '#ffd166', panel: 'rgba(34,12,42,.8)' },
  { name: 'Candy Lane', seed: 41, sky: ['#ff6fa6', '#ffadcb', '#ffe3ee'], far: '#ff93bd', mid: '#ffbfd6', near: '#fff4f8', pine: '#e0578c', tree: ['#3cc492', '#0f6a4a'], candy: 1, dim: 'rgba(80,10,50,.2)', accent: '#ff4f93', accent2: '#5fe0b0', panel: 'rgba(92,16,60,.8)' },
  { name: 'Ice Palace', seed: 53, sky: ['#061a33', '#1b5a91', '#8fd8ff'], far: '#2d6fa4', mid: '#1b4f7e', near: '#ecf9ff', pine: '#123c63', tree: ['#4aa6d6', '#123f6d'], snowTree: 1, ice: 1, stars: 1, dim: 'rgba(4,20,45,.3)', accent: '#7fe7ff', accent2: '#ffffff', panel: 'rgba(6,30,62,.8)' },
  { name: 'Christmas Morning', seed: 67, sky: ['#ff9773', '#ffcb98', '#fff1d8'], far: '#eaa49c', mid: '#d98a8c', near: '#fffaf2', pine: '#7a4a5e', tree: ['#34985a', '#11562d'], sun: 1, snowTree: 1, dim: 'rgba(40,10,10,.2)', accent: '#ff6b4a', accent2: '#ffd166', panel: 'rgba(74,24,26,.8)' },
];

// ---------- bauble pieces ----------
function motif(x, col, r) {
  x.save(); x.fillStyle = x.strokeStyle = col.light; x.lineCap = x.lineJoin = 'round';
  switch (col.m) {
    case 'band':
      x.globalAlpha = .3; x.fillRect(-r, -4.5, 2 * r, 9);
      x.globalAlpha = .85; for (let i = -2; i <= 2; i++) { circ(x, i * 8, 0, 1.8); x.fill(); }
      break;
    case 'swirl':
      x.globalAlpha = .24; x.rotate(-.75); for (let i = -3; i <= 3; i++) x.fillRect(i * 10 - 2.5, -r, 5, 2 * r);
      break;
    case 'zig':
      x.globalAlpha = .5; x.lineWidth = 2.4; x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(-r + i * r / 5, i % 2 ? -3 : 3); x.stroke();
      x.globalAlpha = .25; x.beginPath(); for (let i = 0; i <= 10; i++) x.lineTo(-r + i * r / 5, 10 + (i % 2 ? -2.5 : 2.5)); x.stroke();
      break;
    case 'stars':
      x.globalAlpha = .6; [[-7, -2, 3.8], [6, 5, 3.1], [3, -10, 2.3], [-3, 10, 2.4], [12, -4, 2.1]].forEach(([a, b, s]) => { star(x, a, b, 5, s, s * .45); x.fill(); });
      break;
    case 'dots':
      x.globalAlpha = .3; x.lineWidth = 1.5; ell(x, 0, 1, r * .74, r * .22); x.stroke();
      x.globalAlpha = .75; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; circ(x, Math.cos(a) * r * .74, Math.sin(a) * r * .22 + 1, 1.9); x.fill(); }
      break;
    case 'flake':
      x.globalAlpha = .6; x.strokeStyle = '#7fa6c6'; x.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -12); x.moveTo(0, -7); x.lineTo(-3.2, -10.5); x.moveTo(0, -7); x.lineTo(3.2, -10.5); x.stroke(); x.restore(); }
      break;
  }
  x.restore();
}
function rimShade(x, r, a = .34) {
  const g = x.createRadialGradient(0, 0, r * .52, 0, 0, r);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`);
  x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r);
  x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * .8, .3, 1.5); x.stroke();
}
function shine(x, r, a = 1) {
  x.save(); x.translate(-r * .36, -r * .42); x.rotate(-.7); x.scale(1, .58);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r * .48);
  g.addColorStop(0, `rgba(255,255,255,${.95 * a})`); g.addColorStop(.5, `rgba(255,255,255,${.32 * a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; circ(x, 0, 0, r * .48); x.fill(); x.restore();
  x.fillStyle = `rgba(255,255,255,${a})`; circ(x, -r * .47, -r * .5, r * .085); x.fill();
}
function cap(x, r) {
  const y = -r;
  x.strokeStyle = '#e9c45a'; x.lineWidth = 1.3; circ(x, 0, y - 5.4, 2.4); x.stroke();
  const g = x.createLinearGradient(-5, 0, 5, 0);
  g.addColorStop(0, '#8a5a00'); g.addColorStop(.35, '#fff1a8'); g.addColorStop(.7, '#d9a21b'); g.addColorStop(1, '#7a4a00');
  x.fillStyle = g; rrect(x, -5, y - 3.2, 10, 6, 1.6); x.fill();
  x.strokeStyle = 'rgba(90,50,0,.55)'; x.lineWidth = .8; x.beginPath();
  for (let i = -2.5; i <= 2.5; i += 2.5) { x.moveTo(i, y - 2.6); x.lineTo(i, y + 2.2); } x.stroke();
}
function shadow(x, r) { x.fillStyle = 'rgba(0,0,0,.24)'; circ(x, 1.3, 2.8, r); x.fill(); }
function bauble(x, col) {
  const r = R - .6; shadow(x, r);
  const g = x.createRadialGradient(-r * .3, -r * .38, r * .06, 0, 0, r * 1.04);
  g.addColorStop(0, col.light); g.addColorStop(.45, col.base); g.addColorStop(1, col.dark);
  x.fillStyle = g; circ(x, 0, 0, r); x.fill();
  x.save(); circ(x, 0, 0, r); x.clip(); motif(x, col, r); rimShade(x, r); x.restore();
  shine(x, r); cap(x, r);
}
// "Clear symbols": a bold shape on each colour, for anyone who finds the colours hard to tell apart
const SYMS = ['heart', 'star', 'tree', 'moon', 'diamond', 'flake'];
function symbol(x, i) {
  x.save(); x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = 'rgba(20,10,30,.55)'; x.lineWidth = 1.8; x.lineJoin = x.lineCap = 'round';
  x.beginPath();
  switch (SYMS[i]) {
    case 'heart': x.moveTo(0, 8.5); x.bezierCurveTo(-11, 1, -10, -9, -4.6, -9); x.bezierCurveTo(-2, -9, -.6, -7.4, 0, -5.4); x.bezierCurveTo(.6, -7.4, 2, -9, 4.6, -9); x.bezierCurveTo(10, -9, 11, 1, 0, 8.5); break;
    case 'star': star(x, 0, .5, 5, 10, 4.4); break;
    case 'tree': x.moveTo(0, -10); x.lineTo(9, 7); x.lineTo(-9, 7); x.closePath(); break;
    case 'moon': x.arc(0, 0, 9, .5, TAU - .5); x.arc(4.5, -1.2, 6.6, -1.75, 1.95, true); x.closePath(); break;
    case 'diamond': x.moveTo(0, -10); x.lineTo(7.5, 0); x.lineTo(0, 10); x.lineTo(-7.5, 0); x.closePath(); break;
    case 'flake': x.restore(); x.save(); x.strokeStyle = 'rgba(20,30,60,.8)'; x.lineWidth = 3.4; x.lineCap = 'round';
      for (let k = 0; k < 3; k++) { x.save(); x.rotate(k * Math.PI / 3); x.beginPath(); x.moveTo(0, -9.5); x.lineTo(0, 9.5); x.moveTo(-3, -7); x.lineTo(0, -4.5); x.lineTo(3, -7); x.moveTo(-3, 7); x.lineTo(0, 4.5); x.lineTo(3, 7); x.stroke(); x.restore(); }
      x.restore(); return;
  }
  x.stroke(); x.fill(); x.restore();
}
function iceCoat(x) {
  const r = R - .6;
  const g = x.createRadialGradient(-r * .3, -r * .35, 1, 0, 0, r);
  g.addColorStop(0, 'rgba(245,253,255,.62)'); g.addColorStop(.6, 'rgba(190,232,252,.28)'); g.addColorStop(1, 'rgba(150,210,245,.7)');
  x.fillStyle = g; circ(x, 0, 0, r); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1.1; x.beginPath();
  x.moveTo(-9, -12); x.lineTo(-2, -4); x.lineTo(-7, 4); x.moveTo(-2, -4); x.lineTo(6, -2); x.lineTo(12, 6); x.moveTo(6, -2); x.lineTo(8, -10); x.moveTo(-7, 4); x.lineTo(-2, 12); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.85)'; [[-12, 8], [10, 12], [13, -6], [-4, 15], [2, 6]].forEach(([a, b]) => { circ(x, a, b, 1.1); x.fill(); });
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.6; circ(x, 0, 0, r - .8); x.stroke();
  shine(x, r, .8);
}
function glass(x, r, tint) {
  const g = x.createRadialGradient(-r * .3, -r * .3, 2, 0, 0, r);
  g.addColorStop(0, tint + '.10)'); g.addColorStop(.75, tint + '.16)'); g.addColorStop(1, tint + '.45)');
  x.fillStyle = g; circ(x, 0, 0, r); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.2; circ(x, 0, 0, r - .6); x.stroke();
}
const GIFTS = [['#e3263f', '#ffd257'], ['#18a558', '#ff4561'], ['#2f7ff0', '#ffffff'], ['#f2b705', '#d6173a']];
BB.GIFTS = GIFTS;
function giftBox(x, [box, rib], s = 1) {
  x.save(); x.scale(s, s);
  const g = x.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, shade(box, 28)); g.addColorStop(1, shade(box, -38));
  x.fillStyle = g; rrect(x, -12, -5, 24, 18, 2.5); x.fill();
  x.fillStyle = shade(box, 14); rrect(x, -14, -10, 28, 7, 2); x.fill();
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(-12, -3, 24, 1.6);
  x.fillStyle = rib; x.fillRect(-2.6, -10, 5.2, 23);
  ell(x, -5.5, -13, 5.6, 3.4, -.5); x.fill(); ell(x, 5.5, -13, 5.6, 3.4, .5); x.fill();
  x.fillStyle = shade(rib, -20); circ(x, 0, -12, 2.5); x.fill();
  x.restore();
}
function gift(x, gv) { const r = R - .6; shadow(x, r); glass(x, r, 'rgba(255,240,225,'); giftBox(x, gv); shine(x, r, .75); }
// moods: 'cold' (frozen: blue-ish, worried, frosty antlers, a drip on the nose), 'happy' (^ ^),
// 'calm' (cosy by the fire), 'sleep' (eyes shut)
function deerHead(x, mood = 'cold') {
  const cold = mood === 'cold';
  x.strokeStyle = cold ? '#cfe4f2' : '#d2a56b'; x.lineWidth = 2.3; x.lineCap = 'round'; x.beginPath();
  x.moveTo(-5, -7); x.quadraticCurveTo(-11, -14, -10, -21); x.moveTo(-8.5, -13); x.lineTo(-15, -15); x.moveTo(-10, -18); x.lineTo(-6, -22);
  x.moveTo(5, -7); x.quadraticCurveTo(11, -14, 10, -21); x.moveTo(8.5, -13); x.lineTo(15, -15); x.moveTo(10, -18); x.lineTo(6, -22); x.stroke();
  if (cold) { x.fillStyle = '#ffffff'; [[-10, -21], [-15, -15], [-6, -22], [10, -21], [15, -15], [6, -22]].forEach(([a, b]) => { circ(x, a, b, 1.4); x.fill(); }); }
  x.fillStyle = cold ? '#5d7a98' : '#7a4825'; ell(x, -9.5, -5, 5.5, 2.6, -.5); x.fill(); ell(x, 9.5, -5, 5.5, 2.6, .5); x.fill();
  const g = x.createRadialGradient(-2, -3, 1, 0, 0, 11);
  g.addColorStop(0, cold ? '#aac4dc' : '#c58550'); g.addColorStop(1, cold ? '#5c7c9c' : '#7e4b26');
  x.fillStyle = g; ell(x, 0, 0, 8.5, 10); x.fill();
  x.fillStyle = cold ? '#dceaf5' : '#e0b688'; ell(x, 0, 5.5, 6, 4.6); x.fill();
  x.lineCap = 'round';
  if (mood === 'happy') {
    x.strokeStyle = '#1b0f08'; x.lineWidth = 1.5; x.beginPath();
    x.arc(-3.4, -1, 2.2, Math.PI * 1.1, Math.PI * 1.9); x.moveTo(3.4 + 2.2 * Math.cos(Math.PI * 1.1), -1 + 2.2 * Math.sin(Math.PI * 1.1)); x.arc(3.4, -1, 2.2, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
    x.fillStyle = 'rgba(255,120,150,.6)'; circ(x, -6, 2.2, 1.7); x.fill(); circ(x, 6, 2.2, 1.7); x.fill();
  } else if (mood === 'sleep') {
    x.strokeStyle = '#1b0f08'; x.lineWidth = 1.3; x.beginPath();
    x.arc(-3.4, -2.6, 2, Math.PI * .15, Math.PI * .85); x.moveTo(3.4 + 2 * Math.cos(Math.PI * .15), -2.6 + 2 * Math.sin(Math.PI * .15)); x.arc(3.4, -2.6, 2, Math.PI * .15, Math.PI * .85); x.stroke();
  } else {
    const up = cold ? -.7 : 0;
    x.fillStyle = '#fff'; circ(x, -3.4, -2, 2.1); x.fill(); circ(x, 3.4, -2, 2.1); x.fill();
    x.fillStyle = '#1b0f08'; circ(x, -3.1, -1.7 + up, cold ? 1 : 1.25); x.fill(); circ(x, 3.1, -1.7 + up, cold ? 1 : 1.25); x.fill();
    if (cold) { // worried brows
      x.strokeStyle = '#26384e'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(-6, -4.6); x.lineTo(-1.8, -6.4); x.moveTo(6, -4.6); x.lineTo(1.8, -6.4); x.stroke();
    }
  }
  x.fillStyle = cold ? '#ff6f80' : '#ff2a3a'; circ(x, 0, 4.6, 2.9); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; circ(x, -.8, 3.6, .9); x.fill();
  x.lineWidth = 1.2;
  if (cold) {
    x.strokeStyle = '#33465e'; x.beginPath(); x.arc(0, 10.6, 2, Math.PI * 1.15, Math.PI * 1.85); x.stroke(); // little frown
    x.fillStyle = 'rgba(225,246,255,.95)'; x.beginPath(); x.moveTo(1.2, 7.2); x.lineTo(2.8, 7.2); x.lineTo(2.1, 10); x.closePath(); x.fill(); // icicle drip
  } else { x.strokeStyle = '#4a2a14'; x.beginPath(); x.arc(0, 7.2, 2, Math.PI * .2, Math.PI * .8); x.stroke(); }
}
BB.drawDeerHead = deerHead;
function deer(x) {
  const r = R - .6; shadow(x, r);
  const g = x.createRadialGradient(-r * .3, -r * .35, 2, 0, 0, r);
  g.addColorStop(0, 'rgba(235,250,255,.9)'); g.addColorStop(.6, 'rgba(150,215,245,.75)'); g.addColorStop(1, 'rgba(60,130,195,.9)');
  x.fillStyle = g; circ(x, 0, 0, r); x.fill();
  x.save(); x.translate(0, 4); deerHead(x, 'cold'); x.restore();
  x.fillStyle = 'rgba(215,242,255,.3)'; circ(x, 0, 0, r); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-15, 6); x.lineTo(-10, 2); x.lineTo(-12, -4); x.moveTo(12, 10); x.lineTo(16, 4); x.stroke();
  x.lineWidth = 1.6; circ(x, 0, 0, r - .8); x.stroke();
  shine(x, r, .95);
  // snow on top and icicles hanging off the bottom
  x.fillStyle = '#f4fbff'; ell(x, -5, -r + 1.5, 7, 3, -.2); x.fill(); ell(x, 4, -r + 1, 6, 2.6, .25); x.fill();
  for (const [dx, len] of [[-11, 5], [-5, 8], [1, 6], [7, 9], [12, 4.5]]) {
    const y0 = Math.sqrt(r * r - dx * dx) - 1.5;
    const ig = x.createLinearGradient(0, y0, 0, y0 + len); ig.addColorStop(0, 'rgba(240,251,255,.98)'); ig.addColorStop(1, 'rgba(170,225,250,.75)');
    x.fillStyle = ig; x.beginPath(); x.moveTo(dx - 2, y0); x.lineTo(dx + 2, y0); x.lineTo(dx + .3, y0 + len); x.closePath(); x.fill();
  }
}
function bell(x) {
  const h = x.createRadialGradient(0, 0, 4, 0, 0, R); h.addColorStop(0, 'rgba(255,220,120,.4)'); h.addColorStop(1, 'rgba(255,220,120,0)');
  x.fillStyle = h; circ(x, 0, 0, R); x.fill();
  x.save(); x.translate(0, 2);
  x.beginPath(); x.moveTo(-14, 10); x.bezierCurveTo(-11, 4, -10, -3, -9, -7); x.quadraticCurveTo(-8, -15, 0, -15); x.quadraticCurveTo(8, -15, 9, -7); x.bezierCurveTo(10, -3, 11, 4, 14, 10); x.quadraticCurveTo(0, 14, -14, 10); x.closePath();
  const g = x.createLinearGradient(-14, 0, 14, 0); g.addColorStop(0, '#7a4a00'); g.addColorStop(.3, '#ffeaa6'); g.addColorStop(.6, '#f2b705'); g.addColorStop(1, '#7a4a00');
  x.fillStyle = g; x.fill();
  x.fillStyle = '#c48a10'; ell(x, 0, 10, 14, 3.2); x.fill();
  x.fillStyle = '#6a3c00'; circ(x, 0, 13, 3); x.fill();
  x.fillStyle = '#1f8a46'; ell(x, -9, -15, 6, 2.6, .4); x.fill(); ell(x, 9, -15, 6, 2.6, -.4); x.fill();
  x.fillStyle = '#e3173e'; circ(x, -2.5, -16, 2.6); x.fill(); circ(x, 2.5, -16, 2.6); x.fill(); circ(x, 0, -19, 2.4); x.fill();
  x.restore();
  x.fillStyle = 'rgba(255,255,255,.85)'; ell(x, -5, -6, 2, 5, .2); x.fill();
}
function coal(x) {
  const r = R - 1, rnd = rng(77);
  x.fillStyle = 'rgba(0,0,0,.28)'; circ(x, 1.5, 3, r); x.fill();
  const pts = []; for (let i = 0; i < 11; i++) { const a = i / 11 * TAU, rr = r * (.84 + rnd() * .16); pts.push([Math.cos(a) * rr, Math.sin(a) * rr]); }
  x.beginPath(); pts.forEach(p => x.lineTo(p[0], p[1])); x.closePath();
  const g = x.createRadialGradient(-6, -7, 2, 0, 0, r); g.addColorStop(0, '#5d5d68'); g.addColorStop(.5, '#26262d'); g.addColorStop(1, '#0b0b0e');
  x.fillStyle = g; x.fill();
  for (let i = 0; i < 6; i++) { const a = pts[i * 2 % 11], b = pts[(i * 2 + 1) % 11]; x.fillStyle = `rgba(255,255,255,${.04 + rnd() * .07})`; x.beginPath(); x.moveTo(rnd() * 8 - 4, rnd() * 8 - 4); x.lineTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.closePath(); x.fill(); }
  x.strokeStyle = 'rgba(255,120,40,.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-6, 6); x.lineTo(-1, 3); x.lineTo(4, 8); x.moveTo(2, -8); x.lineTo(7, -4); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.75)'; [[-8, -9], [6, -12], [10, 4]].forEach(([a, b]) => { circ(x, a, b, 1); x.fill(); });
}
function rainbow(x) {
  const r = R - .6; shadow(x, r);
  let g;
  if (x.createConicGradient) { g = x.createConicGradient(0, 0, 0); BB.COLORS.forEach((c, i) => g.addColorStop(i / 6, c.base)); g.addColorStop(1, BB.COLORS[0].base); }
  else { g = x.createLinearGradient(-r, -r, r, r); BB.COLORS.forEach((c, i) => g.addColorStop(i / 5, c.base)); }
  x.fillStyle = g; circ(x, 0, 0, r); x.fill();
  const w = x.createRadialGradient(0, 0, 0, 0, 0, r); w.addColorStop(0, 'rgba(255,255,255,.85)'); w.addColorStop(.55, 'rgba(255,255,255,.15)'); w.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = w; circ(x, 0, 0, r); x.fill();
  x.save(); circ(x, 0, 0, r); x.clip(); rimShade(x, r, .3); x.restore();
  x.fillStyle = '#fff'; star(x, 0, 1, 5, 11, 4.6); x.fill();
  x.strokeStyle = '#ffd34d'; x.lineWidth = 1.2; x.stroke();
  shine(x, r); cap(x, r);
}
// Blitzy's happy face: closed "^ ^" eyes, rosy cheeks, a smile and that nose.
// Face coords: head centred at (0,3), radius ~15; antlers reach y = -29; nose at (0,7.5).
BB.drawBlitzyFace = (x, happy = false) => {
  const h = x.createRadialGradient(0, 4, 8, 0, 2, 30); h.addColorStop(0, 'rgba(255,80,50,.5)'); h.addColorStop(1, 'rgba(255,80,50,0)');
  x.fillStyle = h; circ(x, 0, 2, 30); x.fill();
  x.strokeStyle = '#d9ad72'; x.lineWidth = 2.8; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath();
  for (const d of [-1, 1]) {
    x.moveTo(7 * d, -8); x.quadraticCurveTo(12 * d, -18, 9 * d, -27);
    x.moveTo(10.5 * d, -16); x.lineTo(18 * d, -20); x.moveTo(10.6 * d, -22); x.lineTo(15 * d, -27);
  }
  x.stroke();
  for (const d of [-1, 1]) {
    x.fillStyle = '#8a5530'; ell(x, 15 * d, -3, 6.2, 3.2, .5 * d); x.fill();
    x.fillStyle = '#e2b98a'; ell(x, 15.4 * d, -3, 3.4, 1.5, .5 * d); x.fill();
  }
  let g = x.createRadialGradient(-4, -3, 2, 0, 3, 16); g.addColorStop(0, '#d6975c'); g.addColorStop(1, '#7a4825');
  x.fillStyle = g; ell(x, 0, 3, 15, 14.5); x.fill();
  x.fillStyle = '#ecc89c'; ell(x, 0, 10, 9.6, 7); x.fill();
  x.strokeStyle = '#2a160a'; x.lineWidth = 2.4;
  if (happy) { // closed, smiling "^ ^" eyes: only when he hits
    x.beginPath(); x.arc(-6, 1.2, 3.6, Math.PI * 1.12, Math.PI * 1.88); x.moveTo(6 + 3.6 * Math.cos(Math.PI * 1.12), 1.2 + 3.6 * Math.sin(Math.PI * 1.12));
    x.arc(6, 1.2, 3.6, Math.PI * 1.12, Math.PI * 1.88); x.stroke();
  } else { // normal open eyes with a glint
    for (const d of [-1, 1]) { x.fillStyle = '#2a160a'; ell(x, 6 * d, -.2, 2.3, 2.9, 0); x.fill(); x.fillStyle = '#fff'; circ(x, 6 * d + .8, -1.2, .8); x.fill(); }
  }
  x.fillStyle = 'rgba(255,105,140,.6)'; circ(x, -10.5, 6.5, 2.7); x.fill(); circ(x, 10.5, 6.5, 2.7); x.fill();
  x.lineWidth = 1.8; x.beginPath(); x.arc(0, 10.5, 4.2, Math.PI * .18, Math.PI * .82); x.stroke();
  g = x.createRadialGradient(-1.4, 6, .5, 0, 7.5, 5); g.addColorStop(0, '#ffd0c8'); g.addColorStop(.35, '#ff3344'); g.addColorStop(1, '#a3001c');
  x.fillStyle = g; circ(x, 0, 7.5, 4.8); x.fill();
  x.fillStyle = 'rgba(255,255,255,.85)'; circ(x, -1.6, 6, 1.1); x.fill();
};
function bomb(x) { BB.drawBlitzyFace(x); }
// Santa's sleigh as a bonus bauble: a warm gold glow with the little red sleigh, piled with presents
function sleighB(x) {
  const h = x.createRadialGradient(0, 2, 5, 0, 0, 30); h.addColorStop(0, 'rgba(255,214,102,.6)'); h.addColorStop(1, 'rgba(255,214,102,0)');
  x.fillStyle = h; circ(x, 0, 0, 30); x.fill();
  x.save(); x.translate(2, 14); x.rotate(-.1); x.scale(.58, .58);
  [[-22, '#2f7ff0', '#ffd257', 16], [-2, '#18a558', '#fff', 20], [16, '#ffd257', '#d81e3c', 14]].forEach(([gx, c, r, s]) => {
    x.fillStyle = c; rrect(x, gx - s / 2, -19 - s, s, s, 2); x.fill(); x.fillStyle = r; x.fillRect(gx - 1.6, -19 - s, 3.2, s); x.fillRect(gx - s / 2, -19 - s * .55, s, 3);
  });
  BB.drawSleigh(x, 0, false); x.restore();
  x.fillStyle = '#fff6c8'; star(x, -17, -14, 4, 4, 1.4); x.fill(); star(x, 18, -18, 4, 3, 1.1); x.fill();
}
// The gobble goblin: an original cheeky green imp with pointy ears and a sly grin. He gobbles baubles,
// and burps a few back. Face coords like Blitzy's: head centred at (0,2), radius ~14.
BB.drawGoblin = (x, mood = 'sly') => {
  const h = x.createRadialGradient(0, 2, 6, 0, 2, 30); h.addColorStop(0, 'rgba(110,230,90,.5)'); h.addColorStop(1, 'rgba(110,230,90,0)');
  x.fillStyle = h; circ(x, 0, 2, 30); x.fill();
  for (const d of [-1, 1]) { // long pointy ears with a pink inside and a little droop at the tip
    x.fillStyle = '#3f9a34'; x.beginPath(); x.moveTo(9 * d, -6); x.quadraticCurveTo(22 * d, -16, 29 * d, -11); x.quadraticCurveTo(22 * d, -4, 11 * d, 4); x.closePath(); x.fill();
    x.fillStyle = '#f29aa8'; x.beginPath(); x.moveTo(11 * d, -4); x.quadraticCurveTo(20 * d, -11, 25 * d, -10); x.quadraticCurveTo(19 * d, -5, 12 * d, 1); x.closePath(); x.fill();
  }
  // a fuzzy round head: a soft scalloped edge reads as fur
  x.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU, rr = 14.5 + (i % 2 ? 1.3 : 0); x.lineTo(Math.cos(a) * rr, 2 + Math.sin(a) * rr); }
  const g = x.createRadialGradient(-4, -3, 2, 0, 3, 17); g.addColorStop(0, '#a6ec6c'); g.addColorStop(1, '#2f8a2a'); x.fillStyle = g; x.fill();
  x.fillStyle = '#c9f59a'; ell(x, 0, 9, 8, 5.5); x.fill(); // muzzle
  // eyes: big amber eyes under mischievous slanted brows
  for (const d of [-1, 1]) {
    x.fillStyle = '#fff6b0'; ell(x, 5.5 * d, -1, 4.2, 4.6); x.fill();
    x.fillStyle = '#2a1a06'; circ(x, 5.5 * d + (mood === 'happy' ? 0 : 1.4), -.4, 2.1); x.fill();
    x.fillStyle = '#fff'; circ(x, 5.5 * d + (mood === 'happy' ? .8 : 2.1), -1.4, .7); x.fill();
    x.strokeStyle = '#1f5a1a'; x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(9.5 * d, -7.5); x.lineTo(2.2 * d, -4.6); x.stroke();
  }
  x.fillStyle = '#2f8a2a'; ell(x, 0, 5.4, 2.4, 1.6); x.fill(); // nose
  if (mood === 'chomp') { // mouth wide open, mid-gobble
    x.fillStyle = '#3a0f14'; ell(x, .5, 10.5, 6.2, 5.2); x.fill();
    x.fillStyle = '#ff7a8a'; ell(x, .5, 13, 3.6, 2); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-3, 5.8); x.lineTo(0, 5.8); x.lineTo(-1.5, 8.4); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(1.5, 5.8); x.lineTo(4.5, 5.8); x.lineTo(3, 8.4); x.closePath(); x.fill();
    return;
  }
  // the grin: lopsided, with one tooth
  x.strokeStyle = '#1f3a10'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(-6, 9); x.quadraticCurveTo(0, mood === 'happy' ? 16 : 13.5, 7.5, 7.6); x.stroke();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(1, 11.6); x.lineTo(4, 11); x.lineTo(2.6, 13.6); x.closePath(); x.fill();
};
function goblin(x) { BB.drawGoblin(x); }
// The painter elf: an original little workshop elf in a floppy green hat, a dab of paint on one
// cheek, holding a brush dipped in `paint`. Head centred at (0,4), radius ~13.
BB.drawElf = (x, paint = '#ff4464', t = 0) => {
  const h = x.createRadialGradient(0, 0, 6, 0, 0, 30); h.addColorStop(0, rgba(paint, .45)); h.addColorStop(1, rgba(paint, 0));
  x.fillStyle = h; circ(x, 0, 0, 30); x.fill();
  // the brush, held up at the right, its tip loaded with paint
  x.save(); x.translate(15, 8); x.rotate(-.55 + Math.sin(t * 6) * .12);
  x.fillStyle = '#b07a3e'; rrect(x, -1.6, -4, 3.2, 18, 1.6); x.fill();
  x.fillStyle = '#d6dbe4'; x.fillRect(-2.4, -8, 4.8, 4.5);
  x.fillStyle = paint; x.beginPath(); x.moveTo(-2.6, -8); x.quadraticCurveTo(-3, -15, 0, -18); x.quadraticCurveTo(3, -15, 2.6, -8); x.closePath(); x.fill();
  x.restore();
  for (const d of [-1, 1]) { // pointy ears
    x.fillStyle = '#f2b48c'; x.beginPath(); x.moveTo(10 * d, 1); x.quadraticCurveTo(21 * d, -2, 22 * d, -7); x.quadraticCurveTo(16 * d, 6, 10 * d, 9); x.closePath(); x.fill();
  }
  const g = x.createRadialGradient(-4, 1, 2, 0, 5, 15); g.addColorStop(0, '#ffe1c8'); g.addColorStop(1, '#eaa47a');
  x.fillStyle = g; circ(x, 0, 5, 12.5); x.fill();
  x.fillStyle = 'rgba(255,110,120,.55)'; circ(x, -7, 9, 3.2); x.fill(); circ(x, 7, 9, 3.2); x.fill(); // rosy cheeks
  x.fillStyle = paint; ell(x, 8.5, 6.5, 2.2, 1.4, .4); x.fill(); // a dab of paint
  for (const d of [-1, 1]) { x.fillStyle = '#2a1a10'; ell(x, 4.6 * d, 4, 1.9, 2.4); x.fill(); x.fillStyle = '#fff'; circ(x, 4.6 * d + .7, 3.1, .7); x.fill(); }
  x.strokeStyle = '#7a2a1a'; x.lineWidth = 1.6; x.lineCap = 'round'; x.beginPath(); x.arc(0, 9, 4.2, .25, Math.PI - .25); x.stroke();
  x.fillStyle = '#e38a64'; ell(x, 0, 7.2, 1.8, 1.3); x.fill(); // nose
  // the floppy hat: green cone that flops to one side, a white fur band, and a gold bell
  const hg = x.createLinearGradient(-12, -22, 12, -2); hg.addColorStop(0, '#5fe07a'); hg.addColorStop(1, '#138a3c');
  x.fillStyle = hg; x.beginPath(); x.moveTo(-13, -3); x.quadraticCurveTo(-8, -20, 4, -24); x.quadraticCurveTo(16, -27, 22, -16); x.quadraticCurveTo(13, -19, 9, -13); x.lineTo(13, -3); x.closePath(); x.fill();
  x.fillStyle = '#ffd34d'; circ(x, 22, -15, 3.2); x.fill(); x.fillStyle = '#a8761c'; circ(x, 22, -14, 1); x.fill();
  x.fillStyle = '#f4f8ff'; rrect(x, -14.5, -5, 29, 6.5, 3.2); x.fill();
};
function elf(x) { BB.drawElf(x, '#ff4464'); }
// tiny trail sprites: a gold star and a snowflake
function fxStar(x) { const g = x.createRadialGradient(0, 0, 1, 0, 0, 11); g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#ffc83a'); x.fillStyle = g; star(x, 0, 0, 5, 11, 4.6); x.fill(); }
function fxFlake(x) {
  x.strokeStyle = '#f4fbff'; x.lineWidth = 2; x.lineCap = 'round';
  for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -10); x.moveTo(0, -6); x.lineTo(-3, -9); x.moveTo(0, -6); x.lineTo(3, -9); x.stroke(); x.restore(); }
}
// launcher skins: the same drum and candy barrel, in different finishes
BB.SKINS = {
  classic: { drum: ['#5d0a1c', '#c8203f', '#e8395c', '#4a0614'], top: ['#ff5b78', '#a3122f'], hole: '#3a0410', trim: '#f3c65a', stud: '#ffd34d', stripe: '#e0203f', snow: '#f4f8ff', holly: 1 },
  frost: { drum: ['#0c2a5a', '#2a6fd0', '#5aa8f5', '#08204a'], top: ['#8fd0ff', '#1f5fb8'], hole: '#06183a', trim: '#e8f4ff', stud: '#ffffff', stripe: '#3a8ff0', snow: '#ffffff', flakes: 1 },
  pine: { drum: ['#06341a', '#13844a', '#2bb36a', '#042a14'], top: ['#4fd88a', '#0e6a38'], hole: '#03200f', trim: '#f3c65a', stud: '#ff4464', stripe: '#17ad5c', snow: '#f4f8ff', holly: 1 },
  mint: { drum: ['#b9bfcc', '#ffffff', '#ffffff', '#a9b0c0'], top: ['#ffffff', '#ffd6de'], hole: '#7a0a1e', trim: '#e8203f', stud: '#e8203f', stripe: '#e8203f', snow: '#ffffff', swirl: 1 },
  night: { drum: ['#050820', '#16266a', '#2a3f98', '#040618'], top: ['#5a70d8', '#121c58'], hole: '#02041a', trim: '#ffd34d', stud: '#ffd34d', stripe: '#2c46b8', snow: '#dfe6ff', sky: 1 },
  rainbow: { drum: ['#ff4d6d', '#ffd34d', '#3ab0ff', '#a66bff'], top: ['#ffffff', '#ffe0f0'], hole: '#2a0a3a', trim: '#ffffff', stud: '#ffffff', stripe: '#ff4d6d', snow: '#ffffff', rb: 1 },
  plum: { drum: ['#2a0a4a', '#7a32c8', '#a45cf0', '#1e0638'], top: ['#c99aff', '#5a1fa0'], hole: '#170430', trim: '#ffd6f4', stud: '#ffe08a', stripe: '#9a45f0', snow: '#f8ecff' },
  gold: { drum: ['#6a3c00', '#d49a1a', '#ffd34d', '#5a3000'], top: ['#fff1a8', '#c98a12'], hole: '#4a2a00', trim: '#fff6d0', stud: '#ff4464', stripe: '#e0a800', snow: '#fffbe8', shine: 1 },
};
const RB = ['#ff4d6d', '#ff9f43', '#ffd34d', '#4cd964', '#3ab0ff', '#a66bff'];
function barrelSkin(x, S) { // origin at pivot, pointing +x
  x.save(); rrect(x, 0, -9, 64, 18, 8); x.clip();
  let g = x.createLinearGradient(0, -9, 0, 9); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b8c2d2');
  x.fillStyle = g; x.fillRect(0, -9, 64, 18);
  x.fillStyle = S.stripe;
  for (let i = -2; i < 10; i++) { if (S.rb) x.fillStyle = RB[(i + 2) % 6]; x.beginPath(); x.moveTo(i * 10, -9); x.lineTo(i * 10 + 5, -9); x.lineTo(i * 10 + 11, 9); x.lineTo(i * 10 + 6, 9); x.closePath(); x.fill(); }
  g = x.createLinearGradient(0, -9, 0, 9); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
  x.fillStyle = g; x.fillRect(0, -9, 64, 18); x.restore();
  g = x.createLinearGradient(0, -11, 0, 11); g.addColorStop(0, '#fff1a8'); g.addColorStop(1, '#a8761c');
  x.fillStyle = g; rrect(x, 58, -11, 9, 22, 3); x.fill();
}
function pedestalSkin(x, S) { // origin at launcher pivot
  x.fillStyle = 'rgba(0,0,0,.38)'; ell(x, 0, 84, 98, 15); x.fill();
  const sg = x.createLinearGradient(-74, 0, 74, 0);
  if (S.rb) RB.forEach((c, i) => sg.addColorStop(i / 5, c));
  else { sg.addColorStop(0, S.drum[0]); sg.addColorStop(.3, S.drum[1]); sg.addColorStop(.55, S.drum[2]); sg.addColorStop(1, S.drum[3]); }
  x.fillStyle = sg; x.beginPath(); x.moveTo(-74, 28); x.lineTo(-74, 70); x.ellipse(0, 70, 74, 16, 0, Math.PI, 0, true); x.lineTo(74, 28); x.ellipse(0, 28, 74, 16, 0, 0, Math.PI, false); x.closePath(); x.fill();
  if (S.shine) { const sh = x.createLinearGradient(-74, 0, 74, 0); sh.addColorStop(.35, 'rgba(255,255,255,0)'); sh.addColorStop(.48, 'rgba(255,255,255,.45)'); sh.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = sh; x.fill(); }
  if (S.rb || S.sky || S.swirl) { // a soft shade so the drum still looks round
    const sh = x.createLinearGradient(-74, 0, 74, 0); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(.35, 'rgba(255,255,255,.12)'); sh.addColorStop(1, 'rgba(0,0,0,.4)');
    x.save(); x.clip(); x.fillStyle = sh; x.fillRect(-80, 10, 160, 80);
    if (S.swirl) { x.fillStyle = S.stripe; for (let i = -4; i < 6; i++) { x.beginPath(); x.moveTo(i * 22, 20); x.lineTo(i * 22 + 10, 20); x.lineTo(i * 22 + 34, 90); x.lineTo(i * 22 + 24, 90); x.closePath(); x.fill(); } }
    if (S.sky) { x.fillStyle = '#fff6c8'; for (const [a, b, r] of [[-58, 44, 1.6], [-30, 60, 1.2], [-8, 40, 1.4], [30, 58, 1.1], [52, 46, 1.5], [12, 70, 1], [-46, 70, 1]]) { circ(x, a, b, r); x.fill(); } }
    x.restore();
  }
  x.strokeStyle = S.trim; x.lineWidth = 3;
  x.beginPath(); x.ellipse(0, 36, 74, 16, 0, 0, Math.PI); x.stroke();
  x.beginPath(); x.ellipse(0, 64, 74, 16, 0, 0, Math.PI); x.stroke();
  x.fillStyle = S.stud;
  for (let i = -2; i <= 2; i++) {
    const xi = i * 27, yi = 50 + 16 * Math.sqrt(1 - (xi / 74) ** 2);
    if (S.flakes) { x.save(); x.translate(xi, yi); x.scale(.55, .55); fxFlake(x); x.restore(); } else { star(x, xi, yi, 5, 4.6 - Math.abs(i) * .5, 2); x.fill(); }
  }
  const tg = x.createLinearGradient(0, 12, 0, 44); tg.addColorStop(0, S.top[0]); tg.addColorStop(1, S.top[1]);
  x.fillStyle = tg; ell(x, 0, 28, 74, 16); x.fill();
  x.fillStyle = S.snow; x.beginPath(); x.ellipse(0, 28, 74, 16, 0, 0, TAU); x.moveTo(64, 26); x.ellipse(0, 26, 64, 11.5, 0, 0, TAU); x.fill('evenodd');
  [[-60, 38, 5], [-38, 43, 4], [-12, 45, 6], [22, 45, 4.5], [50, 41, 5.5], [66, 35, 3.5]].forEach(([a, b, s]) => { ell(x, a, b, s, s * 1.3); x.fill(); });
  x.fillStyle = S.hole; ell(x, 0, 25, 30, 8); x.fill();
  x.strokeStyle = S.trim; x.lineWidth = 2.5; ell(x, 0, 25, 30, 8); x.stroke();
  if (S.holly) {
    x.fillStyle = '#1f8a46'; ell(x, -54, 52, 9, 4, -.5); x.fill(); ell(x, -40, 52, 9, 4, .5); x.fill();
    x.fillStyle = '#e3173e'; circ(x, -47, 49, 3); x.fill(); circ(x, -43, 53, 3); x.fill(); circ(x, -50, 54, 2.6); x.fill();
  }
}
// a goblin hiding on the tree, clutching a sack of "borrowed" baubles (pop him to get them back)
function gobCell(x) {
  const r = R - .8; shadow(x, r);
  const g = x.createRadialGradient(-6, -8, 2, 0, 0, r); g.addColorStop(0, '#5fd36a'); g.addColorStop(.7, '#1f7a32'); g.addColorStop(1, '#0d4a1c');
  x.fillStyle = g; circ(x, 0, 0, r); x.fill();
  x.save(); circ(x, 0, 0, r); x.clip(); rimShade(x, r, .3);
  x.translate(0, -3); x.scale(.78, .78); BB.drawGoblin(x); x.restore();
  // the sack, peeking with baubles
  x.fillStyle = '#b07a3e'; x.beginPath(); x.moveTo(-9, 20); x.quadraticCurveTo(-13, 9, -6, 7); x.lineTo(6, 7); x.quadraticCurveTo(13, 9, 9, 20); x.closePath(); x.fill();
  x.fillStyle = '#8a5a2a'; rrect(x, -7, 6, 14, 3, 1.5); x.fill();
  [['#ff3b5c', -3.5], ['#ffd166', .5], ['#4fa0ff', 4.4]].forEach(([c, dx]) => { x.fillStyle = c; circ(x, dx, 5.4, 2.3); x.fill(); });
  shine(x, r, .55);
}
function sack(x) {
  x.fillStyle = 'rgba(0,0,0,.3)'; ell(x, 0, 31, 33, 7); x.fill();
  x.save(); x.translate(-9, -25); x.rotate(-.3); x.fillStyle = '#2f7ff0'; rrect(x, -8, -8, 16, 14, 2); x.fill(); x.fillStyle = '#ffd257'; x.fillRect(-1.5, -8, 3, 14); x.restore();
  x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 4.5; x.beginPath(); x.moveTo(9, -14); x.lineTo(11, -32); x.arc(16, -32, 5, Math.PI, 0); x.stroke();
  x.strokeStyle = '#e3173e'; x.setLineDash([3, 4]); x.stroke(); x.setLineDash([]);
  const g = x.createRadialGradient(-8, -2, 4, 0, 6, 38); g.addColorStop(0, '#dc5a4e'); g.addColorStop(1, '#6a120e');
  x.fillStyle = g; x.beginPath(); x.moveTo(-14, -18); x.bezierCurveTo(-35, -10, -37, 22, -22, 29); x.quadraticCurveTo(0, 37, 22, 29); x.bezierCurveTo(37, 22, 35, -10, 14, -18); x.closePath(); x.fill();
  x.fillStyle = '#b8352c'; x.beginPath(); x.moveTo(-14, -18); x.quadraticCurveTo(-19, -27, -10, -27); x.quadraticCurveTo(0, -22, 10, -27); x.quadraticCurveTo(19, -27, 14, -18); x.closePath(); x.fill();
  x.strokeStyle = '#f0c98a'; x.lineWidth = 3; x.beginPath(); x.moveTo(-14, -17); x.quadraticCurveTo(0, -13, 14, -17); x.stroke();
  x.fillStyle = '#ffd257'; star(x, 2, 8, 5, 7.5, 3.2); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 3; x.beginPath(); x.arc(-4, 6, 22, 3.6, 4.4); x.stroke();
}
function topper(x) {
  const h = x.createRadialGradient(0, 0, 4, 0, 0, 34); h.addColorStop(0, 'rgba(255,220,110,.6)'); h.addColorStop(1, 'rgba(255,220,110,0)');
  x.fillStyle = h; circ(x, 0, 0, 34); x.fill();
  const g = x.createLinearGradient(-16, -16, 16, 16); g.addColorStop(0, '#fff5c2'); g.addColorStop(.5, '#ffcf3a'); g.addColorStop(1, '#c27a00');
  x.fillStyle = g; star(x, 0, 0, 5, 20, 8.5); x.fill();
  x.strokeStyle = '#fff6d0'; x.lineWidth = 1.5; x.stroke();
}

// ---------- characters (drawn live, only a few on screen at once) ----------
BB.drawDeer = (x, t, run, nose = true) => { // origin on the ground under the body, facing +x
  const sw = k => Math.sin(t * 15 + k) * .6 * run;
  const bob = run ? Math.abs(Math.sin(t * 15)) * 4 * run : 0;
  x.save(); x.translate(0, -bob);
  const leg = (lx, k, col) => {
    x.save(); x.translate(lx, -26); x.rotate(sw(k));
    x.strokeStyle = col; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 12); x.translate(0, 12); x.rotate(Math.max(0, -sw(k)) * 1.3); x.lineTo(0, 12); x.stroke();
    x.fillStyle = '#3a2414'; x.fillRect(-3, 10, 6, 4); x.restore();
  };
  leg(-18, Math.PI, '#6b4024'); leg(16, 0, '#6b4024');
  x.fillStyle = '#f4ead8'; ell(x, -27, -38, 5, 3.5, -.6); x.fill();
  const g = x.createLinearGradient(0, -47, 0, -21); g.addColorStop(0, '#b97b44'); g.addColorStop(1, '#7a4825');
  x.fillStyle = g; ell(x, 0, -34, 27, 12.5); x.fill();
  x.fillStyle = '#e2b98a'; ell(x, 3, -25.5, 17, 4.5); x.fill();
  x.fillStyle = '#9c6236'; x.beginPath(); x.moveTo(13, -43); x.quadraticCurveTo(22, -56, 28, -63); x.lineTo(36, -56); x.quadraticCurveTo(30, -44, 25, -30); x.closePath(); x.fill();
  leg(-13, Math.PI * 1.5, '#8a5530'); leg(20, Math.PI * .5, '#8a5530');
  x.strokeStyle = '#d81e3c'; x.lineWidth = 4; ell(x, 11, -34, 4, 12.5); x.stroke();
  x.fillStyle = '#ffd34d'; circ(x, 11, -21.5, 3.2); x.fill();
  x.save(); x.translate(33, -63); x.rotate(.25);
  x.strokeStyle = '#d6aa70'; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath();
  x.moveTo(-4, -6); x.quadraticCurveTo(-8, -16, -4, -24); x.moveTo(-6, -14); x.lineTo(-13, -18); x.moveTo(-5, -20); x.lineTo(1, -25);
  x.moveTo(2, -6); x.quadraticCurveTo(4, -15, 9, -21); x.moveTo(4, -13); x.lineTo(10, -14); x.stroke();
  x.fillStyle = '#7a4825'; ell(x, -7, -3, 6, 2.6, -.5); x.fill();
  x.fillStyle = '#a86b3a'; ell(x, 0, 0, 9.5, 7.5); x.fill();
  x.fillStyle = '#c9905c'; ell(x, 8, 2.5, 7, 5, .1); x.fill();
  x.fillStyle = '#1a0f08'; circ(x, 1.5, -2, 1.7); x.fill(); x.fillStyle = '#fff'; circ(x, 2, -2.6, .6); x.fill();
  x.fillStyle = nose ? '#ff2a3a' : '#3a2414'; circ(x, 14.5, 2.5, nose ? 3.4 : 2.4); x.fill();
  x.restore(); x.restore();
};
BB.drawSleigh = (x, t, santa) => { // origin under the runners' middle
  x.strokeStyle = '#f3c65a'; x.lineWidth = 3; x.lineCap = 'round';
  x.beginPath(); x.moveTo(-40, 0); x.lineTo(30, 0); x.quadraticCurveTo(46, 0, 42, -12); x.stroke();
  x.beginPath(); x.moveTo(-26, 0); x.lineTo(-26, -8); x.moveTo(18, 0); x.lineTo(18, -8); x.stroke();
  if (santa) {
    x.fillStyle = '#8a3a22'; ell(x, -26, -28, 13, 15); x.fill();
    x.fillStyle = '#2f7ff0'; x.fillRect(-32, -46, 10, 9); x.fillStyle = '#18a558'; x.fillRect(-24, -44, 9, 8);
    x.fillStyle = '#d81e3c'; circ(x, -4, -28, 12); x.fill();
    x.strokeStyle = '#d81e3c'; x.lineWidth = 5; x.beginPath(); x.moveTo(4, -32); x.lineTo(13, -42 + Math.sin(t * 9) * 4); x.stroke();
    x.fillStyle = '#1b1b1b'; circ(x, 13, -43 + Math.sin(t * 9) * 4, 3); x.fill();
    x.fillStyle = '#f6c9a8'; circ(x, -2, -44, 7); x.fill();
    x.fillStyle = '#fff'; ell(x, 1, -39, 7, 6); x.fill();
    x.fillStyle = '#d81e3c'; x.beginPath(); x.moveTo(-9, -48); x.quadraticCurveTo(0, -54, 6, -48); x.lineTo(-14, -60); x.closePath(); x.fill();
    x.fillStyle = '#fff'; rrect(x, -10, -50, 17, 4, 2); x.fill(); circ(x, -14, -60, 3); x.fill();
    x.fillStyle = '#1b1b1b'; circ(x, 1, -45, 1.1); x.fill();
  }
  const g = x.createLinearGradient(0, -38, 0, -6); g.addColorStop(0, '#ff4a62'); g.addColorStop(1, '#9a001a');
  x.fillStyle = g; x.beginPath(); x.moveTo(-42, -36); x.quadraticCurveTo(-48, -11, -30, -7); x.lineTo(26, -7); x.quadraticCurveTo(39, -7, 39, -23); x.lineTo(29, -21); x.quadraticCurveTo(21, -17, 6, -19); x.lineTo(-28, -19); x.quadraticCurveTo(-34, -23, -33, -36); x.closePath(); x.fill();
  x.strokeStyle = '#f3c65a'; x.lineWidth = 2; x.stroke();
  x.beginPath(); x.arc(-38, -36, 4, 0, Math.PI * 1.6); x.stroke();
};

// ---------- scenery ----------
function skyFeatures(x, th, w, h, rnd, sc) {
  if (th.stars) { x.fillStyle = '#fff'; const n = w * h / 5200; for (let i = 0; i < n; i++) { x.globalAlpha = .2 + rnd() * .7; const s = rnd() * 1.5 + .4; x.fillRect(rnd() * w, rnd() * h * .7, s, s); } x.globalAlpha = 1; }
  if (th.aurora) {
    x.globalCompositeOperation = 'lighter';
    for (let b = 0; b < 3; b++) {
      const col = th.aurora[b % 2], y0 = h * (.12 + b * .07), amp = h * .05, ph = rnd() * 6, len = h * (.22 - b * .03);
      const g = x.createLinearGradient(0, y0 - amp, 0, y0 + amp + len); g.addColorStop(0, rgba(col, 0)); g.addColorStop(.2, rgba(col, .38 - b * .08)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.beginPath();
      for (let i = 0; i <= 40; i++) { const xx = i / 40 * w; x.lineTo(xx, y0 + Math.sin(i * .35 + ph) * amp); }
      for (let i = 40; i >= 0; i--) { const xx = i / 40 * w; x.lineTo(xx, y0 + Math.sin(i * .35 + ph) * amp + len); }
      x.fill();
    }
    x.globalCompositeOperation = 'source-over';
  }
  if (th.moon) {
    const mx = w * .8, my = h * .15, mr = 26 * sc;
    const g = x.createRadialGradient(mx, my, mr, mx, my, mr * 5); g.addColorStop(0, 'rgba(255,250,220,.28)'); g.addColorStop(1, 'rgba(255,250,220,0)');
    x.fillStyle = g; circ(x, mx, my, mr * 5); x.fill();
    x.fillStyle = '#fff8e2'; circ(x, mx, my, mr); x.fill();
    x.fillStyle = 'rgba(200,190,160,.35)'; [[-.3, -.2, .22], [.25, .15, .16], [-.05, .4, .12]].forEach(([a, b, s]) => { circ(x, mx + a * mr, my + b * mr, s * mr); x.fill(); });
  }
  if (th.sun) {
    const sx = w * .24, sy = h * .5, g = x.createRadialGradient(sx, sy, 0, sx, sy, h * .7);
    g.addColorStop(0, 'rgba(255,248,225,.95)'); g.addColorStop(.12, 'rgba(255,230,190,.6)'); g.addColorStop(1, 'rgba(255,200,150,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  if (th.candy) { for (let i = 0; i < 26; i++) { x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.14)' : 'rgba(255,120,170,.14)'; circ(x, rnd() * w, rnd() * h * .7, (10 + rnd() * 40) * sc); x.fill(); } }
}
function pine(x, px, py, h, col, snow) {
  x.fillStyle = shade(col, -20); x.fillRect(px - h * .04, py - h * .12, h * .08, h * .12);
  for (let i = 0; i < 3; i++) {
    const ty = py - h * .1 - i * h * .27, w = h * (.34 - i * .08);
    x.fillStyle = col; x.beginPath(); x.moveTo(px, ty - h * .42); x.lineTo(px + w, ty); x.lineTo(px - w, ty); x.closePath(); x.fill();
    if (snow) { x.fillStyle = snow; x.beginPath(); x.moveTo(px, ty - h * .42); x.lineTo(px + w * .45, ty - h * .22); x.lineTo(px + w * .1, ty - h * .25); x.lineTo(px - w * .3, ty - h * .2); x.closePath(); x.fill(); }
  }
}
function hill(x, col, w, h, y, amp, rnd) {
  const p1 = rnd() * 6, p2 = rnd() * 6, f1 = 2 + rnd() * 2, f2 = 5 + rnd() * 3;
  const hy = xx => y + Math.sin(xx / w * f1 + p1) * amp + Math.sin(xx / w * f2 + p2) * amp * .45;
  x.fillStyle = col; x.beginPath(); x.moveTo(0, h);
  for (let xx = 0; xx <= w + 8; xx += 8) x.lineTo(xx, hy(xx));
  x.lineTo(w, h); x.closePath(); x.fill();
  return hy;
}
function mountains(x, col, snow, w, h, base, amp, rnd) {
  const pts = []; let px = -40;
  while (px < w + 80) { pts.push([px, base - amp * (.55 + rnd() * .45)]); px += 50 + rnd() * 70; pts.push([px, base - amp * (.08 + rnd() * .22)]); px += 40 + rnd() * 60; }
  x.fillStyle = col; x.beginPath(); x.moveTo(-40, h); pts.forEach(p => x.lineTo(p[0], p[1])); x.lineTo(w + 80, h); x.closePath(); x.fill();
  x.fillStyle = snow;
  for (let i = 0; i < pts.length; i += 2) {
    const p = pts[i], a = pts[i - 1] || [p[0] - 60, base], b = pts[i + 1] || [p[0] + 60, base], q = .28;
    x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + (b[0] - p[0]) * q, p[1] + (b[1] - p[1]) * q);
    x.lineTo(p[0] + (b[0] - p[0]) * q * .5, p[1] + (b[1] - p[1]) * q * .7); x.lineTo(p[0], p[1] + (b[1] - p[1]) * q * .45);
    x.lineTo(p[0] + (a[0] - p[0]) * q * .5, p[1] + (a[1] - p[1]) * q * .75); x.lineTo(p[0] + (a[0] - p[0]) * q, p[1] + (a[1] - p[1]) * q); x.closePath(); x.fill();
  }
}
function cabin(x, cx, cy, s, th, rnd) {
  const wall = shade(th.mid, -25);
  x.fillStyle = wall; x.fillRect(cx - 18 * s, cy - 18 * s, 36 * s, 18 * s);
  x.fillStyle = shade(th.mid, -45); x.fillRect(cx + 6 * s, cy - 34 * s, 6 * s, 12 * s);
  x.fillStyle = '#fbf3ff'; x.beginPath(); x.moveTo(cx - 24 * s, cy - 16 * s); x.lineTo(cx, cy - 34 * s); x.lineTo(cx + 24 * s, cy - 16 * s); x.closePath(); x.fill();
  const g = x.createRadialGradient(cx, cy - 9 * s, 0, cx, cy - 9 * s, 30 * s); g.addColorStop(0, 'rgba(255,200,100,.45)'); g.addColorStop(1, 'rgba(255,200,100,0)');
  x.fillStyle = g; circ(x, cx, cy - 9 * s, 30 * s); x.fill();
  x.fillStyle = '#ffcf6b'; x.fillRect(cx - 12 * s, cy - 13 * s, 8 * s, 7 * s); x.fillRect(cx + 4 * s, cy - 13 * s, 8 * s, 7 * s);
  x.fillStyle = 'rgba(230,220,240,.18)'; for (let i = 0; i < 4; i++) { circ(x, cx + 9 * s + i * 4 * s + rnd() * 3, cy - 40 * s - i * 9 * s, (4 + i * 2) * s); x.fill(); }
}
function bigTree(x, th, rnd) {
  const cx = W / 2, top = TOP + 6, base = H - 158, tiers = 6, lights = [];
  const [tl, td] = th.tree;
  x.fillStyle = '#4a2a14'; x.fillRect(cx - 20, base - 20, 40, 80);
  for (let i = tiers - 1; i >= 0; i--) {
    const y0 = top + (base - top) * (i / tiers) * .9 - (i ? 8 : 0), y1 = top + (base - top) * ((i + 1) / tiers);
    const w = 34 + W * .6 * Math.pow((i + 1) / tiers, .95);
    const bumps = Math.max(3, Math.round(w / 22));
    const P = new Path2D(); P.moveTo(cx, y0);
    P.quadraticCurveTo(cx - w * .35, y0 + (y1 - y0) * .55, cx - w, y1);
    for (let j = 0; j < bumps; j++) { const xa = cx - w + 2 * w * j / bumps, xb = cx - w + 2 * w * (j + 1) / bumps; P.quadraticCurveTo((xa + xb) / 2, y1 + 15, xb, y1); }
    P.quadraticCurveTo(cx + w * .35, y0 + (y1 - y0) * .55, cx, y0); P.closePath();
    const g = x.createLinearGradient(cx - w, 0, cx + w, 0); g.addColorStop(0, shade(tl, 14)); g.addColorStop(.45, tl); g.addColorStop(1, td);
    x.save(); x.fillStyle = g; x.fill(P); x.clip(P);
    const sg = x.createLinearGradient(0, y0, 0, y0 + 46); sg.addColorStop(0, 'rgba(0,0,0,.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = sg; x.fillRect(cx - w - 10, y0, 2 * w + 20, 46);
    x.lineWidth = 1.6; x.lineCap = 'round';
    for (let n = 0; n < w * 2.6; n++) {
      const px = cx - w + rnd() * 2 * w, py = y0 + rnd() * (y1 - y0 + 14), dir = px < cx ? -1 : 1;
      x.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.09)' : 'rgba(0,0,0,.14)';
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + dir * (4 + rnd() * 6), py + 5 + rnd() * 5); x.stroke();
    }
    // the garland: drapes across the part of this tier you can see (below the skirt of the tier above), its ends
    // tucked exactly into the branch edges. Drawn inside the tier's outline, so it can never poke out
    const vs = i ? top + (base - top) * (i / tiers) + 14 : y0 + (y1 - y0) * .25, band = y1 - vs;
    const tilt = (i % 2 ? 1 : -1) * band * .05, ay = vs + band * .2 - tilt, by = vs + band * .2 + tilt, my = vs + band * 1.3;
    const ax = cx - w - 14, bx = cx + w + 14; // well past the edges: the tier's outline trims it exactly where the branches end
    x.strokeStyle = th.candy ? '#ffffff' : '#ffd166'; x.lineWidth = 2.2; x.setLineDash([1.5, 3.5]);
    x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(cx, my, bx, by); x.stroke(); x.setLineDash([]);
    x.restore();
    if (th.snowTree) {
      x.fillStyle = th.ice ? '#f0fbff' : '#eef5ff';
      for (let j = 0; j < bumps; j++) { const xm = cx - w + 2 * w * (j + .5) / bumps; ell(x, xm, y1 + 6, w / bumps * .55, 4.2); x.fill(); }
    }
    // the lights hang along the garland, evenly, and only where it's on the branches you can see
    const M = x.getTransform(), onTree = (px, py) => { const p = M.transformPoint({ x: px, y: py }); return x.isPointInPath(P, p.x, p.y); };
    const n = Math.max(4, Math.round(w / 22));
    for (let j = 1; j < n; j++) {
      const t = j / n, lx = (1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx, ly = (1 - t) ** 2 * ay + 2 * (1 - t) * t * my + t * t * by;
      if (ly < vs + 4 || !onTree(lx - 9, ly + 6) || !onTree(lx + 9, ly + 6)) continue;
      const c = BB.LIGHTS[(j + i) % BB.LIGHTS.length];
      x.fillStyle = '#2a2a2a'; x.fillRect(lx - 1.5, ly, 3, 3); x.fillStyle = shade(c, -30); ell(x, lx, ly + 6, 2.6, 3.6); x.fill();
      lights.push({ x: lx, y: ly + 6, c, p: rnd() * TAU, s: 1.2 + rnd() * 2.2 });
    }
  }
  x.fillStyle = '#ffd34d'; star(x, cx, top + 4, 5, 13, 5.5); x.fill();
  lights.push({ x: cx, y: top + 4, c: '#ffd34d', p: 0, s: 1.4, big: 1 });
  return lights;
}
function presentPile(x, cx, cy, rnd) {
  for (let i = 0; i < 3; i++) {
    const [box, rib] = GIFTS[(i + Math.floor(rnd() * 4)) % 4], w = 26 + rnd() * 16, h = 18 + rnd() * 12, px = cx + (i - 1) * 24 + rnd() * 6, py = cy - (i === 1 ? 10 : 0);
    const g = x.createLinearGradient(px - w / 2, 0, px + w / 2, 0); g.addColorStop(0, shade(box, 20)); g.addColorStop(1, shade(box, -40));
    x.fillStyle = g; x.fillRect(px - w / 2, py - h, w, h);
    x.fillStyle = rib; x.fillRect(px - 2.5, py - h, 5, h); x.fillRect(px - w / 2, py - h * .55, w, 4);
  }
}
BB.renderBoardBG = (th, px) => {
  const c = cv(W * px, H * px), x = c.getContext('2d'); x.scale(px, px);
  const rnd = rng(th.seed * 13 + 5);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(.55, th.sky[1]); g.addColorStop(1, th.sky[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  skyFeatures(x, th, W, H * .8, rnd, 1);
  const hy = hill(x, th.far, W, H, H * .62, 16, rnd);
  for (let i = 0; i < 14; i++) { const px2 = rnd() * W; pine(x, px2, hy(px2) + 6, 30 + rnd() * 26, th.pine, null); }
  hill(x, th.mid, W, H, H * .72, 12, rnd);
  BB.treeLights = bigTree(x, th, rnd);
  const gg = x.createLinearGradient(0, H - 170, 0, H); gg.addColorStop(0, th.near); gg.addColorStop(1, shade(th.near, -22));
  x.fillStyle = gg; x.beginPath(); x.moveTo(0, H - 150); x.bezierCurveTo(W * .3, H - 178, W * .62, H - 128, W, H - 160); x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
  x.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 40; i++) { circ(x, rnd() * W, H - 130 + rnd() * 120, .5 + rnd()); x.fill(); }
  presentPile(x, 84, H - 132, rnd); presentPile(x, W - 84, H - 128, rnd);
  x.fillStyle = th.dim; x.fillRect(0, 0, W, H);
  // soften the scene where the baubles hang: a wash of the theme's own mid-sky colour pulls the lights
  // and darks together (lower contrast, same mood), fading out above the snowy ground
  const wash = x.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, rgba(th.sky[1], .34)); wash.addColorStop(.62, rgba(th.sky[1], .3)); wash.addColorStop(.8, rgba(th.sky[1], 0));
  x.fillStyle = wash; x.fillRect(0, 0, W, H);
  const v = x.createRadialGradient(W / 2, H * .42, H * .25, W / 2, H * .5, H * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  x.fillStyle = v; x.fillRect(0, 0, W, H);
  return c;
};
BB.renderBackdrop = (c, th) => {
  const px = Math.min(1.5, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
  c.width = Math.ceil(w * px); c.height = Math.ceil(h * px);
  const x = c.getContext('2d'); x.setTransform(px, 0, 0, px, 0, 0);
  const rnd = rng(th.seed * 7 + 3), sc = Math.max(1, Math.min(w, h) / 520);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, th.sky[0]); g.addColorStop(.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  skyFeatures(x, th, w, h, rnd, sc);
  mountains(x, th.far, th.candy ? '#fff0f6' : shade(th.near, -4), w, h, h * .66, h * .24, rnd);
  const hy = hill(x, th.mid, w, h, h * .74, h * .035, rnd);
  for (let xx = -20; xx < w + 20; xx += 14 + rnd() * 26) pine(x, xx, hy(xx) + 4, (40 + rnd() * 50) * sc * .8, th.pine, th.snowTree ? rgba('#ffffff', .55) : null);
  if (th.cabins) for (let i = 0; i < 6; i++) { const cx = w * (.08 + i * .17 + rnd() * .05); cabin(x, cx, hy(cx) + 8, sc * .9, th, rnd); }
  const gy = h * .88, gg = x.createLinearGradient(0, gy - 40, 0, h); gg.addColorStop(0, th.near); gg.addColorStop(1, shade(th.near, -24));
  x.fillStyle = gg; x.beginPath(); x.moveTo(0, gy); x.bezierCurveTo(w * .3, gy - 34, w * .7, gy + 22, w, gy - 14); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.fill();
  [[w * .03, 1.4], [w * .1, 1], [w * .9, 1.15], [w * .97, 1.5]].forEach(([px2, s]) => pine(x, px2, h + 10, h * .42 * s, th.pine,rgba('#ffffff', th.candy ? .9 : .7)));
  const v = x.createRadialGradient(w / 2, h * .45, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.45)');
  x.fillStyle = v; x.fillRect(0, 0, w, h);
};
BB.renderRail = px => {
  const h = TOP + 12, c = cv(W * px, h * px), x = c.getContext('2d'); x.scale(px, px);
  const rnd = rng(42);
  let g = x.createLinearGradient(0, TOP - 4, 0, TOP + 12); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, TOP - 4, W, 16);
  g = x.createLinearGradient(0, 0, 0, TOP); g.addColorStop(0, '#3e0410'); g.addColorStop(.5, '#a3122f'); g.addColorStop(1, '#55061a');
  x.fillStyle = g; x.fillRect(0, 0, W, TOP - 2);
  for (let i = 0; i < 1100; i++) {
    const a = rnd() * TAU, l = 4 + rnd() * 5, p = rnd() * W, q = 5 + rnd() * (TOP - 12);
    x.strokeStyle = ['#1f6b3c', '#2e8a50', '#14502c'][i % 3]; x.lineWidth = 1.6;
    x.beginPath(); x.moveTo(p, q); x.lineTo(p + Math.cos(a) * l, q + Math.sin(a) * l * .6); x.stroke();
  }
  x.strokeStyle = '#151515'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 12);
  for (let i = 0; i <= 12; i++) { const bx = (i + .5) * W / 12; x.quadraticCurveTo(bx - W / 24, 20, bx, 13 + (i % 2) * 4); }
  x.stroke();
  x.strokeStyle = '#f3c65a'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(0, TOP - 3); x.lineTo(W, TOP - 3); x.stroke();
  x.strokeStyle = '#a8761c'; x.lineWidth = 1; x.beginPath(); for (let i = 0; i < W; i += 5) { x.moveTo(i, TOP - 4.5); x.lineTo(i + 3, TOP - 1.5); } x.stroke();
  for (let i = 0; i < W; i += 1.6) {
    x.strokeStyle = rnd() < .55 ? 'rgba(255,225,140,.75)' : 'rgba(255,255,255,.5)'; x.lineWidth = .8;
    x.beginPath(); x.moveTo(i, TOP - 2); x.lineTo(i + rnd() * 2 - 1, TOP + 2 + rnd() * 7); x.stroke();
  }
  return c;
};

// ---------- sprite atlas ----------
const glowCache = {};
BB.glow = col => glowCache[col] || (glowCache[col] = (() => {
  const c = cv(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.2, rgba(col, .9)); g.addColorStop(.5, rgba(col, .25)); g.addColorStop(1, rgba(col, 0));
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c;
})());
// one helper picture drawn big and sharp (for the Workshop's preview)
const BIG = { deer, bomb, sleighB, goblin, gob: gobCell, elf, star: rainbow, coal, bell, ice: iceCoat };
BB.bigSprite = (k, px) => { const fn = BIG[k]; if (!fn) return null; const c = cv(60 * px, 60 * px), x = c.getContext('2d'); x.scale(px, px); x.translate(30, 30); fn(x); return c; };
BB.makeSprites = px => {
  const box = (w, h, ox, oy, fn) => { const c = cv(w * px, h * px), x = c.getContext('2d'); x.scale(px, px); x.translate(ox, oy); fn(x); return c; };
  const mk = fn => box(60, 60, 30, 30, fn);
  BB.spr = {
    b: BB.COLORS.map(col => mk(x => bauble(x, col))),
    bs: BB.COLORS.map((col, i) => mk(x => { bauble(x, col); symbol(x, i); })),
    ice: mk(iceCoat), coal: mk(coal), deer: mk(deer), bell: mk(bell), star: mk(rainbow), bomb: mk(bomb), sleighB: mk(sleighB), goblin: mk(goblin), gob: mk(gobCell), elf: mk(elf),
    fxStar: box(24, 24, 12, 12, fxStar), fxFlake: box(24, 24, 12, 12, fxFlake),
    gift: GIFTS.map(gv => mk(x => gift(x, gv))),
    skin: Object.fromEntries(Object.entries(BB.SKINS).map(([id, S]) => [id, { barrel: box(80, 32, 8, 16, x => barrelSkin(x, S)), base: box(220, 130, 110, 30, x => pedestalSkin(x, S)) }])),
    sack: box(90, 90, 45, 45, sack), topper: box(80, 80, 40, 40, topper),
    sleigh: box(110, 80, 50, 70, x => BB.drawSleigh(x, 0, false)),
  };
};
})();
