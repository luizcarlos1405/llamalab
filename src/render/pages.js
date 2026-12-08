// Every public page. Each function takes a page context (see context.js) and
// returns a complete HTML document.

import { esc, excerpt, stripMarkdown, fmtShort, fmtLong, fmtWeekdayLong, fmtTime, fmtHours, eventStop, eventEnd, weekday, WEEKDAYS, WEEKDAYS_SHORT, parseDate, monthLabel, isUpcoming, splitList, commaList, youtubeId, addDays, capitalize, waLink, slugify, MONTHS, MONTHS_SHORT } from '../util.js';
import { renderMarkdown } from '../markdown.js';
import { SITE, NAV, LIGHTS } from '../config.js';
import { COLLECTIONS } from '../schema.js';
import { REGIONS, regionOf } from '../places.js';
import { layout } from './layout.js';
import {
  split, fit, widest, ribbons, stage, pageHero, breadcrumbs, img, row, posterFollower, calendar, calendarList, eventUrl, eventWhere, eventLine, card, interviewUrl, interviewNo,
  quoteHtml, newsFeature, newsItem, chips, categoriesOf, shareBox, badge, rolêLink, contactLink, llama, llamaUse, llamaFallback, wordmark, hash,
  albumUrl, albumCard, albumCover, photoCount, photoId, photoGrid, pile, tagMe, instagramOf, ICON_SAVE, ICON_SHARE, mark,
} from './parts.js';
import { scene } from './scenes.js';

const md = (P, text) => renderMarkdown(text, { url: P.url, image: (p) => P.imageSize(p) });
const jsonLd = (value) => `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;
const sameStart = (a, b) => {
  const norm = (s) => stripMarkdown(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return Boolean(a && b) && norm(b).startsWith(norm(a).slice(0, 60));
};
const titleSize = (text, l = 34, xl = 60) => (text.length > xl ? 'xs' : text.length > l ? 's' : 'm');

// The agenda's call to send an event, the Backstage's line and the Fotos strip's, editable in the
// admin (Capa e contatos → Agenda na capa, Backstage na capa, Fotos na capa). This is what they
// say if they're ever left empty: what they said before they were editable (the Fotos strip's,
// the Fotos page's text, which it started with).
const AGENDA_TEXT = 'Tem evento cultural em Dourados? Manda pra gente que a LLama Lab coloca na agenda — e no volume máximo.';
const AGENDA_BUTTON = 'Enviar meu evento';
const BACKSTAGE_TEXT = 'Papo reto com quem faz a cultura de Dourados acontecer — antes, durante e depois do show.';
const PHOTOS_TEXT = 'Os rolês de Dourados pelas lentes da LLama Lab. Se achou? Salva, posta e marca a @llama.etc.';

// "Send us your event", under the agenda and in its place when it's empty: WhatsApp with the
// event message.
const sendEvent = (P) => `<a class="btn btn-k" href="${esc(rolêLink(P))}" target="_blank" rel="noopener"${mark(P, 'agenda.button', 'cta.eventMessage')}>${esc((P.site.agenda || {}).button || AGENDA_BUTTON)} <span class="arr">→</span></a>`;
const agendaFoot = (P) => `<p${mark(P, 'agenda.text')}>${esc((P.site.agenda || {}).text || AGENDA_TEXT)}</p>${sendEvent(P)}`;

// The line under a section page's title, from that page's form in Páginas ("pagina-agenda"…, in
// src/schema.js). Left empty, the page has none: the editors' choice.
const leadOf = (P, page) => String((P.data[page] || {}).lead || '').trim();

// An artist or an interview has up to 3 areas, in one text with commas (commaList()). On its
// page each one is a tag; above a list of them, each one is a filter, and an item shows under
// every one of its own (the cards carry them all, site.js).
const areaTags = (P, it) => commaList(it.area).map((a) => `<span class="tag"${mark(P, 'area')}>${esc(a)}</span>`).join('');
const areaChips = (list) => chips(categoriesOf(list, 'area'), 'Filtrar por área');

// The Contrate page's services that have a name, numbered as in the form (the preview's
// marks), each with the id of its band on that page ("servico-redes-sociais"), where the home
// page's cards and the Sobre page's list go.
function servicesOf(s) {
  const seen = new Map();
  return (s.services || []).map((x, n) => ({ ...x, n })).filter((x) => x.title).map((x) => {
    const base = `servico-${slugify(x.title) || x.n + 1}`;
    const k = (seen.get(base) || 0) + 1;
    seen.set(base, k);
    return { ...x, id: k > 1 ? `${base}-${k}` : base };
  });
}

/* ================= HOME ================= */

export function homePage(P) {
  const h = P.site.hero || {};
  const r = P.site.ribbons || {};
  const next = P.upcoming.find((ev) => ev.featured) || P.upcoming[0];
  const p = next && parseDate(next.date);
  const nextHtml = next
    ? `<a class="next" href="${eventUrl(P, next)}"><b>${String(p.d).padStart(2, '0')}</b><span><small>Próximo rolê · ${esc(WEEKDAYS[weekday(next.date)].split('-')[0])}${next.time ? ` ${esc(fmtTime(next.time))}` : ''}</small><em>${esc(next.title)}</em>${next.sponsored ? '<small class="pat">Patrocinado</small>' : ''}</span></a>`
    : '';
  const title = h.title || 'Cultura que faz';
  const highlight = h.highlight || 'barulho.';
  // In the preview, data-f-top: the stage stays put while the page slides up over it, so its
  // fields are only whole at the very top (src/admin/spotlight.js scrolls there).
  const hero = `<section class="hero" id="top"${P.preview ? ' data-f-top' : ''}>
  <div class="hero-in">
    ${stage()}<div class="floor"></div>
    <div class="hero-wm">${wordmark('')}</div>
    <div class="hero-l">
      <p class="eyebrow"${mark(P, 'hero.eyebrow')}><span class="live"></span>${esc(h.eyebrow || 'Agenda cultural · Dourados–MS')}</p>
      <h1 class="h1"${fit(title, highlight)}${mark(P, 'hero.title')}>${esc(title)} <span class="red"${mark(P, 'hero.highlight')}>${esc(highlight)}</span></h1>
      ${nextHtml}
    </div>
    <div class="hero-r">
      ${h.text ? `<p class="lead"${mark(P, 'hero.text')}>${esc(h.text)}</p>` : ''}
      <div class="btns"><a class="btn btn-solid" href="${P.href('agenda/')}">Ver agenda <span class="arr">→</span></a><a class="btn btn-ghost" href="${P.href('backstage/')}">Backstage</a></div>
    </div>
    <div class="hero-llama"><div class="rise"><div class="glow"></div><div class="sway">${llama('')}</div></div></div>
    ${ribbons(r.top, r.bottom, P)}
    <div class="noise"></div>
  </div>
</section>`;
  const main = [agendaPanel(P), backstagePanel(P), newsPanel(P), photosPanel(P), contratePanel(P)].join('\n');
  return layout(P, { main, before: hero, bodyClass: 'home', edit: 'site' });
}

function agendaPanel(P) {
  const list = P.upcoming.slice(0, 6);
  const months = [...new Set(list.map((ev) => ev.date.slice(0, 7)))];
  const monthChips = months.length > 1
    ? months.map((m, i) => `<button class="chip${i ? '' : ' on'}" type="button" data-month="${m}">${MONTHS[+m.slice(5) - 1].slice(0, 3)}</button>`).join('')
    : '';
  const recent = P.past.slice(0, 3);
  const body = list.length
    ? `<div class="dates-wrap"><ol class="dates">${list.map((ev, i) => row(P, ev, i).replace('<li ', `<li data-month="${ev.date.slice(0, 7)}" `)).join('')}</ol>${posterFollower()}</div>`
    : `<div class="empty" data-r><p class="h3">Nenhum rolê marcado por enquanto.</p><p>Tem show, peça, sarau ou feira vindo aí? Manda pra gente que a LLama Lab coloca na agenda.</p>${sendEvent(P)}</div>
      ${recent.length ? `<div class="month-h" style="margin-top:clamp(50px,6vw,80px)"><h2>Já rolou</h2><span>ARQUIVO</span></div><div class="dates-wrap"><ol class="dates">${recent.map((ev, i) => row(P, ev, i, { past: true })).join('')}</ol>${posterFollower()}</div>` : ''}`;
  return `<section class="panel light sec" id="agenda">
  <div class="sec-head">
    <div><p class="eyebrow"><span class="live"></span>Próximos rolês</p><h2 class="h2" data-split>${split('Agenda')}</h2></div>
    <div class="months" data-r>${monthChips}<a class="link" href="${P.href('agenda/')}">Calendário completo →</a></div>
  </div>
  ${body}
  ${list.length ? `<div class="agenda-foot" data-r>${agendaFoot(P)}</div>` : ''}
