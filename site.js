// Both translations share section IDs. Preserve the reading location in links.
(() => {
  const languageLinks = document.querySelectorAll('.languages a');
  const sections = [...document.querySelectorAll('main > section[id]')];

  function syncLanguageLinks() {
    let hash = window.location.hash;
    if (!hash) {
      const current = sections.filter(section => section.getBoundingClientRect().top <= 120).pop();
      hash = current ? `#${current.id}` : '';
    }
    languageLinks.forEach(link => {
      const target = new URL(link.href);
      target.hash = hash;
      link.href = target.href;
    });
  }

  syncLanguageLinks();
  window.addEventListener('hashchange', syncLanguageLinks);
  languageLinks.forEach(link => link.addEventListener('click', syncLanguageLinks));
})();

// Both languages share one GA4 stream and one opt-in on this host.
(() => {
  const measurementId = 'G-GF3P6HMQJP';
  if (!/^G-[A-Z0-9]+$/.test(measurementId) || window.location.hostname !== 'cleon-sb.github.io') return;

  const notice = document.getElementById('analytics-notice');
  const open = document.getElementById('analytics-open');
  const accept = document.getElementById('analytics-accept');
  const decline = document.getElementById('analytics-decline');
  if (!notice || !open || !accept || !decline) return;

  const preference = 'csb.analytics.v1';
  const lifetime = 180 * 86400;
  let active = false;
  let sessionChoice = null;

  function readChoice() {
    if (sessionChoice !== null) return sessionChoice;
    try {
      const saved = JSON.parse(localStorage.getItem(preference));
      if (typeof saved?.allow === 'boolean' && Number.isFinite(saved.until) && saved.until > Date.now()) return saved.allow;
    } catch { /* Private browsing or invalid data. Keep analytics off by default. */ }
    return null;
  }

  function gtag() { window.dataLayer.push(arguments); }

  function measureResearchLink(event) {
    if (!active || event.defaultPrevented) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    const url = new URL(link.href);
    const { hostname, pathname } = url;
    if (url.protocol !== 'https:') return;
    let category;
    if (hostname === 'doi.org') category = pathname.startsWith('/10.5281/zenodo.') ? 'zenodo' : 'journal';
    else if (hostname === 'arxiv.org') category = pathname.startsWith('/pdf/') ? 'arxiv_pdf' : 'arxiv';
    else if (hostname === 'github.com') category = 'github';
    else if (hostname === window.location.hostname && pathname === '/ball-fixed-point-property-ck-spaces/') category = 'project';
    else return;
    gtag('event', 'research_link', {
      content_type: category,
      link_domain: hostname,
      link_url: url.origin + pathname,
      page_language: document.documentElement.lang
    });
  }

  function start() {
    if (active) return;
    active = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_domain: 'none',
      cookie_expires: lifetime,
      cookie_update: false,
      page_location: window.location.origin + (window.location.pathname === '/index.html' ? '/' : window.location.pathname),
      page_referrer: document.referrer ? new URL(document.referrer).origin : ''
    });
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.appendChild(script);
    document.addEventListener('click', measureResearchLink);
  }

  function stop() {
    if (!active) return;
    active = false;
    window['ga-disable-' + measurementId] = true;
    document.removeEventListener('click', measureResearchLink);
    for (const cookie of ['_ga', '_ga_' + measurementId.slice(2)]) {
      document.cookie = cookie + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    }
    // Unload the tag and its automatic listeners after consent is withdrawn.
    window.location.reload();
  }

  function display(show) {
    notice.hidden = !show;
    open.setAttribute('aria-expanded', String(show));
  }

  function sync() {
    const choice = readChoice();
    display(choice === null);
    if (choice === true) start();
    else stop();
  }

  function choose(allow) {
    try {
      localStorage.setItem(preference, JSON.stringify({ allow, until: Date.now() + lifetime * 1000 }));
      sessionChoice = null;
    } catch {
      sessionChoice = allow;
      if (!allow) {
        try { localStorage.removeItem(preference); } catch { /* Storage unavailable. */ }
      }
    }
    if (open.getAttribute('aria-expanded') === 'true' && notice.contains(document.activeElement)) {
      open.focus({ preventScroll: true });
    }
    sync();
  }

  open.hidden = false;
  open.addEventListener('click', () => {
    display(notice.hidden);
    if (!notice.hidden) decline.focus({ preventScroll: true });
  });
  notice.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      display(false);
      open.focus({ preventScroll: true });
    }
  });
  accept.addEventListener('click', () => choose(true));
  decline.addEventListener('click', () => choose(false));
  window.addEventListener('storage', event => {
    if (event.key === preference || event.key === null) sync();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
  sync();
})();
