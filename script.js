/* ═══════════════════════════════════════════════════════
   ALWA MARKETING — Interactions & Sales Psychology
   ═══════════════════════════════════════════════════════ */

'use strict';

/* ─── NAVBAR SCROLL ─── */
const navbar = document.getElementById('navbar');
if (navbar) {
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 40);
  }, { passive: true });
}

/* ─── HAMBURGER MENU ─── */
const burger   = document.getElementById('nav-burger');
const navMenu  = document.getElementById('nav-menu');
if (burger && navMenu) {
  burger.addEventListener('click', () => {
    const isOpen = navMenu.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    burger.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });
  navMenu.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('open');
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
  // Close on ESC
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && navMenu.classList.contains('open')) {
      navMenu.classList.remove('open');
      burger.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      burger.focus();
    }
  });
}

/* ─── REVEAL ON SCROLL ─── */
const revealEls = document.querySelectorAll('.reveal');
if (revealEls.length) {
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach(el => revealObs.observe(el));
}

/* ─── COUNTER ANIMATION ─── */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function animateNumber(el) {
  const target   = parseInt(el.dataset.target, 10);
  const suffix   = el.dataset.suffix || '';
  const isK      = el.dataset.format === 'k';
  const duration = 2000;
  const start    = performance.now();

  const step = (now) => {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = easeOutCubic(progress);
    const current = Math.round(eased * target);

    if (isK) {
      el.textContent = (current >= 1000)
        ? (current / 1000).toFixed(0) + 'k' + suffix
        : current + suffix;
    } else {
      el.textContent = current + suffix;
    }

    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

const counterEls = document.querySelectorAll('[data-target]');
if (counterEls.length) {
  const counterObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateNumber(entry.target);
        counterObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });
  counterEls.forEach(el => counterObs.observe(el));
}

/* ─── TESTIMONIALS CAROUSEL ─── */
const tcInner = document.getElementById('tc-inner');
const tcPrev  = document.getElementById('tc-prev');
const tcNext  = document.getElementById('tc-next');
const tcDots  = document.querySelectorAll('.tc-dot');

if (tcInner && tcPrev && tcNext) {
  let current = 0;
  const total = tcDots.length;
  let autoTimer;

  function goTo(idx) {
    current = (idx + total) % total;
    tcInner.style.transform = `translateX(-${current * 100}%)`;
    tcDots.forEach((dot, i) => {
      dot.classList.toggle('active', i === current);
      dot.setAttribute('aria-selected', i === current);
    });
  }

  function startAuto() {
    autoTimer = setInterval(() => goTo(current + 1), 6000);
  }
  function resetAuto() {
    clearInterval(autoTimer);
    startAuto();
  }

  tcNext.addEventListener('click', () => { goTo(current + 1); resetAuto(); });
  tcPrev.addEventListener('click', () => { goTo(current - 1); resetAuto(); });

  tcDots.forEach((dot, i) => {
    dot.addEventListener('click', () => { goTo(i); resetAuto(); });
  });

  // Touch swipe
  let touchStartX = 0;
  tcInner.addEventListener('touchstart', e => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  tcInner.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      diff > 0 ? goTo(current + 1) : goTo(current - 1);
      resetAuto();
    }
  });

  startAuto();
}

/* ─── FAQ ACCESSIBILITY ─── */
const faqItems = document.querySelectorAll('.faq-item');
faqItems.forEach(item => {
  const summary = item.querySelector('summary');
  if (summary) {
    item.addEventListener('toggle', () => {
      summary.setAttribute('aria-expanded', item.open);
    });
  }
});

/* ─── CONTACT FORM ─── */
const form = document.getElementById('kontakt-form');
if (form) {
  form.addEventListener('submit', e => {
    e.preventDefault();

    const btn     = document.getElementById('kf-submit');
    const btnText = document.getElementById('kf-btn-text');

    // Validate required fields
    const required = form.querySelectorAll('[required]');
    let valid = true;
    required.forEach(field => {
      field.style.borderColor = '';
      if (!field.value.trim() || (field.type === 'checkbox' && !field.checked)) {
        field.style.borderColor = '#EF4444';
        valid = false;
      }
    });
    if (!valid) return;

    // Loading state
    btn.disabled = true;
    btnText.textContent = 'Wird gesendet …';
    btn.style.opacity = '0.75';

    // Simulate submission (replace with real endpoint)
    setTimeout(() => {
      form.innerHTML = `
        <div class="form-success">
          <div class="fs-icon">✓</div>
          <h3>Vielen Dank!</h3>
          <p>
            Wir haben deine Anfrage erhalten und melden uns <strong>innerhalb von 24 Stunden</strong>
            mit einer ersten Einschätzung deiner Marketing-Situation zurück.
          </p>
        </div>
      `;
    }, 1500);
  });
}

