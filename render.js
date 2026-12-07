// Builds every page from the files in /content (edited through /admin).
// After rendering it loads script.js, which adds the animations and interactions.
(async function () {
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);

  // ---------- helpers ----------
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = s => (s ? marked.parse(String(s)) : '');
  const mdi = s => (s ? marked.parseInline(String(s)) : '');
  const load = name => fetch('content/' + name + '.json', { cache: 'no-cache' }).then(r => r.json());
  const statusClass = s => (s === 'Operating' ? 'live' : s === 'Launching' ? 'building' : 'planned');
  const titled = (t, hl) => esc(t) + (hl ? ' <em>' + esc(hl) + '</em>' : '');
  const roman = n => {
    const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = '';
    for (const [v, s] of map) while (n >= v) { out += s; n -= v; }
    return out;
  };
  const fmtDate = d => {
    const dt = new Date(String(d).slice(0, 10) + 'T00:00:00');
    return isNaN(dt) ? esc(d) : dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  };
  const thumb = (img, label, alt) => img
    ? `<div class="post-thumb"><img src="${esc(img)}" alt="${esc(alt)}" loading="lazy"></div>`
    : `<div class="post-thumb"><span class="thumb-art">${esc(label)}</span></div>`;
  const replace = (sel, html) => { const el = document.querySelector(sel); if (el) el.outerHTML = html; };
  const fill = (sel, html) => { const el = document.querySelector(sel); if (el) el.innerHTML = html; };

  const icons = `<svg class="icon-sun" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="icon-moon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>`;

  // ---------- load content ----------
  const needsCompanies = page === 'home' || page === 'company';
  const needsPosts = page === 'home' || page === 'journal' || page === 'post';
  const [site, companiesData, postsData] = await Promise.all([
    load('site'),
    needsCompanies ? load('companies') : null,
    needsPosts ? load('posts') : null
  ]);
  const companies = companiesData ? companiesData.companies || [] : [];
  const posts = postsData
    ? (postsData.posts || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)))
    : [];

  // ---------- shared header & footer ----------
  const home = page === 'home' ? '' : './';
  const navItems = [
    [home + '#about', 'About', 'about'],
    [home + '#group', 'The Group', 'group'],
    [home + '#reach', 'Global Reach', 'reach'],
    ['journal.html', 'Journal', 'journal'],
    [home + '#contact', 'Contact', 'contact']
  ];
  const active = page === 'company' ? 'group' : (page === 'journal' || page === 'post') ? 'journal' : '';
  const logo = `<a href="./" class="logo"><span class="monogram">${esc(site.monogram)}</span><span class="logo-text"><strong>${esc(site.name)}</strong><small>${esc(site.logo_subtitle)}</small></span></a>`;

  replace('#site-header', `
  <div class="topbar"><div class="container">
    <span class="hide-sm">${esc(site.topbar)}</span>
    <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>
  </div></div>
  <header class="site-header" id="top">
    <div class="container nav">
      ${logo}
      <nav class="nav-links" id="navLinks" aria-label="Main">
        ${navItems.map(([h, l, k]) => `<a href="${h}"${k === active ? ' class="active"' : ''}>${l}</a>`).join('')}
      </nav>
      <div class="nav-actions">
        <button class="icon-btn" id="themeToggle" aria-label="Toggle dark mode">${icons}</button>
        <button class="icon-btn menu-btn" id="menuToggle" aria-label="Open menu" aria-expanded="false"><span></span><span></span></button>
      </div>
    </div>
  </header>`);

  replace('#site-footer', `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-top">
        ${logo}
        <nav class="footer-links"><a href="${home}#about">About</a><a href="${home}#group">The Group</a><a href="journal.html">Journal</a><a href="${home}#contact">Contact</a></nav>
      </div>
      <div class="footer-row">
        <p>© <span id="year"></span> ${esc(site.footer_text)}</p>
        <a href="#top">Back to top ↑</a>
      </div>
    </div>
  </footer>`);

  // ---------- reusable blocks ----------
  const companyRow = c => `<li><a class="co-link" href="company.html?c=${encodeURIComponent(c.slug)}"><div><strong>${esc(c.name)}</strong><p>${esc(c.tagline)}</p></div><i class="status ${statusClass(c.status)}" title="${esc(c.status)}"></i></a></li>`;
  const postCard = (p, i, withExcerpt = true) => `
    <a href="post.html?p=${encodeURIComponent(p.slug)}" class="post-card reveal" data-category="${esc(p.category)}">
      ${thumb(p.cover, roman(i + 1), p.title)}
      <div class="post-meta"><span class="cat">${esc(p.category)}</span><span class="dot"></span><span>${fmtDate(p.date)}</span></div>
      <h3>${esc(p.title)}</h3>
      ${withExcerpt ? `<p>${esc(p.excerpt)}</p>` : ''}
    </a>`;
  const industryNum = name => {
    const ind = (site.industries || []).find(x => x.name === name);
    return ind ? ind.numeral : '';
  };
  const socials = (site.socials || []).filter(s => s.label)
    .map(s => `<a href="${esc(s.url || '#')}"${s.url ? ' target="_blank" rel="noopener"' : ''}>${esc(s.label)}</a>`).join('');

  // =========================================================
  // HOME
  // =========================================================
  if (page === 'home') {
    document.title = site.seo_title || site.name;
    document.querySelector('meta[name=description]')?.setAttribute('content', site.seo_description || '');
    const h = site.hero || {};

    // Group companies under industries, keeping the industry order from settings
    const known = (site.industries || []).map(i => i.name);
    const groups = (site.industries || []).map(ind => ({ ind, list: companies.filter(c => c.industry === ind.name) }));
    const others = companies.filter(c => !known.includes(c.industry));
    if (others.length) groups.push({ ind: { name: 'Other', numeral: '+' }, list: others });

    fill('#home', `
    <section class="hero">
      <span class="hero-watermark" aria-hidden="true">${esc(site.monogram)}</span>
      <div class="container hero-grid">
        <div class="hero-text reveal">
          <p class="eyebrow">${esc(h.eyebrow)}</p>
          <h1>${titled(h.title, h.title_highlight)}</h1>
          <p class="lead">${mdi(h.intro)}</p>
          <div class="hero-cta">
            <a href="#contact" class="btn btn-primary">${esc(h.button_primary)}</a>
            <a href="#group" class="btn btn-ghost">${esc(h.button_secondary)}</a>
          </div>
        </div>
        <div class="hero-photo reveal">
          ${h.portrait ? `<img src="${esc(h.portrait)}" alt="Portrait of ${esc(site.name)}" />` : `<div class="photo-placeholder"><span>${esc(site.monogram)}</span><small>Your portrait here</small></div>`}
        </div>
      </div>
      <div class="stats-band"><div class="container">
        <ul class="stats reveal">
          ${(site.stats || []).map(s => `<li><strong data-count="${Number(s.value) || 0}" data-prefix="${esc(s.prefix)}" data-suffix="${esc(s.suffix)}">0</strong><span>${esc(s.label)}</span></li>`).join('')}
        </ul>
      </div></div>
    </section>

    <section class="section" id="about">
      <div class="container two-col">
        <div class="reveal">
          <p class="eyebrow">${esc(site.about.eyebrow)}</p>
          <h2>${titled(site.about.title, site.about.title_highlight)}</h2>
        </div>
        <div class="prose reveal">
          ${md(site.about.body)}
          ${site.about.signature ? `<p class="signature">${esc(site.about.signature)}</p>` : ''}
        </div>
      </div>
    </section>

    <section class="section alt" id="group">
      <div class="container">
        <div class="section-head center reveal">
          <p class="eyebrow">${esc(site.group.eyebrow)}</p>
          <h2>${esc(site.group.title)}</h2>
          <p class="muted">${esc(site.group.subtitle)}</p>
        </div>
        <div class="legend reveal">
          <span><i class="status live"></i>Operating</span>
          <span><i class="status building"></i>Launching</span>
          <span><i class="status planned"></i>Coming soon</span>
        </div>
        <div class="industries">
          ${groups.filter(g => g.list.length).map(g => `
          <article class="industry reveal">
            <header><span class="num">${esc(g.ind.numeral)}</span><h3>${esc(g.ind.name)}</h3></header>
            <ul>${g.list.map(companyRow).join('')}</ul>
          </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="section" id="approach">
      <div class="container">
        <div class="section-head center reveal">
          <p class="eyebrow">${esc(site.approach.eyebrow)}</p>
          <h2>${esc(site.approach.title)}</h2>
        </div>
        <div class="services">
          ${(site.approach.items || []).map((it, i) => `<div class="service reveal"><span class="num">${roman(i + 1).toLowerCase()}.</span><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></div>`).join('')}
        </div>
      </div>
    </section>

    <section class="section quote-band">
      <div class="container narrow">
        <figure class="quote reveal">
          <span class="quote-mark">◆</span>
          <blockquote>${esc(site.statement.text)}</blockquote>
          <figcaption><strong>${esc(site.statement.caption_bold)}</strong>${site.statement.caption ? ' &nbsp;·&nbsp; ' + esc(site.statement.caption) : ''}</figcaption>
        </figure>
      </div>
    </section>

    <section class="section" id="reach">
      <div class="container two-col">
        <div class="reveal">
          <p class="eyebrow">${esc(site.reach.eyebrow)}</p>
          <h2>${titled(site.reach.title, site.reach.title_highlight)}</h2>
          <p class="muted" style="font-family: var(--serif); font-size: 1.15rem;">${esc(site.reach.intro)}</p>
        </div>
        <ol class="timeline">
          ${(site.reach.locations || []).map(l => `<li class="reveal"><span class="t-year">${esc(l.label)}</span><div><h4>${esc(l.title)}</h4><p>${esc(l.text)}</p></div></li>`).join('')}
        </ol>
      </div>
    </section>

    ${posts.length ? `
    <section class="section alt" id="journal">
      <div class="container">
        <div class="journal-head reveal">
          <div class="section-head">
            <p class="eyebrow">${esc(site.journal.eyebrow)}</p>
            <h2>${esc(site.journal.home_title)}</h2>
          </div>
          <a href="journal.html" class="btn btn-ghost">All Articles</a>
        </div>
        <div class="posts">${posts.slice(0, 3).map((p, i) => postCard(p, i)).join('')}</div>
      </div>
    </section>` : ''}
    `);

    // Contact section (the form itself stays in index.html so Netlify can detect it)
    const ct = site.contact || {};
    fill('#contact-info', `
      <p class="eyebrow">${esc(ct.eyebrow)}</p>
      <h2>${titled(ct.title, ct.title_highlight)}</h2>
      <p class="muted" style="font-family: var(--serif); font-size: 1.15rem;">${esc(ct.intro)}</p>
      <ul class="contact-list">
        ${site.email ? `<li><span>Email</span><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></li>` : ''}
        ${site.phone ? `<li><span>Phone</span><a href="tel:${esc(String(site.phone).replace(/[^\d+]/g, ''))}">${esc(site.phone)}</a></li>` : ''}
        ${site.office ? `<li><span>Office</span>${esc(site.office)}</li>` : ''}
      </ul>
      <div class="socials">${socials}</div>`);
    const sel = document.querySelector('#contactForm select[name=subject]');
    if (sel && ct.subjects && ct.subjects.length) sel.innerHTML = ct.subjects.map(s => `<option>${esc(s)}</option>`).join('');
    if (params.has('sent')) fill('#formNote', esc(ct.thank_you));
  }

  // =========================================================
  // COMPANY
  // =========================================================
  if (page === 'company') {
    const idx = companies.findIndex(c => c.slug === params.get('c'));
    const c = companies[idx];
    if (!c) {
      fill('#app', `<section class="page-hero"><div class="container"><p class="eyebrow">Not found</p><h1>Company not found</h1><p><a class="text-link" href="./#group">Return to the group</a></p></div></section>`);
    } else {
      const prev = companies[(idx - 1 + companies.length) % companies.length];
      const next = companies[(idx + 1) % companies.length];
      const sisters = companies.filter(x => x.industry === c.industry && x.slug !== c.slug);
      const initial = c.name.charAt(0);
      document.title = `${c.name} — ${site.logo_subtitle}`;
      document.querySelector('meta[name=description]')?.setAttribute('content', c.tagline || '');

      const facts = [
        ['Industry', esc(c.industry)],
        ['Status', esc(c.status)],
        ['Market', esc(c.market)],
        ['Base', esc(c.base)],
        ['Founded', esc(c.founded)],
        ['Website', c.website ? `<a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website.replace(/^https?:\/\//, ''))}</a>` : ''],
        ['Group', `<a href="./#group">${esc(site.logo_subtitle)} Global</a>`]
      ].filter(f => f[1]);

      fill('#app', `
      <section class="co-hero">
        <span class="hero-watermark" aria-hidden="true">${esc(initial)}</span>
        <div class="container">
          <a href="./#group" class="back-link">← The Group</a>
          <div class="co-hero-text reveal">
            <p class="eyebrow">${esc(industryNum(c.industry))} &nbsp;${esc(c.industry)}</p>
            <h1>${esc(c.name)}</h1>
            <p class="lead">${esc(c.tagline)}</p>
            <span class="status-chip"><i class="status ${statusClass(c.status)}"></i>${esc(c.status)}</span>
          </div>
        </div>
      </section>

      <div class="container co-cover reveal">${thumb(c.cover, initial, c.name)}</div>

      <section class="section co-body">
        <div class="container co-grid">
          <div class="reveal">
            <p class="eyebrow">Overview</p>
            <h2>About ${esc(c.name)}</h2>
            <div class="article-body co-text">
              ${c.overview ? md(c.overview) : `<p>More about ${esc(c.name)} will be published soon.</p>`}
              ${c.vision ? `<h2>Vision</h2>${md(c.vision)}` : ''}
            </div>
          </div>
          <aside class="facts reveal" aria-label="Key facts">
            <h3>At a glance</h3>
            <ul class="contact-list">${facts.map(([k, v]) => `<li><span>${k}</span>${v}</li>`).join('')}</ul>
          </aside>
        </div>
      </section>

      ${(c.offerings || []).length ? `
      <section class="section alt">
        <div class="container">
          <div class="section-head center reveal">
            <p class="eyebrow">What We Offer</p>
            <h2>Products &amp; services</h2>
          </div>
          <div class="services">
            ${c.offerings.map((o, i) => `<div class="service reveal"><span class="num">${roman(i + 1).toLowerCase()}.</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></div>`).join('')}
          </div>
        </div>
      </section>` : ''}

      ${sisters.length ? `
      <section class="section ${(c.offerings || []).length ? '' : 'alt'}">
        <div class="container narrow">
          <div class="section-head center reveal">
            <p class="eyebrow">${esc(c.industry)}</p>
            <h2>Sister companies</h2>
          </div>
          <article class="industry reveal"><ul>${sisters.map(companyRow).join('')}</ul></article>
        </div>
      </section>` : ''}

      <nav class="co-pager container" aria-label="More companies">
        <a href="company.html?c=${encodeURIComponent(prev.slug)}" class="reveal"><small>← Previous company</small><strong>${esc(prev.name)}</strong></a>
        <a href="company.html?c=${encodeURIComponent(next.slug)}" class="reveal"><small>Next company →</small><strong>${esc(next.name)}</strong></a>
      </nav>

      <section class="section quote-band">
        <div class="container narrow">
          <figure class="quote reveal">
            <span class="quote-mark">◆</span>
            <blockquote>Interested in working with ${esc(c.name)}?</blockquote>
            <a href="./#contact" class="btn btn-ghost cta-light">Get in Touch</a>
          </figure>
        </div>
      </section>`);
    }
  }

  // =========================================================
  // JOURNAL (list of articles)
  // =========================================================
  if (page === 'journal') {
    const j = site.journal || {};
    document.title = `${j.eyebrow} — ${site.name}`;
    const cats = [...new Set(posts.map(p => p.category).filter(Boolean))];
    const [first, ...rest] = posts;
    fill('#app', `
    <section class="page-hero">
      <div class="container">
        <p class="eyebrow">${esc(j.eyebrow)}</p>
        <h1>${titled(j.page_title, j.page_title_highlight)}</h1>
        <p>${esc(j.page_intro)}</p>
        <div class="filters" id="filters">
          <button class="filter active" data-filter="all">All</button>
          ${cats.map(c => `<button class="filter" data-filter="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
      </div>
    </section>
    <section class="section">
      <div class="container">
        ${first ? `
        <article class="featured reveal" data-category="${esc(first.category)}">
          <a href="post.html?p=${encodeURIComponent(first.slug)}">${thumb(first.cover, 'I', first.title)}</a>
          <div>
            <div class="post-meta"><span class="cat">${esc(first.category)}</span><span class="dot"></span><span>${fmtDate(first.date)}</span>${first.read_time ? `<span class="dot"></span><span>${esc(first.read_time)}</span>` : ''}</div>
            <h2><a href="post.html?p=${encodeURIComponent(first.slug)}">${esc(first.title)}</a></h2>
            <p>${esc(first.excerpt)}</p>
            <a href="post.html?p=${encodeURIComponent(first.slug)}" class="card-link">Read Article →</a>
          </div>
        </article>` : '<p class="muted" style="text-align:center">No articles yet.</p>'}
        <div class="posts listing" id="postList">${rest.map((p, i) => postCard(p, i + 1)).join('')}</div>
        <p class="muted" id="emptyNote" hidden style="text-align:center; font-family: var(--serif); font-size: 1.15rem;">No articles in this category yet.</p>
      </div>
    </section>`);
    fill('#newsletterTitle', esc(j.newsletter_title));
    fill('#newsletterText', esc(j.newsletter_text));
    if (params.has('subscribed')) fill('#newsletterNote', 'Thank you for subscribing.');
  }

  // =========================================================
  // POST (single article)
  // =========================================================
  if (page === 'post') {
    const idx = posts.findIndex(p => p.slug === params.get('p'));
    const p = posts[idx];
    if (!p) {
      fill('#app', `<section class="page-hero"><div class="container"><p class="eyebrow">Not found</p><h1>Article not found</h1><p><a class="text-link" href="journal.html">Back to the Journal</a></p></div></section>`);
    } else {
      document.title = `${p.title} — ${site.name}`;
      document.querySelector('meta[name=description]')?.setAttribute('content', p.excerpt || '');
      const more = posts.filter(x => x.slug !== p.slug).slice(0, 2);
      fill('#app', `
      <article>
        <header class="article-header container">
          <div class="post-meta"><span class="cat">${esc(p.category)}</span><span class="dot"></span><span>${fmtDate(p.date)}</span>${p.read_time ? `<span class="dot"></span><span>${esc(p.read_time)}</span>` : ''}</div>
          <h1>${esc(p.title)}</h1>
          ${p.excerpt ? `<p class="dek">${esc(p.excerpt)}</p>` : ''}
          <div class="byline"><span class="monogram">${esc(site.monogram)}</span>By ${esc(site.name)}</div>
        </header>
        <div class="article-cover container">${thumb(p.cover, roman(idx + 1), p.title)}</div>
        <div class="article-body container">${md(p.body)}</div>
        <div class="article-end container">
          <a href="journal.html" class="card-link">← Back to the Journal</a>
          <div class="share"><span>Share</span><a href="#" data-share="linkedin">LinkedIn</a><a href="#" data-share="x">X</a></div>
        </div>
      </article>
      ${more.length ? `
      <section class="section">
        <div class="container">
          <div class="section-head center"><p class="eyebrow">Continue Reading</p><h2>More from the Journal</h2></div>
          <div class="posts">${more.map(m => postCard(m, posts.indexOf(m), false)).join('')}</div>
        </div>
      </section>` : ''}`);
    }
  }

  // ---------- jump to #section now that it exists, then start animations ----------
  if (location.hash) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const target = document.querySelector(location.hash);
    if (target) {
      // jump now, then again once fonts/images have settled the layout
      const settle = () => window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - 70,
        behavior: 'instant'
      });
      settle();
      document.fonts?.ready.then(settle);
      setTimeout(settle, 400);
    }
  }
  const s = document.createElement('script');
  s.src = 'script.js';
  document.body.appendChild(s);
})().catch(err => {
  console.error(err);
  const app = document.querySelector('#app, #home');
  if (app) app.innerHTML = '<p style="padding:120px 24px;text-align:center">Sorry — the page content could not be loaded. Please refresh.</p>';
});
