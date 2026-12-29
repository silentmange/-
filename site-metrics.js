(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const paid = params.get('from') === 'meta-paid' || (
    params.get('utm_source') === 'meta' &&
    params.get('utm_medium') === 'paid_social' &&
    params.get('utm_campaign') === 'ny2026_site_7d'
  );
  const source = paid ? 'meta_paid' : 'website';
  function refreshLinks() {
    if (!paid) return;
    for (const link of document.querySelectorAll('a[href]')) {
      const href = link.getAttribute('href');
      if (!href.startsWith('/') || href.startsWith('//')) continue;
      const url = new URL(href, location.origin);
      if (!['/', '/eva', '/business', '/tbilisi', '/gori'].includes(url.pathname) && !/^\/models(?:\/(?:toyota-chr|bmw-f30|ford-fusion|honda-civic|toyota-prius-c|lexus-ct200|toyota-prius|honda-fit|nissan-leaf|kia-niro|subaru-xv|byd-song-plus|geely-coolray|hongqi-hs5))?$/.test(url.pathname)) continue;
      url.searchParams.set('from', 'meta-paid');
      link.setAttribute('href', url.pathname + url.search + url.hash);
    }
  }
  function send(name, entry) {
    // Optional, explicitly enabled analytics only. Never include quote fields, contact details or raw campaign values.
    if (window.moargeAnalyticsConsent !== true || typeof window.gtag !== 'function') return;
    if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
    window.gtag('event', name, {page_location: location.origin + location.pathname, entry, channel_group: source});
  }
  function whatsappClick(entry) {
    if (['quote', 'contact'].includes(entry)) send('whatsapp_click', entry);
  }
  function messengerClick(entry) {
    if (['quote','contact','promo'].includes(entry)) send('messenger_click', entry);
  }
  window.moargeMetrics = {
    refreshLinks,
    whatsappClick,
    messengerClick,
    sourceNote: en => en ? (paid ? '\nSource: moarge.ge (Meta ad)' : '\nSource: moarge.ge') : (paid ? '\nწყარო: moarge.ge (Meta რეკლამა)' : '\nწყარო: moarge.ge')
  };
  refreshLinks();
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && link.hostname === 'wa.me') whatsappClick(link.id === 'whatsapp' ? 'quote' : 'contact');
    if (link && link.hostname === 'm.me' && link.pathname === '/moargeauto') messengerClick(link.id === 'whatsapp' ? 'quote' : link.closest('.new-year-card') ? 'promo' : 'contact');
  });
})();
