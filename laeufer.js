/* Zwei Läufer aus Lichtpunkten. Jeder Körperteil ist ein schwarzer Zylinder mit Punkten auf der sichtbaren Hälfte,
   darum verdecken die Figuren den Titel dahinter. Masse in Körperlängen, y nach unten, Hüfte = Ursprung. */
const TEILE = [ // Name, Radius Anfang, Radius Ende, Punkte
  ['armH1', .036, .029, 90], ['armH2', .028, .02, 80], ['handH', .022, .019, 24],
  ['beinH1', .066, .046, 230], ['beinH2', .043, .024, 170], ['fussH', .026, .02, 60],
  ['hals', .032, .032, 40], ['rumpf', .074, .088, 520], ['kopf', .05, .06, 230],
  ['beinV1', .07, .048, 260], ['beinV2', .045, .025, 190], ['fussV', .027, .021, 70],
  ['armV1', .04, .031, 120], ['armV2', .03, .021, 100], ['handV', .024, .02, 30],
];
let saat = 3; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const PUNKTE = TEILE.map(([, , , n]) => Array.from({ length: Math.round(n * 3.6) }, () => { const w = Math.PI * zufall(); return [zufall(), Math.cos(w), Math.sin(w)]; }));

const dreh = (p, w, l) => [p[0] + Math.sin(w) * l, p[1] + Math.cos(w) * l]; // w = 0 zeigt nach unten, + nach vorne
function haltung(f, art) {
  const ruhig = art === 'tor', sieg = art === 'ziel', a = ruhig ? .28 : 1, G = {};
  const huefte = [0, -.03 * Math.abs(Math.cos(f)) * a], neig = ruhig ? .04 : sieg ? .02 : .2;
  const schulter = dreh(huefte, Math.PI - neig, .285);
  const bein = (g, n) => {
    const o = (.16 + .78 * Math.sin(g)) * a, k = (.2 + 1.85 * Math.pow((1 + Math.cos(g - .1)) / 2, 2.3)) * a;
    const knie = dreh(huefte, o, .25), fuss = dreh(knie, o - k, .255), z = dreh(fuss, o - k + 1.45 - .5 * Math.max(0, -Math.sin(g)) * a, .1);
    G['bein' + n + 1] = [huefte, knie]; G['bein' + n + 2] = [knie, fuss]; G['fuss' + n] = [fuss, z];
  };
  bein(f, 'V'); bein(f + Math.PI, 'H');
  const arm = (g, n, d) => {
    const o = sieg ? 2.75 + d + .1 * Math.sin(g) : (-.12 - .82 * Math.sin(g)) * a, b = sieg ? .12 : 1.55 + .3 * Math.sin(-g) * a;
    const s = dreh(schulter, Math.PI - neig, -.025), e = dreh(s, o, .165), h = dreh(e, o + b, .15), f2 = dreh(h, o + b, .045);
    G['arm' + n + 1] = [s, e]; G['arm' + n + 2] = [e, h]; G['hand' + n] = [h, f2];
  };
  arm(f, 'V', 0); arm(f + Math.PI, 'H', -.45);
  const kinn = dreh(schulter, Math.PI - neig - .06, .075);
  G.rumpf = [dreh(huefte, Math.PI - neig, -.01), schulter]; G.hals = [schulter, kinn];
  G.kopf = [dreh(kinn, Math.PI - neig * .4, .0), dreh(kinn, Math.PI - neig * .4, .085)];
  return G;
}

const FARBE = { k: q => `rgb(${30 + q * 125 | 0},${38 + q * 140 | 0},${120 + q * 135 | 0})`, g: q => `rgb(${45 + q * 210 | 0},${45 + q * 210 | 0},${45 + q * 210 | 0})` };
const STUFEN = 8, TON = Object.fromEntries(Object.entries(FARBE).map(([w, f]) => [w, Array.from({ length: STUFEN }, (_, i) => f((i + .5) / STUFEN))]));

