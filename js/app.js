/* ==========================================================================
   MARTIRE GENEALOGY & HERALDRY - MAIN APPLICATION SCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initLanguage();
  initTheme();
  initMobileNav();
  initLightbox();
  initDistributionTable();
  initContactForm();
  initGuestbook();
});

/* --------------------------------------------------------------------------
   1. Language Switcher (i18n)
   -------------------------------------------------------------------------- */
let currentLang = localStorage.getItem('martire_lang') || 'it';

function initLanguage() {
  // Check URL param ?lang=xx
  const urlParams = new URLSearchParams(window.location.search);
  const paramLang = urlParams.get('lang');
  if (paramLang && ['it', 'es', 'pt', 'en', 'fr'].includes(paramLang)) {
    currentLang = paramLang;
  }
  
  setLanguage(currentLang);

  // Bind language buttons
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const targetLang = e.currentTarget.getAttribute('data-lang');
      if (targetLang) {
        setLanguage(targetLang);
      }
    });
  });
}

function setLanguage(lang) {
  if (!translations[lang]) return;
  currentLang = lang;
  localStorage.setItem('martire_lang', lang);
  document.documentElement.lang = lang;

  // Update text for elements with data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (translations[lang][key]) {
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        el.placeholder = translations[lang][key];
      } else {
        el.innerHTML = translations[lang][key];
      }
    }
  });

  const h1 = document.querySelector('h1');
  if (h1) document.title = h1.textContent.trim();
  document.dispatchEvent(new Event('languagechange-martire'));

  // Update active state on language pills
  document.querySelectorAll('.lang-btn').forEach(btn => {
    if (btn.getAttribute('data-lang') === lang) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

/* --------------------------------------------------------------------------
   2. Theme Toggle (Light / Dark)
   -------------------------------------------------------------------------- */
function initTheme() {
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('martire_theme') || 
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  setTheme(savedTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'light';
      const nextTheme = current === 'dark' ? 'light' : 'dark';
      setTheme(nextTheme);
    });
  }
}

function setTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('martire_theme', theme);
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn) {
    themeBtn.innerHTML = theme === 'dark' ? '☀️' : '🌙';
  }
}

/* --------------------------------------------------------------------------
   3. Mobile Navigation
   -------------------------------------------------------------------------- */
function initMobileNav() {
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const navMenu = document.getElementById('nav-menu');

  if (mobileBtn && navMenu) {
    mobileBtn.addEventListener('click', () => {
      navMenu.classList.toggle('active');
      mobileBtn.innerHTML = navMenu.classList.contains('active') ? '✕' : '☰';
    });
  }
}

/* --------------------------------------------------------------------------
   4. Image Lightbox Viewer
   -------------------------------------------------------------------------- */
function initLightbox() {
  const modal = document.getElementById('image-modal');
  const modalImg = document.getElementById('modal-img');
  const modalCaption = document.getElementById('modal-caption');
  const modalClose = document.getElementById('modal-close');

  if (!modal) return;

  document.querySelectorAll('.zoomable-img').forEach(img => {
    img.addEventListener('click', () => {
      const src = img.getAttribute('data-src') || img.getAttribute('src');
      const caption = img.closest('.card')?.querySelector('h3, h4, div[data-i18n]:not(.zoom-overlay)');
      const title = (caption && caption.textContent.trim()) || img.getAttribute('data-title') || img.getAttribute('alt') || '';
      if (src) {
        modalImg.src = src;
        modalCaption.textContent = title;
        modal.classList.add('active');
      }
    });
  });

  const closeModal = () => modal.classList.remove('active');

  if (modalClose) modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) closeModal();
  });
}

/* --------------------------------------------------------------------------
   5. Distribution Table Search & Filter
   -------------------------------------------------------------------------- */
