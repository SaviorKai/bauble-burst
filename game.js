/* Bauble Burst - rules, game feel ("juice"), rendering loop and UI. */
(() => {
'use strict';
const BB = window.BB, A = BB.audio, U = BB.util;
const { R, D, COLS, ROWH, W, TOP, LX } = BB;
// the board is always 11 baubles wide; its height grows to fill tall screens (800 to 1060 units), and everything
// at the bottom (launcher, sack, campfire, snow) stays anchored to the bottom edge
let { H, LY } = BB, VIEWY = 508, FLOOR = H - 52;
const TAU = Math.PI * 2, SPEED = 1450, STEP = 4, HIT2 = (D * .8) ** 2;
const NXT = { x: LX - 68, y: LY + 30 }, BIN = { x: 58, y: H - 92 };
// the campfire freed reindeer gather round (reindeer doors): spots as [dx, dy] from the fire, front row first
let CAMP_X = BIN.x + 8, CAMP_Y = BIN.y + 30; const CAMP = [[-36, 0], [38, 2], [-23, -14], [25, -15], [-47, -9], [58, -7]];
const $ = s => document.querySelector(s);
const cvs = $('#game'), ctx = cvs.getContext('2d'), board = $('#board'), ov = $('#overlay'), bgc = $('#bg');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ncols = r => (r & 1 ? COLS - 1 : COLS);
const colX = (r, c) => R + c * D + (r & 1 ? R : 0);
const rowY = r => TOP + R + r * ROWH + G.scroll;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - (1 - t) ** 3;
const rnd = (a, b) => a + Math.random() * (b - a);
const fmt = n => Math.round(n).toLocaleString('en-US');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isFree = w => w.t === 'gift' || w.t === 'deer' || w.t === 'bell';
const mk = (c, t = 'b') => ({ c, t, ice: 0, gv: 0, ox: 0, oy: 0, vx: 0, vy: 0, sc: 1, pt: 9 });

const IC = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.9l-5.8 3.2 1.4-6.4-4.9-4.4 6.5-.7z"/></svg>',
  gift: '<svg viewBox="0 0 32 32"><rect x="5" y="13" width="22" height="15" rx="2" fill="#e3263f"/><rect x="3.5" y="9" width="25" height="6" rx="1.6" fill="#ff5a72"/><rect x="14" y="9" width="4" height="19" fill="#ffd257"/><path d="M16 9c-3-5-9-5-8-1.5C9 10 16 9 16 9zm0 0c3-5 9-5 8-1.5C23 10 16 9 16 9z" fill="#ffd257"/></svg>',
  deer: '<svg viewBox="0 0 32 32"><g stroke="#d6aa70" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M12 11c-3-3-3-6-2-9M10.6 6.5l-4.2-1.6M20 11c3-3 3-6 2-9M21.4 6.5l4.2-1.6"/></g><ellipse cx="9" cy="13" rx="4" ry="2" fill="#7a4825" transform="rotate(-25 9 13)"/><ellipse cx="23" cy="13" rx="4" ry="2" fill="#7a4825" transform="rotate(25 23 13)"/><ellipse cx="16" cy="17.5" rx="7" ry="8" fill="#a86b3a"/><ellipse cx="16" cy="22.5" rx="5" ry="4" fill="#e0b688"/><circle cx="13" cy="16" r="1.4" fill="#1b0f08"/><circle cx="19" cy="16" r="1.4" fill="#1b0f08"/><circle cx="16" cy="22" r="2.7" fill="#ff2a3a"/></svg>',
  tree: '<svg viewBox="0 0 32 32"><path d="M16 4l6 8h-3l6 7h-3.5l5.5 7H5l5.5-7H7l6-7h-3z" fill="#2fbf6a"/><rect x="14" y="26" width="4" height="4" fill="#8a5530"/><circle cx="12" cy="18" r="1.7" fill="#ff4d5e"/><circle cx="19" cy="14" r="1.7" fill="#ffd166"/><circle cx="20" cy="22" r="1.7" fill="#5cc8ff"/><path d="M16 .8l1.1 2.2 2.4.3-1.8 1.6.5 2.4L16 6.1l-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#ffd34d"/></svg>',
  cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="#fff"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#fff" stroke-width="2.4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5l11 7-11 7z"/></svg>',
  full: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>',
  get: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3A4.5 4.5 0 0 0 13 4.6l-1.2 1.2M14 10a4.5 4.5 0 0 0-6.4 0l-3 3A4.5 4.5 0 0 0 11 19.4l1.2-1.2"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3.5M8.2 7 12 3.2 15.8 7M8 10.5H6v10h12v-10h-2"/></svg>',
  addsq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v5h5"/></svg>',
};
IC.bolt = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 2.5 5.2 13.4h5.6l-1.4 8.1 8.4-10.9h-5.6z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';
IC.sym = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M7 11.5C3.4 9 3.6 5.6 5.4 5.1c1-.3 1.6.4 1.6 1 0-.6.6-1.3 1.6-1 1.8.5 2 3.9-1.6 6.4z"/><path d="M17 3.5l3.2 4.2L17 11.9l-3.2-4.2z"/><path d="M7 13.5l3.4 6H3.6z"/><circle cx="17" cy="16.5" r="3.2"/></svg>';
IC.vib = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M4.5 8.5v7M19.5 8.5v7M2 10.5v3M22 10.5v3"/></svg>';
IC.share = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v11M7.5 8 12 3.5 16.5 8"/><path d="M5 12.5v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
IC.brush = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 3.5c-3 1.2-7.6 5.6-9.6 8.4l1.9 1.9c2.8-2 7.2-6.6 8.4-9.6z"/><path d="M10.2 12.6c-2.4-.4-4.4 1.2-4.4 3.6 0 1.6-.8 2.6-2.3 3.2 3.6 1.4 8.6.6 8.6-3.9z"/></svg>';
const goalIcon = g => (g === 'gifts' ? IC.gift : g === 'deer' ? IC.deer : IC.tree);
// Jingle Coins: a gold coin with a little bell stamped on it
IC.coin = '<svg viewBox="0 0 24 24" class="coin-ic" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#c98a12"/><circle cx="12" cy="11.2" r="9.6" fill="#ffd34d"/><circle cx="12" cy="11.2" r="7.4" fill="none" stroke="#e0a800" stroke-width="1.3"/><path d="M12 6.4c-2.4 0-3.3 2-3.3 4.1 0 1.8-.9 2.8-1.6 3.4h9.8c-.7-.6-1.6-1.6-1.6-3.4 0-2.1-.9-4.1-3.3-4.1z" fill="#c98a12"/><circle cx="12" cy="15.4" r="1.3" fill="#c98a12"/><ellipse cx="8.6" cy="7.4" rx="2" ry="1.2" fill="#fff6c8" opacity=".8" transform="rotate(-35 8.6 7.4)"/></svg>';
// ---------- helpers: one rides with you into every door; all charge from the same meter ----------
const HELPERS = {
  // charge: how fast the shared meter fills for this helper (the stronger the helper, the slower)
  blitzy: { name: 'Blitzy', full: 'Blitzy the Reindeer', short: 'Blitzy', price: 0, charge: 1, spr: 'bomb', col: '#ff5a3a', glow: '#ff4a2a', key: 'blast',
    blurb: 'Crash-lands with a boom and blasts every bauble around him.', tip: 'Clears everything near where he lands.' },
  sleigh: { name: "Santa's Sleigh", short: 'the sleigh', price: 400, charge: .7, spr: 'sleighB', col: '#ffc94a', glow: '#ffb02a', key: 'sweep',
    blurb: 'Sweeps a whole row and pops every colour it touches. Slow to charge.', tip: 'Sweeps a row and pops every colour it touches.' },
  elf: { name: 'Painter Elf', short: 'the elf', price: 600, charge: .85, spr: 'elf', col: '#ff7ab0', glow: '#ff5a9a', key: 'paint',
    blurb: "Paints the baubles where he lands in your next colour. Then fire into the paint!", tip: "Paints baubles in your next colour. Then fire into the paint!" },
  goblin: { name: 'Gobble Goblin', short: 'the goblin', price: 800, charge: .8, spr: 'goblin', col: '#5fe07a', glow: '#3ccf5a', key: 'gobble',
    blurb: 'Gobbles up to 10 baubles of one colour, and gives you a spare bauble for every 4.', tip: 'Gobbles up to 10 of one colour. Every 4 gives a bauble back.' },
};
// bonus baubles fly into the bauble counter, and it counts up as each one lands
function giveShots(n, x, y, delay = 0) {
  G.shots += n; if (G.sim || n <= 0) return;
  G.pend += n; flyShots(n, x, y, delay);
}
function flyShots(n, x, y, delay = 0) {
  for (let i = 0; i < n; i++) G.flyers.push({ k: 'shot', v: { t: 'b', c: pick(), ox: 0, oy: 0 }, x, y, sx: x, sy: y, tx: LX + (i % 2 ? 8 : -8), ty: H - 34, t: 0, dur: .6, rot: 0, wait: delay + i * .14, add: 1 });
}
const HP = () => HELPERS[G.hp] || HELPERS.blitzy;
// ---------- style: shot trails and launcher finishes. Looks only: they never hide your bauble's colour ----------
// every trail also dresses your aim, always fainter than the shot itself (the aim dot stays your bauble's colour)
const TRAILS = {
  glow: { name: 'Classic Glow', price: 0, blurb: 'A soft glow in your bauble’s colour.' },
  candy: { name: 'Candy Cane', price: 150, blurb: 'Shots twirl a red and white ribbon. Your aim gets candy stripes.' },
  stars: { name: 'Starlight', price: 200, blurb: 'Shots shed twinkling gold stars. Your aim is dotted with stars.' },
  snow: { name: 'Snowfall', price: 250, blurb: 'Shots leave a flurry of snowflakes. Your aim gets snowflakes too.' },
  hearts: { name: 'Love Hearts', price: 300, blurb: 'Shots float a stream of little hearts, and hearts line your aim.' },
  confetti: { name: 'Party Confetti', price: 350, blurb: 'Shots fling party confetti everywhere. Your aim sparkles with flecks.' },
  aurora: { name: 'Aurora', price: 450, blurb: 'Shots trail a shimmering ribbon of northern lights. Your aim shimmers.' },
  fireworks: { name: 'Fireworks', price: 600, blurb: 'Shots crackle with sparks and burst where they land. Your aim twinkles.' },
};
// launchers: the finish, and the colour of the ring that shows where your shot will land
const SKINS = {
  classic: { name: "Santa's Red", price: 0, ring: '#ffffff' },
  frost: { name: 'Frosty Blue', price: 200, ring: '#bfe6ff' },
  pine: { name: 'Evergreen', price: 200, ring: '#a6f5c4' },
  mint: { name: 'Peppermint', price: 250, ring: '#ff8fa3' },
  plum: { name: 'Sugar Plum', price: 300, ring: '#e7c9ff' },
  night: { name: 'Midnight Sky', price: 400, ring: '#ffe08a' },
  gold: { name: 'Royal Gold', price: 500, ring: '#ffe08a' },
  rainbow: { name: 'Rainbow', price: 800, ring: 'rainbow' },
};
const RAINBOW = ['#ff4d6d', '#ff9f43', '#ffd34d', '#4cd964', '#3ab0ff', '#a66bff'];
const ownsStyle = (kind, id) => (kind === 'trail' ? S.trails : S.skins).includes(id);
const DOORC = ['#2050b0', '#0e7a68', '#8a2e6e', '#d8437c', '#2a7fc0', '#d8582f'];

// ---------- state ----------
const G = {
  n: 1, L: null, th: null, grid: [], scroll: 0, spd: 7, shots: 0, score: 0, shown: 0, goal: 0, got: 0, gotShown: 0,
  meter: 0, cur: { c: 0 }, nxt: { c: 1 }, stash: null, shot: null, state: 'boot', prev: 'aim', inLevel: false,
  aim: Math.PI / 2, showGuide: false, gkey: '', guide: null, ver: 0, fallers: [], pops: [], flyers: [], runners: [], rockets: [], texts: [],
  shake: 0, freeze: 0, flash: 0, t: 0, swapT: 0, loadT: 1, recoil: 0, binBump: 0, settle: 0, timer: 0, B: 0, left: 0, th2: 1, th3: 2,
  sleigh: null, encT: 0, glintT: 0, fallSnd: 0, sim: false, idle: 0, hp: 'blitzy', sweep: null, gob: null, pend: 0, efx: null, paints: [], trail: [],
};
const spring = new Set(), P = [], MAXP = reduce ? 200 : 700;
const SNOW = Array.from({ length: reduce ? 18 : 46 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: rnd(.7, 2.3), vy: rnd(16, 44), ph: Math.random() * TAU }));

// ---------- save ----------
const KEY = 'baubleBurst.v1';
const fresh = () => ({ un: 1, st: {}, best: {}, xp: 0, inv: { star: 1 }, sfx: true, mus: true, tot: {}, daily: { last: '', streak: 0 }, head: 0, ornSeen: {}, coins: 0, helpers: ['blitzy'], helper: 'blitzy', trails: ['glow'], trail: 'glow', skins: ['classic'], skin: 'classic', parts: [], gifts: [], made: null, mkSeen: 0, when: {}, sentN: 0, deco2: {}, decos: [], achv: {}, ms: [{ s: 0, i: 0, base: 0, best: 0 }, { s: 1, i: 0, base: 0, best: 0 }] });
let S = fresh();
// Players: each profile keeps its own save (doors, stars, missions, star baubles). Sound settings are shared.
// A guest's progress lasts only while the game is open. The old single save goes to the first profile made.
const PKEY = 'baubleBurst.players.v1';
const AVATARS = ['🎅', '🤶', '🧝', '🦌', '⛄', '🐧', '🐻‍❄️', '🦊', '🎄', '⭐', '🎁', '🍪'];
const AV_BG = ['#c8102e', '#1f7a46', '#2a5bd8', '#8a4bd6', '#d97a00', '#0f8b8d'];
let PL = { cur: null, list: [], data: {}, sfx: true, mus: true, adopted: false }, guest = false, guestSave = null;
function loadPlayers() {
  try { const r = JSON.parse(localStorage.getItem(PKEY) || 'null'); if (r && Array.isArray(r.list)) PL = Object.assign(PL, r); } catch (e) { /* fresh */ }
  if (!PL.data || typeof PL.data !== 'object') PL.data = {};
}
function savePlayers() { try { localStorage.setItem(PKEY, JSON.stringify(PL)); } catch (e) { /* storage unavailable: progress lasts this visit */ } }
function load(raw) {
  // the blast helper had another name in early saves: carry his ownership and mission counts over
  if (raw && typeof raw === 'object') raw = JSON.parse(JSON.stringify(raw).replace(/"rudolph":/g, '"blitzy":').replace(/"rudolph"/g, '"blitzy"'));
  S = fresh();
  if (raw && typeof raw === 'object') {
    S = Object.assign(fresh(), raw);
    S.inv = Object.assign(fresh().inv, raw.inv); S.tot = Object.assign({}, raw.tot); S.st = Object.assign({}, raw.st); S.best = Object.assign({}, raw.best);
    if (!Array.isArray(S.ms) || S.ms.length !== 2) S.ms = fresh().ms;
    // the old "open N doors" mission became "catch shooting stars": start its count fresh
    for (const m of S.ms) if (mId(m) === 'wish' && !m.w) { m.w = 1; m.base = (S.tot && S.tot.wish) || 0; }
    if (!Array.isArray(S.helpers) || !S.helpers.includes('blitzy')) S.helpers = ['blitzy'];
    if (!S.helpers.includes(S.helper)) S.helper = 'blitzy';
    S.coins = Math.max(0, +S.coins || 0);
    for (const [k, list, def, reg] of [['trail', 'trails', 'glow', TRAILS], ['skin', 'skins', 'classic', SKINS]]) {
      if (!Array.isArray(S[list])) S[list] = [def];
      S[list] = S[list].filter(id => reg[id]); if (!S[list].includes(def)) S[list].unshift(def);
      if (!S[list].includes(S[k])) S[k] = def;
    }
  }
  // ornaments you decorate with yourself: saves from before keep their ornaments where they were hanging
  if (!S.deco || typeof S.deco !== 'object') { S.deco = {}; for (let n = 1; n <= 25; n++) if (S.st[n]) S.deco[n] = n === 25 ? [150, 6] : TREE_SLOTS[n - 1].slice(); }
  // keepsakes from daily presents: presents already opened this week each leave one in the box
  if (!Array.isArray(S.keeps)) S.keeps = Array.from({ length: Math.min(7, (S.daily && S.daily.streak) || 0) }, (_, i) => i === 6 ? 12 : i);
  S.keeps = S.keeps.filter(d => BB.KEEP[d]);
  if (!Array.isArray(S.parts)) S.parts = []; if (!Array.isArray(S.gifts)) S.gifts = [];
  if (raw && raw.mkSeen == null) S.mkSeen = doorPartsWon();
  if (!S.when || typeof S.when !== 'object') S.when = {};
  if (!S.deco2 || typeof S.deco2 !== 'object') S.deco2 = {}; if (!Array.isArray(S.decos)) S.decos = [];
  if (!S.achv || typeof S.achv !== 'object') S.achv = {};
  delete S.eco; delete S.ecoGift;
  S.sfx = PL.sfx !== false; S.mus = PL.mus !== false;
}
function persist() {
  PL.sfx = S.sfx; PL.mus = S.mus;
  if (guest) guestSave = S; else if (PL.cur) PL.data[PL.cur] = S;
  savePlayers();
}
const player = () => guest ? { name: 'Guest', ic: '🎄', bg: '#4a5576', guest: true } : PL.list.find(p => p.id === PL.cur);
const av = (p, cls = '') => `<span class="av ${cls}" style="--av:${p.bg}" aria-hidden="true">${p.ic}</span>`;
const starsOf = d => Object.values((d && d.st) || {}).reduce((a, b) => a + b, 0);
function randName() {
  const A1 = ['Jolly', 'Merry', 'Frosty', 'Twinkly', 'Snowy', 'Cosy', 'Sparkly', 'Cheery', 'Jingly', 'Starry'];
  const N1 = ['Elf', 'Robin', 'Reindeer', 'Pudding', 'Penguin', 'Snowman', 'Cracker', 'Mitten', 'Sprout', 'Bauble'];
  for (;;) { const s = A1[Math.floor(Math.random() * A1.length)] + ' ' + N1[Math.floor(Math.random() * N1.length)]; if (s.length <= 16) return s; }
}

// ---------- missions & ranks ----------
const MDEF = {
  pop: { l: n => `Pop ${n} baubles`, t: [40, 120, 300, 600, 1200] },
  drop: { l: n => `Drop ${n} in one shot`, t: [6, 10, 14, 18, 24], max: 1 },
  blitzy: { l: n => `Call your helper ${n} time${n > 1 ? 's' : ''}`, t: [1, 3, 6, 10] },
  bank: { l: n => `Win with ${n} baubles to spare`, t: [3, 6, 10, 14], max: 1 },
  wish: { l: n => `Catch ${n} shooting star${n > 1 ? 's' : ''}`, t: [1, 3, 6, 10, 16] },
  gifts: { l: n => `Deliver ${n} gifts`, t: [8, 16, 30, 50] },
  dash: { l: n => `Call ${n} reindeer dash${n > 1 ? 'es' : ''}`, t: [1, 3, 6, 12] },
  stars: { l: n => `Earn ${n} stars`, t: [3, 9, 20, 40, 60] },
};
const SLOTS = [['pop', 'drop', 'blitzy', 'bank'], ['wish', 'gifts', 'dash', 'stars']];
const mId = m => SLOTS[m.s][m.i % 4];
const mTarget = m => { const d = MDEF[mId(m)], tier = Math.floor(m.i / 4); return d.t[Math.min(tier, d.t.length - 1)] * (tier >= d.t.length ? tier - d.t.length + 2 : 1); };
const mProg = m => { const id = mId(m); return MDEF[id].max ? m.best : (S.tot[id] || 0) - m.base; };
function bump(id, n = 1) { if (!G.sim) S.tot[id] = (S.tot[id] || 0) + n; }
function bumpMax(id, v) { if (!G.sim) for (const m of S.ms) if (mId(m) === id) m.best = Math.max(m.best, v); }
function checkMissions() {
  for (const m of S.ms) {
    const tgt = mTarget(m);
    if (mProg(m) >= tgt) {
      const xp = 60 + 30 * Math.floor(m.i / 4), coins = mCoins(m);
      toast('Mission complete!', `${MDEF[mId(m)].l(tgt)} · +1 star bauble · +${coins} coins`);
      S.xp += xp; S.inv.star++; S.coins += coins; A.ready();
      m.i++; m.base = S.tot[mId(m)] || 0; m.best = 0;
    }
  }
  persist(); renderMissions(); hudStatic();
}
function mCoins(m) { return 20 + 10 * Math.floor(m.i / 4); }
const RANKS = [[0, 'Snowflake Scout'], [150, 'Tinsel Trainee'], [450, 'Bauble Buffer'], [1000, 'Garland Guru'], [2000, 'Sleigh Mechanic'], [3500, 'Head Elf'], [6000, "Santa's Deputy"]];
function rank() {
  let i = 0; while (i < RANKS.length - 1 && S.xp >= RANKS[i + 1][0]) i++;
  const lo = RANKS[i][0], hi = RANKS[i + 1] ? RANKS[i + 1][0] : 0;
  return { name: RANKS[i][1], pct: hi ? (S.xp - lo) / (hi - lo) : 1, next: hi ? hi - S.xp : 0 };
}