function figur(g, wer, X, Y, H, phase, art, maus) {
  const G = haltung(phase, art), r = Math.max(1.1, H * .0036), nah = H * .2, teil = H < 330 ? .55 : 1;
  const boden = Math.max(...['fussV', 'fussH'].flatMap(n => G[n].map(p => p[1]))) + .025;
  const flug = art === 'tor' ? 0 : .02 * (1 + Math.cos(2 * phase)); // kurz in der Luft
  const px = p => X + p[0] * H, py = p => Y + (p[1] - Math.max(boden, .5) - flug) * H;
  TEILE.forEach(([n, ra, rb], t) => {
    const [A, B] = G[n], ax = px(A), ay = py(A), bx = px(B), by = py(B), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const Ra = ra * H, Rb = rb * H;
    g.fillStyle = '#000'; g.beginPath(); g.moveTo(ax + nx * Ra, ay + ny * Ra); g.lineTo(bx + nx * Rb, by + ny * Rb); g.lineTo(bx - nx * Rb, by - ny * Rb); g.lineTo(ax - nx * Ra, ay - ny * Ra); g.closePath(); g.fill();
    g.beginPath(); g.arc(ax, ay, Ra, 0, 7); g.arc(bx, by, Rb, 0, 7); g.fill();
    const eimer = Array.from({ length: STUFEN }, () => []);
    const hinten = /H\d?$/.test(n) ? .55 : 1;
    const P = PUNKTE[t], ex = dx / l, ey = dy / l;
    for (let i = 0, m = P.length * teil; i < m; i++) {
      const [u, v, w] = P[i], q0 = -Ra + u * (l + Ra + Rb); // Länge samt runden Enden
      const vor = q0 > l ? (q0 - l) / Rb : q0 < 0 ? q0 / Ra : 0, R = (q0 < 0 ? Ra : q0 > l ? Rb : Ra + (Rb - Ra) * q0 / l) * Math.sqrt(1 - vor * vor), k = Math.sqrt(1 - vor * vor);
      let x = ax + ex * q0 + nx * v * R, y = ay + ey * q0 + ny * v * R;
      const licht = Math.max(0, (nx * v * k + ex * vor) * .62 - (ny * v * k + ey * vor) * .5 + w * k * .6), q = (.17 + 1.02 * licht ** 1.5) * hinten;
      if (maus) { const mx = x - maus[0], my = y - maus[1], m = Math.hypot(mx, my); if (m < nah) { const h = (1 - m / nah) ** 2 * nah * .55; x += mx / (m || 1) * h; y += my / (m || 1) * h; } }
      eimer[Math.min(STUFEN - 1, Math.max(0, q * STUFEN | 0))].push(x, y);
    }
    eimer.forEach((e, i) => { if (!e.length) return; g.fillStyle = TON[wer][i]; for (let j = 0; j < e.length; j += 2) g.fillRect(e[j], e[j + 1], r, r); });
    if (n === 'rumpf') { // Startnummer
      g.save(); g.translate(ax + dx * .56, ay + dy * .56); g.rotate(Math.atan2(dy, dx) + Math.PI / 2);
      const b = H * .098; g.fillStyle = wer === 'k' ? '#2f3dff' : '#fff'; g.fillRect(-b / 2, -b / 2, b, b);
      g.fillStyle = wer === 'k' ? '#fff' : '#000'; g.font = `${b * .84}px Anton,Impact,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(wer.toUpperCase(), 0, b * .05); g.restore();
    }
  });
}

/* stand() liefert { vorne, abstand, k: 'lauf'|'tor'|'ziel', g: … }, kopf() die Höhe, bis zu der die Köpfe reichen sollen. */
export function szene(c, stand, kopf) {
  const g = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)');
  let W = 0, H = 0, maus = null, raf = 0, sicht = true, vor = 0, zuletzt = 0, lauf = 1.05, boden = 0;
  function mal() {
    if (!W) return; const s = stand(), Y = H - Math.max(26, H * .07), gr = Math.min((Y - kopf()) / .985, W * .7);
    g.clearRect(0, 0, W, H);
    for (let z = 0; z < 9; z++) { // Bahn
      const t = z / 8, y = Y - H * .035 + (H - Y + H * .035) * t ** 1.5, a = 26 + 40 * t, v = (boden * (.55 + .75 * t)) % a; g.fillStyle = `rgba(255,255,255,${.16 + .4 * t})`; const q = 1 + 1.6 * t;
      for (let x = (z % 2) * a / 2 - v - a; x < W + a; x += a) g.fillRect(x, y, q, q);
    }
    // Luca G. läuft auf der hinteren Bahn, Luca K. auf der vorderen. Wer führt, ist weiter rechts.
    const ab = Math.min(W * .42, gr * .8) * vor / 2;
    figur(g, 'g', W / 2 - ab, Y - gr * .035, gr * .965, lauf * .97 + .9, s.g, maus);
    figur(g, 'k', W / 2 + ab, Y, gr, lauf, s.k, maus);
  }
  /* Bei Gleichstand wechseln sie sich vorne ab. */
  const soll = (s, t) => s.vorne ? (s.vorne === 'k' ? 1 : -1) * (.6 + .4 * Math.min(1, s.abstand / 6)) : still.matches ? .7 : Math.sin(t / 2600 + 1);
  function tick(t) {
    raf = 0; if (!sicht || still.matches) return; const d = Math.min(.05, (t - zuletzt) / 1000 || 0); zuletzt = t;
    const s = stand(); vor += (soll(s, t) - vor) * Math.min(1, d * 2.2); lauf += d * 7.6; if (s.k === 'lauf' || s.g === 'lauf') boden += d * 330; mal(); raf = requestAnimationFrame(tick);
  }
  const los = () => { if (still.matches) { vor = soll(stand(), 0); mal(); } else if (!raf) raf = requestAnimationFrame(tick); };
  const ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); W = c.clientWidth; H = c.clientHeight; c.width = W * d; c.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); vor = soll(stand(), performance.now()); mal(); }); ro.observe(c);
  const io = new IntersectionObserver(e => { sicht = e[0].isIntersecting; if (sicht) los(); }); io.observe(c);
  const el = c.parentElement;
  el.addEventListener('pointermove', e => { const q = c.getBoundingClientRect(); maus = [e.clientX - q.left, e.clientY - q.top]; if (still.matches) mal(); });
  el.addEventListener('pointerleave', () => { maus = null; });
  still.addEventListener('change', los);
  return { los, mal };
}