const distributionData = {
  it: [["Calabria", 251], ["Puglia", 152], ["Campania", 136], ["Lazio", 123], ["Lombardia", 79], ["Piemonte", 66], ["Emilia-Romagna", 46], ["Veneto", 26], ["Liguria", 22], ["Sicilia", 22], ["Toscana", 17], ["Friuli-Venezia Giulia", 15], ["Abruzzo", 6], ["Basilicata", 6], ["Umbria", 3], ["Valle d'Aosta", 3], ["Marche", 2], ["Trentino-Alto Adige", 1]],
  cs: [["Longobardi", 38], ["Pedace", 36], ["Castrovillari", 28], ["Cosenza", 25], ["Casole Bruzio", 13], ["Montalto Uffugo", 10], ["Cassano all'Ionio", 8], ["Roges", 7], ["Luzzi", 6], ["Amantea", 5], ["Belmonte Calabro", 5], ["Rossano", 5], ["Paola", 4], ["Rose", 4], ["San Pietro in Guarano", 4]],
  world: [["AR", 260], ["US", 206], ["FR", 92], ["CA", 51], ["BR", 31], ["AU", 21], ["CH", 9], ["PE", 2], ["BE", 1]] // ISO codes: the browser translates the country names
};

function initDistributionTable() {
  const tbody = document.getElementById('distribution-tbody');
  const searchInput = document.getElementById('dist-search');
  const tabBtns = document.querySelectorAll('.country-tabs .tab-btn');
  if (!tbody) return;

  let active = 'it';

  function render() {
    const query = searchInput.value.toLowerCase().trim();
    const names = new Intl.DisplayNames([currentLang], { type: 'region' });
    const label = { it: names.of('IT'), cs: 'Cosenza (CS)', world: '' };
    const rows = Object.entries(distributionData)
      .filter(([group]) => query || active === group) // a search looks everywhere
      .flatMap(([group, list]) => list.map(([place, n]) => ({ place: group === 'world' ? names.of(place) : place, group, n })))
      .filter(r => `${r.place} ${label[r.group]}`.toLowerCase().includes(query))
      .sort((a, b) => b.n - a.n);
    const max = Math.max(1, ...rows.map(r => r.n));

    tbody.replaceChildren(...rows.map(r => {
      const tr = document.createElement('tr');
      const place = document.createElement('td');
      const name = document.createElement('strong');
      name.textContent = r.place;
      place.append(name);
      if (label[r.group]) {
        const small = document.createElement('small');
        small.textContent = ` · ${label[r.group]}`;
        place.append(small);
      }
      const count = document.createElement('td');
      const row = document.createElement('div');
      row.className = 'bar-row bar-cell';
      const bar = document.createElement('i');
      bar.style.setProperty('--w', `${Math.max(1, r.n / max * 100)}%`);
      const num = document.createElement('b');
      num.textContent = r.n;
      row.append(bar, num);
      count.append(row);
      tr.append(place, count);
      return tr;
    }));
    if (!rows.length) {
      const td = tbody.insertRow().insertCell();
      td.colSpan = 2;
      td.textContent = '—';
    }
  }

  searchInput.addEventListener('input', render);
  document.addEventListener('languagechange-martire', render);
  tabBtns.forEach(btn => btn.addEventListener('click', () => {
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    active = btn.dataset.code;
    render();
  }));
  render();
}

