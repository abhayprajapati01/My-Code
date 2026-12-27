/* Old dashboard address: erases the login and token saved here, keeps the owner's visits out of analytics,
   and lets the owner download the rest (tracked keywords, unsaved drafts, index results) for the new dashboard. */
(function () {
  'use strict';
  var DRAFT = 'ap_admin_draft:';
  var status = document.getElementById('status');
  function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }

  try {
    ['ap_admin_vault', 'ap_admin_fails', 'ap_admin_gh', 'ap_admin_cfg'].forEach(function (k) { localStorage.removeItem(k); });
    localStorage.setItem('ap_no_track', '1');
    status.textContent = 'Done: the old login and saved GitHub token were erased from this browser, and your visits from it are not counted.';

    var data = { type: 'ap-dashboard-data', v: 1, watch: read('ap_admin_watch') || [], drafts: {}, index: read('ap_admin_index') || {} };
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf(DRAFT) === 0 && read(k)) data.drafts[k.slice(DRAFT.length)] = read(k);
    });
    var drafts = Object.keys(data.drafts).length;
    if (!data.watch.length && !drafts && !Object.keys(data.index).length) return;

    document.getElementById('old-text').textContent = 'This browser still has ' + data.watch.length + ' tracked keywords and ' + drafts +
      ' unsaved drafts from the old dashboard. Download them, then add the file in the new dashboard under Settings.';
    document.getElementById('old').hidden = false;
    document.getElementById('download').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
      a.download = 'old-dashboard-data.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    });
  } catch (e) {
    status.textContent = 'This browser blocks storage, so there was nothing to erase.';
  }
})();
