// Blog list: switch between list and grid, and remember the choice on this device.
// Loaded just before the posts (not deferred) so the saved view shows without a flicker.
(function () {
  'use strict';
  var KEY = 'ap_blog_view';
  var bar = document.querySelector('.view-bar');
  var list = document.querySelector('.post-list');
  if (!bar || !list) return;
  var buttons = bar.querySelectorAll('[data-view]');
  function show(view) {
    list.classList.toggle('is-grid', view === 'grid');
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === view)); });
  }
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
  show(saved === 'grid' ? 'grid' : 'list');
  bar.hidden = false;
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var view = b.getAttribute('data-view');
      show(view);
      try { localStorage.setItem(KEY, view); } catch (e) { /* storage blocked */ }
    });
  });
})();
