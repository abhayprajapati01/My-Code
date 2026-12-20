// Portfolio motion layer: entrance, page-switch stagger, scroll reveal,
// skill-bar fill, nav indicator, card spotlight and project tilt.
// Progressive enhancement only: the page works the same without it.
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.body.classList.add('m-ready');

  // stagger indexes for sidebar items
  document.querySelectorAll('.sidebar .contact-item, .sidebar .social-item').forEach(function (el, i) {
    el.style.setProperty('--i', i);
  });

  if (reduce) return;

  /* ---------- scroll reveal ---------- */
  var groups = ['.service-item', '.testimonials-item', '.clients-item', '.timeline-item',
    '.skills-item', '.project-item', '.contact-item', '.quick-contact-item', '.content-card'];
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      el.classList.add('m-in');
      if (el.classList.contains('skills-item')) fillSkill(el);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  function prepReveal(root) {
    groups.forEach(function (sel) {
      var items = root.querySelectorAll(sel);
      items.forEach(function (el, i) {
        if (el.closest('.sidebar')) return;
        el.classList.remove('m-in');
        el.classList.add('m-reveal');
        el.style.setProperty('--i', i % 6);
        io.observe(el);
      });
    });
  }

  /* ---------- skill bars: fill from 0 and count up ---------- */
  var skillTargets = new WeakMap();
  document.querySelectorAll('.skill-progress-fill').forEach(function (f) {
    skillTargets.set(f, f.style.width);
    f.style.width = '0';
  });
  function fillSkill(item) {
    var fill = item.querySelector('.skill-progress-fill');
    var data = item.querySelector('data');
    if (!fill) return;
    fill.style.width = '0';
    requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = skillTargets.get(fill) || '0'; }); });
    if (!data) return;
    var target = parseInt(data.value, 10) || 0, start = null;
    item.classList.add('m-counting');
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / 1200, 1);
      data.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + '%';
      if (p < 1) requestAnimationFrame(step); else item.classList.remove('m-counting');
    }
    requestAnimationFrame(step);
  }

  /* ---------- page switch stagger ---------- */
  function enter(article) {
    Array.prototype.forEach.call(article.children, function (c, i) { c.style.setProperty('--i', i); });
    article.classList.remove('m-enter');
    void article.offsetWidth; // restart animation
    article.classList.add('m-enter');
    prepReveal(article);
  }
  var pages = document.querySelectorAll('[data-page]');
  var current = document.querySelector('article.active');
  if (current) enter(current);
  new MutationObserver(function () {
    var active = document.querySelector('article.active');
    if (active && active !== current) { current = active; enter(active); moveIndicator(); }
  }).observe(document.querySelector('.main-content') || document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });

  /* ---------- nav indicator ---------- */
  var list = document.querySelector('.navbar-list');
  var ind = null;
  if (list) { ind = document.createElement('span'); ind.className = 'm-nav-ind'; ind.setAttribute('aria-hidden', 'true'); list.appendChild(ind); }
  function moveIndicator() {
    if (!ind) return;
    var a = list.querySelector('.navbar-link.active');
    if (!a) { ind.style.width = '0'; return; }
    var lr = list.getBoundingClientRect(), r = a.getBoundingClientRect();
    var w = r.width * 0.5;
    ind.style.width = w + 'px';
    ind.style.transform = 'translateX(' + (r.left - lr.left + (r.width - w) / 2) + 'px)';
  }
  window.addEventListener('resize', moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);
  setTimeout(moveIndicator, 300);

  if (!finePointer) return;

  /* ---------- card spotlight ---------- */
  document.querySelectorAll('.service-item, .content-card, .project-item > a, .quick-contact-item').forEach(function (el) {
    el.classList.add('m-spot');
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- project tilt ---------- */
  document.querySelectorAll('.project-item > a').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = 'perspective(700px) rotateX(' + (-y * 7) + 'deg) rotateY(' + (x * 9) + 'deg) translateY(-4px)';
    });
    card.addEventListener('pointerleave', function () { card.style.transform = ''; });
  });
})();
