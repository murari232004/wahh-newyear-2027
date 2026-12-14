// Server-rendered public page (good for SEO and fast first paint).
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const normaliseWaNumber = (n) => {
  let d = String(n || '').replace(/\D/g, '');
  if (d.length === 10) d = '91' + d;
  if (d.length === 11 && d.startsWith('0')) d = '91' + d.slice(1);
  return d;
};

const buildWhatsAppText = (tpl, vals) =>
  String(tpl || '').replace(/\{(name|mobile|participants|message|ref|event)\}/g, (_, k) => String(vals[k] ?? ''));

const ICON_PATHS = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  crown: '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7Z"/><path d="M5 20h14"/>',
  dance: '<circle cx="13" cy="4" r="2"/><path d="m9 22 3-8 3 3v5M6 12l3-4 4 1 3 3 3-1M12 14l-2-5"/>',
  dj: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><path d="M12 2a10 10 0 0 1 10 10"/>',
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4M8 22h8"/>',
  game: '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><path d="M17.3 5H6.7a4 4 0 0 0-4 3.6L2 14.5A3 3 0 0 0 7.2 17l1.2-1.3a2 2 0 0 1 1.5-.7h4.2a2 2 0 0 1 1.5.7l1.2 1.3a3 3 0 0 0 5.2-2.5l-.7-5.9A4 4 0 0 0 17.3 5Z"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z"/><circle cx="12" cy="13" r="3"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  sparkles: '<path d="m12 3-1.9 5.8L4 10.7l6.1 1.9L12 18.5l1.9-5.9 6.1-1.9-6.1-1.9Z"/><path d="M5 3v4M19 17v4M3 5h4M17 19h4"/>',
  whatsapp: '<path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>',
  instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3Z"/>',
  youtube: '<path d="M2.5 17a24 24 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24 24 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.6 49.6 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/><path d="m10 15 5-3-5-3Z"/>',
  arrowL: '<path d="m15 18-6-6 6-6"/>',
  arrowR: '<path d="m9 18 6-6-6-6"/>',
};
const icon = (name, cls = 'ico') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.star}</svg>`;

function renderHome({ site, event, whatsapp, banners, sponsors }, origin) {
  const ogImage = banners[0] ? `${origin}/img/${banners[0].image_id}` : '';
  const contacts = (whatsapp.contacts || []).filter(Boolean);
  const sponsorList = sponsors.filter(s => s.kind !== 'partner');
  const partnerList = sponsors.filter(s => s.kind === 'partner');
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.mapQuery || event.venue)}`;
  const mapEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(event.mapQuery || event.venue)}&output=embed`;

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Event', name: event.title,
    startDate: event.startISO, endDate: event.endISO, eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: event.venue, address: event.venue },
    image: ogImage ? [ogImage] : undefined, description: event.description,
    organizer: { '@type': 'Organization', name: event.organiser, url: origin },
    offers: event.priceValue ? { '@type': 'Offer', price: String(event.priceValue), priceCurrency: 'INR', availability: 'https://schema.org/InStock', url: origin + '/#book' } : undefined,
  };

  const slides = banners.map((b, i) => `
      <div class="slide${i === 0 ? ' is-active' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${banners.length}">
        <div class="slide-bg" style="background-image:url('/img/${esc(b.image_id)}')"></div>
        <img class="slide-img" src="/img/${esc(b.image_id)}" alt="${esc(b.title || event.title)}" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
      </div>`).join('');

  const logoTile = (s) => `<figure class="logo-tile"><div class="logo-frame"><img src="/img/${esc(s.image_id)}" alt="${esc(s.name)} logo" loading="lazy" decoding="async"></div><figcaption>${esc(s.name)}</figcaption></figure>`;
  const socials = Object.entries(site.socials || {}).filter(([, u]) => /^https:\/\//.test(u));

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.seoDescription)}">
<meta name="theme-color" content="#0a0303">
<link rel="canonical" href="${esc(origin)}/">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(site.title)}">
<meta property="og:description" content="${esc(site.seoDescription)}">
<meta property="og:url" content="${esc(origin)}/">
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}"><meta name="twitter:image" content="${esc(ogImage)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
${site.logoImageId ? `<link rel="icon" href="/img/${esc(site.logoImageId)}">` : '<link rel="icon" href="/favicon.svg" type="image/svg+xml">'}
${banners[0] ? `<link rel="preload" as="image" href="/img/${esc(banners[0].image_id)}" fetchpriority="high">` : ''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;900&family=Great+Vibes&family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body>
<div class="fx" aria-hidden="true"><span class="beam b1"></span><span class="beam b2"></span><span class="beam b3"></span><span class="beam b4"></span><canvas id="sparks"></canvas></div>

<header class="nav" id="top">
  <a class="brand" href="#top">${site.logoImageId ? `<img src="/img/${esc(site.logoImageId)}" alt="${esc(site.brandName)}">` : ''}<span>${esc(site.brandName)}</span></a>
  <nav class="nav-links" aria-label="Main">
    <a href="#book">Book</a><a href="#details">Event</a><a href="#vibes">Activities</a><a href="#sponsors">Sponsors</a><a href="#venue">Venue</a>
  </nav>
  <a class="btn btn-gold btn-sm" href="#book">Book Entry</a>
</header>

<main>
<section class="hero" aria-label="Event banners">
  <div class="slider" data-count="${banners.length}">
    ${slides || `<div class="slide is-active hero-fallback"><h1 class="gold-text">${esc(event.title)}</h1></div>`}
    ${banners.length > 1 ? `
    <button class="sl-arrow prev" aria-label="Previous banner">${icon('arrowL')}</button>
    <button class="sl-arrow next" aria-label="Next banner">${icon('arrowR')}</button>
    <div class="sl-dots" role="tablist">${banners.map((_, i) => `<button class="dot${i === 0 ? ' is-active' : ''}" aria-label="Show banner ${i + 1}" data-i="${i}"></button>`).join('')}</div>` : ''}
  </div>
</section>

<section class="cta-strip">
  <div class="wrap cta-inner">
    <div class="cta-text">
      <h1 class="cta-title"><span class="script">New Year</span> <span class="gold-text">${esc(event.title.replace(/^NEW YEAR\s*/i, '') || event.title)}</span></h1>
      <p class="cta-meta">${icon('calendar')} ${esc(event.dateText)} <span class="sep">•</span> ${icon('clock')} ${esc(event.timeText)} <span class="sep">•</span> ${icon('ticket')} ${esc(event.price)}</p>
    </div>
    <div class="countdown" id="countdown" data-start="${esc(event.startISO)}" aria-live="polite">
      <div><b data-u="d">--</b><span>Days</span></div><div><b data-u="h">--</b><span>Hrs</span></div><div><b data-u="m">--</b><span>Min</span></div><div><b data-u="s">--</b><span>Sec</span></div>
    </div>
    <a class="btn btn-gold btn-lg pulse" href="#book">BOOK YOUR ENTRY</a>
  </div>
</section>

<section class="section book" id="book">
  <div class="wrap book-grid">
    <div class="book-copy reveal">
      <p class="eyebrow">Limited entries</p>
      <h2 class="h2 gold-text">BOOK YOUR ENTRY NOW</h2>
      <p class="lead">Be Part of the Biggest New Year Celebration!</p>
      <ul class="how">
        <li><b>1</b><span>Fill in your details</span></li>
        <li><b>2</b><span>WhatsApp opens with your booking message ready</span></li>
        <li><b>3</b><span>Tap <strong>Send</strong>. The organisers will reply to confirm your entry &amp; payment</span></li>
      </ul>
      <div class="price-pill">${icon('ticket')} Entry ${esc(event.price)}</div>
    </div>
    <form class="card form reveal" id="bookingForm" novalidate>
      <div class="field">
        <label for="f-name">Full Name <em>*</em></label>
        <input id="f-name" name="name" autocomplete="name" required minlength="2" maxlength="80" placeholder="e.g. Rahul Kumar">
        <small class="err" data-for="name"></small>
      </div>
      <div class="field">
        <label for="f-mobile">Mobile Number <em>*</em></label>
        <div class="phone"><span>+91</span><input id="f-mobile" name="mobile" type="tel" inputmode="numeric" autocomplete="tel-national" required maxlength="14" placeholder="10-digit mobile number"></div>
        <small class="err" data-for="mobile"></small>
      </div>
      <div class="field">
        <label for="f-people">Number of Participants <em>*</em></label>
        <div class="stepper">
          <button type="button" data-step="-1" aria-label="Fewer participants">−</button>
          <input id="f-people" name="participants" type="number" inputmode="numeric" min="1" max="50" value="1" required>
          <button type="button" data-step="1" aria-label="More participants">+</button>
        </div>
        <small class="err" data-for="participants"></small>
      </div>
      <div class="field">
        <label for="f-msg">Additional Message <span class="opt">(optional)</span></label>
        <textarea id="f-msg" name="message" rows="3" maxlength="500" placeholder="Couple entry, group booking, any questions…"></textarea>
      </div>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn btn-gold btn-block btn-lg" type="submit" id="bookBtn">${icon('whatsapp')} BOOK NOW ON WHATSAPP</button>
      <p class="fine">Your booking is <strong>not confirmed</strong> until you send the WhatsApp message and the organisers confirm it.</p>
      <div class="form-msg" id="formMsg" role="status" aria-live="polite" hidden></div>
    </form>
  </div>
</section>

<section class="section" id="details">
  <div class="wrap">
    <p class="eyebrow center">${esc(event.organiser)} × ${esc(event.association)}</p>
    <h2 class="h2 center gold-text">EVENT DETAILS</h2>
    ${event.description ? `<p class="lead center narrow">${esc(event.description)}</p>` : ''}
    <div class="cards">
      <article class="card info reveal">${icon('crown', 'ico big')}<h3>Organiser</h3><p>${esc(event.organiser)}</p><small>In association with ${esc(event.association)}</small></article>
      <article class="card info reveal">${icon('calendar', 'ico big')}<h3>Date</h3><p>${esc(event.dateText)}</p></article>
      <article class="card info reveal">${icon('clock', 'ico big')}<h3>Time</h3><p>${esc(event.timeText)}</p></article>
      <article class="card info reveal">${icon('pin', 'ico big')}<h3>Venue</h3><p>${esc(event.venue)}</p><a class="link" href="${esc(mapUrl)}" target="_blank" rel="noopener">Get directions →</a></article>
      <article class="card info reveal hl">${icon('ticket', 'ico big')}<h3>Entry</h3><p class="price">${esc(event.price)}</p><a class="link" href="#book">Book now →</a></article>
      <article class="card info reveal">${icon('phone', 'ico big')}<h3>Contact</h3>${contacts.map(c => `<p><a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">${esc(c)}</a></p>`).join('')}</article>
      ${event.lineup ? `<article class="card info reveal">${icon('music', 'ico big')}<h3>Featuring</h3><p>${esc(event.lineup)}</p></article>` : ''}
    </div>
  </div>
