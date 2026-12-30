(() => {
  'use strict';

  const APPLY_ENDPOINT = 'https://script.google.com/macros/s/AKfycbycvCbMwfude7TBMevxj5RsGZ5lwL2S7M4lwNjQjEAkDkwMM0_zwCFsEexdPtX6TUDL/exec';
  const doc = document;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const header = doc.getElementById('site-header');
  const progressBar = doc.getElementById('scroll-progress');
  const mobileCta = doc.getElementById('mobile-cta');
  const applySection = doc.getElementById('apply');
  const navToggle = doc.getElementById('nav-toggle');
  const mobilePanel = doc.getElementById('mobile-panel');

  function initHeader() {
    if (!header) return;
    if (navToggle && mobilePanel) {
      const setOpen = (open) => {
        navToggle.setAttribute('aria-expanded', String(open));
        navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
        mobilePanel.classList.toggle('is-open', open);
      };
      navToggle.addEventListener('click', () => {
        setOpen(navToggle.getAttribute('aria-expanded') !== 'true');
      });
      mobilePanel.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
      });
      doc.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setOpen(false);
      });
      window.addEventListener('resize', () => {
        if (window.innerWidth > 980) setOpen(false);
      });
    }
  }

  function initScrollEffects() {
    let ticking = false;
    const spyLinks = Array.from(doc.querySelectorAll('.site-nav a[href^="#"]'));
    const spyPairs = spyLinks
      .map((link) => ({ link, section: doc.querySelector(link.getAttribute('href')) }))
      .filter((pair) => pair.section);
    const update = () => {
      const y = window.scrollY || doc.documentElement.scrollTop || 0;
      const max = doc.documentElement.scrollHeight - window.innerHeight;
      if (header) header.classList.toggle('is-scrolled', y > 8);
      if (progressBar) {
        progressBar.style.transform = 'scaleX(' + (max > 0 ? Math.min(y / max, 1) : 0) + ')';
      }
      if (spyPairs.length) {
        const marker = window.innerHeight * 0.42;
        let currentId = null;
        spyPairs.forEach(({ section }) => {
          const rect = section.getBoundingClientRect();
          if (rect.top <= marker && rect.bottom > marker) currentId = section.id;
        });
        spyLinks.forEach((link) => {
          link.classList.toggle('is-active', currentId !== null && link.getAttribute('href') === '#' + currentId);
        });
      }
      if (mobileCta) {
        let hideForApply = false;
        if (applySection) {
          const rect = applySection.getBoundingClientRect();
          hideForApply = rect.top < window.innerHeight * 0.82 && rect.bottom > 100;
        }
        const show = y > 380 && !hideForApply;
        mobileCta.classList.toggle('is-visible', show);
        mobileCta.setAttribute('aria-hidden', String(!show));
        mobileCta.inert = !show;
      }
      ticking = false;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function initReveal() {
    const items = Array.from(doc.querySelectorAll('[data-reveal]'));
    if (!items.length) return;
    if (!('IntersectionObserver' in window) || reduceMotion) {
      items.forEach((item) => item.classList.add('is-in'));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    items.forEach((item) => observer.observe(item));
  }

  function initCounters() {
    const counters = Array.from(doc.querySelectorAll('[data-countup]'));
    if (!counters.length) return;

    const formatNumber = (value, decimals) => value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
    const readConfig = (el) => ({
      to: parseFloat(el.dataset.to || '0'),
      decimals: parseInt(el.dataset.decimals || '0', 10),
      prefix: el.dataset.prefix || '',
      suffix: el.dataset.suffix || ''
    });

    const run = (el) => {
      const cfg = readConfig(el);
      if (reduceMotion) {
        el.textContent = cfg.prefix + formatNumber(cfg.to, cfg.decimals) + cfg.suffix;
        return;
      }
      const duration = 1500;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);
        el.textContent = cfg.prefix + formatNumber(cfg.to * eased, cfg.decimals) + cfg.suffix;
        if (progress < 1) window.requestAnimationFrame(tick);
      };
      el.textContent = cfg.prefix + formatNumber(0, cfg.decimals) + cfg.suffix;
      window.requestAnimationFrame(tick);
    };

    counters.forEach((el) => {
      const cfg = readConfig(el);
      if (!reduceMotion) el.textContent = cfg.prefix + formatNumber(0, cfg.decimals) + cfg.suffix;
    });

    if (!('IntersectionObserver' in window)) {
      counters.forEach(run);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.45 });
    counters.forEach((el) => observer.observe(el));
  }

  function initMarquees() {
    const marquees = Array.from(doc.querySelectorAll('[data-marquee]'));
    if (!marquees.length) return;
    if (reduceMotion) {
      marquees.forEach((marquee) => marquee.classList.add('is-static'));
      return;
    }
    const setup = () => {
      marquees.forEach((marquee) => {
        const track = marquee.querySelector('.marquee__track');
        const group = marquee.querySelector('[data-marquee-group]');
        if (!track || !group) return;
        track.querySelectorAll('[data-marquee-clone]').forEach((node) => node.remove());
        const groupWidth = group.getBoundingClientRect().width;
        if (!groupWidth) return;
        const totalCopies = Math.max(2, Math.ceil(window.innerWidth / groupWidth) * 2);
        for (let i = 1; i < totalCopies; i += 1) {
          const clone = group.cloneNode(true);
          clone.setAttribute('data-marquee-clone', '');
          clone.setAttribute('aria-hidden', 'true');
          clone.setAttribute('inert', '');
          track.appendChild(clone);
        }
      });
    };
    setup();
    let timer;
    window.addEventListener('resize', () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(setup, 260);
    });
  }

  function initCaseTabs() {
    const tabs = Array.from(doc.querySelectorAll('[data-case-tab]'));
    const panels = Array.from(doc.querySelectorAll('[data-case-panel]'));
    if (!tabs.length || !panels.length) return;
    const board = panels[0].closest('.case-board') || panels[0];
    const videos = panels.map((panel) => panel.querySelector('[data-case-video]'));
    let activeIndex = 0;
    let inView = false;

    const setProgress = (index, ratio) => {
      const tab = tabs[index];
      if (!tab) return;
      const clamped = Math.max(0, Math.min(ratio || 0, 1));
      tab.style.setProperty('--case-progress', clamped.toFixed(4));
    };

    const playActive = () => {
      const video = videos[activeIndex];
      if (!video || !inView || doc.hidden) return;
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
      const next = videos[(activeIndex + 1) % videos.length];
      if (next && next.preload !== 'auto') next.preload = 'auto';
    };

    const pauseActive = () => {
      const video = videos[activeIndex];
      if (video) video.pause();
    };

    const activate = (index) => {
      const target = (index + panels.length) % panels.length;
      activeIndex = target;
      tabs.forEach((tab, i) => {
        const active = i === target;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
      });
      panels.forEach((panel, i) => {
        const active = i === target;
        panel.classList.toggle('is-active', active);
        panel.setAttribute('aria-hidden', String(!active));
        const video = videos[i];
        if (!video) return;
        if (!active) {
          video.pause();
          return;
        }
        try {
          video.currentTime = 0;
        } catch (error) {
          /* noop */
        }
      });
      setProgress(target, 0);
      playActive();
    };

    videos.forEach((video, index) => {
      if (!video) return;
      video.muted = true;
      video.defaultMuted = true;
      video.addEventListener('ended', () => {
        if (index !== activeIndex) return;
        activate((index + 1) % panels.length);
      });
      video.addEventListener('timeupdate', () => {
        if (index !== activeIndex) return;
        const duration = video.duration;
        if (duration && Number.isFinite(duration)) setProgress(index, video.currentTime / duration);
      });
    });

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(index));
      tab.addEventListener('keydown', (event) => {
        const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        const direction = (event.key === 'ArrowRight' || event.key === 'ArrowDown') ? 1 : -1;
        const next = tabs[(index + direction + tabs.length) % tabs.length];
        next.focus();
        activate(tabs.indexOf(next));
      });
    });

    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) pauseActive();
      else playActive();
    });

    activate(0);

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          inView = entry.isIntersecting;
          if (inView) playActive();
          else pauseActive();
        });
      }, { threshold: 0.3 });
      observer.observe(board);
    } else {
      inView = true;
      playActive();
    }
  }

  function initLightbox() {
    const dialog = doc.getElementById('lightbox');
    const image = doc.getElementById('lightbox-img');
    const caption = doc.getElementById('lightbox-cap');
    if (!dialog || !image || !caption || typeof dialog.showModal !== 'function') return;
    let lastTrigger = null;

    doc.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-zoom]');
      if (!trigger) return;
      const sourceImage = trigger.querySelector('img');
      const source = trigger.dataset.full || (sourceImage ? sourceImage.currentSrc || sourceImage.src : '');
      if (!source) return;
      lastTrigger = trigger;
      image.src = source;
      image.alt = sourceImage ? sourceImage.alt : (trigger.dataset.caption || '');
      caption.textContent = trigger.dataset.caption || (sourceImage ? sourceImage.alt : '');
      dialog.showModal();
      doc.body.classList.add('is-locked');
    });

    dialog.querySelector('.lightbox__close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => {
      doc.body.classList.remove('is-locked');
      image.removeAttribute('src');
      image.alt = '';
      if (lastTrigger) lastTrigger.focus();
    });
  }

  function initForm() {
    const form = doc.getElementById('apply-form');
    if (!form) return;
    const formCard = doc.getElementById('form-card');
    const successBox = doc.getElementById('form-success');
    const submitBtn = doc.getElementById('apply-submit');
    const nameInput = doc.getElementById('f-name');
    const phoneInput = doc.getElementById('f-phone');
    const messageInput = doc.getElementById('f-message');
    const agreeInput = doc.getElementById('f-agree');
    const websiteInput = doc.getElementById('f-website');
    const noteText = doc.getElementById('form-note-text');
    const note = form.querySelector('.form-note');
    const noteDefault = noteText ? noteText.textContent : '';

    const setError = (fieldName, message) => {
      const field = form.querySelector('[data-field="' + fieldName + '"]');
      if (!field) return;
      field.classList.toggle('is-error', Boolean(message));
      const error = field.querySelector('.field-error');
      if (error && message) error.textContent = message;
      const control = field.querySelector('input, textarea');
      if (control) control.setAttribute('aria-invalid', message ? 'true' : 'false');
    };

    const formatPhone = (value) => {
      const digits = value.replace(/\D/g, '').slice(0, 11);
      if (digits.length < 4) return digits;
      if (digits.length < 8) return digits.slice(0, 3) + '-' + digits.slice(3);
      if (digits.length < 11) return digits.slice(0, 3) + '-' + digits.slice(3, 6) + '-' + digits.slice(6);
      return digits.slice(0, 3) + '-' + digits.slice(3, 7) + '-' + digits.slice(7);
    };

    phoneInput.addEventListener('input', () => {
      phoneInput.value = formatPhone(phoneInput.value);
      setError('phone', '');
    });
    nameInput.addEventListener('input', () => setError('name', ''));
    agreeInput.addEventListener('change', () => setError('agree', ''));

    const buildSource = () => {
      const href = window.location.href;
      const referrer = doc.referrer || '';
      if (referrer && referrer.indexOf(window.location.origin) !== 0) {
        return (href + ' ← ' + referrer).slice(0, 250);
      }
      return href.slice(0, 250);
    };

    const validate = () => {
      let valid = true;
      let firstInvalid = null;
      const name = nameInput.value.trim();
      if (name.length < 2) {
        setError('name', name ? '이름을 2자 이상 입력해 주세요.' : '이름을 입력해 주세요.');
        valid = false;
        firstInvalid = firstInvalid || nameInput;
      } else {
        setError('name', '');
      }
      const phone = phoneInput.value.trim();
      if (!/^01[016789]-\d{3,4}-\d{4}$/.test(phone)) {
        setError('phone', phone ? '휴대폰 번호를 정확히 입력해 주세요.' : '연락처를 입력해 주세요.');
        valid = false;
        firstInvalid = firstInvalid || phoneInput;
      } else {
        setError('phone', '');
      }
      if (!agreeInput.checked) {
        setError('agree', '개인정보 수집·이용에 동의해 주세요.');
        valid = false;
        firstInvalid = firstInvalid || agreeInput;
      } else {
        setError('agree', '');
      }
      if (firstInvalid) firstInvalid.focus();
      return valid;
    };

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!validate()) return;
      const payload = {
        name: nameInput.value.trim(),
        phone: phoneInput.value.trim(),
        message: messageInput ? messageInput.value.trim() : '',
        website: websiteInput ? websiteInput.value : '',
        source: buildSource(),
        agreedAt: new Date().toISOString()
      };
      submitBtn.classList.add('is-loading');
      submitBtn.disabled = true;
      if (note) note.classList.remove('is-error');
      if (noteText) noteText.textContent = noteDefault;
      try {
        if (APPLY_ENDPOINT) {
          const response = await fetch(APPLY_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(payload),
            redirect: 'follow'
          });
          if (!response.ok) throw new Error('request-failed');
          const result = await response.json().catch(() => ({ ok: true }));
          if (result && result.ok === false) throw new Error('request-rejected');
        } else {
          await new Promise((resolve) => window.setTimeout(resolve, 900));
        }
        formCard.classList.add('is-done');
        form.hidden = true;
        successBox.hidden = false;
        const title = doc.getElementById('success-title');
        if (title) title.focus({ preventScroll: true });
        formCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      } catch (error) {
        if (note) note.classList.add('is-error');
        if (noteText) noteText.textContent = '신청 접수 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.';
      } finally {
        submitBtn.classList.remove('is-loading');
        submitBtn.disabled = false;
      }
    });

    const resetButton = doc.getElementById('apply-reset');
    if (resetButton) {
      resetButton.addEventListener('click', () => {
        form.reset();
        ['name', 'phone', 'agree'].forEach((fieldName) => setError(fieldName, ''));
        formCard.classList.remove('is-done');
        successBox.hidden = true;
        form.hidden = false;
        if (note) note.classList.remove('is-error');
        if (noteText) noteText.textContent = noteDefault;
        nameInput.focus();
      });
    }
  }

  initHeader();
  initScrollEffects();
  initReveal();
  initCounters();
  initMarquees();
  initCaseTabs();
  initLightbox();
  initForm();
})();
