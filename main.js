/* ===== MAIN.JS — PD-On Interactive Logic ===== */

// ─── NAVBAR SCROLL EFFECT ───────────────────────
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// ─── HAMBURGER MENU ─────────────────────────────
const hamburger = document.getElementById('hamburger');
const navLinks = document.querySelector('.nav-links');
const navCta   = document.querySelector('.nav-cta');

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('mobile-open');
  navCta.classList.toggle('mobile-open');
});

// ─── PARTICLES ─────────────────────────────────
function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.classList.add('particle');
    p.style.left = Math.random() * 100 + '%';
    p.style.top  = Math.random() * 100 + '%';
    p.style.width = p.style.height = (Math.random() * 3 + 1) + 'px';
    p.style.animationDelay    = (Math.random() * 8) + 's';
    p.style.animationDuration = (Math.random() * 6 + 5) + 's';
    p.style.opacity = Math.random() * 0.7;
    // random colors
    const colors = ['#00e5ff', '#6c63ff', '#00ff9d', '#ffffff'];
    p.style.background = colors[Math.floor(Math.random() * colors.length)];
    container.appendChild(p);
  }
}
createParticles();

// ─── HERO COUNTER ANIMATION ─────────────────────
function animateCounters(elements) {
  elements.forEach(el => {
    const target = parseInt(el.dataset.target);
    const duration = 1500;
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      const progress = Math.min(elapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(ease * target);
      if (progress === 1) clearInterval(timer);
    }, 16);
  });
}

// Hero stat counters (trigger once)
let heroCountersDone = false;
const heroCounters = document.querySelectorAll('.hero-stats .stat-num');
function checkHeroCounters() {
  if (heroCountersDone) return;
  animateCounters(heroCounters);
  heroCountersDone = true;
}
setTimeout(checkHeroCounters, 600);

// ─── INTERSECTION OBSERVER — FADE IN ───────────
const fadeEls = document.querySelectorAll(
  '.about-card, .pipeline-step, .agent-card, .metric-card, .pricing-card'
);

fadeEls.forEach(el => el.classList.add('fade-in-up'));

const fadeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      fadeObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

fadeEls.forEach(el => fadeObserver.observe(el));

// ─── COUNT-UP (metrics section) ─────────────────
let metricsDone = false;
const metricCounters = document.querySelectorAll('.count-up');

const metricsObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !metricsDone) {
      metricsDone = true;
      animateCounters(metricCounters);
      metricsObserver.disconnect();
    }
  });
}, { threshold: 0.4 });

const metricsSection = document.getElementById('metrics');
if (metricsSection) metricsObserver.observe(metricsSection);

// ─── FORM SUBMISSION ───────────────────────────
const form  = document.getElementById('contact-form');
const toast = document.getElementById('toast');
const toastMsg = document.getElementById('toast-msg');

function showToast(msg, success = true) {
  toastMsg.textContent = msg;
  toast.style.borderColor = success ? 'var(--green)' : 'var(--red)';
  toast.style.color       = success ? 'var(--green)' : 'var(--red)';
  toast.querySelector('.toast-icon').textContent = success ? '✅' : '❌';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4000);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name  = document.getElementById('form-name').value.trim();
  const email = document.getElementById('form-email').value.trim();
  const plan  = document.getElementById('form-plan').value;

  if (!name || !email) {
    showToast('이름과 이메일을 입력해주세요.', false);
    return;
  }

  const btn = document.getElementById('form-submit');
  btn.textContent = '처리 중...';
  btn.disabled = true;

  setTimeout(() => {
    showToast(`${name}님, 베타 신청이 완료되었습니다! 이메일을 확인해 주세요.`);
    form.reset();
    btn.textContent = '베타 신청하기 🚀';
    btn.disabled = false;
  }, 1200);
});

// ─── SMOOTH PIPELINE STEP ANIMATION ───────────
const pipelineSteps = document.querySelectorAll('.pipeline-step');
const stepObserver  = new IntersectionObserver((entries) => {
  entries.forEach((entry, idx) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateX(0)';
      }, idx * 150);
      stepObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });

pipelineSteps.forEach((step, i) => {
  step.style.opacity    = '0';
  step.style.transform  = i % 2 === 0 ? 'translateX(-30px)' : 'translateX(30px)';
  step.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  stepObserver.observe(step);
});

// ─── AGENT CARD HOVER RIPPLE ───────────────────
document.querySelectorAll('.agent-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width  ) * 100;
    const y = ((e.clientY - rect.top ) / rect.height) * 100;
    card.style.setProperty('--mouse-x', x + '%');
    card.style.setProperty('--mouse-y', y + '%');
  });
});

// ─── COMPARISON TABLE ROW HIGHLIGHT ───────────
document.querySelectorAll('.comparison-table tbody tr').forEach(row => {
  row.addEventListener('mouseenter', () => {
    row.querySelectorAll('td').forEach(td => {
      td.style.background = 'rgba(255,255,255,0.025)';
    });
  });
  row.addEventListener('mouseleave', () => {
    row.querySelectorAll('td').forEach(td => {
      td.style.background = '';
    });
    const pdCell = row.querySelector('.col-pdon');
    if (pdCell) pdCell.style.background = 'rgba(0, 229, 255, 0.03)';
  });
});

// ─── NAVBAR ACTIVE LINK ─────────────────────────
const sections = document.querySelectorAll('section[id]');
const navAnchs  = document.querySelectorAll('.nav-links a');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navAnchs.forEach(a => a.style.color = '');
      const active = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
      if (active) active.style.color = 'var(--primary)';
    }
  });
}, { threshold: 0.5 });

sections.forEach(s => sectionObserver.observe(s));

// ─── PRICING CARD FEATURE UL ANIMATION ─────────
document.querySelectorAll('.plan-features li:not(.disabled)').forEach((li, idx) => {
  li.style.animationDelay = idx * 0.05 + 's';
});

// ─── DASHBOARD REAL-TIME ANIMATION ─────────────
// Simulate a progress bar incrementing
function animateDashboard() {
  const fills = document.querySelectorAll('.stat-bar-fill');
  fills.forEach(fill => {
    const originalWidth = fill.style.width;
    fill.style.width = '0%';
    setTimeout(() => {
      fill.style.width = originalWidth;
    }, 400);
  });
}
setTimeout(animateDashboard, 800);

// ─── MOBILE NAV TOGGLE ──────────────────────────
const mobileStyle = document.createElement('style');
mobileStyle.textContent = `
  @media (max-width: 768px) {
    .nav-links.mobile-open {
      display: flex !important;
      position: fixed;
      top: 0; left: 0; right: 0;
      height: 100vh;
      background: rgba(5, 11, 24, 0.97);
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 40px;
      z-index: 999;
      padding: 40px;
    }
    .nav-links.mobile-open a {
      font-size: 1.4rem;
      color: var(--text);
    }
    .nav-cta.mobile-open {
      display: block !important;
      position: fixed;
      bottom: 40px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 1000;
    }
  }
`;
document.head.appendChild(mobileStyle);

// Close mobile nav on link click
document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('mobile-open');
    navCta.classList.remove('mobile-open');
  });
});

console.log('%c🤖 PD-On | EPL AI Content Platform', 'color: #00e5ff; font-size: 18px; font-weight: bold;');
console.log('%c경기 종료 → 6분 → 유튜브 업로드 ⚡', 'color: #6c63ff; font-size: 14px;');
