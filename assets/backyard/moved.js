/* Old dashboard address: erases the login and token saved here, and keeps the owner's visits out of analytics. */
(function () {
  'use strict';
  var status = document.getElementById('status');
  try {
    ['ap_admin_vault', 'ap_admin_fails', 'ap_admin_gh', 'ap_admin_cfg', 'ap_admin_index'].forEach(function (k) { localStorage.removeItem(k); });
    localStorage.setItem('ap_no_track', '1');
    status.textContent = 'Done: the old login and saved GitHub token were erased from this browser, and your visits from it are not counted.';
    var words = [];
    try { words = JSON.parse(localStorage.getItem('ap_admin_watch')) || []; } catch (e) { /* none saved */ }
    if (words.length) document.getElementById('words').textContent = 'Keywords you were tracking here (add them again in the new dashboard): ' + words.join(', ');
  } catch (e) {
    status.textContent = 'This browser blocks storage, so there was nothing to erase.';
  }
})();
