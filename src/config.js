// Site-wide settings shared by the build, the public pages and the admin.

export const SITE = {
  name: 'LLama Lab',
  fullName: 'LLama Lab — Laboratório Criativo',
  // Used for canonical URLs, link previews, the sitemap and the feed when the
  // build doesn't get SITE_URL from the environment (GitHub Actions sets it).
  defaultUrl: 'https://llamalab.com.br',
  locale: 'pt-BR',
  timezone: 'America/Campo_Grande',
};

// The site's sections, in the menu's order: each one's address, its name, and the key the code and
// the data know it by, which stays when the address changes.
export const NAV = [
  { href: 'agenda/', label: 'Agenda', key: 'agenda' },
  { href: 'radar-cultural/', label: 'Radar Cultural', key: 'noticias' },
  { href: 'backstage/', label: 'Backstage', key: 'entrevistas' },
  { href: 'catalogo-cultural/', label: 'Catálogo cultural', key: 'artistas' },
  { href: 'fotos/', label: 'Fotos', key: 'fotos' },
  { href: 'sobre/', label: 'Sobre', key: 'sobre' },
  { href: 'contrate/', label: 'Contrate', key: 'contrate' },
];

// What lights the Sobre page's stage, one per person of the team: the colors of the stars on their
// posters, and the stage's own white.
export const LIGHTS = {
  vermelho: { name: 'Vermelho', color: '#ee3c23' },
  verde: { name: 'Verde', color: '#aacf5b' },
  amarelo: { name: 'Amarelo', color: '#fba21c' },
  branco: { name: 'Branco', color: '#ffffff' },
};

// The repository the admin reads from and commits to.
export const REPO = {
  owner: 'luizcarlos1405',
  name: 'llamalab',
  branch: 'main',
};

// The content's images live in Cloudflare R2 (the bucket llamalab-fotos, in the team's
// Cloudflare account), not in this repository. The data keeps repository-style paths
// ("images/agenda/foo.webp"): the same path is the object's key in the bucket, and the
// pages show it from `base`. Only an image still in the repository (one committed by an
// outdated admin) is served from GitHub Pages instead (scripts/build.mjs).
//   base      the bucket's public address, which admin.html's Content-Security-Policy names too
//             (the build checks they agree). Cloudflare keeps copies of the images there.
//   old       the address before it, until 08/12/2026. The pages visitors' devices saved until
//             then still point to it: the pages' policy allows both, and the service worker finds
//             the images' copies under either. It stays on in Cloudflare meanwhile.
//   endpoint  the S3 address the admin uploads to. It signs each upload in the browser with
//             the key it reads from the private repository `keys` (src/admin/r2.js).
export const MEDIA = {
  base: 'https://fotos.llamalab.com.br',
  old: 'https://pub-4dac19a09b3e4a169bebbed813693cc7.r2.dev',
  endpoint: 'https://4e487ff700ae0feb41a870029eb76a9d.r2.cloudflarestorage.com',
  bucket: 'llamalab-fotos',
  keys: { owner: 'luizcarlos1405', repo: 'llamalab-keys', file: 'r2.json' },
};

// The public address of an image path ("images/agenda/foo.webp").
export function mediaUrl(path) {
  return `${MEDIA.base}/${String(path).split('/').map(encodeURIComponent).join('/')}`;
}

// To ask the bucket itself whether an image is there: an address never asked before goes past
// the copies Cloudflare keeps, which answer for a while after an image is deleted.
export function mediaCheckUrl(path) {
  return `${mediaUrl(path)}?t=${Date.now()}`;
}

// The albums (Fotos). `max` photos per album: only a guard against a whole memory card dropped
// in by mistake. The admin, the album's page and its .zip were tested with 500; near 1000 the
// viewer gets slow on weak phones. `mark`: the JPEG a visitor saves gets the LLama Lab mark and
// the photographer's credit in a corner (assets/site.js), or not.
export const PHOTOS = { max: 500, mark: false };

// Images are resized to the largest box they're shown in on the site, times
// IMAGE_DPR, and saved as WebP. `cover` slots are cropped to the box's aspect
// ratio; `contain` slots keep the whole image and only shrink it. `kb` is each
// slot's budget: a photo that comes out heavier (a painting, a noisy night shot)
// is saved again at lower quality, then a little smaller (src/admin/images.js).
export const IMAGE_DPR = 2;
export const WEBP_QUALITY = 0.8;
export const IMAGE_SLOTS = {
  flyer: { w: 560, h: 700, fit: 'contain', label: 'flyer', kb: 350 },
  noticia: { w: 880, h: 587, fit: 'cover', label: 'foto da notícia (3:2)', kb: 300 },
  // Interview cards show the portrait in wider boxes, cropped around its `focus` point
  // (chosen in the admin; `focus` here when there's none: the upper part, where faces
  // usually are). `cards` are the boxes the admin previews, as width / height.
  retrato: {
    w: 480, h: 600, fit: 'cover', label: 'retrato (4:5)', kb: 250, focus: '50% 25%',
    cards: [{ label: 'Card na capa', ratio: 16 / 9 }, { label: 'Lista (Backstage e Catálogo cultural)', ratio: 4 / 4.2 }],
  },
  pagina: { w: 880, h: 587, fit: 'cover', label: 'foto da página (3:2)', kb: 300 },
  // a person of the team's poster, the shape of an Instagram post (1080 × 1350)
  cartaz: { w: 540, h: 675, fit: 'cover', label: 'cartaz (4:5)', kb: 300 },
  inline: { w: 720, h: 960, fit: 'contain', label: 'imagem no texto', kb: 450 },
  // An album's photo: 1080 px wide at most, what Instagram shows (a 2:3 portrait goes up to
  // 1620 px tall), for visitors to save and post. Its small copy fills the album's rows
  // (about 214 px tall on computers), times 2.
  foto: { w: 540, h: 810, fit: 'contain', label: 'foto do álbum', kb: 320 },
  fotoMini: { w: 330, h: 220, fit: 'contain', label: 'miniatura', kb: 70 },
};

// Pixel size an image should be stored at for a slot, given its source size.
// Never upscales.
export function targetSize(slot, srcW, srcH) {
  const box = { w: slot.w * IMAGE_DPR, h: slot.h * IMAGE_DPR };
  if (slot.fit === 'cover') {
    const scale = Math.min(1, srcW / box.w, srcH / box.h);
    return { w: Math.round(box.w * scale), h: Math.round(box.h * scale), crop: true };
  }
  const scale = Math.min(1, box.w / srcW, box.h / srcH);
  return { w: Math.max(1, Math.round(srcW * scale)), h: Math.max(1, Math.round(srcH * scale)), crop: false };
}
