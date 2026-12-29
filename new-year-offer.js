(() => {
  'use strict';
  const end = Date.parse('2027-01-02T00:00:00+04:00');
  const key = 'moarge-new-year-2027-seen';
  const copy = {
    ka: {
      heading: 'საახალწლოდ', deal: '15% ფასდაკლება', close: 'შეთავაზების დახურვა',
      body: 'აქცია მოქმედებს მხოლოდ თბილისში. მოგვწერე მანქანის მარკა, მოდელი და წელი.',
      cta: 'მოგვწერე Messenger-ში',
      message: 'გამარჯობა, მაინტერესებს თბილისში მოქმედი საახალწლო 15%-იანი შეთავაზება ხალიჩებზე.\nმარკა, მოდელი და წელი: \nწყარო: moarge.ge · საახალწლო ბანერი'
    },
    en: {
      heading: 'New Year offer:', deal: '15% off', close: 'Dismiss New Year offer',
      body: 'This offer is valid in Tbilisi only. Send us your car’s make, model and year.',
      cta: 'Message us on Messenger',
      message: 'Hi, I’m interested in the New Year offer for 15% off car mats in Tbilisi.\nMake, model and year: \nSource: moarge.ge · New Year banner'
    }
  };
  function seen() {
    try { return sessionStorage.getItem(key) === '1'; } catch { return false; }
  }
  if (Date.now() >= end || seen()) return;
  function show() {
    if (Date.now() >= end || seen() || document.querySelector('.new-year-card')) return;
    const el = (tag, className) => {
      const node = document.createElement(tag);
      if (className) node.className = className;
      return node;
    };
    const card = el('aside', 'new-year-card');
    card.setAttribute('aria-labelledby', 'new-year-card-title');
    const title = el('h2'); title.id = 'new-year-card-title';
    const deal = el('b');
    const para = el('p');
    const close = el('button', 'new-year-card__close'); close.type = 'button'; close.textContent = '×';
    const link = el('a', 'new-year-card__link'); link.target = '_blank'; link.rel = 'noopener noreferrer';
    function localize() {
      const t = document.documentElement.lang === 'en' ? copy.en : copy.ka;
      deal.textContent = t.deal;
      title.replaceChildren(document.createTextNode(t.heading + ' '), deal);
      close.setAttribute('aria-label', t.close);
      para.textContent = t.body;
      link.textContent = t.cta;
      link.href = window.moargeRetailMessenger?.destination('promo') || 'https://m.me/moargeauto?ref=moarge_website_promo';
    }
    const previousFocus = document.activeElement;
    const rootObserver = new MutationObserver(localize);
    let expiryTimer;
    function dismiss() {
      const focusWasInside = card.contains(document.activeElement);
      rootObserver.disconnect();
      window.clearTimeout(expiryTimer);
      document.removeEventListener('visibilitychange', expireIfDue);
      card.remove();
      if (focusWasInside && previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
    }
    function expireIfDue() { if (Date.now() >= end) dismiss(); }
    close.addEventListener('click', dismiss);
    link.addEventListener('click', () => window.setTimeout(dismiss, 0));
    card.addEventListener('keydown', event => {
      if (event.key === 'Escape') { event.stopPropagation(); dismiss(); }
    });
    localize();
    card.append(close, title, para, link);
    document.body.append(card);
    rootObserver.observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
    document.addEventListener('visibilitychange',expireIfDue);
    expiryTimer=window.setTimeout(expireIfDue,end-Date.now());
    try { sessionStorage.setItem(key, '1'); } catch { /* Storage may be disabled. */ }
  }
  window.setTimeout(show, 1300);
})();
