/* Every scene is a pure function of time: draw(stage, t). Distances in ångström, one base pair = 3.38 Å. */
'use strict';
const Scenes = (() => {
  const { V3, Q4, col, CPK, VDW, BASECOL } = Engine, NT = DNA_DATA.nt;
  const TW = Math.PI * 2 / 10.5, RISE = 3.38, SSR = 6, L = 42, PI = Math.PI;
  const C = { old1: col('#e9dfc6'), old2: col('#b9c9cf'), neo: col('#ff7d5c'), neo2: col('#f7b267'), rna: col('#b7e04f'), bad: col('#ff2f55'), white: col('#ffffff'), phos: col('#f08a24') };
  const EC = {
    dnab: ['#7f86d9','#959be3','#7f86d9','#959be3','#7f86d9','#959be3'], primase: ['#e889b8'], pol3: ['#5aa9d6','#e2ab45','#edc06a','#4d8fbf','#7cc3e4'], pol3edit: ['#5aa9d6','#e2ab45','#edc06a','#2f6fae','#7cc3e4'],
    ssb: ['#79cdb0','#8fd9c0','#79cdb0','#8fd9c0'], gyrase: ['#b77fc0','#b77fc0','#cc9fd3','#cc9fd3'], pol1: ['#69b7a9','#8accbf'], ligase: ['#e0606b'], dnaa: ['#d99a6c','#e6b08a','#d99a6c','#e6b08a'] };
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
  const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, seg = (t, a, b) => ease((t - a) / (b - a));
  const COMP = { A: 'T', T: 'A', G: 'C', C: 'G', U: 'A' };
  const mod = (a, n) => ((a % n) + n) % n, frac = x => x - Math.floor(x), rnd = n => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
  const SEQ = 'GATCTGTTCTATTGCAGCTAACGGTATCCACGATTGCAGTCA'; // 42 nt, repeats once per loop so the animation is seamless
  const base = i => SEQ[mod(Math.round(i), L)];

  /* single-stranded pose: turn the template so that its P→O3′ vector runs along the strand */
  const FLIP = new Q4(1, 0, 0, 0), QI = new Q4(), SS = (() => {
    const at = n => new V3(...NT.C.x[NT.C.n.indexOf(n)]), P = at('P'), O = at("O3'"), c1 = at("C1'"), b = at('N3').sub(c1);
    const z = O.clone().sub(P).normalize(), y = b.clone().addScaledVector(z, -b.dot(z)).normalize(), x = y.clone().cross(z);
    const src = new THREE.Matrix4().makeBasis(x, y, z), X = new V3(-1, 0, 0), dst = new THREE.Matrix4().makeBasis(new V3().crossVectors(new V3(0, -1, 0), new V3(0, 0, 1)), new V3(0, -1, 0), new V3(0, 0, 1));
    const q = new Q4().setFromRotationMatrix(dst.multiply(src.transpose())), m = P.add(O).multiplyScalar(.5).lerp(c1, .5).applyQuaternion(q); return { q, t: new V3(0, 3, 0).sub(m) };
  })();
  const _q = new Q4(), _z = new Q4(), _w = new Q4(), _p = new V3(), AZ = new V3(0, 0, 1);
  function pose(cp, qf, phi, second, w, outP, outQ) { // helix frame → nucleotide pose
    _q.copy(qf).multiply(_z.setFromAxisAngle(AZ, phi)); if (second) _q.multiply(FLIP);
    outP.copy(SS.t).multiplyScalar(w).applyQuaternion(_q).add(cp); outQ.copy(_q); if (w > .001) outQ.multiply(_w.copy(QI).slerp(SS.q, w));
  }
  const frameQ = zl => { const z = zl.clone().normalize(), x = new V3().crossVectors(Math.abs(z.z) > .95 ? new V3(0, 1, 0) : AZ, z).normalize(), y = new V3().crossVectors(z, x); return new Q4().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); };
  const QX = frameQ(new V3(1, 0, 0));
  const pt = new V3(), qt = new Q4(), c0 = new V3();
  function nt(S, k, cp, qf, phi, second, w, color, o = {}) { pose(cp, qf, phi, second, w, pt, qt); if (o.fly) { const f = o.fly; pt.x += f[0]; pt.y += f[1]; pt.z += f[2]; if (o.spin) qt.multiply(_z.setFromAxisAngle(o.ax || AZ, o.spin)); } S.nts.add(k, pt, qt, color, o.s ?? 1, o.rna ? 1 : 0, o.glow || 0); return pt; }
  const flyDir = n => { const a = rnd(n) * 6.283, z = rnd(n + .5) * 1.2 - .1; return [Math.cos(a) * .8, Math.sin(a) * .8, z + .3]; };
  // a free nucleotide on its way in (u: 1 far → 0 bound)
  function incoming(S, k, cp, qf, phi, second, u, color, seed, o = {}) { if (u >= 1) return; const d = flyDir(seed), r = 85 * u * u + 14 * u; nt(S, k, cp, qf, phi, second, 0, color, { ...o, fly: [d[0] * r, d[1] * r, d[2] * r], spin: u * 4, s: ease((1 - u) * 5) }); }
  function drift(S, t, box, n, rna = false, seed = 0) { t = S.now ?? t; // nucleotides wandering in the cytoplasm
    for (let i = 0; i < n; i++) { const s = seed + i * 3.17, f = (a, b) => (frac(rnd(s + a) + t * .006 * (rnd(s + a + 9) - .5)) - .5) * b; pt.set(box[0] + f(1, box[3]) + 5 * Math.sin(t * .9 + s), box[1] + f(2, box[4]) + 5 * Math.sin(t * .7 + s * 2), box[2] + f(3, box[5])); qt.set(Math.sin(t * .3 + s), Math.cos(t * .23 + s * 1.3), Math.sin(t * .19 + s * 2), Math.cos(t * .27 + s)).normalize(); S.nts.add((rna ? 'ACGU' : 'ACGT')[i % 4], pt, qt, rna ? C.rna : C.neo, .95, rna ? 1 : 0); } }

  class Path { // arc-length parametrised curve through control points
    constructor(pts) { this.c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), false, 'centripetal'); this.c.arcLengthDivisions = 600; this.len = this.c.getLength(); }
    at(d, p, tan) { const u = clamp(d / this.len); this.c.getPointAt(u, p); this.c.getTangentAt(u, tan); if (d < 0 || d > this.len) p.addScaledVector(tan, d < 0 ? d : d - this.len); }
  }

  /* ================= structure scenes ================= */
  const HB = { AT: [['N6', 'O4'], ['N1', 'N3']], GC: [['O6', 'N4'], ['N1', 'N3'], ['N2', 'O2']] };
  const atomAt = (k, n, cp, qf, phi, second) => { pose(cp, qf, phi, second, 0, pt, qt); const i = NT[k].n.indexOf(n); return new V3(...(i < 0 ? NT.O2 : NT[k].x[i])).applyQuaternion(qt).add(pt); };
  function hbonds(S, k, cp, qf, phi, r = .22) { const key = k === 'A' || k === 'G' ? k + COMP[k] : COMP[k] + k, sw = !(k === 'A' || k === 'G'), a = key[0], b = key[1]; for (const [x, y] of HB[key]) S.atoms.dashes(atomAt(a, x, cp, qf, phi, sw), atomAt(b, y, cp, qf, phi, !sw), r, C.white, 7); }
  const lab = (ar, en, x = '') => `<b>${ar}</b>${en ? `<i>${en}</i>` : ''}${x}`;

  const QV = frameQ(new V3(0, 1, 0));
  function helix(S, t) { // ladder → double helix
    const cyc = t % 24, u = seg(cyc, 2.5, 8), n = 30, spin = t * .12, tw = TW * u, rise = lerp(4.6, RISE, u);
    for (let j = 0; j < n; j++) { const k = base(j + 3), y = (j - (n - 1) / 2) * rise; c0.set(0, y, 0); const phi = tw * (j - n / 2) + spin * u + (1 - u) * PI / 2;
      nt(S, k, c0, QV, phi, false, 0, C.old1); nt(S, COMP[k], c0, QV, phi, true, 0, C.old2); }
    const e = (j, sec, nm) => atomAt(sec ? COMP[base(j + 3)] : base(j + 3), nm, new V3(0, (j - (n - 1) / 2) * rise, 0), QV, tw * (j - n / 2) + spin * u + (1 - u) * PI / 2, sec);
    S.label('a', e(n - 5, false, 'P'), lab('هيكل السكر والفوسفات', 'Sugar–phosphate backbone'), -170, -20);
    S.label('b', e(n - 9, true, 'N3'), lab('زوج قواعد', 'Base pair'), 170, 0);
    if (u > .95) { const h = 10.5 * RISE; S.label('p', new V3(17, 0, 0), lab('لفّة كاملة ≈ 3.4 nm', '≈ 10 bp per turn'), 150, 0, 'num'); S.atoms.stick(new V3(17, -h / 2, 0), new V3(17, h / 2, 0), .3, C.white, .5); for (const s of [-1, 1]) S.atoms.stick(new V3(14.5, s * h / 2, 0), new V3(19.5, s * h / 2, 0), .3, C.white, .5);
      const yb = -n / 2 * RISE - 7; S.atoms.stick(new V3(-10, yb, 0), new V3(10, yb, 0), .3, C.white, .5); S.label('w', new V3(-4, yb, 0), lab('العرض 2 nm', 'Diameter'), -130, 0, 'num'); }
  }

  const PART = { p: '#f08a24', s: '#7fc6cf' };
  function nucleotide(S, t, o) {
    const k = o.base || 'A', rna = k === 'U' || o.rna, T = NT[k], names = [...T.n], X = T.x.map(v => new V3(...v)), bonds = [...T.b]; if (rna && !names.includes("O2'")) { names.push("O2'"); X.push(new V3(...NT.O2)); bonds.push([names.indexOf("C2'"), names.length - 1]); }
    const cyc = t % 20, ex = cyc < 14 ? (seg(cyc, .5, 2) - seg(cyc, 9, 11)) : 0; // exploded view, then assembled
    const grp = n => /^P$|^OP|^O5'/.test(n) ? 'p' : /'/.test(n) ? 's' : 'b', off = { p: new V3(-3.6, -1.2, 0), s: new V3(), b: new V3(3.4, -2.6, 0) };
    // face the sugar and the base to the viewer
    const q = new Q4().setFromEuler(new THREE.Euler(-.2, .35 + .25 * Math.sin(t * .4), 1.15)), cen = X[names.indexOf("C1'")].clone(), W = X.map((v, i) => v.clone().sub(cen).applyQuaternion(q).addScaledVector(off[grp(names[i])], ex));
    const cg = g => col(g === 'b' ? BASECOL[k] : PART[g]), cc = i => names[i][0] === 'C' ? cg(grp(names[i])) : col(CPK[names[i][0]]);
    names.forEach((n, i) => S.atoms.atom(W[i], VDW[n[0]] * .30, cc(i), rna && n === "O2'" ? .35 + .25 * Math.sin(t * 5) : 0));
    for (const [a, b] of bonds) { const x = grp(names[a]) !== grp(names[b]); if (x && ex > .05) S.atoms.dashes(W[a], W[b], .1, C.white, 9); if (!x || ex < .05) S.atoms.bond(W[a], W[b], .16, cc(a), cc(b)); }
    const P = n => W[names.indexOf(n)], mid = f => { const m = new V3(); let c = 0; names.forEach((n, i) => { if (grp(n) === f) { m.add(W[i]); c++; } }); return m.multiplyScalar(1 / c); };
    S.label('p', P('P'), lab('مجموعة فوسفات', 'Phosphate'), -90, -70); S.label('s', mid('s'), lab(rna ? 'سكر الرايبوز' : 'سكر الديوكسي رايبوز', rna ? 'Ribose' : 'Deoxyribose'), -120, 95);
    const NM = { A: ['أدينين', 'Adenine'], G: ['غوانين', 'Guanine'], C: ['سايتوسين', 'Cytosine'], T: ['ثايمين', 'Thymine'], U: ['يوراسيل', 'Uracil'] }[k]; S.label('b', mid('b'), lab('قاعدة ' + NM[0], NM[1]), 120, -90);
    for (const [n, x] of [["C1'", '1′'], ["C2'", '2′'], ["C3'", '3′'], ["C4'", '4′'], ["C5'", '5′']]) S.label(n, P(n), x, 14, -14, 'mini');
    S.label('o3', P("O3'"), '3′–OH', 0, 48, 'num'); if (rna) S.label('o2', P("O2'"), '2′–OH', 60, 34, 'warn');
  }

  function pairs(S, t) {
    const q = new Q4().setFromEuler(new THREE.Euler(.12 * Math.sin(t * .5), .22 * Math.sin(t * .37), PI / 2)), gap = 9 * (1 - seg(t % 16, 1, 4) + seg(t % 16, 14, 16));
    [['A', 11], ['G', -11]].forEach(([k, y]) => { const cp = new V3(0, y > 0 ? 7 : -9.5, 0), up = new V3(gap, 0, 0); 
      for (const s of [false, true]) { const c = cp.clone().addScaledVector(up, s ? 1 : -1); nt(S, s ? COMP[k] : k, c, q, 0, s, 0, s ? C.old2 : C.old1); }
      if (gap < .4) { const key = k + COMP[k]; HB[key].forEach(([a, b], i) => { const A = atomAt(k, a, cp, q, 0, false), B = atomAt(COMP[k], b, cp, q, 0, true); S.atoms.dashes(A, B, .2, C.white, 7); if (!i) S.label(key, A.clone().lerp(B, .5), k === 'A' ? lab('رابطتان', '2 hydrogen bonds') : lab('ثلاث روابط', '3 hydrogen bonds'), 0, -62, 'num'); }); }
      const NM = { A: ['أدينين A', 'Adenine'], T: ['ثايمين T', 'Thymine'], G: ['غوانين G', 'Guanine'], C: ['سايتوسين C', 'Cytosine'] };
      S.label(k + 'l', atomAt(k, k === 'A' ? 'C8' : 'C8', cp.clone().addScaledVector(up, -1), q, 0, false), lab(...NM[k]), -90, 84); S.label(k + 'r', atomAt(COMP[k], 'C5', cp.clone().addScaledVector(up, 1), q, 0, true), lab(...NM[COMP[k]]), 90, 84);
    });
  }

  function strand(S, t) { // phosphodiester bonds and antiparallel direction
    const cyc = t % 22, n = 6, q = QV, two = seg(cyc, 9, 12), tw = TW * .8, r = 3.9;
    const made = 1 + clamp((cyc - .5) / 1.3, 0, n - 1), PH = PI * .62 + .22 * Math.sin(t * .35);
    for (let j = 0; j < n; j++) { const k = 'GATCAG'[j], y = (j - 2.5) * r; c0.set(-4 * (1 - two), y, 0); const phi = PH + tw * (j - 2.5), u = clamp(j - made + 1);
      if (u < 1) nt(S, k, c0, q, phi, false, 0, C.old1, { fly: [-26 * u * u, 6 * u, 22 * u], spin: u * 2, s: ease((1 - u) * 4) });
      if (j && j < made - .1) { const a = atomAt('GATCAG'[j - 1], "O3'", c0.clone().setY(y - r), q, phi - tw, false), b = atomAt(k, 'P', c0, q, phi, false); S.atoms.stick(a, b, .3, C.phos, .35 + .25 * Math.sin(t * 4)); if (j === 3) S.label('pd', a.lerp(b, .5), lab('رابطة فوسفو ثنائية الإستر', 'Phosphodiester bond'), 170, 0); }
      if (two > .01) { c0.set(26 * (1 - two), y, 0); nt(S, COMP[k], c0, q, phi, true, 0, C.old2, { s: ease(two * 3) }); if (two > .98) hbonds(S, k, new V3(0, y, 0), q, phi, .16); }
      if (j && two > .98) { const a = atomAt(COMP[k], "O3'", new V3(0, y, 0), q, phi, true), b = atomAt(COMP['GATCAG'[j - 1]], 'P', new V3(0, y - r, 0), q, phi - tw, true); S.atoms.stick(a, b, .3, C.phos, .3); }
    }
    const x = -4 * (1 - two); S.label('5', atomAt('G', 'P', new V3(x, -2.5 * r, 0), q, PH - tw * 2.5, false), "5′", -46, 34, 'end'); if (made > n - .1) S.label('3', atomAt('G', "O3'", new V3(x, 2.5 * r, 0), q, PH + tw * 2.5, false), "3′", -46, -34, 'end');
    if (two > .9) { S.label('5b', atomAt('C', 'P', new V3(0, 2.5 * r, 0), q, PH + tw * 2.5, true), "5′", 46, -34, 'end'); S.label('3b', atomAt('C', "O3'", new V3(0, -2.5 * r, 0), q, PH - tw * 2.5, true), "3′", 46, 34, 'end');
      const arrow = (X, d) => { const a = new V3(X, -d * 13, 0), b = new V3(X, d * 13, 0); S.atoms.stick(a, b, .35, C.white, .5); for (const s of [-1, 1]) S.atoms.stick(b, new V3(X + s * 1.6, d * 10, 0), .35, C.white, .5); }; arrow(-17, 1); arrow(17, -1); }
  }

  const TR = DNA_DATA.trna, TRP = TR.a.map(a => new V3(a[3], a[4], a[5]));
  function rna(S, t) {
    const armc = r => r >= 74 ? '#ff7d5c' : r >= 34 && r <= 36 ? '#ffd84f' : r <= 7 || r >= 66 ? '#b7e04f' : r <= 25 ? '#7fc6cf' : r <= 43 ? '#c79be0' : r <= 48 ? '#9fb0b3' : '#79cdb0';
    const qq = new Q4().setFromEuler(new THREE.Euler(0, t * .22, PI * .0)), off = new V3(26, 0, 0), W = TRP.map(p => p.clone().applyQuaternion(qq).add(off));
    TR.a.forEach((a, i) => { const bb = /'|^P$|^OP/.test(a[1]); S.atoms.atom(W[i], (bb ? 1.5 : .95), col(armc(a[0])).multiplyScalar(bb ? 1 : .8)); }); for (const [a, b] of TR.b) S.atoms.stick(W[a], W[b], .4, col(armc(TR.a[a][0])));
    const at = (r, n) => W[TR.a.findIndex(a => a[0] === r && a[1] === n)];
    S.label('ac', at(35, 'N1'), lab('مضاد الكودون', 'Anticodon'), 70, 60); S.label('cca', at(76, "O3'"), lab('موقع حمل الحمض الأميني', '3′ CCA end'), 70, 46); S.label('tr', at(56, 'P'), lab('RNA: شريط واحد يلتفّ على نفسه', 'tRNA'), 40, -80);
    for (let j = 0; j < 20; j++) { const k = base(j + 5); c0.set(-46, (j - 9.5) * RISE, 0); nt(S, k, c0, QV, TW * j + t * .22, false, 0, C.old1); nt(S, COMP[k], c0, QV, TW * j + t * .22, true, 0, C.old2); }
    S.label('dn', new V3(-46, 30, 6), lab('DNA: شريطان', 'Double-stranded'), -40, -70);
  }

  /* ================= simple overview: one helix becomes two ================= */
  function split(S, yc, sep, xf, cA, cB, cN, x0, x1, phase) { // Y-shaped separation moving along x
    for (let j = Math.ceil(x0 / RISE); j * RISE < x1; j++) { const x = j * RISE, k = base(j), m = ease((xf - x) / 95), y = sep * m, phi = PI / 2 + TW * j + phase, w = Math.min(1, 4 * m * (1 - m) * 1.6) * (m > 0 ? 1 : 0) * .85;
      c0.set(x, yc - y, 0); nt(S, k, c0, QX, phi, false, w, cA); if (m > .72) { const u = 1 - (m - .72) / .28; incoming(S, COMP[k], c0, QX, phi, true, u, cN, j); }
      c0.set(x, yc + y, 0); nt(S, COMP[k], c0, QX, phi, true, w, cB); if (m > .72) { const u = 1 - (m - .72) / .28; incoming(S, k, c0, QX, phi, false, u, cN, j + 77); } }
  }
  function overview(S, t) {
    const X = 112, c = t % 16, xf = lerp(-X - 5, X + 110, clamp((c - 1.5) / 9.5)); split(S, 0, 30, xf, C.old1, C.old2, C.neo, -X, X, 0); drift(S, t, [0, 0, -10, 330, 190, 160], 34);
    if (c < 3) S.label('o', new V3(0, 8, 8), lab('الجزيء الأصلي: شريطان قديمان', 'Parental DNA'), 0, -80);
    if (c > 4) { S.label('n', new V3(-X + 30, 24, 8), lab('شريط جديد', 'New strand'), -10, 74); S.label('q', new V3(-X + 45, 38, 8), lab('شريط قديم (قالب)', 'Template'), 10, -60); }
    if (c > 11.5) { S.label('d1', new V3(X - 30, 38, 0), lab('نسخة أولى: قديم + جديد', 'Daughter 1'), 0, -60); S.label('d2', new V3(X - 30, -38, 0), lab('نسخة ثانية: قديم + جديد', 'Daughter 2'), 0, 60); }
  }
  function result(S, t) {
    const X = 100, c = t % 18, xf = lerp(-X - 5, X + 110, clamp((c - 3.5) / 9)); 
    split(S, 46, 21, xf, C.old1, C.neo, C.neo2, -X, X, 0); split(S, -46, 21, xf, C.neo, C.old2, C.neo2, -X, X, 1.2); drift(S, t, [0, 0, -30, 330, 240, 120], 26);
    if (c < 4.5) { S.label('a', new V3(20, 52, 8), lab('نسخة من الجولة الأولى', 'Generation 1'), 0, -60); }
    if (c > 12) { S.label('a', new V3(-30, 25 - 0, 8), lab('قديم + جديد', 'Old + new'), 100, 0); S.label('b', new V3(30, 67, 8), lab('جديد بالكامل', 'Both strands new'), 0, -50); S.label('c', new V3(30, -67, 8), lab('قديم + جديد', 'Old + new'), 0, 50); }
  }

  /* ================= origin of replication ================= */
  const DUE = 'GATCTATTTATTTAGAGATCTGTTCTATTGTGATCTCTTATTAG'; // the three AT-rich 13-mers of E. coli oriC
  function origin(S, t) {
    const c = t % 26, melt = seg(c, 5, 8), run = clamp((c - 12.5) / 12), hb = 13 * melt + 36 * seg(c, 8.5, 12.5) + 44 * run, heli = seg(c, 9, 12.5), H = lerp(26, 74, heli), N = 118;
    for (let j = -N; j <= N; j++) { const x = j * RISE, a = hb - Math.abs(j), inb = clamp(a / 3), k = j >= -22 && j < 22 ? DUE[j + 22] : base(j), g = x + hb * RISE, d = hb * RISE - x; // distance from left / right fork
      const near = r => ease((r - 4) / 48), far = r => lerp(near(r), ease((r - 128) / 60), heli);
      const y1 = -H * Math.min(near(g), far(d)) * inb, y2 = H * Math.min(near(d), far(g)) * inb, sgn = j >= 0 ? 1 : -1, phi = PI / 2 + TW * (j - sgn * hb) * (1 - inb) - (inb ? 0 : 0);
      const w = ease(a / 5); c0.set(x, y1, 0); nt(S, k, c0, QX, phi + inb * j * .3, false, w, C.old1); c0.set(x, y2, 0); nt(S, COMP[k], c0, QX, phi + inb * j * .3, true, w, C.old2); }
    const da = seg(c, .5, 3.5) * (1 - seg(c, 13.5, 16)); if (da > .01) for (let i = 0; i < 2; i++) { const e = S.enzyme('dnaa' + i, 'dnaa', EC.dnaa); e.set(new V3(-118 - i * 128, -38 - (1 - da) * 160, 8), QX.clone().multiply(new Q4().setFromAxisAngle(AZ, -.6 + i * .7)), S.op * Math.min(1, da * 2)); if (!i) S.label('A', e.center().add(new V3(0, 0, 20)), lab('بروتين البدء', 'DnaA'), -40, 90); }
    if (heli > .01) for (const s of [1, -1]) { const e = S.enzyme('hb' + s, 'dnab', EC.dnab); const p = new V3(s * (hb * RISE - 46) * 1, 0, 0); p.y -= s * (1 - heli) * 210; e.set(p, s > 0 ? QX : frameQ(new V3(-1, 0, 0)), S.op * Math.min(1, heli * 1.6)); S.label('h' + s, p.clone().add(new V3(0, s * -58, 0)), lab('هيليكاز', 'Helicase'), 0, s * 54); }
    if (c > 2 && c < 13) S.label('ori', new V3(0, 0, 0), lab('نقطة الأصل، غنيّة بـ A–T', 'Origin (ori)'), 60, -95); if (c > 13) { S.label('f1', new V3(hb * RISE + 8, 0, 0), lab('شوكة', 'Fork'), 40, -80); S.label('f2', new V3(-hb * RISE - 8, 0, 0), lab('شوكة', 'Fork'), -40, 80); S.label('bub', new V3(0, 74, 0), lab('فقاعة التضاعف', 'Replication bubble'), 0, -46); }
    drift(S, t, [0, 0, -60, 800, 320, 200], 40);
  }

  /* ================= the replication fork ================= */
  const pLead = new Path([[0, 0, 0], [-3, 14, 0], [-2, 46, 0], [-16, 88, 0], [-52, 124, 0], [-92, 137, 0], [-150, 141, 0], [-230, 146, 0], [-420, 165, 0], [-700, 205, 0], [-1100, 270, 0]]);
  const pLag = new Path([[0, 0, 0], [-30, 0, 0], [-70, 0, 0], [-128, -2, 0], [-165, -22, 0], [-196, -66, 0], [-236, -108, 0], [-300, -130, 0], [-400, -142, 0], [-600, -165, 0], [-900, -200, 0], [-1300, -250, 0]]);
  const D0 = (() => { const p = new V3(), q = new V3(); let d = 0; while (pLead.at(d, p, q), p.x > -86) d += 1; return d; })(); // leading active site
  const RATE = 5, PHI_P = -.5, tn = new V3(), cp = new V3(), qf = new Q4();
  const soft = d => clamp(1 - d / 1.7);
  function frag(F, m) { const a = m * L, e = F - a; if (e < 24) return null; let n = e < 34 ? clamp((e - 25) / .8, 0, 10) : 10; if (e > 40) n = 10 + 32 * clamp((e - 40) / 30); if (e > 76) n = 42 + 10 * clamp((e - 76) / 11); return { a, e, n, front: a - Math.min(n, 42) + 1, chew: 10 * clamp((e - 42 - 76) / 11) }; }
  function fork(S, t, o = {}) {
    const F = 6 * L + t * RATE, show = o.show || {}, op = S.op, P = new V3(), Q = new Q4();
    // parental duplex, turning as it is unwound
    for (let i = Math.ceil(F); i < F + 128; i++) { const k = i - F, b = base(i), w = .6 * clamp(1 - k / 2.2); c0.set(k * RISE, 0, 0); const phi = PI / 2 + TW * k; nt(S, b, c0, QX, phi, false, w, C.old1); nt(S, COMP[b], c0, QX, phi, true, w, C.old2); }
    // leading strand
    let d = (F - Math.floor(F)) * SSR; const nss = D0 / SSR, front = F - nss; let leadF = null;
    for (let i = Math.floor(F); d < 960; i--) { const dd = i - front, p = dd <= 0 ? 1 : soft(dd), b = COMP[base(i)]; pLead.at(d, cp, tn); qf.copy(frameQ(tn.clone().negate()));
      const phi = dd <= 0 ? PHI_P + TW * dd : lerp(PHI_P, PI / 2, clamp(dd / nss)) + .35 * dd * (1 - clamp(dd / nss)), w = lerp(1, 0, p) * clamp((F - i) / 3.5 + .5);
      nt(S, b, cp, qf, phi, true, w, C.old2); if (dd < 2.5 && !o.noNew) incoming(S, base(i), cp, qf, phi, false, clamp(dd / 2.5), C.neo, mod(i, L));
      if (Math.abs(dd) <= .5 || (leadF === null && dd <= 0)) leadF = [cp.clone(), qf.clone()];
      d += lerp(SSR, RISE, dd <= -1 ? 1 : p); }
    // lagging strand: collect fragments
    const M = Math.floor(F / L), fr = []; for (let m = M; m > M - 8; m--) { const f = frag(F, m); if (f) fr.push(f); }
    const edges = i => { let best = 1e9, f0 = null, side = 0; for (const f of fr) { const lo = f.a - f.n + 1; if (i >= lo && i <= f.a) return [0, f, 0]; const x = i < lo ? lo - i : i - f.a; if (x < best) { best = x; f0 = f; side = i < lo ? -1 : 1; } } return [best, f0, side]; };
    d = (F - Math.floor(F)) * SSR; const D = new Map(), iMax = Math.floor(F); let pp = 0;
    for (let i = iMax; d < 1010; i--) { const [x, f] = edges(i), p = f ? soft(x) : 0; if (i < iMax) d += lerp(SSR, RISE, (p + pp) / 2); pp = p; D.set(i, [d, p, x, f]); }
    const Dat = i => { const a = Math.floor(i), u = i - a, A = D.get(a), B = D.get(a + 1); return A && B ? lerp(A[0], B[0], u) : A ? A[0] : B ? B[0] : 0; };
    const site = (i, phi) => { pLag.at(Dat(i), P, tn); Q.copy(frameQ(tn.clone().negate())).multiply(_z.setFromAxisAngle(AZ, phi)).multiply(FLIP); return [P.clone(), Q.clone()]; };
    for (const [i, [dd, p, x, f]] of D) { pLag.at(dd, cp, tn); qf.copy(frameQ(tn.clone().negate())); let phi = PI / 2 - (F - i) * .32;
      if (f) { const pe = PHI_P + TW * (clamp(i, f.a - f.n + 1, f.a) - f.front); if (x === 0) phi = pe; else { const w = Math.exp(-x / 2.2), pa = pe + .3 * (i < f.a ? -x : x); phi = Math.atan2(w * Math.sin(pa) + (1 - w) * Math.sin(phi), w * Math.cos(pa) + (1 - w) * Math.cos(phi)); } }
      nt(S, base(i), cp, qf, phi, false, (1 - p) * clamp((F - i) / 3.5 + .5), C.old1);
      if (o.noNew) continue;
      for (const g of fr) { const n = g.a - i; if (n < 0 || n > 53) continue; const u = clamp((n + 1 - g.n) / 2.5); if (u >= 1) continue; const isR = n < 10, ph = PHI_P + TW * (i - g.front), k = COMP[base(i)];
        if (isR) { const out = clamp((g.chew - n) / 3); if (out >= 1) continue; if (out > 0) { const v = flyDir(n); nt(S, k === 'T' ? 'U' : k, cp, qf, ph, true, 0, C.rna, { rna: 1, fly: [v[0] * 60 * out, -50 * out, v[2] * 50 * out], s: 1 - out }); } else incoming(S, k === 'T' ? 'U' : k, cp, qf, ph, true, u, C.rna, n, { rna: 1 }); }
        else incoming(S, k, cp, qf, ph, true, u, C.neo, n); } }
    // enzymes
    if (show.helicase !== 0) { S.enzyme('dnab', 'dnab', EC.dnab).set(new V3(-46, -1, 0), QX, op * (show.helicase ?? 1)); S.label('hel', S.enz.get('dnab').center().add(new V3(20, 30, 40)), lab('هيليكاز', 'Helicase'), 95, -70); }
    if (show.gyrase !== 0) { const e = S.enzyme('gyr', 'gyrase', EC.gyrase).set(new V3(262, 6, 0), QX, op * (show.gyrase ?? 1)); S.label('gyr', e.center().add(new V3(0, 20, 40)), lab('توبوآيزوميراز', 'Topoisomerase (gyrase)'), 0, -130); }
    if (show.lead !== 0 && leadF) { const [p, q] = leadF; S.enzyme('p3l', 'pol3', EC.pol3).set(p, q.clone().multiply(_z.setFromAxisAngle(AZ, PHI_P)), op * (show.lead ?? 1)); S.label('p3l', p.clone().add(new V3(-10, 62, 0)), lab('بوليميراز DNA III', 'DNA polymerase III'), 20, -52); if (show.clamp) S.label('cl', p.clone().add(new V3(-66, 40, 0)), lab('المشبك المنزلق', 'Sliding clamp'), -110, -60); }
    let ssbTag = 0;
    if (show.ssb !== 0) for (const [i, [dd, p, x]] of D) { const r = mod(i, L); if (r !== 4 && r !== 14 && r !== 24) continue; const b = F - i; let gone = 0; for (const g of fr) { const lo = g.a - g.n + 1; if (i <= g.a + 5) gone = Math.max(gone, clamp((i - lo + 13) / 6)); } if (r === 24 && b > 20) gone = Math.max(gone, 0); const s = ease((b - 21) / 3.5) * (1 - gone); if (s < .02) continue; pLag.at(dd, cp, tn);
      const out = 60 * (1 - ease((b - 21) / 3.5)) + 90 * gone; S.enzyme('ssb' + mod(i, L * 4), 'ssb', EC.ssb).set(cp.clone().add(new V3(-tn.y, tn.x, 0).multiplyScalar(18 + out)), frameQ(tn), op * (show.ssb ?? 1) * s); if (s > .9 && !ssbTag && (ssbTag = 1)) S.label('ssb', cp.clone().add(new V3(-tn.y, tn.x, 0).multiplyScalar(38)), lab('بروتينات SSB', 'Single-strand binding'), -110, 70); }
    if (show.primase !== 0) { const f = fr.find(f => f.e < 40) || { a: (M + 1) * L > F ? null : 0 }; const e = f.e ?? 0, s = seg(e, 24, 25.5) * (1 - seg(e, 34, 38)); if (f.a != null && s > .01) { const [p, q] = site(f.a - f.n + 1, PHI_P); p.y -= (1 - s) * 90; S.enzyme('prim', 'primase', EC.primase).set(p, q, op * (show.primase ?? 1) * s); S.label('prim', p.clone().add(new V3(0, -30, 0)), lab('برايميز', 'Primase'), 110, 60); } 
      const f1 = fr.find(f => f.e > 27 && f.e < 74); if (f1 && !o.noNew) { pLag.at(Dat(f1.a - Math.min(4, f1.n / 2)), P, tn); S.label('rna', P.clone(), lab('بادئ RNA', 'RNA primer'), 120, 24, 'rna'); } }
    if (show.lag !== 0) { const f = fr.find(g => g.e >= 40 - 6) || null; if (f) { let p, q; if (f.e < 71) { [p, q] = site(f.front, PHI_P); if (f.e < 40) { const g = fr.find(h => h.a === f.a - L); const s = seg(f.e, 28.5, 39); if (g) { const [p2, q2] = site(g.front, PHI_P); p = p2.lerp(p, s); q = q2.slerp(q, s); p.y -= 120 * Math.sin(PI * s); } } }
        else { const nx = fr.find(h => h.a === f.a + L), s = seg(f.e - L, 28.5, 39);[p, q] = site(f.front, PHI_P); if (nx && s > 0) { const [p2, q2] = site(nx.front, PHI_P); p.lerp(p2, s); q.slerp(q2, s); p.y -= 120 * Math.sin(PI * s); } }
        S.enzyme('p3g', 'pol3', EC.pol3).set(p, q, op * (show.lag ?? 1)); S.label('p3g', S.enz.get('p3g').center().add(new V3(0, -20, 40)), lab('بوليميراز DNA III', 'DNA polymerase III'), 0, 96); S.lagPol = p; } }
    if (show.repair !== 0) for (const f of fr) { const e = f.e; if (e > 70 && e < 94) { const s = seg(e, 71, 75.5) * (1 - seg(e, 88, 93)); if (s > .01) { const [p, q] = site(f.a - f.n + 1, PHI_P + TW * (f.a - f.n + 1 - f.front)); p.y -= (1 - s) * 130; S.enzyme('p1' + mod(f.a / L, 2), 'pol1', EC.pol1).set(p, q, op * (show.repair ?? 1) * s); if (s > .6) S.label('p1', S.enz.get('p1' + mod(f.a / L, 2)).center(), lab('بوليميراز DNA I', 'DNA polymerase I'), 10, -95); } }
      if (e > 87 && e < 104) { const s = seg(e, 88.5, 92) * (1 - seg(e, 98, 102)), i = f.a - 51.5; const [p, q] = site(i, PHI_P + TW * (Math.round(i) - f.front)); if (e < 96) { S.atoms.atom(p.clone().add(new V3(0, 10, 0)), 3.2 + Math.sin(t * 6) * .6, C.bad, .5); } if (s > .01) { p.y -= (1 - s) * 120; S.enzyme('lig', 'ligase', EC.ligase).set(p, q, op * (show.repair ?? 1) * s); S.label('lig', S.enz.get('lig').center(), lab('ليغاز', 'Ligase'), -50, -80); } } }
    if (o.names !== 0) { pLead.at(o.namesAt || 430, P, tn); S.label('ls', P.clone(), lab('الشريط المتقدّم', 'Leading strand'), 0, -58, 'neo'); pLag.at(o.namesAt || 430, P, tn); if (!o.noLag) S.label('lg', P.clone(), lab('الشريط المتأخّر', 'Lagging strand'), -20, -78, 'neo'); }
    if (o.ends) { S.label('e5', new V3(F ? 200 : 0, 6, 0), lab('الـDNA الأصلي', 'Parental DNA'), 0, 74); }
    const f2 = fr.find(f => f.e > 58); if (o.okazaki && f2) { pLag.at(Dat(f2.a - f2.n * .55), P, tn); S.label('ok', P.clone(), lab('قطعة أوكازاكي', 'Okazaki fragment'), 30, 80, 'neo'); }
    drift(S, t, [-190, 0, -90, 900, 480, 200], 46);
  }
  const FORK_T = L / RATE;

  /* ================= bond formation: measured crystal snapshots (4ECR → 4ECX) ================= */
  const CH = DNA_DATA.chem, CX = CH.a.map(a => new V3(...a[3])), CY = CH.a.map(a => a[4] ? new V3(...a[4]) : null), ci = (g, n) => CH.a.findIndex(a => a[0] === g && a[1] === n);
  function chemistry(S, t) {
    const c = t % 22, arr = 1 - seg(c, 1, 5), re = seg(c, 9, 13), lv = seg(c, 14.5, 18), q = new Q4().setFromEuler(new THREE.Euler(-PI / 2 + .1, 0, .25)), o = new V3(2.5, -6.5, -2.4);
    const W = CX.map((x, i) => { const g = CH.a[i][0], n = CH.a[i][1], v = x.clone(); if (CY[i]) v.lerp(CY[i], re); v.sub(new V3(-2, 6, 3)); if (g === 'd') { v.add(new V3(-8, 6, 9).multiplyScalar(arr)); if (/^P[BG]$|^O\d[BG]$|^O3A$/.test(n)) v.add(new V3(-8, 0, 5).multiplyScalar(lv)); } v.applyQuaternion(q); return v; });
    const cf = i => { const [g, n, e] = CH.a[i]; if (e !== 'C') return col(CPK[e.toUpperCase()]); return g[0] === 'd' ? C.neo : g[0] === 'p' ? C.neo.clone().lerp(C.white, .35) : g[0] === 't' ? C.old1 : col('#7d9aa3'); };
    CH.a.forEach((a, i) => { const s = a[0][0], sc = s === 't' ? .2 : s === 'r' ? .17 : .3; if (s === 't' && a[0] === 't0') return; if (a[0] === 'p0') return; S.atoms.atom(W[i], a[2] === 'Mg' ? .8 : (VDW[a[2]] || 1.6) * sc, cf(i), a[1] === "O3'" && a[0] === 'p2' ? .3 : 0); });
    const key = (g, n) => W[ci(g, n)], O3 = key('p2', "O3'"), PA = key('d', 'PA'), OA = key('d', 'O3A');
    for (const [a, b] of CH.b) { const A = CH.a[a], B = CH.a[b]; if (A[0] === 't0' || A[0] === 'p0' || B[0] === 'p0' || B[0] === 't0') continue; const brk = (A[1] === 'PA' && B[1] === 'O3A') || (B[1] === 'PA' && A[1] === 'O3A'); const r = A[0][0] === 't' || A[0][0] === 'r' ? .1 : .16; S.atoms.bond(W[a], W[b], brk ? r * (1 - seg(re, .3, .8)) : r, cf(a), cf(b)); }
    if (arr < .02 && re < .6) S.atoms.dashes(O3, PA, .1, C.white, 8); if (re > .35) S.atoms.bond(O3, PA, .2 * seg(re, .35, .9), col(CPK.O), col(CPK.P), .25 * (1 - lv));
    const dist = O3.distanceTo(PA);
    S.label('o3', O3, "3′–OH", 60, 62, 'num'); if (arr < .5) S.label('pa', PA, lab('الفوسفات الأولى', 'α-phosphate'), -150, 40); 
    if (arr < .02 && lv < .05) S.label('dist', O3.clone().lerp(PA, .5), `<b dir="ltr">${dist.toFixed(1)} Å</b>`, 130, 10, 'num');
    if (lv > .05 || re > .8) S.label('pp', key('d', 'PB'), lab('بيروفوسفات ينفصل', 'Pyrophosphate (PPi)'), -120, -50, 'warn'); else S.label('dn', key('d', 'PG'), lab('نيوكليوتيد قادم بثلاث فوسفات', 'dATP'), -120, -60, 'neo');
    if (arr < .1 && lv < .3) S.label('mg', key('mg0', 'MG'), 'Mg²⁺', -70, 70, 'mini'); S.label('tp', key('t3', 'N3') , lab('القالب', 'Template'), 130, -40); S.label('pr', key('p1', "C4'"), lab('الشريط النامي', 'Growing strand'), 90, 60);
  }

  /* ================= proofreading ================= */
  const PZ = frameQ(new V3(1, 0, 0)), swing = [new V3(20.2, 5, -3.1), new V3(12.5, 6.2, -2.8), new V3(3.7, 7, -3.5)];
  function proof(S, t) {
    const c = t % 25; let A = c < 3.6 ? clamp(c / 1.2, 0, 3) : 3; const wrong = seg(c, 4, 6), sw = seg(c, 8.5, 11.5) * (1 - seg(c, 15, 17)), cut = seg(c, 12.5, 15), fix = seg(c, 17.5, 19.5); if (c > 20) A = 3 + clamp((c - 20) / 1.2, 0, 4);
    // position 4 is the error: template A should receive T; a C arrives instead
    const T = 'GCATACGTAGCATGCATCGGTACCATGCTAG', kAt = j => j === 4 ? 'A' : T[mod(j * 7 + 3, T.length)], adv = Math.min(A, 3) + (c > 20 ? A - 3 : 0) + Math.max(wrong * (1 - seg(c, 14, 16)), fix);
    for (let j = -44; j < 26; j++) { const k = j - adv, q = PZ, w = ease((k - .2) / 1.6); let phi = TW * Math.min(k, 0) + .25 * Math.max(k, 0); const e = Math.max(0, k - 1); if (k > .2) c0.set(RISE * Math.min(k, 1) + 4.2 * e, -4 * e * .9 * ease(e / 4), -10 * ease(e / 6)); else c0.set(k * RISE, 0, 0);
      nt(S, kAt(j), c0, q, phi, true, w, C.old1);
      let kn = COMP[kAt(j)], colr = C.neo, u, o2 = {}; if (j <= 3) u = clamp((j - Math.min(A, 3)) / 2.5); else if (j === 4) { if (c < 16.5) { kn = 'C'; colr = C.bad; u = 1 - wrong; o2.glow = .15 + .15 * Math.sin(t * 7); if (cut > 0) o2.s = 1 - seg(cut, .75, 1); } else u = 1 - fix; } else u = c > 20 ? clamp((j - 4 - (A - 3)) / 2.5) : 1;
      if (u >= 1) continue; const r = Math.round(-k); if (sw > 0 && r >= 0 && r < 3 && u === 0) { const s = swing[r].clone().applyQuaternion(PZ).multiplyScalar(sw); if (j === 4 && cut > 0) { s.add(new V3(26, 26, 60).multiplyScalar(cut)); } nt(S, kn, c0, q, phi, false, 0, colr, { fly: [s.x, s.y, s.z], spin: sw * [1.2, .8, .3][r], ...o2 }); }
      else if (j === 4 && u > 0) { const v = [30, 34, 52]; nt(S, kn, c0, q, phi, false, 0, colr, { ...o2, fly: v.map(x => x * u * 1.6), spin: u * 3, s: ease((1 - u) * 5) }); } else incoming(S, kn, c0, q, phi, false, u, colr, mod(j, 9), o2);
      if (j === 4 && c > 4 && c < 15) S.label('bad', pt.clone(), lab('C أمام A: خطأ', 'Mismatch'), 120, -80, 'warn'); if (j === 4 && c > 17.5 && c < 21) S.label('good', pt.clone(), lab('T أمام A: صحيح', 'Correct pair'), 120, -80, 'neo'); }
    const x = seg(c, 9, 11) * (1 - seg(c, 15.5, 17)), o = S.op; S.enzyme('pa', 'pol3', EC.pol3).set(new V3(), PZ, o * (1 - x)); S.enzyme('pb', 'pol3edit', EC.pol3edit).set(new V3(), PZ, o * x);
    S.label('ex', new V3(19, 18.6, -6.9).applyQuaternion(PZ), lab('موقع التصحيح', "3′→5′ exonuclease"), -170, -110); S.label('po', new V3(2, -10, 8), lab('موقع البناء', 'Polymerase site'), 60, 110);
  }

  /* ================= primer replacement and ligation ================= */
  function primer(S, t) {
    const c = t % 24, n = 10.5 * clamp((c - 5) / 8), fr0 = -Math.min(n, 10), sealed = c > 18, dy = 0;
    for (let i = -46; i < 44; i++) { const x = (i + 5) * RISE, k = base(i + 9), phi = PHI_P + TW * (i - fr0) * 1; c0.set(x, dy, 0); nt(S, k, c0, QX, phi, false, 0, C.old1);
      const kk = COMP[k]; if (i >= 1) nt(S, kk, c0, QX, phi, true, 0, C.neo); else if (i < -9) nt(S, kk, c0, QX, phi, true, 0, C.neo); else { const m = -i, out = clamp((n - m) / 1.3), u = clamp(m + 1.1 - n); 
        if (out < 1) { const v = flyDir(m); nt(S, kk === 'T' ? 'U' : kk, c0, QX, phi, true, 0, C.rna, { rna: 1, fly: [-46 * out, -50 * out * out, 40 * out * Math.sign(v[1])], spin: out * 2, s: 1 - out * .9 }); } if (u < 1) incoming(S, kk, c0, QX, phi, true, u, C.neo, m); } }
    const end = i => atomAt(COMP[base(i + 9)], 'P', new V3((i + 5) * RISE, dy, 0), QX, PHI_P + TW * (i - fr0), true);
    if (c < 6) S.label('r', new V3(-4.5 * RISE + 5 * RISE, -8, 6), lab('بادئ RNA', 'RNA primer'), 0, 90, 'rna');
    const pv = seg(c, 2, 5) * (1 - seg(c, 13.2, 15.2)); if (pv > .01) { S.enzyme('p1', 'pol1', EC.pol1).set(new V3((fr0 + 6) * RISE, -(1 - pv) * 130, 0), QX.clone().multiply(_z.setFromAxisAngle(AZ, PHI_P)).multiply(FLIP), S.op * pv); if (pv > .3) S.label('p1', S.enz.get('p1').center().add(new V3(0, 0, 20)), lab('بوليميراز DNA I', 'DNA polymerase I'), 150, 30); }
    if (c > 13.5) { const p = end(-10); if (!sealed) { S.atoms.atom(p, 1.8 + .3 * Math.sin(t * 6), C.bad, .6); S.label('nk', p, lab('شقّ: رابطة ناقصة', 'Nick'), 110, 80, 'warn'); } else { const g = 1 - seg(c, 18, 20.5); S.atoms.atom(p, 1.4 + 3 * g, C.neo, .6); S.label('ok', p, lab('التحم الشريط', 'Sealed'), 110, 80, 'neo'); } }
    const lv = seg(c, 14.5, 17) * (1 - seg(c, 20.5, 23)); if (lv > .01) { const i = -9.5, phi = PHI_P + TW * (-9 - fr0); S.enzyme('lig', 'ligase', EC.ligase).set(new V3((i + 5) * RISE, (1 - lv) * 120, 0), QX.clone().multiply(_z.setFromAxisAngle(AZ, phi)).multiply(FLIP), S.op * lv); S.label('lig', S.enz.get('lig').center().add(new V3(0, 20, 20)), lab('ليغاز', 'Ligase'), -60, -110); }
    S.label('f1', new V3(30 * RISE, 0, 6), lab('القطعة الأحدث', 'Newer fragment'), 0, -80); S.label('f2', new V3(-32 * RISE, 0, 6), lab('القطعة الأقدم', 'Older fragment'), 0, -80); drift(S, t, [0, 0, -40, 340, 180, 120], 20);
  }
  return { helix, nucleotide, pairs, strand, rna, overview, result, origin, fork, FORK_T, chemistry, proof, primer, EC };
})();