</section>`;
}

// Backstage: the interviews only, up to 8 (the artists have their own page): the newest
// featured one first, the white card, then the newest. At the end of the track, the way into
// the list.
const BACKSTAGE_MOST = 8;
function backstagePanel(P) {
  if (!P.interviews.length) return '';
  const feat = P.interviews.find((it) => it.featured) || P.interviews[0];
  const others = P.interviews.filter((it) => it !== feat).slice(0, BACKSTAGE_MOST - 1);
  const all = P.href('backstage/');
  return `<section class="panel dark backstage" id="backstage">
  <div class="pin">
    <div class="bs-head">
      <div><h2 class="h2 outline" data-split>${split('Backstage')}</h2></div>
      <div class="bs-side" data-r><p class="bs-sub"${mark(P, 'backstage.text')}>${esc((P.site.backstage || {}).text || BACKSTAGE_TEXT)}</p><p class="bs-links"><a class="link" href="${all}">Todas as entrevistas →</a></p></div>
    </div>
    <div class="track" id="track">
      ${card(P, feat, { feat: true })}
      ${others.map((it) => card(P, it)).join('\n      ')}
      <div class="card ends"><a href="${all}"><h3>Todas as entrevistas</h3><span class="big" aria-hidden="true">→</span></a></div>
    </div>
    <div class="bar"><i id="bar"></i></div>
  </div>
</section>`;
}

function newsPanel(P) {
  if (!P.news.length) return '';
  const lead = P.news.find((n) => n.featured) || P.news[0];
  const rest = P.news.filter((n) => n !== lead).slice(0, 3);
  return `<section class="panel light sec" id="radar-cultural">
  <div class="sec-head">
    <div><p class="eyebrow">Últimas do rolê</p><h2 class="h2" data-split>${split('Radar Cultural')}</h2></div>
    <div class="news-head-r" data-r>${badge()}</div>
  </div>
  <div class="news-grid">
    ${newsFeature(P, lead, { fresh: lead.date >= addDays(P.today, -7) })}
    <div class="nl">${rest.map((n, i) => newsItem(P, n, i)).join('')}${P.news.length > 4 ? `<a class="link" href="${P.href('radar-cultural/')}" style="margin:24px 0 0;align-self:flex-start">Tudo no Radar →</a>` : ''}</div>
  </div>
</section>`;
}

// A photo strip's end tile, the way into the whole album: "+35", the photos the strip leaves out,
// or "Ver o álbum" when it shows them all, and who took them (the photographer, else the album's
// Instagram, else "Ver todas"). Smaller screens show fewer photos (site.css), and site.js counts
// again from the ones in sight, so the tile is there whenever a width can hide one: `fewest` is
// the fewest photos a width shows. The page comes with a computer's count. A screen reader says
// the whole album ("Ver as 79 fotos de …"), as phones hide the credit and the count changes.
function stripEnd(P, a, shown, fewest) {
  const more = a.photos.length - shown;
  if (more <= 0 && shown <= fewest) return '';
  const ig = instagramOf(a.instagram);
  const by = a.photographer ? `Fotos: ${esc(a.photographer)}` : ig ? `@${esc(ig.handle)}` : '';
  const name = `Ver as ${a.photos.length} fotos${a.title ? ` de ${a.title}` : ''}`;
  return `<a class="more${more > 0 ? '' : ' whole'}" href="${albumUrl(P, a)}" aria-label="${esc(name)}"><b>${more > 0 ? `+${more}` : 'Ver o álbum'}</b><span${by ? '' : ' class="all"'}>${by || 'Ver todas'}</span><i aria-hidden="true">→</i></a>`;
}

// Fotos: the latest album, on black between the Radar and Contrate (both light), and the way to
// all of them; with no album it isn't there. Its cover, then photos spread through the album
// (shots in a row look alike), each opening the album on it, and the rest behind a "+35"
// (stripEnd()). On phones all five show, in two rows of three; on tablets three.
function photosPanel(P) {
  const a = P.albums[0];
  if (!a) return '';
  const top = albumCover(a);
  const rest = a.photos.filter((x) => x !== top);
  const shown = [...new Set([top, ...[0, 1, 2, 3].map((i) => rest[Math.floor((i * rest.length) / 4)])])].filter(Boolean);
  const url = albumUrl(P, a);
  const p = parseDate(a.date);
  const photo = (x) => {
    const n = a.photos.indexOf(x) + 1;
    return `<a href="${url}#${esc(photoId(x))}" aria-label="Foto ${n} de ${a.photos.length}"><img src="${esc(P.src(x.thumb))}" alt="" width="${x.w}" height="${x.h}" loading="lazy" decoding="async"></a>`;
  };
  return `<section class="panel dark sec fo" id="fotos">
  <div class="sec-head">
    <div><p class="eyebrow">Cobertura dos rolês</p><h2 class="h2 outline" data-split>${split('Fotos')}</h2></div>
    <div class="fo-side" data-r><p class="fo-sub"${mark(P, 'fotos.text')}>${esc((P.site.fotos || {}).text || PHOTOS_TEXT)}</p><a class="link" href="${P.href('fotos/')}">Ver todas as fotos →</a></div>
  </div>
  <div class="strip fo-strip" data-photos="${a.photos.length}">${shown.map(photo).join('')}${stripEnd(P, a, shown.length, 3)}</div>
  <p class="fo-cap"><a href="${url}"><b>${esc(a.title)}</b>${p ? ` · ${esc(WEEKDAYS[weekday(a.date)].split('-')[0])} ${p.d}/${p.m}` : ''}${a.venue ? ` · ${esc(a.venue)}` : ''}</a></p>
</section>`;
}

// Contrate: the Contrate page's services as cards, by name only (each goes to its description
// there), and its call to hire the LLama. Its texts are that page's form, so its marks name
// the form ("contrate:lead"): the preview of Capa e contatos says where they're edited.
function contratePanel(P) {
  const s = P.data.contrate || {};
  const services = servicesOf(s);
  if (!services.length) return '';
  const page = P.href('contrate/');
  const link = waLink((P.site.contact || {}).whatsapp, s.ctaMessage) || rolêLink(P);
  return `<section class="panel light sec ct" id="contrate">
  <div class="sec-head">
    <div><p class="eyebrow">Bora trabalhar junto?</p><h2 class="h2" data-split>${split('Contrate')}</h2></div>
    <div class="ct-side" data-r>${s.lead ? `<p${mark(P, 'contrate:lead')}>${esc(s.lead)}</p>` : ''}<a class="link" href="${page}">Todos os serviços →</a></div>
  </div>
  <ol class="ct-cards" data-io>${services.map((x, i) => `<li style="--d:${i * 90}ms"${mark(P, `contrate:services.${x.n}`)}><a href="${page}#${x.id}"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(x.title)}</h3><span class="more">Saiba mais <span class="arr" aria-hidden="true">→</span></span></a></li>`).join('')}</ol>
  <div class="ct-band" data-r><p${mark(P, 'contrate:ctaText')}>${esc(s.ctaText || 'Conta pra gente o que você precisa.')}</p><a class="btn btn-red" href="${esc(link)}" target="_blank" rel="noopener"${mark(P, 'contrate:ctaLabel', 'contrate:ctaMessage')}>${esc(s.ctaLabel || 'Chamar no WhatsApp')} <span class="arr">→</span></a></div>
