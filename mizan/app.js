{
const $ = id => document.getElementById(id);
const esc = s => s.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ——— الدوائر: 1 متحرك، 0 ساكن، والمسافة تفصل الأسباب عن الأوتاد ——— */
const m = (name, feet, key, say) => ({ name, feet, key, say });
const x = (name, feet) => m(name, feet, '', 'بحر مهمل: يخرج من الدائرة بالحساب، ولم يُعرف للعرب القدماء شعر عليه.');
const CIRCLES = [
  { name: 'المختلف', units: '110 10 110 10 10 110 10 110 10 10', at: [
    m('الطويل', 'فعولن مفاعيلن فعولن مفاعيلن', 'طويلٌ له دون البحور فضائلُ', 'نَفَسٌ مديد يتّسع للقصّ والحكمة، وعليه المعلّقة الأشهر: قفا نبكِ.'),
    m('المديد', 'فاعلاتن فاعلن فاعلاتن فاعلن', 'لمديد الشعر عندي صفاتُ', 'لا يُستعمل إلا مجزوءًا، وهو قليل في الشعر.'),
    x('المستطيل', 'مفاعيلن فعولن مفاعيلن فعولن'),
    m('البسيط', 'مستفعلن فاعلن مستفعلن فاعلن', 'إنّ البسيط لديه يُبسط الأملُ', 'بحر الخيل والليل، وبحر البردة.'),
    x('الممتد', 'فاعلن فاعلاتن فاعلن فاعلاتن')] },
  { name: 'المؤتلف', units: '110 11 10 110 11 10 110 11 10', at: [
    m('الوافر', 'مفاعلتن مفاعلتن مفاعلتن', 'بحور الشعر وافرها جميلُ', 'تصير تفعيلته الأخيرة في الاستعمال: فعولن، فيأتي آخره كالوقفة.'),
    m('الكامل', 'متفاعلن متفاعلن متفاعلن', 'كمُل الجمال من البحور الكاملُ', 'أكثر البحور حركات، وهو الوافر نفسه يبدأ بعد وتده.'),
    x('المتوفّر', 'فاعلاتك فاعلاتك فاعلاتك')] },
  { name: 'المجتلب', units: '110 10 10 110 10 10 110 10 10', at: [
    m('الهزج', 'مفاعيلن مفاعيلن مفاعيلن', 'على الأهزاج تسهيلُ', 'لا يُستعمل إلا مجزوءًا: تفعيلتان في الشطر.'),
    m('الرجز', 'مستفعلن مستفعلن مستفعلن', 'في أبحر الأرجاز بحرٌ يسهلُ', 'مركب الحُداة ثم النحاة، وعليه ألفيّة ابن مالك.'),
    m('الرمل', 'فاعلاتن فاعلاتن فاعلاتن', 'رمل الأبحر ترويه الثقاتُ', 'وزن الغناء والموشّحات: جادك الغيث.')] },
  { name: 'المشتبه', units: '10 10 110 10 10 110 10 10 101', at: [
    m('السريع', 'مستفعلن مستفعلن مفعولاتُ', 'بحرٌ سريعٌ ما له ساحلُ', 'تصير مفعولاتُ في الاستعمال: فاعلن.'),
    x('المتّئد', 'فاعلاتن فاعلاتن مستفع لن'), x('المنسرد', 'مفاعيلن مفاعيلن فاع لاتن'),
    m('المنسرح', 'مستفعلن مفعولاتُ مستفعلن', 'منسرحٌ فيه يُضرب المثلُ', 'يوهمك بالتعثّر ثم يستقيم.'),
    m('الخفيف', 'فاعلاتن مستفع لن فاعلاتن', 'يا خفيفًا خفّت به الحركاتُ', 'أقرب البحور إلى نبرة المتأمّل: غيرُ مُجدٍ في ملّتي.'),
    m('المضارع', 'مفاعيلن فاع لاتن مفاعيلن', 'تُعدّ المضارعاتُ', 'نادر جدًا، ولا يُستعمل إلا مجزوءًا.'),
    m('المقتضب', 'مفعولاتُ مستفعلن مستفعلن', 'اقتضب كما سألوا', 'مجزوء دائمًا، وأشهر ما عليه: حامل الهوى تعبُ.'),
    m('المجتث', 'مستفع لن فاعلاتن فاعلاتن', 'إن جُثّت الحركاتُ', 'لا يُستعمل إلا مجزوءًا، كأنه اجتُثّ من الخفيف.'),
    x('المطّرد', 'فاع لاتن مفاعيلن مفاعيلن')] },
  { name: 'المتّفق', units: '110 10 110 10 110 10 110 10', at: [
    m('المتقارب', 'فعولن فعولن فعولن فعولن', 'عن المتقارب قال الخليلُ', 'خُطى متساوية متلاحقة، تصلح للحماسة: إذا الشعبُ يومًا.'),
    m('المتدارك', 'فاعلن فاعلن فاعلن فاعلن', 'حركاتُ المُحدَثِ تنتقلُ', 'يُنسب استدراكه إلى الأخفش، ومن هنا اسمه.')] },
];
CIRCLES.forEach(c => { let n = 0; c.u = c.units.split(' ').map(b => { const o = { b, at: n }; n += b.length; return o; }); c.bits = c.units.replace(/ /g, ''); c.n = n; });

/* ——— الصينية ——— */
const C = 300, R = 222, pol = (r, a) => [C + r * Math.sin(a), C - r * Math.cos(a)]; // الزاوية الموجبة مع عقارب الساعة
let ci = 0, si = 0, rot = 0, goal = 0, lit = -1, raf = 0;
const cur = () => CIRCLES[ci].at[si];
const ang = i => rot - i / CIRCLES[ci].n * 2 * Math.PI; // يسارًا من الإبرة، كما تُقرأ العربية
const dimples = [];
for (const [r, n, s] of [[285, 72, 3.2], [270, 60, 1.6], [176, 54, 1.8], [104, 40, 1.8]]) for (let i = 0; i < n; i++) { const [a, b] = pol(r, i / n * 6.28319); dimples.push(`<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${s}"/>`); }
$('tray').innerHTML = `<defs><radialGradient id="g" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#ffc79c"/><stop offset=".45" stop-color="#d9804c"/><stop offset="1" stop-color="#a34a22"/></radialGradient>
<linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd9b8"/><stop offset="1" stop-color="#7a2e12"/></linearGradient></defs>
<ellipse cx="312" cy="314" rx="286" ry="284" fill="#4c160a"/><circle cx="300" cy="300" r="294" fill="url(#r)"/><circle cx="300" cy="300" r="277" fill="url(#g)"/>
<g fill="#6d2810" opacity=".6">${dimples.join('')}</g><g id="ring"></g><circle cx="300" cy="300" r="97" fill="#2b0e07"/>
<g id="mid"></g><path d="M300 58 L287 14 Q300 2 313 14Z" fill="#7fe0ca" stroke="#0a3d37" stroke-width="2"/>`;
function draw() {
  const c = CIRCLES[ci], stepA = 2 * Math.PI / c.n; let h = '';
  c.u.forEach((u, i) => {
    const pad = stepA * .4, [x1, y1] = pol(R, ang(u.at) + pad), [x2, y2] = pol(R, ang(u.at + u.b.length - 1) - pad), w = u.b.length === 3;
    h += `<path d="M${x1} ${y1}A${R} ${R} 0 0 0 ${x2} ${y2}" fill="none" stroke="${w ? '#0e5048' : '#5b1f0d'}" stroke-width="42"/>`;
    const k = i % c.at.length, s = i < c.at.length ? c.at[k] : null;
    if (s) { const [a, b] = pol(140, ang(u.at)); h += `<text x="${a.toFixed(1)}" y="${b.toFixed(1)}" font-size="${i === si ? 24 : 20}" font-weight="${i === si ? 700 : 500}" fill="${s.key ? '#2b0e07' : '#7a2e12'}">${s.name}</text>`; }
  });
  [...c.bits].forEach((b, i) => { const [a, y] = pol(R, ang(i)), on = i === lit; h += `<circle cx="${a.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 17 : b === '1' ? 12 : 8}" fill="${b === '1' ? (on ? '#7fe0ca' : '#fdeee1') : (on ? '#7fe0ca' : 'none')}" stroke="#fdeee1" stroke-width="${b === '1' ? 0 : 3}"/>`; });
  $('ring').innerHTML = h;
}
function spin() { cancelAnimationFrame(raf); const go = () => { const d = goal - rot; rot = Math.abs(d) < .002 || still ? goal : rot + d * .14; draw(); if (rot !== goal) raf = requestAnimationFrame(go); }; go(); }
function pick(i, keep) {
  stop(); si = i; const c = CIRCLES[ci], t = c.u[i].at / c.n * 2 * Math.PI;
  goal = t + Math.round((rot - t) / (2 * Math.PI)) * 2 * Math.PI; if (!keep) rot = goal;
  const s = cur();
  $('mid').innerHTML = `<text x="300" y="${s.key ? 300 : 288}" font-size="40" font-weight="700" fill="#fdeee1">${s.name}</text>${s.key ? '' : '<text x="300" y="328" font-size="20" fill="#7fe0ca">مهمل</text>'}`;
  $('key').textContent = s.key || 'لا مفتاح له، فلم يُفتح بعد'; $('feet').textContent = s.feet; $('say').textContent = s.say;
  $('starts').innerHTML = c.at.map((q, j) => `<button type="button" data-i="${j}" aria-pressed="${j === si}"${q.key ? '' : ' style="border-style:dashed"'}>${q.name}</button>`).join('');
  spin();
}
function circle(i) { ci = i; rot = 0; $('circles').innerHTML = CIRCLES.map((c, j) => `<button type="button" data-i="${j}" aria-pressed="${j === ci}">${c.name}</button>`).join(''); pick(0); }
const refocus = (box, i) => $(box).children[i].focus({ preventScroll: true });
$('circles').onclick = e => { const b = e.target.closest('button'); if (b) { const i = +b.dataset.i; circle(i); refocus('circles', i); } };
$('starts').onclick = e => { const b = e.target.closest('button'); if (b) { const i = +b.dataset.i; pick(i, true); refocus('starts', i); } };
{ // السحب واللمس
  const t = $('tray'); let g = null;
  const at = e => { const b = t.getBoundingClientRect(), k = 600 / b.width, X = (e.clientX - b.left) * k - C, Y = (e.clientY - b.top) * k - C; return { a: Math.atan2(X, -Y), r: Math.hypot(X, Y) }; };
  const near = f => { const c = CIRCLES[ci]; let best = 0, bd = 9; c.at.forEach((_, i) => { const d = Math.abs(Math.atan2(Math.sin(f(i)), Math.cos(f(i)))); if (d < bd) { bd = d; best = i; } }); return best; };
  t.onpointerdown = e => { stop(); cancelAnimationFrame(raf); g = { ...at(e), far: 0 }; t.setPointerCapture(e.pointerId); };
  t.onpointermove = e => { if (!g) return; const p = at(e), d = Math.atan2(Math.sin(p.a - g.a), Math.cos(p.a - g.a)); g.far += Math.abs(d); if (g.far > .04) { rot += d; draw(); } g.a = p.a; };
  t.onpointerup = () => { if (!g) return; const q = g; g = null; const c = CIRCLES[ci];
    if (q.far > .04) { // أقرب بداية في الدورة كلها، ثم ردّها إلى بحرها
      let best = 0, bd = 9; c.u.forEach((u, i) => { const a = ang(u.at), d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (d < bd) { bd = d; best = i; } });
      const k = best % c.at.length; rot -= (c.u[best].at - c.u[k].at) / c.n * 2 * Math.PI; pick(k, true); // الدائرة متناظرة، فلا يُرى الفرق
    } else if (q.r > 100) pick(near(i => ang(c.u[i].at) - q.a), true); else play();
  };
  t.onpointercancel = () => { if (g) { g = null; pick(si, true); } };
}

/* ——— الطَّرق: دُمّ للمقطع الطويل، وتَك للقصير ——— */
let ac, timers = [], live = [];
function stop() { timers.forEach(clearTimeout); timers = []; live.forEach(n => { try { n.stop(); } catch { } }); live = []; if (lit >= 0) { lit = -1; draw(); } document.querySelectorAll('.foot.on').forEach(e => e.classList.remove('on')); $('play').textContent = 'اطرق الإيقاع'; $('play2').textContent = 'اطرق البيت'; }
function hit(t, long) { // نحاس مطروق: ثلاث نغمات غير توافقية تتلاشى
  for (const [f, v, d] of long ? [[196, .5, .5], [541, .16, .38], [1058, .07, .22]] : [[392, .26, .13], [1082, .12, .09], [2110, .05, .06]]) {
    const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02); live.push(o);
  }
}
async function beat(bits, each, btn, done) { // bits: '1' طرقة، '0' امتداد، ' ' سكتة
  stop(); btn.textContent = 'أوقف';
  ac = ac || new (window.AudioContext || window.webkitAudioContext)(); await ac.resume();
  const T = .155, t0 = ac.currentTime + .08;
  [...bits].forEach((b, i) => { if (b === '1') hit(t0 + i * T, bits[i + 1] === '0'); timers.push(setTimeout(() => each(i), 80 + i * T * 1000)); });
  timers.push(setTimeout(done || stop, 200 + bits.length * T * 1000));
}
function play() {
  if (timers.length) return stop();
  const c = CIRCLES[ci], o = c.u[si].at, b = c.bits.slice(o) + c.bits.slice(0, o);
  beat(b + '  ' + b, i => { const k = i < c.n ? i : i - c.n - 2; lit = k >= 0 && k < c.n && !(i >= c.n && i < c.n + 2) ? (k + o) % c.n : -1; draw(); }, $('play')).catch(stop);
}
$('play').onclick = play;

