// Building blocks shared by the pages: navigation, footer, agenda rows,
// interview cards, news items… Every function returns an HTML string. `P` is
// the page context from context.js (links, image URLs, data).

import { esc, fmtShort, fmtHours, WEEKDAYS_SHORT, weekday, parseDate, monthLabel, MONTHS_SHORT, excerpt, stripMarkdown, splitList, commaList, waLink, formatPhone, slugify, eventEnd, hash, spotifyPlaylistId } from '../util.js';
import { symbols, lockup, wordmark, llama, llamaUse, ring } from './svg.js';
import { IMAGE_SLOTS, PHOTOS, NAV } from '../config.js';
import { regionOf } from '../places.js';

export { NAV };

export { symbols, llama, llamaUse, ring, wordmark, hash };

// Where a field shows on the page, for the admin's live preview: its path in the form, as
// data-f ("title", "hero.text", "qa.2.a"; several fields, separated by spaces). The admin rings
// the places of the field being edited and takes a click on one to its field
// (src/admin/spotlight.js). Published pages carry no marks. Rows of a list keep the form's
// numbers, also where empty rows are left out. `npm run check` finds fields without a place
// (or a note, offPage in src/schema.js) and marks of fields that are gone.
export function mark(P, ...paths) {
  return P.preview ? ` data-f="${esc(paths.join(' '))}"` : '';
}

// Link for "send us your event" / "I want to be interviewed" / "talk to us" (the top
// button, 'top'): WhatsApp with a ready-made message, falling back to e-mail, then to
// the Contrate page.
export function rolêLink(P, which = 'event') {
  const { cta = {}, top = {} } = P.site;
  return contactLink(P, { event: cta.eventMessage, interview: cta.interviewMessage, top: top.message }[which]);
}

// The same with any message (the invite in the Agenda's highlights).
export function contactLink(P, message) {
  const { contact = {} } = P.site;
  return waLink(contact.whatsapp, message) || (contact.email ? `mailto:${contact.email}` : P.href('contrate/'));
}

// Words wrapped for the slide-up reveal. `d` delays the whole group. A word with something past its
// line, at the big titles' line height, has its text in data-w too: site.css draws that part again,
// in front of the line it reaches. OVER is accents and the ª of "3ª", and .hi has the title leave
// them room above; UNDER, cedillas (.ced, room below) and the tails of commas, Qs and parentheses.
// `red`: the parts of the text in red, separated by commas, with `attrs` on their words.
const OVER = /[à-åè-ïñ-öù-ýªº]/i;
const UNDER = /[ç,q()]/i;
const bare = (w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
export function split(text, d = 0, { red = '', attrs = '' } = {}) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lit = new Set();
  for (const part of commaList(red).map((x) => x.split(/\s+/).map(bare))) {
    const at = words.findIndex((_, i) => part.every((w, k) => w === bare(words[i + k] || '')));
    if (at >= 0) part.forEach((_, k) => lit.add(at + k));
  }
  return words.map((w, i) => {
    const cls = `sw${OVER.test(w) ? ' hi' : ''}${/ç/i.test(w) ? ' ced' : ''}${lit.has(i) ? ' red' : ''}`;
    const again = OVER.test(w) || UNDER.test(w) ? ` data-w="${esc(w)}"` : '';
    return `<span class="${cls}"${again}${lit.has(i) ? attrs : ''} style="--i:${i}${d ? `;--d:${d}ms` : ''}"><span class="si">${esc(w)}</span></span>`;
  }).join(' ');
}

