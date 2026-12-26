/**
 * Hotel Savoy — Site Interactions
 * Mobile menu drawer, sticky header elevation, gallery lightbox,
 * services filter tabs, placeholder link guard, and WhatsApp enquiry form.
 */
(function () {
  'use strict';

  const WHATSAPP_BASE = 'https://wa.me/919137611233';

  /* ------------------------------------------------------------
     1. Sticky Header Scroll Shadow
     ------------------------------------------------------------ */
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------ */
  const navToggle = document.querySelector('[data-nav-toggle]');
  const mobileDrawer = document.querySelector('[data-mobile-drawer]');

  if (navToggle && mobileDrawer) {
    const toggleDrawer = (forceClose) => {
      const isOpen = forceClose === true ? false : !mobileDrawer.classList.contains('is-open');
      mobileDrawer.classList.toggle('is-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    };

    navToggle.addEventListener('click', () => toggleDrawer());
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => toggleDrawer(true));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        toggleDrawer(true);
      }
    });
  }

  /* ------------------------------------------------------------
     3. Toast Feedback for Unreplaced Placeholders
     ------------------------------------------------------------ */
  let toastEl = document.querySelector('.savoy-toast');
  function showToast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'savoy-toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3600);
  }

  document.querySelectorAll('a[href*="[PHONE NUMBER]"], a[href*="[GOOGLE MAPS LINK]"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href') || '';
      if (href.includes('[PHONE NUMBER]')) {
        e.preventDefault();
        showToast('Placeholder: Replace [PHONE NUMBER] with Hotel Savoy\'s real phone number.');
      } else if (href.includes('[GOOGLE MAPS LINK]')) {
        e.preventDefault();
        showToast('Placeholder: Replace [GOOGLE MAPS LINK] with your Google Maps URL.');
      }
    });
  });

  /* ------------------------------------------------------------
     4. Gallery Lightbox (supports Prev / Next / Keyboard)
     ------------------------------------------------------------ */
  const galleryTriggers = Array.from(document.querySelectorAll('[data-lightbox-item]'));
  const lightbox = document.querySelector('[data-lightbox]');

  if (galleryTriggers.length && lightbox) {
    const lbImg = lightbox.querySelector('[data-lightbox-img]');
    const lbCaption = lightbox.querySelector('[data-lightbox-caption]');
    const btnClose = lightbox.querySelector('[data-lightbox-close]');
    const btnPrev = lightbox.querySelector('[data-lightbox-prev]');
    const btnNext = lightbox.querySelector('[data-lightbox-next]');
    let currentIndex = 0;

    const renderSlide = (index) => {
      currentIndex = (index + galleryTriggers.length) % galleryTriggers.length;
      const trigger = galleryTriggers[currentIndex];
      const img = trigger.querySelector('img');
      const caption = trigger.getAttribute('data-caption') || (img ? img.alt : '');
      lbImg.src = trigger.getAttribute('data-src') || (img ? img.src : '');
      lbImg.alt = img ? img.alt : caption;
      lbCaption.textContent = `${caption} (${currentIndex + 1} / ${galleryTriggers.length})`;
    };

    const openLightbox = (index) => {
      renderSlide(index);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      if (btnClose) btnClose.focus();
    };

    const closeLightbox = () => {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };

    galleryTriggers.forEach((btn, idx) => {
      btn.addEventListener('click', () => openLightbox(idx));
    });

    const viewAllBtn = document.querySelector('[data-open-gallery]');
    if (viewAllBtn) {
      viewAllBtn.addEventListener('click', (e) => {
        e.preventDefault();
        openLightbox(0);
      });
    }

    if (btnClose) btnClose.addEventListener('click', closeLightbox);
    if (btnPrev) btnPrev.addEventListener('click', () => renderSlide(currentIndex - 1));
    if (btnNext) btnNext.addEventListener('click', () => renderSlide(currentIndex + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') renderSlide(currentIndex - 1);
      if (e.key === 'ArrowRight') renderSlide(currentIndex + 1);
    });
  }

  /* ------------------------------------------------------------
     5. Services Category Filter Tabs
     ------------------------------------------------------------ */
  const filterTabs = document.querySelectorAll('[data-filter]');
  const serviceCards = document.querySelectorAll('[data-category]');

  if (filterTabs.length && serviceCards.length) {
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const filter = tab.getAttribute('data-filter');
        filterTabs.forEach((t) => {
          t.classList.toggle('is-active', t === tab);
          t.setAttribute('aria-pressed', String(t === tab));
        });
        serviceCards.forEach((card) => {
          const cat = card.getAttribute('data-category');
          const show = filter === 'all' || cat === filter;
          card.style.display = show ? '' : 'none';
        });
      });
    });
  }

  /* ------------------------------------------------------------
     6. Contact Page WhatsApp Enquiry Form
     ------------------------------------------------------------ */
  const waForm = document.querySelector('[data-whatsapp-form]');
  if (waForm) {
    waForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (waForm.querySelector('#enquiry-name')?.value || '').trim();
      const phone = (waForm.querySelector('#enquiry-phone')?.value || '').trim();
      const message = (waForm.querySelector('#enquiry-message')?.value || '').trim();

      if (!name || !phone || !message) {
        showToast('Please fill in your name, phone number, and message.');
        return;
      }

      const text = `Hi, I found Hotel Savoy on your website and want to know more.\nName: ${name}\nPhone: ${phone}\nEnquiry: ${message}`;
      const url = `${WHATSAPP_BASE}?text=${encodeURIComponent(text)}`;

      // Save enquiry to Admin Panel backend (non-blocking)
      try {
        fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ name, phone, message, source: 'contact-page' })
        }).catch(() => {});
      } catch (err) {}

      window.open(url, '_blank', 'noopener,noreferrer');
    });
  }

  /* ------------------------------------------------------------
     7. Dark / Light Theme Switcher (Diagonal Curtain + Studio Chime)
     ------------------------------------------------------------ */
  const themeToggle = document.querySelector('[data-theme-toggle]');
  const rootEl = document.documentElement;
  const isMenuDefaultDark = document.body.classList.contains('menu-page-theme');
  let audioCtx = null;

  function playThemeSound(toDark) {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume();
      }

      const now = audioCtx.currentTime;

      // Master warm low-pass filter so sound is velvety and never harsh
      const masterFilter = audioCtx.createBiquadFilter();
      masterFilter.type = 'lowpass';
      masterFilter.frequency.setValueAtTime(2400, now);
      masterFilter.Q.setValueAtTime(0.7, now);

      const masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.85, now);
      masterFilter.connect(masterGain);
      masterGain.connect(audioCtx.destination);

      // 1. Subtle silk curtain swish (short filtered noise)
      const bufferLen = Math.floor(audioCtx.sampleRate * 0.36);
      const noiseBuf = audioCtx.createBuffer(1, bufferLen, audioCtx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufferLen; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.5;
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = noiseBuf;

      const swishFilter = audioCtx.createBiquadFilter();
      swishFilter.type = 'bandpass';
      swishFilter.Q.setValueAtTime(1.4, now);
      swishFilter.frequency.setValueAtTime(toDark ? 950 : 520, now);
      swishFilter.frequency.exponentialRampToValueAtTime(toDark ? 360 : 1250, now + 0.34);

      const swishGain = audioCtx.createGain();
      swishGain.gain.setValueAtTime(0.0001, now);
      swishGain.gain.linearRampToValueAtTime(0.032, now + 0.08);
      swishGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

      noise.connect(swishFilter);
      swishFilter.connect(swishGain);
      swishGain.connect(masterGain);
      noise.start(now);
      noise.stop(now + 0.36);

      // 2. Luxury harmonic chime notes (arpeggiated chord)
      const notes = toDark
        ? [783.99, 659.25, 493.88, 329.63] // Evening Serenity (G5 -> E5 -> B4 -> E4)
        : [523.25, 659.25, 783.99, 1046.5]; // Sunrise Warmth (C5 -> E5 -> G5 -> C6)

      notes.forEach((freq, idx) => {
        const start = now + idx * 0.055;
        const dur = 0.42;

        const oscMain = audioCtx.createOscillator();
        const oscWarm = audioCtx.createOscillator();
        const noteGain = audioCtx.createGain();

        oscMain.type = 'sine';
        oscMain.frequency.setValueAtTime(freq, start);

        // Soft fifth/octave harmonic shimmer
        oscWarm.type = 'triangle';
        oscWarm.frequency.setValueAtTime(freq * 1.003, start);

        const warmGain = audioCtx.createGain();
        warmGain.gain.setValueAtTime(0.22, start);

        noteGain.gain.setValueAtTime(0.0001, start);
        noteGain.gain.linearRampToValueAtTime(0.075 / (1 + idx * 0.12), start + 0.018);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

        oscMain.connect(noteGain);
        oscWarm.connect(warmGain);
        warmGain.connect(noteGain);
        noteGain.connect(masterFilter);

        oscMain.start(start);
        oscWarm.start(start);
        oscMain.stop(start + dur + 0.02);
        oscWarm.stop(start + dur + 0.02);
      });
    } catch (err) {
      // Ignore audio errors when Web Audio is unavailable
    }
  }

  function spawnDiagonalCurtain(toDark) {
    const curtain = document.createElement('div');
    curtain.className = `theme-curtain-sweep ${toDark ? 'is-dark' : 'is-light'}`;
    document.body.appendChild(curtain);
    curtain.addEventListener('animationend', () => curtain.remove(), { once: true });
    setTimeout(() => {
      if (curtain.parentNode) curtain.remove();
    }, 900);
  }

  function applyTheme(theme) {
    rootEl.setAttribute('data-theme', theme);
    if (themeToggle) {
      const isDark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }

  const savedTheme = (() => {
    try {
      return localStorage.getItem('savoy-theme');
    } catch (err) {
      return null;
    }
  })();

  applyTheme(savedTheme || (isMenuDefaultDark ? 'dark' : 'light'));

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = rootEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      const toDark = next === 'dark';

      playThemeSound(toDark);

      themeToggle.classList.remove('is-switching');
      void themeToggle.offsetWidth;
      themeToggle.classList.add('is-switching');

      const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const commitTheme = () => {
        applyTheme(next);
        try {
          localStorage.setItem('savoy-theme', next);
        } catch (err) {
          // Ignore storage errors in restricted contexts
        }
      };

      if (reduceMotion) {
        commitTheme();
        return;
      }

      spawnDiagonalCurtain(toDark);

      if (typeof document.startViewTransition === 'function') {
        const transition = document.startViewTransition(() => {
          commitTheme();
        });
        transition.ready.then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                'polygon(100% 0%, 100% 0%, 100% 0%)',
                'polygon(-120% 0%, 100% 0%, 100% 220%)'
              ]
            },
            {
              duration: 680,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)'
            }
          );
        }).catch(() => {});
      } else {
        commitTheme();
      }
    });
  }

  /* ------------------------------------------------------------
     8. Instant Page Prefetching & Smooth Navigation Feedback
     ------------------------------------------------------------ */
  (function initFastNavigation() {
    const prefetched = new Set();

    function canPrefetch(anchor) {
      if (!anchor || !anchor.href) return false;
      const raw = (anchor.getAttribute('href') || '').trim();
      if (!raw || raw.startsWith('#') || raw.startsWith('tel:') || raw.startsWith('mailto:') || raw.startsWith('javascript:')) {
        return false;
      }
      if ((anchor.getAttribute('target') || '').toLowerCase() === '_blank') return false;
      if (anchor.hasAttribute('download')) return false;
      if (window.location.protocol === 'file:') return false;
      if (anchor.origin !== window.location.origin) return false;
      if (anchor.pathname === window.location.pathname && anchor.hash) return false;
      return true;
    }

    function prefetchUrl(url) {
      if (prefetched.has(url)) return;
      prefetched.add(url);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = url;
      document.head.appendChild(link);
    }

    // Chromium Speculation Rules for near-instant prerender on hover/tap
    if (HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules') && window.location.protocol.startsWith('http')) {
      const spec = document.createElement('script');
      spec.type = 'speculationrules';
      spec.textContent = JSON.stringify({
        prefetch: [{
          source: 'document',
          where: {
            and: [
              { href_matches: '/*' },
              { not: { href_matches: '/api/*' } },
              { not: { selector_matches: '[target="_blank"], [download]' } }
            ]
          },
          eagerness: 'moderate'
        }]
      });
      document.head.appendChild(spec);
    }

    // Pre-warm primary nav pages when browser is idle so first tap is instant
    const idleWarm = () => {
      if (navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''))) {
        return;
      }
      document.querySelectorAll('.nav-links a[href]').forEach((a) => {
        if (canPrefetch(a) && a.pathname !== window.location.pathname) {
          prefetchUrl(a.href);
        }
      });
    };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(idleWarm, { timeout: 2200 });
    } else {
      window.setTimeout(idleWarm, 1200);
    }

    // Universal hover/touch/focus prefetch fallback for Safari & Firefox
    const onIntent = (e) => {
      const anchor = e.target && typeof e.target.closest === 'function' ? e.target.closest('a[href]') : null;
      if (canPrefetch(anchor)) prefetchUrl(anchor.href);
    };
    document.addEventListener('pointerenter', onIntent, { capture: true, passive: true });
    document.addEventListener('touchstart', onIntent, { capture: true, passive: true });
    document.addEventListener('focusin', onIntent, { capture: true, passive: true });
  })();

  /* ------------------------------------------------------------
     8b. Gliding Gold Nav Indicator & Directional Page Transitions
     ------------------------------------------------------------ */
  (function initNavPageTransitions() {
    const STORAGE_KEY = 'savoy-nav-transition';
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mainEl = document.querySelector('main');
    const navList = document.querySelector('.nav-links');
    const navLinks = navList ? Array.from(navList.querySelectorAll('a[href]')) : [];

    // Canonical path normalizer so "/", "/index.html", "/menu/" match cleanly
    function normPath(pathname) {
      let p = (pathname || '/').replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
      if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
      return p || '/';
    }

    function getNavIndexByHref(anchor) {
      if (!anchor || !anchor.href) return -1;
      try {
        const targetPath = normPath(new URL(anchor.href, window.location.href).pathname);
        return navLinks.findIndex((a) => normPath(new URL(a.href, window.location.href).pathname) === targetPath);
      } catch (err) {
        return -1;
      }
    }

    // Create top shimmer progress bar
    const progressBar = document.createElement('div');
    progressBar.className = 'savoy-nav-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(progressBar);

    let progressFinishTimer = null;
    function finishProgressBar() {
      progressBar.classList.remove('is-loading', 'is-arriving');
      void progressBar.offsetWidth;
      progressBar.classList.add('is-finishing');
      clearTimeout(progressFinishTimer);
      progressFinishTimer = setTimeout(() => {
        progressBar.classList.remove('is-finishing');
      }, 520);
    }

    // Setup gliding pill + gold underline inside .nav-links
    let glidePill = null;
    let glideBar = null;
    let activeLink = navList ? navList.querySelector('a.is-active') : null;
    let activeIndex = activeLink ? navLinks.indexOf(activeLink) : -1;
    let isNavigating = false;

    if (navList && navLinks.length) {
      navList.classList.add('has-glider');

      glidePill = document.createElement('span');
      glidePill.className = 'nav-glide-pill';
      glidePill.setAttribute('aria-hidden', 'true');

      glideBar = document.createElement('span');
      glideBar.className = 'nav-glide-bar';
      glideBar.setAttribute('aria-hidden', 'true');

      navList.appendChild(glidePill);
      navList.appendChild(glideBar);
    }

    function measureLink(link) {
      if (!navList || !link) return null;
      const listRect = navList.getBoundingClientRect();
      const linkRect = link.getBoundingClientRect();
      if (!linkRect.width) return null;
      return {
        left: linkRect.left - listRect.left,
        width: linkRect.width
      };
    }

    function moveGliderTo(link, options) {
      if (!glideBar || !glidePill || !link) return;
      const opts = options || {};
      const m = measureLink(link);
      if (!m) return;

      const padX = 11;
      if (opts.instant) {
        glideBar.classList.add('is-instant');
        glidePill.classList.add('is-instant');
      }

      glideBar.style.width = `${m.width.toFixed(1)}px`;
      glideBar.style.transform = `translate3d(${m.left.toFixed(1)}px, 0, 0)`;
      glideBar.classList.add('is-visible');

      glidePill.style.width = `${(m.width + padX * 2).toFixed(1)}px`;
      glidePill.style.transform = `translate3d(${(m.left - padX).toFixed(1)}px, -50%, 0)`;
      glidePill.classList.add('is-visible');
      glidePill.classList.toggle('is-hovered', Boolean(opts.hovered));
      glideBar.classList.toggle('is-traveling', Boolean(opts.traveling));

      if (opts.instant) {
        void glideBar.offsetWidth;
        glideBar.classList.remove('is-instant');
        glidePill.classList.remove('is-instant');
      }
    }

    function hideGlider() {
      if (glideBar) glideBar.classList.remove('is-visible', 'is-traveling');
      if (glidePill) glidePill.classList.remove('is-visible', 'is-hovered');
    }

    // Read pending transition state from previous page click
    let incomingState = null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        sessionStorage.removeItem(STORAGE_KEY);
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.ts === 'number' && Date.now() - parsed.ts < 4000) {
          incomingState = parsed;
        }
      }
    } catch (err) {
      incomingState = null;
    }

    // Play incoming page directional entrance + glide underline from previous link
    function clearEnterClasses() {
      if (mainEl) {
        mainEl.classList.remove('savoy-page-enter-right', 'savoy-page-enter-left');
      }
      document.body.classList.remove('savoy-is-entering');
    }

    if (incomingState && !reduceMotion) {
      const dir = incomingState.dir === 'left' ? 'left' : 'right';

      // Finish the golden top progress bar smoothly on arrival
      progressBar.classList.add('is-arriving');
      void progressBar.offsetWidth;
      requestAnimationFrame(() => {
        finishProgressBar();
      });

      if (mainEl) {
        document.body.classList.add('savoy-is-entering');
        mainEl.classList.add(dir === 'left' ? 'savoy-page-enter-left' : 'savoy-page-enter-right');
        const onEnterEnd = (e) => {
          if (e.target !== mainEl) return;
          clearEnterClasses();
        };
        mainEl.addEventListener('animationend', onEnterEnd, { once: true });
        setTimeout(clearEnterClasses, 700);
      }

      // Slide the gold bar & pill from the previous page's link to the active link
      if (activeLink) {
        const fromLink =
          typeof incomingState.fromIndex === 'number' &&
          incomingState.fromIndex >= 0 &&
          incomingState.fromIndex < navLinks.length
            ? navLinks[incomingState.fromIndex]
            : null;

        if (fromLink && fromLink !== activeLink) {
          moveGliderTo(fromLink, { instant: true, traveling: true });
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              moveGliderTo(activeLink, { traveling: true });
              setTimeout(() => {
                if (glideBar) glideBar.classList.remove('is-traveling');
              }, 460);
            });
          });
        } else {
          moveGliderTo(activeLink, { instant: true });
        }
      }
    } else if (activeLink) {
      moveGliderTo(activeLink, { instant: true });
    }

    // Hover & focus tracking across desktop nav items
    if (navList && navLinks.length) {
      navLinks.forEach((link) => {
        link.addEventListener('pointerenter', () => {
          if (isNavigating) return;
          moveGliderTo(link, { hovered: link !== activeLink });
        });
        link.addEventListener('focus', () => {
          if (isNavigating) return;
          moveGliderTo(link, { hovered: link !== activeLink });
        });
      });

      navList.addEventListener('pointerleave', () => {
        if (isNavigating) return;
        if (activeLink) {
          moveGliderTo(activeLink, { hovered: false });
        } else {
          hideGlider();
        }
      });

      navList.addEventListener('focusout', (e) => {
        if (isNavigating) return;
        if (e.relatedTarget && navList.contains(e.relatedTarget)) return;
        if (activeLink) {
          moveGliderTo(activeLink, { hovered: false });
        } else {
          hideGlider();
        }
      });
    }

    // Keep glider perfectly aligned after web fonts load or viewport resizes
    let resizeRaf = 0;
    function syncGliderInstant() {
      if (isNavigating) return;
      if (activeLink && window.innerWidth >= 900) {
        moveGliderTo(activeLink, { instant: true });
      }
    }
    window.addEventListener('resize', () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(syncGliderInstant);
    }, { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncGliderInstant).catch(() => {});
    }
    if (typeof ResizeObserver === 'function' && navList) {
      const ro = new ResizeObserver(syncGliderInstant);
      ro.observe(navList);
    }

    // Reset page state cleanly on browser back/forward (bfcache restore)
    window.addEventListener('pageshow', (e) => {
      isNavigating = false;
      if (mainEl) {
        mainEl.classList.remove('savoy-page-exit-left', 'savoy-page-exit-right');
      }
      document.body.classList.remove('savoy-is-leaving');
      document.querySelectorAll('.mobile-drawer a.is-navigating').forEach((el) => {
        el.classList.remove('is-navigating');
      });
      if (e.persisted) {
        clearEnterClasses();
        progressBar.classList.remove('is-loading', 'is-arriving', 'is-finishing');
        if (activeLink) moveGliderTo(activeLink, { instant: true });
      }
    });

    // Check if an anchor click should run our smooth page transition
    function isTransitionableClick(e, anchor) {
      if (!anchor || !anchor.href) return false;
      if (e.defaultPrevented) return false;
      if (e.button !== 0) return false;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
      if (!window.location.protocol.startsWith('http')) return false;
      const raw = (anchor.getAttribute('href') || '').trim();
      if (!raw || raw.startsWith('#') || raw.startsWith('tel:') || raw.startsWith('mailto:') || raw.startsWith('javascript:')) {
        return false;
      }
      if ((anchor.getAttribute('target') || '').toLowerCase() === '_blank') return false;
      if (anchor.hasAttribute('download')) return false;
      let targetUrl;
      try {
        targetUrl = new URL(anchor.href, window.location.href);
      } catch (err) {
        return false;
      }
      if (targetUrl.origin !== window.location.origin) return false;
      if (normPath(targetUrl.pathname) === normPath(window.location.pathname)) {
        return false;
      }
      return true;
    }

    // Intercept clicks on primary header nav, mobile drawer, and brand logo
    document.addEventListener('click', (e) => {
      if (reduceMotion || isNavigating) return;
      const anchor = e.target && typeof e.target.closest === 'function'
        ? e.target.closest('.nav-links a[href], .mobile-drawer a.mobile-link[href], .site-header .brand[href]')
        : null;
      if (!isTransitionableClick(e, anchor)) return;

      e.preventDefault();
      isNavigating = true;

      const targetUrl = anchor.href;
      const targetIndex = getNavIndexByHref(anchor);
      const fromIndex = activeIndex;

      // Determine horizontal direction based on heading-line order
      let dir = 'right';
      if (fromIndex >= 0 && targetIndex >= 0) {
        dir = targetIndex < fromIndex ? 'left' : 'right';
      } else if (targetIndex === 0) {
        dir = 'left';
      }

      // Persist transition info for the destination page
      try {
        sessionStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            dir,
            fromIndex,
            toIndex: targetIndex,
            ts: Date.now()
          })
        );
      } catch (err) {
        // Ignore storage restrictions
      }

      // Immediately glide the gold underline & pill to the target nav link
      if (targetIndex >= 0 && navLinks[targetIndex]) {
        navLinks.forEach((lnk) => lnk.classList.toggle('is-active', lnk === navLinks[targetIndex]));
        moveGliderTo(navLinks[targetIndex], { traveling: true, hovered: false });
      } else if (anchor.classList.contains('brand') && navLinks[0]) {
        navLinks.forEach((lnk) => lnk.classList.toggle('is-active', lnk === navLinks[0]));
        moveGliderTo(navLinks[0], { traveling: true, hovered: false });
      }

      // Highlight mobile drawer link if tapped on mobile
      if (anchor.classList.contains('mobile-link')) {
        anchor.classList.add('is-navigating');
      }

      // Kick off top shimmer progress bar
      progressBar.classList.remove('is-finishing');
      void progressBar.offsetWidth;
      progressBar.classList.add('is-loading');

      // Slide & fade out current page content smoothly
      if (mainEl) {
        clearEnterClasses();
        document.body.classList.add('savoy-is-leaving');
        mainEl.classList.add(dir === 'left' ? 'savoy-page-exit-right' : 'savoy-page-exit-left');
      }

      // Navigate once the crisp exit beats complete
      window.setTimeout(() => {
        window.location.href = targetUrl;
      }, 215);
    });
  })();

  /* ------------------------------------------------------------
     9. Two-Column Guest Feedback & Review Card (About/Services/Contact)
     ------------------------------------------------------------ */
  function detectClientEnv() {
    const ua = navigator.userAgent || '';
    let browser = 'Browser';
    if (ua.includes('Edg/')) browser = 'Edge';
    else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera';
    else if (ua.includes('Chrome/')) browser = 'Chrome';
    else if (ua.includes('Firefox/')) browser = 'Firefox';
    else if (ua.includes('Safari/')) browser = 'Safari';

    let os = 'Device';
    if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
    else if (ua.includes('Mac')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';

    const rawPath = decodeURIComponent(window.location.pathname || '/');
    const cleanPath = rawPath.split('/').slice(-1)[0] || '';
    const screenSize = `${window.screen.width}×${window.screen.height}`;
    return {
      page: cleanPath ? (cleanPath.startsWith('/') ? cleanPath : `/${cleanPath}`) : '/',
      agent: `${browser} on ${os}`,
      screen: screenSize
    };
  }

  document.querySelectorAll('[data-savoy-feedback-widget]').forEach((mount, mountIdx) => {
    const env = detectClientEnv();
    const uid = `${env.page.replace(/\W/g, '')}-${mountIdx}`;
    const fileInputId = `savoy-fb-file-${uid}`;
    const cameraInputId = `savoy-fb-cam-${uid}`;
    let activeTopic = 'Food & Taste';
    let selectedRating = 0;
    const attachedFiles = [];

    mount.innerHTML = `
      <div class="savoy-feedback-card" role="region" aria-label="Share review or feedback for Hotel Savoy">
        <aside class="savoy-feedback-aside">
          <div>
            <div class="savoy-feedback-aside-badge" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M9 10h6"/><path d="M12 7v6"/></svg>
            </div>
            <h3>Help us make Hotel Savoy better</h3>
            <p class="savoy-feedback-aside-sub">Every note &amp; review is read by our team.</p>

            <div class="savoy-feedback-modes" aria-label="Feedback mode">
              <div class="savoy-feedback-mode is-active">
                <span class="savoy-feedback-mode-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8 5.8 21.3l2.4-7.4L2 9.4h7.6z"/></svg>
                </span>
                <span class="savoy-feedback-mode-text">
                  <strong>Share feedback</strong>
                  <span>Reviews, dishes you love or ideas</span>
                </span>
              </div>
            </div>
          </div>

          <div class="savoy-feedback-meta">
            <span class="savoy-feedback-meta-label">Sent Along Automatically</span>
            <ul class="savoy-feedback-meta-list">
              <li><span class="savoy-feedback-meta-dot" aria-hidden="true"></span> Page &middot; ${env.page}</li>
              <li><span class="savoy-feedback-meta-dot" aria-hidden="true"></span> ${env.agent}</li>
              <li><span class="savoy-feedback-meta-dot" aria-hidden="true"></span> Screen ${env.screen}</li>
            </ul>
            <p class="savoy-feedback-meta-note">Only what you write and attach, plus these details. Nothing else from your device.</p>
          </div>
        </aside>

        <div class="savoy-feedback-main">
          <div class="savoy-feedback-head">
            <div>
              <h3 data-fb-title>What&rsquo;s on your mind?</h3>
              <p data-fb-sub>Dishes you love, dining suggestions, or anything that could be better.</p>
            </div>
            <button type="button" class="savoy-feedback-clear-x" data-fb-reset aria-label="Clear feedback form" title="Reset form">&times;</button>
          </div>

          <div class="savoy-feedback-field">
            <span class="savoy-feedback-label">What&rsquo;s it about?</span>
            <div class="savoy-feedback-topics" role="group" aria-label="Feedback category">
              <button type="button" class="savoy-topic-pill is-active" data-topic="Food & Taste">&#128161; Food &amp; Idea</button>
              <button type="button" class="savoy-topic-pill" data-topic="I love it">&#9825; I love it</button>
              <button type="button" class="savoy-topic-pill" data-topic="Service / Confusing">&#128101; Service</button>
              <button type="button" class="savoy-topic-pill" data-topic="Other">&#128172; Other</button>
            </div>
          </div>

          <div class="savoy-feedback-field">
            <span class="savoy-feedback-label">How&rsquo;s your experience so far?</span>
            <div class="savoy-stars-row" role="radiogroup" aria-label="Star rating">
              ${[1, 2, 3, 4, 5].map((n) => `
                <button type="button" class="savoy-star-btn" data-star="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>
                </button>
              `).join('')}
              <span class="savoy-stars-hint" data-stars-label>Optional</span>
            </div>
          </div>

          <div class="savoy-feedback-field">
            <div class="savoy-feedback-label-row">
              <label for="savoy-fb-text-${env.page.replace(/\W/g, '')}" class="savoy-feedback-label">Your feedback</label>
              <span class="savoy-feedback-count" data-fb-count>0/4000</span>
            </div>
            <textarea
              id="savoy-fb-text-${env.page.replace(/\W/g, '')}"
              class="savoy-feedback-textarea"
              maxlength="4000"
              data-fb-input
              placeholder="What would make Hotel Savoy better for you?"
            ></textarea>
          </div>

          <div class="savoy-feedback-field">
            <div class="savoy-feedback-label-row">
              <span class="savoy-feedback-label">Add photos</span>
              <span class="savoy-feedback-count" data-attach-count>0/8</span>
            </div>
            <div class="savoy-dropzone" data-fb-dropzone>
              <input id="${fileInputId}" type="file" accept="image/*" multiple class="savoy-hidden-file" data-fb-file />
              <input id="${cameraInputId}" type="file" accept="image/*" capture="environment" class="savoy-hidden-file" data-fb-camera />
              <div class="savoy-dropzone-actions">
                <label for="${fileInputId}" class="savoy-attach-btn savoy-attach-btn--upload" data-fb-upload role="button" tabindex="0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                  Upload files
                </label>
                <label for="${cameraInputId}" class="savoy-attach-btn savoy-attach-btn--camera" data-fb-camera-btn role="button" tabindex="0">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                  Take a photo
                </label>
              </div>
              <p class="savoy-dropzone-hint">Upload files or tap Take a photo. Images up to 15 MB.</p>
              <div class="savoy-attach-previews" data-fb-previews></div>
            </div>
          </div>

          <div class="savoy-feedback-foot">
            <span class="savoy-feedback-foot-note">We read every note.</span>
            <div class="savoy-feedback-foot-actions">
              <button type="button" class="savoy-feedback-cancel" data-fb-reset>Cancel</button>
              <button type="button" class="savoy-feedback-submit" data-fb-submit>Send feedback</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const topicBtns = mount.querySelectorAll('[data-topic]');
    const starBtns = mount.querySelectorAll('[data-star]');
    const starsLabel = mount.querySelector('[data-stars-label]');
    const textarea = mount.querySelector('[data-fb-input]');
    const charCount = mount.querySelector('[data-fb-count]');
    const dropzone = mount.querySelector('[data-fb-dropzone]');
    const fileInput = mount.querySelector('[data-fb-file]');
    const cameraInput = mount.querySelector('[data-fb-camera]');
    const attachCount = mount.querySelector('[data-attach-count]');
    const previewsEl = mount.querySelector('[data-fb-previews]');

    const previewUrls = new Map();

    function revokePreviewUrl(file) {
      const url = previewUrls.get(file);
      if (url) {
        URL.revokeObjectURL(url);
        previewUrls.delete(file);
      }
    }

    function renderAttachments() {
      attachCount.textContent = `${attachedFiles.length}/8`;
      previewsEl.innerHTML = attachedFiles
        .map((file, i) => {
          const isImg = file.type && file.type.startsWith('image/');
          let thumb = '';
          if (isImg) {
            if (!previewUrls.has(file)) previewUrls.set(file, URL.createObjectURL(file));
            thumb = `<img src="${previewUrls.get(file)}" alt="" class="savoy-attach-thumb" />`;
          }
          return `<span class="savoy-attach-chip">${thumb}<span class="savoy-attach-name">${file.name.slice(0, 18)}</span><button type="button" data-remove-file="${i}" aria-label="Remove file">&times;</button></span>`;
        })
        .join('');
    }

    function addFiles(files) {
      let added = 0;
      Array.from(files || []).forEach((f) => {
        if (attachedFiles.length < 8) {
          attachedFiles.push(f);
          added++;
        }
      });
      if (added > 0) renderAttachments();
      return added;
    }

    function paintStars(hoverVal) {
      const target = hoverVal || selectedRating;
      starBtns.forEach((btn) => {
        const val = Number(btn.getAttribute('data-star'));
        btn.classList.toggle('is-active', val <= selectedRating && !hoverVal);
        btn.classList.toggle('is-hover', Boolean(hoverVal) && val <= hoverVal);
      });
      starsLabel.textContent = target ? `${target}/5 Stars` : 'Optional';
    }

    topicBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTopic = btn.getAttribute('data-topic');
        topicBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });

    starBtns.forEach((btn) => {
      const val = Number(btn.getAttribute('data-star'));
      btn.addEventListener('mouseenter', () => paintStars(val));
      btn.addEventListener('mouseleave', () => paintStars(0));
      btn.addEventListener('click', () => {
        selectedRating = selectedRating === val ? 0 : val;
        paintStars(0);
      });
    });

    textarea.addEventListener('input', () => {
      charCount.textContent = `${textarea.value.length}/4000`;
    });

    const uploadLabel = mount.querySelector('[data-fb-upload]');
    if (uploadLabel) {
      uploadLabel.addEventListener('click', (e) => {
        if (attachedFiles.length >= 8) {
          e.preventDefault();
          showToast('Maximum 8 photos attached.');
        }
      });
      uploadLabel.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          uploadLabel.click();
        }
      });
    }
    fileInput.addEventListener('change', () => {
      addFiles(fileInput.files);
      fileInput.value = '';
    });

    const cameraBtn = mount.querySelector('[data-fb-camera-btn]');
    if (cameraBtn && cameraInput) {
      let camModal = null;
      let camStream = null;
      let currentFacing = 'environment';

      function stopCameraStream() {
        if (camStream) {
          camStream.getTracks().forEach((t) => t.stop());
          camStream = null;
        }
      }

      function closeCameraModal() {
        stopCameraStream();
        if (camModal) {
          camModal.classList.remove('is-open');
          camModal.setAttribute('aria-hidden', 'true');
          const videoEl = camModal.querySelector('[data-cam-video]');
          if (videoEl) videoEl.srcObject = null;
        }
        document.body.style.overflow = '';
      }

      function ensureCameraModal() {
        if (camModal) return camModal;
        camModal = document.createElement('div');
        camModal.className = 'savoy-camera-modal';
        camModal.setAttribute('aria-hidden', 'true');
        camModal.setAttribute('role', 'dialog');
        camModal.setAttribute('aria-modal', 'true');
        camModal.setAttribute('aria-label', 'Take a photo');
        camModal.innerHTML = `
          <div class="savoy-camera-sheet">
            <div class="savoy-camera-head">
              <span>Take a photo</span>
              <button type="button" class="savoy-camera-close" data-cam-close aria-label="Close camera">&times;</button>
            </div>
            <div class="savoy-camera-stage">
              <video playsinline autoplay muted data-cam-video></video>
              <canvas hidden data-cam-canvas></canvas>
              <p class="savoy-camera-status" data-cam-status>Opening camera&hellip;</p>
            </div>
            <div class="savoy-camera-controls">
              <button type="button" class="savoy-camera-flip" data-cam-flip aria-label="Switch camera" title="Flip camera">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8.1 8.1 0 0 0-15.5-2m-.5-4v4h4"/><path d="M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4"/></svg>
                <span>Flip</span>
              </button>
              <button type="button" class="savoy-camera-shutter" data-cam-shutter aria-label="Capture photo">
                <span></span>
              </button>
              <button type="button" class="savoy-camera-gallery" data-cam-gallery>
                <span>Files</span>
              </button>
            </div>
          </div>
        `;
        document.body.appendChild(camModal);

        camModal.querySelector('[data-cam-close]').addEventListener('click', closeCameraModal);
        camModal.addEventListener('click', (e) => {
          if (e.target === camModal) closeCameraModal();
        });
        camModal.querySelector('[data-cam-gallery]').addEventListener('click', () => {
          closeCameraModal();
          cameraInput.click();
        });
        camModal.querySelector('[data-cam-flip]').addEventListener('click', async () => {
          currentFacing = currentFacing === 'environment' ? 'user' : 'environment';
          await startCameraStream();
        });
        camModal.querySelector('[data-cam-shutter]').addEventListener('click', () => {
          const videoEl = camModal.querySelector('[data-cam-video]');
          const canvasEl = camModal.querySelector('[data-cam-canvas]');
          if (!videoEl || !canvasEl || !videoEl.videoWidth) return;
          canvasEl.width = videoEl.videoWidth;
          canvasEl.height = videoEl.videoHeight;
          const ctx = canvasEl.getContext('2d');
          ctx.drawImage(videoEl, 0, 0, canvasEl.width, canvasEl.height);
          canvasEl.toBlob((blob) => {
            if (!blob) return;
            const photoFile = new File([blob], `savoy-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
            addFiles([photoFile]);
            showToast('Photo captured and attached!');
            closeCameraModal();
          }, 'image/jpeg', 0.9);
        });
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape' && camModal && camModal.classList.contains('is-open')) {
            closeCameraModal();
          }
        });
        return camModal;
      }

      async function startCameraStream() {
        const modal = ensureCameraModal();
        const videoEl = modal.querySelector('[data-cam-video]');
        const statusEl = modal.querySelector('[data-cam-status]');
        stopCameraStream();
        if (statusEl) {
          statusEl.textContent = 'Opening camera…';
          statusEl.hidden = false;
        }
        try {
          camStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: currentFacing }, width: { ideal: 1280 }, height: { ideal: 960 } },
            audio: false
          });
          videoEl.srcObject = camStream;
          await videoEl.play();
          if (statusEl) statusEl.hidden = true;
        } catch (err) {
          closeCameraModal();
          const msg = err && err.name === 'NotAllowedError'
            ? 'Camera access blocked. Allow Camera in browser site settings, or tap Upload files.'
            : 'Camera not available on this device. Please tap Upload files.';
          showToast(msg);
        }
      }

      const isMobileDevice = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
        || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);

      cameraBtn.addEventListener('click', (e) => {
        if (attachedFiles.length >= 8) {
          e.preventDefault();
          showToast('Maximum 8 photos attached.');
          return;
        }
        // On mobile phones, let the native HTML <label for="..."> activate
        // <input type="file" accept="image/*" capture="environment"> directly
        // with zero JS .click() blocking!
        if (isMobileDevice) {
          return;
        }
        if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
          e.preventDefault();
          const modal = ensureCameraModal();
          modal.classList.add('is-open');
          modal.setAttribute('aria-hidden', 'false');
          document.body.style.overflow = 'hidden';
          startCameraStream();
        }
      });

      cameraBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          cameraBtn.click();
        }
      });

      cameraInput.addEventListener('change', () => {
        addFiles(cameraInput.files);
        cameraInput.value = '';
      });
    }

    previewsEl.addEventListener('click', (e) => {
      const rm = e.target.closest('[data-remove-file]');
      if (!rm) return;
      const idx = Number(rm.getAttribute('data-remove-file'));
      const [removed] = attachedFiles.splice(idx, 1);
      if (removed) revokePreviewUrl(removed);
      renderAttachments();
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      addFiles(e.dataTransfer.files);
    });

    mount.querySelectorAll('[data-fb-reset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        textarea.value = '';
        charCount.textContent = '0/4000';
        selectedRating = 0;
        paintStars(0);
        attachedFiles.forEach((f) => revokePreviewUrl(f));
        attachedFiles.length = 0;
        renderAttachments();
        showToast('Feedback form cleared.');
      });
    });

    mount.querySelector('[data-fb-submit]').addEventListener('click', () => {
      const note = textarea.value.trim();
      if (!note && !selectedRating) {
        showToast('Please write a note or choose a star rating first.');
        textarea.focus();
        return;
      }

      const modeLabel = 'Guest Review / Feedback';
      const ratingLabel = selectedRating ? `${selectedRating}/5 Stars` : 'Not specified';
      const attachNote = attachedFiles.length ? `\nAttachments selected: ${attachedFiles.map((f) => f.name).join(', ')} (please attach in WhatsApp chat)` : '';

      const message =
        `*Hotel Savoy ${modeLabel}*\n` +
        `Topic: ${activeTopic}\n` +
        `Rating: ${ratingLabel}\n` +
        `Feedback: ${note || '(Star rating submitted)'}` +
        `${attachNote}\n\n` +
        `Page: ${env.page} | ${env.agent} | Screen ${env.screen}`;

      window.open(`${WHATSAPP_BASE}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
      showToast('Thank you! Opening WhatsApp to send your feedback to Hotel Savoy.');
    });
  });

  /* ------------------------------------------------------------
     10. Minimal Hotel Savoy Straight Scroll Line + Tall Chef Cap
     ------------------------------------------------------------ */
  (function initSavoyScrollRail() {
    if (!document.body) return;

    const rail = document.createElement('aside');
    rail.className = 'savoy-scroll-rail is-hidden';
    rail.setAttribute('aria-label', 'Hotel Savoy page scroll indicator');
    rail.innerHTML = `
      <div class="savoy-rail-track" data-rail-track role="slider" aria-label="Scroll progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
        <div class="savoy-rail-fill" data-rail-fill></div>
        <div class="savoy-rail-knob" data-rail-knob title="Drag to scroll">
          <svg viewBox="0 0 34 44" fill="none" aria-hidden="true">
            <path d="M8.5 29 L7 7.5 Q17 4.2 27 7.5 L25.5 29 Z" fill="#FFFFFF" stroke="#092C32" stroke-width="1.65" stroke-linejoin="round"/>
            <path d="M8.5 29 L7 7.5 Q10.5 6.3 13 6 L13.8 29 Z" fill="#E7EEF0"/>
            <path d="M10.5 6.8 L11.5 28.8 M13.8 6 L14.3 28.8 M17 5.7 L17 28.8 M20.2 6 L19.7 28.8 M23.5 6.8 L22.5 28.8" stroke="#8EA7AD" stroke-width="1" stroke-linecap="round"/>
            <path d="M8.5 29 L25.5 29 L26.2 37.5 Q17 39.2 7.8 37.5 Z" fill="#F7FAFB" stroke="#092C32" stroke-width="1.65" stroke-linejoin="round"/>
            <path d="M8.6 29.8 Q17 28.4 25.4 29.8" stroke="#C59B38" stroke-width="1.25" fill="none"/>
            <path d="M8.2 34.8 Q17 36.2 25.8 34.8" stroke="#D91C24" stroke-width="1.6" fill="none"/>
          </svg>
          <span class="savoy-rail-tooltip" data-rail-tooltip>Hotel Savoy &middot; 0%</span>
        </div>
      </div>
    `;

    document.body.appendChild(rail);

    const track = rail.querySelector('[data-rail-track]');
    const fill = rail.querySelector('[data-rail-fill]');
    const knob = rail.querySelector('[data-rail-knob]');
    const tooltip = rail.querySelector('[data-rail-tooltip]');

    let ticking = false;
    let isDragging = false;

    function getStageLabel(pct) {
      if (pct < 12) return 'Welcome Top';
      if (pct < 55) return 'Exploring Savoy';
      if (pct < 88) return 'Savoy Highlights';
      return 'Contact & Footer';
    }

    function updateRail() {
      ticking = false;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      if (maxScroll <= 40) {
        rail.classList.add('is-hidden');
        return;
      }

      rail.classList.remove('is-hidden');
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const pct = Math.round(ratio * 100);
      const pctCss = `${(ratio * 100).toFixed(2)}%`;

      fill.style.height = pctCss;
      knob.style.top = pctCss;
      tooltip.textContent = `${pct}% \u00B7 ${getStageLabel(pct)}`;
      track.setAttribute('aria-valuenow', String(pct));
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateRail);
      }
    }

    function scrollToClientY(clientY, smooth) {
      const rect = track.getBoundingClientRect();
      if (!rect.height) return;
      const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({
        top: ratio * maxScroll,
        behavior: smooth ? 'smooth' : 'auto'
      });
    }

    track.addEventListener('pointerdown', (e) => {
      isDragging = true;
      rail.classList.add('is-dragging');
      if (track.setPointerCapture) {
        try { track.setPointerCapture(e.pointerId); } catch (err) {}
      }
      scrollToClientY(e.clientY, false);
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      scrollToClientY(e.clientY, false);
    });

    function stopDrag() {
      if (!isDragging) return;
      isDragging = false;
      rail.classList.remove('is-dragging');
    }

    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);

    track.addEventListener('keydown', (e) => {
      const step = Math.round(window.innerHeight * 0.35);
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        window.scrollBy({ top: step, behavior: 'smooth' });
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        window.scrollBy({ top: -step, behavior: 'smooth' });
      }
    });

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    updateRail();
  })();

  /* ------------------------------------------------------------
     Live Admin Site Settings & Announcement Banner Sync
     ------------------------------------------------------------ */
  (function syncLiveSiteSettings() {
    if (typeof fetch !== 'function') return;
    fetch('/api/site-data', { cache: 'no-cache' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !data.configured || !data.hasData || !data.settings) return;
        const s = data.settings;

        // Render top announcement banner if enabled by admin
        const b = s.banner;
        if (b && b.enabled && b.text && !document.querySelector('.savoy-announcement-bar')) {
          const bar = document.createElement('div');
          const tone = b.tone === 'teal' || b.tone === 'red' ? b.tone : 'gold';
          bar.className = `savoy-announcement-bar savoy-announcement-bar--${tone}`;
          bar.setAttribute('role', 'region');
          bar.setAttribute('aria-label', 'Hotel Savoy Announcement');

          const msgSpan = document.createElement('span');
          msgSpan.textContent = b.text;
          bar.appendChild(msgSpan);

          if (b.link && b.linkLabel) {
            const linkEl = document.createElement('a');
            linkEl.href = b.link;
            linkEl.className = 'savoy-announcement-cta';
            linkEl.textContent = b.linkLabel;
            bar.appendChild(linkEl);
          }

          const siteHeader = document.querySelector('.site-header');
          if (siteHeader && siteHeader.parentNode) {
            siteHeader.parentNode.insertBefore(bar, siteHeader);
          } else {
            document.body.insertBefore(bar, document.body.firstChild);
          }
        }

        // Sync phone / WhatsApp links when changed in Admin Settings
        if (s.whatsappNumber) {
          document.querySelectorAll('a[href^="https://wa.me/"]').forEach((a) => {
            a.href = a.href.replace(/^https:\/\/wa\.me\/\d+/, `https://wa.me/${s.whatsappNumber}`);
          });
        }
        if (s.phoneHref) {
          document.querySelectorAll('a[href^="tel:"]').forEach((a) => {
            a.href = s.phoneHref;
          });
        }
      })
      .catch(() => {});
  })();
})();
