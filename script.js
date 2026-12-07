(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const anim = document.documentElement.classList.contains('anim');

  /* сцена: мозг из логотипа -> облако -> пять разделов */
  const cv = $('#brain'), ctx = cv.getContext('2d'), scene = $('.scene'), steps = $$('.step'), labels = $('#labels');
  const COLORS = ['#3d7a22', '#6fae3a', '#17201a', '#c9a20c', '#2f7f73'];
  const C = [[-.27, -.29], [.27, -.29], [0, 0], [-.27, .29], [.27, .29]];
  let pts = [], W = 0, H = 0, p = 0, mx = 0, visible = true;
  const ease = t => t * t * (3 - 2 * t), clamp = t => Math.max(0, Math.min(1, t));

  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };

  const build = img => {
    const o = document.createElement('canvas'); o.width = 400; o.height = 341;
    const c = o.getContext('2d'); c.drawImage(img, 0, 0, 400, 341);
    const data = c.getImageData(0, 0, 400, 341).data, gap = 8;
    for (let y = 0; y < 341; y += gap) for (let x = 0; x < 400; x += gap) {
      const i = (y * 400 + x) * 4;
      if (data[i + 3] < 128 || data[i] > 190) continue; /* белые буквы остаются просветами */
      const a = Math.random() * 6.283, r = Math.sqrt(Math.random());
      pts.push({ x: (x - 200) / 400, y: (y - 170) / 400, z: (Math.random() - .5) * .12,
        rx: (Math.random() - .5) * 1.15, ry: (Math.random() - .5) * 1.0, rz: Math.random() - .5,
        g: pts.length % 5, cx: Math.cos(a) * r * .13, cy: Math.sin(a) * r * .1, ph: Math.random() * 6.283 });
    }
  };

  const draw = now => {
    ctx.clearRect(0, 0, W, H);
    const k = Math.min(W * .94, H * 1.1), t = now / 1000, m = Math.min(k, 520);
    const chaos = ease(clamp((p - .12) / .3)), sort = ease(clamp((p - .55) / .3));
    const intro = anim ? ease(clamp(t / 1.6)) : 1;
    const ang = anim ? (Math.sin(t * .5) * .2 + mx * .35) * (1 - sort) : 0;
    const cos = Math.cos(ang), sin = Math.sin(ang), mix = Math.max(1 - intro, chaos);
    for (const q of pts) {
      let x = q.x + (q.rx - q.x) * mix, y = q.y + (q.ry - q.y) * mix;
      const z = q.z + (q.rz - q.z) * mix;
      if (anim) { x += Math.sin(t * 1.3 + q.ph) * .012 * mix; y += Math.cos(t + q.ph) * .012 * mix; }
      const X = x * cos - z * sin, Z = x * sin + z * cos, s = 1 / (1 + Z * .5);
      let px = W / 2 + X * s * k, py = H / 2 + y * s * k;
      if (sort) {
        px += (W / 2 + C[q.g][0] * W + q.cx * m - px) * sort;
        py += (H / 2 + C[q.g][1] * H + q.cy * m * .8 - py) * sort;
      }
      ctx.fillStyle = sort > .35 ? COLORS[q.g] : (chaos > .5 ? '#8d998b' : '#5e9e2f');
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, k * .0088 * s), 0, 6.283); ctx.fill();
    }
    labels.style.opacity = clamp((sort - .6) / .4);
    [...labels.children].forEach((el, i) => {
      const x = W / 2 + C[i][0] * W - el.offsetWidth / 2, y = H / 2 + C[i][1] * H - el.offsetHeight / 2;
      el.style.transform = `translate(${Math.max(4, Math.min(W - el.offsetWidth - 4, x))}px,${y}px)`;
    });
  };

  const onScroll = () => {
    if (!anim) return;
    const r = scene.getBoundingClientRect();
    p = clamp(-r.top / (r.height - innerHeight));
    const n = p < .18 ? 0 : p < .58 ? 1 : 2;
    steps.forEach((s, i) => s.classList.toggle('is-on', i === n));
  };

  const loop = now => { if (!visible) return; draw(now); requestAnimationFrame(loop); };
  const img = new Image();
  img.onload = () => {
    build(img); size();
    if (!anim) { draw(0); addEventListener('resize', () => { size(); draw(0); }); return; }
    addEventListener('resize', size);
    new IntersectionObserver(e => { const was = visible; visible = e[0].isIntersecting; if (visible && !was) requestAnimationFrame(loop); }).observe(scene);
    requestAnimationFrame(loop);
  };
  img.src = 'img/logo.png';
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; }, { passive: true });

  /* задание-ловушка */
  $$('.ans').forEach(b => b.addEventListener('click', () => {
    $$('.ans').forEach(x => x.classList.toggle('picked', x === b));
    $('.quiz').classList.add('done');
    $('.quiz__out').textContent = (b.dataset.a === 'no' ? 'Да, суждение неверно. ' : 'Здесь ловушка: суждение неверно. ')
      + 'Слова «всегда» и «единственный» требуют проверки: есть и другие источники права, например правовой обычай.';
  }));

  $$('[data-v]').forEach(b => b.addEventListener('click', () => $$('[data-s]').forEach(el => { el.hidden = el.dataset.s !== b.dataset.v; })));

  const month = $('#month');
  for (let i = 0; i < 28; i++) {
    const c = document.createElement('i');
    if (i === 26) c.className = 'x'; else if (i % 7 === 1 || i % 7 === 4) c.className = 'l';
    month.append(c);
  }

  /* расчёт */
  let f = 'group';
  const count = $('#count'), rub = n => n.toLocaleString('ru-RU') + ' ₽';
  const calc = () => {
    const n = +count.value;
    $('#n').textContent = n;
    $('#rangeBox').hidden = f === 'pack';
    $('#sum').textContent = rub(f === 'pack' ? 26000 : n * (f === 'group' ? 600 : 3000));
    $('#sumNote').textContent = f === 'pack' ? 'за 10 индивидуальных занятий, ' + rub(2600).replace(' ₽', '00a0₽') + ' за занятие вместо ' + rub(3000).replace(' ₽', '00a0₽') + ''
      : f === 'group' ? 'в месяц, 600 ₽ за место в мини-группе' : 'в месяц, 3 000 ₽ за индивидуальное занятие';
  };
  $$('[data-f]').forEach(b => b.addEventListener('click', () => { f = b.dataset.f; calc(); }));
  count.addEventListener('input', calc);
  $('#pick').addEventListener('click', () => { $('#fmt').selectedIndex = { group: 0, solo: 1, pack: 2 }[f]; });

  /* заявка */
  const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/QGUB6W4UXQ';
  const form = $('#leadForm'), note = $('#note');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.checkValidity()) { note.textContent = 'Заполните имя, контакт и отметьте согласие.'; form.reportValidity(); return; }
    const d = Object.fromEntries(new FormData(form)); delete d.consent;
    const btn = form.querySelector('button'); btn.disabled = true; note.textContent = 'Отправляем...';
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
      if (!r.ok) throw new Error(r.status);
      form.reset(); note.textContent = 'Заявка отправлена. Я напишу по указанному контакту.';
    } catch (err) {
      note.innerHTML = 'Заявка не отправилась. Напишите через <a href="https://t.me/Ege_OBSCH_Bot">бота</a> или попробуйте позже.';
    }
    btn.disabled = false;
  });
})();
