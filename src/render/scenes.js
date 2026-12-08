// The Contrate page's scenes: what each service delivers, drawn beside its text. The client in
// them is the LLama itself, and what they show is the site's own content (the headline, the
// team's posters, the newest interviews, the month), so they keep up with it. A service picks its
// scene in the admin (`scene` in src/schema.js); site.css sizes everything from the scene's width.
// Each function gets the page context, the team's posters (image fields) and the interviews with
// a photo, newest first, and returns '' when it has nothing to show.

import { esc, stripMarkdown, parseDate, weekday, MONTHS, capitalize } from '../util.js';
import { NAV } from '../config.js';
import { img, interviewUrl, llama, llamaUse, ring, widest, wordmark } from './parts.js';

const CITY = 'Dourados–MS';

// A phone with the LLama's profile, the team's posters among the interviews, over the month's
// calendar of posts: Mondays, Wednesdays and Fridays.
function redes(P, { posters, talks }) {
  const team = posters.slice(0, 3).map((x) => img(P, x, { alt: '' }));
  const photos = talks.map((t) => img(P, t.photo, { alt: '' }));
  const cover = img(P, { src: 'assets/post.webp', w: 300, h: 375 }); // the post that introduced the team
  const posts = Array.from({ length: 9 }, (_, i) => {
    if (i === 0) return cover;
    const [first, then] = [2, 4, 7].includes(i) ? [team, photos] : [photos, team];
    return first.shift() || then.shift() || `<span>${llamaUse()}</span>`;
  });
  const handle = (P.site.contact || {}).instagram || 'llama.etc';
  const { y, m } = parseDate(P.today);
  const start = weekday(`${y}-${String(m).padStart(2, '0')}-01`);
  const days = Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => `<i${[1, 3, 5].includes((start + i) % 7) ? ' class="on"' : ''}>${i + 1}</i>`);
  return `<div class="np-cal"><b>${esc(capitalize(MONTHS[m - 1]))}</b><div>${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => `<u>${d}</u>`).join('')}${'<s></s>'.repeat(start)}${days.join('')}</div></div>
<div class="np-phone"><div class="np-screen"><div class="np-prof"><span>${llamaUse()}</span><b>${esc(handle)}</b></div><div class="np-grid">${posts.join('')}</div></div></div>`;
}

// A poster with the home page's headline all over a wall, and the ticket.
function evento(P) {
  const { title, highlight } = P.site.hero || {};
  const said = [title, highlight].map((x) => String(x || '').trim()).filter(Boolean);
  const lines = said.length ? said : ['Cultura em', 'movimento'];
  const name = `<b>${lines.map((x) => `<span>${esc(x)}</span>`).join('')}</b>`;
  const bill = (color) => `<div class="np-bill ${color}">${name}${llamaUse()}<small>${CITY}</small></div>`;
  return `<div class="np-wall" style="--wide:${widest(lines)}">${['k', 'r', 'w', 'r', 'w', 'k'].map(bill).join('')}</div>
<div class="np-ticket" style="--wide:${widest(lines)}">${name}<small>${CITY}</small><em>Entrada</em></div>`;
}

// The brand laid out on a table, seen from above: the guide's sheet, the standing banner, the
// cards and the stickers.
const GUIDES = '<svg class="np-lines" viewBox="0 0 120 193" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".45"><path d="M-22 0H142M-22 76H142M-22 118H142M-22 193H142M0-14V207M60-14V207M120-14V207"/><circle cx="33" cy="97" r="24"/><circle cx="87" cy="97" r="24"/><circle cx="60" cy="97" r="61"/></g></svg>';
function marca() {
  return `<div class="np-banner">${llamaUse()}<span>${wordmark()}</span></div>
<div class="np-guide"><div class="np-mark">${GUIDES}${llamaUse()}</div><div class="np-sys">${wordmark()}<b>Aa</b><ul>${['#EE3C23', '#0A0A0A', '#FFFFFF'].map((c) => `<li style="--s:${c}">${c}</li>`).join('')}</ul></div></div>
<div class="np-biz w">${wordmark()}<small>Laboratório criativo<br>${CITY}</small></div><div class="np-biz k">${llamaUse()}</div>
<div class="np-stk ll">${llama('', { halo: true })}</div><div class="np-stk seal">${ring}${llamaUse()}</div><div class="np-stk bora">Bora?</div>`;
}

// The two newest interviews as printed pages. The one in front opens it.
function imprensa(P, { talks }) {
  const mast = NAV.find((n) => n.key === 'entrevistas').label;
  const page = (t, at) => {
    const text = stripMarkdown([t.body, ...(t.qa || []).flatMap((x) => [x.q, x.a])].filter(Boolean).join('\n')).slice(0, 700);
    const inside = `<span class="np-mast">${esc(mast)}</span><b${t.title.length > 70 ? ' class="long"' : ''}>${esc(t.title)}</b><span class="np-cols">${img(P, t.photo, { alt: '' })}<span>${esc(text)}</span></span>`;
    return at === 'front'
      ? `<a class="np-paper front" href="${interviewUrl(P, t)}" aria-label="${esc(`${mast}: ${t.title}`)}">${inside}</a>`
      : `<div class="np-paper back" aria-hidden="true">${inside}</div>`;
  };
  return talks.slice(0, 2).map((t, i) => page(t, i ? 'back' : 'front')).reverse().join('');
}

const DRAW = { redes, evento, marca, imprensa };

// The scene picked for a service. They're pictures, hidden from screen readers but for the
// interview's link.
export function scene(P, key, content) {
  const drawn = DRAW[key] ? DRAW[key](P, content) : '';
  return drawn && `<div class="np-box"${key === 'imprensa' ? '' : ' aria-hidden="true"'}>${drawn}</div>`;
}
