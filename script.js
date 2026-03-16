/* ═══════════════════════════════════════════════
   SCHMITT VOYAGES — interactions
   ═══════════════════════════════════════════════ */

/* ─── NAV scroll effect ─── */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

/* ─── Hamburger menu ─── */
const hamburger = document.getElementById('hamburger');
const navLinks  = document.getElementById('nav-links');
hamburger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('open');
  hamburger.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
});
navLinks.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', () => {
    navLinks.classList.remove('open');
    document.body.style.overflow = '';
  });
});

/* ─── Reveal on scroll ─── */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => e.target.classList.add('visible'), i * 80);
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ─── Counter animation ─── */
function animateCounter(el) {
  const target = parseInt(el.dataset.target, 10);
  const duration = 1800;
  const start = performance.now();
  const step = (now) => {
    const p = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(ease * target);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      animateCounter(e.target);
      counterObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-number').forEach(el => counterObserver.observe(el));

/* ─── Destinos slider (drag + buttons) ─── */
const track     = document.querySelector('.destinos-track');
const btnPrev   = document.getElementById('prev-destino');
const btnNext   = document.getElementById('next-destino');
const cardWidth = () => track.querySelector('.destino-card').offsetWidth + 20; // gap approx

btnNext.addEventListener('click', () => track.scrollBy({ left: cardWidth(), behavior: 'smooth' }));
btnPrev.addEventListener('click', () => track.scrollBy({ left: -cardWidth(), behavior: 'smooth' }));

// drag-to-scroll
let isDragging = false, startX = 0, scrollLeft = 0;
track.addEventListener('mousedown', e => {
  isDragging = true;
  startX = e.pageX - track.offsetLeft;
  scrollLeft = track.scrollLeft;
  track.style.cursor = 'grabbing';
});
track.addEventListener('mouseleave', () => { isDragging = false; track.style.cursor = 'grab'; });
track.addEventListener('mouseup',    () => { isDragging = false; track.style.cursor = 'grab'; });
track.addEventListener('mousemove',  e => {
  if (!isDragging) return;
  e.preventDefault();
  const x = e.pageX - track.offsetLeft;
  track.scrollLeft = scrollLeft - (x - startX) * 1.2;
});

/* ─── Testimonios slider ─── */
const testimonios = document.querySelectorAll('.testimonio');
const dots        = document.querySelectorAll('.dot');
let currentTestimonio = 0;
let testimonioTimer;

function showTestimonio(idx) {
  testimonios[currentTestimonio].classList.remove('active');
  dots[currentTestimonio].classList.remove('active');
  currentTestimonio = (idx + testimonios.length) % testimonios.length;
  testimonios[currentTestimonio].classList.add('active');
  dots[currentTestimonio].classList.add('active');
}

function startTestimonioAuto() {
  testimonioTimer = setInterval(() => showTestimonio(currentTestimonio + 1), 5000);
}
startTestimonioAuto();

dots.forEach(dot => {
  dot.addEventListener('click', () => {
    clearInterval(testimonioTimer);
    showTestimonio(parseInt(dot.dataset.idx, 10));
    startTestimonioAuto();
  });
});

/* ─── Contact form ─── */
const form = document.getElementById('contact-form');
form.addEventListener('submit', e => {
  e.preventDefault();
  const btn = form.querySelector('.btn-submit');
  const original = btn.textContent;
  btn.textContent = '✓ Mensaje enviado — Mathäus te contactará pronto';
  btn.style.background = '#2a7ba7';
  btn.style.borderColor = '#2a7ba7';
  btn.disabled = true;
  setTimeout(() => {
    btn.textContent = original;
    btn.style.background = '';
    btn.style.borderColor = '';
    btn.disabled = false;
    form.reset();
  }, 4000);
});

/* ─── Smooth active nav highlight ─── */
const sections = document.querySelectorAll('section[id], header[id]');
const navAs    = document.querySelectorAll('.nav-links a');
const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      navAs.forEach(a => {
        a.style.color = a.getAttribute('href') === `#${e.target.id}` ? 'var(--gold)' : '';
      });
    }
  });
}, { threshold: 0.45 });
sections.forEach(s => sectionObserver.observe(s));