</section>`;
}

/* ================= AGENDA ================= */

// The highlights (03/12/2026): up to 5 events still to happen marked Destaque, the nearest
// first, in a strip above the list; a paid one says so. While there are fewer than 5, the last
// card invites others in, on WhatsApp. Without any, there's no strip. Its texts are the Agenda
// page's (Páginas → Agenda), these when left empty. A card goes when its event ends
// (data-until, site.js), and the strip when they all have.
const HIGHLIGHTS_MOST = COLLECTIONS.agenda.fields.find((f) => f.key === 'featured').max;
const HIGHLIGHTS = { eyebrow: 'Não dá pra perder', title: 'Destaques do mês' };
const INVITE = { title: 'Seu evento aqui', text: 'Quer o seu rolê nos destaques da agenda? Fala com a LLama.', button: 'Fale com a LLama', message: 'Oi, LLama! Quero colocar meu evento nos Destaques do mês da agenda: ' };
const or = (value, fallback) => String(value || '').trim() || fallback;

function highlightsStrip(P) {
  const list = P.upcoming.filter((ev) => ev.featured).slice(0, HIGHLIGHTS_MOST);
  if (!list.length) return '';
  const page = P.data['pagina-agenda'] || {};
  const hl = page.highlights || {};
  const inv = page.invite || {};
  const card = (ev) => {
    const p = parseDate(ev.date);
    const when = [MONTHS_SHORT[p.m - 1], WEEKDAYS_SHORT[weekday(ev.date)], ev.time && fmtTime(ev.time)].filter(Boolean).join(' · ');
    const flyer = ev.image && ev.image.src ? img(P, ev.image, { alt: ev.image.alt || `Flyer de ${ev.title}` }) : llamaFallback();
    return `<a class="dm-card" href="${eventUrl(P, ev)}" data-until="${esc(eventEnd(ev))}"><div class="dm-img">${flyer}${ev.sponsored ? '<span class="dm-pat">Patrocinado</span>' : ''}</div><div class="dm-info"><p class="dm-d"><b>${String(p.d).padStart(2, '0')}</b><span>${esc(when)}</span></p><h3>${esc(ev.title)}</h3><p class="dm-v">${esc(eventWhere(ev) || 'Dourados')}</p></div></a>`;
  };
  const invite = list.length < HIGHLIGHTS_MOST
    ? `<a class="dm-card dm-ask" href="${esc(contactLink(P, or(inv.message, INVITE.message)))}" target="_blank" rel="noopener"${mark(P, 'invite.message')}><span class="dm-ask-ic" aria-hidden="true">✺</span><p class="dm-ask-t"${mark(P, 'invite.title')}>${esc(or(inv.title, INVITE.title))}</p><p${mark(P, 'invite.text')}>${esc(or(inv.text, INVITE.text))}</p><span class="btn btn-k btn-sm"${mark(P, 'invite.button')}>${esc(or(inv.button, INVITE.button))} <span class="arr">→</span></span></a>`
    : '';
  return `<div class="wrap dm">
    <div class="dm-head"><p class="eyebrow"${mark(P, 'highlights.eyebrow')}><span class="live"></span>${esc(or(hl.eyebrow, HIGHLIGHTS.eyebrow))}</p><h2${mark(P, 'highlights.title')}>${esc(or(hl.title, HIGHLIGHTS.title))}</h2></div>
    <div class="dm-row">${list.map(card).join('')}${invite}</div>
  </div>`;
}

// The list's filters: the events' types and, once they're in two places or more, their
// cities' (src/places.js, the team's four, 03/12/2026). With both, each is a row with its name,
// and an event shows when it fits both; nothing that fits both says so.
function agendaFilters(P) {
  const types = chips(categoriesOf(P.upcoming, 'category'), 'Filtrar por tipo de evento');
  const places = REGIONS.filter(([k]) => P.upcoming.some((ev) => regionOf(ev.city) === k));
  const cities = chips(places, 'Filtrar por cidade', { all: 'Todas', key: 'region' });
  if (!types || !cities) return types || cities;
  return `<div class="flt"><div class="flt-row"><span class="flt-l">Tipo</span>${types}</div><div class="flt-row"><span class="flt-l">Cidade</span>${cities}</div></div>
      <div class="empty flt-none" hidden><p class="h3">Nenhum rolê com esses filtros.</p><p>Tente outro tipo ou outra cidade.</p></div>`;
}

export function agendaPage(P) {
  const t = parseDate(P.today);
  const months = new Map();
  for (const ev of P.upcoming) {
    const key = ev.date.slice(0, 7);
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(ev);
  }
  let n = 0;
  const blocks = [...months.entries()].map(([key, evs]) => {
    const [y, m] = key.split('-').map(Number);
    return `<div class="month-block" data-month="${key}"><div class="month-h"><h2>${esc(monthLabel(y, m).split(' ')[0])}</h2><span>${y}</span></div><ol class="dates">${evs.map((ev) => row(P, ev, n++)).join('')}</ol></div>`;
  }).join('');
  const empty = `<div class="empty"><p class="h3">Nenhum rolê marcado por enquanto.</p><p>Tem show, peça, sarau ou feira vindo aí? Manda pra gente que a LLama Lab coloca na agenda.</p>${sendEvent(P)}</div>`;
  const past = P.past.length
    ? `<details class="past-list"${P.upcoming.length ? '' : ' open'}><summary><span class="h3">Já rolou</span></summary><ol class="dates">${P.past.map((ev, i) => row(P, ev, i, { past: true })).join('')}</ol></details>`
    : '';
  const calData = P.events.map((ev) => ({ id: ev.id, d: ev.date, t: ev.title, up: isUpcoming(ev, P.today) }));
  const main = `${pageHero(P, {
    crumbs: [['Agenda']],
    eyebrow: (P.site.hero || {}).eyebrow || 'Agenda cultural · Dourados–MS',
    live: true,
    title: 'Agenda',
    lead: leadOf(P, 'pagina-agenda'),
    f: { lead: 'lead' },
  })}
<section class="panel light sec">
  ${highlightsStrip(P)}
  <div class="wrap agenda-layout">
    <div class="dates-wrap">
      ${agendaFilters(P)}
      ${blocks || empty}
      ${past}
      ${posterFollower()}
    </div>
    <aside class="cal" data-calendar data-month="${P.today.slice(0, 7)}" aria-label="Calendário">
      ${calendar(P, t.y, t.m, P.events, { link: 'anchor', nav: true })}
      ${calendarList(P, P.upcoming)}
    </aside>
  </div>
  <div class="wrap agenda-foot">${agendaFoot(P)}</div>
  <script type="application/json" id="agenda-data">${JSON.stringify(calData).replace(/</g, '\\u003c')}</script>
</section>`;
  return layout(P, {
    title: 'Agenda',
    description: `Agenda cultural de Dourados e região: shows, teatro, saraus, feiras e exposições.${P.upcoming.length ? ` ${P.upcoming.length} ${P.upcoming.length > 1 ? 'rolês' : 'rolê'} na agenda.` : ''}`,
    current: 'agenda',
    main,
    edit: 'pagina-agenda',
  });
}

function googleCalendarLink(ev) {
  const compact = (d) => d.replace(/-/g, '');
  const endDay = ev.endDate && ev.endDate > ev.date ? ev.endDate : ev.date;
  let dates;
  if (ev.time) {
    const stop = eventStop(ev);
    dates = `${compact(ev.date)}T${ev.time.replace(':', '')}00/${compact(stop.date)}T${stop.time.replace(':', '')}00`;
  } else {
    dates = `${compact(ev.date)}/${compact(addDays(endDay, 1))}`;
  }
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates,
    ctz: SITE.timezone,
    details: excerpt(stripMarkdown(ev.description) || ev.summary || ev.lineup || '', 400),
    location: [ev.venue, ev.address, ev.city].filter(Boolean).join(', '),
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function eventPage(P, ev) {
  const past = !isUpcoming(ev, P.today);
  const multi = ev.endDate && ev.endDate > ev.date;
  const p = parseDate(ev.date);
  const whenText = multi
    ? `De ${fmtLong(ev.date, ev.date.slice(0, 4) !== ev.endDate.slice(0, 4))} a ${fmtLong(ev.endDate)}`
    : capitalize(fmtWeekdayLong(ev.date, true));
  const where = [ev.venue, ev.address, ev.city].filter(Boolean).join(' — ');
  const mapQuery = [ev.venue, ev.address, ev.city || 'Dourados', 'MS'].filter(Boolean).join(', ');
  const acts = splitList(ev.lineup);
  // a paid highlight's own links say so, to search engines too
  const rel = ev.sponsored ? 'sponsored noopener' : 'noopener';
  const rows = [
    ['Quando', `${esc(whenText)}${ev.time ? ` · ${esc(fmtHours(ev))}` : ''}`, ['date', 'endDate', 'time', 'endTime']],
    where && ['Onde', `${esc(where)}${ev.venue || ev.address ? ` · <a href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(mapQuery)}" target="_blank" rel="noopener">ver no mapa ↗</a>` : ''}`, ['venue', 'address', 'city']],
    ev.price && ['Entrada', esc(ev.price), ['price']],
    acts.length && ['Atrações', esc(acts.join(' · ')), ['lineup']],
    ev.link && ['Link', `<a href="${esc(ev.link)}" target="_blank" rel="${rel}">${esc(ev.linkLabel || ev.link.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0])} ↗</a>`, ['link', 'linkLabel']],
  ].filter(Boolean);
  const v = hash(ev.id) % 5;
  const media = ev.image && ev.image.src
    ? `<div class="media-glow" data-r style="--d:200ms"><div class="media"${mark(P, 'image')}>${img(P, ev.image, { eager: true, alt: ev.image.alt || `Flyer de ${ev.title}` })}</div></div>`
    : `<div class="media-glow" data-r style="--d:200ms"><div class="poster on" data-v="${v}"${mark(P, 'image')} style="position:relative;width:min(100%,380px);height:auto;aspect-ratio:25/33;scale:1;margin:0 auto"><div class="art"></div><div class="pi"><div class="pv"${mark(P, 'category')}>${esc(ev.category || 'Rolê')}</div><div><div class="pd">${String(p.d).padStart(2, '0')}</div><div class="pv" style="margin:8px 0 14px">${esc(MONTHS[p.m - 1].slice(0, 3).toUpperCase())} · ${esc(WEEKDAYS[weekday(ev.date)].slice(0, 3).toUpperCase())}</div><div class="pt"${mark(P, 'title')}>${esc(ev.title)}</div></div><div class="pv"${mark(P, 'venue')}>${esc(ev.venue || 'Dourados')}</div></div></div></div>`;
  const others = P.upcoming.filter((e) => e.id !== ev.id).slice(0, 4);
  const url = P.canonical;
  const album = P.albumOf.get(ev.id);
  const hero = `<section class="phero">
  ${stage()}
  <div class="phero-in phero-grid">
    <div>
      ${breadcrumbs(P, [['Agenda', P.href('agenda/')], [ev.title, '', 'title']])}
      <div class="tags">${ev.category ? `<span class="tag"${mark(P, 'category')}>${esc(ev.category)}</span>` : ''}${ev.price ? `<span class="tag r"${mark(P, 'price')}>${esc(ev.price)}</span>` : ''}${ev.sponsored ? `<span class="tag pat"${mark(P, 'sponsored')}>Patrocinado</span>` : ''}${past ? '<span class="stamp-past">Já rolou</span>' : ''}</div>
      <h1 class="h2 ${titleSize(ev.title, 20, 40)}" data-split${fit(ev.title)}${mark(P, 'title')}>${split(ev.title)}</h1>
      <div class="when" data-r style="--d:150ms"${mark(P, 'date')}><b>${String(p.d).padStart(2, '0')}</b><span>${esc(MONTHS[p.m - 1])} · ${p.y}<small${mark(P, 'time', 'endTime', 'endDate')}>${esc(WEEKDAYS[weekday(ev.date)])}${ev.time ? ` · ${esc(fmtHours(ev))}` : ''}${multi ? ` · até ${esc(fmtShort(ev.endDate, false))}` : ''}</small><small${mark(P, ev.venue ? 'venue' : 'city')}>${esc(ev.venue || ev.city || '')}</small></span></div>
      <div class="btns" data-r style="--d:250ms;margin-top:30px">
        ${album ? `<a class="btn btn-red" href="${albumUrl(P, album)}">Ver as ${esc(photoCount(album))} <span class="arr">→</span></a>` : ''}
        ${ev.link ? `<a class="btn ${album ? 'btn-ghost' : 'btn-red'}" href="${esc(ev.link)}" target="_blank" rel="${rel}"${mark(P, 'link', 'linkLabel')}>${esc(ev.linkLabel || 'Mais informações')} <span class="arr">→</span></a>` : ''}
        ${past ? '' : `<a class="btn btn-solid" href="${esc(googleCalendarLink(ev))}" target="_blank" rel="noopener">Salvar na agenda <span class="arr">→</span></a>`}
        <button class="btn btn-ghost" type="button" data-share="${esc(url)}" data-title="${esc(ev.title)}">Compartilhar</button>
      </div>
    </div>
    ${media}
  </div>
  <div class="noise"></div>