</section>

<section class="section vibes" id="vibes">
  <div class="wrap">
    <h2 class="h2 center gold-text">WHAT'S ON THE NIGHT</h2>
    <div class="acts">
      ${(event.activities || []).map(a => `<article class="act reveal"><div class="act-ico">${icon(a.icon, 'ico big')}</div><h3>${esc(a.name)}</h3>${a.text ? `<p>${esc(a.text)}</p>` : ''}</article>`).join('')}
    </div>
  </div>
</section>

${sponsors.length ? `
<section class="section" id="sponsors">
  <div class="wrap">
    <h2 class="h2 center gold-text">SPONSORS &amp; PARTNERS</h2>
    <div class="spons">
      ${sponsorList.length ? `<div class="spons-group"><p class="eyebrow center">Our Sponsors</p><div class="logos">${sponsorList.map(logoTile).join('')}</div></div>` : ''}
      ${partnerList.length ? `<div class="spons-group"><p class="eyebrow center">Creative Partner${partnerList.length > 1 ? 's' : ''}</p><div class="logos">${partnerList.map(logoTile).join('')}</div></div>` : ''}
    </div>
  </div>
</section>` : ''}

<section class="section" id="venue">
  <div class="wrap venue-grid">
    <div class="reveal">
      <h2 class="h2 gold-text">THE VENUE</h2>
      <p class="lead">${esc(event.venue)}</p>
      <p class="muted">${esc(event.dateText)} · ${esc(event.timeText)}</p>
      <div class="venue-actions">
        <a class="btn btn-outline" href="${esc(mapUrl)}" target="_blank" rel="noopener">${icon('pin')} Open in Google Maps</a>
        ${contacts[0] ? `<a class="btn btn-outline" href="tel:${esc(contacts[0].replace(/[^\d+]/g, ''))}">${icon('phone')} Call ${esc(contacts[0])}</a>` : ''}
      </div>
    </div>
    <div class="map reveal"><iframe title="Venue map" src="${esc(mapEmbed)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
  </div>
</section>
</main>

<footer class="footer">
  <div class="wrap foot">
    <div>
      <p class="foot-brand gold-text">${esc(site.brandName)}</p>
      <p class="muted">${esc(site.footerText)}</p>
    </div>
    <div class="foot-right">
      ${socials.length ? `<div class="socials">${socials.map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(k)}">${icon(k)}</a>`).join('')}</div>` : ''}
      ${contacts.length ? `<p class="muted">Contact: ${contacts.map(c => `<a href="tel:${esc(c.replace(/[^\d+]/g, ''))}">${esc(c)}</a>`).join(', ')}</p>` : ''}
      <p class="muted small">© ${new Date().getFullYear()} ${esc(event.organiser)}. All rights reserved.</p>
    </div>
  </div>
</footer>

<a class="sticky-book btn btn-gold" href="#book">${icon('ticket')} BOOK YOUR ENTRY · ${esc(event.price.replace(/^starting\s*/i, ''))}</a>
<script src="/js/site.js" defer></script>
</body>
</html>`;
}

module.exports = { renderHome, buildWhatsAppText, normaliseWaNumber, esc };
