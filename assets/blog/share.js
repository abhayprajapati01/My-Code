// Share bar helpers: copy link + native share sheet. Links work without this file.
(function () {
  'use strict';
  document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
    if (!navigator.clipboard) return;
    btn.hidden = false;
    var label = btn.querySelector('span');
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(btn.getAttribute('data-copy-link')).then(function () {
        label.textContent = 'Copied!';
        btn.classList.add('done');
        setTimeout(function () { label.textContent = 'Copy link'; btn.classList.remove('done'); }, 2000);
      });
    });
  });
  if (navigator.share) {
    document.querySelectorAll('[data-native-share]').forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        navigator.share({ title: document.title, url: location.href.split('#')[0] }).catch(function () {});
      });
    });
  }
})();