// ---------- levels ----------
function levelDef(n, goal) {
  const cyc = ['clear', 'gifts', 'clear', 'deer', 'gifts', 'deer'];
  const g = goal || (n === 25 ? 'gifts' : cyc[(n - 1) % 6]);
  const k = n <= 2 ? 3 : n <= 8 ? 4 : n <= 18 ? 5 : 6;
  const L = {
    n, g, k, theme: n === 25 ? 5 : (n - 1) % 6,
    rows: g === 'clear' ? Math.min(15, 7 + Math.ceil(n / 2.5)) : Math.min(28, 10 + Math.round(n * .7)),
    coal: n >= 3 ? Math.min(.09, .025 + n * .0028) : 0,
    ice: n >= 7 ? Math.min(.13, .03 + (n - 7) * .005) : 0,
    bells: n >= 5 ? (n >= 15 ? 2 : 1) : 0,
    gifts: g === 'gifts' ? Math.min(11, 3 + Math.floor(n / 3)) : 0,
    deer: g === 'deer' ? Math.min(6, 2 + Math.floor(n / 6)) : 0,
    sym: n % 2 === 1,
    mask: n <= 2 ? 'full' : ['full', 'arch', 'lanes', 'full', 'diamond', 'arch'][n % 6],
    seed: 1009 + n * 7919,
    eff: { 3: 5, 4: 4.4, 5: 3.7, 6: 3.2 }[k] * (1 + Math.min(n, 14) * .006) * (g === 'clear' ? .86 : 1),
    guide: n <= 10 ? 1e9 : Math.max(460, 1150 - n * 26),
  };
  if (n === 25 && !goal) Object.assign(L, { rows: 26, gifts: 12, k: 6, mask: 'arch', bells: 3 });
  return L;
}
// ---- the Advent calendar opens one door a day, for everyone: door 14 on 14 December. Outside December every
// door is open, so the game plays all year. A door you've already won always stays open. ----
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let dayOver = LOCAL ? +new URLSearchParams(location.search).get('day') || 0 : 0; // dev only: ?day=14 pretends it's 14 December
const clock = () => { const d = new Date(); return dayOver ? new Date(d.getFullYear(), 11, dayOver, d.getHours(), d.getMinutes(), d.getSeconds()) : d; };
const openTo = () => { const d = clock(); return d.getMonth() === 11 ? Math.min(25, d.getDate()) : 25; };
const dateOpen = n => n <= openTo();
const canPlay = n => n === 26 ? chOpen() : n >= 1 && n <= 25 && (!!S.st[n] || (n <= S.un && dateOpen(n)));
function opensTxt(n) {
  const d = clock(), days = n - d.getDate();
  if (days > 1) return `opens on ${n} December`;
  const mins = Math.max(1, Math.ceil((new Date(d.getFullYear(), 11, n) - d) / 6e4)), h = Math.floor(mins / 60), m = mins % 60;
  return h ? `opens in ${h}h ${m}m` : `opens in ${m} min`;
}
// ---- the daily challenge: a new tree every day, the same one for everyone, once you've won door 3 ----
const chOpen = () => !!S.st[3];
const chSeed = () => { let h = 2166136261; for (const ch of 'bauble' + dayKey()) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const chToday = () => (S.ch && S.ch.day === dayKey() ? S.ch : { day: dayKey(), best: 0, wins: 0 });
function chDef() {
  const h = chSeed(), r = U.rng(h % 2147483646 + 1), base = 9 + Math.floor(r() * 12), g = ['clear', 'gifts', 'deer'][Math.floor(r() * 3)];
  const L = levelDef(base, g);
  return Object.assign(L, { ch: 1, theme: Math.floor(r() * 6), mask: ['full', 'arch', 'lanes', 'diamond'][Math.floor(r() * 4)], sym: r() < .5, seed: 1 + h % 900001 });
}
const doorLabel = (n = G.n) => n === 26 ? "Today's challenge" : `Door ${n}`;
const TIPS = {
  1: ['Match 3 or more of a colour to pop them.'],
  2: ['Pop beside a gift, or drop it, to deliver it.', 'Drop 8 at once for 2 extra baubles.'],
  3: ['Coal never matches. Knock out what holds it up.'],
  4: ['Pop beside a frozen reindeer, or drop it, to free it.'],
  5: ['Golden bells give 3 extra baubles when knocked loose.'],
  7: ["Frosted baubles won't match until a pop beside them melts the frost."],
  11: ['The aiming guide is shorter from here on.'],
};
function inMask(L, r, c) {
  const x = colX(r, c) / W, y = r / L.rows;
  if (L.mask === 'arch') return !(r >= 3 && ((x - .5) / .2) ** 2 + ((y - 1) / .55) ** 2 < 1);
  if (L.mask === 'lanes') return !(r >= 4 && (Math.abs(x - .25) < .05 || Math.abs(x - .75) < .05));
  if (L.mask === 'diamond') return !(r >= 3 && Math.abs(x - .5) / .22 + Math.abs(y - .62) / .25 < 1);
  return true;
}
function generate(L) {
  const r_ = U.rng(L.seed), grid = [];
  G.grid = grid;
  const pSame = Math.max(.3, .55 - L.n * .008), maxRun = L.n <= 4 ? 6 : 5;
  const sizeIf = (r, c, col) => { grid[r][c] = mk(col); const s = group(r, c, col).length; grid[r][c] = null; return s; };
  for (let r = 0; r < L.rows; r++) {
    const n = ncols(r), row = new Array(n).fill(null); grid.push(row);
    for (let c = 0; c < n; c++) {
      if (L.sym && c >= Math.ceil(n / 2)) { const m = row[n - 1 - c]; row[c] = m ? mk(m.c) : null; continue; }
      if (!inMask(L, r, c)) continue;
      let col = Math.floor(r_() * L.k);
      if (r_() < pSame) {
        const cand = [];
        if (c > 0 && row[c - 1]) cand.push(row[c - 1].c);
        if (r > 0) { const up = grid[r - 1]; for (const cc of (r & 1 ? [c, c + 1] : [c - 1, c])) if (up[cc]) cand.push(up[cc].c); }
        if (cand.length) col = cand[Math.floor(r_() * cand.length)];
      }
      // keep clusters bite-sized so one lucky pop can't drop half the tree
      if (sizeIf(r, c, col) > maxRun) {
        const off = Math.floor(r_() * L.k);
        for (let j = 0; j < L.k; j++) { const alt = (off + j) % L.k; if (sizeIf(r, c, alt) <= maxRun) { col = alt; break; } }
      }
      row[c] = mk(col);
    }
  }
  const keep = attached(); each((r, c) => { if (!keep.has(r * 16 + c)) grid[r][c] = null; });
  const cells = []; each((r, c, w) => cells.push([r, c, w]));
  for (const [r, , w] of cells) { if (r > 0 && r_() < L.coal) { w.t = 'coal'; w.c = -1; } else if (r_() < L.ice) w.ice = 1; }
  let placed = 0;
  const place = (t, n, lo0, span) => {
    for (let i = 0; i < n; i++) {
      const lo = Math.floor(L.rows * (lo0 + span * i / n)), hi = Math.max(lo, Math.floor(L.rows * (lo0 + span * (i + 1) / n)) - 1);
      const pool = cells.filter(([r, , w]) => r >= lo && r <= hi && w.t === 'b');
      if (!pool.length) continue;
      const w = pool[Math.floor(r_() * pool.length)][2]; w.t = t; w.c = -1; w.ice = 0; w.gv = i % 4;
      if (t !== 'bell') placed++;
    }
  };
  place('gift', L.gifts, .12, .82); place('deer', L.deer, .2, .75); place('bell', L.bells, .3, .6);
  trim();
  G.B = count(); L.placed = placed;
  L.shots = Math.round((L.g === 'clear' ? G.B : G.B * .7) / L.eff) + (L.n <= 3 ? 7 : L.n >= 15 ? 9 : 5) + ({ 12: 3, 20: 8, 22: 6 }[L.n] || 0);
}

// ---------- grid helpers ----------
const get = (r, c) => (G.grid[r] ? G.grid[r][c] : null);
function ensureRow(r) { while (G.grid.length <= r) G.grid.push(new Array(ncols(G.grid.length)).fill(null)); }
function trim() { while (G.grid.length && !G.grid[G.grid.length - 1].some(Boolean)) G.grid.pop(); }
function each(fn) { const g = G.grid; for (let r = 0; r < g.length; r++) for (let c = 0; c < g[r].length; c++) if (g[r][c]) fn(r, c, g[r][c]); }
function count() { let n = 0; each(() => n++); return n; }
function lowest() { for (let r = G.grid.length - 1; r >= 0; r--) if (G.grid[r].some(Boolean)) return r; return -1; }
function scrollTarget() { const lo = lowest(); return lo < 0 ? 0 : Math.min(0, VIEWY - (TOP + R + lo * ROWH)); }
function nbrs(r, c) {
  const o = [], add = (rr, cc) => { if (rr >= 0 && cc >= 0 && cc < ncols(rr)) o.push(rr, cc); };
  add(r, c - 1); add(r, c + 1);
  if (r & 1) { add(r - 1, c); add(r - 1, c + 1); add(r + 1, c); add(r + 1, c + 1); }
  else { add(r - 1, c - 1); add(r - 1, c); add(r + 1, c - 1); add(r + 1, c); }
  return o;
}
function hasNb(r, c) { const nb = nbrs(r, c); for (let j = 0; j < nb.length; j += 2) if (get(nb[j], nb[j + 1])) return true; return false; }
function group(r, c, col) {
  const out = [], seen = new Set([r * 16 + c]), q = [r, c];
  for (let i = 0; i < q.length; i += 2) {
    const rr = q[i], cc = q[i + 1]; out.push([rr, cc, get(rr, cc)]);
    const nb = nbrs(rr, cc);
    for (let j = 0; j < nb.length; j += 2) {
      const k = nb[j] * 16 + nb[j + 1], w = get(nb[j], nb[j + 1]);
      if (!seen.has(k) && w && w.t === 'b' && !w.ice && w.c === col) { seen.add(k); q.push(nb[j], nb[j + 1]); }
    }
  }
  return out;
}
function attached() {
  const seen = new Set(), q = [], g = G.grid;
  if (!g.length) return seen;
  for (let c = 0; c < g[0].length; c++) if (g[0][c]) { seen.add(c); q.push(0, c); }
  for (let i = 0; i < q.length; i += 2) {
    const nb = nbrs(q[i], q[i + 1]);
    for (let j = 0; j < nb.length; j += 2) { const k = nb[j] * 16 + nb[j + 1]; if (!seen.has(k) && get(nb[j], nb[j + 1])) { seen.add(k); q.push(nb[j], nb[j + 1]); } }
  }
  return seen;
}
function present() { const s = new Set(); each((r, c, w) => { if (w.t === 'b') s.add(w.c); }); return [...s]; }
function pick() { const p = present(), a = p.length ? p : [...Array(G.L ? G.L.k : 3).keys()]; return a[Math.floor(Math.random() * a.length)]; }

// ---------- shooting ----------
function collides(x, y) {
  const r0 = Math.round((y - rowY(0)) / ROWH);
  for (let r = r0 - 1; r <= r0 + 1; r++) {
    const row = G.grid[r]; if (!row) continue;
    const dy = rowY(r) - y; if (dy > D || dy < -D) continue;
    for (let c = 0; c < row.length; c++) { if (!row[c]) continue; const dx = colX(r, c) - x; if (dx * dx + dy * dy < HIT2) return true; }
  }
  return false;
}
function snapCell(x, y) {
  const r0 = Math.round((y - rowY(0)) / ROWH);
  for (const span of [1, 3]) {
    let best = null, bd = Infinity;
    for (let r = Math.max(0, r0 - span); r <= Math.max(0, r0 + span); r++) {
      for (let c = 0; c < ncols(r); c++) {
        if (get(r, c) || (r > 0 && !hasNb(r, c))) continue;
        const dx = colX(r, c) - x, dy = rowY(r) - y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = [r, c]; }
      }
    }
    if (best) return best;
  }
  return null;
}
function trace(a, rec) { // identical stepping to the live shot, so the guide never lies
  let x = LX, y = LY, vx = Math.cos(a), vy = -Math.sin(a);
  const pts = rec ? [[x, y]] : null;
  for (let i = 0; i < 1800; i++) {
    x += vx * STEP; y += vy * STEP;
    if (x < R) { x = 2 * R - x; vx = -vx; if (pts) pts.push([R, y]); }
    else if (x > W - R) { x = 2 * (W - R) - x; vx = -vx; if (pts) pts.push([W - R, y]); }
    if (y <= rowY(0) || collides(x, y)) { if (pts) pts.push([x, y]); return { pts, cell: snapCell(x, y) }; }
  }
  return null;
}
const canFire = () => G.state === 'aim' && Math.abs(G.scroll - scrollTarget()) < 10 && (G.cur.sp || G.shots > 0);
function fire() {
  if (!canFire()) { if (G.state === 'aim' && G.shots <= 0) showLast(); return; }
  A.init(); if (!G.sim) $('#hand').classList.remove('show');
  G.scroll = scrollTarget();
  const a = G.aim, b = G.cur;
  G.shot = { x: LX, y: LY, vx: Math.cos(a), vy: -Math.sin(a), b, acc: 0 };
  if (!b.sp) G.shots--; else if (b.sp === 'bomb') bump('blitzy');
  if (G.stash) { G.cur = G.stash; G.stash = null; } else { G.cur = G.nxt; G.nxt = { c: pick() }; }
  G.loadT = 0; G.recoil = 1; G.state = 'fly'; G.idle = 0;
  if (b.sp === 'bomb') { A.jingle(6); A.whoosh(); if (G.hp === 'goblin') A.cackle(); else if (G.hp === 'elf') A.giggle(); } else A.shoot();
  sparks(LX + Math.cos(a) * 60, LY - Math.sin(a) * 60, '#fff3c4', 6, 140);
}
function swap() {
  // with a power-up armed, swapping puts it back (not spent) and brings your normal bauble back
  if (G.state === 'aim' && G.cur.sp && G.stash) { arm(G.cur.sp); return; }
  if (G.state !== 'aim' || G.cur.sp || G.shots < 2) { if (G.state === 'aim') A.thunk(); return; }
  [G.cur, G.nxt] = [G.nxt, G.cur]; G.swapT = 1; G.gkey = ''; A.swap();
}
function arm(sp) {
  if (G.state !== 'aim') return;
  if (G.cur.sp === sp) { refund(sp); G.cur = G.stash; G.stash = null; G.swapT = 1; A.swap(); if (G.shots <= 0) showLast(); return; }
  if (sp === 'bomb' && G.meter < 100) { nudge('#blitzy'); toast(`${HP().name} isn't ready yet`); return; }
  if (sp === 'star' && S.inv.star <= 0) { nudge('#starPow'); toast('No star baubles yet', 'Finish missions to earn them'); return; }
  if (G.cur.sp) refund(G.cur.sp); else G.stash = G.cur;
  if (sp === 'bomb') G.meter = 0; else { S.inv.star--; persist(); }
  G.cur = { sp }; G.swapT = 1; G.gkey = ''; G.showGuide = true; A.ready();
  hideLast(); hideCallout(); hideBrief();
}
function refund(sp) { if (sp === 'bomb') G.meter = 100; else { S.inv.star++; persist(); } }
function updShot(dt) {
  const s = G.shot; s.acc += SPEED * dt;
  while (s.acc >= STEP) {
    s.acc -= STEP; s.x += s.vx * STEP; s.y += s.vy * STEP;
    if (G.ss && Math.hypot(s.x - G.ss.x, s.y - G.ss.y) < R + 22) catchStar(); // shot through a shooting star
    if (s.x < R) { s.x = 2 * R - s.x; s.vx = -s.vx; wallHit(0, s.y); }
    else if (s.x > W - R) { s.x = 2 * (W - R) - s.x; s.vx = -s.vx; wallHit(W, s.y); }
    if (s.y <= rowY(0) || collides(s.x, s.y)) { land(s); return; }
  }
  const col = s.b.sp === 'bomb' ? HP().col : s.b.sp ? '#ffffff' : BB.COLORS[s.b.c].hex;
  part({ k: 'g', x: s.x + rnd(-4, 4), y: s.y + rnd(-4, 4), vx: 0, vy: 0, life: .28, sz: 26, img: BB.glow(col) });
  if (!G.sim) trailFx(s);
}
// ---- shot trails (cosmetic) ----
const AURORA = ['#5fffd0', '#5fd0ff', '#8f8bff', '#ff7ad0', '#7dff8a'], CANDY = ['#ff2d4a', '#ffffff'];
const CONFC = ['#ff4d6d', '#ffd34d', '#4cd964', '#3ab0ff', '#ff8fd8', '#ffffff'], HEARTC = ['#ff5f8f', '#ff8fb8', '#ff3d6e'];
// little effect sprites, drawn once on first use
const FXS = {};
function fxSpr(key, draw) { if (FXS[key]) return FXS[key]; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.translate(32, 32); draw(x, 30); return (FXS[key] = c); }
function heartPath(x, r) { x.beginPath(); x.moveTo(0, r * .9); x.bezierCurveTo(-r * 1.35, -r * .05, -r * .6, -r * 1.1, 0, -r * .42); x.bezierCurveTo(r * .6, -r * 1.1, r * 1.35, -r * .05, 0, r * .9); x.closePath(); }
const heartSpr = col => fxSpr('h' + col, (x, r) => { const g = x.createRadialGradient(-r * .3, -r * .35, 1, 0, 0, r); g.addColorStop(0, '#fff0f6'); g.addColorStop(.45, col); g.addColorStop(1, col); x.fillStyle = g; heartPath(x, r * .85); x.fill(); });
const sparkSpr = () => fxSpr('spark', (x, r) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#fffff0'); g.addColorStop(.3, 'rgba(255,214,110,.95)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .2 : r; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill(); });
// what a flying shot sheds. emit/rib default to the game; the Workshop preview passes its own
function trailFx(s, t = S.trail, emit = part, rib = G.trail) {
  const part = emit;
  if (t === 'stars') { // a shower of twinkling gold stars, thick and bright behind the bauble
    for (let i = 0; i < 2; i++) part({ k: 'im', img: BB.spr.fxStar, x: s.x + rnd(-10, 10), y: s.y + rnd(-10, 10), vx: rnd(-50, 50), vy: rnd(-10, 50), g: 140, life: rnd(.6, 1), sz: rnd(11, 20), rot: rnd(0, TAU), vr: rnd(-6, 6) });
    part({ k: 'g', x: s.x, y: s.y, vx: 0, vy: 20, life: .5, sz: rnd(16, 24), img: BB.glow('#ffd166') });
  } else if (t === 'snow') { // a flurry of snowflakes that drift and twirl as they fall
    for (let i = 0; i < 2; i++) part({ k: 'im', img: BB.spr.fxFlake, x: s.x + rnd(-12, 12), y: s.y + rnd(-12, 12), vx: rnd(-35, 35), vy: rnd(10, 45), g: 30, dr: 1.2, life: rnd(.8, 1.3), sz: rnd(11, 19), rot: rnd(0, TAU), vr: rnd(-2, 2) });
    part({ k: 'g', x: s.x, y: s.y, vx: 0, vy: 20, life: .5, sz: rnd(14, 22), img: BB.glow('#bfe9ff') });
  }
  else if (t === 'candy') { rib.push([s.x, s.y]); if (rib.length > 22) rib.shift(); if (Math.random() < .3) part({ k: 'g', x: s.x + rnd(-8, 8), y: s.y + rnd(-8, 8), vx: 0, vy: 10, life: .45, sz: rnd(10, 16), img: BB.glow('#ffffff') }); }
  else if (t === 'hearts') { if (Math.random() < .75) part({ k: 'im', img: heartSpr(HEARTC[Math.floor(Math.random() * 3)]), x: s.x + rnd(-9, 9), y: s.y + rnd(-9, 9), vx: rnd(-40, 40), vy: rnd(-70, -15), dr: 1.4, life: rnd(.7, 1.1), sz: rnd(12, 21), rot: rnd(-.4, .4), vr: rnd(-1.2, 1.2) }); }
  else if (t === 'confetti') { for (let i = 0; i < 2; i++) part({ k: 'c', x: s.x + rnd(-8, 8), y: s.y + rnd(-8, 8), vx: rnd(-110, 110), vy: rnd(-60, 50), g: 280, dr: .9, life: rnd(.7, 1.1), w: rnd(6, 10), h: rnd(3, 5), rot: Math.random() * TAU, vr: rnd(-9, 9), col: CONFC[Math.floor(Math.random() * CONFC.length)] }); }
  else if (t === 'fireworks') {
    for (let i = 0; i < 2; i++) part({ k: 'im', img: sparkSpr(), x: s.x + rnd(-5, 5), y: s.y + rnd(-5, 5), vx: rnd(-130, 130), vy: rnd(-130, 130), g: 220, dr: 2, life: rnd(.3, .55), sz: rnd(9, 17), rot: 0 });
    part({ k: 'g', x: s.x, y: s.y, vx: 0, vy: 0, life: .35, sz: rnd(16, 24), img: BB.glow('#ffb347') });
  }
  else if (t === 'aurora') { rib.push([s.x, s.y]); if (rib.length > 26) rib.shift(); if (Math.random() < .4) part({ k: 'g', x: s.x + rnd(-10, 10), y: s.y + rnd(-10, 10), vx: rnd(-20, 20), vy: rnd(-20, 20), life: .6, sz: rnd(10, 18), img: BB.glow(AURORA[Math.floor(Math.random() * 5)]) }); }
}
// burst where a fireworks shot lands
function trailLand(x, y, t = S.trail, emit = part) {
  if (t !== 'fireworks') return;
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rnd(-.1, .1), v = rnd(150, 260); emit({ k: 'im', img: sparkSpr(), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160, dr: 2.2, life: rnd(.45, .75), sz: rnd(10, 16), rot: 0, t: 0 }); }
  emit({ k: 'r', x, y, r0: 6, r1: 46, w: 4, col: '#ffd34d', life: .4, vx: 0, vy: 0, t: 0 });
}
function drawRibbon(c = ctx, tr = G.trail, t = S.trail, flying = !!G.shot, tm = G.t) {
  if (tr.length < 2) return;
  if (!flying) tr.splice(0, 2); // the ribbon draws itself in after the bauble lands
  const candy = t === 'candy';
  c.globalCompositeOperation = candy ? 'source-over' : 'lighter'; c.lineCap = 'round';
  for (let i = 1; i < tr.length; i++) {
    const q = i / tr.length; c.globalAlpha = (candy ? .85 : .55) * q;
    c.strokeStyle = candy ? CANDY[Math.floor(i / 2 + tm * 10) % 2] : AURORA[Math.floor(i / 3 + tm * 8) % 5]; c.lineWidth = candy ? 3 + 8 * q : 3 + 13 * q;
    const wob = candy ? 3 : 2;
    c.beginPath(); c.moveTo(tr[i - 1][0], tr[i - 1][1] + Math.sin(i * .7 + tm * 12) * wob); c.lineTo(tr[i][0], tr[i][1] + Math.sin((i + 1) * .7 + tm * 12) * wob); c.stroke();
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// a little tap you can feel on phones that can do it (Android); off in the Me tab
const canBuzz = !!navigator.vibrate && matchMedia('(pointer: coarse)').matches;
function buzz(p) { if (canBuzz && S.vib !== false && !G.sim && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(p); } catch (e) { /* not allowed right now */ } }
function wallHit(x, y) { A.bounce(); G.shake = Math.max(G.shake, 2.5); sparks(x, y, '#ffffff', 5, 160); }
function land(s) {
  G.shot = null;
  const cell = snapCell(s.x, s.y);
  if (!cell) { G.state = 'aim'; return; }
  if (!G.sim) trailLand(s.x, s.y);
  place(cell, s.b, s.x, s.y);
}
function place([r, c], b, sx, sy) {
  ensureRow(r);
  const v = mk(b.sp ? -1 : b.c, b.sp || 'b');
  G.grid[r][c] = v; G.ver++;
  if (!G.sim) {
    v.ox = sx - colX(r, c); v.oy = sy - rowY(r); v.pt = 0; spring.add(v);
    impulse(colX(r, c), rowY(r), 170, D * 3.4, v); A.land();
  }
  return resolve(r, c, v);
}

// ---------- the rules: match, thaw, knock loose, drop, score ----------
function resolve(r, c, v) {
  const x0 = colX(r, c), y0 = rowY(r);
  let pops = [], gobLand = false, gobN = 0;
  const helperShot = v.t === 'bomb'; // a helper's own pops don't charge the meter, or it would refill itself
  if (v.t === 'bomb' && G.hp === 'sleigh') {
    // Santa's sleigh: sweeps the row it hits, and every colour it touches pops its whole group in a chain
    const sw = sweepCells(r, c);
    pops = sw.cells.map(([rr, cc]) => [rr, cc, get(rr, cc)]).filter(p => p[2]);
    if (!pops.some(p => p[2] === v)) pops.push([r, c, v]);
    if (!G.sim) {
      const y = rowY(sw.row), dir = x0 < W / 2 ? 1 : -1;
      A.sweep(); G.shake = 9; G.flash = .22; G.sweep = { y, dir, t: 0 };
      G.popDelay = (px, py) => (dir > 0 ? px : W - px) / W * .5 + Math.abs(py - y) / D * .08;
    }
  } else if (v.t === 'bomb' && G.hp === 'elf') {
    // the painter elf: everything around it turns your next bauble's colour, rippling outwards. Nothing pops
    // yet: the payoff is your next shot into the paint.
    gobLand = true;
    const pc = paintColour(), cells = paintCells(r, c);
    v.t = 'b'; v.c = pc; v.pc = pc; v.pat = G.t + (G.sim ? 0 : .8);
    cells.forEach(([rr, cc, w], i) => {
      const dl = Math.hypot(colX(rr, cc) - x0, rowY(rr) - y0) / D * .13 + .12;
      w.pc = w.c; w.c = pc; w.pat = G.t + dl;
      if (!G.sim) G.paints.push({ x: colX(rr, cc), y: rowY(rr), at: G.t + dl, i, c: pc });
    });
    if (!G.sim) {
      G.efx = { x: x0, y: y0, t: 0, c: BB.COLORS[pc].hex };
      A.giggle(); ring(x0, y0, BB.COLORS[pc].hex, D * 1.4, .35, 5); sparks(x0, y0, BB.COLORS[pc].hex, 14, 220);
      if (!S.seenElf) { S.seenElf = 1; persist(); toast('Fresh paint!', 'Fire into it'); }
    }
  } else if (v.t === 'bomb' && G.hp === 'goblin') {
    // the gobble goblin: hops from bauble to bauble of the colour he lands on, gobbling each one.
    // They don't need to touch. Every 4 he eats, he burps a spare bauble back into your counter.
    G.grid[r][c] = null;
    const gb = gobbleCells(r, c);
    pops = gb.cells.map(([rr, cc]) => [rr, cc, get(rr, cc)]);
    gobN = pops.length;
    if (!G.sim) {
      const at = new Map(pops.map((p, i) => [p[0] * 16 + p[1], GOB_HOP * (i + 1)]));
      G.popDelay = (px, py, p) => at.get(p[0] * 16 + p[1]) || 0;
      G.gob = { pts: [[x0, y0], ...pops.map(([rr, cc]) => [colX(rr, cc), rowY(rr)])], t: 0, c: BB.COLORS[gb.c].hex, burp: Math.floor(gobN / 4), ate: 0 };
      A.cackle(); ring(x0, y0, '#7dff8a', D * 1.4, .35, 4); text(x0, y0 - 34, 'Nom nom!', 20, '#a6ec6c', .9);
    }
  } else if (v.t === 'bomb') {
    each((rr, cc, w) => { const dx = colX(rr, cc) - x0, dy = rowY(rr) - y0; if (dx * dx + dy * dy <= BLAST * BLAST) pops.push([rr, cc, w]); });
    if (!G.sim) { A.boom(); G.flash = .6; G.shake = 18; G.freeze = .09; ring(x0, y0, '#ff8a5a', BLAST + R, .55, 10); sparks(x0, y0, '#ff5a3a', 34, 460); impulse(x0, y0, 480, D * 5.5); blitzyFirework(x0, y0); }
  } else if (v.t === 'star') {
    const m = new Map([[r * 16 + c, [r, c, v]]]), nb = nbrs(r, c);
    for (let j = 0; j < nb.length; j += 2) { const w = get(nb[j], nb[j + 1]); if (w && w.t === 'b' && !w.ice) for (const p of group(nb[j], nb[j + 1], w.c)) m.set(p[0] * 16 + p[1], p); }
    pops = [...m.values()];
    if (!G.sim) { A.ready(); sparks(x0, y0, '#ffffff', 22, 300); ring(x0, y0, '#ffffff', D * 2.6, .45, 6); }
  } else {
    const g = group(r, c, v.c); if (g.length >= 3) pops = g;
  }
  let popped = 0, drops = 0, ax = 0, ay = 0, lastDl = 0; // lastDl: loose baubles wait for a sweep or a gobble to reach them
  const rel = [], popAt = [];
  G.fallSnd = 0;
  if (pops.length) {
    const d2 = p => (colX(p[0], p[1]) - x0) ** 2 + (rowY(p[0]) - y0) ** 2;
    const dly = G.popDelay ? p => G.popDelay(colX(p[0], p[1]), rowY(p[0]), p) : null;
    pops.sort(dly ? (a, b) => dly(a) - dly(b) : (a, b) => d2(a) - d2(b));
    const stepT = Math.min(.034, .42 / pops.length);
    for (const p of pops) {
      const [rr, cc, w] = p, dl = dly ? dly(p) : popped * stepT;
      if (dly) lastDl = Math.max(lastDl, dl);
      G.grid[rr][cc] = null;
      if (isFree(w)) { rel.push([rr, cc, w]); continue; }
      popAt.push(rr, cc);
      if (!G.sim) addPop(colX(rr, cc) + w.ox, rowY(rr) + w.oy, w, dl, gobN ? 0 : popped);
      popped++;
    }
    G.popDelay = null;
    if (gobN >= 4) { const b = Math.floor(gobN / 4); G.shots += b; if (!G.sim) G.pend += b; } // the burp: flies to the counter when he's done (updGoblin)
    for (let i = 0; i < popAt.length; i += 2) {
      const nb = nbrs(popAt[i], popAt[i + 1]);
      for (let j = 0; j < nb.length; j += 2) {
        const w = get(nb[j], nb[j + 1]); if (!w) continue;
        if (w.ice) { w.ice = 0; if (!G.sim) thaw(colX(nb[j], nb[j + 1]) + w.ox, rowY(nb[j]) + w.oy); }
        else if (isFree(w)) { G.grid[nb[j]][nb[j + 1]] = null; rel.push([nb[j], nb[j + 1], w]); }
      }
    }
    const keep = attached();
    each((rr, cc, w) => {
      if (keep.has(rr * 16 + cc)) return;
      G.grid[rr][cc] = null;
      if (isFree(w)) { rel.push([rr, cc, w]); return; }
      drops++; ax += colX(rr, cc); ay += rowY(rr);
      if (!G.sim) addFaller(colX(rr, cc) + w.ox, rowY(rr) + w.oy, w, x0, lastDl);
    });
    rel.forEach(p => release(p[0], p[1], p[2]));
    trim(); G.ver++;
    // combo chain: every shot in a row that pops something raises a score multiplier (up to ×2)
    G.chain++; const mult = 1 + Math.min(G.chain - 1, 4) * .25;
    const popPts = Math.round(popped * 10 * (1 + Math.max(0, popped - 3) * .15) * mult);
    const dropPts = drops ? Math.round((20 * drops + 3 * drops * drops) * mult) : 0;
    G.score += popPts + dropPts;
    if (!G.sim && G.chain >= 2) {
      G.chainT = 1; A.chain(G.chain);
      text(LX + 110, LY + 14, G.chain >= 5 ? 'On fire!' : `Combo ${G.chain}`, G.chain >= 5 ? 22 : 18, G.chain >= 5 ? '#ff9a3a' : '#ffd166', .9);
      if (G.chain === 5) { sparks(LX, LY, '#ff8a2a', 24, 300); ring(LX, LY, '#ffb04a', D * 2.4, .5, 6); }
    }
    const wasReady = G.meter >= 100;
    // the meter: normal shots only, capped per shot so one lucky drop can't fill it; the stronger the
    // helper, the slower it charges
    if (!helperShot) G.meter = Math.min(100, G.meter + Math.min(36, popped * 3 + drops * 3) * HP().charge);
    if (drops >= 8) dash(drops);
    if (!G.sim) {
      if (popPts) text(x0, y0 - 14, '+' + popPts, 22, '#ffffff');
      if (drops) text(ax / drops, ay / drops, '+' + fmt(dropPts), Math.min(44, 24 + drops), '#ffd166', 1.2);
      const tot = popped + drops;
      const word = tot >= 34 ? 'Ho Ho Ho!' : tot >= 24 ? 'Festive!' : tot >= 16 ? 'Merry!' : tot >= 10 ? 'Jolly!' : '';
      if (word) { banner(word); A.combo(Math.min(8, Math.floor(tot / 4))); }
      G.shake = Math.max(G.shake, Math.min(14, 2 + tot * .4)); if (tot >= 3) buzz(Math.min(45, 6 + tot * 2));
      if (tot >= 12) G.freeze = Math.max(G.freeze, .07);
      bump('pop', popped); bumpMax('drop', drops);
      if (!wasReady && G.meter >= 100) blitzyReady();
    }
  } else if (gobLand) {
    // the goblin's landing is a setup move, not a miss: the combo carries on
  } else {
    if (!G.sim) { A.thunk(); if (G.chain >= 3) { text(LX + 110, LY + 20, 'Combo cooled', 15, '#b9c6e6', .8); part({ k: 'g', x: LX + 110, y: LY + 36, vx: 0, vy: -40, life: .6, sz: 30, img: BB.glow('#9fb3d9') }); } }
    G.chain = 0;
  }
  if (!G.sim) {
    const p = present();
    if (p.length) {
      if (!G.cur.sp && !p.includes(G.cur.c)) G.cur.c = pick();
      if (!p.includes(G.nxt.c)) G.nxt.c = pick();
      if (G.stash && !p.includes(G.stash.c)) G.stash.c = pick();
    }
  }
  G.left = count();
  G.settle = gobLand ? (G.sim ? .05 : .75) : gobN && !G.sim ? GOB_HOP * (gobN + 1) + .55 : pops.length ? .14 + Math.min(.36, pops.length * .02) : .05;
  G.state = 'settle';
  return { popped, drops };
}
// which cells the sleigh takes: the row it hits (its own row, or the fuller row just above), and every
// same-colour group touching that row. Used by resolve() and by the aiming preview.
function sweepCells(r, c) {
  const n = rr => (G.grid[rr] || []).filter(Boolean).length;
  const row = r > 0 && n(r - 1) > n(r) - (get(r, c) ? 1 : 0) ? r - 1 : r;
  const m = new Map(), add = (rr, cc) => m.set(rr * 16 + cc, [rr, cc]);
  (G.grid[row] || []).forEach((w, cc) => { if (!w) return; add(row, cc); if (w.t === 'b' && !w.ice) for (const p of group(row, cc, w.c)) add(p[0], p[1]); });
  if (row === r) add(r, c);
  return { row, cells: [...m.values()] };
}
// the elf paints in the colour of the bauble you'll have next (after the elf, that's the one loaded up)
function paintColour() {
  const b = G.state === 'aim' ? (G.stash || G.nxt) : G.cur;
  if (b && !b.sp && b.c != null) return b.c;
  const n = {}; each((rr, cc, w) => { if (w.t === 'b') n[w.c] = (n[w.c] || 0) + 1; });
  return +(Object.entries(n).sort((a, b2) => b2[1] - a[1])[0] || [0])[0];
}
function paintCells(r, c) {
  const x0 = colX(r, c), y0 = rowY(r), out = [];
  each((rr, cc, w) => { if (w.t === 'b' && !w.ice && !(rr === r && cc === c) && (colX(rr, cc) - x0) ** 2 + (rowY(rr) - y0) ** 2 <= BLAST * BLAST) out.push([rr, cc, w]); });
  return out;
}
// what the goblin gobbles: the colour he lands beside (the commonest one, if he touches several), up to
// GOB_MAX baubles of it, nearest first, hopping on from each to the next. Used by resolve() and the aim preview.
const GOB_MAX = 10, GOB_HOP = .17;
function gobbleCells(r, c) {
  const tally = {}; each((rr, cc, w) => { if (w.t === 'b' && !w.ice) tally[w.c] = (tally[w.c] || 0) + 1; });
  const nb = nbrs(r, c), touch = [];
  for (let j = 0; j < nb.length; j += 2) { const w = get(nb[j], nb[j + 1]); if (w && w.t === 'b' && !w.ice) touch.push(w.c); }
  const pool = touch.length ? touch : Object.keys(tally).map(Number);
  const col = pool.sort((a, b) => (tally[b] || 0) - (tally[a] || 0))[0];
  const left = []; each((rr, cc, w) => { if (w.t === 'b' && !w.ice && w.c === col) left.push([rr, cc]); });
  const out = []; let x = colX(r, c), y = rowY(r);
  while (out.length < GOB_MAX && left.length) {
    let bi = 0, bd = 1e9;
    left.forEach(([rr, cc], i) => { const d = Math.hypot(colX(rr, cc) - x, rowY(rr) - y); if (d < bd) { bd = d; bi = i; } });
    const [p] = left.splice(bi, 1); out.push(p); x = colX(p[0], p[1]); y = rowY(p[0]);
  }
  return { c: col == null ? 0 : col, cells: out };
}
function release(rr, cc, w) {
  if (w.t === 'bell') { G.shots += 3; if (!G.sim) G.pend += 3; } else { G.got++; G.score += 250; if (w.t === 'gift') bump('gifts'); }
  if (G.sim) return;
  const x = colX(rr, cc) + w.ox, y = rowY(rr) + w.oy;
  if (w.t === 'gift') {
    G.flyers.push({ k: 'gift', v: w, x, y, sx: x, sy: y, tx: BIN.x, ty: BIN.y - 8, t: 0, dur: .75 + Math.random() * .25, rot: 0 });
    sparks(x, y, '#ffd166', 10, 200); text(x, y - 16, '+250', 20, '#ffd166'); A.jingle(4);
  } else if (w.t === 'deer') {
    thaw(x, y, true);
    // freed! it leaps down, runs over and hops into its own spot by the campfire
    const slot = CAMP[G.campN++ % CAMP.length];
    G.runners.push({ k: 'free', x, y, vx: -110 - Math.random() * 80, vy: -420, t: 0, ph: 'jump', counted: 0, slot, tx: CAMP_X + slot[0], ty: CAMP_Y + slot[1] });
    text(x, y - 16, '+250', 20, '#bdf2ff'); A.jingle(6);
  } else {
    G.flyers.push({ k: 'bell', v: w, x, y, sx: x, sy: y, tx: LX, ty: H - 34, t: 0, dur: .7, rot: 0, add: 3 });
    text(x, y - 16, '+3 baubles', 20, '#ffe08a'); A.bell();
  }
}
// a big drop calls a reindeer: he dashes past along the bottom and tosses 2 baubles into your counter
// as he goes by. Nothing to tap: it's a reward for the drop you just made.
let DASH_Y = LY - 34; // he gallops along the top of the snow, and leaps clean over the launcher
function dash(n = 8) {
  bump('dash');
  if (G.sim) { G.shots += 2; return; }
  G.runners.push({ k: 'dash', x: -90, y: DASH_Y, vx: 330, t: 0, toss: 0 });
  G.shots += 2; G.pend += 2;
  A.whoosh(); A.jingle(14);
  text(W / 2, LY - 120, `${n} dropped! Reindeer dash: +2 baubles`, 20, '#ffd166', 1.8);
}
function checkEnd() {
  renderMissions(); checkMissions();
  if (won()) return levelWon();
  if (G.shots <= 0 && !G.cur.sp && G.meter < 100 && S.inv.star <= 0) return levelLost();
  G.state = 'aim';
  if (G.shots <= 0 && !G.cur.sp) showLast();
}
const won = () => (G.L.g === 'clear' ? count() === 0 : G.got >= G.goal);
function levelWon() {
  hideBrief(); hideLast(); hideCallout(); G.state = 'cleared'; G.timer = 1.4; A.win();
  bumpMax('bank', G.shots);
  banner(G.L.g === 'gifts' ? 'All delivered!' : G.L.g === 'deer' ? 'All warm and cosy!' : 'Tree trimmed!', '#fff3b0');
  let n = 0;
  each((r, c, w) => { G.grid[r][c] = null; n++; addFaller(colX(r, c) + w.ox, rowY(r) + w.oy, w, W / 2); });
  if (n) { G.score += n * 20; text(W / 2, 420, '+' + fmt(n * 20), 30, '#ffd166', 1.4); }
  trim(); G.left = 0; confetti(reduce ? 30 : 110);
}
function levelLost() { hideBrief(); hideLast(); hideCallout(); G.state = 'lost'; G.lostRun = true; G.timer = 1; G.inLevel = false; A.lose(); banner('Out of baubles', '#ffb3c1'); }
function startEncore() {
  G.state = 'encore'; G.encT = .45; G.sleigh = { x: -190, t: 0 }; A.jingle(18);
  if (G.shots > 0) toast("Santa's encore!", 'Spare baubles become fireworks: +150 each', true); // low, so Santa's sleigh stays in view
}
function updEncore(dt) {
  G.encT -= dt;
  if (G.encT <= 0 && G.shots > 0) {
    G.shots--; G.encT = .13; A.rocket();
    const c = Math.floor(Math.random() * 6);
    G.rockets.push({ x: LX + rnd(-10, 10), y: LY - 20, vx: rnd(-200, 200), vy: rnd(-980, -720), fuse: rnd(.42, .7), c });
  }
  if (G.sleigh) { const s = G.sleigh; s.x += 360 * dt; s.t += dt; if (Math.random() < .7) part({ k: 'g', x: s.x - 40, y: 150 + Math.sin(s.t * 3) * 10 - 20, vx: rnd(-30, 0), vy: rnd(10, 60), g: 60, life: .9, sz: 18, img: BB.glow(['#ffd166', '#ffffff', '#ff9cf0'][Math.floor(Math.random() * 3)]) }); if (s.x > W + 240) G.sleigh = null; }
  if (G.shots <= 0 && !G.rockets.length && !G.sleigh && !G.fallers.length && !G.flyers.length && !G.runners.some(u => u.k === 'free' && !u.counted)) { G.state = 'done'; finish(); }
}
// Jingle Coins: every win pays for how well you played (your score against the door's 3-star mark; later doors
// pay more), and the milestones pay extra: a door's first win, each new star, all three, and beating your best
function payFor(n, stars, prev, best) {
  const out = [['Score', Math.max(1, Math.round(Math.min(2, G.score / G.th3) * (10 + G.L.n * .6)))]];
  if (!prev) out.push(['First win', 15 + n]);
  if (stars > prev) out.push([stars - prev > 1 ? 'New stars' : 'New star', 10 * (stars - prev) + (stars === 3 ? 15 : 0)]);
  else if (prev && G.score > best) out.push(['New best', Math.min(25, 5 + Math.round((G.score - best) / G.th3 * 40))]);
  return out;
}
function finishChallenge() {
  const stars = G.score >= G.th3 ? 3 : G.score >= G.th2 ? 2 : 1, c = chToday(), first = !c.wins, newBest = G.score > c.best;
  const pay = [['Score', Math.max(1, Math.round(Math.min(2, G.score / G.th3) * (10 + G.L.n * .6)))]];
  if (first) pay.push(["Today's first win", 25]); else if (newBest) pay.push(['New best', Math.min(25, 5 + Math.round((G.score - c.best) / G.th3 * 40))]);
  S.ch = { day: c.day, best: Math.max(c.best, G.score), wins: c.wins + 1, stars: Math.max(c.stars || 0, stars) };
  S.chN = (S.chN || 0) + (first ? 1 : 0);
  bump('levels'); const xp = 30 + 15 * stars; S.xp += xp;
  const coins = pay.reduce((a, p) => a + p[1], 0); S.coins += coins;
  persist(); checkMissions(); updPlayer(); calMini(); checkAchv();
  showWin(stars, xp, newBest, S.ch.best, null, coins, pay);
}
function finish() {
  G.inLevel = false;
  if (G.n === 26) return finishChallenge();
  const n = G.n, stars = G.score >= G.th3 ? 3 : G.score >= G.th2 ? 2 : 1;
  const prev = S.st[n] || 0, best = S.best[n] || 0, newBest = G.score > best;
  const orn = !prev ? { n, gold: stars === 3 } : stars === 3 && prev < 3 ? { n, gold: true, up: true } : null;
  if (stars > prev) { bump('stars', stars - prev); S.st[n] = stars; }
  if (!prev) S.when[n] = Date.now(); if (stars === 3 && prev < 3) S.when[n + 'g'] = Date.now();
  if (newBest) S.best[n] = G.score;
  S.un = Math.max(S.un, Math.min(25, n + 1));
  bump('levels');
  const xp = 30 + 15 * stars; S.xp += xp;
  const pay = payFor(n, stars, prev, best), coins = pay.reduce((a, p) => a + p[1], 0); S.coins += coins;
  persist(); checkMissions(); updPlayer(); calMini(); checkAchv();
  showWin(stars, xp, newBest, Math.max(best, G.score), orn, coins, pay);
}
// the leaderboard is everyone who plays on this browser (guests aren't saved, so they aren't on it)
function board_() {
  return PL.list.map(p => { const d = (!guest && p.id === PL.cur ? S : PL.data[p.id]) || {}; return { p, stars: starsOf(d), score: Object.values(d.best || {}).reduce((a, b) => a + b, 0), doors: Object.keys(d.st || {}).length }; })
    .sort((a, b) => b.stars - a.stars || b.score - a.score);
}
function doorRank(n) {
  if (guest || !PL.cur) return null;
  const rows = PL.list.map(p => ({ p, s: (((p.id === PL.cur ? S : PL.data[p.id]) || {}).best || {})[n] || 0 })).filter(r => r.s).sort((a, b) => b.s - a.s);
  if (rows.length < 2) return null;
  const i = rows.findIndex(r => r.p.id === PL.cur);
  return i < 0 ? null : { pos: i + 1, of: rows.length, lead: rows[0] };
}

// ---------- juice: particles, pops, fallers, springs ----------
function part(p) { if (P.length < MAXP) { p.t = 0; P.push(p); } }
function sparks(x, y, col, n, sp) {
  if (G.sim) return; const img = BB.glow(col);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = sp * (.3 + Math.random() * .7); part({ k: 'g', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 240, dr: 2.6, life: rnd(.35, .8), sz: rnd(10, 26), img }); }
}
function shards(x, y, cols, n) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = rnd(120, 420); part({ k: 's', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 1100, life: rnd(.5, .85), sz: rnd(3, 7.5), rot: Math.random() * TAU, vr: rnd(-14, 14), col: cols[i % cols.length] }); }
}
function ring(x, y, col, r1, life = .32, w = 4) { part({ k: 'r', x, y, vx: 0, vy: 0, r0: R * .6, r1, life, w, col }); }
const COAL = { base: '#3a3a42', light: '#9a9aa6', dark: '#111', hex: '#ff9a50' };
function burst(x, y, v) {
  const C = v.t === 'b' ? BB.COLORS[v.c] : v.t === 'coal' ? COAL : v.t === 'bomb' ? { base: HP().col, light: '#fff3c4', dark: '#9a0018', hex: HP().col } : { base: '#ffffff', light: '#ffd34d', dark: '#ff9cf0', hex: '#ffffff' };
  shards(x, y, [C.base, C.light, C.dark], reduce ? 3 : 7);
  sparks(x, y, C.hex, reduce ? 2 : 4, 170);
  ring(x, y, C.light, R * 2.1, .3, 3.5);
}
function thaw(x, y, big) { A.ice(); shards(x, y, ['#e8f8ff', '#bfe9ff', '#ffffff'], big ? 12 : 6); ring(x, y, '#dff6ff', R * 1.9, .3, 3); }
function confetti(n) {
  const cols = ['#ff4464', '#ffd166', '#3ddc84', '#4fa0ff', '#bb7dff', '#ffffff'];
  for (let i = 0; i < n; i++) part({ k: 'c', x: rnd(0, W), y: rnd(-40, TOP), vx: rnd(-60, 60), vy: rnd(40, 260), g: 160, dr: .6, life: rnd(2, 3.2), w: rnd(5, 9), h: rnd(3, 5), rot: Math.random() * TAU, vr: rnd(-4, 4), col: cols[i % cols.length] });
}
function text(x, y, s, size, col, life = 1) { if (!G.sim) G.texts.push({ x: clamp(x, 70, W - 70), y, s, size, col, t: 0, life, big: 0 }); }
function banner(s, col = '#ffe08a') { G.texts.push({ x: W / 2, y: 290, s, size: 52, col, t: 0, life: 1.4, big: 1 }); }
function addPop(x, y, v, delay, i) { G.pops.push({ x, y, v, delay, t: 0, done: 0 }); A.pop(i, delay); }
function addFaller(x, y, v, x0, wait = 0) { G.fallers.push({ x, y, v, vx: (x - x0) * 1.3 + rnd(-70, 70), vy: rnd(-280, -60), rot: 0, vr: rnd(-6, 6), b: 0, wait }); }
function impulse(x, y, str, rad, skip) {
  each((r, c, w) => {
    if (w === skip) return;
    const dx = colX(r, c) - x, dy = rowY(r) - y, d = Math.hypot(dx, dy);
    if (d < rad && d > 1) { const f = str * (1 - d / rad); w.vx += dx / d * f; w.vy += dy / d * f; spring.add(w); }
  });
}
function nudge(sel) { const el = $(sel); if (!el) return; el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260 }); A.thunk(); }