// The width of a big title's longest word, in em, for site.css to keep it whole on any screen (--word).
// LETTERS has Anton's, in thousandths of an em: an accent doesn't widen its letter, and what isn't here
// is at most about 500. A word may break after a hyphen, so each part counts on its own.
const LETTERS = {
  A: 486, B: 479, C: 475, D: 494, E: 412, F: 399, G: 485, H: 499, I: 227, J: 467, K: 473, L: 398, M: 747,
  N: 498, O: 487, P: 473, Q: 494, R: 477, S: 462, T: 396, U: 474, V: 470, W: 712, X: 484, Y: 447, Z: 411,
  1: 331, '.': 229, ',': 237, ':': 242, ';': 245, '!': 229, '’': 235, "'": 214, '(': 291, ')': 291, '-': 311, '–': 311,
  '&': 520, '#': 547, '@': 865, '%': 1057, '…': 708, '«': 579, '»': 579, Æ: 641, Œ: 650, '®': 675, '©': 675, '™': 925,
  ' ': 234,
};
const plain = (text) => String(text || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const widthOf = (text) => [...text].reduce((sum, c) => sum + (LETTERS[c] || 500), 0);
export function fit(...texts) {
  const words = plain(texts.join(' ')).match(/[^\s–—-]+[–-]?/g) || [];
  return ` style="--word:${Math.max(1000, ...words.map(widthOf)) / 1000}"`;
}
// The same for texts that stay on one line each, the longest of them (the names on the Sobre page).
export function widest(texts) {
  return Math.max(1000, ...texts.map((t) => widthOf(plain(t).trim().replace(/\s+/g, ' ')))) / 1000;
}

// "Instalar o app": hidden until site.js finds the browser can install the site (or it's an
// iPhone, where the button shows the way through Compartilhar).
const ICON_INSTALL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
const installButton = (attrs = '') => `<button class="btn btn-ghost btn-sm install" type="button"${attrs}>${ICON_INSTALL} Instalar o app</button>`;

export function nav(P, current = '') {
  const links = NAV.map((n) => `<a href="${P.href(n.href)}"${n.key === current ? ' aria-current="page"' : ''}>${n.label}</a>`).join('');
  // the top button, white in the nav and red at the bottom of the phone menu: one text, one message
  const top = P.site.top || {};
  const talk = (cls) => `<a class="btn ${cls}" href="${esc(rolêLink(P, 'top'))}" target="_blank" rel="noopener"${mark(P, 'top.label', 'top.message')}>${esc(top.label || 'Fale com a LLama')} <span class="arr">→</span></a>`;
  return `<header class="nav" id="nav">
  <a class="brand" href="${P.href('')}" aria-label="LLama Lab — capa">${lockup}</a>
  <nav class="nav-links" aria-label="Seções">${links}</nav>
  <div class="nav-cta">${radioStations(P).length ? somControl : '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'}${talk('btn-solid')}<button class="burger" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu"><i></i><i></i></button></div>
</header>
<div class="menu" id="menu" hidden>
  <div class="menu-top"><a href="${P.href('')}" aria-label="LLama Lab — capa">${lockup}</a><button class="close" type="button" aria-label="Fechar menu">×</button></div>
  <nav aria-label="Menu">${links}</nav>
  ${talk('btn-red')}
  <div class="menu-app" data-install hidden><p><b>Leve o LLama Lab no celular.</b>A agenda abre direto da tela inicial, até sem internet.</p>${installButton()}</div>
</div>`;
}

// The strip under the nav that invites to install the app (designs/21-instalar): site.js shows it
// when the visitor has looked around a little, where the browser can install the site. Its texts
// are the team's (Capa e contatos → Convite para instalar o app): one line for touch screens and
// one for computers, of which site.css shows one. Its Instalar is the menu's button (.install).
// It comes after the nav and the menu, which the page swap replaces, so it stays from page to page.
const ICON_CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
export function appInvite(P) {
  const app = P.site.app || {};
  return `<aside class="app-invite" id="app-invite" aria-label="Instalar o app" hidden>
  <img src="${P.href('assets/icons/site-192.png')}" alt="" width="44" height="44" loading="lazy" decoding="async">
  <p><b>${esc(app.title || 'Quer o app da LLama?')}</b><span class="ph">${esc(app.phone || 'A agenda num toque, até sem internet.')}</span><span class="pc">${esc(app.computer || 'Ícone e janela própria, até sem internet.')}</span></p>
  <button class="btn btn-red install" type="button">Instalar</button>
  <button class="app-x" type="button" aria-label="Agora não">${ICON_CLOSE}</button>
</aside>`;
}

/* ---------- the radio ---------- */

// Stations with a name and a valid playlist link. The admin preview has no radio:
// it would load Spotify into every preview.
export function radioStations(P) {
  if (P.preview) return [];
  return ((P.site.radio || {}).stations || [])
    .map((s) => ({ name: String(s.name || '').trim(), id: spotifyPlaylistId(s.url) }))
    .filter((s) => s.name && s.id);
}

const ICON_PLAY = '<svg class="ic-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z"/></svg>';
const ICON_PAUSE = '<svg class="ic-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z"/></svg>';
const chevron = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;

// Play/pause next to the equalizer bars in the nav (radio.js makes it work).
const somControl = `<div class="som"><button class="som-btn" type="button" aria-pressed="false" aria-label="Tocar o rádio">${ICON_PLAY}${ICON_PAUSE}</button><span class="eqv" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="som-tip" aria-hidden="true"><small>Bota um som?</small><b data-radio-name></b></span></div>`;

// The radio docked at the bottom of every page: a knob, a dial with the stations and,
// once the visitor presses play, Spotify's own player. It stays hidden until radio.js
// sets it up, so pages without JavaScript don't show a radio that can't play.
export function radio(P) {
  const stations = radioStations(P);
  if (!stations.length) return '';
  const n = stations.length;
  const x = (i) => (n > 1 ? 5 + (i * 90) / (n - 1) : 50).toFixed(2);
  const mhz = [88, 90, 92, 94, 96, 98, 100, 102, 104, 106, 108].map((f) => `<span>${f}</span>`).join('');
  const dial = stations.map((s, i) => `<button class="st${i % 2 ? ' lo' : ''}" type="button" data-id="${s.id}" style="--i:${i};--x:${x(i)}%" aria-pressed="false">${esc(s.name)}</button>`).join('');
  return `<div class="radio" id="radio" data-hidden="false" style="--n:${n}" hidden>
  <button class="alca" type="button" aria-expanded="true" aria-label="Esconder o rádio"><span class="eqv sm" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="alca-l">Rádio · <span data-radio-name></span></span>${chevron('M6 9l6 6 6-6')}</button>
  <div class="knob-w"><button class="knob" type="button" data-radio="next" aria-label="Próxima estação"></button><small aria-hidden="true">Sintonia</small></div>
  <div class="dial" role="group" aria-label="Estações do rádio">
    <div class="scale"><div class="mhz" aria-hidden="true">${mhz}</div><div class="ticks" aria-hidden="true"></div><span class="halo" aria-hidden="true"></span><span class="needle" aria-hidden="true"></span>${dial}</div>
    <button class="nudge l" type="button" data-radio="prev" aria-label="Estação anterior">${chevron('M15 6l-6 6 6 6')}</button>
    <button class="nudge r" type="button" data-radio="next" aria-label="Próxima estação">${chevron('M9 6l6 6-6 6')}</button>
  </div>
  <div class="slot">
    <div class="inv"><button class="play-big" type="button" data-radio="play" aria-label="Tocar o rádio">${ICON_PLAY}</button><p><b>Bota um som?</b><span>A LLama sintonizou <b data-radio-name></b>.</span></p></div>
    <div class="sp"></div>
    <p class="sp-hint" role="status" hidden>Aperta o ▶ do Spotify</p>
  </div>
</div>`;
}

// The two ribbons at the bottom of the home stage. Between x = 0 and 1440 they're the original
// waves; they go on to x = -520 and 1980 for windows wider than 16:10, where the stage scales to
// the window's height and the SVG (slice) shows more of their length. Each repeats its phrase
// enough times to fill the path even after site.js shifts it back by one phrase to make it flow
// (about 14.5 units a letter at 30px; phones use bigger letters, so more than enough), and says
// how many times in data-n.
export function ribbons(top, bottom, P = null) {
  const at = (path) => (P ? mark(P, path) : '');
  const PATH = 2600; // each path's length, in units (2561 and 2563)
  const line = (words, path) => {
    const list = (words || []).map((w) => String(w).trim()).filter(Boolean);
    const unit = list.map((w) => `${esc(w)} <tspan class="st">✺</tspan> `).join('');
    const letters = list.reduce((n, w) => n + w.length + 3, 0) || 1;
    const times = Math.max(4, Math.ceil(PATH / (letters * 15)) + 1);
    return `<textPath href="#${path}" data-n="${times}">${unit.repeat(times)}</textPath>`;
  };
  return `<div class="ribbons" aria-hidden="true">
  <svg viewBox="-720 0 2880 230" preserveAspectRatio="xMidYMax slice">
    <defs>
      <path id="rpa" d="M-520 114C-362.6 148.5-196.3 190-80 150C240 40 520 60 760 140S1220 230 1540 70C1620 30 1800 20 1980 90"/>
      <path id="rpb" d="M-520 143.1C-337.1 104.4-144.8 45.2-80 70C260 200 640 210 940 120S1320 30 1540 150C1628.8 198.4 1808.7 227.3 1980 199.9"/>
    </defs>
    <g class="rb-b"${at('ribbons.bottom')}><use href="#rpb" class="rb-band"/><text class="rb-text">${line(bottom, 'rpb')}</text></g>
    <g class="rb-a"${at('ribbons.top')}><use href="#rpa" class="rb-band"/><text class="rb-text">${line(top, 'rpa')}</text></g>
  </svg>
</div>`;
}

export function stage() {
  return '<div class="spot"></div><div class="beams" aria-hidden="true"><i></i><i></i><i></i></div>';
}

// Dark page header used by every inner page. f: the fields its eyebrow, title and lead show,
// for the admin's preview (mark()).
export function pageHero(P, { crumbs = [], eyebrow = '', live = false, title = '', titleClass = '', lead = '', extra = '', f = {} }) {
  const at = (key) => (f[key] ? mark(P, f[key]) : '');
  return `<section class="phero">
  ${stage()}
  <div class="phero-in">
    ${breadcrumbs(P, crumbs)}
    ${eyebrow ? `<p class="eyebrow"${at('eyebrow')}>${live ? '<span class="live"></span>' : ''}${esc(eyebrow)}</p>` : ''}
    <h1 class="h2 ${titleClass}" data-split${fit(title)}${at('title')}>${split(title)}</h1>
    ${lead ? `<p class="lead" data-r style="--d:200ms"${at('lead')}>${esc(lead)}</p>` : ''}
    ${extra}
  </div>
  <div class="noise"></div>
</section>`;
}

// items: [label, href] each, the last one [label, '', field] when it shows a field (mark()).
export function breadcrumbs(P, items) {
  if (!items.length) return '';
  return `<nav class="crumbs" aria-label="Caminho"><a href="${P.href('')}">Capa</a>${items.map(([label, href, f]) => `<span aria-hidden="true">/</span>${href ? `<a href="${href}">${esc(label)}</a>` : `<span${f ? mark(P, f) : ''}>${esc(label)}</span>`}`).join('')}</nav>`;
}

// The text under the name in the footer, editable in the admin (Capa e contatos → Rodapé).
// This is what it said before it was, and what it says if it's ever left empty.
const FOOTER_TEXT = 'Laboratório criativo de divulgação cultural. Agenda, entrevistas e notícias de quem faz a cultura acontecer em Dourados — MS.';

// The round button's text, around its circle. Whatever the editors write, it goes round as
// many times as fit at the old letters (12.5, about 11.5 units a letter with their spacing),
// at least once; then the letters grow to fill those turns, up to 18.5, and textLength
// spreads what's left so the circle closes exactly (Firefox ignores it on a path, so
// closeRings() in site.js spreads the letters too). Between one turn and two (texts of 20 to
// 27 letters) neither fits exactly, and the text takes the count that changes the old spacing
// least. The admin's field takes up to 40 letters, which keeps them at 12.5 or more.
const RING = 2 * Math.PI * 84; // the circle the text runs on, in the SVG's units (200 a side)
function turns(label) {
  // No-break spaces around the dot: SVG drops a text's last plain space, which left no space
  // after the dot where the text meets its start ("AGENDA •COLOQUE").
  const unit = `${label}\u00a0•\u00a0`;
  const at = (loops) => {
    const size = Math.min(18.5, Math.max(12.5, RING / (unit.length * loops * 0.92)));
    // how far the spacing moves from the old one (0.92 of the letter size, a letter with its space)
    return { unit, loops, size: Math.round(size * 10) / 10, off: Math.abs(RING / (unit.length * loops * size) - 0.92) };
  };
  const few = Math.max(1, Math.floor(RING / (unit.length * 11.5)));
  const [a, b] = [at(few), at(few + 1)];
  return b.off < a.off ? b : a;
}

// The letter size goes in a style: site.css's rule for the text would win over an attribute.
function roundText(label) {
  const { unit, loops, size } = turns(label);
  return `<svg class="mt" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="mc" d="M100 100m-84 0a84 84 0 1 1 168 0a84 84 0 1 1-168 0"/></defs><text style="font-size:${size}px"><textPath href="#mc" textLength="${RING.toFixed(1)}" lengthAdjust="spacing">${esc(unit.repeat(loops))}</textPath></text></svg>`;
}

export function footer(P, { withCta = true } = {}) {
  const c = P.site.contact || {};
  const cta = P.site.cta || {};
  const social = [
    c.instagram && ['Instagram', `https://instagram.com/${c.instagram.replace(/^@/, '')}`, 'contact.instagram'],
    c.tiktok && ['TikTok', `https://www.tiktok.com/@${c.tiktok.replace(/^@/, '')}`, 'contact.tiktok'],
    c.youtube && ['YouTube', c.youtube, 'contact.youtube'],
    c.spotify && ['Spotify', c.spotify, 'contact.spotify'],
  ].filter(Boolean);
  const year = (parseDate(P.today) || { y: new Date().getFullYear() }).y;
  const label = cta.eventLabel || 'Coloque seu evento na agenda';
  const lines = [cta.line1 || 'Tem um rolê', cta.line2 || 'rolando?', cta.highlight || 'A gente espalha.'];
  const ctaHtml = withCta ? `<div class="cta">
    <h2 class="h-cta"${fit(...lines)}><span data-split${mark(P, 'cta.line1')}>${split(lines[0])}</span><br><span data-split${mark(P, 'cta.line2')}>${split(lines[1], 120)}</span><br><span class="red" data-split${mark(P, 'cta.highlight')}>${split(lines[2], 240)}</span></h2>
    <div class="cta-row">
      <p data-r${mark(P, 'cta.text')}>${esc(cta.text || '')}</p>
      <div class="side">
        <a class="magnet" href="${esc(rolêLink(P))}" target="_blank" rel="noopener"${mark(P, 'cta.eventLabel', 'cta.eventMessage')}><span class="sr">${esc(label)}</span>${roundText(label)}<span class="ma" aria-hidden="true">→</span></a>
        ${cta.interviewLabel ? `<a class="link" href="${esc(rolêLink(P, 'interview'))}" target="_blank" rel="noopener"${mark(P, 'cta.interviewLabel', 'cta.interviewMessage')}>${esc(cta.interviewLabel)} →</a>` : ''}
      </div>
    </div>
  </div>` : '';
  return `<section class="panel dark foot" id="contato">
  ${ctaHtml}
  <div class="fgrid">
    <div><h2>LLama Lab</h2><p${mark(P, 'footer.text')}>${esc((P.site.footer || {}).text || FOOTER_TEXT)}</p><div class="btns">${c.whatsapp ? `<a class="btn btn-red btn-sm" href="${esc(waLink(c.whatsapp))}" target="_blank" rel="noopener"${mark(P, 'contact.whatsapp')}>Chama no WhatsApp <span class="arr">→</span></a>` : ''}${installButton(' data-install hidden')}</div></div>
    <div><h2>Navegue</h2>${NAV.map((n) => `<a href="${P.href(n.href)}">${n.label}</a>`).join('')}</div>
    ${social.length ? `<div><h2>Redes</h2>${social.map(([name, url, path]) => `<a href="${esc(url)}" target="_blank" rel="noopener"${mark(P, path)}>${name}</a>`).join('')}</div>` : ''}
    <div><h2>Contato</h2>${c.email ? `<a href="mailto:${esc(c.email)}"${mark(P, 'contact.email')}>${esc(c.email)}</a>` : ''}${c.whatsapp ? `<a href="${esc(waLink(c.whatsapp))}" target="_blank" rel="noopener"${mark(P, 'contact.whatsapp')}>${esc(formatPhone(c.whatsapp))}</a>` : ''}<a href="${P.href('sobre/')}">Dourados — MS</a></div>
  </div>
  <div class="fwm" data-io><div class="peek" aria-hidden="true"><div class="pk">${llama('', { halo: true })}</div></div><span class="bubble" aria-hidden="true">Bora?</span>${wordmark('')}</div>
  <div class="legal"><span${mark(P, 'contact.cnpj')}>© ${year} LLama Lab — Laboratório Criativo${c.cnpj ? ` · CNPJ ${esc(c.cnpj)}` : ''}</span><span>Feito em Dourados, no volume máximo.<a class="team" href="${P.href('admin')}" data-app-only hidden>Área da equipe</a></span></div>
</section>`;
}

/* ---------- images ---------- */

// `focus`: where to crop when the box is another shape than the image, unless the image
// has its own (a CSS object-position, chosen in the admin).
export function img(P, image, { cls = '', eager = false, alt, focus: fallback = '', attrs = '' } = {}) {
  if (!image || !image.src) return '';
  const dims = image.w && image.h ? ` width="${image.w}" height="${image.h}"` : '';
  const pos = image.focus || fallback;
  const focus = pos ? ` style="object-position:${esc(pos)}"` : '';
  // eager: the page's main picture, at the top; the browser fetches it before the rest
  return `<img${cls ? ` class="${cls}"` : ''}${attrs} src="${esc(P.src(image.src))}" alt="${esc(alt ?? image.alt ?? '')}"${dims}${focus} loading="${eager ? 'eager' : 'lazy'}"${eager ? ' fetchpriority="high"' : ''} decoding="async">`;
}

export function llamaFallback() {
  return `<div class="sun" aria-hidden="true"></div>${llamaUse('ll-fb')}`;
}

/* ---------- agenda ---------- */

export function eventUrl(P, ev) {
  return P.href(`agenda/${ev.id}/`);
}

export function eventWhere(ev) {
  return [ev.venue, ev.city && ev.city !== 'Dourados' ? ev.city : ''].filter(Boolean).join(' · ');
}

export function eventInfo(ev) {
  return [fmtHours(ev), ev.price].filter(Boolean).join(' · ');
}

export function eventLine(ev) {
  if (ev.summary) return ev.summary;
  const acts = splitList(ev.lineup);
  if (acts.length) return acts.join(' + ');
  return excerpt(stripMarkdown(ev.description), 110);
}

export function row(P, ev, i = 0, { past = false, tag = 'li' } = {}) {
  const p = parseDate(ev.date);
  const v = hash(ev.id) % 5;
  // an event that already happened and has its album: the photos, in red, instead of its type
  const album = past && P.albumOf ? P.albumOf.get(ev.id) : null;
  const until = past ? '' : ` data-until="${esc(eventEnd(ev))}"`;
  const imgAttr = ev.image && ev.image.src ? ` data-img="${esc(P.src(ev.image.src))}"` : '';
  const multi = ev.endDate && ev.endDate > ev.date ? ` → ${parseDate(ev.endDate).d}/${parseDate(ev.endDate).m}` : '';
  const line = eventLine(ev);
  return `<${tag} data-cats="${esc(cats(ev.category, 'role'))}" data-region="${regionOf(ev.city)}"${until}><a class="row${past ? ' past' : ''}${album ? ' ph' : ''}" id="ev-${esc(ev.id)}" href="${eventUrl(P, ev)}" data-r style="--d:${(i % 5) * 80}ms" data-v="${v}"${imgAttr}>
  <div class="d"><b>${String(p.d).padStart(2, '0')}</b><span>${MONTHS_SHORT[p.m - 1].toUpperCase()}<br>${WEEKDAYS_SHORT[weekday(ev.date)].toUpperCase()}${multi}</span></div>
  <div class="t"><h3>${esc(ev.title)}</h3>${line ? `<p>${esc(line)}</p>` : ''}</div>
  <div class="v"><span>${esc(eventWhere(ev) || 'Dourados')}</span><span>${esc(eventInfo(ev) || (past ? 'Já rolou' : ''))}</span></div>
  ${album ? `<span class="tag ph">${ICON_CAM}${esc(photoCount(album))}</span>` : `<span class="tag">${esc(ev.category || 'Rolê')}</span>`}<span class="go" aria-hidden="true">→</span>
</a></${tag}>`;
}

export function posterFollower() {
  return '<div class="poster" aria-hidden="true"><div class="art"></div><div class="pi"><div class="pv" data-p="tag"></div><div><div class="pd" data-p="d"></div><div class="pv" data-p="m" style="margin:8px 0 14px"></div><div class="pt" data-p="t"></div></div><div class="pv" data-p="v"></div></div></div>';
}

// Month calendar; days with an event start are marked and link to it.
export function calendar(P, y, m, events, { link = 'event', nav: withNav = false } = {}) {
  const first = `${y}-${String(m).padStart(2, '0')}-01`;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const offset = weekday(first);
  const byDay = new Map();
  for (const ev of events) {
    const p = parseDate(ev.date);
    if (p && p.y === y && p.m === m) {
      if (!byDay.has(p.d)) byDay.set(p.d, []);
      byDay.get(p.d).push(ev);
    }
  }
  const t = parseDate(P.today);
  const monthName = monthLabel(y, m).split(' ')[0];
  const cells = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<i>${d}</i>`);
  for (let i = 0; i < offset; i += 1) cells.push('<span aria-hidden="true"></span>');
  for (let d = 1; d <= days; d += 1) {
    const isToday = t && t.y === y && t.m === m && t.d === d;
    const evs = byDay.get(d);
    const cls = [evs ? 'ev' : '', isToday ? 'today' : ''].filter(Boolean).join(' ');
    if (evs) {
      const target = link === 'anchor' ? `#ev-${esc(evs[0].id)}` : eventUrl(P, evs[0]);
      const label = `${d} de ${monthName.toLowerCase()}: ${evs.map((e) => e.title).join(', ')}`;
      cells.push(`<a class="${cls}" href="${target}" title="${esc(label)}" aria-label="${esc(label)}">${d}</a>`);
    } else {
      cells.push(`<span${cls ? ` class="${cls}"` : ''}>${d}</span>`);
    }
  }
  const navHtml = withNav ? '<div class="nav-m"><button type="button" data-cal="-1" aria-label="Mês anterior">‹</button><button type="button" data-cal="1" aria-label="Próximo mês">›</button></div>' : '';
  return `<div class="cal-h"><div><b>${esc(monthName)}</b> <span>${y}</span></div>${navHtml}</div>
    <div class="cal-g">${cells.join('')}</div>`;
}

