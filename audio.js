/* Bauble Burst - sound kit. Every sound is synthesized with Web Audio (no files): glassy pops tuned
   to a pentatonic scale so cascades play as little melodies, sleigh bells, chimes and a soft music box. */
(() => {
'use strict';
const BB = window.BB = window.BB || {};
const A = BB.audio = { sfxOn: true, musicOn: true };
let ac = null, sfx, mus, nbuf, nextT = 0, step = 0;
const mtof = m => 440 * 2 ** ((m - 69) / 12);
const PENT = [0, 2, 4, 7, 9];
const scale = i => 72 + PENT[i % 5] + 12 * Math.floor(i / 5);

A.init = () => {
  if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { ac = new C(); } catch (e) { ac = null; return; }
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .2;
  comp.connect(ac.destination);
  const out = ac.createGain(); out.gain.value = .9; out.connect(comp);
  sfx = ac.createGain(); sfx.gain.value = A.sfxOn ? 1 : 0; sfx.connect(out);
  mus = ac.createGain(); mus.gain.value = A.musicOn ? .5 : 0; mus.connect(out);
  nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  nextT = ac.currentTime + .3;
  setInterval(schedule, 90);
};
A.setSfx = on => { A.sfxOn = on; if (ac) sfx.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .05); };
A.setMusic = on => { A.musicOn = on; if (ac) mus.gain.setTargetAtTime(on ? .5 : 0, ac.currentTime, .25); };
A.suspend = s => { if (ac) (s ? ac.suspend() : ac.resume()).catch(() => {}); };
const live = () => ac && ac.state === 'running' && A.sfxOn;
const T = (dl = 0) => ac.currentTime + dl;

function env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, t, d, vol, type = 'sine', f2 = 0, dest = sfx, a = .004) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  env(g, t, a, vol, d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + d + .03);
}
function hiss(t, d, vol, type, f, q = 1, f2 = 0) {
  const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nbuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = q;
  env(g, t, .003, vol, d); s.connect(fl); fl.connect(g); g.connect(sfx); s.start(t, Math.random() * .5); s.stop(t + d + .04);
}
function chime(m, t, vol, dest = sfx, len = 1) {
  const f = mtof(m);
  [[1, 1, .9], [2.76, .35, .45], [5.4, .14, .25], [8.93, .06, .15]].forEach(([p, v, d]) => tone(f * p, t, d * len, vol * v, 'sine', 0, dest, .002));
}

