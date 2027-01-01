(() => {
  'use strict';
  // Public demonstration, no profile, enrollment, analytics or coupon issuance.
  const open = document.getElementById('club-gift-toggle');
  const result = document.getElementById('club-gift-result');
  const label = document.getElementById('club-gift-label');
  const share = document.getElementById('club-share');
  const reset = document.getElementById('club-reset');
  const status = document.getElementById('club-share-status');
  const demoCode = document.getElementById('club-demo-code');
  if (!open || !result || !label || !share || !reset || !status || !demoCode) return;
  open.addEventListener('click', () => {
    if (open.getAttribute('aria-expanded') === 'true') return;
    open.setAttribute('aria-expanded','true');
    label.textContent = 'საჩუქარი გახსნილია · დემო';
    result.hidden = false;
    share.focus({preventScroll:true});
  });
  reset.addEventListener('click', () => {
    result.hidden = true;
    open.setAttribute('aria-expanded','false');
    label.textContent = 'გახსენი საჩუქარი';
    status.textContent = '';
    demoCode.hidden = true;
    open.focus({preventScroll:true});
  });
  share.addEventListener('click', async () => {
    const url = 'https://www.moarge.ge/club';
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({title:'MOARGE CLUB',text:'გაიცანი მოარგეს მომავალი კლუბი',url});
        status.textContent = 'გაზიარების ფანჯარა დასრულდა. მიმღების მიერ მიღება არ დასტურდება.';
        demoCode.hidden = false;
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        status.textContent = 'ბმული დაკოპირებულია. ეს არ ადასტურებს გაზიარებას ან ქულებს.';
        demoCode.hidden = false;
      } else {
        status.textContent = 'გასაზიარებელი ბმული: '+url+' · გაზიარება არ დადასტურებულა. საჩვენებელი კოდი მხოლოდ დემოა.';
        demoCode.hidden = false;
      }
    } catch {
      status.textContent = 'გაზიარება არ დასრულდა. ბმული: '+url;
    }
  });
})();
