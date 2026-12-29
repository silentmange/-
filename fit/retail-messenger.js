// Temporary public retail fallback while the Tbilisi WhatsApp account is under review.
// Restrict routing to the affected phone; do not change corporate/Gori contact records.
(() => {
  'use strict';
  const page = 'https://m.me/moargeauto';
  const affected = value => {
    try {
      const u = new URL(value);
      return u.protocol === 'https:' && u.hostname === 'wa.me' && u.pathname.replace(/\/$/, '') === '/995599979565';
    } catch { return false; }
  };
  const paid = () => {
    const p = new URLSearchParams(location.search);
    return p.get('from') === 'meta-paid' || (p.get('utm_source') === 'meta' && p.get('utm_medium') === 'paid_social' && p.get('utm_campaign') === 'ny2026_site_7d');
  };
  function destination(entry = 'contact') {
    // Only a fixed source/category marker. Quote details never go in the link or analytics.
    const category = ['quote','contact','promo'].includes(entry) ? entry : 'contact';
    return page + '?ref=' + (paid() ? 'moarge_meta_paid_' : 'moarge_website_') + category;
  }
  function replaceLabel(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.nodeValue.includes('WhatsApp')) n.nodeValue = n.nodeValue.replaceAll('WhatsApp', 'Messenger');
    }
  }
  function refresh() {
    for (const a of document.querySelectorAll('a[href]')) {
      if (a.id === 'whatsapp' || !affected(a.href)) continue;
      a.href = destination(a.closest('.new-year-card') ? 'promo' : 'contact');
      a.rel = 'noopener noreferrer';
      replaceLabel(a);
      if (a.hasAttribute('aria-label')) a.setAttribute('aria-label', a.getAttribute('aria-label').replaceAll('WhatsApp','Messenger'));
    }
    // Native and CMS-provided retail copy share the same public storefront.
    // The corporate page never loads this fallback.
    if (typeof wa === 'undefined' || affected(wa)) {
      for (const block of document.querySelectorAll('#faq, #order')) replaceLabel(block);
    }
    // Match the static EVA quote description as well as translated CMS copy.
    if (location.pathname.replace(/\/$/, '') === '/eva') {
      for (const block of document.querySelectorAll('#order')) replaceLabel(block);
    }
  }
  function prepareQuote(link, message, en) {
    link.href = destination('quote');
    const copy = document.getElementById('retail-copy-quote');
    const field = document.getElementById('retail-quote-text');
    const status = document.getElementById('retail-copy-status');
    if (!copy || !field || !status) return;
    field.value = message + (window.moargeMetrics?.sourceNote(en) || (en ? '\nSource: moarge.ge' : '\nწყარო: moarge.ge'));
    field.hidden = true;
    status.textContent = '';
    copy.onclick = async () => {
      try {
        if (!navigator.clipboard?.writeText) throw Error('unavailable');
        await navigator.clipboard.writeText(field.value);
        status.textContent = en ? 'Copied. Paste it in Messenger and send.' : 'დაკოპირდა. ჩასვი ტექსტი Messenger-ში და გაგზავნე.';
      } catch {
        field.hidden = false;
        field.focus();
        field.select();
        status.textContent = en ? 'Select and copy the text below, then open Messenger.' : 'მონიშნე და დააკოპირე ქვემოთ მოცემული ტექსტი, შემდეგ გახსენი Messenger.';
      }
    };
  }
  window.moargeRetailMessenger = { affected, destination, refresh, prepareQuote };
  document.addEventListener('DOMContentLoaded', refresh);
})();
