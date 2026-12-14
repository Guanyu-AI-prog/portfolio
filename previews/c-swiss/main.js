/* =============================================================
   方案 C · 瑞士构成 — 少量原生 JS
   1) 滚动揭示（IntersectionObserver，带失效兜底；禁用 JS 时内容默认可见）
   2) 顶栏当前区块高亮
   全部为渐进增强，不依赖 JS 即完整可读。
   ============================================================= */
(function () {
  'use strict';

  // 让 <head> 里的兜底定时器知道脚本已就绪
  window.__revealReady = true;

  var root = document.documentElement;
  if (!root.classList.contains('js')) return;

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nodes = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  function showAll() {
    nodes.forEach(function (node) {
      node.style.transitionDelay = '';
      node.classList.add('in');
    });
  }

  if (reduce || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry, i) {
        if (!entry.isIntersecting) return;
        // 同一批出现的元素做轻微错峰，避免整屏同时淡入
        entry.target.style.transitionDelay = Math.min(i * 70, 280) + 'ms';
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    nodes.forEach(function (node) { io.observe(node); });

    // 兜底：3 秒内一个都没揭示出来（观察器失效 / 极端视口），直接全部显示
    window.setTimeout(function () {
      if (!document.querySelector('.reveal.in')) showAll();
    }, 3000);
  }

  /* ---------- 顶栏当前区块高亮 ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.topnav a[href^="#"]'));
  var targets = navLinks.map(function (link) {
    var id = link.getAttribute('href').slice(1);
    return { link: link, section: document.getElementById(id) };
  }).filter(function (target) {
    return target.section;
  });

  if (!targets.length) return;

  var ticking = false;

  function sync() {
    var current = null;
    for (var i = 0; i < targets.length; i++) {
      if (targets[i].section.getBoundingClientRect().top <= 140) current = targets[i];
    }
    targets.forEach(function (target) {
      var on = target === current;
      target.link.classList.toggle('is-current', on);
      if (on) target.link.setAttribute('aria-current', 'true');
      else target.link.removeAttribute('aria-current');
    });
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(sync);
  }, { passive: true });
  window.addEventListener('resize', sync);
  sync();
}());
