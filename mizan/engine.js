/* محرّك العَروض: نصّ ← شبكة متحركات وسواكن ← أقرب بحر.
   1 = متحرك، 0 = ساكن. يعمل على المشكول وغير المشكول. */
(function (root) {
  const V = (bits, cost, name) => ({ bits, cost, name });
  // ——— صور التفاعيل في الحشو ———
  const F = [V('11010', 0, 'فعولن'), V('1101', .15, 'فعولُ')];
  const M = [V('1101010', 0, 'مفاعيلن'), V('110110', .5, 'مفاعلن'), V('110101', 1, 'مفاعيلُ')];
  const A = [V('10110', 0, 'فاعلن'), V('1110', .1, 'فعِلن')];
  const S = [V('1010110', 0, 'مستفعلن'), V('110110', .15, 'متفعلن'), V('101110', .2, 'مستعلن'), V('11110', 1.3, 'متعلن')];
  const T = [V('1011010', 0, 'فاعلاتن'), V('111010', .1, 'فعلاتن'), V('101101', 1, 'فاعلاتُ')];
  const K = [V('1110110', 0, 'متفاعلن'), V('1010110', .15, 'متْفاعلن')];
  const W = [V('1101110', 0, 'مفاعلتن'), V('1101010', .1, 'مفاعلْتن')];
  const U = [V('101101', 0, 'مفعلاتُ'), V('1010101', .3, 'مفعولاتُ'), V('110101', .5, 'معولاتُ')];
  const Kh = [V('110110', 0, 'متفعلن'), V('1010110', .15, 'مستفعلن')];
  const H = [V('110101', .1, 'مفاعيلُ'), V('1101010', 0, 'مفاعيلن'), V('110110', .6, 'مفاعلن')];
  // ——— صور متفرقة تقع عروضًا أو ضربًا ———
  const e = {
    mfaeelun: V('1101010', 0, 'مفاعيلن'), mfaeelunT: V('1101010', .7, 'مفاعيلن'), mfailun: V('110110', 0, 'مفاعلن'),
    faulun: V('11010', 0, 'فعولن'), faulunT: V('11010', .8, 'فعولن'), faul: V('110', .05, 'فعَلْ'), faulq: V('1101', .1, 'فعولُ'),
    faulS: V('1100', .1, 'فعولْ'), fa: V('10', .8, 'فعْ'),
    failun: V('10110', 0, 'فاعلن'), failan: V('101100', .2, 'فاعلانْ'), filun: V('1110', 0, 'فعِلن'), filunT: V('1110', .3, 'فعِلن'),
    faalun: V('1010', .1, 'فعْلن'), faalunT: V('1010', .8, 'فعْلن'), filan: V('11100', .3, 'فعِلانْ'),
    failatun: V('1011010', 0, 'فاعلاتن'), filatun: V('111010', .05, 'فعِلاتن'), mafulun: V('101010', .3, 'مفعولن'),
    mustafilun: V('1010110', 0, 'مستفعلن'), mtfilun: V('110110', .15, 'متفعلن'), mustailun: V('101110', .1, 'مستعلن'),
    mutafailun: V('1110110', 0, 'متفاعلن'), mutfailun: V('1010110', .15, 'متْفاعلن'),
    mutafailatun: V('111011010', .1, 'متفاعلاتن'), mutfailatun: V('101011010', .2, 'متْفاعلاتن'),
    mutafailan: V('11101100', .1, 'متفاعلانْ'), mutfailan: V('10101100', .2, 'متْفاعلانْ'),
    mufaalatun: V('1101110', 0, 'مفاعلتن'), mufaaltun: V('1101010', .1, 'مفاعلْتن'), mustafilan: V('10101100', .4, 'مستفعلانْ'),
  };
  const end = (...n) => n.map(k => e[k]);
  // كل صورة: [الاسم، حشو الصدر، أعاريض، حشو العجز، أضرب، كلفة]
  const same = (label, body, a, z, cost = 0) => ({ label, sadr: [...body, a], ajz: [...body, z], cost });
  const METERS = {
    'الطويل': [same('تام', [F, M, F], end('mfailun', 'mfaeelunT', 'faulunT'), end('mfaeelun', 'mfailun', 'faulun'))],
    'المديد': [same('مجزوء', [T, A], end('failatun', 'filatun', 'failun', 'filunT'), end('failatun', 'filatun', 'failun', 'filunT', 'faalun', 'failan'), .7)],
    'البسيط': [same('تام', [S, A, S], end('filun', 'faalunT'), end('filun', 'faalun')),
      same('مجزوء', [S, A], end('mustafilun', 'mtfilun', 'mafulun'), end('mustafilun', 'mafulun', 'mustafilan'), 1.2),
      same('مخلّع', [S, A], end('faulun'), end('faulun'), .3)],
    'الوافر': [same('تام', [W, W], end('faulun'), end('faulun')), same('مجزوء', [W], end('mufaalatun', 'mufaaltun'), end('mufaalatun', 'mufaaltun'), .3)],
    'الكامل': [same('تام', [K, K], end('mutafailun', 'mutfailun', 'filunT', 'filatun', 'mafulun'), end('mutafailun', 'mutfailun', 'filatun', 'mafulun', 'filunT', 'faalun')),
      same('مجزوء', [K], end('mutafailun', 'mutfailun'), end('mutafailun', 'mutfailun', 'mutafailatun', 'mutfailatun', 'mutafailan', 'mutfailan', 'filatun', 'mafulun'), .3)],
    'الهزج': [same('مجزوء', [H], [V('1101010', 0, 'مفاعيلن'), V('110101', .2, 'مفاعيلُ')], end('mfaeelun', 'faulunT'), .35)],
    'الرجز': [same('تام', [S, S], end('mustafilun', 'mtfilun', 'mustailun', 'mafulun', 'faulunT'), end('mustafilun', 'mtfilun', 'mustailun', 'mafulun', 'faulunT'), .15),
      same('مجزوء', [S], end('mustafilun', 'mtfilun', 'mustailun'), end('mustafilun', 'mtfilun', 'mustailun'), .5)],
    'الرمل': [same('تام', [T, T], end('failun', 'filun', 'failatun', 'filatun'), end('failatun', 'filatun', 'failun', 'filun', 'failan', 'filan')),
      same('مجزوء', [T], end('failatun', 'filatun'), end('failatun', 'filatun', 'failun', 'filunT'), .3)],
    'السريع': [same('تام', [S, S], end('failun', 'filunT', 'faalunT'), end('failun', 'faalun', 'failan', 'filunT'), .1)],
    'المنسرح': [same('تام', [S, U], end('mustailun', 'mafulun'), end('mustailun', 'mafulun'), .2)],
    'الخفيف': [same('تام', [T, Kh], end('failatun', 'filatun', 'mafulun'), end('failatun', 'filatun', 'mafulun', 'failun', 'filunT')),
      same('مجزوء', [T], end('mtfilun', 'mustafilun'), end('mtfilun', 'mustafilun', 'faulunT'), .6)],
    'المضارع': [same('مجزوء', [[H[0], H[2]]], end('failatun'), end('failatun'), 1.6)],
    'المقتضب': [same('مجزوء', [U], [V('101110', 0, 'مستعلن')], [V('101110', 0, 'مستعلن')], 1.2)],
    'المجتث': [same('مجزوء', [Kh], end('failatun', 'filatun'), end('failatun', 'filatun', 'mafulun'), .4)],
    'المتقارب': [same('تام', [F, F, F], end('faulun', 'faul', 'faulq'), end('faulun', 'faul', 'faulS', 'fa')), same('مجزوء', [F, F], end('faul', 'faulun'), end('faul', 'faulun'), .9)],
    'المتدارك': [same('تام', [A, A, A].map(x => [...x, V('1010', .1, 'فعْلن')]), end('failun', 'filun', 'faalun'), end('failun', 'filun', 'faalun', 'failan'), .8),
      same('مجزوء', [A, A].map(x => [...x, V('1010', .1, 'فعْلن')]), end('failun', 'filun', 'faalun'), end('failun', 'filun', 'faalun', 'failan'), 1.6)],
  };

  // ——— الكتابة العروضية ———
  const FATHA = '\u064E', DAMMA = '\u064F', KASRA = '\u0650', SHADDA = '\u0651', SUKUN = '\u0652';
  const TAN = '\u064B\u064C\u064D', MARK = /[\u064B-\u0652\u0670]/;
  const SOLAR = 'تثدذرزسشصضطظلن';
  const strip = s => s.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  const LEX = { // ما يُنطق ولا يُكتب
    'هذا': 'هاذا', 'هذه': 'هاذه', 'هذي': 'هاذي', 'هذان': 'هاذان', 'هؤلاء': 'هاؤلاء', 'ذلك': 'ذالك', 'ذلكم': 'ذالكم', 'لكن': 'لاكن', 'لكنه': 'لاكنه', 'لكني': 'لاكني', 'لكنني': 'لاكنني', 'لكنها': 'لاكنها', 'لكنما': 'لاكنما',
    'إله': 'إلاه', 'إلهي': 'إلاهي', 'الإله': 'الإلاه', 'الرحمن': 'الرحمان', 'أولئك': 'ألائك', 'هكذا': 'هاكذا', 'داود': 'داوود', 'طه': 'طاها',
  };
  const PRE = 'وفبكل';
  // أدوات وظروف معروفة الضبط: بتات كل حرف، والمائلة تفصل البدائل
  const TOOLS = {};
  `من 1 0,عن 1 0,لم 1 0,لن 1 0,هل 1 0,قد 1 0,لقد 1 1 0,بل 1 0,إن 1 0/01,أن 1 0/01,أو 1 0,أم 1 0,كي 1 0,لو 1 0,كم 1 0,كل 1 01,ثم 1 01,عما 1 01 0,مما 1 01 0,هو 1 1,هي 1 1,لي 1 0,عليك 1 1 0 1,إليك 1 1 0 1,عليه 1 1 0 1/10,إليه 1 1 0 1/10,كيف 1 0 1,حيث 1 0 1,بين 1 0 1,أين 1 0 1,ليس 1 0 1,ليت 1 0 1,غير 1 0 1,سوف 1 0 1,فوق 1 0 1,تحت 1 0 1,نحن 1 0 1,بعد 1 0 1,قبل 1 0 1,عند 1 0 1,منك 1 0 1,عنك 1 0 1,منه 1 0 1/10,عنه 1 0 1/10,أنت 1 0 1,إنما 1 01 1 0,أيها 1 01 1 0,أيتها 1 01 1 1 0,حتى 1 01 0,إلا 1 01 0,كلما 1 01 1 0,لما 1 01/1 0,منذ 1 0 1,مني 1 01 0,عني 1 01 0,إني 1 01 0,إذ 1 0,يوم 1 0 1/10`
    .split(',').forEach(t => { const [w, ...b] = t.trim().split(' '); TOOLS[w] = b.map(x => x.split('/')); });
  // ميل طفيف بحسب شيوع البحر، يفصل بين المتقاربات عند غياب الشكل
  const PRIOR = { 'الكامل': .05, 'البسيط': .1, 'الوافر': .1, 'الخفيف': .2, 'المتقارب': .2, 'الرمل': .4, 'السريع': .4, 'الرجز': .8, 'المنسرح': .4 };
  const parse = w => { // كلمة ← [{حرف، علامات}]
    const out = [];
    for (const ch of w) MARK.test(ch) ? out.length && (out[out.length - 1].m += ch) : out.push({ c: ch, m: '' });
    return out;
  };
  const expand = L => { // إدراج الألف المنطوقة في المعجم الصغير
    const bare = L.map(x => x.c).join('');
    for (const cut of [0, 1]) {
      if (cut && !PRE.includes(bare[0])) break;
      const t = LEX[bare.slice(cut)];
      if (!t) continue;
      const out = L.slice(0, cut), src = L.slice(cut); let i = 0;
      for (const c of t) (src[i] && (src[i].c === c)) ? out.push(src[i++]) : out.push({ c, m: '', add: 1 });
      if (bare.slice(cut) === 'أولئك') return [...L.slice(0, cut), { c: 'أ', m: DAMMA }, { c: 'ل', m: FATHA }, { c: 'ا', m: '' }, { c: 'ئ', m: KASRA }, { c: 'ك', m: FATHA }];
      return out;
    }
    return L;
  };
  const O = (b, c = 0) => ({ b, c });
  const isAl = L => L.length > 3 && L[0].c === 'ا' && !L[0].m && L[1].c === 'ل' && !L[1].m.includes(FATHA);
  const startsWasl = L => !!L && L[0].c === 'ا' && !/[\u064E\u064F\u0650]/.test(L[0].m);

  /* يعيد مصفوفة حروف، لكل حرف خيارات [{b: بتات, c: كلفة}] */
  function lattice(text) {
    const words = text.replace(/[^\u0621-\u0652\u0670\u0671\s]/g, ' ').replace(/\u0640/g, '').replace(/ٱ/g, 'ا').trim().split(/\s+/).filter(Boolean).map(w => expand(parse(w)));
    const out = [];
    words.forEach((L, wi) => {
      const next = words[wi + 1], nWasl = startsWasl(next), last = wi === words.length - 1;
      const bare = L.map(x => x.c).join('');
      const drop = new Set(), force = {};
      // ال التعريف، ومعها حرف جرّ أو عطف
      let p = 0;
      if (L.length > 4 && PRE.includes(L[0].c) && L[1].c === 'ا' && L[2].c === 'ل' && !L[1].m && !L[2].m.includes(FATHA)) p = 1;
      const al = isAl(p ? L.slice(1) : L);
      if (/^[وفبت]?الله$|^الل[ه]م$/.test(bare)) { // لفظ الجلالة: ا لْ لا ه
        const s = bare[0] === 'ا' ? 0 : 1;
        if (s) force[0] = [O('1')];
        force[s] = wi === 0 && !s ? [O('1')] : [O('')];
        force[s + 1] = [O('0')]; force[s + 2] = [O('10')];
      } else if (bare === 'لله') { force[0] = [O('1')]; force[1] = [O('010')];
      } else if (al) {
        const i = p, sun = SOLAR.includes(L[i + 2].c);
        force[i] = wi === 0 && !p ? [O('1')] : [O('')];
        if (L[i + 2].c === 'ا') { force[i + 1] = [O('1')]; force[i + 2] = [O('')]; }
        else if (sun) { force[i + 1] = [O('')]; force[i + 2] = L[i + 2].c === 'ل' && !L[i + 2].m ? [O('01'), O('1', .3)] : [O('01')]; }
        else { force[i + 1] = [O('0')]; force[i + 2] = L[i + 2].c === 'آ' ? [O('10')] : [O('1')]; }
      } else if (L.length > 3 && L[0].c === 'ل' && L[1].c === 'ل' && !L[1].m.includes(FATHA)) {
        force[0] = [O('1')];
        if (SOLAR.includes(L[2].c)) { force[1] = [O('')]; force[2] = [O('01')]; } else force[1] = [O('0'), O('01', .6)];
      } else if (L.length > 4 && 'وف'.includes(L[0].c) && L[1].c === 'ل' && L[2].c === 'ل' && !L[2].m.includes(FATHA)) {
        force[0] = [O('1')]; force[1] = [O('1')];
        if (SOLAR.includes(L[3].c)) { force[2] = [O('')]; force[3] = [O('01')]; } else force[2] = [O('0')];
      } else if (L[0].c === 'ا' && !L[0].m && L.length > 2 && !L[1].m && 'اوي'.indexOf(L[1].c) < 0) { // همزة وصل: ما بعدها ساكن
        force[0] = wi === 0 ? [O('1')] : [O(''), O('1', 1)]; force[1] = [O('0'), O('01', .3), O('1', .7)];
      } else if (L[0].c === 'ا' && !L[0].m) force[0] = wi === 0 ? [O('1')] : [O(''), O('1', 1)];
      else if (L.length > 3 && PRE.includes(L[0].c) && L[1].c === 'ا' && /[\u0621-\u064A]/.test(L[2].c) && !L[1].m) force[1] = [O('0'), O('', L[2].m.includes(SUKUN) ? 0 : .5)];
      const N = L.length;
      const cut = TOOLS[bare] ? 0 : PRE.includes(bare[0]) && TOOLS[bare.slice(1)] ? 1 : -1;
      if (cut >= 0) TOOLS[bare.slice(cut)].forEach((b, j) => {
        const i = j + cut; if (L[i].m || (cut && L[0].m)) return;
        const fin = i === N - 1;
        force[i] = fin && nWasl && 'اىي'.includes(L[i].c) && b[0] === '0' ? [O(''), O('0', 1.5)] : fin && nWasl ? b.map(x => x === '0' ? O('1') : O(x === '1/10' ? '1' : x, .1)) : b.map((x, q) => O(x, q * .1));
        if (cut) force[0] = [O('1')];
        if (cut && !j && /ه[وي]$/.test(bare)) force[i] = [O('1'), O('0', .1)];
      });
      // واو الجماعة وألفها
      const plural = N > 2 && L[N - 1].c === 'ا' && L[N - 2].c === 'و' && !L[N - 1].m && !/[\u064B\u064E]/.test(L[N - 2].m) && !L[N - 3].m.includes(FATHA);

      L.forEach((x, i) => {
        const { c, m } = x, fin = i === N - 1, pv = L[i - 1], key = { ch: c + m, w: wi };
        let o;
        const vowel = /[\u064E\u064F\u0650]/.test(m), sh = m.includes(SHADDA), tan = [...TAN].some(t => m.includes(t)), suk = m.includes(SUKUN);
        const pTan = pv && [...TAN].some(t => pv.m.includes(t));
        if (force[i]) o = force[i];
        else if (c === 'ا') {
          if (pTan) o = [O('')];
          else if (tan) o = [O('10')]; // فتحتان على الألف: الحرف قبلها يُحسب متحركًا
          else if (x.add) o = [O('0')];
          else if (fin && plural) o = [O(''), O('0', 1.2)];
          else if (fin && bare === 'أنا') o = nWasl ? [O('')] : [O(''), O('0', .1)];
          else if (fin && nWasl) o = [O(''), O('0', 1.5)];
          else if (i === 0) o = [O('1')];
          else o = [O('0')];
          if (tan) o = [O('0')];
        } else if (c === 'آ') o = i ? [O('10')] : [O('10')];
        else if (c === 'ى') o = pTan ? [O('')] : tan ? [O('0')] : nWasl ? [O(''), O('0', 1.5)] : [O('0')];
        else if (tan) o = [O(sh ? '010' : '10')];
        else if (sh) o = [O('01')];
        else if (suk) o = [O('0')];
        else if (vowel) {
          o = [O('1')];
          if (fin && c === 'ه' && N > 1) o = [O('10', .1), O('1', .1)];
        } else if (fin && plural) o = [O('')];
        else if (i === N - 2 && plural) o = nWasl ? [O('')] : [O('0'), O('1', .9)];
        else if (c === 'و' || c === 'ي') {
          const pvv = pv && (pv.m.match(/[\u064E\u064F\u0650]/) || [])[0];
          const nxtA = L[i + 1] && 'اىةآ'.includes(L[i + 1].c);
          if (i === 0) o = [O('1')];
          else if (pv.c === 'ا' && !force[i - 1]) o = [O('1'), O('0', 1)];
          else if (nxtA) o = [O('1'), O('01', .35)];
          else if (pvv) o = fin && nWasl ? [O(''), O('1', .6), O('0', 1.5)] : [O('0'), O('1', 1)];
          else if (fin) o = nWasl ? [O(''), O('1', .5), O('0', 1.5)] : [O('0'), O('1', .5), O('01', .8), O('10', 1.4)];
          else o = [O('0'), O('1', .6), O('01', .9)];
        } else { // صامت بلا علامة
          const nxtLong = L[i + 1] && 'اىآ'.includes(L[i + 1].c) && !(plural && i >= N - 2);
          if (i === 0) o = [O('1')];
          else if (c === 'ة') o = last ? [O('0'), O('1', .1), O('10', .2)] : [O('1'), O('10', .35)];
          else if (nxtLong && L[i + 1].m && TAN.includes(L[i + 1].m)) o = [O('1')];
          else if (nxtLong) o = [O('1'), O('01', .5)];
          else if (fin) {
            o = [O('1', .1), O('0', .3), O('10', .45), O('01', .9), O('010', 1.4)];
            if (c === 'ه') o = [O('10', .1), O('1', .1), O('0', .6), O('01', 1.5)];
            if (pv && 'ايو'.includes(pv.c) && !pv.m) o = [O('1', .05), O('10', .4), O('0', .8)];
          } else if (pv && pv.c === 'ا' && !force[i - 1]) o = [O('1'), O('01', .9)];
          else o = [O('1', .1), O('0', .1), O('01', .6)];
        }
        // إشباع ميم الجماعة
        if (fin && c === 'م' && N > 2 && /[هكت]/.test(L[N - 2].c) && !vowel && !sh) o = [...o, O('10', .5)];
        // إشباع آخر الشطر
        if (fin && last) o = o.flatMap(q => q.b.endsWith('1') ? [O(q.b + '0', q.c), O(q.b, q.c + .15)] : q.b === '0' && !suk && !'اىوي'.includes(c) ? [O('0', q.c + .15)] : [q]);
        const best = {}; o.forEach(q => { if (!(best[q.b] <= q.c)) best[q.b] = q.c; });
        out.push({ ...key, o: Object.entries(best).map(([b, cc]) => O(b, cc)) });
      });
    });
    return out;
  }

  const MISS = 2.6; // كلفة بتّ مخالف: يسمح بتشخيص الكسر بدل الرفض
  function align(lat, slots, slack) {
    // حالة: خانة|صورة|موضع|أخطاء
    let states = new Map([['0|-1|0', { c: 0, s: 0, v: -1, k: 0, prev: null, bad: 0 }]]);
    const step = (st, bit) => { // تقدّم بتًّا واحدًا
      const res = [];
      const go = (s, v, k, base) => {
        const f = slots[s][v], ok = f.bits[k] === bit;
        if (!ok && (!slack || st.bad >= 3)) return;
        const nk = k + 1, done = nk === f.bits.length;
        res.push({ s: done ? s + 1 : s, v: done ? -1 : v, k: done ? 0 : nk, c: base + (ok ? 0 : MISS), foot: done ? [s, v] : null, open: k === 0 ? [s, v] : null, bad: st.bad + (ok ? 0 : 1) });
      };
      if (st.v >= 0) go(st.s, st.v, st.k, st.c);
      else if (st.s < slots.length) slots[st.s].forEach((f, v) => go(st.s, v, 0, st.c + f.cost));
      return res;
    };
    for (let i = 0; i < lat.length; i++) {
      const nx = new Map();
      for (const st of states.values()) for (const o of lat[i].o) {
        let cur = [{ ...st, trail: [] }];
        for (const b of o.b) cur = cur.flatMap(q => step(q, b).map(r => ({ ...r, trail: [...q.trail, { s: r.foot ? r.foot[0] : r.s, v: r.foot ? r.foot[1] : r.v, bit: b, bad: r.bad > q.bad }] })));
        for (const q of cur) {
          const id = q.s + '|' + q.v + '|' + q.k, c = q.c + o.c, old = nx.get(id);
          if (!old || c < old.c) nx.set(id, { c, s: q.s, v: q.v, k: q.k, bad: q.bad, prev: st, bits: o.b, trail: q.trail, i });
        }
      }
      states = nx;
      if (!states.size) return null;
    }
    const fin = states.get(slots.length + '|-1|0');
    if (!fin) return null;
    const letters = []; for (let q = fin; q.prev; q = q.prev) letters.unshift({ ch: lat[q.i].ch, w: lat[q.i].w, bits: q.bits, trail: q.trail });
    const feet = slots.map(() => ({ name: '', bits: '', bad: 0, text: '' }));
    let lastS = 0, lastW = 0;
    letters.forEach(l => {
      const s = l.trail.length ? l.trail[l.trail.length - 1].s : lastS;
      if (l.w !== lastW) { feet[l.trail.length ? l.trail[0].s : s].text += ' '; lastW = l.w; }
      feet[l.trail.length ? l.trail[0].s : s].text += l.ch;
      l.trail.forEach(t => { const f = feet[t.s]; f.bits += t.bit; f.name = slots[t.s][t.v].name; f.pat = slots[t.s][t.v].bits; f.base = t.s < slots.length - 1 && t.v > 0 ? slots[t.s][0].name : ''; if (t.bad) { f.bad++; (f.at = f.at || []).push(f.bits.length - 1); } });
      lastS = s;
    });
    return { cost: fin.c, feet, bad: fin.bad };
  }

  function scan(sadr, ajz) {
    const a = lattice(sadr), b = ajz ? lattice(ajz) : null, run = slack => {
      const res = [];
      for (const [meter, forms] of Object.entries(METERS)) {
        let best = null;
        for (const f of forms) {
          const x = a.length ? align(a, f.sadr, slack) : null; if (!x) continue;
          const y = b && b.length ? align(b, f.ajz, slack) : null; if (b && b.length && !y) continue;
          const cost = x.cost + (y ? y.cost : 0) + f.cost + (PRIOR[meter] || 0);
          if (!best || cost < best.cost) best = { meter, form: f.label, cost, sadr: x.feet, ajz: y ? y.feet : null, bad: x.bad + (y ? y.bad : 0) };
        }
        if (best) res.push(best);
      }
      return res.sort((p, q) => p.cost - q.cost);
    };
    const strict = run(false);
    return strict.length ? strict : run(true);
  }
  root.Arud = { scan, lattice, strip, METERS };
})(typeof window === 'undefined' ? globalThis : window);