A.pop = (i, dl = 0) => { if (!live()) return; const t = T(dl), f = mtof(scale(Math.min(i, 14))); tone(f * 1.5, t, .1, .15, 'sine', f * .8); tone(f * 3, t, .05, .045, 'triangle'); hiss(t, .035, .08, 'highpass', 3200); };
A.shoot = () => { if (!live()) return; const t = T(); hiss(t, .18, .11, 'bandpass', 700, 1.4, 3200); tone(260, t, .09, .13, 'sine', 110); };
A.bounce = () => { if (!live()) return; tone(1900, T(), .04, .06, 'triangle', 1500); };
A.land = () => { if (!live()) return; const t = T(); tone(2600, t, .1, .045); tone(3900, t, .07, .03); tone(190, t, .08, .1, 'sine', 95); };
A.thunk = () => { if (!live()) return; tone(160, T(), .12, .12, 'sine', 70); };
A.fall = i => { if (!live()) return; chime(84 + PENT[i % 5], T(i * .05), .03, sfx, .5); };
A.jingle = (n = 10, dl = 0) => {
  if (!live()) return;
  for (let i = 0; i < n; i++) { const t = T(dl + i * .065 + Math.random() * .02); hiss(t, .07, .065, 'bandpass', 6500 + Math.random() * 2500, 6); tone(4800 + Math.random() * 1600, t, .06, .022, 'triangle'); }
};
A.whoosh = () => { if (!live()) return; hiss(T(), .55, .13, 'bandpass', 300, 1.5, 2400); };
A.ice = () => { if (!live()) return; const t = T(); hiss(t, .14, .14, 'highpass', 4500); tone(2200, t, .05, .04, 'square', 1200); };
A.boom = () => { if (!live()) return; const t = T(); tone(110, t, .55, .45, 'sine', 35); hiss(t, .6, .3, 'lowpass', 1800, .7, 120); };
A.deliver = () => { if (!live()) return; const t = T(); chime(84, t, .08); chime(91, t + .07, .07); };
A.bell = () => { if (!live()) return; const t = T(); chime(79, t, .12, sfx, 1.4); chime(86, t + .05, .08, sfx, 1.4); A.jingle(5, .05); };
A.win = () => { if (!live()) return; const t = T(); [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => chime(m, t + i * .075, .085)); A.jingle(12, .3); };
A.lose = () => { if (!live()) return; const t = T(); [67, 63, 60, 55].forEach((m, i) => tone(mtof(m), t + i * .2, .35, .09, 'triangle')); };
A.tink = n => { if (!live()) return; const t = T(); chime(84 + PENT[n % 5] - 12 * (n % 2), t, .09, sfx, 1.6); chime(96 + PENT[(n + 2) % 5], t + .05, .04, sfx, 1.6); };
// helpers: the sleigh swooshes past with a run of bells; the goblin snickers (three squeaky "heh"s)
A.sweep = () => { if (!live()) return; const t = T(); hiss(t, .6, .16, 'bandpass', 500, 1.2, 4200); [79, 84, 88, 91, 96, 100].forEach((m, i) => chime(m, t + .05 + i * .07, .05, sfx, .9)); A.jingle(16, .02); };
A.cackle = () => { if (!live()) return; const t = T(); [0, .14, .28].forEach((d, i) => { tone(820 - i * 60, t + d, .09, .1, 'square', 520 - i * 40); tone(1640 - i * 120, t + d, .05, .025, 'triangle'); }); };
A.hop = i => { if (!live()) return; tone(420 + i * 90, T(), .08, .07, 'sine', 900 + i * 120); };
// the goblin: a quick "nom" per bauble (rising as he goes) and a big rumbly burp at the end
A.nom = i => { if (!live()) return; const t = T(); tone(300 + i * 26, t, .07, .09, 'triangle', 160 + i * 20); hiss(t + .02, .04, .04, 'bandpass', 1800, 3); };
A.burp = () => { if (!live()) return; const t = T(); tone(110, t, .34, .16, 'sawtooth', 70); tone(165, t, .3, .06, 'square', 95); hiss(t, .25, .03, 'lowpass', 600); };
A.loot = () => { if (!live()) return; const t = T(); chime(88, t, .07, sfx, .8); chime(95, t + .06, .06, sfx, .8); hiss(t, .05, .05, 'highpass', 5000); };
// the painter elf: a giggle as it flies, then a wet little "bloop" per bauble it paints, rising up the scale
A.giggle = () => { if (!live()) return; const t = T(); [0, .09, .18, .27].forEach((d, i) => tone(980 + i * 130, t + d, .07, .06, 'sine', 1300 + i * 150)); };
A.splat = i => { if (!live()) return; const t = T(); tone(260 + (i % 8) * 45, t, .09, .08, 'sine', 120); chime(84 + [0, 2, 4, 7, 9, 12, 14, 16][i % 8], t + .01, .035, sfx, .5); };
// coins: a bright clink per coin, and a little cash-register flourish for a purchase
A.coin = (i = 0) => { if (!live()) return; const t = T(i * .045); tone(2400 + (i % 4) * 220, t, .06, .045, 'triangle', 3200); tone(4100, t + .015, .04, .02, 'sine'); };
A.buy = () => { if (!live()) return; const t = T(); hiss(t, .05, .08, 'highpass', 4000); [76, 83, 88, 95].forEach((m, i) => chime(m, t + .06 + i * .06, .09, sfx, 1.2)); A.jingle(10, .2); };
A.click = () => { if (!live()) return; tone(700, T(), .05, .06, 'sine', 1100); };
A.swap = () => { if (!live()) return; tone(520, T(), .07, .07, 'sine', 880); };
A.star = i => { if (!live()) return; chime(79 + i * 5, T(), .12, sfx, 1.3); A.jingle(4); };
A.ready = () => { if (!live()) return; const t = T(); [72, 79, 84, 88].forEach((m, i) => chime(m, t + i * .06, .07)); };
A.combo = n => { if (!live()) return; const t = T(); for (let i = 0; i < n; i++) chime(84 + PENT[i % 5] + 12 * Math.floor(i / 5), t + i * .05, .06); };
A.chain = n => { if (!live()) return; const t = T(); chime(79 + PENT[n % 5] + 12 * Math.floor(Math.min(n, 9) / 5), t, .07, sfx, 1.2); if (n >= 5) A.jingle(3, .04); };
A.wish = () => { if (!live()) return; const t = T(); [84, 88, 91, 96, 100].forEach((m, i) => chime(m, t + i * .05, .06, sfx, 1.4)); A.jingle(8, .1); };
A.rip = () => { if (!live()) return; const t = T(); hiss(t, .22, .16, 'bandpass', 1800, .8, 5200); hiss(t + .08, .14, .1, 'highpass', 3500); };
A.unwrap = () => { if (!live()) return; A.rip(); const t = T(.15); [72, 79, 84, 88, 91].forEach((m, i) => chime(m, t + i * .07, .08, sfx, 1.3)); A.jingle(14, .2); };
A.rocket = () => { if (!live()) return; hiss(T(), .3, .05, 'bandpass', 900, 2, 3000); };
A.burst = () => { if (!live()) return; const t = T(); hiss(t, .25, .1, 'highpass', 2200); chime(84 + PENT[Math.floor(Math.random() * 5)], t, .045); };

// music box: C - Am - F - G, arpeggio plus an original pentatonic tune
const CH = [[48, 60, 64, 67], [45, 57, 60, 64], [41, 57, 60, 65], [43, 55, 59, 62]];
const MEL = [[76, 0, 79, 0, 81, 79, 76, 0], [72, 0, 76, 0, 74, 0, 69, 0], [77, 0, 76, 74, 72, 0, 74, 76], [74, 0, 0, 71, 72, 0, 0, 0]];
const ARP = [1, 2, 3, 2, 1, 2, 3, 2], EIGHTH = .32;
function box(m, t, v) { const f = mtof(m); tone(f, t, .9, v, 'sine', 0, mus, .003); tone(f * 4, t, .22, v * .22, 'sine', 0, mus, .002); }
function schedule() {
  if (!ac || ac.state !== 'running' || !A.musicOn) { if (ac) nextT = ac.currentTime + .15; return; }
  if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
  while (nextT < ac.currentTime + .45) {
    const bar = Math.floor(step / 8) % 4, s = step % 8, ch = CH[bar], pass = Math.floor(step / 32) % 3;
    if (s === 0) box(ch[0], nextT, .05);
    box(ch[ARP[s]] + 12, nextT, .018);
    const m = MEL[bar][s];
    if (m && pass !== 2) box(m + (pass ? 12 : 0), nextT, pass ? .026 : .036);
    nextT += EIGHTH; step++;
  }
}
})();
