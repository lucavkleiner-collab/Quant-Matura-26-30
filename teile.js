/* Kleine Zeichnungen für die 14 Teile der App, je 120 × 80. */
const L = (d, w = 3) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const F = (d, o = 1) => `<path d="${d}" fill="currentColor" opacity="${o}"/>`;
const K = (x, y, r, voll = 1) => `<circle cx="${x}" cy="${y}" r="${r}" ${voll ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="3"'}/>`;
const R = (x, y, w, h, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor" opacity="${o}"/>`;
const bot = (x, y, s) => L(`M${x - 9 * s} ${y - 7 * s}h${18 * s}v${14 * s}h${-18 * s}zM${x} ${y - 7 * s}v${-5 * s}`, 2.6 * Math.min(1, s + .2)) + K(x - 4 * s, y - s, 1.9 * s) + K(x + 4 * s, y - s, 1.9 * s);
const kurs = 'M10 62L24 48L34 54L48 32L60 42L76 20L88 30L110 12';
export const TEILE = [
  K(60, 40, 26, 0) + L('M47 41l9 9l17 -20', 5) + L('M44 63l-6 13M76 63l6 13'),
  L('M10 8v62h102', 2) + L(kurs, 4),
  L('M10 68C50 64 84 48 110 8', 4) + L('M10 69C50 67 84 60 110 44') + L('M10 70L110 64', 2),
  bot(60, 44, 2.5),
  Array.from({ length: 60 }, (_, i) => R(9 + (i % 12) * 8.6, 14 + (i / 12 | 0) * 11, 7, 9, [.25, .9, .5, .7, .35, 1, .6][(i * 5 + (i / 7 | 0)) % 7])).join(''),
  K(60, 40, 32, 0) + K(60, 40, 20, 0) + K(60, 40, 8, 0) + F('M60 40L88 18A36 36 0 0 1 96 40z', .7) + K(48, 27, 3.5),
  [[16, 18], [26, 28], [34, 20], [42, 36], [54, 34], [60, 46], [72, 42], [80, 58], [92, 52], [102, 64]].map(([x, y]) => K(x, y, 3.6)).join('') + L('M10 14L110 66', 2.4),
  [18, 46, 74, 102].map(x => bot(x, 25, 1)).join('') + [32, 60, 88].map(x => bot(x, 59, 1)).join(''),
  F('M12 44C40 40 70 24 110 4V76C70 70 40 52 12 48z', .28) + F('M12 45C40 42 70 34 110 22V60C70 58 40 50 12 47z', .45) + L('M12 46C40 45 70 43 110 40'),
  K(60, 40, 30) + `<text x="60" y="51" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="31" class="loch">%</text>`,
  [[12, 40], [32, 26], [52, 10], [72, 32], [92, 46]].map(([x, y], i) => R(x, y, 16, 70 - y, i === 2 ? 1 : .55)).join('') + L('M6 73h108', 2.4),
  L('M22 14h76v52h-76z') + `<text x="60" y="55" text-anchor="middle" font-family="Anton,Impact,sans-serif" font-size="40" fill="currentColor">Q</text>`,
  L('M34 6h52v68h-52z') + [20, 34, 48, 62].map(y => L(`M42 ${y}l3 3l6 -6M57 ${y}h21`, 2.6)).join(''),
  K(60, 40, 31, 0) + F('M51 24L79 40L51 56z'),
];