/* ─── SOCIAL PROOF TOAST ─── */
const toastNames = [
  'Michael K. aus München',
  'Anna S. aus Hamburg',
  'Thomas B. aus Berlin',
  'Julia W. aus Frankfurt',
  'Stefan M. aus Stuttgart',
  'Lisa H. aus Düsseldorf',
  'Markus F. aus Leipzig',
  'Sarah N. aus Köln',
  'David R. aus Wien',
  'Nina T. aus Zürich',
];
const toastActions = [
  'hat gerade einen kostenlosen Audit angefordert',
  'hat sich für eine Erstberatung angemeldet',
  'hat ALWA kontaktiert',
  'interessiert sich für Google Ads',
  'fragt nach einer Meta Ads Strategie',
];

const toast     = document.getElementById('sp-toast');
const toastClose= document.getElementById('spt-close');
const toastName = document.getElementById('spt-name');
const toastAct  = document.getElementById('spt-action');

if (toast && toastName && toastAct) {
  let toastTimer;

  function showToast() {
    const name   = toastNames[Math.floor(Math.random() * toastNames.length)];
    const action = toastActions[Math.floor(Math.random() * toastActions.length)];
    toastName.textContent = name;
    toastAct.textContent  = action;
    toast.classList.add('show');

    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      scheduleNext();
    }, 5000);
  }

  function scheduleNext() {
    const delay = 15000 + Math.random() * 20000; // 15–35 seconds
    setTimeout(showToast, delay);
  }

  if (toastClose) {
    toastClose.addEventListener('click', () => {
      clearTimeout(toastTimer);
      toast.classList.remove('show');
      scheduleNext();
    });
  }

  // First toast after 8 seconds
  setTimeout(showToast, 8000);
}

/* ─── ACTIVE NAV HIGHLIGHT ─── */
const sections   = document.querySelectorAll('section[id]');
const navLinks   = document.querySelectorAll('.nav-menu a:not(.nav-cta)');

if (sections.length && navLinks.length) {
  const sectionObs = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navLinks.forEach(a => {
          const active = a.getAttribute('href') === `#${id}`;
          a.style.color = active ? 'var(--white)' : '';
        });
      }
    });
  }, { threshold: 0.4, rootMargin: '-80px 0px 0px 0px' });

  sections.forEach(s => sectionObs.observe(s));
}

/* ─── SCARCITY COUNTER (optional dynamic update) ─── */
// Creates urgency by showing a slowly decreasing number
(function initScarcity() {
  const scarcityEl = document.querySelector('.scarcity-box strong');
  if (!scarcityEl) return;

  // Store in sessionStorage so it persists within session but resets on new visit
  let slots = parseInt(sessionStorage.getItem('alwa_slots') || '3', 10);
  scarcityEl.textContent = `Nur noch ${slots} freie Beratungsplätze`;

  // Very slowly decrement (simulate live urgency) - max once per visit
  if (!sessionStorage.getItem('alwa_slots_decremented')) {
    const rand = Math.random();
    if (rand > 0.7 && slots > 1) {
      slots -= 1;
      sessionStorage.setItem('alwa_slots', slots);
      sessionStorage.setItem('alwa_slots_decremented', '1');
      scarcityEl.textContent = `Nur noch ${slots} freie Beratungsplätze`;
    }
  }
})();

/* ─── SMOOTH SCROLL FOR ANCHOR LINKS ─── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const offset = 80; // navbar height
    const top    = target.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ─── PERFORMANCE: Lazy load Unsplash images ─── */
if ('IntersectionObserver' in window) {
  const lazyImages = document.querySelectorAll('[style*="background-image"]');
  // Images with inline styles are eagerly loaded by browser, this is fine for our case.
  // For <img> tags we'd use loading="lazy" attribute (handled in HTML).
}

/* ─── FORM FIELD MICRO-INTERACTIONS ─── */
document.querySelectorAll('.kf-group input, .kf-group select, .kf-group textarea').forEach(field => {
  field.addEventListener('focus', () => {
    field.style.borderColor = '';
  });
});
