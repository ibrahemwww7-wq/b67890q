/* Lesson player: steps, captions, timeline, sheets, quiz. */
'use strict';
{
  const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M7 4l14 8-14 8z"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>' };
  // keep numbers, units and Latin terms in reading order inside Arabic lines
  const RUN = /[A-Za-zÀ-ÿα-ω0-9%~≈¹²³⁰⁵](?:[A-Za-zÀ-ÿα-ω0-9%′'²³⁰⁵⁺₂.,:=≡≈→+\-–\/°& ]*[A-Za-zÀ-ÿα-ω0-9%′²³⁰⁵⁺₂])?(?: \([A-Za-zα-ω0-9%′⁺+\-– ]+\))?/g, AR = /[\u0600-\u06ff]/;
  window.bidi = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), T = []; while (w.nextNode()) if (!w.currentNode.parentElement.closest('bdi,[dir=ltr],[lang=en],option')) T.push(w.currentNode);
    for (const n of T) { const s = n.data.replace(/\u200e/g, ''); let i = 0, f = null; if (!/[A-Za-zα-ω0-9]/.test(s)) continue; for (const m of AR.test(s) ? s.matchAll(RUN) : [Object.assign([s], { index: 0 })]) { f ??= document.createDocumentFragment(); f.append(s.slice(i, m.index)); const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = m[0]; if (m[0].length < 20) b.style.whiteSpace = 'nowrap'; f.append(b); i = m.index + m[0].length; } if (f) { f.append(s.slice(i)); n.replaceWith(f); } } };
  let stage = null, step = STEPS[0], si = 0, t = 0, playing = !calm, speed = 1, base = 'A', camIdx = -1, beat = -1, elem = false, scrub = false;
  const dur = () => step.T * (step.loops || 1);

  function panel() {
    const s = step, prev = STEPS[si - 1], next = STEPS[si + 1];
    $('panel').innerHTML = `<div class="steps"><button id="prv" aria-label="السابق" ${prev ? '' : 'disabled'}>السابق</button><select id="pickstep" aria-label="اختر الخطوة">${PARTS.map((p, i) => `<optgroup label="${p[0]}: ${p[1]}">${STEPS.map((x, k) => x.part === i ? `<option value="${k}" ${k === si ? 'selected' : ''}>${k + 1}. ${x.name}</option>` : '').join('')}</optgroup>`).join('')}</select></div>
      <h2>${s.name}</h2><span class="en">${s.en}</span><p class="idea">${s.idea}</p>
      ${s.tool === 'bases' ? `<div class="seg" role="group" aria-label="اختر القاعدة">${['A', 'G', 'C', 'T', 'U'].map(b => `<button data-b="${b}" aria-pressed="${b === base}">${b}</button>`).join('')}</div><p style="margin:6px 0 0">اضغط U لترى سكر RNA وعليه ‎2′–OH.</p>` : ''}
      <h3>ما يلزم معرفته</h3><ul>${s.know.map(k => `<li>${k}</li>`).join('')}</ul>
      ${s.extra === 'meselson' ? `<h3>تجربة ميسلسون وستال</h3><div class="tubes">${[['الجيل 0', 'ثقيل فقط', [[74, '#b9793a']]], ['الجيل 1', 'هجين فقط', [[50, '#ff7d5c']]], ['الجيل 2', 'نصف هجين ونصف خفيف', [[50, '#ff7d5c'], [26, '#f7b267']]]].map(x => `<div><div class="tube">${x[2].map(b => `<u style="top:${b[0]}%;background:${b[1]}"></u>`).join('')}</div><b>${x[0]}</b><br>${x[1]}</div>`).join('')}</div>` : ''}
      <h3>قلها بالإنجليزية</h3><p class="say" lang="en">${s.say}</p>
      <h3>كلمة تبقى معك</h3><div class="word"><p><b class="w">${s.word[0]}</b>: ${s.word[1]}</p><p>${s.word[2]}</p></div>
      ${s.sheet ? `<p style="margin:18px 0 0"><button class="btn" data-sheet="${s.sheet}">افتح: ${$('s-' + s.sheet).dataset.t}</button></p>` : ''}
      <div class="next">${next ? `<button class="btn go" id="nxt">التالي: ${next.name}</button>` : `<button class="btn go" data-sheet="quiz">اختبر فهمك</button>`}</div>`;
    bidi($('panel')); $('prv').onclick = () => go(si - 1); $('pickstep').onchange = e => go(+e.target.value); if ($('nxt')) $('nxt').onclick = () => go(si + 1);
    for (const b of $('panel').querySelectorAll('[data-b]')) b.onclick = () => { base = b.dataset.b; for (const x of $('panel').querySelectorAll('[data-b]')) x.setAttribute('aria-pressed', x === b); };
  }
  function style() { if (!stage) return; const a = step.style === 'atoms'; a ? stage.nts.style(.27, .27, .17, 1) : stage.nts.style(1.12, .92, 0, elem ? 1 : 0); }
  function go(i, keep) {
    si = Math.max(0, Math.min(STEPS.length - 1, i)); step = STEPS[si]; t = 0; camIdx = beat = -1; panel(); $('panel').scrollTop = 0; $('info').hidden = true;
    $('opac').value = (step.op ?? .95) * 100; $('opl').style.display = step.op ? '' : 'none'; $('elem').style.display = step.style === 'atoms' ? 'none' : '';
    $('ticks').innerHTML = step.beats.map(b => b[0] ? `<i class="tick" style="inset-inline-start:calc(10px + (100% - 20px)*${(b[0] / dur()).toFixed(4)})"></i>` : '').join('');
    if (!keep) history.replaceState(null, '', '#' + step.id); style(); if (stage) { stage.drift = 1; cam(true); } caption();
    if (innerWidth <= 820 && !document.body.classList.contains('lecture') && !keep) scrollTo({ top: $('stage').offsetTop });
  }
  function cam(first) {
    let k = 0, c = step.cam; if (step.cams) { step.cams.forEach((x, i) => { if (t >= x[0]) k = i; }); c = step.cams[k][1]; }
    if (k !== camIdx) { if (first || !stage.touched) stage.look(c, first); camIdx = k; }
  }
  function caption() { let k = 0; step.beats.forEach((b, i) => { if (t >= b[0] - .01) k = i; }); if (k !== beat) { beat = k; $('cap').textContent = step.beats[k][1]; bidi($('cap')); } }
  const setPlay = p => { playing = p; $('play').innerHTML = p ? ICON.pause : ICON.play; };

  /* sheets and quiz */
  function sheet(n) {
    const d = $('dlg');
    if (n === 'quiz') {
      $('dt').textContent = 'اختبار: عشرة أسئلة'; const ans = {};
      $('dbody').innerHTML = QUIZ.map((q, i) => `<div class="q" data-q="${i}"><p>${i + 1}. ${q[0]}</p><div class="o">${q[1].map((o, k) => `<button data-k="${k}">${o}</button>`).join('')}</div><small hidden></small></div>`).join('') + '<p class="score" id="score" aria-live="polite"></p>';
      $('dbody').onclick = e => { const go2 = e.target.closest('[data-go]'); if (go2) { e.preventDefault(); d.close(); go(STEPS.findIndex(s => s.id === go2.dataset.go)); return; }
        const b = e.target.closest('.o button'); if (!b) return; const box = b.closest('.q'), i = +box.dataset.q, q = QUIZ[i]; if (i in ans) return; ans[i] = +b.dataset.k === q[2]; b.className = ans[i] ? 'ok' : 'no'; box.querySelectorAll('.o button')[q[2]].className = 'ok';
        const s = box.querySelector('small'); s.hidden = false; s.innerHTML = `${ans[i] ? 'صحيح.' : 'ليس تماماً.'} ${q[3]} <a href="#${q[4]}" data-go="${q[4]}">شاهدها في النموذج</a>`; bidi(s); const v = Object.values(ans); $('score').textContent = v.length === QUIZ.length ? `النتيجة: ${v.filter(Boolean).length} من ${QUIZ.length}` : ''; };
    } else { const x = $('s-' + n); $('dt').textContent = x.dataset.t; $('dbody').onclick = null; $('dbody').replaceChildren(x.content.cloneNode(true)); }
    bidi($('dbody')); d.showModal(); d.scrollTop = 0;
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-sheet]'); if (b) sheet(b.dataset.sheet); });
  $('dx').onclick = () => $('dlg').close(); $('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });

  /* controls */
  $('play').onclick = () => setPlay(!playing); $('speed').onclick = () => { speed = { 1: .5, .5: .25, .25: 2, 2: 1 }[speed]; $('speed').textContent = 'السرعة ×' + { 1: '1', .5: '½', .25: '¼', 2: '2' }[speed]; };
  $('time').oninput = e => { t = e.target.value * dur() * .9999; cam(); caption(); }; $('time').onpointerdown = () => { scrub = true; }; addEventListener('pointerup', () => { scrub = false; });
  $('more').onclick = () => { const o = $('opts'); o.hidden = !o.hidden; $('more').setAttribute('aria-pressed', !o.hidden); $('more').setAttribute('aria-expanded', !o.hidden); };
  $('tags').onclick = e => { stage.showLabels = !stage.showLabels; e.target.setAttribute('aria-pressed', stage.showLabels); };
  $('elem').onclick = e => { elem = !elem; e.target.setAttribute('aria-pressed', elem); style(); }; $('reset').onclick = () => { camIdx = -1; stage.touched = false; cam(); };
  const lecture = on => { document.body.classList.toggle('lecture', on); $('lecture').setAttribute('aria-pressed', on); $('lecture').textContent = on ? 'إظهار الشرح' : 'وضع المحاضرة'; };
  $('lecture').onclick = () => { const on = !document.body.classList.contains('lecture'); lecture(on); const el = document.documentElement; if (on) el.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen(); };
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('lecture')) lecture(false); });
  addEventListener('keydown', e => { if ($('dlg').open || /INPUT|SELECT/.test(e.target.tagName)) return; if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlay(!playing); } else if (e.key === 'ArrowLeft' || e.key === 'PageDown') go(si + 1); else if (e.key === 'ArrowRight' || e.key === 'PageUp') go(si - 1); });
  addEventListener('hashchange', () => { const i = STEPS.findIndex(s => '#' + s.id === location.hash); if (i >= 0 && i !== si) go(i); });

  const start = Math.max(0, STEPS.findIndex(s => '#' + s.id === location.hash)); go(start, true); setPlay(playing);
  let clock = 0;
  function draw(dt) {
    stage.now = clock; stage.op = $('opac').value / 100; stage.pad = document.querySelector('.bar').offsetHeight - 8; stage.top = $('cap').offsetHeight - 14; stage.begin(); Scenes[step.draw](stage, step.t0 ? t + step.t0 : t, { ...step.opt, base }); stage.render(dt, clock);
  }
  function boot() {
    try { stage = new Engine.Stage($('stage')); } catch (e) { console.error(e); $('load').textContent = 'هذا الجهاز لا يدعم WebGL 2، وهو لازم لعرض النموذج. جرّب متصفحاً حديثاً؛ والشرح المكتوب متاح كاملاً.'; return; }
    $('load').remove(); stage.onPick = z => { const i = $('info'); if (!z) { i.hidden = true; return; } const n = ENZ_INFO[z.name]; i.innerHTML = `<button aria-label="إغلاق">×</button><h3>${n[0]}</h3><span dir="ltr">${n[1]}</span><p>${n[2]}</p><p>رمز البنية: <span dir="ltr">PDB ${n[3]}</span></p>`; bidi(i); i.querySelector('button').onclick = () => { i.hidden = true; }; i.hidden = false; };
    style(); stage.drift = 1; cam(true); let last = performance.now();
    window.lesson = { stage, go, seek(x) { t = x; camIdx = -1; cam(true); caption(); }, pause() { setPlay(false); }, draw, STEPS };
    const loop = now => { const dt = Math.min(.1, (now - last) / 1000); last = now; clock += calm ? 0 : dt; if (playing && !scrub && !$('dlg').open) { t += dt * speed; if (t >= dur()) t %= dur(); cam(); } caption(); if (!scrub) $('time').value = t / dur(); if (!window.lessonHold) draw(dt); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(() => setTimeout(boot, 30));
}
