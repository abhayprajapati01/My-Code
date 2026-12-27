/*
 * Website dashboard: traffic (Google Analytics 4), keywords (Google Search Console),
 * blog publishing (GitHub) and security checks.
 *
 * Security model
 * - This page is public, but it contains no data and no secrets. Numbers appear only after you
 *   sign in with a Google account that already has access to your GA4 property / Search Console
 *   site. Posts can be published only with a GitHub token that can write to your repository.
 * - Tokens stay in this browser. The Content-Security-Policy in backyard-of-site/index.html only allows
 *   network requests to Google's APIs and GitHub, so a token cannot be sent anywhere else.
 * - Everything shown comes from APIs and is rendered as text (textContent), never as HTML.
 *   The blog preview escapes all HTML before applying a small set of Markdown rules.
 * - The dashboard opens only after you log in with your own username and password. That password
 *   is the encryption key (PBKDF2-SHA256, 600,000 rounds → AES-256-GCM) for the GitHub token kept
 *   on this device, so without it the token is unreadable. Too many wrong tries lock the screen,
 *   and after 10 the stored token is erased.
 * - The Google token and the unlocked key live only in memory. After 15 minutes without activity
 *   the dashboard locks itself and forgets both.
 */
(() => {
  'use strict';

  // Refuse to run inside a frame (clickjacking protection; meta CSP cannot set frame-ancestors).
  if (window.top !== window.self) {
    document.body.textContent = 'This page cannot be shown inside a frame.';
    return;
  }

  const IDLE_LIMIT_MS = 15 * 60 * 1000;
  const KEY = { cfg: 'ap_admin_cfg', gh: 'ap_admin_gh', watch: 'ap_admin_watch', range: 'ap_admin_range', index: 'ap_admin_index', draft: 'ap_admin_draft:' };
  const GOOGLE_SCOPES = 'https://www.googleapis.com/auth/analytics.readonly https://www.googleapis.com/auth/webmasters.readonly';
  const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
  const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
  const SITE_ORIGIN = 'https://www.abhayprajapati.in';

  // ---------- small helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);

  function el(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'style') node.style.cssText = v; // CSSOM is allowed by the strict CSP; style attributes are not
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      node.append(kid instanceof Node ? kid : String(kid));
    }
    return node;
  }

  const numFmt = new Intl.NumberFormat('en-IN');
  const nf = (n) => numFmt.format(Math.round(Number(n) || 0));
  const pct = (n) => ((Number(n) || 0) * 100).toFixed(1) + '%';
  const dur = (sec) => { sec = Math.round(Number(sec) || 0); return Math.floor(sec / 60) + 'm ' + String(sec % 60).padStart(2, '0') + 's'; };

  function isoDate(d) {
    // Date in India time, YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
  }
  function daysAgo(n) { return new Date(Date.now() - n * 86400000); }

  let toastTimer;
  function toast(msg, kind) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast'; }, kind === 'bad' ? 7000 : 3500);
  }

  function header(title, sub, ...actions) {
    return el('div', { class: 'head' },
      el('div', null, el('h1', { text: title }), sub ? el('p', { text: sub }) : null),
      el('div', { class: 'head-actions' }, ...actions));
  }
  function card(title, small, ...kids) {
    return el('section', { class: 'card' }, title ? el('h2', null, el('span', { text: title }), small ? el('small', { text: small }) : null) : null, ...kids);
  }
  function notice(title, text, ...extra) {
    return el('div', { class: 'notice' }, el('h2', { text: title }), el('p', { text }), ...extra);
  }
  function errorBox(err) {
    const box = notice('Something went wrong', String((err && err.message) || err));
    box.classList.add('error');
    return box;
  }
  function loading(text) { return el('div', { class: 'loading', text: text || 'Loading…' }); }
  function badge(text, kind) { return el('span', { class: 'badge ' + (kind || ''), text }); }

  // ---------- storage ----------
  function store(kind) { try { return kind === 'local' ? localStorage : sessionStorage; } catch (e) { return null; } }
  function readJSON(key, fallback) { try { return JSON.parse(store('local').getItem(key)) ?? fallback; } catch (e) { return fallback; } }
  function writeJSON(key, value) { try { store('local').setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } }

  // The site owner's own visits are not counted in analytics.
  try { localStorage.setItem('ap_no_track', '1'); } catch (e) { /* ignore */ }

  // ---------- config ----------
  let siteCfg = {};
  let cfg = {};
  async function loadConfig() {
    try {
      const r = await fetch('/assets/site-config.json', { cache: 'no-cache', credentials: 'omit' });
      if (r.ok) siteCfg = await r.json();
    } catch (e) { /* offline */ }
    cfg = { ...siteCfg, ...readJSON(KEY.cfg, {}) };
  }
  const repo = () => cfg.github_repo || '';
  const branch = () => cfg.github_branch || 'main';

  const VALIDATORS = {
    ga_measurement_id: (v) => !v || /^G-[A-Z0-9]{4,16}$/.test(v),
    ga_property_id: (v) => !v || /^\d{5,15}$/.test(v),
    gsc_site: (v) => !v || /^(sc-domain:[a-z0-9.-]+|https:\/\/[a-z0-9.-]+\/)$/.test(v),
    google_client_id: (v) => !v || /^[0-9a-z-]+\.apps\.googleusercontent\.com$/.test(v),
    github_repo: (v) => /^[A-Za-z0-9-]+\/[A-Za-z0-9._-]+$/.test(v),
    github_owner: (v) => /^[A-Za-z0-9-]+$/.test(v),
    github_branch: (v) => /^[A-Za-z0-9._/-]+$/.test(v),
  };

  // ---------- Google ----------
  let gToken = null; // { value, exp } — memory only
  const googleReady = () => !!(gToken && Date.now() < gToken.exp);

  function googleSignIn() {
    if (!cfg.google_client_id) { toast('Add your Google OAuth client ID in Settings first.', 'bad'); location.hash = '#settings'; return; }
    if (!(window.google && google.accounts && google.accounts.oauth2)) { toast('Google sign-in is still loading. Try again in a moment.', 'bad'); return; }
    const client = google.accounts.oauth2.initTokenClient({
      client_id: cfg.google_client_id,
      scope: GOOGLE_SCOPES,
      prompt: '',
      callback: (resp) => {
        if (resp.error) { toast('Google sign-in failed: ' + resp.error, 'bad'); return; }
        gToken = { value: resp.access_token, exp: Date.now() + (Number(resp.expires_in) - 60) * 1000 };
        renderConn();
        route();
      },
      error_callback: (e) => toast('Google sign-in closed: ' + (e && e.type), 'bad'),
    });
    client.requestAccessToken();
  }
  function googleSignOut() {
    if (gToken && window.google && google.accounts && google.accounts.oauth2) google.accounts.oauth2.revoke(gToken.value, () => {});
    gToken = null;
    renderConn();
    route();
  }

  async function gapi(url, body) {
    if (!googleReady()) { gToken = null; renderConn(); throw new Error('Your Google session expired. Sign in again.'); }
    const r = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: 'Bearer ' + gToken.value, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'omit',
      cache: 'no-store',
    });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { gToken = null; renderConn(); }
    if (!r.ok) throw new Error((j.error && j.error.message) || ('Google API error ' + r.status));
    return j;
  }
  const ga = (body, realtime) => gapi('https://analyticsdata.googleapis.com/v1beta/properties/' + encodeURIComponent(cfg.ga_property_id) + (realtime ? ':runRealtimeReport' : ':runReport'), body);
  const gsc = (body) => gapi('https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(cfg.gsc_site) + '/searchAnalytics/query', body);

  function gaRows(report) {
    return (report.rows || []).map((row) => ({
      d: (row.dimensionValues || []).map((x) => x.value),
      m: (row.metricValues || []).map((x) => Number(x.value)),
    }));
  }

  function googleGate(what) {
    return notice('Sign in with Google', 'Sign in with the Google account that owns ' + what + '. Nothing is stored; the sign-in lasts about an hour.',
      el('button', { class: 'btn primary', onclick: googleSignIn, text: 'Sign in with Google' }));
  }

  // ---------- GitHub ----------
  let ghToken = null;
  let ghUser = null;
  let ghTokenExpiry = null;
  // The token is stored only inside the encrypted vault (see "Dashboard login" below).
  async function saveGhToken(token) {
    if (!vaultKey) throw new Error('Dashboard is locked.');
    vaultData.gh = token || null;
    ghToken = vaultData.gh;
    ghUser = null;
    ghTokenExpiry = null;
    await sealVault();
  }

  async function gh(path, opts) {
    if (!ghToken) throw new Error('Add your GitHub token in Settings.');
    opts = opts || {};
    const r = await fetch('https://api.github.com' + path, {
      method: opts.method || 'GET',
      headers: {
        Authorization: 'Bearer ' + ghToken,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'omit',
      cache: 'no-store',
    });
    const exp = r.headers.get('github-authentication-token-expiration');
    if (exp) ghTokenExpiry = exp;
    if (r.status === 204) return null;
    const j = await r.json().catch(() => null);
    if (!r.ok) {
      const e = new Error((j && j.message) || ('GitHub error ' + r.status));
      e.status = r.status;
      throw e;
    }
    return j;
  }
  async function ghWhoAmI() {
    if (!ghToken) return null;
    if (!ghUser) ghUser = await gh('/user');
    return ghUser;
  }

  function b64encodeBytes(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  const b64encode = (text) => b64encodeBytes(new TextEncoder().encode(text));
  const b64decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
  const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

  async function ghGetFile(path) {
    const j = await gh('/repos/' + repo() + '/contents/' + encPath(path) + '?ref=' + encodeURIComponent(branch()));
    return { sha: j.sha, text: b64decode(j.content || ''), path: j.path };
  }
  async function ghPutFile(path, contentB64, message, sha) {
    return gh('/repos/' + repo() + '/contents/' + encPath(path), {
      method: 'PUT',
      body: { message, content: contentB64, branch: branch(), ...(sha ? { sha } : {}) },
    });
  }
  async function ghExists(path) {
    try { await gh('/repos/' + repo() + '/contents/' + encPath(path) + '?ref=' + encodeURIComponent(branch())); return true; }
    catch (e) { if (e.status === 404) return false; throw e; }
  }

  function githubGate() {
    return notice('Connect GitHub', 'Publishing posts and the repository checks need a GitHub token. Add it in Settings; it stays in this browser.',
      el('a', { class: 'btn primary', href: '#settings', text: 'Open Settings' }));
  }

  // ---------- connection panel ----------
  function renderConn() {
    const box = $('#conn');
    box.replaceChildren(
      el('div', { class: 'conn-row' },
        el('span', null, el('span', { class: 'dot' + (googleReady() ? ' on' : '') }), 'Google'),
        googleReady()
          ? el('button', { class: 'btn small', onclick: googleSignOut, text: 'Sign out' })
          : el('button', { class: 'btn small', onclick: googleSignIn, text: 'Sign in' })),
      el('div', { class: 'conn-row' },
        el('span', null, el('span', { class: 'dot' + (ghToken ? ' on' : '') }), 'GitHub'),
        el('a', { class: 'btn small', href: '#settings', text: ghToken ? 'Token set' : 'Add token' })),
      el('button', { class: 'btn small', onclick: () => lockNow('Dashboard locked.'), text: '🔒 Lock dashboard' }),
    );
  }

  // ---------- idle lock ----------
  let lastActive = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach((ev) => window.addEventListener(ev, () => { lastActive = Date.now(); }, { passive: true }));
  setInterval(() => {
    if (vaultKey && Date.now() - lastActive >= IDLE_LIMIT_MS) lockNow('Locked after 15 minutes without activity.');
  }, 15000);

  // ---------- Dashboard login (encrypted vault on this device) ----------
  const VAULT_KEY = 'ap_admin_vault';
  const FAIL_KEY = 'ap_admin_fails';
  const PBKDF2_ITER = 600000;
  const MAX_FAILS = 10;
  const COMMON_WORDS = ['password', 'passw0rd', '123456', '12345678', 'qwerty', 'admin', 'letmein', 'welcome', 'iloveyou', 'abc123', 'abhay', 'prajapati', 'dashboard', 'github', 'google'];
  let vaultKey = null;  // non-extractable CryptoKey, memory only
  let vaultData = null; // { gh } once unlocked
  const utf8 = new TextEncoder();
  const fromB64 = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0));

  // Remove any token left in plain storage by the earlier version of this page.
  try { sessionStorage.removeItem('ap_admin_gh'); localStorage.removeItem('ap_admin_gh'); } catch (e) { /* ignore */ }

  function readVault() {
    try { const v = JSON.parse(localStorage.getItem(VAULT_KEY)); return v && v.v === 1 && v.salt && v.ct ? v : null; } catch (e) { return null; }
  }
  async function deriveKey(user, password, salt, iterations) {
    const base = await crypto.subtle.importKey('raw', utf8.encode(user.toLowerCase() + '\u0000' + password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function sealVault(meta) {
    const v = meta || readVault();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, vaultKey, utf8.encode(JSON.stringify(vaultData)));
    localStorage.setItem(VAULT_KEY, JSON.stringify({ v: 1, user: v.user, salt: v.salt, iter: v.iter, iv: b64encodeBytes(iv), ct: b64encodeBytes(new Uint8Array(ct)) }));
  }
  async function createVault(user, password, keepData) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    vaultKey = await deriveKey(user, password, salt, PBKDF2_ITER);
    vaultData = keepData || { gh: null };
    await sealVault({ user, salt: b64encodeBytes(salt), iter: PBKDF2_ITER });
  }
  async function openVault(user, password) {
    const v = readVault();
    const key = await deriveKey(user, password, fromB64(v.salt), v.iter);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(v.iv) }, key, fromB64(v.ct)); // throws if wrong
    vaultKey = key;
    vaultData = JSON.parse(new TextDecoder().decode(plain));
  }
  function wipeVault() {
    try { localStorage.removeItem(VAULT_KEY); localStorage.removeItem(FAIL_KEY); } catch (e) { /* ignore */ }
  }
  function failState() { try { return JSON.parse(localStorage.getItem(FAIL_KEY)) || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } }
  function recordFail() {
    const f = failState();
    f.n += 1;
    // 5 tries free, then 30 s, 1 min, 2 min, 4 min… (max 15 min) between tries
    f.until = f.n >= 5 ? Date.now() + Math.min(15 * 60, 30 * Math.pow(2, f.n - 5)) * 1000 : 0;
    localStorage.setItem(FAIL_KEY, JSON.stringify(f));
    return f;
  }

  function passwordProblems(user, pw) {
    const out = [];
    const low = pw.toLowerCase();
    if (pw.length < 12) out.push('at least 12 characters');
    if (!/[a-z]/.test(pw)) out.push('a small letter');
    if (!/[A-Z]/.test(pw)) out.push('a capital letter');
    if (!/\d/.test(pw)) out.push('a number');
    if (!/[^A-Za-z0-9]/.test(pw)) out.push('a symbol like ! @ # $');
    if (user && user.length >= 3 && low.includes(user.toLowerCase())) out.push('not your username');
    if (COMMON_WORDS.some((w) => low.includes(w))) out.push('no easy words (password, admin, your name…)');
    if (/(.)\1\1/.test(pw)) out.push('no character 3 times in a row');
    if (/(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf)/i.test(pw)) out.push('no sequences like 1234 or abcd');
    return out;
  }
  const validUser = (u) => /^[A-Za-z0-9._-]{3,32}$/.test(u);

  function lockNow(message) {
    if (gToken && window.google && google.accounts && google.accounts.oauth2) google.accounts.oauth2.revoke(gToken.value, () => {});
    gToken = null;
    vaultKey = null;
    vaultData = null;
    ghToken = null;
    ghUser = null;
    trafficSpikes = null;
    $('#main').replaceChildren();
    showLock();
    if (message) toast(message);
  }

  function unlocked() {
    ghToken = vaultData.gh || null;
    lastActive = Date.now();
    $('#lock').hidden = true;
    $('#lock').replaceChildren();
    $('#app').hidden = false;
    renderConn();
    route();
  }

  function showLock() {
    $('#app').hidden = true;
    const box = $('#lock');
    box.hidden = false;
    box.replaceChildren(readVault() ? loginForm() : setupForm());
    const first = box.querySelector('input');
    if (first) first.focus();
  }

  function lockCard(title, sub, ...kids) {
    return el('div', { class: 'lock-card' },
      el('img', { src: '/assets/brand/favicon.svg', alt: '', width: 40, height: 40 }),
      el('h1', { text: title }), el('p', { class: 'muted', text: sub }), ...kids);
  }

  function setupForm() {
    const user = el('input', { class: 'input', autocomplete: 'username', maxlength: 32, 'aria-label': 'Username', spellcheck: 'false' });
    const pw = el('input', { class: 'input', type: 'password', autocomplete: 'new-password', maxlength: 128, 'aria-label': 'Password' });
    const pw2 = el('input', { class: 'input', type: 'password', autocomplete: 'new-password', maxlength: 128, 'aria-label': 'Repeat password' });
    const rules = el('ul', { class: 'rules' });
    const msg = el('div', { class: 'lock-msg', role: 'alert' });
    const btn = el('button', { class: 'btn primary', type: 'submit', text: 'Create login' });
    const drawRules = () => {
      const probs = passwordProblems(user.value.trim(), pw.value);
      rules.replaceChildren(...['at least 12 characters', 'a small letter', 'a capital letter', 'a number', 'a symbol like ! @ # $'].map((r) =>
        el('li', { class: probs.includes(r) ? '' : 'ok', text: (probs.includes(r) ? '○ ' : '✓ ') + r })),
      ...probs.filter((r) => !['at least 12 characters', 'a small letter', 'a capital letter', 'a number', 'a symbol like ! @ # $'].includes(r)).map((r) => el('li', { class: 'bad', text: '✕ ' + r })));
    };
    user.addEventListener('input', drawRules);
    pw.addEventListener('input', drawRules);
    drawRules();
    const form = el('form', { class: 'form', novalidate: true },
      el('label', { class: 'field' }, 'Choose a username', user),
      el('label', { class: 'field' }, 'Choose a strong password', pw, rules),
      el('label', { class: 'field' }, 'Repeat password', pw2),
      msg, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const u = user.value.trim();
      msg.textContent = '';
      if (!validUser(u)) { msg.textContent = 'Username: 3–32 letters, numbers, dot, dash or underscore.'; return; }
      const probs = passwordProblems(u, pw.value);
      if (probs.length) { msg.textContent = 'Password needs: ' + probs.join(', ') + '.'; return; }
      if (pw.value !== pw2.value) { msg.textContent = 'The two passwords are different.'; return; }
      btn.disabled = true; btn.textContent = 'Securing…';
      try { await createVault(u, pw.value); unlocked(); toast('Login created. Write your password somewhere safe (a password manager).', 'ok'); }
      catch (err) { msg.textContent = 'Could not create login: ' + err.message; btn.disabled = false; btn.textContent = 'Create login'; }
    });
    return lockCard('Set up your dashboard login', 'First time on this device. This username and password protect the dashboard and encrypt your GitHub token here.', form);
  }

  function loginForm() {
    const user = el('input', { class: 'input', autocomplete: 'username', maxlength: 32, 'aria-label': 'Username', spellcheck: 'false' });
    const pw = el('input', { class: 'input', type: 'password', autocomplete: 'current-password', maxlength: 128, 'aria-label': 'Password' });
    const msg = el('div', { class: 'lock-msg', role: 'alert' });
    const btn = el('button', { class: 'btn primary', type: 'submit', text: 'Unlock' });
    let timer;
    const showWait = () => {
      clearInterval(timer);
      const tick = () => {
        const left = Math.ceil((failState().until - Date.now()) / 1000);
        if (left > 0) { btn.disabled = true; msg.textContent = 'Too many wrong tries. Try again in ' + left + ' s.'; }
        else { btn.disabled = false; clearInterval(timer); if (/Try again in/.test(msg.textContent)) msg.textContent = ''; }
      };
      tick();
      timer = setInterval(tick, 1000);
    };
    const form = el('form', { class: 'form', novalidate: true },
      el('label', { class: 'field' }, 'Username', user),
      el('label', { class: 'field' }, 'Password', pw),
      msg, btn,
      el('button', { type: 'button', class: 'linkish', text: 'Forgot password?', onclick: () => {
        if (!window.confirm('Reset the dashboard login on this device?\n\nYour saved GitHub token will be erased, and you will need to paste it again after choosing a new password. Your website and posts are not affected.')) return;
        wipeVault();
        showLock();
      } }));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (failState().until > Date.now()) return showWait();
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        await openVault(user.value.trim(), pw.value);
        localStorage.removeItem(FAIL_KEY);
        clearInterval(timer);
        unlocked();
      } catch (err) {
        const f = recordFail();
        pw.value = '';
        btn.textContent = 'Unlock';
        btn.disabled = false;
        if (f.n >= MAX_FAILS) {
          wipeVault();
          showLock();
          toast('10 wrong tries: the saved GitHub token on this device was erased for safety.', 'bad');
          return;
        }
        msg.textContent = 'Wrong username or password. ' + (MAX_FAILS - f.n) + ' tries left before the saved token is erased.';
        if (f.until) showWait();
        pw.focus();
      }
    });
    if (failState().until > Date.now()) showWait();
    return lockCard('Dashboard locked', 'Log in to continue.', form);
  }

  // ---------- charts ----------
  function lineChart(series, labels) {
    // series: [{ name, color, values: [] }]
    const W = 800, H = 220, P = { l: 40, r: 10, t: 10, b: 24 };
    const max = Math.max(1, ...series.flatMap((s) => s.values));
    const niceMax = (() => { const p = Math.pow(10, Math.floor(Math.log10(max))); return Math.ceil(max / p) * p; })();
    const n = labels.length;
    const x = (i) => P.l + (n <= 1 ? 0 : (i * (W - P.l - P.r)) / (n - 1));
    const y = (v) => H - P.b - (v / niceMax) * (H - P.t - P.b);
    const NS = 'http://www.w3.org/2000/svg';
    const s = (tag, attrs) => { const node = document.createElementNS(NS, tag); for (const k in attrs) node.setAttribute(k, attrs[k]); return node; };
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': series.map((x) => x.name).join(' and ') + ' per day' });
    for (let k = 0; k <= 4; k++) {
      const v = (niceMax * k) / 4;
      svg.append(s('line', { x1: P.l, x2: W - P.r, y1: y(v), y2: y(v), class: k ? 'grid-line' : 'axis' }));
      const t = s('text', { x: P.l - 6, y: y(v) + 3, 'text-anchor': 'end' });
      t.textContent = nf(v);
      svg.append(t);
    }
    const step = Math.max(1, Math.ceil(n / 8));
    labels.forEach((lab, i) => {
      if (i % step && i !== n - 1) return;
      const t = s('text', { x: x(i), y: H - 6, 'text-anchor': i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle' });
      t.textContent = lab;
      svg.append(t);
    });
    series.forEach((ser) => {
      const d = ser.values.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
      svg.append(s('path', { d, fill: 'none', stroke: ser.color, 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' }));
    });
    const tip = el('div', { class: 'chart-tip', text: 'Hover the chart to see each day.' });
    const guide = s('line', { y1: P.t, y2: H - P.b, stroke: '#3a3b40', 'stroke-width': 1, visibility: 'hidden', 'vector-effect': 'non-scaling-stroke' });
    svg.append(guide);
    svg.addEventListener('pointermove', (ev) => {
      const rect = svg.getBoundingClientRect();
      const px = ((ev.clientX - rect.left) / rect.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (n - 1))));
      guide.setAttribute('x1', x(i)); guide.setAttribute('x2', x(i)); guide.setAttribute('visibility', 'visible');
      tip.textContent = labels[i] + ' — ' + series.map((ser) => ser.name + ': ' + nf(ser.values[i])).join(' · ');
    });
    svg.addEventListener('pointerleave', () => guide.setAttribute('visibility', 'hidden'));
    const legend = el('div', { class: 'legend' }, series.map((ser) => el('span', null, el('i', { style: 'background:' + ser.color }), ser.name)));
    return el('div', { class: 'chart' }, legend, svg, tip);
  }

  function barList(rows, fmt) {
    if (!rows.length) return el('div', { class: 'empty', text: 'No data yet.' });
    const max = Math.max(1, ...rows.map((r) => r.value));
    return el('div', { class: 'bars' }, rows.map((r) => el('div', { class: 'bar-row' },
      el('span', { class: 'name', title: r.name, text: r.name || '(not set)' }),
      el('span', { class: 'num', text: (fmt || nf)(r.value) }),
      el('span', { class: 'track' }, el('span', { class: 'fill', style: 'width:' + ((r.value / max) * 100).toFixed(1) + '%' })))));
  }

  function kpi(label, value, delta, opts) {
    opts = opts || {};
    let deltaNode = null;
    if (delta != null && isFinite(delta)) {
      const good = opts.lowerIsBetter ? delta < 0 : delta > 0;
      const shown = opts.absDelta ? (delta > 0 ? '+' : '') + delta.toFixed(1) : (delta > 0 ? '+' : '') + (delta * 100).toFixed(0) + '%';
      deltaNode = el('div', { class: 'delta ' + (Math.abs(delta) < 1e-9 ? '' : good ? 'up' : 'down'), text: shown + ' vs previous period' });
    } else if (opts.note) {
      deltaNode = el('div', { class: 'delta', text: opts.note });
    }
    return el('div', { class: 'card kpi' + (opts.live ? ' live' : '') },
      el('div', { class: 'label' }, opts.live ? el('span', { class: 'pulse' }) : null, label),
      el('div', { class: 'value', text: value }),
      deltaNode);
  }
  const change = (a, b) => (b ? (a - b) / b : null);

  function rangeSelector(current, onPick) {
    return el('div', { class: 'seg', role: 'group', 'aria-label': 'Date range' },
      [7, 28, 90].map((d) => el('button', { class: d === current ? 'on' : '', 'aria-pressed': String(d === current), text: d + ' days', onclick: () => onPick(d) })));
  }
  function currentRange() { const v = Number(store('session') && store('session').getItem(KEY.range)); return [7, 28, 90].includes(v) ? v : 28; }
  function setRange(d) { try { sessionStorage.setItem(KEY.range, String(d)); } catch (e) { /* ignore */ } route(); }

  // Traffic anomalies, shared with the Security tab
  let trafficSpikes = null;
  function findSpikes(labels, values) {
    const sorted = [...values].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] || 0;
    const limit = Math.max(50, median * 5);
    return labels.map((l, i) => ({ date: l, value: values[i] })).filter((p) => p.value > limit);
  }

  // ---------- Traffic tab ----------
  async function renderOverview(main) {
    const days = currentRange();
    main.append(header('Traffic', 'Who visits your website, from Google Analytics 4.', rangeSelector(days, setRange)));
    if (!cfg.ga_property_id) {
      main.append(notice('Connect Google Analytics', 'Add your GA4 property ID and Measurement ID in Settings. Visitor counting starts once the Measurement ID is saved to the website.',
        el('a', { class: 'btn primary', href: '#settings', text: 'Open Settings' })));
      return;
    }
    if (!googleReady()) { main.append(googleGate('your Google Analytics property')); return; }
    const wait = loading('Loading traffic…');
    main.append(wait);

    const cur = { startDate: (days - 1) + 'daysAgo', endDate: 'today' };
    const prev = { startDate: (2 * days - 1) + 'daysAgo', endDate: days + 'daysAgo' };
    const metrics = ['activeUsers', 'newUsers', 'sessions', 'screenPageViews', 'averageSessionDuration', 'engagementRate'].map((name) => ({ name }));
    const top = (dim, metric, limit) => ga({ dateRanges: [cur], dimensions: [{ name: dim }], metrics: [{ name: metric }], limit: limit || 10, orderBys: [{ metric: { metricName: metric }, desc: true }] });

    const [tot, totPrev, daily, pages, sources, countries, devices, live] = await Promise.all([
      ga({ dateRanges: [cur], metrics }),
      ga({ dateRanges: [prev], metrics }),
      ga({ dateRanges: [cur], dimensions: [{ name: 'date' }], metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }], orderBys: [{ dimension: { dimensionName: 'date' } }], keepEmptyRows: true }),
      ga({ dateRanges: [cur], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], limit: 15, orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }] }),
      top('sessionSourceMedium', 'sessions'),
      top('country', 'activeUsers'),
      top('deviceCategory', 'activeUsers', 5),
      ga({ metrics: [{ name: 'activeUsers' }] }, true).catch(() => null),
    ]);
    wait.remove();

    const t = (gaRows(tot)[0] || { m: [] }).m;
    const p = (gaRows(totPrev)[0] || { m: [] }).m;
    const liveUsers = live ? ((gaRows(live)[0] || { m: [0] }).m[0] || 0) : null;

    main.append(el('div', { class: 'grid kpis' },
      kpi('Visitors right now', liveUsers == null ? '—' : nf(liveUsers), null, { live: true, note: 'Active in the last 30 minutes' }),
      kpi('Visitors', nf(t[0]), change(t[0], p[0])),
      kpi('New visitors', nf(t[1]), change(t[1], p[1])),
      kpi('Visits (sessions)', nf(t[2]), change(t[2], p[2])),
      kpi('Page views', nf(t[3]), change(t[3], p[3])),
      kpi('Avg. visit time', dur(t[4]), change(t[4], p[4])),
      kpi('Engaged visits', pct(t[5]), change(t[5], p[5])),
    ));

    // Fill missing days so the chart has a point for every day
    const map = new Map(gaRows(daily).map((r) => [r.d[0], r.m]));
    const labels = [], users = [], views = [];
    for (let i = days - 1; i >= 0; i--) {
      const iso = isoDate(daysAgo(i));
      const key = iso.replace(/-/g, '');
      const m = map.get(key) || [0, 0];
      labels.push(iso.slice(5));
      users.push(m[0]);
      views.push(m[1]);
    }
    trafficSpikes = findSpikes(labels, views);
    main.append(card('Visitors per day', 'Last ' + days + ' days', lineChart([
      { name: 'Visitors', color: '#3b82f6', values: users },
      { name: 'Page views', color: '#34d399', values: views },
    ], labels)));
    if (trafficSpikes.length) {
      main.append(notice('Unusual traffic spike', 'Page views jumped far above normal on ' + trafficSpikes.map((s) => s.date + ' (' + nf(s.value) + ')').join(', ') +
        '. This is often a post being shared, but can also be bots. Check Sources below and the Security tab.'));
    }

    const pageRows = gaRows(pages);
    main.append(el('div', { class: 'grid two' },
      card('Top pages', 'Page views', barList(pageRows.map((r) => ({ name: r.d[0], value: r.m[0] })))),
      card('Where visitors come from', 'Visits', barList(gaRows(sources).map((r) => ({ name: r.d[0], value: r.m[0] })))),
    ), el('div', { class: 'grid two' },
      card('Countries', 'Visitors', barList(gaRows(countries).map((r) => ({ name: r.d[0], value: r.m[0] })))),
      card('Devices', 'Visitors', barList(gaRows(devices).map((r) => ({ name: r.d[0], value: r.m[0] })))),
    ));
  }

  // ---------- Keywords tab ----------
  async function renderKeywords(main) {
    const days = currentRange();
    main.append(header('Keywords', 'What people search on Google to find you, from Search Console.', rangeSelector(days, setRange)));
    if (!cfg.gsc_site) { main.append(notice('Connect Search Console', 'Add your Search Console property in Settings.', el('a', { class: 'btn primary', href: '#settings', text: 'Open Settings' }))); return; }
    if (!googleReady()) { main.append(googleGate('your Search Console property')); return; }
    const wait = loading('Loading keywords…');
    main.append(wait);

    // Search Console data is 2–3 days behind
    const end = 2;
    const range = (offset) => ({ startDate: isoDate(daysAgo(end + offset + days - 1)), endDate: isoDate(daysAgo(end + offset)) });
    const cur = range(0), prev = range(days);
    const q = (r, dims, rowLimit) => gsc({ ...r, dimensions: dims, rowLimit: rowLimit || 1000 });
    const [tot, totPrev, daily, queries, queriesPrev, pages] = await Promise.all([
      q(cur, []), q(prev, []), q(cur, ['date']), q(cur, ['query']), q(prev, ['query']), q(cur, ['page'], 25),
    ]);
    wait.remove();

    const T = (tot.rows || [])[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const P = (totPrev.rows || [])[0] || {};
    main.append(el('div', { class: 'grid kpis' },
      kpi('Clicks from Google', nf(T.clicks), change(T.clicks, P.clicks)),
      kpi('Times shown on Google', nf(T.impressions), change(T.impressions, P.impressions)),
      kpi('Click rate', pct(T.ctr), change(T.ctr, P.ctr)),
      kpi('Average position', T.position ? T.position.toFixed(1) : '—', P.position && T.position ? T.position - P.position : null, { lowerIsBetter: true, absDelta: true }),
    ));

    const dmap = new Map((daily.rows || []).map((r) => [r.keys[0], r]));
    const labels = [], clicks = [], impr = [];
    for (let i = end + days - 1; i >= end; i--) {
      const iso = isoDate(daysAgo(i));
      const r = dmap.get(iso) || {};
      labels.push(iso.slice(5)); clicks.push(r.clicks || 0); impr.push(r.impressions || 0);
    }
    main.append(card('Google search per day', cur.startDate + ' → ' + cur.endDate + ' (Search Console is ~2 days behind)', lineChart([
      { name: 'Shown', color: '#60a5fa', values: impr },
      { name: 'Clicks', color: '#34d399', values: clicks },
    ], labels)));

    const qRows = (queries.rows || []).map((r) => ({ query: r.keys[0], clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }));
    const prevMap = new Map((queriesPrev.rows || []).map((r) => [r.keys[0].toLowerCase(), r]));
    const curMap = new Map(qRows.map((r) => [r.query.toLowerCase(), r]));

    // Watchlist
    let watch = readJSON(KEY.watch, []);
    const watchCard = card('Keywords you are tracking', 'Position: lower is better');
    const drawWatch = () => {
      const input = el('input', { class: 'input', placeholder: 'Add a keyword, e.g. abhay prajapati', maxlength: 120, 'aria-label': 'Keyword to track' });
      const add = () => {
        const v = input.value.trim().toLowerCase().replace(/\s+/g, ' ');
        if (!v) return;
        if (!watch.includes(v)) { watch = [...watch, v].slice(0, 50); writeJSON(KEY.watch, watch); }
        drawWatch();
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
      const rows = watch.map((k) => {
        const c = curMap.get(k), p = prevMap.get(k);
        const moved = c && p ? p.position - c.position : null;
        return el('tr', null,
          el('td', { class: 'wrap', text: k }),
          el('td', { class: 'n', text: c ? c.position.toFixed(1) : '—' }),
          el('td', { class: 'n' }, moved == null ? (c ? badge('new', 'info') : badge('not ranking yet', '')) :
            badge((moved >= 0 ? '▲ ' : '▼ ') + Math.abs(moved).toFixed(1), moved > 0.05 ? 'ok' : moved < -0.05 ? 'bad' : '')),
          el('td', { class: 'n', text: c ? nf(c.impressions) : '0' }),
          el('td', { class: 'n', text: c ? nf(c.clicks) : '0' }),
          el('td', { class: 'n' }, el('button', { class: 'btn small', 'aria-label': 'Stop tracking ' + k, text: 'Remove', onclick: () => { watch = watch.filter((x) => x !== k); writeJSON(KEY.watch, watch); drawWatch(); } })));
      });
      watchCard.replaceChildren(watchCard.firstChild,
        el('div', { class: 'head-actions', style: 'margin-bottom:12px' }, input, el('button', { class: 'btn primary', text: 'Track', onclick: add })),
        watch.length
          ? el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' },
            el('thead', null, el('tr', null, el('th', { text: 'Keyword' }), el('th', { class: 'n', text: 'Position' }), el('th', { class: 'n', text: 'Change' }), el('th', { class: 'n', text: 'Shown' }), el('th', { class: 'n', text: 'Clicks' }), el('th'))),
            el('tbody', null, rows)))
          : el('div', { class: 'empty', text: 'Add the keywords you want to rank for. You will see their Google position and how it moves.' }));
    };
    drawWatch();
    main.append(watchCard);

    // Opportunities: already shown, but not yet in the top 3
    const opps = qRows.filter((r) => r.position >= 4 && r.position <= 20 && r.impressions >= 5).sort((a, b) => b.impressions - a.impressions).slice(0, 10);
    main.append(card('Quick wins', 'Keywords close to the top — improve the page that ranks for them',
      opps.length ? el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' },
        el('thead', null, el('tr', null, el('th', { text: 'Keyword' }), el('th', { class: 'n', text: 'Position' }), el('th', { class: 'n', text: 'Shown' }), el('th', { text: 'Tip' }))),
        el('tbody', null, opps.map((r) => el('tr', null,
          el('td', { class: 'wrap', text: r.query }),
          el('td', { class: 'n', text: r.position.toFixed(1) }),
          el('td', { class: 'n', text: nf(r.impressions) }),
          el('td', { class: 'muted', text: r.position > 10 ? 'Page 2: write a post focused on this' : 'Page 1: use it in a title or heading' }))))))
        : el('div', { class: 'empty', text: 'No quick wins yet. They show up as Google starts showing your pages.' })));

    // All keywords, filterable and sortable
    const allCard = card('All keywords', qRows.length + ' keywords');
    let sortKey = 'clicks', sortDesc = true, filter = '';
    const tbody = el('tbody');
    const draw = () => {
      const rows = qRows.filter((r) => r.query.toLowerCase().includes(filter))
        .sort((a, b) => (sortDesc ? -1 : 1) * (a[sortKey] > b[sortKey] ? 1 : a[sortKey] < b[sortKey] ? -1 : 0)).slice(0, 200);
      tbody.replaceChildren(...(rows.length ? rows.map((r) => el('tr', null,
        el('td', { class: 'wrap', text: r.query }), el('td', { class: 'n', text: nf(r.clicks) }), el('td', { class: 'n', text: nf(r.impressions) }),
        el('td', { class: 'n', text: pct(r.ctr) }), el('td', { class: 'n', text: r.position.toFixed(1) })))
        : [el('tr', null, el('td', { colspan: 5, class: 'empty', text: 'No keywords match.' }))]));
    };
    const th = (label, key) => el('th', { class: 'n sortable', text: label, tabindex: 0, onclick: () => { sortDesc = sortKey === key ? !sortDesc : key !== 'position'; sortKey = key; draw(); } });
    const search = el('input', { class: 'input', placeholder: 'Filter keywords…', 'aria-label': 'Filter keywords', style: 'margin-bottom:12px' });
    search.addEventListener('input', () => { filter = search.value.trim().toLowerCase(); draw(); });
    allCard.append(search, el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' },
      el('thead', null, el('tr', null, el('th', { text: 'Keyword' }), th('Clicks', 'clicks'), th('Shown', 'impressions'), th('Click rate', 'ctr'), th('Position', 'position'))), tbody)));
    draw();
    main.append(allCard);

    main.append(card('Pages that rank on Google', 'Clicks', barList((pages.rows || []).map((r) => ({ name: r.keys[0].replace(/^https?:\/\/[^/]+/, '') || '/', value: r.clicks })))));
  }

  // ---------- Posts tab: numbers for each blog post ----------
  // URL Inspection allows 2,000 checks a day, so results are kept on this device and refreshed on request.
  const inspectUrl = (path) => gapi('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { inspectionUrl: SITE_ORIGIN + path, siteUrl: cfg.gsc_site });
  const postPath = (u) => u.replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, '').replace(/\/?$/, '/');

  async function renderPosts(main) {
    const days = currentRange();
    main.append(header('Posts', 'Visitors, Google search and index status for every blog post.', rangeSelector(days, setRange)));
    if (!cfg.ga_property_id && !cfg.gsc_site) {
      main.append(notice('Connect Google', 'Add your Analytics and Search Console details in Settings.', el('a', { class: 'btn primary', href: '#settings', text: 'Open Settings' })));
      return;
    }
    if (!googleReady()) { main.append(googleGate('your Analytics and Search Console')); return; }
    const wait = loading('Loading posts…');
    main.append(wait);

    const gscRange = { startDate: isoDate(daysAgo(days + 1)), endDate: isoDate(daysAgo(2)) };
    const blogOnly = [{ filters: [{ dimension: 'page', operator: 'contains', expression: '/blog/' }] }];
    const need = (ok, what) => (ok ? null : Promise.reject(new Error(what + ' is not connected in Settings.')));
    const [postsRes, gaRes, pageRes, queryRes] = await Promise.allSettled([
      fetch('/blog/posts.json', { cache: 'no-cache', credentials: 'omit' }).then((r) => { if (!r.ok) throw new Error('Could not load the list of posts (' + r.status + ').'); return r.json(); }),
      need(cfg.ga_property_id, 'Google Analytics') || ga({
        dateRanges: [{ startDate: (days - 1) + 'daysAgo', endDate: 'today' }],
        dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }, { name: 'activeUsers' }], limit: 5000,
        dimensionFilter: { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'BEGINS_WITH', value: '/blog/' } } },
      }),
      need(cfg.gsc_site, 'Search Console') || gsc({ ...gscRange, dimensions: ['page'], dimensionFilterGroups: blogOnly, rowLimit: 5000 }),
      need(cfg.gsc_site, 'Search Console') || gsc({ ...gscRange, dimensions: ['page', 'query'], dimensionFilterGroups: blogOnly, rowLimit: 25000 }),
    ]);
    wait.remove();
    if (postsRes.status === 'rejected') throw postsRes.reason;
    const gaOk = gaRes.status === 'fulfilled';
    const gscOk = pageRes.status === 'fulfilled' && queryRes.status === 'fulfilled';
    if (!gaOk) main.append(notice('Visitor numbers are missing', gaRes.reason.message));
    if (!gscOk) main.append(notice('Google search numbers are missing', (pageRes.reason || queryRes.reason).message));

    const cache = readJSON(KEY.index, {});
    const posts = new Map(postsRes.value.map((p) => [p.url, {
      ...p, views: 0, users: 0, clicks: 0, impressions: 0, posSum: 0, queries: [], index: cache[p.url] || null,
    }]));
    if (gaOk) for (const r of gaRows(gaRes.value)) {
      const p = posts.get(postPath(r.d[0]));
      if (p) { p.views += r.m[0]; p.users += r.m[1]; }
    }
    if (gscOk) {
      for (const r of pageRes.value.rows || []) {
        const p = posts.get(postPath(r.keys[0]));
        if (p) { p.clicks += r.clicks; p.impressions += r.impressions; p.posSum += r.position * r.impressions; }
      }
      for (const r of queryRes.value.rows || []) {
        const p = posts.get(postPath(r.keys[0]));
        if (p) p.queries.push({ query: r.keys[1].toLowerCase(), clicks: r.clicks, impressions: r.impressions, position: r.position });
      }
    }
    const list = [...posts.values()];
    for (const p of list) {
      p.position = p.impressions ? p.posSum / p.impressions : null;
      p.queries.sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions);
    }
    const sum = (k) => list.reduce((n, p) => n + p[k], 0);

    const kpis = el('div', { class: 'grid kpis' });
    const drawKpis = () => {
      const checked = list.filter((p) => p.index);
      kpis.replaceChildren(
        kpi('Posts', nf(list.length)),
        kpi('Post views', gaOk ? nf(sum('views')) : '—'),
        kpi('Clicks from Google', gscOk ? nf(sum('clicks')) : '—'),
        kpi('Posts shown on Google', gscOk ? nf(list.filter((p) => p.impressions).length) : '—'),
        kpi('Indexed', checked.length ? nf(checked.filter((p) => p.index.ok).length) + ' / ' + nf(checked.length) : '—', null, { note: checked.length ? 'of posts checked' : 'Not checked yet' }));
    };

    const indexCell = (p) => {
      if (!p.index) return el('td', null, badge('Not checked'));
      const link = /^https:\/\/search\.google\.com\//.test(p.index.link || '') ? p.index.link : null;
      return el('td', { title: 'Checked ' + new Date(p.index.t).toLocaleString() + (p.index.crawled ? '. Google last visited ' + new Date(p.index.crawled).toLocaleDateString() : '') },
        badge(p.index.ok ? 'Indexed' : 'Not indexed', p.index.ok ? 'ok' : 'warn'),
        p.index.ok ? null : el('div', { class: 'muted', text: p.index.state }),
        !p.index.ok && link ? el('a', { href: link, target: '_blank', rel: 'noopener noreferrer', text: 'Request indexing ↗' }) : null);
    };
    const keywordCell = (p) => {
      const td = el('td', { class: 'wrap' });
      if (!p.keywords.length && !p.queries.length) { td.append(el('span', { class: 'muted', text: '—' })); return td; }
      if (p.keywords.length) {
        const hit = p.queries.find((q) => q.query === p.keywords[0].toLowerCase());
        td.append(el('div', { title: 'Also targeting: ' + p.keywords.slice(1).join(', ') }, p.keywords[0], ' ',
          hit ? badge('#' + hit.position.toFixed(1), hit.position <= 10 ? 'ok' : 'info') : gscOk ? badge('not ranking yet') : null));
      }
      if (p.queries.length) td.append(el('div', { class: 'muted', text: 'Top search: ' + p.queries[0].query + ' (#' + p.queries[0].position.toFixed(1) + ')' }));
      return td;
    };

    let sortKey = 'views', sortDesc = true, filter = '';
    const tbody = el('tbody');
    const draw = () => {
      const val = (p) => (p[sortKey] == null ? (sortDesc ? -Infinity : Infinity) : p[sortKey]);
      const rows = list.filter((p) => (p.title + ' ' + p.keywords.join(' ')).toLowerCase().includes(filter))
        .sort((a, b) => { const x = val(a), y = val(b); return x === y ? 0 : (x > y ? 1 : -1) * (sortDesc ? -1 : 1); });
      tbody.replaceChildren(...(rows.length ? rows.map((p) => el('tr', null,
        el('td', { class: 'wrap' }, el('a', { href: p.url, target: '_blank', rel: 'noopener', text: p.title }), el('div', { class: 'muted', text: p.date })),
        el('td', { class: 'n', text: gaOk ? nf(p.views) : '—' }),
        el('td', { class: 'n', text: gaOk ? nf(p.users) : '—' }),
        el('td', { class: 'n', text: gscOk ? nf(p.clicks) : '—' }),
        el('td', { class: 'n', text: gscOk ? nf(p.impressions) : '—' }),
        el('td', { class: 'n', text: p.position ? p.position.toFixed(1) : '—' }),
        keywordCell(p), indexCell(p)))
        : [el('tr', null, el('td', { colspan: 8, class: 'empty', text: 'No posts match.' }))]));
    };
    const th = (label, key) => {
      const sort = () => { sortDesc = sortKey === key ? !sortDesc : key !== 'position'; sortKey = key; draw(); };
      return el('th', { class: 'n sortable', text: label, tabindex: 0, onclick: sort, onkeydown: (e) => { if (e.key === 'Enter') sort(); } });
    };

    const search = el('input', { class: 'input', placeholder: 'Filter by title or keyword…', 'aria-label': 'Filter posts' });
    search.addEventListener('input', () => { filter = search.value.trim().toLowerCase(); draw(); });
    const btnCheck = el('button', { class: 'btn primary', text: 'Check index status', disabled: !cfg.gsc_site });
    btnCheck.addEventListener('click', async () => {
      btnCheck.disabled = true;
      let next = 0, done = 0, failed = null;
      const worker = async () => {
        while (next < list.length && !failed) {
          const p = list[next++];
          try {
            const res = (await inspectUrl(p.url)).inspectionResult || {};
            const s = res.indexStatusResult || {};
            p.index = { ok: s.verdict === 'PASS', state: s.coverageState || 'Unknown', crawled: s.lastCrawlTime || null, link: res.inspectionResultLink || null, t: Date.now() };
            btnCheck.textContent = 'Checking ' + (++done) + ' / ' + list.length;
          } catch (e) { failed = e; }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker(), worker()]);
      writeJSON(KEY.index, Object.fromEntries(list.filter((p) => p.index).map((p) => [p.url, p.index])));
      btnCheck.disabled = false;
      btnCheck.textContent = 'Check index status';
      drawKpis();
      draw();
      if (failed) toast('Index check stopped: ' + failed.message, 'bad'); else toast('Checked ' + done + ' posts.', 'ok');
    });

    drawKpis();
    draw();
    main.append(kpis, card('All posts', 'Last ' + days + ' days. Google search data is ~2 days behind',
      el('div', { class: 'head-actions', style: 'margin-bottom:12px' }, search, btnCheck),
      el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' },
        el('thead', null, el('tr', null, el('th', { text: 'Post', style: 'min-width:220px' }), th('Views', 'views'), th('Visitors', 'users'), th('Google clicks', 'clicks'), th('Shown', 'impressions'), th('Position', 'position'), el('th', { text: 'Target keyword' }), el('th', { text: 'Google index' }))), tbody))));
  }

  // ---------- Markdown preview (safe) ----------
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function safeUrl(u) {
    // u is already HTML-escaped. Allow only web links, site paths, anchors and email.
    if (/[\\\s]/.test(u)) return null;
    return /^(https?:\/\/|\/(?!\/)|#|mailto:)/i.test(u) ? u : null;
  }
  function inlineMd(text) {
    const codes = [];
    let t = text.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    // Links and images become placeholders so the bold/italic rules never touch their URLs.
    const tags = [];
    const hold = (html) => { tags.push(html); return '\u0001' + (tags.length - 1) + '\u0001'; };
    t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, u) => { const s = safeUrl(u); return s ? hold('<img src="' + s + '" alt="' + alt + '" loading="lazy">') : alt; });
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, label, u) => { const s = safeUrl(u); return s ? hold('<a href="' + s + '" target="_blank" rel="noopener noreferrer">') + label + hold('</a>') : label; });
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>').replace(/(^|[^_\w])_([^_\s][^_]*?)_(?!\w)/g, '$1<em>$2</em>');
    t = t.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    t = t.replace(/\u0001(\d+)\u0001/g, (_, i) => tags[Number(i)]);
    return t.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + codes[Number(i)] + '</code>');
  }
  function markdownToSafeHtml(src) {
    const lines = escapeHtml(src.replace(/\r\n?/g, '\n')).split('\n');
    const out = [];
    let para = [], list = null, inCode = false, code = [];
    const flushPara = () => { if (para.length) { out.push('<p>' + inlineMd(para.join(' ')) + '</p>'); para = []; } };
    const flushList = () => { if (list) { out.push('<' + list.tag + '>' + list.items.map((i) => '<li>' + inlineMd(i) + '</li>').join('') + '</' + list.tag + '>'); list = null; } };
    for (const line of lines) {
      if (/^```/.test(line)) {
        if (inCode) { out.push('<pre><code>' + code.join('\n') + '</code></pre>'); code = []; inCode = false; }
        else { flushPara(); flushList(); inCode = true; }
        continue;
      }
      if (inCode) { code.push(line); continue; }
      let m;
      if (!line.trim()) { flushPara(); flushList(); continue; }
      if ((m = line.match(/^(#{1,6})\s+(.*)$/))) { flushPara(); flushList(); const n = m[1].length; out.push('<h' + n + '>' + inlineMd(m[2]) + '</h' + n + '>'); continue; }
      if (/^(-{3,}|\*{3,})\s*$/.test(line)) { flushPara(); flushList(); out.push('<hr>'); continue; }
      if ((m = line.match(/^&gt;\s?(.*)$/))) { flushPara(); flushList(); out.push('<blockquote>' + inlineMd(m[1]) + '</blockquote>'); continue; }
      if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) { flushPara(); if (!list || list.tag !== 'ul') { flushList(); list = { tag: 'ul', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushPara(); if (!list || list.tag !== 'ol') { flushList(); list = { tag: 'ol', items: [] }; } list.items.push(m[1]); continue; }
      flushList();
      para.push(line.trim());
    }
    if (inCode) out.push('<pre><code>' + code.join('\n') + '</code></pre>');
    flushPara(); flushList();
    return out.join('\n');
  }

  // ---------- front matter ----------
  function parsePost(text) {
    const m = text.replace(/\r\n?/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
    const fm = [];
    let body = text;
    if (m) {
      body = m[2].replace(/^\n/, '');
      for (const line of m[1].split('\n')) {
        const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
        if (kv) fm.push([kv[1], kv[2]]);
        else if (fm.length) fm[fm.length - 1][1] += '\n' + line; // keep multi-line values intact
      }
    }
    const get = (k) => { const e = fm.find((x) => x[0] === k); return e ? e[1] : ''; };
    const scalar = (raw) => {
      raw = (raw || '').trim();
      if (/^".*"$/.test(raw)) { try { return JSON.parse(raw); } catch (e) { return raw.slice(1, -1); } }
      if (/^'.*'$/.test(raw)) return raw.slice(1, -1).replace(/''/g, "'");
      return raw.replace(/\s+#.*$/, '');
    };
    const tagsRaw = get('tags').trim();
    const tags = tagsRaw.startsWith('[') ? tagsRaw.slice(1, -1).split(',').map(scalar).filter(Boolean) : tagsRaw ? tagsRaw.split(/\s+/) : [];
    return {
      fm,
      body,
      title: scalar(get('title')),
      description: scalar(get('description')),
      tags,
      image: scalar(get('image')),
      image_alt: scalar(get('image_alt')),
      published: scalar(get('published')) !== 'false',
    };
  }
  const yamlStr = (s) => JSON.stringify(String(s)); // JSON strings are valid YAML double-quoted strings
  function buildPost(post, original) {
    const managed = ['title', 'description', 'tags', 'image', 'image_alt', 'published', 'last_modified_at', 'layout'];
    const lines = [
      'title: ' + yamlStr(post.title),
      'description: ' + yamlStr(post.description),
      'tags: [' + post.tags.map(yamlStr).join(', ') + ']',
    ];
    if (post.image) lines.push('image: ' + yamlStr(post.image));
    if (post.image && post.image_alt) lines.push('image_alt: ' + yamlStr(post.image_alt));
    if (post.last_modified_at) lines.push('last_modified_at: ' + post.last_modified_at);
    if (!post.published) lines.push('published: false');
    // Keep any other settings that were already in the post
    for (const [k, v] of (original ? original.fm : [])) if (!managed.includes(k)) lines.push(k + ': ' + v);
    const keptModified = original && !post.last_modified_at && original.fm.find((x) => x[0] === 'last_modified_at');
    if (keptModified) lines.push('last_modified_at: ' + keptModified[1]);
    return '---\n' + lines.join('\n') + '\n---\n\n' + post.body.replace(/\s+$/, '') + '\n';
  }
  function slugify(s) {
    return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
  }
  const postUrl = (path) => '/blog/' + path.replace(/^_posts\//, '').replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.(md|markdown)$/, '') + '/';

  // ---------- Blog tab ----------
  async function renderBlog(main, sub) {
    if (!ghToken) { main.append(header('Blog', 'Write and publish posts.')); main.append(githubGate()); return; }
    if (sub[0] === 'new') return renderEditor(main, null);
    if (sub[0] === 'edit' && sub[1]) return renderEditor(main, decodeURIComponent(sub.slice(1).join('/')));

    main.append(header('Blog', 'Write and publish posts. They go live about a minute after you publish.',
      el('a', { class: 'btn', href: '/blog/', target: '_blank', rel: 'noopener', text: 'View blog ↗' }),
      el('a', { class: 'btn primary', href: '#blog/new', text: 'New post' })));
    const wait = loading('Loading posts…');
    main.append(wait);
    let list = [];
    try { list = await gh('/repos/' + repo() + '/contents/_posts?ref=' + encodeURIComponent(branch())); }
    catch (e) { if (e.status !== 404) throw e; }
    const files = (Array.isArray(list) ? list : []).filter((f) => f.type === 'file' && /\.(md|markdown)$/.test(f.name)).sort((a, b) => b.name.localeCompare(a.name));
    wait.remove();
    if (!files.length) { main.append(notice('No posts yet', 'Write your first post.', el('a', { class: 'btn primary', href: '#blog/new', text: 'New post' }))); return; }

    const tbody = el('tbody');
    main.append(card(null, null, el('div', { class: 'tbl-wrap' }, el('table', { class: 'tbl' },
      el('thead', null, el('tr', null, el('th', { text: 'Date' }), el('th', { text: 'Title' }), el('th', { text: 'Status' }), el('th'))), tbody))));
    const rows = files.map((f) => {
      const titleCell = el('td', { class: 'wrap muted', text: f.name });
      const statusCell = el('td', null, badge('…'));
      tbody.append(el('tr', null,
        el('td', { class: 'mono', text: f.name.slice(0, 10) }), titleCell, statusCell,
        el('td', { class: 'n' },
          el('a', { class: 'btn small', href: '#blog/edit/' + encodeURIComponent(f.path), text: 'Edit' }), ' ',
          el('a', { class: 'btn small', href: postUrl(f.path), target: '_blank', rel: 'noopener', text: 'View' }))));
      return { f, titleCell, statusCell };
    });
    // Load titles a few at a time
    let i = 0;
    const worker = async () => {
      while (i < rows.length) {
        const r = rows[i++];
        try {
          const post = parsePost((await ghGetFile(r.f.path)).text);
          r.titleCell.textContent = post.title || r.f.name;
          r.titleCell.classList.remove('muted');
          r.statusCell.replaceChildren(post.published ? badge('Published', 'ok') : badge('Draft', 'warn'));
        } catch (e) { r.statusCell.replaceChildren(badge('Error', 'bad')); }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  function sniffImage(bytes) {
    const b = bytes;
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
    if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'gif';
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'webp';
    return null;
  }
  async function uploadImage(baseName) {
    const file = await new Promise((resolve) => {
      const input = el('input', { type: 'file', accept: Object.keys(IMAGE_TYPES).join(',') });
      input.addEventListener('change', () => resolve(input.files[0] || null));
      input.click();
    });
    if (!file) return null;
    if (!IMAGE_TYPES[file.type]) throw new Error('Only JPG, PNG, WebP or GIF images are allowed.');
    if (file.size > MAX_IMAGE_BYTES) throw new Error('Image is larger than 3 MB. Please resize it first.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = sniffImage(bytes);
    if (!ext) throw new Error('That file is not a real image.');
    const stem = slugify(file.name.replace(/\.[^.]+$/, '')) || 'image';
    let path = 'assets/blog/' + (baseName ? baseName + '-' : '') + stem + '.' + ext;
    if (await ghExists(path)) path = path.replace(/\.(\w+)$/, '-' + Date.now().toString(36) + '.$1');
    toast('Uploading image…');
    await ghPutFile(path, b64encodeBytes(bytes), 'Blog: upload image ' + path.split('/').pop());
    toast('Image uploaded.', 'ok');
    return '/' + path;
  }

  async function renderEditor(main, path) {
    const isNew = !path;
    main.append(header(isNew ? 'New post' : 'Edit post', isNew ? 'Write in Markdown. The preview shows how it will read.' : path,
      el('a', { class: 'btn', href: '#blog', text: '← All posts' })));
    let original = null, sha = null;
    if (!isNew) {
      if (!/^_posts\/[\w.-]+\.(md|markdown)$/.test(path)) throw new Error('Not a blog post path.');
      const wait = loading('Loading post…');
      main.append(wait);
      const f = await ghGetFile(path);
      wait.remove();
      original = parsePost(f.text);
      sha = f.sha;
    }

    const draftKey = KEY.draft + (path || 'new');
    const saved = readJSON(draftKey, null);
    const today = isoDate(new Date());
    const startVals = original || { title: '', description: '', tags: [], image: '', image_alt: '', body: '', published: true };

    const f = {
      title: el('input', { class: 'input', maxlength: 120, value: startVals.title, required: true }),
      slug: el('input', { class: 'input mono', maxlength: 60, value: isNew ? '' : path.replace(/^_posts\/\d{4}-\d{2}-\d{2}-/, '').replace(/\.(md|markdown)$/, ''), readonly: !isNew }),
      date: el('input', { class: 'input', type: 'date', value: isNew ? today : path.slice(7, 17), readonly: !isNew }),
      description: el('textarea', { class: 'input', rows: 2, maxlength: 300 }),
      tags: el('input', { class: 'input', value: startVals.tags.join(', '), placeholder: 'flutter, career' }),
      image: el('input', { class: 'input mono', value: startVals.image, placeholder: '/assets/blog/cover.jpg' }),
      image_alt: el('input', { class: 'input', value: startVals.image_alt, maxlength: 200 }),
      body: el('textarea', { class: 'input body', spellcheck: 'true' }),
      published: el('input', { type: 'checkbox', checked: startVals.published }),
      updated: el('input', { type: 'checkbox', checked: !isNew }),
    };
    f.description.value = startVals.description;
    f.body.value = startVals.body;
    let slugTouched = !isNew;
    f.slug.addEventListener('input', () => { slugTouched = true; });
    f.title.addEventListener('input', () => { if (!slugTouched) f.slug.value = slugify(f.title.value); });

    const counter = el('div', { class: 'counter' });
    const prevTitle = el('h1');
    const prevMeta = el('div', { class: 'preview-meta' });
    const prevBody = el('div');
    const drawPreview = () => {
      const n = f.description.value.length;
      counter.textContent = n + ' / 155 characters (Google shows about 155)';
      counter.classList.toggle('over', n > 155);
      prevTitle.textContent = f.title.value || 'Untitled';
      prevMeta.textContent = (f.date.value || today) + (f.tags.value.trim() ? ' · ' + f.tags.value : '') + ' · ' + postUrl('_posts/' + (f.date.value || today) + '-' + (f.slug.value || 'your-post') + '.md');
      prevBody.innerHTML = markdownToSafeHtml(f.body.value); // escaped by markdownToSafeHtml
    };
    let draftTimer;
    const onEdit = () => {
      drawPreview();
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => writeJSON(draftKey, { t: Date.now(), title: f.title.value, description: f.description.value, tags: f.tags.value, image: f.image.value, image_alt: f.image_alt.value, body: f.body.value }), 600);
    };
    Object.values(f).forEach((input) => input.addEventListener('input', onEdit));

    // Toolbar
    const wrapSel = (before, after, placeholder) => {
      const ta = f.body, s = ta.selectionStart, e = ta.selectionEnd;
      const sel = ta.value.slice(s, e) || placeholder;
      ta.setRangeText(before + sel + after, s, e, 'end');
      ta.focus();
      onEdit();
    };
    const linePrefix = (prefix) => {
      const ta = f.body, s = ta.value.lastIndexOf('\n', ta.selectionStart - 1) + 1;
      ta.setRangeText(prefix, s, s, 'end');
      ta.focus();
      onEdit();
    };
    const baseName = () => (f.date.value || today) + '-' + (f.slug.value || 'post');
    const withUpload = async (cb) => { try { const url = await uploadImage(baseName()); if (url) cb(url); } catch (e) { toast(e.message, 'bad'); } };
    const toolbar = el('div', { class: 'toolbar', role: 'toolbar', 'aria-label': 'Formatting' },
      el('button', { type: 'button', text: 'B', title: 'Bold', onclick: () => wrapSel('**', '**', 'bold text') }),
      el('button', { type: 'button', text: 'I', title: 'Italic', onclick: () => wrapSel('*', '*', 'italic text') }),
      el('button', { type: 'button', text: 'H2', title: 'Heading', onclick: () => linePrefix('## ') }),
      el('button', { type: 'button', text: 'H3', title: 'Small heading', onclick: () => linePrefix('### ') }),
      el('button', { type: 'button', text: '• List', onclick: () => linePrefix('- ') }),
      el('button', { type: 'button', text: '1. List', onclick: () => linePrefix('1. ') }),
      el('button', { type: 'button', text: 'Quote', onclick: () => linePrefix('> ') }),
      el('button', { type: 'button', text: 'Link', onclick: () => wrapSel('[', '](https://)', 'link text') }),
      el('button', { type: 'button', text: 'Code', onclick: () => wrapSel('`', '`', 'code') }),
      el('button', { type: 'button', text: '＋ Image', onclick: () => withUpload((url) => wrapSel('![', '](' + url + ')', 'describe the image')) }));

    const status = el('div', { class: 'muted' });
    const btnPublish = el('button', { class: 'btn primary', text: isNew ? 'Publish' : 'Save changes' });
    const btnDelete = isNew ? null : el('button', { class: 'btn danger', text: 'Delete post' });

    const form = card(null, null, el('div', { class: 'form' },
      el('label', { class: 'field' }, 'Title', f.title),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, 'Web address (slug)', f.slug, el('span', { class: 'hint', text: isNew ? 'Lowercase words joined by hyphens.' : 'Fixed after publishing so old links keep working.' })),
        el('label', { class: 'field' }, 'Date', f.date)),
      el('label', { class: 'field' }, 'Description (shown in Google results)', f.description, counter),
      el('label', { class: 'field' }, 'Tags (comma-separated)', f.tags),
      el('div', { class: 'row' },
        el('label', { class: 'field' }, 'Cover image (optional)', f.image,
          el('button', { type: 'button', class: 'btn small', text: 'Upload cover', onclick: () => withUpload((url) => { f.image.value = url; onEdit(); }) })),
        el('label', { class: 'field' }, 'Cover image description', f.image_alt)),
      el('div', { class: 'field' }, el('span', { text: 'Post' }), toolbar, f.body),
      el('label', { class: 'check' }, f.published, 'Published (untick to hide it from the website; drafts are still visible on GitHub)'),
      isNew ? null : el('label', { class: 'check' }, f.updated, 'Show "updated today" on the post'),
      el('div', { class: 'actions' }, btnPublish, btnDelete, status)));

    const preview = el('section', { class: 'card preview' }, el('div', { class: 'prose' }, prevTitle, prevMeta, prevBody));
    main.append(el('div', { class: 'editor' }, form, preview));

    if (saved && (saved.body !== startVals.body || saved.title !== startVals.title)) {
      const bar = notice('Unsaved draft found', 'You have unsaved changes from ' + new Date(saved.t).toLocaleString() + '.',
        el('div', { class: 'head-actions' },
          el('button', { class: 'btn primary', text: 'Restore it', onclick: () => {
            f.title.value = saved.title || ''; f.description.value = saved.description || ''; f.tags.value = saved.tags || '';
            f.image.value = saved.image || ''; f.image_alt.value = saved.image_alt || ''; f.body.value = saved.body || '';
            if (isNew) f.slug.value = slugify(f.title.value);
            drawPreview(); bar.remove();
          } }),
          el('button', { class: 'btn', text: 'Discard', onclick: () => { try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ } bar.remove(); } })));
      main.insertBefore(bar, main.children[1]);
    }
    drawPreview();

    btnPublish.addEventListener('click', async () => {
      const post = {
        title: f.title.value.trim(),
        description: f.description.value.trim().replace(/\s+/g, ' '),
        tags: f.tags.value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 10),
        image: f.image.value.trim(),
        image_alt: f.image_alt.value.trim(),
        body: f.body.value,
        published: f.published.checked,
        last_modified_at: !isNew && f.updated.checked ? today : '',
      };
      const slug = f.slug.value.trim();
      const date = f.date.value;
      if (!post.title) return toast('Add a title.', 'bad');
      if (!post.body.trim()) return toast('The post is empty.', 'bad');
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return toast('Web address can only use lowercase letters, numbers and hyphens.', 'bad');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return toast('Pick a date.', 'bad');
      if (post.image && !/^(\/assets\/[\w./-]+|https:\/\/[^\s"]+)$/.test(post.image)) return toast('Cover image must be an uploaded image or an https:// link.', 'bad');
      const target = isNew ? '_posts/' + date + '-' + slug + '.md' : path;
      btnPublish.disabled = true;
      status.textContent = 'Publishing…';
      try {
        if (isNew && await ghExists(target)) throw new Error('A post with this date and web address already exists.');
        const content = buildPost(post, original);
        const res = await ghPutFile(target, b64encode(content), (isNew ? 'Blog: publish "' : 'Blog: update "') + post.title.slice(0, 60) + '"', sha);
        sha = res.content.sha;
        try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ }
        status.replaceChildren(post.published ? 'Saved. Live in about a minute at ' : 'Saved as a draft: not on the website, but visible on GitHub.',
          post.published ? el('a', { href: postUrl(target), target: '_blank', rel: 'noopener', text: postUrl(target) }) : '');
        toast(post.published ? 'Published.' : 'Draft saved.', 'ok');
        if (isNew) { history.replaceState(null, '', '#blog/edit/' + encodeURIComponent(target)); path = target; }
      } catch (e) {
        status.textContent = '';
        toast(e.status === 409 ? 'This post changed somewhere else. Reload and try again.' : e.message, 'bad');
      } finally {
        btnPublish.disabled = false;
      }
    });

    if (btnDelete) btnDelete.addEventListener('click', async () => {
      if (!window.confirm('Delete "' + (f.title.value || path) + '"?\n\nThe post will disappear from your website. It can only be recovered from the GitHub history.')) return;
      btnDelete.disabled = true;
      try {
        await gh('/repos/' + repo() + '/contents/' + encPath(path), { method: 'DELETE', body: { message: 'Blog: delete "' + (f.title.value || path).slice(0, 60) + '"', sha, branch: branch() } });
        try { localStorage.removeItem(draftKey); } catch (e) { /* ignore */ }
        toast('Post deleted.', 'ok');
        location.hash = '#blog';
      } catch (e) { toast(e.message, 'bad'); btnDelete.disabled = false; }
    });
  }

  // ---------- Security tab ----------
  // Scripts, frames and form targets the site is expected to use. Anything else is flagged.
  const ALLOWED = {
    script: ['self', 'https://unpkg.com/lucide@0.468.0/', 'https://unpkg.com/ionicons@7.1.0/', 'https://www.googletagmanager.com/', 'https://accounts.google.com/gsi/client', 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'],
    frame: ['self', 'https://www.google.com/maps', 'https://www.youtube-nocookie.com/'],
    form: ['self', 'https://api.web3forms.com/'],
  };
  // Your other GitHub accounts whose commits are also yours (lowercase).
  const OWNER_ALIASES = ['abhaypry'];
  const SENSITIVE_PATHS = ['CNAME', 'backyard-of-site', 'assets/backyard', 'assets/js', 'assets/site-config.json', '_includes', '_layouts', '_config.yml', 'index.html', 'portfolio/index.html'];

  function originOk(url, list) {
    let u;
    try { u = new URL(url, location.origin); } catch (e) { return false; }
    if (u.origin === location.origin || u.origin === SITE_ORIGIN) return list.includes('self');
    return list.some((p) => p !== 'self' && u.href.startsWith(p));
  }

  function checkItem(state, title, detail, items) {
    const kind = { ok: ['OK', 'ok'], warn: ['Check', 'warn'], bad: ['Alert', 'bad'], info: ['Info', 'info'], skip: ['Not checked', ''] }[state];
    return el('div', { class: 'check-item' }, badge(kind[0], kind[1]), el('div', { class: 'title', text: title }),
      detail || items ? el('div', { class: 'detail' }, detail || null, items && items.length ? el('ul', null, items.map((i) => el('li', { text: i }))) : null) : null);
  }

  async function scanPage(path) {
    const r = await fetch(path, { cache: 'no-store', credentials: 'omit' });
    if (!r.ok) return { path, error: 'HTTP ' + r.status };
    // Drop inline styles/handlers before parsing: the parsed copy is inert, but Chrome would log CSP noise for them.
    const html = (await r.text()).replace(/<style[\s\S]*?<\/style>/gi, '').replace(/\s(?:on[a-z]+|style)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const csp = doc.querySelector('meta[http-equiv="Content-Security-Policy" i]');
    const bad = [];
    doc.querySelectorAll('script[src]').forEach((s) => { if (!originOk(s.getAttribute('src'), ALLOWED.script)) bad.push('Unknown script: ' + s.getAttribute('src')); });
    doc.querySelectorAll('iframe[src]').forEach((f) => { if (!originOk(f.getAttribute('src'), ALLOWED.frame)) bad.push('Unknown embedded frame: ' + f.getAttribute('src')); });
    doc.querySelectorAll('form[action]').forEach((f) => { if (!originOk(f.getAttribute('action'), ALLOWED.form)) bad.push('Form sends data to: ' + f.getAttribute('action')); });
    doc.querySelectorAll('meta[http-equiv="refresh" i]').forEach((m) => bad.push('Automatic redirect: ' + m.getAttribute('content')));
    if (/<script[^>]*>[^<]*(eval\(|atob\(|document\.write\(|String\.fromCharCode\()/i.test(doc.documentElement.innerHTML)) bad.push('Inline script uses code-hiding functions (eval/atob/document.write).');
    const hasAds = path.startsWith('/blog/') && !!doc.querySelector('script[src^="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]');
    const cspText = csp ? csp.getAttribute('content') : '';
    if (!csp) bad.push('Security policy (CSP) is missing.');
    // Posts with ads need the wider policy (see _includes/blog-head.html); every other page must stay strict.
    else if (!hasAds && /script-src[^;]*\s(https:|\*)(\s|;|$)/.test(cspText)) bad.push('Security policy allows scripts from any website.');
    return { path, bad };
  }

  async function renderSecurity(main) {
    main.append(header('Security', 'Checks that nobody has changed your website or gained access to it.',
      el('button', { class: 'btn', text: 'Run checks again', onclick: () => route() })));
    const summary = el('div');
    main.append(summary);
    const counts = { ok: 0, warn: 0, bad: 0 };
    const add = (list, state, ...args) => { if (counts[state] != null) counts[state]++; list.append(checkItem(state, ...args)); };

    // 1. Live website scan
    const siteList = el('div', { class: 'list-check' });
    main.append(card('Website pages', 'Looks for scripts, frames, forms or redirects that should not be there', siteList));
    const pages = ['/', '/portfolio/', '/blog/', '/404.html', '/backyard-of-site/'];
    if (ghToken) {
      try {
        const posts = await gh('/repos/' + repo() + '/contents/_posts?ref=' + encodeURIComponent(branch()));
        posts.filter((p) => /\.(md|markdown)$/.test(p.name)).slice(0, 20).forEach((p) => pages.push(postUrl(p.path)));
      } catch (e) { /* no posts */ }
    }
    const results = await Promise.all(pages.map((p) => scanPage(p).catch((e) => ({ path: p, error: e.message }))));
    for (const r of results) {
      if (r.error) add(siteList, r.error === 'HTTP 404' && r.path.startsWith('/blog/') && r.path !== '/blog/' ? 'info' : 'warn', r.path, r.error === 'HTTP 404' ? 'Not found (a new post can take a minute to appear).' : 'Could not load: ' + r.error);
      else if (r.bad.length) add(siteList, 'bad', r.path, 'Something unexpected is on this page:', r.bad);
      else add(siteList, 'ok', r.path, 'Security policy present; only expected scripts, frames and forms.');
    }

    // 2. GitHub repository
    const repoList = el('div', { class: 'list-check' });
    main.append(card('Website code on GitHub', repo(), repoList));
    if (!ghToken) {
      repoList.append(checkItem('skip', 'Add a GitHub token in Settings to check who changed your website and who has access.'));
    } else {
      const owner = (cfg.github_owner || repo().split('/')[0]).toLowerCase();
      const me = await ghWhoAmI().catch(() => null);
      if (me && me.login.toLowerCase() !== owner) add(repoList, 'warn', 'Token belongs to ' + me.login, 'Settings say the owner is ' + owner + '.');

      // Recent changes by someone other than the owner
      try {
        const commits = await gh('/repos/' + repo() + '/commits?per_page=50&sha=' + encodeURIComponent(branch()));
        // Author names come from the commit email and can be faked: a hint, not proof.
        const isOwner = (c) => [owner, ...OWNER_ALIASES].includes(((c.author && c.author.login) || '').toLowerCase());
        const strangers = commits.filter((c) => !isOwner(c));
        if (strangers.length) add(repoList, 'bad', strangers.length + ' recent change(s) not made by you', 'Open each one on GitHub and check what it changed:',
          strangers.slice(0, 10).map((c) => c.sha.slice(0, 7) + ' · ' + (c.commit.author.date || '').slice(0, 10) + ' · ' + ((c.author && c.author.login) || c.commit.author.name) + ' · ' + c.commit.message.split('\n')[0]));
        else add(repoList, 'ok', 'Last ' + commits.length + ' changes were all made by you');
      } catch (e) { add(repoList, 'warn', 'Could not read change history', e.message); }

      // Recent changes to files that control the whole site
      try {
        const since = new Date(Date.now() - 14 * 86400000).toISOString();
        const touched = [];
        await Promise.all(SENSITIVE_PATHS.map(async (p) => {
          const cs = await gh('/repos/' + repo() + '/commits?per_page=5&sha=' + encodeURIComponent(branch()) + '&path=' + encodeURIComponent(p) + '&since=' + since).catch(() => []);
          cs.forEach((c) => touched.push(p + ' · ' + (c.commit.author.date || '').slice(0, 10) + ' · ' + ((c.author && c.author.login) || c.commit.author.name) + ' · ' + c.commit.message.split('\n')[0]));
        }));
        add(repoList, touched.length ? 'info' : 'ok', touched.length ? 'Important files changed in the last 14 days' : 'No important files changed in the last 14 days',
          touched.length ? 'Domain, page layout, scripts or dashboard. If you did not make these, investigate:' : null, [...new Set(touched)].slice(0, 15));
      } catch (e) { /* covered above */ }

      // Who has access
      const access = async (path, title, okText, describe, permName) => {
        try {
          const list = await gh('/repos/' + repo() + path);
          const extra = describe(list);
          if (extra.length) add(repoList, 'bad', title, 'Remove anything you do not recognise in GitHub → repository Settings:', extra);
          else add(repoList, 'ok', okText);
        } catch (e) {
          if (e.status === 403 || e.status === 404) add(repoList, 'skip', title, 'Give your token "' + permName + '" read permission to check this.');
          else add(repoList, 'warn', title, e.message);
        }
      };
      await access('/collaborators?per_page=100', 'People with access', 'Only you have access to the code',
        (l) => l.filter((u) => u.login.toLowerCase() !== owner).map((u) => u.login + ' (' + (u.role_name || 'access') + ')'), 'Administration');
      await access('/keys', 'Deploy keys', 'No deploy keys (no outside machine can push code)',
        (l) => l.map((k) => k.title + (k.read_only ? ' (read-only)' : ' (CAN WRITE)') + ' · added ' + (k.created_at || '').slice(0, 10)), 'Administration');
      await access('/hooks', 'Webhooks', 'No webhooks (no outside service is notified of changes)',
        (l) => l.map((h) => (h.config && h.config.url) || h.name), 'Webhooks');

      // GitHub Pages settings
      try {
        const pagesCfg = await gh('/repos/' + repo() + '/pages');
        if (pagesCfg.https_enforced) add(repoList, 'ok', 'HTTPS is enforced', 'Visitors always get the encrypted version of your site.');
        else add(repoList, 'bad', 'HTTPS is not enforced', 'Turn on "Enforce HTTPS" in GitHub → Settings → Pages.');
        if (pagesCfg.cname && pagesCfg.cname.toLowerCase() !== 'www.abhayprajapati.in') add(repoList, 'bad', 'Custom domain changed', 'Pages now points to ' + pagesCfg.cname + '.');
        else if (pagesCfg.cname) add(repoList, 'ok', 'Custom domain is ' + pagesCfg.cname);
      } catch (e) {
        add(repoList, 'skip', 'GitHub Pages settings', 'Give your token "Pages" read permission to check HTTPS and the domain.');
      }

      try {
        const prot = await gh('/repos/' + repo() + '/branches/' + encodeURIComponent(branch()));
        add(repoList, prot.protected ? 'ok' : 'info', prot.protected ? 'Main branch is protected' : 'Main branch is not protected',
          prot.protected ? null : 'Optional: in GitHub → Settings → Rules you can block force-pushes and deletion of ' + branch() + '.');
      } catch (e) { /* ignore */ }
    }

    // 3. Your accounts and tokens
    const acctList = el('div', { class: 'list-check' });
    main.append(card('Your sign-ins', null, acctList));
    if (ghToken) {
      if (ghTokenExpiry) {
        const daysLeft = Math.floor((new Date(ghTokenExpiry.replace(' UTC', 'Z').replace(' ', 'T')) - Date.now()) / 86400000);
        add(acctList, daysLeft < 7 ? 'warn' : 'ok', 'GitHub token expires in ' + (isFinite(daysLeft) ? daysLeft + ' days' : ghTokenExpiry),
          daysLeft < 7 ? 'Create a new one soon and paste it in Settings.' : null);
      } else {
        add(acctList, 'warn', 'GitHub token has no expiry date', 'Use a fine-grained token with an expiry (90 days) so a leaked token stops working on its own.');
      }
      add(acctList, 'ok', 'GitHub token is encrypted on this device', 'AES-256, unlocked only by your dashboard password. It never appears in plain text in storage.');
    }
    const fails = failState().n;
    add(acctList, fails ? 'warn' : 'ok', fails ? fails + ' wrong password tries since the last unlock' : 'No wrong password tries since the last unlock',
      fails ? 'If this was not you, someone used this device. Change your dashboard password in Settings.' : null);
    add(acctList, 'info', 'Turn on two-factor sign-in', 'Make sure 2-step verification is on for your GitHub and Google accounts. Whoever controls them controls your website.');

    // 4. Traffic anomalies
    const trafList = el('div', { class: 'list-check' });
    main.append(card('Traffic', null, trafList));
    if (trafficSpikes == null) trafList.append(checkItem('skip', 'Open the Traffic tab once (signed in to Google) to check for unusual traffic spikes.'));
    else if (trafficSpikes.length) add(trafList, 'warn', 'Unusual traffic spikes', 'Usually a shared post; can be bots. Check Sources on the Traffic tab.', trafficSpikes.map((s) => s.date + ': ' + nf(s.value) + ' page views'));
    else add(trafList, 'ok', 'No unusual traffic spikes');
    trafList.append(checkItem('info', 'Hosting protection', 'Your site is static files on GitHub Pages: there is no server, database or login page for attackers to break into. Floods of traffic are absorbed by GitHub.'));

    summary.replaceChildren(el('div', { class: 'grid kpis' },
      kpi('Alerts', String(counts.bad), null, { note: counts.bad ? 'Needs your attention' : 'Nothing suspicious found' }),
      kpi('To check', String(counts.warn), null, { note: 'Worth a look' }),
      kpi('Passed', String(counts.ok), null, { note: 'Checks that look good' })));
    if (counts.bad) summary.firstChild.firstChild.classList.add('error');
  }

  // ---------- Settings tab ----------
  async function renderSettings(main) {
    main.append(header('Settings', 'Connect Google and GitHub. IDs are not secret; tokens never leave this browser.'));

    // GitHub token
    const tokenInput = el('input', { class: 'input mono', type: 'password', autocomplete: 'off', placeholder: ghToken ? 'Token saved — paste a new one to replace it' : 'github_pat_…', 'aria-label': 'GitHub token' });
    const tokenStatus = el('div', { class: 'muted' });
    const testToken = async () => {
      tokenStatus.textContent = 'Checking…';
      try {
        ghUser = null;
        const me = await ghWhoAmI();
        const r = await gh('/repos/' + repo());
        const canWrite = r.permissions && (r.permissions.push || r.permissions.admin);
        tokenStatus.textContent = 'Signed in as ' + me.login + (canWrite ? ' · can publish to ' + repo() : ' · cannot write to ' + repo() + ' — give the token Contents: Read and write');
      } catch (e) { tokenStatus.textContent = 'Token not working: ' + e.message; }
    };
    const ghCard = card('GitHub (publishing posts)', null, el('div', { class: 'form' },
      el('p', { class: 'muted' }, 'Create a fine-grained token at ',
        el('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener noreferrer', text: 'github.com/settings/personal-access-tokens/new' }),
        '. Repository access: only ' + (repo() || 'your site repository') + '. Expiration: 90 days. Permissions: Contents — Read and write; Pages, Webhooks and Administration — Read-only (for the Security checks).'),
      el('label', { class: 'field' }, 'Token', tokenInput),
      el('p', { class: 'hint muted', text: 'Saved encrypted with your dashboard password. Nobody can read it without logging in.' }),
      el('div', { class: 'actions' },
        el('button', { class: 'btn primary', text: 'Save token', onclick: async () => {
          const v = tokenInput.value.trim();
          if (!v) { toast('Paste a token first.', 'bad'); return; }
          if (!/^(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})$/.test(v)) { toast('That does not look like a GitHub token.', 'bad'); return; }
          tokenInput.value = '';
          try { await saveGhToken(v); } catch (e) { toast(e.message, 'bad'); return; }
          renderConn();
          testToken();
        } }),
        el('button', { class: 'btn danger', text: 'Forget token', onclick: async () => { await saveGhToken(null); renderConn(); tokenStatus.textContent = 'Token erased from this device.'; } }),
        tokenStatus)));
    main.append(ghCard);
    if (ghToken) testToken();

    // Dashboard login: change password
    const cur = el('input', { class: 'input', type: 'password', autocomplete: 'current-password', 'aria-label': 'Current password' });
    const nu = el('input', { class: 'input', type: 'password', autocomplete: 'new-password', 'aria-label': 'New password' });
    const nu2 = el('input', { class: 'input', type: 'password', autocomplete: 'new-password', 'aria-label': 'Repeat new password' });
    const pwStatus = el('div', { class: 'muted' });
    const userName = (readVault() || {}).user || '';
    main.append(card('Dashboard login', 'Username: ' + userName, el('div', { class: 'form' },
      el('div', { class: 'row' }, el('label', { class: 'field' }, 'Current password', cur), el('span')),
      el('div', { class: 'row' }, el('label', { class: 'field' }, 'New password', nu), el('label', { class: 'field' }, 'Repeat new password', nu2)),
      el('div', { class: 'actions' },
        el('button', { class: 'btn primary', text: 'Change password', onclick: async () => {
          pwStatus.textContent = '';
          const probs = passwordProblems(userName, nu.value);
          if (probs.length) { pwStatus.textContent = 'New password needs: ' + probs.join(', ') + '.'; return; }
          if (nu.value !== nu2.value) { pwStatus.textContent = 'The two new passwords are different.'; return; }
          pwStatus.textContent = 'Checking…';
          try {
            const v = readVault();
            const key = await deriveKey(userName, cur.value, fromB64(v.salt), v.iter);
            await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(v.iv) }, key, fromB64(v.ct));
          } catch (e) { pwStatus.textContent = 'Current password is wrong.'; return; }
          await createVault(userName, nu.value, vaultData);
          cur.value = nu.value = nu2.value = '';
          pwStatus.textContent = 'Password changed.';
          toast('Password changed.', 'ok');
        } }),
        el('button', { class: 'btn', text: '🔒 Lock now', onclick: () => lockNow('Dashboard locked.') }),
        pwStatus))));

    // IDs
    const fields = [
      ['ga_measurement_id', 'GA4 Measurement ID', 'G-XXXXXXXXXX — Google Analytics → Admin → Data streams → your web stream. Needed to count visitors.'],
      ['ga_property_id', 'GA4 Property ID', 'Numbers only — Google Analytics → Admin → Property details.'],
      ['gsc_site', 'Search Console property', 'sc-domain:abhayprajapati.in for a domain property, or https://www.abhayprajapati.in/ for a URL-prefix property.'],
      ['google_client_id', 'Google OAuth client ID', '…apps.googleusercontent.com — Google Cloud Console → APIs & Services → Credentials.'],
      ['github_repo', 'GitHub repository', 'owner/name'],
      ['github_owner', 'Your GitHub username', 'Changes by anyone else are flagged on the Security tab.'],
      ['github_branch', 'Branch', 'Usually main'],
    ];
    const inputs = {};
    const idForm = el('div', { class: 'form' }, fields.map(([k, label, hint]) => {
      inputs[k] = el('input', { class: 'input mono', value: cfg[k] || '', autocomplete: 'off', spellcheck: 'false' });
      return el('label', { class: 'field' }, label, inputs[k], el('span', { class: 'hint', text: hint }));
    }));
    const collect = () => {
      const out = {};
      for (const [k] of fields) {
        const v = inputs[k].value.trim();
        if (!VALIDATORS[k](v)) { toast('Check "' + fields.find((x) => x[0] === k)[1] + '" — the format looks wrong.', 'bad'); inputs[k].focus(); return null; }
        out[k] = v;
      }
      return out;
    };
    const saveStatus = el('div', { class: 'muted' });
    main.append(card('Google and site IDs', null, idForm, el('div', { class: 'actions' },
      el('button', { class: 'btn primary', text: 'Save to website', onclick: async () => {
        const vals = collect();
        if (!vals) return;
        if (!ghToken) { toast('Add a GitHub token first; saving to the website needs it.', 'bad'); return; }
        saveStatus.textContent = 'Saving…';
        try {
          let current = null;
          try { current = await ghGetFile('assets/site-config.json'); } catch (e) { if (e.status !== 404) throw e; }
          await ghPutFile('assets/site-config.json', b64encode(JSON.stringify(vals, null, 2) + '\n'), 'Dashboard: update site settings', current && current.sha);
          siteCfg = vals;
          try { localStorage.removeItem(KEY.cfg); } catch (e) { /* ignore */ }
          cfg = { ...vals };
          saveStatus.textContent = 'Saved. Visitor counting uses the new Measurement ID within a minute.';
          toast('Settings saved to website.', 'ok');
        } catch (e) { saveStatus.textContent = ''; toast(e.message, 'bad'); }
      } }),
      el('button', { class: 'btn', text: 'Save on this device only', onclick: () => {
        const vals = collect();
        if (!vals) return;
        writeJSON(KEY.cfg, vals);
        cfg = { ...siteCfg, ...vals };
        toast('Saved on this device.', 'ok');
      } }),
      saveStatus)));

    // Take tracked keywords, unsaved drafts and index results to the new dashboard (never the login or token)
    main.append(card('Move to the new dashboard', null, el('div', { class: 'form' },
      el('p', { class: 'muted', text: 'Downloads your tracked keywords, unsaved drafts and index results. Add the file in the new dashboard under Settings, "Data from the old dashboard". Your password and GitHub token are not included.' }),
      el('button', { class: 'btn', type: 'button', text: 'Download my old data', onclick: () => {
        const data = { type: 'ap-dashboard-data', v: 1, watch: readJSON(KEY.watch, []), drafts: {}, index: readJSON(KEY.index, {}) };
        for (const k of Object.keys(localStorage)) {
          const d = k.startsWith(KEY.draft) ? readJSON(k, null) : null;
          if (d) data.drafts[k.slice(KEY.draft.length)] = d;
        }
        const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })), download: 'old-dashboard-data.json' });
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        toast('Downloaded ' + data.watch.length + ' tracked keywords and ' + Object.keys(data.drafts).length + ' unsaved drafts.', 'ok');
      } }))));

    // Privacy note
    main.append(card('Your own visits', null, el('p', { class: 'muted', text: 'Visits from this browser are not counted in your traffic, because you opened this dashboard here. Open the dashboard once on each device you use.' })));
  }

  // ---------- router ----------
  const routes = { overview: renderOverview, keywords: renderKeywords, posts: renderPosts, blog: renderBlog, security: renderSecurity, settings: renderSettings };
  let routeToken = 0;
  function route() {
    if (!vaultKey) { showLock(); return; }
    const parts = location.hash.replace(/^#/, '').split('/');
    const name = routes[parts[0]] ? parts[0] : 'overview';
    document.querySelectorAll('.nav a').forEach((a) => {
      const on = a.getAttribute('href') === '#' + name;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // Each visit renders into a fresh container, so a slow, older view can never leak into a newer one.
    const view = el('div');
    $('#main').replaceChildren(view);
    ++routeToken;
    Promise.resolve(routes[name](view, parts.slice(1))).catch((e) => view.append(errorBox(e)));
  }
  window.addEventListener('hashchange', route);

  (async () => {
    await loadConfig();
    if (!(window.crypto && crypto.subtle)) { document.body.textContent = 'This dashboard needs a modern browser over HTTPS.'; return; }
    showLock();
  })();
})();
