/* 方案 B · 纸本杂志 — 渐进增强脚本
   全部内容由 HTML/CSS 呈现；本脚本只做阅读进度、章节高亮与入场动画。
   禁用 JS 或脚本异常时内容依然完整可见。 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 顶部阅读进度 ---- */
  var progress = document.querySelector('.scroll-progress');
  if (progress) {
    var raf = 0;
    var syncProgress = function () {
      raf = 0;
      var max = root.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      progress.style.transform = 'scaleX(' + ratio + ')';
    };
    var queueProgress = function () {
      if (!raf) {
        raf = window.requestAnimationFrame(syncProgress);
      }
    };
    syncProgress();
    window.addEventListener('scroll', queueProgress, { passive: true });
    window.addEventListener('resize', queueProgress);
  }

  /* ---- 当前章节导航高亮 ---- */
  var navLinks = Array.prototype.slice.call(
    document.querySelectorAll('.nav ul a[href^="#"]')
  );
  if (navLinks.length && 'IntersectionObserver' in window) {
    var linkBySection = new Map();
    navLinks.forEach(function (link) {
      var selector = link.getAttribute('href');
      var section = selector && selector.length > 1 ? document.querySelector(selector) : null;
      if (section) {
        linkBySection.set(section, link);
      }
    });

    if (linkBySection.size) {
      var navObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            navLinks.forEach(function (link) {
              link.removeAttribute('aria-current');
            });
            var active = linkBySection.get(entry.target);
            if (active) {
              active.setAttribute('aria-current', 'true');
            }
          });
        },
        { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
      );
      linkBySection.forEach(function (_link, section) {
        navObserver.observe(section);
      });
    }
  }

  /* ---- 滚动入场 ---- */
  var targets = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (!targets.length) return;

  window.__revealReady = true;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    targets.forEach(function (el) {
      el.classList.add('is-in');
    });
    return;
  }

  try {
    root.classList.add('reveal-armed');

    var viewportHeight = window.innerHeight || root.clientHeight || 800;
    var pending = [];

    targets.forEach(function (el, index) {
      // 首屏内元素直接显示，避免入场闪烁
      if (el.getBoundingClientRect().top < viewportHeight * 0.92) {
        el.classList.add('is-in');
      } else {
        el.style.setProperty('--reveal-delay', (index % 3) * 70 + 'ms');
        pending.push(el);
      }
    });

    if (pending.length) {
      var revealObserver = new IntersectionObserver(
        function (entries, observer) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-in');
            observer.unobserve(entry.target);
          });
        },
        { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
      );
      pending.forEach(function (el) {
        revealObserver.observe(el);
      });
    }
  } catch (err) {
    root.classList.remove('reveal-armed');
    targets.forEach(function (el) {
      el.classList.add('is-in');
    });
  }
})();