export function calendarList(P, upcoming) {
  const rows = upcoming.slice(0, 4).map((ev) => `<a href="${eventUrl(P, ev)}"><b>${String(parseDate(ev.date).d).padStart(2, '0')}</b>${esc(MONTHS_SHORT[parseDate(ev.date).m - 1])} · ${esc(ev.title)}</a>`);
  if (!rows.length) rows.push('<span class="dim">Nenhum rolê marcado por enquanto.</span>');
  return `<div class="cal-l">${rows.join('')}</div>`;
}

/* ---------- interviews ---------- */

// The interviews live in the Backstage, at /backstage/ (inside, the data, the images and the
// admin keep the name "entrevistas").
export function interviewUrl(P, it) {
  return P.href(`backstage/${it.id}/`);
}

export function interviewNo(P, it) {
  const n = P.ivNumber.get(it.id);
  return n ? `Nº ${String(n).padStart(2, '0')}` : '';
}

// An interview's card; with `artist`, an artist's (no number, "Ver perfil", to their profile).
export function card(P, it, { feat = false, tag = 'h3', reveal = false, i = 0, artist = false } = {}) {
  const photo = it.photo && it.photo.src ? img(P, it.photo, { alt: '', focus: IMAGE_SLOTS.retrato.focus }) : llamaFallback();
  const text = it.quote ? `<q>${esc(excerpt(it.quote, 140))}</q>` : `<p class="sum">${esc(excerpt(it.summary || stripMarkdown(it.body), 150))}</p>`;
  const role = [it.area, it.role && excerpt(it.role, 60)].filter(Boolean).join(' · ');
  const num = artist ? '' : `<span class="num">${esc(interviewNo(P, it))}</span>`;
  const more = artist ? 'Ver perfil' : it.video ? 'Ver o papo' : 'Ler entrevista';
  return `<a class="card${feat ? ' feat' : ''}" href="${artist ? artistUrl(P, it) : interviewUrl(P, it)}" data-cats="${esc(cats(it.area, 'papo'))}"${reveal ? ` data-r style="--d:${(i % 3) * 90}ms"` : ''}>
  <div class="ph">${photo}${num}</div>
  <div class="body"><span class="role">${esc(role)}</span><${tag}>${esc(it.name || it.title)}</${tag}>${text}<span class="more">${more} <i aria-hidden="true">→</i></span></div>
</a>`;
}

