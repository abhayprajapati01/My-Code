/* Asks AdSense to fill each ad unit on the page. Loaded only on posts that show ads. */
(function () {
  'use strict';
  var units = document.querySelectorAll('.ad ins.adsbygoogle');
  window.adsbygoogle = window.adsbygoogle || [];
  for (var i = 0; i < units.length; i++) window.adsbygoogle.push({});
})();