/* --------------------------------------------------------------------------
   6. Contact / Collaborate Form Handler (sent through Web3Forms)
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('collaborate-form');
  const alertBox = document.getElementById('form-alert');
  if (!form) return;

  const t = key => translations[currentLang][key] || translations.it[key];
  const val = id => document.getElementById(id).value.trim();
  const sendBtn = document.getElementById('btn-submit-form');

  function show(key) {
    alertBox.className = 'card';
    alertBox.style.cssText = 'display:block; margin-top:1.5rem; padding:1.25rem;';
    alertBox.setAttribute('role', 'status');
    alertBox.dataset.i18n = key;
    alertBox.textContent = t(key);
  }

  // hCaptcha is contacted only once the visitor starts using the form
  let captchaAsked = false;
  function loadCaptcha() {
    if (captchaAsked) return;
    captchaAsked = true;
    const script = document.createElement('script');
    script.src = `https://js.hcaptcha.com/1/api.js?recaptchacompat=off&hl=${currentLang}`;
    script.async = true;
    document.body.appendChild(script);
  }
  form.addEventListener('focusin', loadCaptcha, { once: true });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!val('form-name') || !val('form-email') || !val('form-message')) return show('frm_required');
    const captcha = form.querySelector('textarea[name=h-captcha-response]');
    if (!captcha || !captcha.value) {
      loadCaptcha();
      return show('frm_captcha');
    }

    const data = new FormData(form);
    data.set('subject', `[Cognome Martire] ${val('form-topic')} - ${val('form-name')}`);
    sendBtn.disabled = true;
    show('frm_sending');
    try {
      const res = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message || res.status);
      form.reset();
      show('frm_sent');
    } catch (err) {
      console.error('Form error:', err);
      show('frm_failed');
    }
    if (window.hcaptcha) window.hcaptcha.reset();
    sendBtn.disabled = false;
  });

  const copyBtn = document.getElementById('btn-copy-data');
  if (copyBtn) copyBtn.addEventListener('click', () => {
    const text = `A: info@martire.it\nOggetto: [Cognome Martire] ${val('form-topic')} - ${val('form-name')}\n\nNome e Cognome: ${val('form-name')}\nEmail: ${val('form-email')}\nPaese: ${val('form-country')}\n\n${val('form-message')}`;
    navigator.clipboard.writeText(text).then(() => show('frm_copied')).catch(err => console.error('Clipboard copy error:', err));
  });
}

/* --------------------------------------------------------------------------
   7. Guestbook (Google Sheet + Apps Script, entries approved by hand)
   -------------------------------------------------------------------------- */
const GUESTBOOK_URL = 'https://script.google.com/macros/s/AKfycbzBTNNRzH4aT2go2xUmxUKIxycZKjdTQjpr7xj-zAurQrWliK54TPw11ApxDtk7xTtMvw/exec';

function initGuestbook() {
  const form = document.getElementById('guestbook-form');
  if (!form) return;
  const list = document.getElementById('gb-list');
  const status = document.getElementById('gb-status');
  const alertBox = document.getElementById('gb-alert');
  const button = form.querySelector('button');
  const t = key => translations[currentLang][key] || translations.it[key];
  let entries = [];

  function say(el, key) {
    el.hidden = !key;
    if (!key) return;
    el.dataset.i18n = key;
    el.textContent = t(key);
  }

  // textContent only: what visitors write is never read as HTML
  function render() {
    list.replaceChildren(...entries.map(f => {
      const card = document.createElement('article');
      card.className = 'card gb-entry';
      const text = document.createElement('p');
      text.textContent = f.messaggio;
      const who = document.createElement('footer');
      const name = document.createElement('strong');
      name.textContent = f.nome;
      const date = new Date(f.data).toLocaleDateString(currentLang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
      who.append(name, ` · ${[f.paese, date].filter(Boolean).join(' · ')}`);
      card.append(text, who);
      return card;
    }));
  }

  async function load() {
    try {
      if (!GUESTBOOK_URL) throw new Error('GUESTBOOK_URL missing');
      const data = await (await fetch(GUESTBOOK_URL)).json();
      if (!data.ok) throw new Error('guestbook');
      entries = data.firme;
      render();
      say(status, entries.length ? '' : 'gb_none');
    } catch (err) {
      console.error('Guestbook:', err);
      say(status, 'gb_err');
    }
  }

  form.noValidate = true;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new URLSearchParams(new FormData(form));
    if (!data.get('nome').trim() || !data.get('messaggio').trim() || !data.get('consenso')) return say(alertBox, 'gb_req');
    data.set('lingua', currentLang);
    button.disabled = true;
    say(alertBox, 'frm_sending');
    try {
      const result = await (await fetch(GUESTBOOK_URL, { method: 'POST', body: data })).json();
      if (result.ok) form.reset();
      say(alertBox, result.ok ? 'gb_sent' : result.errore === 'link' ? 'gb_link' : result.errore === 'dati' ? 'gb_req' : 'gb_fail');
    } catch (err) {
      console.error('Guestbook:', err);
      say(alertBox, 'gb_fail');
    }
    button.disabled = false;
  });

  document.addEventListener('languagechange-martire', render);
  load();
}
