// Subscribe form: sends without leaving the page. Without this file the form still posts normally.
(function () {
  'use strict';
  var form = document.getElementById('subscribe-form');
  if (!form) return;
  var btn = form.querySelector('button');
  var out = document.getElementById('sub-result');
  function say(text, ok) {
    out.textContent = text;
    out.className = 'sub-result ' + (ok ? 'ok' : 'bad');
    out.hidden = false;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    btn.disabled = true;
    btn.textContent = 'Sending…';
    out.hidden = true;
    fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.success) throw new Error('refused');
        form.reset();
        say('Thank you! You are subscribed.', true);
      })
      .catch(function () { say('That did not send. Please check your connection and try again.', false); })
      .then(function () { btn.disabled = false; btn.textContent = 'Subscribe'; });
  });
})();
