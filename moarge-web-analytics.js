// Aggregate Cloudflare Web Analytics. Only the public MOARGE pages opt in.
(() => {
  'use strict';
  if (location.hostname !== 'www.moarge.ge') return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;

  const beacon = document.createElement('script');
  beacon.type = 'module';
  beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  beacon.referrerPolicy = 'no-referrer';
  beacon.setAttribute('data-cf-beacon', JSON.stringify({ token: 'acbf19725f844e2ab8c5b95fba24647b' }));
  document.head.appendChild(beacon);
})();
