# LLama Lab

Site of LLama Lab — Como se LLama, Laboratório Criativo: the agenda, news, interviews and artists of the cultural
scene of Dourados (MS). Live at <https://llamalab.com.br/>.

It's a static site with no server and no database. The content lives in this repository as JSON, its images in
a Cloudflare R2 bucket; GitHub Actions renders it into HTML, and GitHub Pages serves it. The team edits the
content through `/admin`, a small CMS that runs in the browser and publishes each batch of edits as one commit.

## How it fits together

```
data/*.json  ──>  scripts/build.mjs  ──>  _site/  ──>  GitHub Pages
     ^            (GitHub Actions: every push to main, and daily at 00:07 in Dourados)
     │
  /admin: edits are kept in the browser (IndexedDB) until "Publicar",
  which commits them through the GitHub API; images go to the bucket
     │
     └──>  Cloudflare R2 (bucket llamalab-fotos)  ──>  the pages show them from there
```

- **Content** is one JSON file per type in `data/`: `agenda.json`, `noticias.json` (the Radar Cultural),
  `entrevistas.json`, `artistas.json` and `fotos.json` (the albums; arrays of items), plus `site.json` (the top button, home page, ribbons, the lines under the agenda and beside the Backstage and the Fotos strip, the footer's call to action and text, contacts, the radio's stations), `sobre.json` (the team, with their posters, and the page's texts),
  `contrate.json` (the services, each with its scene; their names are also cards at the end of the home page and a list
  at the end of Sobre, each going to its description on the Contrate page)
  and one file per section page, `pagina-agenda.json`, `pagina-radar-cultural.json`, `pagina-backstage.json`,
  `pagina-artistas.json` and `pagina-fotos.json` (the text under the page's title; left empty, the page has none).
  Fields are defined once in [`src/schema.js`](src/schema.js), which drives the admin forms, the
  validation and the build. Long texts use the small Markdown subset in [`src/markdown.js`](src/markdown.js).
  Entrevistas are the team's longer, journalistic pieces about someone, in the section the site and the admin call
  Backstage (at `/backstage/`; the data, the images and the admin's routes keep `entrevistas`). Artistas are short
  profiles (background, areas, main works, social links), in the section both call Catálogo cultural (at
  `/catalogo-cultural/`; the data, the images and the admin's routes keep `artistas`). Each type's admin list says
  which goes where.
- **Images** live in Cloudflare R2 (see [Images in Cloudflare R2](#images-in-cloudflare-r2)), as WebP, under the same
  paths the data uses (`images/<type>/…`). The admin resizes every upload to the largest box it's shown in on
  the site, times 2 for sharp phone screens, before sending it (`IMAGE_SLOTS` in [`src/config.js`](src/config.js)).
  Portraits (interviews and artists) and news photos are cropped to their shape; flyers are kept whole. The cards
  show portraits in wider boxes, cropped around a point the editor taps on the photo in the form, with previews
  of the cards (the image's `focus`; the upper part when there's none).
- **Pages** are rendered by [`src/render/`](src/render/) at build time, so every event, news item, interview and artist has
  its own URL and link preview (Open Graph); events and news items also carry structured data. The same render code runs in the admin for the live
  preview. The build also writes `sitemap.xml`, `feed.xml` (RSS), an `.ics` file per event and `version.json`.
  GitHub Pages has no redirects, so at `/artistas/`, the Catálogo cultural's address until 06/12/2026, the build writes
  small pages that send visitors on to the new one (`redirectPage()` in [`src/render/index.js`](src/render/index.js)).
- **Daily rebuild:** the Actions workflow also runs every night, so events that already happened leave the home
  page and the agenda without anyone publishing.
- **Fotos:** albums of the events the team covers, with a viewer that saves each photo as a JPEG for Instagram
  (see [Fotos](#fotos)).
- **A broken version doesn't go live:** in GitHub Actions, the build fails when the content points to an image
  that isn't in the bucket nor in the repository, and the site keeps its last good version (see
  [When a deploy fails](#when-a-deploy-fails)).
- **Offline and installable:** a service worker keeps the site readable without internet, and the site and the
  admin can be installed as apps (see [Offline and installing](#offline-and-installing)).

## The home page's stage

The stage fits the window like a poster: the wordmark, the text, the llama and the ribbons always
fit one screen, without the ribbons covering the text. They're sized by `--u` in
[`assets/site.css`](assets/site.css), which is the window's width (`1vw`) unless the window is too
short for them. On windows wider than 16:10, then, everything follows the window's height and
centres, while the light and the ribbons still run edge to edge. The ribbons are longer than the
1440 units a 16:10 window shows for that (`ribbons()` in [`src/render/parts.js`](src/render/parts.js)),
and repeat their phrase as many times as their length needs (`data-n`, read by `site.js`). At 16:10
or taller, and on phones, the stage is as it always was.

## The home page's Backstage strip

The interviews, up to 8: the newest featured one first, the white card, then the newest (`backstagePanel()` in
[`src/render/pages.js`](src/render/pages.js)). On computers the strip pins while its track runs sideways with the
scroll: once it pins, the track waits a quarter of a screen, runs 3.8 px for each px scrolled, however many cards
there are, and waits again at the end. So the section is as tall as that takes, the screen, the two waits and the
run, which [`assets/site.js`](assets/site.js) sets (`PIN` and `measureTrack()`) when the page opens and when the
window changes size. On phones the track is a row to swipe, and the section keeps its own height.

## The Sobre page's line-up

The team as a show's line-up (`lineup()` in [`src/render/pages.js`](src/render/pages.js)): the names, the posters in a
pile, and the stage lit in the color of whoever is on. The people, up to 6, are in the form (**Páginas → Sobre →
Equipe**); one without a poster gets a card in their color, with the llama.

- **The pile** (`setupLineup()` in [`assets/site.js`](assets/site.js)): picking someone opens it like a hand of cards and
  closes it with their poster on top. The two posters trade places while they're side by side, so neither cuts through
  the other. It's all drawn from one number, who's in front, which a spring takes to whoever was picked, or a finger
  dragging the poster. So a change of mind halfway turns around from where the posters are. `PILE` has its pace and how
  far it opens.
- **The size:** the stage fits the window above the docked radio (`--radio-space`), and the names are as large as the
  longest one allows on one line (`widest()` in [`src/render/parts.js`](src/render/parts.js)).
- **The lights** are painted once, one layer per person. The ones that are off stay at an opacity of .001: at 0 the browser
  drops their paint and does it again as each comes on, which took 30 to 60 ms in the middle of the movement.

## The Contrate page's scenes

Each service is a band in its own color, with a scene of what it delivers beside the text
([`src/render/scenes.js`](src/render/scenes.js)). The form picks each one's: **Celular e calendário**, **Cartazes e
ingresso**, **Mesa da marca** or **Jornais**; without one, the band has only the text. They show the site's own content,
so they change with it: the home page's headline on the posters and the ticket, the team's posters and the interviews'
photos on the phone, the two newest interviews on the newspapers, the month on the calendar. Everything in a scene is
sized from its width (`cqw`), so it's the same drawing on any screen. A service's button opens WhatsApp with the page's
ready message and the service's name.

## The round button

The red button at the end of every page runs its text around a circle (**Botão redondo** in Capa e
contatos; `turns()` in [`src/render/parts.js`](src/render/parts.js)). Whatever the text, it goes round
as many times as fit at the old letters (12.5 units), at least once, and the letters then grow to
fill those turns, up to 18.5. Between one turn and two (texts of 20 to 27 letters) neither fits
exactly, and the text takes the count that changes the spacing least. `textLength` on the path
closes the circle; Firefox ignores it there, so `closeRings()` in [`assets/site.js`](assets/site.js)
spreads the letters by hand, measured on a straight copy of the text (on the curve, Firefox only
counts the letters that fit). The field takes up to 40 letters, which keeps them at 12.5 or more.

## Motion on slower phones

The stage (beams, grain, the swaying llama, the flowing ribbons) is built to move without
redrawing: only transforms and opacity animate. Its shrinking and dimming as the page scrolls is a CSS
scroll-driven animation where the browser has them (Chrome, Edge, Safari 26), so it keeps pace with the
finger on phones; elsewhere `site.js` does it. Phones get no blur behind the nav and the pill. Devices that still can't keep up get a lighter
version: for a few seconds after a page opens, [`assets/site.js`](assets/site.js) watches how often
frames come, and if they come slowly it adds `lite` to `<html>`. Lite has no grain, no blur behind the
nav and the "Próximo rolê" pill, still llama details, and ribbons that move only with the scroll. The
choice is kept in the browser, and the next pages start light before their first paint.

To compare on a phone, add `?fx=lite` or `?fx=full` to the address; `?fx=auto` forgets the choice and
lets the page decide again.

## The radio

The team's Spotify playlists play from a radio docked at the bottom of every page ([`assets/radio.js`](assets/radio.js)):
each playlist is a station on a dial, and play/pause sits next to the bars in the nav.

- **Stations** are edited in the admin, under **Páginas → Capa e contatos → Rádio**: a short name for the dial and
  the playlist's link (in Spotify: ⋯ → Compartilhar → Copiar link da playlist). Up to 12, in the order given; the
  playlists must be public. With no stations, the radio leaves the site.
- **First visit:** a random station, kept in the browser (`localStorage`), as is the last one chosen. Nothing plays
  by itself: browsers don't allow it.
- **Spotify loads only when the visitor presses play.** Until then, the pages don't contact Spotify at all. Its player
  (the iFrame API) then takes the invite's place in the radio, which it must: it only starts playing while in sight.
- **From page to page:** once the player exists, links within the site swap the page's content instead of reloading
  it (the end of [`assets/site.js`](assets/site.js)), so the music doesn't stop. Each page sets itself up in `mount()`,
  which runs on load and after every swap.
- **Hiding:** the handle on top slides the radio below the screen and brings it back. The choice is remembered.

Worth knowing:

- Visitors who aren't logged into Spotify in that browser hear 30-second previews, and Spotify sometimes shows its
  own "Use o Spotify" invitation inside the player.
- If the music doesn't start after the visitor presses play (some browsers, Safari above all, only allow a click
  inside Spotify's player), a note points at Spotify's own ▶ button.
- The bars don't show the song's spectrum (Spotify's player gives out no audio data): they move on a beat while the
  music plays.
- Spotify's terms ask that its players aren't hidden or covered while they play. Hiding the radio does that, by
  choice. If Spotify ever objects, hiding could pause the music instead (a small change in `hide()`, in radio.js).
- Spotify publishes the iFrame API as a development build that runs its code through `eval()`, so the pages'
  Content-Security-Policy allows `'unsafe-eval'` (in [`src/render/layout.js`](src/render/layout.js)).

## Images in Cloudflare R2

GitHub Pages sites must stay under 1 GB, and git keeps every file forever: the albums alone (30 to 50 photos an
event, for good) would have filled the site in about two years. So every image lives in a Cloudflare R2 bucket,
`llamalab-fotos`, in the team's Cloudflare account: 10 GB free (about 25 years at that pace), then about
US$ 0.015 per GB a month, with free traffic. The repository only has the data.

- **Paths:** the data keeps repository-style paths, `images/agenda/noite-do-rock-x7k2.webp`, and the same path is
  the object's key in the bucket. The pages show it from the bucket's public address, `MEDIA.base` in
  [`src/config.js`](src/config.js) (`mediaUrl()`); the build writes the full addresses. An image still in the
  repository (an outdated admin can commit one) is served from GitHub Pages instead, so either way it shows.
- **Names never change:** a new image always gets a new name. So the bucket's files are cached for good
  (`Cache-Control: immutable`), by browsers and by the service worker. Cloudflare keeps its own copies for a day
  (`s-maxage`).
- **Uploads go straight from the admin to the bucket,** with no server. The admin signs each request in the browser
  ([`src/admin/r2.js`](src/admin/r2.js): AWS Signature V4, as a presigned URL, with WebCrypto) and sends it to the
  bucket's S3 address, `MEDIA.endpoint`; the bucket's CORS policy lets the site's origins (github.io,
  llamalab.com.br and www, localhost:8080/8081) upload and delete. Each image goes up as soon as it's ready, while
  the editor goes on editing ([`src/admin/uploads.js`](src/admin/uploads.js): three at a time, two more tries, then
  "Tentar de novo"; without internet they wait). **Publicar** waits for the last ones, then commits only the data.
- **The key** is an R2 token with "Object Read & Write" on this bucket only (an account token, so it doesn't stop
  working when someone leaves the Cloudflare account). It lives in the private repository `llamalab-keys`, as
  `r2.json` (`{"accessKeyId": …, "secretAccessKey": …}`), and each editor's GitHub token reaches that repository too
  (see [Tokens](#tokens)). The admin reads it after signing in and keeps it in memory only. Anyone with a token
  could read it: the worst they could do is fill or empty the bucket; nobody can create Cloudflare keys with it.
- **Removing an editor:** revoke their GitHub token, then rotate the key, since they could have read it: in
  Cloudflare, **R2 → Manage API tokens**, create a token like the current one, put its S3 pair in `r2.json` (the
  repository's README says how), and delete the old token. The other editors pick the new key up on their next load.
- **A token that doesn't reach `llamalab-keys`** still works for everything but albums: the admin says so in a
  banner, and the other images go into the repository with the commit, as they did before the bucket (the site
  serves them from there). Give the token that repository, then move those images with `node scripts/r2.mjs push
  images` and `git rm -r images` (the next build serves them from the bucket).
- **Deleting:** when a publish leaves an image unused (replaced, removed, a photo taken out of an album), the admin
  deletes it from the bucket once the commit is in. It never deletes what a data file it doesn't know points to.
  An image that failed to go only takes a little room: `node scripts/r2.mjs orphans` lists them. For up to a day,
  Cloudflare's copy of a deleted image still opens from its own address. To end that at once (someone asked for a photo
  of theirs to come down, say): in Cloudflare, the domain's **Caching → Configuration → Custom Purge**, by **hostname**,
  `fotos.llamalab.com.br`. By the photo's address, the panel leaves the copies the service worker asked for. The checks
  that an image is there ask the bucket itself (`mediaCheckUrl()`).
- **The CSPs** name the bucket's addresses: `img-src` and `connect-src` in
  [`src/render/layout.js`](src/render/layout.js) (from `MEDIA`), and admin.html's meta tag, which the build checks.
- **[`scripts/r2.mjs`](scripts/r2.mjs)** looks after the bucket from your computer: `ls`, `push`, `check` (is every
  image the content points to there?), `orphans` and `rm`. It reads the key with the GitHub CLI (`gh`), or from
  `R2_KEY`.
- **The public address** is `fotos.llamalab.com.br` since 2026-12-08 (see [Domain](#domain)). Before that it was the
  bucket's `r2.dev` one, `MEDIA.old`, which Cloudflare limits to some hundreds of requests a second, without copies of
  its own. It stays on for the pages that visitors' devices saved back then.

## Fotos

The team's coverage of the events, one album per event (usually 30 to 50 photos), for the public to find themselves,
save the photos and post them on Instagram. Albums stay on the site for good, like the events.

- **`/fotos/`:** the albums, newest first, by month, with a filter by type of event. Each album is a pile of three of
  its photos (the cover on top) that fans out on hover. On top, the latest album; a camera flash goes off on the
  stage now and then (opacity only, off in the light version and with reduced motion).
- **`/fotos/<album>/`:** every photo whole, in rows of one height, in the order they were taken, with its number on
  hover ("a 23 sou eu"). The album's event, date and place, and who took the photos with their Instagram. At the end,
  an invitation to post and tag @llama.etc and the photographer, and more albums.
- **The viewer** ([`assets/site.js`](assets/site.js)): the photo large, on black. On phones a swipe goes to the
  next one, and the neighbours peek at the edges; on computers the arrows, the keyboard and a strip of small photos.
  The address follows it, so a photo can be linked to, and the back button closes it.
  - **A photo's link** (`/fotos/<album>/#foto-un7ajd`) has the code the admin put in its file's name (`photoId()` in
    [`src/render/parts.js`](src/render/parts.js)), so it opens that photo whatever the team takes out, adds or moves
    in the album. Until 2026-12-08 it had the photo's number (`#foto-12`), which changes with the album; those links
    open the photo that has the number now. A link to a photo that left the album opens the album and says so.
  - **Salvar foto** makes a JPEG of the photo in the browser (phones and Instagram handle it best): on iPhone it goes
    to the share sheet, the only way into Photos ("Salvar imagem"); on Android and computers it downloads.
  - **Compartilhar** sends the file to Instagram or WhatsApp, where the browser can share files, or the photo's link.
  - **Baixar todas** (computers): a .zip of the album as JPEGs, for the artists of the night.
  - `PHOTOS.mark` in [`src/config.js`](src/config.js) puts a small LLama Lab mark and the photographer's credit in
    a corner of the saved JPEG. Off for now; the files in the bucket never change either way.
- **On the home page:** between the Radar and Contrate, on black, the latest album: its cover and four photos spread
  through it (shots in a row look alike), each opening the album on it, a red tile counting the rest ("+74") with
  who took them (the photographer, else the album's Instagram, as on the event's page), and under them the album's
  name, day and place (`photosPanel()` in [`src/render/pages.js`](src/render/pages.js)). The
  text beside the title is the team's (Capa e contatos → Fotos na capa). With no album, the strip isn't there.
- **On the event's page:** "Ver as 40 fotos" leads its buttons, and a strip of the first photos sits before "Mais
  rolês", its last tile counting the rest ("+35"). Smaller screens show fewer photos (the home page's strip keeps its
  five on phones, in two rows), and the count follows on both strips: the page comes with a computer's, and
  `site.js` counts it again from the photos in sight (`countStrips()`). The tile is there whenever a width can hide a
  photo, even in an album of 3 or 4, and reads "Ver o álbum" when the strip shows them all (`stripEnd()` in
  `src/render/pages.js`). In the agenda's "Já rolou", an event with an album shows its photo count, in red.
- **Sizes:** each photo is saved 1080 px wide at most (what Instagram shows; a 2:3 portrait goes to 1620 px tall),
  about 100 to 300 KB as WebP, plus a small copy (440 px tall) for the rows: about 6 to 15 MB for 50 photos.
- **In the admin:** the Fotos tab. Picking the event from the agenda fills in the album's name, date, place and type.
  The photos go in at once (up to 500, `PHOTOS.max`), in the order of their file names; each is resized on the
  device and goes up while the editor fills in the rest, with how it's doing on its square (up, going up, waiting,
  or failed with a retry). Dragging reorders them (the arrows too, on phones); a tap picks the cover or takes one
  out. An album only publishes once its photos are up, and needs the bucket (see above).

## Offline and installing

The site installs as an app (a PWA), **LLama Lab**, with the admin inside it: editors open it from the red pencil button,
which shows on every page once they've signed in. Its manifest is written by the build (`manifest.webmanifest`, linked
from the pages and the admin), and one service worker, [`src/sw.js`](src/sw.js), keeps both usable offline; the build
writes it to `_site/sw.js` with the list of files it may keep and a hash of each one.

Why one app and not a separate one for the admin: on Android, an installed app claims every address under its scope, and
the site's scope (the whole site) contains `/admin`. A second app there can't be installed: Chrome opens the site's app
instead ([web.dev](https://web.dev/articles/building-multiple-pwas-on-the-same-domain)). A separate admin app would need
an address of its own, outside the site's, such as a subdomain (`admin.llamalab.com.br`). The manifest's `id` is the
site's path (`/`; it was `/llamalab/` on github.io), since browsers read it from the domain's root.

What it keeps without internet:

- **In a browser tab:** the CSS, scripts and fonts, the home page and the agenda, and every page and image the visitor
  opens (the last 60 pages and 120 images), the page they arrived on included. That costs nothing extra: they're what the
  visitor already downloaded.
- **In the installed app:** the whole site, every page, image and `.ics` file (about 4 MB, once), except the albums'
  photos, which it keeps once they're seen, like a tab does. The images come from the bucket, and are kept under the
  site's own address for their path, so an image moving from the repository to the bucket keeps its copy. Each deploy then
  downloads only the files that changed: usually one page; on a day an event ends, about 20 pages and the `.ics` files
  (~0.2 MB), as every event page lists the next ones. When the app hasn't been opened for 30 days (removed from the phone,
  say), it goes back to keeping only the essentials.
- **The admin:** its page, modules, styles and fonts, once it has been opened on that device (~130 KB).

How it behaves:

- **Pages come from the network first**, so whoever is online always gets the fresh agenda; the saved copy shows when
  there's no connection, or when the network takes more than 3.5 s. A page never saved gets an offline page ("Sem sinal
  por aqui"). Old saved pages don't show events that already happened ([`assets/site.js`](assets/site.js) removes them,
  as it always did).
- **Offline**, a note under the nav says the page is the saved copy and from when, and a toast says when the connection
  is back. The radio says it needs internet. Images never saved show a placeholder.
- **Updates** take over at once and never reload an open page (the radio keeps playing). A deploy that changes the
  admin's own code shows a banner in the admin offering to reload.
- **Installing:** where the browser can install the site (Chrome, Edge, Samsung Internet, on phones and computers), a
  quiet "Instalar o app" shows at the end of the phone menu and in the footer, and the admin's dashboard has a card for
  the same app. The site holds back the browser's own install banner (`beforeinstallprompt`) and shows its own:
  - **A strip under the nav** ("Quer o app da LLama?") invites whoever has looked around a little: on their second
    page, or 30 seconds into the visit. Its × ("Agora não") and its Instalar put it off for 30 days (`llamalab:app-later`
    in localStorage); until answered it stays from page to page. It stays away offline, in the installed app and in the
    admin's preview, and out from under the menu and the photo viewer. Its texts are the team's, in **Capa e contatos →
    Convite para instalar o app**: a call and two lines, one for touch screens and one for computers.
  - **iPhones** have no install button for sites, so there the same buttons explain the way, as iOS 26's Safari has it:
    ⋯ → Compartilhar → Adicionar à Tela de Início, with "Abrir como App da Web" on. An app's own browser (Instagram's,
    Facebook's, TikTok's…) can't put a site on the home screen, so on an iPhone it gets no invitation at all.
  - After Instalar, the window is the browser's own: from the site it shows only the manifest's name, icon and
    description.

The admin without internet:

- It opens from what the device saved the last time it loaded the site: the published content and the drafts on it. It
  needs internet the first time on each device, to check the token.
- Everything that happens in the browser works: editing, image resizing, the live preview, the Instagram post.
- **Publishing waits for the connection** ("Publicar quando a conexão voltar"). Nothing publishes by itself. When the
  connection is back (the admin also tries every 30 s), it checks the token, loads what was published meanwhile and
  replays the drafts on it: an item someone else changed too counts as a conflict, as always. Then a banner invites to
  review and publish.
- The admin asks the browser to keep its data even when the device runs low on space.
- **On iPhone**, an app on the home screen keeps its own data, apart from Safari: drafts made in Safari stay in Safari,
  and editors sign in again inside the app. The installed app has no address bar, so its footer shows an "Área da equipe"
  link to the admin (only in the app, never in the browser). Install first, then use only the app.

For developers:

- `?sw=off` in the address removes the worker and what it saved, in that browser, until `?sw=on`.
- With `npm run dev`, every rebuild is a new version of the worker: a page may need a second reload to show a change,
  and the admin offers to reload. `?sw=off` avoids that while working on the site.
- The build names the site's origin next to each `'self'` in the admin's Content-Security-Policy (the meta tag in
  `admin.html`). Firefox blocks the requests of the live preview (an iframe `srcdoc`) that the worker answers when the
  policy allows them only as `'self'`, and the preview then shows without its styles.
- The icons are drawn from the llama in `assets/favicon.svg` by `node scripts/icons.mjs` (needs `rsvg-convert`), into
  `assets/icons/`. Run it again when the llama changes.
- The link preview image, `assets/og.png`, shows the home page's headline (`hero` in `site.json`). When the team
  changes the headline, draw it again with `node scripts/og.mjs` (needs Playwright's Chromium). Its alt text follows
  the headline by itself.
- If the worker ever misbehaves on visitors' devices, publish a `src/sw.js` that removes itself (keep the `BUILD` line,
  the build fills it in), and devices drop it on their next visit:

  ```js
  const BUILD = {};
  self.addEventListener('install', () => self.skipWaiting());
  self.addEventListener('activate', (event) => event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('llamalab-')) await caches.delete(name);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll()) client.navigate(client.url);
  })()));
  ```

## Working on it locally

Needs Node 20 or newer, no `npm install`.

```sh
npm run dev            # builds and serves http://localhost:8080, rebuilding on every change
PORT=3000 npm run dev  # another port
npm run build          # just build into _site/
npm run check          # after changing a page's template, the schema, src/markdown.js or the long-text editor (below)
npm run design         # HtmlBoard's canvas for designs/ (kept out of git), opened in the browser
```

## When a deploy fails

Every push to `main`, and the daily rebuild, runs [`.github/workflows/site.yml`](.github/workflows/site.yml): it
builds the site, then deploys it. When the build fails, the deploy doesn't run and GitHub Pages keeps serving the
last version that built. The editors find out in the admin: after publishing, and on the dashboard's "Site no ar"
card, it says the site wasn't updated and asks them to tell you (see [The admin](#the-admin-admin)).

- **A missing image fails the build in GitHub Actions:** content that points to an image that isn't in the
  bucket nor in the repository, from an image field or from a Markdown text. The build asks the bucket for each image
  that isn't in the repository (a `HEAD` to its public address); only an answer that it isn't there counts, so a
  bucket that can't be reached is a warning. Album photos aren't asked one by one (there are thousands, and the
  admin only publishes an album once they're up). On 24/11/2026 an outdated admin removed the 18 artists'
  photos, and the site went live with every one of them broken; a commit like that now stops at the build. The
  build knows it's in Actions from `GITHUB_ACTIONS`, which Actions sets.
- **Locally it's a warning,** with `npm run dev` and `npm run build`, so work can go on. To check a change the way
  Actions will: `GITHUB_ACTIONS=true npm run build`.
- An image that is in the repository but whose size the build can't read (an SVG, an AVIF, a file it can't parse)
  is a warning everywhere: it goes out without `width` and `height`. An `images/` path inside a full address
  (`https://…/images/…`) is another site's image, and isn't checked.

To find and fix it:

1. Open the failed run: the ✗ next to the commit on GitHub, or the repository's **Actions** tab. Its summary has
   an error for each data file, with each item's id, the field (`photo.src`, `body`, `qa.1.a`) and the image it
   points to, linked to the line of the first one.
2. Bring the image back, or point the item to another image, or to none, in the admin or in the JSON. Images from
   before the bucket are in the git history (`git log --diff-filter=D --oneline -- images/…` finds the commit that
   removed one, `git checkout <commit>^ -- images/…` restores it): put it back in the bucket with
   `node scripts/r2.mjs push images/…`. The bucket keeps no history: an image deleted from it only comes back from a
   copy (the photographer's, an editor's device).
3. Push to `main`. The next run deploys everything, including what came with the failed commit: nothing was lost.

A run that failed for another reason (a step that broke, GitHub having a bad day) shows up the same way. Once the
cause is fixed, **Re-run jobs** on the page of the latest run deploys it (an older one would put older content
back).

## The admin (`/admin`)

Each editor signs in once with their name and the token you sent them. Both stay in that browser's `localStorage`.
While a token is saved, the public pages show a red pencil button in the corner. It opens **Editar esta página**
(on pages that can be edited: an item's page opens that item, a section's page, Agenda to Fotos, its card in
Páginas) and **Admin**.

- **Painel** lists every unpublished change (new, edited, removed) with undo, and publishes all of them
  as one commit with a generated message. The editor's name is the commit author.
- **An outdated admin doesn't publish.** The build stamps the admin's version into `admin.html` and `version.json`
  (a hash of its page, modules and styles; content alone doesn't change it). Before publishing, the admin compares
  its own with the site's, and when the site's is newer it asks the editor to reload first; the drafts stay. An admin
  from before a change may not know a new content type or field, and would drop it: on 24/11/2026 one from before
  Artistas removed the artists' photos. Its drafts lack what it doesn't know, too, so the admin that opens them next
  (after the reload, in another tab, or back online) replays them on what's published, as it does when someone else
  published meanwhile, even at the same commit: those fields keep their published value, and its real edits stay.
- **Agenda, Radar Cultural, Backstage (the interviews), Catálogo cultural (the artists), Fotos** list, search, filter, create, duplicate (events), edit and remove items.
  The editor shows a live preview of the real page, at desktop or phone width.
- **Áreas** (artists and interviews): up to 3 each. On the site each area is a tag on the item's page and a filter on
  the Catálogo cultural and Backstage lists, where the item shows under each of its own (the cards carry every
  one's slug in `data-cats`, which `assets/site.js` filters by). They stay one text in `area`, separated by commas
  ("Música, Produção cultural"; `commaList()` in [`src/util.js`](src/util.js)), as before, so an outdated admin
  still reads them. The form marks them as chips: the areas the artists and the interviews use, as the admin has
  them (published plus drafts), and the item's own. A new one goes in through the "Outra área" box, which suggests
  the starting list's others (`AREAS` in [`src/schema.js`](src/schema.js)); typing one that's there already
  ("musica") marks it, with its spelling, and a new one starts with a capital ("teatro de rua" → "Teatro de rua").
  The box takes several at once, separated by commas, and marks each while there's room; a toast names those left
  out, which don't join the chips. One over 24 characters stays in the box, under the field's message, to be
  shortened. An area nobody uses any more leaves the chips the next time a form opens: one from the starting list
  goes back to the box's suggestions, and one the team created is gone, to be typed again.
- **Destaque** (interviews): up to 3 marked open the Backstage page, one under the other, newest first, the photo
  changing sides (`interviewsPage()` in [`src/render/pages.js`](src/render/pages.js)); with none marked, the newest.
  The newest marked also opens the home page's strip. "Já passou por aqui" lists the others, and counts every
  interview. Turning the switch on while 3 others are marked names, under it, the one that leaves: the oldest of
  them in the list's order, never this one. Saving takes it out too, so both changes wait in the Painel, each with
  its own Desfazer. It counts what the admin has, published plus drafts (`max` on the field in the schema,
  `featuredLeaving()` in `src/admin/app.js`). Undoing only the one taken out leaves 4 marked (so can an outdated
  admin's drafts): publishing then stops, naming them, until one is unmarked (`validateAll()` in
  `src/admin/store.js`).
- **Destaque and Patrocinado** (events, 03/12/2026): up to 5 events still to happen marked Destaque fill the
  "Destaques do mês" strip at the top of the Agenda page, the nearest first (`highlightsStrip()` in
  [`src/render/pages.js`](src/render/pages.js)); while there are fewer than 5, its last card invites others in, on
  WhatsApp. The nearest marked one is also the home page's "Próximo rolê". An event leaves the strip when it ends,
  in the browser (`data-until`) until the daily rebuild. Unlike the interviews', the switch counts only events still
  to happen and takes it from none, since some highlights are paid: turning it on while 5 others are there names
  them under it, the paid ones said, and the event can't be saved with it on until one of them is unmarked
  (`upcoming` on the field; `featuredFull()` in `src/admin/app.js`). Publishing stops too when more than 5 are
  marked (an outdated admin's drafts, a date moved). Patrocinado marks a paid highlight, in money or in kind: the
  event gets the "Patrocinado" label on its strip card, on the home page's pill and on its own page, whose links to
  it then carry `rel="sponsored"`. A copy (Duplicar) starts with both off. The strip's texts, the invite's and its
  WhatsApp message are the Agenda page's, in Páginas; left empty, they're the usual ones.
- **The city filters** (03/12/2026), with the team's four places: Dourados, Campo Grande, Interior do MS and
  Nacional ([`src/places.js`](src/places.js)). An event's comes from its city: Dourados and Campo Grande are their
  own, the other 77 cities of Mato Grosso do Sul (IBGE's list, the box's suggestions) are Interior do MS, any other
  is Nacional; accents, capitals and a trailing "MS" don't matter, and no city is Dourados. The form says under the
  city where the event goes. On the Agenda page the filter is a second row under the type's, once the events to come
  are in two places or more, and an event shows when it fits both (each row with its name; on phones each slides
  sideways). A news item has its own field, Região, one of the four or none, as chips; once the news are in two
  places or more, the Radar Cultural page has the row, and a place picked shows its news as cards in place of the
  page ("Tudo" brings it back; a news item without a place shows only there). The items carry their place in
  `data-region`, which `assets/site.js` filters by along with `data-cats`.
- **The form and the preview point at each other** (`src/admin/spotlight.js`). The field in focus rings its places
  in the preview, with its name, and the preview scrolls there unless one is in sight; in a long text the ring
  follows the paragraph the cursor is in. A field with no place on the page says why instead (empty, or where it
  shows: `offPage` in the schema). The pointer on a part of the preview shows its field's name, and a click goes to
  that field, in a long text to the paragraph. The templates mark the places with `data-f` and the field's path in
  the form (`mark()` in `src/render/parts.js`), in the preview only; the published pages carry no marks. A part
  edited in another page's form names it (`contrate:lead`, the home page's Contrate section), and its label says
  where it's edited, as the nav and the footer's do.
  `npm run check` draws each form's page with every field filled in and fails when a field has neither a mark nor a
  note, or a mark names a field that's gone. It isn't part of the build, so it never stops a deploy.
- **Páginas** has one card per page, in the order of the site's menu: Capa e contatos (the home page settings, the
  radio's stations, contacts), Agenda, Radar Cultural, Backstage, Catálogo cultural and Fotos (the text under each
  page's title, one form per page; left empty, the page has none; the Agenda's also has the texts of its highlights strip),
  Sobre (the team and the page's texts) and Contrate (the services and their scenes). In the preview of Sobre, the person
  being edited comes to the front of the pile.
- **Post da agenda** (Agenda → Post para o Instagram) turns the events of a date range into the "Agenda
  cultural" carousel the team posts on Instagram (see below).
- **Drafts** survive reloads and closing the tab: data and staged images are kept in IndexedDB, and so is a
  form that wasn't saved yet. Without internet the admin still opens and edits, and publishing waits for the
  connection (see [Offline and installing](#offline-and-installing)).
- **Publishing:**
  - If someone else published in the meantime, the edits are replayed on top of their version, item by item.
    Only an item both people changed counts as a conflict, and the editor picks which version stays.
  - An item moved to another type in the meantime, with the same id (the artist profiles, from Entrevistas to
    Artistas on 24/11/2026), never goes back where it was. A draft's edits to it go along, for the fields both
    types have, always as a conflict that says where it went and which changes can't go along.
  - The new images go to the bucket first (most went up while the editor worked); the commit only carries the data.
    Images that nothing points to any more leave the bucket once the commit is in (see
    [Images in Cloudflare R2](#images-in-cloudflare-r2)).
  - **No content pointing to an image the site won't have.** Before committing, the admin checks the final version,
    after replaying the edits on what's published now: every image it points to, from an image field or a Markdown
    text, must be in the bucket (what's published now points to it, or it's staged and goes up first) or in the
    published tree. The images of the items being published are also asked of the bucket, so one that disappeared
    from it is caught too. When one isn't (someone else removed it,
    an outdated admin deleted it, a typo in a Markdown image), nothing is committed and the drafts stay: a dialog
    names the items and fields, with links to them, and asks the editor to swap or remove the image. The build
    wouldn't deploy that version anyway (see [When a deploy fails](#when-a-deploy-fails)). Images that only data
    files this admin doesn't know point to aren't its concern.
  - After a publish, the admin polls `version.json` until the new version is live (usually under a minute). It also
    reads the deploy's workflow run every 20 s: when the run fails, the dialog says the site wasn't updated and still
    shows the previous version, and asks the editor to tell whoever looks after the site. The dashboard's "Site no
    ar" card does the same for the last commit while it isn't live, instead of "Publicando…" or, after 10 minutes,
    "ainda não apareceu".
  - The runs are read without the editor's token, which only reaches the repository's contents: the repository is
    public, and GitHub answers anyone, but only 60 times an hour per address (everyone on the same network shares
    them). So the admin asks at most 8 times per commit, remembers a finished run, and after any error (offline,
    that limit) stops asking for a while; the messages are then as they were before. A cancelled run isn't a
    failure: a later push took its place in the queue, and its deploy carries the cancelled one's changes too.

### Long texts: the visual editor

The long texts (an event's description, a Radar story, an interview, an artist's profile, Sobre, Contrate's extra
text) are edited visually: bold, subtitles, quotes, lists, links and images show as they're written, and nobody
needs to know Markdown ([`src/admin/richtext.js`](src/admin/richtext.js)). Underneath they're still Markdown, in
the dialect of [`src/markdown.js`](src/markdown.js), so the build, the preview, the image checks and an outdated
admin read them as before.

- **What a text can hold** is exactly what that dialect can say ([`src/admin/richdoc.js`](src/admin/richdoc.js)):
  paragraphs with line breaks (Shift+Enter), subtitles, quotes, bulleted and numbered lists, rules, and images
  with a caption and a description; bold, italic, strikethrough, code and links. Nothing else gets in, typed or
  pasted: colours, fonts, sizes, underlining and alignment fall away. An event's description (`short: true` in
  the schema) has no subtitles or images: the flyer is its image.
- **Reading and writing:** a text becomes the editor's document through `renderMarkdown()`, the renderer the pages
  use, so the editor reads it exactly as the site does. `toMarkdown()` turns the document back into Markdown,
  writing only what the renderer reads back the same. Opening a text changes nothing, and editing a word changes
  only that word: the 34 texts of 25/11/2026 come back byte for byte. `npm run check` sends every text in `data/`
  and 2,000 random documents both ways.
- **Images** come in through the **Imagem** button, the "+ Imagem" beside an empty line, by dragging a file in, or
  by pasting one (a screenshot, a photo copied from WhatsApp). They're prepared and go up to the bucket like every
  other image of the admin (slot `inline`), and the text keeps their path. Each has its caption under it, a
  description for screen readers, and buttons to move it up or down, swap it or take it out; it can be dragged too.
  An image pasted from another site (Google Docs, a web page) can't come along, because the site's
  Content-Security-Policy would block it: it stays as a box asking for the file, and the text leaves it out until
  then.
- **Pasting** from Google Docs, Word or a web page keeps the formatting a text can hold. Plain text is read as
  Markdown, so pasted Markdown comes formatted and addresses become links; Ctrl+Shift+V pastes it as it is.
  Typing `## `, `- `, `1. ` or `> ` at the start of a line makes a subtitle, a list or a quote, and quotes become
  “curly”.
- **The preview** rings the block the caret is in, and a click on the page puts the caret there (the spotlight,
  above).
- **ProseMirror** ([prosemirror.net](https://prosemirror.net), MIT) does the editing. `node scripts/vendor.mjs`
  bundles it into [`src/vendor/prosemirror.js`](src/vendor/prosemirror.js) (221 KB, 69 KB gzipped): it's the
  only script that installs anything, in a temporary folder and at the versions it pins, so the site still has no
  dependencies. Only the admin loads the bundle, the first time a form with a long text opens; visitors never
  download it (the service worker keeps it in the admin's pack).
- **The Markdown box**, the old textarea with its toolbar, shows when the editor can't load, and for whoever wants
  to see the Markdown itself: `localStorage.setItem('llamalab:markdown', '1')` in the admin's console, then reload
  (`removeItem` to go back).

### The Instagram post

The editor picks a date range and gets the carousel, drawn in the browser
([`src/admin/post-draw.js`](src/admin/post-draw.js), the screen in [`src/admin/post.js`](src/admin/post.js)):
a cover with the first day, then the events, three per image on paper cards that change colour from image to
image, as 1080 × 1350 JPEGs. Nothing is saved or published.

- Each event is its date and weekday, "name - venue", and its **Chamada** (a field of the event, also used in
  link previews) followed by its hours. Without a Chamada, the first sentence of the description goes in.
  Events can be left out with their checkbox; the cover's line is editable.
- On phones, **Compartilhar** hands the images to Instagram or to the photo gallery. Elsewhere they download as
  one .zip, or one by one. The caption (the team's usual line and the list of events) is ready to copy.
- Two pieces are stand-ins until the team sends the originals: the display font (their lettering is custom;
  [Bagel Fat One](https://fonts.google.com/specimen/Bagel+Fat+One), OFL, for now) and the crumpled paper, drawn
  by `crumple()`. To use their font, put the .woff2 in `assets/fonts/` and point `BRAND.display` at it. The
  colours are in `BRAND` too.

### Tokens

The admin talks to `api.github.com` with a personal access token, which you create and send to each editor (the
deploy's runs, which tell it when a publish didn't go live, need none).
The admin never mentions GitHub: the sign-in screen asks for a "token de acesso", and when one expires or
stops working it tells the editor to ask whoever looks after the site for a new one.

1. Open this pre-filled link: [new fine-grained token](https://github.com/settings/personal-access-tokens/new?name=Admin+do+site+LLama+Lab&description=Publicar+altera%C3%A7%C3%B5es+no+site+pelo+admin+%28luizcarlos1405%2Fllamalab%29&target_name=luizcarlos1405&expires_in=366&contents=write).
   It sets **Contents: Read and write** and a one-year expiration; pick a shorter one if you prefer.
2. Under **Repository access**, choose **Only select repositories** and pick `llamalab` and `llamalab-keys`.
   The second one is private and holds the key the admin uploads images with (see
   [Images in Cloudflare R2](#images-in-cloudflare-r2)). An existing token can get it without changing: edit its
   repository access.
3. Name it after the editor, so you can revoke one person's access without touching the others.

Only the owner of a personal account's repository can create fine-grained tokens for it, which is why the
tokens come from you. Anyone with a token can change the site: revoke it under GitHub's
**Settings → Developer settings → Personal access tokens** when someone leaves.

### Testing the admin without touching the site

Point the admin at a scratch branch from the browser console, then reload:

```js
localStorage.setItem('llamalab:branch', 'admin-test') // create the branch on GitHub first
localStorage.removeItem('llamalab:branch')            // back to main
```

A banner shows while it's active. Only pushes to `main` deploy.

## Domain

The site is at `llamalab.com.br` since 2026-12-06. Before that it was at `luizcarlos1405.github.io/llamalab`, and the
domain had the team's old Wix site. All internal links are relative, so the site works at any address.

- **Registration:** at Registro.br, in the team's name, renewed every October 30 (paid until 2027). Whoever looks after
  the site is the domain's technical contact, who can only change its DNS servers.
- **DNS:** in Cloudflare, on the free plan, in the team's account (the one with the bucket). The domain's `A` and `AAAA`
  records are [GitHub Pages' addresses](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site),
  and `www` is a `CNAME` to `luizcarlos1405.github.io`. Keep them all **DNS only** (the gray cloud): behind Cloudflare's
  proxy, GitHub can't renew the HTTPS certificate.
- **GitHub Pages:** the domain is set under the repository's **Settings → Pages**, with **Enforce HTTPS** on. GitHub sends
  `www` and the old address there, and the build gets the address from it (`SITE_URL` in
  [`site.yml`](.github/workflows/site.yml)). `defaultUrl` in [`src/config.js`](src/config.js) is the same address, for
  builds outside GitHub Actions, and admin.html's Content-Security-Policy names it too.

**The admin at the old address:** browsers keep tokens, drafts, installed apps and offline copies per address, so
editors sign in again at `llamalab.com.br/admin`, and whoever installed the app installs it again from there. A browser
that had the admin saved still opens it at the old address, with its drafts, and can publish them. But that copy never
updates again, and it can't read the site's `version.json`, so it doesn't notice that it's outdated and publishes anyway.
Once everyone's drafts are out, give the editors new tokens and revoke the ones they used there.

**The images' own address,** `fotos.llamalab.com.br`, is set in Cloudflare, under **R2 → llamalab-fotos → Settings →
Custom Domains**, which made its DNS record and looks after its certificate. It's the one record that goes through
Cloudflare's proxy. The site has it in `MEDIA.base` ([`src/config.js`](src/config.js)) and in admin.html's
Content-Security-Policy; the data only has paths.

## Layout

```
admin.html            the CMS, served at /admin (loads src/admin/main.js)
assets/               CSS, the public pages' JS (site.js; radio.js for the radio), fonts (Anton, Outfit; Bagel Fat One
                      for the Instagram post), logos, icons (icons/: the app's, drawn by scripts/icons.mjs), and the
                      Contrate scenes' paper and the post on their phone (papel.webp, post.webp)
data/                 the content, as JSON (its images are in Cloudflare R2)
scripts/build.mjs     static build; scripts/dev.mjs is the local server; scripts/icons.mjs draws the app icons;
                      scripts/r2.mjs looks after the bucket; scripts/check.mjs checks the admin's preview marks and
                      long texts; scripts/vendor.mjs bundles ProseMirror
src/schema.js         content model; src/config.js holds the site settings and image sizes; src/places.js the city
                      filters' places
src/render/           page templates, shared by the build and the admin preview
src/sw.js             the service worker (offline copies), completed by the build
src/admin/            the CMS: GitHub client, drafts store, forms, image processing, the bucket (r2.js) and the
                      uploads to it (uploads.js), the albums' fields (photos.js), the long-text editor (richtext.js,
                      richdoc.js), the Instagram post, the connection (net.js)
src/vendor/           ProseMirror, bundled by scripts/vendor.mjs, for the long-text editor (admin only)
src/zip.js            the .zip writer (an album's photos, the Instagram post's slides)
.github/workflows/    build and deploy to Pages
```
