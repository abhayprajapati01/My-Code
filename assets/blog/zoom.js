// Click a post image to see it large. Without this file the cover link opens the image itself.
(function () {
  'use strict';
  if (!window.HTMLDialogElement) return;
  document.querySelectorAll('.prose img').forEach(function (img) {
    if (img.closest('a')) return;
    var a = document.createElement('a');
    a.className = 'zoom';
    a.href = img.currentSrc || img.src;
    a.title = 'Click to enlarge';
    img.parentNode.insertBefore(a, img);
    a.appendChild(img);
  });
  var box = document.createElement('dialog');
  box.className = 'zoom-box';
  box.setAttribute('aria-label', 'Enlarged image');
  var big = document.createElement('img');
  var close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  box.appendChild(big);
  box.appendChild(close);
  document.body.appendChild(box);
  box.addEventListener('click', function () { box.close(); });
  document.querySelectorAll('a.zoom').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      big.src = a.href;
      big.alt = a.querySelector('img').alt;
      box.showModal();
    });
  });
})();