/* ---------- albums (Fotos) ---------- */

export const ICON_CAM = '<svg class="ic-cam" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3.2"/></svg>';
export const ICON_SAVE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg>';
export const ICON_SHARE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 7l-4-4-4 4M12 3v12"/></svg>';

export function albumUrl(P, a) {
  return P.href(`fotos/${a.id}/`);
}

export function photoCount(a) {
  const n = (a.photos || []).length;
  return `${n} ${n === 1 ? 'foto' : 'fotos'}`;
}

// A photo's own address in its album, "foto-un7ajd" (/fotos/<album>/#foto-un7ajd): the code the
// admin put in its file's name, which is the photo's for good. Its number isn't: it changes when
// the team takes out or moves other photos, and a link with it would open another one, or none.
export function photoId(ph) {
  return `foto-${ph.src.replace(/^.*[/-]|\.\w+$/g, '')}`;
}

// The album's cover: the photo the editor picked, or the first.
export function albumCover(a) {
  const photos = a.photos || [];
  return photos.find((p) => p.src === a.cover) || photos[0] || null;
}

// "@perfil", "perfil" or the profile's address → { handle, url }.
export function instagramOf(value) {
  const s = String(value || '').trim();
  if (!s) return null;
  const m = /instagram\.com\/([\w.]+)/i.exec(s);
  const handle = (m ? m[1] : s).replace(/^@/, '').replace(/\/+$/, '');
  return handle ? { handle, url: `https://instagram.com/${handle}` } : null;
}

