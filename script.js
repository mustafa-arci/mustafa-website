// Shared script for the homepage and all blog pages.
// Every feature checks that its elements exist, so it's safe on any page.
const $ = sel => document.querySelector(sel);
const $$ = sel => [...document.querySelectorAll(sel)];

// ---------- Footer year ----------
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// ---------- Theme toggle (remembers choice) ----------
const root = document.documentElement;
$('#themeToggle')?.addEventListener('click', () => {
  // black & gold is the default; the button switches to the ivory light theme and back
  const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) {}
});

// ---------- Mobile menu ----------
const menuBtn = $('#menuToggle');
const navLinks = $('#navLinks');
if (menuBtn && navLinks) {
  menuBtn.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  navLinks.querySelectorAll('a').forEach(a =>
    a.addEventListener('click', () => {
      navLinks.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
    })
  );
}

// ---------- Highlight active nav link (homepage sections) ----------
const sections = $$('main section[id]');
if (navLinks && sections.length) {
  const navObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      navLinks.querySelectorAll('a').forEach(a =>
        a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id)
      );
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach(s => navObserver.observe(s));
}

// ---------- Count-up stats ----------
function countUp(el) {
  const target = +el.dataset.count;
  const prefix = el.dataset.prefix || '';
  const suffix = el.dataset.suffix || '';
  const start = performance.now();
  const dur = 1600;
  const tick = now => {
    const p = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = prefix + Math.round(target * eased) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Split headings into words that rise into view ----------
if (!calm) {
  $$('.reveal h1, .reveal h2, h2.reveal').forEach(h => {
    let i = 0;
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span');
        w.className = 'w';
        const inner = document.createElement('span');
        inner.textContent = part;
        inner.style.setProperty('--wi', i++);
        w.appendChild(inner);
        frag.appendChild(w);
      });
      node.replaceWith(frag);
    });
  });
}

// ---------- Stagger sibling reveals ----------
$$('.reveal').forEach(el => {
  const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
  const idx = sibs.indexOf(el);
  if (idx > 0) {
    el.style.setProperty('--rd', (idx % 4) * 0.12 + 's');
    // drop the delay once revealed so hover effects respond instantly
    el.addEventListener('transitionend', () => el.style.setProperty('--rd', '0s'), { once: true });
  }
});

// ---------- Scroll progress, condensed header, portrait parallax ----------
const progress = document.createElement('div');
progress.className = 'progress';
document.body.prepend(progress);
const header = $('.site-header');
const photo = $('.hero-photo');
let ticking = false;
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  header?.classList.toggle('scrolled', scrollY > 40);
  if (photo && !calm && scrollY < innerHeight * 1.2) photo.style.setProperty('--py', scrollY * -0.08 + 'px');
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

// ---------- Scroll reveal ----------
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visible');
    e.target.querySelectorAll('[data-count]').forEach(countUp);
    revealObserver.unobserve(e.target);
  });
}, { threshold: 0.12 });
$$('.reveal').forEach(el => revealObserver.observe(el));

// ---------- Blog category filters ----------
const filters = $('#filters');
if (filters) {
  const items = $$('[data-category]');
  const empty = $('#emptyNote');
  filters.addEventListener('click', e => {
    const btn = e.target.closest('.filter');
    if (!btn) return;
    filters.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b === btn));
    const cat = btn.dataset.filter;
    let shown = 0;
    items.forEach(it => {
      const match = cat === 'all' || it.dataset.category === cat;
      it.hidden = !match;
      if (match) { shown++; it.classList.add('visible'); }
    });
    if (empty) empty.hidden = shown > 0;
  });
}

// ---------- Share links on articles ----------
$$('[data-share]').forEach(a => {
  const url = encodeURIComponent(location.href);
  const title = encodeURIComponent(document.title);
  a.href = a.dataset.share === 'linkedin'
    ? `https://www.linkedin.com/sharing/share-offsite/?url=${url}`
    : `https://x.com/intent/tweet?url=${url}&text=${title}`;
  a.target = '_blank';
  a.rel = 'noopener';
});

// ---------- Forms (demo) ----------
// To actually receive messages / subscribers, set the form's action to a
// Formspree endpoint (https://formspree.io) or a newsletter service.
function demoForm(formSel, noteSel, message) {
  const form = $(formSel);
  if (!form) return;
  form.addEventListener('submit', e => {
    const action = form.getAttribute('action');
    if (action && action !== '#') return; // real endpoint set: let it submit
    e.preventDefault();
    $(noteSel).textContent = message;
    form.reset();
  });
}
demoForm('#contactForm', '#formNote', 'Thank you — your message has been received. I shall be in touch shortly.');
demoForm('#newsletterForm', '#newsletterNote', 'Thank you for subscribing.');