</section>`;
  const main = `${hero}
<section class="panel light sec">
  <div class="detail">
    <div>
      <dl class="ficha">${rows.map(([dt, dd, paths]) => `<div${mark(P, ...paths)}><dt>${dt}</dt><dd>${dd}</dd></div>`).join('')}</dl>
      ${ev.description || ev.summary ? `<div class="prose"${mark(P, ev.description ? 'description' : 'summary')} style="margin-top:clamp(36px,4vw,56px)">${ev.description ? md(P, ev.description) : `<p>${esc(ev.summary)}</p>`}</div>` : ''}
    </div>
    <aside class="aside">${shareBox(P, ev.title, url)}${past ? '' : `<div class="box"><b>Salvar</b><a href="${esc(googleCalendarLink(ev))}" target="_blank" rel="noopener">Google Agenda ↗</a><a href="${P.href(`agenda/${ev.id}/evento.ics`)}" download>Apple, Outlook (.ics)</a></div>`}<div class="box k"><b>Agenda</b><a href="${P.href('agenda/')}">Todos os rolês →</a></div></aside>
  </div>
  ${album ? eventPhotos(P, album) : ''}
  ${others.length ? `<div class="wrap" style="margin-top:clamp(70px,8vw,120px)"><div class="more-head"><h2 class="h2 xs">Mais rolês</h2><a class="link" href="${P.href('agenda/')}">Agenda completa →</a></div><div class="dates-wrap"><ol class="dates">${others.map((e, i) => row(P, e, i)).join('')}</ol>${posterFollower()}</div></div>` : ''}
</section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: ev.title,
    startDate: ev.time ? `${ev.date}T${ev.time}:00-04:00` : ev.date,
    ...(ev.time && ev.endTime ? { endDate: `${eventStop(ev).date}T${ev.endTime}:00-04:00` } : multi ? { endDate: ev.endDate } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: ev.venue || ev.city || 'Dourados', address: [ev.address, ev.city || 'Dourados', 'MS'].filter(Boolean).join(', ') },
    ...(ev.image && ev.image.src ? { image: [P.absSrc(ev.image.src)] } : {}),
    description: excerpt(ev.summary || stripMarkdown(ev.description) || eventLine(ev) || ev.title, 300),
    url,
    organizer: { '@type': 'Organization', name: 'LLama Lab', url: P.abs('') },
  };
  return layout(P, {
    title: `${ev.title} · ${String(p.d).padStart(2, '0')}/${String(p.m).padStart(2, '0')}`,
    description: [`${whenText}${ev.time ? `, ${fmtHours(ev)}` : ''}`, where, acts.join(', '), ev.summary || stripMarkdown(ev.description)].filter(Boolean).join(' · '),
    image: ev.image,
    type: 'article',
    current: 'agenda',
    main,
    head: jsonLd(ld),
    edit: `agenda/${ev.id}`,
  });
}

// The event's album on its page: its first photos, and the rest behind a "+35" (stripEnd()).
// Tablets show three of them, phones two.
function eventPhotos(P, a) {
  const shown = a.photos.slice(0, 5);
  return `<div class="ev-photos" data-r><div class="more-head"><h2 class="h2 xs">Fotos do rolê</h2><a class="link" href="${albumUrl(P, a)}">Ver as ${esc(photoCount(a))} →</a></div>
  <div class="strip" data-photos="${a.photos.length}">${shown.map((p, i) => `<a href="${albumUrl(P, a)}#${esc(photoId(p))}" aria-label="Foto ${i + 1} de ${a.photos.length}"><img src="${esc(P.src(p.thumb))}" alt="" width="${p.w}" height="${p.h}" loading="lazy" decoding="async"></a>`).join('')}${stripEnd(P, a, shown.length, 2)}</div></div>`;
}

/* ================= FOTOS (event coverage, at /fotos/) ================= */

// The albums, newest first, by month: each month a block the type filter can hide whole.
export function photosPage(P) {
  const latest = P.albums[0];
  const lead = leadOf(P, 'pagina-fotos');
  const hero = `<section class="phero">
  ${stage()}<div class="flash" aria-hidden="true"></div>
  <div class="phero-in${latest ? ' phero-grid' : ''}">
    <div>
      ${breadcrumbs(P, [['Fotos']])}
      <p class="eyebrow">Cobertura dos rolês</p>
      <h1 class="h2" data-split>${split('Fotos')}</h1>
      ${lead ? `<p class="lead" data-r style="--d:200ms"${mark(P, 'lead')}>${esc(lead)}</p>` : ''}
      ${latest ? latestPill(P, latest) : ''}
    </div>
    ${latest ? `<a class="media-glow" href="${albumUrl(P, latest)}" aria-label="${esc(`${latest.title}, ${photoCount(latest)}`)}" data-r style="--d:200ms">${pile(P, latest, { count: false, eager: true })}</a>` : ''}
  </div>
  <div class="noise"></div>
</section>`;
  const months = new Map();
  for (const a of P.albums) {
    const key = a.date.slice(0, 7);
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(a);
  }
  const blocks = [...months.entries()].map(([key, list]) => {
    const [y, m] = key.split('-').map(Number);
    return `<div class="month-block fm"><div class="month-h"><h2>${esc(MONTHS[m - 1])}</h2><span>${y}</span></div><div class="albs">${list.map((a) => albumCard(P, a)).join('')}</div></div>`;
  }).join('');
  const foot = `<div class="fotos-foot"><p><b>Teve rolê e quer cobertura?</b> A LLama Lab fotografa shows, festas e festivais de Dourados e região.</p><a class="btn btn-k" href="${P.href('contrate/')}">Chamar a LLama <span class="arr">→</span></a></div>`;
  const content = P.albums.length
    ? `${chips(categoriesOf(P.albums, 'category'), 'Filtrar por tipo de rolê')}${blocks}${foot}`
    : `<div class="empty"><p class="h3">Nenhum álbum por enquanto.</p><p>As fotos dos rolês que a LLama Lab cobre chegam aqui, para você achar a sua, salvar e postar.</p><a class="btn btn-k" href="${P.href('contrate/')}">Quero cobertura no meu rolê <span class="arr">→</span></a></div>`;
  const main = `${hero}
<section class="panel light sec"><div class="wrap">${content}</div></section>`;
  return layout(P, {
    title: 'Fotos',
    description: 'Fotos dos rolês de Dourados e região: shows, festas e festivais, pelas lentes da LLama Lab. Salve, poste e marque a @llama.etc.',
    image: latest ? albumImage(latest) : null,
    current: 'fotos',
    main,
    edit: 'pagina-fotos',
  });
}

function latestPill(P, a) {
  const p = parseDate(a.date);
  return `<a class="next" href="${albumUrl(P, a)}"><b>${String(p.d).padStart(2, '0')}</b><span><small>Último álbum · ${esc(WEEKDAYS[weekday(a.date)].split('-')[0])} ${p.d}/${p.m}</small><em>${esc(a.title)} · ${esc(photoCount(a))}</em></span></a>`;
}

// The cover, full size, for link previews.
function albumImage(a) {
  const c = albumCover(a);
  return c ? { src: c.src, w: c.w, h: c.h, alt: `${a.title}: uma das fotos` } : null;
}