// A pile of prints: the cover on top and two more of the album's photos behind, from its
// first and second thirds (shots in a row tend to look alike). They fan out on hover.
export function pile(P, a, { count = true, eager = false } = {}) {
  const top = albumCover(a);
  if (!top) return '';
  const rest = (a.photos || []).filter((p) => p !== top);
  const back = [rest[Math.floor(rest.length / 3)], rest[Math.floor((rest.length * 2) / 3)]].filter((p, i, all) => p && all.indexOf(p) === i);
  const im = (p, cls = '') => `<img${cls ? ` class="${cls}"` : ''} src="${esc(P.src(p.thumb))}" alt="" width="${p.w}" height="${p.h}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
  return `<div class="pile">${back[1] ? im(back[1], 'p3') : ''}${back[0] ? im(back[0], 'p2') : ''}<div class="p1">${im(top)}${count ? `<span class="n">${ICON_CAM}${esc(photoCount(a))}</span>` : ''}</div></div>`;
}

export function albumCard(P, a) {
  const p = parseDate(a.date);
  return `<a class="alb" href="${albumUrl(P, a)}" data-cats="${esc(cats(a.category, 'role'))}">
  ${pile(P, a)}
  <div class="alb-t"><div class="d"><b>${String(p.d).padStart(2, '0')}</b><span>${MONTHS_SHORT[p.m - 1].toUpperCase()}<br>${WEEKDAYS_SHORT[weekday(a.date)].toUpperCase()}</span></div><div><h3><span class="uw">${esc(a.title)}</span></h3>${a.venue || a.category ? `<p>${esc([a.venue, a.category].filter(Boolean).join(' · '))}</p>` : ''}</div></div>
</a>`;
}

// The album's photos, whole, in rows of one height (site.css .jg); each opens the viewer
// (site.js) and, without JavaScript, the photo itself. The viewer reads the album from the
// data attributes. A link to one of them opens the viewer on it and, without JavaScript, the
// album where it is.
export function photoGrid(P, a) {
  const ig = instagramOf(a.instagram);
  const p = parseDate(a.date);
  const n = (a.photos || []).length;
  const attrs = [
    ['album', a.id], ['title', a.title], ['when', `${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}`], ['venue', a.venue],
    ['credit', a.photographer], ['handle', ig && ig.handle], ['mark', PHOTOS.mark ? '1' : ''],
  ].filter(([, v]) => v).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
  return `<div class="jg"${attrs}${mark(P, 'photos')}>${(a.photos || []).map((ph, i) => `<a id="${esc(photoId(ph))}" href="${esc(P.src(ph.src))}" data-n="${i + 1}" data-w="${ph.w}" data-h="${ph.h}" style="--w:${ph.w || 3};--h:${ph.h || 2}" aria-label="Foto ${i + 1} de ${n}"><img src="${esc(P.src(ph.thumb))}" alt="" width="${ph.w}" height="${ph.h}" loading="lazy" decoding="async"><span class="no">${String(i + 1).padStart(2, '0')}</span><span class="go" aria-hidden="true">↗</span></a>`).join('')}</div>`;
}

// The end of an album: post and tag the team, and whoever took the photos.
export function tagMe(P, a) {
  const ig = instagramOf(a.instagram);
  return `<div class="tagme"><div class="badge" aria-hidden="true">${ring}${llamaUse('bh')}</div><div><p class="q">Saiu na foto? <span class="red">Posta e marca a gente.</span></p><p>Salva a foto em JPEG direto daqui e marca <b>@llama.etc</b>${ig ? ` e <b${mark(P, 'instagram')}>@${esc(ig.handle)}</b>, que fotografou` : ''}.</p></div><a class="btn btn-solid" href="https://instagram.com/llama.etc" target="_blank" rel="noopener">Abrir o Instagram <span class="arr">↗</span></a></div>`;
}

/* ---------- artists ---------- */

// The artists live in the Catálogo cultural, at /catalogo-cultural/ (inside, the data, the
// images and the admin keep "artistas").
export function artistUrl(P, it) {
  return P.href(`catalogo-cultural/${it.id}/`);
}

// The quote with the highlighted word in red.
// P: an interview's own page, where the marked word gets its field's mark (mark()).
export function quoteHtml(quote, highlight, P = null) {
  const q = String(quote || '');
  const h = String(highlight || '').trim();
  const idx = h ? q.toLowerCase().indexOf(h.toLowerCase()) : -1;
  if (idx < 0) return esc(q);
  return `${esc(q.slice(0, idx))}<span class="mk"${P ? mark(P, 'highlight') : ''}>${esc(q.slice(idx, idx + h.length))}</span>${esc(q.slice(idx + h.length))}`;
}

/* ---------- news ---------- */

export function newsUrl(P, n) {
  return P.href(`radar-cultural/${n.id}/`);
}

export function newsImage(P, n, { stamp = '' } = {}) {
  const word = (n.kicker || 'Notícia').split(/\s+/)[0];
  const art = n.image && n.image.src
    ? img(P, n.image)
    : `<div class="ht" aria-hidden="true"></div><div class="big" aria-hidden="true">${esc(word)}<span>${esc((n.date || '').slice(0, 4))}</span></div>`;
  return `<div class="img">${art}${stamp ? `<div class="stamp">${stamp}</div>` : ''}</div>`;
}

// `region`: the card carries the news item's (the Radar's city filter)
export function newsFeature(P, n, { fresh = false, tag = 'h3', region = false } = {}) {
  return `<a class="nf" href="${newsUrl(P, n)}" data-r data-cats="${esc(cats(n.kicker, 'cena'))}"${region ? ` data-region="${esc(n.region)}"` : ''}>
  ${newsImage(P, n, { stamp: fresh ? 'Fresqui<br>nho' : '' })}
  <div class="meta">${n.kicker ? `<span class="tag">${esc(n.kicker)}</span>` : ''}<time datetime="${esc(n.date)}">${fmtShort(n.date)}</time></div>
  <${tag}><span class="uw">${esc(n.title)}</span></${tag}>
  ${n.summary || n.body ? `<p>${esc(excerpt(n.summary || stripMarkdown(n.body), 220))}</p>` : ''}
</a>`;
}

export function newsItem(P, n, i) {
  return `<a class="ni" href="${newsUrl(P, n)}" data-r style="--d:${(i % 4) * 80}ms" data-cats="${esc(cats(n.kicker, 'cena'))}"><span class="n">${String(i + 2).padStart(2, '0')}</span><div><div class="meta">${n.kicker ? `<span class="tag">${esc(n.kicker)}</span>` : ''}<time datetime="${esc(n.date)}">${fmtShort(n.date, false)}</time></div><h3>${esc(n.title)}</h3><span class="wave"></span></div><span class="go" aria-hidden="true">→</span></a>`;
}

/* ---------- misc ---------- */

// `key`: what the items carry the filter in, as data-<key> (site.js), when it isn't data-cats.
export function chips(items, label, { all = 'Tudo', key = '' } = {}) {
  if (items.length < 2) return '';
  const buttons = [`<button class="chip" type="button" data-filter="" aria-pressed="true">${esc(all)}</button>`]
    .concat(items.map(([value, text]) => `<button class="chip" type="button" data-filter="${esc(value)}" aria-pressed="false">${esc(text)}</button>`));
  return `<div class="chips" role="group" aria-label="${esc(label)}"${key ? ` data-key="${esc(key)}"` : ''}>${buttons.join('')}</div>`;
}

// The filters of a list, as [slug, text]: every value its items have, in the order they first
// show. A value with commas is several (an artist's areas, commaList()), each its own filter.
export function categoriesOf(list, key) {
  const seen = new Map();
  for (const item of list) {
    for (const value of commaList(item[key])) if (!seen.has(slugify(value))) seen.set(slugify(value), value);
  }
  return [...seen.entries()];
}

// What a list's filters know an item by: the slugs of its values ("musica producao-cultural"),
// or `none` when it has none. site.js shows the item under each one.
function cats(text, none) {
  return commaList(text).map((value) => slugify(value)).join(' ') || none;
}

export function shareBox(P, title, url) {
  const wa = `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`;
  return `<div class="box"><b>Compartilhar</b><a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp ↗</a><button type="button" data-share="${esc(url)}" data-title="${esc(title)}">Copiar link</button></div>`;
}

export function badge() {
  return `<div class="badge" aria-hidden="true">${ring}${llamaUse('bh')}</div>`;
}