// ---------- update ----------
const keys = {};
function update(dt) {
  if (G.state === 'paused') return;
  G.t += dt;
  const st = scrollTarget();
  G.scroll += (st - G.scroll) * Math.min(1, dt * G.spd);
  if (Math.abs(st - G.scroll) < 2) G.spd = 7;
  if (G.state === 'aim') {
    const turn = (keys.l ? 1 : 0) - (keys.r ? 1 : 0);
    if (turn) { G.aim = clamp(G.aim + turn * dt * 1.5, .14, Math.PI - .14); G.showGuide = true; }
    G.idle += dt;
    if (G.briefT > 0 && !G.briefHold) { G.briefT -= dt; if (G.briefT <= 0) hideBrief(); }
  }
  if (G.callT > 0) { G.callT -= dt; if (G.callT <= 0) hideCallout(); }
  updBlitzyFirework(dt); updSweep(dt); updGoblin(dt); updElf(dt);
  G.chainT = Math.max(0, G.chainT - dt * 3);
  updShootingStar(dt);
  if (G.shot) updShot(dt);
  for (const w of spring) {
    w.vx += (-380 * w.ox - 17 * w.vx) * dt; w.vy += (-380 * w.oy - 17 * w.vy) * dt;
    w.ox += w.vx * dt; w.oy += w.vy * dt;
    if (w.pt < 1) { w.pt += dt; w.sc = w.pt >= 1 ? 1 : 1 + .22 * Math.exp(-w.pt * 8) * Math.cos(w.pt * 26); }
    if (w.pt >= 1 && Math.abs(w.ox) + Math.abs(w.oy) < .05 && Math.abs(w.vx) + Math.abs(w.vy) < .6) { w.ox = w.oy = w.vx = w.vy = 0; spring.delete(w); }
  }
  for (let i = G.pops.length - 1; i >= 0; i--) {
    const p = G.pops[i]; p.t += dt;
    if (!p.done && p.t >= p.delay) { p.done = 1; burst(p.x, p.y, p.v); }
    if (p.t > p.delay + .12) G.pops.splice(i, 1);
  }
  for (let i = G.fallers.length - 1; i >= 0; i--) {
    const f = G.fallers[i]; if (f.wait > 0) { f.wait -= dt; continue; }
    f.vy += 1800 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt;
    if (f.x < R) { f.x = R; f.vx = Math.abs(f.vx) * .6; } else if (f.x > W - R) { f.x = W - R; f.vx = -Math.abs(f.vx) * .6; }
    if (f.y > FLOOR && f.vy > 0) {
      if (!f.b) { f.b = 1; f.y = FLOOR; f.vy *= -.4; f.vx *= .6; f.vr *= -.6; if (G.fallSnd < 7) A.fall(G.fallSnd++); for (let j = 0; j < 3; j++) part({ k: 'g', x: f.x + rnd(-8, 8), y: FLOOR + 14, vx: rnd(-50, 50), vy: rnd(-60, -20), g: 80, life: .5, sz: 14, img: BB.glow('#ffffff') }); }
      else { G.fallers.splice(i, 1); sparks(f.x, f.y, '#fff3c4', 3, 120); ring(f.x, f.y, '#ffffff', R * 1.4, .25, 2); }
    }
  }
  for (let i = G.flyers.length - 1; i >= 0; i--) {
    const f = G.flyers[i]; if (f.wait > 0) { f.wait -= dt; continue; } f.t += dt / f.dur;
    const q = Math.min(1, f.t), e = q < .5 ? 2 * q * q : 1 - (-2 * q + 2) ** 2 / 2, cx = (f.sx + f.tx) / 2, cy = Math.min(f.sy, f.ty) - 170;
    f.x = (1 - e) ** 2 * f.sx + 2 * (1 - e) * e * cx + e * e * f.tx; f.y = (1 - e) ** 2 * f.sy + 2 * (1 - e) * e * cy + e * e * f.ty; f.rot += dt * 6;
    if (Math.random() < .6) part({ k: 'g', x: f.x, y: f.y, vx: 0, vy: 30, life: .4, sz: 16, img: BB.glow('#ffd166') });
    if (q >= 1) {
      G.flyers.splice(i, 1);
      if (f.k === 'gift') { G.gotShown++; G.binBump = 1; A.deliver(); sparks(BIN.x, BIN.y - 20, '#ffd166', 14, 240); }
      else {
        if (f.add) { G.pend = Math.max(0, G.pend - f.add); A.tink(G.shots); }
        const el = $('#shots'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); sparks(LX, H - 34, '#ffd166', 10, 200);
      }
    }
  }
  for (let i = G.runners.length - 1; i >= 0; i--) {
    const u = G.runners[i]; u.t += dt;
    if (u.k === 'dash') {
      u.x += u.vx * dt;
      // a trot, then a big leap over the launcher; at the top he tosses his 2 baubles into the counter
      const hx = (u.x - (LX - 125)) / 250; u.air = hx > 0 && hx < 1;
      u.y = DASH_Y - (u.air ? Math.sin(hx * Math.PI) * 96 : Math.abs(Math.sin(u.t * 13)) * 7);
      if (!u.toss && hx > .45) { u.toss = 1; flyShots(2, u.x + 10, u.y - 55); A.loot(); sparks(u.x, u.y - 50, '#ffd166', 14, 220); } // (already in G.pend)
      if (Math.random() < .8) part({ k: 'g', x: u.x - 26, y: u.y - 30 + rnd(-10, 10), vx: rnd(-80, -20), vy: rnd(-30, 10), life: .6, sz: 18, img: BB.glow(['#ffd166', '#ffffff', '#ff6a5a'][i % 3]) });
      if (u.x > W + 100) G.runners.splice(i, 1);
    } else {
      if (u.ph === 'jump') { u.vy += 1400 * dt; u.x += u.vx * dt; u.y += u.vy * dt; if (u.y >= H - 10) { u.y = H - 10; u.ph = 'run'; u.vx = (u.tx < u.x ? -1 : 1) * 340; sparks(u.x, u.y, '#ffffff', 6, 90); } }
      else if (u.ph === 'run') {
        u.x += u.vx * dt;
        if (Math.abs(u.x - u.tx) < 56 || (u.vx < 0 ? u.x < u.tx : u.x > u.tx)) { u.ph = 'hop'; u.hx = u.x; u.hy = u.y; u.ht = 0; }
      } else if (u.ph === 'hop') {
        u.ht = Math.min(1, u.ht + dt / .42);
        u.x = lerp(u.hx, u.tx, u.ht); u.y = lerp(u.hy, u.ty, u.ht) - Math.sin(u.ht * Math.PI) * 44;
        if (u.ht >= 1) {
          u.ph = 'sit'; u.t = 0;
          if (!u.counted) { u.counted = 1; G.gotShown++; G.binBump = 1; A.deliver(); sparks(CAMP_X, CAMP_Y - 22, '#ffb04a', 16, 220); sparks(u.x, u.y - 14, '#ff7a9a', 6, 120); }
        }
      }
    }
  }
  if (G.L && G.L.g === 'deer' && !G.sim && Math.random() < dt * 6) // embers drifting up from the campfire
    part({ k: 'g', x: CAMP_X + rnd(-7, 7), y: CAMP_Y - 18, vx: rnd(-18, 18), vy: rnd(-80, -40), g: -10, life: rnd(.6, 1.2), sz: 8, img: BB.glow('#ffb04a') });
  for (let i = G.rockets.length - 1; i >= 0; i--) {
    const r = G.rockets[i]; r.vy += 520 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.fuse -= dt;
    part({ k: 'g', x: r.x, y: r.y, vx: rnd(-20, 20), vy: 40, life: .35, sz: 14, img: BB.glow('#fff3c4') });
    if (r.fuse <= 0) {
      G.rockets.splice(i, 1); const C = BB.COLORS[r.c];
      sparks(r.x, r.y, C.hex, reduce ? 10 : 30, 420); ring(r.x, r.y, C.light, 70, .5, 4); shards(r.x, r.y, [C.base, C.light], reduce ? 2 : 6);
      G.score += 150; text(r.x, r.y, '+150', 20, C.light, .8); A.burst();
    }
  }
  for (let i = P.length - 1; i >= 0; i--) {
    const p = P[i]; p.t += dt;
    if (p.t >= p.life) { P[i] = P[P.length - 1]; P.pop(); continue; }
    if (p.g) p.vy += p.g * dt;
    if (p.dr) { const f = Math.exp(-p.dr * dt); p.vx *= f; p.vy *= f; }
    p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt;
  }
  for (let i = G.texts.length - 1; i >= 0; i--) { const t = G.texts[i]; t.t += dt; if (t.t > t.life) G.texts.splice(i, 1); }
  for (const f of SNOW) { f.y += f.vy * dt; f.x += Math.sin(G.t * .8 + f.ph) * 12 * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } }
  G.glintT -= dt;
  if (G.glintT <= 0 && G.grid.length) {
    G.glintT = rnd(.15, .45);
    const r = Math.floor(Math.random() * G.grid.length), row = G.grid[r], c = Math.floor(Math.random() * row.length), w = row[c];
    if (w && w.t !== 'coal' && rowY(r) > TOP) part({ k: 'tw', x: colX(r, c) - 8, y: rowY(r) - 9, vx: 0, vy: 0, life: .7, sz: rnd(7, 11) });
  }
  G.shake *= Math.exp(-dt * 9); G.flash = Math.max(0, G.flash - dt * 2.5); G.recoil = Math.max(0, G.recoil - dt * 6);
  G.swapT = Math.max(0, G.swapT - dt * 6); G.loadT = Math.min(1, G.loadT + dt * 5); G.binBump = Math.max(0, G.binBump - dt * 4);
  if (G.state === 'settle') { G.settle -= dt; if (G.settle <= 0) checkEnd(); }
  else if (G.state === 'cleared') { G.timer -= dt; if (G.timer <= 0) startEncore(); }
  else if (G.state === 'encore') updEncore(dt);
  else if (G.state === 'lost') { G.timer -= dt; if (G.timer <= 0 && !G.fallers.length) { G.state = 'done'; showLose(); } }
  G.shown += (G.score - G.shown) * Math.min(1, dt * 7); if (Math.abs(G.score - G.shown) < 1) G.shown = G.score;
  hud();
}

// ---------- drawing ----------
let k = 1, dpr = 1, bgCache = null, railCache = null;
function img(v) {
  const s = BB.spr;
  const bb = S.cb && s.bs ? s.bs : s.b;
  if (v.pat && G.t < v.pat) return bb[v.pc]; // the elf's paint hasn't reached this one yet
  return v.t === 'b' ? bb[v.c] : v.t === 'gift' ? s.gift[v.gv] : v.t === 'bomb' ? s[HP().spr] : s[v.t];
}
function drawCell(v, x, y, sc, rot) {
  if (v.t === 'deer' && !rot && !reduce) { // frozen reindeer shiver in little bursts
    const burst = Math.sin(G.t * 1.7 + x * .07 + y * .05) > .3 ? 1 : .2;
    rot = Math.sin(G.t * 47 + x) * .05 * burst; x += Math.sin(G.t * 61 + y) * 1.2 * burst;
  }
  if (v.pat && G.t >= v.pat && G.t < v.pat + .4 && !reduce) { const q = (G.t - v.pat) / .4; sc *= 1 + .28 * Math.sin(q * Math.PI) * (1 - q); } // a fresh coat: a little squash
  const z = 30 * sc, im = img(v);
  if (rot || v.t === 'bell') {
    ctx.save(); ctx.translate(x, y); ctx.rotate((rot || 0) + (v.t === 'bell' ? Math.sin(G.t * 3 + x) * .14 : 0));
    ctx.drawImage(im, -z, -z, 2 * z, 2 * z); if (v.ice) ctx.drawImage(BB.spr.ice, -z, -z, 2 * z, 2 * z); ctx.restore();
  } else { ctx.drawImage(im, x - z, y - z, 2 * z, 2 * z); if (v.ice) ctx.drawImage(BB.spr.ice, x - z, y - z, 2 * z, 2 * z); }
}
function drawB(b, x, y, s) {
  if (s <= .02) return;
  if (b.sp) {
    ctx.globalCompositeOperation = 'lighter'; const z = (b.sp === 'bomb' ? 50 : 42) + Math.sin(G.t * 8) * 6;
    ctx.globalAlpha = .65; ctx.drawImage(BB.glow(b.sp === 'bomb' ? HP().glow : '#ffe08a'), x - z, y - z, 2 * z, 2 * z);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const im = b.sp === 'bomb' ? BB.spr[HP().spr] : b.sp ? BB.spr[b.sp] : (S.cb && BB.spr.bs ? BB.spr.bs : BB.spr.b)[b.c];
  ctx.drawImage(im, x - 30 * s, y - 30 * s, 60 * s, 60 * s);
}
function glowAt(col, x, y, z, a = 1) { ctx.globalAlpha = a; ctx.drawImage(BB.glow(col), x - z, y - z, 2 * z, 2 * z); }
function drawGuide() {
  if (G.state !== 'aim' || !G.showGuide || (!G.cur.sp && G.shots <= 0)) return;
  const key = G.aim.toFixed(4) + '|' + G.ver + '|' + Math.round(G.scroll);
  if (key !== G.gkey) { G.gkey = key; G.guide = trace(G.aim, true); }
  const tr = G.guide; if (!tr) return;
  const pts = tr.pts, cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const full = cum[cum.length - 1], lim = G.L.guide, total = Math.min(full - 22, lim);
  const col = G.cur.sp === 'bomb' ? HP().col : G.cur.sp ? '#ffffff' : BB.COLORS[G.cur.c].hex;
  aimDots(ctx, pts, cum, total, Math.min(full, lim), col, S.trail, G.t);
  // Power-ups always show where they land and what they will take out, even past the guide limit.
  if (G.cur.sp && tr.cell) { drawImpact(tr.cell); return; }
  if (full <= lim && tr.cell) {
    const [r, c] = tr.cell, x = colX(r, c), y = rowY(r);
    ctx.globalAlpha = .3 + .1 * Math.sin(G.t * 8); drawB(G.cur, x, y, 1); ctx.globalAlpha = .85;
    aimRing(ctx, x, y, S.skin, G.t); ctx.globalAlpha = 1;
  }
}
// the aim: dots in your bauble's colour, dressed faintly by your trail
function aimDots(c, pts, cum, total, span, col, t, tm) {
  const gl = BB.glow(col);
  c.globalCompositeOperation = 'lighter';
  let seg = 1;
  for (let s = 34 + (tm * 70) % 18; s < total; s += 18) {
    while (cum[seg] < s && seg < cum.length - 1) seg++;
    const a = pts[seg - 1], b = pts[seg], q = (s - cum[seg - 1]) / ((cum[seg] - cum[seg - 1]) || 1);
    const fade = 1 - s / (span + 80), z = 6 + 6 * fade;
    const px = a[0] + (b[0] - a[0]) * q, py = a[1] + (b[1] - a[1]) * q;
    c.globalAlpha = .3 + .7 * fade; c.drawImage(gl, px - z, py - z, 2 * z, 2 * z);
    if (t !== 'glow') aimDeco(c, t, px, py, z, s, col, tm);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
function aimDeco(c, t, px, py, z, s, col, tm) {
  const a0 = c.globalAlpha, n = Math.round(s / 18);
  c.save(); c.translate(px, py);
  if (t === 'stars' || t === 'snow') { // a faint little star or snowflake in the bauble's colour
    c.rotate(tm * 1.5 + s * .02); c.fillStyle = c.strokeStyle = col; c.globalAlpha = a0 * .45; c.scale(.8, .8);
    if (t === 'stars') { U.star(c, 0, 0, 5, z * .95, z * .42); c.fill(); }
    else { c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); for (let k = 0; k < 3; k++) { const an = k * Math.PI / 3, cx2 = Math.cos(an) * z * .9, sy2 = Math.sin(an) * z * .9; c.moveTo(-cx2, -sy2); c.lineTo(cx2, sy2); } c.stroke(); }
  } else if (t === 'aurora') { const zz = z * 1.5; c.globalAlpha = a0 * .5; c.drawImage(BB.glow(AURORA[Math.floor(s / 18 + tm * 4) % 5]), -zz, -zz, 2 * zz, 2 * zz); }
  else if (t === 'candy') { if (n % 2) { const zz = z * 1.15; c.globalAlpha = a0 * .5; c.drawImage(BB.glow('#ffffff'), -zz, -zz, 2 * zz, 2 * zz); } else { c.globalCompositeOperation = 'source-over'; c.globalAlpha = a0 * .35; c.strokeStyle = '#ff3355'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, z * .75, 0, TAU); c.stroke(); } }
  else if (t === 'hearts') { const w = z * 1.5; c.translate(0, -z * .2 + Math.sin(tm * 4 + n) * 1.5); c.globalAlpha = a0 * .42; c.drawImage(heartSpr(HEARTC[n % 3]), -w / 2, -w / 2, w, w); }
  else if (t === 'confetti') { c.globalCompositeOperation = 'source-over'; c.rotate(tm * 3 + n); c.globalAlpha = a0 * .4; c.fillStyle = CONFC[n % CONFC.length]; c.fillRect(z * .55, -1.6, 5, 3.2); c.fillStyle = CONFC[(n + 3) % CONFC.length]; c.fillRect(-z * .55 - 5, -1.6, 5, 3.2); }
  else if (t === 'fireworks') { const tw = Math.abs(Math.sin(tm * 5 + n * 1.7)), w = z * 2.2 * (.5 + tw * .5); c.globalAlpha = a0 * .45 * tw; c.drawImage(sparkSpr(), -w / 2, -w / 2, w, w); }
  c.restore();
}
// where the shot will land: a dashed ring in your launcher's colour
function aimRing(c, x, y, skin, tm) {
  const rc = (SKINS[skin] || SKINS.classic).ring;
  c.globalAlpha = .85; c.lineWidth = 2; c.setLineDash([4, 5]); c.lineDashOffset = -tm * 20;
  if (rc === 'rainbow') { for (let i = 0; i < 6; i++) { c.strokeStyle = RAINBOW[(i + Math.floor(tm * 4)) % 6]; c.beginPath(); c.arc(x, y, R - 1, i * TAU / 6, (i + 1) * TAU / 6); c.stroke(); } }
  else { c.strokeStyle = rc; c.beginPath(); c.arc(x, y, R - 1, 0, TAU); c.stroke(); }
  c.setLineDash([]);
}
const BLAST = D * 2.2;
// Which cells a power-up would take out if it landed at [r, c] (same rules as resolve()).
function impactCells(r, c, sp) {
  const x0 = colX(r, c), y0 = rowY(r), out = [];
  if (sp === 'bomb' && G.hp === 'sleigh') return sweepCells(r, c).cells.filter(([rr, cc]) => get(rr, cc));
  if (sp === 'bomb' && G.hp === 'goblin') return gobbleCells(r, c).cells;
  if (sp === 'bomb' && G.hp === 'elf') return paintCells(r, c);
  if (sp === 'bomb') {
    each((rr, cc) => { const dx = colX(rr, cc) - x0, dy = rowY(rr) - y0; if (dx * dx + dy * dy <= BLAST * BLAST) out.push([rr, cc]); });
  } else {
    const m = new Map(), nb = nbrs(r, c);
    for (let j = 0; j < nb.length; j += 2) { const w = get(nb[j], nb[j + 1]); if (w && w.t === 'b' && !w.ice) for (const p of group(nb[j], nb[j + 1], w.c)) m.set(p[0] * 16 + p[1], p); }
    for (const p of m.values()) out.push([p[0], p[1]]);
  }
  return out;
}
function drawImpact(cell) {
  const [r, c] = cell, x = colX(r, c), y = rowY(r), sp = G.cur.sp, bomb = sp === 'bomb';
  const ik = G.gkey + sp;
  if (G.hitKey !== ik) { G.hitKey = ik; G.hits = impactCells(r, c, sp); }
  const pulse = .5 + .5 * Math.sin(G.t * 6), elf = bomb && G.hp === 'elf', col = elf ? BB.COLORS[paintColour()].hex : bomb ? HP().col : '#ffe27a';
  if (elf) {
    // a soft wash of the paint colour over everything the elf will repaint
    ctx.globalCompositeOperation = 'lighter';
    for (const [rr, cc] of G.hits) glowAt(col, colX(rr, cc), rowY(rr), R * 1.5, .35 + .2 * pulse);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -G.t * 24; ctx.globalAlpha = .8;
    ctx.beginPath(); for (const [rr, cc] of G.hits) { const hx = colX(rr, cc), hy = rowY(rr); ctx.moveTo(hx + R - 2, hy); ctx.arc(hx, hy, R - 2, 0, TAU); } ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.globalAlpha = .6; drawB(G.cur, x, y, 1); ctx.globalAlpha = 1;
    pill(x, y - R - 24, G.hits.length ? `Paints ${G.hits.length + 1}` : 'Paints 1'); return;
  }
  if (bomb && G.hp === 'sleigh') {
    // a golden lane along the row the sleigh will sweep, with chevrons running the way it'll fly
    const sy = rowY(sweepCells(r, c).row), dir = x < W / 2 ? 1 : -1;
    const g = ctx.createLinearGradient(0, sy - R, 0, sy + R); g.addColorStop(0, 'rgba(255,201,74,0)'); g.addColorStop(.5, `rgba(255,201,74,${.18 + .08 * pulse})`); g.addColorStop(1, 'rgba(255,201,74,0)');
    ctx.fillStyle = g; ctx.fillRect(0, sy - R * 1.2, W, R * 2.4);
    ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 3; ctx.globalAlpha = .55 + .25 * pulse;
    for (let i = 0; i < 8; i++) { const cx = ((i / 8 + G.t * .35 * dir) % 1 + 1) % 1 * W; ctx.beginPath(); ctx.moveTo(cx - 6 * dir, sy - 8); ctx.lineTo(cx + 4 * dir, sy); ctx.lineTo(cx - 6 * dir, sy + 8); ctx.stroke(); }
    ctx.globalAlpha = 1;
  } else if (bomb && G.hp === 'goblin') {
    // the goblin's meal: a dotted hop path through every bauble he'll gobble, in order
    const hits = G.hits, n = hits.length;
    ctx.strokeStyle = '#a6ec6c'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 7]); ctx.lineDashOffset = -G.t * 30; ctx.globalAlpha = .75;
    ctx.beginPath(); ctx.moveTo(x, y); for (const [rr, cc] of hits) ctx.lineTo(colX(rr, cc), rowY(rr)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    hits.forEach(([rr, cc], i) => glowAt('#7dff8a', colX(rr, cc), rowY(rr), R * (1.3 + .25 * Math.sin(G.t * 8 - i * .6)), .55));
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); for (const [rr, cc] of hits) { const hx = colX(rr, cc), hy = rowY(rr); ctx.moveTo(hx + R - 2, hy); ctx.arc(hx, hy, R - 2, 0, TAU); } ctx.stroke();
    ctx.globalAlpha = .6; drawB(G.cur, x, y, 1); ctx.globalAlpha = 1;
    const b = Math.floor(n / 4);
    pill(x, y - R - 24, n ? `Gobbles ${n}${b ? ` · +${b} back` : ''}` : 'Nothing to gobble'); return;
  } else if (bomb) {
    // blast zone: soft red disc, rotating dashed rim, and a ripple running outwards
    const rad = BLAST + R * .7;
    const g = ctx.createRadialGradient(x, y, R, x, y, rad);
    g.addColorStop(0, 'rgba(255,90,58,.05)'); g.addColorStop(.8, `rgba(255,90,58,${.16 + .08 * pulse})`); g.addColorStop(1, 'rgba(255,90,58,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff8a6a'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -G.t * 30;
    ctx.globalAlpha = .75 + .25 * pulse; ctx.beginPath(); ctx.arc(x, y, rad - 2, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    const q = (G.t * .9) % 1; ctx.globalAlpha = .5 * (1 - q); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R + (rad - R) * q, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // every bauble that would go gets a hot glow and a ring
  ctx.globalCompositeOperation = 'lighter';
  for (const [rr, cc] of G.hits) glowAt(col, colX(rr, cc), rowY(rr), R * (1.35 + .2 * pulse), .5 + .25 * pulse);
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = bomb ? (G.hp === 'sleigh' ? '#fff0b8' : '#ffb199') : '#fff6c8'; ctx.lineWidth = 2.5; ctx.globalAlpha = .7 + .3 * pulse;
  ctx.beginPath(); for (const [rr, cc] of G.hits) { const hx = colX(rr, cc), hy = rowY(rr); ctx.moveTo(hx + R - 1, hy); ctx.arc(hx, hy, R - 1, 0, TAU); } ctx.stroke();
  ctx.globalAlpha = .45 + .15 * pulse; drawB(G.cur, x, y, 1); ctx.globalAlpha = 1;
  if (G.hits.length) pill(x, y - (bomb && G.hp === 'blitzy' ? BLAST + R + 4 : R + 22), `${G.hits.length} bauble${G.hits.length > 1 ? 's' : ''}`);
}
function pill(x, y, label) {
  ctx.font = '700 15px Fredoka, sans-serif'; const w = Math.max(44, ctx.measureText(label).width + 20);
  ctx.fillStyle = 'rgba(20,8,40,.85)'; U.rrect(ctx, x - w / 2, y - 12, w, 24, 12); ctx.fill();
  ctx.strokeStyle = G.th.accent2; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 1);
}
const pct = () => (G.B ? Math.max(0, Math.round((1 - G.left / G.B) * 100)) : 0);
// ---- the campfire: freed reindeer sit round it, cheer, settle in, then doze off ----
function cEll(x, y, rx, ry, r = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r, 0, TAU); }
function drawFire(x, y, fl) {
  ctx.fillStyle = 'rgba(0,0,0,.25)'; cEll(x, y + 2, 26, 5); ctx.fill();
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = i % 2 ? '#7d8596' : '#656c7c'; cEll(x + i * 10, y + 1, 6, 3.8); ctx.fill(); }
  ctx.save(); ctx.translate(x, y - 3);
  for (const a of [.35, -.35]) { ctx.save(); ctx.rotate(a); ctx.fillStyle = '#6b3d1e'; U.rrect(ctx, -17, -3.5, 34, 7, 3.5); ctx.fill(); ctx.fillStyle = '#c99560'; cEll(a > 0 ? 16 : -16, 0, 2.2, 3.2); ctx.fill(); ctx.restore(); }
  ctx.restore();
  ctx.globalCompositeOperation = 'lighter'; glowAt('#ff7a1a', x, y - 12, 30 * fl, .7); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const [c, w, h, k] of [['#ff4f1a', 13, 30, 0], ['#ff9d1f', 9, 22, 1.7], ['#fff1a0', 4.8, 12, 3.1]]) {
    const hh = h * fl * (1 + .14 * Math.sin(G.t * 13 + k)), sw = Math.sin(G.t * 7 + k) * 3, b = y - 5;
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w, b);
    ctx.quadraticCurveTo(x - w * 1.05, b - hh * .55, x + sw, b - hh); ctx.quadraticCurveTo(x + w * 1.05, b - hh * .55, x + w, b); ctx.closePath(); ctx.fill();
  }
}
function drawSitDeer(u) {
  const t = u.t, dir = u.slot[0] < 0 ? 1 : -1, sleep = t > 7.5, mood = t < 2.4 ? 'happy' : sleep ? 'sleep' : 'calm';
  const hop = t < .6 ? Math.abs(Math.sin(t * 13)) * 6 * (1 - t / .6) : 0, br = 1 + Math.sin(G.t * (sleep ? 2 : 3) + u.tx) * .035;
  ctx.save(); ctx.translate(u.x, u.y - hop); ctx.scale(.62 * dir, .62);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; cEll(0, 1, 21, 4); ctx.fill();
  ctx.fillStyle = '#f4ead8'; cEll(-19, -13, 4.5, 3.2, -.4); ctx.fill();
  const g = ctx.createLinearGradient(0, -22, 0, 0); g.addColorStop(0, '#b97b44'); g.addColorStop(1, '#7a4825');
  ctx.save(); ctx.translate(0, 0); ctx.scale(1, br); ctx.fillStyle = g; cEll(0, -10, 20, 10.5); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#e2b98a'; cEll(3, -3.5, 13, 3.6); ctx.fill();
  ctx.fillStyle = '#6b4024'; cEll(10, -1.5, 8, 3); ctx.fill(); cEll(-9, -1.5, 8, 3); ctx.fill();
  ctx.fillStyle = '#3a2414'; cEll(17, -1.5, 2.6, 2); ctx.fill(); cEll(-2, -1.5, 2.6, 2); ctx.fill();
  ctx.fillStyle = '#d81e3c'; cEll(13, -17, 6.5, 3.2, -.3); ctx.fill(); // a red scarf
  ctx.save(); ctx.translate(15, sleep ? -17 : -28); ctx.rotate(sleep ? .55 : Math.sin(G.t * 2 + u.tx) * .07); ctx.scale(.95, .95);
  BB.drawDeerHead(ctx, mood); ctx.restore();
  ctx.restore();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (t < 1.3) { ctx.globalAlpha = 1 - t / 1.3; ctx.fillStyle = '#ff5a7a'; ctx.font = '700 15px Fredoka, sans-serif'; ctx.fillText('♥', u.x + dir * 4, u.y - 40 - t * 20); }
  if (sleep) { for (const o of [0, .5]) { const q = (G.t * .45 + o + u.tx * .013) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * .9; ctx.fillStyle = '#e8f2ff'; ctx.font = `700 ${9 + q * 6}px Fredoka, sans-serif`; ctx.fillText('z', u.x + dir * (8 + q * 10), u.y - 26 - q * 22); } }
  ctx.globalAlpha = 1;
}
function drawCamp() {
  const sit = G.runners.filter(u => u.ph === 'sit'), fl = 1 + .06 * Math.sin(G.t * 9) + .04 * Math.sin(G.t * 23) + G.binBump * .45;
  ctx.globalCompositeOperation = 'lighter'; glowAt('#ff8a2a', CAMP_X, CAMP_Y - 14, 78 * fl, .32); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // a snowy cushion waiting for every reindeer still to free
  for (let i = sit.length; i < Math.min(G.goal, CAMP.length); i++) { ctx.fillStyle = 'rgba(255,255,255,.16)'; cEll(CAMP_X + CAMP[i][0], CAMP_Y + CAMP[i][1] - 2, 12, 4); ctx.fill(); }
  for (const u of sit) if (u.slot[1] < 0) drawSitDeer(u);
  drawFire(CAMP_X, CAMP_Y, fl);
  for (const u of sit) if (u.slot[1] >= 0) drawSitDeer(u);
}
function drawBin() {
  const L = G.L, b = G.binBump, s2 = BB.spr;
  if (L.g === 'deer') { drawCamp(); pill(CAMP_X, BIN.y + 46, `${G.gotShown}/${G.goal}`); return; }
  ctx.save(); ctx.translate(BIN.x, BIN.y + 30); ctx.scale(1 + b * .22, 1 - b * .16); ctx.translate(0, -30);
  if (L.g === 'gifts') ctx.drawImage(s2.sack, -45, -45, 90, 90);
  else {
    // plain progress ring with the number inside: how much of the tree is cleared
    ctx.fillStyle = 'rgba(20,8,40,.82)'; ctx.beginPath(); ctx.arc(0, 0, 28, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 31, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffd34d'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 31, -Math.PI / 2, -Math.PI / 2 + TAU * pct() / 100); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '700 19px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(pct() + '%', 0, 1);
  }
  ctx.restore();
  pill(BIN.x, BIN.y + 46, L.g === 'clear' ? 'cleared' : `${G.gotShown}/${G.goal}`);
}
function drawLauncher() {
  const s2 = BB.spr, sk = s2.skin[S.skin] || s2.skin.classic;
  ctx.drawImage(sk.base, LX - 110, LY - 30, 220, 130);
  ctx.fillStyle = '#6a3c00'; ctx.beginPath(); ctx.ellipse(NXT.x, NXT.y + 18, 19, 7, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#f3c65a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(NXT.x, NXT.y + 16, 19, 7, 0, 0, TAU); ctx.stroke();
  ctx.save(); ctx.translate(LX, LY); ctx.rotate(-G.aim); ctx.drawImage(sk.barrel, -8 - G.recoil * 12, -16, 80, 32); ctx.restore();
  const cupB = G.stash || G.nxt, showCup = G.stash ? true : G.shots > (G.cur.sp ? 0 : 1), showCur = !!G.cur.sp || G.shots > 0;
  let cx = LX, cy = LY, cs = 1, nx = NXT.x, ny = NXT.y, ns = .66;
  if (G.swapT > 0) {
    const t = ease(1 - G.swapT);
    cx = lerp(NXT.x, LX, t); cy = lerp(NXT.y, LY, t) - Math.sin(t * Math.PI) * 30; cs = lerp(.66, 1, t);
    nx = lerp(LX, NXT.x, t); ny = lerp(LY, NXT.y, t) + Math.sin(t * Math.PI) * 18; ns = lerp(1, .66, t);
  } else if (G.loadT < 1) {
    const t = ease(G.loadT);
    cx = lerp(NXT.x, LX, t); cy = lerp(NXT.y, LY, t) - Math.sin(t * Math.PI) * 34; cs = lerp(.66, 1, t); ns = .66 * t;
  }
  if (showCup && cupB) drawB(cupB, nx, ny, ns);
  if (showCur) drawB(G.cur, cx, cy, cs * (1 + Math.sin(G.t * 3) * .015));
}
// ---- shooting stars: now and then one streaks across the sky; shoot a bauble through it for 2 extra
// baubles (twice a door at most). The bauble flies on as normal. ----
function updShootingStar(dt) {
  if (G.sim || !G.inLevel) return;
  const s = G.ss;
  if (s) {
    s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (Math.random() < .7) part({ k: 'g', x: s.x - Math.sign(s.vx) * 8, y: s.y, vx: rnd(-20, 20) - s.vx * .05, vy: rnd(10, 50), g: 60, life: rnd(.4, .8), sz: rnd(6, 12), img: BB.glow(['#fff6c8', '#ffd166', '#bfe9ff'][Math.floor(Math.random() * 3)]) });
    if (s.x < -90 || s.x > W + 90) { G.ss = null; G.ssT = rnd(18, 30); }
    return;
  }
  if (!['aim', 'fly', 'settle'].includes(G.state) || G.ssN >= 2 || G.shots <= 0) return;
  G.ssT -= dt;
  if (G.ssT > 0) return;
  const dir = Math.random() < .5 ? 1 : -1;
  G.ss = { x: dir > 0 ? -40 : W + 40, y: rnd(440, 540), vx: dir * rnd(300, 360), vy: rnd(-16, 24), t: 0 }; G.ssN++;
  A.rocket();
  if (!S.seenSS) { S.seenSS = 1; persist(); toast('A shooting star!', 'Hit it for 2 extra baubles'); }
}
function catchStar() {
  const s = G.ss; G.ss = null; G.ssT = rnd(20, 32);
  A.wish(); bump('wish');
  sparks(s.x, s.y, '#ffe08a', 26, 320); ring(s.x, s.y, '#fff6c8', D * 2, .5, 5);
  text(s.x, s.y - 22, 'Wish granted! +2 baubles', 22, '#ffe08a', 1.4);
  giveShots(2, s.x, s.y, .15);
}
function drawShootingStar() {
  const s = G.ss; if (!s) return;
  const dir = Math.sign(s.vx), tx = s.x - dir * 96, ty = s.y - s.vy * .45;
  const g = ctx.createLinearGradient(s.x, s.y, tx, ty); g.addColorStop(0, 'rgba(255,246,200,.85)'); g.addColorStop(1, 'rgba(255,246,200,0)');
  ctx.strokeStyle = g; ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter'; glowAt('#ffe08a', s.x, s.y, 34 * (1 + .15 * Math.sin(G.t * 30)), .9); glowAt('#ffffff', s.x, s.y, 12, 1);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(G.t * 4); ctx.fillStyle = '#fff7d0'; U.star(ctx, 0, 0, 5, 10, 4.2); ctx.fill(); ctx.restore();
  const q = (s.t * 1.4) % 1; // a soft "tap me" ripple
  ctx.strokeStyle = `rgba(255,224,138,${.55 * (1 - q)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 16 + q * 22, 0, TAU); ctx.stroke();
}
// combo chip beside the launcher: a little flame that grows with the chain, showing the score multiplier
function drawCombo() {
  if (G.chain < 2) return;
  const x = LX + 110, y = LY + 52, hot = Math.min(1, (G.chain - 1) / 4), pop = 1 + G.chainT * .3, mult = 1 + Math.min(G.chain - 1, 4) * .25;
  ctx.save(); ctx.translate(x, y); ctx.scale(pop, pop);
  ctx.globalCompositeOperation = 'lighter'; glowAt('#ff7a1a', -15, -2, 20 + hot * 12 + Math.sin(G.t * 12) * 3, .35 + hot * .4); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(30,10,20,.85)'; U.rrect(ctx, -29, -13, 58, 26, 13); ctx.fill();
  ctx.strokeStyle = hot >= 1 ? '#ff9a3a' : '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
  const fh = 10 + hot * 8;
  for (const [c, s, k] of [['#ff5a1f', 1, 0], ['#ffb02a', .65, 1.7], ['#fff1a0', .32, 3.1]]) {
    const h = fh * s * (1 + .15 * Math.sin(G.t * 14 + k)), w = 6.5 * s, b = 7;
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-15 - w, b); ctx.quadraticCurveTo(-15 - w, b - h * .6, -15 + Math.sin(G.t * 8 + k) * 1.5, b - h); ctx.quadraticCurveTo(-15 + w, b - h * .6, -15 + w, b); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.font = '700 14px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('×' + (+mult.toFixed(2)), 9, 1);
  ctx.restore();
}
function drawDeerAt(x, y, s, dir, run) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); BB.drawDeer(ctx, G.t + x * .002, run, true); ctx.restore();
  ctx.globalCompositeOperation = 'lighter'; glowAt('#ff3a3a', x + dir * 46 * s, y - 57 * s, 14 * s + Math.sin(G.t * 10) * 2, .9);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// Blitzy as the projectile: his happy face rides up like a firework rocket, sparkle trail behind.
function drawFlyingBlitzy(s) {
  const tr = s.tr || (s.tr = []); tr.push([s.x, s.y]); if (tr.length > 18) tr.shift();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < tr.length; i++) {
    const q = i / tr.length, j = Math.sin(i * 12.9 + G.t * 30) * 5 * (1 - q);
    glowAt(i % 3 ? '#ff5a3a' : '#ffd166', tr[i][0] + j, tr[i][1], 5 + 15 * q, .15 + .6 * q);
  }
  glowAt('#ff3a3a', s.x, s.y + 9.4, 34 + Math.sin(G.t * 40) * 5, .9);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.sin(G.t * 18) * .12); ctx.scale(1.25, 1.25); BB.drawBlitzyFace(ctx); ctx.restore();
}
// The sleigh rides up on a glitter trail, nose first; the goblin tumbles up, cackling, on a green one.
function drawFlyingHelper(s) {
  const h = HP(), tr = s.tr || (s.tr = []); tr.push([s.x, s.y]); if (tr.length > 20) tr.shift();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < tr.length; i++) {
    const q = i / tr.length, j = Math.sin(i * 9.7 + G.t * 26) * 6 * (1 - q);
    glowAt(i % 3 ? h.col : '#ffffff', tr[i][0] + j, tr[i][1], 4 + 14 * q, .12 + .55 * q);
  }
  glowAt(h.glow, s.x, s.y, 38 + Math.sin(G.t * 30) * 5, .8);
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(s.x, s.y);
  if (G.hp === 'sleigh') { ctx.scale(s.vx < 0 ? -1 : 1, 1); ctx.rotate(-.35 + Math.sin(G.t * 14) * .06); ctx.scale(.8, .8); BB.drawSleigh(ctx, G.t, true); }
  else if (G.hp === 'elf') {
    const hex = BB.COLORS[paintColour()].hex; s.pc = s.pc || hex;
    if (Math.random() < .5) part({ k: 'g', x: s.x + rnd(-6, 6), y: s.y + 10, vx: rnd(-20, 20), vy: rnd(40, 90), g: 400, life: .5, sz: rnd(8, 14), img: BB.glow(s.pc) });
    ctx.rotate(Math.sin(G.t * 16) * .25); ctx.scale(1.3, 1.3); BB.drawElf(ctx, s.pc, G.t * 2);
  }
  else { ctx.rotate(G.t * 9); ctx.scale(1.3, 1.3); BB.drawGoblin(ctx, 'happy'); }
  ctx.restore();
}
// the sleigh's sweep: Santa zooms along the row, popping as he passes, leaving a trail of gold
function updSweep(dt) {
  const s = G.sweep; if (!s) return;
  s.t += dt; const x = s.dir > 0 ? -70 + (W + 140) * s.t / .62 : W + 70 - (W + 140) * s.t / .62;
  if (Math.random() < .9) part({ k: 'g', x: x - s.dir * 30, y: s.y + rnd(-10, 14), vx: -s.dir * rnd(20, 90), vy: rnd(10, 70), g: 60, life: .7, sz: rnd(12, 24), img: BB.glow(Math.random() < .5 ? '#ffd166' : '#ffffff') });
  if (s.t > .62) G.sweep = null;
}
function drawSweep() {
  const s = G.sweep; if (!s) return;
  const x = s.dir > 0 ? -70 + (W + 140) * s.t / .62 : W + 70 - (W + 140) * s.t / .62;
  ctx.globalCompositeOperation = 'lighter'; glowAt('#ffc94a', x, s.y - 14, 70, .55); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(x, s.y + 16); ctx.scale(s.dir * .95, .95); ctx.rotate(Math.sin(G.t * 20) * .04); BB.drawSleigh(ctx, G.t, true); ctx.restore();
}
// the elf's paint ripples out: each bauble gets a splash and a "bloop" as its new coat arrives
function updElf(dt) {
  if (G.efx) { G.efx.t += dt; if (G.efx.t > 1.05) { const e = G.efx; G.efx = null; sparks(e.x, e.y - 8, '#ffffff', 10, 180); ring(e.x, e.y, e.c, D, .3, 3); } }
  for (let i = G.paints.length - 1; i >= 0; i--) {
    const p = G.paints[i]; if (G.t < p.at) continue;
    G.paints.splice(i, 1); const hex = BB.COLORS[p.c].hex;
    if (p.i < 14 || p.i % 2) A.splat(p.i);
    for (let j = 0; j < 5; j++) { const a = rnd(0, TAU), v = rnd(60, 150); part({ k: 'g', x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 300, dr: 3, life: .45, sz: rnd(10, 18), img: BB.glow(hex) }); }
    ring(p.x, p.y, hex, R * 1.25, .28, 3);
  }
}
function drawElfFx() {
  const e = G.efx; if (!e) return;
  const q = e.t, s = Math.min(1, q / .15) * (q > .85 ? Math.max(0, 1 - (q - .85) / .2) : 1), hop = Math.abs(Math.sin(q * 9)) * 7 * (1 - q);
  ctx.globalCompositeOperation = 'lighter'; glowAt(e.c, e.x, e.y - 10, 40, .55 * s); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(e.x, e.y - 14 - hop); ctx.scale(1.25 * s, 1.25 * s); ctx.rotate(Math.sin(q * 14) * .12); BB.drawElf(ctx, e.c, q * 3); ctx.restore();
}
// the gobble: he hops from bauble to bauble, chomping each one as he lands on it (getting a little
// rounder every bite), pats his tummy, burps the spares into your counter, and leaps away
const GOB_END = .62; // after his last bite: the pause, the burp, the leap
function gobPos(f) {
  const n = f.pts.length - 1, seg = Math.min(n, f.t / GOB_HOP), i = Math.min(Math.max(0, n - 1), Math.floor(seg)), q = n ? Math.min(1, seg - i) : 1;
  const a = f.pts[i], b = f.pts[Math.min(n, i + 1)], hop = 22 + Math.hypot(b[0] - a[0], b[1] - a[1]) * .25;
  return { x: a[0] + (b[0] - a[0]) * q, y: a[1] + (b[1] - a[1]) * q - Math.sin(q * Math.PI) * hop - 8, q, i, dir: Math.sign(b[0] - a[0]) || 1, done: f.t >= n * GOB_HOP };
}
function updGoblin(dt) {
  const f = G.gob; if (!f) return;
  const n = f.pts.length - 1, before = Math.floor(f.t / GOB_HOP); f.t += dt; const after = Math.floor(f.t / GOB_HOP);
  if (after > before && after <= n) { // a bite: crumbs in the bauble's colour
    const p = f.pts[after]; f.ate = after; A.nom(after);
    for (let j = 0; j < 6; j++) { const a = rnd(0, TAU), v = rnd(60, 160); part({ k: 'g', x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 500, life: .45, sz: rnd(8, 14), img: BB.glow(f.c) }); }
    if (after === n && n >= 2) text(p[0], p[1] - 30, `Gobbled ${n}!`, 18, '#a6ec6c', .9);
  }
  const end = n * GOB_HOP;
  if (!f.burped && f.t > end + .22) {
    f.burped = 1; const p = gobPos(f);
    A.burp(); ring(p.x, p.y, '#a6ec6c', D * 1.3, .35, 4); G.shake = Math.max(G.shake, 4);
    if (f.burp) { text(p.x, p.y - 36, `Burp! +${f.burp} bauble${f.burp > 1 ? 's' : ''}`, 20, '#a6ec6c', 1.2); flyShots(f.burp, p.x, p.y - 6); }
  }
  if (f.t > end + GOB_END) { const p = gobPos(f); sparks(p.x, p.y, '#7dff8a', 12, 220); G.gob = null; }
}
function drawGoblinHops() {
  const f = G.gob; if (!f) return;
  const p = gobPos(f), end = (f.pts.length - 1) * GOB_HOP, k = f.t - end; // k > 0: finished eating
  let x = p.x, y = p.y, rot = p.done ? 0 : (p.q - .5) * .7 * p.dir, s = 1.05 + Math.min(10, f.ate) * .035, mood = !p.done && p.q > .6 ? 'chomp' : 'happy';
  let sx = s, sy = s, fade = 1;
  if (k > 0) { // tummy pat, burp (a big squash), then a leap off the top
    const wob = Math.sin(k * 30) * .06 * Math.max(0, 1 - k * 3); sx *= 1 + wob; sy *= 1 - wob;
    if (k > .22 && k < .4) { const b = Math.sin((k - .22) / .18 * Math.PI); sx *= 1 + .25 * b; sy *= 1 - .18 * b; mood = 'chomp'; }
    if (k > .4) { const u = (k - .4) / (GOB_END - .4); y -= u * u * 260; x += u * 60 * p.dir; rot = u * 2.5 * p.dir; fade = Math.max(0, 1 - u * 1.1); }
  } else if (p.q < .15 || p.q > .9) { sy *= .88; sx *= 1.1; } // squash on take-off and landing
  ctx.globalCompositeOperation = 'lighter'; glowAt('#5fe07a', x, y, 36 * s, .5 * fade); ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = fade; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx * 1.1, sy * 1.1); BB.drawGoblin(ctx, mood); ctx.restore();
  ctx.globalAlpha = 1;
}
// The "boom", as one explosion: Blitzy's face pops up big, then goes poof into a firework that draws
// his face in light (antlers, ^ ^ eyes, cheeks, smile, nose), which fades out where it hangs.
// The firework's drawing, in face coords: glowing strokes (traced like neon) plus single bright dots.
const RF = (() => {
  const L = [], D2 = [], arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
  L.push({ c: '#ffd166', p: arc(0, 3, 15, 14.5, 0, TAU, 28) });
  for (const d of [-1, 1]) {
    L.push({ c: '#ffb347', p: Array.from({ length: 7 }, (_, i) => { const u = i / 6, v = 1 - u; return [d * (v * v * 7 + 2 * v * u * 12 + u * u * 9), v * v * -8 + 2 * v * u * -18 + u * u * -27]; }) });
    L.push({ c: '#ffb347', p: [[d * 10.5, -16], [d * 14, -18], [d * 18, -20]] });
    L.push({ c: '#ffb347', p: [[d * 10.6, -22], [d * 13, -24.5], [d * 15, -27]] });
    L.push({ c: '#ffcf8a', p: arc(d * 15, -3, 6, 3, d < 0 ? Math.PI * .6 : -Math.PI * .4, d < 0 ? Math.PI * 1.6 : Math.PI * .6, 5) });
    L.push({ c: '#ffffff', p: arc(d * 6, 1.2, 3.6, 3.6, Math.PI * 1.12, Math.PI * 1.88, 5) });
    D2.push({ x: d * 10.5, y: 6.5, c: '#ff8fb1', z: 1.6 });
  }
  L.push({ c: '#ffffff', p: arc(0, 10.5, 4.2, 4.2, Math.PI * .18, Math.PI * .82, 5) });
  D2.push({ x: 0, y: 7.5, c: '#ff2a2a', z: 3.4 });
  return { L, D: D2 };
})();
const FW_LIFE = 1.35; // seconds the light-face takes to expand and fade
function blitzyFirework(x0, y0) {
  const x = clamp(x0, 110, W - 110), y = clamp(y0, TOP + 170, H - 230);
  G.rfx = { x, y, t: 0 };
}
function updBlitzyFirework(dt) {
  const f = G.rfx; if (!f) return;
  f.t += dt; // silent: the impact's boom is the only sound
  if (f.t > .28 + FW_LIFE + .05) G.rfx = null;
}
function drawBlitzyFirework() {
  const f = G.rfx; if (!f) return;
  const t = f.t, S = 5.6;
  ctx.globalCompositeOperation = 'lighter';
  if (t < .6) glowAt('#ff6a4a', f.x, f.y, 190 * Math.min(1, t * 5), .5 * (1 - t / .6));
  // 1) the face pops (back-out ease), holds a beat, and fades as the sparks burst out of it
  if (t < .5) {
    const u = Math.min(1, t / .2), pop = 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2, a = t < .3 ? 1 : 1 - (t - .3) / .2;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = Math.max(0, a);
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(3.1 * pop, 3.1 * pop); BB.drawBlitzyFace(ctx, true); ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
  }
  // 2) the firework: his face in light starts small at the pop and keeps expanding outward,
  //    fast then slowing, and fades as it grows, like a real firework shell (no droop)
  if (t > .28) {
    const p = Math.min(1, (t - .28) / FW_LIFE), go = .18 + 1.17 * (1 - (1 - p) ** 3);
    const fade = p < .3 ? 1 : Math.max(0, 1 - ((p - .3) / .7) ** 1.4), sc = S * go;
    const X = p => f.x + p[0] * sc, Y = p => f.y + p[1] * sc;
    // night-sky dim behind it so the light reads over the tree
    ctx.globalCompositeOperation = 'source-over';
    const dr = 70 + 160 * go, dg = ctx.createRadialGradient(f.x, f.y - 20, 20, f.x, f.y - 20, dr);
    dg.addColorStop(0, `rgba(5,8,25,${.45 * fade})`); dg.addColorStop(1, 'rgba(5,8,25,0)');
    ctx.fillStyle = dg; ctx.fillRect(f.x - dr, f.y - 20 - dr, dr * 2, dr * 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, al] of [[9, .22], [3, .95]]) {
      ctx.lineWidth = w;
      for (const l of RF.L) {
        // the glowing lines go first, leaving just the twinkling stars to fade
        ctx.strokeStyle = l.c; ctx.globalAlpha = al * Math.max(0, 1 - Math.max(0, p - .2) / .45) * (.8 + .2 * Math.sin(t * 20 + l.p.length));
        ctx.beginPath(); l.p.forEach((p, i) => (i ? ctx.lineTo(X(p), Y(p, i)) : ctx.moveTo(X(p), Y(p, i)))); ctx.stroke();
      }
    }
    for (const l of RF.L) for (let i = 0; i < l.p.length; i += 2) { const tw = .6 + .4 * Math.sin(t * 28 + i * 2.1); glowAt(l.c, X(l.p[i]), Y(l.p[i], i), 9, fade * tw); }
    for (const d of RF.D) { glowAt(d.c, f.x + d.x * sc, f.y + d.y * sc, 9 * d.z, fade); glowAt('#ffffff', f.x + d.x * sc, f.y + d.y * sc, 3 * d.z, fade * .8); }
  }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
function drawRail() {
  ctx.drawImage(railCache, 0, 0, W, TOP + 12);
  for (let i = 0; i < 12; i++) {
    const x = (i + .5) * W / 12, y = 13 + (i % 2) * 4, c = BB.LIGHTS[i % 5], b = .5 + .5 * Math.sin(G.t * 3.2 - i * .8);
    ctx.fillStyle = '#222'; ctx.fillRect(x - 2.5, y - 2, 5, 4);
    ctx.fillStyle = c; ctx.globalAlpha = .55 + .45 * b; ctx.beginPath(); ctx.ellipse(x, y + 6, 3.4, 4.6, 0, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; glowAt(c, x, y + 6, 8 + 8 * b, .35 + .65 * b); ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}
function draw() {
  const s = k * dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (bgCache) ctx.drawImage(bgCache, 0, 0, cvs.width, cvs.height);
  ctx.setTransform(s, 0, 0, s, 0, 0);
  if (!G.L || !BB.spr) return;
  if (BB.treeLights) {
    ctx.globalCompositeOperation = 'lighter';
    for (const l of BB.treeLights) { const b = .5 + .5 * Math.sin(G.t * l.s + l.p); glowAt(l.c, l.x, l.y, (l.big ? 22 : 7) + b * (l.big ? 8 : 5), .18 + .42 * b); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  const sh = reduce ? 0 : G.shake, sx = (Math.random() - .5) * sh, sy = (Math.random() - .5) * sh;
  ctx.translate(sx, sy);
  if (G.inLevel && G.shots <= 3 && G.state === 'aim') {
    const g = ctx.createLinearGradient(0, H - 240, 0, H); g.addColorStop(0, 'rgba(255,40,80,0)'); g.addColorStop(1, `rgba(255,40,80,${.16 + .1 * Math.sin(G.t * 5)})`);
    ctx.fillStyle = g; ctx.fillRect(0, H - 240, W, 240);
  }
  for (let r = 0; r < G.grid.length; r++) {
    const y = rowY(r); if (y < TOP - D || y > H + D) continue;
    const row = G.grid[r];
    for (let c = 0; c < row.length; c++) { const v = row[c]; if (v) drawCell(v, colX(r, c) + v.ox, y + v.oy, v.sc, 0); }
  }
  drawGuide();
  for (const p of G.pops) {
    if (p.t < p.delay) drawCell(p.v, p.x + Math.sin(p.t * 90) * 1.5, p.y, 1, 0);
    else { const q = (p.t - p.delay) / .12; ctx.globalAlpha = Math.max(0, 1 - q); drawCell(p.v, p.x, p.y, 1 + q * .45, 0); ctx.globalAlpha = 1; }
  }
  for (const f of G.fallers) drawCell(f.v, f.x, f.y, 1, f.rot || .001);
  drawRibbon();
  if (G.shot) {
    const sh2 = G.shot, a = Math.atan2(sh2.vy, sh2.vx);
    if (sh2.b.sp === 'bomb') (G.hp === 'blitzy' ? drawFlyingBlitzy : drawFlyingHelper)(sh2);
    else { ctx.save(); ctx.translate(sh2.x, sh2.y); ctx.rotate(a); ctx.scale(1.14, .88); ctx.rotate(-a); drawB(sh2.b, 0, 0, 1); ctx.restore(); }
  }
  for (const f of G.flyers) if (!(f.wait > 0)) drawCell(f.v, f.x, f.y, f.k === 'gift' ? 1 - .4 * Math.min(1, f.t) : 1, Math.sin(f.rot) * .4);
  drawBin();
  drawLauncher();
  drawCombo(); drawShootingStar();
  for (const u of G.runners) if (u.ph !== 'sit') drawDeerAt(u.x, u.y, u.k === 'dash' ? 1.05 : .55, u.ph === 'hop' ? Math.sign(u.tx - u.hx) || -1 : u.vx < 0 ? -1 : 1, u.ph === 'jump' || u.ph === 'hop' || u.air ? .25 : 1);
  if (G.sleigh) {
    const sl = G.sleigh, y = 150 + Math.sin(sl.t * 3) * 10;
    ctx.save(); ctx.translate(sl.x, y); ctx.scale(.85, .85);
    ctx.strokeStyle = 'rgba(255,215,120,.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(14, -32); ctx.lineTo(90, -34); ctx.moveTo(14, -32); ctx.lineTo(160, -42); ctx.stroke();
    for (const [dx, dy] of [[160, -10], [90, -2]]) { ctx.save(); ctx.translate(dx, dy); ctx.scale(.62, .62); BB.drawDeer(ctx, sl.t + dx, .9, true); ctx.restore(); }
    BB.drawSleigh(ctx, sl.t, true); ctx.restore();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const r of G.rockets) glowAt(BB.COLORS[r.c].hex, r.x, r.y, 14, 1);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const p of P) {
    if (p.k !== 's' && p.k !== 'c') continue;
    const q = p.t / p.life; ctx.globalAlpha = 1 - q * q; ctx.fillStyle = p.col;
    if (p.k === 's') { const a = p.rot, z = p.sz; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * z, p.y + Math.sin(a) * z); ctx.lineTo(p.x + Math.cos(a + 2.4) * z * .7, p.y + Math.sin(a + 2.4) * z * .7); ctx.lineTo(p.x + Math.cos(a + 4) * z * .9, p.y + Math.sin(a + 4) * z * .9); ctx.fill(); }
    else { const w = p.w * Math.abs(Math.cos(p.t * 9 + p.rot)); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-w / 2, -p.h / 2, w, p.h); ctx.restore(); }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const p of P) {
    const q = p.t / p.life;
    if (p.k === 'g') { const z = p.sz * (1 - .5 * q); ctx.globalAlpha = 1 - q; ctx.drawImage(p.img, p.x - z / 2, p.y - z / 2, z, z); }
    else if (p.k === 'im') { ctx.globalAlpha = (1 - q) * Math.min(1, q * 8); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.drawImage(p.img, -p.sz / 2, -p.sz / 2, p.sz, p.sz); ctx.restore(); }
    else if (p.k === 'r') { ctx.globalAlpha = (1 - q) * .9; ctx.strokeStyle = p.col; ctx.lineWidth = p.w * (1 - q) + .5; ctx.beginPath(); ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * ease(q), 0, TAU); ctx.stroke(); }
    else if (p.k === 'tw') {
      const a = Math.sin(q * Math.PI), z = p.sz * a; ctx.globalAlpha = a;
      ctx.drawImage(BB.glow('#ffffff'), p.x - z * .7, p.y - z * .7, z * 1.4, z * 1.4);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(p.x - z, p.y); ctx.lineTo(p.x + z, p.y); ctx.moveTo(p.x, p.y - z); ctx.lineTo(p.x, p.y + z); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath();
  for (const f of SNOW) { ctx.moveTo(f.x + f.r, f.y); ctx.arc(f.x, f.y, f.r, 0, TAU); }
  ctx.fill();
  drawBlitzyFirework(); drawSweep(); drawGoblinHops(); drawElfFx();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const t of G.texts) {
    const q = t.t / t.life, sc = q < .12 ? ease(q / .12) * 1.2 : 1.2 - Math.min(.2, (q - .12) * 1.5);
    ctx.globalAlpha = q > .75 ? 1 - (q - .75) / .25 : 1;
    const y = t.big ? t.y : t.y - q * 40, fs = t.size * sc;
    ctx.font = `700 ${fs}px Fredoka, sans-serif`; ctx.lineWidth = fs * .2; ctx.strokeStyle = 'rgba(30,8,40,.85)';
    ctx.strokeText(t.s, t.x, y); ctx.fillStyle = t.col; ctx.fillText(t.s, t.x, y);
  }
  ctx.globalAlpha = 1;
  ctx.translate(-sx, -sy);
  drawRail();
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,236,220,${G.flash * .55})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- HUD ----------
const _c = {};
function setT(id, v) { v = String(v); if (_c[id] !== v) { _c[id] = v; const el = document.getElementById(id); if (el) el.textContent = v; } }
function setP(id, prop, v) { const key = id + prop; if (_c[key] !== v) { _c[key] = v; const el = document.getElementById(id); if (el) el.style[prop] = v; } }
function setC(id, cls, on) { const key = id + '.' + cls; if (_c[key] !== on) { _c[key] = on; const el = document.getElementById(id); if (el) el.classList.toggle(cls, on); } }
function hud() {
  if (!G.L) return;
  const sc = fmt(G.shown); setT('score', sc); setT('hScore', sc);
  setT('shotsN', Math.max(0, G.shots - G.pend)); setC('shots', 'low', G.inLevel && G.shots <= 5);
  const done = G.L.g === 'clear' ? pct() : G.goal ? Math.round(G.gotShown / G.goal * 100) : 0;
  const gt = G.L.g === 'clear' ? pct() + '%' : `${G.gotShown}/${G.goal}`;
  setT('goalNum', gt); setT('hGoal', gt);
  if (_c.gBump !== gt) { const first = _c.gBump === undefined || G.state === 'intro'; _c.gBump = gt; if (!first && !document.body.classList.contains('wide')) restart($('.h-goal'), 'bump'); } setP('goalFill', 'width', done + '%');
  setP('starFill', 'width', clamp(G.shown / G.th3 * 100, 0, 100).toFixed(1) + '%');
  setC('mk2', 'on', G.shown >= G.th2); setC('mk3', 'on', G.shown >= G.th3);
  setP('meterRing', 'strokeDashoffset', String(Math.round(176 * (1 - G.meter / 100))));
  setC('blitzy', 'ready', G.meter >= 100); setC('blitzy', 'armed', G.cur.sp === 'bomb'); setT('rudTag', G.cur.sp === 'bomb' ? 'Armed' : 'Ready!');
  setT('starN', S.inv.star); setC('starPow', 'armed', G.cur.sp === 'star'); setC('starPow', 'empty', S.inv.star <= 0 && G.cur.sp !== 'star');
  setC('starPow', 'ready', S.inv.star > 0 && G.cur.sp !== 'star');
  // the star ring charges towards the next star bauble: progress of whichever mission is closest to done
  let best = null, bf = -1;
  for (const m of S.ms) { const f = clamp(mProg(m) / mTarget(m), 0, 1); if (f > bf) { bf = f; best = m; } }
  setP('starRing', 'strokeDashoffset', String(Math.round(176 * (1 - Math.max(0, bf)))));
  const mp = m => `${MDEF[mId(m)].l(mTarget(m))} <i>${fmt(clamp(mProg(m), 0, mTarget(m)))}/${fmt(mTarget(m))}</i>`;
  setH('starTip', `<b>Star baubles: ${S.inv.star}</b>Pops every colour it touches.<br>`
    + `${best ? `Next star: ${mp(best)}` : ''}`);
  setH('rudTip', `<b>${esc(HP().name)}</b>${esc(HP().tip)}<br>`
    + `${G.meter >= 100 ? '<i>Ready!</i>' : `<i>${Math.floor(G.meter)}%</i>`}`);
}
function setH(id, h) { if (_c[id] !== h) { _c[id] = h; const el = document.getElementById(id); if (el) el.innerHTML = h; } }
// the Advent calendar button is a little window onto the calendar: six doors around the one you're on
function calMini() {
  const el = $('#calMini'); if (!el) return;
  const a = clamp(G.n - 2, 1, 20);
  el.innerHTML = Array.from({ length: 6 }, (_, i) => {
    const n = a + i, st = S.st[n] || 0, cls = [st && 'done', n === G.n && 'cur', !canPlay(n) && 'locked'].filter(Boolean).join(' ');
    return `<i class="${cls}" style="--dc:${DOORC[levelDef(n).theme]}">${n}</i>`;
  }).join('');
  const stars = starsOf(S); setT('calSub', `${stars} / 75 stars`);
}
function hudStatic() {
  if (!G.L) return;
  calMini();
  setT('lvNum', G.n === 26 ? '★' : G.n); setT('lvName', G.th.name); setT('hLv', G.n === 26 ? 'Challenge' : `Door ${G.n}`); setT('hName', G.th.name);
  setT('goalTxt', goalLong());
  const ic = goalIcon(G.L.g);
  if (_c.gic !== ic) { _c.gic = ic; $('#goalIc').innerHTML = ic; $('#hGoalIc').innerHTML = ic; }
  $('.h-goal').setAttribute('aria-label', `Goal: ${goalLong()}. Tap for details`);
  setP('mk2', 'left', (G.th2 / G.th3 * 100).toFixed(1) + '%');
  updPlayer();
}
// who's playing, shown while you play: the player card (wide) and an avatar with an XP ring in the top bar (phones)
function updPlayer() {
  const me = player() || { name: 'Guest', ic: '🎄', bg: '#4a5576', guest: true }, rk = rank();
  for (const id of ['meAv', 'hAv']) { const el = $('#' + id); if (el) { el.textContent = me.ic; el.style.setProperty('--av', me.bg); } }
  setT('meName', me.name); setT('rankName', me.guest ? `${rk.name} · not saved` : rk.name);
  setP('xpFill', 'width', (rk.pct * 100).toFixed(1) + '%');
  setT('xpTxt', rk.next ? `${fmt(S.xp)} XP · ${fmt(rk.next)} to next rank` : `${fmt(S.xp)} XP · top rank!`);
  const h = $('#hMe'); if (h) { h.style.setProperty('--xp', (rk.pct * 100).toFixed(1) + '%'); h.setAttribute('aria-label', `${me.name}, ${rk.name}. Opens your profile`); h.title = `${me.name} · ${rk.name}`; }
}
function goalLong() {
  const L = G.L;
  return L.g === 'gifts' ? `Deliver ${G.goal} gifts to Santa's sack` : L.g === 'deer' ? `Free ${G.goal} frozen reindeer` : 'Clear every bauble off the tree';
}
function missionsHTML() {
  return S.ms.map(m => {
    const id = mId(m), t = mTarget(m), p = clamp(mProg(m), 0, t);
    return `<div class="mission"><div class="m-top"><span>${esc(MDEF[id].l(t))}</span><b>${fmt(p)}/${fmt(t)}</b></div><div class="bar"><i style="width:${(p / t * 100).toFixed(1)}%"></i></div><div class="m-rew">${IC.star}Star bauble ${IC.coin}${mCoins(m)} coins</div></div>`;
  }).join('');
}
function renderMissions() { const h = missionsHTML(); if (_c.ms !== h) { _c.ms = h; $('#missions').innerHTML = h; } }
const tq = []; let tBusy = false;
// low: show it near the bottom instead, when something worth watching is happening up top
function toast(a, b, low) { if (G.sim) return; tq.push([a, b, low]); if (!tBusy) nextToast(); }
function nextToast() {
  const m = tq.shift(), el = $('#toast');
  if (!m) { tBusy = false; return; }
  tBusy = true; el.innerHTML = `<b>${esc(m[0])}</b>${m[1] ? `<span>${esc(m[1])}</span>` : ''}`;
  el.classList.remove('show'); el.classList.toggle('low', !!m[2]); void el.offsetWidth; el.classList.add('show');
  setTimeout(() => { el.classList.remove('show'); setTimeout(nextToast, 260); }, 2300);
}

// ---------- screens ----------
function showOv(html, hub) { ov.innerHTML = html; ov.classList.toggle('hubmode', !!hub); ov.classList.add('show'); const f = ov.querySelector('.btn.primary, .door.cur, .btn'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 60); }
function hideOv() { ov.classList.remove('show'); }
function pauseGame() { if (!['paused', 'intro', 'done', 'lost', 'boot'].includes(G.state)) { G.prev = G.state; G.state = 'paused'; } }
function resume() { hideOv(); if (G.state === 'paused') G.state = G.prev; }
const toggles = () => `<div class="toggles"><button class="btn ${S.sfx ? '' : 'off'}" data-act="sfx">${IC.sound}Sound ${S.sfx ? 'on' : 'off'}</button><button class="btn ${S.mus ? '' : 'off'}" data-act="mus">${IC.music}Music ${S.mus ? 'on' : 'off'}</button>${fullBtn('btn')}</div>`;
const chips = () => `<div class="chips"><span class="chip acc">${doorLabel()}</span><span class="chip">${esc(G.th.name)}</span></div>`;
// ---------- install & full screen ----------
// Android, Chrome and Edge hand us an install prompt to show when we like. iPhones and iPads don't, so there we
// show the steps. The card sits under the Play button, never in the way; "Not now" hides it for a week, then for good.
const IKEY = 'baubleBurst.app', WEEK = 6048e5;
const appS = (() => { try { return JSON.parse(localStorage.getItem(IKEY) || '{}') || {}; } catch (e) { return {}; } })();
function appSave(o) { Object.assign(appS, o); try { localStorage.setItem(IKEY, JSON.stringify(appS)); } catch (e) { /* storage unavailable */ } }
const isMode = m => matchMedia(`(display-mode: ${m})`).matches;
const UA = navigator.userAgent, isIOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const embedded = (() => { try { return window.top !== window; } catch (e) { return true; } })();
const nativeFull = isMode('fullscreen'), installed = nativeFull || isMode('standalone') || isMode('minimal-ui') || navigator.standalone === true; // (read once, before any full-screen button is used)
let askEvt = null, justInst = false;
const canInstall = () => !installed && !embedded && (!!askEvt || (isIOS && /^http/.test(location.protocol)));
function instCard() {
  if (justInst) return `<div class="inst done"><img src="icons/icon-192.png" alt=""><span><b>Installed!</b><small>Open it from your home screen</small></span></div>`;
  if (!canInstall() || (appS.no || 0) > 1 || Date.now() - (appS.at || 0) < WEEK) return '';
  return `<div class="inst"><img src="icons/icon-192.png" alt=""><span><b>Play full-screen</b><small>Free, works offline</small></span><button class="btn" data-act="install">${askEvt ? 'Install' : 'Show me'}</button><button class="inst-x" data-act="noinstall" aria-label="Not now" title="Not now">✕</button></div>`;
}
const instBtn = () => canInstall() && !justInst ? `<button class="btn switchp" data-act="install">${IC.get}Install the game</button>` : '';
function refreshInst() { const a = ov.querySelector('.inst-slot'), b = ov.querySelector('.inst-me'); if (a) a.innerHTML = instCard(); if (b) b.innerHTML = instBtn(); }
async function install() {
  if (!askEvt) return showIosSteps();
  const e = askEvt; askEvt = null; // each prompt can be used once; the browser sends a new one if it may be asked again
  try { e.prompt(); const c = await e.userChoice; if (c.outcome !== 'accepted') appSave({ no: (appS.no || 0) + 1, at: Date.now() }); } catch (err) { /* closed */ }
  refreshInst();
}
function showIosSteps() {
  const inApp = !/Safari\//.test(UA) || /FBAN|FBAV|Instagram/.test(UA); // opened inside another app, which can't add to the home screen
  showOv(`<div class="sheet ios"><img class="ios-ic" src="icons/icon-192.png" alt=""><h2>Add it to your home screen</h2>
    <ol>${inApp ? '<li><span class="n">!</span><span><b>Open this page in Safari first</b></span></li>' : ''}
    <li><span class="n">${IC.share}</span><span><b>Tap Share</b><small>Can’t see it? Tap ••• first</small></span></li>
    <li><span class="n">${IC.addsq}</span><span><b>Choose Add to Home Screen</b></span></li>
    <li><span class="n"><img src="icons/icon-192.png" alt=""></span><span><b>Open it from your home screen</b><small>It keeps its own progress</small></span></li></ol>
    <button class="btn primary big" data-act="cal">Got it</button></div>`);
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); askEvt = e; refreshInst(); });
addEventListener('appinstalled', () => { askEvt = null; justInst = true; A.ready(); refreshInst(); });