export function albumPage(P, a) {
  const p = parseDate(a.date);
  const ev = a.event ? P.events.find((e) => e.id === a.event) : null;
  const ig = instagramOf(a.instagram);
  const more = P.albums.filter((x) => x.id !== a.id).slice(0, 3);
  const when = `${esc(MONTHS[p.m - 1])} · ${p.y}<small>${esc(WEEKDAYS[weekday(a.date)])}${ev && ev.time && ev.date === a.date ? ` · ${esc(fmtTime(ev.time))}` : ''}</small>${a.venue ? `<small${mark(P, 'venue')}>${esc(a.venue)}</small>` : ''}`;
  const credit = a.photographer || ig
    ? `<p class="byline"${mark(P, 'photographer')}>Fotos${a.photographer ? `: ${esc(a.photographer)}` : ''}${ig ? ` · <a href="${esc(ig.url)}" target="_blank" rel="noopener"${mark(P, 'instagram')}>@${esc(ig.handle)}</a>` : ''}</p>`
    : '';
  const hero = `<section class="phero">
  ${stage()}<div class="flash" aria-hidden="true" style="--fx:74%;--fy:38%"></div>
  <div class="phero-in phero-grid">
    <div>
      ${breadcrumbs(P, [['Fotos', P.href('fotos/')], [excerpt(a.title, 40), '', 'title']])}
      <div class="tags">${a.category ? `<span class="tag"${mark(P, 'category')}>${esc(a.category)}</span>` : ''}<span class="tag r"${mark(P, 'photos')}>${esc(photoCount(a))}</span></div>
      <h1 class="h2 ${titleSize(a.title, 20, 40)}" data-split${fit(a.title)}${mark(P, 'title')}>${split(a.title)}</h1>
      <div class="when" data-r style="--d:150ms"${mark(P, 'date')}><b>${String(p.d).padStart(2, '0')}</b><span>${when}</span></div>
      ${credit}
      <div class="btns" data-r style="--d:250ms;margin-top:28px">
        <a class="btn btn-solid" href="#fotos">Ver as fotos <span class="arr">↓</span></a>
        ${ev ? `<a class="btn btn-ghost" href="${eventUrl(P, ev)}"${mark(P, 'event')}>O evento</a>` : ''}
        <button class="btn btn-ghost sh" type="button" data-share="${esc(P.canonical)}" data-title="${esc(a.title)}" aria-label="Compartilhar o álbum">${ICON_SHARE}<span>Compartilhar</span></button>
      </div>
    </div>
    <div class="media-glow" data-r style="--d:200ms"${mark(P, 'photos')}>${pile(P, a, { count: false, eager: true })}</div>
  </div>
  <div class="noise"></div>
</section>`;
  const main = `${hero}
<section class="panel light sec" id="fotos"><div class="wrap">
  <div class="ph-head"><div><h2 class="h2 xs"${mark(P, 'photos')}>${esc(photoCount(a))}</h2><p>Toque numa foto para ver grande e salvar.</p></div><button class="btn btn-ghost btn-sm dl" type="button" data-zip hidden>${ICON_SAVE} Baixar todas (.zip)</button></div>
  ${photoGrid(P, a)}
  ${tagMe(P, a)}
  ${more.length ? `<div class="more-fotos"><div class="more-head"><h2 class="h2 xs">Mais fotos</h2><a class="link" href="${P.href('fotos/')}">Todos os álbuns →</a></div><div class="albs row-x">${more.map((x) => albumCard(P, x)).join('')}</div></div>` : ''}
</div></section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ImageGallery',
    name: a.title,
    datePublished: a.date,
    ...(albumCover(a) ? { image: [P.absSrc(albumCover(a).src)] } : {}),
    ...(a.photographer ? { author: { '@type': 'Person', name: a.photographer } } : {}),
    publisher: { '@type': 'Organization', name: 'LLama Lab' },
  };
  return layout(P, {
    title: `Fotos: ${a.title}`,
    description: `${a.title}: ${photoCount(a)}${a.venue ? `, em ${a.venue}` : ''}, ${p.d}/${p.m}/${p.y}${a.photographer ? `, por ${a.photographer}` : ''}. Salve, poste e marque a @llama.etc.`,
    image: albumImage(a),
    type: 'article',
    current: 'fotos',
    main,
    head: jsonLd(ld),
    edit: `fotos/${a.id}`,
  });
}

/* ================= RADAR CULTURAL (the news, at /radar-cultural/) ================= */

// The Radar's city filter (03/12/2026): once the news are in two places or more (their field
// Região), a row of them above the page. A place picked shows its news as cards, in place of the
// page (data-unfiltered, data-filtered: site.js); "Tudo" brings the page back. A news item
// without a place shows only there.
export function newsListPage(P) {
  const lead = P.news.find((n) => n.featured) || P.news[0];
  const rest = P.news.filter((n) => n !== lead);
  const side = rest.slice(0, 3);
  const more = rest.slice(3);
  const placed = P.news.filter((n) => n.region);
  const places = chips(REGIONS.filter(([k]) => placed.some((n) => n.region === k)), 'Filtrar por cidade', { key: 'region' });
  const swap = places ? ' data-unfiltered' : '';
  const content = P.news.length
    ? `${places ? `<div class="flt"><div class="flt-row"><span class="flt-l">Cidade</span>${places}</div></div>` : ''}<div class="news-grid"${swap}>${newsFeature(P, lead, { fresh: lead.date >= addDays(P.today, -7), tag: 'h2' })}<div class="nl">${side.map((n, i) => newsItem(P, n, i)).join('')}</div></div>
      ${more.length ? `<div class="ncards"${swap}>${more.map((n) => newsFeature(P, n)).join('')}</div>` : ''}
      ${places ? `<div class="ncards" data-filtered hidden>${placed.map((n) => newsFeature(P, n, { region: true })).join('')}</div>` : ''}`
    : `<div class="empty"><p class="h3">Nada no radar por enquanto.</p><p>Edital, festival, estreia, inscrições abertas: a LLama Lab conta tudo por aqui. Tem uma pauta? Manda pra gente.</p><a class="btn btn-k" href="${esc(rolêLink(P))}" target="_blank" rel="noopener">Sugerir pauta <span class="arr">→</span></a></div>`;
  const main = `${pageHero(P, { crumbs: [['Radar Cultural']], eyebrow: 'Últimas do rolê', title: 'Radar Cultural', lead: leadOf(P, 'pagina-radar-cultural'), f: { lead: 'lead' } })}
<section class="panel light sec"><div class="wrap">${content}</div></section>`;
  return layout(P, { title: 'Radar Cultural', description: 'Radar Cultural da LLama Lab: editais, festivais, estreias e oportunidades da cena cultural de Dourados.', current: 'noticias', main, edit: 'pagina-radar-cultural' });
}

export function newsPage(P, n) {
  const others = P.news.filter((x) => x.id !== n.id).slice(0, 3);
  const showLede = n.summary && !sameStart(n.summary, n.body);
  const main = `${pageHero(P, {
    crumbs: [['Radar Cultural', P.href('radar-cultural/')], [excerpt(n.title, 40), '', 'title']],
    eyebrow: [n.kicker, fmtLong(n.date), n.author && `por ${n.author}`].filter(Boolean).join(' · '),
    title: n.title,
    titleClass: titleSize(n.title, 40, 80),
    lead: showLede ? n.summary : '',
    f: { eyebrow: 'kicker date author', title: 'title', lead: 'summary' },
  })}
<section class="panel light sec">
  ${n.image && n.image.src ? `<figure class="wrap"${mark(P, 'image')} style="max-width:1040px;margin:0 auto clamp(40px,5vw,70px)"><div class="media wide">${img(P, n.image, { eager: true })}</div>${n.image.credit || n.image.alt ? `<figcaption style="margin-top:14px;font-size:14px;color:#6b6b6b">${esc([n.image.alt, n.image.credit && `Foto: ${n.image.credit}`].filter(Boolean).join(' · '))}</figcaption>` : ''}</figure>` : ''}
  <div class="detail">
    <div class="prose dropcap"${mark(P, 'body')}>${md(P, n.body)}</div>
    <aside class="aside">${shareBox(P, n.title, P.canonical)}<div class="box k"><b>Radar Cultural</b><a href="${P.href('radar-cultural/')}">Tudo no Radar →</a></div></aside>
  </div>
  ${others.length ? `<div class="wrap" style="margin-top:clamp(70px,8vw,120px)"><div class="more-head"><h2 class="h2 xs">Mais do Radar</h2><a class="link" href="${P.href('radar-cultural/')}">Ver tudo →</a></div><div class="ncards" style="margin-top:0">${others.map((x) => newsFeature(P, x)).join('')}</div></div>` : ''}
</section>`;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: n.title,
    datePublished: n.date,
    ...(n.image && n.image.src ? { image: [P.absSrc(n.image.src)] } : {}),
    author: n.author ? { '@type': 'Person', name: n.author } : { '@type': 'Organization', name: 'LLama Lab' },
    publisher: { '@type': 'Organization', name: 'LLama Lab' },
  };
  return layout(P, { title: n.title, description: n.summary || stripMarkdown(n.body), image: n.image, type: 'article', current: 'noticias', main, head: jsonLd(ld), edit: `noticias/${n.id}` });
}

/* ================= BACKSTAGE (the interviews, at /backstage/) ================= */

// The interviews the Backstage page opens with, one under the other (02/12/2026): the ones
// marked as Destaque in the admin, up to the field's max (3), newest first; with none marked,
// the newest. The newest marked also opens the home page's strip (backstagePanel()).
const FEATURED_MOST = COLLECTIONS.entrevistas.fields.find((f) => f.key === 'featured').max;
function featuredInterviews(P) {
  const marked = P.interviews.filter((it) => it.featured);
  return marked.length ? marked.slice(0, FEATURED_MOST) : P.interviews.slice(0, 1);
}

// Under a featured quote: who said it, and the interview's title. When the title already starts
// with the name ("Raique Moura, o menino que…"), only the title, whatever the case, accents
// and punctuation.
function quoteBy(it) {
  const starts = `${slugify(it.title, 200)}-`.startsWith(`${slugify(it.name, 200)}-`);
  return [it.name && !(it.title && starts) ? it.name : '', it.title].filter(Boolean).join(' — ');
}

// One of them: its number and areas, the quote and who said it (or the title), the summary,
// the way in and the photo, which `flip` puts on the left. Who said it is the block's heading,
// with a byline's look; the button says which interview it opens, for a screen reader.
function featuredBlock(P, it, flip) {
  const url = interviewUrl(P, it);
  return `<div class="phero-grid bs-feat${flip ? ' flip' : ''}">
    <div>
      <p class="eyebrow">${esc([interviewNo(P, it), it.area].filter(Boolean).join(' · '))} · Em destaque</p>
      ${it.quote ? `<p class="quote-big" data-r style="margin-top:18px">“${quoteHtml(it.quote, it.highlight)}”</p><h2 class="byline" style="color:#6b6b6b">${esc(quoteBy(it))}</h2>` : `<h2 class="h2 s" data-r${fit(it.title)}>${esc(it.title)}</h2>`}
      ${it.summary ? `<p class="lead" style="margin-top:22px;max-width:620px">${esc(excerpt(it.summary, 260))}</p>` : ''}
      <div class="btns" style="margin-top:28px"><a class="btn btn-k" href="${url}" aria-label="${esc(`Ler a entrevista: ${it.title}`)}">Ler a entrevista <span class="arr">→</span></a></div>
    </div>
    <a href="${url}" class="media-glow" aria-label="${esc(`${interviewNo(P, it)} · ${it.title}`)}"><div class="media cover">${it.photo ? img(P, it.photo) : ''}<span class="num">${esc(interviewNo(P, it))}</span></div></a>
  </div>`;
}

export function interviewsPage(P) {
  const feats = featuredInterviews(P);
  const rest = P.interviews.filter((it) => !feats.includes(it));
  const featHtml = feats.length
    ? `<div class="bs-feats">${feats.map((it, i) => featuredBlock(P, it, i % 2 === 1)).join('')}</div>`
    : `<div class="empty"><p class="h3">Nenhuma entrevista por enquanto.</p><a class="btn btn-k" href="${esc(rolêLink(P, 'interview'))}" target="_blank" rel="noopener">Quero dar entrevista <span class="arr">→</span></a></div>`;
  // the others, and a count of the whole Backstage, the featured ones included
  const main = `${pageHero(P, { crumbs: [['Backstage']], title: 'Backstage', titleClass: 'outline', lead: leadOf(P, 'pagina-backstage'), f: { lead: 'lead' } })}
<section class="panel light sec bs-list"><div class="wrap">
  ${featHtml}
  ${rest.length ? `<div class="more-head"><h2 class="h2 xs">Já passou por aqui <span style="color:#888">· ${P.interviews.length}</span></h2></div>${areaChips(rest)}<div class="cards">${rest.map((it, i) => card(P, it, { reveal: true, i })).join('')}</div>` : ''}
</div></section>`;
  return layout(P, { title: 'Backstage', description: 'Backstage da LLama Lab: entrevistas com artistas, bandas e produtores da cena cultural de Dourados.', current: 'entrevistas', main, edit: 'pagina-backstage' });
}

export function interviewPage(P, it) {
  const others = P.interviews.filter((x) => x.id !== it.id).slice(0, 3);
  const showLede = it.summary && !sameStart(it.summary, it.body);
  const firstName = String(it.name || '').split(/\s+/)[0].toUpperCase();
  const vid = youtubeId(it.video);
  // the rows with something in them, numbered as in the form (the preview's marks)
  const qa = (it.qa || []).map((x, i) => ({ ...x, i })).filter((x) => x.q || x.a);
  const hero = `<section class="phero">
  ${stage()}
  <div class="phero-in phero-grid">
    <div>
      ${breadcrumbs(P, [['Backstage', P.href('backstage/')], [it.name || excerpt(it.title, 30), '', it.name ? 'name' : 'title']])}
      <div class="tags">${interviewNo(P, it) ? `<span class="tag r">${esc(interviewNo(P, it))}</span>` : ''}${areaTags(P, it)}</div>
      <h1 class="h2 ${titleSize(it.title, 24, 50)}" data-split${fit(it.title)}${mark(P, 'title')}>${split(it.title)}</h1>
      ${it.role ? `<p class="lead" data-r style="--d:150ms;margin-top:22px"${mark(P, 'role', 'name')}>${esc(it.name)}${it.name ? ' — ' : ''}${esc(it.role)}</p>` : ''}
      ${it.author ? `<p class="byline"${mark(P, 'author')}>por ${esc(it.author)}</p>` : ''}
    </div>
    ${it.photo && it.photo.src ? `<div class="media-glow" data-r style="--d:200ms"${mark(P, 'photo')}><div class="media cover">${img(P, it.photo, { eager: true })}<span class="num">${esc(interviewNo(P, it))}</span></div></div>` : ''}
  </div>
  <div class="noise"></div>
</section>`;
  const main = `${hero}
<section class="panel light sec">
  <div class="detail">
    <div>
      ${showLede ? `<p class="lead"${mark(P, 'summary')} style="font-size:clamp(19px,1.6vw,23px);color:#222;max-width:720px;margin-bottom:1.4em">${esc(it.summary)}</p>` : ''}
      ${it.quote ? `<blockquote class="pull" data-r${mark(P, 'quote')}><p class="q">“${quoteHtml(it.quote, it.highlight, P)}”</p>${it.name ? `<cite${mark(P, 'name')}>— ${esc(it.name)}</cite>` : ''}</blockquote>` : ''}
      ${it.body ? `<div class="prose${it.quote ? '' : ' dropcap'}"${mark(P, 'body')}>${md(P, it.body)}</div>` : ''}
      ${qa.length ? `<div class="qa-full"${mark(P, 'qa')}>${qa.map((x) => `<div><p class="q"${mark(P, `qa.${x.i}.q`)}><b>LLAMA</b>${esc(x.q)}</p><p class="a"${mark(P, `qa.${x.i}.a`)}><b${mark(P, 'name')}>${esc(firstName || 'RESPOSTA')}</b>${esc(x.a).replace(/\n/g, '<br>')}</p></div>`).join('')}</div>` : ''}
      ${vid ? `<div class="video"${mark(P, 'video')}><a class="yt" href="https://www.youtube.com/watch?v=${vid}" data-yt="${vid}" target="_blank" rel="noopener" aria-label="Ver o vídeo: ${esc(it.title)}"><img src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="yt-play" aria-hidden="true"></span></a></div>` : it.video ? `<p class="linkrow"${mark(P, 'video')}><a class="btn btn-k" href="${esc(it.video)}" target="_blank" rel="noopener">Assistir ao vídeo <span class="arr">→</span></a></p>` : ''}
      ${(it.links || []).length ? `<div class="linkrow"${mark(P, 'links')}>${it.links.map((l, i) => `<a class="btn ${i ? 'btn-ghost' : 'btn-k'} btn-sm" href="${esc(l.url)}" target="_blank" rel="noopener"${mark(P, `links.${i}.label`, `links.${i}.url`)}>${esc(l.label)} <span class="arr">↗</span></a>`).join('')}</div>` : ''}
    </div>
    <aside class="aside">${shareBox(P, it.title, P.canonical)}<div class="box k"><b>Backstage</b><a href="${P.href('backstage/')}">Todas as entrevistas →</a></div></aside>
  </div>
  ${others.length ? `<div class="wrap" style="margin-top:clamp(70px,8vw,120px)"><div class="more-head"><h2 class="h2 xs">Mais do Backstage</h2><a class="link" href="${P.href('backstage/')}">Ver todas →</a></div><div class="cards">${others.map((x, i) => card(P, x, { reveal: true, i })).join('')}</div></div>` : ''}
</section>`;
  return layout(P, { title: it.title, description: it.summary || it.role || stripMarkdown(it.body), image: it.photo, type: 'article', current: 'entrevistas', main, edit: `entrevistas/${it.id}` });
}

/* ================= ARTISTAS (the catalog of local artists) ================= */

export function artistsPage(P) {
  const list = P.artists;
  const content = list.length
    ? `${areaChips(list)}<div class="cards">${list.map((it, i) => card(P, it, { artist: true, reveal: true, i })).join('')}</div>`
    : '<div class="empty"><p class="h3">Nenhum artista por enquanto.</p></div>';
  const main = `${pageHero(P, { crumbs: [['Catálogo cultural']], eyebrow: 'Quem faz a cena', title: 'Catálogo cultural', titleClass: 'l', lead: leadOf(P, 'pagina-artistas'), f: { lead: 'lead' } })}
<section class="panel light sec"><div class="wrap">${content}</div></section>`;
  return layout(P, { title: 'Catálogo cultural', description: 'Catálogo dos artistas de Dourados e região: música, rap, circo, fotografia, artes visuais e mais.', current: 'artistas', main, edit: 'pagina-artistas' });
}

// An artist's profile: an interview's page, without what only interviews have. The role alone
// under the name.
export function artistPage(P, it) {
  const showLede = it.summary && !sameStart(it.summary, it.body);
  const vid = youtubeId(it.video);
  // more artists: the ones who share an area with this one first, then the ones after this one
  // in the catalog
  const at = P.artists.findIndex((x) => x.id === it.id);
  const around = [...P.artists.slice(at + 1), ...P.artists.slice(0, Math.max(0, at))];
  const mine = new Set(commaList(it.area).map((a) => slugify(a)));
  const shares = (x) => commaList(x.area).some((a) => mine.has(slugify(a)));
  const others = [...around.filter(shares), ...around.filter((x) => !shares(x))].slice(0, 3);
  const hero = `<section class="phero">
  ${stage()}
  <div class="phero-in phero-grid">
    <div>
      ${breadcrumbs(P, [['Catálogo cultural', P.href('catalogo-cultural/')], [it.name, '', 'name']])}
      <div class="tags">${areaTags(P, it)}</div>
      <h1 class="h2 ${titleSize(it.name, 24, 50)}" data-split${fit(it.name)}${mark(P, 'name')}>${split(it.name)}</h1>
      ${it.role ? `<p class="lead" data-r style="--d:150ms;margin-top:22px"${mark(P, 'role')}>${esc(it.role)}</p>` : ''}
      ${it.author ? `<p class="byline"${mark(P, 'author')}>por ${esc(it.author)}</p>` : ''}
    </div>
    ${it.photo && it.photo.src ? `<div class="media-glow" data-r style="--d:200ms"${mark(P, 'photo')}><div class="media cover">${img(P, it.photo, { eager: true })}</div></div>` : ''}
  </div>
  <div class="noise"></div>
</section>`;
  const main = `${hero}
<section class="panel light sec">
  <div class="detail">
    <div>
      ${showLede ? `<p class="lead"${mark(P, 'summary')} style="font-size:clamp(19px,1.6vw,23px);color:#222;max-width:720px;margin-bottom:1.4em">${esc(it.summary)}</p>` : ''}
      ${it.body ? `<div class="prose dropcap"${mark(P, 'body')}>${md(P, it.body)}</div>` : ''}
      ${vid ? `<div class="video"${mark(P, 'video')}><a class="yt" href="https://www.youtube.com/watch?v=${vid}" data-yt="${vid}" target="_blank" rel="noopener" aria-label="Ver o vídeo: ${esc(it.name)}"><img src="https://i.ytimg.com/vi/${vid}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="yt-play" aria-hidden="true"></span></a></div>` : it.video ? `<p class="linkrow"${mark(P, 'video')}><a class="btn btn-k" href="${esc(it.video)}" target="_blank" rel="noopener">Assistir ao vídeo <span class="arr">→</span></a></p>` : ''}
      ${(it.links || []).length ? `<div class="linkrow"${mark(P, 'links')}>${it.links.map((l, i) => `<a class="btn ${i ? 'btn-ghost' : 'btn-k'} btn-sm" href="${esc(l.url)}" target="_blank" rel="noopener"${mark(P, `links.${i}.label`, `links.${i}.url`)}>${esc(l.label)} <span class="arr">↗</span></a>`).join('')}</div>` : ''}
    </div>
    <aside class="aside">${shareBox(P, it.name, P.canonical)}<div class="box k"><b>Catálogo cultural</b><a href="${P.href('catalogo-cultural/')}">Todos os artistas →</a></div></aside>
  </div>
  ${others.length ? `<div class="wrap" style="margin-top:clamp(70px,8vw,120px)"><div class="more-head"><h2 class="h2 xs">Mais artistas</h2><a class="link" href="${P.href('catalogo-cultural/')}">Ver todos →</a></div><div class="cards">${others.map((x, i) => card(P, x, { artist: true, reveal: true, i })).join('')}</div></div>` : ''}
</section>`;
  return layout(P, { title: it.name, description: it.summary || it.role || stripMarkdown(it.body), image: it.photo, type: 'profile', current: 'artistas', main, edit: `artistas/${it.id}` });
}

/* ================= SOBRE / CONTRATE / 404 ================= */

// The team, from the Sobre form: the people with a name, numbered as there (the preview's marks),
// each with what they do as a list and their color, or the next one when none was picked.
function teamOf(P) {
  const colors = Object.values(LIGHTS);
  return ((P.data.sobre || {}).team || []).map((x, n) => ({ ...x, n, name: String(x.name || '').trim() })).filter((x) => x.name)
    .map((x, i) => ({ ...x, does: commaList(x.roles), light: (LIGHTS[x.color] || colors[i % 3]).color }));
}

// A person's poster, whole; without one, a card in their color with the llama and their name.
function poster(P, t, { eager = false, f = '' } = {}) {
  const at = mark(P, `${f}team.${t.n}.poster`);
  if (t.poster && t.poster.src) return img(P, t.poster, { eager, alt: t.poster.alt || `Cartaz de ${t.name}`, attrs: ` draggable="false"${at}` });
  return `<div class="noposter" style="--c:${t.light}"${at}><b${fit(t.name)}>${esc(t.name)}</b>${llamaUse('')}</div>`;
}

// A beam of light in a person's color, drawn as an image: the stage's cone (.beams in site.css), soft at
// its sides and gone before its end.
const beam = (color) => `url('data:image/svg+xml,${`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><linearGradient id="g" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".95"/><stop offset=".82" stop-color="${color}" stop-opacity="0"/></linearGradient><filter id="b" x="-.2" y="-.05" width="1.4" height="1.1" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="2.2 1"/></filter><path d="M47 0H53L100 100H0Z" fill="url(#g)" filter="url(#b)"/></svg>`.replace(/[<>"#]/g, encodeURIComponent)}')`;

// The team as a show's line-up: one of them is on at a time, with their name lit, their poster in
// front of the pile and the stage in their color. site.js moves it all (setupLineup); without it the
// first one is on. data-at is each poster's place in the pile: 0 in front, 1 and -1 behind it, at its
// right (who comes next) and at its left, and 2 for the ones nobody sees.
function lineup(P, title, team) {
  const n = team.length;
  const place = (i) => (i < 2 ? i : i === n - 1 ? -1 : 2);
  return `<section class="lu" style="--n:${n};--wide:${widest(team.map((t) => t.name))}">
  <div class="lu-lights" aria-hidden="true">${team.map((t, i) => `<div${i ? '' : ' class="on"'} style="--c:${t.light};--beam:${beam(t.light)}"><i></i><i></i><i></i><b></b></div>`).join('')}</div>
  <div class="noise"></div>
  <div class="lu-in">
    <div class="lu-l">
      ${breadcrumbs(P, [['Sobre']])}
      <h1 class="lu-q"${mark(P, 'title')}>${esc(title)}</h1>
      <ul class="lu-names"${mark(P, 'team')}>${team.map((t, i) => `<li data-r style="--d:${i * 90}ms"><button class="lu-n" type="button" data-k="${i}" aria-pressed="${i === 0}" style="--c:${t.light}"><b${mark(P, `team.${t.n}.name`, `team.${t.n}.color`)}><span>${esc(t.name)}</span><i aria-hidden="true"><span>${esc(t.name)}</span></i></b>${t.does.length ? `<small${mark(P, `team.${t.n}.roles`)}>${t.does.map((x) => `<span>${esc(x)}</span>`).join(' ')}</small>` : ''}</button></li>`).join('')}</ul>
    </div>
    <div class="lu-r" data-r style="--d:120ms"><div class="lu-pile">${team.map((t, i) => `<div class="lu-card" data-k="${i}" data-at="${place(i)}">${poster(P, t, { eager: i === 0 })}<i></i></div>`).join('')}</div></div>
  </div>
</section>`;
}

export function sobrePage(P) {
  const s = P.data.sobre || {};
  const title = s.title || 'Sobre';
  const team = teamOf(P);
  const lead = String(s.lead || '').trim();
  const does = s.does || {};
  const items = (does.items || []).map((x, n) => ({ ...x, n })).filter((x) => x.name);
  const item = (x, i) => {
    const page = NAV.find((p) => p.key === x.page);
    const at = (key) => mark(P, `does.items.${x.n}.${key}`);
    const inside = `<h3${at('name')}>${esc(x.name)}</h3>${x.text ? `<p${at('text')}>${esc(x.text)}</p>` : ''}${page ? `<span class="go" aria-hidden="true"${at('page')}>→</span>` : ''}`;
    const attrs = ` class="row" data-r style="--d:${i * 70}ms"`;
    return `<li>${page ? `<a${attrs} href="${P.href(page.href)}">${inside}</a>` : `<div${attrs}>${inside}</div>`}</li>`;
  };
  // without a team, the page opens like the others, with its lead under the title
  const hero = team.length ? lineup(P, title, team) : pageHero(P, { crumbs: [['Sobre']], title, titleClass: titleSize(title, 14, 30), lead, f: { title: 'title', lead: 'lead' } });
  const about = `${lead && team.length ? `<p${mark(P, 'lead')}>${esc(lead)}</p>` : ''}${s.body ? `<div class="prose"${mark(P, 'body')}>${md(P, s.body)}</div>` : ''}`;
  const list = items.length ? `<div class="lu-do"><h2 class="h3" data-r${mark(P, 'does.title')}>${esc(does.title || 'O que a gente faz')}</h2><ul${mark(P, 'does.items')}>${items.map(item).join('')}</ul></div>` : '';
  const panel = s.phrase || about || list ? `<section class="panel light sec"><div class="wrap">
  ${s.phrase ? `<h2 class="lu-say" data-split${mark(P, 'phrase')}>${split(s.phrase, 0, { red: s.highlight, attrs: mark(P, 'highlight') })}</h2>` : ''}
  ${about || list ? `<div class="lu-two${about && list ? '' : ' one'}">${about ? `<div class="lu-about" data-r>${about}</div>` : ''}${list}</div>` : ''}
</div></section>` : '';
  const main = `${hero}
${panel}
${hirePanel(P, s)}`;
  return layout(P, { title, description: lead || stripMarkdown(s.body), current: 'sobre', main, cta: false, edit: 'sobre' });
}

// The way from Sobre to Contrate, in the place of the footer's own call: its button has that page's
// name, and beside it are its services, each going to its scene there. They're that page's form's.
function hirePanel(P, s) {
  const c = P.data.contrate || {};
  const page = P.href('contrate/');
  const services = servicesOf(c);
  return `<section class="lu-hire"><div class="lu-hirein">
  <div data-r><h2${fit(s.call || '')}${mark(P, 'call')}>${esc(s.call || 'E aí, já pensou em criar algo com a gente?')}</h2><a class="btn btn-solid" href="${page}"${mark(P, 'contrate:title')}>${esc(c.title || 'Contrate a LLama')} <span class="arr">→</span></a></div>
  ${services.length ? `<ul>${services.map((x, i) => `<li data-r style="--d:${i * 70}ms"${mark(P, `contrate:services.${x.n}.title`)}><a href="${page}#${x.id}">${esc(x.title)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul>` : ''}
</div></section>`;
}

// Each service in a band of its own color, with a scene of what it delivers (scenes.js), their
// sides alternating; a service without one is a band of text. Its button opens WhatsApp with the
// page's ready message and the service's name.
export function contratePage(P) {
  const s = P.data.contrate || {};
  const title = s.title || 'Contrate';
  const services = servicesOf(s);
  const team = teamOf(P);
  const content = { posters: team.map((t) => t.poster).filter((x) => x && x.src), talks: P.interviews.filter((t) => t.photo && t.photo.src) };
  const message = String(s.ctaMessage || '').trim();
  const label = s.serviceLabel || 'Quero esse';
  const ask = (name) => contactLink(P, /[.!?]$/.test(message) ? `${message} (${name})` : `${message || 'Oi, LLama! Quero saber mais sobre'} ${name}`);
  const band = (x, i) => {
    const at = (key) => mark(P, `services.${x.n}.${key}`);
    const drawn = scene(P, x.scene, content);
    return `<section class="np np-${drawn ? `${x.scene}${i % 2 ? ' flip' : ''}` : 'texto'}" id="${esc(x.id)}"${mark(P, `services.${x.n}`)}><div class="np-in">
  <div class="np-txt" data-r><h2${fit(x.title)}${at('title')}>${esc(x.title)}</h2>${x.text ? `<p${at('text')}>${esc(x.text)}</p>` : ''}<a class="btn btn-k" href="${esc(ask(x.title.trim()))}" target="_blank" rel="noopener" aria-label="${esc(`${label}: ${x.title.trim()}`)}"${mark(P, 'serviceLabel')}>${esc(label)} <span class="arr">→</span></a></div>
  ${drawn ? `<div class="np-scene" data-r${at('scene')}>${drawn}</div>` : ''}
</div></section>`;
  };
  const main = `<section class="phero np-hero">
  ${stage()}
  <div class="phero-in np-heroin">
    <div>${breadcrumbs(P, [['Contrate']])}<h1 class="h2 ${titleSize(title, 20, 40)}" data-split${fit(title)}${mark(P, 'title')}>${split(title)}</h1>${s.lead ? `<p class="lead" data-r style="--d:200ms"${mark(P, 'lead')}>${esc(s.lead)}</p>` : ''}</div>
    ${services.length ? `<ul class="np-index"${mark(P, 'services')}>${services.map((x, i) => `<li data-r style="--d:${200 + i * 70}ms"><a href="#${esc(x.id)}">${esc(x.title)} <span aria-hidden="true">↓</span></a></li>`).join('')}</ul>` : ''}
  </div>
  <div class="noise"></div>
</section>
${services.map(band).join('\n')}
${s.body ? `<section class="panel light sec"><div class="wrap"><div class="prose"${mark(P, 'body')}>${md(P, s.body)}</div></div></section>` : ''}
<section class="np np-end"><div class="np-endin">
  <div data-r><h2${fit(s.ctaText || '')}${mark(P, 'ctaText')}>${esc(s.ctaText || 'Conta pra gente o que você precisa.')}</h2><a class="btn btn-red" href="${esc(contactLink(P, message))}" target="_blank" rel="noopener"${mark(P, 'ctaLabel', 'ctaMessage')}>${esc(s.ctaLabel || 'Chamar no WhatsApp')} <span class="arr">→</span></a></div>
  ${team.length ? teamLink(P, team) : ''}
</div></section>`;
  return layout(P, { title, description: s.lead || 'Serviços de divulgação cultural da LLama Lab.', current: 'contrate', main, cta: false, edit: 'contrate' });
}

// The way from Contrate to Sobre: the team's posters side by side, each one whole. --t is each
// one's place in the row, from -1 to 1, which tilts it.
function teamLink(P, team) {
  const shown = team.slice(0, 4);
  const half = (shown.length - 1) / 2;
  return `<a class="np-team" href="${P.href('sobre/')}" data-r style="--d:120ms"${mark(P, 'sobre:team')}><span class="np-fan" style="--n:${shown.length}">${shown.map((t, i) => `<span style="--t:${half ? ((i - half) / half).toFixed(2) : 0}">${poster(P, t, { f: 'sobre:' })}</span>`).join('')}</span><b>Conheça quem faz <span aria-hidden="true">→</span></b></a>`;
}

export function notFoundPage(P) {
  const main = `<section class="nf404">
  ${stage()}
  <div style="position:relative;z-index:2">
    <p class="eyebrow"><span class="live"></span>Erro 404</p>
    <h1 class="h2 m" data-split>${split('Esse rolê não existe.')}</h1>
    <p class="lead" style="margin:24px 0 30px;max-width:520px">A página pode ter mudado de endereço ou saído da agenda. Volta pra capa ou dá uma olhada no que vem por aí.</p>
    <div class="btns"><a class="btn btn-solid" href="${P.href('')}">Voltar pra capa <span class="arr">→</span></a><a class="btn btn-ghost" href="${P.href('agenda/')}">Ver a agenda</a></div>
  </div>
  <div class="lla"><div class="glow"></div>${llama('')}</div>
  <div class="noise"></div>
</section>`;
  return layout(P, { title: 'Página não encontrada', main, cta: false });
}

// What the service worker (src/sw.js) shows offline for a page this device hasn't saved, at
// whatever address was asked for: its links are absolute paths, like the 404's.
export function offlinePage(P) {
  const main = `<section class="nf404">
  ${stage()}
  <div style="position:relative;z-index:2">
    <p class="eyebrow"><span class="off" aria-hidden="true"></span>Sem internet</p>
    <h1 class="h2 m" data-split>${split('Sem sinal por aqui.')}</h1>
    <p class="lead" style="margin:24px 0 30px;max-width:520px">Essa página ainda não foi salva neste aparelho. Quando a conexão voltar, ela abre normalmente.</p>
    <div class="btns"><button class="btn btn-solid" type="button" data-retry>Tentar de novo <span class="arr" aria-hidden="true">↻</span></button><a class="btn btn-ghost" href="${P.href('agenda/')}">Ver a agenda</a></div>
    <p class="saved">A capa, a agenda e as páginas que você já abriu funcionam sem internet. <b data-app-note>Com o app instalado, o site inteiro.</b></p>
  </div>
  <div class="lla"><div class="glow"></div>${llama('')}</div>
  <div class="noise"></div>
</section>`;
  return layout(P, { title: 'Sem internet', main, cta: false, bodyClass: 'offline-page', head: '<meta name="robots" content="noindex">' });
}
