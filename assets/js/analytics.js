/*
 * Visitor analytics (Google Analytics 4).
 * The Measurement ID lives in /assets/site-config.json and is set from the dashboard (admin.abhayprajapati.in).
 * Nothing loads until a valid ID exists, on localhost, or for the site owner (opt-out set by opening /#no-track).
 */
(function () {
  'use strict';
  var host = location.hostname;
  if (host !== 'www.abhayprajapati.in' && host !== 'abhayprajapati.in') return;
  try {
    if (location.hash === '#no-track') {
      localStorage.setItem('ap_no_track', '1');
      // Login and encrypted token left by the old dashboard, which used to live on this address
      ['ap_admin_vault', 'ap_admin_fails', 'ap_admin_gh', 'ap_admin_cfg'].forEach(function (k) { localStorage.removeItem(k); });
    }
  } catch (e) { /* storage blocked */ }
  try { if (localStorage.getItem('ap_no_track') === '1') return; } catch (e) { /* storage blocked */ }

  fetch('/assets/site-config.json', { cache: 'no-cache', credentials: 'omit' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (cfg) {
      var id = cfg && cfg.ga_measurement_id;
      if (!/^G-[A-Z0-9]{4,16}$/.test(id || '')) return;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', id);
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.appendChild(s);
    })
    .catch(function () { /* analytics is optional */ });
})();