/* ——— الميزان ——— */
const TRY = [
  ['المتنبي بلا تشكيل', 'على قدر أهل العزم تأتي العزائم', 'وتأتي على قدر الكرام المكارم'],
  ['بيت مكسور', 'إنما الأمم الأخلاق ما بقيت', 'فإن هم ذهبت أخلاقهم ذهبوا'],
  ['وقد جُبر', 'وإنما الأمم الأخلاق ما بقيت', 'فإن هم ذهبت أخلاقهم ذهبوا'],
  ['الشابي', 'إذا الشعب يوما أراد الحياة', 'فلا بد أن يستجيب القدر'],
  ['أحمد شوقي', 'وما نيل المطالب بالتمني', 'ولكن تؤخذ الدنيا غلابا'],
];
$('tries').innerHTML = TRY.map((t, i) => `<button type="button" data-i="${i}">${t[0]}</button>`).join('');
let res = null;
const Z = '\u200d';
function footHTML(f, i, all) {
  const cutL = i < all.length - 1 && !all[i + 1].text.startsWith(' ') && !f.text.endsWith(' '), cutR = i > 0 && !f.text.startsWith(' ');
  const why = f.bad ? 'هنا الكسر' : f.base && f.base !== f.name ? 'أصلها ' + f.base : '';
  return `<div class="foot${f.bad ? ' bad' : ''}"><b>${cutR ? Z : ''}${esc(f.text.trim())}${cutL ? Z : ''}</b><span class="bits" aria-hidden="true">${[...f.pat].map((b, k) => `<i class="${b === '0' ? 'o' : ''}${f.at && f.at.includes(k) ? ' x' : ''}"></i>`).join('')}</span><span>${f.bad ? 'أقربها ' : ''}${f.name}</span><small>${why}</small></div>`;
}
function weigh() {
  stop(); const a = $('sadr').value, b = $('ajz').value; res = null;
  const has = s => /[\u0621-\u064A]{2}/.test(s), blank = (n, t) => { $('name').textContent = n; $('note').textContent = t; $('h1').innerHTML = $('h2').innerHTML = ''; $('play2').hidden = true; };
  if (!has(a)) return blank('الكفّة فارغة', 'اكتب صدر البيت على الأقل، ويزداد الحكم ثقةً بالعجز.');
  const all = Arud.scan(a, has(b) ? b : ''), r = all[0];
  if (!r) return blank('خارج البحور', 'لم يستقم على بحر من الستة عشر، ولو بتسامح يسير. تحقّق من موضع القسمة بين الشطرين، أو من كلمة سقطت أو زيدت، أو أضف التشكيل.');
  res = r; $('play2').hidden = false;
  const second = all[1] && !r.bad && all[1].cost - r.cost < .5 ? all[1].meter : '';
  $('name').textContent = r.bad ? 'أقرب إلى ' + r.meter : r.meter;
  $('note').textContent = r.bad ? `${r.bad === 1 ? 'اختلّ حرف واحد' : r.bad === 2 ? 'اختلّ حرفان' : 'اختلّت ثلاثة أحرف'}، والموضع معلَّم أدناه. قد تكفيك واوٌ تُزاد أو همزةٌ تُوصل.`
    : second ? `ينازعه ${second} منازعةً قريبة. أضف حركة أو حركتين في موضع اللبس يُحسم الأمر.` : r.form === 'تام' ? 'تامّ التفاعيل.' : `من صورته ${r.form === 'مخلّع' ? 'المخلّعة' : 'المجزوءة'}.`;
  $('h1').innerHTML = r.sadr.map(footHTML).join(''); $('h2').innerHTML = r.ajz ? r.ajz.map(footHTML).join('') : '';
}
$('play2').onclick = () => {
  if (timers.length) return stop(); if (!res) return;
  const feet = [...res.sadr, null, ...(res.ajz || [])], own = []; let bits = '', k = 0;
  feet.forEach(f => { if (!f) { bits += '  '; own.push(-1, -1); } else { bits += f.pat; for (const _ of f.pat) own.push(k); k++; } });
  const el = [...document.querySelectorAll('#scale .foot')];
  beat(bits, i => el.forEach((e, j) => e.classList.toggle('on', j === own[i])), $('play2')).catch(stop);
};
let wait; const later = () => { clearTimeout(wait); wait = setTimeout(weigh, 180); };
$('sadr').oninput = $('ajz').oninput = later; $('f').onsubmit = e => { e.preventDefault(); weigh(); };
const load = (a, b) => { $('sadr').value = a; $('ajz').value = b; weigh(); };
$('tries').onclick = e => { const b = e.target.closest('button'); if (b) load(...TRY[b.dataset.i].slice(1)); };

