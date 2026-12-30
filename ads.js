/* ============================================================
   ADS: one Google AdSense unit at the bottom of a page

   OFF until SLOT has the ad unit's number (AdSense > Ads > By ad
   unit > Display). While it is empty nothing loads from Google.
   AdMob unit ids are for apps and do not work here.

   A page shows the ad where it has <aside class="ad" id="ad">:
   Home, Services, Industries, Demos, Meridian and /links/.
   Not on Contact (people type personal details there), the
   privacy page, the 404 page, or anything under /equinox/, whose
   cookie notice says those pages load nothing from other companies.

   Keep Auto ads OFF in AdSense: its anchor ads cover the page.
   ============================================================ */
(function(){
  'use strict';
  var CLIENT = 'ca-pub-4351937412410024';
  var SLOT   = '';

  var box = document.getElementById('ad');
  if(!box || !/^\d+$/.test(SLOT)) return;

  var label = document.createElement('p'), ins = document.createElement('ins');
  label.textContent = 'Advertisement';
  ins.className = 'adsbygoogle';
  ins.setAttribute('data-ad-client', CLIENT);
  ins.setAttribute('data-ad-slot', SLOT);
  ins.setAttribute('data-restrict-data-processing', '1');   /* US state privacy laws */
  box.appendChild(label);
  box.appendChild(ins);
  box.hidden = false;

  var q = window.adsbygoogle = window.adsbygoogle || [];
  q.requestNonPersonalizedAds = 1;   /* the privacy page promises this */
  q.push({});

  var s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CLIENT;
  s.onerror = function(){ box.hidden = true; };   /* blocked: no empty box */
  document.body.appendChild(s);
})();
