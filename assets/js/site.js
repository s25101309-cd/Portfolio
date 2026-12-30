/* What is particular to this site: the five lines, the ball, the three openings, the name maker, the sticker board. */
(() => {
  const { $, $$, calm, store } = Site;
  const root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  const svg = (name, attrs = {}, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };
  const css = (el, prop = 'color') => getComputedStyle(el)[prop];
  const seen = (el, fn, margin = '0px') => { if (!el) return; const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn(el); } }, { rootMargin: margin }); io.observe(el); };
  const logoLines = [...CED.logo.C, ...CED.logo.one, ...CED.logo.stem];
  const moving = !calm && typeof gsap !== 'undefined';

  Site.trail.colors = ['#ff8a1f', '#ffe9a3', '#3dbe6c']; Site.trail.size = 6; Site.trail.gap = 46;

  /* ---------- letters that start as outlines ---------- */
  const split = el => {
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.trim().replace(/\s+/g, ' '));
    const out = [];
    const cut = node => {
      if (node.nodeType !== 3) { [...node.childNodes].forEach(cut); return; }
      const f = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (!w.trim()) { f.append(' '); return; }
        const box = document.createElement('span'); box.className = 'word'; box.setAttribute('aria-hidden', 'true');
        [...w].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; box.append(s); out.push(s); });
        f.append(box);
      });
      node.replaceWith(f);
    };
    cut(el); return out;
  };
  if (moving) $$('h2[data-fill]').forEach(h => {
    const chars = split(h); chars.forEach(c => c.classList.add('hollow'));
    seen(h, () => chars.forEach((c, i) => setTimeout(() => {
      c.classList.remove('hollow'); gsap.fromTo(c, { y: '.09em' }, { y: 0, duration: .45, ease: 'back.out(3)' });
    }, 140 + i * Math.min(45, 700 / chars.length))), '99999px 0px -5% 0px');
  });

  /* ---------- the track: five strings you can pluck ---------- */
  const STEP = 6;
  /* corner points [x, y, radius] -> evenly spaced points along a rounded line */
  const roundLine = pts => {
    const p = document.createElementNS(NS, 'path'); p.setAttribute('d', corners(pts));
    const n = Math.max(2, Math.round(p.getTotalLength() / STEP)), out = [];
    for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(p.getTotalLength() * i / n); out.push([q.x, q.y]); }
    return out;
  };
  const corners = (pts, closed) => {
    const n = pts.length, room = (q, l) => q[2] ? l / 2 : l; let d = '';
    for (let i = 0; i < n; i++) {
      const [x, y, r = 0] = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      if (!r || (!closed && (i === 0 || i === n - 1))) { d += `${d ? 'L' : 'M'}${x} ${y}`; continue; }
      const la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), ua = [(a[0] - x) / la, (a[1] - y) / la], ub = [(b[0] - x) / lb, (b[1] - y) / lb];
      const half = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1]))) / 2, t = Math.min(r / Math.tan(half), room(a, la), room(b, lb)), rr = t * Math.tan(half);
      d += `${d ? 'L' : 'M'}${x + ua[0] * t} ${y + ua[1] * t}A${rr} ${rr} 0 0 ${ua[0] * ub[1] - ua[1] * ub[0] < 0 ? 1 : 0} ${x + ub[0] * t} ${y + ub[1] * t}`;
    }
    return d + (closed ? 'Z' : '');
  };

  const makeTrack = (host, route) => {
    const cv = $('.track', host), c = cv.getContext('2d'), mouse = { x: -999, y: -999 };
    const t = { drawn: [1, 1, 1, 1, 1], pts: [], gap: 15, w: 0, h: 0 };
    let u = [], v = [], run = false, vis = true, color = '#000';
    t.build = () => {
      const r = host.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      t.w = r.width; t.h = r.height; cv.width = t.w * d; cv.height = t.h * d; c.setTransform(d, 0, 0, d, 0, 0);
      t.gap = parseFloat(css($('.probe', host), 'width')) || 15;
      const p = route(t, r); t.pts = p.map((q, i) => {
        const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [q[0], q[1], (b[1] - a[1]) / l, -(b[0] - a[0]) / l];        // position, and which way is "up" from the line
      });
      u = Array.from({ length: 5 }, () => new Float32Array(p.length)); v = Array.from({ length: 5 }, () => new Float32Array(p.length));
      t.paint();
    };
    t.paint = () => {
      color = css(cv); c.clearRect(0, 0, t.w, t.h); c.lineJoin = 'round'; c.strokeStyle = color; c.lineWidth = t.gap * .52;
      const part = (k, a, b) => {
        const n = Math.min(b, Math.floor(t.pts.length * t.drawn[k])); if (n - a < 2) return;
        c.beginPath();
        for (let i = a; i < n; i++) { const [x, y, nx, ny] = t.pts[i], o = (k - 2) * t.gap + u[k][i]; if (i > a) c.lineTo(x + nx * o, y + ny * o); else c.moveTo(x + nx * o, y + ny * o); }
        c.stroke();
      };
      const N = t.pts.length;
      if (!t.in) { for (let k = 0; k < 5; k++) part(k, 0, N); return; }
      /* the loop lies on top of the floor, the way the E lies on top of the C in the logo */
      for (let k = 0; k < 5; k++) { part(k, 0, t.in + 1); part(k, t.out - 1, N); }
      const n = Math.min(t.out, Math.floor(N * Math.min(...t.drawn)));
      if (n - t.in > 2) { c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = t.gap * 4.4; c.beginPath(); for (let i = t.in; i < n; i++) c.lineTo(t.pts[i][0], t.pts[i][1]); c.stroke(); c.restore(); }
      for (let k = 0; k < 5; k++) part(k, t.in, t.out + 1);
    };
    /* a point on top of the lines, for the ball: s runs from 0 to 1 along the track */
    t.at = (s, lift) => { const i = Math.max(0, Math.min(t.pts.length - 1, s * (t.pts.length - 1))), a = t.pts[Math.floor(i)], b = t.pts[Math.ceil(i)], f = i % 1, o = t.gap * 2.26 + lift; return [a[0] + (b[0] - a[0]) * f + a[2] * o, a[1] + (b[1] - a[1]) * f + a[3] * o]; };
    const tick = () => {
      let busy = 0; const reach = t.gap * 3.4;
      for (let k = 0; k < 5; k++) {
        const U = u[k], V = v[k], n = U.length;
        for (let i = 1; i < n - 1; i++) {
          const [x, y, nx, ny] = t.pts[i], o = (k - 2) * t.gap + U[i], dx = x + nx * o - mouse.x, dy = y + ny * o - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < reach * reach) { const d = Math.sqrt(d2) || 1, f = 1 - d / reach; V[i] += Math.sign(dx * nx + dy * ny || 1) * f * f * 3.2; }
          V[i] += .3 * (U[i - 1] + U[i + 1] - 2 * U[i]) - .03 * U[i]; V[i] *= .945;
        }
        for (let i = 1; i < n - 1; i++) { U[i] = Math.max(-46, Math.min(46, U[i] + V[i])); const e = Math.abs(V[i]) + Math.abs(U[i]); if (e > busy) busy = e; }
      }
      t.paint();
      if (vis && busy > .06) requestAnimationFrame(tick); else run = false;
    };
    t.wake = () => { if (!run && vis && !calm) { run = true; requestAnimationFrame(tick); } };
    t.pluck = (s, push) => { const m = Math.round(s * (t.pts.length - 1)); for (let k = 0; k < 5; k++) for (let i = Math.max(1, m - 9); i < Math.min(t.pts.length - 1, m + 9); i++) v[k][i] += push * Math.cos((i - m) / 9 * Math.PI / 2); t.wake(); };
    if (!calm) {
      host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; t.wake(); }, { passive: true });
      host.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }
    new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) t.wake(); }).observe(host);
    const repaint = () => t.paint();
    document.addEventListener('themechange', () => { repaint(); setTimeout(repaint, 450); }); document.addEventListener('greenchange', repaint);
    t.build(); let last = host.clientWidth + 'x' + host.clientHeight;
    new ResizeObserver(() => { const now = host.clientWidth + 'x' + host.clientHeight; if (now !== last) { last = now; t.build(); } }).observe(host);
    document.fonts.ready.then(() => t.build());
    return t;
  };

  /* the home track runs along the floor, loops once around the portrait and leaves on the right */
  const loopRoute = (t, r) => {
    const b = $('.ring').getBoundingClientRect(), cx = b.left - r.left + b.width / 2, cy = b.top - r.top + b.height / 2, R = b.width / 2 + t.gap * 2.5, y = cy + R, p = [];
    for (let x = -40; x < cx; x += STEP) p.push([x, y]);
    t.in = p.length; const n = Math.round(2 * Math.PI * R / STEP);
    for (let i = 0; i < n; i++) { const a = Math.PI / 2 - i / n * 2 * Math.PI; p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
    t.out = p.length; for (let x = cx; x < t.w + 60; x += STEP) p.push([x, y]);
    return p;
  };
  const routes = {
    phone: t => { const y = t.h - t.gap * 4, up = Math.min(t.gap * 7, y - t.low - t.gap * 4), r = t.gap * 5; return roundLine([[-40, y], [t.w * .42, y, r], [t.w * .42 + up, y - up, r], [t.w + 60, y - up]]); },
    about: t => { const y = t.h - t.gap * 4, r = t.gap * 5, a = t.right + t.gap * 7, b = Math.min(t.w - t.gap * 6, a + Math.max(t.gap * 12, (t.w - a) * .6)); return roundLine([[-40, y], [a, y, r], [a, 120, r], [b, 120, r], [b, t.h + 80]]); },
    projects: t => { const y = t.h - t.gap * 4, r = t.gap * 4, a = t.right + t.gap * 2, s = Math.min(110, (t.w - a) * .22), m = Math.max(t.gap * 6.5, (t.w - a - 2 * s) * .32); return roundLine([[-40, y], [a, y, r], [a + s, y - s, r], [a + s + m, y - s, r], [a + 2 * s + m, y - 2 * s, r], [t.w + 60, y - 2 * s]]); },
    contacts: t => { const y = t.h - t.gap * 4, r = t.gap * 6, a = t.w - t.gap * 7, x = t.right + t.gap * 7, i = y - t.gap * 8; return roundLine([[-40, y], [a, y, r], [a, 120, r], [x, 120, r], [x, i, r], [a - t.gap * 9, i]]); }
  };

  /* ---------- the ball hops along the title and fills it in, then rolls away on the track ---------- */
  const host = $('.hero') || $('.head');
  let enter = () => {}, ready = () => {};
  if (host) {
    const words = () => $$('h1 .row', host).map(r => { const g = document.createRange(); g.selectNodeContents(r); return g.getBoundingClientRect(); });
    /* on the inner pages the lines stay to the right of the title, or below it on a phone */
    const beside = (t, r) => { const b = words(); t.right = Math.max(...b.map(q => q.right)) - r.left; t.low = Math.max(...b.map(q => q.bottom), ...$$('.jump', host).map(q => q.getBoundingClientRect().bottom)) - r.top; return (t.w - t.right < t.gap * 24 ? routes.phone : routes[host.dataset.route])(t); };
    const track = makeTrack(host, $('.ring') ? loopRoute : beside);
    const title = $('h1', host), ball = $('.ball', host);
    if (moving) {
      const chars = split(title), rows = $$('.row', title).map(r => $$('.ch', r));
      ready = () => { chars.forEach(c => c.classList.add('hollow')); track.drawn = [0, 0, 0, 0, 0]; track.paint(); gsap.set([...$$('[data-in]', host), ...$$('.ring', host), ball], { autoAlpha: 0 }); };
      let tl; addEventListener('resize', () => { if (tl && !tl.isActive()) gsap.set(ball, { autoAlpha: 0 }); });
      enter = () => {
        tl?.kill(); ready(); gsap.killTweensOf(ball); chars.forEach(c => gsap.set(c, { clearProps: 'transform' }));
        const box = host.getBoundingClientRect(), fs = parseFloat(css(title, 'fontSize')), size = Math.max(18, fs * .2), m = document.createElement('canvas').getContext('2d');
        host.style.setProperty('--b', size + 'px'); m.font = `900 ${fs}px Archivo, "Arial Black"`; const f = m.measureText('H');
        const top = el => { const r = el.getBoundingClientRect(), A = f.fontBoundingBoxAscent, D = f.fontBoundingBoxDescent; return { x: r.left - box.left + r.width / 2, y: r.top - box.top + (r.height - A - D) / 2 + A - f.actualBoundingBoxAscent - size / 2 }; };
        const hits = rows[0].map(top), hop = Math.min(.17, 1.1 / hits.length), high = fs * .34;
        const solid = c => { c.classList.remove('hollow'); gsap.fromTo(c, { y: fs * .05 }, { y: 0, duration: .5, ease: 'elastic.out(1, .5)' }); };
        /* the row below is knocked a moment later, and a longer row finishes by itself */
        const fill = i => rows.forEach((r, k) => { const more = i === hits.length - 1 ? r.slice(i) : r.slice(i, i + 1); more.forEach((c, j) => setTimeout(() => solid(c), k * 90 + j * hop * 1000)); });
        tl = gsap.timeline();
        track.drawn.forEach((_, k) => tl.to(track.drawn, { [k]: 1, duration: 1.5, ease: 'power2.inOut', onUpdate: k === 4 ? track.paint : undefined }, k * .06));
        tl.set(ball, { x: hits[0].x - high * 1.2, y: -size, scaleX: 1, scaleY: 1, autoAlpha: 1 }, 0).add(() => ball.classList.remove('behind'), 0)
          .to(ball, { x: hits[0].x, duration: .38, ease: 'none' }, 0).to(ball, { y: hits[0].y, duration: .38, ease: 'power2.in' }, 0).add(() => fill(0), .38);
        hits.slice(1).forEach((h, i) => {
          const at = .38 + i * hop, peak = Math.min(hits[i].y, h.y) - high * .55;
          tl.to(ball, { x: h.x, duration: hop, ease: 'none' }, at).to(ball, { y: peak, duration: hop / 2, ease: 'power2.out' }, at).to(ball, { y: h.y, duration: hop / 2, ease: 'power2.in' }, at + hop / 2)
            .fromTo(ball, { scaleX: 1.25, scaleY: .78 }, { scaleX: 1, scaleY: 1, duration: hop * .7, ease: 'power1.out' }, at).add(() => fill(i + 1), at + hop);
        });
        /* off the last letter, down to the lines, and away */
        const end = .38 + (hits.length - 1) * hop, last = hits[hits.length - 1], landX = Math.min(last.x + fs * .62, track.w - size), N = track.pts.length - 1;
        let land = 0; for (let i = 0; i < (track.in || N); i++) if (track.pts[i][0] <= landX) land = i; else break;
        const spot = track.at(land / N, size / 2);
        tl.to(ball, { x: spot[0], duration: .5, ease: 'none' }, end).to(ball, { y: last.y - high, duration: .17, ease: 'power2.out' }, end).to(ball, { y: spot[1], duration: .33, ease: 'power2.in' }, end + .17)
          .add(() => { ball.classList.add('behind'); track.pluck(land / N, -5); }, end + .5);
        const go = { s: land / N };
        tl.to(go, { s: 1, duration: Math.max(1, (N - land) * STEP / 1500), ease: 'power1.in', onUpdate: () => { const [x, y] = track.at(go.s, size / 2); gsap.set(ball, { x, y }); } }, end + .5)
          .fromTo(ball, { scaleX: 1.3, scaleY: .74 }, { scaleX: 1, scaleY: 1, duration: .25 }, end + .5);
        const from = $$('[data-in]', host);
        if (from.length) tl.fromTo(from, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, ease: 'power3.out', stagger: .08, clearProps: 'transform,opacity,visibility' }, .25);
        const bust = $('.bust img', host);
        if (bust) tl.fromTo('.ring', { scale: .6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.5)', clearProps: 'transform,opacity,visibility' }, .2).fromTo(bust, { yPercent: 70 }, { yPercent: 0, duration: .8, ease: 'back.out(1.3)' }, .4);
      };
    }
  }

  /* ---------- openings: each refresh shows the next of the three projects ---------- */
  const intro = $('#intro');
  const openings = [
    /* 1. the logo draws itself and flies to its place in the corner */
    (stage, tl) => {
      const s = svg('svg', { viewBox: '112 302 800 420', class: 'mark logo' }, stage), dot = svg('circle', { r: 17, fill: '#ff8a1f', stroke: 'none' });
      const add = d => { const p = svg('path', { d }, s), l = p.getTotalLength(); p.style.strokeDasharray = `${l} ${l + 20}`; p.style.strokeDashoffset = l; return p; };
      const C = CED.logo.C.map(add), one = CED.logo.one.map(add), stem = CED.logo.stem.map(add); s.append(dot);
      const lead = one[0], len = lead.getTotalLength(), o = { p: 0 }, ease = 'power2.inOut';
      tl.to(C, { strokeDashoffset: 0, duration: .75, ease, stagger: .05 }, 0).to(one, { strokeDashoffset: 0, duration: 1.15, ease, stagger: .05 }, .12).to(stem, { strokeDashoffset: 0, duration: .35, ease: 'power2.out', stagger: .04 }, .85)
        .to(o, { p: 1, duration: 1.15, ease, onUpdate: () => { const q = lead.getPointAtLength(o.p * len); dot.setAttribute('cx', q.x); dot.setAttribute('cy', q.y); } }, .12).to(dot, { attr: { r: 0 }, duration: .2 }, 1.2);
      return () => {
        const a = s.getBoundingClientRect(), b = $('.brand svg').getBoundingClientRect(); if (b.bottom < 0) return gsap.to(s, { autoAlpha: 0, duration: .3 });
        return gsap.to(s, { x: b.left + b.width / 2 - a.left - a.width / 2, y: b.top + b.height / 2 - a.top - a.height / 2, scale: b.width / a.width, duration: .7, ease: 'power3.inOut' });
      };
    },
    /* 2. the stickers get slapped on, then peeled off */
    (stage, tl) => {
      const wide = innerWidth > 760, at = wide ? [[-31, -3, -9], [0, 4, 3], [31, -4, 9]] : [[-14, -27, -9], [14, 0, 8], [-10, 27, -4]];
      const all = ['shhhh', 'gg', 'mao-rato'].map((n, i) => {
        const im = new Image(); im.src = `assets/img/sticker-${n}.webp`; im.alt = ''; im.className = 'slap'; stage.append(im);
        gsap.set(im, { x: at[i][0] * innerWidth / 100, y: at[i][1] * innerHeight / 100, rotation: at[i][2] - 24, scale: 2.5, autoAlpha: 0 });
        tl.to(im, { scale: .93, rotation: at[i][2], autoAlpha: 1, duration: .24, ease: 'power3.in' }, .1 + i * .3).to(im, { scale: 1, duration: .28, ease: 'back.out(4)' }, .34 + i * .3)
          .fromTo('#intro .bands', { y: 9 }, { y: 0, duration: .3, ease: 'elastic.out(1.2, .3)', immediateRender: false }, .34 + i * .3);
        return im;
      });
      tl.to({}, { duration: .4 });
      return () => gsap.to(all, { x: i => (i - 1 || .15) * innerWidth * .95, y: i => (i === 1 ? -1 : .1) * innerHeight, rotation: i => (i - 1) * 60 + 25, duration: .65, ease: 'power3.in', stagger: .04 });
    },
    /* 3. circle, square, star -> C, E, D */
    (stage, tl) => {
      const s = svg('svg', { viewBox: '440 400 1040 280', class: 'abc' }, stage);
      CED.letters.forEach((L, i) => {
        const g = svg('g', {}, s), p = svg('path', { 'fill-rule': 'evenodd' }, g), o = { k: 0, m: 0, r: -70 };
        const draw = () => {
          p.setAttribute('d', L.parts.map(([a, b]) => { let d = ''; for (let j = 0; j < a.length; j += 2) d += `${j ? 'L' : 'M'}${(a[j] + (b[j] - a[j]) * o.m).toFixed(1)} ${(a[j + 1] + (b[j + 1] - a[j + 1]) * o.m).toFixed(1)}`; return d + 'Z'; }).join(''));
          g.setAttribute('transform', `translate(${L.x} ${L.y}) rotate(${o.r + L.rot * (1 - Math.min(1, o.m))}) scale(${o.k})`);
        };
        draw();
        tl.to(o, { k: 1, r: 0, duration: .55, ease: 'back.out(2.2)', onUpdate: draw }, i * .1).to(o, { k: .86, r: -10, duration: .16, ease: 'power1.inOut', onUpdate: draw }, .72 + i * .09)
          .to(o, { m: 1, r: 0, k: 1, duration: .55, ease: 'back.out(1.25)', onUpdate: draw }, .88 + i * .09);
      });
      tl.to({}, { duration: .3 });
      return () => gsap.to($$('g', s), { y: i => (i % 2 ? -1 : 1) * innerHeight, duration: .6, ease: 'power3.in', stagger: .04 });
    }
  ];
  const playIntro = after => {
    const stage = $('.stage', intro), bands = $$('.bands i', intro), n = (+store.get('intro-n') || 0) % openings.length; store.set('intro-n', n + 1);
    stage.replaceChildren(); gsap.set(bands, { xPercent: 0 }); gsap.set('#intro .bands', { y: 0 }); root.classList.add('intro');
    const tl = gsap.timeline({ onComplete: open }), leave = openings[n](stage, tl); let opened = false;
    function open() {
      if (opened) return; opened = true; tl.kill(); ['click', 'wheel', 'touchmove'].forEach(e => intro.removeEventListener(e, open)); removeEventListener('keydown', open);
      gsap.timeline({ onComplete: () => { root.classList.remove('intro'); stage.replaceChildren(); } })
        .add(leave(), 0).to(bands, { xPercent: i => i % 2 ? 101 : -101, duration: .65, ease: 'power3.inOut', stagger: .045 }, .06).add(after, .38);
    }
    ['click', 'wheel', 'touchmove'].forEach(e => intro.addEventListener(e, open, { passive: true })); addEventListener('keydown', open);
  };
  if (moving) {
    ready(); const fonts = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
    if (root.classList.contains('intro')) { try { sessionStorage.setItem('seen', '1'); } catch { /* private mode */ } playIntro(() => enter()); }
    else fonts.then(() => requestAnimationFrame(enter));
    $$('[data-replay]').forEach(b => b.addEventListener('click', () => { scrollTo({ top: 0, behavior: 'instant' }); ready(); playIntro(() => enter()); }));
  } else { root.classList.remove('intro'); $$('[data-replay]').forEach(b => { b.hidden = true; }); }

  /* ---------- home: the animation preview plays when it comes into view and on hover ---------- */
  $$('video[data-peek]').forEach(v => {
    if (calm) return; const play = () => { if (v.paused) v.play().catch(() => {}); };
    seen(v, play, '0px 0px -25% 0px'); v.closest('a').addEventListener('pointerenter', play);
  });

  /* ---------- home: any name in five lines ---------- */
  const G = { // corner points [x, y, radius]; a letter is 24 high, the five lines are 9 wide
    A: [[[0, 24], [0, 0, 10], [21, 0, 10], [21, 24]], [[0, 15], [21, 15]]], B: [[[0, 24], [0, 0], [19, 0, 6], [19, 12, 6], [0, 12]], [[0, 12], [21, 12, 6], [21, 24, 6], [0, 24], [0, 12]]],
    C: [[[21, 0], [0, 0, 12], [0, 24, 12], [21, 24]]], D: [[[0, 12], [0, 0], [22, 0, 12], [22, 24, 12], [0, 24], [0, 12]]], E: [[[20, 0], [0, 0, 7], [0, 24, 7], [20, 24]], [[0, 12], [19, 12]]], F: [[[20, 0], [0, 0, 7], [0, 28.5]], [[0, 13], [18, 13]]],
    G: [[[21, 0], [0, 0, 12], [0, 24, 12], [21, 24, 5], [21, 13], [11, 13]]], H: [[[0, -4.5], [0, 28.5]], [[21, -4.5], [21, 28.5]], [[0, 12], [21, 12]]], I: [[[0, -4.5], [0, 28.5]]], J: [[[18, -4.5], [18, 24, 9], [0, 24, 9], [0, 15]]],
    K: [[[0, -4.5], [0, 28.5]], [[20, -4.5], [20, 12, 9], [0, 12]], [[0, 12], [20, 12, 9], [20, 28.5]]], L: [[[0, -4.5], [0, 24, 7], [19, 24]]], M: [[[0, 28.5], [0, 0, 7], [14, 0, 7], [14, 28.5]], [[14, 28.5], [14, 0, 7], [28, 0, 7], [28, 28.5]]],
    N: [[[0, 28.5], [0, 0, 10], [21, 0, 10], [21, 28.5]]], O: [[[11, 0], [22, 0, 11], [22, 24, 11], [0, 24, 11], [0, 0, 11], [11, 0]]], P: [[[0, 28.5], [0, 0], [21, 0, 7], [21, 14, 7], [0, 14]]], Q: [[[11, 0], [22, 0, 11], [22, 24, 11], [0, 24, 11], [0, 0, 11], [11, 0]], [[15, 16], [27, 28]]],
    R: [[[0, 28.5], [0, 0], [21, 0, 7], [21, 13, 7], [0, 13]], [[6, 13], [21, 13, 8], [21, 28.5]]], S: [[[20, 0], [0, 0, 6], [0, 12, 6], [20, 12, 6], [20, 24, 6], [0, 24]]], T: [[[-4.5, 0], [24, 0]], [[9.75, 0], [9.75, 28.5]]], U: [[[0, -4.5], [0, 24, 11], [21, 24, 11], [21, -4.5]]],
    V: [[[0, -4.5], [0, 8, 9], [11, 26, 2], [22, 8, 9], [22, -4.5]]], W: [[[0, -4.5], [0, 24, 7], [14, 24, 7], [14, -4.5]], [[14, -4.5], [14, 24, 7], [28, 24, 7], [28, -4.5]]], X: [[[0, -4.5], [0, 12, 9], [21, 12, 9], [21, -4.5]], [[0, 28.5], [0, 12, 9], [21, 12, 9], [21, 28.5]]],
    Y: [[[0, -4.5], [0, 13, 9], [21, 13, 9], [21, -4.5]], [[10.5, 13], [10.5, 28.5]]], Z: [[[0, 0], [21, 0, 1.4], [0, 24, 1.4], [21, 24]]], '-': [[[0, 12], [12, 12]]], '.': [[[0, 19.5], [0, 28.5]]],
    0: [[[11, 0], [22, 0, 11], [22, 24, 11], [0, 24, 11], [0, 0, 11], [11, 0]]], 1: [[[-7, 0], [4, 0, 3], [4, 28.5]]], 2: [[[0, 0], [20, 0, 6], [20, 12, 6], [0, 12, 6], [0, 24, 6], [20, 24]]], 3: [[[0, 0], [20, 0, 6], [20, 12, 6], [2, 12]], [[2, 12], [20, 12, 6], [20, 24, 6], [0, 24]]], 4: [[[0, -4.5], [0, 14, 5], [20, 14]], [[16, -4.5], [16, 28.5]]],
    5: [[[20, 0], [0, 0, 3], [0, 12, 3], [20, 12, 6], [20, 24, 6], [0, 24]]], 6: [[[20, 0], [0, 0, 10], [0, 24, 6], [20, 24, 6], [20, 12, 6], [0, 12]]], 7: [[[0, 0], [20, 0, 6], [20, 12, 9], [8, 28.5]]], 8: [[[10, 0], [20, 0, 6], [20, 12, 6], [0, 12, 6], [0, 0, 6], [10, 0]], [[10, 12], [21, 12, 6], [21, 24, 6], [-1, 24, 6], [-1, 12, 6], [10, 12]]], 9: [[[0, 24], [20, 24, 10], [20, 0, 6], [0, 0, 6], [0, 12, 6], [20, 12]]]
  };
  const form = $('#maker');
  if (form) {
    const input = $('input', form), out = $('.maker-out'), tidy = s => s.toUpperCase().replace(/Ñ/g, '~').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/~/g, 'Ñ').replace(/[^A-ZÑ0-9 .-]/g, '');
    /* where a letter starts and stops; ends that point sideways may sit closer to their neighbour */
    const reach = strokes => {
      const all = strokes.flatMap(p => p.map((q, i) => ({ x: q[0], end: (i === 0 && p[1][1] === q[1]) || (i === p.length - 1 && p[i - 1][1] === q[1]) })));
      const lo = Math.min(...all.map(q => q.x)), hi = Math.max(...all.map(q => q.x));
      return [lo + (all.some(q => q.x === lo && !q.end) ? 0 : 3), hi - (all.some(q => q.x === hi && !q.end) ? 0 : 3)];
    };
    const draw = (fresh = 0) => {
      const word = tidy(input.value).trim() || 'CED', s = svg('svg', { role: 'img', 'aria-label': `${word} drawn with five lines` }); let x = 0, high = -4.5;
      [...word].forEach((ch, i) => {
        if (ch === ' ') { x += 12; return; }
        const strokes = G[ch === 'Ñ' ? 'N' : ch], [lo, hi] = reach(strokes), wide = hi - lo, g = svg('g', { transform: `translate(${x - lo} 0)`, fill: 'none', 'stroke-linejoin': 'miter' }, s);
        [9, 7, 5, 3, 1].forEach((w, k) => strokes.forEach(p => {
          const e = svg('path', { d: corners(p), 'stroke-width': w, stroke: k % 2 ? 'var(--field)' : 'var(--track)' }, g);
          if (moving && i >= fresh) { e.setAttribute('pathLength', 1); e.style.strokeDasharray = '1 1.1'; gsap.fromTo(e, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .8, delay: (i - fresh) * .1, ease: 'power2.inOut', onComplete: () => { e.removeAttribute('pathLength'); e.style.strokeDasharray = e.style.strokeDashoffset = ''; } }); }
        }));
        if (ch === 'Ñ') { high = -13; [-8, -11].forEach(y => svg('path', { d: `M4 ${y}H17`, 'stroke-width': 1.3, stroke: 'var(--track)' }, g)); }
        x += wide + 9 - 1;                                  // neighbours share their outer line, as in the logo
      });
      s.setAttribute('viewBox', `-4.5 ${high} ${Math.max(20, x + 4)} ${28.5 - high}`); out.replaceChildren(s);
    };
    let before = tidy(input.value);
    input.addEventListener('input', () => { const now = tidy(input.value); let same = 0; while (same < now.length && now[same] === before[same]) same++; before = now; draw(same); });
    form.addEventListener('submit', e => { e.preventDefault(); input.blur(); });
    draw(99); seen(out, () => draw(0), '0px 0px -20% 0px');
    $('#again').addEventListener('click', () => draw(0));
    $('#save').addEventListener('click', async e => {
      const s = $('svg', out).cloneNode(true), [vx, vy, vw, vh] = s.getAttribute('viewBox').split(' ').map(Number), box = $('.maker'), W = 2000, m = 8, H = Math.round(W * (vh + 2 * m) / (vw + 2 * m)), b = e.currentTarget.firstElementChild, was = 'Save as picture';
      const probe = c => { const i = document.createElement('i'); i.style.color = `var(${c})`; box.append(i); const v = css(i); i.remove(); return v; }, paint = { 'var(--field)': probe('--field'), 'var(--track)': probe('--track') };
      $$('path', s).forEach(p => { p.setAttribute('stroke', paint[p.getAttribute('stroke')]); p.removeAttribute('style'); p.removeAttribute('pathLength'); });
      s.setAttribute('viewBox', `${vx - m} ${vy - m} ${vw + 2 * m} ${vh + 2 * m}`); s.setAttribute('width', W); s.setAttribute('height', H);
      try {
        const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await im.decode();
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = paint['var(--field)']; c.fillRect(0, 0, W, H); c.drawImage(im, 0, 0, W, H);
        const a = document.createElement('a'); a.download = `${(tidy(input.value).trim() || 'ced').toLowerCase().replace(/[^a-zñ0-9]+/g, '-')}-five-lines.png`; a.href = cv.toDataURL('image/png'); a.click(); b.textContent = 'Saved';
      } catch { b.textContent = 'Could not save'; }
      setTimeout(() => { b.textContent = was; }, 1800);
    });
  }

  /* ---------- about: free time ---------- */
  const free = $('.free');
  if (free) {
    const all = $$('button', free), pics = $$('.screen picture', free);
    const show = i => { all.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); pics.forEach((p, k) => p.classList.toggle('on', k === i)); };
    all.forEach((b, i) => { ['click', 'focus'].forEach(e => b.addEventListener(e, () => show(i))); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') show(i); }); });
  }

  /* ---------- about: pick a green ---------- */
  const stripes = $$('.stripes button');
  const mark = () => stripes.forEach(b => b.setAttribute('aria-pressed', b.dataset.pick === root.dataset.green));
  mark(); stripes.forEach(b => b.addEventListener('click', e => { root.dataset.green = b.dataset.pick; store.set('site-green', b.dataset.pick); mark(); document.dispatchEvent(new Event('greenchange')); if (e.clientX) Site.burst(e.clientX, e.clientY, 18); }));

  /* ---------- about: five lines, five things ---------- */
  const sofar = $('.sofar'); if (sofar && moving) { sofar.classList.add('wait'); seen($('ol', sofar), () => sofar.classList.remove('wait'), '0px 0px -25% 0px'); }

  /* ---------- projects: find the letters in the logo ---------- */
  const sheet = $('.sheet');
  if (sheet) {
    const btns = $$('.find button'), set = k => { if (sheet.classList.contains('drawing')) return; if (k) sheet.dataset.show = k; else delete sheet.dataset.show; btns.forEach(b => b.classList.toggle('on', b.dataset.letter === k)); };
    let held = null;
    btns.forEach(b => {
      const k = b.dataset.letter; b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') set(k); }); b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') set(held); });
      b.addEventListener('click', () => { held = held === k ? null : k; set(held); btns.forEach(o => o.setAttribute('aria-pressed', o.dataset.letter === held)); });
    });
    const again = $('#redraw'); if (!moving) again.hidden = true;
    again.addEventListener('click', () => {
      held = null; set(null); btns.forEach(o => o.setAttribute('aria-pressed', 'false')); if (sheet.classList.contains('drawing')) return; sheet.classList.add('drawing'); again.disabled = true;
      const p = $$('g path', sheet); p.forEach(e => { const l = e.getTotalLength(); e.style.strokeDasharray = `${l} ${l + 20}`; e.style.strokeDashoffset = l; });
      gsap.to(p, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut', stagger: .05, onComplete: () => { sheet.classList.remove('drawing'); again.disabled = false; p.forEach(e => { e.style.strokeDasharray = e.style.strokeDashoffset = ''; }); } });
    });
  }

  /* ---------- projects: sticker board ---------- */
  const board = $('#board');
  if (board) {
    const names = { shhhh: 'SHHHH', gg: 'GG', 'mao-rato': 'Mao Rato' }, MAX = 15; let z = 1;
    const put = (n, fx, fy, rot, slap) => {
      const b = document.createElement('button'), im = new Image(); b.type = 'button'; b.className = 'stuck'; b.setAttribute('aria-label', `${names[n]} sticker. Drag to move it, or use the arrow keys. Delete peels it off.`); im.src = `assets/img/sticker-${n}.webp`; im.alt = ''; im.width = im.height = 620; b.append(im); board.append(b);
      const s = { x: 0, y: 0, r: rot, k: 1 }, w = () => b.offsetWidth, place = () => { b.style.transform = `translate(${s.x}px, ${s.y}px) rotate(${s.r}deg) scale(${s.k})`; };
      const keep = () => { s.x = Math.max(-w() * .3, Math.min(board.clientWidth - w() * .7, s.x)); s.y = Math.max(-w() * .3, Math.min(board.clientHeight - w() * .7, s.y)); };
      /* home = where the middle of the sticker belongs, as a share of the board, so it survives any change of size */
      const home = { x: fx, y: fy }, settle = () => { home.x = (s.x + w() / 2) / board.clientWidth; home.y = (s.y + w() / 2) / board.clientHeight; }, goHome = () => { s.x = home.x * board.clientWidth - w() / 2; s.y = home.y * board.clientHeight - w() / 2; };
      goHome(); b.style.zIndex = ++z; place();
      if (slap && moving) gsap.fromTo(s, { k: 2 }, { k: 1, duration: .3, ease: 'power3.in', onUpdate: place, onComplete: () => gsap.fromTo(s, { k: .92 }, { k: 1, duration: .35, ease: 'back.out(4)', onUpdate: place }) });
      let grab = null;
      b.addEventListener('pointerdown', e => { if (e.button) return; if (moving) gsap.killTweensOf(s); b.setPointerCapture(e.pointerId); grab = { x: e.clientX - s.x, y: e.clientY - s.y, t: e.timeStamp, lx: e.clientX, ly: e.clientY, vx: 0, vy: 0 }; s.k = 1.07; b.style.zIndex = ++z; b.classList.add('held'); place(); });
      b.addEventListener('pointermove', e => {
        if (!grab) return; const dt = Math.max(1, e.timeStamp - grab.t); grab.vx = grab.vx * .6 + (e.clientX - grab.lx) / dt * .4; grab.vy = grab.vy * .6 + (e.clientY - grab.ly) / dt * .4; grab.t = e.timeStamp; grab.lx = e.clientX; grab.ly = e.clientY;
        s.x = e.clientX - grab.x; s.y = e.clientY - grab.y; place();
      });
      const drop = e => {
        if (!grab) return; const g = grab; grab = null; b.classList.remove('held'); const still = e.timeStamp - g.t > 90, vx = still ? 0 : g.vx, vy = still ? 0 : g.vy, from = { x: s.x, y: s.y }; s.x += vx * 190; s.y += vy * 190; keep(); settle(); const to = { x: s.x, y: s.y };
        if (!moving) { s.k = 1; place(); return; } Object.assign(s, from); gsap.to(s, { x: to.x, y: to.y, r: s.r + Math.max(-22, Math.min(22, vx * 9)), duration: .55, ease: 'power3.out', onUpdate: place }); gsap.to(s, { k: 1, duration: .4, ease: 'back.out(3)' });
      };
      b.addEventListener('pointerup', drop); b.addEventListener('pointercancel', drop);
      b.addEventListener('keydown', e => { const m = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (m) { e.preventDefault(); s.x += m[0]; s.y += m[1]; keep(); settle(); place(); } if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); b.remove(); $('.tray .add').focus(); } });
      const size = () => `${board.clientWidth}x${board.clientHeight}`; let last = size();
      new ResizeObserver(() => { if (grab || size() === last || !board.clientWidth) return; last = size(); if (moving) gsap.killTweensOf(s); s.k = 1; goHome(); keep(); place(); }).observe(board);
      return b;
    };
    const start = slap => { $$('.stuck', board).forEach(b => b.remove()); const phone = board.clientWidth < 620; (phone ? [['shhhh', .3, .25, -8], ['gg', .7, .5, 6], ['mao-rato', .32, .77, -4]] : [['shhhh', .2, .4, -8], ['gg', .51, .58, 5], ['mao-rato', .81, .4, 7]]).forEach((a, i) => setTimeout(() => put(...a, slap), slap ? i * 140 : 0)); };
    if (moving) seen(board, () => start(true), '0px 0px -30% 0px'); else start(false);
    $$('.tray .add').forEach(b => b.addEventListener('click', () => { const all = $$('.stuck', board); if (all.length >= MAX) all[0].remove(); put(b.dataset.sticker, .2 + Math.random() * .6, .28 + Math.random() * .44, Math.random() * 36 - 18, true); }));
    $('#clear').addEventListener('click', () => start(true));
  }

  /* ---------- projects: go through the animations frame by frame ---------- */
  $$('.clip').forEach(box => {
    const v = $('video', box), bar = $('.bar', box), out = $('output', box), btn = $('.btn', box), text = $('span', btn), N = +box.dataset.frames; let raf = 0, want = null;
    const show = t => { const f = Math.min(N, Math.floor(t * 60 + .5) + 1); bar.value = f; bar.style.setProperty('--p', (f - 1) / (N - 1) * 100 + '%'); out.textContent = `Frame ${f} of ${N}`; };
    const loop = () => { show(v.currentTime); if (!v.paused) raf = requestAnimationFrame(loop); };
    const seek = f => { v.pause(); f = Math.max(1, Math.min(N, Math.round(f))); show((f - 1) / 60); want = (f - .5) / 60; if (!v.seeking) { v.currentTime = want; want = null; } };
    v.addEventListener('seeked', () => { if (want !== null) { v.currentTime = want; want = null; } });
    v.addEventListener('play', () => { text.textContent = 'Pause'; cancelAnimationFrame(raf); loop(); }); v.addEventListener('pause', () => { text.textContent = 'Play'; }); v.addEventListener('ended', () => { text.textContent = 'Play'; show(N / 60); });
    btn.addEventListener('click', () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
    bar.addEventListener('input', () => seek(+bar.value));
    let drag = false; const go = e => { const r = v.getBoundingClientRect(); seek((e.clientX - r.left) / r.width * (N - 1) + 1); };
    v.addEventListener('pointerdown', e => { drag = true; v.setPointerCapture(e.pointerId); go(e); }); v.addEventListener('pointermove', e => { if (drag) go(e); }); ['pointerup', 'pointercancel'].forEach(n => v.addEventListener(n, () => { drag = false; }));
    show(0); if (!calm) seen(v, () => v.play().catch(() => {}), '0px 0px -40% 0px');
  });
})();
