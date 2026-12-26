(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, rtl = document.documentElement.dir === 'rtl', $ = (s, from = document) => from.querySelector(s);
  const fit = (canvas) => { const r = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight; canvas.width = w * r; canvas.height = h * r; return [canvas.getContext('2d'), w, h, r]; };
  const looks = [[6, 'rest'], [15, 'grow'], [19, 'open'], [99, 'warm']], lookAt = (day) => looks.findIndex(([end]) => day < end);

  // ---- One cycle: scrolling lights the beads, the garden and the real screen of that day follow.
  function cycle(section) {
    const stage = $('.stage', section), canvas = $('canvas', section), phone = $('.phone', section), steps = [...section.querySelectorAll('.steps li')];
    const days = section.dataset.days.split(' ').map(Number), shots = days.map((d) => { const src = section.dataset.shots + String(d).padStart(2, '0') + '.webp', img = new Image(); let tries = 3; img.onerror = () => { if (tries--) setTimeout(() => { img.src = src + '?' + tries; }, 1500); }; img.src = src; return img; });
    let c, W, H, r, sheets, seen = true, shown = -1, day = 1, wide;
    const size = () => { const before = W; [c, W, H, r] = fit(canvas); wide = W >= 1000; if (before === W && sheets && sheets.H >= H) return;
      const q = Math.min(r, 1.5); sheets = looks.map(([, look], i) => sheet(W * 1.12 * q, H * q, (x, w, h) => garden(x, w, h, look, { horizon: wide ? .7 : .77, u: (wide ? H / 640 : H / 760) * q, x0: i * 500, sun: [wide ? .55 : .82, wide ? .17 : .6], trees: wide ? (rtl ? [.12, .46, .66] : [.33, .55, .93]) : [.1, .9], seed: 7 + i, clouds: 3 }))); sheets.H = H; };
    const way = () => { const box = section.getBoundingClientRect(); return clamp(-box.top / Math.max(1, box.height - innerHeight)); };
    function draw(ms) {
      requestAnimationFrame(draw); if (!seen) return;
      const t = ms / 1000, p = way(), at = 1 + 27 * clamp((p - .08) / .84), goal = days.findLast((d) => d <= at + .5) ?? 1; day += (goal - day) * .14; if (Math.abs(goal - day) < .004) day = goal;
      const now = Math.round(day), i = lookAt(day), last = i ? looks[i - 1][0] : 0, u = i ? ease((day - last) / 1.1) : 1, from = i ? looks[i - 1][1] : 'rest', x = -.12 * W * (rtl ? 1 - p : p);
      c.setTransform(r, 0, 0, r, 0, 0); c.globalAlpha = 1; const paint = (n) => c.drawImage(sheets[n], x, 0, W * 1.12, sheets.H);
      if (u < 1) paint(i - 1); c.globalAlpha = u; paint(i); c.globalAlpha = 1;
      const size = wide ? Math.min(W * .27, H * .46) : Math.min(W * .56, H * .26), along = wide ? mix(.15, .47, p) : mix(.4, .6, p), hop = Math.abs(goal - day) > .3 ? Math.abs(Math.sin(t * 7)) * 5 : 0;
      snail(c, W * (rtl ? 1 - along : along), H * (wide ? .945 : mix(.93, .965, clamp(p * 20))), size, { look: [from, looks[i][1], u], face: i === 0 ? p > .045 ? 'sleep' : 'calm' : 'smile', t, day: Math.max(1, day), flip: !rtl, hop });
      const hero = p < .045; section.classList.toggle('walking', !hero); steps.forEach((s, n) => s.classList.toggle('on', !hero && n === i));
      let k = 0; while (k < days.length - 1 && days[k + 1] <= now) k++;
      if (k !== shown && shots[k].complete && shots[k].naturalWidth) { shown = k; phone.src = shots[k].src; }
    }
    section.classList.add('live'); size(); addEventListener('resize', size);
    new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(stage); requestAnimationFrame(draw);
  }

  // ---- Gardens further down. The snail of the private section goes into its shell when tapped.
  function scene(canvas) {
    const look = canvas.dataset.garden, home = canvas.closest('[data-shell]'); let c, W, H, r, back, seen = false, tapped = -9;
    const size = () => { [c, W, H, r] = fit(canvas); back = sheet(W * r, H * r, (x, w, h) => garden(x, w, h, look, { horizon: .7, u: (H / 640) * r, x0: 900, sun: [rtl ? .14 : .86, W >= 800 ? .2 : .5], trees: [.06, .6, .94], seed: 21 })); };
    const draw = (ms) => {
      if (!calm) requestAnimationFrame(draw); if (!seen && !calm) return;
      const t = ms / 1000, s = t - tapped, wide = W >= 800, inside = home ? s < .45 ? ease(s / .45) : s < 1.9 ? 1 : 1 - ease((s - 1.9) / .6) : 0, w = Math.min(W * (wide ? .3 : .6), H * .42);
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(back, 0, 0); c.setTransform(r, 0, 0, r, 0, 0);
      const x = W * (wide ? (rtl ? .27 : .73) : .5); snail(c, x, H * (home ? .87 : .94), w, { look, t: calm ? 0 : t, day: home ? 4 : 16, flip: rtl ? false : !home, hide: inside, face: 'smile' });
      if (!home) hearts(c, x, H * .94, w, t);
    };
    if (home) { const tap = () => { tapped = performance.now() / 1000; if (calm) return; }; $('[data-tap]', home).addEventListener('click', tap); canvas.addEventListener('click', tap); if (calm) $('[data-tap]', home).remove(); }
    size(); addEventListener('resize', () => { size(); if (calm) draw(0); }); new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(canvas); requestAnimationFrame(draw);
  }
  if (typeof loadSnail === 'function') loadSnail(Math.min(760, 440 * Math.min(devicePixelRatio || 1, 2))).then(() => { document.querySelectorAll('[data-garden]').forEach(scene); if (!calm) cycle($('[data-cycle]')); });

  const beads = $('.beads'); if (beads && !calm) { beads.classList.add('one'); new IntersectionObserver((e, watch) => { if (e[0].isIntersecting) { watch.disconnect(); setTimeout(() => beads.classList.remove('one'), 900); } }, { threshold: 1 }).observe(beads); }

  const shots = $('.shots'), viewer = $('dialog');
  if (shots) {
    shots.addEventListener('keydown', (e) => {
      const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key] * (rtl ? -1 : 1); if (!go) return;
      const all = [...shots.querySelectorAll('button')], next = all[all.indexOf(document.activeElement) + go]; if (!next) return;
      e.preventDefault(); next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' });
    });
    shots.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const img = $('img', b).cloneNode(); img.loading = 'eager'; $('div', viewer).replaceChildren(img); viewer.showModal(); });
    viewer.addEventListener('click', (e) => { if (!e.target.closest('img')) viewer.close(); });
  }
  const menu = $('.lang');
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menu.open = false; $('summary', menu).focus(); } });
})();
