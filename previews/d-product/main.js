/* =============================================================
   方案 D · 现代产品页
   原生 JS，仅做渐进增强：
   1. 顶栏状态与滚动定位高度
   2. 滚动渐显（禁用 JS 时内容本就可见）
   3. 首屏数字滚动（尊重 reduced-motion）
   4. 导航与项目侧栏索引的当前项高亮
   ============================================================= */
(() => {
  'use strict';

  const root = document.documentElement;
  const header = document.getElementById('siteHeader');
  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 顶栏高度（供锚点偏移与吸顶侧栏使用） ---------- */
  const syncHeaderHeight = () => {
    if (!header) return;
    const height = Math.round(header.getBoundingClientRect().height);
    if (height > 0) {
      root.style.setProperty('--header-h', `${height}px`);
    }
  };

  const syncHeaderState = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 6);
  };

  /* ---------- 滚动渐显 ---------- */
  const setupReveal = () => {
    const elements = Array.from(document.querySelectorAll('.reveal'));

    const revealAll = () => {
      elements.forEach((el) => el.classList.add('is-in'));
    };

    if (!elements.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;

          // 同组元素按顺序轻微错开，最多 210ms，避免拖沓
          const group = el.parentElement
            ? Array.from(el.parentElement.children).filter((child) =>
                child.classList.contains('reveal')
              )
            : [];
          const index = group.indexOf(el);
          const delay = index > 0 ? Math.min(index, 3) * 70 : 0;
          el.style.setProperty('--reveal-delay', `${delay}ms`);
          el.classList.add('is-in');

          observer.unobserve(el);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -7% 0px' }
    );

    elements.forEach((el) => observer.observe(el));
  };

  /* ---------- 数字滚动 ---------- */
  const setupCounters = () => {
    const counters = Array.from(document.querySelectorAll('[data-count]'));
    if (!counters.length) return;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const animate = (el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const finalText = el.textContent.trim();

      // 只对能精确回到原文的节点做动画，避免出现与原稿不一致的数字
      if (!Number.isFinite(target) || String(target) + suffix !== finalText) {
        return;
      }

      const duration = 1100;
      const start = performance.now();
      el.setAttribute('aria-label', finalText);

      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = `${Math.round(target * eased)}${suffix}`;

        if (progress < 1) {
          window.requestAnimationFrame(tick);
        } else {
          el.textContent = finalText;
          el.removeAttribute('aria-label');
        }
      };

      window.requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          animate(entry.target);
        });
      },
      { threshold: 0.45 }
    );

    counters.forEach((counter) => observer.observe(counter));
  };

  /* ---------- 当前区块 / 当前项目高亮 ---------- */
  const setupScrollSpy = () => {
    const navLinks = Array.from(
      document.querySelectorAll('.site-nav a[href^="#"]')
    );
    const railLinks = Array.from(
      document.querySelectorAll('.project-rail a[href^="#"]')
    );

    const navTargets = navLinks
      .map((link) => ({ link, section: document.getElementById(link.getAttribute('href').slice(1)) }))
      .filter((item) => item.section);
    const railTargets = railLinks
      .map((link) => ({ link, project: document.getElementById(link.getAttribute('href').slice(1)) }))
      .filter((item) => item.project);

    const update = () => {
      const headerBottom = header ? Math.max(header.getBoundingClientRect().bottom, 0) : 0;
      // 视口中部偏上的阅读焦点
      const focusY =
        headerBottom + Math.max(120, Math.min(320, window.innerHeight * 0.32));

      const atPageBottom =
        window.scrollY > 0 &&
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

      let currentSection = null;
      navTargets.forEach(({ section }) => {
        const rect = section.getBoundingClientRect();
        if (rect.top <= focusY && rect.bottom > focusY) {
          currentSection = section;
        }
      });
      // 页面触底时 CTA 区块可能到不了阅读焦点，直接高亮最后一项
      if (atPageBottom && navTargets.length) {
        currentSection = navTargets[navTargets.length - 1].section;
      }
      navTargets.forEach(({ link, section }) => {
        if (section === currentSection) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });

      let currentProject = null;
      railTargets.forEach(({ project }) => {
        const rect = project.getBoundingClientRect();
        if (rect.top <= focusY && rect.bottom > headerBottom + 40) {
          currentProject = project;
        }
      });
      railTargets.forEach(({ link, project }) => {
        if (project === currentProject) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    update();

    let ticking = false;
    const requestUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    window.addEventListener('load', requestUpdate);
  };

  /* ---------- 启动 ---------- */
  syncHeaderHeight();
  syncHeaderState();
  setupReveal();
  // 渐显逻辑已接管，取消 head 中的兜底显示计时器
  window.__schemeDReady = true;

  setupCounters();
  setupScrollSpy();

  if (header) {
    if ('ResizeObserver' in window) {
      new ResizeObserver(syncHeaderHeight).observe(header);
    } else {
      window.addEventListener('resize', syncHeaderHeight);
    }
    window.addEventListener('resize', syncHeaderHeight);
  }

  if (header) {
    let rafPending = false;
    window.addEventListener(
      'scroll',
      () => {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(() => {
          rafPending = false;
          syncHeaderState();
        });
      },
      { passive: true }
    );
  }
})();
