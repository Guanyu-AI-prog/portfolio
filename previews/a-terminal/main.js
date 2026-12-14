/* ==========================================================================
   方案 A · 终端控制台 — progressive enhancement only.
   禁用 JS 时：所有文案、数字、链接保持可见（CSS 不会隐藏任何内容）。
   ========================================================================== */
(function () {
  'use strict';

  var reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 打印前把被打字效果临时清空的文案还原（浏览器 Ctrl+P 会触发 beforeprint）
  var restoreHeroLine = null;
  window.addEventListener('beforeprint', function () {
    if (typeof restoreHeroLine === 'function') restoreHeroLine();
  });

  /* ---------------------------------------------------------------------
     1. 首屏 tagline 打字效果
     HTML 内已写完整文案：JS 校验通过后才清空并逐字重放，任何情况下都会
     恢复完整文本；减少动效时直接跳过。
     --------------------------------------------------------------------- */
  function typeHeroLine() {
    var el = document.querySelector('.hero-line-text');
    if (!el || reduceMotion) return;

    var full = el.getAttribute('data-text') || el.textContent;
    if (!full) return;

    var sr = document.createElement('span');
    var finished = false;
    var timer = null;

    function finish() {
      if (finished) return;
      finished = true;
      if (timer) window.clearTimeout(timer);
      el.textContent = full;
      el.removeAttribute('aria-hidden');
      if (sr.parentNode) sr.parentNode.removeChild(sr);
    }

    restoreHeroLine = finish;

    // 打字期间给读屏留一份完整文案，避免读半句
    sr.className = 'sr-only';
    sr.textContent = full;
    el.setAttribute('aria-hidden', 'true');
    el.parentNode.insertBefore(sr, el);

    var i = 0;
    el.textContent = '';

    function step() {
      if (finished) return;
      i += 1;
      el.textContent = full.slice(0, i);
      if (i < full.length) {
        timer = window.setTimeout(step, 34);
      } else {
        finish();
      }
    }

    timer = window.setTimeout(step, 420);

    // 兜底：无论宽度/异常，最多 full.length*34 + 1500ms 后直接还原
    window.setTimeout(finish, full.length * 34 + 1500);
  }

  /* ---------------------------------------------------------------------
     2. 滚动显示（仅在允许动效时启用隐藏状态）
     CSS 中的隐藏规则写在 prefers-reduced-motion: no-preference 里，
     因此这里只是加上 .in。
     --------------------------------------------------------------------- */
  function initReveal() {
    var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!items.length) {
      window.__revealReady = true;
      return;
    }

    function revealAll() {
      items.forEach(function (el) {
        el.classList.add('in');
      });
    }

    window.__revealReady = true;

    if (reduceMotion || typeof IntersectionObserver !== 'function') {
      revealAll();
      return;
    }

    try {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('in');
              io.unobserve(entry.target);
            }
          });
        },
        { rootMargin: '0px', threshold: 0 }
      );

      items.forEach(function (el) {
        io.observe(el);
      });
    } catch (err) {
      revealAll();
    }
  }

  /* ---------------------------------------------------------------------
     3. 导航高亮当前区块（纯视觉，可省略）
     --------------------------------------------------------------------- */
  function initNavHighlight() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav-list a[href^="#"]'));
    if (!links.length || typeof IntersectionObserver !== 'function') return;

    var map = {};
    var ids = [];
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var section = document.getElementById(id);
      if (section) {
        map[id] = a;
        ids.push(id);
      }
    });
    if (!ids.length) return;

    var ratios = {};

    try {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            ratios[entry.target.id] = entry.isIntersecting ? entry.intersectionRatio : 0;
          });

          var bestId = null;
          var bestRatio = 0;
          ids.forEach(function (id) {
            var value = ratios[id] || 0;
            if (value > bestRatio) {
              bestRatio = value;
              bestId = id;
            }
          });

          links.forEach(function (a) {
            a.removeAttribute('aria-current');
          });
          if (bestId) map[bestId].setAttribute('aria-current', 'true');
        },
        { rootMargin: '-12% 0px -55% 0px', threshold: [0, 0.15, 0.4, 0.7, 1] }
      );

      ids.forEach(function (id) {
        io.observe(document.getElementById(id));
      });
    } catch (err) {
      /* 高亮失败不影响任何内容 */
    }
  }

  /* ---------------------------------------------------------------------
     4. 联系区：复制邮箱（按钮由 JS 注入，禁用 JS 时不存在）
     --------------------------------------------------------------------- */
  function initCopyEmail() {
    if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') return;

    var rows = document.querySelectorAll('.contact-row');
    Array.prototype.forEach.call(rows, function (row) {
      var link = row.querySelector('a[href^="mailto:"]');
      if (!link) return;

      var email = link.getAttribute('href').replace(/^mailto:/, '');
      if (!email) return;

      var live = document.createElement('span');
      live.className = 'sr-only';
      live.setAttribute('role', 'status');
      live.setAttribute('aria-live', 'polite');

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.setAttribute('aria-label', '复制邮箱地址 ' + email);
      btn.textContent = '复制';

      var resetTimer = null;

      btn.addEventListener('click', function () {
        navigator.clipboard.writeText(email).then(
          function () {
            btn.textContent = '已复制';
            live.textContent = '已复制邮箱地址 ' + email;
            if (resetTimer) window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(function () {
              btn.textContent = '复制';
              live.textContent = '';
            }, 2000);
          },
          function () {
            btn.textContent = '失败';
            live.textContent = '复制失败，请手动选择邮箱地址';
            if (resetTimer) window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(function () {
              btn.textContent = '复制';
              live.textContent = '';
            }, 2000);
          }
        );
      });

      row.appendChild(btn);
      row.appendChild(live);
    });
  }

  function init() {
    initReveal();
    typeHeroLine();
    initNavHighlight();
    initCopyEmail();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
