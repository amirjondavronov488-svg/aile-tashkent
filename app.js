(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  function initTiltCards() {
    if (prefersReducedMotion || !finePointer) return;

    const cards = document.querySelectorAll('[data-tilt]');
    cards.forEach((card) => {
      const maxTilt = Number(card.dataset.tiltMax) || 4;
      let rafId = 0;
      let targetRx = 0;
      let targetRy = 0;
      let targetMx = 50;
      let targetMy = 50;

      const apply = () => {
        rafId = 0;
        card.style.setProperty('--rx', `${targetRx.toFixed(2)}deg`);
        card.style.setProperty('--ry', `${targetRy.toFixed(2)}deg`);
        card.style.setProperty('--mx', `${targetMx.toFixed(1)}%`);
        card.style.setProperty('--my', `${targetMy.toFixed(1)}%`);
      };

      card.addEventListener('pointerenter', () => {
        card.classList.add('is-tilting');
      });

      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;

        targetRx = (0.5 - py) * maxTilt * 2;
        targetRy = (px - 0.5) * maxTilt * 2;
        targetMx = px * 100;
        targetMy = py * 100;

        if (!rafId) rafId = window.requestAnimationFrame(apply);
      });

      card.addEventListener('pointerleave', () => {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
      });
    });
  }

  function initScrollFallbacks() {
    if (prefersReducedMotion) return;
    if (CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) return;

    const revealItems = document.querySelectorAll('.reveal');
    if (revealItems.length && 'IntersectionObserver' in window) {
      revealItems.forEach((el) => el.classList.add('js-reveal'));

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
      );

      revealItems.forEach((el) => observer.observe(el));
    }

    const orbs = document.querySelectorAll('.ambient-orb');
    if (orbs.length) {
      let ticking = false;
      const updateOrbs = () => {
        ticking = false;
        const ratio = Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight));
        if (orbs[0]) orbs[0].style.transform = `translate3d(${(-ratio * 4).toFixed(2)}vw, ${(ratio * 18).toFixed(2)}vh, 0)`;
        if (orbs[1]) orbs[1].style.transform = `translate3d(${(ratio * 5).toFixed(2)}vw, ${(-ratio * 14).toFixed(2)}vh, 0)`;
        if (orbs[2]) orbs[2].style.transform = `translate3d(${(-ratio * 3).toFixed(2)}vw, ${((0.5 - ratio) * 14).toFixed(2)}vh, 0)`;
      };

      window.addEventListener('scroll', () => {
        if (!ticking) {
          ticking = true;
          window.requestAnimationFrame(updateOrbs);
        }
      }, { passive: true });
      updateOrbs();
    }
  }

  function getLocalTodayIso() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function initBookingDialog() {
    const dialog = document.getElementById('bookingDialog');
    const closeBtn = document.getElementById('dialogCloseBtn');
    const formView = document.getElementById('bookingFormView');
    const successView = document.getElementById('bookingSuccessView');
    const form = document.getElementById('bookingForm');
    const dateInput = document.getElementById('bookingDate');
    const zoneSelect = document.getElementById('bookingZone');
    const TELEGRAM_TARGET = 'Aileyunusobod';
    const telegramBtn = document.getElementById('telegramBookingBtn');
    const summaryEl = document.getElementById('bookingSummary');
    const copyBtn = document.getElementById('copyBookingBtn');
    const newBtn = document.getElementById('newBookingBtn');

    if (!dialog || !form) return;

    const today = getLocalTodayIso();
    if (dateInput) {
      dateInput.min = today;
      dateInput.value = today;
    }

    const showForm = () => {
      if (formView) formView.hidden = false;
      if (successView) successView.hidden = true;
      if (copyBtn) copyBtn.textContent = 'Скопировать текст';
    };

    document.querySelectorAll('[data-open-booking]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const zone = trigger.getAttribute('data-open-booking');
        if (zone && zoneSelect) {
          zoneSelect.value = zone;
        }
        showForm();
        if (!dialog.open) {
          dialog.showModal();
        }
      });
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        dialog.close();
      });
    }

    dialog.addEventListener('close', () => {
      dialog.returnValue = '';
    });

    let downOnBackdrop = false;
    dialog.addEventListener('mousedown', (event) => {
      downOnBackdrop = event.target === dialog;
    });
    dialog.addEventListener('click', (event) => {
      if (downOnBackdrop && event.target === dialog) {
        dialog.close();
      }
      downOnBackdrop = false;
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const data = new FormData(form);
      const name = String(data.get('name') || '').trim();
      const phone = String(data.get('phone') || '').trim();
      const date = String(data.get('date') || '').trim();
      const time = String(data.get('time') || '').trim();
      const guests = String(data.get('guests') || '').trim();
      const zone = String(data.get('zone') || '').trim();

      const summary = [
        'Бронь стола — Aile Family Restaurant (Юнусабад)',
        `Имя: ${name}`,
        `Телефон: ${phone}`,
        `Дата и время: ${date} в ${time}`,
        `Гостей: ${guests}`,
        `Зона: ${zone}`,
      ].join('\n');

      if (summaryEl) summaryEl.textContent = summary;
      if (telegramBtn) {
        telegramBtn.href = `https://t.me/${TELEGRAM_TARGET}?text=${encodeURIComponent(summary)}`;
      }
      if (formView) formView.hidden = true;
      if (successView) successView.hidden = false;
    });

    if (copyBtn && summaryEl) {
      copyBtn.addEventListener('click', async () => {
        const text = summaryEl.textContent || '';
        try {
          await navigator.clipboard.writeText(text);
          copyBtn.textContent = 'Скопировано';
        } catch {
          const area = document.createElement('textarea');
          area.value = text;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          document.execCommand('copy');
          area.remove();
          copyBtn.textContent = 'Скопировано';
        }
        window.setTimeout(() => {
          copyBtn.textContent = 'Скопировать текст';
        }, 2200);
      });
    }

    if (newBtn) {
      newBtn.addEventListener('click', () => {
        showForm();
        const firstInput = document.getElementById('guestName');
        if (firstInput) firstInput.focus();
      });
    }
  }

  initTiltCards();
  initScrollFallbacks();
  initBookingDialog();
})();
