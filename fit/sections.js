'use strict';
function fitHero() {
  const points = [
    [77,55,'cell',t('ფიჭისებრი EVA','Honeycomb EVA'),t('10–12 მმ სისქის მასალის უჯრედებში წყალი და ჭუჭყი გროვდება.','The 10–12 mm thick surface traps water and dirt in its cells.')],
    [47,36,'heel',t('საქუსლე','Heel pad'),t('დამატებითი საფარი მძღოლის ქუსლის ქვეშ.','An extra layer below the driver’s heel.')],
    [29,86,'rim',t('კანტი','Edging'),t('შეარჩიე კანტი შვიდი ფერიდან.','Choose from seven binding colours.')],
    [47,76,'01-fit',t('ქარხნული სამაგრები','Factory anchors'),t('ხალიჩა ქარხნულ სამაგრებზე ფიქსირდება.','The mat clips onto your car’s factory anchors to stay in place.')]
  ];
  return `<section class="fit-hero"><div class="wrap">
    <div class="fit-main">
      <div class="hero-text">
        <div class="kicker">${icon('pin',17)}${t('დამზადებულია თბილისში','Made in Tbilisi')}</div>
        <h1>${t('ავტოხალიჩები<br><em>ზუსტად მორგებული</em>','Car mats<br><em>made to fit</em>')}</h1>
        <p>${t('ვამზადებთ EVA და Classic ხალიჩებს როგორც ერთი ავტომობილისთვის, ისე მთელი ავტოპარკისთვის.','Choose EVA or Classic, tailored to a single vehicle or your entire fleet.')}</p>
        <div class="actions"><a class="cta" href="${businessLink()}">${t('კორპორატიული გაყიდვები','Business solutions')}${icon('arrow')}</a>
          <a class="text-link" href="#design">${t('ჩემი მანქანა','My car')}${icon('link',17)}</a></div>
      </div>
      <div class="product">
        <img src="${asset('01-fit')}" alt="${t('შავი EVA ხალიჩები ლურჯი კანტით','Black EVA mats with blue edging')}" fetchpriority="high">
        ${points.map(([x,y,photo,h,p],i)=>`<button class="point" style="left:${x}%;top:${y}%" data-do="point" aria-expanded="false" aria-controls="p${i}" aria-label="${h}">${icon('plus',19)}</button>
          <div class="bubble" id="p${i}" style="--x:${x}%;--y:${y}%" hidden>
            <div class="point-photo"><img class="${photo==='01-fit'?'anchor-detail':''}" src="${asset(photo)}" alt=""></div><b>${h}</b>${p}
          </div>`).join('')}
      </div>
    </div>
    <a id="find" href="#design" aria-haspopup="dialog">
      <span class="mini-car">${vehicleArtwork('cover')}</span>
      <span class="launch-copy"><strong>${t('შეარჩიე ხალიჩა','Choose your mats')}</strong>
        <span>${t('აირჩიე ავტომობილი და ნახე, როგორ მოერგება ხალიჩა სალონს.','Choose your car and preview your mats.')}</span></span>
      <span class="cta">${t('დაწყება','Get started')}${icon('arrow')}</span>
    </a>
  </div></section>`;
}
function evaProcess() {
  return `<section class="section eva-process" id="eva-process" aria-labelledby="eva-process-title"><div class="wrap">
    <div class="eva-process-card">
      <div class="eva-process-copy">
        <div class="kicker">${t('დამზადების პროცესი','How it is made')}</div>
        <h2 id="eva-process-title">${t('როგორ მზადდება შენი EVA ხალიჩა?','How is your EVA mat made?')}</h2>
        <p>${t('3D ვიდეოში ნახავ, როგორ იქცევა შენი ავტომობილის თარგი ზუსტად მორგებულ EVA ხალიჩად: ზომის აღებიდან, გამოჭრიდან და კანტის შეკერვიდან ფერისა და საქუსლის არჩევამდე.','See in 3D how your car’s pattern becomes a tailored EVA mat: from measuring, cutting and stitching the edging to choosing the colours and heel pad.')}</p>
        <span class="eva-process-duration">${icon('clock',17)} ${t('42 წამი · 3D ვიზუალიზაცია','42 sec · 3D visualisation')}</span>
      </div>
      <figure class="eva-process-player">
        <video controls muted playsinline preload="none" width="720" height="1280" poster="fit/assets/eva-process-poster.webp" aria-label="${t('როგორ მზადდება EVA ხალიჩა · ვიდეო','How an EVA mat is made · video')}">
          <source src="fit/assets/eva-process.mp4" type="video/mp4">
          ${t('ვიდეოს ჩამოსატვირთად','To watch the video')} <a href="fit/assets/eva-process.mp4">${t('დააჭირე აქ','click here')}</a>
        </video>
        <figcaption>${t('ASMR · ხმა ჩართე ვიდეოს მართვის ღილაკიდან','ASMR · Turn sound on from the video controls')}</figcaption>
      </figure>
      <div class="eva-process-action">
        <a class="cta" href="#design">${t('ააწყვე შენი ხალიჩა','Design your mats')}${icon('arrow')}</a>
        <a class="text-link" href="/eva" data-no-edit>${t('EVA ხალიჩები · მასალა და ნამუშევრები','EVA mats · details and examples')}${icon('arrow',16)}</a>
      </div>
    </div>
  </div></section>`;
}
function gallery() {
  const all = t('ყველა','All');
  const controls = drive
    ? `<div class="slide-nav">${round('galleryPrev','prev',previous())}${round('galleryNext','arrow',next())}</div>`
    : !atelier?`<label class="filter">${icon('car')}<select id="filter" aria-label="${t('ფილტრი მარკით','Filter by make')}"><option value="">${t('ყველა მარკა','All makes')}</option>${Array.from(new Set(installs.map(i=>i[0].split(' ')[0]))).sort().map(m=>`<option>${m}</option>`).join('')}</select>${icon('down',16)}</label>`:'';
  return `<section class="section" id="work"><div class="wrap">
    ${headline(drive?'01 / GALLERY':atelier?'03 / '+t('გალერეა','Gallery'):t('გალერეა','Gallery'),t(drive?'ჩვენი ნამუშევრები':atelier?'სხვადასხვა სალონში':'ჩვენი ნამუშევრები',atelier?'Inside the cabin':'Our work'),controls)}
    <div class="gallery-grid" aria-live="polite"></div>
    <button class="text-link more" data-do="more" aria-expanded="false">${icon('tiles',17)}${all} &nbsp;(${installs.length})</button>
    <nav class="model-index" data-no-edit aria-label="${t('მოდელების ნამუშევრები','Work by model')}"><h3>${t('ნამუშევრები მოდელების მიხედვით','Work by model')}</h3><div class="model-links"><a href="/models/toyota-chr" data-no-edit>Toyota C-HR</a><a href="/models/bmw-f30" data-no-edit>BMW F30</a><a href="/models/ford-fusion" data-no-edit>Ford Fusion</a><a href="/models/honda-civic" data-no-edit>Honda Civic</a><a href="/models/toyota-prius-c" data-no-edit>Toyota Prius C</a><a href="/models/lexus-ct200" data-no-edit>Lexus CT 200</a></div><p class="catalog-directory-link"><a class="text-link" href="/models" data-no-edit>${t('ვერ ნახე შენი მოდელი? ყველა მარკა და მოდელი','Cannot find your model? Browse all makes and models')}</a></p></nav>
  </div></section>`;
}
function compare() {
  const items = [
    [t('ფიჭისებრი ზედაპირი','Honeycomb surface'),t('10–12 მმ სისქის EVA-ს უჯრედებში წყალი და ჭუჭყი გროვდება. გასაწმენდად ამოიღე ხალიჩა, ჩამორეცხე და გააშრე.','The 10–12 mm EVA cells catch dirt and water. Lift out the mat, rinse it and let it dry.')],
    [t('ზუსტი მორგება','A tailored fit'),t('ხალიჩის კონტურსა და სამაგრების ადგილებს მანქანის მოდელისა და გამოშვების წლის მიხედვით ვაზუსტებთ.','We confirm the shape and position of the fasteners for your make, model and year.')],
    [t('კანტი და საქუსლე','Binding and heel pad'),t('შეარჩიე კანტი შვიდი ფერიდან. მძღოლის ხალიჩას შეგიძლია საქუსლეც დაამატო.','Choose from seven edging colours and add a heel pad on the driver’s side.')]
  ];
  return `<section class="section" id="detail"><div class="wrap comparison">
    <div class="compare-photo">
      <img src="${asset('eva-reference-after')}" alt="${t('სალონი EVA ხალიჩით','Cabin with an EVA mat')}">
      <img class="original" src="${asset('eva-reference-before')}" alt="${t('სალონი EVA ხალიჩამდე','Cabin before EVA')}">
      <b>${t('მანამდე','Before')}</b><b>${t('შემდეგ','After')}</b>
      <i><span>${icon('drag',22)}</span></i>
      <input type="range" min="0" max="100" value="42" aria-label="${t('გადააცურე ფოტოების შესადარებლად','Slide to compare the photos')}">
    </div>
    <div class="compare-text">
      ${headline(drive?'02 / MATERIAL':atelier?'01 / '+t('მასალა','Material'):t('სალონი მანამდე და შემდეგ','Before and after'),t(atelier?'ყოველი დეტალი':'რატომ EVA?',atelier?'Every detail':'Why EVA?'))}
      ${items.map(([title,desc],i)=>`<details name="features" ${i===0?'open':''}><summary>${title}${icon('plus')}</summary><p>${desc}</p></details>`).join('')}
      <a href="#design" class="text-link">${t('შეარჩიე დიზაინი','Design your set')}${icon('arrow')}</a>
    </div>
  </div></section>`;
}
function faq() {
  const questions = [
    [t('როგორ გავიგო ფასი?','How do I find out the price?'),t('ზუსტი ფასი დამოკიდებულია მანქანაზე, კომპლექტსა და დამატებით დეტალებზე. შეავსე კონფიგურატორი და მოგვწერე WhatsApp-ში.','Pricing depends on the car, coverage and extras. Design your set and send your request via WhatsApp.')],
    [t('რამდენ ხანში მზადდება კომპლექტი?','How long does it take?'),t('ერთი EVA კომპლექტის დამზადებას ჩვეულებრივ 30–40 წუთი სჭირდება. სხვა მასალებისა და კორპორატიული შეკვეთების ვადას წინასწარ შევათანხმებთ.','One EVA set typically takes 30–40 minutes to make. We’ll confirm timing for other materials and larger orders in advance.')],
    [t('შეიძლება მხოლოდ საბარგულის ხალიჩის შეკვეთა?','Can I order just the boot mat?'),t('კი. კომპლექტის არჩევისას მონიშნე „საბარგული“ და მიუთითე მანქანის მარკა, მოდელი და წელი.','Yes. Select “Boot” in the configurator, then enter the make, model and year.')],
    [t('სად მივიღებ შეკვეთას?','How can I get my order?'),t('შეკვეთა შეგიძლია გაიტანო თბილისის ან გორის ფილიალიდან, ან მოითხოვო მიწოდება საქართველოს მასშტაბით.','Collect from our Tbilisi or Gori branch, or request delivery anywhere in Georgia.')],
    [t('რა გარანტია აქვს EVA ხალიჩებს?','What warranty do EVA mats have?'),t('EVA ხალიჩებზე მოქმედებს 3-წლიანი გარანტია. პირობებსა და გამონაკლისებს შეკვეთამდე გაგაცნობთ.','EVA mats come with a 3-year warranty. We’ll confirm the terms and exclusions before you order.')]
  ];
  return `<section class="section" id="faq"><div class="wrap">
    ${headline(drive?'04 / FAQ':atelier?'04 / FAQ':'FAQ',t('ხშირი კითხვები','Common questions'))}
    <div>${questions.map(([title,body])=>`<details name="faq"><summary>${title}${icon('plus')}</summary><p>${body}</p></details>`).join('')}</div>
  </div></section>`;
}
function footer() {
  const ext = (href,label)=>`<a href="${href}" target="_blank" rel="noopener noreferrer">${label} ${icon('link',15)}</a>`;
  return `<footer id="contact"><div class="wrap">
    <div class="foot-main">
      <div>${brand()}<p>${t('ავტოხალიჩები სალონისა და საბარგულისთვის','Tailored mats for your cabin and boot')}</p><a href="/eva" data-no-edit>${t('EVA ხალიჩები · დეტალურად','EVA mats · details')} ${icon('arrow',15)}</a></div>
      <div id="contact-tbilisi"><h3>${t('თბილისი','Tbilisi')}</h3>${phone}<address>${t('აღმაშენებლის ხეივანი 172','172 Davit Aghmashenebeli Alley')}</address>${ext(direction,t('მარშრუტი','Directions'))}${ext(wa,'WhatsApp')}${ext('https://search.google.com/local/writereview?placeid=ChIJtZXR8M5tREARi57DP0bSyIE',t('შეგვაფასე Google-ზე','Review us on Google'))}<a href="/tbilisi" data-no-edit>${t('თბილისის ფილიალი · დეტალურად','Tbilisi branch · details')} ${icon('arrow',15)}</a></div>
      <div id="contact-gori"><h3>${t('გორი','Gori')}</h3><a class="phone" href="tel:+995599412115">${icon('phone',17)}<span>+995 599 41 21 15</span></a><address>${t('კომბინატი, ლომონოსოვის 5','5 Mikheil Lomonosov Street')}</address>${ext('https://www.google.com/maps/dir/?api=1&amp;destination=Moarge%2C%205%20Mikheil%20Lomonosov%20Street%2C%20Gori&amp;destination_place_id=ChIJ-dSzTAyfREARL8-7lpb_owU&amp;travelmode=driving',t('მარშრუტი','Directions'))}${ext('https://search.google.com/local/writereview?placeid=ChIJ-dSzTAyfREARL8-7lpb_owU',t('შეგვაფასე Google-ზე','Review us on Google'))}<a href="/gori" data-no-edit>${t('გორის ფილიალი · დეტალურად','Gori branch · details')} ${icon('arrow',15)}</a></div>
      <a class="round" href="#top" aria-label="${t('დასაწყისში დაბრუნება','Back to top')}">${icon('up')}</a>
    </div>
    <div class="foot-line"><span>© ${new Date().getFullYear()} MOARGE</span>${ext(businessLink(),t('ავტოცენტრებისა და ავტოპარკებისთვის','For dealerships and fleets'))}
      <div class="foot-social">
        <a href="https://www.tiktok.com/@moargemoarge" target="_blank" rel="noopener noreferrer"><img src="business/media/social/tiktok.svg" alt="" width="30" height="30">TikTok</a>
        <a href="https://www.instagram.com/moargemoarge/" target="_blank" rel="noopener noreferrer"><img src="business/media/social/instagram.svg" alt="" width="30" height="30">Instagram</a>
        <a href="https://www.facebook.com/moargeauto" target="_blank" rel="noopener noreferrer"><img src="business/media/social/facebook.svg" alt="" width="30" height="30">Facebook</a>
      </div>
    </div>
  </div></footer>`;
}
