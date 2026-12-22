(() => {
  'use strict';
  // Midnight after December 31 in Georgia (UTC+4). Never restart the clock
  // relative to a visitor or device timezone; every customer has one deadline.
  const starts = Date.parse('2026-12-23T00:00:00+04:00');
  const ends = Date.parse('2027-01-01T00:00:00+04:00');
  const dismissed = 'moarge-holiday-trunk-2026-dismissed';
  const phone = 'tel:+995599979565';
  const copy = {
    ka: {
      kicker: 'საახალწლო აქცია • 23–31 დეკემბერი', title: 'საბარგული საჩუქრად',
      detail: 'სალონის კომპლექტის შეძენისას',
      terms: 'მხოლოდ თბილისის ფილიალში, სტანდარტული ზომის საბარგულებზე.',
      countdown: 'აქციის დასრულებამდე', deadline: 'აქცია სრულდება 31 დეკემბრის ბოლოს, თბილისის დროით.',
      labels: ['დღე', 'საათი', 'წუთი', 'წამი'], cta: 'შეუკვეთე ახლა',
      ctaLabel: 'შეუკვეთე ახლა — დარეკე: 599 97 95 65', close: 'საახალწლო შეთავაზების დახურვა'
    },
    en: {
      kicker: 'New Year offer • 23–31 December', title: 'Free boot mat',
      detail: 'With a cabin mat set',
      terms: 'Tbilisi branch only, for standard-size boots.',
      countdown: 'Offer ends in', deadline: 'Offer ends at midnight after 31 December, Tbilisi time.',
      labels: ['Days', 'Hours', 'Min', 'Sec'], cta: 'Order now',
      ctaLabel: 'Order now — call +995 599 97 95 65', close: 'Dismiss New Year offer'
    }
  };
  function wasDismissed() {
    try { return sessionStorage.getItem(dismissed) === '1'; } catch { return false; }
  }
  const active = () => Date.now() >= starts && Date.now() < ends && !wasDismissed();

  function show() {
    if (!active() || document.getElementById('holiday-offer')) return;
    const make = (tag, name) => {
      const node = document.createElement(tag);
      if (name) node.className = name;
      return node;
    };
    const card = make('aside', 'holiday-offer');
    card.id = 'holiday-offer';
    card.setAttribute('aria-labelledby', 'holiday-offer-title');
    const close = make('button', 'holiday-offer__close');
    close.type = 'button';
    close.textContent = '×';
    const kicker = make('p', 'holiday-offer__kicker');
    const title = make('h2');
    title.id = 'holiday-offer-title';
    const detail = make('p', 'holiday-offer__detail');
    const terms = make('p', 'holiday-offer__terms');
    const countLabel = make('p', 'holiday-offer__count-label');
    const deadline = make('p', 'visually-hidden');
    const counter = make('ul', 'holiday-offer__count');
    // Do not make assistive technology announce changing seconds continuously.
    counter.setAttribute('aria-hidden', 'true');
    const cells = Array.from({length: 4}, () => {
      const item = make('li');
      const value = make('strong');
      const label = make('span');
      item.append(value, label);
      counter.append(item);
      return {value, label};
    });
    const link = make('a', 'holiday-offer__cta');
    link.href = phone;
    const phoneIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    phoneIcon.setAttribute('viewBox', '0 0 24 24');
    phoneIcon.setAttribute('width', '18');
    phoneIcon.setAttribute('height', '18');
    phoneIcon.setAttribute('aria-hidden', 'true');
    phoneIcon.setAttribute('fill', 'none');
    phoneIcon.setAttribute('stroke', 'currentColor');
    phoneIcon.setAttribute('stroke-width', '2.2');
    phoneIcon.setAttribute('stroke-linecap', 'round');
    phoneIcon.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.5 2.1L7.7 9.9a16 16 0 0 0 6.4 6.4l1.3-1.3a2 2 0 0 1 2.1-.5l2.8.5a2 2 0 0 1 1.7 1.9Z');
    phoneIcon.append(path);
    const linkLabel = make('span');
    link.append(phoneIcon, linkLabel);
    function localize() {
      const t = document.documentElement.lang === 'en' ? copy.en : copy.ka;
      kicker.textContent = t.kicker;
      title.textContent = t.title;
      detail.textContent = t.detail;
      terms.textContent = t.terms;
      countLabel.textContent = t.countdown;
      deadline.textContent = t.deadline;
      cells.forEach((cell, index) => { cell.label.textContent = t.labels[index]; });
      linkLabel.textContent = t.cta;
      link.setAttribute('aria-label', t.ctaLabel);
      close.setAttribute('aria-label', t.close);
    }

    let timer;
    const langObserver = new MutationObserver(localize);
    const initialFocus = document.activeElement;
    function remove() {
      const hadFocus = card.contains(document.activeElement);
      clearInterval(timer);
      langObserver.disconnect();
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('pageshow', tick);
      card.remove();
      if (hadFocus && initialFocus?.isConnected) initialFocus.focus({preventScroll: true});
    }
    function dismiss() {
      try { sessionStorage.setItem(dismissed, '1'); } catch { /* Storage may be unavailable. */ }
      remove();
    }
    function tick() {
      const left = ends - Date.now();
      if (left <= 0 || Date.now() < starts) { remove(); return; }
      const total = Math.ceil(left / 1000);
      const values = [Math.floor(total / 86400), Math.floor(total / 3600) % 24,
        Math.floor(total / 60) % 60, total % 60];
      cells.forEach((cell, index) => { cell.value.textContent = String(values[index]).padStart(2, '0'); });
    }
    close.addEventListener('click', dismiss);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { event.stopPropagation(); dismiss(); }
    });
    // Let the native dialer handle the user-initiated call; do not attempt to
    // initiate or simulate a call programmatically.
    localize();
    card.append(close, kicker, title, detail, terms, countLabel, deadline, counter, link);
    document.body.append(card);
    langObserver.observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('pageshow', tick);
    timer = window.setInterval(tick, 1000);
    tick();
  }
  // A tab opened before launch must start the offer without a reload.
  // Recheck on visibility/pageshow because background timers can be delayed.
  let launchTimer;
  function stopWaiting() {
    window.clearTimeout(launchTimer);
    document.removeEventListener('visibilitychange', checkLaunch);
    window.removeEventListener('pageshow', checkLaunch);
  }
  function checkLaunch() {
    window.clearTimeout(launchTimer);
    const now = Date.now();
    if (now >= ends || wasDismissed()) {
      stopWaiting();
      return;
    }
    if (now >= starts) {
      stopWaiting();
      show();
      return;
    }
    // Browsers cap a timeout at a signed 32-bit integer in milliseconds.
    launchTimer = window.setTimeout(checkLaunch, Math.min(starts - now, 2147483647));
  }
  if (Date.now() >= ends || wasDismissed()) return;
  document.addEventListener('visibilitychange', checkLaunch);
  window.addEventListener('pageshow', checkLaunch);
  if (Date.now() < starts) checkLaunch();
  else launchTimer = window.setTimeout(checkLaunch, 900);
})();
