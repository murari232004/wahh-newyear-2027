(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- hero slider ---------- */
  const slider = $('.slider');
  const slides = $$('.slide', slider);
  const dots = $$('.dot', slider);
  let cur = 0, timer = null;
  const go = (i) => {
    if (slides.length < 2) return;
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle('is-active', k === cur));
    dots.forEach((d, k) => { d.classList.toggle('is-active', k === cur); d.setAttribute('aria-selected', k === cur); });
  };
  const auto = () => { clearInterval(timer); if (slides.length > 1) timer = setInterval(() => go(cur + 1), 5500); };
  $('.sl-arrow.prev')?.addEventListener('click', () => { go(cur - 1); auto(); });
  $('.sl-arrow.next')?.addEventListener('click', () => { go(cur + 1); auto(); });
  dots.forEach((d) => d.addEventListener('click', () => { go(+d.dataset.i); auto(); }));
  if (slider) {
    let x0 = null;
    slider.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener('touchend', (e) => {
      if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); auto(); }
    });
    slider.addEventListener('mouseenter', () => clearInterval(timer));
    slider.addEventListener('mouseleave', auto);
  }
  auto();

  /* ---------- countdown ---------- */
  const cd = $('#countdown');
  if (cd) {
    const start = Date.parse(cd.dataset.start);
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      const ms = start - Date.now();
      if (isNaN(start)) { cd.hidden = true; return; }
      if (ms <= 0) { cd.classList.add('live'); cd.textContent = '🎉 The party is ON!'; return clearInterval(t); }
      const s = Math.floor(ms / 1000);
      $('[data-u=d]', cd).textContent = pad(Math.floor(s / 86400));
      $('[data-u=h]', cd).textContent = pad(Math.floor(s / 3600) % 24);
      $('[data-u=m]', cd).textContent = pad(Math.floor(s / 60) % 60);
      $('[data-u=s]', cd).textContent = pad(s % 60);
    };
    const t = setInterval(tick, 1000); tick();
  }

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
    $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(el); });
  } else $$('.reveal').forEach((el) => el.classList.add('in'));

  /* ---------- sticky mobile CTA ---------- */
  const sticky = $('.sticky-book'), book = $('#book');
  if (sticky && book && 'IntersectionObserver' in window) {
    let bookVisible = false;
    new IntersectionObserver(([e]) => { bookVisible = e.isIntersecting; upd(); }).observe(book);
    const upd = () => sticky.classList.toggle('show', scrollY > 400 && !bookVisible);
    addEventListener('scroll', upd, { passive: true });
  }

  /* ---------- gold sparks ---------- */
  const cv = $('#sparks');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d'); let W, H, parts = [];
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = cv.width = innerWidth * d; H = cv.height = innerHeight * d; };
    size(); addEventListener('resize', size);
    const N = innerWidth < 700 ? 28 : 60;
    for (let i = 0; i < N; i++) parts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, v: Math.random() * .0008 + .0003, a: Math.random() * Math.PI * 2, c: Math.random() < .7 ? '255,205,80' : '255,110,40' });
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.y -= p.v; p.a += .02; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const tw = .35 + .45 * Math.sin(p.a);
        ctx.beginPath(); ctx.arc((p.x + Math.sin(p.a * .3) * .004) * W, p.y * H, p.r * (devicePixelRatio || 1), 0, 7);
        ctx.fillStyle = `rgba(${p.c},${tw})`; ctx.shadowColor = `rgba(${p.c},.9)`; ctx.shadowBlur = 8; ctx.fill();
      }
      if (!document.hidden) requestAnimationFrame(draw); else setTimeout(() => requestAnimationFrame(draw), 500);
    };
    requestAnimationFrame(draw);
  }

  /* ---------- booking form ---------- */
  const form = $('#bookingForm');
  if (!form) return;
  const msg = $('#formMsg'), btn = $('#bookBtn'), people = form.participants;
  $$('[data-step]', form).forEach((b) => b.addEventListener('click', () => {
    people.value = Math.min(50, Math.max(1, (parseInt(people.value, 10) || 1) + +b.dataset.step));
  }));
  form.mobile.addEventListener('input', () => { form.mobile.value = form.mobile.value.replace(/[^\d+]/g, ''); });

  const setErr = (field, text) => {
    const el = $(`.err[data-for="${field}"]`, form); if (el) el.textContent = text || '';
    form[field]?.closest('.field')?.classList.toggle('has-err', !!text);
  };
  const validate = () => {
    const e = {};
    const name = form.name.value.trim();
    if (name.length < 2 || !/^[\p{L}\p{M} .'-]+$/u.test(name)) e.name = 'Please enter your full name.';
    if (!/^(?:\+?91|0)?[6-9]\d{9}$/.test(form.mobile.value.replace(/[\s-]/g, ''))) e.mobile = 'Please enter a valid 10-digit mobile number.';
    const p = Number(people.value);
    if (!Number.isInteger(p) || p < 1 || p > 50) e.participants = 'Enter between 1 and 50 participants.';
    ['name', 'mobile', 'participants'].forEach((f) => setErr(f, e[f]));
    return e;
  };
  ['name', 'mobile', 'participants'].forEach((f) => form[f].addEventListener('blur', () => { if (form[f].value) validate(); }));

  const show = (html, isErr) => { msg.hidden = false; msg.className = 'form-msg' + (isErr ? ' error' : ''); msg.innerHTML = html; };

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { form[Object.keys(errs)[0]].focus(); return; }
    btn.disabled = true; const label = btn.innerHTML; btn.textContent = 'Preparing WhatsApp…';
    // Open the tab synchronously so pop-up blockers allow it (desktop)
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const win = isMobile ? null : window.open('', '_blank');
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name.value, mobile: form.mobile.value, participants: Number(people.value), message: form.message.value, website: form.website.value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        win?.close();
        if (data.errors) { Object.entries(data.errors).forEach(([k, v]) => setErr(k, v)); show('Please fix the highlighted fields.', true); }
        else show(String(data.error || 'Could not submit. Please try again.').replace(/</g, '&lt;'), true);
        return;
      }
      const url = data.waUrl;
      const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.className = 'btn btn-gold'; a.textContent = 'Open WhatsApp again';
      show(`<h4>Almost done! Your request is saved (Ref: ${data.ref.replace(/[^\w-]/g, '')})</h4>
        <p>WhatsApp is opening with your booking message. <strong>Tap Send in WhatsApp to complete your booking.</strong>
        Your entry is confirmed only after the organisers reply to you on WhatsApp.</p>`);
      msg.appendChild(a);
      form.reset(); people.value = 1;
      if (win && !win.closed) win.location.href = url; else window.location.href = url;
    } catch {
      win?.close();
      show('Network error. Please check your internet and try again.', true);
    } finally {
      btn.disabled = false; btn.innerHTML = label;
      msg.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
  });
})();
