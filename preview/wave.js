/* 光絲：很多條極細的線疊在一起，收成一束、在標題旁散開 */
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  document.documentElement.classList.add('js');
  const hero = $('.hero'), img = $('.photo img'), body = $('.body');
  const lead = $('#lead'), side = $('#wave canvas'), flat = hero.matches('.flat');
  const small = () => innerWidth < 760;
  const N = 26, strands = Array.from({ length: N }, (_, i) => i / (N - 1) * 2 - 1);
  let F = .02; // 波長：電腦版拉長一點
  let g = null, peaks = [], top0 = 0, H = 0, railX = 0, lit = 0;

  function fit(c) {
    const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d');
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    x.globalCompositeOperation = 'lighter'; x.lineJoin = 'round';
    return x;
  }
  // 每條線在位置 u 的偏移；e＝散開的程度（0 收成一束）
  const off = (s, u, ph, e) => e * (s * .66 * Math.sin(u * F + ph + s * .5) + .4 * Math.sin(u * F * 1.7 - ph * 1.3 + s * 1.3) + .12 * s * Math.sin(u * F * 3.1 + ph * 1.8));
  const tone = s => { const k = 1 - Math.abs(s); return 'rgba(' + Math.round(215 + 40 * k) + ',' + Math.round(34 + 34 * k) + ',' + Math.round(28 + 24 * k) + ','; };

  function measure() {
    F = small() ? .021 : .0125;
    const h = hero.getBoundingClientRect();
    if (flat) { const y = small() ? 46 : 74, w = h.width; g = [[w + 30, y - 14], [w * .62, y + 40], [w * .34, y - 44], [-30, y + 6]]; g.h = h.height; return; }
    top0 = body.getBoundingClientRect().top + scrollY; H = body.offsetHeight;
    railX = parseFloat(getComputedStyle(side).marginLeft) + side.clientWidth / 2;
    peaks = $$('.creed p, .body h2, .stage, .steps:not(.plain) li').map(e => {
      const b = e.getBoundingClientRect(), big = e.matches('.creed p, .stage');
      return [b.top + scrollY + (big ? b.height / 2 : 24), big ? b.height * .62 : e.matches('li') ? 46 : 92, e.matches('li') ? .62 : 1];
    });
    const c = $('h1').getBoundingClientRect().top - h.top, x = railX;
    if (!img) { // 課程頁：從右邊進來
      const y = c * .5;
      g = [[h.width + 30, y - 30], [h.width * .55, y + 40], [x, y - 60], [x, c + 30]];
    } else {
      const b = img.getBoundingClientRect(), pos = getComputedStyle(img).objectPosition.split(' ').map(parseFloat);
      const s = Math.max(b.width / 900, b.height / 1200);
      const mx = b.left - h.left + (b.width - 900 * s) * pos[0] / 100 + 385 * s, my = b.top - h.top + (b.height - 1200 * s) * pos[1] / 100 + 414 * s;
      g = small() ? [[mx, my], [mx - (mx - x) * .55, my - 34], [x, my - 20], [x, my + (mx - x) * .8 + 70]]
        : [[mx, my], [mx - (mx - x) * .3, c - 130], [x, c - 130], [x, c + 20]];
    }
    g.h = h.height;
  }

  function drawLead(t) {
    const x = fit(lead), p = g, M = 200, pts = [], ph = t / 1500;
    let len = 0, lx, ly;
    for (let i = 0; i <= M; i++) {
      const k = i / M, u = 1 - k;
      const q = a => u * u * u * p[0][a] + 3 * u * u * k * p[1][a] + 3 * u * k * k * p[2][a] + k * k * k * p[3][a];
      const v = a => 3 * u * u * (p[1][a] - p[0][a]) + 6 * u * k * (p[2][a] - p[1][a]) + 3 * k * k * (p[3][a] - p[2][a]);
      const X = q(0), Y = q(1), vx = v(0), vy = v(1), l = Math.hypot(vx, vy) || 1;
      if (i) len += Math.hypot(X - lx, Y - ly);
      lx = X; ly = Y;
      const open = flat ? .72 : Math.sin(Math.PI * Math.min(1, (img ? k : k * .75 + .25) ** .8)) ** 1.4;
      pts.push([X, Y, -vy / l, vx / l, len, open * (.8 + .2 * Math.sin(k * 9 - ph * 1.7))]);
    }
    const amp = small() ? (flat ? 30 : 42) : 66;
    const path = s => {
      x.beginPath();
      for (const a of pts) { const o = off(s, a[4], ph, a[5] * amp + 1.6); x.lineTo(a[0] + a[2] * o, a[1] + a[3] * o); }
      const L = pts[M], n = flat ? 0 : Math.ceil((p.h - L[1]) / 8); // 直直往下接到內文
      for (let i = 1; i <= n; i++) x.lineTo(L[0] + L[2] * off(s, L[4] + i * 8, ph, 1.6), L[1] + i * 8);
    };
    x.lineWidth = 9; x.strokeStyle = 'rgba(224,40,32,.05)';
    for (const s of [-.5, 0, .5]) { path(s); x.stroke(); }
    x.lineWidth = .8;
    for (const s of strands) { path(s); x.strokeStyle = tone(s) + '.3)'; x.stroke(); }
  }

  function drawSide(t) {
    const x = fit(side), w = side.clientWidth, h = side.clientHeight, ph = t / 1500;
    const y0 = side.getBoundingClientRect().top + scrollY; // 這張畫布在整頁的位置
    const near = peaks.filter(p => p[0] > y0 - 260 && p[0] < y0 + h + 260);
    const ys = [];
    for (let y = 0; y <= h; y += 5) {
      let e = 0;
      for (const [c, r, m] of near) e = Math.max(e, m * Math.exp(-(((y0 + y - c) / r) ** 2)));
      ys.push([y, y0 + y, 1.6 + e * w * .44 * Math.max(0, Math.min(1, (y0 + y - top0) / 60))]);
    }
    const edge = lit - y0, fade = a => { // 滑到的地方亮，還沒到的暗
      const l = x.createLinearGradient(0, edge - 90, 0, edge + 90);
      l.addColorStop(0, a + '.34)'); l.addColorStop(1, a + '.09)'); return l;
    };
    const path = s => { x.beginPath(); for (const [y, Y, e] of ys) x.lineTo(w / 2 + off(s, Y, ph, e), y); };
    x.lineWidth = 7; x.strokeStyle = fade('rgba(224,40,32,').valueOf(); x.globalAlpha = .16;
    path(0); x.stroke(); x.globalAlpha = 1;
    x.lineWidth = .8;
    for (const s of strands) { path(s); x.strokeStyle = fade(tone(s)); x.stroke(); }
  }

  const marks = $$('.creed span, .steps:not(.plain) li');
  function onScroll() {
    const line = innerHeight * .66;
    lit = still ? 1e9 : scrollY + line;
    for (const m of marks) m.classList.toggle('on', still || m.getBoundingClientRect().top < line);
  }
  let seen = { hero: true, body: false };
  function draw(t) { if (seen.hero) drawLead(t); if (seen.body) drawSide(t); }
  function refresh() { measure(); onScroll(); draw(still ? 900 : performance.now()); }
  addEventListener('scroll', () => { onScroll(); if (still) draw(900); }, { passive: true });
  const io = new IntersectionObserver(es => { for (const e of es) seen[e.target === hero ? 'hero' : 'body'] = e.isIntersecting; if (still) draw(900); });
  io.observe(hero); if (body) io.observe(body);
  const ro = new ResizeObserver(refresh); if (body) ro.observe(body); ro.observe(hero);
  addEventListener('resize', refresh);
  if (img && !img.complete) img.addEventListener('load', refresh);
  refresh();
  if (!still) requestAnimationFrame(function tick(t) { draw(t); requestAnimationFrame(tick); });
}