// full screen: a button (and F) in the browser; the installed game goes full-screen by itself on the first tap,
// unless you left full screen last time. Not on iPhones and iPads: aiming downwards there would swipe you out of it.
const canFull = !!document.fullscreenEnabled && !isIOS && !nativeFull;
const fullName = () => document.fullscreenElement ? 'Exit full screen' : 'Full screen';
const fullBtn = cls => canFull ? `<button class="${cls} fs" data-act="full">${IC.full}<span>${fullName()}</span></button>` : '';
function goFull(on = !document.fullscreenElement) {
  if (!canFull) return;
  const p = on ? document.documentElement.requestFullscreen({ navigationUI: 'hide' }) : document.exitFullscreen();
  if (p && p.catch) p.catch(() => { /* not allowed here */ });
}
document.addEventListener('fullscreenchange', () => {
  if (installed) appSave({ full: document.fullscreenElement ? 1 : 0 });
  document.querySelectorAll('.fs span').forEach(el => { el.textContent = fullName(); });
});
if (installed && canFull && appS.full !== 0) addEventListener('click', () => { if (!document.fullscreenElement) goFull(true); }, { once: true, capture: true });

// ---------- send a bauble: make one from the parts you've unlocked, add a message, share the link ----------
// The link holds the whole bauble and message (see bauble.js), after a #, so it never even reaches the web server.
const BM = BB.maker, SITE = 'https://saviorkai.github.io/bauble-burst/';
const QUICK = ['Merry Christmas!', 'Thinking of you', 'You’re a star', 'Miss you lots'];
let bm = null, gift = null, thanks = null, picked = false, welcome = () => showCalendar();
const ownPart = (k, id) => { const p = BM.part(k, id); return !p.price || !!(p.door && S.st[p.door]) || S.parts.includes(k + id) || (k + id === 'ia' && S.parts.includes('ta')); }; // rainbow caps used to come with the paint
const doorPart = n => { for (const K of BM.KINDS) { const p = K.list.find(q => q.door === n); if (p) return { k: K.k, p }; } return null; };
// the nudge to send a bauble comes when it means something, not after every door: the very first new part,
// then only a special one (epic or legendary), and never twice in a day or on a day you've already sent one
const DAY = 20 * 3600e3;
const nudgeNow = p => !S.nudged || (p.rar >= 2 && Date.now() - S.nudged > DAY && Date.now() - (S.sentAt || 0) > DAY);
// parts won at doors since you last opened the maker: the send button on your tree shows how many are new
const doorPartsWon = () => BM.KINDS.reduce((a, K) => a + K.list.filter(p => p.door && S.st[p.door]).length, 0);
const newParts = () => Math.max(0, doorPartsWon() - (S.mkSeen == null ? doorPartsWon() : S.mkSeen));
const rareTag = r => `<span class="rare" style="--rc:${BM.RARE[r].c}"><i></i>${BM.RARE[r].n}</span>`;
const tabOf = k => BM.KINDS.find(q => q.k === k).on || k;
// the picture on a part's tile: the bauble as it would be with it. Caps are small, so those are shown close up
const partArt = (sp, k, id) => BM.svg(Object.assign({}, sp, { [k]: id }, k === 't' ? { x: 'n' } : null), k === 't' ? 'cap' : 'tile');
const makerCode = () => BM.encode({ sp: bm.sp, f: bm.f, t: bm.t, m: bm.m });
// making a bauble lives on My Tree: the tab bar stays, ‹ goes back a step, ✕ goes back to the game
let treeView = 'tree';
function showMaker(o = {}) {
  pauseGame(); hideBrief();
  const me = player();
  if (!bm || bm.step === 3) bm = { sp: BM.clean(S.made || Object.assign({}, BM.DEF, { c: 'rps'[Math.floor(Math.random() * 3)], x: 'b' })), had: {}, step: 1, f: me && !me.guest ? me.name : '', t: '', m: '' };
  if (o.to !== undefined) bm.t = o.to;
  if (o.kind) bm.sp[o.kind] = o.part;
  S.mkSeen = doorPartsWon(); persist();
  bm.step = 1; drawMaker(true);
}
function drawMaker(fresh) { treeView = 'make'; showHub('tree', { quiet: 1, fresh }); }
function paintMaker(pop) { drawMaker(); if (pop) { const b = $('#mkB'); if (b) restart(b, 'pop'); } }
// one row for each choice. Finish and the pattern's colour are small rows of their own, right under what they change
const MKROWS = [['s', 'Shape'], ['c', 'Colour'], ['f', 'Finish', 1], ['p', 'Pattern'], ['i', 'Pattern colour', 1], ['t', 'Cap'], ['x', 'Extras']];
function makerHTML() {
  const back = (act, l) => `<button class="iconbtn back-b" data-act="${act}" aria-label="${l}" title="${l}">‹</button>`;
  const stage = `<div class="mk-stage"><div class="mk-b" id="mkB">${BM.svg(bm.sp)}</div><div class="mk-name" id="mkName"><b>${esc(BM.nameOf(bm.sp))}</b>${rareTag(BM.rarity(bm.sp))}</div></div>`;
  if (bm.step === 3) {
    const r = bm.sent || {}, to = r.to;
    return `<div class="sheet maker sent"><div class="mk-stage"><div class="mk-b fly" id="mkB">${BM.svg(bm.sp)}</div></div>
      <h2>${r.how === 'shared' ? 'It’s on its way!' : r.how === 'copied' ? 'Link copied!' : 'Here’s your link'}</h2>
      ${r.how === 'shared' ? '' : `<p class="sub">Paste it in a message to ${to ? `<b>${esc(to)}</b>` : 'someone you love'}.</p>`}
      ${r.how === 'shared' ? '' : `<input class="mk-url" readonly value="${esc(r.url)}" aria-label="The link to your bauble">`}
      <div class="row"><button class="btn primary" data-act="mkexit">Back to my tree</button><button class="btn" data-act="mkagain">Make another</button></div></div>`;
  }
  if (bm.step === 2) {
    const share = canShare();
    return `<div class="sheet maker msg"><div class="tree-head">${back('mkback', 'Change the bauble')}<h2>Add a message</h2></div>${stage}
      <div class="mk-side"><div class="mk-form"><label><span>To</span><input data-mk="t" maxlength="${BM.LIM.t}" value="${esc(bm.t)}" placeholder="Their name" autocomplete="off" spellcheck="false"></label>
        <label><span>From</span><input data-mk="f" maxlength="${BM.LIM.f}" value="${esc(bm.f)}" placeholder="Your name" autocomplete="off" spellcheck="false"></label>
        <label class="wide"><span>Message <i id="mkLeft"></i></span><textarea id="mkMsg" data-mk="m" maxlength="${BM.LIM.m}" rows="3" placeholder="Write something kind">${esc(bm.m)}</textarea></label></div>
      <div class="mk-quick">${QUICK.map(q => `<button data-act="mkquick">${q}</button>`).join('')}</div>
      <div class="row"><button class="btn primary" data-act="${share ? 'mksend' : 'mkcopy'}">${share ? IC.share + 'Send it' : IC.link + 'Copy the link'}</button>${share ? `<button class="btn" data-act="mkcopy">${IC.link}Copy link</button>` : ''}</div>
      <div class="win-sub mk-sub"><button class="linkbtn" data-act="mksee">See what they’ll see</button></div></div></div>`;
  }
  // step 1: the bauble, a row for each part, and the bar
  for (const K of BM.KINDS) if (ownPart(K.k, bm.sp[K.k])) bm.had[K.k] = bm.sp[K.k];
  const hat = { a: 'Santa Hat', c: 'Crown' }[bm.sp.x];
  const tileOf = (k, p, art, cls = '') => { const own = ownPart(k, p.id); return czTile({ act: 'mkpick', kind: k, id: p.id, art, cls: `${cls} ${p.rar ? 'r' : ''}`, style: `--rc:${BM.RARE[p.rar].c}`, name: `${p.n}${p.rar ? ', ' + BM.RARE[p.rar].n : ''}${!own && p.door ? `, free when you win door ${p.door}` : ''}`, price: p.price, own, sel: bm.sp[k] === p.id, lock: !own && p.door && !S.st[p.door] ? `${IC.lock}Door ${p.door}` : '' }); };
  const order = (k, list) => [...list.filter(p => ownPart(k, p.id)), ...list.filter(p => !ownPart(k, p.id)).sort((a, b) => (a.door || 99) - (b.door || 99) || a.price - b.price)];
  const art = (k, p) => k === 'i' ? `<span class="sw" style="background:${p.rain ? `conic-gradient(${[...BM.RAIN, BM.RAIN[0]].join()})` : p.ink}"></span>`
    : k === 'f' ? `<span class="fin-t">${esc(p.n)}</span>` : partArt(bm.sp, k, p.id);
  const rows = MKROWS.map(([k, l, slim]) => {
    const K = BM.KINDS.find(q => q.k === k), cls = { i: 'ink', f: 'fin', t: 'zoom' }[k] || '';
    return czRow('m' + k, k === 't' && hat ? `${l}<small>under the hat</small>` : l, order(k, K.list).map(p => tileOf(k, p, art(k, p), cls)).join(''), slim ? 'slim' : '');
  }).join('');
  const lk = lockedParts();
  const bar = lk.length ? czBar({ locked: lk.map(q => ({ name: q.p.n, price: q.p.price })), blurb: 'Unlock to send it', buy: 'mkbuy', undo: 'mkown' })
    : `<div class="cz-bar mk-go"><button class="btn mk-dice" data-act="mkdice" aria-label="Surprise me: mix a bauble from your parts">🎲<span>Surprise</span></button><button class="btn primary" data-act="mkmsg">Next</button></div>`;
  return `<div class="sheet cz maker build"><div class="tree-head">${back('mkexit', 'Back to my tree')}<h2>Make a bauble</h2><span class="wallet" id="wallet" aria-label="${S.coins} Jingle Coins">${IC.coin}<b>${fmt(S.coins)}</b></span></div>
    <div class="cz-stage mk">${stage}</div><div class="cz-rows" style="--rows:${MKROWS.reduce((t, r) => t + (r[2] ? .62 : 1), 0).toFixed(2)}">${rows}</div>${bar}</div>`;
}
function makerNote() { const l = $('#mkLeft'); if (l) l.textContent = bm.m.length > BM.LIM.m - 40 ? `${BM.LIM.m - bm.m.length} left` : ''; }
function makerPick(k, id) {
  bm.sp[k] = id;
  if (k === 'i' && bm.sp.p === 'n') bm.sp.p = 'd'; // paint needs a pattern to show up in
  A.tink(id.charCodeAt(0)); paintMaker(1);
}
function makerDice() {
  const any = k => { const l = BM.KINDS.find(q => q.k === k).list.filter(p => ownPart(k, p.id)); return l[Math.floor(Math.random() * l.length)]; };
  const was = JSON.stringify(bm.sp);
  for (let n = 0; n < 8; n++) {
    for (const K of BM.KINDS) bm.sp[K.k] = any(K.k).id;
    if (Math.random() < .5) bm.sp.f = 's';
    for (let i = 0; i < 12 && BM.part('i', bm.sp.i).like.includes(bm.sp.c); i++) bm.sp.i = any('i').id; // paint that stands out from the glass
    if (BM.part('x', bm.sp.x).face && 'owbeqk'.includes(bm.sp.p)) bm.sp.p = 'y'; // keep faces clear
    if (JSON.stringify(bm.sp) !== was) break;
  }
  A.swap(); paintMaker(1);
}
// everything on the bauble you haven't unlocked yet: try on as much as you like, then unlock it all in one go
const lockedParts = () => BM.KINDS.filter(K => !ownPart(K.k, bm.sp[K.k])).map(K => ({ k: K.k, p: BM.part(K.k, bm.sp[K.k]) }));
function buyPart(el) {
  const lk = lockedParts(), total = lk.reduce((t, q) => t + q.p.price, 0); if (!lk.length) return;
  if (S.coins < total) { A.thunk(); restart(el.closest('.cz-bar'), 'nope'); return showShort(lk, total); }
  const before = S.coins; S.coins -= total; for (const q of lk) S.parts.push(q.k + q.p.id); persist();
  ov.querySelectorAll('.cz-bar .btn').forEach(b => { b.disabled = true; }); flyCoins($('#wallet'), $('#mkB'), Math.min(14, 6 + lk.length * 2)); countTo($('#wallet b'), before, S.coins);
  setTimeout(() => { A.buy(); if (treeView === 'make' && ov.querySelector('.maker.build')) paintMaker(1); }, 620);
}
// not enough coins yet: what's missing, and the ways to get there
function showShort(lk, total) {
  closeStory(true);
  const need = total - S.coins, door = nextDoor(), rows = lk.map(q => `<li><span class="sh-p">${partArt(bm.sp, q.k, q.p.id)}</span><span><b>${esc(q.p.n)}</b><small>${q.p.door ? (S.st[q.p.door] ? 'Yours' : `Free when you win door ${q.p.door}`) : 'Coins only'}</small></span><em>${IC.coin}${fmt(q.p.price)}</em></li>`).join('');
  ov.insertAdjacentHTML('beforeend', `<div class="story-wrap mk-short" data-act="storyx"><div class="story" data-act="stay" role="dialog" aria-label="Not enough coins yet">
    <button class="iconbtn st-x" data-act="storyx" aria-label="Close">✕</button>
    <h2>${fmt(need)} more coins</h2><p class="st-from">You have ${IC.coin}<b>${fmt(S.coins)}</b> of ${IC.coin}<b>${fmt(total)}</b></p>
    <ul class="sh-list">${rows}</ul>
    <div class="sh-ways"><button class="btn primary" data-act="door" data-n="${door}">${IC.play}Earn coins: play door ${door}</button>
      <button class="btn" data-act="mkown">Take off the locked parts</button>
      <button class="btn sh-cash" disabled aria-disabled="true">Buy coins<span>Coming soon</span></button></div></div></div>`);
}
// ---- sending ----
const canShare = () => !!navigator.share && matchMedia('(pointer: coarse)').matches; // phones and tablets: straight to their chat apps
const giftURL = code => new URL('gift/#g=' + code, /^https?:$/.test(location.protocol) && !embedded ? location.href.split(/[?#]/)[0] : SITE).href;
const giftText = () => `${BM.tidy(bm.f, BM.LIM.f) || 'Someone'} made you a Christmas bauble 🎄 Open it here:`;
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* older browsers, or opened as a file */ }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* no */ } a.remove(); return ok;
}
async function sendBauble(share) {
  const url = giftURL(makerCode()); let how = '';
  if (share) { try { await navigator.share({ title: 'Bauble Burst', text: giftText(), url }); how = 'shared'; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (!how) how = await copyText(url) ? 'copied' : 'manual';
  S.made = BM.clean(bm.sp); S.sentAt = Date.now(); bump('sent'); persist(); checkAchv();
  bm.step = 3; bm.sent = { how, url, to: BM.tidy(bm.t, BM.LIM.t) }; A.sweep(); drawMaker();
}
// ---- receiving: present, unwrap, bauble and message, then onto your tree ----
function readGift() {
  const m = /^#g=([^&]*)/.exec(location.hash); if (!m) return false;
  gift = BM.decode(m[1]) || { bad: true }; return true;
}
function clearGift() { gift = null; if (/^#g=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
function showGift() {
  pauseGame(); hideBrief(); const g = gift;
  if (g.bad) { showOv(`<div class="sheet gift-in"><div class="goal-big">❄️</div><h2>This bauble got lost in the snow</h2><p class="sub">Ask them to send the link again.</p><div class="row"><button class="btn primary" data-act="nogift">${IC.play}Play Bauble Burst</button></div></div>`); return; }
  showOv(`<div class="sheet gift-in"><p class="gi-to">${g.t ? `For ${esc(g.t)}` : 'For you'}</p><h2>${esc(g.f || 'Someone')} sent you a present!</h2>
    <button class="gift-big" data-act="opengift" aria-label="Open your present">${giftSVG()}</button><p class="sub gi-tap">Tap to open</p></div>`);
}
function openGift(el) {
  if (el.classList.contains('shake') || el.classList.contains('open')) return;
  const g = gift; el.classList.add('shake'); A.rip();
  setTimeout(() => { if (!el.isConnected) return; el.classList.remove('shake'); el.classList.add('open'); A.unwrap(); }, 650);
  setTimeout(() => {
    if (!el.isConnected || gift !== g) return;
    const conf = Array.from({ length: 34 }, (_, i) => `<i style="--x:${rnd(-190, 190).toFixed(0)}px;--y:${rnd(-210, -50).toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--c:${['#ff4464', '#ffd166', '#3ddc84', '#4fa0ff', '#bb7dff', '#fff'][i % 6]};animation-delay:${(Math.random() * .15).toFixed(2)}s"></i>`).join('');
    showOv(`<div class="sheet gift-in got"><div class="gi-stage"><div class="gi-rays" aria-hidden="true"></div><div class="mk-b" id="mkB">${BM.svg(g.sp)}</div><div class="conf">${conf}</div></div>
      <div class="mk-name"><b>${esc(BM.nameOf(g.sp))}</b>${rareTag(BM.rarity(g.sp))}</div>
      ${g.m ? `<blockquote class="gi-msg">${esc(g.m)}${g.f ? `<cite>${esc(g.f)}</cite>` : ''}</blockquote>` : `<p class="sub">Made just for you${g.f ? ` by <b>${esc(g.f)}</b>` : ''}.</p>`}
      <div class="row">${g.preview ? '<button class="btn primary" data-act="mkmsg">Back to my message</button>' : '<button class="btn primary" data-act="takegift">🎄 Hang it on my tree</button>'}</div></div>`);
    setTimeout(() => A.bell(), 150);
  }, 1250);
}
function acceptGift() {
  if (!gift) return; gift.ok = true;
  if (picked) placeGift(); else if (PL.list.length === 1) usePlayer(PL.list[0].id); else if (PL.list.length) showPlayers(); else showEditor(null, true);
}
function placeGift() {
  const g = gift; clearGift();
  let i = S.gifts.findIndex(x => x.c === g.code); // opening the same link twice doesn't give you two
  if (i < 0) { i = S.gifts.push({ c: g.code }) - 1; S.when['g' + i] = Date.now(); }
  const id = 'g' + i; if (!S.deco[id]) S.deco[id] = freeSpot([150, 196]);
  persist(); checkAchv(); thanks = g; showHub('tree', { hung: id, quiet: 1 }); A.bell(); setTimeout(() => A.tink(4), 350);
}

// ---------- the hub: four tabs (Play, My Tree, Workshop, Me) ----------
// A tab bar along the bottom on phones, a rail on the left on wide screens. One screen at a time.
const TAB_IC = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="2.8" width="15" height="18.4" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 8.6l5.2 3.4-5.2 3.4z" fill="currentColor"/></svg>',
  tree: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2 6.6 9.6h3.1L5 15.4h4.1L4.2 20.6h15.6l-4.9-5.2H19l-4.7-5.8h3.1z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="10.5" cy="12.6" r="1.2" fill="currentColor"/><circle cx="14" cy="17" r="1.2" fill="currentColor"/></svg>',
  shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 3.2 20.8 10.8l-2.3 2.3-2.6-2.6-8.8 8.8a1.9 1.9 0 0 1-2.7 0l-.1-.1a1.9 1.9 0 0 1 0-2.7l8.8-8.8-2.3-2.3z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg>',
};
const TABS = [{ id: 'play', l: 'Play' }, { id: 'tree', l: 'My Tree' }, { id: 'shop', l: 'Workshop' }, { id: 'me', l: 'Me' }];
let hubTab = 'play';
const tabI = id => TABS.findIndex(t => t.id === id);
function tabBadge(id) {
  if (id === 'play') return dailyAvail() ? '<i class="tb-dot" aria-label="present waiting"></i>' : newDoor() ? '<i class="tb-dot" aria-label="a new door is open"></i>' : '';
  if (id === 'tree') { const n = unplaced().length; return n ? `<i class="tb-n" aria-label="${n} to hang">${n}</i>` : ''; }
  if (id === 'shop') return shopNew() ? '<i class="tb-dot" aria-label="something new to unlock"></i>' : '';
  return '';
}
function tabIcon(id) { const me = player(); return id === 'me' ? `<span class="tb-av" style="--av:${me.bg}">${me.ic}</span>` : TAB_IC[id]; }
function tabbarHTML() {
  return `<nav class="tabbar ${tabI(hubTab) < 0 ? 'none' : ''}" role="tablist" aria-label="Menu" style="--i:${Math.max(0, tabI(hubTab))}"><span class="tb-ind" aria-hidden="true"></span>${TABS.map(t =>
    `<button role="tab" class="tb ${t.id === hubTab ? 'on' : ''}" aria-selected="${t.id === hubTab}" data-act="tab" data-id="${t.id}"><span class="tb-ic">${tabIcon(t.id)}${tabBadge(t.id)}</span><span class="tb-l">${t.l}</span></button>`).join('')}</nav>`;
}
function showHub(tab, opt = {}) {
  if (!player()) return PL.list.length ? showPlayers() : showEditor(null, true);
  pauseGame(); hideBrief(); if (!G.inLevel) hideCard(); closeStory(true);
  const prev = hubTab; hubTab = tab || hubTab; if (hubTab !== 'tree') { thanks = null; decorOn = false; decorPrev = {}; treeView = 'tree'; }
  if (hubTab !== 'shop') for (const kd in shopTry) delete shopTry[kd];
  if (prev === hubTab && ov.querySelector('.hub')) czSave(); else for (const kk in czScroll) delete czScroll[kk];
  const dir = Math.sign(tabI(hubTab) - tabI(prev));
  const pane = `<section class="hub-pane p-${hubTab} ${prev === hubTab && ov.querySelector('.hub') ? 'same' : ''}" role="tabpanel" style="--dx:${dir * 26}px">${{ play: playHTML, tree: treeHTML, shop: () => shopHTML(opt.just), me: meHTML }[hubTab](opt)}</section>`;
  // ✕ (or Escape, or a tap outside the menu) always goes back to the game
  const close = `<button class="iconbtn hub-x" data-act="togame" aria-label="Back to the game" title="Back to the game">✕</button>`;
  const hub = ov.classList.contains('show') && ov.querySelector('.hub');
  if (hub) { // keep the tab bar, so its highlight glides over to the new tab
    const nav = hub.querySelector('.tabbar'); nav.style.setProperty('--i', tabI(hubTab)); nav.classList.remove('none');
    nav.querySelectorAll('.tb').forEach(b => { const on = b.dataset.id === hubTab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.querySelector('.tb-ic').innerHTML = tabIcon(b.dataset.id) + tabBadge(b.dataset.id); });
    const old = hub.querySelector('.hub-pane'), keep = prev === hubTab ? old.scrollTop : 0;
    old.outerHTML = pane; hub.querySelector('.hub-pane').scrollTop = keep; dzKeep = opt.top ? 0 : keep;
    const x = hub.querySelector('.hub-x'); if (x) x.remove(); if (close) hub.insertAdjacentHTML('beforeend', close);
  } else { showOv(`<div class="hub">${pane}${tabbarHTML()}${close}</div>`, true); dzKeep = 0; }
  if (prev !== hubTab && !opt.quiet) { const b = ov.querySelector('.tb.on .tb-ic'); if (b) restart(b, 'pop'); }
  if (hubTab === 'tree') bindTree(opt);
  fitPane(); dzSetup(); czRestore(prev !== hubTab || opt.fresh); requestAnimationFrame(moreAll);
  const cv = ov.querySelector('.ws-cv'); if (cv) shopPreview(cv, cv.dataset.trail, cv.dataset.skin);
  // today's present offers itself once a day, on the Play tab (never mid-game); its chip stays as the way back
  if (hubTab === 'play' && !G.inLevel && dailyAvail() && S.daily.shown !== dayKey()) {
    S.daily.shown = dayKey(); persist();
    setTimeout(() => { if (ov.querySelector('.p-play')) showDaily(); }, 450);
  }
}
const showCalendar = () => showHub('play');
// wherever there's more to scroll to, a soft edge and a bobbing arrow say so; they go once you reach the end
const MORE_SEL = '.cz-strip,.cz-rows,.hub-pane,.tray';
function moreHint(el) {
  if (!el || !el.matches || !el.matches(MORE_SEL)) return;
  const sw = el.scrollWidth - el.clientWidth, sh = el.scrollHeight - el.clientHeight, h = sw > 4 && getComputedStyle(el).overflowX !== 'hidden';
  const r = h && el.scrollLeft < sw - 4, l = h && el.scrollLeft > 4, d = sh > 4 && el.scrollTop < sh - 4 && getComputedStyle(el).overflowY !== 'hidden';
  el.classList.toggle('more-l', l); el.classList.toggle('more-r', r); el.classList.toggle('more-d', d);
  if (el.classList.contains('cz-strip')) el.parentElement.classList.toggle('more-r', r);
  if (el.classList.contains('hub-pane')) paneMore(el, d);
}
// the panel's "more below" fade sits on the menu itself, flush with the panel's sides and bottom
function paneMore(p, on) {
  const hub = p.parentElement; if (!hub || !hub.classList.contains('hub')) return;
  let m = hub.querySelector(':scope>.pane-more');
  if (!m) { if (!on) return; m = document.createElement('div'); m.className = 'pane-more'; m.setAttribute('aria-hidden', 'true'); hub.appendChild(m); }
  m.style.left = p.offsetLeft + 'px'; m.style.width = p.offsetWidth + 'px'; m.style.top = (p.offsetTop + p.offsetHeight) + 'px';
  m.classList.toggle('on', on);
}
const moreAll = () => ov.querySelectorAll(MORE_SEL).forEach(moreHint);
document.addEventListener('scroll', e => moreHint(e.target), true);
// with a mouse, the wheel slides a row of tiles sideways (until it reaches the end, then the page scrolls as usual)
document.addEventListener('wheel', e => {
  const st = e.target.closest && e.target.closest('.cz-strip'); if (!st || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const max = st.scrollWidth - st.clientWidth; if (max < 4) return;
  if ((e.deltaY > 0 && st.scrollLeft >= max - 1) || (e.deltaY < 0 && st.scrollLeft <= 0)) return;
  e.preventDefault(); st.scrollBy({ left: e.deltaY, behavior: 'auto' });
}, { passive: false });
addEventListener('resize', () => requestAnimationFrame(moreAll));
// the newest door you can play today; if you've won them all, the one where you can still win the most stars
const topOpen = () => Math.max(1, Math.min(S.un, openTo(), 25));
const caughtUp = () => !!S.st[topOpen()];
const nextDoor = () => {
  const top = topOpen(); for (let n = 1; n <= top; n++) if (!S.st[n]) return n;
  let b = top; for (let n = top; n >= 1; n--) if ((S.st[n] || 0) < (S.st[b] || 0)) b = n; return b;
};
// today's door is open and you haven't seen it yet
const newDoor = () => { const t = openTo(); return t > 1 && canPlay(t) && !S.st[t] && S.seenDoor !== t; };
// Play: the calendar, your stars and coins, today's present, and one big button
function playHTML() {
  const nx = nextDoor(); S.seenDoor = openTo();
  const doors = Array.from({ length: 25 }, (_, i) => {
    const n = i + 1, L = levelDef(n), st = S.st[n] || 0, locked = !canPlay(n), soon = locked && !dateOpen(n), cur = n === nx && !st && !locked;
    const cls = ['door', locked && 'locked', soon && 'soon', st && 'done', cur && 'cur', n === 25 && 'xmas'].filter(Boolean).join(' ');
    return `<button class="${cls}" data-act="door" data-n="${n}" style="--dc:${DOORC[L.theme]}" aria-label="Door ${n}${soon ? `, ${opensTxt(n)}` : locked ? ', locked' : st ? `, ${st} of 3 stars` : ''}"${locked ? ' aria-disabled="true"' : ''}>`
      + `<span class="in"><span class="ds">${[1, 2, 3].map(j => `<span class="${j <= st ? 'on' : ''}">${IC.star}</span>`).join('')}</span><small>${S.best[n] ? fmt(S.best[n]) : ''}</small></span>`
      + `<span class="face"><span class="num">${n}</span><span class="gic">${goalIcon(L.g)}</span>${locked ? `<span class="lock">${IC.lock}</span>` : ''}${soon && n === openTo() + 1 ? '<span class="soon-t">Tomorrow</span>' : ''}</span></button>`;
  }).join('');
  // one big button: the next door; once you've caught up, today's challenge (or a door with stars still to win)
  const up = caughtUp(), c = chToday(), chN = chOpen() && !G.inLevel, chBig = up && chN && !c.wins;
  const play = G.inLevel ? `<button class="btn primary play-next" data-act="resume">${IC.play}Back to ${G.n === 26 ? 'the challenge' : `door ${G.n}`}</button>`
    : chBig ? `<button class="btn primary play-next" data-act="chal">${IC.bolt}Today's challenge</button>`
    : `<button class="btn primary play-next" data-act="door" data-n="${nx}">${up ? IC.redo : IC.play}${up ? 'Replay' : 'Play'} door ${nx}</button>`;
  const chBtn = G.inLevel ? `<button class="btn ch-btn" data-act="restart" aria-label="Start ${G.n === 26 ? 'the challenge' : `door ${G.n}`} again" title="Start again">${IC.redo}<span>Restart</span></button>` : chN && !chBig ? `<button class="btn ch-btn ${c.wins ? 'done' : ''}" data-act="chal" aria-label="Today's challenge${c.wins ? `, won today with ${fmt(c.best)}` : ''}" title="Today's challenge: a new tree every day">${IC.bolt}<span>${c.wins ? '✓' : 'Daily'}</span></button>` : '';
  const soon = up && topOpen() < 25 && !G.inLevel ? `<p class="soon-line">Door ${topOpen() + 1} ${opensTxt(topOpen() + 1)}</p>` : '';
  const di = dailyInfo(), me = player();
  const gift = anyCleared() && !me.guest ? `<button class="pchip gift ${di.claimed ? 'done' : 'ready'}" data-act="daily" aria-label="${di.claimed ? `Daily present opened, ${di.streak}-day streak` : 'Open your daily present'}"><span class="gi">${giftSVG(GIFTS7[di.idx].gold)}</span>${di.claimed ? `🔥 ${di.streak}` : 'Present!'}</button>` : '';
  return `<div class="cal"><h1 class="title">Bauble Burst</h1>
    <div class="play-chips"><span class="pchip" title="Stars">${IC.star}${starsOf(S)}<small>/75</small></span><span class="pchip coin" title="Jingle Coins">${IC.coin}${fmt(S.coins)}</span>${gift}</div>
    <div class="doors">${doors}</div><div class="play-row">${play}${chBtn}</div>${soon}<div class="inst-slot">${instCard()}</div></div>`;
}
// Me: who you are, your numbers, sound, the leaderboard for this browser, and the grown-up buttons
function meHTML() {
  const me = player(), rk = rank(), di = dailyInfo(), lb = board_();
  let have = 0; for (let n = 1; n <= 25; n++) if (ornLv(n)) have++;
  const rows = lb.map((r, i) => {
    const mine = !guest && r.p.id === PL.cur;
    return `<div class="prow lb ${mine ? 'me' : ''}">${lb.length > 1 ? `<span class="medal m${i + 1}">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>` : ''}${av(r.p)}<span><b>${esc(r.p.name)}${mine ? ' <i>you</i>' : ''}</b><small>${IC.star}${r.stars} · ${fmt(r.score)} pts</small></span></div>`;
  }).join('');
  return `<div class="sheet me-pane">
    <div class="me-card"><div class="me-av">${av(me, 'xl')}${me.guest ? '' : `<button class="iconbtn ed" data-act="editp" aria-label="Change name or icon" title="Change name or icon">✎</button>`}</div><div class="me-id"><div class="me-nm"><h2>${esc(me.name)}</h2></div><p class="rank">${me.guest ? 'Guest · progress isn’t saved' : esc(rk.name)}</p>
      <div class="bar"><i style="width:${(rk.pct * 100).toFixed(1)}%"></i></div><small class="xp-t">${rk.next ? `${fmt(S.xp)} XP · ${fmt(rk.next)} to next rank` : `${fmt(S.xp)} XP · top rank!`}</small></div></div>
    <div class="me-stats"><span>${IC.star}<b>${starsOf(S)}</b><small>stars</small></span><span>${IC.coin}<b>${fmt(S.coins)}</b><small>coins</small></span><span><em>🔥</em><b>${di.streak}</b><small>streak</small></span><span><em>🎄</em><b>${have}</b><small>ornaments</small></span><span><em>💌</em><b>${S.tot.sent || 0}</b><small>sent</small></span></div>
    ${achvHTML()}
    <div class="me-sec"><div class="me-tg">${toggleBtn('sfx')}${toggleBtn('mus')}${toggleBtn('cb')}${canBuzz ? toggleBtn('vib') : ''}${fullBtn('tgl')}</div></div>
    ${lb.length ? `<div class="me-sec"><h3>${lb.length > 1 ? '🏆 Leaderboard' : 'Players'}</h3><div class="plist">${rows}</div></div>` : ''}
    <div class="inst-me">${instBtn()}</div>
    <button class="btn switchp" data-act="players"><span aria-hidden="true">⇆</span>Switch player</button>
    <button class="linkbtn danger" data-act="reset">Reset progress</button></div>`;
}
// starting over keeps who you are and your sound settings, and clears everything you've earned
function resetProgress(el) {
  if (!el.classList.contains('sure')) {
    el.classList.add('sure'); el.textContent = 'Tap again to erase everything';
    clearTimeout(el._t); el._t = setTimeout(() => { if (el.isConnected) { el.classList.remove('sure'); el.textContent = 'Reset progress'; } }, 4000);
    return;
  }
  const keep = { sfx: S.sfx, mus: S.mus };
  load(Object.assign(fresh(), keep)); if (guest) guestSave = S; persist();
  G.inLevel = false; hideCard(); hideLast(); startLevel(1); updPlayer();
  A.whoosh(); showHub('play');
}
// small sound / music toggles for the player panel
const TGL = {
  sfx: { nm: 'Sound', on: () => S.sfx, ic: () => IC.sound },
  mus: { nm: 'Music', on: () => S.mus, ic: () => IC.music },
  cb: { nm: 'Symbols', on: () => !!S.cb, ic: () => IC.sym, tip: 'Clear shapes on every colour' },
  vib: { nm: 'Vibrate', on: () => S.vib !== false, ic: () => IC.vib },
};
function toggleBtn(k) {
  const t = TGL[k], on = t.on(), nm = t.nm;
  return `<button class="tgl ${on ? '' : 'off'}" data-act="${k}" aria-pressed="${on}" title="${t.tip ? t.tip + ': ' : ''}${nm} ${on ? 'on' : 'off'}">${t.ic()}<span>${nm}</span></button>`;
}
function paintToggle(el, k) {
  const t = TGL[k], on = t.on(), nm = t.nm, ic = t.ic();
  el.classList.toggle('off', !on); el.setAttribute('aria-pressed', on); el.title = `${nm} ${on ? 'on' : 'off'}`;
  el.innerHTML = el.classList.contains('tgl') ? `${ic}<span>${nm}</span>` : `${ic}${nm} ${on ? 'on' : 'off'}`;
}
// ---- collections: little goals across the whole game, each with a reward (some with a keepsake you can't get anywhere else) ----
const goldN = () => Object.values(S.st).filter(v => v >= 3).length;
const ACHV = [
  { id: 'doors5', ic: '🚪', name: 'Door Opener', d: 'Win 5 doors', need: 5, p: () => Object.keys(S.st).length, coins: 50 },
  { id: 'gold5', ic: '✨', name: 'Golden Touch', d: 'Make 5 ornaments golden', need: 5, p: goldN, coins: 100, keep: 'gold5' },
  { id: 'sent3', ic: '💌', name: 'Pen Pal', d: 'Send 3 baubles to people', need: 3, p: () => S.tot.sent || 0, coins: 100, keep: 'sent3' },
  { id: 'friends3', ic: '🎁', name: 'Loved', d: 'Hang 3 baubles from friends', need: 3, p: () => S.gifts.filter((_, i) => S.deco['g' + i]).length, coins: 100 },
  { id: 'streak7', ic: '🔥', name: 'Every Day', d: 'Open presents 7 days in a row', need: 7, p: () => (S.daily && S.daily.streak) || 0, coins: 100, keep: 'streak7' },
  { id: 'chal5', ic: '⚡', name: 'Challenger', d: 'Win 5 daily challenges', need: 5, p: () => S.chN || 0, coins: 150 },
  { id: 'decor4', ic: '🎨', name: 'Decorator', d: 'Unlock 4 tree decorations', need: 4, p: () => S.decos.length, coins: 100, keep: 'decor4' },
  { id: 'all25', ic: '🌟', name: 'Christmas Star', d: 'Win all 25 doors', need: 25, p: () => Object.keys(S.st).length, coins: 300, keep: 'all25' },
  { id: 'gold25', ic: '👑', name: 'All That Glitters', d: 'Make all 25 ornaments golden', need: 25, p: goldN, coins: 500, keep: 'gold25' },
];
const prizeKeep = a => BB.KEEP.findIndex(k => k.prize === a);
function checkAchv() {
  if (!player() || G.sim) return;
  let i = 0;
  for (const a of ACHV) {
    if (S.achv[a.id] || a.p() < a.need) continue;
    S.achv[a.id] = Date.now(); S.coins += a.coins;
    const kd = a.keep ? prizeKeep(a.keep) : -1;
    if (kd >= 0) { S.when['k' + S.keeps.length] = Date.now(); S.keeps.push(kd); }
    setTimeout(() => { toast(`${a.ic} ${a.name}!`, `${a.d} · +${a.coins} coins${kd >= 0 ? ` and the ${BB.KEEP[kd].name} for your tree` : ''}`); A.ready(); buzz([20, 50, 20]); }, 400 + i++ * 2600);
  }
  if (i) { persist(); updPlayer(); }
}
function achvHTML() {
  const got = ACHV.filter(a => S.achv[a.id]).length;
  return `<div class="me-sec achv"><h3>Collections <small>${got}/${ACHV.length}</small></h3><div class="ach-row">${ACHV.map(a => {
    const p = Math.min(a.need, a.p()), done = !!S.achv[a.id];
    return `<button class="ach ${done ? 'done' : ''}" data-act="achv" data-id="${a.id}" style="--p:${(p / a.need * 100).toFixed(0)}%" aria-label="${esc(a.name)}: ${esc(a.d)}${done ? ', complete' : `, ${p} of ${a.need}`}"><span>${a.ic}</span></button>`;
  }).join('')}</div></div>`;
}
function showAchv(id) {
  const a = ACHV.find(q => q.id === id), hub = ov.querySelector('.hub'); if (!a || !hub) return;
  closeStory(true);
  const p = Math.min(a.need, a.p()), done = !!S.achv[a.id], kd = a.keep ? prizeKeep(a.keep) : -1;
  hub.insertAdjacentHTML('beforeend', `<div class="story-wrap" data-act="storyx"><div class="story ach-card ${done ? 'gold' : ''}" data-act="stay" role="dialog" aria-label="${esc(a.name)}">
    <button class="iconbtn st-x" data-act="storyx" aria-label="Close">✕</button>
    <div class="ach-big ${done ? 'done' : ''}" style="--p:${(p / a.need * 100).toFixed(0)}%"><span>${a.ic}</span></div>
    ${done ? `<span class="st-tag gold">✓ Complete${onDay(S.achv[a.id])}</span>` : ''}<h2>${esc(a.name)}</h2><p class="st-from">${esc(a.d)}</p>
    <div class="ach-prog"><div class="bar"><i style="width:${(p / a.need * 100).toFixed(1)}%"></i></div><b>${p}/${a.need}</b></div>
    <div class="ach-rew"><span class="pz coin">${IC.coin}<i>${a.coins}</i></span>${kd >= 0 ? `<span class="pz keep gold">${BB.keepSVG(kd)}</span><small>${done ? 'You won' : 'Win'} the <b>${esc(BB.KEEP[kd].name)}</b></small>` : ''}</div></div></div>`);
  A.whoosh();
}
// ---- daily present: one a day, a 7-day cycle of growing rewards; miss a day and the streak starts again ----
const dayKey = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const GIFTS7 = [
  { star: 1, coins: 10, l: 'A star bauble and 10 coins' }, { coins: 30, l: '30 Jingle Coins' }, { star: 1, coins: 10, l: 'A star bauble and 10 coins' }, { head: 1, coins: 10, l: 'A head start and 10 coins', s: 'Your helper starts the next door fully charged' },
  { coins: 50, l: '50 Jingle Coins' }, { star: 2, coins: 10, l: '2 star baubles and 10 coins' }, { star: 2, coins: 100, l: 'Golden present!', s: '2 star baubles and 100 Jingle Coins', gold: 1 },
];
function dailyInfo() {
  const d = S.daily || (S.daily = { last: '', streak: 0 }), today = dayKey();
  // one missed day is forgiven (a free "streak freeze"): life happens, the streak shouldn't punish it
  const claimed = d.last === today, graced = d.last === dayKey(-2), cont = d.last === dayKey(-1) || graced;
  const day = claimed ? d.streak : cont ? d.streak + 1 : 1; // the streak day this present belongs to
  return { claimed, day, idx: (day - 1) % 7, streak: claimed || cont ? d.streak : 0, graced: graced && !claimed && d.streak > 0 };
}
const anyCleared = () => Object.keys(S.st).length > 0; // presents and the tree appear once you've played a door
const dailyAvail = () => !!player() && anyCleared() && !dailyInfo().claimed;
function giftSVG(gold) {
  const [box, rib] = gold ? ['#f2b705', '#fff3c4'] : ['#c8102e', '#ffd257'];
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="110" rx="40" ry="6" fill="rgba(0,0,0,.3)"/>
    <rect x="18" y="48" width="84" height="60" rx="6" fill="${box}"/><rect x="18" y="48" width="84" height="60" rx="6" fill="url(#gsh)"/>
    <rect x="53" y="48" width="14" height="60" fill="${rib}"/>
    <g class="lid"><rect x="12" y="34" width="96" height="20" rx="5" fill="${box}"/><rect x="12" y="34" width="96" height="20" rx="5" fill="rgba(255,255,255,.18)"/><rect x="53" y="34" width="14" height="20" fill="${rib}"/>
      <path d="M60 34c-10-20-34-22-30-6 3 9 30 6 30 6zm0 0c10-20 34-22 30-6-3 9-30 6-30 6z" fill="${rib}"/><circle cx="60" cy="32" r="6" fill="${rib}"/></g>
    <defs><linearGradient id="gsh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs></svg>`;
}
// pictures of what's inside: the real star bauble, coins, your helper; and the keepsake for your tree
const starImg = () => `<img src="${sprURL('star')}" alt="">`;
// what's inside, one thing at a time: a picture, what it is, and where it goes
function prizeItems(g, kd) {
  const it = (art, name, note, cls = '') => `<span class="rw-i"><span class="pz ${cls}">${art}</span><b>${name}</b>${note ? `<small>${note}</small>` : ''}</span>`;
  const out = [];
  if (g.star) out.push(it(starImg(), g.star > 1 ? `${g.star} star baubles` : 'Star bauble', ''));
  if (g.head) out.push(it(`<img src="${sprURL(HP().spr)}" alt="">`, 'Head start', 'for your next door'));
  if (g.coins) out.push(it(IC.coin, `${g.coins} coins`, '', 'coin'));
  if (kd != null) out.push(it(BB.keepSVG(kd), esc(BB.KEEP[kd].name), '', `keep ${BB.KEEP[kd].gold ? 'gold' : ''}`));
  return out.join('');
}
const wkArt = g => g.gold ? `<span class="wkg">${giftSVG(1)}</span>` : g.star ? `<span class="wi">${starImg()}${g.star > 1 ? `<em>×${g.star}</em>` : ''}</span>`
  : g.coins ? `<span class="wi coin">${IC.coin}<em>${g.coins}</em></span>` : `<span class="wi"><img src="${sprURL(HP().spr)}" alt=""></span>`;
function nextKeep(gold) {
  const pool = BB.KEEP.map((k, i) => i).filter(i => !BB.KEEP[i].prize && !!BB.KEEP[i].gold === !!gold);
  return pool[S.keeps.filter(d => !BB.KEEP[d].prize && !!BB.KEEP[d].gold === !!gold).length % pool.length];
}
function showDaily() {
  pauseGame(); hideBrief();
  const info = dailyInfo(), g = GIFTS7[info.idx];
  const week = GIFTS7.map((r, i) => { const got = i < info.idx || (info.claimed && i === info.idx);
    return `<span class="wk ${got ? 'got' : i === info.idx ? 'now' : ''} ${r.gold ? 'gold' : ''}" title="Day ${i + 1}: ${esc(r.l)} and a keepsake">${got ? '<i>✓</i>' : wkArt(r)}<small>Day ${i + 1}</small></span>`; }).join('');
  showOv(`<div class="sheet daily"><h2>${info.claimed ? 'See you tomorrow!' : 'Your daily present'}</h2>
    ${info.claimed ? `<p class="sub">🔥 <b>${info.streak}-day streak</b></p>` : info.graced ? `<p class="sub">Streak saved! Day ${info.day}</p>` : info.day > 1 ? `<p class="sub">Day ${info.day} in a row!</p>` : ''}
    <button class="gift-big ${g.gold ? 'gold' : ''} ${info.claimed ? 'opened' : ''}" data-act="unwrap" ${info.claimed ? 'disabled' : ''} aria-label="${info.claimed ? 'Already opened today' : 'Open your present'}">${giftSVG(g.gold)}<span class="reward" aria-live="polite"></span></button>
    <p class="where" aria-live="polite"></p>
    <div class="week">${week}</div>
    <div class="row"><button class="btn ${info.claimed ? 'primary' : ''}" data-act="cal">${info.claimed ? 'Back' : 'Later'}</button></div></div>`);
}
function unwrap(el) {
  const info = dailyInfo(); if (info.claimed || el.classList.contains('open')) return;
  const g = GIFTS7[info.idx], kd = nextKeep(g.gold);
  S.daily = { last: dayKey(), streak: info.day };
  if (g.star) S.inv.star += g.star; if (g.xp) S.xp += g.xp; if (g.coins) S.coins += g.coins; if (g.head) S.head = (S.head || 0) + 1;
  S.when['k' + S.keeps.length] = Date.now(); S.keeps.push(kd);
  persist(); updPlayer(); calMini(); setTimeout(checkAchv, 1500);
  el.classList.add('shake'); A.rip();
  setTimeout(() => {
    el.classList.remove('shake'); el.classList.add('open'); A.unwrap();
    el.querySelector('.reward').innerHTML = `<span class="rw-h">You got</span><span class="rw">${prizeItems(g, kd)}</span>`;
    const wh = ov.querySelector('.daily .where'); if (wh) { wh.innerHTML = ''; wh.classList.add('in'); }
    const conf = document.createElement('div'); conf.className = 'conf';
    conf.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--x:${rnd(-160, 160).toFixed(0)}px;--y:${rnd(-190, -60).toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--c:${['#ff4464', '#ffd166', '#3ddc84', '#4fa0ff', '#bb7dff', '#fff'][i % 6]};animation-delay:${(Math.random() * .12).toFixed(2)}s"></i>`).join('');
    el.appendChild(conf);
    const wk = ov.querySelectorAll('.wk')[info.idx]; if (wk) { wk.classList.remove('now'); wk.classList.add('got'); const art = wk.querySelector('.wi,.wkg,i'); if (art) art.outerHTML = '<i>✓</i>'; }
    const h = ov.querySelector('.daily h2'); if (h) h.textContent = info.day > 1 ? `${info.day}-day streak!` : 'Merry unwrapping!';
    const sub = ov.querySelector('.daily .sub'); if (sub) sub.remove(); // the heading says it now; the prizes get the room
    const row = ov.querySelector('.daily .row');
    if (row) row.innerHTML = `<button class="btn" data-act="cal">Thanks!</button><button class="btn primary" data-act="tab" data-id="tree">🎄 Hang it up</button>`;
  }, 650);
}
// ---- My Tree: clear a door to earn its ornament (3 stars makes it golden; door 25 earns the topper).
// New ornaments wait in your ornament box; you hang them wherever you like, and can move them any time.
const TREE_SLOTS = (() => {
  const rows = [2, 3, 4, 4, 5, 6], ys = [84, 127, 168, 208, 246, 282], out = [];
  rows.forEach((k, ri) => { const y = ys[ri], hw = (y - 40) / 300 * 128 * .8; for (let i = 0; i < k; i++) out.push([150 - hw + 2 * hw * i / (k - 1), y + (i % 2 ? 7 : 0)]); });
  // spread early doors over the whole tree instead of filling it top-down
  let s = 7; for (let i = out.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
})();
const ornLv = n => { const st = S.st[n] || 0; return st >= 3 ? 2 : st ? 1 : 0; }; // 0 none, 1 earned, 2 golden
// an ornament id is a door number (1-25), or 'k<i>': the i-th keepsake from a daily present
const isKeep = id => typeof id === 'string'; // a keepsake ('k0') or a bauble from a friend ('g0')
const isGift = id => isKeep(id) && id[0] === 'g';
const _gd = {}, giftD = id => { const c = (S.gifts[+id.slice(1)] || {}).c; return _gd[c] || (_gd[c] = BM.decode(c) || { sp: BM.clean(), f: '', t: '', m: '' }); };
const oid = v => /^\d+$/.test(v) ? +v : v;
const keepD = id => S.keeps[+id.slice(1)];
const ornName = id => isGift(id) ? BM.nameOf(giftD(id).sp) : isKeep(id) ? BB.KEEP[keepD(id)].name : BB.ORN[id - 1].name;
const ornGold = id => isGift(id) ? false : isKeep(id) ? !!BB.KEEP[keepD(id)].gold : ornLv(id) === 2;
const ornArt = id => isGift(id) ? BM.svg(giftD(id).sp) : isKeep(id) ? BB.keepSVG(keepD(id)) : BB.ornSVG(id, ornLv(id) === 2);
const ornTone = id => isKeep(id) ? 26 + +id.slice(1) : id;
const ornCls = id => `${id === 25 ? 'top' : ''} ${isGift(id) ? 'friend' : isKeep(id) ? 'keep' : ''} ${ornGold(id) ? 'gold' : ''}`;
const unplaced = () => {
  const out = [], deco = S.deco || {};
  for (let n = 1; n <= 25; n++) if (ornLv(n) && !deco[n]) out.push(n);
  (S.keeps || []).forEach((_, i) => { if (!deco['k' + i]) out.push('k' + i); });
  (S.gifts || []).forEach((_, i) => { if (!deco['g' + i]) out.push('g' + i); });
  return out;
};
// where a hook can go: inside the tree's outline, above the trunk (tree units: 300 x 380)
function fitHook(x, y) { y = clamp(y, 62, 296); const hw = 12 + (y - 34) / 306 * 112; return [clamp(x, 150 - hw, 150 + hw), y]; }
// ---- decorations for My Tree: lights, tinsel, snow, what's under it, and the room it stands in ----
const DECOR = {
  lMulti: { cat: 'lights', name: 'Fairy Lights', price: 0, cols: ['#ffd166', '#ff6b8a', '#7fd8ff', '#9dff9d', '#ffb0f0'] },
  lWarm: { cat: 'lights', name: 'Warm White', price: 120, cols: ['#fff3c9', '#ffe1a1', '#ffd27a'] },
  lIce: { cat: 'lights', name: 'Icicle Blue', price: 120, cols: ['#ffffff', '#bfe9ff', '#6fc8ff'] },
  lCandy: { cat: 'lights', name: 'Candy Cane', price: 200, cols: ['#ff3b5c', '#ffffff'], big: 1 },
  lChase: { cat: 'lights', name: 'Rainbow Chase', price: 350, cols: ['#ff5a6e', '#ffb347', '#ffe066', '#7dff9a', '#5cc8ff', '#c79bff'], chase: 1, big: 1 },
  tGold: { cat: 'tinsel', name: 'Gold Garland', price: 0 },
  tSilver: { cat: 'tinsel', name: 'Silver Tinsel', price: 100 },
  tBeads: { cat: 'tinsel', name: 'Ruby Beads', price: 180 },
  tPop: { cat: 'tinsel', name: 'Popcorn String', price: 250 },
  sLight: { cat: 'snow', name: 'A Little Snow', price: 0 },
  sDeep: { cat: 'snow', name: 'Snowy Branches', price: 150 },
  sFall: { cat: 'snow', name: 'Falling Snow', price: 250 },
  uNone: { cat: 'under', name: 'Nothing', price: 0 },
  uGifts: { cat: 'under', name: 'Presents', price: 200 },
  uTrain: { cat: 'under', name: 'Toy Train', price: 400 },
  bNight: { cat: 'room', name: 'Starry Night', price: 0 },
  bRoom: { cat: 'room', name: 'Cosy Room', price: 250 },
  bWindow: { cat: 'room', name: 'Snowy Window', price: 350 },
  bAurora: { cat: 'room', name: 'Northern Lights', price: 500 },
};
const DCATS = [{ id: 'lights', l: 'Lights' }, { id: 'tinsel', l: 'Tinsel' }, { id: 'snow', l: 'Snow' }, { id: 'under', l: 'Under it' }, { id: 'room', l: 'Room' }];
const DDEF = { lights: 'lMulti', tinsel: 'tGold', snow: 'sLight', under: 'uNone', room: 'bNight' };
const ownDecor = id => !DECOR[id].price || S.decos.includes(id);
let decorOn = false, decorCat = 'lights', decorPrev = {};
const curDecor = () => Object.assign({}, DDEF, S.deco2, decorPrev);
// the tree's four tiers: [top y, half-width there, bottom y, half-width there] (the outline in treeSVG).
// Each garland drapes across the part of its tier you can see, both ends tucked exactly into the branch edges,
// and the lights hang along it. Worked out from the outline, so nothing ever floats off a branch
const TIERS = [[34, 0, 120, 54], [120, 30, 200, 80], [200, 52, 284, 106], [284, 76, 340, 130]];
const tierHW = ([y0, a0, y1, a1], y) => a0 + (a1 - a0) * (y - y0) / (y1 - y0);
const GARL = TIERS.map((T, i) => {
  const [y0, , y1] = T, top = i ? y0 + 4 : y0 + (y1 - y0) * .3, band = y1 - top, tilt = (i % 2 ? 1 : -1) * band * .05;
  const ay = top + band * .2 - tilt, by = top + band * .2 + tilt, my = top + band * 1.02;
  return { ax: 150 - tierHW(T, ay) - 5, ay, bx: 150 + tierHW(T, by) + 5, by, my, n: [3, 4, 5, 6][i] };
});
const GARLANDS = GARL.map(g => `M${g.ax.toFixed(1)} ${g.ay.toFixed(1)} Q150 ${g.my.toFixed(1)} ${g.bx.toFixed(1)} ${g.by.toFixed(1)}`);
const TREE_LIGHTS = GARL.flatMap(g => Array.from({ length: g.n }, (_, j) => { const t = .12 + .76 * (j + .5) / g.n, u = 1 - t; return [u * u * g.ax + 2 * u * t * 150 + t * t * g.bx, u * u * g.ay + 2 * u * t * g.my + t * t * g.by + 2]; }));
const TREE_PATH = 'M150 34 L96 120 H120 L70 200 H98 L44 284 H74 L20 340 H280 L226 284 H256 L202 200 H230 L180 120 H204 Z';
function roomSVG(id) {
  if (id === 'bRoom') return `<defs><pattern id="wp" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="#6e1a26"/><rect width="11" height="22" fill="#7a2130"/><circle cx="16.5" cy="11" r="1.6" fill="#d9a441" opacity=".55"/></pattern>
    <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5634"/><stop offset="1" stop-color="#5a3420"/></linearGradient></defs>
    <rect x="0" y="0" width="300" height="380" rx="18" fill="url(#wp)"/><rect x="0" y="330" width="300" height="50" fill="url(#fl)"/><path d="M0 330H300" stroke="#3b2214" stroke-width="3"/>
    <g stroke="#3b2214" stroke-width="1" opacity=".5"><path d="M40 330v50M110 330v50M190 330v50M262 330v50"/></g>
    <g transform="translate(22 40)"><path d="M0 0h20v26l9 8-8 7-21-13z" fill="#e8173f"/><rect x="-2" y="-6" width="24" height="9" rx="3" fill="#fff"/></g>
    <g transform="translate(256 52)"><path d="M0 0h20v26l9 8-8 7-21-13z" fill="#1f9d55"/><rect x="-2" y="-6" width="24" height="9" rx="3" fill="#fff"/></g>
    <rect x="0" y="0" width="300" height="380" rx="18" fill="url(#tglow)" opacity=".9"/>`;
  if (id === 'bWindow') return `<defs><linearGradient id="nw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1840"/><stop offset="1" stop-color="#2a4f8f"/></linearGradient></defs>
    <rect x="0" y="0" width="300" height="380" rx="18" fill="#2b1d3a"/>
    <path d="M38 300V96a112 82 0 0 1 224 0v204z" fill="url(#nw)" stroke="#e9ddc4" stroke-width="9"/>
    <path d="M150 16v284M38 170h224M38 240h224" stroke="#e9ddc4" stroke-width="5"/>
    <g fill="#fff">${Array.from({ length: 26 }, (_, i) => `<circle cx="${50 + (i * 73) % 200}" cy="${40 + (i * 47) % 250}" r="${(1 + i % 3 * .6).toFixed(1)}" opacity=".85"/>`).join('')}</g>
    <path d="M44 300c30-14 60-10 106-14s90 4 106 14z" fill="#f4f8ff"/><rect x="26" y="296" width="248" height="12" rx="3" fill="#d8ccb2"/>
    <rect x="0" y="330" width="300" height="50" fill="#3a2a22"/>`;
  if (id === 'bNight') return `<defs><linearGradient id="nsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060c26"/><stop offset=".7" stop-color="#16285e"/><stop offset="1" stop-color="#22397a"/></linearGradient>
    <radialGradient id="nmn"><stop offset=".55" stop-color="#fff6d8" stop-opacity=".5"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></radialGradient></defs>
    <rect x="0" y="0" width="300" height="380" rx="18" fill="url(#nsk)"/>
    <circle cx="58" cy="62" r="34" fill="url(#nmn)"/><circle cx="58" cy="62" r="17" fill="#fff6d8"/><circle cx="66" cy="56" r="15" fill="#0b1636"/>
    <g fill="#fff">${Array.from({ length: 30 }, (_, i) => { const x = (i * 83 + 29) % 286 + 7, y = (i * 47 + 13) % 250 + 8; return Math.hypot(x - 58, y - 62) < 30 ? '' : `<circle class="tw" cx="${x}" cy="${y}" r="${(.8 + i % 4 * .45).toFixed(2)}" style="animation-delay:${(-i * .53 % 3.2).toFixed(2)}s"/>`; }).join('')}</g>
    <path d="M232 40l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z" fill="#fff" class="tw"/>
    <path d="M0 338c50-12 100-10 150-6s100 8 150-4v52H0z" fill="#e8f2ff"/><path d="M0 352c70-8 140-6 200-2s70 2 100-2v32H0z" fill="#cfe0f7"/>`;
  if (id === 'bAurora') return `<defs><linearGradient id="ask" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040a1f"/><stop offset="1" stop-color="#0c2b3f"/></linearGradient>
    <linearGradient id="ab1" x1="0" x2="1"><stop offset="0" stop-color="#5cffc4" stop-opacity="0"/><stop offset=".5" stop-color="#5cffc4" stop-opacity=".55"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></linearGradient>
    <linearGradient id="ab2" x1="0" x2="1"><stop offset="0" stop-color="#ff6ad5" stop-opacity="0"/><stop offset=".55" stop-color="#7c5cff" stop-opacity=".45"/><stop offset="1" stop-color="#5cffc4" stop-opacity="0"/></linearGradient></defs>
    <rect x="0" y="0" width="300" height="380" rx="18" fill="url(#ask)"/>
    <path class="aur a" d="M-20 120C60 40 120 160 200 70S300 60 330 40V110C280 140 230 110 190 150S70 120-20 190z" fill="url(#ab1)"/>
    <path class="aur b" d="M-20 70C70 20 140 120 220 40S300 10 330 0V60C270 90 240 70 200 110S60 80-20 140z" fill="url(#ab2)"/>
    <g fill="#fff">${Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 97) % 300}" cy="${12 + (i * 59) % 200}" r="${(.8 + i % 3 * .5).toFixed(1)}" opacity=".8"/>`).join('')}</g>
    <path d="M0 336c60-14 120-8 160-4s100 6 140-4v52H0z" fill="#e8f2ff"/>`;
  return '';
}
function underSVG(id) {
  const box = (x, y, w, h, c, r) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="url(#gsh2)"/><rect x="${x + w / 2 - 3}" y="${y}" width="6" height="${h}" fill="${r}"/><rect x="${x}" y="${y + h / 2 - 3}" width="${w}" height="6" fill="${r}"/><path d="M${x + w / 2} ${y}c-6-9-15-8-13-2 2 4 13 2 13 2zm0 0c6-9 15-8 13-2-2 4-13 2-13 2z" fill="${r}"/></g>`;
  const defs = '<defs><linearGradient id="gsh2" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs>';
  if (id === 'uGifts') return defs + box(62, 330, 44, 32, '#c8102e', '#ffd257') + box(104, 340, 30, 22, '#2f7ff0', '#ffffff') + box(172, 336, 38, 26, '#1f9d55', '#ff5a6e') + box(206, 326, 34, 36, '#f2b705', '#c8102e');
  if (id === 'uTrain') {
    const car = (x, c) => `<rect x="${x}" y="338" width="34" height="18" rx="3" fill="${c}"/><rect x="${x + 4}" y="341" width="26" height="6" rx="2" fill="rgba(255,255,255,.25)"/><circle cx="${x + 8}" cy="358" r="5" fill="#222"/><circle cx="${x + 26}" cy="358" r="5" fill="#222"/><circle cx="${x + 8}" cy="358" r="2" fill="#ffd166"/><circle cx="${x + 26}" cy="358" r="2" fill="#ffd166"/>`;
    return `<path d="M20 364H280" stroke="#6b4a2f" stroke-width="3"/><g stroke="#4a3220" stroke-width="2">${Array.from({ length: 13 }, (_, i) => `<path d="M${24 + i * 20} 361v6"/>`).join('')}</g>
      <g class="train">${car(40, '#2f7ff0')}${car(78, '#1f9d55')}
      <g><rect x="116" y="330" width="44" height="26" rx="3" fill="#c8102e"/><rect x="142" y="318" width="18" height="16" rx="2" fill="#c8102e"/><rect x="145" y="321" width="12" height="8" rx="1.5" fill="#bfe9ff"/>
      <rect x="120" y="322" width="8" height="10" fill="#333"/><path d="M116 356h-6l6-8z" fill="#ffd166"/><circle cx="126" cy="358" r="6" fill="#222"/><circle cx="148" cy="358" r="6" fill="#222"/><circle cx="126" cy="358" r="2.4" fill="#ffd166"/><circle cx="148" cy="358" r="2.4" fill="#ffd166"/>
      <circle class="puff" cx="124" cy="314" r="5" fill="#fff" opacity=".8"/></g></g>`;
  }
  return '';
}
function garlandSVG(id) {
  const P = GARLANDS.map(d => `<path d="${d}"/>`).join('');
  if (id === 'tSilver') return `<g fill="none" stroke="#eef4ff" stroke-width="4.2" stroke-dasharray="1.2 1.6" opacity=".9">${P}</g><g fill="none" stroke="#9fb6d8" stroke-width="1" opacity=".8">${P}</g>`;
  if (id === 'tBeads') return `<g fill="none" stroke="#e8173f" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 7.5">${P}</g><g fill="none" stroke="#ff9aae" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0 7.5" transform="translate(-.8 -.8)">${P}</g>`;
  if (id === 'tPop') return `<g fill="none" stroke="#fff6e0" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 14">${P}</g><g fill="none" stroke="#d81e3c" stroke-width="4.4" stroke-linecap="round" stroke-dasharray="0 14" stroke-dashoffset="7">${P}</g>`;
  return `<g fill="none" stroke="#ffd166" stroke-width="1.6" opacity=".55">${P}</g>`;
}
function snowSVG(id) {
  const tips = '<g fill="#fff" opacity=".85"><path d="M96 120 H120 L112 126 L104 122 Z"/><path d="M70 200 H98 L88 207 L78 203 Z"/><path d="M44 284 H74 L62 291 L52 287 Z"/><path d="M180 120 H204 L196 125 L188 123 Z"/><path d="M202 200 H230 L220 206 L210 204 Z"/><path d="M226 284 H256 L244 290 L234 287 Z"/></g>';
  if (id === 'sLight') return tips;
  const caps = `<g fill="#f6fbff"><path d="M150 34 L135 58 Q150 52 165 58 Z"/><path d="M96 120 H204 L196 128 Q176 120 160 128 Q140 120 122 129 Q110 122 96 120Z"/>
    <path d="M70 200 H230 L222 209 Q200 199 180 210 Q158 200 140 210 Q118 200 98 209 Q84 201 70 200Z"/><path d="M44 284 H256 L246 293 Q222 283 198 294 Q174 284 150 294 Q126 284 102 294 Q78 284 56 293Z"/>
    <path d="M20 340 H280 L268 334 Q240 328 210 334 Q180 326 150 334 Q120 326 90 334 Q60 328 32 334Z"/></g>`;
  if (id === 'sDeep') return caps;
  return caps + `<g class="fall" fill="#fff">${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 37 + 11) % 290 + 5}" cy="${(i * 53) % 360}" r="${(1.2 + i % 3 * .5).toFixed(1)}" style="animation-delay:${(-i * .61 % 9).toFixed(2)}s;animation-duration:${(7 + i % 5).toFixed(1)}s"/>`).join('')}</g>`;
}
function treeSVG(dec = curDecor(), noRoom) {
  const lights = TREE_LIGHTS;
  const L = DECOR[dec.lights] || DECOR.lMulti, lc = L.cols, lr = L.big ? 4 : 3.2;
  return `<svg class="tree-bg" viewBox="0 0 300 380" aria-hidden="true">${noRoom ? '' : roomSVG(dec.room)}
    <defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#1b6a3a"/><stop offset=".55" stop-color="#2b8f50"/><stop offset="1" stop-color="#145028"/></linearGradient>
      <radialGradient id="tglow"><stop offset="0" stop-color="#ffd98a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
    <circle cx="150" cy="200" r="190" fill="url(#tglow)"/>
    <ellipse cx="150" cy="362" rx="125" ry="12" fill="rgba(0,0,0,.35)"/>
    <rect x="136" y="326" width="28" height="36" rx="3" fill="#6b3d1f"/><rect x="136" y="326" width="10" height="36" fill="#7f4a26"/>
    <path d="${TREE_PATH}" fill="url(#tg)" stroke="#0f3d20" stroke-width="2" stroke-linejoin="round"/>
    <clipPath id="tclip"><path d="${TREE_PATH}"/></clipPath>
    <g clip-path="url(#tclip)">${garlandSVG(dec.tinsel)}</g>${snowSVG(dec.snow)}
    <g class="${L.chase ? 'chase' : ''}">${lights.map(([x, y], i) => `<circle class="tl" cx="${x}" cy="${y}" r="${lr}" fill="${lc[i % lc.length]}" style="animation-delay:${(L.chase ? i * .12 : i * .37 % 2.2).toFixed(2)}s"/>`).join('')}</g>
    ${underSVG(dec.under)}
    ${S.deco[25] ? '' : '<path class="top-ghost" d="M150 4l5 10.5 11.5 1.6-8.3 8 2 11.4L150 30l-10.2 5.5 2-11.4-8.3-8 11.5-1.6z"/>'}
  </svg>`;
}
function treeHTML(opt = {}) {
  if (treeView !== 'tree' && bm) return makerHTML();
  const seen = S.ornSeen || (S.ornSeen = {}), hung = [].concat(opt.hung || []), un = unplaced();
  let have = 0, gold = 0, k = 0;
  const items = [];
  for (let n = 1; n <= 25; n++) {
    const lv = ornLv(n); if (!lv) continue; have++; if (lv === 2) gold++;
    const p = S.deco[n]; if (!p) continue;
    const o = BB.ORN[n - 1], top = n === 25, fresh = hung.includes(n) ? 'drop' : lv > (seen[n] || 0) ? 'shine' : '';
    const d = fresh ? (hung.length > 1 ? .05 + k++ * .09 : 0) : -Math.random() * 4;
    items.push(`<button class="orn ${ornCls(n)} ${fresh}" style="left:${(p[0] / 3).toFixed(2)}%;top:${(p[1] / 3.8).toFixed(2)}%;--d:${d.toFixed(2)}s" data-n="${n}" aria-label="${esc(o.name)}${lv === 2 ? ', golden' : ''}. Drag to move it">${BB.ornSVG(n, lv === 2)}</button>`);
  }
  [...S.keeps.map((_, i) => 'k' + i), ...S.gifts.map((_, i) => 'g' + i)].forEach(id => {
    const p = S.deco[id]; if (!p) return;
    const fresh = hung.includes(id) ? 'drop' : '', d = fresh ? (hung.length > 1 ? .05 + k++ * .09 : 0) : -Math.random() * 4;
    items.push(`<button class="orn ${ornCls(id)} ${fresh}" style="left:${(p[0] / 3).toFixed(2)}%;top:${(p[1] / 3.8).toFixed(2)}%;--d:${d.toFixed(2)}s" data-n="${id}" aria-label="${esc(ornName(id))}, ${isGift(id) ? `from ${esc(giftD(id).f || 'a friend')}` : 'a keepsake'}. Drag to move it">${ornArt(id)}</button>`);
  });
  const lvOf = id => isKeep(id) ? 1 : ornLv(id);
  for (const id of hung) seen[id] = Math.max(seen[id] || 0, lvOf(id));
  for (const id of Object.keys(S.deco)) seen[id] = Math.max(seen[id] || 0, lvOf(oid(id)));
  persist();
  const tray = un.map(id => `<button class="torn ${ornCls(id)} ${(seen[id] || 0) < lvOf(id) ? 'new' : ''}" data-n="${id}" aria-label="${esc(ornName(id))}. Drag it onto the tree, or tap it and then tap the tree">${ornArt(id)}</button>`).join('');
  const cap = thanks ? `<b>${esc(thanks.f ? thanks.f + '’s bauble' : 'Your bauble')}</b> is on your tree!` : have || S.keeps.length || S.gifts.length ? '' : 'Clear a door to earn your first ornament';
  const nk = S.keeps.length, ng = S.gifts.length;
  const head = `<div class="tree-head"><h2>${decorOn ? 'Decorate' : 'My Tree'}</h2>${decorOn ? `<span class="wallet" id="wallet" aria-label="${S.coins} Jingle Coins">${IC.coin}<b>${fmt(S.coins)}</b></span>` : `<button class="iconbtn snap-b" data-act="snap" aria-label="Share a picture of your tree" title="Share a picture of your tree">${IC.share}</button>`}</div>`;
  const nw = newParts();
  return `<div class="sheet mytree ${decorOn ? 'decorating cz' : ''}">${head}
    ${decorOn ? '' : `<p class="sub">${`<b>${have}</b> of 25 ornaments${gold ? ` · <b class="gld">${gold} golden</b>` : ''}${nk ? ` · <b>${nk}</b> keepsake${nk > 1 ? 's' : ''}` : ''}${ng ? ` · <b>${ng}</b> from friends` : ''}`}</p>`}
    ${decorOn ? `<div class="cz-stage tree"><svg class="dz-room" viewBox="0 0 300 380" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${roomSVG(curDecor().room).replace(/ rx="18"/g, '')}</svg>` : ''}<div class="tree-box ${treeFull() ? 'full' : ''}" id="treeBox">${treeSVG(undefined, decorOn)}${items.join('')}</div>${decorOn ? '</div>' : ''}
    ${decorOn ? decorTray() : `<p class="orn-cap" aria-live="polite">${cap}</p>
    ${un.length ? `<div class="orn-box" id="ornBox"><div class="ob-h"><b>To hang</b><span class="ob-n">${un.length}</span><button class="linkbtn" data-act="autohang">Hang them for me</button></div><div class="tray">${tray}</div></div>` : ''}
    ${thanks ? `<div class="row thanks"><button class="btn primary" data-act="door" data-n="${nextDoor()}">${IC.play}Play door ${nextDoor()}</button><button class="btn" data-act="maker" data-to="${esc(thanks.f)}">${thanks.f ? 'Send one back' : 'Make one to send'}</button></div>`
      : `<div class="tree-act"><button class="btn primary" data-act="decor">${IC.brush}Decorate</button><button class="btn send-b" data-act="maker">${giftSVG()}<span>Send a bauble</span>${nw ? `<span class="sb-new">${nw} new</span>` : ''}</button></div>`}`}</div>`;
}
// decorating: a row of kinds, a row of things to try on the tree, and the one thing to do with whichever you tapped
// the Decorate tiles are close-ups of the real tree, so each one looks like what you'll get
const DTREE = `<defs><linearGradient id="dtg" x1="0" x2="1"><stop offset="0" stop-color="#1b6a3a"/><stop offset=".55" stop-color="#2b8f50"/><stop offset="1" stop-color="#145028"/></linearGradient><clipPath id="dclip"><path d="${TREE_PATH}"/></clipPath></defs>`
  + `<rect x="-20" y="-20" width="340" height="420" fill="#0e1d48"/><rect x="136" y="326" width="28" height="36" rx="3" fill="#6b3d1f"/><rect x="136" y="326" width="10" height="36" fill="#7f4a26"/>`
  + `<path d="${TREE_PATH}" fill="url(#dtg)" stroke="#0f3d20" stroke-width="2" stroke-linejoin="round"/>`;
const decorArt = id => {
  const d = DECOR[id], c = d.cat;
  if (c === 'lights') return `<svg viewBox="98 186 104 104">${DTREE}<g class="${d.chase ? 'chase' : ''}">${TREE_LIGHTS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${d.big ? 14 : 12}" fill="${d.cols[i % d.cols.length]}" opacity=".3"/><circle class="tl" cx="${x}" cy="${y}" r="${d.big ? 7.4 : 6.4}" fill="${d.cols[i % d.cols.length]}" style="animation-delay:${(d.chase ? i * .12 : i * .37 % 2.2).toFixed(2)}s"/>`).join('')}</g></svg>`;
  if (c === 'tinsel') return `<svg viewBox="98 186 104 104">${DTREE}<g clip-path="url(#dclip)">${garlandSVG(id).replace('stroke-width="1.6" opacity=".55"', 'stroke-width="3.4" opacity=".95"')}</g></svg>`;
  if (c === 'snow') return `<svg viewBox="36 96 228 228">${DTREE}${snowSVG(id)}</svg>`;
  if (c === 'under') return `<svg viewBox="66 262 168 112">${DTREE}${underSVG(id)}</svg>`;
  // the room itself, with its ids renamed so they don't clash with the tree's (and the night's stars made big enough to see)
  let r = roomSVG(id).replace(/id="(\w+)"/g, 'id="$1t"').replace(/url\(#(\w+)\)/g, (m, a) => a === 'tglow' ? 'url(#tglow)' : `url(#${a}t)`);
  if (id === 'bNight') r = r.replace(/ r="(\d\.\d\d)"/g, (m, v) => ` r="${(v * 3.2).toFixed(1)}"`);
  return `<svg viewBox="0 0 300 380" preserveAspectRatio="xMidYMid slice">${r.replace(/ rx="18"/g, '')}</svg>`;
};
let decorFocus = '';
function decorTray() {
  const dec = curDecor();
  const rows = DCATS.map(c => czRow('d' + c.id, c.l, Object.entries(DECOR).filter(([, d]) => d.cat === c.id).map(([id, d]) => czTile({
    act: 'dsel', kind: c.id, id, cls: 'dec zoom ' + c.id, art: decorArt(id), name: d.name, price: d.price, own: ownDecor(id), sel: dec[c.id] === id,
  })).join(''))).join('');
  const locked = Object.values(decorPrev).filter(id => !ownDecor(id)).map(id => ({ name: DECOR[id].name, price: DECOR[id].price }));
  const f = DECOR[decorFocus];
  const bar = czBar(locked.length ? { locked, blurb: 'Keep it on your tree?', buy: 'dbuy', undo: 'dundo' }
    : { name: f ? f.name : 'Try anything on', blurb: f ? 'On your tree' : 'Coins only to keep it', right: `<button class="btn primary" data-act="decdone">Done</button>` });
  return `<div class="cz-rows" style="--rows:${DCATS.length}">${rows}</div>${bar}`;
}
function decorMode(on) {
  if (hubTab !== 'tree' || !ov.querySelector('.hub')) showHub('tree', { quiet: 1 });
  decorOn = on; decorPrev = {}; decorFocus = ''; treeSel = 0;
  if (on) A.whoosh(); else A.swap();
  showHub('tree', { quiet: 1, top: 1 });
}
function decorPick(id) {
  const d = DECOR[id]; decorFocus = id;
  if (ownDecor(id)) { S.deco2[d.cat] = id; delete decorPrev[d.cat]; persist(); A.tink(5); }
  else { decorPrev[d.cat] = id; A.click(); }
  showHub('tree', { quiet: 1 });
}
function decorBuy(el) {
  const ids = Object.values(decorPrev).filter(id => !ownDecor(id)), total = ids.reduce((t, id) => t + DECOR[id].price, 0); if (!ids.length) return;
  if (S.coins < total) { restart(el.closest('.cz-bar'), 'nope'); A.thunk(); return; }
  const before = S.coins; S.coins -= total;
  for (const id of ids) { S.decos.push(id); S.deco2[DECOR[id].cat] = id; delete decorPrev[DECOR[id].cat]; }
  persist(); ov.querySelectorAll('.cz-bar .btn').forEach(b => { b.disabled = true; });
  flyCoins($('#wallet') || ov.querySelector('.cz-bar .buy'), $('#treeBox'), 10); countTo($('#wallet b'), before, S.coins); buzz([15, 40, 25]);
  setTimeout(() => { A.buy(); showHub('tree', { quiet: 1 }); const b = $('#treeBox'); restart(b, 'glowup'); checkAchv(); }, 620);
}
// a picture of your tree to share: the tree as it is, with every ornament on it, your name and your stars
async function shareTree(el) {
  const me = player(), box = $('#treeBox'); if (!box) return;
  el.disabled = true;
  try {
    const parts = [...box.querySelectorAll('.orn')].map(o => {
      const x = parseFloat(o.style.left) * 3, y = parseFloat(o.style.top) * 3.8, n = oid(o.dataset.n), w = n === 25 ? 57 : isGift(n) ? 45 : isKeep(n) ? 33 : 39;
      const gold = ornGold(n) && !isKeep(n) ? ' style="filter:sepia(.9) saturate(2.6) brightness(1.12) hue-rotate(-8deg)"' : '';
      return `<svg x="${(x - w / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${w * 1.25}" viewBox="0 0 ${isGift(n) ? '100 125' : '40 50'}"><g${gold}>${ornArt(n).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>`;
    }).join('');
    const tree = treeSVG().replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/<path class="top-ghost"[^>]*\/>/, '');
    const W2 = 1080, H2 = 1350, sc = 2.6;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W2}" height="${H2}" viewBox="0 0 ${W2} ${H2}">
      <defs><linearGradient id="shbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1838"/><stop offset="1" stop-color="#28194a"/></linearGradient></defs>
      <rect width="${W2}" height="${H2}" fill="url(#shbg)"/>
      <g transform="translate(${(W2 - 300 * sc) / 2} 150) scale(${sc})">${tree}${parts}</g>
      <text x="${W2 / 2}" y="100" text-anchor="middle" font-family="Georgia, serif" font-size="64" font-weight="700" fill="#ffe08a">${esc(me && !me.guest ? me.name + '’s tree' : 'My Christmas tree')}</text>
      <text x="${W2 / 2}" y="${H2 - 70}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="40" fill="#fff">★ ${starsOf(S)} stars · ${Object.keys(S.st).length} doors${S.gifts.length ? ` · ${S.gifts.length} from friends` : ''}</text>
      <text x="${W2 / 2}" y="${H2 - 24}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="28" fill="#c9d4ff">Bauble Burst · saviorkai.github.io/bauble-burst</text></svg>`;
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement('canvas'); c.width = W2; c.height = H2; c.getContext('2d').drawImage(img, 0, 0);
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const file = new File([blob], 'my-christmas-tree.png', { type: 'image/png' });
    A.sweep();
    if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [file], title: 'My Christmas tree', text: `My tree in Bauble Burst 🎄 ${SITE}` }); } catch (e) { /* closed the share sheet */ }
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast('Picture saved', '', true);
    }
  } catch (e) { toast("Couldn't make the picture", '', true); }
  el.disabled = false;
}
// an empty place on the tree: the one asked for, then the classic spots, then the gaps between them
function freeSpot(own) {
  const taken = Object.values(S.deco), ok = gap => p => taken.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > gap);
  const spots = [...(own ? [own] : []), ...TREE_SLOTS, ...TREE_SLOTS.map(([x, y]) => fitHook(x + 17, y + 16)), ...TREE_SLOTS.map(([x, y]) => fitHook(x - 17, y + 16))];
  return (spots.find(ok(26)) || spots.find(ok(16)) || fitHook(rnd(60, 240), rnd(90, 290))).map(Math.round);
}
// hang the waiting ornaments in the classic spots, avoiding ones you've already placed
function autoHang() {
  const un = unplaced(); if (!un.length) return;
  for (const n of un) {
    if (n === 25) { S.deco[25] = [150, 6]; continue; }
    S.deco[n] = freeSpot(isKeep(n) ? null : TREE_SLOTS[n - 1]);
  }
  persist(); A.bell(); showHub('tree', { hung: un, quiet: 1 });
  un.forEach((n, i) => setTimeout(() => A.tink(ornTone(n)), 120 + i * 90));
  if (treeFull() && !S.treeDone) celebrateTree(300 + un.length * 90);
}
// every one of the 25 is on the tree, star on top: the moment the whole game builds to
const treeFull = () => { for (let n = 1; n <= 25; n++) if (!S.deco[n]) return false; return true; };
function celebrateTree(wait = 900) {
  S.treeDone = Date.now(); persist();
  setTimeout(() => {
    const box = $('#treeBox'); if (!box) return;
    box.classList.add('full'); restart(box, 'cheer'); A.win(); buzz([20, 60, 20, 60, 40]);
    if (!reduce) {
      const conf = document.createElement('div'); conf.className = 'conf'; conf.style.top = '3%';
      conf.innerHTML = Array.from({ length: 36 }, (_, i) => `<i style="--x:${rnd(-170, 170).toFixed(0)}px;--y:${rnd(-120, 10).toFixed(0)}px;--r:${rnd(-540, 540).toFixed(0)}deg;--c:${['#ffd166', '#fff', '#ff4464', '#3ddc84', '#4fa0ff', '#ffe9a8'][i % 6]};animation-delay:${(Math.random() * .2).toFixed(2)}s"></i>`).join('');
      box.appendChild(conf); setTimeout(() => conf.remove(), 2000);
    }
    // said on the tree itself (a toast would sit under the menu)
    box.insertAdjacentHTML('beforeend', '<div class="tree-cheer" role="status"><b>Your tree is complete!</b><span>Merry Christmas!</span></div>');
    setTimeout(() => { box.classList.remove('cheer'); const m = box.querySelector('.tree-cheer'); if (m) { m.classList.add('out'); setTimeout(() => m.remove(), 500); } }, 3800);
  }, wait);
}
function hangOrn(n, x, y) {
  [x, y] = n === 25 ? [150, 6] : fitHook(x, y);
  S.deco[n] = [Math.round(x), Math.round(y)]; persist(); A.tink(ornTone(n));
  showHub('tree', { hung: n, quiet: 1 });
  if (treeFull() && !S.treeDone) celebrateTree();
  const cap = ov.querySelector('.orn-cap'); if (cap) cap.innerHTML = `<b>${esc(ornName(n))}</b> is on your tree!`;
}
function unhangOrn(n) {
  delete S.deco[n]; persist(); A.swap(); showHub('tree', { quiet: 1 });
  const cap = ov.querySelector('.orn-cap'); if (cap) cap.innerHTML = `<b>${esc(ornName(n))}</b> is back in the box`;
}
function jiggleOrn(el) {
  const n = oid(el.dataset.n);
  el.classList.remove('drop', 'shine', 'jig'); void el.offsetWidth; el.classList.add('jig');
  A.tink(ornTone(n)); // its story card tells the rest
}
// where an ornament came from, shown when you tap it (on the tree or in the box)
// an ornament's story: a closer look, where it came from, and (for a bauble from a friend) their message
const onDay = t => t ? ` on ${new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}` : '';
function showStory(n) {
  const hub = ov.querySelector('.hub'); if (!hub) return;
  closeStory(true);
  const gold = ornGold(n), name = esc(ornName(n));
  let tag = '', body = '', go = '';
  if (isGift(n)) {
    const g = giftD(n), f = esc(g.f || 'a friend');
    tag = `<span class="st-tag friend">🎁 A gift</span>`;
    body = `<p class="st-from">From <b>${f}</b>${g.t ? ` to <b>${esc(g.t)}</b>` : ''}</p>
      ${g.m ? `<div class="st-note"><p>${esc(g.m)}</p><span>${g.f ? '— ' + f : ''}</span></div>` : ''}<p class="st-when">${S.when[n] ? 'Arrived' + onDay(S.when[n]) : ''}</p>`;
    go = `<button class="btn primary" data-act="maker" data-to="${esc(g.f || '')}">Send one back</button>`;
  } else if (isKeep(n) && BB.KEEP[keepD(n)].prize) {
    const a = ACHV.find(q => q.keep === BB.KEEP[keepD(n)].prize);
    tag = `<span class="st-tag gold">🏅 Prize</span>`;
    body = `<p class="st-from">Won for <b>${esc(a ? a.name : 'a collection')}</b>${onDay(S.when[n])}</p>`;
  } else if (isKeep(n)) {
    tag = `<span class="st-tag keep">${gold ? '✨ Golden keepsake' : 'Keepsake'}</span>`;
    body = `<p class="st-from">From a daily present${onDay(S.when[n])}</p>`;
  } else {
    const L = levelDef(n), th = BB.THEMES[L.theme], st = S.st[n] || 0;
    tag = gold ? `<span class="st-tag gold">✨ Golden</span>` : '';
    body = `<p class="st-from">${n === 25 ? 'The star for the very top, won' : 'Won'} behind <b>door ${n}</b>${th ? ` · ${esc(th.name)}` : ''}${onDay(S.when[n])}</p>
      <div class="st-stars">${[1, 2, 3].map(j => `<span class="${j <= st ? 'on' : ''}">${IC.star}</span>`).join('')}<small>Best ${fmt(S.best[n] || 0)}</small></div>
      ${gold ? '' : '<p class="st-when">3 stars turns it golden</p>'}`;
    go = gold ? '' : `<button class="btn primary" data-act="door" data-n="${n}">${IC.play}Play door ${n}</button>`;
  }
  hub.insertAdjacentHTML('beforeend', `<div class="story-wrap" data-act="storyx"><div class="story ${gold ? 'gold' : ''} ${isGift(n) ? 'friend' : ''}" data-act="stay" role="dialog" aria-label="${name}">
    <button class="iconbtn st-x" data-act="storyx" aria-label="Close">✕</button>
    <div class="st-art ${ornCls(n)}"><i class="st-glow"></i>${ornArt(n)}<i class="st-tw a"></i><i class="st-tw b"></i><i class="st-tw c"></i></div>
    ${tag}<h2>${name}</h2>${body}<div class="st-go">${go}</div></div></div>`);
  if (gold) setTimeout(() => A.tink(ornTone(n) + 7), 120); else A.whoosh && A.whoosh();
}
function closeStory(now) {
  const w = ov.querySelector('.story-wrap'); if (!w) return false;
  if (now || reduce) { w.remove(); return true; }
  w.classList.add('out'); setTimeout(() => w.remove(), 220); return true;
}
function ornFrom(n) {
  if (isGift(n)) { const g = giftD(n); return `<b>${esc(ornName(n))}</b> · from ${esc(g.f || 'a friend')}${g.m ? `<span class="cap-msg">“${esc(g.m)}”</span>` : ''}`; }
  return isKeep(n) ? `<b>${esc(ornName(n))}</b> · ${BB.KEEP[keepD(n)].prize ? 'prize' : 'keepsake'}`
    : `<b>${esc(ornName(n))}</b> · door ${n}${ornGold(n) ? ' · <span class="gld">golden</span>' : ''}`;
}
// dragging: from the box onto the tree, around the tree, or off the tree back into the box.
// A tap picks a boxed ornament up (then tap the tree to hang it); a tap on a hung one jingles it.
let treeSel = 0;
function bindTree() {
  const box = $('#treeBox'); if (!box) return;
  treeSel = 0;
  const toTree = (cx, cy) => { const r = box.getBoundingClientRect(); return [(cx - r.left) / r.width * 300, (cy - r.top) / r.height * 380, cx > r.left - 12 && cx < r.right + 12 && cy > r.top - 12 && cy < r.bottom + 12]; };
  ov.querySelectorAll('.torn, #treeBox .orn').forEach(el => el.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    e.preventDefault();
    const n = oid(el.dataset.n), onTree = el.classList.contains('orn'), r0 = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
    let ghost = null;
    const move = ev => {
      if (!ghost && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 7) return;
      if (!ghost) {
        const w = box.getBoundingClientRect().width * (n === 25 ? .19 : isKeep(n) ? .11 : .13);
        ghost = document.createElement('div'); ghost.className = `drag-orn ${ornCls(n)}`; ghost.innerHTML = ornArt(n);
        ghost.style.width = w + 'px'; document.body.appendChild(ghost); el.classList.add('lifted'); A.swap();
      }
      const gw = ghost.offsetWidth, gh = gw * 1.25, [, , inBox] = toTree(ev.clientX, ev.clientY);
      ghost.style.transform = `translate(${ev.clientX - gw / 2}px,${ev.clientY - gh * .55}px) rotate(${Math.max(-14, Math.min(14, (ev.clientX - x0) * .05))}deg)`;
      box.classList.toggle('over', inBox);
    };
    const up = ev => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      box.classList.remove('over');
      if (!ghost) { // a tap
        if (onTree) { jiggleOrn(el); setTimeout(() => showStory(n), 160); }
        else { const was = treeSel === n; ov.querySelectorAll('.torn.sel').forEach(t => t.classList.remove('sel')); treeSel = was ? 0 : n; if (!was) el.classList.add('sel'); A.click();
          const cap = ov.querySelector('.orn-cap'); if (cap) cap.innerHTML = treeSel ? ornFrom(n) : ''; fitPane(); }
        return;
      }
      const gw = ghost.offsetWidth, [tx, ty, inBox] = toTree(ev.clientX, ev.clientY - gw * 1.25 * .5);
      ghost.remove(); el.classList.remove('lifted');
      if (inBox) hangOrn(n, tx, ty); else if (onTree) unhangOrn(n);
      else { A.thunk(); el.animate([{ transform: `translate(${ev.clientX - x0}px,${ev.clientY - y0}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,1.4,.5,1)' }); }
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    void r0;
  }));
  box.addEventListener('click', e => {
    if (!treeSel || e.target.closest('.orn')) return;
    const [x, y] = toTree(e.clientX, e.clientY); hangOrn(treeSel, x, y - 22);
  });
}
// ---- Santa's Workshop: spend Jingle Coins on helpers; the one you pick rides along on every door ----
const _spu = {};
function bigURL(k) { const key = 'big:' + k; if (_spu[key]) return _spu[key]; const c = BB.bigSprite && BB.bigSprite(k, 6); return c ? (_spu[key] = c.toDataURL()) : ''; }
function sprURL(k) { const c = BB.spr && BB.spr[k]; if (!c) return ''; const key = k + c.width; return _spu[key] || (_spu[key] = c.toDataURL()); }
// everything in the Workshop, by kind: what's owned, what's picked, and the catalogue
const SHOP = {
  helper: { reg: () => HELPERS, own: 'helpers', pick: 'helper' },
  trail: { reg: () => TRAILS, own: 'trails', pick: 'trail' },
  skin: { reg: () => SKINS, own: 'skins', pick: 'skin' },
};
const shopNew = () => { const seen = S.shopSeen || []; return Object.entries(SHOP).some(([kind, k]) => Object.entries(k.reg()).some(([id, it]) => !S[k.own].includes(id) && S.coins >= it.price && !seen.includes(kind + id))); };
const canAfford = () => Object.entries(SHOP).some(([, k]) => Object.entries(k.reg()).some(([id, it]) => !S[k.own].includes(id) && S.coins >= it.price));
// little pictures for the Style tab: the launcher in each finish, and a sample shot for each trail
function skinURL(id) {
  const key = 'skin:' + id + BB.spr.skin[id].base.width; if (_spu[key]) return _spu[key];
  const c = document.createElement('canvas'); c.width = 220; c.height = 184; const x = c.getContext('2d'), sk = BB.spr.skin[id];
  x.translate(110, 82); x.drawImage(sk.base, -110, -30, 220, 130); x.rotate(-Math.PI / 2 - .3); x.drawImage(sk.barrel, -8, -16, 80, 32);
  return (_spu[key] = c.toDataURL());
}
function trailURL(id) {
  const key = 'trail3:' + id + BB.spr.b[0].width; if (_spu[key]) return _spu[key];
  // square, so the tile shows it big: a shot sweeping up from the corner, filling the whole tile
  const c = document.createElement('canvas'); c.width = 150; c.height = 150; const x = c.getContext('2d'); x.scale(1.6, 1.6); // drawn big, so a tile shows it clearly
  const pt = q => [6 + q * 78, 88 - (1 - (1 - q) * (1 - q)) * 74], hex = BB.COLORS[3].hex;
  // the whole look in one still: what the shot sheds, then the aim dots it dresses
  const tr = [], ps = [], emit = p => ps.push(p);
  for (let i = 0; i <= 30; i++) { const [px, py] = pt(.45 + i / 30 * .45); trailFx({ x: px, y: py }, id, emit, tr); for (const p of ps) if (!p.done) { const dt = rnd(.05, .4); p.t = dt; if (p.g) p.vy += p.g * dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.done = 1; } }
  if (tr.length > 1) drawRibbon(x, tr, id, true, 0);
  for (const p of ps) { if (p.sz) p.sz *= 1.7; if (p.w && p.k === 'c') { p.w *= 1.6; p.h *= 1.6; } }
  drawParts(x, ps.filter((p, i) => i % 2 === 0));
  const pts = [], cum = [0]; for (let i = 0; i <= 20; i++) { pts.push(pt(i / 20 * .5)); if (i) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  aimDots(x, pts, cum, cum[20], cum[20], hex, id, .3);
  const [bx, by] = pt(.9); x.drawImage(BB.glow(hex), bx - 22, by - 22, 44, 44); x.drawImage(BB.spr.b[3], bx - 14, by - 14, 28, 28);
  return (_spu[key] = c.toDataURL());
}
// draws a list of particles onto any canvas (the Workshop preview and tile pictures use it)
function drawParts(c, ps) {
  for (const p of ps) if (p.k === 'c') { const q = p.t / p.life; c.globalAlpha = 1 - q * q; c.fillStyle = p.col; const w = p.w * Math.abs(Math.cos(p.t * 9 + p.rot)); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-w / 2, -p.h / 2, w, p.h); c.restore(); }
  c.globalCompositeOperation = 'lighter';
  for (const p of ps) {
    const q = p.t / p.life;
    if (p.k === 'g') { const z = p.sz * (1 - .5 * q); c.globalAlpha = 1 - q; c.drawImage(p.img, p.x - z / 2, p.y - z / 2, z, z); }
    else if (p.k === 'im') { c.globalAlpha = (1 - q) * Math.min(1, q * 8); c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.drawImage(p.img, -p.sz / 2, -p.sz / 2, p.sz, p.sz); c.restore(); }
    else if (p.k === 'r') { c.globalAlpha = (1 - q) * .9; c.strokeStyle = p.col; c.lineWidth = p.w * (1 - q) + .5; c.beginPath(); c.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * ease(q), 0, TAU); c.stroke(); }
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
// The Workshop's big preview for trails and launchers: the launcher aims (dots dressed by the trail, the ring in the
// launcher's colour), then fires, and the shot flies with its trail. Loops while the Workshop is open.
let prevRun = 0;
function shopPreview(cv, trail, skin) {
  const run = ++prevRun, c = cv.getContext('2d'), ps = [], rib = [], VW = 360, VH = 250;
  const emit = p => { if (ps.length < 260) { p.t = 0; ps.push(p); } };
  let t0 = performance.now(), last = t0, shot = 0, ci = 3, w = 0, h = 0;
  const path = ang => { // from the launcher, bouncing off the sides, up to the top
    const pts = [[VW / 2, VH - 76]]; let [x, y] = pts[0], dx = Math.cos(ang), dy = -Math.sin(ang);
    for (let k = 0; k < 3 && y > 34; k++) {
      const tx = dx > 0 ? (VW - 14 - x) / dx : dx < 0 ? (14 - x) / dx : 1e9, ty = (34 - y) / dy, s = Math.min(tx, ty);
      x += dx * s; y += dy * s; pts.push([x, y]); if (s === tx) dx = -dx; else break;
    }
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  };
  const at = (P, d) => { let i = 1; while (i < P.cum.length - 1 && P.cum[i] < d) i++; const a = P.pts[i - 1], b = P.pts[i], q = clamp((d - P.cum[i - 1]) / ((P.cum[i] - P.cum[i - 1]) || 1), 0, 1); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; };
  const angs = [1.05, 2.2, 1.45, .62, 1.9, 2.5];
  const frame = now => {
    if (run !== prevRun || !cv.isConnected) return;
    requestAnimationFrame(frame);
    const dpr = Math.min(2, devicePixelRatio || 1), cw = cv.clientWidth, chh = cv.clientHeight;
    if (cw !== w || chh !== h) { w = cw; h = chh; cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr)); }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const tm = (now - t0) / 1000, cyc = 2.6, k = Math.floor(tm / cyc), ph = tm - k * cyc, ang = angs[k % angs.length], P = path(ang), col = BB.COLORS[(ci + k) % BB.COLORS.length];
    const aimT = 1.3, fly = P.len / 420;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    const sc = Math.min(cv.width / VW, cv.height / VH); c.setTransform(sc, 0, 0, sc, (cv.width - VW * sc) / 2, (cv.height - VH * sc) / 2);
    // the shot: emit along the way, burst on landing
    if (ph > aimT && ph < aimT + fly) { const [x, y] = at(P, (ph - aimT) * 420); trailFx({ x, y }, trail, emit, rib); shot = 1; }
    else if (shot && ph >= aimT + fly) { shot = 0; const e2 = P.pts[P.pts.length - 1]; trailLand(e2[0], e2[1], trail, emit); emit({ k: 'r', x: e2[0], y: e2[1], r0: 8, r1: 30, w: 3, col: '#ffffff', life: .35, vx: 0, vy: 0 }); }
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; p.t += dt; if (p.t >= p.life) { ps.splice(i, 1); continue; } if (p.g) p.vy += p.g * dt; if (p.dr) { const f = Math.exp(-p.dr * dt); p.vx *= f; p.vy *= f; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.vr) p.rot += p.vr * dt; }
    if (rib.length) drawRibbon(c, rib, trail, ph > aimT && ph < aimT + fly, tm);
    drawParts(c, ps);
    // aiming: the barrel swings over, the dots and the landing ring appear
    const swing = ease(clamp(ph / .5, 0, 1)), prevA = angs[(k + angs.length - 1) % angs.length], a = ph < aimT ? prevA + (ang - prevA) * swing : ang;
    if (ph > .45 && ph < aimT) {
      const fadeIn = clamp((ph - .45) / .2, 0, 1); c.save(); c.globalAlpha = fadeIn;
      aimDots(c, P.pts, P.cum, P.len - 20, P.len, col.hex, trail, tm);
      const e2 = P.pts[P.pts.length - 1]; c.globalAlpha = .35 * fadeIn; c.drawImage(BB.spr.b[(ci + k) % BB.COLORS.length], e2[0] - 22, e2[1] - 22, 44, 44);
      c.globalAlpha = fadeIn; aimRing(c, e2[0], e2[1], skin, tm); c.restore();
    }
    // the flying bauble
    if (ph > aimT && ph < aimT + fly) { const [x, y] = at(P, (ph - aimT) * 420); c.globalCompositeOperation = 'lighter'; c.drawImage(BB.glow(col.hex), x - 26, y - 26, 52, 52); c.globalCompositeOperation = 'source-over'; c.drawImage(BB.spr.b[(ci + k) % BB.COLORS.length], x - 22, y - 22, 44, 44); }
    // the launcher
    const sk = BB.spr.skin[skin] || BB.spr.skin.classic, lx = VW / 2, ly = VH - 76;
    c.save(); c.translate(lx, ly); c.scale(.74, .74); c.save(); c.rotate(-a); c.drawImage(sk.barrel, -8, -16, 80, 32); c.restore();
    c.drawImage(sk.base, -110, -30, 220, 130);
    if (ph < aimT) c.drawImage(BB.spr.b[(ci + k) % BB.COLORS.length], -18, -20, 36, 36);
    c.restore();
  };
  requestAnimationFrame(frame);
}
const shopSel = {};
// ---- the customiser: one way to dress anything up (the Workshop, decorating the tree, making a bauble).
// A big preview on top, a row of choices for each part (swipe along it), and one bar at the bottom.
// Try anything on; whatever's locked is unlocked all at once, or undone.
const czScroll = {};
function czRow(k, label, tiles, cls = '') { return `<div class="cz-row ${cls}"><span class="cz-l">${label}</span><div class="cz-strip" data-k="${k}">${tiles}</div></div>`; }
function czTile(o) {
  return `<button class="cz-t ${o.cls || ''} ${o.sel ? 'sel' : ''} ${o.own ? '' : 'locked'} ${o.just ? 'just' : ''}" data-act="${o.act}" data-kind="${o.kind}" data-id="${o.id}" aria-pressed="${!!o.sel}" aria-label="${esc(o.name)}${o.own ? '' : `, ${o.price} coins`}" title="${esc(o.name)}" ${o.style ? `style="${o.style}"` : ''}>`
    + `<span class="cz-a">${o.art}</span>${o.own ? '' : o.lock ? `<span class="cz-p lockd">${o.lock}</span>` : `<span class="cz-p">${IC.coin}${fmt(o.price)}</span>`}${o.on ? '<span class="cz-on" aria-hidden="true">✓</span>' : ''}</button>`;
}
// what's on the bar: the thing you're looking at, or what it takes to keep everything you're trying on
function czBar(o) {
  if (o.locked && o.locked.length) {
    const total = o.locked.reduce((t, q) => t + q.price, 0), can = S.coins >= total, one = o.locked.length === 1 && o.locked[0];
    return `<div class="cz-bar need"><span class="cz-bt"><b>${one ? esc(one.name) : `${o.locked.length} things to unlock`}</b><small>${can ? esc(o.blurb || 'Keep it?') : `${fmt(total - S.coins)} more coins needed`}</small></span>
      <button class="btn ghost" data-act="${o.undo}">Undo</button><button class="btn buy ${can ? 'primary' : 'short'}" data-act="${o.buy}" aria-label="Unlock for ${total} coins">${IC.coin}${fmt(total)}</button></div>`;
  }
  return `<div class="cz-bar"><span class="cz-bt"><b>${esc(o.name || '')}</b>${o.blurb ? `<small>${esc(o.blurb)}</small>` : ''}</span>${o.right || ''}</div>`;
}
// keep each row where you'd scrolled it to; the first time, bring the chosen one into view
function czSave() { ov.querySelectorAll('.cz-strip[data-k]').forEach(s => { czScroll[s.dataset.k] = s.scrollLeft; }); }
function czRestore(fresh) {
  ov.querySelectorAll('.cz-strip[data-k]').forEach(s => {
    const k = s.dataset.k, sel = s.querySelector('.sel');
    if (!fresh && czScroll[k] != null) s.scrollLeft = czScroll[k];
    else if (sel) s.scrollLeft = Math.max(0, sel.offsetLeft - s.clientWidth / 2 + sel.offsetWidth / 2);
    const fade = () => { s.classList.toggle('more-r', s.scrollLeft + s.clientWidth < s.scrollWidth - 4); s.classList.toggle('more-l', s.scrollLeft > 4); };
    fade(); s.addEventListener('scroll', fade, { passive: true });
  });
  // the tile you just tapped springs, and the preview answers it
  if (czTap) {
    const [k, id] = czTap.split('|'); czTap = null;
    restart([...ov.querySelectorAll('.cz-t')].find(t => t.dataset.kind === k && t.dataset.id === id), 'tap');
    const st = ov.querySelector('.cz-stage'); if (st && !st.classList.contains('mk')) restart(st, 'nudge');
  }
}
let czTap = null;
// ---- the Workshop: everything for your launcher on one screen. Your helper, your trail and your launcher
const shopTry = {}; let shopFocusK = 'trail';
const SHOPROWS = [['helper', 'Helper'], ['trail', 'Trail'], ['skin', 'Launcher']];
const shopCur = kind => shopTry[kind] || S[SHOP[kind].pick];
function shopHTML(just) {
  if (shopSel.cur) { const [kd, id] = shopSel.cur; delete shopSel.cur; shopFocusK = kd; if (!S[SHOP[kd].own].includes(id)) shopTry[kd] = id; }
  S.shopSeen = []; for (const [kind, k] of Object.entries(SHOP)) for (const [id, it] of Object.entries(k.reg())) if (S.coins >= it.price) S.shopSeen.push(kind + id); persist();
  const art = (kind, id, it) => kind === 'helper' ? sprURL(it.spr) : kind === 'trail' ? trailURL(id) : skinURL(id);
  const rows = SHOPROWS.map(([kd, l]) => czRow('w' + kd, l, Object.entries(SHOP[kd].reg()).map(([id, it]) => czTile({
    act: 'wsel', kind: kd, id, cls: kd, art: `<img src="${art(kd, id, it)}" alt="">`, name: it.full || it.name, price: it.price,
    own: S[SHOP[kd].own].includes(id), sel: shopCur(kd) === id, on: S[SHOP[kd].pick] === id, just: just === id, style: `--hc:${it.col || '#ffd166'}`,
  })).join(''))).join('');
  // the preview: your launcher firing with your trail, or (when you've just picked one) your helper, big
  const fk = shopFocusK, fid = shopCur(fk), it = SHOP[fk].reg()[fid];
  // a helper: a picture of them and, beside it, what they do
  const stage = fk === 'helper' ? `<div class="cz-hp"><img src="${bigURL(it.spr) || art(fk, fid, it)}" alt=""><span class="cz-hpt"><b>${esc(it.full || it.name)}</b><span>${esc(it.blurb)}</span></span></div>`
    : `<canvas class="ws-cv" data-trail="${shopCur('trail')}" data-skin="${shopCur('skin')}" aria-hidden="true"></canvas>`;
  const what = (kd, x) => kd === 'helper' ? '' : kd === 'skin' ? (x.ring === 'rainbow' ? 'Every colour, with a rainbow ring where your shot lands.' : 'A new finish, and a matching ring where your shot lands.') : x.blurb;
  const locked = Object.entries(shopTry).map(([kd, id]) => { const x = SHOP[kd].reg()[id]; return { name: x.full || x.name, price: x.price }; });
  const bar = czBar(locked.length ? { locked, blurb: what(fk, it), buy: 'wbuy', undo: 'wundo' }
    : { name: it.full || it.name, blurb: what(fk, it), right: `<span class="hc-on">✓ ${fk === 'helper' ? 'With you' : 'In use'}</span>` });
  return `<div class="sheet cz shop"><div class="shop-head"><h2>Workshop</h2><span class="wallet" id="wallet" aria-label="${S.coins} Jingle Coins">${IC.coin}<b>${fmt(S.coins)}</b></span></div>
    <div class="cz-stage ${fk}" style="--hc:${it.col || '#ffd166'}">${stage}</div><div class="cz-rows" style="--rows:${SHOPROWS.length}">${rows}</div>${bar}</div>`;
}
// tap something you own and you're using it; tap something locked and you're trying it on
function wSel(el) {
  const kind = el.dataset.kind, id = el.dataset.id, k = SHOP[kind];
  shopFocusK = kind;
  if (S[k.own].includes(id)) { delete shopTry[kind]; if (S[k.pick] !== id) { pickItem(kind, id); persist(); A.swap(); } else A.click(); }
  else { shopTry[kind] = id; A.click(); }
  showHub('shop', { quiet: 1 });
}
function wBuy(el) {
  const tried = Object.entries(shopTry), total = tried.reduce((t, [kd, id]) => t + SHOP[kd].reg()[id].price, 0); if (!tried.length) return;
  if (S.coins < total) { restart(el.closest('.cz-bar'), 'nope'); A.thunk(); return; }
  const before = S.coins; S.coins -= total;
  for (const [kd, id] of tried) { S[SHOP[kd].own].push(id); pickItem(kd, id); delete shopTry[kd]; }
  persist(); updPlayer(); ov.querySelectorAll('.cz-bar .btn').forEach(b => { b.disabled = true; });
  flyCoins($('#wallet'), ov.querySelector('.cz-stage'), 10); countTo($('#wallet b'), before, S.coins); buzz([15, 40, 25]);
  setTimeout(() => { A.buy(); showHub('shop', { quiet: 1, just: tried[tried.length - 1][1] }); restart(ov.querySelector('.cz-stage'), 'glowup'); checkAchv(); }, 620);
}
// coins leap from your wallet into the thing you bought
function flyCoins(from, to, n) {
  if (reduce || !from || !to) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  for (let i = 0; i < n; i++) {
    const c = document.createElement('span'); c.className = 'fly-coin'; c.innerHTML = IC.coin; document.body.appendChild(c);
    const dx = b.left + b.width * (.3 + Math.random() * .4) - a.left, dy = b.top + b.height / 2 - a.top;
    c.style.left = a.left + 'px'; c.style.top = a.top + 'px';
    c.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${dx * .5}px,${dy * .5 - 70}px) scale(1.2)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px,${dy}px) scale(.5)`, opacity: 0 }],
      { duration: 650, delay: i * 45, easing: 'cubic-bezier(.3,.1,.4,1)', fill: 'both' }).onfinish = () => c.remove();
    setTimeout(() => A.coin(i), i * 45);
  }
}
function countTo(el, from, to, ms = 600) {
  if (!el) return; const t0 = performance.now();
  const tick = now => { const q = Math.min(1, (now - t0) / ms); el.textContent = fmt(from + (to - from) * ease(q)); if (q < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
function pickItem(kind, id) {
  const k = SHOP[kind]; S[k.pick] = id;
  if (kind === 'helper' && G.inLevel) { G.hp = id; paintPow(); }
}
function usePlayer(id) {
  guest = id === 'guest'; PL.cur = guest ? null : id;
  load(guest ? guestSave : PL.data[id]); savePlayers();
  hideCard(); hideLast(); G.inLevel = false; startLevel(nextDoor());
  picked = true; if (gift && gift.ok) placeGift(); else showCalendar();
}
function showPlayers() {
  pauseGame(); hideBrief();
  // big friendly tiles, like picking a profile on a TV: tap yourself and you're in
  const tiles = PL.list.map((p, i) => {
    const d = (!guest && p.id === PL.cur ? S : PL.data[p.id]) || {};
    return `<button class="ptile" data-act="pick" data-id="${p.id}" style="--i:${i}" aria-label="Play as ${esc(p.name)}, ${starsOf(d)} stars">${av(p, 'xl')}<b>${esc(p.name)}</b><small>${IC.star}${starsOf(d)} · door ${Math.min(d.un || 1, 25)}</small></button>`;
  }).join('');
  showOv(`<div class="sheet players"><h1 class="title small">Bauble Burst</h1><h2>Who's playing?</h2>
    <div class="ptiles">${tiles}<button class="ptile add" data-act="newp" style="--i:${PL.list.length}"><span class="av xl plus" aria-hidden="true">＋</span><b>New player</b><small>&nbsp;</small></button></div>
    <button class="linkbtn" data-act="guest">Play as a guest (progress isn't saved)</button></div>`);
}
let draft = null;
function showEditor(id, first) {
  pauseGame(); hideBrief();
  const p = id && PL.list.find(q => q.id === id);
  draft = p ? { id, name: p.name, ic: p.ic, bg: p.bg } : { id: null, name: (first && gift && gift.ok && gift.t) || randName(), ic: AVATARS[Math.floor(Math.random() * AVATARS.length)], bg: AV_BG[Math.floor(Math.random() * AV_BG.length)] };
  draft.first = !!first;
  const d = draft;
  showOv(`<div class="sheet editor">${first ? '<h1 class="title small">Bauble Burst</h1>' : ''}<h2>${d.id ? 'Edit player' : first ? "Who's playing?" : 'New player'}</h2>
    <div class="ed-top">${av(d, 'xl')}<label class="ed-name"><span>Your name</span><input id="pname" maxlength="16" value="${esc(d.name)}" autocomplete="off" spellcheck="false"></label>
      <button class="iconbtn" data-act="rname" aria-label="Random name" title="Random name">🎲</button></div>
    <div class="ed-pick" role="radiogroup" aria-label="Icon">${AVATARS.map(a => `<button class="avb ${a === d.ic ? 'on' : ''}" data-act="pic" data-v="${a}" role="radio" aria-checked="${a === d.ic}">${a}</button>`).join('')}</div>
    <div class="ed-col" role="radiogroup" aria-label="Colour">${AV_BG.map(c => `<button class="colb ${c === d.bg ? 'on' : ''}" data-act="pcol" data-v="${c}" style="--av:${c}" role="radio" aria-checked="${c === d.bg}" aria-label="Colour"></button>`).join('')}</div>
    <div class="row"><button class="btn primary" data-act="savep">${IC.play}${d.id ? 'Save' : "Let's play"}</button>${first ? '<button class="btn" data-act="guest">Play as guest</button>' : `<button class="btn" ${d.id ? 'data-act="tab" data-id="me"' : 'data-act="players"'}>Back</button>`}</div>
    ${d.id ? '<button class="linkbtn danger" data-act="delp">Remove this player</button>' : ''}</div>`);
}
function edUpdate() {
  const big = ov.querySelector('.ed-top .av'); if (!big) return;
  big.textContent = draft.ic; big.style.setProperty('--av', draft.bg);
  ov.querySelectorAll('.avb').forEach(b => { const on = b.dataset.v === draft.ic; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  ov.querySelectorAll('.colb').forEach(b => { const on = b.dataset.v === draft.bg; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
}
function saveDraft() {
  const d = draft; if (!d) return;
  const name = (d.name || '').trim().slice(0, 16) || randName();
  if (d.id) { const p = PL.list.find(q => q.id === d.id); if (p) Object.assign(p, { name, ic: d.ic, bg: d.bg }); savePlayers(); draft = null; updPlayer(); showHub('me'); return; }
  const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e3);
  PL.list.push({ id, name, ic: d.ic, bg: d.bg });
  if (!PL.adopted) { // the progress saved before profiles existed goes to the first player
    PL.adopted = true;
    try { const old = JSON.parse(localStorage.getItem(KEY) || 'null'); if (old && typeof old === 'object') PL.data[id] = old; } catch (e) { /* none */ }
  }
  draft = null; usePlayer(id);
}
function removePlayer(el) {
  const d = draft; if (!d || !d.id) return;
  if (!el.classList.contains('sure')) { el.classList.add('sure'); el.textContent = `Tap again to remove ${d.name} and their progress`; return; }
  PL.list = PL.list.filter(p => p.id !== d.id); delete PL.data[d.id];
  const wasMe = !guest && PL.cur === d.id; if (wasMe) { PL.cur = null; G.inLevel = false; }
  savePlayers(); draft = null;
  if (!wasMe) showPlayers(); else if (PL.list.length) showPlayers(); else showEditor(null, true);
}
// No intro screen: a door starts straight away. The goal card flies out of its side panel into
// the board, stays for a couple of seconds, then shrinks back into that panel, which flashes.
// Side cards (goal, missions, controls) open the same way when clicked.
const brief = $('#brief'), bcard = $('#bcard'), rudCall = $('#rudCall'), starCall = $('#starCall'), outBar = $('#outBar');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function restart(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function playDoor(n) {
  if (!canPlay(n)) return;
  hideOv(); hideCard(); startLevel(n); begin(); showBrief('goal', true);
  $('#hand').classList.toggle('show', n === 1 && !S.st[1]); // show, don't tell: a hand drags to aim until your first shot
  if (S.head > 0) { // a head start from the daily present: Blitzy begins this door fully charged
    S.head--; G.meter = 100; persist();
    toast('Head start!', `${HP().name} is ready`);
  }
}
function briefTarget(kind) {
  if (document.body.classList.contains('wide')) return $({ goal: '.card.goal', missions: '.card.missions', keys: '.card.keys' }[kind]);
  return kind === 'goal' ? $('.h-goal') : $('.hud .iconbtn');
}
// transform that puts the brief exactly over its side card (used as the start/end of the fly)
function flyTo(el) {
  const a = brief.getBoundingClientRect(), b = el && el.getBoundingClientRect();
  if (!b || !b.width || !a.width) return 'scale(.2)';
  const s = Math.max(.06, Math.min(1, b.width / a.width, b.height / a.height * 1.6));
  return `translate(${(b.left + b.width / 2) - (a.left + a.width / 2)}px,${(b.top + b.height / 2) - (a.top + a.height / 2)}px) scale(${s.toFixed(3)})`;
}
// a door's tips teach its new idea once: after you've cleared it, the brief is just the goal
const newTips = () => (G.n === 26 || S.st[G.n] ? [] : TIPS[G.n] || []);
function briefHTML(kind) {
  if (kind === 'missions') return `<h3>Missions</h3><div class="b-ms">${missionsHTML()}</div>`;
  if (kind === 'keys') return `<h3>Controls</h3><div class="b-keys"><kbd>Mouse</kbd><span>Aim, then click to shoot</span><kbd>Touch</kbd><span>Drag to aim, release to shoot</span><kbd>S</kbd><span>Swap (or tap the launcher)</span><kbd>← →</kbd><span>Aim · <kbd>Space</kbd> shoots</span><kbd>R</kbd><span>Arm your helper (${esc(HP().name)})</span><kbd>T</kbd><span>Arm a star bauble</span><kbd>Esc</kbd><span>Pause</span>${canFull ? "<kbd>F</kbd><span>Full screen</span>" : ""}</div>`;
  const tips = newTips().map(t => `<li>${esc(t)}</li>`).join('');
  return `${chips()}<div class="b-goal"><span class="b-ic">${goalIcon(G.L.g)}</span><div><b>${esc(goalLong())}</b><span><em>${G.L.shots}</em> baubles${G.n === 26 ? (chToday().best ? ` · today's best ${fmt(chToday().best)}` : ' · a new tree every day') : S.best[G.n] ? ` · best ${fmt(S.best[G.n])}` : ''}</span></div></div>
    ${tips ? `<ul class="b-tips">${tips}</ul>` : ''}`;
}
function showBrief(kind, auto) {
  if (!G.L) return;
  if (G.briefAnim) G.briefAnim.cancel();
  brief.innerHTML = briefHTML(kind); brief.classList.add('show'); G.briefKind = kind; G.briefHold = false;
  G.briefT = auto ? (newTips().length ? 1.6 + newTips().length * .9 : 1.3) : 7;
  const el = briefTarget(kind);
  G.briefAnim = brief.animate([{ transform: flyTo(el), opacity: .3 }, { transform: 'none', opacity: 1 }],
    { duration: calm.matches ? 1 : 480, easing: 'cubic-bezier(.2,1.25,.4,1)' });
}
function hideBrief() {
  if (!brief.classList.contains('show') || G.briefOut) return;
  G.briefT = 0; G.briefOut = true;
  const el = briefTarget(G.briefKind);
  if (G.briefAnim) G.briefAnim.cancel();
  const an = G.briefAnim = brief.animate([{ transform: 'none', opacity: 1 }, { transform: flyTo(el), opacity: .15 }],
    { duration: calm.matches ? 1 : 430, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' });
  const done = () => {
    if (G.briefAnim !== an) return;
    G.briefOut = false; G.briefAnim = null; an.cancel(); brief.classList.remove('show');
    restart(el, el && el.classList.contains('card') ? 'flash' : 'glow');
  };
  an.onfinish = done; setTimeout(done, 700); // fallback for throttled background tabs
}
brief.addEventListener('pointerenter', () => { G.briefHold = true; });
brief.addEventListener('pointerleave', () => { G.briefHold = false; });
function toggleBrief(kind) {
  if (brief.classList.contains('show') && !G.briefOut && G.briefKind === kind) hideBrief();
  else { G.briefOut = false; showBrief(kind, false); }
}
// ---- Blitzy: ready callout ----
function blitzyReady() {
  if (G.sim) return;
  A.ready();
  const rc = $('#blitzy').getBoundingClientRect(), bc = board.getBoundingClientRect();
  if (bc.width) {
    const x = (rc.left + rc.width / 2 - bc.left) / bc.width * W, y = (rc.top + rc.height / 2 - bc.top) / bc.height * H;
    ring(x, y, '#ff6a4a', D * 1.9, .6, 7); ring(x, y, '#ffd166', D * 1.3, .45, 4); sparks(x, y, '#ff8a5a', 20, 280);
  }
  if (G.cur.sp !== 'bomb' && !G.outMode) { rudCall.classList.add('show'); G.callT = 1.6; }
}
function hideCallout() { if (G.outMode) return; rudCall.classList.remove('show'); G.callT = 0; }
// ---- Last chance: out of baubles, but power-ups left: small prompts right beside the ones you can use ----
function showLast() {
  if (G.sim || G.state !== 'aim') return;
  const bomb = G.meter >= 100, star = S.inv.star > 0;
  if (!bomb && !star) return;
  hideBrief();
  const first = !G.outMode; G.outMode = true; G.callT = 0;
  // one banner says it all: what you can still use, as buttons, and a way out
  rudCall.classList.remove('show'); starCall.classList.remove('show');
  $('#starPow').classList.toggle('out', star);
  outBar.innerHTML = `<div><b>Out of baubles!</b></div>
    <div class="ob-btns">${bomb ? `<button class="btn primary" data-act="bomb">Use ${{ blitzy: 'Blitzy', sleigh: 'sleigh', elf: 'elf', goblin: 'goblin' }[G.hp]}</button>` : ''}${star ? `<button class="btn ${bomb ? '' : 'primary'}" data-act="star">Use star</button>` : ''}<button class="btn ghost" data-act="giveup">End run</button></div>`;
  outBar.classList.add('show');
  if (first) A.thunk();
  else { if (bomb) nudge('#blitzy'); if (star) nudge('#starPow'); }
}
function hideLast() {
  G.outMode = false; rudCall.classList.remove('show'); starCall.classList.remove('show'); $('#starPow').classList.remove('out'); outBar.classList.remove('show');
}
// a card over the game always shows its buttons: if a short or narrow screen can't fit everything,
// the nice-to-haves go first, least important first, until it fits
const CARD_EXTRAS = ['.next-goal', '.rank-line', '.pay', '.soon-line', '.orn-win.part', '.orn-win small', '.best', '.chips'];
function fitCard() {
  const sh = bcard.querySelector('.sheet'); if (!sh) return;
  sh.classList.remove('tight');
  for (const sel of CARD_EXTRAS) {
    if (sh.scrollHeight <= sh.clientHeight + 1) return;
    if (sel === '.orn-win small') sh.classList.add('tight');
    sh.querySelectorAll(sel).forEach(e => { e.style.display = 'none'; });
  }
}
function showCard(html) {
  hideBrief(); bcard.innerHTML = html; bcard.classList.add('show'); fitCard();
  const f = bcard.querySelector('.btn.primary, .btn'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 60);
}
function hideCard() { bcard.classList.remove('show'); }
// what your coins are heading for: the cheapest thing you haven't unlocked yet, anywhere you can spend them
function nextGoal() {
  const all = [];
  for (const [kind, k] of Object.entries(SHOP)) for (const [id, it] of Object.entries(k.reg())) if (!S[k.own].includes(id) && it.price) all.push({ kind, id, name: it.full || it.name, price: it.price });
  for (const [id, it] of Object.entries(DECOR)) if (it.price && !S.decos.includes(id)) all.push({ kind: 'decor', id, name: it.name, price: it.price });
  if (!all.length) return null;
  const can = all.filter(x => x.price <= S.coins).sort((a, b) => b.price - a.price)[0];
  return can ? Object.assign(can, { can: 1 }) : all.sort((a, b) => a.price - b.price)[0];
}
function goalLine() {
  const g = nextGoal(); if (!g) return '';
  const where = g.kind === 'decor' ? 'data-act="decor"' : `data-act="wgo" data-kind="${g.kind}" data-id="${g.id}"`;
  return `<button class="next-goal ${g.can ? 'can' : ''}" ${where}><span class="ng-t">${g.can ? `You can unlock <b>${esc(g.name)}</b>` : `<b>${fmt(g.price - S.coins)}</b> more for <b>${esc(g.name)}</b>`}</span><span class="ng-bar"><i style="width:${Math.min(100, S.coins / g.price * 100).toFixed(1)}%"></i></span></button>`;
}
function showWin(stars, xp, newBest, best, orn, coins = 0, pay = []) {
  const o = orn && BB.ORN[orn.n - 1], rk = G.n === 26 ? null : doorRank(G.n), ch = G.n === 26;
  const rkLine = rk ? `<div class="rank-line ${rk.pos === 1 ? 'top' : ''}">${rk.pos === 1 ? `🏆 Best score on this browser for door ${G.n}` : `#${rk.pos} on this browser · ${esc(rk.lead.p.name)} leads with ${fmt(rk.lead.s)}`}</div>` : '';
  const ow = o ? `<button class="orn-win ${orn.gold ? 'gold' : ''}" data-act="tree" aria-label="${orn.up ? 'Golden ornament' : 'New ornament'}: ${esc(o.name)}. See your tree">
    <span class="ow-o">${BB.ornSVG(orn.n, orn.gold)}</span><span class="ow-t"><b>${orn.up ? 'It turned golden!' : orn.n === 25 ? 'The tree-topper star!' : orn.gold ? 'New golden ornament!' : 'New ornament!'}</b>
    <small>${esc(o.name)} ${orn.up && S.deco[orn.n] ? 'shines on your tree · <u>see it</u>' : 'is in your ornament box · <u>hang it</u>'}</small></span></button>` : '';
  // each door's first win also gives a part for the baubles you make: a natural moment to send one
  const np = orn && !orn.up && doorPart(G.n), ask = np && nudgeNow(np.p);
  if (ask) { S.nudged = Date.now(); persist(); }
  const pw = ask ? `<button class="orn-win part ${np.k === 't' ? 'zoom' : ''}" data-act="maker" data-kind="${np.k}" data-part="${np.p.id}"><span class="ow-o">${partArt(Object.assign({}, BM.DEF, { p: 'n' }), np.k, np.p.id)}</span><span class="ow-t"><b>New for your baubles: ${esc(np.p.n)}</b><small><u>Make one for someone</u></small></span></button>` : '';
  const words = ['Tree-mendous!', 'Sleigh-tastic!', 'Jolly good!', 'Pure magic!', 'Snow-sational!'];
  // where to go next: the next door if it's open; if it opens tomorrow, say when, and offer today's challenge
  const nx = G.n + 1, wait = !ch && G.n < 25 && !canPlay(nx) && !dateOpen(nx), chNow = chOpen() && !chToday().wins && !ch;
  const go = ch ? `<button class="btn primary big" data-act="cal">${IC.cal}Calendar</button>`
    : G.n < 25 && canPlay(nx) ? `<button class="btn primary big" data-act="next">${IC.play}Next door</button>`
    : wait && chNow ? `<button class="btn primary big" data-act="chal">${IC.play}Today's challenge</button>`
    : `<button class="btn primary big" data-act="cal">${IC.cal}Calendar</button>`;
  const sub = `<button class="linkbtn" data-act="restart">${IC.redo}${ch ? 'Play again' : 'Replay'}</button>${!ch && (G.n < 25 && canPlay(nx) || wait && chNow) ? `<button class="linkbtn" data-act="cal">${IC.cal}Calendar</button>` : ''}`;
  const soon = wait && !(ow && pw) ? `<div class="soon-line">Door ${nx} ${opensTxt(nx)}</div>` : '';
  const why = pay.length > 1 && !(ow && pw) ? `<div class="pay">${pay.map(([l, v]) => `<span>${esc(l)} <b>+${v}</b></span>`).join('')}</div>` : '';
  showCard(`<div class="sheet">${chips()}<h2>${G.n === 25 ? 'Merry Christmas!' : words[G.n % words.length]}</h2>
    <div class="stars">${[1, 2, 3].map(j => `<span class="${j <= stars ? 'on' : ''}" style="animation-delay:${(.15 + j * .35).toFixed(2)}s">${IC.star}</span>`).join('')}</div>
    <div class="big-score" id="winScore">0</div><div class="best">${newBest ? (ch ? "Today's best!" : 'New best!') : `${ch ? "Today's best" : 'Best'} ${fmt(best)}`}</div>
    <div class="win-rew"><span class="wr">+${xp} XP</span><span class="wr coin">${IC.coin}<b id="winCoins">+0</b></span></div>${why}${rkLine}${ow}${pw}${ow || pw ? '' : goalLine()}${soon}
    <div class="win-go">${go}<div class="win-sub">${sub}</div></div></div>`);
  buzz([12, 60, 12, 60, 30]);
  for (let j = 0; j < stars; j++) setTimeout(() => A.star(j), 150 + (j + 1) * 350);
  // the coins count up with a clink each, right after the stars land
  const ce = $('#winCoins'), steps = Math.min(coins, 12);
  for (let i = 1; i <= steps; i++) setTimeout(() => { if (ce.isConnected) { ce.textContent = '+' + Math.round(coins * i / steps); A.coin(i % 4); if (i === steps) restart(ce.parentElement, 'pop'); } }, 1400 + i * 55);
  if (o) setTimeout(() => A.tink(orn.n), 2150);
  const el = $('#winScore'), t0 = performance.now(), target = G.score;
  const tick = now => { const q = Math.min(1, (now - t0) / 1100); el.textContent = fmt(target * ease(q)); if (q < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
// out of baubles: spend some coins to keep going (it costs a little more each time on the same run)
// cheap on purpose (a replay pays 10 to 25): it's a small kindness, not a toll. Each extra rescue on the same run costs 10 more
const rescueCost = () => 10 + 10 * (G.saves || 0);
function showLose() {
  const L = G.L, msg = L.g === 'gifts' ? `You delivered ${G.got} of ${G.goal} gifts.` : L.g === 'deer' ? `You freed ${G.got} of ${G.goal} reindeer.` : `You cleared ${pct()}% of the tree.`;
  const cost = rescueCost(), can = S.coins >= cost, close = (L.g === 'clear' ? pct() / 100 : G.got / G.goal) >= .7;
  // "Try again" is the bright button; buying more baubles is there, but quiet, so little fingers don't spend by reflex
  const keep = `<button class="btn ghost rescue ${can ? '' : 'short'}" data-act="rescue" ${can ? '' : 'aria-disabled="true"'} aria-label="5 more baubles for ${cost} coins"><span>${IC.plus}5 more baubles</span><em>${IC.coin}${cost}</em></button>`;
  showCard(`<div class="sheet">${chips()}<div class="goal-big">${goalIcon(L.g)}</div><h2>Out of baubles!</h2><p class="sub">${esc(msg)}${close ? ' So close!' : ''}</p>
    <button class="btn primary big" data-act="restart">${IC.redo}Try again</button><div class="row lose-row">${keep}<button class="btn ghost" data-act="cal">${IC.cal}Calendar</button></div></div>`);
}
function rescue() {
  const cost = rescueCost(), b = bcard.querySelector('.rescue');
  if (G.state !== 'done' || !G.lostRun) return;
  if (S.coins < cost) { restart(b, 'nope'); A.thunk(); return; }
  S.coins -= cost; G.saves++; persist(); A.buy(); buzz(20);
  hideCard(); G.lostRun = false; G.state = 'aim'; G.inLevel = true;
  giveShots(5, W / 2, H * .45, .15); text(W / 2, H * .45 - 40, '+5 baubles', 30, '#ffd166', 1.4);
  hudStatic();
}
// the menu: the hub, opened on Play (where "Back to door N" waits). There's no separate pause screen
function closeToGame() {
  closeStory(true);
  if (G.inLevel) { resume(); return; }
  const n = nextDoor(); if (canPlay(n)) playDoor(n); else { hideOv(); }
}
function showPause() { showHub('play'); }
function begin() {
  hideOv(); G.state = 'aim'; G.inLevel = true; G.scroll = scrollTarget() - 420; G.spd = 2.6; G.showGuide = false;
  A.jingle(8); A.whoosh();
}
function act(a, n, el) {
  A.init(); A.click();
  if (el && el.classList && el.classList.contains('cz-t')) czTap = el.dataset.kind + '|' + el.dataset.id; // it pops once the screen redraws
  switch (a) {
    case 'menu': showPause(); break;
    case 'cal': showCalendar(); break;
    case 'door': if (!canPlay(n)) { el.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(0)' }], { duration: 300 }); A.thunk(); if (n <= 25 && !dateOpen(n)) toast(`Door ${n} ${opensTxt(n)}`, '', true); } else playDoor(n); break;
    case 'resume': if (G.inLevel) resume(); else playDoor(G.n); break;
    case 'restart': playDoor(G.n); break;
    case 'next': if (canPlay(G.n + 1)) playDoor(G.n + 1); else showCalendar(); break;
    case 'rescue': rescue(); break;
    case 'chal': playDoor(26); break;
    case 'goal': case 'missions': case 'keys': toggleBrief(a); break;
    case 'brief': hideBrief(); break;
    case 'giveup': if (G.state === 'aim' && G.shots <= 0 && !G.cur.sp) levelLost(); break;
    case 'bomb': arm('bomb'); break;
    case 'star': arm('star'); break;
    case 'sfx': S.sfx = !S.sfx; A.setSfx(S.sfx); persist(); paintToggle(el, 'sfx'); break;
    case 'maker': showMaker(el.dataset); break;
    case 'mkexit': treeView = 'tree'; if (bm && bm.step === 3) bm = null; A.swap(); showHub('tree', { quiet: 1 }); break;
    case 'mkpick': makerPick(el.dataset.kind, el.dataset.id); break;
    case 'mkdice': makerDice(); break;
    case 'mkown': closeStory(true); for (const K of BM.KINDS) if (!ownPart(K.k, bm.sp[K.k])) bm.sp[K.k] = bm.had[K.k] && ownPart(K.k, bm.had[K.k]) ? bm.had[K.k] : BM.DEF[K.k]; A.swap(); paintMaker(1); break;
    case 'mkbuy': buyPart(el); break;
    case 'mkmsg': bm.step = 2; drawMaker(); break;
    case 'mkback': bm.step = 1; drawMaker(); break;
    case 'mkquick': bm.m = el.textContent; { const q = $('#mkMsg'); if (q) q.value = bm.m; } makerNote(); break;
    case 'mksee': gift = Object.assign(BM.decode(makerCode()), { preview: true }); showGift(); break;
    case 'mksend': sendBauble(true); break;
    case 'mkcopy': sendBauble(false); break;
    case 'mkagain': bm = null; showMaker({}); break;
    case 'opengift': openGift(el); break;
    case 'takegift': acceptGift(); break;
    case 'nogift': clearGift(); if (picked) showCalendar(); else welcome(); break;
    case 'install': install(); break;
    case 'noinstall': appSave({ no: (appS.no || 0) + 1, at: Date.now() }); refreshInst(); break;
    case 'full': goFull(); break;
    case 'players': showPlayers(); break;
    case 'pick': usePlayer(el.dataset.id); break;
    case 'guest': usePlayer('guest'); break;
    case 'newp': showEditor(null, false); break;
    case 'editp': showEditor(PL.cur, false); break;
    case 'rname': if (draft) { draft.name = randName(); const i = $('#pname'); if (i) i.value = draft.name; } break;
    case 'pic': if (draft) { draft.ic = el.dataset.v; edUpdate(); } break;
    case 'pcol': if (draft) { draft.bg = el.dataset.v; edUpdate(); } break;
    case 'savep': saveDraft(); break;
    case 'daily': showDaily(); break;
    case 'unwrap': unwrap(el); break;
    case 'tree': showHub('tree'); break;
    case 'shop': showHub('shop'); break;
    case 'tab': {
      const id = el.dataset.id, hub = ov.querySelector('.hub');
      // a tab always opens at its start; tapping the one you're on takes you back to its start
      if (id === 'tree' && (id !== hubTab || treeView !== 'tree' || decorOn)) { treeView = 'tree'; decorOn = false; decorPrev = {}; showHub('tree'); }
      else if (id !== hubTab || !hub) showHub(id);
      break;
    }
    case 'togame': closeToGame(); break;
    case 'autohang': autoHang(); break;
    case 'reset': resetProgress(el); break;
    case 'wsel': wSel(el); break;
    case 'wbuy': wBuy(el); break;
    case 'wundo': for (const kd in shopTry) delete shopTry[kd]; A.swap(); showHub('shop', { quiet: 1 }); break;
    case 'storyx': closeStory(); break;
    case 'delp': removePlayer(el); break;
    case 'mus': S.mus = !S.mus; A.setMusic(S.mus); persist(); paintToggle(el, 'mus'); break;
    case 'cb': S.cb = !S.cb; persist(); paintToggle(el, 'cb'); break;
    case 'vib': S.vib = S.vib === false; persist(); paintToggle(el, 'vib'); buzz(30); break;
    case 'achv': showAchv(el.dataset.id); break;
    case 'decor': decorMode(true); break;
    case 'decdone': decorMode(false); break;
    case 'dundo': decorPrev = {}; decorFocus = ''; A.swap(); showHub('tree', { quiet: 1 }); break;
    case 'dsel': decorPick(el.dataset.id); break;
    case 'dbuy': decorBuy(el); break;
    case 'snap': shareTree(el); break;
    case 'wgo': shopSel.cur = [el.dataset.kind, el.dataset.id]; showHub('shop'); break;
  }
}

// ---------- level setup & layout ----------
function setTheme(i) {
  const th = BB.THEMES[i]; if (G.th === th && bgCache) return;
  G.th = th; const st = document.documentElement.style;
  st.setProperty('--accent', th.accent); st.setProperty('--accent2', th.accent2); st.setProperty('--panel', th.panel);
  const mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = th.sky[0];
  renderScenes();
}
function renderScenes() { bgCache = BB.renderBoardBG(G.th, k * dpr); BB.renderBackdrop(bgc, G.th); }
function startLevel(n) {
  const L = G.L = n === 26 ? chDef() : levelDef(n); G.n = n;
  setTheme(L.theme); generate(L);
  spring.clear(); P.length = 0;
  Object.assign(G, { spd: 7, shots: L.shots, score: 0, shown: 0, got: 0, gotShown: 0, meter: 0, stash: null, shot: null, fallers: [], pops: [], flyers: [], runners: [], rockets: [], texts: [], shake: 0, freeze: 0, flash: 0, sleigh: null, rfx: null, sweep: null, gob: null, pend: 0, efx: null, paints: [], trail: [], popDelay: null, hp: S.helpers.includes(S.helper) ? S.helper : 'blitzy', campN: 0, chain: 0, chainT: 0, ss: null, ssT: rnd(12, 20), ssN: 0, swapT: 0, loadT: 1, recoil: 0, state: 'intro', inLevel: false, aim: Math.PI / 2, gkey: '', ver: G.ver + 1, idle: 0, saves: 0, lostRun: false });
  G.scroll = scrollTarget();
  G.goal = L.g === 'clear' ? G.B : L.placed; G.left = G.B;
  G.cur = { c: pick() }; G.nxt = { c: pick() };
  const base = G.B * (L.g === 'clear' ? 15 : 11);
  G.th2 = Math.round(base * 1.1 / 50) * 50; G.th3 = Math.round(base * 1.9 / 50) * 50;
  hudStatic(); renderMissions();
  if (!G.sim) { hideLast(); hideCallout(); paintPow(); }
}
// the helper button shows whichever helper you brought, with matching labels and tips
function paintPow() {
  const h = HP(), c = $('#rudSpr'); if (!c || !BB.spr) return;
  const w = Math.max(8, Math.round(c.offsetWidth * dpr)); c.width = c.height = w;
  c.getContext('2d').drawImage(BB.spr[h.spr], 0, 0, w, w);
  const b = $('#blitzy'); b.setAttribute('aria-label', `Arm ${h.name}`); b.dataset.hp = G.hp;
  $('#rudCall b').textContent = `${h.name === 'Blitzy' ? "Blitzy's" : h.name.replace(/^Santa's /, '') + "'s"} ready!`;
  $('#rudCall span').textContent = { blitzy: 'Tap to blast', sleigh: 'Tap to sweep a row', elf: 'Tap to paint', goblin: 'Tap to gobble' }[G.hp];
}
let resizeT = 0;
function setBoardH(h) {
  if (h === H) return;
  const dy = h - H; BB.setH(h); H = h; LY = BB.LY; FLOOR = H - 52; VIEWY = 508 + (H - 800) * .5;
  NXT.y = LY + 30; BIN.y = H - 92; CAMP_Y = BIN.y + 30; DASH_Y = LY - 34;
  // anything already standing on the snow moves down with it
  for (const u of G.runners || []) { u.y += dy; if (u.ty != null) u.ty += dy; if (u.hy != null) u.hy += dy; }
  if (G.L && G.state !== 'boot') G.scroll = scrollTarget();
}
function layout() {
  const wide = innerWidth >= 1000 && innerWidth > innerHeight * 1.15;
  document.body.classList.toggle('wide', wide);
  const pad = getComputedStyle($('#app')), px = p => parseFloat(pad[p]) || 0; // 10px a side, more around a notch
  const insY = px('paddingTop') + px('paddingBottom') - 20, insX = px('paddingLeft') + px('paddingRight') - 20;
  const availH = innerHeight - insY - (wide ? 24 : 80), availW = innerWidth - insX - (wide ? 2 * (250 + 28) + 24 : 20);
  // as tall as the screen allows: a taller board just means a longer shot up the tree
  setBoardH(Math.round(clamp(W * availH / availW, 800, 1060)));
  const kk = Math.max(.3, Math.min(availH / H, availW / W));
  const bw = Math.floor(W * kk), bh = Math.floor(H * kk);
  board.style.width = bw + 'px'; board.style.height = bh + 'px'; $('.hud').style.width = bw + 'px';
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cvs.width = Math.round(bw * dpr); cvs.height = Math.round(bh * dpr);
  k = bw / W;
  BB.makeSprites(k * dpr); railCache = BB.renderRail(k * dpr);
  // the power-up buttons show the actual bonus baubles they fire
  for (const [id, im] of [['rudSpr', BB.spr[HP().spr]], ['starSpr', BB.spr.star]]) {
    const c = $('#' + id), w = Math.max(8, Math.round(c.offsetWidth * dpr)); c.width = c.height = w;
    c.getContext('2d').drawImage(im, 0, 0, w, w);
  }
  if (G.th) renderScenes();
  if (bcard.classList.contains('show')) { bcard.querySelectorAll('.sheet [style*="display: none"]').forEach(e => { e.style.display = ''; }); fitCard(); }
}

// ---------- input ----------
let aiming = false;
function toLocal(e) { const rc = cvs.getBoundingClientRect(); return [(e.clientX - rc.left) / rc.width * W, (e.clientY - rc.top) / rc.height * H]; }
function setAim(x, y) { let a = Math.atan2(LY - y, x - LX); if (a < 0) a = x < LX ? Math.PI : 0; G.aim = clamp(a, .14, Math.PI - .14); }
cvs.addEventListener('pointerdown', e => {
  A.init(); hideBrief(); const [x, y] = toLocal(e);
  if (Math.hypot(x - LX, y - LY) < 36 || Math.hypot(x - NXT.x, y - NXT.y) < 28) { swap(); return; }
  aiming = true; try { cvs.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  setAim(x, y); G.showGuide = true;
});
cvs.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || aiming) { const [x, y] = toLocal(e); setAim(x, y); G.showGuide = true; } });
cvs.addEventListener('pointerup', e => {
  if (!aiming) return; aiming = false;
  const [, y] = toLocal(e);
  if (y < LY - 26) fire();
  if (e.pointerType !== 'mouse') G.showGuide = false;
});
cvs.addEventListener('pointercancel', () => { aiming = false; });
cvs.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !aiming) G.showGuide = false; });
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && b.dataset.act !== 'stay') act(b.dataset.act, +b.dataset.n || 0, b); });
// on a computer the menu floats over the game: a click anywhere outside it goes back to the game
ov.addEventListener('click', e => {
  if (innerWidth < 980 || !ov.querySelector('.hub') || ov.querySelector('.story-wrap')) return;
  const t = e.target; if (t === ov || t.classList.contains('hub') || t.classList.contains('hub-pane')) closeToGame();
});
document.addEventListener('input', e => { if (e.target.id === 'pname' && draft) draft.name = e.target.value; if (bm && e.target.dataset.mk) { bm[e.target.dataset.mk] = e.target.value; makerNote(); } });
document.addEventListener('focusin', e => { if (e.target.id === 'pname') e.target.select(); });
addEventListener('keydown', e => {
  A.init();
  const k2 = e.key.toLowerCase();
  if (e.target && e.target.id === 'pname') { if (k2 === 'enter') { e.preventDefault(); act('savep'); } return; }
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; // typing a message, not playing
  if (k2 === 'f' && !e.repeat && !e.ctrlKey && !e.metaKey) { goFull(); return; }
  if (ov.classList.contains('show')) { if (k2 === 'escape') { if (closeStory()) return; const x = ov.querySelector('.hub-x'); if (x) x.click(); else if (G.inLevel) resume(); } return; }
  if (bcard.classList.contains('show')) return;
  hideBrief();
  if (k2 === 'arrowleft' || k2 === 'a') keys.l = 1;
  else if (k2 === 'arrowright' || k2 === 'd') keys.r = 1;
  else if (k2 === ' ' || k2 === 'enter' || k2 === 'arrowup' || k2 === 'w') { e.preventDefault(); G.showGuide = true; fire(); }
  else if (k2 === 's' || k2 === 'arrowdown') swap();
  else if (k2 === 'r') arm('bomb');
  else if (k2 === 't') arm('star');
  else if (k2 === 'escape' || k2 === 'p') showPause();
});
addEventListener('keyup', e => { const k2 = e.key.toLowerCase(); if (k2 === 'arrowleft' || k2 === 'a') keys.l = 0; if (k2 === 'arrowright' || k2 === 'd') keys.r = 0; });
addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { layout(); fitPane(); }, 120); });
// on a phone, a tab never scrolls: the big picture on it (your tree, the calendar) shrinks to leave room for the rest
// on a phone, Decorate opens with the tree big (over half the screen). Scrolling down shrinks it until every
// control fits on screen, just as before; scrolling back up grows it again. The title and the tree card are pinned
// by the browser (sticky), and the card shrinks as one piece (a scale, so nothing is laid out again while you
// scroll): by exactly what you've scrolled, so the rows below always meet its bottom edge.
// Where the browser can tie an animation to scrolling, it does the scaling itself; elsewhere a scroll listener does
let dzKeep = 0;
const dzCSS = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()'));
function dzSetup() {
  const p = ov.querySelector('.hub-pane'), sh = p && p.querySelector('.sheet.decorating'); if (!sh) return;
  const keep = sh.classList.contains('dz') ? p.scrollTop : dzKeep;
  sh.classList.remove('dz'); p.onscroll = null; for (const v of ['--h0', '--big', '--E', '--kmin', '--kk', '--hdT', '--stT']) sh.style.removeProperty(v);
  if (innerWidth >= 980) return;
  const st = sh.querySelector('.cz-stage'), hd = sh.querySelector('.tree-head'), small = st.offsetHeight, h0 = sh.offsetHeight;
  const big = Math.max(small, Math.round(innerHeight * .56)), E = Math.round(big - small); if (E < 30) return;
  const set = (k, v) => sh.style.setProperty(k, v);
  set('--h0', h0 + 'px'); set('--big', big + 'px'); set('--E', E + 'px'); set('--kmin', (small / big).toFixed(4));
  p.scrollTop = 0; sh.classList.add('dz');
  const pad = parseFloat(getComputedStyle(p).paddingTop) || 0; // sticky counts from inside the panel's padding
  const top = el => el.getBoundingClientRect().top - p.getBoundingClientRect().top - p.clientTop - pad;
  set('--hdT', top(hd) + 'px'); set('--stT', top(st) + 'px');
  const upd = () => set('--kk', (1 - Math.min(E, Math.max(0, p.scrollTop)) / big).toFixed(4));
  p.scrollTop = Math.min(keep, E); if (!dzCSS) { upd(); p.onscroll = upd; }
}
addEventListener('resize', () => { if (ov.querySelector('.sheet.dz')) dzSetup(); });
function fitPane() {
  const p = ov.querySelector('.hub-pane'); if (!p) return;
  const el = p.querySelector('.tree-box, .p-play .doors'); if (!el) return;
  el.style.width = ''; if (innerWidth >= 980) return;
  const tall = el;
  for (let i = 0; i < 3; i++) {
    const over = p.scrollHeight - p.clientHeight; if (over <= 1) break;
    const w = el.getBoundingClientRect().width, h = tall.getBoundingClientRect().height;
    el.style.width = Math.max(w * .4, w * (h - over - 2) / h) + 'px';
  }
}
// a tip or popup always lands fully on screen: grown upwards from its button, then nudged in from any edge it would cross
function keepIn(el, pad = 8) {
  if (!el) return; el.style.translate = '';
  const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight;
  const dx = r.left < pad ? pad - r.left : r.right > W - pad ? Math.max(pad - r.left, W - pad - r.right) : 0;
  const dy = r.top < pad ? pad - r.top : r.bottom > H - pad ? Math.max(pad - r.top, H - pad - r.bottom) : 0;
  if (dx || dy) el.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
}
document.querySelectorAll('.pow').forEach(b => ['pointerenter', 'focusin'].forEach(e => b.addEventListener(e, () => keepIn(b.querySelector('.pow-tip')), { passive: true })));
// on a touch screen a tip opens only when you press and hold a helper button, and closes the moment you let go
// or touch anything else, so it can never be left covering the tree
let tipT = 0, tipHeld = null;
const tipOff = () => { clearTimeout(tipT); document.querySelectorAll('.pow.tipon').forEach(b => b.classList.remove('tipon')); };
addEventListener('pointerdown', e => {
  tipOff(); if (e.pointerType === 'mouse') return;
  const b = e.target.closest && e.target.closest('.pow'); if (!b) return;
  tipT = setTimeout(() => { keepIn(b.querySelector('.pow-tip')); b.classList.add('tipon'); tipHeld = b; A.click(); }, 450);
}, { capture: true, passive: true });
['pointerup', 'pointercancel'].forEach(ev => addEventListener(ev, () => { clearTimeout(tipT); if (tipHeld) { const b = tipHeld; tipHeld = null; setTimeout(() => b.classList.remove('tipon'), 1200); } }, { capture: true, passive: true }));
// a long press that showed the tip doesn't also arm the helper
addEventListener('click', e => { if (e.target.closest && e.target.closest('.pow') && document.querySelector('.pow.tipon')) { e.stopPropagation(); e.preventDefault(); } }, true);
// turned sideways on a phone: the "turn it upright" card covers the game, so pause it underneath
const sideways = matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
sideways.addEventListener('change', () => { if (sideways.matches && G.inLevel && G.state !== 'paused') showPause(); });
document.addEventListener('visibilitychange', () => { A.suspend(document.hidden); if (document.hidden && G.inLevel && G.state !== 'paused') showPause(); });

addEventListener('hashchange', () => { if (readGift()) showGift(); }); // a gift link opened while the game is already running

// ---------- loop & boot ----------
let last = performance.now();
function frame(now) {
  let dt = Math.min(.033, (now - last) / 1000); last = now;
  if (G.freeze > 0) { G.freeze -= dt; dt *= .08; }
  update(dt); draw();
  requestAnimationFrame(frame);
}
function start(data) {
  loadPlayers();
  let first = '';
  if (data && data.save && data.pid) { guest = data.pid === 'guest'; if (!guest) PL.cur = data.pid; load(data.save); }
  else if (PL.cur && PL.list.some(p => p.id === PL.cur)) load(PL.data[PL.cur]);
  else { PL.cur = null; load(null); first = PL.list.length ? 'players' : 'setup'; }
  A.sfxOn = S.sfx; A.musicOn = S.mus;
  document.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = IC[el.dataset.ic] || ''; });
  layout();
  startLevel(nextDoor());
  // every visit starts by asking who's playing (one tap on your tile); a live reload goes straight back
  welcome = () => { if (first === 'setup') showEditor(null, true); else if (PL.list.length && !(data && data.save)) showPlayers(); else showCalendar(); };
  if (readGift()) showGift(); else welcome();
  requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => ({ save: S, pid: guest ? 'guest' : PL.cur }));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start((window.claude && window.claude.hot && window.claude.hot.data) || {});

