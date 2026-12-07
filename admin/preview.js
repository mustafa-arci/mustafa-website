// Live preview for the admin panel: shows a company page or article
// in the real website design while you type.
(function () {
  // Use the website's own stylesheet and fonts inside the preview
  CMS.registerPreviewStyle('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Inter:wght@300;400;500;600&display=swap');
  CMS.registerPreviewStyle('/style.css');
  CMS.registerPreviewStyle(
    'body{animation:none;background:var(--bg)}' +
    '.reveal{opacity:1!important;transform:none!important}' +
    '.hero-watermark{display:none}' +
    '.preview-note{font:500 11px Inter,sans-serif;letter-spacing:.2em;text-transform:uppercase;text-align:center;padding:10px;background:#0b0b0c;color:#c8a96a}',
    { raw: true }
  );

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = s => (s ? marked.parse(String(s)) : '');
  const statusClass = s => (s === 'Operating' ? 'live' : s === 'Launching' ? 'building' : 'planned');
  const roman = n => ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'][n - 1] || String(n);
  const fmtDate = d => {
    const dt = new Date(String(d || '').slice(0, 10) + 'T00:00:00');
    return isNaN(dt) ? '' : dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' });
  };
  const toJS = v => (v && v.toJS ? v.toJS() : v);
  const asset = (props, path) => (path ? props.getAsset(path).toString() : '');
  const thumb = (url, label) => url
    ? `<div class="post-thumb"><img src="${esc(url)}" alt=""></div>`
    : `<div class="post-thumb"><span class="thumb-art">${esc(label)}</span></div>`;
  const view = html => h('div', { dangerouslySetInnerHTML: { __html: '<div class="preview-note">Preview — this is how the page will look</div>' + html } });

  // ---------- Company page ----------
  const CompanyPreview = createClass({
    render: function () {
      const d = toJS(this.props.entry.get('data')) || {};
      const name = d.name || 'Company name';
      const initial = name.charAt(0);
      const offerings = (d.offerings || []).filter(o => o && (o.title || o.text));
      const facts = [
        ['Industry', d.industry], ['Status', d.status], ['Market', d.market],
        ['Based in', d.base], ['Founded', d.founded], ['Website', d.website]
      ].filter(f => f[1]);

      return view(`
        <section class="co-hero">
          <div class="container">
            <span class="back-link">← The Group</span>
            <div class="co-hero-text">
              <p class="eyebrow">${esc(d.industry)}</p>
              <h1>${esc(name)}</h1>
              <p class="lead">${esc(d.tagline)}</p>
              <span class="status-chip"><i class="status ${statusClass(d.status)}"></i>${esc(d.status)}</span>
            </div>
          </div>
        </section>
        <div class="container co-cover">${thumb(asset(this.props, d.cover), initial)}</div>
        <section class="section co-body">
          <div class="container co-grid">
            <div>
              <p class="eyebrow">Overview</p>
              <h2>About ${esc(name)}</h2>
              <div class="article-body co-text">
                ${d.overview ? md(d.overview) : `<p>More about ${esc(name)} will be published soon.</p>`}
                ${d.vision ? `<h2>Vision</h2>${md(d.vision)}` : ''}
              </div>
            </div>
            <aside class="facts" style="position:static">
              <h3>At a glance</h3>
              <ul class="contact-list">${facts.map(f => `<li><span>${f[0]}</span>${esc(f[1])}</li>`).join('')}</ul>
            </aside>
          </div>
        </section>
        ${offerings.length ? `
        <section class="section alt">
          <div class="container">
            <div class="section-head center"><p class="eyebrow">What We Offer</p><h2>Products &amp; services</h2></div>
            <div class="services">${offerings.map((o, i) => `<div class="service"><span class="num">${roman(i + 1)}.</span><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p></div>`).join('')}</div>
          </div>
        </section>` : ''}`);
    }
  });

  // ---------- Article ----------
  const ArticlePreview = createClass({
    render: function () {
      const d = toJS(this.props.entry.get('data')) || {};
      return view(`
        <article>
          <header class="article-header container">
            <div class="post-meta"><span class="cat">${esc(d.category)}</span><span class="dot"></span><span>${fmtDate(d.date)}</span>${d.read_time ? `<span class="dot"></span><span>${esc(d.read_time)}</span>` : ''}</div>
            <h1>${esc(d.title || 'Article title')}</h1>
            ${d.excerpt ? `<p class="dek">${esc(d.excerpt)}</p>` : ''}
            <div class="byline"><span class="monogram">MA</span>By Mustafa ARCI</div>
          </header>
          <div class="article-cover container">${thumb(asset(this.props, d.cover), 'I')}</div>
          <div class="article-body container">${md(d.body)}</div>
        </article>`);
    }
  });

  CMS.registerPreviewTemplate('companies', CompanyPreview);
  CMS.registerPreviewTemplate('articles', ArticlePreview);
})();
