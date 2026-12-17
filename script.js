/* =========================================================
   ANGON Y ASOCIADOS · script.js
   Un solo motor de scroll (rAF) + módulos independientes.
   Todo es una mejora: sin JS o con fallos, el contenido se ve completo.
   ========================================================= */

// ---- Configuración (única constante de contacto) ----
const WHATSAPP_NUMBER = "523312611043"; // +52 33 1261 1043 · vacía = se ocultan los botones de WhatsApp
const TIMEZONE = "America/Mexico_City"; // supuesto: Jalisco (lada 33)

(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const root = document.documentElement;
  const body = document.body;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const hasAnime = () => typeof window.anime === 'function';

  /* Interpolación numérica: anime.js si existe, si no rAF */
  function tween(from, to, dur, onUpdate, onDone, ease) {
    if (hasAnime()) {
      const o = { v: from };
      window.anime({ targets: o, v: to, duration: dur, easing: ease || 'easeInOutQuad', update: () => onUpdate(o.v), complete: () => { onUpdate(to); onDone && onDone(); } });
      return;
    }
    const t0 = performance.now();
    (function step(now) {
      const k = clamp((now - t0) / dur);
      const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      onUpdate(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step); else onDone && onDone();
    })(t0);
  }

  /* ---------- WhatsApp ---------- */
  const DEFAULT_MSG = 'Hola, vi la página de Angon y asociados y me gustaría más información.';
  const waHref = (t) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(t)}`;
  function initWA() {
    if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach((a) => {
      a.href = waHref(a.dataset.wa || DEFAULT_MSG);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const fl = $('#waFloat');
    if (fl && !reduce) {
      setTimeout(() => fl.classList.add('tag'), 4000);
      setTimeout(() => fl.classList.remove('tag'), 9000);
    }
  }

  /* ---------- H1: letras en máscara ---------- */
  function splitH1() {
    const h = $('#h1');
    if (!h) return;
    let idx = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'hw';
            Array.from(part).forEach((c) => {
              const s = document.createElement('span');
              s.className = 'ch';
              s.style.setProperty('--ci', idx++);
              s.textContent = c;
              w.appendChild(s);
            });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(h);
  }

  /* ---------- Cargador ---------- */
  function runLoader() {
    const L = $('#loader');
    const ready = () => body.classList.add('is-ready');
    if (!L) { ready(); return; }
    const c = $('#lc'), t = $('#lt');
    const finish = () => { L.style.display = 'none'; };
    if (reduce) {
      setTimeout(() => { L.classList.add('open'); ready(); }, 300);
      setTimeout(finish, 450);
      return;
    }
    L.classList.add('draw');
    const lines = ['Asiento 001 · Abriendo cuentas', 'Asiento 002 · Conciliando impuestos', 'Asiento 003 · Trámites en orden'];
    let li = -1;
    tween(0, 100, 1400, (v) => {
      const n = Math.round(v);
      c.textContent = String(n).padStart(3, '0');
      const k = n < 34 ? 0 : n < 68 ? 1 : 2;
      if (k !== li) { li = k; t.textContent = lines[k]; }
    }, null, 'easeInOutQuad');
    setTimeout(() => { L.classList.add('open'); }, 1500);
    setTimeout(ready, 1650);
    setTimeout(finish, 2260);
    setTimeout(ready, 3000);
  }

  /* ---------- Revelados ---------- */
  const revealEls = $$('[data-reveal]');
  function reveal(el) {
    if (el.classList.contains('in')) return;
    el.classList.add('in');
    if (el.id === 'retiroCard') el.classList.add('drawn');
  }
  function initReveal() {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
      }, { threshold: .12 });
      revealEls.forEach((el) => io.observe(el));
    }
    setTimeout(geoReveal, 2000);
    setTimeout(() => revealEls.forEach(reveal), 4500);
  }
  function geoReveal() {
    const vh = window.innerHeight;
    revealEls.forEach((el) => {
      if (el.classList.contains('in')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .98 && r.bottom > 0) reveal(el);
    });
  }

  /* ---------- Ticker ---------- */
  function initTicker() {
    const tk = $('.ticker');
    if (!tk) return;
    $$('.ticker__track', tk).forEach((tr) => {
      const ul = tr.querySelector('ul');
      const cl = ul.cloneNode(true);
      cl.setAttribute('aria-hidden', 'true');
      tr.appendChild(cl);
    });
    if (!reduce) tk.classList.add('ticker--on');
  }

  /* ---------- Canvas: constelación de cifras + línea de gráfica ---------- */
  function initFx() {
    const cv = $('#fx'), hero = $('#inicio');
    if (!cv || !hero || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    const chars = '0123456789$%'.split('');
    let w = 0, h = 0, dpr = 1, parts = [], t = 0, running = false, raf = 0;
    const mouse = { x: -999, y: -999 };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const mk = (init) => ({ x: rnd(0, w), y: init ? rnd(0, h) : h + 10, v: rnd(.1, .4), ch: chars[(Math.random() * chars.length) | 0], a: rnd(.15, .5), ph: rnd(0, 6.28), amp: rnd(.2, .6) });
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = hero.clientWidth; h = hero.clientHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.floor(Math.min(64, w / 18));
      parts = Array.from({ length: n }, () => mk(true));
      if (!running) draw();
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.font = '12px "IBM Plex Mono", monospace';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        if (running) {
          p.y -= p.v;
          p.x += Math.sin(t * .02 + p.ph) * p.amp * .3;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
          if (d < 140 && d > 0) { const f = (140 - d) / 140; p.x += dx / d * f * 2.2; p.y += dy / d * f * 2.2; }
          if (p.y < -12) parts[i] = mk(false);
        }
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < parts.length; i++) {
        for (let j = i + 1; j < parts.length; j++) {
          const a = parts[i], b = parts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 110) { ctx.strokeStyle = 'rgba(92,242,194,' + (.14 * (1 - d / 110)).toFixed(3) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
      }
      for (const p of parts) { ctx.fillStyle = 'rgba(92,242,194,' + p.a.toFixed(2) + ')'; ctx.fillText(p.ch, p.x, p.y); }
      // línea de gráfica
      const base = h - Math.min(190, h * .3);
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const s = x + t * 1.2;
        const y = base - (Math.sin(s * .008) * 10 + Math.sin(s * .019) * 6 + Math.sin(s * .003) * 14) - (x / w) * h * .08;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(208,162,74,.9)'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(208,162,74,.9)'; ctx.shadowBlur = 12; ctx.stroke();
      ctx.restore();
      t += 1;
    }
    function loop() { if (!running) return; draw(); raf = requestAnimationFrame(loop); }
    function start() { if (running || reduce) return; running = true; raf = requestAnimationFrame(loop); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    resize();
    window.addEventListener('resize', resize);
    if (fine) {
      hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
      hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0 }).observe(hero);
    } else start();
  }

  /* ---------- Hero: pila 3D con puntero y feed ---------- */
  function initHero() {
    const hero = $('#inicio'), stack = $('#stack');
    if (stack && fine && !reduce) {
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        stack.style.setProperty('--rz', (x * 16).toFixed(1) + 'deg');
        stack.style.setProperty('--rx', (-y * 12).toFixed(1) + 'deg');
      });
      hero.addEventListener('pointerleave', () => { stack.style.setProperty('--rz', '0deg'); stack.style.setProperty('--rx', '0deg'); });
    }
    const cards = $$('#feed .feed__c');
    if (cards.length > 1 && !reduce) {
      let i = 0;
      setInterval(() => {
        cards[i].classList.remove('show');
        i = (i + 1) % cards.length;
        cards[i].classList.add('show');
      }, 2600);
    }
  }

  /* ---------- Header, menú, cursor, imanes ---------- */
  const hdr = $('#hdr');
  function initMenu() {
    const b = $('#burger');
    if (!b) return;
    const close = () => { body.classList.remove('menu-open'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Abrir menú'); $('#menu').setAttribute('aria-hidden', 'true'); };
    b.addEventListener('click', () => {
      const open = body.classList.toggle('menu-open');
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      $('#menu').setAttribute('aria-hidden', String(!open));
    });
    $$('#menu a').forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) close(); });
  }
  function initCursor() {
    const cur = $('#cursor');
    if (!cur || !fine) return;
    let x = -100, y = -100, cx = -100, cy = -100;
    window.addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY;
      cur.classList.toggle('big', !!e.target.closest('a,button,input,textarea,label,[role=slider]'));
    }, { passive: true });
    (function loop() {
      cx += (x - cx) * .22; cy += (y - cy) * .22;
      cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(loop);
    })();
    if (!reduce) {
      $$('[data-magnet]').forEach((el) => {
        el.addEventListener('pointermove', (e) => {
          const r = el.getBoundingClientRect();
          const dx = clamp((e.clientX - (r.left + r.width / 2)) * .25, -8, 8);
          const dy = clamp((e.clientY - (r.top + r.height / 2)) * .25, -8, 8);
          el.style.translate = `${dx}px ${dy}px`;
        });
        el.addEventListener('pointerleave', () => { el.style.translate = 'none'; });
      });
    }
  }

  /* ---------- Rail de libro mayor ---------- */
  let railItems = [];
  function initRail() {
    const rail = $('#rail');
    if (!rail) return;
    const secs = [{ el: $('#inicio'), name: 'Inicio' }].concat($$('[data-rail]').map((el) => ({ el, name: el.dataset.rail })));
    secs.forEach((s, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Ir a ' + s.name);
      b.style.top = (i / (secs.length - 1) * 100) + '%';
      b.innerHTML = '<span>' + s.name + '</span>';
      b.addEventListener('click', () => s.el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
      rail.appendChild(b);
      railItems.push({ btn: b, el: s.el });
    });
  }

  /* ---------- Contadores ---------- */
  let counted = false;
  function runCounters() {
    if (counted) return;
    counted = true;
    $$('[data-count]').forEach((el) => {
      const to = parseInt(el.dataset.count, 10);
      el.textContent = '0';
      if (to === 0) return;
      tween(0, to, 1600, (v) => { el.textContent = String(Math.round(v)); }, null, 'easeOutExpo');
    });
  }

  /* ---------- Motor de scroll único ---------- */
  const U = {};
  const scrubs = $$('[data-scrub]').map((el) => ({ el, kind: el.dataset.kind, last: -1 }));
  const parallax = $$('[data-parallax]');
  const progress = $('#progress');
  const darkSecs = [$('#inicio'), $('#apertura'), $('#viaje'), $('#contacto'), $('.foot')].filter(Boolean);
  let lastY = window.scrollY, ticking = false;

  // Manifiesto
  const words = $$('.w');
  U.manif = (p, el) => {
    const lit = Math.round(clamp(p * 1.12) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < lit));
    el.style.setProperty('--p', p.toFixed(3));
  };
  // Apertura
  const awEls = $$('.aw'), stats = $('.apert__stats');
  U.apert = (p, el) => {
    el.style.setProperty('--p', p.toFixed(3));
    el.style.setProperty('--q', clamp(p / .5).toFixed(3));
    awEls.forEach((a) => a.classList.toggle('on', p > parseFloat(a.dataset.t)));
    if (stats) {
      const on = p > parseFloat(stats.dataset.t);
      stats.classList.toggle('on', on);
      if (on) runCounters();
    }
  };
  // Servicios (carril horizontal)
  const svcTrack = $('#svcTrack'), panels = $$('.panel'), svcMarks = $$('#svcBar span');
  const pinMQ = window.matchMedia('(min-width:1024px) and (prefers-reduced-motion:no-preference)');
  let svcOff = true;
  U.svc = (p, el) => {
    if (!pinMQ.matches) {
      if (!svcOff) { svcTrack.style.transform = ''; panels.forEach((x) => x.classList.remove('is-active')); svcOff = true; }
      return;
    }
    svcOff = false;
    const max = Math.max(0, svcTrack.scrollWidth - window.innerWidth);
    svcTrack.style.transform = `translate3d(${(-p * max).toFixed(1)}px,0,0)`;
    let best = 0, bd = 1e9;
    const mid = window.innerWidth / 2;
    panels.forEach((x, i) => {
      const r = x.getBoundingClientRect();
      const d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bd) { bd = d; best = i; }
    });
    panels.forEach((x, i) => x.classList.toggle('is-active', i === best));
    svcMarks.forEach((m, i) => m.classList.toggle('on', i <= best));
  };
  // Método (ruta que se dibuja)
  const route = $('#route'), routeP = $('#routeP'), routeBg = $('.route__bg'), routeDot = $('#routeDot'), steps = $$('.step');
  let routeLen = 1;
  function buildRoute() {
    if (!route || !routeP) return;
    const w = 56, h = Math.max(300, route.offsetHeight);
    const svg = routeP.ownerSVGElement;
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.removeAttribute('preserveAspectRatio');
    [routeP, routeBg].forEach((p) => p.removeAttribute('vector-effect'));
    const n = Math.max(2, Math.round(h / 300)), seg = h / n;
    let d = `M${w / 2} 0`;
    for (let i = 0; i < n; i++) {
      const y0 = i * seg, a = i % 2 ? -20 : 20;
      d += ` C${w / 2 + a} ${(y0 + seg * .33).toFixed(1)} ${w / 2 - a} ${(y0 + seg * .66).toFixed(1)} ${w / 2} ${((i + 1) * seg).toFixed(1)}`;
    }
    routeP.setAttribute('d', d); routeBg.setAttribute('d', d);
    routeLen = routeP.getTotalLength() || 1;
  }
  U.metodo = (p) => {
    routeP.style.strokeDashoffset = (1 - p).toFixed(4);
    const pt = routeP.getPointAtLength(routeLen * p);
    routeDot.style.left = pt.x + 'px';
    routeDot.style.top = pt.y + 'px';
    steps.forEach((s) => s.classList.toggle('on', s.offsetTop + s.offsetHeight * .35 <= pt.y + 20 || p >= .995));
  };
  // Viaje (pasaporte 3D)
  const book = $('#book'), cover = $('#cover'), pstamp = $('#pstamp'), chks = $$('.chk li');
  U.viaje = (p) => {
    const k = clamp(p / .5);
    cover.style.setProperty('--cp', k.toFixed(3));
    book.style.setProperty('--bp', k.toFixed(3));
    chks.forEach((li) => li.classList.toggle('on', p > parseFloat(li.dataset.s)));
    pstamp.classList.toggle('on', p > .9);
  };
  // Relleno ANGON
  const giant = $('.giant');
  U.fill = (p, el) => {
    const r = giant.getBoundingClientRect();
    const k = clamp((window.innerHeight * .95 - r.top) / (window.innerHeight * .6));
    el.style.setProperty('--fill', (k * 100).toFixed(1) + '%');
  };

  function staticApply() {
    words.forEach((w) => w.classList.add('on'));
    awEls.forEach((a) => a.classList.add('on'));
    if (stats) stats.classList.add('on');
    steps.forEach((s) => s.classList.add('on'));
    if (routeP) { routeP.style.strokeDashoffset = 0; }
    if (book) { cover.style.setProperty('--cp', 1); book.style.setProperty('--bp', 1); chks.forEach((l) => l.classList.add('on')); pstamp.classList.add('on'); }
    if (routeDot) routeDot.style.display = 'none';
  }

  function frame() {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight;
    // progreso global
    const max = document.documentElement.scrollHeight - vh;
    if (progress) progress.style.setProperty('--prog', max > 0 ? clamp(y / max).toFixed(4) : 0);
    // header
    if (hdr && !body.classList.contains('menu-open')) {
      hdr.classList.toggle('hide', y > 240 && y > lastY + 2);
      if (y < lastY - 2 || y <= 240) hdr.classList.remove('hide');
    }
    lastY = y;
    if (hdr) {
      const dark = darkSecs.some((s) => { const r = s.getBoundingClientRect(); return r.top <= 56 && r.bottom > 56; });
      hdr.classList.toggle('is-light', !dark);
    }
    // scrubs
    if (!reduce) {
      scrubs.forEach((s) => {
        const r = s.el.getBoundingClientRect();
        let p;
        if (s.kind === 'metodo') p = clamp((vh * .6 - r.top) / r.height);
        else if (s.kind === 'fill') p = 0;
        else p = clamp(-r.top / Math.max(1, r.height - vh));
        const far = r.bottom < -300 || r.top > vh + 300;
        if (far && s.last >= 0 && (s.kind !== 'fill')) { if (s.last === p) return; }
        if (s.kind === 'fill' && far) return;
        if (s.last === p && !far && s.kind !== 'fill') return;
        s.last = p;
        U[s.kind] && U[s.kind](p, s.el);
      });
    } else {
      const sec = $('#contacto'); if (sec) U.fill(0, sec);
    }
    // parallax
    if (!reduce) parallax.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      const off = (r.top + r.height / 2 - vh / 2) * parseFloat(el.dataset.parallax);
      const tgt = el.querySelector('img') || el;
      tgt.style.transform = `translate3d(0,${off.toFixed(1)}px,0)`;
    });
    // rail
    let act = 0;
    railItems.forEach((it, i) => { const r = it.el.getBoundingClientRect(); if (r.top <= vh * .4) act = i; });
    railItems.forEach((it, i) => it.btn.classList.toggle('act', i === act));
    // respaldo de revelado por geometría
    geoReveal();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  /* ---------- Su caso (pestañas con giro 3D y avance automático) ---------- */
  function initCases() {
    const box = $('#cases');
    if (!box) return;
    const tabs = $$('.tab', box), pans = $$('.cpanel', box);
    let cur = 0, manual = reduce;
    if (manual) box.classList.add('manual');
    function go(i) {
      tabs.forEach((t, k) => {
        const on = k === i;
        t.classList.remove('is-active');
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      void box.offsetWidth;
      tabs[i].classList.add('is-active');
      pans.forEach((p, k) => { p.hidden = k !== i; p.classList.toggle('is-active', k === i); });
      if (i !== cur && !reduce && pans[i].animate) {
        pans[i].animate([{ transform: 'rotateY(90deg)', opacity: 0 }, { transform: 'rotateY(0deg)', opacity: 1 }], { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)' });
      }
      cur = i;
      if (window.innerWidth < 1024) tabs[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
    const user = () => { manual = true; box.classList.add('manual'); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { user(); go(i); });
      t.addEventListener('keydown', (e) => {
        let n = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + tabs.length) % tabs.length;
        if (n !== null) { e.preventDefault(); user(); go(n); tabs[n].focus(); }
      });
    });
    box.addEventListener('animationend', (e) => {
      if (e.animationName === 'tabfill' && !manual) go((cur + 1) % tabs.length);
    });
  }

  /* ---------- Retiro: control deslizante sobre la curva ---------- */
  function initRetiro() {
    const curve = $('#curve'), mk = $('#mk'), rng = $('#rng');
    if (!curve || !mk || !rng) return;
    const L = curve.getTotalLength();
    const data = [
      ['Hoy', 'Platicamos y entendemos dónde está usted.'],
      ['Revisión de semanas cotizadas', 'Revisamos su historial para saber con qué cuenta.'],
      ['Tipo de pensión', 'Le explicamos qué tipo de pensión le corresponde.'],
      ['Trámite', 'Le acompañamos paso a paso en la gestión.'],
      ['Retiro', 'Llega con todo en orden y sin sobresaltos.']
    ];
    const set = (i) => {
      const pt = curve.getPointAtLength(L * i / 4);
      mk.style.cx = pt.x + 'px'; mk.style.cy = pt.y + 'px';
      mk.setAttribute('cx', pt.x); mk.setAttribute('cy', pt.y);
      $('#rT').textContent = data[i][0];
      $('#rD').textContent = data[i][1];
    };
    rng.addEventListener('input', () => set(parseInt(rng.value, 10)));
    set(0);
  }

  /* ---------- Comparador arrastrable ---------- */
  function initCmp() {
    const c = $('#cmp'), h = $('#cmpH');
    if (!c || !h) return;
    let cut = 50, auto = !reduce, drag = false, vis = false, t0 = performance.now();
    const set = (v) => { cut = clamp(v, 4, 96); c.style.setProperty('--cut', cut.toFixed(2) + '%'); h.setAttribute('aria-valuenow', String(Math.round(100 - cut))); };
    const stopAuto = () => { auto = false; };
    (function loop(now) {
      if (auto && vis) set(50 + Math.sin((now - t0) / 7000 * Math.PI * 2) * 30);
      requestAnimationFrame(loop);
    })(t0);
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => { vis = e.isIntersecting; }), { threshold: .1 }).observe(c);
    else vis = true;
    const move = (e) => { const r = c.getBoundingClientRect(); set(100 - ((e.clientX - r.left) / r.width) * 100); };
    c.addEventListener('pointerdown', (e) => { stopAuto(); drag = true; try { c.setPointerCapture(e.pointerId); } catch (_) {} move(e); });
    c.addEventListener('pointermove', (e) => { if (drag) move(e); });
    const end = () => { drag = false; };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    h.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { stopAuto(); set(cut + 5); e.preventDefault(); }
      if (e.key === 'ArrowRight') { stopAuto(); set(cut - 5); e.preventDefault(); }
      if (e.key === 'Home') { stopAuto(); set(96); e.preventDefault(); }
      if (e.key === 'End') { stopAuto(); set(4); e.preventDefault(); }
    });
    set(50);
  }

  /* ---------- Bento ---------- */
  function initBento() {
    $$('.tile').forEach((t) => {
      t.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = t.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        t.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        t.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (!reduce) { t.style.setProperty('--tx', ((x - .5) * 6).toFixed(2) + 'deg'); t.style.setProperty('--ty', (-(y - .5) * 6).toFixed(2) + 'deg'); }
      });
      t.addEventListener('pointerleave', () => { t.style.setProperty('--tx', '0deg'); t.style.setProperty('--ty', '0deg'); });
    });
    // chat
    const chat = $('#chat'), typing = $('#typing');
    if (chat && !reduce) {
      const msgs = [['me', 'Hola, necesito ayuda con mi declaración'], ['us', 'Claro, cuéntenos su caso'], ['us', 'Aquí tiene su lista de documentos']];
      const add = (m) => { const p = document.createElement('p'); p.className = 'm m--' + m[0]; p.textContent = m[1]; chat.appendChild(p); };
      const loop = () => {
        chat.innerHTML = '';
        let i = 0;
        (function next() {
          if (i >= msgs.length) { setTimeout(loop, 3200); return; }
          const m = msgs[i];
          if (m[0] === 'us') { typing.classList.add('on'); setTimeout(() => { typing.classList.remove('on'); add(m); i++; next(); }, 1100); }
          else { add(m); i++; setTimeout(next, 900); }
        })();
      };
      let started = false;
      const go = () => { if (!started) { started = true; loop(); } };
      if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { go(); o.disconnect(); } }), { threshold: .2 }).observe(chat);
      else go();
    }
    // lenguaje humano
    const sw = $('#swap');
    if (sw && !reduce) {
      const pairs = [['CFDI', 'su factura'], ['ISR', 'su impuesto sobre la renta'], ['Erogación', 'un gasto']];
      let i = 0;
      setInterval(() => {
        sw.classList.add('fade');
        setTimeout(() => { i = (i + 1) % pairs.length; $('.swap__a', sw).textContent = pairs[i][0]; $('.swap__b', sw).textContent = pairs[i][1]; sw.classList.remove('fade'); }, 350);
      }, 2500);
    }
    // dial 24 h
    const needle = $('#needle'), status = $('#status');
    if (needle && status) {
      const upd = () => {
        let parts;
        try {
          parts = new Intl.DateTimeFormat('en-US', { timeZone: TIMEZONE, weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
        } catch (_) { parts = new Intl.DateTimeFormat('en-US', { weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()); }
        const g = (t) => (parts.find((p) => p.type === t) || {}).value;
        const hr = parseInt(g('hour'), 10) % 24, mi = parseInt(g('minute'), 10), wd = g('weekday');
        needle.setAttribute('transform', `rotate(${((hr + mi / 60) / 24 * 360).toFixed(1)} 60 60)`);
        const open = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(wd) && hr >= 9 && hr < 18;
        status.classList.toggle('off', !open);
        $('span', status).textContent = open ? 'En línea ahora' : 'Fuera de horario: le respondemos el próximo día hábil a las 9:00';
      };
      upd();
      setInterval(upd, 60000);
    }
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    const acc = $('#acc');
    if (!acc) return;
    $$('button', acc).forEach((b) => b.addEventListener('click', () => {
      const open = b.getAttribute('aria-expanded') === 'true';
      $$('button', acc).forEach((o) => { o.setAttribute('aria-expanded', 'false'); document.getElementById(o.getAttribute('aria-controls')).classList.remove('open'); });
      if (!open) { b.setAttribute('aria-expanded', 'true'); document.getElementById(b.getAttribute('aria-controls')).classList.add('open'); }
    }));
  }

  /* ---------- Formulario → WhatsApp ---------- */
  function initForm() {
    const f = $('#form');
    if (!f) return;
    const err = $('#formErr');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const nombre = f.nombre.value.trim();
      if (!nombre) { err.textContent = 'Por favor escriba su nombre para poder saludarle.'; f.nombre.focus(); return; }
      err.textContent = '';
      const servs = $$('input[name=serv]:checked', f).map((i) => i.value);
      const msg = f.msg.value.trim();
      const txt = `Hola, soy ${nombre}. Me interesa: ${servs.length ? servs.join(', ') : 'conocer sus servicios'}. ${msg ? msg.replace(/[.\s]+$/, '') + '. ' : ''}Los vi en la página de Angon y asociados.`;
      const win = window.open(waHref(txt), '_blank', 'noopener');
      if (!win) window.location.href = waHref(txt);
    });
    f.nombre.addEventListener('input', () => { if (f.nombre.value.trim()) err.textContent = ''; });
    const glow = $('#glow'), sec = $('#contacto');
    if (glow && fine) sec.addEventListener('pointermove', (e) => {
      const r = sec.getBoundingClientRect();
      glow.style.setProperty('--gx', (e.clientX - r.left) + 'px');
      glow.style.setProperty('--gy', (e.clientY - r.top) + 'px');
    });
    const top = $('#toTop');
    if (top) top.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
  }

  /* ---------- Arranque ---------- */
  function boot() {
    initWA();
    splitH1();
    runLoader();
    initTicker();
    initReveal();
    initHero();
    initFx();
    initMenu();
    initCursor();
    initRail();
    initCases();
    initRetiro();
    initCmp();
    initBento();
    initFaq();
    initForm();
    buildRoute();
    if (reduce) staticApply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', () => { buildRoute(); scrubs.forEach((s) => { s.last = -1; }); onScroll(); });
    window.addEventListener('load', () => { buildRoute(); onScroll(); });
    frame();
    setTimeout(() => { buildRoute(); onScroll(); }, 2000);
  }
  try { boot(); } catch (err) {
    // Si algo falla, el contenido nunca debe quedar oculto
    console.error(err);
    body.classList.add('is-ready');
    revealEls.forEach((el) => el.classList.add('in'));
    const L = $('#loader'); if (L) L.style.display = 'none';
  }
})();