// ---------- offline play ----------
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { /* not allowed here (e.g. inside an embed): plays fine online */ }));

// ---------- dev: a greedy bot to sanity-check shot budgets (BB.debug.bot(n)) ----------
function botRun(n, hp) {
  G.sim = true; startLevel(n); G.state = 'aim'; if (hp) G.hp = hp;
  let guard = 0, used = 0, uses = 0, lastFull = 0, d4 = 0, d6 = 0, d8 = 0; const gaps = []; // shots it takes the helper to (re)charge
  const fin = o => { G.sim = false; return Object.assign(o, { uses, gaps, d4, d6, d8 }); };
  while (guard++ < 400) {
    if (won()) return fin({ win: 1, left: G.shots, score: G.score, used });
    if (G.shots <= 0) return fin({ win: 0, got: G.got, goal: G.goal, left: count(), used });
    // with a helper along, the bot calls it as soon as it's charged
    if (hp && G.meter >= 100) {
      gaps.push(used - lastFull); uses++; G.meter = 0;
      let best = { v: -1e9, a: Math.PI / 2 };
      for (let i = 0; i < 48; i++) {
        const a = .16 + (Math.PI - .32) * i / 47, tr = trace(a); if (!tr || !tr.cell) continue;
        const saved = G.grid, sv = { score: G.score, got: G.got, shots: G.shots, meter: G.meter }, before = count();
        G.grid = saved.map(row => row.map(w => w && Object.assign({}, w)));
        place(tr.cell, { sp: 'bomb' }, 0, 0);
        const v = (before - count()) + (G.got - sv.got) * 25 + (G.shots - sv.shots) * 3 + Math.random() * .3;
        G.grid = saved; Object.assign(G, sv);
        if (v > best.v) best = { v, a };
      }
      const tr = trace(best.a); if (tr && tr.cell) place(tr.cell, { sp: 'bomb' }, 0, 0);
      G.scroll = scrollTarget(); lastFull = used;
      continue;
    }
    used++;
    let best = { v: -1e9, a: Math.PI / 2, sw: 0 };
    for (const sw of [0, 1]) {
      const b = sw ? G.nxt : G.cur;
      for (let i = 0; i < 48; i++) {
        const a = .16 + (Math.PI - .32) * i / 47, tr = trace(a); if (!tr || !tr.cell) continue;
        const saved = G.grid, sv = { score: G.score, got: G.got, shots: G.shots, meter: G.meter };
        G.grid = saved.map(row => row.map(w => w && Object.assign({}, w)));
        const before = count(), [r, c] = tr.cell;
        let same = 0; const nb = nbrs(r, c); for (let j = 0; j < nb.length; j += 2) { const w = get(nb[j], nb[j + 1]); if (w && w.c === b.c) same++; }
        place(tr.cell, b, 0, 0);
        const v = (before + 1 - count()) + (G.got - sv.got) * 25 + (G.shots - sv.shots) * 3 + same * .4 + Math.random() * .3;
        G.grid = saved; Object.assign(G, sv);
        if (v > best.v) best = { v, a, sw };
      }
    }
    if (best.sw) [G.cur, G.nxt] = [G.nxt, G.cur];
    G.shots--; const b = G.cur; G.cur = G.nxt; G.nxt = { c: pick() };
    const tr = trace(best.a); if (tr && tr.cell) { const res = place(tr.cell, b, 0, 0); if (res && res.drops >= 4) d4++; if (res && res.drops >= 6) d6++; if (res && res.drops >= 8) d8++; }
    G.scroll = scrollTarget();
  }
  return fin({ win: 0, stuck: 1 });
}
// only when the game is run from this computer, so the live site has no test tools in its console
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) BB.debug = {
  G, get S() { return S; },
  freeDeer(max = 9) { // dev: free frozen reindeer straight away, to watch the campfire
    for (let r = 0; r < G.grid.length; r++) for (let c = 0; c < (G.grid[r] || []).length; c++) { const w = G.grid[r][c]; if (w && w.t === 'deer' && max-- > 0) { G.grid[r][c] = null; release(r, c, w); } }
  },
  step(sec = 1, aim, shoot) { if (aim !== undefined) { G.aim = aim; G.showGuide = true; } if (shoot) fire(); for (let i = 0; i < sec * 60; i++) update(1 / 60); draw(); return [G.state, G.shots, G.score, G.left]; },
  levelDef, dash: () => dash(), finish: () => finish(), lose: () => showLose(), play: n => playDoor(n), day: d => { dayOver = d; }, goal: () => nextGoal(), achv: () => checkAchv(), hub: t => showHub(t),
  // how often a reindeer dash would come: shots with big drops, per door, played by the bot
  dashStats(doors = [2, 5, 8, 11, 14, 18, 22], trials = 3) {
    let d4 = 0, d6 = 0, d8 = 0, shots = 0, runs = 0;
    for (const n of doors) for (let i = 0; i < trials; i++) { const r = botRun(n); runs++; shots += r.used; d4 += r.d4; d6 += r.d6; d8 += r.d8; }
    startLevel(Math.min(S.un, 25));
    return { runs, shotsPerDoor: +(shots / runs).toFixed(1), perDoor: { 'drops 4+': +(d4 / runs).toFixed(2), 'drops 6+': +(d6 / runs).toFixed(2), 'drops 8+': +(d8 / runs).toFixed(2) } };
  },
  // how a helper plays: wins, how often it's called, and the shots between charges
  helperStats(hp, doors = [3, 6, 9, 12, 16, 20, 24], trials = 3) {
    const out = { hp, wins: 0, runs: 0, uses: 0, shots: 0, gaps: [] };
    for (const n of doors) for (let i = 0; i < trials; i++) { const r = botRun(n, hp); out.runs++; out.wins += r.win; out.uses += r.uses; out.shots += r.used; out.gaps.push(...r.gaps); }
    const g = out.gaps, first = []; // (the first gap is the first charge of the door)
    out.avgGap = g.length ? +(g.reduce((a, b) => a + b, 0) / g.length).toFixed(1) : 0;
    out.quick = g.filter(x => x <= 2).length; out.winRate = +(out.wins / out.runs).toFixed(2); out.usesPerDoor = +(out.uses / out.runs).toFixed(1); out.shotsPerDoor = +(out.shots / out.runs).toFixed(1);
    delete out.gaps; void first; startLevel(Math.min(S.un, 25)); return out;
  },
  bot(n, trials = 5) {
    const res = []; for (let i = 0; i < trials; i++) res.push(botRun(n));
    const wins = res.filter(r => r.win);
    const out = { n, shots: levelDef(n).shots === undefined ? G.L.shots : G.L.shots, B: G.B, winRate: wins.length / trials, avgLeft: wins.length ? +(wins.reduce((a, r) => a + r.left, 0) / wins.length).toFixed(1) : 0, avgScore: wins.length ? Math.round(wins.reduce((a, r) => a + r.score, 0) / wins.length) : 0, used: +(res.reduce((a, r) => a + r.used, 0) / trials).toFixed(1), th2: G.th2, th3: G.th3 };
    startLevel(n); return out;
  },
};
})();
