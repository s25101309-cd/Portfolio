/* Shared behaviour for the personal website. No libraries. Each part runs only if the page uses it. */
const Site = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } }
  };

  /* ---------- light / dark ---------- */
  const isDark = () => root.dataset.theme === 'dark';
  const label = () => $$('.mode').forEach(b => { b.title = isDark() ? 'Light mode' : 'Dark mode'; b.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode'); });
  const setTheme = t => { root.dataset.theme = t; store.set('site-theme', t); label(); document.dispatchEvent(new Event('themechange')); };
  const flip = from => {
    const next = isDark() ? 'light' : 'dark';
    if (!document.startViewTransition || calm) return setTheme(next);
    const b = from.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    root.classList.add('switching');
    const vt = document.startViewTransition(() => setTheme(next));
    vt.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(innerWidth, innerHeight)}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.finally(() => root.classList.remove('switching'));
  };
  label();
  $$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => flip(b)));

  /* ---------- tabs ---------- */
  const tabs = $('.tabs'), pill = tabs && $('.pill', tabs);
  if (pill) {
    const links = $$('a', tabs), here = links.find(a => a.hasAttribute('aria-current')) || links[0];
    const move = a => { pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft}px)`; links.forEach(l => l.classList.toggle('on', l === a)); };
    links.forEach(a => { a.addEventListener('pointerenter', () => move(a)); a.addEventListener('focus', () => move(a)); });
    tabs.addEventListener('pointerleave', () => move(here)); tabs.addEventListener('focusout', () => move(here));
    addEventListener('resize', () => move(here));
    pill.style.transition = 'none'; move(here);   // no slide-in on page load
    document.fonts.ready.then(() => { move(here); pill.getBoundingClientRect(); pill.style.transition = ''; });
  }

  /* ---------- cursor trail ---------- */
  const trail = { colors: ['#ffffff', '#888888'], gap: 34, size: 7, draw: (c, s) => c.arc(0, 0, s * .6, 0, 7) };
  let burst = () => {};
  const cv = $('#trail');
  if (cv && !calm) {
    const c = cv.getContext('2d'); let bits = [], last = null, run = false;
    const fit = () => { const d = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * d; cv.height = innerHeight * d; c.setTransform(d, 0, 0, d, 0, 0); };
    fit(); addEventListener('resize', fit);
    const tick = () => {
      c.clearRect(0, 0, innerWidth, innerHeight);
      bits = bits.filter(b => (b.life -= .022) > 0);
      for (const b of bits) {
        b.x += b.vx; b.y += b.vy; b.vy += .035; b.rot += b.spin;
        c.save(); c.translate(b.x, b.y); c.rotate(b.rot); c.globalAlpha = Math.min(1, b.life * 1.6);
        c.beginPath(); trail.draw(c, b.r * b.life + 1); c.fillStyle = b.col; c.fill(); c.restore();
      }
      if (bits.length) requestAnimationFrame(tick); else run = false;
    };
    const add = (x, y, p, r) => {
      bits.push({ x, y, r, vx: (Math.random() - .5) * p, vy: (Math.random() - .7) * p, rot: Math.random() * 6, spin: (Math.random() - .5) * .2, life: 1, col: trail.colors[Math.random() * trail.colors.length | 0] });
      if (!run) { run = true; requestAnimationFrame(tick); }
    };
    burst = (x, y, n = 16) => { for (let i = 0; i < n; i++) add(x, y, 9, trail.size * 1.5); };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) > trail.gap) { last = { x: e.clientX, y: e.clientY }; add(e.clientX, e.clientY, 1.4, trail.size); }
    }, { passive: true });
  }

  /* ---------- magnetic buttons, tilting cards ---------- */
  $$('.btn').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty('--mx', x + 'px'); b.style.setProperty('--my', y + 'px');
      if (!calm) { b.style.setProperty('--x', (x - r.width / 2) * .14 + 'px'); b.style.setProperty('--y', (y - r.height / 2) * .22 + 'px'); }
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--x', '0px'); b.style.setProperty('--y', '0px'); });
  });
  if (!calm) $$('[data-tilt]').forEach(t => {
    t.addEventListener('pointermove', e => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 12 + 'deg');
      t.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 10 + 'deg');
    });
    t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
  });

  /* ---------- artwork ---------- */
  $$('.compare').forEach(box => {
    const r = $('input', box), set = () => box.style.setProperty('--pos', r.value + '%');
    r.addEventListener('input', set); set();
    box.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const b = box.getBoundingClientRect(); r.value = (e.clientX - b.left) / b.width * 100; set(); } });
  });
  $$('.spotlight').forEach(box => {
    const spot = $('.spot', box), all = $$('[data-box]', box);
    all.forEach(b => {
      const on = () => {
        const [left, top, width, height] = b.dataset.box.split(',').map(v => v.trim() + '%');
        Object.assign(spot.style, { left, top, width, height }); spot.classList.add('on'); all.forEach(o => o.classList.toggle('on', o === b));
      };
      const off = () => { spot.classList.remove('on'); b.classList.remove('on'); };
      ['pointerenter', 'focus', 'click'].forEach(n => b.addEventListener(n, on));
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(); }); b.addEventListener('blur', off);
    });
  });
  const light = $('.lightbox');
  if (light) {
    $$('[data-zoom]').forEach(z => z.addEventListener('click', () => { const i = $('img', light); i.src = z.dataset.zoom; i.alt = z.dataset.alt || ''; light.showModal(); }));
    light.addEventListener('click', e => { if (e.target === light || e.target.closest('button')) light.close(); });
  }

  /* ---------- copy ---------- */
  const copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; } catch {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed */ } t.remove(); return ok;
    }
  };
  $$('[data-copy]').forEach(b => {
    const was = b.textContent;
    b.addEventListener('click', async e => {
      const ok = await copy(b.dataset.copy); b.textContent = ok ? 'Copied' : 'Could not copy';
      if (ok && e.clientX) burst(e.clientX, e.clientY, 10);
      setTimeout(() => { b.textContent = was; }, 1800);
    });
  });

  /* ---------- send a message ----------
     Online: delivered to the form's data-to address through FormSubmit (formsubmit.co).
     The first message makes FormSubmit email the owner an activation link, to be clicked once.
     Opened as a local file, or if sending fails: hands over to the visitor's email app. */
  const form = $('#message-form');
  if (form) {
    const to = form.dataset.to, f = form.elements, status = $('.status', form), send = $('[type=submit]', form), text = $('span', send) || send, was = text.textContent, count = $('[data-count]', form);
    const rules = {
      name: v => v.trim() ? '' : 'Please add your name.',
      email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Please enter a valid email, like name@example.com.',
      message: v => v.trim().length >= 5 ? '' : 'Please write a short message.'
    };
    const field = k => f.namedItem(k);
    const check = k => { const e = rules[k](field(k).value); $(`#${k}-err`).textContent = e; if (e) field(k).setAttribute('aria-invalid', 'true'); else field(k).removeAttribute('aria-invalid'); return !e; };
    const tally = () => { if (count) count.textContent = `${field('message').value.length} / ${field('message').maxLength}`; };
    Object.keys(rules).forEach(k => {
      field(k).addEventListener('blur', () => { if (field(k).value) check(k); });
      field(k).addEventListener('input', () => { tally(); if (field(k).hasAttribute('aria-invalid')) check(k); });
    });
    tally();

    const say = (title, body, mail) => {
      status.hidden = false; status.replaceChildren();
      const b = document.createElement('b'), p = document.createElement('p'); b.textContent = title; p.textContent = body; status.append(b, p);
      if (!mail) return;
      const a = document.createElement('a'), c = document.createElement('button');
      a.className = 'btn'; a.href = mail.link; a.textContent = 'Open email app';
      c.className = 'btn ghost'; c.type = 'button'; c.textContent = 'Copy message';
      c.addEventListener('click', async () => { c.textContent = await copy(`To: ${to}\n${mail.body}`) ? 'Copied' : 'Could not copy'; });
      status.append(a, c);
    };

    form.addEventListener('submit', async e => {
      e.preventDefault();
      const bad = Object.keys(rules).filter(k => !check(k));
      if (bad.length) { field(bad[0]).focus(); return; }
      if (field('_honey')?.value) return;
      const d = { name: field('name').value.trim(), email: field('email').value.trim(), topic: field('topic')?.value || 'Hello', message: field('message').value.trim() };
      const subject = `${d.topic} – message from ${d.name}`, body = `${d.message}\n\nFrom: ${d.name}\nReply to: ${d.email}`;
      const mail = { body, link: `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` };
      if (location.protocol === 'file:') {
        say('Your message is ready', 'Press send in your email app to deliver it. If nothing opened, use the buttons below.', mail);
        location.href = mail.link; return;
      }
      send.disabled = true; text.textContent = 'Sending…'; status.hidden = true;
      try {
        const res = await fetch(`https://formsubmit.co/ajax/${to}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ ...d, _subject: subject, _template: 'table' }), signal: AbortSignal.timeout(20000)
        });
        const out = await res.json();
        if (!res.ok || String(out.success) !== 'true') throw new Error(out.message || 'Not delivered');
        say(`Thank you, ${d.name}!`, `Your message is on its way. The reply will go to ${d.email}.`);
        const r = send.getBoundingClientRect(); burst(r.left + r.width / 2, r.top, 40);
        form.reset(); tally();
      } catch (err) {
        console.warn('Contact form:', err.message);
        say('That didn’t go through', 'Your message is still here. You can send it from your own email instead.', mail);
      } finally {
        send.disabled = false; text.textContent = was;
        status.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      }
    });
  }

  return { $, $$, calm, store, trail, copy, flip, burst: (...a) => burst(...a) };
})();