/* ——— الحيل ——— */
const CRAFT = [
  ['شبِّه، ثم انسَ أنك شبّهت', 'امرؤ القيس، الطويل', 'وَلَيْلٍ كَمَوْجِ الْبَحْرِ أَرْخَى سُدُولَهُ', 'عَلَيَّ بِأَنْوَاعِ الْهُمُومِ لِيَبْتَلِي', 'بدأ بتشبيه له أداة: «كموج»، ثم أسقط الأداة فصار الليل ذا سدول يُرخيها. التشبيه يستأذن القارئ، والاستعارة تدخل بعده بلا استئذان.', 'Simile, then metaphor', 'Grief came like weather, and settled in the rooms.'],
  ['كرِّر الواو حتى يزدحم المشهد', 'المتنبي، البسيط', 'الْخَيْلُ وَاللَّيْلُ وَالْبَيْدَاءُ تَعْرِفُنِي', 'وَالسَّيْفُ وَالرُّمْحُ وَالْقِرْطَاسُ وَالْقَلَمُ', 'سبعة أسماء، وفعل واحد يكفيها جميعًا. وختمَ بالقلم بعد السيف، فكان الترتيب نفسه حجّة: آخر ما يُذكر أول ما يُحفظ.', 'Polysyndeton', 'The rent and the rain and the long road home all knew my name.'],
  ['كلمة واحدة بمعنيين', 'أبو تمام، البسيط', 'السَّيْفُ أَصْدَقُ أَنْبَاءً مِنَ الْكُتُبِ', 'فِي حَدِّهِ الْحَدُّ بَيْنَ الْجِدِّ وَاللَّعِبِ', '«حدّه» شفرته، و«الحدّ» الفاصل: جناس تامّ يجعل اللفظ برهانًا على المعنى. ثم جاء الطباق بين الجدّ واللعب فأحكم الإغلاق.', 'Pun with antithesis', 'A deadline draws the line between intention and work.'],
  ['اسأل سؤالًا جوابه فيه', 'عنترة، الكامل', 'هَلْ غَادَرَ الشُّعَرَاءُ مِنْ مُتَرَدَّمِ', 'أَمْ هَلْ عَرَفْتَ الدَّارَ بَعْدَ تَوَهُّمِ', 'استفهام معناه النفي: ما ترك السابقون شيئًا يُرقَّع. ولو قالها خبرًا لجادلته، لكنه سألك فأجبت نفسك بما يريد.', 'Rhetorical question', 'What is left to say that silence has not said better?'],
  ['انفِ الشائع، ثم أثبت البديل', 'أحمد شوقي، الوافر', 'وَمَا نَيْلُ الْمَطَالِبِ بِالتَّمَنِّي', 'وَلَكِنْ تُؤْخَذُ الدُّنْيَا غِلَابَا', '«ما … ولكن» تهدم ثم تبني، فيصل المعنى إلى أرض ممهّدة. استعملها حين يكون للقارئ ظنّ سابق حقًا، وإلا نفيتَ ما لم يقله أحد.', 'Denial, then correction', 'Trust is not declared; it is earned in small coins.'],
  ['قدِّم ما يؤلمك', 'أبو العلاء المعري، الخفيف', 'غَيْرُ مُجْدٍ فِي مِلَّتِي وَاعْتِقَادِي', 'نَوْحُ بَاكٍ وَلَا تَرَنُّمُ شَادِ', 'الأصل: نوحُ الباكي غيرُ مجدٍ. قدّم الحكم وأخّر المحكوم عليه، فقرأتَ الشطر الأول كله تنتظر: ما الذي لا يُجدي؟ ثم سوّى بين الضدّين.', 'Fronting', 'Gone, by morning, was every reason we had for staying.'],
  ['أعطِ المجرّد إرادة', 'أبو القاسم الشابي، المتقارب', 'إِذَا الشَّعْبُ يَوْمًا أَرَادَ الْحَيَاةَ', 'فَلَا بُدَّ أَنْ يَسْتَجِيبَ الْقَدَرْ', 'القدر يُطاع عادةً، وهنا يستجيب. فعل واحد قلب ميزان القوة. فتّش عن الفعل قبل الصفة؛ الصفة تصف المشهد، والفعل يغيّره.', 'Personification', 'Ask long enough, and even the door grows curious.'],
  ['خاطِب من لا يسمع', 'الحصري القيرواني، المتدارك', 'يَا لَيْلُ الصَّبُّ مَتَى غَدُهُ', 'أَقِيَامُ السَّاعَةِ مَوْعِدُهُ', 'نادى الليل ولم يشكُه إلى أحد، فصرنا نسترق السمع إلى بوحه. ثم بالغ في صورة سؤال، والمبالغة إذا سألت خفّ ادّعاؤها.', 'Apostrophe', 'O clock, whose side are you on?'],
];
$('list').innerHTML = CRAFT.map((c, i) => `<article><h3>${c[0]}</h3><p class="verse"><span>${c[2]}</span><span>${c[3]}</span></p><p class="who">${c[1]}</p><p>${c[4]}</p><p class="en" lang="en"><strong>${c[5]}.</strong> ${c[6]}</p><button type="button" data-i="${i}">زِن هذا البيت</button></article>`).join('');
$('list').onclick = e => { const b = e.target.closest('button'); if (b) { const c = CRAFT[b.dataset.i]; load(c[2], c[3]); $('scale').scrollIntoView(); } };

circle(0); weigh();
const hot = window.claude && window.claude.hot;
if (hot) { hot.snapshot && hot.snapshot(() => ({ a: $('sadr').value, b: $('ajz').value })); const back = d => d && typeof d.a === 'string' && load(d.a, d.b || ''); hot.ready ? hot.ready(back) : back(hot.data); }
if (document.fonts) document.fonts.ready.then(draw);
window.__mizan = { CIRCLES, CRAFT, TRY };
}
