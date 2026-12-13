/* Bauble Burst - the bauble maker: parts, drawing, and the link that carries one to a friend.
   A bauble is seven choices (shape, colour, pattern, cap, extra, paint, finish). It's drawn as one SVG
   (viewBox 0 0 100 125, hanging from a string at the top) and travels inside the link itself, so
   sending one needs no server: the part codes below are therefore permanent. Add new ones, never
   reuse or change an old code. */
(() => {
'use strict';
const BB = window.BB = window.BB || {};

// ---------- rarity ----------
const RARE = [
  { n: 'Common', c: '#a9bbe0' }, { n: 'Rare', c: '#5cc8ff' }, { n: 'Epic', c: '#c98bff' }, { n: 'Legendary', c: '#ffd166' },
];

// ---------- parts: no door and no price = yours from the start; door = earned by clearing it (or bought early);
// price without a door = only ever unlocked with coins ----------
const SHAPES = [
  { id: 'r', n: 'Round', adj: 'Bauble', top: 36, d: 'M50 36a36 36 0 1 1 0 72a36 36 0 1 1 0-72z' },
  { id: 'v', n: 'Oval', adj: 'Oval', top: 34, d: 'M50 34C67 34 79 52 79 76C79 100 66 115 50 115C34 115 21 100 21 76C21 52 33 34 50 34z' },
  { id: 'b', n: 'Bell', adj: 'Bell', top: 37, d: 'M50 37C64 37 72 46 74 60C76 77 79 86 89 94Q93 102 84 102H16Q7 102 11 94C21 86 24 77 26 60C28 46 36 37 50 37z', hl: [39, 54], under: u => `<circle cx="50" cy="104" r="9" fill="url(#${u}m)"/>` },
  { id: 'q', n: 'Box', adj: 'Box', top: 39, d: 'M27 39H73Q86 39 86 52V97Q86 110 73 110H27Q14 110 14 97V52Q14 39 27 39z', hl: [29, 55] },
  { id: 'd', n: 'Teardrop', adj: 'Teardrop', door: 3, top: 34, d: 'M50 34C71 34 84 48 84 65C84 85 64 99 50 121C36 99 16 85 16 65C16 48 29 34 50 34z' },
  { id: 'o', n: 'Onion', adj: 'Onion Dome', door: 8, top: 34, d: 'M50 34C60 34 62 42 70 49C80 57 87 64 87 75C87 91 71 100 60 105C54 108 52 113 50 121C48 113 46 108 40 105C29 100 13 91 13 75C13 64 20 57 30 49C38 42 40 34 50 34z' },
  { id: 'h', n: 'Heart', adj: 'Heart', door: 14, rar: 1, top: 48, d: 'M50 115C22 95 11 78 11 61C11 46 22 37 33 37C41 37 47 41 50 49C53 41 59 37 67 37C78 37 89 46 89 61C89 78 78 95 50 115z' },
  { id: 't', n: 'Tree', adj: 'Tree', price: 120, rar: 1, top: 37, fy: 18, d: 'M46.5 39Q50 34 53.5 39L67 56Q69 60 64 60H62L77 79Q79 83 74 83H71L88 104Q91 110 84 110H16Q9 110 12 104L29 83H26Q21 83 23 79L38 60H36Q31 60 33 56z', hl: [44, 58], under: () => '<rect x="43" y="106" width="14" height="13" rx="2.5" fill="#7a4526"/>' },
  { id: 's', n: 'Star', adj: 'Star', hl: [44, 57], price: 120, rar: 1, top: 38, d: 'M45.5 39Q50 30 54.5 39L61.5 54.5L78.5 56.5Q88.5 58 81.5 65.5L69 77L72.5 94Q74 104 65 99.5L50 91L35 99.5Q26 104 27.5 94L31 77L18.5 65.5Q11.5 58 21.5 56.5L38.5 54.5z' },
  { id: 'g', n: 'Gem', adj: 'Gem', price: 260, rar: 2, top: 42, d: 'M31 42H69L90 65L50 119L10 65z', facet: 'M10 65H90M31 42L36 65L50 119L64 65L69 42M36 65L50 42L64 65' },
];
// light, base, dark; or a list of stops for glass with more than one colour
const GLASS = [
  { id: 'r', n: 'Ruby', c: ['#ff9aae', '#e8173f', '#5e0016'] },
  { id: 'p', n: 'Pine', c: ['#a6f5c6', '#17ad5c', '#033d1c'] },
  { id: 's', n: 'Sapphire', c: ['#a8d6ff', '#2a7ff2', '#06276b'] },
  { id: 'o', n: 'Orange', c: ['#ffd9a0', '#ff8a1f', '#7d2c00'] },
  { id: 'k', n: 'Sky', c: ['#e6faff', '#62c6f2', '#115a86'] },
  { id: 'h', n: 'Cocoa', c: ['#d9ab85', '#85502f', '#2e1508'] },
  { id: 'l', n: 'Lemon', c: ['#fffcd6', '#ffe14d', '#8f6a00'] },
  { id: 'v', n: 'Lilac', c: ['#f6ebff', '#c9a2f7', '#5a3290'] },
  { id: 'g', n: 'Gold', door: 2, c: ['#fff3b0', '#f7b500', '#7a4300'] },
  { id: 'm', n: 'Plum', door: 5, c: ['#e0bdff', '#9a45f0', '#33086b'] },
  { id: 'f', n: 'Frost', door: 9, c: ['#ffffff', '#d3e6f5', '#5d7d9c'] },
  { id: 'b', n: 'Blush', door: 12, rar: 1, c: ['#ffe3ee', '#ff8fb8', '#8c2453'] },
  { id: 't', n: 'Teal', door: 16, rar: 1, c: ['#b4fff2', '#12b3a8', '#03403f'] },
  { id: 'c', n: 'Copper', door: 21, rar: 2, c: ['#ffd9b8', '#d9763a', '#4f1d06'] },
  { id: 'n', n: 'Midnight', price: 120, rar: 1, c: ['#7f93ea', '#1d2a72', '#050924'] },
  { id: 'u', n: 'Sunset', price: 240, rar: 2, g: ['#ffd76a', '#ff7a59', '#d23b8c', '#5b2a9d'] },
  { id: 'a', n: 'Aurora', price: 450, rar: 3, g: ['#5cffc4', '#2fb8e8', '#7c5cff', '#ff6ad5'] },
];
// metal for the cap: light, base, dark
const TRIMS = [
  { id: 'g', n: 'Gold', m: ['#fff3c4', '#f0bd3a', '#8a5a0c'] },
  { id: 's', n: 'Silver', m: ['#ffffff', '#c3cfe0', '#63728c'] },
  { id: 'w', n: 'White', m: ['#ffffff', '#f3f6fb', '#a9b6cc'] },
  { id: 'e', n: 'Emerald', m: ['#b9f7d0', '#1fa35c', '#06401f'] },
  { id: 'r', n: 'Cranberry', door: 6, m: ['#ffb3c1', '#e8395c', '#6d0a22'] },
  { id: 'm', n: 'Mint', door: 13, rar: 1, m: ['#e4fff2', '#6fe0ac', '#1c6b48'] },
  { id: 'p', n: 'Rose Gold', door: 19, rar: 1, m: ['#fff0ea', '#f0a58e', '#8a4434'] },
  { id: 'i', n: 'Black Ice', door: 24, rar: 2, m: ['#a8d8ff', '#33476b', '#0a1226'] },
  { id: 'a', n: 'Rainbow', price: 220, rar: 2, m: ['#fff3c4', '#f0bd3a', '#5b3a8d'], rain: 1 },
];
// what the pattern is painted in. Links made before paint was its own choice used the cap's colour, so every
// cap above that existed then has a paint with the same code.
const RAIN = ['#ff6b8a', '#ffd166', '#7dff9a', '#5cc8ff', '#d39bff'];
const PAINTS = [
  { id: 'g', n: 'Gold', ink: '#ffe08a', like: 'g' }, { id: 's', n: 'White', ink: '#ffffff', like: 'f' }, { id: 'r', n: 'Red', ink: '#ff4d6d', like: 'ro' },
  { id: 'm', n: 'Mint', ink: '#a6ffd6', like: 't' }, { id: 'p', n: 'Peach', ink: '#ffd0c0', like: 'b' }, { id: 'b', n: 'Blue', ink: '#7cc4ff', like: 'skm' },
  { id: 'i', n: 'Midnight', ink: '#16233f', like: 'nmh' }, { id: 'a', n: 'Rainbow', price: 220, rar: 2, ink: '#ffd166', rain: 1, like: 'ua' },
];
const FINISHES = [
  { id: 's', n: 'Shiny' }, { id: 'm', n: 'Matte' }, { id: 'g', n: 'Glitter' }, { id: 'p', n: 'Pearl', price: 120, rar: 1 },
];

const flake = (x, y, r, w = 2) => `<path d="${[0, 60, 120].map(a => { const c = Math.cos(a * Math.PI / 180) * r, s = Math.sin(a * Math.PI / 180) * r; return `M${(x - s).toFixed(1)} ${(y - c).toFixed(1)}L${(x + s).toFixed(1)} ${(y + c).toFixed(1)}`; }).join('')}${[0, 60, 120, 180, 240, 300].map(a => { const t = a * Math.PI / 180, p = (q, u) => { const px = Math.sin(t) * q + Math.cos(t) * u, py = -Math.cos(t) * q + Math.sin(t) * u; return `${(x + px).toFixed(1)} ${(y + py).toFixed(1)}`; }; return `M${p(r * .9, -r * .26)}L${p(r * .58, 0)}L${p(r * .9, r * .26)}`; }).join('')}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const star = (x, y, r, k = .45) => `<path d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * k : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('')}z"/>`;
const heart = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 9C-9 2-10-2-10-5A5.5 5.5 0 0 1 0-6A5.5 5.5 0 0 1 10-5C10-2 9 2 0 9z"/>`;
const twinkle = (x, y, r) => `<path d="M${x} ${y - r}L${x + r * .24} ${y - r * .24}L${x + r} ${y}L${x + r * .24} ${y + r * .24}L${x} ${y + r}L${x - r * .24} ${y + r * .24}L${x - r} ${y}L${x - r * .24} ${y - r * .24}z"/>`;
const arc = (y, bow = 12) => `M6 ${y}Q50 ${y + bow} 94 ${y}`; // a line that follows the roundness of the glass
const f = 'fill="currentColor"', s = 'stroke="currentColor"';
// patterns are drawn in currentColor (the trim's ink) and clipped to the glass
const PATTERNS = [
  { id: 'n', n: 'Plain', adj: '', svg: () => '' },
  { id: 'd', n: 'Dots', adj: 'Dotted', svg: () => `<g ${f} opacity=".9">${[47, 62, 77, 92, 107].map((y, r) => [14, 32, 50, 68, 86].map((x, i) => `<circle cx="${x + (r % 2 ? 9 : 0)}" cy="${y + 4 - Math.abs(x - 50) * .08}" r="${3.6 - Math.abs(x - 50) * .02}"/>`).join('')).join('')}</g>` },
  { id: 'q', n: 'Diamonds', adj: 'Harlequin', svg: () => `<path ${f} opacity=".92" d="${[44, 58, 72, 86, 100, 114].map((y, r) => [8, 22, 36, 50, 64, 78, 92].map(x => `M${x + (r % 2 ? 7 : 0)} ${y - 9}l4.6 9l-4.6 9l-4.6-9z`).join('')).join('')}"/>` },
  { id: 'o', n: 'Swirls', adj: 'Swirly', svg: () => `<g ${s} fill="none" stroke-width="3" stroke-linecap="round">${[[50, 74, 1.25, 0], [23, 62, .8, 150], [77, 61, .8, 40], [30, 95, .75, 250], [72, 95, .8, 200], [50, 47, .6, 90]].map(([x, y, k, a]) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${k})" d="M0 0a2.5 2.5 0 0 1 5 0a5 5 0 0 1-10 0a7.5 7.5 0 0 1 15 0a10 10 0 0 1-20 0"/>`).join('')}</g>` },
  { id: 'e', n: 'Trees', adj: 'Forest', svg: () => `<path ${f} d="${[[50, 73, 1.5], [24, 66, 1], [76, 66, 1], [34, 95, .95], [66, 95, .95], [50, 47, .7], [12, 88, .7], [88, 88, .7]].map(([x, y, k]) => { const n = v => +(v * k).toFixed(1); return `M${x} ${n(-11) + y}l${n(7)} ${n(9)}h${n(-3)}l${n(5)} ${n(8)}h${n(-7)}v${n(4)}h${n(-4)}v${n(-4)}h${n(-7)}l${n(5)} ${n(-8)}h${n(-3)}z`; }).join('')}"/>` },
  { id: 'y', n: 'Snowfall', adj: 'Snowy', svg: () => `<g ${f}>${[[50, 70, 4.2], [33, 58, 3], [66, 56, 3.4], [22, 74, 3.6], [78, 75, 2.8], [40, 86, 3.4], [61, 89, 4], [50, 47, 2.4], [28, 92, 2.4], [74, 94, 2.4], [51, 103, 3], [42, 71, 1.6], [58, 78, 1.8], [35, 73, 1.4], [66, 68, 1.6], [26, 63, 1.3], [57, 60, 1.6], [43, 54, 1.5], [74, 64, 1.5], [50, 92, 1.5], [33, 83, 1.4], [70, 84, 1.6], [86, 66, 2], [14, 64, 2], [41, 99, 1.5], [62, 102, 1.4], [84, 86, 1.6], [17, 85, 1.6]].map(([x, y, q]) => `<circle cx="${x}" cy="${y}" r="${q}"/>`).join('')}</g>` },
  { id: 'b', n: 'Band', adj: 'Banded', svg: () => `<g ${s} fill="none"><path d="${arc(73)}" stroke-width="24"/><path d="${arc(54)}" stroke-width="2.6"/><path d="${arc(92)}" stroke-width="2.6"/></g>` },
  { id: 'k', n: 'Checks', adj: 'Checked', svg: () => `<path ${f} opacity=".92" d="${Array.from({ length: 8 }, (_, r) => Array.from({ length: 5 }, (_, c) => `M${5 + c * 22 + (r % 2 ? 11 : 0)} ${33 + r * 11}h11v11h-11z`).join('')).join('')}"/>` },
  { id: 's', n: 'Stripes', adj: 'Striped', door: 1, svg: () => `<g ${s} fill="none"><path d="${arc(54)}" stroke-width="4"/><path d="${arc(71)}" stroke-width="13"/><path d="${arc(88)}" stroke-width="4"/></g><g fill="#000" opacity=".28">${[20, 35, 50, 65, 80].map(x => `<circle cx="${x}" cy="${77 - Math.abs(x - 50) * .07}" r="2.6"/>`).join('')}</g>` },
  { id: 'z', n: 'Zigzag', adj: 'Zigzag', door: 4, svg: () => `<g ${s} fill="none" stroke-linejoin="round" stroke-linecap="round">${[[58, 4.5], [74, 6], [91, 4.5]].map(([y, w]) => `<path stroke-width="${w}" d="${Array.from({ length: 13 }, (_, i) => `${i ? 'L' : 'M'}${8 + i * 7} ${y + (i % 2 ? -5 : 5) - Math.abs(i - 6) * .5}`).join('')}"/>`).join('')}</g>` },
  { id: 'f', n: 'Snowflakes', adj: 'Snowflake', door: 7, svg: () => `<g ${s}>${flake(50, 73, 17, 2.8)}${flake(24, 62, 8, 1.8)}${flake(76, 60, 8, 1.8)}${flake(30, 92, 7, 1.7)}${flake(72, 91, 7, 1.7)}${flake(50, 48, 6, 1.6)}</g>` },
  { id: 'a', n: 'Stars', adj: 'Starry', door: 11, rar: 1, svg: () => `<g ${f}>${star(50, 73, 14)}${star(26, 63, 7)}${star(74, 60, 8)}${star(31, 90, 6.5)}${star(70, 91, 7)}${star(50, 49, 5.5)}${star(50, 101, 5)}${star(16, 78, 4)}${star(85, 76, 4)}</g>` },
  { id: 'w', n: 'Ribbons', adj: 'Ribboned', door: 15, rar: 1, svg: () => `<g ${s} fill="none" stroke-linecap="round"><path stroke-width="7" d="M4 62C22 46 34 80 52 64S82 48 98 62"/><path stroke-width="3" opacity=".75" d="M4 74C22 58 34 92 52 76S82 60 98 74"/><path stroke-width="7" d="M4 92C22 76 34 110 52 94S82 78 98 92"/></g>` },
  { id: 'h', n: 'Hearts', adj: 'Sweetheart', door: 18, rar: 1, svg: () => `<g ${f}>${heart(50, 74, 1.35)}${heart(25, 64, .6)}${heart(75, 64, .6)}${heart(31, 91, .52)}${heart(69, 91, .52)}${heart(50, 50, .46)}${heart(50, 101, .42)}</g>` },
  { id: 'c', n: 'Candy Cane', adj: 'Candy Cane', door: 22, rar: 2, svg: () => `<g ${s} stroke-width="8">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => `<path d="M${50 + i * 19 - 34} 122Q${50 + i * 19 - 4} 80 ${50 + i * 19 + 30} 30" fill="none"/>`).join('')}</g><g stroke="#fff" stroke-width="1.6" opacity=".7">${[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => `<path d="M${50 + i * 19 - 26} 122Q${50 + i * 19 + 4} 80 ${50 + i * 19 + 38} 30" fill="none"/>`).join('')}</g>` },
  { id: 't', n: 'Tartan', adj: 'Tartan', price: 120, rar: 1, svg: () => `<g ${s} fill="none"><g stroke-width="10" opacity=".42"><path d="${arc(56)}"/><path d="${arc(84)}"/><path d="M34 30Q28 74 34 122M66 30Q72 74 66 122"/></g><g stroke-width="1.8"><path d="${arc(46)}"/><path d="${arc(70)}"/><path d="${arc(98)}"/><path d="M50 30V122M19 30Q10 74 19 122M81 30Q90 74 81 122"/></g></g>` },
  { id: 'v', n: 'Village', adj: 'Village', price: 260, rar: 2, svg: () => `<g><circle cx="70" cy="55" r="7" fill="#fff6c8"/><circle cx="67" cy="53" r="6.4" fill="#000" opacity=".16"/><g fill="#fff">${[[22, 58], [34, 48], [46, 60], [56, 47], [82, 70], [28, 70], [60, 66], [14, 72], [88, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5"/>`).join('')}</g><path d="M4 88Q28 74 50 84T98 80V125H4z" fill="#dfeaff"/><g fill="#12402a"><path d="M22 70l7 12h-4l6 10H13l6-10h-4z"/><path d="M79 66l7 12h-4l6 11H70l6-11h-4z"/></g><rect x="38" y="78" width="20" height="15" fill="#7a3b22"/><path d="M34 80L48 66L62 80z" fill="#fff"/><rect x="42" y="82" width="5" height="5" fill="#ffd257"/><rect x="50" y="82" width="5" height="5" fill="#ffd257"/><path d="M4 98Q30 86 56 95T98 92V125H4z" fill="#fff"/><path d="${arc(45, 7)}" ${s} stroke-width="2.6" fill="none"/></g>` },
  { id: 'x', n: 'Starlight', adj: 'Starlit', price: 450, rar: 3, svg: () => { let o = '', q = 7; const r = () => (q = q * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) o += `<circle cx="${(10 + r() * 80).toFixed(1)}" cy="${(36 + r() * 78).toFixed(1)}" r="${(.5 + r() * 1.1).toFixed(1)}" opacity="${(.4 + r() * .6).toFixed(2)}"/>`; return `<g fill="#fff">${o}</g><path d="M22 66L38 55L54 63L70 52M54 63L60 82L44 95L30 86" ${s} stroke-width="1.2" fill="none" opacity=".75"/><g ${f}>${twinkle(22, 66, 5)}${twinkle(38, 55, 6)}${twinkle(54, 63, 9)}${twinkle(70, 52, 6)}${twinkle(60, 82, 7)}${twinkle(44, 95, 6)}${twinkle(30, 86, 5)}</g>`; } },
];
// finishing touches are placed from the top of the glass (y 0 = where the cap meets it)
const leaf = 'M0 0C-6-9-16-10-24-5C-20-4-20 0-22 4C-17 2-14 4-13 8C-9 4-4 3 0 0z';
const TOUCHES = [
  { id: 'n', n: 'None', adj: '', svg: () => '' },
  { id: 'b', n: 'Ribbon Bow', svg: () => `<g><path d="M-2 2L-13 25L-6 22L-2 28L3 4zM2 2L13 25L6 22L2 28L-3 4z" fill="#b80f2e"/><path d="M0 0C-9-15-29-14-27-2C-25 9-9 8 0 0zM0 0C9-15 29-14 27-2C25 9 9 8 0 0z" fill="#e8264a"/><path d="M-4-2C-11-9-21-9-21-3M4-2C11-9 21-9 21-3" stroke="#ff9aae" stroke-width="2" fill="none" stroke-linecap="round"/><circle r="5.5" fill="#ff5a78"/></g>` },
  { id: 'm', n: 'Smile', face: 1, svg: () => `<g><circle cx="-13" cy="27" r="5.6" fill="#fff"/><circle cx="13" cy="27" r="5.6" fill="#fff"/><circle cx="-12" cy="28" r="3.6" fill="#1b0f08"/><circle cx="14" cy="28" r="3.6" fill="#1b0f08"/><circle cx="-13.4" cy="26.4" r="1.3" fill="#fff"/><circle cx="12.6" cy="26.4" r="1.3" fill="#fff"/><ellipse cx="-20" cy="38" rx="4.6" ry="3" fill="#ff8fa8" opacity=".85"/><ellipse cx="20" cy="38" rx="4.6" ry="3" fill="#ff8fa8" opacity=".85"/><path d="M-10 38Q0 42 10 38Q8 51 0 51Q-8 51-10 38z" fill="#6b0f1c" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></g>` },
  { id: 'f', n: 'Scarf', clip: 1, svg: () => `<path d="M-50 5Q0 23 50 5V19Q0 38-50 19z" fill="#d81e3c"/><path d="M-36 9.4l-2 14M-24 12l-1 14M-12 13.7v14.5M0 14v14.5M12 13.7v14.5M24 12l1 14M36 9.4l2 14" stroke="#fff" stroke-width="3.4" opacity=".9"/>`, over: () => `<g transform="translate(13 20) rotate(-9)"><path d="M-7-2H7V29H-7z" fill="#d81e3c"/><path d="M-7 5H7M-7 14H7M-7 23H7" stroke="#fff" stroke-width="3.4" opacity=".9"/><path d="M-5.5 29v5M-2 29v5M2 29v5M5.5 29v5" stroke="#d81e3c" stroke-width="2"/></g>` },
  { id: 't', n: 'Gold Star', face: 1, svg: () => `<g fill="#ffd042" stroke="#fff3c4" stroke-width="2" stroke-linejoin="round">${star(0, 36, 20, .5)}</g><g fill="#e09a10" opacity=".55"><path d="M0 16V36L-11.8 52.2L0 46L11.8 52.2L0 36L19 30L6 28z"/></g>` },
  { id: 'i', n: 'Snowflake', face: 1, svg: () => `<g stroke="#2b5c8f" opacity=".35">${flake(0, 37.5, 20, 6)}</g><g stroke="#fff">${flake(0, 36, 20, 4)}</g>` },
  { id: 'o', n: 'Canes', svg: () => [-1, 1].map(q => `<g transform="translate(${q * 3} 4) scale(${q} 1) rotate(28)" fill="none" stroke-linecap="round"><path d="M0 26V-3a6.5 6.5 0 0 1 13 0v3" stroke="#fff" stroke-width="6"/><path d="M0 26V-3a6.5 6.5 0 0 1 13 0v3" stroke="#e8264a" stroke-width="6" stroke-dasharray="4.2 4.8" stroke-linecap="butt"/></g>`).join('') + '<circle cx="0" cy="9" r="4.5" fill="#1c8a4a"/>' },
  { id: 'u', n: 'Mistletoe', svg: () => `<g>${[-62, -24, 24, 62].map(a => `<path transform="rotate(${a})" d="M0 0C-7 7-7 20 0 27C7 20 7 7 0 0z" fill="${Math.abs(a) > 40 ? '#3f9b57' : '#5cbf70'}" stroke="#1d6636" stroke-width="1"/>`).join('')}<circle cx="-5" cy="5" r="4.2" fill="#fff"/><circle cx="5" cy="5" r="4.2" fill="#f2f6ff"/><circle cx="0" cy="11" r="4.2" fill="#fff"/><path d="M-9-1Q0 5 9-1" stroke="#d81e3c" stroke-width="4" fill="none" stroke-linecap="round"/></g>` },
  { id: 'h', n: 'Holly', door: 10, svg: () => `<g><path d="${leaf}" fill="#1c8a4a"/><path d="${leaf}" fill="#2bb063" transform="scale(-1 1)"/><path d="M-3-1Q-12-6-20-3M3-1Q12-6 20-3" stroke="#0d5a2c" stroke-width="1.2" fill="none"/><circle cx="-4.5" cy="1" r="4.6" fill="#d81e3c"/><circle cx="4.5" cy="0" r="4.6" fill="#f0354f"/><circle cx="0" cy="6.5" r="4.6" fill="#c8102e"/><g fill="#fff" opacity=".75"><circle cx="-6" cy="-.5" r="1.2"/><circle cx="3" cy="-1.5" r="1.2"/><circle cx="-1.4" cy="5" r="1.2"/></g></g>` },
  { id: 's', n: 'Snow Cap', door: 17, rar: 1, clip: 1, svg: () => `<path d="M-50-16H50V16C44 23 39 12 33 15C27 18 28 29 21 28C14 27 17 15 9 14C2 13 4 22-3 22C-10 22-8 13-15 14C-22 15-19 26-26 26C-33 26-31 14-38 15C-43 16-45 22-50 16z" fill="#fff"/><path d="M-50 12C-45 18-43 12-38 11C-31 10-33 22-26 22C-19 22-22 11-15 10C-8 9-10 18-3 18C4 18 2 9 9 10C17 11 14 23 21 24C28 25 27 14 33 11C39 8 44 19 50 12V16C44 23 39 12 33 15C27 18 28 29 21 28C14 27 17 15 9 14C2 13 4 22-3 22C-10 22-8 13-15 14C-22 15-19 26-26 26C-33 26-31 14-38 15C-43 16-45 22-50 16z" fill="#bcd6f2"/>` },
  { id: 'j', n: 'Jingle Bells', door: 20, rar: 1, svg: () => `<g><path d="M0-2Q-14 2-17 11M0-2Q14 2 17 11" stroke="#d81e3c" stroke-width="2.6" fill="none"/>${[[-17, 16], [17, 16], [0, 12]].map(([x, y]) => `<g transform="translate(${x} ${y})"><circle r="7.5" fill="#f2b705"/><circle r="7.5" fill="none" stroke="#9a6400" stroke-width="1"/><ellipse cx="-2.5" cy="-3" rx="2.6" ry="1.8" fill="#fff6c8"/><path d="M-6 1.5H6" stroke="#9a6400" stroke-width="1.3"/><circle cy="3.6" r="1.6" fill="#5a3400"/></g>`).join('')}</g>` },
  { id: 'l', n: 'Fairy Lights', door: 23, rar: 2, clip: 1, svg: () => `<g><path d="M-44 18Q0 46 44 16M-44 46Q0 74 44 44" stroke="#14351f" stroke-width="1.8" fill="none"/>${[[-33, 24.5, 0], [-17, 30, 1], [0, 31.5, 2], [17, 29.5, 3], [33, 23, 4], [-33, 52.5, 3], [-17, 58, 4], [0, 59.5, 0], [17, 57.5, 1], [33, 51, 2]].map(([x, y, c]) => { const k = ['#ff4d5e', '#ffd166', '#5cc8ff', '#7dff9a', '#ff9cf0'][c]; return `<circle cx="${x}" cy="${y + 3}" r="7" fill="${k}" opacity=".32"/><ellipse class="fl" cx="${x}" cy="${y + 3}" rx="2.9" ry="3.9" fill="${k}"/><circle cx="${x - .8}" cy="${y + 1.7}" r=".9" fill="#fff"/>`; }).join('')}</g>` },
  { id: 'w', n: 'Glow', door: 25, rar: 3, back: 1, svg: u => `<g class="wg"><circle cy="36" r="58" fill="url(#${u}h)"/></g>`, over: () => `<g fill="#fff6c8" class="tw">${[[-42, 4, 7], [43, 14, 8], [-40, 62, 6], [38, 68, 7], [30, -10, 5]].map(([x, y, r]) => twinkle(x, y, r)).join('')}</g>` },
  { id: 'r', n: 'Reindeer', face: 1, price: 140, rar: 1, behind: () => `<g stroke="#b98149" stroke-width="4" stroke-linecap="round" fill="none"><path d="M-13 4Q-27-6-26-25M-25-12L-37-18M-26-20L-19-29M13 4Q27-6 26-25M25-12L37-18M26-20L19-29"/></g>`, svg: () => `<g><circle cx="-12" cy="25" r="5" fill="#fff"/><circle cx="12" cy="25" r="5" fill="#fff"/><circle cx="-11" cy="26" r="2.9" fill="#1b0f08"/><circle cx="13" cy="26" r="2.9" fill="#1b0f08"/><circle cy="39" r="8" fill="#ff2a3a"/><circle cx="-2.6" cy="36" r="2.3" fill="#fff" opacity=".85"/><path d="M-9 51Q0 58 9 51" stroke="#3a1a08" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>` },
  { id: 'n2', k: 'a', n: 'Santa Hat', price: 240, rar: 2, svg: () => `<g transform="rotate(-9)"><path d="M-22 1C-18-21-4-32 12-29C24-27 31-16 34-5C27-11 22-12 18-10C21-6 22-2 22 1z" fill="#d81e3c"/><path d="M-14-4C-10-18 0-26 12-25" stroke="#ff7a90" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".8"/><rect x="-27" y="-4" width="54" height="12" rx="6" fill="#fff"/><path d="M-22 5Q0 9 22 5" stroke="#cfe0f5" stroke-width="2" fill="none"/><circle cx="35" cy="-2" r="6.5" fill="#fff"/></g>` },
  { id: 'c', n: 'Crown', price: 500, rar: 3, svg: u => `<g><path d="M-23 6L-27-20L-14-9L0-27L14-9L27-20L23 6z" fill="url(#${u}k)" stroke="#8a5a0c" stroke-width="1.2" stroke-linejoin="round"/><rect x="-24" y="1" width="48" height="8" rx="3" fill="#ffe08a" stroke="#8a5a0c" stroke-width="1"/><circle cx="-27" cy="-21" r="3.2" fill="#fff3c4"/><circle cx="27" cy="-21" r="3.2" fill="#fff3c4"/><circle cy="-28" r="3.8" fill="#fff3c4"/><circle cy="5" r="3" fill="#e8173f"/><circle cx="-13" cy="5" r="2.4" fill="#2a7ff2"/><circle cx="13" cy="5" r="2.4" fill="#17ad5c"/></g>` },
];

// the order they're chosen in, and where each sits in the code
const KINDS = [
  { k: 's', n: 'Shape', list: SHAPES }, { k: 'c', n: 'Colour', list: GLASS }, { k: 'p', n: 'Pattern', list: PATTERNS },
  { k: 't', n: 'Cap', list: TRIMS }, { k: 'x', n: 'Extras', list: TOUCHES },
  { k: 'i', n: 'Paint', list: PAINTS, on: 'p' }, { k: 'f', n: 'Finish', list: FINISHES, on: 'c' }, // these two sit on another choice's tab
];
for (const K of KINDS) for (const p of K.list) { p.id = p.k || p.id; p.rar = p.rar || 0; if (p.door && !p.price) p.price = [40, 80, 150, 300][p.rar]; else if (p.price) p.coinOnly = 1; }
const part = (k, id) => { const K = KINDS.find(q => q.k === k); return K.list.find(p => p.id === id) || K.list[0]; };
const DEF = { s: 'r', c: 'r', p: 'd', t: 'g', x: 'n', i: 'g', f: 's' };
const clean = sp => Object.fromEntries(KINDS.map(K => [K.k, part(K.k, sp && (K.k === 'i' && !sp.i ? sp.t : sp[K.k])).id]));
const rarity = sp => Math.max(...KINDS.map(K => part(K.k, sp[K.k]).rar));
const nameOf = sp => [part('c', sp.c).n, part('p', sp.p).adj, part('s', sp.s).adj].filter(Boolean).join(' ');

// ---------- drawing ----------
// glitter: fine specks under the pattern, and a few bright ones on top
const GLITTER = (() => {
  let q = 11; const r = () => (q = q * 16807 % 2147483647) / 2147483647, dot = k => `M${(6 + r() * 88).toFixed(1)} ${(32 + r() * 90).toFixed(1)}h${k}v${k}h-${k}z`, many = (n, k) => Array.from({ length: n }, () => dot(k)).join('');
  return [`<path d="${many(190, 1.2)}" fill="#fff" opacity=".5"/><path d="${many(120, 1.3)}" fill="#000" opacity=".2"/>`,
    `<path d="${many(90, 1.1)}" fill="#fff" opacity=".75"/><g fill="#fff" class="tw">${[[31, 62, 4], [66, 74, 4.6], [45, 96, 3.6], [71, 53, 3], [52, 58, 3.2]].map(([x, y, k]) => twinkle(x, y, k)).join('')}</g>`];
})();
let uid = 0;
// zoom: 'cap' shows just the cap, for choosing one; 'tile' trims the empty edges
function svg(sp, zoom) {
  const S = part('s', sp.s), C = part('c', sp.c), P = part('p', sp.p), T = part('t', sp.t), I = part('i', sp.i || sp.t), F = sp.f || 's', X = part('x', sp.x), u = 'bm' + (++uid), y = S.top;
  const stops = a => a.map((c, i) => `<stop offset="${(i / (a.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('');
  const glass = C.g ? `<linearGradient id="${u}g" x1=".15" y1="0" x2=".85" y2="1">${stops(C.g)}</linearGradient>`
    : `<radialGradient id="${u}g" cx=".36" cy=".3" r=".82"><stop offset="0" stop-color="${C.c[0]}"/><stop offset=".42" stop-color="${C.c[1]}"/><stop offset="1" stop-color="${C.c[2]}"/></radialGradient>`;
  const at = (g, cls = '') => g ? `<g transform="translate(50 ${y})" ${cls}>${g}</g>` : '';
  const hat = sp.x === 'a' || sp.x === 'c'; // these sit on top, in place of the cap
  const [hx, hy] = S.hl || [33, y + 19], fy = X.face && S.fy ? `<g transform="translate(0 ${S.fy})">${X.svg(u)}</g>` : '';
  return `<svg viewBox="${zoom === 'cap' ? `26 ${y - 22} 48 48` : zoom ? '5 11 90 112' : '0 0 100 125'}" aria-hidden="true"><defs>${glass}
    <radialGradient id="${u}s" cx=".4" cy=".34" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>
    <linearGradient id="${u}m" x1="0" x2="1">${T.rain ? stops(RAIN) : `<stop offset="0" stop-color="${T.m[2]}"/><stop offset=".3" stop-color="${T.m[0]}"/><stop offset=".62" stop-color="${T.m[1]}"/><stop offset="1" stop-color="${T.m[2]}"/>`}</linearGradient>
    ${I.rain ? `<linearGradient id="${u}r" gradientUnits="userSpaceOnUse" x1="14" y1="40" x2="86" y2="112">${stops(RAIN)}</linearGradient>` : ''}
    ${F === 'p' ? `<linearGradient id="${u}p" x1="0" y1="0" x2="1" y2="1">${stops(['#ffc4e8', '#fff8e8', '#b8fff0', '#c9c4ff', '#ffd9f0'])}</linearGradient>` : ''}
    ${F === 'm' ? `<radialGradient id="${u}t" cx=".36" cy=".26" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>` : ''}
    ${sp.x === 'w' ? `<radialGradient id="${u}h"><stop offset=".45" stop-color="#ffe9a0" stop-opacity=".85"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>` : ''}
    ${sp.x === 'c' ? `<linearGradient id="${u}k" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#e0a010"/></linearGradient>` : ''}
    <clipPath id="${u}c"><path d="${S.d}"/></clipPath></defs>
    ${X.back ? at(X.svg(u)) : ''}<path d="M50 -2V${y - 12}" stroke="#d9c28a" stroke-width="1.6"/>
    ${X.behind ? at(X.behind()) : ''}${hat ? '' : `<circle cx="50" cy="${y - 12}" r="4.6" fill="none" stroke="url(#${u}m)" stroke-width="2.4"/>`}
    ${S.under ? S.under(u) : ''}<path d="${S.d}" fill="url(#${u}g)"/>
    <g clip-path="url(#${u}c)">${F === 'p' ? `<path d="${S.d}" fill="url(#${u}p)" opacity=".5"/>` : ''}${F === 'g' ? GLITTER[0] : ''}<g style="color:${I.ink}">${I.rain ? P.svg().replace(/currentColor/g, `url(#${u}r)`) : P.svg()}</g>
      ${S.facet ? `<path d="${S.facet}" fill="none" stroke="#fff" stroke-width="1.5" opacity=".5"/><path d="M31 42L36 65H10zM50 42L64 65H36z" fill="#fff" opacity=".2"/>` : ''}
      <path d="${S.d}" fill="url(#${u}s)" ${F === 'm' ? 'opacity=".7"' : ''}/>${F === 'm' ? `<path d="${S.d}" fill="url(#${u}t)"/>` : ''}${F === 'g' ? GLITTER[1] : ''}${X.clip ? at(X.svg(u)) : ''}</g>
    <path d="${S.d}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>
    ${S.facet || F === 'm' ? '' : `<ellipse cx="${hx}" cy="${hy}" rx="${S.hl ? 6.5 : 8.5}" ry="${S.hl ? 4.2 : 5.4}" transform="rotate(-38 ${hx} ${hy})" fill="#fff" opacity="${F === 'g' ? .4 : .72}"/>${S.hl ? '' : `<circle cx="${hx - 7.5}" cy="${hy + 11}" r="2.2" fill="#fff" opacity=".6"/>`}`}
    ${sp.s === 'r' && F !== 'm' ? '<path d="M77 85A31 31 0 0 1 56 102" stroke="#fff" stroke-width="3.6" stroke-linecap="round" fill="none" opacity=".34"/>' : ''}
    ${hat ? '' : `<rect x="40.5" y="${y - 8}" width="19" height="11" rx="2.6" fill="url(#${u}m)"/><path d="M45 ${y - 7}v9M50 ${y - 7}v9M55 ${y - 7}v9" stroke="${T.m[2]}" stroke-opacity=".45" stroke-width="1.2"/>`}
    ${X.back || X.clip ? '' : at(fy || X.svg(u))}${X.over ? at(X.over()) : ''}</svg>`;
}

// ---------- the link: [version, the part codes in KINDS order, from, to, message], as url-safe base64 plus a
// two-character check, so a link that got cut off in a chat is spotted instead of showing nonsense ----------
const LIM = { f: 16, t: 16, m: 120 };
const tidy = (v, n) => Array.from(String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f-\u009f‎‏‪-‮⁦-⁩]+/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, n).join('');
const check = t => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 1296; return h.toString(36).padStart(2, '0'); };
function encode(g) {
  const sp = clean(g.sp), raw = JSON.stringify([1, KINDS.map(K => sp[K.k]).join(''), tidy(g.f, LIM.f), tidy(g.t, LIM.t), tidy(g.m, LIM.m)]);
  let bin = ''; for (const b of new TextEncoder().encode(raw)) bin += String.fromCharCode(b);
  const t = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return t + check(t);
}
function decode(code) {
  try {
    if (typeof code !== 'string' || code.length < 12 || code.length > 1400 || !/^[\w-]+$/.test(code)) return null;
    const t = code.slice(0, -2); if (check(t) !== code.slice(-2)) return null;
    const bin = atob(t.replace(/-/g, '+').replace(/_/g, '/')), a = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
    if (!Array.isArray(a) || a[0] !== 1 || typeof a[1] !== 'string') return null;
    return { sp: clean(Object.fromEntries(KINDS.map((K, i) => [K.k, a[1][i]]))), f: tidy(a[2], LIM.f), t: tidy(a[3], LIM.t), m: tidy(a[4], LIM.m), code };
  } catch (e) { return null; }
}

BB.maker = { RARE, RAIN, KINDS, DEF, LIM, part, clean, rarity, nameOf, svg, encode, decode, tidy };
})();
