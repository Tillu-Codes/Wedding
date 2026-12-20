/* ═══════════════════════════════════════════════════════
   AARAV & DIYA · WEDDING INVITATION — interactions
   ═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ─────────────────────────────────────────────
     1 · PRELOADER
     ───────────────────────────────────────────── */
  var preloader = $('#preloader');
  var preNum = $('#preNum');
  var loaded = false;

  function finishLoad() {
    if (loaded) return;
    loaded = true;
    if (preNum) preNum.textContent = '100';
    document.body.classList.remove('locked');
    setTimeout(function () {
      preloader.classList.add('done');
      heroIntro();
      setTimeout(function () { preloader.remove(); }, 1000);
    }, 350);
  }

  document.body.classList.add('locked');
  var pct = 0;
  var tick = setInterval(function () {
    pct += Math.random() * 16 + 6;
    if (pct >= 96) { pct = 96; clearInterval(tick); }
    if (preNum) preNum.textContent = Math.floor(pct);
  }, 130);

  window.addEventListener('load', function () {
    clearInterval(tick);
    setTimeout(finishLoad, 250);
  });
  /* hard fallback so the site never hangs behind the loader */
  setTimeout(function () { clearInterval(tick); finishLoad(); }, 6000);

  /* ─────────────────────────────────────────────
     2 · HERO INTRO (GSAP)
     ───────────────────────────────────────────── */
  function heroIntro() {
    var items = $$('[data-hero]');
    if (!items.length) return;

    function showAll() {
      items.forEach(function (el) { el.style.opacity = '1'; el.style.transform = 'none'; });
    }

    if (typeof gsap === 'undefined' || reduced) { showAll(); return; }

    gsap.fromTo(items,
      { opacity: 0, y: 44 },
      { opacity: 1, y: 0, duration: 1.25, ease: 'power3.out', stagger: 0.14, delay: 0.2 }
    );
    gsap.from('.hero-frame', { opacity: 0, scale: 1.03, duration: 1.6, ease: 'power2.out' });
    gsap.from('.scroll-cue', { opacity: 0, y: -14, duration: 1, delay: 1.4 });

    /* Safety net: if the tween never ticks (slow ticker, throttled tab,
       CDN hiccup), kill it and force the hero content visible so it can
       never stay blank. */
    setTimeout(function () {
      var stuck = items.filter(function (el) {
        return parseFloat(window.getComputedStyle(el).opacity) < 0.95;
      });
      if (!stuck.length) return;
      if (typeof gsap !== 'undefined') gsap.killTweensOf(stuck);
      stuck.forEach(function (el) {
        el.style.opacity = '1';
        el.style.transform = 'none';
      });
    }, 4500);
  }

  /* ─────────────────────────────────────────────
     3 · CUSTOM CURSOR
     ───────────────────────────────────────────── */
  if (fine && !reduced) {
    var cur = $('.cursor'), dot = $('.cursor-dot');
    var cx = 0, cy = 0, tx = 0, ty = 0;
    document.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px) translate(-50%,-50%)';
    }, { passive: true });
    (function follow() {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
      requestAnimationFrame(follow);
    })();
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest('a,button,input,select,textarea,.gal-item,label')) cur.classList.add('hot');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest('a,button,input,select,textarea,.gal-item,label')) cur.classList.remove('hot');
    });
  } else {
    var c1 = $('.cursor'), c2 = $('.cursor-dot');
    if (c1) c1.remove();
    if (c2) c2.remove();
  }

  /* ─────────────────────────────────────────────
     4 · NAV — scrolled state, active link, burger
     ───────────────────────────────────────────── */
  var nav = $('#nav');
  var progress = $('.progress i');

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    nav.classList.toggle('scrolled', y > 60);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (h > 0 ? Math.min(y / h, 1) : 0) + ')';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var burger = $('#burger'), menu = $('#mobileMenu');
  function closeMenu() {
    burger.classList.remove('open'); menu.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('locked');
  }
  burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('locked', open);
  });
  $$('#mobileMenu a').forEach(function (a) { a.addEventListener('click', closeMenu); });

  /* active section highlight */
  var navLinks = $$('.nav-links a[href^="#"]');
  if ('IntersectionObserver' in window) {
    var secObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['invitation', 'couple', 'story', 'events', 'gallery', 'venue', 'rsvp'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) secObs.observe(el);
    });
  }

  /* ─────────────────────────────────────────────
     5 · SCROLL REVEALS + PARALLAX (GSAP ScrollTrigger)
     ───────────────────────────────────────────── */
  if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && !reduced) {
    gsap.registerPlugin(ScrollTrigger);

    $$('[data-reveal]').forEach(function (el, i) {
      ScrollTrigger.create({
        trigger: el,
        start: 'top 88%',
        once: true,
        onEnter: function () {
          setTimeout(function () { el.classList.add('is-in'); }, (i % 3) * 60);
        }
      });
    });

    /* Safety net: never leave content hidden if the ticker stalls */
    setTimeout(function () {
      $$('[data-reveal]').forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in');
      });
    }, 5000);

    $$('[data-parallax]').forEach(function (wrap) {
      var img = wrap.querySelector('img');
      if (!img) return;
      var amt = parseFloat(wrap.getAttribute('data-parallax')) || 0.2;
      gsap.fromTo(img,
        { yPercent: -amt * 50 },
        {
          yPercent: amt * 50, ease: 'none',
          scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
    });

    /* section titles drift slightly */
    $$('.sect-title').forEach(function (t) {
      gsap.from(t, {
        y: 34, opacity: 0, duration: 1.1, ease: 'power3.out',
        scrollTrigger: { trigger: t, start: 'top 90%', once: true }
      });
    });
  } else {
    $$('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ─────────────────────────────────────────────
     6 · COUNTDOWN
     ───────────────────────────────────────────── */
  var target = new Date('2026-12-12T18:00:00+05:30').getTime();
  var elD = $('#cdD'), elH = $('#cdH'), elM = $('#cdM'), elS = $('#cdS');
  var lastD = null;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function drawCountdown() {
    var diff = target - Date.now();
    if (diff < 0) diff = 0;
    var d = Math.floor(diff / 864e5);
    var h = Math.floor(diff % 864e5 / 36e5);
    var m = Math.floor(diff % 36e5 / 6e4);
    var s = Math.floor(diff % 6e4 / 1e3);

    elD.textContent = pad(d); elH.textContent = pad(h);
    elM.textContent = pad(m); elS.textContent = pad(s);

    if (lastD !== null && d !== lastD && typeof gsap !== 'undefined' && !reduced) {
      gsap.fromTo(elD, { scale: 1.18, color: '#fff6dd' }, { scale: 1, color: '', duration: .7, ease: 'back.out(3)' });
    }
    lastD = d;
  }
  if (elD) { drawCountdown(); setInterval(drawCountdown, 1000); }

  /* ─────────────────────────────────────────────
     7 · ENVELOPE SEAL
     ───────────────────────────────────────────── */
  var envelope = $('#envelope'), sealBtn = $('#sealBtn');
  if (sealBtn) {
    sealBtn.addEventListener('click', function () {
      envelope.classList.add('open');
      if (typeof gsap !== 'undefined' && !reduced) {
        gsap.fromTo('.env-card > *',
          { opacity: 0, y: 26 },
          { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .07, delay: .55 });
        gsap.fromTo(envelope, { rotateX: 6 }, { rotateX: 0, duration: 1.2, ease: 'power2.out' });
      }
      setTimeout(function () {
        var hint = $('#envHint');
        if (hint) hint.textContent = 'Scroll on for the celebrations';
      }, 1400);
    });
    /* allow re-seal */
    envelope.addEventListener('click', function (e) {
      if (envelope.classList.contains('open') && !e.target.closest('.seal')) {
        envelope.classList.remove('open');
        $('#envHint').textContent = 'Tap the seal to unseal';
      }
    });
  }

  /* ─────────────────────────────────────────────
     8 · EVENT CARD 3D TILT
     ───────────────────────────────────────────── */
  if (fine && !reduced) {
    $$('[data-tilt]').forEach(function (card) {
      var rx = 0, ry = 0;
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        ry = px * 14; rx = -py * 12;
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-6px)';
      });
      card.addEventListener('mouseleave', function () {
        card.style.transition = 'transform .7s cubic-bezier(.22,1,.36,1)';
        card.style.transform = '';
        setTimeout(function () { card.style.transition = ''; }, 720);
      });
      card.addEventListener('mouseenter', function () { card.style.transition = ''; });
    });
  }

  /* ─────────────────────────────────────────────
     9 · GALLERY — captions + lightbox
     ───────────────────────────────────────────── */
  var items = $$('.gal-item');
  items.forEach(function (fig) {
    var cap = document.createElement('span');
    cap.className = 'cap';
    cap.textContent = fig.getAttribute('data-cap') || '';
    fig.appendChild(cap);
  });

  var lb = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap');
  var idx = 0;

  function openLb(i) {
    idx = (i + items.length) % items.length;
    var img = items[idx].querySelector('img');
    lbImg.src = img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = items[idx].getAttribute('data-cap') || '';
    lb.hidden = false;
    requestAnimationFrame(function () { lb.classList.add('show'); });
    document.body.classList.add('locked');
    $('#lbClose').focus();
  }
  function closeLb() {
    lb.classList.remove('show');
    document.body.classList.remove('locked');
    setTimeout(function () { lb.hidden = true; }, 420);
  }
  items.forEach(function (fig, i) {
    fig.addEventListener('click', function () { openLb(i); });
    fig.setAttribute('tabindex', '0');
    fig.setAttribute('role', 'button');
    fig.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(i); }
    });
  });
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', function () { openLb(idx - 1); });
  $('#lbNext').addEventListener('click', function () { openLb(idx + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') openLb(idx - 1);
    if (e.key === 'ArrowRight') openLb(idx + 1);
  });

  /* ─────────────────────────────────────────────
     10 · RSVP FORM
     ───────────────────────────────────────────── */
  var form = $('#rsvpForm'), success = $('#rsvpSuccess'), err = $('#formErr');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.textContent = '';
      $$('.field', form).forEach(function (f) { f.classList.remove('invalid'); });

      var name = $('#fName'), email = $('#fEmail');
      var ok = true;
      if (!name.value.trim()) { name.closest('.field').classList.add('invalid'); ok = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())) { email.closest('.field').classList.add('invalid'); ok = false; }
      if (!ok) {
        err.textContent = 'Please share your name and a valid email with us.';
        if (typeof gsap !== 'undefined') gsap.fromTo(form, { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1,0.35)' });
        return;
      }

      var attending = form.querySelector('input[name="attend"]:checked').value;
      var msg = $('#successMsg');
      msg.textContent = attending === 'yes'
        ? 'Thank you, ' + name.value.trim().split(' ')[0] + '. Your seat is reserved — we can’t wait to celebrate with you.'
        : 'Thank you, ' + name.value.trim().split(' ')[0] + '. You’ll be with us in spirit — we’ll miss you dearly.';

      /* persist locally so refresh keeps the response */
      try {
        localStorage.setItem('rsvpAaravDiya', JSON.stringify({
          name: name.value, email: email.value, attending: attending, at: Date.now()
        }));
      } catch (err2) { /* storage unavailable — non-fatal */ }

      form.hidden = true;
      success.hidden = false;
      if (typeof gsap !== 'undefined' && !reduced) {
        gsap.from(success, { opacity: 0, y: 26, duration: .8, ease: 'power3.out' });
      }
    });

    $('#editRsvp').addEventListener('click', function () {
      success.hidden = true;
      form.hidden = false;
      $('#fName').focus();
    });
  }

  /* ─────────────────────────────────────────────
     11 · SMOOTH ANCHOR OFFSET (fixed nav)
     ───────────────────────────────────────────── */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var top = el.getBoundingClientRect().top + window.scrollY - (id === '#hero' ? 0 : 64);
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
    });
  });

})();
